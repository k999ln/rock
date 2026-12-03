import copy
import json
import math
from pathlib import Path
import tempfile
import unittest
from accounting import Ledger
from core import (LIMITS, assert_adapter_shapes, atomic_json, expected_adapter_shapes,
                  learning_rate, load_spec, sample_order, sha, target_mask)
from engine import run_phase, validate_resume
from train import resource_problem, candidate_probe_check


class FixtureBackend:
    """Scalar fixture only: tests orchestration/accounting, never model quality."""
    def __init__(self, fail_at=None):
        self.ids, self.accum, self.state = [], [], 0.0
        self.fail_at = fail_at

    def micro(self, row):
        if len(self.ids) == self.fail_at:
            raise RuntimeError('injected crash after reservation')
        self.ids.append(row['id'])
        self.accum.append(row['value'])
        return 1.0

    def update(self, update):
        assert len(self.accum) == 8
        self.state += sum(self.accum) / 8 * learning_rate(update)
        self.accum = []
        return {'learningRate': learning_rate(update)}

    def validation(self, row):
        return 2.0 + row['value'] / 1000

    def save(self, directory, metadata):
        directory.mkdir()
        atomic_json(directory / 'checkpoint.json', {**metadata, 'fixtureState': self.state})
        return sha(directory / 'checkpoint.json')

    def restore(self, directory, binding):
        data = json.loads((Path(directory) / 'checkpoint.json').read_text())
        self.state = data['fixtureState']
        return data


ROWS = {'train': [{'id': str(i), 'value': i} for i in range(400)],
        'validation': [{'id': 'v' + str(i), 'value': i} for i in range(80)]}


class AdaptTests(unittest.TestCase):
    def test_exact_attention_adapter_and_recipe(self):
        spec = load_spec()
        shapes = expected_adapter_shapes()
        self.assertEqual(len(shapes), 64)
        self.assertEqual(assert_adapter_shapes(shapes), 622592)
        wrong = {**shapes, 'model.layers.27.mlp.up_proj.lora_a': (1536, 8)}
        with self.assertRaisesRegex(ValueError, 'attention-only'):
            assert_adapter_shapes(wrong)
        self.assertEqual(spec['adapt']['adapter']['mlxScale'], 2)
        self.assertEqual(LIMITS['trainingSlots'], (8 + 150) * 8 * 2048)

    def test_sampler_full_coverage_and_update_scheduler(self):
        order = sample_order()
        self.assertEqual(order, sample_order())
        for epoch in range(3):
            self.assertEqual(sorted(order[epoch * 400:(epoch + 1) * 400]), list(range(400)))
        self.assertNotEqual(order[:400], order[400:800])
        self.assertAlmostEqual(learning_rate(1), 2e-5)
        self.assertAlmostEqual(learning_rate(5), 1e-4)
        self.assertAlmostEqual(learning_rate(150), 1e-5)
        self.assertTrue(all(learning_rate(i) >= learning_rate(i + 1) for i in range(5, 150)))
        for bad in [0, 151, True]:
            with self.assertRaises(ValueError): learning_rate(bad)

    def test_mask_first_answer_eos_and_padding_with_different_lengths(self):
        self.assertEqual(target_mask(2, 4, 5), [False, True, True, False, False])
        self.assertEqual(target_mask(2047, 2048, 2047)[-1], True)
        for values in [(3, 3, 5), (0, 3, 5), (2, 7, 5)]:
            with self.assertRaises(ValueError): target_mask(*values)

    def test_unknown_consumption_survives_reopen_and_cannot_replay(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / 'run'
            ledger = Ledger(root, {'fixed': 'identity'}, create=True)
            ledger.start_phase('probe')
            ledger.begin('probe', 'train', 0)
            ledger.stop('probe'); ledger.close()
            ledger = Ledger(root, {'fixed': 'identity'})
            try:
                self.assertEqual(ledger.snapshot()['phases'][0]['chargedUpdates'], 8)
                self.assertEqual(ledger.snapshot()['unknownOperations'], 1)
                with self.assertRaisesRegex(ValueError, 'unknown'): ledger.start_phase('probe', resume=True)
                with self.assertRaises(ValueError): ledger.start_phase('probe')
                with self.assertRaises(ValueError): ledger.start_phase('candidate')
            finally: ledger.close()
            with self.assertRaises(ValueError): Ledger(root, {'fixed': 'changed'})

    def test_budget_deadline_clock_and_legacy_session_reject(self):
        with tempfile.TemporaryDirectory() as td:
            clock = [10000]
            root = Path(td) / 'run'
            ledger = Ledger(root, {}, create=True, now=lambda: clock[0])
            ledger.start_phase('probe')
            for stamp in [9999, 17200]:
                clock[0] = stamp
                with self.assertRaisesRegex(ValueError, 'deadline/clock'): ledger.begin('probe', 'train', 0)
            ledger.close()
            atomic_json(root / 'session.json', {})
            with self.assertRaisesRegex(ValueError, 'v2 session'): Ledger(root, {})

    def test_full_fixture_engine_has_exact_updates_epochs_validation_and_no_probe_reuse(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / 'run'; binding = {'id': 'fixture'}
            ledger = Ledger(root, binding, create=True)
            try:
                ledger.start_phase('probe')
                probe = FixtureBackend()
                run_phase(root, 'probe', binding, ROWS, ledger, probe)
                ledger.stop('probe', completed=True)
                ledger.start_phase('candidate')
                candidate = FixtureBackend()
                result = run_phase(root, 'candidate', binding, ROWS, ledger, candidate)
                ledger.stop('candidate', completed=True)
                self.assertEqual(len(candidate.ids), 1200)
                for epoch in range(3): self.assertEqual(set(candidate.ids[epoch * 400:(epoch + 1) * 400]), {str(i) for i in range(400)})
                expected = sum(sum(ROWS['train'][i]['value'] for i in sample_order()[n * 8:n * 8 + 8]) / 8 * learning_rate(n + 1) for n in range(150))
                self.assertAlmostEqual(candidate.state, expected)
                self.assertEqual([v['completedUpdates'] for v in result['validation']], [50, 100, 150])
                self.assertFalse(result['probeWeightsReused']); self.assertFalse(result['qualityAccepted'])
                snap = ledger.snapshot()
                self.assertEqual(sum(p['chargedUpdates'] for p in snap['phases']), 158)
                self.assertEqual(sum(p['chargedTrainingSlots'] for p in snap['phases']), 2588672)
                self.assertEqual(snap['validationBatchesCharged'], 320)
                with self.assertRaises(ValueError): ledger.start_phase('candidate')
                with self.assertRaises(ValueError): ledger.begin('candidate', 'train', 1200)
            finally: ledger.close()

    def test_crash_after_reservation_blocks_resume_at_older_checkpoint(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / 'run'; binding = {'id': 'fixture'}
            ledger = Ledger(root, binding, create=True)
            try:
                ledger.start_phase('probe')
                with self.assertRaisesRegex(RuntimeError, 'injected'):
                    run_phase(root, 'probe', binding, ROWS, ledger, FixtureBackend(fail_at=9))
                record = json.loads((root / 'probe/update-001/checkpoint.json').read_text())
                self.assertEqual(ledger.counts('probe'), {'train': 10, 'validation': 80, 'pending': 1})
                with self.assertRaisesRegex(ValueError, 'unknown consumption'):
                    validate_resume(record, ledger.counts('probe'), binding, 'probe')
            finally: ledger.close()

    def test_resume_at_exact_complete_boundary_preserves_scalar_state_and_accounting(self):
        class BoundaryStop(FixtureBackend):
            def save(self, directory, metadata):
                result = super().save(directory, metadata)
                if metadata['completedUpdates'] == 3:
                    raise InterruptedError('after durable checkpoint before pointer')
                return result
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / 'run'; binding = {'id': 'fixture'}
            ledger = Ledger(root, binding, create=True)
            try:
                ledger.start_phase('probe')
                with self.assertRaises(InterruptedError): run_phase(root, 'probe', binding, ROWS, ledger, BoundaryStop())
                ledger.stop('probe')
                checkpoint = root / 'probe/update-003'
                ledger.start_phase('probe', resume=True)
                resumed = FixtureBackend()
                run_phase(root, 'probe', binding, ROWS, ledger, resumed, resume=checkpoint)
                ledger.stop('probe', completed=True)
                expected = sum(sum(ROWS['train'][i]['value'] for i in sample_order()[n * 8:n * 8 + 8]) / 8 * learning_rate(n + 1) for n in range(8))
                self.assertAlmostEqual(resumed.state, expected)
                self.assertEqual(len(resumed.ids), 5 * 8)
                self.assertEqual(ledger.counts('probe'), {'train': 64, 'validation': 80, 'pending': 0})
            finally: ledger.close()

    def test_resource_guards_have_distinct_admission_runtime_and_stale_limits(self):
        sample = {'sampleAgeSeconds': .1, 'vmPressureLevel': 1, 'freeInactiveSpeculativeBytes': 6 * 1024**3, 'diskFreeBytes': 20 * 1024**3}
        self.assertIsNone(resource_problem(sample, admission=True))
        self.assertIsNotNone(resource_problem({**sample, 'vmPressureLevel': 2}))
        self.assertIsNotNone(resource_problem({**sample, 'sampleAgeSeconds': 3}))
        smaller = {**sample, 'freeInactiveSpeculativeBytes': 3 * 1024**3}
        self.assertIsNone(resource_problem(smaller))
        self.assertIsNotNone(resource_problem(smaller, admission=True))
        self.assertIsNotNone(resource_problem(sample, rss=6 * 1024**3 + 1))


if __name__ == '__main__':
    unittest.main()
