import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';
import { createNoahWorkspaceApi } from '../lib/noah-workspace-api.ts';
import {
  emptyWorkspace,
  parseWorkspaceContent,
  validateWorkspaceFiles,
  workspaceChecks,
  workspacePrompt,
} from '../lib/noah-workspace.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';
import { normalizeWorkJob, applyWorkCommand } from '../lib/workflow.ts';
const digest = (s) => createHash('sha256').update(s).digest('hex');
const file = (name, text) => ({
  name,
  base64: Buffer.from(text).toString('base64'),
  bytes: Buffer.byteLength(text),
  sha256: digest(text),
});
function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(
    'CREATE TABLE work_jobs(id TEXT PRIMARY KEY,user_id TEXT,payload TEXT,revision INTEGER,updated_at TEXT)',
  );
  const db = {
    prepare(query) {
      return {
        args: [],
        bind(...args) {
          return { ...this, args };
        },
        async first() {
          return sql.prepare(query).get(...this.args) ?? null;
        },
        async all() {
          return { results: sql.prepare(query).all(...this.args) };
        },
        async run() {
          return {
            meta: { changes: sql.prepare(query).run(...this.args).changes },
          };
        },
      };
    },
  };
  const api = createNoahWorkspaceApi({
    db,
    authenticate: async (r) => r.headers.get('test-owner') || 'one',
    now: () => 1795750000000,
  });
  async function call(body, owner = 'one', headers = {}) {
    const r = await api(
      new Request('https://noah.test/api/noah/workspaces', {
        method: 'POST',
        headers: {
          origin: 'https://noah.test',
          'content-type': 'application/json',
          'test-owner': owner,
          [OWNER_SCOPE_HEADER]: await ownerScopeFor(owner),
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    );
    return { status: r.status, ...(await r.json()) };
  }
  async function read(id, owner = 'one', headers = {}) {
    const r = await api(
      new Request(
        'https://noah.test/api/noah/workspaces' + (id ? '?id=' + id : ''),
        { headers: { 'test-owner': owner, ...headers } },
      ),
    );
    return { status: r.status, ...(await r.json()) };
  }
  const create = (content = emptyWorkspace(), extra = {}) => ({
    action: 'create',
    id: randomUUID(),
    commandId: randomUUID(),
    revision: 0,
    content,
    ...extra,
  });
  const command = (w, action, extra = {}) => ({
    action,
    id: w.id,
    commandId: randomUUID(),
    revision: w.revision,
    ...extra,
  });
  const result = (
    owner = 'one',
    text = '店頭受取のみ。価格は未確認です。',
    files = [file('report.csv', 'a,b\n1,2')],
  ) => {
    const id = randomUUID();
    sql.prepare('INSERT INTO work_jobs VALUES(?,?,?,?,?)').run(
      id,
      owner,
      JSON.stringify({
        id,
        noahRemote: { state: 'returned', result: { text }, cloud: { files } },
      }),
      3,
      '2026-11-27',
    );
    return { id, revision: 3 };
  };
  return { sql, api, call, read, create, command, result };
}
void test('materials validate content hash, names, aggregate quotas and import does not forge provenance', async () => {
  const f = file('source.txt', 'This is a source');
  const c = await parseWorkspaceContent({
    ...emptyWorkspace(),
    materials: [
      { ...f, origin: 'agent', sourceWorkId: randomUUID(), sourceRevision: 12 },
    ],
  });
  assert.equal(c.materials[0].origin, 'owner');
  assert.equal(c.materials[0].sourceWorkId, undefined);
  for (const invalid of [
    [{ ...f, sha256: '0'.repeat(64) }],
    [{ ...f, bytes: 999 }],
    [{ ...f, name: '../a.txt' }],
    [f, f],
    [file('large.txt', 'x'.repeat(65537))],
    Array.from({ length: 5 }, (_, i) => file(`${i}.txt`, 'x'.repeat(65536))),
  ])
    await assert.rejects(validateWorkspaceFiles(invalid));
  await assert.rejects(
    parseWorkspaceContent({
      ...emptyWorkspace(),
      criteria: [{ kind: 'maxChars', value: '0' }],
    }),
  );
});
void test('prepare includes full selected text and durable facts, excludes other files, never truncates or parses binary', async () => {
  const body = 'A'.repeat(3000) + 'END';
  const content = await parseWorkspaceContent({
    ...emptyWorkspace(),
    facts: '店頭受取のみ',
    unknowns: '価格と納期',
    materials: [
      file('long.txt', body),
      file('private.txt', 'not selected'),
      file('image.png', 'binary'),
    ],
  });
  const prompt = workspacePrompt(content, '紹介文を作る', ['long.txt']);
  assert.ok(prompt.includes(body));
  assert.match(prompt, /店頭受取のみ/);
  assert.match(prompt, /価格と納期/);
  assert.doesNotMatch(prompt, /not selected|image.png/);
  assert.throws(() => workspacePrompt(content, '紹介文', ['image.png']));
  assert.throws(() => workspacePrompt(content, '紹介文', ['missing.txt']));
  assert.throws(
    () => workspacePrompt(content, 'x'.repeat(12000), ['long.txt']),
    { status: 413 },
  );
  const utf8 = {
    ...content,
    materials: [{ ...file('bad.txt', Buffer.from([255])), origin: 'owner' }],
  };
  assert.throws(() => workspacePrompt(utf8, 'read', ['bad.txt']));
});
void test('workspace API is owner isolated, origin bound and integrates without promoting Work completion', async (t) => {
  const f = fixture(t),
    body = f.create(),
    created = await f.call(body);
  assert.equal(created.status, 201, created.error);
  assert.equal((await f.read(body.id, 'two')).status, 404);
  assert.equal((await f.read(null, 'two')).items.length, 0);
  assert.equal(
    (
      await f.call(
        f.command(created.workspace, 'save', { content: emptyWorkspace() }),
        'one',
        { origin: 'https://evil.test' },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.call(
        f.command(created.workspace, 'save', { content: emptyWorkspace() }),
        'one',
        { [OWNER_SCOPE_HEADER]: await ownerScopeFor('two') },
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await f.call(
        f.command(created.workspace, 'save', { content: emptyWorkspace() }),
        'two',
      )
    ).status,
    404,
  );
  const stored = JSON.parse(
    f.sql.prepare('SELECT payload FROM work_jobs WHERE id=?').get(body.id)
      .payload,
  );
  assert.equal(normalizeWorkJob(stored).status, 'active');
  assert.equal(stored.steps.length, 0);
});
void test('save retries are idempotent and conflicting tabs cannot overwrite work', async (t) => {
  const f = fixture(t),
    body = f.create(),
    first = await f.call(body);
  assert.equal((await f.call(body)).workspace.revision, 1);
  assert.equal(
    (await f.call({ ...body, content: { ...body.content, title: 'changed' } }))
      .status,
    409,
  );
  const save = f.command(first.workspace, 'save', {
      content: { ...emptyWorkspace(), title: 'Updated' },
    }),
    second = await f.call(save);
  assert.equal(second.workspace.revision, 2);
  assert.equal((await f.call(save)).workspace.revision, 2);
  assert.equal(
    (await f.call({ ...save, commandId: randomUUID() })).status,
    409,
  );
  assert.equal((await f.read(body.id)).workspace.content.title, 'Updated');
});
void test('owner quota is enforced atomically and foreign ID collision reveals no data', async (t) => {
  const f = fixture(t);
  for (let i = 0; i < 20; i++)
    assert.equal((await f.call(f.create())).status, 201);
  assert.equal((await f.call(f.create())).status, 409);
  const other = f.create({ ...emptyWorkspace(), facts: 'private' });
  assert.equal((await f.call(other, 'two')).status, 201);
  const collision = await f.call({ ...other, commandId: randomUUID() });
  assert.equal(collision.status, 409);
  assert.doesNotMatch(JSON.stringify(collision), /private/);
});
void test('actual Work results and files are imported by owner and pinned revision, never browser assertions', async (t) => {
  const f = fixture(t);
  let w = (await f.call(f.create())).workspace;
  const result = f.result(),
    other = f.result('two');
  const attach = (source, extra = {}) =>
    f.command(w, 'attach', {
      sourceWorkId: source.id,
      sourceRevision: source.revision,
      names: ['report.csv'],
      includeText: true,
      ...extra,
    });
  assert.equal((await f.call(attach(other))).status, 404);
  assert.equal(
    (await f.call(attach(result, { sourceRevision: 2 }))).status,
    409,
  );
  assert.equal(
    (await f.call(attach(result, { names: ['no.txt'] }))).status,
    400,
  );
  assert.equal(
    (await f.call({ ...attach(result), original: 'forged' })).status,
    400,
  );
  const body = attach(result),
    r = await f.call(body);
  assert.equal(r.status, 200, r.error);
  w = r.workspace;
  assert.equal(w.content.materials.length, 2);
  assert.equal(w.content.materials[0].sourceWorkId, result.id);
  assert.equal(w.content.materials[0].origin, 'agent');
  assert.match(w.reviews[0].original, /店頭受取/);
  assert.equal(w.reviews[0].state, 'needs_review');
  assert.equal((await f.call(body)).workspace.reviews.length, 1);
  const saved = await f.call(
    f.command(w, 'save', { content: { ...w.content, title: 'Rename' } }),
  );
  assert.equal(saved.workspace.content.materials[0].origin, 'agent');
});
void test('review requires matching criteria and human confirmation; corrected result can feed next Agent without changing original', async (t) => {
  const f = fixture(t),
    criteria = [
      { kind: 'includes', value: '店頭受取' },
      { kind: 'excludes', value: '160円' },
      { kind: 'maxChars', value: '50' },
      { kind: 'file', value: 'report.csv' },
    ];
  let w = (await f.call(f.create({ ...emptyWorkspace(), criteria }))).workspace;
  const src = f.result('one', '160円、3日以内に発送');
  w = (
    await f.call(
      f.command(w, 'attach', {
        sourceWorkId: src.id,
        sourceRevision: 3,
        names: [],
        includeText: false,
      }),
    )
  ).workspace;
  const review = w.reviews[0];
  const change = (extra = {}) =>
    f.command(w, 'review', {
      reviewId: review.id,
      corrected: review.original,
      note: '確認した資料と不一致',
      state: 'owner_accepted',
      confirmed: true,
      ...extra,
    });
  assert.equal((await f.call(change())).status, 409);
  const corrected = '店頭受取のみ。価格は確認が必要です。';
  assert.equal(
    (await f.call(change({ corrected, confirmed: false }))).status,
    409,
  );
  w = (await f.call(change({ corrected }))).workspace;
  assert.equal(w.reviews[0].state, 'owner_accepted');
  assert.equal(w.reviews[0].original, review.original);
  w = (await f.call(f.command(w, 'useReview', { reviewId: review.id })))
    .workspace;
  const next = await f.call(
    f.command(w, 'prepare', {
      request: 'SNSの紹介文を作る',
      names: [w.content.materials[0].name],
    }),
  );
  assert.match(next.prompt, /店頭受取のみ/);
  assert.doesNotMatch(next.prompt, /3日以内/);
  assert.equal(
    f.sql.prepare('SELECT revision FROM work_jobs WHERE id=?').get(src.id)
      .revision,
    3,
  );
  w = (
    await f.call(
      f.command(w, 'save', {
        content: { ...w.content, facts: '店頭受取は終了' },
      }),
    )
  ).workspace;
  assert.equal(w.reviews[0].state, 'needs_review');
  assert.equal(
    (await f.call(f.command(w, 'useReview', { reviewId: review.id }))).status,
    409,
  );
});
void test('delete removes workspace files only; sources survive and other users cannot delete', async (t) => {
  const f = fixture(t),
    w = (await f.call(f.create())).workspace,
    source = f.result();
  assert.equal((await f.call(f.command(w, 'delete'), 'two')).status, 404);
  assert.equal((await f.call(f.command(w, 'delete'))).deleted, true);
  assert.equal((await f.read(w.id)).status, 404);
  assert.ok(
    f.sql.prepare('SELECT id FROM work_jobs WHERE id=?').get(source.id),
  );
});
void test('rule matching handles Unicode length, required output files and absent checks without claiming correctness', () => {
  const c = {
    ...emptyWorkspace(),
    criteria: [
      { kind: 'maxChars', value: '1' },
      { kind: 'file', value: 'a.pdf' },
    ],
  };
  assert.deepEqual(
    workspaceChecks(c, { text: '😀', files: [] }).map((c) => c.passed),
    [true, false],
  );
  assert.deepEqual(
    workspaceChecks(emptyWorkspace(), { text: 'invented fact', files: [] }),
    [],
  );
});

void test('deleted materials cannot be resurrected by a delayed create or update', async (t) => {
  const f = fixture(t),
    create = f.create({ ...emptyWorkspace(), facts: 'private fact' }),
    w = (await f.call(create)).workspace;
  const remove = f.command(w, 'delete');
  assert.equal((await f.call(remove)).deleted, true);
  assert.equal((await f.call(remove)).deleted, true);
  assert.equal((await f.call(create)).status, 410);
  assert.equal(
    (await f.call(f.command(w, 'save', { content: create.content }))).status,
    410,
  );
  assert.doesNotMatch(
    f.sql.prepare('SELECT payload FROM work_jobs WHERE id=?').get(w.id).payload,
    /private fact/,
  );
  assert.equal((await f.read()).items.length, 0);
});
void test('concurrent editors cannot both replace the same workspace revision', async (t) => {
  const f = fixture(t),
    w = (await f.call(f.create())).workspace;
  const results = await Promise.all(
    ['first', 'second'].map((title) =>
      f.call(f.command(w, 'save', { content: { ...w.content, title } })),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort((a,b)=>a-b), [200, 409]);
  assert.equal((await f.read(w.id)).workspace.revision, 2);
});
void test('anonymous shared storage budget counts writes once and cannot be bypassed by cookie owners', async (t) => {
  const f = fixture(t);
  f.sql.exec(
    'CREATE TABLE rockstar_account_rate_limits(request_key TEXT, window INTEGER, attempts INTEGER, PRIMARY KEY(request_key,window))',
  );
  const body = f.create(),
    owner = 'noah-browser:one';
  assert.equal((await f.call(body, owner)).status, 201);
  const first = f.sql
    .prepare('SELECT attempts FROM rockstar_account_rate_limits')
    .get().attempts;
  await f.call(body, owner);
  assert.equal(
    f.sql.prepare('SELECT attempts FROM rockstar_account_rate_limits').get()
      .attempts,
    first,
  );
  f.sql
    .prepare('UPDATE rockstar_account_rate_limits SET attempts=?')
    .run(64 * 1024 ** 2);
  assert.equal((await f.call(f.create(), 'noah-browser:other')).status, 429);
});
void test('generic Work commands cannot turn a material workspace into execution or completion', async (t) => {
  const f = fixture(t),
    w = (await f.call(f.create())).workspace;
  const stored = JSON.parse(
    f.sql.prepare('SELECT payload FROM work_jobs WHERE id=?').get(w.id).payload,
  );
  assert.throws(
    () =>
      applyWorkCommand(
        stored,
        { id: randomUUID(), action: 'cancel' },
        stored.revision,
      ),
    { status: 409 },
  );
});
