import test from 'node:test';
import assert from 'node:assert/strict';
import { screen } from './fixtures/noah/screen.mjs';
import * as ownerIntent from '../lib/owner-intent.ts';
import { emptyWorkspace, workspaceContextHash } from '../lib/noah-workspace.ts';
const id = 'ab111111-1111-4111-8111-111111111111';
const modules = { '@/lib/owner-intent': ownerIntent };
const field = (page, label, type = 'textarea') =>
  page.nodes(page.find('label', label)[0]).find((n) => n.type === type);
const base = () => ({
  id,
  revision: 1,
  content: { ...emptyWorkspace(), title: '商品資料', facts: '店頭受取のみ' },
  reviews: [],
  updatedAt: '2026-11-27',
});
void test('collapsed workspace does not load or transmit materials until opened', async () => {
  const ui = screen({
      modules,
      fetch: async () => {
        throw Error('unexpected request');
      },
    }),
    page = ui.mount('components/noah-workspace-panel.tsx', {});
  await page.tick(1000);
  assert.equal(ui.calls.length, 0);
  assert.match(page.text(), /PDFや画像などは原本/);
});
void test('activity deep link opens owned saved context; a conflicting save retains edited facts and allows export', async () => {
  const ownerScope = await ownerIntent.ownerScopeFor('one'),
    w = base();
  const ui = screen({
    modules,
    fetch: async (r) =>
      r.method === 'POST'
        ? { status: 409, body: { error: '別の画面で更新されています。' } }
        : {
            body: r.url.includes('?id=')
              ? { ownerScope, workspace: w }
              : {
                  ownerScope,
                  items: [{ id, title: w.content.title, pending: 0 }],
                },
          },
  });
  const page = ui.mount('components/noah-workspace-panel.tsx', {
    ownerScope,
    initialId: id,
  });
  await page.tick(0);
  assert.equal(field(page, '本人が確認した事実').props.value, '店頭受取のみ');
  await page.change(field(page, '本人が確認した事実'), '発送せず店頭受取のみ');
  await page.click('資料と条件を保存');
  assert.match(page.text(), /別の画面で更新/);
  assert.equal(
    field(page, '本人が確認した事実').props.value,
    '発送せず店頭受取のみ',
  );
  const write = ui.calls.find((r) => r.method === 'POST');
  assert.equal(write.body.action, 'save');
  assert.equal(write.body.revision, 1);
  assert.equal(write.headers[ownerIntent.OWNER_SCOPE_HEADER], ownerScope);
  assert.equal(
    page.find('button', '資料と条件を書き出す')[0].props.disabled,
    false,
  );
  assert.equal(
    ui.calls.filter((r) => r.url.includes('cloud-agents')).length,
    0,
  );
});
void test('failed criteria block acceptance; correction and explicit confirmation are required', async () => {
  const ownerScope = await ownerIntent.ownerScopeFor('one'),
    w = base();
  w.content.criteria = [{ kind: 'excludes', value: '160円' }];
  w.reviews = [
    {
      id,
      sourceWorkId: id,
      sourceRevision: 2,
      original: '160円',
      corrected: '160円',
      files: [],
      contextSha256: await workspaceContextHash(w.content),
      state: 'needs_review',
      note: '',
      updatedAt: '2026-11-27',
    },
  ];
  const ui = screen({
    modules,
    fetch: async (r) => {
      if (r.method === 'POST') {
        const review = { ...w.reviews[0], ...r.body };
        return {
          body: {
            ownerScope,
            workspace: { ...w, revision: 2, reviews: [review] },
          },
        };
      }
      return {
        body: r.url.includes('?id=')
          ? { ownerScope, workspace: w }
          : { ownerScope, items: [] },
      };
    },
  });
  const page = ui.mount('components/noah-workspace-panel.tsx', {
    ownerScope,
    initialId: id,
  });
  await page.tick(0);
  assert.equal(page.find('button', '本人確認を保存')[0].props.disabled, true);
  await page.change(
    field(page, '修正した本文'),
    '価格は未確認です。店頭受取のみ。',
  );
  assert.equal(page.find('button', '本人確認を保存')[0].props.disabled, true);
  const label = page.find('label', '事実と未確認事項を確認しました')[0],
    checkbox = page.nodes(label).find((n) => n.type === 'input');
  checkbox.props.onChange({ target: { checked: true } });
  await page.flush();
  assert.equal(page.find('button', '本人確認を保存')[0].props.disabled, false);
  await page.click('本人確認を保存');
  const req = ui.calls.find((r) => r.method === 'POST');
  assert.equal(req.body.state, 'owner_accepted');
  assert.equal(req.body.confirmed, true);
  assert.equal(req.body.original, undefined);
  assert.match(page.text(), /本人が確認済み/);
});
void test('activity uses existing saved route for review requests and does not execute on refresh', async () => {
  const ownerScope = await ownerIntent.ownerScopeFor('one');
  const ui = screen({
    modules,
    fetch: async () => ({
      body: {
        ownerScope,
        items: [
          { id, title: '要修正の仕事', pending: 2 },
          {
            id: 'bb111111-1111-4111-8111-111111111111',
            title: '確認済み',
            pending: 0,
          },
        ],
      },
    }),
  });
  const page = ui.mount('components/noah-workspace-inbox.tsx');
  await page.flush();
  assert.match(page.text(), /要修正の仕事/);
  assert.doesNotMatch(page.text(), /確認済み/);
  assert.equal(
    page.find('a')[0].props.href,
    `/noah/saved?tab=results&workspace=${id}#noah-workspace`,
  );
  assert.ok(ui.calls.every((r) => r.method === 'GET'));
});

void test('owner change clears previously shown private materials instead of keeping them for export', async () => {
  const ownerScope = await ownerIntent.ownerScopeFor('one'),
    w = base();
  let changed = false;
  const ui = screen({
    modules,
    fetch: async (r) =>
      changed
        ? { status: 409, body: { ownerChanged: true, error: 'changed' } }
        : {
            body: r.url.includes('?id=')
              ? { ownerScope, workspace: w }
              : { ownerScope, items: [] },
          },
  });
  const page = ui.mount('components/noah-workspace-panel.tsx', {
    ownerScope,
    initialId: id,
  });
  await page.tick(0);
  assert.equal(field(page, '本人が確認した事実').props.value, '店頭受取のみ');
  changed = true;
  await page.click('仕事の一覧を読み直す');
  assert.equal(field(page, '本人が確認した事実').props.value, '');
  assert.match(page.text(), /アカウントが変わりました/);
  assert.equal(page.find('button', '資料と条件を保存')[0].props.disabled, true);
});
