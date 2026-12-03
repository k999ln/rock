import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEveExistingAgent } from '../lib/eve-existing-agent.ts';
import { screen } from './fixtures/noah/screen.mjs';
import * as cloud from '../lib/noah-cloud-contract.ts';

void test('Eve accepts existing source without changing bytes or granting publication rights', () => {
  const code = '\nexport const answer = () => 42;\n';
  assert.equal(prepareEveExistingAgent(code).code, code);
  assert.equal(prepareEveExistingAgent('```python\ndef answer():\n    return 42\n```').codeName, 'agent.py');
  const file = new File([code], 'answer.ts');
  assert.equal(prepareEveExistingAgent('', file).file, file);
  assert.equal(prepareEveExistingAgent('', file).manifest.name, 'answer');
  assert.throws(() => prepareEveExistingAgent(''));
  assert.throws(() => prepareEveExistingAgent('あ'.repeat(22000)), /64KiB/);
  assert.throws(() => prepareEveExistingAgent('', new File([], 'empty.ts')));
  assert.throws(() => prepareEveExistingAgent('', new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.zip')));
});

void test('repository URLs prepare source import while endpoints remain editable connections', () => {
  for (const url of ['https://github.com/author/agent', 'https://huggingface.co/spaces/author/agent', 'https://huggingface.co/author/agent']) {
    const prepared = prepareEveExistingAgent(url);
    assert.equal(prepared.repository, true);
    assert.equal(prepared.manifest.adapter, 'source');
    assert.equal(prepared.manifest.endpointUrl, null);
    assert.equal(prepared.manifest.sourceUrl, url);
  }
  const endpoint = prepareEveExistingAgent('https://agent.example.com/mcp');
  assert.equal(endpoint.repository, false);
  assert.equal(endpoint.manifest.adapter, 'web', 'protocol requires author selection, not a guessed MCP permission');
  assert.equal(endpoint.manifest.endpointUrl, 'https://agent.example.com/mcp');
  for (const url of ['https://user:secret@example.com', 'https://localhost', 'http://example.com', 'https://example.com/?key=secret'])
    assert.throws(() => prepareEveExistingAgent(url));
});

void test('the Eve composer hands pasted source to preparation without sending it to a model or publishing', async () => {
  const received = [];
  const ui = screen({ modules: { '@/lib/noah-cloud-contract': cloud, './noah-ready-detail': { default: () => null } },
    fetch: () => ({ body: { ownerScope: 'owner', connection: null, jobs: [] } }) });
  const view = ui.mount('components/noah-cloud-agent.tsx', {
    projectId: cloud.NOAH_EVE_HERMES_PROJECT, profile: 'hermes', providerFamilyId: null, eveDraft: '',
    onExistingAgent: (input, file) => received.push(prepareEveExistingAgent(input, file)),
  });
  await view.tick(0);
  const source = 'export function active(value) { if (value) return true; else return false; }';
  await view.change(view.find('textarea')[0], source);
  await view.click('このAgentを整えて掲載する');
  assert.equal(received[0].code, source);
  assert.equal(ui.calls.filter(call => call.method !== 'GET').length, 0);
  assert.equal(view.find('textarea')[0].props.value, source);
  await view.change(view.find('textarea')[0], 'https://example.com/?token=secret');
  await view.click('このAgentを整えて掲載する');
  assert.equal(received.length, 1);
  assert.match(view.text(), /公開HTTPS URL/);
});
