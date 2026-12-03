import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
from train import supervise


def normal(_):
    return {'sampleAgeSeconds': 0, 'vmPressureLevel': 1,
            'freeInactiveSpeculativeBytes': 8 * 1024**3, 'diskFreeBytes': 30 * 1024**3}


class SupervisorTests(unittest.TestCase):
    def test_resource_rejection_reaps_only_owned_child(self):
        with tempfile.TemporaryDirectory() as td:
            result = supervise([sys.executable, '-c', 'import time; time.sleep(30)'], Path(td), 'fixture', 30,
                               sampler=lambda _: {**normal(None), 'vmPressureLevel': 2})
            self.assertTrue(result['reaped'])
            self.assertIn('memory pressure', result['stopReason'])
            with self.assertRaises(ProcessLookupError): os.kill(result['ownedChildPid'], 0)

    def test_signal_during_launch_is_preserved_and_handlers_restored(self):
        original = subprocess.Popen
        prior = signal.getsignal(signal.SIGTERM)
        def start(*args, **kwargs):
            child = original(*args, **kwargs)
            os.kill(os.getpid(), signal.SIGTERM)
            return child
        with tempfile.TemporaryDirectory() as td, patch.object(subprocess, 'Popen', start):
            result = supervise([sys.executable, '-c', 'import time; time.sleep(30)'], Path(td), 'fixture', 30, sampler=normal)
        self.assertTrue(result['reaped'])
        self.assertEqual(result['stopReason'], f'owner_signal_{signal.SIGTERM}')
        self.assertIs(signal.getsignal(signal.SIGTERM), prior)
        with self.assertRaises(ProcessLookupError): os.kill(result['ownedChildPid'], 0)

    def test_launch_failure_and_deadline_are_not_success(self):
        with tempfile.TemporaryDirectory() as td:
            result = supervise(['/nonexistent/eve-synthetic-executable'], Path(td), 'missing', 30, sampler=normal)
            self.assertFalse(result['reaped']); self.assertIsNone(result['exitCode'])
            self.assertIn('FileNotFoundError', result['stopReason'])
            result = supervise([sys.executable, '-c', 'import time; time.sleep(30)'], Path(td), 'deadline', 0, sampler=normal)
            self.assertTrue(result['reaped'])
            self.assertIn('wall limit', result['stopReason'])


if __name__ == '__main__': unittest.main()
