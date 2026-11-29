import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSharedComputeApi } from '../lib/noah-shared-compute-api.ts';
import { sharedDelegationStop } from '../lib/noah-shared-delegation.ts';
import { createNoahProfileApi } from '../lib/noah-profile-api.ts';
import { requestUser } from '../lib/request-auth.ts';
import { createNoahProfileStore } from '../lib/noah-profile-store.ts';
import {
  encodePublicTopicTerms,
  isSharedSampleId,
  evaluateSharedSample,
  SHARED_WORKLOAD_VERSION,
  SHARED_WORKLOAD_SHA256,
} from '../lib/noah-shared-workload.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';
import { fixture } from './fixtures/noah/intake.mjs';
import { computeBillingFixture } from './fixtures/noah/compute-billing.mjs';
import { readComputeBillingScope } from '../lib/noah-shared-compute-plan.ts';
import {
  makeApi,
  loadModel,
  loadEveAgents,
  runEveRecipe,
  processLease,
} from '../public/noah-shared-compute/runner.mjs';

import {
  readComputePilot,
  PILOT_JOB_LIMIT,
} from '../lib/noah-compute-pilot.ts';
import { EVE_AGENT_SHA256, EVE_WORKLOAD } from '../lib/noah-eve-participant.ts';

const path = 'https://noah.test/api/noah/shared-compute';
const consent = { consentVersion: 'shared-compute-v2', acceptThirdParty: true };
async function setup(
  t,
  limit = 1,
  billing,
  pilot = null,
  reviewEnabled = false,
) {
  const f = billing?.f ?? fixture(t);
  for (const name of [
    '0062_noah_shared_compute',
    '0063_noah_compute_subscriptions',
    '0064_noah_eve_participant',
    ...(reviewEnabled ? ['0065_noah_compute_review_book'] : []),
  ]) {
    const sql = readFileSync(
      new URL(`../drizzle/${name}.sql`, import.meta.url),
      'utf8',
    );
    assert.equal(
      sql,
      readFileSync(
        new URL(`../drizzle-main/${name}.sql`, import.meta.url),
        'utf8',
      ),
    );
    f.sql.exec(sql);
    f.sql.exec(sql);
  }
  const gates = [],
    objects = new Map();
  const bucket = {
    async get(key) {
      return objects.get(key) ?? null;
    },
    async put(key, value) {
      if (f.hooks.failProfileSave) return null;
      const stored = {
        size: value.length,
        etag: crypto.randomUUID(),
        text: async () => value,
      };
      objects.set(key, stored);
      return stored;
    },
  };
  const profiles = createNoahProfileStore(
    bucket,
    {
      active: 'test',
      keys: { test: 'ab'.repeat(32) },
    },
    f.time,
    sharedDelegationStop(f.db),
  );
  const pause = (who) =>
    profiles.change(who, 0, (profile) => ({ ...profile, paused: true }));
  const scope = billing
    ? readComputeBillingScope(billing.env)
    : { mode: 'test', accountId: 'acct_test' };
  const deps = {
    db: f.db,
    pilot,
    reviewEnabled,
    now: billing ? Date.now : f.time,
    scope,
    authenticate: (req) =>
      requestUser(req, {
        allowEsimCloudIdentity: false,
        allowDeviceSession: false,
      }),
    authorize: async (user, target, action, digest, confirmed) => {
      gates.push({ user, target, action, digest, confirmed });
      const revision = await profiles.authorizeRevision(
        user,
        target,
        action,
        digest,
        confirmed,
      );
      await f.hooks.afterSharedAuthorization?.(user, action);
      return revision;
    },
  };
  async function purchase(who, attempt = crypto.randomUUID(), billing = scope) {
    const owner = await ownerScopeFor(who);
    f.sql
      .prepare(`INSERT INTO noah_compute_subscriptions(attempt,owner_scope,mode,stripe_account,created_at,price_id,
      terms_version,merchant,amount_minor,currency,monthly_jobs,subscription_id,charge_id,status,period_start,period_end)
      VALUES(?,?,?,?,?,'price_test','test-terms','Test merchant',100,'jpy',?,?,?,'active',?,?)`)
      .run(
        attempt,
        owner,
        billing.mode,
        billing.accountId,
        f.time(),
        limit,
        'sub_' + attempt,
        'ch_' + attempt,
        f.time() - 1000,
        f.time() + 1000 * 60 * 60,
      );
    return attempt;
  }
  async function call(
    who,
    input,
    extra = {},
    Active = scope,
    requestId,
    review = reviewEnabled,
  ) {
    const method = input ? 'POST' : 'GET';
    const accountHeaders = who
      ? {
          'oai-authenticated-user-id': who,
          origin: new URL(path).origin,
          [OWNER_SCOPE_HEADER]: await ownerScopeFor(who),
        }
      : {};
    const response = await createSharedComputeApi({
      ...deps,
      scope: Active,
      reviewEnabled: review,
    })(
      new Request(requestId ? path + '?requestId=' + requestId : path, {
        method,
        headers: {
          'content-type': 'application/json',
          ...accountHeaders,
          ...extra,
        },
        ...(input ? { body: JSON.stringify(input) } : {}),
      }),
    );
    const body = await response.json();
    return { status: response.status, body };
  }
  async function host(who) {
    const deviceId = crypto.randomUUID();
    const response = await call(who, {
      action: 'enroll',
      deviceId,
      ...consent,
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
    return { deviceId, ...response.body };
  }
  function submit(
    who,
    requestId = crypto.randomUUID(),
    sampleId = 'meeting-notes',
  ) {
    return call(who, { action: 'submit', requestId, sampleId, ...consent });
  }
  async function claim(device) {
    const response = await call(null, { action: 'claim', ...device });
    assert.equal(response.status, 200, JSON.stringify(response.body));
    return response.body.lease;
  }
  const work = (action, d, lease, extra = {}) =>
    call(null, {
      action,
      ...d,
      jobId: lease.jobId,
      leaseId: lease.leaseId,
      ...extra,
    });
  return {
    f,
    gates,
    pause,
    profiles,
    async editPolicy(who, body) {
      const api = createNoahProfileApi({
        store: profiles,
        authenticate: deps.authenticate,
      });
      const revision = (await profiles.load(who)).profile.revision;
      return api.collection(
        new Request('https://noah.test/api/noah/profile', {
          method: 'POST',
          headers: {
            Origin: 'https://noah.test',
            'oai-authenticated-user-id': who,
            'content-type': 'application/json',
            [OWNER_SCOPE_HEADER]: await ownerScopeFor(who),
          },
          body: JSON.stringify({ ...body, revision }),
        }),
      );
    },
    scope,
    call,
    purchase,
    host,
    submit,
    claim,
    work,
    handle: createSharedComputeApi(deps),
  };
}

void test('two owners explicitly reserve, run and independently verify a fixed public task with one receipt', async (t) => {
  const w = await setup(t),
    alice = 'alice',
    bob = 'bob';
  await w.purchase(alice);
  const requestId = crypto.randomUUID();
  const [one, retry] = await Promise.all([
    w.submit(alice, requestId),
    w.submit(alice, requestId),
  ]);
  assert.equal(one.status, 200, JSON.stringify(one));
  assert.deepEqual(one, retry);
  assert.equal(
    (await w.submit(alice, requestId, 'research-summary')).status,
    409,
  );
  assert.equal((await w.submit(alice)).status, 429);
  const ownDevice = await w.host(alice),
    d = await w.host(bob);
  assert.equal(await w.claim(ownDevice), null);
  const [a, b] = await Promise.all([w.claim(d), w.claim(d)]);
  assert.equal([a, b].filter(Boolean).length, 1);
  const lease = a ?? b;
  assert.deepEqual(
    Object.keys(lease).sort(),
    [
      'jobId',
      'leaseId',
      'sampleId',
      'workload',
      'artifactSha256',
      'expiresAt',
    ].sort(),
  );
  assert.equal(lease.workload, SHARED_WORKLOAD_VERSION);
  assert.equal(lease.artifactSha256, SHARED_WORKLOAD_SHA256);
  assert.equal(lease.jobId, one.body.jobId);
  assert.notEqual(lease.jobId, requestId);
  assert.equal((await w.work('heartbeat', ownDevice, lease)).status, 409);
  assert.equal((await w.work('heartbeat', d, lease)).status, 200);
  assert.equal(
    (
      await w.work('complete', d, lease, {
        result: { label: 'invalid', score: 4 },
        elapsedMs: 1,
      })
    ).status,
    422,
  );
  const result = evaluateSharedSample(lease.sampleId);
  assert.equal(
    (await w.work('complete', d, lease, { result, elapsedMs: 751 })).status,
    400,
  );
  assert.equal(
    (await w.work('complete', d, lease, { result, elapsedMs: 700 })).status,
    409,
  );
  w.f.advance(4);
  const [first, duplicate] = await Promise.all([
    w.work('complete', d, lease, { result, elapsedMs: 3 }),
    w.work('complete', d, lease, { result, elapsedMs: 3 }),
  ]);
  assert.equal(first.status, 200);
  assert.deepEqual(first, duplicate);
  assert.match(first.body.receiptId, /^[a-f0-9-]{36}$/);
  const mine = (await w.call(alice)).body.jobs[0];
  assert.deepEqual(mine.result, result);
  assert.equal(mine.status, 'completed');
  assert.equal(mine.receiptId, first.body.receiptId);
  assert.deepEqual((await w.call(bob)).body.jobs, []);
  assert.equal((await w.submit(alice)).status, 429);
  const logged = w.f.sql.prepare('SELECT * FROM noah_compute_jobs').get();
  assert.equal(logged.artifact_hash, SHARED_WORKLOAD_SHA256);
  assert.equal(logged.lease_id, lease.leaseId);
  assert.equal(logged.consent_version, consent.consentVersion);
  assert.equal(logged.elapsed_ms, 3);
  assert.ok(
    w.gates.some(
      (g) =>
        g.user === alice &&
        g.action === 'run' &&
        g.confirmed &&
        g.digest === SHARED_WORKLOAD_SHA256,
    ),
  );
});

void test('authentication, intent, host and sender consent, private payload and account denial fail closed', async (t) => {
  const w = await setup(t),
    deviceId = crypto.randomUUID();
  assert.equal((await w.call(null)).status, 401);
  assert.equal((await w.call('noah-browser:guest')).status, 401);
  const body = { action: 'enroll', deviceId, ...consent };
  assert.equal(
    (await w.call('host', body, { origin: 'https://another.test' })).status,
    403,
  );
  assert.equal(
    (await w.call('host', body, { [OWNER_SCOPE_HEADER]: 'wrong' })).status,
    409,
  );
  assert.equal(
    (await w.call('host', { ...body, acceptThirdParty: false })).status,
    403,
  );
  assert.equal(
    (await w.call('host', { ...body, consentVersion: 'previous' })).status,
    403,
  );
  assert.equal((await w.call('host', body, {}, null)).status, 503);
  await w.pause('host');
  assert.equal((await w.call('host', body)).status, 403);
  const d = await w.host('other');
  assert.equal(
    (await w.call('host', { action: 'revoke', deviceId: d.deviceId })).status,
    404,
  );
  assert.equal((await w.submit('sender')).status, 403);
  await w.purchase('sender');
  const input = {
    action: 'submit',
    requestId: crypto.randomUUID(),
    sampleId: 'inventory-update',
    ...consent,
  };
  assert.equal(
    (await w.call('sender', { ...input, acceptThirdParty: false })).status,
    403,
  );
  assert.equal(
    (await w.call('sender', { ...input, prompt: 'private text' })).status,
    400,
  );
  assert.equal(
    (await w.call('sender', { ...input, sampleId: 'https://example.test/' }))
      .status,
    400,
  );
  assert.equal(
    (
      await w.call(null, {
        action: 'claim',
        ...d,
        deviceToken: crypto.randomUUID(),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await w.call(
        null,
        { action: 'claim', ...d },
        {},
        { ...w.scope, mode: 'live' },
      )
    ).status,
    403,
  );
  assert.equal(
    (await w.call('sender', input, {}, { ...w.scope, accountId: 'acct_other' }))
      .status,
    403,
  );
  await w.pause('sender');
  assert.equal((await w.call('sender', input)).status, 403);
  assert.equal((await w.call('sender')).body.jobs.length, 0);
});

void test('revocation cancels a live lease even during retries and rotating a device identity cannot revive it', async (t) => {
  const w = await setup(t),
    d = await w.host('host');
  await w.purchase('buyer');
  await w.submit('buyer');
  const lease = await w.claim(d),
    other = await w.host('host2');
  assert.equal(
    (await w.call('host', { action: 'revoke', deviceId: d.deviceId })).status,
    200,
  );
  assert.equal((await w.work('heartbeat', d, lease)).status, 403);
  const renewed = await w.call('host', {
    action: 'enroll',
    deviceId: d.deviceId,
    ...consent,
  });
  assert.notEqual(renewed.body.deviceToken, d.deviceToken);
  assert.equal(
    (
      await w.work(
        'heartbeat',
        { deviceId: d.deviceId, ...renewed.body },
        lease,
      )
    ).status,
    409,
  );
  const reassigned = await w.claim(other);
  assert.equal(reassigned.jobId, lease.jobId);
  assert.notEqual(reassigned.leaseId, lease.leaseId);
  assert.equal(
    (await w.call('unrelated', { action: 'cancel', jobId: lease.jobId }))
      .status,
    404,
  );
  assert.equal(
    (await w.call('buyer', { action: 'cancel', jobId: lease.jobId })).status,
    200,
  );
  assert.equal((await w.work('heartbeat', other, reassigned)).status, 409);
  assert.equal(
    (
      await w.work('complete', other, reassigned, {
        result: evaluateSharedSample(lease.sampleId),
        elapsedMs: 100,
      })
    ).status,
    409,
  );
  assert.equal((await w.submit('buyer')).status, 200);
});

void test('lease loss, overall deadline and three attempts return unused allowance without settlement', async (t) => {
  const w = await setup(t),
    d = await w.host('host');
  await w.purchase('buyer');
  await w.submit('buyer');
  const first = await w.claim(d);
  w.f.advance(4000);
  assert.equal(
    (
      await w.work('complete', d, first, {
        result: evaluateSharedSample(first.sampleId),
        elapsedMs: 10,
      })
    ).status,
    409,
  );
  const second = await w.claim(d);
  assert.equal((await w.work('release', d, first)).status, 200);
  assert.equal((await w.work('heartbeat', d, second)).status, 200);
  await w.work('release', d, second);
  const third = await w.claim(d);
  for (let n = 0; n < 9; n++) {
    w.f.advance(2000);
    const heartbeat = await w.work('heartbeat', d, third);
    assert.ok(heartbeat.body.expiresAt <= third.expiresAt + 16000);
  }
  w.f.advance(2000);
  assert.equal((await w.work('heartbeat', d, third)).status, 409);
  assert.equal(await w.claim(d), null);
  assert.equal((await w.call('buyer')).body.jobs[0].status, 'expired');
  assert.equal((await w.submit('buyer')).status, 200);
  w.f.advance(15 * 60000);
  assert.equal(await w.claim(d), null);
  assert.equal((await w.submit('buyer')).status, 200);
});

void test('an expired/refunded subscription cannot dispatch, renew, or commit, including under a replacement contract', async (t) => {
  const w = await setup(t),
    d = await w.host('host');
  const attempt = await w.purchase('buyer');
  await w.submit('buyer');
  const lease = await w.claim(d);
  w.f.sql
    .prepare(
      "UPDATE noah_compute_subscriptions SET closed=1,status='inactive' WHERE attempt=?",
    )
    .run(attempt);
  await w.purchase('buyer');
  assert.equal((await w.call('buyer')).body.jobs[0].status, 'expired');
  assert.equal((await w.work('heartbeat', d, lease)).status, 409);
  assert.equal(
    (
      await w.work('complete', d, lease, {
        result: evaluateSharedSample(lease.sampleId),
        elapsedMs: 3,
      })
    ).status,
    409,
  );
  w.f.advance(5000);
  assert.equal(await w.claim(d), null);
  assert.equal((await w.submit('buyer')).status, 200);
  assert.ok(await w.claim(d));
});

void test('monthly checkout, signed event, two owners and real downloaded WASM runner deliver and cancel through the service APIs', async (t) => {
  const billing = computeBillingFixture(t);
  const w = await setup(t, 1, billing);
  const payer = 'requester',
    host = 'provider';
  const start = await billing.start(payer);
  assert.equal(start.status, 200);
  assert.equal(
    new URL((await start.json()).url).hostname,
    'checkout.stripe.com',
  );
  assert.equal((await w.submit(payer)).status, 403);
  billing.complete();
  assert.equal(
    (await billing.event('checkout.session.completed', billing.session()))
      .status,
    200,
  );
  assert.equal((await w.call(payer)).body.devices.length, 0);
  const d = await w.host(host);
  assert.equal((await billing.get(host)).subscription.entitled, false);
  const article =
    'The Marine Weekly explains the STOCK order, the new inventory shipment and the morning inventory report.';
  const features = encodePublicTopicTerms(article);
  assert.equal(features, 'terms-0.5.0.1');
  const requestId = crypto.randomUUID();
  assert.equal(
    (
      await w.call(payer, {
        action: 'submit',
        requestId,
        sampleId: features,
        ...consent,
        text: article,
      })
    ).status,
    400,
  );
  assert.equal((await w.submit(payer, requestId, article)).status, 400);
  assert.deepEqual((await w.call(payer)).body.jobs, []);
  const requested = await w.submit(payer, requestId, features);
  assert.equal(requested.status, 200);
  assert.equal(
    (await w.call(host, { action: 'cancel', jobId: requested.body.jobId }))
      .status,
    404,
  );

  const api = makeApi({
    deviceId: d.deviceId,
    token: d.deviceToken,
    maxBytes: 64 * 1024,
    request: (url, init) => {
      assert.equal(url, 'https://avoado.si/api/noah/shared-compute');
      return w.handle(new Request(url, init));
    },
  });
  const signal = AbortSignal.timeout(5000);
  const { lease } = await api('claim', {}, signal);
  assert.equal(lease.jobId, requested.body.jobId);
  assert.equal(lease.sampleId, features);
  assert.doesNotMatch(JSON.stringify(lease), /Marine Weekly/);
  // Hardware policy is qualified separately. Exercise the actual pinned model,
  // downloaded WASM worker, lease protocol, verifier and receipt storage here.
  assert.equal(
    await processLease({
      lease,
      model: await loadModel(),
      api,
      eligible: async () => true,
      signal,
    }),
    true,
  );
  const [job] = (await w.call(payer)).body.jobs;
  assert.equal(job.status, 'completed');
  assert.deepEqual(job.result, { label: 'inventory', score: 21 });
  assert.equal(job.title, '公開文章の分類');
  assert.equal(job.inputKind, 'term-counts');
  const records = w.f.sql.prepare('SELECT * FROM noah_compute_jobs').all();
  assert.equal(records.length, 1);
  assert.equal(records[0].sample_id, features);
  assert.doesNotMatch(
    JSON.stringify(records),
    /Marine Weekly|morning inventory/,
  );
  assert.ok(job.receiptId);
  assert.equal((await w.call(host)).body.jobs.length, 0);

  assert.equal((await billing.api(host, { action: 'cancel' })).status, 409);
  const cancelled = await billing.api(payer, { action: 'cancel' });
  assert.equal(cancelled.status, 200);
  assert.equal((await cancelled.json()).subscription.status, 'ending');
  const next = await w.submit(payer);
  assert.equal(next.status, 200);
  const pending = await w.claim(d);
  assert.equal(pending.jobId, next.body.jobId);
  billing.sub.status = 'canceled';
  assert.equal(
    (await billing.event('customer.subscription.deleted', billing.sub)).status,
    200,
  );
  assert.equal((await w.work('heartbeat', d, pending)).status, 409);
  assert.equal((await w.submit(payer)).status, 403);
  assert.equal((await w.call(host)).body.devices[0].active, true);
  assert.equal(
    (await w.call(host, { action: 'revoke', deviceId: d.deviceId })).status,
    200,
  );
});

void test('profile run deny cancels outstanding jobs and profile pause requeues other users’ work and invalidates the participant credential', async (t) => {
  const w = await setup(t, 3);
  const provider = await w.host('provider');
  const spare = await w.host('spare');
  await w.purchase('buyer');
  await w.submit('buyer');
  await w.submit('buyer');
  const first = await w.claim(provider);
  const grant = {
    target: SHARED_WORKLOAD_VERSION,
    action: 'run',
    digest: SHARED_WORKLOAD_SHA256,
    name: '共有計算',
    label: '依頼',
    mode: 'deny',
  };
  assert.equal(
    (await w.editPolicy('buyer', { action: 'grant', grant })).status,
    200,
  );
  assert.deepEqual(
    (await w.call('buyer')).body.jobs.map((j) => j.status),
    ['cancelled', 'cancelled'],
  );
  assert.equal((await w.work('heartbeat', provider, first)).status, 409);
  assert.equal(
    (
      await w.work('complete', provider, first, {
        result: evaluateSharedSample(first.sampleId),
        elapsedMs: 0,
      })
    ).status,
    409,
  );
  assert.equal(await w.claim(spare), null);
  assert.equal((await w.submit('buyer')).status, 403);
  assert.equal(
    (
      await w.editPolicy('buyer', {
        action: 'grant',
        grant: { ...grant, mode: 'allow' },
      })
    ).status,
    200,
  );
  assert.equal(await w.claim(spare), null);
  await w.submit('buyer');
  const next = await w.claim(provider);
  assert.equal(
    (await w.editPolicy('provider', { action: 'pause', paused: true })).status,
    200,
  );
  assert.equal((await w.work('heartbeat', provider, next)).status, 403);
  const replacement = await w.claim(spare);
  assert.equal(replacement.jobId, next.jobId);
  assert.notEqual(replacement.leaseId, next.leaseId);
  assert.equal(
    (await w.editPolicy('provider', { action: 'pause', paused: false })).status,
    200,
  );
  assert.equal(
    (await w.call(null, { action: 'claim', ...provider })).status,
    403,
  );
  assert.equal(
    (
      await w.call('provider', {
        action: 'enroll',
        deviceId: provider.deviceId,
        ...consent,
      })
    ).status,
    200,
  );
});

void test('admission is fenced even when global stop races after authorization or the profile save must retry', async (t) => {
  const w = await setup(t);
  await w.purchase('buyer');
  const pauseAfterRead = async (owner) => {
    assert.equal(
      (await w.editPolicy(owner, { action: 'pause', paused: true })).status,
      200,
    );
  };
  w.f.hooks.afterSharedAuthorization = pauseAfterRead;
  assert.equal((await w.submit('buyer')).status, 409);
  assert.equal(
    (
      await w.call('host', {
        action: 'enroll',
        deviceId: crypto.randomUUID(),
        ...consent,
      })
    ).status,
    409,
  );
  delete w.f.hooks.afterSharedAuthorization;
  assert.deepEqual((await w.call('buyer')).body.jobs, []);
  assert.deepEqual((await w.call('host')).body.devices, []);
  await w.editPolicy('buyer', { action: 'pause', paused: false });
  await w.submit('buyer');
  w.f.hooks.failProfileSave = true;
  assert.equal(
    (await w.editPolicy('buyer', { action: 'pause', paused: true })).status,
    409,
  );
  assert.equal((await w.call('buyer')).body.jobs[0].status, 'cancelled');
  assert.equal((await w.submit('buyer')).status, 409);
  w.f.hooks.failProfileSave = false;
  assert.equal(
    (await w.editPolicy('buyer', { action: 'pause', paused: true })).status,
    200,
  );
  assert.equal((await w.submit('buyer')).status, 403);
  assert.equal(
    (await w.editPolicy('buyer', { action: 'pause', paused: false })).status,
    200,
  );
  assert.equal((await w.submit('buyer')).status, 200);
});

void test('current billing environment filters jobs; host can identify and revoke its device even after settings are removed', async (t) => {
  const w = await setup(t);
  await w.purchase('owner');
  await w.submit('owner');
  const host = await w.host('owner');
  const testView = (await w.call('owner')).body;
  assert.equal(testView.devices[0].mode, 'test');
  assert.equal(testView.devices[0].currentEnvironment, true);
  for (const other of [
    { mode: 'live', accountId: w.scope.accountId },
    { mode: 'test', accountId: 'acct_other' },
    null,
  ]) {
    const view = (await w.call('owner', undefined, {}, other)).body;
    assert.deepEqual(view.jobs, []);
    assert.equal(view.devices[0].id, host.deviceId);
    assert.equal(view.devices[0].currentEnvironment, false);
    assert.equal(view.devices[0].mode, 'test');
  }
  assert.equal(
    (
      await w.call(
        'owner',
        { action: 'revoke', deviceId: host.deviceId },
        {},
        null,
      )
    ).status,
    200,
  );
  assert.equal((await w.call(null, { action: 'claim', ...host })).status, 403);
});

void test('public topic input has four canonical bounded integers and both parties must accept the expanded consent', async (t) => {
  const w = await setup(t);
  const sampleId = encodePublicTopicTerms(
    'REVIEW ' + 'ORDER, '.repeat(30) + 'stocker rearrange experiments',
  );
  assert.equal(sampleId, 'terms-0.15.0.1');
  assert.deepEqual(evaluateSharedSample(sampleId), {
    label: 'inventory',
    score: 61,
  });
  assert.equal(encodePublicTopicTerms('unrelated words and stockroom'), null);
  assert.equal(encodePublicTopicTerms(''), null);
  assert.equal(
    (await w.call('buyer')).body.consentVersion,
    'shared-compute-v2',
  );
  await w.purchase('buyer');
  assert.equal(
    (
      await w.call('buyer', {
        action: 'submit',
        requestId: crypto.randomUUID(),
        sampleId,
        ...consent,
        consentVersion: 'shared-compute-v1',
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await w.call('host', {
        action: 'enroll',
        deviceId: crypto.randomUUID(),
        ...consent,
        consentVersion: 'shared-compute-v1',
      })
    ).status,
    403,
  );
  for (const id of [
    'terms-0.0.0.0',
    'terms-0.0.1',
    'terms-0.1.0.2.1',
    'terms-16.0.0.0',
    'terms-01.0.0.0',
    'terms--1.0.0.0',
    'terms-0.0.0.1\n',
    'terms-1e0.0.0.0',
    'terms-1.0.0.0?text=hello',
    {},
    [1, 0, 0, 0],
  ]) {
    assert.equal(isSharedSampleId(id), false);
    assert.equal(
      (await w.submit('buyer', crypto.randomUUID(), id)).status,
      400,
    );
  }
  assert.deepEqual((await w.call('buyer')).body.jobs, []);
  assert.equal(
    (await w.submit('buyer', crypto.randomUUID(), sampleId)).status,
    200,
  );
});

const eveConsent = {
  consentVersion: 'eve-participant-v1',
  acceptThirdParty: true,
};
const specimen = {
  agents: ['market:tool:mr-citations', 'market:tool:mr-citations'],
  source: 'Public article [1]\n\n[1] https://example.org/reference',
};
async function pilotSetup(t, reviewEnabled = false) {
  const owners = await Promise.all(['sender', 'host'].map(ownerScopeFor));
  const until = '2026-11-20T12:00:00Z';
  const pilot = await readComputePilot({
    NOAH_COMPUTE_PILOT_OWNER_SCOPES: owners.join(','),
    NOAH_COMPUTE_PILOT_UNTIL: until,
  });
  assert.ok(pilot);
  const w = await setup(t, 1, undefined, pilot, reviewEnabled);
  const api = (who, body) => w.call(who, body, {}, null);
  const submit = (
    who = 'sender',
    requestId = crypto.randomUUID(),
    recipe = specimen,
  ) => api(who, { action: 'submitChain', requestId, recipe, ...eveConsent });
  const enroll = async (who) => {
    const deviceId = crypto.randomUUID();
    const res = await api(who, {
      action: 'enroll',
      deviceId,
      workloads: [EVE_WORKLOAD],
      ...eveConsent,
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return { deviceId, deviceToken: res.body.deviceToken };
  };
  const claim = (d) =>
    api(null, { action: 'claim', workloads: [EVE_WORKLOAD], ...d });
  const work = (action, d, lease, data = {}) =>
    api(null, {
      action,
      ...d,
      leaseId: lease.leaseId,
      jobId: lease.jobId,
      ...data,
    });
  return { w, api, submit, enroll, claim, work, pilot };
}

void test('Eve grants a free bounded pilot to two accounts, verifies the published participant program, and exposes only the owner receipt', async (t) => {
  const { w, api, enroll, submit, claim, work } = await pilotSetup(t);
  const dashboard = (await api('sender')).body;
  assert.equal(dashboard.canSubmitChain, true);
  assert.equal(dashboard.canHostChain, true);
  assert.equal(dashboard.acceptingDevices, false);
  assert.equal(dashboard.pilot.jobLimit, PILOT_JOB_LIMIT);
  const outsider = (await api('stranger')).body;
  assert.equal(outsider.canSubmitChain, false);
  assert.equal(outsider.canHostChain, false);
  assert.equal((await submit('stranger')).status, 403);
  assert.equal(
    (
      await api('stranger', {
        action: 'enroll',
        deviceId: crypto.randomUUID(),
        workloads: [EVE_WORKLOAD],
        ...eveConsent,
      })
    ).status,
    403,
  );
  const requestId = crypto.randomUUID();
  const requested = await submit('sender', requestId);
  assert.equal(requested.status, 200, JSON.stringify(requested.body));
  assert.deepEqual((await submit('sender', requestId)).body, requested.body);
  assert.equal(
    (
      await submit('sender', requestId, {
        ...specimen,
        source: 'another public text',
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await submit('sender', crypto.randomUUID(), {
        ...specimen,
        agents: ['custom:unspecified'],
      })
    ).status,
    400,
  );
  const self = await enroll('sender'),
    device = await enroll('host');
  assert.equal((await claim(self)).body.lease, null);
  assert.equal(
    (await api(null, { action: 'claim', ...device })).body.lease,
    null,
  );
  assert.equal(
    (
      await api('sender', {
        action: 'submitChain',
        requestId: crypto.randomUUID(),
        recipe: specimen,
        ...consent,
      })
    ).status,
    403,
  );
  const { lease } = (await claim(device)).body;
  assert.equal(lease.jobId, requested.body.jobId);
  assert.deepEqual(lease.recipe, specimen);
  assert.equal(lease.artifactSha256, EVE_AGENT_SHA256);
  assert.doesNotMatch(
    JSON.stringify(lease),
    /owner_scope|owner-v1|deviceToken/,
  );
  const result = await runEveRecipe(
    await loadEveAgents(),
    lease.recipe,
    AbortSignal.timeout(3000),
  );
  w.f.advance(500);
  assert.equal(
    (
      await work('complete', device, lease, {
        result: { ...result, text: 'forged' },
        elapsedMs: 30,
      })
    ).status,
    422,
  );
  const receipt = await work('complete', device, lease, {
    result,
    elapsedMs: 30,
  });
  assert.equal(receipt.status, 200, JSON.stringify(receipt.body));
  assert.deepEqual(
    (await work('complete', device, lease, { result, elapsedMs: 30 })).body,
    receipt.body,
  );
  assert.equal(
    (
      await work('complete', device, lease, {
        result: { ...result, steps: [] },
        elapsedMs: 30,
      })
    ).status,
    422,
  );
  const [job] = (await w.call('sender', undefined, {}, null, requestId)).body
    .jobs;
  assert.equal(job.requestId, requestId);
  assert.equal(job.receiptId, receipt.body.receiptId);
  assert.deepEqual(job.result, result);
  assert.equal(
    (await w.call('host', undefined, {}, null, requestId)).body.jobs.length,
    0,
  );
  assert.equal(
    w.f.sql.prepare('SELECT recipe_json FROM noah_compute_chain_payloads').get()
      .recipe_json,
    null,
  );
  assert.equal(
    w.f.sql.prepare('SELECT COUNT(*) n FROM noah_compute_subscriptions').get()
      .n,
    0,
  );
});

void test('pilot caps, expiry, revocation and manuscript erasure cannot be overridden by a runner or request body', async (t) => {
  const { w, api, enroll, submit, claim, work, pilot } = await pilotSetup(t);
  const device = await enroll('host');
  assert.equal((await submit()).status, 200);
  const { lease } = (await claim(device)).body;
  assert.equal(
    (
      await w.editPolicy('sender', {
        action: 'grant',
        grant: {
          target: EVE_WORKLOAD,
          action: 'run',
          mode: 'deny',
          name: 'Eve',
          label: '依頼',
          digest: EVE_AGENT_SHA256,
        },
      })
    ).status,
    200,
  );
  assert.equal((await work('heartbeat', device, lease)).status, 409);
  assert.equal(
    w.f.sql
      .prepare(
        'SELECT recipe_json FROM noah_compute_chain_payloads WHERE job_id=?',
      )
      .get(lease.jobId).recipe_json,
    null,
  );
  assert.equal((await submit()).status, 403);
  for (let i = 0; i < PILOT_JOB_LIMIT; i++)
    assert.equal((await submit('host')).status, 200);
  assert.equal((await submit('host')).status, 429);
  assert.ok(
    w.f.sql
      .prepare(
        'SELECT count(*) n FROM noah_compute_chain_payloads WHERE recipe_json IS NOT NULL',
      )
      .get().n,
  );
  w.f.advance(pilot.expiresAt - w.f.time() + 1);
  assert.equal((await claim(device)).status, 403);
  const ended = (await api('host')).body;
  assert.equal(ended.canSubmitChain, false);
  assert.ok(ended.jobs.every((job) => job.status === 'expired'));
  assert.equal(
    w.f.sql
      .prepare(
        'SELECT count(*) n FROM noah_compute_chain_payloads WHERE recipe_json IS NOT NULL',
      )
      .get().n,
    0,
  );
  assert.equal(
    w.f.sql.prepare('SELECT count(*) n FROM noah_compute_subscriptions').get()
      .n,
    0,
  );
  assert.equal(
    await readComputePilot({
      NOAH_COMPUTE_PILOT_OWNER_SCOPES: pilot.owners[0],
      NOAH_COMPUTE_PILOT_UNTIL: '2026-11-20T12:00:00Z',
    }),
    null,
  );
  assert.equal(
    await readComputePilot({
      NOAH_COMPUTE_PILOT_OWNER_SCOPES: pilot.owners.join(','),
      NOAH_COMPUTE_PILOT_UNTIL: 'forever',
    }),
    null,
  );
});

void test('paid Eve work and classifier requests consume the same real period, with a separate opt-in for the new workload', async (t) => {
  const w = await setup(t, 1);
  const send = (funding = 'monthly') =>
    w.call('payer', {
      action: 'submitChain',
      funding,
      requestId: crypto.randomUUID(),
      recipe: specimen,
      ...eveConsent,
    });
  assert.equal((await send()).status, 403);
  await w.purchase('payer');
  assert.equal((await send('pilot')).status, 409);
  assert.equal((await send()).status, 200);
  assert.equal((await w.submit('payer')).status, 429);
  const old = await w.host('provider');
  assert.equal(
    (await w.call(null, { action: 'claim', workloads: [EVE_WORKLOAD], ...old }))
      .body.lease,
    null,
  );
  assert.equal(await w.claim(old), null);
  const deviceId = crypto.randomUUID();
  const enrolled = await w.call('provider', {
    action: 'enroll',
    workloads: [EVE_WORKLOAD],
    deviceId,
    ...eveConsent,
  });
  assert.equal(enrolled.status, 200);
  const fresh = { deviceId, deviceToken: enrolled.body.deviceToken };
  const { lease } = (
    await w.call(null, { action: 'claim', workloads: [EVE_WORKLOAD], ...fresh })
  ).body;
  assert.deepEqual(lease.recipe, specimen);
  await w.editPolicy('provider', {
    action: 'grant',
    grant: {
      target: EVE_WORKLOAD,
      action: 'connect',
      mode: 'deny',
      name: 'Eve',
      label: '参加',
      digest: EVE_AGENT_SHA256,
    },
  });
  assert.equal((await w.work('heartbeat', fresh, lease)).status, 403);
  assert.equal((await w.call(null, { action: 'claim', ...old })).status, 200);
});

void test('requester decisions are receipt-bound, replayable, correctable and removable; only an approved rule holds future output', async (t) => {
  const { w, api, submit, enroll, claim, work } = await pilotSetup(t, true);
  const d = await enroll('host');
  const article = {
    agents: ['market:tool:mr-free-article'],
    source: 'A short paragraph.\n\nAnother paragraph with a value of 98765.',
    options: {
      afterChars: 5,
      price: 300,
      summary: '- A\n- B\n- C',
      paidContents: 'extra',
      noteUrl: 'https://note.com/alpha/n/test',
    },
  };
  const deliver = async () => {
    const job = await submit('sender', crypto.randomUUID(), article);
    assert.equal(job.status, 200, JSON.stringify(job));
    const { lease } = (await claim(d)).body;
    assert.ok(lease);
    const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
    const result = runEveAgents(article);
    assert.equal(result.text.includes('98765'), false, JSON.stringify(result));
    const receipt = await work('complete', d, lease, { result, elapsedMs: 0 });
    assert.equal(receipt.status, 200, JSON.stringify(receipt));
    return { jobId: job.body.jobId, receiptId: receipt.body.receiptId };
  };
  const first = await deliver();
  const write = {
    action: 'review',
    ...first,
    operationId: crypto.randomUUID(),
    previousOperationId: null,
    decision: 'edit',
    editedHash: 'a'.repeat(64),
    requireSourceNumbers: true,
  };
  assert.equal((await api('host', write)).status, 404);
  assert.equal(
    (await api('sender', { ...write, receiptId: crypto.randomUUID() })).status,
    404,
  );
  const saved = await api('sender', write);
  assert.equal(saved.status, 200, JSON.stringify(saved));
  assert.deepEqual(await api('sender', write), saved);
  assert.equal(
    (await api('sender', { ...write, requireSourceNumbers: false })).status,
    409,
  );
  assert.equal(
    (await api('sender', { ...write, operationId: crypto.randomUUID() }))
      .status,
    409,
  );
  const second = await deliver();
  const board = (await api('sender')).body;
  const held = board.jobs.find((x) => x.id === second.jobId);
  assert.equal(held.status, 'cancelled');
  assert.equal(held.result, null);
  assert.equal(held.reviewPlan.needsRevision, true);
  assert.equal(held.receiptId, second.receiptId);
  const rollback = (
    await w.call('sender', undefined, {}, null, undefined, false)
  ).body.jobs.find((x) => x.id === second.jobId);
  assert.equal(rollback.result, null);
  assert.equal(rollback.status, 'cancelled');
  const unbound = await w.call(
    'sender',
    {
      action: 'submitChain',
      requestId: crypto.randomUUID(),
      recipe: article,
      ...eveConsent,
    },
    {},
    null,
    undefined,
    false,
  );
  assert.equal(unbound.status, 503);

  assert.equal(
    (
      await api('sender', {
        ...write,
        ...second,
        operationId: crypto.randomUUID(),
      })
    ).status,
    404,
  );
  const revised = await api('sender', {
    ...write,
    operationId: crypto.randomUUID(),
    previousOperationId: write.operationId,
    decision: 'reject',
    reason: 'missing',
    editedHash: null,
    requireSourceNumbers: false,
  });
  assert.equal(revised.status, 200, JSON.stringify(revised));
  assert.equal(
    w.f.sql
      .prepare(
        'SELECT quota_released FROM noah_compute_review_jobs WHERE job_id=?',
      )
      .get(first.jobId).quota_released,
    1,
  );
  assert.equal(
    (await api('sender', { action: 'forgetReviews', jobId: first.jobId }))
      .status,
    200,
  );
  assert.equal((await api('sender', write)).status, 409);
  assert.equal(
    w.f.sql.prepare('SELECT COUNT(*) n FROM noah_compute_review_events').get()
      .n,
    0,
  );
  const third = await deliver();
  assert.equal(
    (await api('sender')).body.jobs.find((x) => x.id === third.jobId).status,
    'completed',
  );
  assert.equal(
    w.f.sql
      .prepare(
        'SELECT COUNT(*) n FROM noah_compute_jobs WHERE receipt_id IS NOT NULL',
      )
      .get().n,
    3,
  );
});

void test('review schedule derives from requester decisions and isolates version changes; only receipt counts trigger review', async (t) => {
  const { nextReviewMode, preservesSourceNumbers } =
    await import('../lib/noah-compute-review-book.ts');
  assert.equal(nextReviewMode([]), 'normal');
  assert.equal(nextReviewMode(Array(10).fill('use')), 'sample');
  assert.equal(nextReviewMode([...Array(10).fill('use'), 'reject']), 'normal');
  assert.equal(nextReviewMode(['reject', 'reject']), 'strict');
  assert.equal(
    nextReviewMode(['reject', 'reject', ...Array(5).fill('edit')]),
    'normal',
  );
  assert.equal(
    nextReviewMode([
      'reject',
      'reject',
      'use',
      'edit',
      'reject',
      'use',
      'edit',
    ]),
    'paused',
  );
  assert.equal(preservesSourceNumbers('金額 １２．３ 千円', '12.3 千円'), true);
  assert.equal(preservesSourceNumbers('12.3', '123'), false);
  const { api, submit, enroll, claim, work } = await pilotSetup(t, true);
  const d = await enroll('host');
  const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
  const preview = (who, agents) =>
    api(who, { action: 'reviewPlan', agents, funding: 'pilot' });
  for (let i = 0; i < 2; i++) {
    const { jobId } = (await submit()).body;
    assert.ok(jobId);
    const { lease } = (await claim(d)).body;
    const { receiptId } = (
      await work('complete', d, lease, {
        result: runEveAgents(specimen),
        elapsedMs: 0,
      })
    ).body;
    assert.equal(
      (
        await api('sender', {
          action: 'review',
          jobId,
          receiptId,
          decision: 'reject',
          reason: 'content',
          operationId: crypto.randomUUID(),
          previousOperationId: null,
        })
      ).status,
      200,
    );
  }
  assert.equal(
    (await preview('sender', specimen.agents)).body.reviewPlan.mode,
    'strict',
  );
  assert.equal(
    (await preview('sender', [specimen.agents[0]])).body.reviewPlan.mode,
    'normal',
  );
  assert.equal(
    (await preview('host', specimen.agents)).body.reviewPlan.mode,
    'normal',
  );
  assert.equal((await submit()).status, 200);
  assert.equal((await submit()).status, 409);
});

void test('review numeric rule respects sign, distinct digit tokens, grouped thousands, quantity and CSV field boundaries', async () => {
  const { preservesSourceNumbers } =
    await import('../lib/noah-compute-review-book.ts');
  assert.equal(
    preservesSourceNumbers('¥12,500; １２．３ 円', '12500 / 12.3'),
    true,
  );
  assert.equal(
    preservesSourceNumbers('12,500', '12 entries and 500 units'),
    false,
  );
  assert.equal(preservesSourceNumbers('５、５', '5'), false);
  assert.equal(preservesSourceNumbers('−５', '5'), false);
  assert.equal(preservesSourceNumbers('5', '50'), false);
  assert.equal(preservesSourceNumbers('a,b\n1,234', 'c\n1234', true), false);
  assert.equal(preservesSourceNumbers('a,b\n1,234', 'c,d\n1,234', true), true);
});

void test('late corrections carry a noncash job only into an open matching subscription; immutable period and replayed credits', async (t) => {
  const w = await setup(t, 1, undefined, null, true),
    owner = 'customer';
  const attempt = await w.purchase(owner);
  const providerId = 'sub_' + attempt;
  const d = { deviceId: crypto.randomUUID() };
  const enroll = await w.call('device-owner', {
    action: 'enroll',
    ...d,
    workloads: [EVE_WORKLOAD],
    ...eveConsent,
  });
  d.deviceToken = enroll.body.deviceToken;
  const original = await w.call(owner, {
    action: 'submitChain',
    requestId: crypto.randomUUID(),
    recipe: specimen,
    funding: 'monthly',
    reviewRequired: true,
    ...eveConsent,
  });
  assert.equal(original.status, 200, JSON.stringify(original));
  const { lease } = (
    await w.call(null, { action: 'claim', workloads: [EVE_WORKLOAD], ...d })
  ).body;
  const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
  const { receiptId } = (
    await w.work('complete', d, lease, {
      result: runEveAgents(specimen),
      elapsedMs: 0,
    })
  ).body;
  const { jobId } = original.body;
  const send = (decision, previousOperationId = null) => ({
    action: 'review',
    jobId,
    receiptId,
    decision,
    operationId: crypto.randomUUID(),
    previousOperationId,
  });
  const originalEnd = w.f.sql
    .prepare('SELECT period_end FROM noah_compute_review_jobs WHERE job_id=?')
    .get(jobId).period_end;
  w.f.advance(originalEnd - w.f.time());
  const rejected = send('reject');
  assert.equal((await w.call(owner, rejected)).status, 200);
  assert.equal((await w.call(owner, rejected)).status, 200);
  const history = () =>
    w.f.sql
      .prepare(
        'SELECT delta,period_start AS period FROM noah_compute_review_quota_adjustments ORDER BY rowid',
      )
      .all()
      .map((x) => ({ ...x }));
  const closed = () =>
    w.f.sql
      .prepare(
        'SELECT quota_released AS released FROM noah_compute_review_jobs WHERE job_id=?',
      )
      .get(jobId).released;
  assert.deepEqual(history(), [{ delta: 1, period: null }]);
  assert.equal(closed(), 0);
  const renew = (sub, periodEnd, skipped = false) =>
    w.f.sql
      .prepare(
        'UPDATE noah_compute_subscriptions SET subscription_id=?,period_start=?,period_end=?,checked_at=?,closed=?,status=? WHERE attempt=?',
      )
      .run(
        sub,
        w.f.time(),
        periodEnd,
        w.f.time(),
        Number(skipped),
        skipped ? 'inactive' : 'active',
        attempt,
      );
  renew('another-provider-subscription', w.f.time() + 3_600_000);
  assert.deepEqual(history(), [{ delta: 1, period: null }]);
  renew(providerId, w.f.time() + 3_600_000, true);
  assert.deepEqual(history(), [{ delta: 1, period: null }]);
  renew(providerId, w.f.time() + 3_600_000);
  assert.deepEqual(history(), [{ delta: 1, period: originalEnd }]);
  assert.equal(closed(), 0);
  // Rollback may close submissions reviewed with the book; existing earned credit
  // still applies on the original contract for the legacy classifier.
  const legacy = () =>
    w.call(
      owner,
      {
        action: 'submit',
        requestId: crypto.randomUUID(),
        sampleId: 'meeting-notes',
        ...consent,
      },
      {},
      w.scope,
      undefined,
      false,
    );
  assert.equal((await legacy()).status, 200);
  assert.equal((await w.submit(owner)).status, 200);
  assert.equal((await w.submit(owner)).status, 429);
  const reversed = send('use', rejected.operationId);
  assert.equal((await w.call(owner, reversed)).status, 200);
  assert.equal((await w.call(owner, reversed)).status, 200);
  assert.deepEqual(history(), [
    { delta: 1, period: originalEnd },
    { delta: -1, period: originalEnd },
  ]);
  assert.equal(closed(), 0);
  assert.equal((await w.submit(owner)).status, 429);
  const board = (await w.call(owner)).body;
  assert.equal(board.quotaAdjustments.length, 2);
  assert.deepEqual((await w.call('device-owner')).body.quotaAdjustments, []);
  w.f.advance(3_600_000);
  renew(providerId, w.f.time() + 3_600_000);
  assert.equal((await w.submit(owner)).status, 200);
  assert.equal((await w.submit(owner)).status, 429);
  assert.deepEqual(history(), [
    { delta: 1, period: originalEnd },
    { delta: -1, period: originalEnd },
  ]);
  assert.equal(
    (await w.call(owner, { action: 'forgetReviews', jobId })).status,
    200,
  );
  assert.equal(history().length, 2);
});

void test('review-bound work cannot be claimed, completed or revealed as unreviewed when the switch changes', async (t) => {
  const { w, submit, enroll, claim, work, api } = await pilotSetup(t, true);
  const off = (who, body) => w.call(who, body, {}, null, undefined, false);
  const draft = {
    action: 'submitChain',
    requestId: crypto.randomUUID(),
    recipe: specimen,
    funding: 'pilot',
    reviewRequired: true,
    ...eveConsent,
  };
  assert.equal((await off('sender', draft)).status, 409);
  const d = await enroll('host');
  assert.equal((await submit()).status, 200);
  assert.equal(
    (await off(null, { action: 'claim', workloads: [EVE_WORKLOAD], ...d })).body
      .lease,
    null,
  );
  const { lease } = (await claim(d)).body;
  const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
  const result = runEveAgents(specimen);
  assert.equal(
    (
      await off(null, {
        action: 'complete',
        ...d,
        jobId: lease.jobId,
        leaseId: lease.leaseId,
        result,
        elapsedMs: 0,
      })
    ).status,
    503,
  );
  const receipt = await work('complete', d, lease, { result, elapsedMs: 0 });
  assert.equal(receipt.status, 200);
  const foreign = await api('sender', {
    action: 'review',
    jobId: lease.jobId,
    receiptId: receipt.body.receiptId,
    operationId: crypto.randomUUID(),
    previousOperationId: null,
    decision: 'use',
    reason: ['format'],
  });
  assert.equal(foreign.status, 400);
});

void test('strict jobs withheld by the confirmed rule allow a fresh revision without waiting for impossible feedback', async (t) => {
  const { api, submit, enroll, claim, work } = await pilotSetup(t, true);
  const d = await enroll('host');
  const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
  const article = {
    agents: ['market:tool:mr-free-article'],
    source: 'First section here.\n\nPrice after edits is 98765.',
    options: {
      afterChars: 5,
      price: 300,
      summary: '- A\n- B\n- C',
      paidContents: 'more',
      noteUrl: 'https://note.com/example/n/preview',
    },
  };
  const finish = async () => {
    const { jobId } = (await submit('sender', crypto.randomUUID(), article))
      .body;
    assert.ok(jobId);
    const { lease } = (await claim(d)).body;
    return {
      jobId,
      receiptId: (
        await work('complete', d, lease, {
          result: runEveAgents(article),
          elapsedMs: 0,
        })
      ).body.receiptId,
    };
  };
  for (let i = 0; i < 2; i++) {
    assert.equal(
      (
        await api('sender', {
          action: 'review',
          ...(await finish()),
          operationId: crypto.randomUUID(),
          previousOperationId: null,
          decision: 'reject',
          requireSourceNumbers: i === 1,
        })
      ).status,
      200,
    );
  }
  const withheld = await finish();
  const entry = (await api('sender')).body.jobs.find(
    (j) => j.id === withheld.jobId,
  );
  assert.equal(entry.reviewPlan.mode, 'strict');
  assert.equal(entry.reviewPlan.needsRevision, true);
  assert.equal(
    (await submit('sender', crypto.randomUUID(), article)).status,
    200,
  );
});

void test('in sampling mode one out of five delivered results requests confirmation, regardless of cancelled reservations', async (t) => {
  const { api, submit, enroll, claim, work } = await pilotSetup(t, true);
  const d = await enroll('host');
  const { runEveAgents } = await import('../lib/noah-eve-participant.ts');
  const send = async () => {
    const { jobId } = (await submit()).body;
    assert.ok(jobId);
    const { lease } = (await claim(d)).body;
    const { receiptId } = (
      await work('complete', d, lease, {
        result: runEveAgents(specimen),
        elapsedMs: 0,
      })
    ).body;
    return { jobId, receiptId };
  };
  for (let i = 0; i < 10; i++) {
    const delivered = await send();
    assert.equal(
      (
        await api('sender', {
          action: 'review',
          ...delivered,
          decision: 'use',
          operationId: crypto.randomUUID(),
          previousOperationId: null,
        })
      ).status,
      200,
    );
  }
  const confirmations = [];
  for (let i = 0; i < 5; i++) {
    const { jobId } = (await submit()).body;
    assert.equal(
      (await api('sender', { action: 'cancel', jobId })).status,
      200,
    );
    const delivered = await send();
    const job = (await api('sender')).body.jobs.find(
      (j) => j.id === delivered.jobId,
    );
    assert.equal(job.reviewPlan.mode, 'sample');
    confirmations.push(job.reviewPlan.requestConfirmation);
  }
  assert.deepEqual(confirmations, [false, false, false, false, true]);
});
