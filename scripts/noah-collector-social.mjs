#!/usr/bin/env node
// X・Reddit・Bluesky で紹介された Agent のリンクを、Noah の「新しく見つかったAgent」へ載せる（task 121）。
// 本人の指示（2026-11-22）「Twitter とか Reddit 読むとかそういう系は Codex にやらせて」。読むのは運営の Codex。この CLI は、Codex が書いたファイルを受け取って掲載する口。
// 決まり: 投稿の本文は受け取らない・載せない（決まった説明文・投稿の URL・配布元の URL・数だけ）。投稿者の名前は X・Bluesky の @handle、Reddit は板（r/...）だけ。
// task 125（本人 2026-11-22「ブラウザつかって読んで、ちゃんと読んだもの正しく理解して」）: Codex の Luna Max が、投稿・引用元・配布元（README・公式の頁）まで読んで
// 日本語で書いた理解（understanding）を、もう 1 つの出所「Noahが読んだ」（noah-read）として載せる。理解は運営の文で、投稿の本文の写しではない。
// 1 枚のカードの説明には、この理解が先に出る（lib/noah-collection.ts の noahCollectionCards）。
// 期限は X が 1 日、Reddit・Bluesky が 3 日（lib/noah-collection.ts）。掲載は出所ごとの置き換えなので、手元の状態ファイルに期限内の紹介を残し、毎回まとめて送る。
//
// 使い方（運営の Mac。鍵は権限 600 の設定ファイルから環境変数で渡す。チャットやGitには書かない）:
//   NOAH_COLLECTION_KEY=... node --experimental-strip-types scripts/noah-collector-social.mjs --file leads.json --dir work/noah-social --publish https://avoado.si
//   --dry-run: 形を確かめて、載せる件数だけを表示（送らない）。
// leads.json: { "leads": [ { "source": "reddit", "post": "https://www.reddit.com/r/mcp/comments/abc123/title/", "project": "https://github.com/owner/repo",
//   "author": "r/mcp", "postedAt": "2026-11-22T01:23:45Z", "metrics": { "upvotes": 120, "comments": 14 },
//   "understanding": { "name": "Switch", "summary": "（日本語で、何をする物か・誰向けか・どう動かすか・費用と使用条件の注意）", "maker": "SandboxAQ",
//     "page": "https://github.com/sandbox-quantum/switch", "run": "mac" } } ] }
//   understanding は無くてもよい。有る時は、summary に日本語が要る（500 字まで）。run は space・key・mac のどれか（スマホで今すぐは、Noah の一覧に入った物だけが持つ）。
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { NOAH_COLLECTION_LIMITS, NOAH_COLLECTION_SOCIAL } from '../lib/noah-collection.ts';
import { socialLead, scoutFileItems } from '../lib/noah-scout-leads.mjs';
import { publishCollection } from './noah-collector-publish.mjs';
import { writeCollectorJson } from './noah-collector-store.mjs';
export { socialLead, scoutFileItems, NOAH_SCOUT_FILE } from '../lib/noah-scout-leads.mjs';

/** リポジトリの読んだ紹介のファイルを読む。無い時は空（その出所のスナップショットを送らない＝上書きしない）。 */
export function readScoutFile(path, now) {
  if (!existsSync(path)) return { items: [], rejected: {} };
  try { return scoutFileItems(JSON.parse(readFileSync(path, 'utf8')), now); } catch { return { items: [], rejected: { file: 1 } }; }
}

/** 期限内の紹介を、手元の状態とまとめる（同じ投稿・同じ配布元は、新しい数で置き換え）。出所ごとに、新しい投稿から 500 件まで。「Noahが読んだ」も同じ形。 */
export const SOCIAL_SNAPSHOT_SOURCES = [...NOAH_COLLECTION_SOCIAL, 'noah-read'];
export function mergeSocial(previous, incoming, now) {
  const all = new Map(previous.filter(item => item.expiresAt > now).map(item => [item.id, item]));
  for (const item of incoming) all.set(item.id, { ...item, observedAt: now });
  return SOCIAL_SNAPSHOT_SOURCES.map(source => ({ schema: 'noah-collection/1', source, collectedAt: now,
    items: [...all.values()].filter(item => item.source === source).sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)).slice(0, NOAH_COLLECTION_LIMITS.items) }));
}

export async function runSocial({ file, directory, publish, key, dryRun = false, fetcher = fetch, now = Date.now }) {
  const at = now(), input = JSON.parse(readFileSync(file, 'utf8'));
  if (!input || !Array.isArray(input.leads) || input.leads.length > 5000) throw Error('social_input');
  const results = input.leads.map(raw => socialLead(raw, at));
  const rejected = {};
  for (const result of results) if (result.error) rejected[result.error] = (rejected[result.error] ?? 0) + 1;
  const statePath = join(directory, 'social.json');
  const previous = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')).items ?? [] : [];
  // 送る前に、出所の期限（X 1 日・他 3 日）を、今の時刻で確かめ直す。
  const snapshots = mergeSocial(previous, results.flatMap(result => [result.item, result.read].filter(Boolean)), at)
    .filter(snapshot => snapshot.items.length || previous.some(item => item.source === snapshot.source));
  const counts = Object.fromEntries(snapshots.map(snapshot => [snapshot.source, snapshot.items.length]));
  if (dryRun) return { accepted: results.length - Object.values(rejected).reduce((a, b) => a + b, 0), rejected, counts, published: [] };
  const published = await publishCollection({ snapshots, origin: publish, key, fetcher, now });
  writeCollectorJson(statePath, { schema: 'noah-social-state/1', updatedAt: at, items: snapshots.flatMap(snapshot => snapshot.items) });
  return { accepted: results.length - Object.values(rejected).reduce((a, b) => a + b, 0), rejected, counts, published };
}

async function main() {
  const { values } = parseArgs({ options: { file: { type: 'string' }, dir: { type: 'string' }, publish: { type: 'string' }, 'dry-run': { type: 'boolean' } } });
  if (!values.file || !values.dir || (!values.publish && !values['dry-run'])) throw Error('social_arguments');
  const result = await runSocial({ file: resolve(values.file), directory: resolve(values.dir), publish: values.publish, key: process.env.NOAH_COLLECTION_KEY, dryRun: !!values['dry-run'] });
  console.log(JSON.stringify(result));
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch(error => {
  console.error(/^(social_|collector_publish_)[a-z0-9_]+$/u.test(error.message) ? error.message : 'social_failed'); process.exitCode = 1;
});
