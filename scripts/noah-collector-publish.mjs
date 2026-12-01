import { NOAH_COLLECTION_LIMITS, NOAH_COLLECTION_PATH, collectionSignature, collectionUrl, noahCollectionBlocked, noahCollectionHot, parseCollectionSnapshot } from '../lib/noah-collection.ts';
import { looksLikeNoahSecret } from '../lib/noah-connect-requirements.ts';
import { xAgentProject } from './noah-collector-x.mjs';
import { NOAH_USE_CASES, listingUseCase } from './noah-collector-use-cases.mjs';

const text = (value, max) => Array.from(String(value ?? '')).map(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 ? ' ' : char).join('').slice(0, max);
/**
 * 出所ごとの紹介のスナップショット。各出所の中で「新しく使いやすい順」（lib/noah-collection.ts の noahCollectionHot）に並べ、同じ配布 URL は 1 件にして、500 件まで。
 * leads: 足した出所（scripts/noah-collector-feeds.mjs）。sent: 本番の一覧へ入れ終えた系列（スマホで今すぐ・詳細へのリンクは、入れ終えた物だけ）。
 * X は、公式 API の鍵が有る時だけ出す（鍵の無い収集機が、運営の Codex が送った X の紹介を、空で上書きしないため）。Reddit・Bluesky は、ここでは出さない。
 */
export function collectionSnapshots({ exported, discoveries, x, now, leads = [], sent = new Set(), xConfigured = x?.status !== 'needs_credentials', scout = [], onUseCaseSelected }) {
  // scout: 読んだ紹介のファイル（data/noah-scout/leads.json）の紹介。ファイルに有る出所だけを送る（無い出所は、前の掲載を空で上書きしない）。
  const scoutSources = [...new Set(scout.map(item => item.source))].filter(source => !(source === 'x' && xConfigured));
  const sources = ['github', 'huggingface', 'mcp-registry', 'hackernews', 'npm', 'docker', 'smithery', 'awesome', 'producthunt', ...(xConfigured ? ['x'] : []), ...scoutSources];
  const pending = new Map(sources.map(source => [source, []]));
  const add = item => {
    const list = pending.get(item.source);
    if (!list) return;
    try {
      if (looksLikeNoahSecret(item.name) || looksLikeNoahSecret(item.summary) || noahCollectionBlocked(item)) return;
      const clean = Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined));
      list.push(parseCollectionSnapshot({ schema: 'noah-collection/1', source: item.source, collectedAt: now, items: [clean] }, now).items[0]);
    } catch { /* Public metadata that violates the publication contract stays local. */ }
  };
  for (const row of discoveries) {
    const metadata = row.metadata, observedAt = row.checked_at;
    if (observedAt + NOAH_COLLECTION_LIMITS.maxAgeMs <= now) continue;
    const url = xAgentProject(metadata.url) ?? metadata.url;
    add({ id: row.id, source: row.provider, name: text(metadata.name, 200), summary: text(metadata.summary, 500), author: text(metadata.author, 200), url, sourceUrl: metadata.url, observedAt, expiresAt: observedAt + NOAH_COLLECTION_LIMITS.maxAgeMs,
      ...(row.first_seen_at ? { createdAt: Math.min(row.first_seen_at, observedAt) } : {}), ...(row.provider === 'huggingface' ? { run: 'space' } : {}), ...(metadata.metrics ? { metrics: metadata.metrics } : {}) });
  }
  const candidates = new Map(exported.candidates.map(row => [row.id, row]));
  const checks = new Map(exported.checks.map(row => [row.candidate_id, row]));
  for (const family of exported.families) {
    const row = candidates.get(family.representative_id), check = checks.get(family.representative_id);
    if (!row || !check?.checked_at) continue;
    try {
      const record = JSON.parse(row.record_json), target = JSON.parse(check.connect_json).target?.url;
      const candidateUrl = record.repository?.url || record.websiteUrl || target;
      const url = xAgentProject(candidateUrl) ?? collectionUrl(candidateUrl), observedAt = check.checked_at;
      if (observedAt + NOAH_COLLECTION_LIMITS.maxAgeMs <= now) continue;
      // 鍵・サインインが要る物は「鍵が要る」。鍵なしで握手が通った物は、本番の一覧へ入れ終えていれば「スマホで今すぐ」（詳細へつなぐ）。
      const keyed = Number(check.setup) === 1 || ['oauth', 'key', 'payment'].includes(check.auth);
      const run = keyed ? { run: 'key' } : sent.has(family.id) ? { run: 'phone', familyId: family.id } : {};
      const createdAt = Math.min(Number(row.first_seen_at) || observedAt, Number(row.source_updated_at) || Number(row.first_seen_at) || observedAt);
      add({ id: row.id, source: 'mcp-registry', name: text(row.name, 200), summary: text(row.summary, 500), author: text(row.group_key, 200), url,
        sourceUrl: `https://registry.modelcontextprotocol.io/v0.1/servers/${encodeURIComponent(row.external_key)}/versions/latest`, observedAt, expiresAt: observedAt + NOAH_COLLECTION_LIMITS.maxAgeMs, createdAt, ...run });
    } catch { /* Keep malformed or private URLs out of the public cards. */ }
  }
  for (const item of leads) add(item);
  if (xConfigured) for (const item of x.items) add(item);
  for (const item of scout) add(item);
  return sources.map(source => {
    // 同じ配布 URL は、並びの上の 1 件だけ（別の出所の紹介は、公開の API が 1 枚にまとめる）。
    const candidates = pending.get(source);
    const releases = new Map();
    for (const item of candidates) {
      if (item.expiresAt <= now || !item.id.startsWith('github-release:')) continue;
      const prior = releases.get(item.url);
      if (!prior || item.createdAt > prior.createdAt) releases.set(item.url, item);
    }
    const freshestRatings = new Map(), categoriesByUrl = new Map();
    for (const item of candidates) {
      if (item.expiresAt <= now) continue;
      const category = listingUseCase(item.id);
      if (category) {
        const categories = categoriesByUrl.get(item.url) ?? new Set();
        categories.add(category);
        categoriesByUrl.set(item.url, categories);
      }
      if (!item.metrics || !releases.has(item.url)) continue;
      const prior = freshestRatings.get(item.url);
      if (!prior || item.observedAt > prior.observedAt) freshestRatings.set(item.url, item);
    }
    const ranked = candidates.filter(item => item.expiresAt > now && (!releases.has(item.url) || releases.get(item.url) === item))
      .map(item => freshestRatings.has(item.url) ? { ...item, metrics: freshestRatings.get(item.url).metrics } : item)
      .map(item => ({ item, hot: noahCollectionHot({ sources: [item], run: item.run, name: item.name, summary: item.summary }) }))
      .sort((a, b) => b.hot - a.hot || a.item.id.localeCompare(b.item.id));
    // 同名の写しは上位だけ残す。用途を確認した GitHub repo は作者が違えば同じ名前を使える。
    const urls = new Set(), ids = new Set(), names = new Set(), eligible = [];
    for (const { item } of ranked) {
      const name = item.name.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
      const distinctGitHubProject = source === 'github' && categoriesByUrl.has(item.url);
      if (urls.has(item.url) || ids.has(item.id) || (source !== 'x' && names.has(name) && !distinctGitHubProject)) continue;
      urls.add(item.url); ids.add(item.id); names.add(name); eligible.push(item);
    }
    // Keep four ranked distribution URLs per use case even when the ordinary source feed fills up.
    // Membership follows the URL so an official release can still represent the same project.
    const selected = new Set();
    if (categoriesByUrl.size && eligible.length > NOAH_COLLECTION_LIMITS.items) {
      for (const category of Object.keys(NOAH_USE_CASES)) {
        const keep = eligible.filter(row => categoriesByUrl.get(row.url)?.has(category)).slice(0, 4);
        for (const item of keep) selected.add(item);
      }
    }
    for (const item of eligible) {
      if (selected.size >= NOAH_COLLECTION_LIMITS.items) break;
      selected.add(item);
    }
    const items = eligible.filter(item => selected.has(item)).map(item => {
      const categories = [...(categoriesByUrl.get(item.url) ?? [])];
      for (const category of categories) onUseCaseSelected?.(source, category, item.sourceUrl);
      const labels = categories.map(category => NOAH_USE_CASES[category].label);
      return labels.length ? { ...item, useCases: categories, summary: text('【' + labels.join('・') + '】' + item.summary, 500) } : item;
    });
    return { schema: 'noah-collection/1', source, collectedAt: now, items };
  });
}

/**
 * 本番の受け口が、まだ知らないかもしれない出所（task 125 で足した物）。本番の配備（Codex）より先に収集機が動いても、
 * その出所の 400 は「まだ受け付けていない」（not_ready）として、失敗にしない。形の誤りは送る前に同じ決まり（parseCollectionSnapshot）で落としてある。
 */
export const NOAH_COLLECTION_NEW_SOURCES = new Set(['producthunt', 'noah-read']);
export async function publishCollection({ snapshots, origin, key, fetcher, now = Date.now, optional = NOAH_COLLECTION_NEW_SOURCES }) {
  const target = new URL(origin);
  if (target.protocol !== 'https:' || target.username || target.password || target.pathname !== '/' || target.search || target.hash || !key || key.length < 32) throw Error('collector_publish_configuration');
  const results = [];
  let failure = null;
  // 1 つの出所の失敗で、他の出所の掲載を止めない（失敗は、全部を送った後で知らせる）。
  for (const snapshot of snapshots) {
    const body = JSON.stringify(snapshot);
    if (Buffer.byteLength(body) > NOAH_COLLECTION_LIMITS.bytes) { failure ??= 'collector_publish_too_large'; continue; }
    const timestamp = String(now());
    const response = await fetcher(new URL(NOAH_COLLECTION_PATH, target), { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(20_000), body,
      headers: { 'Content-Type': 'application/json', 'x-noah-collector-time': timestamp, 'x-noah-collector-signature': await collectionSignature(key, timestamp, body) } });
    await response.body?.cancel();
    if (response.status === 400 && optional.has(snapshot.source)) { results.push({ source: snapshot.source, status: 'not_ready' }); continue; }
    if (!response.ok) { failure ??= `collector_publish_http_${response.status}`; continue; }
    results.push({ source: snapshot.source, items: snapshot.items.length });
  }
  if (failure) throw Error(failure);
  return results;
}
