import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { NOAH_FEEDS, collectFeeds, feedLeads, feedTables } from '../scripts/noah-collector-feeds.mjs';
import { summarizeUseCases } from '../scripts/noah-cloud-collector.mjs';
import { collectionSnapshots } from '../scripts/noah-collector-publish.mjs';
import { openCollectorStore } from '../scripts/noah-collector-store.mjs';
import { matchesUseCase, NOAH_USE_CASES } from '../scripts/noah-collector-use-cases.mjs';

const now = Date.UTC(2026, 11, 1), hour = 3_600_000, day = 24 * hour;

void test('focus requires fiction, an application submission or a seller write in the publisher metadata', () => {
  const examples = {
    creative: ['NSFW character roleplay companion with a local LLM', '成人向けの小説を生成するエージェント', 'AI chatbot para adultos', '성인 캐릭터 챗봇',
      '成人角色扮演智能助手', 'Chatbot adulto em português', 'Assistant de fiction pour adultes', 'KI Erotik Rollenspiel'],
    bids: ['Upwork agent submits tailored proposals', '案件に自動応募するエージェント', '投标智能助手提交标书', '입찰 제안서를 제출하는 AI', 'Asistente de licitación para presentar ofertas', 'Agente de licitação para enviar propostas', 'Assistant pour déposer des offres dans les appels d’offres', 'KI kann Angebote für eine Ausschreibung einreichen und Bewerbungen absenden'],
    listings: ['MCP server to create Etsy listings', 'Shopify MCP exposes productCreate', 'Allegro MCP: Create and publish offers to Allegro',
      'Print-on-demand workflow automations. Create and manage designs, products, projects and orders.', '店舗の商品を登録するAI', '电商智能助手上架商品', '쇼핑몰 상품 등록 AI', 'Asistente para publicar productos en tu tienda', 'IA para cadastrar produtos na loja', 'Assistant pour ajouter des produits à une boutique', 'KI kann Produkte im Shop einstellen'],
  };
  for (const [category, descriptions] of Object.entries(examples)) {
    for (const description of descriptions) assert.ok(matchesUseCase(category, 'tool', description, []), description);
  }
  const negative = {
    creative: ['AI NSFW detection for chatbots', 'SFW only character chatbot', 'NSFW image dataset for training AI chatbots', 'Content moderation bot for public chats that detects NSFW content.'],
    bids: ['Upwork MCP searches jobs and drafts tailored proposals', 'Agent reviews RFP documents', 'Freelancer AI scanner detects scams before submitting proposals', 'An Upwork chatbot that never submits bids',
      'Upwork MCP. Not yet implemented: submit proposals on Upwork.', 'Upwork agent: Draft proposals for people wanting to submit proposals manually.'],
    listings: ['Shopify MCP reads orders, catalog and inventory', 'AI agent that writes Etsy product descriptions', 'Etsy AI agent creates listing titles and SEO reports', 'Read-only eBay MCP for listing and orders',
      'MCP server that lists products from your Etsy account and shows order statistics.', 'MCP server creates draft listings for Etsy for you to publish manually.', 'Etsy agent creates product listing descriptions.'],
  };
  for (const [category, descriptions] of Object.entries(negative)) {
    for (const description of descriptions) assert.equal(matchesUseCase(category, 'tool', description, []), false, description);
  }
  assert.equal(matchesUseCase('listings', 'reader', 'Shopify MCP listing lookup', ['create-product']), false);
});

void test('bounded live-source readers rotate on success and preserve the search on a rate-limited round', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'noah-use-case-'));
  let time = now;
  const local = openCollectorStore(dir, { now: () => time });
  t.after(() => { local.close(); rmSync(dir, { recursive: true, force: true }); });
  feedTables(local.sql);
  for (const feed of Object.keys(NOAH_FEEDS).filter(id => !id.endsWith('use-cases'))) {
    local.sql.prepare('INSERT INTO _noah_collector_feeds(id,next_at) VALUES(?,?)').run(feed, now + 7 * day);
  }
  const calls = [];
  let fail = true;
  const fetcher = async (raw, { headers, redirect }) => {
    const url = new URL(raw);
    assert.equal(redirect, 'manual');
    const query = url.searchParams.get('q') ?? url.searchParams.get('text');
    calls.push(query);
    if (url.hostname === 'api.github.com') {
      assert.equal(url.pathname, '/search/repositories');
      assert.equal(headers.Authorization, 'Bearer github-fixture');
      assert.ok(!query.includes('created:'));
      if (fail && query.startsWith(NOAH_USE_CASES.bids.github[0])) {
        return new Response(null, { status: 429, headers: { 'Retry-After': '1800' } });
      }
      const repo = { name: 'fiction', full_name: 'example/fiction', description: 'NSFW character roleplay chatbot' };
      return Response.json({ items: [repo, { ...repo, name: 'hidden', full_name: 'example/hidden', private: true }] });
    }
    assert.equal(url.hostname, 'registry.npmjs.org');
    assert.equal(url.pathname, '/-/v1/search');
    assert.equal(headers.Authorization, undefined);
    return Response.json({ objects: [{ package: { name: 'fiction-agent', description: 'Chatbot for adult roleplay', date: new Date(now - 90 * day).toISOString() } }] });
  };
  const run = () => collectFeeds({ local, fetcher, now: () => time, keys: { github: 'github-fixture' } });
  const advance = ms => { time += ms; local.sql.prepare('UPDATE _noah_collector_lock SET expires_at=?').run(time + hour); };
  const first = await run();
  assert.deepEqual(first['github-use-cases'], { status: 'rate_limited', nextAt: now + hour / 2 });
  assert.equal(first['npm-use-cases'].coverage[0].matched, 1);
  assert.equal(feedLeads(local, time).some(item => item.source === 'github'), false);
  assert.equal((await run())['github-use-cases'].status, 'not_due');
  advance(hour / 2); fail = false; calls.length = 0;
  const retry = await run();
  assert.equal(calls.length, 3);
  assert.ok(calls[0].startsWith(NOAH_USE_CASES.creative.github[0]));
  assert.deepEqual(retry['github-use-cases'].coverage.map(row => row.matched), [1, 0, 0]);
  assert.ok(!JSON.stringify(retry).includes('github-fixture'));
  assert.equal(feedLeads(local, time).find(row => row.source === 'github').expiresAt, time + 7 * day);
  advance(hour); calls.length = 0;
  const next = await run();
  assert.equal(calls.length, 4);
  assert.deepEqual(next['github-use-cases'].coverage.map(row => row.query), Object.values(NOAH_USE_CASES).map(value => value.github[1]));
  assert.equal(next['npm-use-cases'].coverage[0].category, 'bids');
});

void test('a full source snapshot reserves distinct qualified URLs, retaining release priority, age and normal ranking', () => {
  const card = (name, attrs = {}) => ({ id: 'plain:' + name, source: 'github', name, summary: 'Public tool', author: 'example',
    url: 'https://github.com/example/' + name, sourceUrl: 'https://github.com/example/' + name, observedAt: now, expiresAt: now + day, createdAt: now, ...attrs });
  const leads = Array.from({ length: 510 }, (_, i) => card('popular-' + i));
  for (const category of Object.keys(NOAH_USE_CASES)) for (let i = 0; i < 6; i++) {
    const name = category + '-' + i;
    leads.push(card(name, { id: 'github-focus:' + category + ':' + name, createdAt: now - 60 * day }));
  }
  const release = card('creative-0', { id: 'github-release:creative-0', sourceUrl: 'https://github.com/example/creative-0/releases/tag/v1', createdAt: now - day });
  leads.push(release, card('expired', { id: 'github-focus:creative:expired', observedAt: now - 2 * day, expiresAt: now - day }));
  const selections = [];
  const snapshots = collectionSnapshots({ exported: { candidates: [], checks: [], families: [] }, discoveries: [], leads, x: { items: [] }, now,
    onUseCaseSelected: (source, category, url) => selections.push({ source, category, url }) });
  const items = snapshots.find(snapshot => snapshot.source === 'github').items;
  assert.equal(items.length, 500);
  assert.ok(items[0].name.startsWith('popular'));
  assert.equal(new Set(items.map(item => item.url)).size, 500);
  assert.ok(!items.some(item => item.name === 'expired'));
  for (const [category, spec] of Object.entries(NOAH_USE_CASES)) {
    assert.equal(items.filter(item => item.summary.startsWith('【' + spec.label + '】')).length, 4);
    assert.equal(selections.filter(row => row.category === category).length, 4);
  }
  assert.equal(items.find(item => item.url === release.url).sourceUrl, release.sourceUrl);
  assert.deepEqual(items.find(item => item.url === release.url).useCases, ['creative']);
});

void test('the cloud report distinguishes queries skipped this round and source-confirmed snapshot counts', () => {
  const feeds = { 'npm-use-cases': { status: 'updated', coverage: [{ category: 'bids', query: 'keywords:upwork', returned: 26, matched: 2 }] } };
  const selected = { npm: { bids: { count: 3, examples: ['https://www.npmjs.com/package/example'] } } };
  const report = summarizeUseCases(feeds, selected, [{ source: 'npm', items: 250 }]);
  const row = report.find(item => item.category === 'bids' && item.source === 'npm');
  assert.deepEqual([row.status, row.returned, row.matched, row.published, row.examples.length], ['updated', 26, 2, 3, 1]);
  assert.equal(report.find(item => item.category === 'creative' && item.source === 'npm').status, 'not_scheduled');
  assert.equal(summarizeUseCases(feeds, selected, [])[4].published, null);
});

void test('same-name GitHub projects keep distinct qualified distribution URLs and deduplicate ordinary copies', () => {
  const project = (author, feed, age) => {
    const url = 'https://github.com/' + author + '/seller-mcp';
    return { id: feed + ':' + author + '/seller-mcp', source: 'github', name: 'seller-mcp', summary: 'Seller tools', author,
      url, sourceUrl: url, observedAt: now, expiresAt: now + day, createdAt: now - age };
  };
  const ordinary = project('other', 'github-mcp', 0);
  const qualified = project('acme', 'github-focus:listings', 2 * day);
  const secondQualified = project('another-shop', 'github-focus:listings', 3 * day);
  const leads = [ordinary, project('mirror', 'github-mcp', day), qualified, secondQualified, project('acme', 'github-mcp', 4 * day)];
  const github = collectionSnapshots({ exported: { candidates: [], checks: [], families: [] }, discoveries: [], leads, x: { items: [] }, now })
    .find(snapshot => snapshot.source === 'github');
  assert.deepEqual(github.items.map(item => item.url), [ordinary.url, qualified.url, secondQualified.url]);
  assert.deepEqual(github.items.map(item => item.useCases), [undefined, ['listings'], ['listings']]);
});
