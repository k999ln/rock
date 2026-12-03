import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { openWatch, pending, record, storeFeeds } from '../toolkits/spider-guard/agent-watch.mjs';

const report = { name: 'Example Research Assistant', role: '公開資料を照合する。',
  reference: 'https://arxiv.org/abs/2608.23185', evidence: 'mention', scope: 'underground' };
const feed = { name: 'Tor Project', reference: 'https://blog.torproject.org/', ok: true, items: [
  { key: 'stable', title: 'Release notes', excerpt: 'An assistant compares public sources.', link: '/news', published: '' },
] };

await test('same article is idempotent, edits are queued, and reported evidence has its own deduplication', () => {
  const db = openWatch(':memory:');
  try {
    assert.equal(storeFeeds(db, [feed])[0].added, 1);
    assert.equal(storeFeeds(db, [feed])[0].added, 0);
    assert.equal(storeFeeds(db, [{ ...feed, items: [{ ...feed.items[0], excerpt: 'Independent evaluation added.' }] }])[0].added, 1);
    assert.equal(record(db, report).change, 'new-agent');
    assert.equal(record(db, { ...report, name: report.name.toUpperCase() }).change, 'unchanged');
    assert.equal(record(db, { ...report, evidence: 'tested' }).change, 'new-evidence');
    assert.equal(record(db, report).change, 'unchanged');
    assert.equal(pending(db).length, 2);
    const articleId = db.prepare('SELECT id FROM articles LIMIT 1').get().id;
    record(db, { ...report, name: 'Onion finding', articleId });
    assert.equal(pending(db).at(-1).origin, 'onion-publication');
  } finally { db.close(); }
});

await test('historical baseline, blocked text and unrecognized sources cannot create new alerts', () => {
  const db = openWatch(':memory:');
  try {
    record(db, report, true);
    assert.equal(record(db, report).change, 'unchanged');
    assert.throws(() => record(db, { ...report, articleId: 'not-captured' }));
    assert.throws(() => record(db, { ...report, reference: 'https://unverified.invalid/' }));
    assert.throws(() => record(db, { ...report, role: 'contact someone@example.com' }));
    assert.equal(pending(db).length, 0);
  } finally { db.close(); }
});

await test('an AI in a syndicated article remains a candidate until its connection is documented', () => {
  const db = openWatch(':memory:');
  try {
    assert.equal(record(db, { ...report, evidence: 'tested', scope: 'onion-mention' }).change, 'candidate-only');
    assert.equal(pending(db).length, 0);
    assert.equal(record(db, report).change, 'new-agent');
    assert.equal(record(db, { ...report, scope: 'tor-service' }).change, 'new-evidence');
    assert.equal(pending(db).at(-1).scope, 'tor-service');
  } finally { db.close(); }
});

await test('Tor provision and underground use each notify once and keep their own evidence levels', () => {
  for (const [first, second] of [['tor-service', 'underground'], ['underground', 'tor-service']]) {
    const db = openWatch(':memory:');
    try {
      record(db, { ...report, scope: first, evidence: 'tested' });
      record(db, { ...report, scope: second, evidence: 'mention' });
      record(db, { ...report, scope: second, evidence: 'documented', published: '2026-12-02' });
      record(db, { ...report, scope: second, evidence: 'documented', reference: 'https://usenix.org/report' });
      const alerts = pending(db);
      assert.deepEqual(alerts.map(a => [a.scope, a.evidence]), [[first, 'tested'], [second, 'mention'], [second, 'documented']]);
      assert.match(alerts[1].delta, /初出/);
      assert.match(alerts[2].delta, /前回は「発信者の主張」/);
      assert.equal(alerts[2].published, '2026-12-02');
      assert.throws(() => record(db, { ...report, published: '2026-02-30' }));
    } finally { db.close(); }
  }
});

await test('release announcements retain public provenance and their publication date', () => {
  const db = openWatch(':memory:');
  try {
    const link = 'https://github.com/Future-House/paper-qa/releases/tag/v1';
    storeFeeds(db, [{ ...feed, name: 'PaperQA releases', origin: 'public-publication',
      items: [{ ...feed.items[0], link, published: '2026-11-30' }] }]);
    const articleId = db.prepare('SELECT id FROM articles').get().id;
    const input = { ...report, reference: link, articleId, scope: 'onion-mention' };
    record(db, input);
    assert.equal(db.prepare('SELECT scope FROM observations').get().scope, 'public-mention');
    assert.deepEqual(pending(db), []);
    record(db, { ...input, scope: 'tor-service' });
    assert.equal(pending(db)[0].origin, 'public-publication');
    assert.equal(pending(db)[0].published, '2026-11-30');
    record(db, { ...input, scope: 'underground', reference: report.reference });
    assert.equal(pending(db)[1].published, null);
    assert.throws(() => record(db, { ...report, reference: 'https://github.com/unrelated/project/releases/tag/v1' }));
  } finally { db.close(); }
});

await test('legacy observations and source-less baselines migrate without replaying alerts', t => {
  const dir = mkdtempSync(join(tmpdir(), 'spider-watch-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'history.sqlite');
  const legacy = new DatabaseSync(path);
  legacy.exec(`CREATE TABLE agents (identity TEXT PRIMARY KEY, level INTEGER NOT NULL);
    CREATE TABLE agent_scope (identity TEXT PRIMARY KEY, rank INTEGER NOT NULL);
    CREATE TABLE observations (identity TEXT,reference TEXT,scope TEXT,evidence TEXT,role TEXT NOT NULL,
      article_id TEXT,checked TEXT NOT NULL,PRIMARY KEY(identity,reference,scope,evidence));
    INSERT INTO agents VALUES ('example research assistant',2),('historic baseline',1);
    INSERT INTO agent_scope VALUES ('example research assistant',2),('historic baseline',1);`);
  const add = legacy.prepare("INSERT INTO observations VALUES ('example research assistant',?,?,?,'Role',NULL,'2026-12-01')");
  add.run(report.reference, 'underground', 'tested');
  add.run(report.reference, 'tor-service', 'mention');
  legacy.close();
  for (let i = 0; i < 2; i++) {
    const db = openWatch(path);
    try {
      assert.equal(record(db, { ...report, name: 'Historic baseline', evidence: 'documented' }).change, 'unchanged');
      assert.equal(record(db, { ...report, evidence: 'tested' }).change, 'unchanged');
      record(db, { ...report, scope: 'tor-service', evidence: 'documented' });
      assert.equal(pending(db).length, 1);
    } finally { db.close(); }
  }
});
