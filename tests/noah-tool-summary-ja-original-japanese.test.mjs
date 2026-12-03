// 提供者の道具の説明がもともと日本語の時は、訳として出さない（2026-12-04。障害福祉AI辞典 fukushi.ai の道具は、説明が日本語）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { noahBundledToolSummaryJa, noahWithToolNotesJa } from '../lib/noah-tool-summary-ja.ts';

const catalog = JSON.parse(readFileSync(new URL('../data/noah-tool-catalog.json', import.meta.url), 'utf8')).series;
const id = 'mcp-registry:ai.fukushi/dictionary';

void test('説明が日本語の道具は、写しに元の文と同じ 1 行を持ち、工程には noteJa を足さない', () => {
  const copies = Array.isArray(catalog[id]) ? catalog[id] : [catalog[id]];
  const tool = copies[0].tools[0];
  assert.match(tool.summary, /[\p{Script=Hiragana}\p{Script=Katakana}]/u, '元の説明が日本語');
  assert.equal(noahBundledToolSummaryJa(id, tool.name, tool.summary), tool.summary);
  const explanation = { steps: [{ id: `tool:${tool.name}`, label: tool.name, note: tool.summary }] };
  assert.equal(noahWithToolNotesJa(explanation, id), explanation, '同じ物を返す（「自動翻訳」と書かない）');
});

void test('英語の説明の道具には、今までどおり日本語の 1 行を足す', () => {
  const english = 'mcp-registry:ai.exa/exa';
  const copies = Array.isArray(catalog[english]) ? catalog[english] : [catalog[english]];
  const tool = copies[0].tools[0];
  const ja = noahBundledToolSummaryJa(english, tool.name, tool.summary);
  assert.ok(ja && ja !== tool.summary);
  const explanation = { steps: [{ id: `tool:${tool.name}`, label: tool.name, note: tool.summary }] };
  assert.equal(noahWithToolNotesJa(explanation, english).steps[0].noteJa, ja);
});
