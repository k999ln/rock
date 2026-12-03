import concurrent.futures
import json
from pathlib import Path
import tempfile
import time
import unittest
from gateway import Ledger, validate_payload


class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.profile = {'model': 'eve', 'maxOutputTokens': 16, 'maxInputBytes': 50,
                        'expiresAt': int(time.time()*1000)+10000, 'maxRuns': 1}
        self.config = {'profile': self.profile, 'tokenSha256': 'pinned'}
        self.body = {'model': 'eve', 'messages': [{'role': 'system', 'content': 'role'},
                     {'role': 'user', 'content': 'input'}], 'max_tokens': 16, 'stream': False}

    def test_unknown_is_durable_and_never_frees_allowance(self):
        ledger = Ledger(self.root, self.config)
        self.assertIsNone(ledger.reserve('a', self.body, self.profile))
        ledger = Ledger(self.root, self.config)
        self.assertEqual(ledger.reserve('a', self.body, self.profile)['error'], 'unconfirmed')
        with self.assertRaises(ValueError): ledger.reserve('b', self.body, self.profile)
        with self.assertRaises(ValueError): ledger.reserve('a', {**self.body, 'max_tokens': 15}, self.profile)
        ledger.finish('a', {'id': 'a', 'usage': {'total_tokens': 20}})
        self.assertEqual(ledger.reserve('a', self.body, self.profile)['usage']['total_tokens'], 20)

    def test_limit_is_atomic_across_connections(self):
        ledger = Ledger(self.root, self.config)
        def attempt(i):
            try: ledger.reserve(str(i), self.body, self.profile); return True
            except ValueError: return False
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            self.assertEqual(sum(pool.map(attempt, range(8))), 1)

    def test_restart_cannot_raise_limits_or_rotate_identity(self):
        Ledger(self.root, self.config)
        for updated in [{'profile': {**self.profile, 'maxRuns': 8}, 'tokenSha256': 'pinned'},
                        {**self.config, 'tokenSha256': 'changed'}]:
            with self.assertRaises(ValueError): Ledger(self.root, updated)

    def test_expired_lease_rejects_new_but_reads_old(self):
        ledger = Ledger(self.root, self.config); ledger.reserve('a', self.body, self.profile)
        expired = {**self.profile, 'expiresAt': 0}
        self.assertEqual(ledger.reserve('a', self.body, expired)['error'], 'unconfirmed')
        with self.assertRaises(ValueError): ledger.reserve('b', self.body, expired)

    def test_tool_arbitrary_model_role_and_limit_injection_reject(self):
        validate_payload(self.body, self.profile)
        for changed in [dict(model='other'), dict(tools=[]), dict(stream=True), dict(max_tokens=True),
                        dict(max_tokens=17), dict(messages=[]),
                        dict(messages=[{'role':'system','content':'x'*51},{'role':'user','content':'a'}]),
                        dict(messages=[{'role':'system','content':'role'},{'role':'assistant','content':'a'}])]:
            with self.assertRaises(ValueError): validate_payload({**self.body, **changed}, self.profile)


if __name__ == '__main__': unittest.main()
