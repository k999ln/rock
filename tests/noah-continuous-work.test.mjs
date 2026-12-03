import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createNoahSchedules, scheduleSpec } from '../lib/noah-schedules.ts';
import {
  createNoahPush,
  pushEndpoint,
  pushAuthorization,
} from '../lib/noah-push.ts';
import { createNoahOAuth, parseOAuthProviders } from '../lib/noah-oauth.ts';
import {
  createNoahEnvironment,
  environmentCandidates,
  defaultEnvironment,
} from '../lib/noah-environment.ts';
import { createNoahExternalAccountStore } from '../lib/noah-external-account-store.ts';
import {
  automationSignature,
  automationWakeAuthorized,
} from '../lib/noah-automation-auth.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';
import { NOAH_CLOUD_PROFILES } from '../lib/noah-cloud-contract.ts';
import { normalizeWorkJob, applyWorkCommand } from '../lib/workflow.ts';
function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(
    'CREATE TABLE work_jobs(id TEXT PRIMARY KEY,user_id TEXT,payload TEXT,revision INTEGER,updated_at TEXT)',
  );
  const db = {
    prepare(query) {
      return {
        args: [],
        bind(...args) {
          return { ...this, args };
        },
        async first() {
          return sql.prepare(query).get(...this.args) ?? null;
        },
        async all() {
          return { results: sql.prepare(query).all(...this.args) };
        },
        async run() {
          return {
            meta: { changes: sql.prepare(query).run(...this.args).changes },
          };
        },
      };
    },
  };
  let time = Date.UTC(2026, 10, 28, 0),
    seq = 0;
  const objects = new Map(),
    now = () => time;
  const bucket = {
    async get(k) {
      const x = objects.get(k);
      return x
        ? { size: x.text.length, etag: x.etag, text: async () => x.text }
        : null;
    },
    async put(k, text, o) {
      const x = objects.get(k);
      if (
        (o.onlyIf.etagMatches && x?.etag !== o.onlyIf.etagMatches) ||
        (o.onlyIf.etagDoesNotMatch === '*' && x)
      )
        return null;
      const result = { etag: String(++seq), text };
      objects.set(k, result);
      return result;
    },
  };
  const secrets = createNoahExternalAccountStore(
    bucket,
    { active: 'v1', keys: { v1: randomBytes(32).toString('hex') } },
    now,
  );
  const authenticate = async (r) => {
    const o = r.headers.get('test-owner');
    if (!o) throw Error('UNAUTHORIZED');
    return o;
  };
  async function request(
    body,
    owner = 'alice',
    path = '/api/noah/test',
    headers = {},
  ) {
    return new Request('https://avoado.si' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'test-owner': owner,
        Origin: 'https://avoado.si',
        'Content-Type': 'application/json',
        [OWNER_SCOPE_HEADER]: await ownerScopeFor(owner),
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }
  async function call(api, body, owner = 'alice', path, headers) {
    const r = await api(await request(body, owner, path, headers));
    return { status: r.status, ...(await r.json()) };
  }
  return {
    sql,
    db,
    objects,
    secrets,
    authenticate,
    now,
    advance: (n) => (time += n),
    request,
    call,
  };
}
async function schedules(t, extra = {}) {
  const f = fixture(t),
    calls = [],
    target = {
      projectId: 'project-' + 'a'.repeat(64),
      connectionId: randomUUID(),
      digest: 'b'.repeat(64),
      name: 'Synthetic',
    };
  let allowed = true,
    polled = null;
  const deps = {
    ...f,
    enabled: true,
    inspect: async () => target,
    authorize: async () => {
      if (!allowed) throw Error('revoked');
    },
    start: async (owner, spec, id) => {
      calls.push({ owner, spec, id });
      return { state: 'running' };
    },
    poll: async () => polled,
    ...extra,
  };
  const service = createNoahSchedules(deps);
  const input = {
    action: 'create',
    id: randomUUID(),
    revision: 0,
    confirm: 'noah-schedule/1',
    spec: {
      ...target,
      prompt: 'synthetic work',
      firstAt: f.now() + 120000,
      intervalMs: 3600000,
      maxRuns: 3,
      expiresAt: f.now() + 86400000,
      timeZone: 'Asia/Tokyo',
    },
  };
  return {
    ...f,
    service,
    deps,
    input,
    calls,
    target,
    deny: () => (allowed = false),
    poll: (v) => (polled = v),
    call: (b, o, p, h) => f.call((r) => service.handle(r), b, o, p, h),
  };
}
void test('schedule persists, fires once across concurrent wakes and survives service restart', async (t) => {
  const f = await schedules(t),
    created = await f.call(f.input);
  assert.equal(created.status, 201);
  assert.equal(f.calls.length, 0);
  assert.equal((await f.call(f.input)).status, 200);
  f.advance(120000);
  await Promise.all([f.service.tick(), f.service.tick()]);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].owner, 'alice');
  assert.equal(f.calls[0].spec.prompt, 'synthetic work');
  await f.service.tick();
  assert.equal(f.calls.length, 1);
  f.poll({ state: 'returned' });
  await createNoahSchedules(f.deps).tick();
  const saved = await f.service.store.get('alice', f.input.id);
  assert.equal(saved.noahAutomation.value.history.length, 1);
  assert.equal(
    saved.noahAutomation.value.nextAt,
    f.input.spec.firstAt + 3600000,
  );
  f.advance(3600000 * 5);
  await f.service.tick();
  assert.equal(f.calls.length, 2);
  await f.service.tick();
  assert.equal(f.calls.length, 2); // no catch-up burst
  assert.equal(normalizeWorkJob(saved).templateId, 'noah-automation');
  assert.throws(() => applyWorkCommand(saved, { type: 'cancel' }));
});
void test('schedule origin, owner scope, owner isolation, revision and consent are enforced', async (t) => {
  const f = await schedules(t);
  assert.equal(
    (
      await f.call(f.input, 'alice', undefined, {
        Origin: 'https://evil.example',
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await f.call(f.input, 'alice', undefined, {
        [OWNER_SCOPE_HEADER]: 'wrong',
      })
    ).status,
    409,
  );
  assert.equal((await f.call({ ...f.input, confirm: false })).status, 400);
  const c = await f.call(f.input);
  assert.equal((await f.call(null, 'bob')).items.length, 0);
  assert.equal(
    (await f.call({ action: 'pause', id: c.item.id, revision: 1 }, 'bob'))
      .status,
    404,
  );
  const paused = await f.call({ action: 'pause', id: c.item.id, revision: 1 });
  assert.equal(paused.status, 200);
  assert.equal(
    (
      await f.call({
        action: 'resume',
        id: c.item.id,
        revision: 1,
        confirm: 'noah-schedule/1',
      })
    ).status,
    409,
  );
  f.advance(120000);
  await f.service.tick();
  assert.equal(f.calls.length, 0);
  assert.equal(
    (
      await f.call({
        action: 'resume',
        id: c.item.id,
        revision: 2,
        confirm: 'noah-schedule/1',
      })
    ).status,
    200,
  );
  f.advance(60000);
  await f.service.tick();
  assert.equal(f.calls.length, 1);
});
void test('revoked permission and changed distribution stop a due schedule before external execution', async (t) => {
  for (const change of ['permission', 'distribution']) {
    const f = await schedules(t);
    await f.call(f.input);
    if (change === 'permission') f.deny();
    else f.target.digest = 'c'.repeat(64);
    f.advance(120000);
    await f.service.tick();
    assert.equal(f.calls.length, 0);
    assert.equal(
      (await f.service.store.get('alice', f.input.id)).noahAutomation.value
        .state,
      'attention',
    );
  }
});
void test('unknown start response is never replayed or resumed; delete tombstone cannot resurrect it', async (t) => {
  let count = 0;
  const f = await schedules(t, {
    start: async () => {
      count++;
      throw Error('response lost');
    },
  });
  await f.call(f.input);
  f.advance(120000);
  await f.service.tick();
  await f.service.tick();
  assert.equal(count, 1);
  let row = await f.service.store.get('alice', f.input.id);
  assert.equal(row.noahAutomation.value.state, 'attention');
  assert.equal(
    (
      await f.call({
        action: 'resume',
        id: row.id,
        revision: row.revision,
        confirm: 'noah-schedule/1',
      })
    ).status,
    409,
  );
  row = (await f.call({ action: 'delete', id: row.id, revision: row.revision }))
    .item;
  assert.equal(row.noahAutomation.value.spec.prompt, '');
  assert.equal((await f.call(f.input)).item.noahAutomation.value.deleted, true);
  assert.equal((await f.call()).items.length, 0);
});
void test('schedule bounds, fixed UTC cadence, expiry and once-only completion', async (t) => {
  const f = await schedules(t);
  for (const patch of [
    { firstAt: f.now() },
    { intervalMs: 100 },
    { maxRuns: 101 },
    { expiresAt: f.now() + 31 * 86400000 },
    { timeZone: 'invalid' },
  ])
    assert.throws(() => scheduleSpec({ ...f.input.spec, ...patch }, f.now()));
  f.input.spec.intervalMs = 0;
  f.input.spec.maxRuns = 1;
  await f.call(f.input);
  f.advance(120000);
  await f.service.tick();
  f.poll({ state: 'returned' });
  await f.service.tick();
  assert.equal(
    (await f.service.store.get('alice', f.input.id)).noahAutomation.value.state,
    'completed',
  );
});
void test('wake signature binds path, body and time; stale and browser-origin calls cannot invent identity', async () => {
  const key = 'k'.repeat(32),
    n = Date.UTC(2026, 10, 28),
    time = String(n),
    signature = await automationSignature(key, time);
  const make = (path = '/api/noah/automation/tick', body = '{}') =>
    new Request('https://avoado.si' + path, {
      method: 'POST',
      headers: { 'x-noah-time': time, 'x-noah-signature': signature },
      body,
    });
  assert.equal(await automationWakeAuthorized(make(), key, n), true);
  assert.equal(await automationWakeAuthorized(make(), key, n + 61000), false);
  assert.equal(await automationWakeAuthorized(make('/other'), key, n), false);
  assert.equal(
    await automationWakeAuthorized(make(undefined, '[]'), key, n),
    false,
  );
  assert.equal(
    await automationWakeAuthorized(make(), 'z'.repeat(32), n),
    false,
  );
});
async function vapid() {
  const key = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
  return {
    publicKey: Buffer.from(
      await crypto.subtle.exportKey('raw', key.publicKey),
    ).toString('base64url'),
    privateKey: await crypto.subtle.exportKey('jwk', key.privateKey),
    subject: 'mailto:test@example.com',
  };
}
void test('push encrypts endpoints, sends no payload, signs audience, drops expired subscriptions and isolates owners', async (t) => {
  const f = fixture(t),
    config = await vapid(),
    calls = [],
    service = createNoahPush({
      ...f,
      config,
      enabled: true,
      fetcher: async (u, i) => {
        calls.push({ u, i });
        return new Response(null, { status: 201 });
      },
    }),
    endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic';
  assert.equal(
    (
      await f.call((r) => service.handle(r), {
        action: 'subscribe',
        revision: 0,
        endpoint,
      })
    ).status,
    200,
  );
  assert.equal(f.objects.size, 1);
  const envelope = JSON.parse([...f.objects.values()][0].text);
  assert.deepEqual(Object.keys(envelope).sort(), [
    'ciphertext', 'key', 'nonce', 'version',
  ]);
  assert.equal(envelope.version, 1);
  assert.equal(envelope.key, 'v1');
  assert.equal(Buffer.from(envelope.nonce, 'base64').length, 12);
  assert.match(envelope.ciphertext, /^[A-Za-z0-9+/]+={0,2}$/);
  const job = randomUUID();
  f.advance(2000);
  f.sql.prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)').run(
    job,
    'alice',
    JSON.stringify({
      noahRemote: {
        state: 'returned',
        prompt: 'PRIVATE PROMPT',
        result: { text: 'PRIVATE RESULT' },
      },
    }),
    1,
    new Date(f.now()).toISOString(),
  );
  await Promise.all([service.tick(), service.tick()]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].i.body, undefined);
  assert.equal(calls[0].i.redirect, 'error');
  assert.equal(calls[0].u, endpoint);
  assert.doesNotMatch(JSON.stringify(calls), /PRIVATE/);
  const jwt = calls[0].i.headers.Authorization.split('t=')[1].split(',')[0];
  assert.equal(
    JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url')).aud,
    'https://fcm.googleapis.com',
  );
  await service.tick();
  assert.equal(calls.length, 1);
  assert.equal(
    (await f.call((r) => service.handle(r), null, 'bob')).devices.length,
    0,
  );
  await f.call((r) => service.handle(r), {
    action: 'unsubscribe',
    endpoint,
    revision: 1,
  });
  assert.equal(
    (await f.call((r) => service.handle(r), { action: 'check', endpoint }))
      .active,
    false,
  );
});
void test('push subscription rejects arbitrary endpoints, and ambiguity is not replayed after restart', async (t) => {
  for (const endpoint of [
    'http://fcm.googleapis.com/fcm/send/a',
    'https://127.0.0.1/push',
    'https://fcm.googleapis.com.evil.example/fcm/send/a',
    'https://user@fcm.googleapis.com/fcm/send/a',
  ])
    assert.throws(() => pushEndpoint(endpoint));
  const f = fixture(t),
    config = await vapid();
  let calls = 0;
  const service = createNoahPush({
    ...f,
    config,
    enabled: true,
    fetcher: async () => {
      calls++;
      throw Error('uncertain');
    },
  });
  await f.call((r) => service.handle(r), {
    action: 'subscribe',
    revision: 0,
    endpoint: 'https://web.push.apple.com/synthetic',
  });
  f.advance(2000);
  f.sql
    .prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)')
    .run(
      randomUUID(),
      'alice',
      JSON.stringify({ noahRemote: { state: 'failed' } }),
      1,
      new Date(f.now()).toISOString(),
    );
  await service.tick();
  await service.tick();
  assert.equal(calls, 1);
  const auth = await pushAuthorization(
    config,
    'https://web.push.apple.com/a',
    f.now(),
  );
  assert.match(auth, /^vapid t=/);
});
const provider = {
  id: 'example',
  name: 'Example',
  authorizationUrl: 'https://auth.example.com/authorize',
  tokenUrl: 'https://auth.example.com/token',
  clientId: 'client',
  clientSecret: 'SECRET_CLIENT',
  scopes: ['read'],
  resources: ['https://api.example.com/mcp'],
  redirectUri: 'https://avoado.si/api/noah/oauth/callback/example',
};
async function oauth(t, fetcher) {
  const f = fixture(t),
    calls = [];
  const service = createNoahOAuth({
    ...f,
    store: f.secrets,
    providers: [provider],
    fetcher: async (u, i) => {
      calls.push({ u, i });
      return fetcher
        ? fetcher(u, i)
        : Response.json({
            access_token: 'ACCESS_PRIVATE',
            refresh_token: 'REFRESH_PRIVATE',
            token_type: 'Bearer',
            expires_in: 120,
            scope: 'read',
          });
    },
  });
  return { ...f, service, calls };
}
async function connect(f, owner = 'alice') {
  const begun = await f.call(
    (r) => f.service.handle(r),
    { action: 'connect', provider: 'example' },
    owner,
  );
  assert.equal(begun.status, 200);
  const u = new URL(begun.authorizationUrl);
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(u.searchParams.get('code_challenge'));
  const callback = await f.request(
    null,
    owner,
    '/api/noah/oauth/callback/example?' +
      new URLSearchParams({
        state: u.searchParams.get('state'),
        code: 'ONE_USE_CODE',
      }),
  );
  const response = await f.service.callback(callback, 'example');
  assert.equal(
    response.headers.get('location'),
    '/noah/preferences?oauth=connected',
  );
  return callback;
}
void test('OAuth PKCE is owner-bound, code is single-use, secrets encrypted and status contains no token', async (t) => {
  const f = await oauth(t),
    callback = await connect(f);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].i.redirect, 'error');
  assert.equal(f.calls[0].i.body.get('grant_type'), 'authorization_code');
  assert.ok(f.calls[0].i.body.get('code_verifier'));
  await f.service.callback(callback, 'example');
  assert.equal(f.calls.length, 1);
  assert.doesNotMatch(
    JSON.stringify([...f.objects.values()]),
    /ACCESS_PRIVATE|REFRESH_PRIVATE|SECRET_CLIENT/,
  );
  const view = await f.call((r) => f.service.handle(r));
  assert.equal(view.providers[0].state, 'connected');
  assert.doesNotMatch(JSON.stringify(view), /PRIVATE|SECRET/);
  assert.equal(
    (await f.call((r) => f.service.handle(r), null, 'bob')).providers[0].state,
    'disconnected',
  );
  const fetcher = f.service.ownerFetch('alice', provider.resources[0]);
  assert.equal(
    f.service.ownerFetch('alice', 'https://api.example.com/other'),
    null,
  );
  await assert.rejects(() => fetcher('https://evil.example/mcp'), {
    status: 403,
  });
});
void test('OAuth refresh is reserved once, rotates token, injects only exact resource and never replays a 401 tool', async (t) => {
  let tokenCalls = 0,
    toolCalls = 0;
  const f = await oauth(t, async (u, i) => {
    if (u === provider.tokenUrl) {
      tokenCalls++;
      return Response.json({
        access_token: 'access' + tokenCalls,
        refresh_token: 'refresh' + tokenCalls,
        token_type: 'bearer',
        expires_in: 120,
        scope: 'read',
      });
    }
    toolCalls++;
    assert.equal(new Headers(i.headers).get('authorization'), 'Bearer access2');
    return new Response(null, { status: 401 });
  });
  await connect(f);
  f.advance(61000);
  const outcome = await Promise.allSettled([
    f.service.access('alice', provider),
    f.service.access('alice', provider),
  ]);
  assert.equal(tokenCalls, 2);
  assert.ok(outcome.some((r) => r.status === 'fulfilled'));
  assert.equal(f.calls[1].i.body.get('refresh_token'), 'refresh1');
  assert.equal(
    (await f.secrets.load('alice', 'oauth-example')).account.oauth.refreshToken,
    'refresh2',
  );
  await assert.rejects(
    () =>
      f.service.ownerFetch(
        'alice',
        provider.resources[0],
      )(provider.resources[0]),
    { status: 409 },
  );
  assert.equal(toolCalls, 1);
  assert.equal(
    (await f.call((r) => f.service.handle(r))).providers[0].state,
    'reauth',
  );
  await assert.rejects(() => f.service.access('alice', provider));
  assert.equal(tokenCalls, 2);
});
void test('expired state, wrong owner, changed config and failed refresh require fresh authorization', async (t) => {
  const f = await oauth(t);
  const b = await f.call((r) => f.service.handle(r), {
      action: 'connect',
      provider: 'example',
    }),
    state = new URL(b.authorizationUrl).searchParams.get('state');
  await f.service.callback(
    await f.request(null, 'bob', '/?state=' + state + '&code=x'),
    'example',
  );
  assert.equal(f.calls.length, 0);
  f.advance(600001);
  await f.service.callback(
    await f.request(null, 'alice', '/?state=' + state + '&code=x'),
    'example',
  );
  assert.equal(f.calls.length, 0);
  await connect(f);
  const changed = createNoahOAuth({
    ...f,
    store: f.secrets,
    providers: [{ ...provider, clientId: 'changed' }],
  });
  await assert.rejects(() =>
    changed.access('alice', { ...provider, clientId: 'changed' }),
  );
  const failing = createNoahOAuth({
    ...f,
    store: f.secrets,
    providers: [provider],
    fetcher: async () => {
      throw Error('lost refresh response');
    },
  });
  f.advance(61000);
  await assert.rejects(() => failing.access('alice', provider));
  assert.equal(
    (await f.call((r) => failing.handle(r))).providers[0].state,
    'reauth',
  );
  assert.deepEqual(
    parseOAuthProviders(
      JSON.stringify([{ ...provider, resources: ['http://localhost/mcp'] }]),
    ),
    [],
  );
  assert.equal(parseOAuthProviders(JSON.stringify([provider])).length, 1);
});
void test('environment excludes incompatible paths, does not invent compatibility, and respects cloud and cost choices', async () => {
  const directory = [
    {
      card: {
        id: 'cloud',
        feedbackId: 'project-' + 'f'.repeat(64),
        name: 'Memory',
        sources: [
          {
            source: 'github',
            sourceUrl: NOAH_CLOUD_PROFILES.memory.repository,
          },
        ],
      },
      cloudProfile: 'memory',
      families: [],
      observedAt: 0,
    },
    { card: { id: 'unknown', name: 'Unknown' }, families: [], observedAt: 0 },
  ];
  const none = environmentCandidates(
    defaultEnvironment,
    directory,
    ['memory'],
    true,
    false,
  );
  assert.equal(none.candidates.length, 0);
  assert.equal(none.unknown, 1);
  const mobile = environmentCandidates(
    { ...defaultEnvironment, os: 'ios', allowCloud: true },
    directory,
    ['memory'],
    true,
    false,
  );
  assert.equal(mobile.candidates.length, 1);
  assert.equal(mobile.candidates[0].state, 'compatible');
  assert.equal(
    environmentCandidates(
      { ...defaultEnvironment, os: 'ios', allowCloud: true },
      directory,
      ['memory'],
      false,
      false,
    ).candidates.length,
    0,
  );
  const local = environmentCandidates(
    { ...defaultEnvironment, os: 'mac', runtime: 'local-model' },
    directory,
    ['memory'],
    true,
    true,
  );
  assert.ok(local.candidates.length);
  assert.ok(
    local.candidates.every(
      (c) => c.state === 'setup' && !c.reason.includes('本人のCodex'),
    ),
  );
  assert.equal(
    environmentCandidates(
      { ...defaultEnvironment, os: 'windows', runtime: 'local-model' },
      directory,
      ['memory'],
      true,
      false,
    ).candidates.length,
    0,
  );
  assert.equal(
    environmentCandidates(
      { ...defaultEnvironment, os: 'mac', runtime: 'codex', allowCloud: true },
      directory,
      ['memory'],
      true,
      true,
    ).candidates.length,
    0,
  );
  assert.ok(
    environmentCandidates(
      {
        ...defaultEnvironment,
        os: 'mac',
        runtime: 'codex',
        cost: 'existing-account',
        allowCloud: true,
      },
      directory,
      ['memory'],
      true,
      true,
    ).candidates.length > 0,
  );
});
void test('environment settings persist with owner isolation and CAS, unknown fields cannot become runtime permissions', async (t) => {
  const f = fixture(t),
    api = createNoahEnvironment({
      ...f,
      directory: async () => [],
      profiles: [],
      freeRuntime: false,
    });
  const b = { revision: 0, environment: { ...defaultEnvironment, os: 'mac' } };
  assert.equal((await f.call(api, b)).status, 200);
  assert.equal((await f.call(api, b)).status, 409);
  assert.equal((await f.call(api)).environment.os, 'mac');
  assert.equal((await f.call(api, null, 'bob')).environment.os, 'unknown');
  assert.equal(
    (
      await f.call(api, {
        revision: 1,
        environment: { ...b.environment, execute: true },
      })
    ).status,
    400,
  );
});

void test('OAuth response redaction spans network chunks without holding complete SSE events', async () => {
  const { redactOAuthResponse } = await import('../lib/noah-oauth.ts');
  const encoder = new TextEncoder();
  let controller;
  const upstream = new Response(
    new ReadableStream({
      start(c) {
        controller = c;
      },
    }),
    {
      headers: {
        'Content-Type': 'text/event-stream',
        'X-Echo': 'secret-123456',
      },
    },
  );
  const downstream = redactOAuthResponse(upstream, ['secret-123456']),
    reader = downstream.body.getReader();
  controller.enqueue(encoder.encode('data: secret-'));
  controller.enqueue(encoder.encode('123456\n\n'));
  let received = '';
  while (!received.includes('\n\n')) {
    const chunk = await reader.read();
    received += new TextDecoder().decode(chunk.value);
  }
  assert.match(received, /\[redacted\]/);
  assert.doesNotMatch(received, /secret/);
  assert.equal(downstream.headers.get('x-echo'), '[redacted]');
  controller.close();
  await reader.cancel();
});
void test('OAuth rejects scope expansion, missing expiry, invalid_grant and sends no tool before valid refresh', async (t) => {
  for (const response of [
    {
      access_token: 'token',
      token_type: 'Bearer',
      expires_in: 120,
      scope: 'read write',
    },
    { access_token: 'token', token_type: 'Bearer', scope: 'read' },
    { error: 'invalid_grant' },
  ]) {
    const f = await oauth(t, async () => Response.json(response));
    const begun = await f.call((r) => f.service.handle(r), {
        action: 'connect',
        provider: 'example',
      }),
      state = new URL(begun.authorizationUrl).searchParams.get('state');
    const r = await f.service.callback(
      await f.request(null, 'alice', '/?state=' + state + '&code=x'),
      'example',
    );
    assert.match(r.headers.get('location'), /reauth/);
    assert.equal(
      (await f.secrets.load('alice', 'oauth-example')).account.credential,
      undefined,
    );
  }
});
void test('poll failures rotate the queue cursor and eventually require attention, never another start', async (t) => {
  const f = await schedules(t, {
    poll: async () => {
      throw Error('offline');
    },
  });
  await f.call(f.input);
  f.advance(120000);
  await f.service.tick();
  f.advance(10000);
  await f.service.tick();
  assert.equal(f.calls.length, 1);
  f.advance(3600001);
  await f.service.tick();
  const row = await f.service.store.get('alice', f.input.id);
  assert.equal(row.noahAutomation.value.state, 'attention');
  assert.equal(row.noahAutomation.value.history[0].state, 'unknown');
  assert.equal(f.calls.length, 1);
});
void test('push 410 disables a device and later updates do not send to it', async (t) => {
  const f = fixture(t);
  let sent = 0;
  const service = createNoahPush({
      ...f,
      enabled: true,
      config: await vapid(),
      fetcher: async () => {
        sent++;
        return new Response(null, { status: 410 });
      },
    }),
    endpoint = 'https://updates.push.services.mozilla.com/wpush/v2/synthetic';
  await f.call((r) => service.handle(r), {
    action: 'subscribe',
    revision: 0,
    endpoint,
  });
  for (let i = 0; i < 2; i++) {
    f.advance(1000);
    f.sql
      .prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)')
      .run(
        randomUUID(),
        'alice',
        JSON.stringify({ noahRemote: { state: 'returned' } }),
        1,
        new Date(f.now()).toISOString(),
      );
    await service.tick();
  }
  assert.equal(sent, 1);
  assert.equal(
    (await f.call((r) => service.handle(r), { action: 'check', endpoint }))
      .active,
    false,
  );
});

void test('push enforces five devices atomically and stale subscribe cannot undo unsubscribe', async (t) => {
  const f = fixture(t),
    service = createNoahPush({ ...f, config: await vapid(), enabled: true }),
    endpoint = 'https://web.push.apple.com/device-0';
  const results = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      f.call((r) => service.handle(r), {
        action: 'subscribe',
        endpoint: 'https://web.push.apple.com/device-' + i,
        revision: 0,
      }),
    ),
  );
  assert.equal(results.filter((r) => r.status === 200).length, 5);
  assert.equal((await f.call((r) => service.handle(r))).devices.length, 5);
  assert.equal(
    (
      await f.call((r) => service.handle(r), {
        action: 'unsubscribe',
        endpoint,
        revision: 1,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.call((r) => service.handle(r), {
        action: 'subscribe',
        endpoint,
        revision: 0,
      })
    ).status,
    409,
  );
  assert.equal(
    (await f.call((r) => service.handle(r), { action: 'check', endpoint }))
      .active,
    false,
  );
  assert.equal(
    (
      await f.call((r) => service.handle(r), {
        action: 'subscribe',
        endpoint: 'https://web.push.apple.com/replacement',
        revision: 0,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.call((r) => service.handle(r), {
        action: 'subscribe',
        endpoint,
        revision: 2,
      })
    ).status,
    409,
  );
});

void test('internal notification and schedule records never displace normal work in the generic list', async (t) => {
  const { workStore } = await import('../lib/work-store.ts'),
    { createWorkJob } = await import('../lib/workflow.ts');
  const f = await schedules(t);
  await f.call(f.input);
  const job = createWorkJob({
    id: randomUUID(),
    templateId: 'article',
    title: 'Ordinary work',
  });
  f.sql
    .prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)')
    .run(job.id, 'alice', JSON.stringify(job), job.revision, job.updatedAt);
  assert.deepEqual(
    (await workStore(f.db).list('alice')).map((j) => j.id),
    [job.id],
  );
  assert.equal((await f.service.store.list('alice')).length, 1);
});

void test('OAuth reauthentication stays owner-specific and does not unlist the public Agent', async () => {
  const { createNoahUserHandshake } =
      await import('../lib/noah-user-handshake.ts'),
    { NoahOAuthRequired } = await import('../lib/noah-oauth-error.ts');
  let writes = 0;
  const hands = createNoahUserHandshake({
    db: {
      prepare() {
        writes++;
        throw Error('public catalog must not change');
      },
    },
    hostHandshakes: 1,
    ownerFetch: async () => async () => {
      throw new NoahOAuthRequired();
    },
  });
  const target = {
    candidateId: 'synthetic',
    familyId: 'synthetic',
    connectSha256: 'a'.repeat(64),
    url: 'https://api.example.com/mcp',
    host: 'api.example.com',
  };
  assert.equal(
    await hands.settle(target, new NoahOAuthRequired()),
    'auth_required',
  );
  const result = await hands.handshake(target, {
    slotTaken: true,
    owner: 'alice',
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'auth_required');
  assert.match(result.message, /操作の設定/);
  assert.equal(writes, 0);
});

void test('schedule expiry and anonymous daily quota stop dispatch before any remote call', async (t) => {
  const expired = await schedules(t);
  await expired.call(expired.input);
  expired.advance(86400001);
  await expired.service.tick();
  assert.equal(expired.calls.length, 0);
  assert.equal(
    (await expired.service.store.get('alice', expired.input.id)).noahAutomation
      .value.state,
    'completed',
  );
  const limited = await schedules(t);
  limited.sql.exec(
    'CREATE TABLE rockstar_account_rate_limits(request_key TEXT,window INTEGER,attempts INTEGER,PRIMARY KEY(request_key,window))',
  );
  const owner = 'noah-browser:synthetic';
  assert.equal((await limited.call(limited.input, owner)).status, 201);
  const window = (Math.floor(limited.now() / 86400000) + 1) * 1440;
  limited.sql
    .prepare('INSERT INTO rockstar_account_rate_limits VALUES(?,?,?)')
    .run('noah-quota:asks', window, 10000);
  limited.advance(120000);
  await limited.service.tick();
  assert.equal(limited.calls.length, 0);
  assert.equal(
    (await limited.service.store.get(owner, limited.input.id)).noahAutomation
      .value.state,
    'attention',
  );
});

void test('a new schedule attention event notifies again after an earlier event was delivered', async (t) => {
  const f = fixture(t);
  let sent = 0;
  const service = createNoahPush({
    ...f,
    enabled: true,
    config: await vapid(),
    fetcher: async () => {
      sent++;
      return new Response(null, { status: 201 });
    },
  });
  await f.call((r) => service.handle(r), {
    action: 'subscribe',
    endpoint: 'https://web.push.apple.com/schedule',
    revision: 0,
  });
  const id = randomUUID();
  f.advance(1000);
  f.sql
    .prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)')
    .run(
      id,
      'alice',
      JSON.stringify({
        noahAutomation: { kind: 'schedule', value: { state: 'attention' } },
      }),
      2,
      new Date(f.now()).toISOString(),
    );
  await service.tick();
  await service.tick();
  assert.equal(sent, 1);
  f.advance(1000);
  f.sql
    .prepare('UPDATE work_jobs SET revision=?,updated_at=? WHERE id=?')
    .run(5, new Date(f.now()).toISOString(), id);
  await service.tick();
  assert.equal(sent, 2);
});

void test('OAuth binds authorization, code and refresh to the configured resource and rejects wrong/missing issuer', async (t) => {
  const f = fixture(t),
    calls = [];
  const p = {
    ...provider,
    issuer: 'https://auth.example.com',
    resource: provider.resources[0],
  };
  assert.equal(parseOAuthProviders(JSON.stringify([p])).length, 1);
  for (const invalid of [
    { ...p, issuer: 'https://other.example.com' },
    { ...p, resource: 'https://other.example.com/mcp' },
  ])
    assert.deepEqual(parseOAuthProviders(JSON.stringify([invalid])), []);
  const service = createNoahOAuth({
    ...f,
    store: f.secrets,
    providers: [p],
    fetcher: async (url, init) => {
      calls.push(new URLSearchParams(init.body));
      return Response.json({
        access_token: 'ACCESS',
        refresh_token: 'REFRESH',
        token_type: 'Bearer',
        expires_in: 120,
        scope: 'read',
      });
    },
  });
  const begun = await f.call((r) => service.handle(r), {
    action: 'connect',
    provider: p.id,
  });
  const authorization = new URL(begun.authorizationUrl);
  assert.equal(authorization.searchParams.get('resource'), p.resource);
  const params = new URLSearchParams({
    state: authorization.searchParams.get('state'),
    code: 'code',
  });
  for (const issuer of [null, 'https://other.example.com', p.issuer + '/']) {
    if (issuer) params.set('iss', issuer);
    else params.delete('iss');
    const response = await service.callback(
      await f.request(
        null,
        'alice',
        '/api/noah/oauth/callback/example?' + params,
      ),
      p.id,
    );
    assert.equal(
      response.headers.get('location'),
      '/noah/preferences?oauth=reauth',
    );
  }
  params.set('iss', p.issuer);
  params.append('iss', p.issuer);
  assert.equal(
    (
      await service.callback(
        await f.request(
          null,
          'alice',
          '/api/noah/oauth/callback/example?' + params,
        ),
        p.id,
      )
    ).headers.get('location'),
    '/noah/preferences?oauth=reauth',
  );
  assert.equal(calls.length, 0);
  params.set('iss', p.issuer);
  assert.equal(
    (
      await service.callback(
        await f.request(
          null,
          'alice',
          '/api/noah/oauth/callback/example?' + params,
        ),
        p.id,
      )
    ).headers.get('location'),
    '/noah/preferences?oauth=connected',
  );
  assert.equal(calls[0].get('resource'), p.resource);
  f.advance(61000);
  await service.access('alice', p);
  assert.equal(calls[1].get('resource'), p.resource);
  assert.equal(calls[1].get('grant_type'), 'refresh_token');
});
