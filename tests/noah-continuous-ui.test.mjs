import test from 'node:test';
import assert from 'node:assert/strict';
import { screen } from './fixtures/noah/screen.mjs';
import * as ownerIntent from '../lib/owner-intent.ts';
async function check(page, node) {
  node.props.onChange({ target: { checked: true } });
  await page.flush();
}
const modules = { '@/lib/owner-intent': ownerIntent },
  ownerScope = await ownerIntent.ownerScopeFor('synthetic-owner');
const target = {
  projectId: 'project-' + 'a'.repeat(64),
  connectionId: '11111111-1111-4111-8111-111111111111',
  digest: 'b'.repeat(64),
  name: 'Memory',
};
void test('schedule UI requires confirmation, preserves the operation ID on uncertain response and never directly runs the Agent', async () => {
  const ui = screen({
    modules,
    fetch: async (r) =>
      r.method === 'POST'
        ? { status: 503, body: { error: '受付を確認できません。' } }
        : { body: { ownerScope, enabled: true, target, items: [] } },
  });
  const page = ui.mount('components/noah-schedules.tsx', {
    projectId: target.projectId,
    prompt: 'Synthetic work',
  });
  await page.tick(0);
  assert.equal(page.find('button', '予定を保存')[0].props.disabled, true);
  await page.change(
    page.find('input').find((n) => n.props.type === 'datetime-local'),
    '2026-11-29T10:00',
  );
  await check(
    page,
    page.find('input').find((n) => n.props.type === 'checkbox'),
  );
  assert.equal(page.find('button', '予定を保存')[0].props.disabled, false);
  await page.submit(page.find('form')[0]);
  assert.match(page.text(), /受付を確認できません/);
  await page.submit(page.find('form')[0]);
  const writes = ui.calls.filter((r) => r.method === 'POST');
  assert.equal(writes.length, 2);
  assert.equal(writes[0].body.id, writes[1].body.id);
  assert.equal(writes[0].body.confirm, 'noah-schedule/1');
  assert.equal(writes[0].body.spec.prompt, 'Synthetic work');
  assert.equal(writes[0].headers[ownerIntent.OWNER_SCOPE_HEADER], ownerScope);
  assert.ok(ui.calls.every((r) => r.url.startsWith('/api/noah/schedules')));
  await page.change(page.find('select')[0], 86400000);
  assert.equal(page.find('button', '予定を保存')[0].props.disabled, true);
});
void test('paused schedules show no next execution, unknown results block resume and retain the result link', async () => {
  const value = {
    spec: {
      ...target,
      prompt: 'saved',
      firstAt: 1800000000000,
      intervalMs: 3600000,
      maxRuns: 3,
      timeZone: 'Asia/Tokyo',
    },
    state: 'paused',
    nextAt: 1800000000000,
    attempts: 1,
    current: null,
    history: [{ state: 'unknown' }],
  };
  const ui = screen({
    modules,
    fetch: async () => ({
      body: {
        ownerScope,
        enabled: true,
        items: [
          {
            id: '11111111-1111-4111-8111-111111111112',
            revision: 3,
            noahAutomation: { value },
          },
        ],
      },
    }),
  });
  const page = ui.mount('components/noah-schedules.tsx');
  await page.tick(0);
  assert.match(page.text(), /停止中/);
  assert.match(page.text(), /次の実行なし/);
  await check(
    page,
    page.find('input').find((n) => n.props.type === 'checkbox'),
  );
  assert.equal(page.find('button', '再開')[0].props.disabled, true);
  assert.ok(
    page
      .find('a', 'Agentで結果を確認')[0]
      .props.href.includes(target.projectId),
  );
});
void test('environment UI sends only explicit settings and waits for saved candidates instead of starting work', async () => {
  const base = {
    ownerScope,
    revision: 0,
    environment: {
      os: 'unknown',
      runtime: 'any',
      cost: 'free',
      allowCloud: false,
    },
    candidates: [],
    excluded: 1,
    unknown: 10,
  };
  const ui = screen({
    modules,
    fetch: async (r) => ({
      body:
        r.method === 'POST'
          ? {
              ...base,
              revision: 1,
              environment: r.body.environment,
              candidates: [
                {
                  id: 'm',
                  name: 'Memory',
                  href: '/noah/discover/agent?id=m',
                  state: 'compatible',
                  reason: '無料クラウドの経路あり',
                },
              ],
            }
          : base,
    }),
  });
  const page = ui.mount('components/noah-environment.tsx');
  await page.tick(0);
  await page.change(page.find('select')[0], 'ios');
  await check(page, page.find('input')[0]);
  assert.equal(page.find('a', 'Memory').length, 0);
  await page.submit(page.find('form')[0]);
  assert.equal(page.find('a', 'Memory').length, 1);
  const write = ui.calls.find((r) => r.method === 'POST');
  assert.deepEqual(write.body, {
    revision: 0,
    environment: { os: 'ios', runtime: 'any', cost: 'free', allowCloud: true },
  });
  assert.ok(ui.calls.every((r) => r.url === '/api/noah/environment'));
});
void test('unsupported push is explained and cannot subscribe implicitly', async () => {
  const ui = screen({
      modules,
      fetch: async () => ({
        body: { ownerScope, enabled: false, publicKey: null, devices: [] },
      }),
    }),
    page = ui.mount('components/noah-push-settings.tsx');
  await page.tick(0);
  assert.match(page.text(), /対応していません/);
  assert.equal(
    page.find('button', 'この端末で通知を受け取る')[0].props.disabled,
    true,
  );
  assert.ok(ui.calls.every((r) => r.method === 'GET'));
});

void test('OAuth UI shows requested scopes and starts authorization only after the user clicks', async () => {
  const authorizationUrl = 'https://auth.example.com/authorize?state=synthetic';
  const ui = screen({
    modules,
    fetch: async (r) => ({
      body:
        r.method === 'POST'
          ? { ownerScope, authorizationUrl }
          : {
              ownerScope,
              available: true,
              providers: [
                {
                  id: 'example',
                  name: 'Example',
                  host: 'auth.example.com',
                  scopes: ['read'],
                  state: 'reauth',
                  expiresAt: null,
                },
              ],
            },
    }),
  });
  const page = ui.mount('components/noah-oauth-settings.tsx');
  await page.tick(0);
  assert.match(page.text(), /再認証が必要/);
  assert.match(page.text(), /許可する範囲: read/);
  assert.equal(ui.calls.filter((r) => r.method === 'POST').length, 0);
  await page.click('提供元で認証する');
  assert.deepEqual(ui.visits, [authorizationUrl]);
  const post = ui.calls.find((r) => r.method === 'POST');
  assert.deepEqual(post.body, { provider: 'example', action: 'connect' });
  assert.equal(post.headers[ownerIntent.OWNER_SCOPE_HEADER], ownerScope);
});
