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
      const result = path.endsWith('/companion') ? await api.companion(input) : await api.collection(input);
      return route.fulfill({ status: result.status, contentType: 'application/json', body: await result.text() });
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
      '/api/noah/registration': { providers: [registrationProvider] },
      '/api/noah/combinations': [],
      '/api/noah/usage': { meter: null },
    }[path] ?? {};
    await route.fulfill({ json });
  });
  return { writes, unexpected };
}

const browser = await chromium.launch({
  executablePath: process.env.NOAH_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const reports = [];
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ja-JP', serviceWorkers: 'block' });
    const { writes, unexpected } = await fixture(context);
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
    const cookie = (await context.cookies(base)).find(item => item.name === NOAH_BROWSER_COOKIE);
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
    const assertPortrait = async (scope = page) => {
      const portrait = scope.locator('img[src="/brand/companions/' + companion.characterId + '.png"]').first();
      await portrait.waitFor();
      await portrait.evaluate(async img => { await img.decode(); });
    };
    assert.ok((await page.locator('body').innerText()).includes(character));
    await assertPortrait();
    assert.equal(writes.length, 1);
    await capture('revealed');
    await page.reload();
    await profileLink.first().waitFor();
    assert.equal(await draw.count(), 0);
    assert.deepEqual((await store.load(owner)).profile.companion, companion);

    await profileLink.first().click();
    await input.waitFor();
    assert.ok((await page.locator('main').last().innerText()).includes(character));
    await assertPortrait();
    await capture('profile');
    await page.getByText('今はスキップ', { exact: true }).click();
    await page.waitForURL(url => url.pathname === '/noah');
    assert.equal(writes.length, 1);
    assert.deepEqual((await store.load(owner)).profile.fields, {});

    await profileLink.first().click();
    await input.fill('テスト用の表示名');
    await page.getByRole('button', { name: '同意して保存', exact: true }).click();
    await page.getByRole('link', { name: /とホームへ/ }).waitFor();
    assert.deepEqual((await store.load(owner)).profile.fields, { displayName: 'テスト用の表示名' });
    assert.equal(writes.length, 2);
    assert.equal(writes[1].body.action, 'displayName');
    assert.ok(writes[1].body.consentVersion);
    assert.deepEqual((await store.load(owner)).profile.companion, companion);
    await page.reload();
    await page.getByRole('link', { name: /とホームへ/ }).waitFor();
    assert.equal(await input.count(), 0);
    assert.equal(writes.length, 2);
    await page.goto(base + '/noah/ready/agent?id=fixture-agent');
    await page.getByRole('button', { name: '必要な情報を確認して使う' }).click();
    const sheet = page.getByRole('dialog', { name: 'このAgentの登録' });
    await sheet.getByRole('heading', { name: '入力は、もうできています。' }).waitFor();
    await assertPortrait(sheet);
    assert.ok(await sheet.getByText(character, { exact: true }).isVisible());
    assert.ok(await sheet.getByText('テスト用の表示名', { exact: true }).first().isVisible());
    assert.equal(await sheet.locator('input[name="nickname"]').count(), 0);
    assert.ok(await sheet.getByRole('button', { name: '同意して登録・続ける' }).isEnabled());
    assert.ok(await sheet.evaluate(element => element.scrollWidth <= element.clientWidth));
    await capture('registration');
    assert.equal(writes.length, 2);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
    reports.push({ width, characterId: companion.characterId, draws: 1, profileSaves: 1, pageErrors: errors.length });
    await context.close();
  }
} finally {
  await browser.close();
}
if (output) await writeFile(output + '/report.json', JSON.stringify(reports, null, 2) + '\n');
console.log(JSON.stringify(reports));
