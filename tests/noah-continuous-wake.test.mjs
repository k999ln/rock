import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import ts from 'typescript';
import * as auth from '../lib/noah-automation-auth.ts';

function worker(fetcher) {
  const context = createContext({ fetch: fetcher, crypto, AbortSignal, TextEncoder, Date, console: { log() {} } });
  const load = (path) => {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    const unit = { exports: {} };
    const require = (id) => {
      if (id === '../../lib/noah-automation-auth') return auth;
      if (id === '../noah-automation-wake/worker') return load('../services/noah-automation-wake/worker.ts');
      throw Error(`Unexpected wake dependency: ${id}`);
    };
    runInContext(`(function(exports,require,module){${code}\n})`, context)(unit.exports, require, unit);
    return unit.exports;
  };
  return load('../services/sky-free-cloud-wake/worker.ts').default;
}
const keys = { SKY_FREE_CLOUD_WAKE_KEY: 'free-cloud-key-for-synthetic-test', NOAH_AUTOMATION_WAKE_KEY: 'automation-key-for-synthetic-test' };

void test('existing minute wake remains unchanged when automation is not configured', async () => {
  const calls = [];
  const w = worker(async (url, init) => { calls.push({ url, init }); return Response.json({ ok: true }); });
  await w.scheduled({}, { SKY_FREE_CLOUD_WAKE_KEY: keys.SKY_FREE_CLOUD_WAKE_KEY });
  assert.deepEqual(Object.keys(w), ['scheduled']);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://avoado.si/api/llm/free-cloud/tick');
  assert.equal(calls[0].init.body, '{}');
  assert.equal(calls[0].init.redirect, 'manual');
});

void test('one cron wakes both fixed endpoints with separate valid signatures and empty payloads', async () => {
  const calls = [];
  const w = worker(async (url, init) => { calls.push({ url, init }); return Response.json({ ok: true }); });
  await w.scheduled({}, keys);
  assert.equal(calls.length, 2);
  const automation = calls.find(c => c.url.endsWith('/api/noah/automation/tick'));
  assert.ok(automation);
  assert.equal(automation.init.body, '{}');
  assert.equal(automation.init.redirect, 'manual');
  assert.equal(await auth.automationWakeAuthorized(new Request(automation.url, automation.init), keys.NOAH_AUTOMATION_WAKE_KEY), true);
  assert.equal(await auth.automationWakeAuthorized(new Request(automation.url, automation.init), keys.SKY_FREE_CLOUD_WAKE_KEY), false);
});

void test('a refusal or network failure in either wake never prevents the other request', async () => {
  for (const failing of ['/api/llm/free-cloud/tick', '/api/noah/automation/tick']) {
    for (const network of [false, true]) {
      const calls = [];
      const w = worker(async (url) => {
        calls.push(url);
        if (url.endsWith(failing)) {
          if (network) throw Error('synthetic network failure');
          return new Response(null, { status: 503 });
        }
        return Response.json({ ok: true });
      });
      await assert.rejects(w.scheduled({}, keys));
      assert.equal(calls.length, 2);
    }
  }
});

void test('invalid automation key sends no automation request and leaves the existing wake intact', async () => {
  const calls = [];
  const w = worker(async (url) => { calls.push(url); return Response.json({ ok: true }); });
  await assert.rejects(w.scheduled({}, { ...keys, NOAH_AUTOMATION_WAKE_KEY: 'short' }), /Invalid Noah automation/);
  assert.deepEqual(calls, ['https://avoado.si/api/llm/free-cloud/tick']);
});
