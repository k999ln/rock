"""Lazy, pinned MLX backend. Imports/load happen only in an explicit owned child."""
from __future__ import annotations
import json
import math
import os
from pathlib import Path
from core import (LOSS_ID, RUNTIME, assert_adapter_shapes, atomic_json, learning_rate,
                  load_spec, sha, target_mask)


def assistant_loss(model, batch, bounds):
    import mlx.core as mx
    import mlx.nn as nn
    if len(batch.shape) != 2 or bounds.shape != (batch.shape[0], 2):
        raise ValueError('invalid loss batch')
    logits = model(batch[:, :-1])
    positions = mx.arange(1, batch.shape[1])[None, :]
    mask = (positions >= bounds[:, 0:1]) & (positions < bounds[:, 1:2])
    losses = nn.losses.cross_entropy(logits.astype(mx.float32), batch[:, 1:])
    # Equal weight per example, not per token across examples.
    return ((losses * mask).sum(axis=1) / mask.sum(axis=1)).mean()


def make_batch(rows, pad_id=0):
    import mlx.core as mx
    if not rows:
        raise ValueError('empty batch')
    width = min(2048, 32 * math.ceil(max(r['length'] for r in rows) / 32))
    for row in rows:
        if row['length'] != len(row['tokens']):
            raise ValueError('token length mismatch')
        target_mask(row['offset'], row['length'], width - 1)
    return (mx.array([r['tokens'] + [pad_id] * (width - r['length']) for r in rows], dtype=mx.int32),
            mx.array([[r['offset'], r['length']] for r in rows], dtype=mx.int32))


def clip_gradients(grads, limit=1.0):
    import mlx.core as mx
    from mlx.utils import tree_flatten, tree_map
    leaves = [value for _, value in tree_flatten(grads)]
    norm = mx.sqrt(sum(mx.sum(x.astype(mx.float32) ** 2) for x in leaves))
    mx.eval(norm)
    if not math.isfinite(float(norm.item())):
        raise ValueError('nonfinite gradient norm')
    factor = mx.minimum(mx.array(1.0), limit / mx.maximum(norm, 1e-12))
    return tree_map(lambda g: g * factor, grads), float(norm.item())


def finite_arrays(tree, name):
    import mlx.core as mx
    from mlx.utils import tree_flatten
    for _, value in tree_flatten(tree):
        if not bool(mx.all(mx.isfinite(value)).item()):
            raise ValueError('nonfinite ' + name)


class MlxBackend:
    def __init__(self, base):
        import importlib.metadata
        if any(importlib.metadata.version(k) != v for k, v in RUNTIME.items()):
            raise ValueError('pinned runtime versions required')
        import mlx.core as mx
        import mlx.nn as nn
        import mlx.optimizers as optim
        from mlx_lm import load
        from mlx_lm.tuner.utils import linear_to_lora_layers
        from mlx_lm.tuner.trainer import grad_checkpoint
        from mlx.utils import tree_flatten
        self.mx = mx
        mx.set_memory_limit(5 * 1024**3)
        mx.set_cache_limit(128 * 1024**2)
        mx.random.seed(42)
        self.model, self.tokenizer = load(str(base), tokenizer_config={'trust_remote_code': False}, trust_remote_code=False)
        self.model.set_dtype(mx.bfloat16)
        self.model.freeze()
        adapter = load_spec()['adapt']['adapter']
        linear_to_lora_layers(self.model, 8, {'keys': adapter['keys'], 'rank': 8, 'scale': 2.0, 'dropout': .05}, use_dora=False)
        flat = dict(tree_flatten(self.model.trainable_parameters()))
        assert_adapter_shapes({k: tuple(v.shape) for k, v in flat.items()})
        self.model.load_weights([(k, v.astype(mx.float32)) for k, v in flat.items()], strict=False)
        grad_checkpoint(self.model.layers[0])  # isolated child only; upstream mutates the layer class
        self.optimizer = optim.AdamW(learning_rate=learning_rate(1), betas=[.9, .999], eps=1e-8, weight_decay=.01, bias_correction=True)
        self.value_and_grad = nn.value_and_grad(self.model, assistant_loss)
        self.accum = None
        self.accum_count = 0
        mx.eval(self.model.parameters())
        self.resource_check()

    def resource_check(self):
        if self.mx.get_peak_memory() > 5 * 1024**3:
            raise MemoryError('Metal peak exceeds 5GiB')
        if self.mx.get_cache_memory() > 128 * 1024**2:
            self.mx.clear_cache()

    def micro(self, row):
        from mlx.utils import tree_map
        self.model.train()
        loss, grads = self.value_and_grad(self.model, *make_batch([row]))
        self.mx.eval(loss, grads)
        value = float(loss.item())
        if not math.isfinite(value):
            raise ValueError('nonfinite training loss')
        finite_arrays(grads, 'gradient')
        grads = tree_map(lambda g: g.astype(self.mx.float32), grads)
        self.accum = grads if self.accum is None else tree_map(lambda x, y: x + y, self.accum, grads)
        self.mx.eval(self.accum)
        self.accum_count += 1
        if self.accum_count > 8:
            raise ValueError('accumulation exceeded recipe')
        self.resource_check()
        return value

    def update(self, update):
        from mlx.utils import tree_map
        if self.accum_count != 8:
            raise ValueError('eight complete microbatches required')
        mean = tree_map(lambda g: g / 8, self.accum)
        grads, norm = clip_gradients(mean)
        self.optimizer.learning_rate = learning_rate(update)
        self.optimizer.update(self.model, grads)
        self.mx.eval(self.model.trainable_parameters(), self.optimizer.state)
        finite_arrays(self.model.trainable_parameters(), 'adapter')
        finite_arrays(self.optimizer.state, 'optimizer')
        self.accum, self.accum_count = None, 0
        self.resource_check()
        return {'learningRate': learning_rate(update), 'gradientNormBeforeClip': norm}

    def validation(self, row):
        self.model.eval()
        loss = assistant_loss(self.model, *make_batch([row]))
        self.mx.eval(loss)
        value = float(loss.item())
        if not math.isfinite(value):
            raise ValueError('nonfinite validation loss')
        self.resource_check()
        return value

    def save(self, directory, metadata):
        from mlx.utils import tree_flatten
        if self.accum_count:
            raise ValueError('checkpoint only at completed optimizer boundary')
        directory = Path(directory)
        temp = directory.with_name(directory.name + '.partial')
        temp.mkdir(mode=0o700, exist_ok=False)
        weights = dict(tree_flatten(self.model.trainable_parameters()))
        assert_adapter_shapes({k: tuple(v.shape) for k, v in weights.items()})
        self.mx.save_safetensors(str(temp / 'adapters.safetensors'), weights)
        self.mx.save_safetensors(str(temp / 'optimizer.safetensors'), dict(tree_flatten(self.optimizer.state)))
        self.mx.save_safetensors(str(temp / 'rng.safetensors'), {str(i): v for i, v in enumerate(self.mx.random.state)})
        atomic_json(temp / 'adapter_config.json', {'fine_tune_type': 'lora', 'num_layers': 8,
                    'lora_parameters': {'rank': 8, 'scale': 2.0, 'dropout': .05, 'keys': load_spec()['adapt']['adapter']['keys']},
                    'lossId': LOSS_ID, 'activationDtype': 'bfloat16', 'adapterDtype': 'float32'})
        files = {p.name: sha(p) for p in temp.iterdir()}
        atomic_json(temp / 'checkpoint.json', {**metadata, 'files': files})
        # Flush arrays as well as metadata before exposing a complete directory.
        for p in temp.iterdir():
            with p.open('rb') as stream:
                os.fsync(stream.fileno())
        os.rename(temp, directory)
        return sha(directory / 'checkpoint.json')

    def restore(self, directory, expected_binding):
        from mlx.utils import tree_unflatten
        directory = Path(directory)
        record = json.loads((directory / 'checkpoint.json').read_text())
        if record['binding'] != expected_binding or record.get('accumulatedMicrobatches') != 0:
            raise ValueError('checkpoint binding/boundary mismatch')
        names = {'adapters.safetensors', 'optimizer.safetensors', 'rng.safetensors', 'adapter_config.json'}
        if set(record['files']) != names or any(sha(directory / name) != expected for name, expected in record['files'].items()):
            raise ValueError('checkpoint files changed')
        weights = self.mx.load(str(directory / 'adapters.safetensors'))
        assert_adapter_shapes({k: tuple(v.shape) for k, v in weights.items()})
        self.model.load_weights(list(weights.items()), strict=False)
        self.optimizer.state = tree_unflatten(list(self.mx.load(str(directory / 'optimizer.safetensors')).items()))
        if int(self.optimizer.step.item()) != record['completedUpdates']:
            raise ValueError('optimizer step/checkpoint mismatch')
        rng = self.mx.load(str(directory / 'rng.safetensors'))
        # MLX 0.32.4 exposes a read-only state sentinel, not a mutable list.
        # Its public uint64 seed/key API can restore the two-word PRNG key;
        # verify the conversion before changing the calling thread's state.
        if set(rng) != {'0'} or rng['0'].shape != (2,) or rng['0'].dtype != self.mx.uint32:
            raise ValueError('unsupported pinned RNG state')
        high, low = rng['0'].tolist()
        seed = (int(high) << 32) | int(low)
        if not self.mx.array_equal(self.mx.random.key(seed), rng['0']).item():
            raise ValueError('RNG seed/key roundtrip mismatch')
        self.mx.random.seed(seed)
        self.mx.eval(self.model.trainable_parameters(), self.optimizer.state, self.mx.random.state)
        finite_arrays(self.model.trainable_parameters(), 'restored adapter')
        finite_arrays(self.optimizer.state, 'restored optimizer')
        return record
