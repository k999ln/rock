import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildEngineeringAgent, engineeringInstructions, engineeringModels, parseEngineeringRules } from '../lib/eve-agent-engineering.ts';
import { sourceProject } from '../lib/noah-source-project.ts';
import { parseNoahAgentManifest } from '../lib/noah-agent-upload.ts';
import { compareEngineeringModels } from '../scripts/eve-engineering-models.mjs';

const example = JSON.parse(readFileSync(new URL('../examples/eve-agent-engineering/meeting-actions.json', import.meta.url)));
const rules = parseEngineeringRules(example);
const inventory = { list: async () => engineeringModels.map(m => ({ ...m, sourceAvailable: true })) };
const signal = () => AbortSignal.timeout(10000);

void test('the author rules build a registered headless Agent with the selected local model and bounded permissions', async () => {
  for (const [workload, model] of [['extract','qwen2.5:1.5b'],['plan','qwen3:4b']]) {
    const design = parseEngineeringRules({ ...example, workload, rules: "引用符'`や改行\nも指示文のデータとして保持。" });
    const { name, manifest, bytes, selection } = buildEngineeringAgent(design);
    assert.equal(manifest.runtime.model, model);
    assert.equal(selection.model, model);
    assert.deepEqual(parseNoahAgentManifest(manifest), manifest);
    assert.deepEqual(manifest.permissions, ['read_input', 'write_files']);
    const project = await sourceProject(name, bytes);
    const files = Object.fromEntries(project.files.map(f => [f.name, f.content]));
    assert.deepEqual(JSON.parse(files['noah-agent.json']), manifest);
    assert.deepEqual(JSON.parse(files['agent-rules.json']), design);
    assert.deepEqual(JSON.parse(files['model-selection.json']), selection);
    assert.ok(files[manifest.runtime.entrypoint].includes('model_request'));
    assert.ok(project.tests.length);
    assert.ok(files['agent.mjs'].includes(JSON.stringify(engineeringInstructions(design))));
  }
});

void test('the same role and held-out examples are compared, incomplete generations and partial matches cannot win', async () => {
  const seen = [];
  const infer = async (body, _, __, id, ___, handle) => {
    await handle.validate();
    const [system, user] = body.messages;
    assert.equal(system.content, engineeringInstructions(rules));
    assert.ok(!system.content.includes('見積書'));
    const actual = rules.examples.find(e => e.prompt === user.content);
    seen.push([id, actual.prompt]);
    return { choices: [{ finish_reason: id === 'qwen3:4b' ? 'stop' : 'length', message: { content: actual.includes.join('・') } }] };
  };
  const selection = await compareEngineeringModels(rules, inventory, signal(), infer);
  assert.equal(selection.model, 'qwen3:4b');
  assert.deepEqual(selection.results.map(row => row.passed), [0, 2]);
  assert.equal(seen.length, 4);
  assert.equal(buildEngineeringAgent(rules, selection).manifest.runtime.model, selection.model);
  const forbidden = async () => ({ choices: [{ finish_reason: 'stop', message: { content: '森 金曜 見積書 月曜 招待状 要確認' } }] });
  await assert.rejects(compareEngineeringModels(rules, inventory, signal(), forbidden), /全例の条件/);
});

void test('missing, changed and unsupported local models cannot be substituted', async () => {
  const noInference = () => assert.fail('unexpected inference');
  await assert.rejects(compareEngineeringModels(rules, { list: async () => [] }, signal(), noInference), /固定版/);
  let checks = 0;
  const changed = { list: async () => ++checks === 1 ? inventory.list() : [] };
  await assert.rejects(compareEngineeringModels(rules, changed, signal(), async (...args) => {
    await args.at(-1).validate(); assert.fail('changed model cannot run');
  }), /全例の条件/);
  assert.throws(() => buildEngineeringAgent(rules, { model: 'none', reason: '' }), /文章モデル/);
});

void test('rule parsing rejects empty evaluations, contradictory checks and invented runtime grants', () => {
  for (const patch of [{ examples: [] }, { network: true }, { id: '../other' }, { workload: 'unknown' },
    { rules: ' ' }, { examples: [{ ...example.examples[0], includes: [] }] },
    { examples: [{ ...example.examples[0], includes: ['金曜日'], excludes: ['金曜'] }] }])
    assert.throws(() => parseEngineeringRules({ ...example, ...patch }));
});
