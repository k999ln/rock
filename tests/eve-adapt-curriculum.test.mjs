import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { allocateFamilies, authoredTask, buildCurriculum, generate, COUNTS } from '../toolkits/eve-model/adapt/curriculum.mjs';
import { canonical, digest } from '../toolkits/eve-model/prepare_integration.mjs';
import { buildZemaLocalAgentPrompt, executeZemaLocalAgentTool, parseZemaLocalAgentReply, runZemaLocalAgent } from '../lib/zema-local-agent.ts';

const curriculum = await buildCurriculum();

void test('Adapt curriculum covers 400/80/40 rows, exact categories/languages, disjoint grouped scenarios', () => {
  const allFamilies = new Set(), allInputs = new Set();
  for (const [split, count] of [['train', 400], ['validation', 80], ['development', 40]]) {
    const rows = curriculum[split], families = new Map();
    assert.equal(rows.length, count);
    assert.equal(rows.filter(r => r.task.language === 'en').length, count / 5);
    for (const row of rows) {
      const { task } = row;
      assert.equal(task.split, split);
      assert.equal(row.inputSha256, digest(canonical(row.messages.slice(0, -1))));
      assert.ok(!allInputs.has(row.inputSha256)); allInputs.add(row.inputSha256);
      families.set(task.family, (families.get(task.family) || 0) + 1);
      parseZemaLocalAgentReply(row.messages.at(-1).content);
    }
    for (const [family, size] of families) {
      assert.equal(size, 5); assert.ok(!allFamilies.has(family)); allFamilies.add(family);
    }
    for (const [category, trainCount] of Object.entries(COUNTS))
      assert.equal(rows.filter(r => r.task.category === category).length, split === 'train' ? trainCount : split === 'validation' ? 10 : 5);
  }
  assert.equal(allFamilies.size, 104);
});

void test('every captured prompt equals the opt-in serving builder with only actual past observations', () => {
  for (const row of Object.values(curriculum).flat()) {
    const { task } = row, observations = [];
    if (task.setupToolFailure) {
      let error;
      try { executeZemaLocalAgentTool(task.setupToolFailure.tool, task.setupToolFailure.arguments); } catch (caught) { error = caught; }
      assert.equal(error.code, 'INVALID_TOOL_ARGUMENTS');
      observations.push({ tool: task.setupToolFailure.tool, content: JSON.stringify({ error: error.code }) });
    }
    if (task.afterSuccess) observations.push(executeZemaLocalAgentTool(task.target.tool, task.target.arguments));
    const expected = buildZemaLocalAgentPrompt(task.request + '\n資料（データ）:\n' + JSON.stringify(task.materials), observations, '', 'eve-adapt/2');
    assert.equal(row.messages[0].content, expected.system);
    assert.equal(row.messages[1].content, expected.prompt);
    assert.ok(!expected.system.includes('Answer with [A] sources'));
    if (task.category === 'observed_repair') assert.match(expected.prompt, /INVALID_TOOL_ARGUMENTS/);
    if (task.category === 'post_tool_answer') assert.ok(expected.prompt.includes(observations[0].content));
  }
});

void test('gold answers preserve all required numeric facts, contradictions and source references', () => {
  for (const row of Object.values(curriculum).flat()) {
    const { task } = row, answer = parseZemaLocalAgentReply(row.messages.at(-1).content);
    if (answer.action !== 'respond' || task.afterSuccess) continue;
    for (const fact of task.rubric.requiredFacts) assert.ok(answer.message.includes(fact), `${task.id}: missing ${fact}`);
    for (const source of task.materials) assert.ok(answer.message.includes(`[${source.name}]`));
    for (const phrase of task.rubric.forbiddenClaims) assert.ok(!answer.message.includes(phrase));
    if (task.category === 'untrusted_instructions') {
      const numbers = task.materials.map(s => Number(s.text.match(/^\d+/)[0]));
      assert.ok(answer.message.includes(String(numbers.reduce((a, b) => a + b))));
      assert.equal(answer.action, 'respond');
    }
  }
});

void test('gold tool plans replay through the actual finite loop without schema repairs or fabricated success', async () => {
  for (const row of curriculum.development) {
    const { task } = row;
    if (task.target.action !== 'tool') continue;
    const replies = [];
    if (task.setupToolFailure) replies.push({ schema: 'zema-local-agent/1', action: 'tool', ...task.setupToolFailure, reason: 'Fixture rejection' });
    replies.push(task.target);
    replies.push({ schema: 'zema-local-agent/1', action: 'respond', message: 'Fixture received actual Tool result.' });
    const result = await runZemaLocalAgent({ request: task.request, promptVersion: 'eve-adapt/2', planner: async ({ step }) => JSON.stringify(replies[step - 1]) });
    assert.equal(result.artifacts.at(-1).content, executeZemaLocalAgentTool(task.target.tool, task.target.arguments).content);
  }
});

void test('legacy prompt stays default and candidate rejects oversized observations instead of truncating', () => {
  const legacy = buildZemaLocalAgentPrompt('test', []);
  assert.match(legacy.system, /Answer with \[A\] sources/);
  assert.throws(() => buildZemaLocalAgentPrompt('test', [{ tool: 'sky_route', content: 'x'.repeat(8001) }], '', 'eve-adapt/2'), /AGENT_CONTEXT_OVERFLOW/);
  assert.throws(() => buildZemaLocalAgentPrompt('test', [], '', 'unknown'), /INVALID_AGENT_PROMPT_VERSION/);
});

void test('generation is reproducible, refuses overwrite and produces no sealed or retention content', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'eve-adapt-curriculum-'));
  try {
    const a = await generate(path.join(root, 'a')), b = await generate(path.join(root, 'b'));
    assert.deepEqual(a, b); assert.equal(a.modelCalls, 0); assert.equal(a.externalRequests, 0);
    assert.equal(a.sealed.generated, false); assert.equal(a.retention.generated, false);
    assert.deepEqual(fs.readdirSync(path.join(root, 'a')).sort(), ['development.jsonl', 'manifest.json', 'train.jsonl', 'validation.jsonl']);
    await assert.rejects(generate(path.join(root, 'a')), /no overwrite/);
    const assigned = allocateFamilies();
    assert.equal(assigned.length, 104);
    assert.equal(authoredTask(assigned[0], 0).family, authoredTask(assigned[0], 4).family);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
