import { NOAH_COLLECTION_METRICS, NOAH_COLLECTION_SOCIAL, NOAH_COLLECTION_SOCIAL_SUMMARY, collectionMaxAge, collectionUrl, parseCollectionSnapshot } from './noah-collection.ts';
import { looksLikeNoahSecret } from './noah-connect-requirements.ts';
import { projectUrl } from './noah-collection-project.mjs';

const POST = {
  x: /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})(?:[/?#].*)?$/u,
  reddit: /^https:\/\/(?:www\.|old\.)?reddit\.com\/r\/([A-Za-z0-9_]{2,21})\/comments\/([a-z0-9]{1,12})(?:\/([A-Za-z0-9_-]{0,120}))?\/?(?:[?#].*)?$/u,
  bluesky: /^https:\/\/bsky\.app\/profile\/([A-Za-z0-9.:-]{3,253})\/post\/([a-z0-9]{10,16})(?:[?#].*)?$/u,
};
/** Codex が書いた 1 件を、紹介の形にする。形の違う物は、理由の符号を返す（本文や URL はログに出さない）。 */
export function socialLead(raw, now) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'shape' };
  const source = raw.source;
  if (!NOAH_COLLECTION_SOCIAL.includes(source)) return { error: 'source' };
  const match = typeof raw.post === 'string' ? POST[source].exec(raw.post) : null;
  if (!match) return { error: 'post' };
  const project = typeof raw.project === 'string' ? projectUrl(raw.project) : null;
  if (!project || /^https:\/\/(?:x|twitter|www\.reddit|reddit|bsky)\./u.test(project)) return { error: 'project' };
  const postedAt = Date.parse(raw.postedAt ?? '');
  if (!Number.isFinite(postedAt) || postedAt > now + 120_000) return { error: 'posted_at' };
  if (postedAt + collectionMaxAge(source) <= now) return { error: 'too_old' };
  const author = source === 'reddit' ? `r/${match[1]}` : source === 'x' ? `@${match[1]}` : `@${match[1]}`;
  const sourceUrl = source === 'x' ? `https://x.com/${match[1]}/status/${match[2]}` : source === 'reddit' ? `https://www.reddit.com/r/${match[1]}/comments/${match[2]}/${match[3] ? `${match[3]}/` : ''}` : `https://bsky.app/profile/${match[1]}/post/${match[2]}`;
  const metrics = {};
  if (raw.metrics !== undefined) {
    if (!raw.metrics || typeof raw.metrics !== 'object' || Array.isArray(raw.metrics)) return { error: 'metrics' };
    for (const [key, value] of Object.entries(raw.metrics)) {
      if (!NOAH_COLLECTION_METRICS[source].includes(key) || !Number.isSafeInteger(value) || value < 0) return { error: 'metrics' };
      metrics[key] = value;
    }
  }
  const name = project.startsWith('https://github.com/') || project.startsWith('https://huggingface.co/spaces/') ? project.split('/').slice(-2).join('/') : new URL(project).hostname + new URL(project).pathname.replace(/\/$/u, '');
  const item = { id: `${source}:${match[2]}:${project}`.slice(0, 320), source, name: name.slice(0, 200), summary: NOAH_COLLECTION_SOCIAL_SUMMARY[source], author, url: project, sourceUrl,
    observedAt: now, expiresAt: Math.min(now, postedAt) + collectionMaxAge(source), createdAt: postedAt, ...(Object.keys(metrics).length ? { metrics } : {}) };
  try { parseCollectionSnapshot({ schema: 'noah-collection/1', source, collectedAt: now, items: [item] }, now); } catch { return { error: 'contract' }; }
  if (raw.understanding === undefined) return { item };
  const read = understood(raw.understanding, { project, postedAt, now });
  return read.error ? { error: read.error } : { item, read: read.item };
}

const JAPANESE = /[぀-ヿ㐀-鿿]/u;
const READ_RUNS = ['space', 'key', 'mac'];
/** Codex が配布元まで読んで書いた理解を、「Noahが読んだ」の紹介にする。1 つの配布元に 1 件（新しい理解で置き換え）。 */
function understood(raw, { project, postedAt, now }) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'understanding' };
  const name = typeof raw.name === 'string' ? raw.name.trim() : '', summary = typeof raw.summary === 'string' ? raw.summary.trim() : '';
  const maker = typeof raw.maker === 'string' ? raw.maker.trim() : '';
  if (!name || name.length > 200 || !summary || summary.length > 500 || !JAPANESE.test(summary) || maker.length > 200) return { error: 'understanding' };
  if ([name, summary, maker].some(value => looksLikeNoahSecret(value))) return { error: 'understanding' };
  if (raw.run !== undefined && !READ_RUNS.includes(raw.run)) return { error: 'understanding_run' };
  let page;
  try { page = collectionUrl(raw.page); } catch { return { error: 'understanding_page' }; }
  const author = maker || (project.startsWith('https://github.com/') ? project.split('/')[3] : new URL(project).hostname);
  const item = { id: `noah-read:${project}`.slice(0, 320), source: 'noah-read', name, summary, author, url: project, sourceUrl: page,
    observedAt: now, expiresAt: now + collectionMaxAge('noah-read'), createdAt: Math.min(postedAt, now), ...(raw.run ? { run: raw.run } : {}) };
  try { parseCollectionSnapshot({ schema: 'noah-collection/1', source: 'noah-read', collectedAt: now, items: [item] }, now); } catch { return { error: 'understanding_contract' }; }
  return { item };
}

/**
 * 読んだ紹介のファイル（data/noah-scout/leads.json。task 125）。Codex の Luna Max（や Claude）が読んで理解した紹介を、Git のファイルに書き、
 * クラウドの収集機（鍵は GitHub Actions の secret だけ）が毎回まとめて載せる。運営の Mac に掲載の鍵を置かなくてよい。
 * 1 件は、投稿付き（source・post・postedAt・metrics。X・Reddit・Bluesky の期限内だけ投稿のカードも出る）か、投稿なし（理解だけ）。どちらも understanding が要る。
 * foundAt（Noah が見つけた日時）から 30 日を過ぎた理解は載せない（新着の列を古い物で埋めないため）。
 */
export const NOAH_SCOUT_FILE = { maxLeads: 2000, keepMs: 30 * 86_400_000 };
export function scoutFileItems(input, now) {
  if (!input || typeof input !== 'object' || input.schema !== 'noah-scout-leads/1' || !Array.isArray(input.leads) || input.leads.length > NOAH_SCOUT_FILE.maxLeads) return { items: [], rejected: { file: 1 } };
  const items = new Map(), rejected = {};
  const reject = code => { rejected[code] = (rejected[code] ?? 0) + 1; };
  for (const raw of input.leads) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.understanding === undefined) { reject('shape'); continue; }
    const foundAt = Date.parse(raw.foundAt ?? '');
    if (!Number.isFinite(foundAt) || foundAt > now + 120_000) { reject('found_at'); continue; }
    if (foundAt + NOAH_SCOUT_FILE.keepMs <= now) { reject('too_old'); continue; }
    if (raw.post !== undefined) {
      const lead = socialLead(raw, now);
      if (lead.item) items.set(lead.item.id, lead.item);
      // 投稿だけが期限切れの時は、理解は残す（投稿のカードは X 1 日・他 3 日で消える決まりのまま）。
      if (lead.error && lead.error !== 'too_old') { reject(lead.error); continue; }
    }
    const project = typeof raw.project === 'string' ? projectUrl(raw.project) : null;
    if (!project || /^https:\/\/(?:x|twitter|www\.reddit|reddit|bsky)\./u.test(project)) { reject('project'); continue; }
    const read = understood(raw.understanding, { project, postedAt: foundAt, now });
    if (read.error) { reject(read.error); continue; }
    items.set(read.item.id, read.item);
  }
  return { items: [...items.values()], rejected };
}
