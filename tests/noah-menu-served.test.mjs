// Noah のメニュー（components/noah-shell.tsx）の行き先が、公開の場所（avoado.si）で本当に開く事。
// 公開の画面は services/sky-web/main-page-policy.mjs の一覧に無いと 404 になる（2026-11-27、体調ノートを足した時に見つけた）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mainPageStatus } from '../services/sky-web/main-page-policy.mjs';
import { withMiniSite } from '../services/sky-web/domain-router.mjs';
import { noahManagementGroups } from '../components/noah-management-groups.ts';
import { legacyWorkManagementHref, noahManagementHref } from '../lib/noah-management-routes.ts';

const shell = readFileSync(new URL('../components/noah-shell.tsx', import.meta.url), 'utf8');

void test('メニューの決まった行き先（/noah/…）は、全部、公開の場所で 200', () => {
  const fixed = [...shell.matchAll(/href: '(\/noah\/[^'?#]*)'/g)].map((match) => match[1]);
  assert.ok(!fixed.includes('/noah/goals/health'));
  assert.ok(fixed.length >= 1);
  for (const path of fixed) assert.equal(mainPageStatus(path), 200, path);
});

void test('体調ノートの画面は公開終了し、下の知らない道は404を返す', () => {
  assert.equal(mainPageStatus('/noah/goals/health'), 410);
  assert.equal(mainPageStatus('/noah/goals/health/'), 410);
  assert.equal(mainPageStatus('/noah/goals'), 404, '目的型の一覧の画面はまだ無い');
  assert.equal(mainPageStatus('/noah/goals/unknown'), 404);
});


void test('every management menu destination reaches the app on the public hosts', async () => {
  const app = withMiniSite({ fetch: request => new Response(new URL(request.url).pathname) }, () => assert.fail('unexpected proxy'));
  for (const host of ['avoado.si', 'fixture.chatgpt.site']) {
    for (const { id, items } of noahManagementGroups) {
      const path = noahManagementHref(id);
      for (const href of [path, ...items.map(([view]) => noahManagementHref(id, view))]) {
        const response = await app.fetch(new Request(`https://${host}${href}`));
        assert.equal(response.status, 200, href);
        assert.equal(await response.text(), path);
      }
    }
    for (const path of ['/noah/manage', '/noah/manage/unknown', '/noah/manage/work/unknown']) {
      assert.equal((await app.fetch(new Request(`https://${host}${path}`))).status, 404, path);
    }
  }
});

void test('old work links open their original view in Agent management with its filters', () => {
  /** @type {[import('../lib/noah-page-routes.ts').NoahPageParams, string][]} */
  const cases = [
    [{}, '?view=activity'],
    [{view: 'invalid'}, '?view=activity'],
    [{view: 'revenue'}, '?view=revenue'],
    [{view: 'saved', tab: 'boards', board: 'a&b', tag: ['1','2']}, '?view=saved&tab=boards&board=a%26b&tag=1&tag=2'],
  ];
  for (const [input, expected] of cases) assert.equal(legacyWorkManagementHref(input), '/noah/manage/store' + expected);
  assert.equal(mainPageStatus('/noah/manage/work'), 200);
});
