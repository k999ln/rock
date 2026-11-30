import scout from '../data/noah-scout/leads.json' with { type: 'json' };
import { NOAH_COLLECTION_LIMITS, parseCollectionSnapshot, type NoahCollectionItem, type NoahCollectionSource } from './noah-collection.ts';
import { projectUrl } from './noah-collection-project.mjs';
import { NOAH_SCOUT_FILE, scoutFileItems } from './noah-scout-leads.mjs';

// A checked-in reading is observed once. Only a later collector publication can renew it.
function bundledReadings(): NoahCollectionItem[] {
  if (scout.schema !== 'noah-scout-leads/1' || scout.leads.length > NOAH_SCOUT_FILE.maxLeads) return [];
  const byProject = new Map<string, NoahCollectionItem>();
  for (const lead of scout.leads) {
    const foundAt = Date.parse(lead.foundAt);
    const { items } = scoutFileItems({ schema: scout.schema, leads: [lead] }, foundAt);
    for (const item of items) {
      if (item.source !== 'noah-read') continue;
      const prior = byProject.get(item.url);
      if (!prior || prior.observedAt <= item.observedAt) byProject.set(item.url, item);
    }
  }
  return [...byProject.values()].sort((a, b) => b.observedAt - a.observedAt);
}
const readings = bundledReadings();

export async function readNoahCollectionSource(bucket: Pick<R2Bucket, 'get'> | undefined, source: NoahCollectionSource, now: number) {
  const object = await bucket?.get(`noah/collection/v1/${source}.json`);
  let rows: NoahCollectionItem[] = [];
  if (object) {
    try {
      const snapshot = parseCollectionSnapshot(await object.json(), now);
      if (snapshot.source === source) rows = snapshot.items.filter(item => item.expiresAt > now);
    } catch { /* Ignore malformed snapshots for this source. */ }
  }
  if (source !== 'noah-read') return rows;
  const published = new Set(rows.map(item => projectUrl(item.url)));
  const additions = readings.filter(item => item.observedAt <= now && now < item.expiresAt && !published.has(item.url));
  return [...rows, ...additions.slice(0, NOAH_COLLECTION_LIMITS.items - rows.length)];
}
