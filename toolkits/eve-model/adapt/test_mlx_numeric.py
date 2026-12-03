"""Opt-in real MLX CPU arithmetic/checkpoint tests; no base model or downloads."""
import json
import math
import os
from pathlib import Path
import tempfile
import unittest


@unittest.skipUnless(os.environ.get('EVE_ADAPT_MLX_TESTS') == '1', 'optional pinned MLX runtime required')
class MlxNumericTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import mlx.core as mx
        mx.set_default_device(mx.cpu)
        cls.mx = mx

    def test_loss_equal_row_weight_mask_and_last_real_token(self):
        from backend import assistant_loss
        mx = self.mx
        batch = mx.array([[0, 0, 1, 0, 0, 0], [0, 1, 0, 1, 0, 1]])
        bounds = mx.array([[2, 4], [1, 6]])
        logits = mx.array([[[math.log(3), 0]] * 5 for _ in range(2)])
        loss = assistant_loss(lambda _: logits, batch, bounds).item()
        row1 = (math.log(4) + math.log(4 / 3)) / 2
        row2 = (3 * math.log(4) + 2 * math.log(4 / 3)) / 5
        self.assertAlmostEqual(loss, (row1 + row2) / 2, places=6)
        self.assertNotAlmostEqual(loss, (4 * math.log(4) + 3 * math.log(4 / 3)) / 7, places=4)

    def test_clipping_global_norm_and_nonfinite_rejection(self):
        from backend import clip_gradients
        mx = self.mx
        values, norm = clip_gradients({'a': mx.array([3.0]), 'b': mx.array([4.0])})
        self.assertEqual(norm, 5)
        self.assertAlmostEqual(values['a'].item(), .6, places=6)
        self.assertAlmostEqual(values['b'].item(), .8, places=6)
        with self.assertRaisesRegex(ValueError, 'nonfinite'):
            clip_gradients({'a': mx.array([float('nan')])})

    def test_adamw_bias_corrected_first_step(self):
        import mlx.optimizers as optim
        mx = self.mx
        optimizer = optim.AdamW(learning_rate=.01, betas=[.9, .999], eps=1e-8, weight_decay=.01, bias_correction=True)
        observed = optimizer.apply_gradients({'w': mx.array([.5])}, {'w': mx.array([2.0])})['w'].item()
        expected = 2 * (1 - .01 * .01) - .01 * .5 / (.5 + 1e-8)
        self.assertAlmostEqual(observed, expected, places=6)

    def test_actual_backend_accumulation_save_restore_optimizer_and_rng(self):
        import mlx.nn as nn
        import mlx.optimizers as optim
        from mlx.utils import tree_flatten, tree_unflatten
        from backend import MlxBackend, assistant_loss
        from core import expected_adapter_shapes, learning_rate
        mx = self.mx

        class ScalarFixture(nn.Module):
            # Exact adapter-shaped arrays, a scalar synthetic objective, no Qwen.
            def __init__(self):
                super().__init__()
                self.model = tree_unflatten([(name, mx.full(shape, .01, dtype=mx.float32)) for name, shape in expected_adapter_shapes().items()])['model']
                self.dropout = nn.Dropout(.05)
            def __call__(self, tokens):
                scalar = sum(v.mean() for _, v in tree_flatten(self.trainable_parameters()))
                value = self.dropout(mx.ones(tokens.shape)) * scalar
                return mx.stack([value, -value], axis=-1)

        def fixture():
            backend = MlxBackend.__new__(MlxBackend)
            backend.mx, backend.model = mx, ScalarFixture()
            backend.optimizer = optim.AdamW(learning_rate=learning_rate(1), betas=[.9, .999], eps=1e-8, weight_decay=.01, bias_correction=True)
            backend.value_and_grad = nn.value_and_grad(backend.model, assistant_loss)
            backend.accum, backend.accum_count = None, 0
            return backend

        row = {'tokens': [0, 1, 0, 1, 0, 1], 'offset': 2, 'length': 6}
        mx.random.seed(42)
        backend = fixture()
        with self.assertRaisesRegex(ValueError, 'eight'): backend.update(1)
        for _ in range(8): backend.micro(row)
        backend.update(1)
        before = {k: v.tolist() for k, v in tree_flatten(backend.model.trainable_parameters())}
        with tempfile.TemporaryDirectory() as td:
            checkpoint = Path(td) / 'checkpoint'
            backend.save(checkpoint, {'binding': {'fixture': True}, 'completedUpdates': 1, 'accumulatedMicrobatches': 0})
            for _ in range(8): backend.micro(row)
            backend.update(2)
            expected = dict(tree_flatten(backend.model.trainable_parameters()))
            restored = fixture()
            restored.restore(checkpoint, {'fixture': True})
            self.assertEqual(int(restored.optimizer.step.item()), 1)
            self.assertEqual({k: v.tolist() for k, v in tree_flatten(restored.model.trainable_parameters())}, before)
            for _ in range(8): restored.micro(row)
            restored.update(2)
            for key, value in tree_flatten(restored.model.trainable_parameters()):
                self.assertTrue(mx.array_equal(value, expected[key]).item(), key)
                self.assertEqual(value.dtype, mx.float32)
            # Tampering is rejected before loading a changed array file.
            with (checkpoint / 'rng.safetensors').open('ab') as stream: stream.write(b'x')
            with self.assertRaisesRegex(ValueError, 'files changed'):
                restored.restore(checkpoint, {'fixture': True})


if __name__ == '__main__':
    unittest.main()
