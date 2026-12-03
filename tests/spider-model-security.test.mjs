import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { inspectProgram } from '../toolkits/spider-guard/program-inspector.mjs';
import { inspectModelArtifact } from '../toolkits/spider-guard/model-inspector.mjs';
import { refactorNoahRegistration } from '../lib/noah-registration-refactor.ts';
import { refactorUploadProject } from '../scripts/noah-upload-refactor.mjs';
import { writeNoahArchive } from '../lib/noah-source-archive.ts';
const bytes = value => new TextEncoder().encode(value);
const zip = files => writeNoahArchive(Object.entries(files).map(([name, value]) => ({ name, bytes: value, os: 0, attrs: 0 })));

void test('model formats and spoofed extensions are reported without loading them', () => {
  for (const [name, input] of [
    ['weights.pkl', bytes('inert')], ['checkpoint.pt', bytes('inert')], ['pytorch_model.bin', bytes('inert')],
    ['image.png', new Uint8Array([0x80, 4, 0x4e, 0x2e])], ['readme.txt', bytes('MZ synthetic')],
    ['model.gguf', bytes('\x7fELF fixture')], ['data.bin.txt', new Uint8Array([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])],
    ['model.safetensors', bytes('inert')],
  ]) assert.ok(inspectModelArtifact(name, input).some(f => f.rule.startsWith('model.')), name);
});

void test('Python model loaders, common aliases and unsafe switches are detected; strings and comments are inert', () => {
  for (const source of [
    'pickle.load(file)', 'import pickle as p\np.loads(data)', 'from pickle import loads as restore\nrestore(data)',
    'joblib.load(file)', 'import torch as t\nt.load(file)', 'torch.load(file, weights_only=False)',
    'AutoModel.from_pretrained(repo, trust_remote_code=True)', 'load_model(file, safe_mode=False)',
  ]) assert.ok(inspectProgram(source, { language: 'python' }).findings.some(f => f.rule.startsWith('model.')), source);
  for (const source of ['# pickle.load(file)\nx = "trust_remote_code=True"', 'torch.load(file, weights_only=True)'])
    assert.ok(!inspectProgram(source, { language: 'python' }).findings.some(f => f.rule.startsWith('model.')));
});

void test('dangerous model code/config and hidden ZIP artifacts are held before refactor, validation or model dispatch', async () => {
  for (const files of [
    { 'agent.py': bytes('import pickle\nresult = pickle.load(file)') },
    { 'config.json': bytes('{"auto_map":{"AutoModel":"model.Custom"}}'), 'agent.js': bytes('export const x = 1;') },
    { 'nested/weights.pkl': bytes('inert'), 'agent.js': bytes('export const x = 1;') },
  ]) {
    const input = zip(files);
    const saved = await refactorNoahRegistration('agent.zip', input);
    assert.deepEqual(saved.bytes, input);
    assert.ok(saved.report.spider.after.findings.some(f => f.rule.startsWith('model.')));
    const result = await refactorUploadProject({ name: 'agent.zip', bytes: input, signal: new AbortController().signal,
      propose: () => assert.fail('model must not receive unsafe loader'), validate: () => assert.fail('unsafe loader must not execute'),
    });
    assert.deepEqual(result.bytes, input);
    assert.equal(result.report.status, 'unsupported');
  }
});

void test('model candidate introducing remote-code execution cannot be accepted', async () => {
  const input = bytes('def f(): return 1');
  const result = await refactorNoahRegistration('agent.py', input, async () => ({ bytes: bytes('m = load(trust_remote_code=True)'), report: {
    engine: 'noah-project-refactor/1', status: 'refactored', validation: 'fixed_tests', changes: [], message: 'injected test receipt',
  } }));
  assert.equal(result.report.status, 'failed');
  assert.deepEqual(result.bytes, input);
});

void test('GGUF intake, reuse and inference refuse malformed models without deserializing or executing them', () => {
  const result = spawnSync('python3', ['tests/test_spider_model_security.py'], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 0, result.stderr);
});
