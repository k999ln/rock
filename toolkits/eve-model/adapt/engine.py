"""Finite training orchestration, independently testable with a numeric fixture."""
from __future__ import annotations
import json
import math
from pathlib import Path
import time
from core import (LOSS_ID, PROFILE, RUNTIME, SPEC_PATH, atomic_json, canonical, digest,
                  load_spec, sample_order, sha, source_binding, target_mask)
from prepare import base_binding


def prepared_binding(data, base, *, check_weights=False):
    data = Path(data)
    manifest = json.loads((data / 'manifest.json').read_text())
    if manifest.get('schema') != 'eve.adapt-prepared/2' or manifest.get('profile') != PROFILE:
        raise ValueError('prepared v2 dataset required')
    if manifest['designSha256'] != sha(SPEC_PATH) or manifest['sources'] != source_binding():
        raise ValueError('design/source changed; regenerate preparation')
    identity = base_binding(base, weights=check_weights)
    compare = {**identity, 'files': {k: v for k, v in identity['files'].items() if k != 'model.safetensors'}}
    if manifest['base'] != compare:
        raise ValueError('prepared base/tokenizer binding changed')
    rows = {}
    seen = set()
    for split, count in [('train', 400), ('validation', 80)]:
        name = split + '.jsonl'
        if sha(data / name) != manifest['files'][name]['sha256']:
            raise ValueError('prepared data changed')
        values = [json.loads(line) for line in (data / name).read_text().splitlines()]
        if len(values) != count:
            raise ValueError('prepared split size changed')
        for row in values:
            if row['id'] in seen or row['length'] != len(row['tokens']) or not 1 <= row['offset'] <= 1792 or row['length'] - row['offset'] > 256:
                raise ValueError('invalid prepared row')
            if any(type(t) is not int or not 0 <= t < 151936 for t in row['tokens']):
                raise ValueError('invalid token ID')
            target_mask(row['offset'], row['length'], 2047)
            seen.add(row['id'])
        rows[split] = values
    binding = {'schema': 'eve.adapt-binding/2', 'profile': PROFILE, 'lossId': LOSS_ID,
               'designSha256': sha(SPEC_PATH), 'preparedSha256': sha(data / 'manifest.json'),
               'base': identity, 'sources': source_binding(), 'runtime': RUNTIME,
               'chatTemplateSha256': manifest['chatTemplateSha256']}
    return binding, rows


def validate_resume(record, counts, binding, phase):
    if record.get('binding') != binding or record.get('phase') != phase or record.get('accumulatedMicrobatches') != 0:
        raise ValueError('resume binding/phase mismatch')
    update = record.get('completedUpdates')
    if type(update) is not int or not 1 <= update <= (8 if phase == 'probe' else 150):
        raise ValueError('invalid completed update')
    if counts != {'train': update * 8, 'validation': record['validationBatches'], 'pending': 0}:
        raise ValueError('uncheckpointed or unknown consumption remains charged; cannot replay')
    if record['samplerCursor'] != update * 8 or record['samplerSha256'] != digest(canonical(sample_order()).encode()):
        raise ValueError('sampler cursor/order mismatch')


def run_phase(root, phase, binding, rows, ledger, backend, *, resume=None, clock=time.monotonic):
    root = Path(root)
    checkpoint_root = root / phase
    checkpoint_root.mkdir(exist_ok=True)
    total = 8 if phase == 'probe' else 150
    order = sample_order()
    history, validations, complete, val_count = [], [], 0, 0
    started = clock()
    if resume is not None:
        record = json.loads((Path(resume) / 'checkpoint.json').read_text())
        validate_resume(record, ledger.counts(phase), binding, phase)
        backend.restore(resume, binding)
        complete, val_count = record['completedUpdates'], record['validationBatches']
        history, validations = record['history'], record['validation']
    elif ledger.counts(phase) != {'train': 0, 'validation': 0, 'pending': 0}:
        raise ValueError('fresh phase cannot reuse consumed operations')

    def validate(stage):
        nonlocal val_count
        values, times = [], []
        for row in rows['validation']:
            key = ledger.begin(phase, 'validation', val_count)
            tick = clock()
            value = backend.validation(row)
            if not math.isfinite(value):
                raise ValueError('nonfinite validation metric')
            times.append(clock() - tick)
            values.append(value)
            ledger.finish(key)
            val_count += 1
        validations.append({'stage': stage, 'rows': 80, 'rowMeanLoss': sum(values) / len(values),
                            'maxBatchSeconds': max(times), 'completedUpdates': complete})

    if phase == 'probe' and not resume:
        validate('base_before_probe')
    for update in range(complete + 1, total + 1):
        tick, losses = clock(), []
        for micro in range(8):
            cursor = (update - 1) * 8 + micro
            key = ledger.begin(phase, 'train', cursor)
            value = backend.micro(rows['train'][order[cursor]])
            if not math.isfinite(value):
                raise ValueError('nonfinite training metric')
            losses.append(value)
            ledger.finish(key)
        metrics = backend.update(update)
        complete = update
        history.append({'update': update, 'loss': sum(losses) / 8, **metrics})
        if phase == 'candidate' and update % 50 == 0:
            validate('epoch_' + str(update // 50))
        metadata = {'schema': 'eve.adapt-checkpoint/2', 'binding': binding, 'phase': phase,
                    'completedUpdates': update, 'samplerCursor': update * 8,
                    'samplerSha256': digest(canonical(order).encode()), 'accumulatedMicrobatches': 0,
                    'validationBatches': val_count, 'history': history, 'validation': validations,
                    'qualityAccepted': False}
        destination = checkpoint_root / f'update-{update:03d}'
        checkpoint_sha = backend.save(destination, metadata)
        history[-1]['updateAndSaveSeconds'] = clock() - tick
        # A stopped run is resumable only when this pointer and the ledger match.
        atomic_json(root / (phase + '-latest.json'), {'directory': str(destination.relative_to(root)),
                    'checkpointSha256': checkpoint_sha, 'completedUpdates': update})
    receipt = {'schema': 'eve.adapt-phase-result/2', 'phase': phase, 'binding': binding,
               'completedUpdates': complete, 'validation': validations, 'history': history,
               'elapsedSecondsThisProcess': clock() - started, 'qualityAccepted': False,
               'probeWeightsReused': False, 'checkpoints': [8] if phase == 'probe' else [50, 100, 150]}
    atomic_json(root / (phase + '-result.json'), receipt)
    return receipt
