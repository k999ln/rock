import copy
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from core import REPO, canonical, digest, sha, tokenize_row
from prepare import read_corpus


class PreparationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.corpus = Path(cls.temp.name) / 'corpus'
        subprocess.run(['node', '--experimental-strip-types', str(Path(__file__).with_name('curriculum.mjs')), str(cls.corpus)], check=True, capture_output=True, text=True)
        cls.original = {p.name: p.read_bytes() for p in cls.corpus.iterdir()}

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def setUp(self):
        for name, raw in self.original.items(): (self.corpus / name).write_bytes(raw)

    def mutate(self, split, change):
        path = self.corpus / (split + '.jsonl')
        rows = [json.loads(line) for line in path.read_text().splitlines()]
        change(rows)
        path.write_text(''.join(canonical(row) + '\n' for row in rows))
        manifest = json.loads((self.corpus / 'manifest.json').read_text())
        manifest['files'][path.name]['sha256'] = sha(path)
        (self.corpus / 'manifest.json').write_text(json.dumps(manifest))

    def test_reads_only_declared_train_validation_development(self):
        (self.corpus / 'sealed.jsonl').write_text('DO NOT PARSE: secret fixture marker')
        (self.corpus / 'retention.jsonl').write_text('DO NOT PARSE: secret fixture marker')
        try:
            data, manifest = read_corpus(self.corpus)
            self.assertEqual({k: len(v) for k, v in data.items()}, {'train': 400, 'validation': 80, 'development': 40})
            self.assertFalse(manifest['sealed']['read'])
        finally:
            (self.corpus / 'sealed.jsonl').unlink(); (self.corpus / 'retention.jsonl').unlink()

    def test_rejects_tampered_file_without_rehashed_manifest(self):
        with (self.corpus / 'train.jsonl').open('a') as stream: stream.write('{}\n')
        with self.assertRaisesRegex(ValueError, 'hash mismatch'): read_corpus(self.corpus)

    def test_requires_complete_source_manifest_and_authored_provenance(self):
        manifest = json.loads((self.corpus / 'manifest.json').read_text())
        manifest['sourceHashes'] = {}
        (self.corpus / 'manifest.json').write_text(json.dumps(manifest))
        with self.assertRaisesRegex(ValueError, 'provenance'): read_corpus(self.corpus)
        self.setUp()
        self.mutate('train', lambda rows: rows[0]['task']['provenance'].update(privateInput=True))
        with self.assertRaisesRegex(ValueError, 'provenance'): read_corpus(self.corpus)

    def test_rejects_duplicates_even_when_supplied_fingerprints_are_new(self):
        def change(rows):
            rows[1]['messages'] = copy.deepcopy(rows[0]['messages'])
            rows[1]['inputSha256'] = digest(canonical(rows[1]['messages'][:-1]).encode())
        self.mutate('train', change)
        with self.assertRaisesRegex(ValueError, 'duplicate'): read_corpus(self.corpus)

    def test_rejects_cross_split_family_leakage(self):
        first = json.loads((self.corpus / 'train.jsonl').read_text().splitlines()[0])['task']['family']
        def change(rows):
            for row in rows[:5]: row['task']['family'] = first
        self.mutate('validation', change)
        with self.assertRaisesRegex(ValueError, 'scenario leakage'): read_corpus(self.corpus)

    def test_rejects_changed_sources_and_unbalanced_categories(self):
        manifest = json.loads((self.corpus / 'manifest.json').read_text())
        manifest['sourceHashes']['lib/zema-local-agent.ts'] = '0' * 64
        (self.corpus / 'manifest.json').write_text(json.dumps(manifest))
        with self.assertRaisesRegex(ValueError, 'source changed'): read_corpus(self.corpus)
        self.setUp()
        self.mutate('train', lambda rows: rows[0]['task'].update(category='unexpected'))
        with self.assertRaisesRegex(ValueError, 'coverage'): read_corpus(self.corpus)

    def test_tokenizer_rejects_overflow_prefix_shift_and_missing_eos(self):
        row = json.loads((self.corpus / 'train.jsonl').read_text().splitlines()[0])
        class FakeTokenizer:
            eos_token_id = 9
            def encode(self, text, add_special_tokens=False): return [1] * (len(text) // 10)
            def apply_chat_template(self, messages, **kwargs):
                return [1] * 100 if kwargs.get('add_generation_prompt') else [1] * 100 + [2, 9]
        tokenized = tokenize_row(FakeTokenizer(), row)
        self.assertEqual((tokenized['offset'], tokenized['length']), (100, 102))
        class Overflow(FakeTokenizer):
            def apply_chat_template(self, messages, **kwargs):
                return [1] * 1800 if kwargs.get('add_generation_prompt') else [1] * 1800 + [2, 9]
        class Shift(FakeTokenizer):
            def apply_chat_template(self, messages, **kwargs):
                return [1] * 100 if kwargs.get('add_generation_prompt') else [2] * 100 + [2, 9]
        class MissingEos(FakeTokenizer):
            eos_token_id = 999
        for tokenizer, message in [(Overflow(), 'overflow'), (Shift(), 'prefix mismatch'), (MissingEos(), 'EOS')]:
            with self.assertRaisesRegex(ValueError, message): tokenize_row(tokenizer, row)


if __name__ == '__main__': unittest.main()
