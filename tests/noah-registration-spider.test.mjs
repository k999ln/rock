import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectNoahSource, noahInspectionAllowsChange } from '../lib/noah-source-inspection.ts';
import { refactorNoahRegistration } from '../lib/noah-registration-refactor.ts';
import { refactorUploadProject } from '../scripts/noah-upload-refactor.mjs';
import { writeNoahArchive } from '../lib/noah-source-archive.ts';
import { noahSha256 } from '../lib/noah-agent-upload.ts';

const encode = text => new TextEncoder().encode(text);
const zip = files => writeNoahArchive(Object.entries(files).map(([name, text]) => ({ name, bytes: encode(text), os: 0, attrs: 0 })));
const secret = 'ghp_' + 'a'.repeat(36); // synthetic detection fixture, never a credential
const clean = 'export function check(x) { if (x) return true; else return false; }';

void test('registration inspects both versions and automatically normalizes supported source', async () => {
  const bytes = encode(clean), result = await refactorNoahRegistration('agent.js', bytes);
  assert.equal(result.report.status, 'refactored');
  assert.match(new TextDecoder().decode(result.bytes), /return !!\(x\)/);
  assert.equal(result.report.spider.before.sha256, await noahSha256(bytes));
  assert.equal(result.report.spider.after.sha256, await noahSha256(result.bytes));
  assert.equal(result.report.spider.decision, 'accepted');
  assert.equal(result.report.validation, 'syntax');
  assert.equal((await refactorNoahRegistration('agent.js', result.bytes)).report.status, 'unchanged');
});

void test('secret candidates keep the original and metadata never includes matching values', async () => {
  const bytes = encode(`const token = '${secret}';\n${clean}`);
  const result = await refactorNoahRegistration('agent.js', bytes);
  assert.deepEqual(result.bytes, bytes);
  assert.ok(result.report.spider.after.counts.secret > 0);
  assert.ok(!JSON.stringify(result.report).includes(secret));
  assert.equal(result.report.changes.length, 0);
});

void test('ZIP scanning includes metadata and unknown text, marks nested archives/binary/oversized/empty inputs incomplete', async () => {
  for (const name of ['README.md', 'settings.weird']) {
    const report = await inspectNoahSource('agent.zip', zip({ 'agent.js': clean, [name]: secret }));
    assert.ok(report.counts.secret > 0);
    assert.ok(report.findings.some(f => f.file === name));
  }
  for (const [name, bytes] of [
    ['nested.zip', zip({ 'inner.zip': 'PK fake nested archive' })],
    ['binary.js', new Uint8Array([255, 0, 255])],
    ['huge.js', encode(' '.repeat(65537))],
    ['lines.js', encode('// x\n'.repeat(2001))],
    ['empty.zip', zip({})],
    ['unknown.rb', encode('puts "hello"')],
  ]) {
    const result = await refactorNoahRegistration(name, bytes);
    assert.equal(result.report.spider.after.coverageLimited, true, name);
    assert.deepEqual(result.bytes, bytes);
    assert.notEqual(result.report.status, 'refactored');
  }
});

void test('truncated findings cannot trigger auto-adoption', async () => {
  const bytes = zip(Object.fromEntries(Array.from({ length: 4 }, (_, i) => [`part${i}.js`, 'eval(input);\n'.repeat(100)])));
  const report = await inspectNoahSource('agent.zip', bytes);
  assert.equal(report.coverageLimited, true);
  assert.ok(report.findings.length <= 200);
  assert.equal(noahInspectionAllowsChange(report, report), false);
});

void test('server re-inspects receipt bytes instead of trusting supplied clean reports', async () => {
  const bytes = encode(clean);
  for (const candidate of [`eval(input);\n${clean}`, `const key='${secret}';\n${clean}`, 'x'.repeat(65537)]) {
    const result = await refactorNoahRegistration('agent.js', bytes, async () => ({ bytes: encode(candidate), report: {
      engine: 'noah-project-refactor/1', status: 'refactored', validation: 'fixed_tests', message: 'mock', changes: [], spider: { after: { counts: { total: 0 } } },
    } }));
    assert.deepEqual(result.bytes, bytes);
    assert.equal(result.report.status, 'failed');
    assert.equal(result.report.spider.decision, 'retained_original');
    assert.equal(result.report.spider.after.sha256, await noahSha256(bytes));
    assert.equal(result.report.changes.length, 0);
  }
});

void test('comparison is file/rule specific, tolerates shifted lines, and does not mistake fewer total findings for safety', async () => {
  const a = await inspectNoahSource('agent.zip', zip({ 'a.js': 'eval(x); eval(y);', 'b.js': clean }));
  const b = await inspectNoahSource('agent.zip', zip({ 'a.js': clean, 'b.js': 'eval(z);' }));
  assert.ok(b.counts.total < a.counts.total);
  assert.equal(noahInspectionAllowsChange(a, b), false);
  const shifted = await inspectNoahSource('agent.zip', zip({ 'a.js': '\n\neval(x); eval(y);', 'b.js': clean }));
  assert.equal(noahInspectionAllowsChange(a, shifted), true);
});

const project = source => zip({ 'agent.js': source, 'agent.test.mjs': 'import "./agent.js";' });
const signal = () => new AbortController().signal;
void test('fixed-test pipeline sends findings to proposer and independently rescans its changes', async () => {
  const bytes = project('export const parse = input => eval(input);');
  let validationCalls = 0; const stages = [];
  const result = await refactorUploadProject({ name: 'agent.zip', bytes, signal: signal(), onStage: stage => stages.push(stage),
    validate: async () => { validationCalls++; return { passed: true, stage: 'tests' }; },
    propose: async (_project, _signal, inspection) => {
      assert.ok(inspection.findings.some(f => f.rule === 'dynamic_eval'));
      return { value: { files: [{ name: 'agent.js', content: 'export const parse = input => JSON.parse(input);' }] }, evidence: { fixture: true } };
    },
  });
  // Injected tests demonstrate orchestration, not equivalence of eval/JSON.parse.
  assert.equal(result.report.status, 'refactored');
  assert.equal(validationCalls, 2);
  assert.equal(result.report.spider.after.counts.total, 0);
  assert.equal(result.report.spider.before.counts.code, 1);
  assert.deepEqual(stages, ['inspecting_original', 'validating_original', 'refactoring', 'inspecting_candidate', 'validating_candidate']);
});

void test('private findings and incomplete coverage stop before validation or model dispatch', async () => {
  for (const bytes of [project(`const key='${secret}';`), zip({ 'agent.js': clean, 'opaque.bin': 'unknown format' })]) {
    const result = await refactorUploadProject({ name: 'agent.zip', bytes, signal: signal(),
      validate: () => assert.fail('validation must not execute'), propose: () => assert.fail('model must not receive source'),
    });
    assert.deepEqual(result.bytes, bytes);
    assert.equal(result.report.status, 'unsupported');
    assert.equal(result.report.evidence.proposer, null);
  }
});

void test('model introducing new findings is rejected before candidate execution', async () => {
  const bytes = project(clean); let validations = 0;
  const result = await refactorUploadProject({ name: 'agent.zip', bytes, signal: signal(),
    validate: async () => { validations++; return { passed: true, stage: 'tests' }; },
    propose: async () => ({ value: { files: [{ name: 'agent.js', content: 'eval(input);' }] }, evidence: { fixture: true } }),
  });
  assert.equal(validations, 1);
  assert.equal(result.report.status, 'failed');
  assert.deepEqual(result.bytes, bytes);
  assert.equal(result.report.spider.candidate.counts.code, 1);
  assert.equal(result.report.spider.after.counts.code, 0);
});

void test('personal data candidates never reach the refactor proposer', async () => {
  const bytes = project('export const contact = "person@example.test";');
  const result = await refactorUploadProject({ name: 'agent.zip', bytes, signal: signal(),
    validate: () => assert.fail('private input must not execute'), propose: () => assert.fail('private input must not reach model'),
  });
  assert.deepEqual(result.bytes, bytes);
  assert.equal(result.report.spider.before.counts.personal, 1);
  assert.ok(!JSON.stringify(result.report).includes('person@example.test'));
});
