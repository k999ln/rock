"""Model intake tests use inert bytes, never downloaded malware or deserialization."""
import hashlib
import importlib.util
import json
from pathlib import Path
import runpy
import struct
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / filename)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result

w = module('model_test_worker', 'toolkits/sky-linux-local/worker.py')
p = module('model_test_prepare', 'toolkits/sky-linux-local/prepare-pixel.py')
fixture = runpy.run_path(str(ROOT / 'tests/fixtures/gguf-fixture.py'))['minimal_gguf']

class ModelSecurityTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.file = self.root / 'model.gguf'

    def check(self, data):
        self.file.write_bytes(data)
        return w.inspect_gguf(self.file)

    def test_data_only_format_and_every_truncated_header_are_rejected(self):
        for payload in [b'\x80\x04N.', b'MZ\0\0', b'\x7fELF', b'7z\xbc\xaf\x27\x1c', b'PK\x03\x04']:
            with self.subTest(payload=payload), self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                self.check(payload + b'\0' * 1024)
        for size in range(64):
            with self.subTest(size=size), self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                self.check(fixture()[:size])

    def test_valid_structure_does_not_claim_malware_free(self):
        result = self.check(fixture())
        self.assertEqual(result['status'], 'structure_checked')
        self.assertEqual(result['bytes'], 1024)
        self.assertEqual(result['tensors'], 1)
        self.assertNotIn('safe', result)

    def test_version_counts_shapes_types_offsets_and_trailing_data_fail_closed(self):
        # Fixture tensor descriptor starts at byte 24: name, ndim, shape, type, offset.
        edits = [(4, '<I', 99), (8, '<Q', 100001), (16, '<Q', 100001),
                 (24, '<Q', 2**63), (39, '<I', 5), (43, '<Q', 2**63),
                 (51, '<I', 999), (55, '<Q', 1), (55, '<Q', 1024)]
        for offset, fmt, value in edits:
            data = bytearray(fixture()); struct.pack_into(fmt, data, offset, value)
            with self.subTest(offset=offset), self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                self.check(data)
        with self.assertRaisesRegex(ValueError, 'TRAILING_DATA'):
            self.check(fixture() + b'\0' * 64)

    def test_duplicate_metadata_and_array_limits_do_not_allocate_unbounded_input(self):
        key = b'fixture'
        entry = struct.pack('<Q', len(key)) + key + struct.pack('<II', 4, 1)
        header = b'GGUF' + struct.pack('<IQQ', 3, 1, 2)
        with self.assertRaisesRegex(ValueError, 'METADATA_KEY_INVALID'):
            self.check(header + entry + entry)
        for kind, count in [(8, 2000001), (9, 1), (4, 2**63)]:
            data = b'GGUF' + struct.pack('<IQQ', 3, 1, 1)
            data += struct.pack('<Q', len(key)) + key + struct.pack('<IIQ', 9, kind, count)
            with self.assertRaisesRegex(ValueError, 'ARRAY_UNSUPPORTED_OR_LIMIT'):
                self.check(data)

    def test_overlapping_tensor_spans_are_rejected(self):
        def tensor(name):
            return struct.pack('<Q', len(name)) + name + struct.pack('<IQIQ', 1, 8, 0, 0)
        data = b'GGUF' + struct.pack('<IQQ', 3, 2, 0) + tensor(b'a') + tensor(b'b')
        data += b'\0' * (-len(data) % 32) + b'\0' * 32
        with self.assertRaisesRegex(ValueError, 'TENSOR_RANGE_INVALID'):
            self.check(data)

    def test_symlink_is_not_followed(self):
        real = self.root / 'original'; real.write_bytes(fixture())
        self.file.symlink_to(real)
        with self.assertRaises(OSError):
            w.inspect_gguf(self.file)
        self.assertEqual(real.read_bytes(), fixture())

    def test_matching_hash_of_broken_cached_model_does_not_skip_inspection(self):
        folder = self.root / 'models/fixture'; folder.mkdir(parents=True)
        data = b'GGUF' + b'x' * 1020
        target = folder / 'model.gguf'; target.write_bytes(data)
        model = {'id': 'fixture', 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
        with patch.object(p, 'ROOT', self.root), patch.object(p.urllib.request, 'build_opener') as fetch:
            with self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                p.acquire(model, self.root)
            fetch.assert_not_called()
        self.assertEqual(target.read_bytes(), data)
        self.assertFalse((folder / 'model.part').exists())

    def test_broken_new_download_never_promotes_partial_model(self):
        dist = self.root / 'distribution'; dist.mkdir()
        data = b'GGUF' + b'x' * 1020
        (dist / 'model.gguf').write_bytes(data)
        model = {'id': 'fixture', 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
        with patch.object(p, 'ROOT', self.root), patch.object(p.urllib.request, 'build_opener') as fetch:
            with self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                p.acquire(model, dist)
            fetch.assert_not_called()
        self.assertFalse((self.root / 'models/fixture/model.gguf').exists())
        self.assertFalse((self.root / 'models/fixture/model.part').exists())

    def test_inference_never_starts_when_hash_matches_but_format_is_unsafe(self):
        data = b'\x80\x04N.' + b'\0' * 1020
        self.file.write_bytes(data)
        digest = hashlib.sha256(data).hexdigest()
        (self.root / 'runtime-lock.json').write_text(json.dumps({'directory': 'fixture', 'model': {'id': 'fixture', 'bytes': len(data), 'sha256': digest}}))
        with patch.object(w, 'ROOT', self.root), patch.object(w.subprocess, 'Popen') as spawn:
            with self.assertRaisesRegex(ValueError, 'SPIDER_MODEL_'):
                w.run({'jobId': 'a' * 36, 'input': 'fixture', 'instructions': 'draft', 'modelSha256': digest})
            spawn.assert_not_called()

if __name__ == '__main__':
    unittest.main()
