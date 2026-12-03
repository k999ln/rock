"""Versioned Adapt contracts; importable without MLX, transformers or a model."""
from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
import random

REPO = Path(__file__).resolve().parents[3]
SPEC_PATH = REPO / 'data/eve-llm-design.json'
PROFILE = 'eve-adapt-2048-v2'
LOSS_ID = 'eve.row-mean-final-assistant-exclusive-end/2'
PROMPT_VERSION = 'eve-adapt/2'
LIMITS = {'updates': 158, 'microbatches': 1264, 'trainingSlots': 2588672,
          'validationBatches': 320, 'validationSlots': 655360}
RUNTIME = {'mlx': '0.32.4', 'mlx-lm': '0.32.2', 'transformers': '5.21.0'}


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(value):
    return hashlib.sha256(value).hexdigest()


def sha(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def atomic_json(path, value):
    import os
    path = Path(path)
    temp = path.with_name(path.name + '.tmp')
    with temp.open('x', encoding='utf-8') as stream:
        os.chmod(temp, 0o600)
        stream.write(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + '\n')
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temp, path)


def load_spec():
    spec = json.loads(SPEC_PATH.read_text())
    recipe, adapter = spec['sftRecipe'], spec['adapt']['adapter']
    expected = {'maxSequence': 2048, 'microbatch': 1, 'accumulationSteps': 8, 'epochs': 3,
                'candidateUpdates': 150, 'probeUpdates': 8, 'seed': 42,
                'optimizer': 'AdamW', 'warmupUpdates': 5, 'clipGlobalNorm': 1,
                'peakLearningRate': 1e-4, 'finalLearningRate': 1e-5,
                'weightDecay': .01, 'epsilon': 1e-8, 'betas': [.9, .999], 'biasCorrection': True,
                'gradientCheckpointing': True, 'candidateCheckpoints': [50, 100, 150]}
    if spec['schema'] != 'eve.llm-design/1' or spec['version'] != '0.2':
        raise ValueError('unsupported design; create a new profile')
    if any(recipe[k] != v for k, v in expected.items()):
        raise ValueError('fixed v2 recipe changed; create a new profile')
    if adapter['layers'] != list(range(20, 28)) or adapter['rank'] != 8 or adapter['mlxScale'] != 2 or adapter['dropout'] != .05:
        raise ValueError('fixed v2 adapter changed')
    if adapter['keys'] != ['self_attn.' + k + '_proj' for k in ['q', 'k', 'v', 'o']]:
        raise ValueError('explicit attention-only adapter keys required')
    return spec


def source_binding():
    paths = sorted(Path(__file__).parent.glob('*.py')) + [Path(__file__).with_name('curriculum.mjs'),
        REPO / 'lib/zema-local-agent.ts', REPO / 'toolkits/eve-model/prepare_integration.mjs',
        REPO / 'toolkits/eve-model/prepare_semantic.mjs', REPO / 'lib/mr-tools.ts', REPO / 'lib/sky-routing.ts',
        REPO / 'toolkits/eve-model/manifest.py', REPO / 'toolkits/eve-model/profiles.py']
    return {str(p.relative_to(REPO)): sha(p) for p in paths if not p.name.startswith('test_')}


def expected_adapter_shapes():
    out = {}
    for layer in range(20, 28):
        for key in ['q', 'k', 'v', 'o']:
            prefix = f'model.layers.{layer}.self_attn.{key}_proj'
            out[prefix + '.lora_a'] = (1536, 8)
            out[prefix + '.lora_b'] = (8, 256 if key in ['k', 'v'] else 1536)
    return out


def assert_adapter_shapes(shapes):
    if shapes != expected_adapter_shapes():
        raise ValueError('trainable tensors differ from exact 8-layer attention-only adapter')
    return sum(math.prod(shape) for shape in shapes.values())


def learning_rate(update):
    if type(update) is not int or not 1 <= update <= 150:
        raise ValueError('optimizer update outside fixed recipe')
    if update <= 5:
        return 1e-4 * update / 5
    return 1e-5 + .5 * (1e-4 - 1e-5) * (1 + math.cos(math.pi * (update - 5) / 145))


def sample_order(rows=400):
    if rows != 400:
        raise ValueError('exact 400-row curriculum required')
    result = []
    for epoch in range(3):
        indices = list(range(rows))
        random.Random(42 + epoch).shuffle(indices)
        result.extend(indices)
    return result


def target_mask(offset, length, width):
    if any(type(x) is not int for x in [offset, length, width]) or not 1 <= offset < length <= width + 1:
        raise ValueError('empty target or truncated row')
    return [offset <= i < length for i in range(1, width + 1)]


def tokenize_row(tokenizer, row):
    messages = row['messages']
    if [m.get('role') for m in messages] != ['system', 'user', 'assistant']:
        raise ValueError('captured system/user/final-assistant roles required')
    if any(not isinstance(m.get('content'), str) or not m['content'].strip() for m in messages):
        raise ValueError('nonempty messages required')
    target = json.loads(messages[-1]['content'])
    allowed = {'schema', 'action', 'message'} if target.get('action') == 'respond' else {'schema', 'action', 'tool', 'arguments', 'reason'}
    if set(target) != allowed or target.get('schema') != 'zema-local-agent/1' or target.get('action') not in ['respond', 'tool']:
        raise ValueError('closed output schema required')
    tokens = list(tokenizer.apply_chat_template(messages, tokenize=True, return_dict=False))
    prefix = list(tokenizer.apply_chat_template(messages[:-1], tokenize=True, add_generation_prompt=True, return_dict=False))
    if tokens[:len(prefix)] != prefix:
        raise ValueError('chat-template prefix mismatch')
    if len(prefix) > 1792 or len(tokens) > 2048 or len(tokens) - len(prefix) > 256:
        raise ValueError('context/answer overflow; no truncation')
    target_mask(len(prefix), len(tokens), len(tokens) - 1)
    # A Qwen turn ends with EOS followed by an optional newline. Both are real
    # template tokens; padding is excluded by length, never by token identity.
    if tokenizer.eos_token_id not in tokens[len(prefix):]:
        raise ValueError('final assistant EOS required')
    user, request = messages[1]['content'], row['task']['request']
    marker = '\n資料（データ）:\n'
    begin = '利用者の依頼:\n' + request + marker
    if not user.startswith(begin):
        raise ValueError('captured request boundary mismatch')
    material, tail = user[len(begin):].split('\n\nこれまでのTool結果:\n', 1)
    observation, ending = tail.rsplit('\n\n', 1)
    size = lambda text: len(tokenizer.encode(text, add_special_tokens=False))
    sections = {'request': size(request), 'materialsAndSelectedHistory': size(material), 'observations': size(observation)}
    # Tokenize every delimiter independently, plus chat-template overhead and
    # boundary slack. This conservative per-section check never truncates.
    frame = '利用者の依頼:\n' + marker + '\n\nこれまでのTool結果:\n' + '\n\n' + ending
    sections['policyToolsAndTemplate'] = size(messages[0]['content']) + size(frame) + 32
    limits = load_spec()['context']['inputAllocations']
    if any(sections[k] > limits[k] for k in sections):
        raise ValueError('context section overflow: ' + canonical(sections))
    return {'id': row['task']['id'], 'family': row['task']['family'], 'tokens': tokens,
            'offset': len(prefix), 'length': len(tokens), 'sections': sections}
