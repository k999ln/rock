/** Check the real Noah screens and profile API in Chrome with synthetic owners and in-memory R2. */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { createNoahProfileApi } from '../lib/noah-profile-api.ts';
import { createNoahProfileStore } from '../lib/noah-profile-store.ts';
import { createNoahBrowserSessions, createNoahBrowserSessionApi, NOAH_BROWSER_COOKIE } from '../lib/noah-browser-session.ts';
import { ownerScopeFor } from '../lib/owner-intent.ts';
import { noahCharacter } from '../lib/noah-companion.ts';
import { registrationCompanionLine } from '../lib/noah-companion-registration.ts';

const registrationProvider = {
  id: 'fixture', name: 'サンプル', agentIds: ['fixture-agent'], revision: 1,
  providerOrigin: 'https://provider.example.test', executorOrigin: 'https://provider.example.test',
  executorName: 'サンプル', termsUrl: 'https://provider.example.test/terms', termsVersion: 'v1',
  fields: [{ key: 'nickname', label: '表示名', type: 'text', required: true, maxLength: 80, profileField: 'displayName' }],
};

const { chromium } = createRequire(import.meta.url)(process.env.NOAH_PLAYWRIGHT_PACKAGE || '../toolkits/noah-coconala/node_modules/playwright-core');
const base = new URL(process.env.NOAH_TEST_URL || 'http://127.0.0.1:5278').origin;
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'local test server required');
const output = process.env.NOAH_TEST_OUTPUT;
if (output) await mkdir(output, { recursive: true });

const objects = new Map();
let revision = 0;
const bucket = {
  async get(key) {
    const item = objects.get(key);
    return item && { etag: item.etag, size: item.body.length, text: async () => item.body };
  },
  async put(key, body, { onlyIf }) {
    if (onlyIf.etagMatches && objects.get(key)?.etag !== onlyIf.etagMatches) return null;
    if (onlyIf.etagDoesNotMatch === '*' && objects.has(key)) return null;
    const item = { etag: String(++revision), body };
    objects.set(key, item);
    return item;
  },
};
const keys = { active: 'test', keys: { test: randomBytes(32).toString('hex') } };
const store = createNoahProfileStore(bucket, keys);
const sessions = createNoahBrowserSessions(keys);
const sessionApi = createNoahBrowserSessionApi({ sessions, authenticate: sessions.authenticate });
const api = createNoahProfileApi({ store, authenticate: sessions.authenticate });

async function fixture(context) {
  let ownerScope = null;
  const saveResponse = Promise.withResolvers();
  const provider = structuredClone(registrationProvider);
  const starts = [];
  let job;
  const unexpected = [];
  const writes = [];
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== base) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    const path = url.pathname;
    const input = new Request(url, { method: request.method(), headers: await request.allHeaders(), body: request.postData() });
    if (path === '/api/noah/session') {
      const result = await sessionApi(input);
      const incoming = await sessions.read(input);
      if (incoming) ownerScope = await ownerScopeFor(incoming.owner);
      return route.fulfill({ status: result.status, headers: Object.fromEntries(result.headers), body: await result.text() });
    }
    if (path === '/api/noah/profile' || path === '/api/noah/profile/companion') {
      if (request.method() === 'POST') writes.push({ path, body: request.postDataJSON() });
      if (path === '/api/noah/profile' && request.method() === 'POST') await saveResponse.promise;
      const result = path.endsWith('/companion') ? await api.companion(input) : await api.collection(input);
      return route.fulfill({ status: result.status, contentType: 'application/json', body: await result.text() });
    }
    if (path === '/api/noah/registration' && request.method() === 'POST') {
      const start = request.postDataJSON();
      starts.push(start);
      job = { id: start.id, state: 'running', providerName: provider.name, providerOrigin: provider.providerOrigin,
        expiresAt: Date.now() + 600_000, returnTo: '/noah/ready/agent?id=fixture-agent' };
      return route.fulfill({ json: { job } });
    }
    if (path === '/api/noah/registration' && request.method() === 'GET' && url.searchParams.has('job')) {
      assert.equal(url.searchParams.get('job'), job?.id);
      return route.fulfill({ json: { job } });
    }
    if (request.method() !== 'GET') {
      unexpected.push(path);
      return route.fulfill({ status: 403, json: {} });
    }
    const json = {
      '/api/noah/discover': { ownerScope, items: [], total: 0, firstJobs: [], nextCursor: null },
      '/api/noah/intake': url.searchParams.has('id') ? {
        id: 'fixture-agent', name: registrationProvider.name, summary: '表示名を使うテスト用のAgent', provider: 'Example',
        host: 'provider.example.test', website: registrationProvider.providerOrigin, listed: true, ownerScope,
        section: 'ran', tools: 1, users: 0, checkedAt: Date.now(), connection: null,
        connect: { badge: 'one_click', taps: 1, typed: 0, placeLabel: '提供元', price: { model: 'unknown' }, level: 2 },
      } : { items: [] },
      '/api/noah/registration': { providers: [provider] },
      '/api/noah/combinations': [],
      '/api/noah/usage': { meter: null },
    }[path] ?? {};
    await route.fulfill({ json });
  });
  return { writes, unexpected, releaseSave: saveResponse.resolve, provider, starts, completeJob: () => { job.state = 'completed'; } };
}

const browser = await chromium.launch({
  executablePath: process.env.NOAH_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const reports = [];
try {
  for (const width of [390, 1280]) {
    const reducedMotion = width === 1280 ? 'reduce' : 'no-preference';
    const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ja-JP', reducedMotion, serviceWorkers: 'block' });
    const { writes, unexpected, releaseSave, provider, starts, completeJob } = await fixture(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const capture = async name => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflows');
      if (output) await page.screenshot({ path: output + '/' + name + '-' + width + '.png', animations: 'disabled' });
    };
    const draw = page.getByRole('button', { name: 'ガチャを引く' });
    const profileLink = page.locator('a[href="/aries?from=companion"]');
    const input = page.locator('#noah-companion-display-name');

    await page.goto(base + '/noah');
    await draw.waitFor();
    // Secure loopback cookies are stored and sent by Chrome, but Playwright's
    // URL filter can omit them for an http URL. Inspect this isolated context.
    const cookie = (await context.cookies()).find(item => item.name === NOAH_BROWSER_COOKIE && item.domain === new URL(base).hostname && item.path === '/');
    assert.ok(cookie?.secure && cookie.httpOnly, 'Chrome accepted the issued session cookie');
    const owner = await sessions.authenticate(new Request(base + '/api/noah/profile', {
      headers: { Cookie: cookie.name + '=' + cookie.value },
    }));
    await capture('before-draw');
    await draw.click();
    await profileLink.first().waitFor();
    const { companion } = (await store.load(owner)).profile;
    assert.ok(companion?.id);
    const character = noahCharacter(companion.characterId).name;
    const assertPortrait = async (scope = page, mood) => {
      const stage = mood ? scope.locator('[data-companion-mood="' + mood + '"]') : scope;
      const portrait = stage.locator('img[src="/brand/companions/' + companion.characterId + '.png"]').first();
      await portrait.waitFor();
      await portrait.evaluate(async img => { await img.decode(); });
      if (mood && reducedMotion === 'reduce') {
        assert.equal(await portrait.evaluate(img => img.closest('[data-companion-mood]').getAnimations({ subtree: true }).filter(a => a.playState === 'running').length), 0);
      }
    };
    assert.ok((await page.locator('body').innerText()).includes(character));
    await assertPortrait(page, 'celebrate');
    assert.equal(writes.length, 1);
    await capture('revealed');
    await page.reload();
    await profileLink.first().waitFor();
    assert.equal(await draw.count(), 0);
    assert.deepEqual((await store.load(owner)).profile.companion, companion);
    const returning = page.locator('aside').filter({ has: profileLink }).first();
    assert.ok((await returning.innerText()).includes(character));
    assert.ok((await returning.innerText()).includes(noahCharacter(companion.characterId).welcome));
    await assertPortrait(returning, 'idle');
    await capture('returning');

    await profileLink.first().click();
    await input.waitFor();
    assert.ok((await page.locator('main').last().innerText()).includes(character));
    await assertPortrait(page, 'idle');
    await capture('profile');
    await page.getByText('今はスキップ', { exact: true }).click();
    await page.waitForURL(url => url.pathname === '/noah');
    assert.equal(writes.length, 1);
    assert.deepEqual((await store.load(owner)).profile.fields, {});

    await profileLink.first().click();
    await input.fill('テスト用の表示名');
    await page.getByRole('button', { name: '同意して保存', exact: true }).click();
    try {
      await assertPortrait(page, 'working');
      await capture('saving');
    } finally { releaseSave(); }
    await page.getByRole('link', { name: /とホームへ/ }).waitFor();
    await assertPortrait(page, 'celebrate');
    assert.ok((await page.locator('main').last().innerText()).includes(noahCharacter(companion.characterId).saved));
    await capture('saved');
    assert.deepEqual((await store.load(owner)).profile.fields, { displayName: 'テスト用の表示名' });
    assert.equal(writes.length, 2);
    assert.equal(writes[1].body.action, 'displayName');
    assert.ok(writes[1].body.consentVersion);
    assert.deepEqual((await store.load(owner)).profile.companion, companion);
    await page.reload();
    await page.getByRole('link', { name: /とホームへ/ }).waitFor();
    await assertPortrait(page, 'ready');
    assert.equal(await input.count(), 0);
    assert.equal(writes.length, 2);
    await page.goto(base + '/noah/ready/agent?id=fixture-agent');
    await page.getByRole('button', { name: '必要な情報を確認して使う' }).click();
    const sheet = page.getByRole('dialog', { name: 'このAgentの登録' });
    const assertDialogue = async (scope, stage, saved = 0, missing = 0) => {
      const line = registrationCompanionLine(companion.characterId, stage).source
        .replace('{saved}', String(saved)).replace('{missing}', String(missing));
      await scope.getByText(line, { exact: true }).waitFor();
      assert.ok(await scope.getByText(character, { exact: true }).isVisible());
    };
    await sheet.getByRole('heading', { name: '入力は、もうできています。' }).waitFor();
    await assertPortrait(sheet, 'ready');
    const registerMessage = sheet.locator('main > header');
    await assertDialogue(registerMessage, 'ready', 1);
    assert.ok(await sheet.getByText('テスト用の表示名', { exact: true }).first().isVisible());
    assert.equal(await sheet.locator('input[name="nickname"]').count(), 0);
    assert.ok(await sheet.getByRole('button', { name: '同意して登録・続ける' }).isEnabled());
    assert.ok(await sheet.evaluate(element => element.scrollWidth <= element.clientWidth));
    await capture('registration');
    await sheet.getByRole('button', { name: 'Agentに戻る' }).click();
    provider.fields.push(
      { key: 'contact', label: '連絡用メール', type: 'email', profileField: 'email', required: true, maxLength: 80 },
      { key: 'intro', label: '紹介文', type: 'text', required: false, maxLength: 100 },
    );
    await page.getByRole('button', { name: '必要な情報を確認して使う' }).click();
    await assertPortrait(sheet, 'idle');
    await assertDialogue(registerMessage, 'missing', 1, 1);
    assert.ok(await sheet.getByRole('button', { name: '同意して登録・続ける' }).isDisabled());
    await capture('registration-missing');
    await sheet.getByLabel('連絡用メール').fill('demo@example.test');
    await assertPortrait(sheet, 'ready');
    await assertDialogue(registerMessage, 'ready', 1);
    assert.equal(starts.length, 0);
    await sheet.getByRole('switch', { name: '新しい入力を保存して再利用' }).click();
    await sheet.getByRole('button', { name: '同意して登録・続ける' }).click();
    const progress = sheet.getByRole('region', { name: '登録の進捗' });
    await assertDialogue(progress, 'running');
    await assertPortrait(progress, 'working');
    await capture('registration-working');
    assert.equal(starts.length, 1);
    assert.deepEqual(starts[0].profile.fields, ['nickname']);
    assert.deepEqual(starts[0].values, { contact: 'demo@example.test' });
    assert.equal(starts[0].consent, true);
    completeJob();
    await progress.getByRole('button', { name: '登録の状況を確認' }).click();
    await assertDialogue(progress, 'completed');
    await assertPortrait(progress, 'celebrate');
    await capture('registration-completed');
    assert.equal(starts.length, 1);
    assert.equal(writes.length, 2);
    assert.deepEqual((await store.load(owner)).profile.fields, { displayName: 'テスト用の表示名' });
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
    reports.push({ width, reducedMotion, characterId: companion.characterId, draws: 1, profileSaves: 1,
      savedFieldsReused: 1, missingRequiredBeforeInput: 1, missingRequiredAfterInput: 0,
      syntheticRegistrations: starts.length, pageErrors: errors.length });
    await context.close();
  }
} finally {
  await browser.close();
}
if (output) await writeFile(output + '/report.json', JSON.stringify(reports, null, 2) + '\n');
console.log(JSON.stringify(reports));
