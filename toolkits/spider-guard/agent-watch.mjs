import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inspectProgram } from './program-inspector.mjs';

const defaultDb = fileURLToPath(new URL('../../work/spider-agent-watch/state.sqlite', import.meta.url));
const collector = fileURLToPath(new URL('./onion-feeds.py', import.meta.url));
const levels = ['mention', 'documented', 'tested'];
const claims = new Map([['underground', '地下での提供・利用'], ['tor-service', 'Tor上での提供']]);
const evidenceLabels = ['発信者の主張', '第三者が資料を確認', '独立した動作検証'];
const projectReleases = 'https://github.com/Future-House/paper-qa/releases';
const sources = new Set([
  'blog.torproject.org', 'proton.me', 'planet.debian.org', 'cloud.google.com', 'sophos.com',
  'trellix.com', 'blog.eclecticiq.com', 'research.checkpoint.com', 'arxiv.org', 'usenix.org',
  'abnormal.ai', 'halcyon.ai', 'bitsight.com', 'trendmicro.com', 'trendaisecurity.com',
  'aclanthology.org', 'securelist.com', 'unit42.paloaltonetworks.com',
  'reproducible-builds.org', 'lists.reproducible-builds.org', 'forum.torproject.org',
  'slashnext.com', 'ieeexplore.ieee.org',
]);
const stamp = () => new Date().toISOString();
const hash = text => createHash('sha256').update(text).digest('hex');

function isClear(text) {
  const result = inspectProgram(text, { language: 'text' });
  return !result.coverageLimited && result.state === 'no_findings';
}

function publicSource(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    url.hash = '';
    url.search = '';
    if (!sources.has(url.hostname.replace(/^www\./, '')) &&
        url.href !== projectReleases && !url.href.startsWith(projectReleases + '/tag/')) return null;
    return isClear(url.href) ? url.href : null;
  } catch {
    return null;
  }
}

export function openWatch(path = defaultDb) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=8000;
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY, publisher TEXT NOT NULL, reference TEXT NOT NULL, title TEXT NOT NULL,
      excerpt TEXT NOT NULL, published TEXT NOT NULL, reviewed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS agents (identity TEXT PRIMARY KEY, level INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS alerts (id INTEGER PRIMARY KEY, identity TEXT NOT NULL, name TEXT NOT NULL,
      role TEXT NOT NULL, evidence TEXT NOT NULL, reference TEXT NOT NULL, origin TEXT NOT NULL,
      checked TEXT NOT NULL, delivered INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS alert_articles (alert_id INTEGER PRIMARY KEY, article_id TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_scope (identity TEXT PRIMARY KEY, rank INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS alert_scope (alert_id INTEGER PRIMARY KEY, scope TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS observations (identity TEXT, reference TEXT, scope TEXT, evidence TEXT,
      role TEXT NOT NULL, article_id TEXT, checked TEXT NOT NULL, PRIMARY KEY(identity,reference,scope,evidence));
    INSERT OR IGNORE INTO agent_scope SELECT identity, CASE WHEN EXISTS
      (SELECT 1 FROM alerts WHERE alerts.identity=agents.identity AND origin='onion-publication')
      THEN 0 ELSE 1 END FROM agents;`);
  transaction(db, () => {
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='evidence_levels'").get()) return;
    db.exec(`
      ALTER TABLE articles ADD COLUMN origin TEXT NOT NULL DEFAULT 'onion-publication';
      ALTER TABLE observations ADD COLUMN published TEXT;
      CREATE TABLE evidence_levels (identity TEXT, scope TEXT, level INTEGER NOT NULL, PRIMARY KEY(identity,scope));
      CREATE TABLE alert_changes (alert_id INTEGER PRIMARY KEY, previous_level INTEGER, published TEXT);
      INSERT INTO evidence_levels
        SELECT identity,scope,MAX(CASE evidence WHEN 'tested' THEN 2 WHEN 'documented' THEN 1 ELSE 0 END)
        FROM (
          SELECT identity,scope,evidence FROM observations
          UNION ALL SELECT identity,scope,evidence FROM alerts JOIN alert_scope ON alert_id=alerts.id
        ) GROUP BY identity,scope;
      -- Source-less baselines only have a legacy rank. Prefer scoped records whenever available.
      INSERT OR IGNORE INTO evidence_levels
        SELECT identity,CASE rank WHEN 0 THEN 'onion-mention' WHEN 1 THEN 'underground' ELSE 'tor-service' END,level
        FROM agents JOIN agent_scope USING(identity);
    `);
  });
  return db;
}

function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const output = fn();
    db.exec('COMMIT');
    return output;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function storeFeeds(db, feeds) {
  const insert = db.prepare('INSERT OR IGNORE INTO articles (id,publisher,reference,title,excerpt,published,origin) VALUES (?,?,?,?,?,?,?)');
  return transaction(db, () => feeds.map(feed => {
    let added = 0, withheld = 0;
    for (const item of feed.items) {
      const content = item.title + '\n' + item.excerpt;
      if (!isClear(content + '\n' + item.published)) { withheld++; continue; }
      const id = hash([feed.name, item.key, content].join('\n'));
      const reference = publicSource(item.link) ?? publicSource(feed.reference);
      if (!reference) { withheld++; continue; }
      const fresh = insert.run(id, feed.name, reference, item.title, item.excerpt, item.published,
        feed.origin ?? 'onion-publication').changes;
      added += Number(fresh);
      if (!fresh) db.prepare('UPDATE articles SET reference=? WHERE id=? AND reference<>?').run(reference, id, reference);
    }
    return { publisher: feed.name, ok: feed.ok, read: feed.items.length, added, withheld, error: feed.error };
  }));
}

export function record(db, observation, baseline = false) {
  const { name, role, evidence, articleId } = observation;
  let { scope } = observation;
  const level = levels.indexOf(evidence);
  if (level < 0 || !(claims.has(scope) || scope === 'onion-mention' || scope === 'public-mention') ||
      typeof name !== 'string' || typeof role !== 'string' ||
      !name.trim() || name.length > 110 || !role.trim() || role.length > 450 ||
      /[\x00-\x1f\x7f<>\[\]\u202a-\u202e\u2066-\u2069]|https?:|\.onion\b/i.test(name + role) ||
      !isClear(name + '\n' + role)) throw new Error('Invalid observation text or evidence level');
  const article = articleId && db.prepare('SELECT reference,published,origin FROM articles WHERE id=?').get(articleId);
  if (articleId && !article) throw new Error('Unknown captured article');
  const reference = observation.reference ? publicSource(observation.reference) : article?.reference;
  if (!baseline && !reference) throw new Error('A recognized publisher reference is required');
  if (article?.origin === 'public-publication' && scope === 'onion-mention') scope = 'public-mention';
  const published = observation.published ?? (article?.reference === reference ? article?.published || null : null);
  if (observation.published != null && (typeof published !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(published) ||
      !Number.isFinite(Date.parse(published)) || new Date(published).toISOString().slice(0, 10) !== published)) {
    throw new Error('Expected a publication date in YYYY-MM-DD format');
  }
  const identity = name.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}]+/gu, ' ').trim();
  if (!identity) throw new Error('Missing agent identity');
  return transaction(db, () => {
    if (reference) db.prepare(`INSERT INTO observations (identity,reference,scope,evidence,role,article_id,checked,published)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(identity,reference,scope,evidence)
      DO UPDATE SET published=coalesce(observations.published,excluded.published)`)
      .run(identity, reference, scope, evidence, role.trim(), articleId || null, stamp(), published);
    const old = db.prepare('SELECT level FROM evidence_levels WHERE identity=? AND scope=?').get(identity, scope);
    if (old && old.level >= level) return { change: 'unchanged' };
    const known = db.prepare("SELECT 1 FROM evidence_levels WHERE identity=? AND scope IN ('underground','tor-service')").get(identity);
    db.prepare('INSERT INTO evidence_levels VALUES (?,?,?) ON CONFLICT(identity,scope) DO UPDATE SET level=excluded.level')
      .run(identity, scope, level);
    if (baseline || !claims.has(scope)) return { change: baseline ? 'baseline' : 'candidate-only' };
    const alert = db.prepare('INSERT INTO alerts (identity,name,role,evidence,reference,origin,checked) VALUES (?,?,?,?,?,?,?)')
      .run(identity, name.trim(), role.trim(), evidence, reference, article?.origin ?? 'research-report', stamp());
    if (article) db.prepare('INSERT INTO alert_articles VALUES (?,?)').run(alert.lastInsertRowid, articleId);
    db.prepare('INSERT INTO alert_scope VALUES (?,?)').run(alert.lastInsertRowid, scope);
    db.prepare('INSERT INTO alert_changes VALUES (?,?,?)').run(alert.lastInsertRowid, old?.level ?? null, published);
    return { change: known ? 'new-evidence' : 'new-agent' };
  });
}

export function pending(db) {
  return db.prepare(`SELECT alerts.id,name,role,evidence,scope,alerts.reference,alerts.origin,checked,articles.publisher,
    alert_changes.alert_id AS changeId,previous_level,alert_changes.published
    FROM alerts LEFT JOIN alert_articles ON alert_articles.alert_id=alerts.id LEFT JOIN articles ON articles.id=alert_articles.article_id
    LEFT JOIN alert_scope ON alert_scope.alert_id=alerts.id
    LEFT JOIN alert_changes ON alert_changes.alert_id=alerts.id
    WHERE delivered=0 ORDER BY alerts.id`).all().map(({ changeId, previous_level, ...alert }) => {
      const change = previous_level == null ? '初出' : `前回は「${evidenceLabels[previous_level]}」`;
      const delta = changeId == null ? null : `${claims.get(alert.scope)}は${change}。今回の根拠は「${evidenceLabels[levels.indexOf(alert.evidence)]}」。`;
      return { ...alert, delta };
    });
}

function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const db = openWatch(process.env.SPIDER_WATCH_DB || defaultDb);
  try {
    if (cmd === 'collect') {
      const child = spawnSync('python3', [collector], { encoding: 'utf8', timeout: 65000, maxBuffer: 10 * 1024 * 1024 });
      if (child.status !== 0) throw new Error('Tor feed reader did not complete');
      const stats = storeFeeds(db, JSON.parse(child.stdout));
      if (stats.some(row => !row.ok)) process.exitCode = 2;
      return stats;
    }
    if (cmd === 'inbox') return db.prepare('SELECT * FROM articles WHERE reviewed=0 ORDER BY rowid LIMIT 20').all();
    if (cmd === 'pending') return pending(db);
    if (cmd === 'record' || cmd === 'baseline') {
      const inputs = JSON.parse(readFileSync(0, 'utf8'));
      if (!Array.isArray(inputs)) throw new Error('Expected a JSON array');
      return inputs.map(input => record(db, input, cmd === 'baseline'));
    }
    if (['reviewed', 'delivered'].includes(cmd) && args.length) {
      const update = cmd === 'reviewed' ? 'UPDATE articles SET reviewed=1 WHERE id=?' : 'UPDATE alerts SET delivered=1 WHERE id=?';
      return transaction(db, () => args.map(id => Number(db.prepare(update).run(id).changes)));
    }
    throw new Error('Expected collect, inbox, reviewed ID…, record, baseline, pending, or delivered ID…');
  } finally { db.close(); }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(main()));
}
