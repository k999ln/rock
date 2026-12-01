import { collectionUrl, NOAH_COLLECTION_SOURCES, NOAH_USE_CASE_LABELS, noahCollectionBlocked, noahCollectionCards, parseCollectionSnapshot, type NoahCollectionSource, type NoahCollectionUseCase } from './noah-collection.ts';
import { sha256Hex } from './noah-connect-requirements.ts';
import { noahPinShape, noahPinTopic } from './noah-pins.ts';
import type { NoahAgentCard, NoahAgentSource } from './noah-agent-cards.ts';
import type { NoahCloudProfile } from './noah-cloud-contract.ts';
import type { IntakeDb } from './noah-intake-db.ts';
import { noahSearchMatcher, noahSearchTerms } from './noah-search-terms.ts';
import { parseStoredNoahPin } from './noah-pin-storage.ts';
import type { NoahPin } from './noah-pin-scene.ts';
import { noahBundledSummaryJa } from './noah-summary-ja.ts';

type Family = { id: string; name: string; summary: string; external_key: string; repository: string | null; record_json: string; connect_json: string | null };
export type DirectoryEntry = { firstParty?: 'business-training' | 'wordpress-maintenance' | 'ec-production'; cloudProfile?: NoahCloudProfile; card: NoahAgentCard; families: string[]; observedAt: number; createdAt?: number; hot?: number;
  useCases?: NoahCollectionUseCase[]; collectionSources?: NoahCollectionSource[] };
export type DirectoryDependencies = { db: IntakeDb; bucket?: Pick<R2Bucket, 'get'>; listed: boolean; showGeneratedPins?: boolean; now?: () => number };
// Exact project URLs only: a shared host or a similar name never establishes identity.
export function noahProjectUrl(value: unknown): string | null {
  try {
    const url = new URL(collectionUrl(value));
    if (url.hostname === 'github.com') url.pathname = url.pathname.replace(/\.git\/?$/, '').replace(/\/$/, '').toLowerCase();
    return url.href;
  } catch { return null; }
}
// Only deterministic identities are reused, never visibility, owner data, or connections.
const identities = new Map<string, string>();
export async function noahCardIdentity(url: string | null, familyId: string) {
  const key = url ?? `family:${familyId}`, known = identities.get(key);
  if (known) { identities.delete(key); identities.set(key, known); return known; }
  const id = `project-${await sha256Hex(key)}`;
  if (identities.size >= 4096) identities.delete(identities.keys().next().value!);
  identities.set(key, id);
  return id;
}
export function noahFamilyUrl(row: Pick<Family, 'repository' | 'record_json' | 'connect_json'>): string | null {
  try {
    const record = JSON.parse(row.record_json), connect = row.connect_json ? JSON.parse(row.connect_json) : null;
    return noahProjectUrl(record.repository?.url || row.repository || record.websiteUrl || connect?.target?.url);
  } catch { return null; }
}
export async function readNoahDirectory(deps: DirectoryDependencies, target?: { id: string; family: string | null }): Promise<DirectoryEntry[]> {
  const now = (deps.now ?? Date.now)();
  const [rows, snapshots] = await Promise.all([
    deps.listed ? deps.db.prepare(`SELECT f.id,c.name,c.summary,c.external_key,c.repository,c.record_json,k.connect_json
      FROM noah_intake_families f JOIN noah_intake_candidates c ON c.id=f.representative_id
      LEFT JOIN noah_intake_checks k ON k.candidate_id=f.representative_id
      WHERE f.listed=1 AND f.withdrawn_at IS NULL AND f.hidden_at IS NULL ORDER BY f.id`).all<Family>() : Promise.resolve({ results: [] as Family[] }),
    Promise.all(NOAH_COLLECTION_SOURCES.map(async source => {
      const object = await deps.bucket?.get(`noah/collection/v1/${source}.json`);
      if (!object) return null;
      try { return parseCollectionSnapshot(await object.json(), now); } catch { return null; }
    })),
  ]);
  const familyPins = new Map<string, NoahPin>();
  if (deps.showGeneratedPins && deps.listed) {
    const column = await deps.db.prepare("SELECT name FROM pragma_table_info('noah_intake_candidates') WHERE name='pin_json'").first();
    if (column) {
      const pins = (await deps.db.prepare(`SELECT f.id,c.pin_json FROM noah_intake_families f
        JOIN noah_intake_candidates c ON c.id=f.representative_id
        WHERE f.listed=1 AND f.withdrawn_at IS NULL AND f.hidden_at IS NULL AND c.pin_json IS NOT NULL`).all<{ id: string; pin_json: string }>()).results;
      for (const row of pins) {
        const pin = parseStoredNoahPin(row.pin_json);
        if (pin) familyPins.set(row.id, pin);
      }
    }
  }
  const entries = new Map<string, DirectoryEntry>();
  const base = (id: string, name: string, summary: string, provider: string, url: string | null): NoahAgentCard => ({ id, name, summary, provider,
    host: url ? new URL(url).hostname : null, users: 0, oneTap: false, savedIn: [], topic: noahPinTopic(name, summary), shape: noahPinShape(id) });
  // Resolve identities concurrently, then preserve the database's stable family order.
  const families = await Promise.all(rows.results.map(async row => {
    const url = noahFamilyUrl(row);
    return { row, url, feedbackId: await noahCardIdentity(url, row.id) };
  }));
  const targetId = target?.family ? families.find(item => item.row.id === target.family)?.feedbackId : target?.id;
  if (target?.family && !targetId) return [];
  for (const { row, url, feedbackId } of families) {
    if (target && feedbackId !== targetId) continue;
    const existing = entries.get(feedbackId);
    if (existing) { existing.families.push(row.id); continue; }
    const summaryJa = noahBundledSummaryJa(row.id, row.summary);
    entries.set(feedbackId, { families: [row.id], observedAt: 0, card: { ...base(row.id, row.name, row.summary, row.external_key.split('/')[0], url), feedbackId,
      ...(summaryJa ? { summaryJa } : {}),
      ...(familyPins.has(row.id) ? { pin: familyPins.get(row.id) } : {}) } });
  }
  const listedIds = new Set(rows.results.map(row => row.id));
  const records = snapshots.flatMap(snapshot => snapshot?.items ?? [])
    .filter(item => item.expiresAt > now && !noahCollectionBlocked(item))
    .map(item => ({ ...item, url: noahProjectUrl(item.url) ?? item.url,
      run: item.run === 'phone' && !listedIds.has(item.familyId ?? '') ? undefined : item.run }));
  const urls = [...new Set(records.map(item => item.url))];
  const projectIds = new Map(await Promise.all(urls.map(async url => [url, await noahCardIdentity(url, '')] as const)));
  // A detail lookup must not build, score, and sort thousands of unrelated cards.
  const selected = target ? records.filter(item => projectIds.get(item.url) === targetId) : records;
  for (const item of noahCollectionCards(selected)) {
    const url = item.url;
    const feedbackId = projectIds.get(url)!;
    // 見つかった物の説明の日本語の 1 行（同梱の写し。説明が同じ時だけ）。
    const projectJa = noahBundledSummaryJa(feedbackId, item.summary);
    const entry: DirectoryEntry = entries.get(feedbackId) ?? { families: [], observedAt: item.observedAt,
      card: { ...base(feedbackId, item.name, item.summary, item.author, url), feedbackId, href: url, external: true, ...(projectJa ? { summaryJa: projectJa } : {}) } };
    const seen = new Set<string>();
    entry.card.sources = item.sources.filter((source: NoahAgentSource) => {
      if (seen.has(source.sourceUrl)) return false;
      seen.add(source.sourceUrl);
      return true;
    });
    if (item.useCases) entry.useCases = item.useCases;
    // Two sources can cite the same URL. Keep both searchable while displaying the link once.
    if (entry.card.sources.length < item.sources.length) entry.collectionSources = [...new Set(item.sources.map(s => s.source))];
    entry.card.run = item.run;
    if (deps.showGeneratedPins && item.pin) entry.card.pin = item.pin;
    if (item.run === 'phone' && item.familyId && !entry.families.length) {
      entry.families.push(item.familyId);
      entry.card.id = item.familyId;
      entry.card.href = undefined;
      entry.card.external = false;
    }
    entry.observedAt = Math.max(...item.sources.map(source => source.observedAt));
    entry.createdAt = item.createdAt;
    entry.hot = item.hot;
    entries.set(feedbackId, entry);
  }
  return [...entries.values()];
}
export function selectNoahDirectory(entries: DirectoryEntry[], source: string, query: string, order: 'hot' | 'new' = 'hot') {
  // 語ごとに当てる。日本語の語は英語の語幹にも広げる（一覧の説明は、ほとんど英語）。lib/noah-search-terms.ts
  // 説明の日本語の 1 行（summaryJa）がある Agent は、日本語の語でもそのまま当たる。
  const groups = noahSearchTerms(query), matches = noahSearchMatcher(groups), searching = groups.some(group => group.length);
  return entries.filter(entry => {
    const { card } = entry;
    if (source === 'noah') {
      if (!entry.families.length && !entry.firstParty && !entry.cloudProfile) return false;
    } else if (source === 'discovered') {
      if (!card.sources?.length) return false;
    } else if (source && !card.sources?.some(s => s.source === source) && !entry.collectionSources?.some(s => s === source)) {
      return false;
    }
    if (!searching) return true;
    const labels = entry.useCases?.map(category => NOAH_USE_CASE_LABELS[category]).join(' ') ?? '';
    return matches(`${card.name} ${card.summary} ${card.summaryJa ?? ''} ${card.provider} ${labels}`.toLowerCase());
  })
    .sort((a,b) => {
      const rank = source === 'noah' ? b.observedAt-a.observedAt : order === 'new'
        ? (b.createdAt ?? 0)-(a.createdAt ?? 0)
        : (b.hot ?? -Infinity)-(a.hot ?? -Infinity);
      return rank || a.card.id.localeCompare(b.card.id);
    });
}
