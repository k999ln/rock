import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { eveBuildSmallTool, eveToolIcon } from '../lib/eve-part-extension.ts';
import { noahBlueprintLevels, noahBlueprints } from '../lib/noah-business.ts';
import {
  NOAH_INFO_PRODUCT_RULES, NOAH_TOOL_BASE_RATES, NOAH_TOOL_BUILDERS_SEEN, NOAH_TOOL_COPY, NOAH_TOOL_EVIDENCE, NOAH_TOOL_EXCLUDED, NOAH_TOOL_FAMILIES, NOAH_TOOL_STORES,
  eveThinkTools, noahSmallTools, noahToolBacklog, noahToolCounts, noahToolExcludedBy,
} from '../lib/noah-small-tools.ts';
import { smallToolEngines, smallToolSources } from '../scripts/noah-small-tools.mjs';

const ENGINES = smallToolEngines();
const text = (value) => (typeof value === 'string' ? value : '');

void test('catalog: about two hundred different one-job tools; no job twice; nothing from the excluded list', () => {
  const tools = noahSmallTools();
  assert.ok(tools.length >= 200, `${tools.length}`);
  assert.equal(new Set(tools.map((tool) => tool.id)).size, tools.length, 'ids are unique');
  assert.equal(new Set(tools.map((tool) => tool.job)).size, tools.length, 'no two tools do the same job');
  assert.equal(new Set(tools.map((tool) => tool.label)).size, tools.length, 'no two tools share a name');
  assert.equal(noahSmallTools(), tools, 'the same list every time');
  const stores = new Set(NOAH_TOOL_STORES.map((store) => store.id)), families = new Set(NOAH_TOOL_FAMILIES.map(([id]) => id));
  for (const tool of tools) {
    assert.ok(families.has(tool.family), tool.id);
    assert.ok(tool.stores.length && tool.stores.every((store) => stores.has(store)), tool.id);
    assert.deepEqual(noahToolExcludedBy(tool), [], `${tool.id} is not an excluded kind`);
    if (tool.engine) assert.ok(ENGINES.includes(tool.engine), `${tool.id}: engine ${tool.engine} exists`);
  }
  assert.deepEqual(new Set(tools.map((tool) => tool.family)), families, 'every family has a tool');
});

void test('excluded: a YouTube downloader, wall bypass and auto-clicking in other services are stopped; every quoted rule has its source', () => {
  assert.deepEqual(noahToolExcludedBy({ label: 'YouTube ダウンローダー', job: '動画を保存する', keyword: 'youtube downloader chrome' }), ['media-download']);
  assert.deepEqual(noahToolExcludedBy({ label: 'Video saver', job: 'save clips', keyword: 'download video from any site' }), ['media-download']);
  assert.deepEqual(noahToolExcludedBy({ label: '記事を読む', job: '有料記事を読む', keyword: 'bypass paywall' }), ['wall-bypass']);
  assert.deepEqual(noahToolExcludedBy({ label: '自動いいね', job: 'いいねを押す', keyword: 'auto like' }), ['site-automation']);
  assert.deepEqual(noahToolExcludedBy({ label: '動画の速さを変える', job: '再生の速さを変える', keyword: 'video speed controller' }), []);
  for (const rule of NOAH_TOOL_EXCLUDED) {
    assert.ok(rule.label && rule.reason, rule.id);
    if (rule.quote) assert.ok(rule.source.startsWith('https://'), `${rule.id}: a quote names its source`);
  }
  for (const item of [...NOAH_INFO_PRODUCT_RULES, ...NOAH_TOOL_EVIDENCE, ...NOAH_TOOL_BASE_RATES, ...NOAH_TOOL_BUILDERS_SEEN]) assert.ok(item.source.startsWith('https://'), JSON.stringify(item));
  // 考える側は、作らない物を一覧に足されても選ばない。
  const sneaky = { id: 'yt-save', family: 'media', familyLabel: '動画・音声の再生', engine: 'video-speed', runs: 'device', stores: ['own-site'], keyword: 'youtube downloader', label: '動画を保存', job: '動画を保存する' };
  assert.deepEqual(eveThinkTools({ engines: ENGINES, tools: [sneaky] }), []);
});

void test('think: only measured demand counts; what can be built now comes first; the order is fixed', () => {
  const none = eveThinkTools({ engines: [] }), plans = eveThinkTools({ engines: ENGINES });
  assert.equal(none.filter((plan) => plan.buildableNow).length, 0);
  const ready = plans.filter((plan) => plan.buildableNow);
  assert.deepEqual(ready.map((plan) => plan.id).sort(), ['copy-link', 'media-speed', 'page-outline', 'table-csv', 'text-count', 'text-tools']);
  assert.ok(ready.every((plan) => NOAH_TOOL_COPY[plan.id] && plan.readyStores.length), 'everything buildable has its selling text and a store the builder can target');
  assert.ok(ready.every((plan) => !plan.readyStores.includes('firefox-amo')), 'Firefox is not claimed until its build is verified');
  for (let i = 1; i < plans.length; i++) assert.ok(plans[i - 1].score >= plans[i].score);
  assert.deepEqual(eveThinkTools({ engines: ENGINES }).map((plan) => plan.id), plans.map((plan) => plan.id), 'deterministic');
  for (const plan of plans) assert.equal(plan.score, Math.round(plan.reasons.reduce((sum, reason) => sum + reason.points, 0) * 100) / 100, `${plan.id}: the score is the sum of its shown reasons`);
  // 測った数は、出どころがある時だけ受け取る。数が無い道具に、需要の点は付かない。
  const pick = (list, id) => list.find((plan) => plan.id === id);
  assert.ok(!pick(plans, 'pdf-merge').reasons.some((reason) => reason.rule === '測った需要'));
  const measured = eveThinkTools({ engines: ENGINES, signals: [{ toolId: 'pdf-merge', monthlySearches: 100_000, source: 'https://example.com/keyword-report', checkedAt: 1_800_000_000_000 }] });
  assert.equal(pick(measured, 'pdf-merge').score, pick(plans, 'pdf-merge').score + 50);
  assert.throws(() => eveThinkTools({ engines: ENGINES, signals: [{ toolId: 'pdf-merge', monthlySearches: 100_000, source: 'guess', checkedAt: 1 }] }), /出どころ/);
  const backlog = noahToolBacklog(plans, 10);
  assert.equal(backlog.length, 10);
  assert.ok(backlog.every((plan) => !plan.buildableNow));
  const counts = noahToolCounts(plans);
  assert.equal(counts.tools, plans.length);
  assert.equal(counts.buildableNow, 6);
  assert.equal(counts.deviceOnly + counts.needServer, counts.tools);
});

void test('build (dev): a Manifest V3 extension with only the permissions the tool needs, bilingual listing with the price line, and entry pages that work on their own', async () => {
  for (const tool of eveThinkTools({ engines: ENGINES }).filter((plan) => plan.buildableNow)) {
    const sources = await smallToolSources(tool.engine);
    const build = eveBuildSmallTool({ tool, sources, mode: 'dev', version: '0.1.0' });
    assert.deepEqual(build.problems, [], tool.id);
    const manifest = JSON.parse(build.extension['manifest.json']);
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.permissions, ['storage', ...sources.meta.permissions], tool.id);
    assert.ok(manifest.permissions.every((permission) => ['storage', 'activeTab', 'scripting'].includes(permission)), tool.id);
    assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*'], 'the development build can read only the local test page');
    assert.equal(manifest.background, undefined);
    assert.equal(manifest.content_scripts, undefined);
    for (const lang of ['ja', 'en']) {
      const messages = JSON.parse(build.extension[`_locales/${lang}/messages.json`]);
      assert.equal(messages.name.message, NOAH_TOOL_COPY[tool.id].name[lang]);
      assert.ok(Array.from(messages.description.message).length <= 132, `${tool.id} ${lang}: ${Array.from(messages.description.message).length}`);
      assert.match(build.listing.description[lang], lang === 'ja' ? /1 日 5 回まで無料/ : /Free for up to 5 uses per day/);
      assert.match(build.listing.description[lang], lang === 'ja' ? /有料です/ : /paid plan/);
      for (const permission of manifest.permissions) assert.ok(build.listing.description[lang].includes(`- ${permission}: `), `${tool.id} ${lang}: ${permission} is explained`);
    }
    for (const size of [16, 48, 128]) {
      const png = build.extension[`icons/${size}.png`];
      assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
      assert.equal(new DataView(png.buffer, png.byteOffset).getUint32(16), size);
    }
    assert.match(build.extension['build.js'], /"devTab": true/);
    assert.match(build.site['index.html'], /<meta name="robots" content="noindex">/, 'a development page stays out of search');
    assert.equal((build.site['index.html'].match(/<h1>/gu) ?? []).length, 1);
    for (const [name, value] of Object.entries({ ...build.extension, ...build.site })) {
      if (typeof value !== 'string') continue;
      assert.doesNotMatch(value, /<script[^>]+src=["']?https?:/iu, `${tool.id}/${name}: no outside code`);
      assert.doesNotMatch(value, /\beval\s*\(/u, `${tool.id}/${name}`);
    }
    if (sources.meta.web) {
      assert.ok(build.site['app/app.js'] && build.site['app/engine.js']);
      assert.match(build.site['app/build.js'], /"devTab": false/, 'the web page never has the test switch');
    } else {
      assert.equal(build.site['app/app.js'], undefined);
    }
  }
});

void test('build: one tool, many entry pages — each page shows a real before/after and opens with that conversion chosen', async () => {
  const tool = noahSmallTools().find((item) => item.id === 'text-tools'), sources = await smallToolSources('text-tools');
  const build = eveBuildSmallTool({ tool, sources, mode: 'dev', version: '0.1.0' });
  assert.equal(sources.variants.length, 16);
  const pages = Object.keys(build.site).filter((name) => name.endsWith('index.html'));
  assert.equal(pages.length, 2 + 16 * 2, 'home and one page per conversion, in Japanese and English');
  const page = build.site['t/zenkaku-to-hankaku/index.html'];
  assert.match(page, /<html lang="ja" data-preset="t=zenkaku-to-hankaku">/);
  assert.match(page, /<h1>全角の英数字と記号を半角にする<\/h1>/);
  assert.ok(page.includes('ABC 123!'), 'the page shows the result of the real conversion');
  assert.match(page, /href="\.\.\/\.\.\/app\/style\.css"/);
  assert.match(build.site['en/t/json-pretty/index.html'], /<html lang="en" data-preset="t=json-pretty">/);
  // 同じ中身の拡張機能を、言葉の数だけ出さない。拡張機能は 1 つ。
  assert.equal(Object.keys(build.extension).filter((name) => name === 'manifest.json').length, 1);
});

void test('build (release): refused until payment, price and the seller notice are set; the released extension reads no site by default', async () => {
  const tool = noahSmallTools().find((item) => item.id === 'copy-link'), sources = await smallToolSources('copy-link');
  const bare = eveBuildSmallTool({ tool, sources, mode: 'release', version: '1.0.0' });
  assert.equal(bare.problems.length, 3);
  assert.match(bare.problems.join('\n'), /決済の行き先/);
  assert.match(bare.problems.join('\n'), /値段の表示/);
  assert.match(bare.problems.join('\n'), /特定商取引法/);
  const http = eveBuildSmallTool({ tool, sources, mode: 'release', version: '1.0.0', priceLabel: { ja: '月 300 円', en: '$2 / month' }, license: { checkoutUrl: 'http://pay.example/x', verifyUrl: 'https://pay.example/verify' }, seller: { name: 'avocado', contactUrl: 'https://example.com/contact', legalUrl: 'https://example.com/legal' } });
  assert.match(http.problems.join('\n'), /決済の行き先/, 'payment links must be https');
  const full = eveBuildSmallTool({ tool, sources, mode: 'release', version: '1.0.0', free: { freeUses: 3, periodMs: 0 }, priceLabel: { ja: '月 300 円', en: '$2 / month' }, license: { checkoutUrl: 'https://pay.example/buy', verifyUrl: 'https://pay.example/verify' }, storeUrl: 'https://store.example/item', seller: { name: 'avocado', contactUrl: 'https://example.com/contact', legalUrl: 'https://example.com/legal' } });
  assert.deepEqual(full.problems, []);
  const manifest = JSON.parse(full.extension['manifest.json']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.version, '1.0.0');
  assert.match(full.extension['build.js'], /"devTab": false/);
  assert.match(full.listing.description.ja, /合計 3 回まで無料で使えます。\nそれより多く使う時は有料です（月 300 円）。/);
  assert.match(full.listing.description.en, /\$2 \/ month/);
  assert.doesNotMatch(full.site['index.html'], /noindex/);
  assert.match(full.site['index.html'], /特定商取引法に基づく表示/);
  assert.match(full.site['index.html'], /href="https:\/\/store\.example\/item"/);
});

void test('build: no tool without selling text, no engine mismatch, nothing that sends text off the device', async () => {
  const sources = await smallToolSources('text-count');
  const tools = noahSmallTools();
  assert.throws(() => eveBuildSmallTool({ tool: tools.find((item) => item.id === 'pdf-merge'), sources, mode: 'dev', version: '0.1.0' }), /売る時の名前と説明/);
  assert.throws(() => eveBuildSmallTool({ tool: tools.find((item) => item.id === 'text-tools'), sources, mode: 'dev', version: '0.1.0' }), /合いません/);
  assert.throws(() => eveBuildSmallTool({ tool: tools.find((item) => item.id === 'text-count'), sources, mode: 'dev', version: 'one' }), /版/);
  const server = { ...tools.find((item) => item.id === 'text-count'), runs: 'server' };
  assert.match(eveBuildSmallTool({ tool: server, sources, mode: 'dev', version: '0.1.0' }).problems.join('\n'), /端末の外へ文字を送る/);
  assert.deepEqual([...eveToolIcon(16, 'text', 'CC')], [...eveToolIcon(16, 'text', 'CC')], 'the icon is the same bytes every time');
  assert.notDeepEqual([...eveToolIcon(16, 'text', 'CC')], [...eveToolIcon(16, 'copy', 'CC')], 'families have different colours');
});

void test('engines: counting, CSV, links and conversions give the documented results', async () => {
  const kit = (engine) => import(new URL(`../toolkits/small-tools/engines/${engine}/core.js`, import.meta.url));
  const { countText } = await kit('text-count');
  assert.deepEqual(countText('こんにちは world'), { chars: 11, charsNoSpace: 10, lines: 1, words: 1, bytes: 21, sheets: 1 });
  assert.deepEqual(countText(''), { chars: 0, charsNoSpace: 0, lines: 0, words: 0, bytes: 0, sheets: 0 });
  assert.equal(countText('👨‍👩‍👧 が 1 人').chars, 7, 'a family emoji is one character');
  assert.equal(countText('a\nb\r\nc').lines, 3);
  const { toCsv } = await kit('table-csv');
  assert.equal(toCsv([['a', 'b,c'], ['d"e', 'f\ng']]), 'a,"b,c"\r\n"d""e","f\ng"\r\n');
  assert.equal(toCsv([['あ']], { bom: true }).charCodeAt(0), 0xFEFF);
  assert.equal(toCsv([]), '');
  const { formatLink } = await kit('copy-link');
  const page = { title: ' A [B]  C ', url: 'https://example.com/a (b)' };
  assert.equal(formatLink('markdown', page), '[A \\[B\\] C](https://example.com/a%20%28b%29)');
  assert.equal(formatLink('html', { title: 'a<b>"c"', url: 'https://example.com/?x=1&y=2' }), '<a href="https://example.com/?x=1&amp;y=2">a&lt;b&gt;&quot;c&quot;</a>');
  assert.equal(formatLink('plain', page), 'A [B] C\nhttps://example.com/a (b)');
  assert.equal(formatLink('title', { title: '', url: 'https://example.com/' }), 'https://example.com/');
  const { TRANSFORMS, TRANSFORM_IDS } = await kit('text-tools');
  for (const id of TRANSFORM_IDS) assert.ok(TRANSFORMS[id].ja && TRANSFORMS[id].en && TRANSFORMS[id].keyword && TRANSFORMS[id].sample && typeof TRANSFORMS[id].run(TRANSFORMS[id].sample) === 'string', id);
  const round = (a, b, value) => TRANSFORMS[b].run(TRANSFORMS[a].run(value));
  assert.equal(round('base64-encode', 'base64-decode', '日本語 and emoji 🙂'), '日本語 and emoji 🙂');
  assert.equal(round('url-encode', 'url-decode', 'a b&c=日本'), 'a b&c=日本');
  assert.equal(round('hankaku-to-zenkaku', 'zenkaku-to-hankaku', 'Noah 2026!'), 'Noah 2026!');
  assert.equal(TRANSFORMS['remove-line-breaks'].run('東京\n都\nNew\nYork'), '東京都New York');
  assert.equal(TRANSFORMS['remove-line-breaks'].run('line one\r\nline two\r\r\n\nend.\n(next)\r\n日本語'), 'line one line two end. (next)日本語');
  // 空の行が多い文でも、すぐ終わる。改行の読み方が 2 通りある正規表現だと、空の行 30 個で 10 秒以上かかる（CodeQL の指摘）。
  const startedAt = performance.now();
  assert.equal(TRANSFORMS['remove-line-breaks'].run(`!${'\r\n'.repeat(30)}。`), '!。');
  assert.equal(TRANSFORMS['remove-line-breaks'].run(`!${'\r\n'.repeat(50_000)}。`), '!。');
  assert.ok(performance.now() - startedAt < 1_000, 'remove-line-breaks must not backtrack');
  assert.throws(() => TRANSFORMS['json-pretty'].run('{bad'));
  const { clampSpeed } = await kit('video-speed');
  assert.deepEqual([clampSpeed(0), clampSpeed(9), clampSpeed(1.26), clampSpeed('x')], [1, 4, 1.26, 1]);
  const { outlineNotes } = await kit('page-outline');
  const base = { title: 't', description: 'd', headings: [{ level: 1, text: 'a' }, { level: 2, text: 'b' }], imagesWithoutAlt: 0, lang: 'ja', robots: '' };
  assert.deepEqual(outlineNotes(base), []);
  assert.deepEqual(outlineNotes({ ...base, title: '', headings: [{ level: 2, text: 'a' }, { level: 4, text: 'b' }], robots: 'NOINDEX' }), ['noTitle', 'noH1', 'skippedLevel', 'noindex']);
});

void test('gate: free uses are counted on the device, reset after the period, and a paid key is trusted for one day at most', async () => {
  const tool = noahSmallTools().find((item) => item.id === 'text-tools'), sources = await smallToolSources('text-tools');
  const build = eveBuildSmallTool({ tool, sources, mode: 'release', version: '1.0.0', free: { freeUses: 2, periodMs: 86_400_000 }, priceLabel: { ja: '月 300 円', en: '$2 / month' }, license: { checkoutUrl: 'https://pay.example/buy', verifyUrl: 'https://pay.example/verify' }, seller: { name: 'a', contactUrl: 'https://example.com/c', legalUrl: 'https://example.com/l' } });
  const dir = mkdtempSync(path.join(tmpdir(), 'noah-small-tools-'));
  const saved = { localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), fetch: globalThis.fetch };
  try {
    for (const [name, value] of Object.entries(build.site)) {
      if (!name.startsWith('app/')) continue;
      mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      writeFileSync(path.join(dir, name), value);
    }
    const memory = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (key) => (memory.has(key) ? memory.get(key) : null), setItem: (key, value) => { memory.set(key, String(value)); } } });
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      const valid = JSON.parse(init.body).key === 'GOOD-KEY-0001';
      return { ok: true, json: async () => ({ valid, until: 9_999_999_999_999 }) };
    };
    const gate = await import(pathToFileURL(path.join(dir, 'app', 'gate.js')).href);
    const day = 86_400_000, t0 = 1_800_000_000_000;
    assert.deepEqual(await gate.gateStatus(t0), { allowed: true, paid: false, left: 2 });
    await gate.gateSpend(t0);
    await gate.gateSpend(t0 + 1);
    assert.deepEqual(await gate.gateStatus(t0 + 2), { allowed: false, paid: false, left: 0 });
    assert.deepEqual(await gate.gateStatus(t0 + day), { allowed: true, paid: false, left: 2 }, 'the count returns the next day');
    await gate.gateSpend(t0 + day);
    assert.equal((await gate.gateStatus(t0 + day + 1)).left, 1);
    assert.deepEqual(await gate.gateActivate('short', t0 + day), { ok: false, reason: 'format' });
    assert.equal(calls.length, 0, 'a malformed key is not sent anywhere');
    assert.deepEqual(await gate.gateActivate('BAD-KEY-00000', t0 + day), { ok: false, reason: 'invalid' });
    assert.deepEqual(calls[0], { url: 'https://pay.example/verify', body: { product: 'text-tools', key: 'BAD-KEY-00000' } }, 'only the product name and the key are sent');
    const ok = await gate.gateActivate('GOOD-KEY-0001', t0 + day);
    assert.equal(ok.ok, true);
    assert.equal(ok.until, t0 + day + gate.LICENSE_TTL_MS, 'the device trusts the answer for one day at most');
    assert.deepEqual(await gate.gateStatus(t0 + day + 10), { allowed: true, paid: true, left: null });
    await gate.gateSpend(t0 + day + 10);
    assert.deepEqual(await gate.gateStatus(t0 + 2 * day + 10), { allowed: true, paid: false, left: 2 }, 'without a new check the paid state ends, and the free count is back');
    // つながらない時: 有料にはならないが、無料の回数はそのまま使える。
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.deepEqual(await gate.gateActivate('GOOD-KEY-0001', t0 + 3 * day), { ok: false, reason: 'network' });
    assert.equal((await gate.gateStatus(t0 + 3 * day)).allowed, true);
  } finally {
    if (saved.localStorage) Object.defineProperty(globalThis, 'localStorage', saved.localStorage); else delete globalThis.localStorage;
    globalThis.fetch = saved.fetch;
    rmSync(dir, { recursive: true, force: true });
  }
});

void test('blueprints: small tools are one more way to earn in Noah — the person sets the price, registers the payment and presses submit', () => {
  const tools = noahBlueprints().filter((blueprint) => blueprint.model === 'tool');
  const pairs = new Set(noahSmallTools().flatMap((tool) => tool.stores.map((store) => `tool:${tool.family}:${store}`)));
  assert.deepEqual(new Set(tools.map((blueprint) => blueprint.id)), pairs, 'one blueprint for each family and store that the catalog really uses');
  assert.ok(tools.length >= 90, `${tools.length}`);
  const buildable = new Set(NOAH_TOOL_STORES.filter((store) => store.buildable).map((store) => store.id));
  for (const blueprint of tools) {
    const store = blueprint.id.split(':')[2], byId = new Map(blueprint.steps.map((step) => [step.id, step]));
    assert.equal(!!blueprint.hold, !buildable.has(store), `${blueprint.id}: held exactly when the builder cannot target the store yet`);
    assert.equal(byId.get('price').kind, 'review');
    assert.equal(byId.get('pay-setup').kind, 'tap');
    assert.equal(byId.get('submit').kind, 'tap');
    assert.equal(byId.get('legal-notice').kind, 'review');
    assert.deepEqual([byId.get('spec').capability, byId.get('tool').capability, byId.get('tool-test').capability, byId.get('policy').capability], ['tool.spec', 'tool.build', 'tool.test', 'compliance.check']);
    assert.ok(byId.get('submit').after.includes('policy') && byId.get('submit').after.includes('pay-setup') && byId.get('submit').after.includes('entry-host'), `${blueprint.id}: nothing is submitted before the policy check, payment and entry pages`);
    assert.ok(byId.get('tool').after.includes('price'), `${blueprint.id}: the tool is built with the price the person chose`);
    assert.ok(blueprint.accounts.includes('stripe') && blueprint.accounts.includes('hosting'));
    assert.deepEqual(noahBlueprintLevels(blueprint.steps).at(-1).map((step) => step.id), ['decide', 'payout']);
  }
  assert.deepEqual(tools.find((blueprint) => blueprint.id === 'tool:money:own-site').accounts, ['hosting', 'stripe']);
  assert.equal(text(tools.find((blueprint) => blueprint.id === 'tool:text:chrome-web-store').label), '文字の小さな道具 × Chrome ウェブストア');
});
