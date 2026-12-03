import assert from 'node:assert/strict';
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
