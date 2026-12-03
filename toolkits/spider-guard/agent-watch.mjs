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
const scopes = ['onion-mention', 'underground', 'tor-service'];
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
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !sources.has(url.hostname.replace(/^www\./, ''))) return null;
    url.hash = '';
    url.search = '';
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
  const insert = db.prepare('INSERT OR IGNORE INTO articles (id,publisher,reference,title,excerpt,published) VALUES (?,?,?,?,?,?)');
  return transaction(db, () => feeds.map(feed => {
    let added = 0, withheld = 0;
    for (const item of feed.items) {
      const content = item.title + '\n' + item.excerpt;
      if (!isClear(content + '\n' + item.published)) { withheld++; continue; }
      const id = hash([feed.name, item.key, content].join('\n'));
      const reference = publicSource(item.link) ?? publicSource(feed.reference);
      if (!reference) { withheld++; continue; }
      const fresh = insert.run(id, feed.name, reference, item.title, item.excerpt, item.published).changes;
      added += Number(fresh);
      if (!fresh) db.prepare('UPDATE articles SET reference=? WHERE id=? AND reference<>?').run(reference, id, reference);
    }
    return { publisher: feed.name, ok: feed.ok, read: feed.items.length, added, withheld, error: feed.error };
  }));
}

export function record(db, observation, baseline = false) {
  const { name, role, evidence, articleId, scope } = observation;
  const level = levels.indexOf(evidence);
  const scopeRank = scopes.indexOf(scope);
  if (level < 0 || scopeRank < 0 || typeof name !== 'string' || typeof role !== 'string' ||
      !name.trim() || name.length > 110 || !role.trim() || role.length > 450 ||
      /[\x00-\x1f\x7f<>\[\]\u202a-\u202e\u2066-\u2069]|https?:|\.onion\b/i.test(name + role) ||
      !isClear(name + '\n' + role)) throw new Error('Invalid observation text or evidence level');
  const article = articleId && db.prepare('SELECT reference FROM articles WHERE id=?').get(articleId);
  if (articleId && !article) throw new Error('Unknown captured article');
  const reference = observation.reference ? publicSource(observation.reference) : article?.reference;
  if (!baseline && !reference) throw new Error('A recognized publisher reference is required');
  const identity = name.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}]+/gu, ' ').trim();
  if (!identity) throw new Error('Missing agent identity');
  return transaction(db, () => {
    if (reference) db.prepare('INSERT OR IGNORE INTO observations VALUES (?,?,?,?,?,?,?)')
      .run(identity, reference, scope, evidence, role.trim(), articleId || null, stamp());
    const old = db.prepare('SELECT level,rank FROM agents JOIN agent_scope USING(identity) WHERE identity=?').get(identity);
    // A mention in a syndicated article alone never validates an underground service.
    // Track capabilities only when the observation itself establishes that connection.
    const relevantLevel = scopeRank === 0 ? -1 : level;
    if (old && old.level >= relevantLevel && old.rank >= scopeRank) return { change: 'unchanged' };
    db.prepare('INSERT INTO agents VALUES (?,?) ON CONFLICT(identity) DO UPDATE SET level=max(level,excluded.level)').run(identity, relevantLevel);
    db.prepare('INSERT INTO agent_scope VALUES (?,?) ON CONFLICT(identity) DO UPDATE SET rank=max(rank,excluded.rank)').run(identity, scopeRank);
    if (!baseline && scopeRank > 0) {
      const alert = db.prepare('INSERT INTO alerts (identity,name,role,evidence,reference,origin,checked) VALUES (?,?,?,?,?,?,?)')
        .run(identity, name.trim(), role.trim(), evidence, reference, article ? 'onion-publication' : 'research-report', stamp());
      if (article) db.prepare('INSERT INTO alert_articles VALUES (?,?)').run(alert.lastInsertRowid, articleId);
      db.prepare('INSERT INTO alert_scope VALUES (?,?)').run(alert.lastInsertRowid, scope);
    }
    if (baseline || scopeRank === 0) return { change: baseline ? 'baseline' : 'candidate-only' };
    return { change: old?.rank > 0 ? 'new-evidence' : 'new-agent' };
  });
}

export function pending(db) {
  return db.prepare(`SELECT alerts.id,name,role,evidence,scope,alerts.reference,origin,checked,articles.publisher
    FROM alerts LEFT JOIN alert_articles ON alert_articles.alert_id=alerts.id LEFT JOIN articles ON articles.id=alert_articles.article_id
    LEFT JOIN alert_scope ON alert_scope.alert_id=alerts.id
    WHERE delivered=0 ORDER BY alerts.id`).all();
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
