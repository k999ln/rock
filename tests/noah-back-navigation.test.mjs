// 戻る操作と画面の移り方（docs/noah/spec-128-back-and-feel.md）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screen } from './fixtures/noah/screen.mjs';
import * as back from '../lib/noah-back-navigation.ts';
import * as chatProtocol from '../lib/eve-chat.ts';
import * as local from '../lib/eve-chat-local.ts';
import * as guidance from '../lib/noah-engineering-eve.ts';
import * as intent from '../lib/owner-intent.ts';

const source = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

void test('Eve conversation URLs keep the page, its other conditions and the anchor', () => {
  const id = '3f2a8c4e-1b7d-4e9a-8c21-5d6f7a8b9c0d';
  assert.equal(back.eveChatFromSearch(`?eveChat=${id}`), id);
  assert.equal(back.eveChatFromSearch(`eveChat=${id}&lang=ja`), id);
  for (const bad of ['', '?eveChat=', '?eveChat=short', '?eveChat=../../x', '?eveChat=%3Cscript%3E', `?eveChat=${'a'.repeat(65)}`]) assert.equal(back.eveChatFromSearch(bad), null, bad);
  assert.equal(back.eveChatHref('https://avoado.si/noah/engineering?step=test&lang=ja#eve-compose', id), `/noah/engineering?step=test&lang=ja&eveChat=${id}#eve-compose`);
  assert.equal(back.eveChatHref(`/noah/engineering?eveChat=old-conversation-1&lang=en`, id), `/noah/engineering?eveChat=${id}&lang=en`);
  assert.equal(back.eveChatToOpen(null, id), null, 'a URL without a conversation never switches');
  assert.equal(back.eveChatToOpen(id, id), null, 'the open conversation is not reopened');
  assert.equal(back.eveChatToOpen('other-conversation', id), 'other-conversation');
});

void test('going back stays inside Noah only when Noah has a previous entry', () => {
  assert.equal(back.noahCanGoBack({ navigation: { canGoBack: true }, history: { state: null } }), true);
  assert.equal(back.noahCanGoBack({ navigation: { canGoBack: false }, history: { state: { __vinext_historyIndex: 4 } } }), false, 'the Navigation API wins when present');
  assert.equal(back.noahCanGoBack({ history: { state: { __vinext_historyIndex: 2 } } }), true);
  for (const state of [null, {}, { __vinext_historyIndex: 0 }, { __vinext_historyIndex: '3' }]) assert.equal(back.noahCanGoBack({ history: { state } }), false);
  const location = { origin: 'https://avoado.si' };
  const entries = urls => () => urls.map(url => ({ url }));
  assert.equal(back.noahCanGoBack({ navigation: { canGoBack: true, currentEntry: { index: 1 }, entries: entries(['https://avoado.si/noah', 'https://avoado.si/noah/saved']) }, history: { state: null }, location }), true);
  assert.equal(back.noahCanGoBack({ navigation: { canGoBack: true, currentEntry: { index: 1 }, entries: entries(['about:blank', 'https://avoado.si/noah']) }, history: { state: null }, location }), false, 'a new tab\'s blank page is not a Noah screen');
  assert.equal(back.noahCanGoBack({ navigation: { canGoBack: true, currentEntry: { index: 1 }, entries: entries(['https://avoado.si.evil.test/x', 'https://avoado.si/noah']) }, history: { state: null }, location }), false);
});

void test('the own back swipe exists only in the iPhone Home Screen app and starts only at the edge', () => {
  assert.equal(back.noahNeedsOwnBackSwipe({ standalone: true }), true);
  for (const navigator of [{}, { standalone: false }, { standalone: 'true' }]) assert.equal(back.noahNeedsOwnBackSwipe(navigator), false);
  const ok = { x: 10, canGoBack: true, editing: false, ignored: false, touches: 1 };
  assert.equal(back.edgeSwipeCanStart(ok), true);
  assert.equal(back.edgeSwipeCanStart({ ...ok, x: back.EDGE_SWIPE.edge }), true);
  for (const change of [{ x: back.EDGE_SWIPE.edge + 1 }, { canGoBack: false }, { editing: true }, { ignored: true }, { touches: 2 }]) assert.equal(back.edgeSwipeCanStart({ ...ok, ...change }), false, JSON.stringify(change));
  assert.equal(back.edgeSwipeAxis(4, 3), 'wait');
  assert.equal(back.edgeSwipeAxis(30, 5), 'back');
  assert.equal(back.edgeSwipeAxis(12, 20), 'scroll', 'mostly vertical is a scroll');
  assert.equal(back.edgeSwipeAxis(-30, 2), 'scroll', 'leftward is not back');
  assert.equal(back.edgeSwipeCommits(80, 2000), true, 'far enough');
  assert.equal(back.edgeSwipeCommits(40, 60), true, 'a quick flick');
  assert.equal(back.edgeSwipeCommits(79, 2000), false, 'slow and short');
  assert.equal(back.edgeSwipeCommits(20, 5), false, 'too short even when fast');
  for (const tagName of ['INPUT', 'textarea', 'SELECT']) assert.equal(back.noahIsEditing({ tagName }), true);
  assert.equal(back.noahIsEditing({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(back.noahIsEditing({ tagName: 'BUTTON' }), false);
  assert.equal(back.noahIsEditing(null), false);
});

void test('only a new page gets the short entrance; back, forward, reduced motion and the first paint do not', () => {
  const base = { previousPath: '/noah', path: '/noah/activity', traversing: false, reducedMotion: false };
  assert.equal(back.noahShouldAnimateEnter(base), true);
  assert.equal(back.noahShouldAnimateEnter({ ...base, previousPath: null }), false);
  assert.equal(back.noahShouldAnimateEnter({ ...base, path: '/noah' }), false);
  assert.equal(back.noahShouldAnimateEnter({ ...base, traversing: true }), false);
  assert.equal(back.noahShouldAnimateEnter({ ...base, reducedMotion: true }), false);
  assert.equal(back.NOAH_ENTER_TIMING.duration, 160);
  assert.deepEqual(back.NOAH_ENTER_KEYFRAMES.flatMap(Object.keys).sort(), ['opacity', 'opacity', 'transform', 'transform']);
  assert.equal(back.noahBrandScrollsToTop({ path: '/noah', base: '/noah', search: '' }), true);
  assert.equal(back.noahBrandScrollsToTop({ path: '/noah', base: '/noah', search: '?q=資料' }), false);
  assert.equal(back.noahBrandScrollsToTop({ path: '/noah/saved', base: '/noah', search: '' }), false);
});

const scope = await intent.ownerScopeFor('eve-back-test');
const chatA = { id: 'aaaaaaaa-0000-4000-8000-000000000001', owner: scope, revision: 1, updatedAt: 2, title: '議事録の相談', draft: '', messages: [{ id: 'm1', role: 'user', content: '会議メモを整理したい' }] };
const chatB = { id: 'bbbbbbbb-0000-4000-8000-000000000002', owner: scope, revision: 1, updatedAt: 1, title: 'ニュースの相談', draft: '', messages: [{ id: 'm2', role: 'user', content: '毎朝ニュースを集めたい' }] };
function eve(search = '') {
  const storage = new Map([chatA, chatB].map(c => [c.id, structuredClone(c)]));
  const pushes = [], replaces = [];
  const ui = screen({ search, modules: {
    '@/lib/noah-engineering-eve': guidance, '@/lib/owner-intent': intent, '@/lib/eve-chat': chatProtocol,
    '@/lib/noah-back-navigation': { ...back, noahPushUrl: url => pushes.push(url), noahReplaceUrl: url => replaces.push(url) },
    '@/lib/eve-chat-local': { ...local, eveLocalStore: () => ({
      list: async owner => [...storage.values()].filter(c => c.owner === owner).sort((a, b) => b.updatedAt - a.updatedAt),
      get: async (owner, id) => storage.get(id)?.owner === owner ? storage.get(id) : null,
      save: async chat => { const next = { ...chat, revision: chat.revision + 1 }; storage.set(chat.id, structuredClone(next)); return next; },
    }) },
  }, fetch: () => ({ body: { ownerScope: scope, available: true } }) });
  return { ui, pushes, replaces, page: ui.mount('components/noah-engineering-eve.tsx', { emptyDraft: true }) };
}

void test('opening Eve writes the open conversation into the URL without adding a back step', async () => {
  const { page, pushes, replaces } = eve(); await page.flush();
  assert.match(page.text(), /会議メモを整理したい/, 'the newest conversation opens');
  assert.deepEqual(replaces, [`/noah?eveChat=${chatA.id}`]);
  assert.deepEqual(pushes, []);
});

void test('choosing another conversation or a new one adds exactly one back step each', async () => {
  const { page, pushes } = eve(); await page.flush();
  await page.change(page.find('select')[0], chatB.id); await page.flush();
  assert.match(page.text(), /毎朝ニュースを集めたい/);
  assert.deepEqual(pushes, [`/noah?eveChat=${chatB.id}`]);
  await page.click('新しい相談'); await page.flush();
  assert.equal(pushes.length, 2);
  const fresh = back.eveChatFromSearch(new URL(pushes[1], 'https://avoado.si').search);
  assert.ok(fresh && fresh !== chatA.id && fresh !== chatB.id);
  assert.doesNotMatch(page.text(), /毎朝ニュースを集めたい/, 'the new consultation starts empty');
});

void test('a URL that names a conversation reopens it; an unsaved one reopens empty under the same name', async () => {
  const named = eve(`?eveChat=${chatB.id}`); await named.page.flush();
  assert.match(named.page.text(), /毎朝ニュースを集めたい/);
  assert.doesNotMatch(named.page.text(), /会議メモを整理したい/);
  assert.deepEqual(named.replaces, [`/noah?eveChat=${chatB.id}`]);
  const unsaved = 'cccccccc-0000-4000-8000-000000000003';
  const empty = eve(`?eveChat=${unsaved}`); await empty.page.flush();
  assert.doesNotMatch(empty.page.text(), /会議メモを整理したい|毎朝ニュースを集めたい/);
  assert.deepEqual(empty.replaces, [`/noah?eveChat=${unsaved}`]);
  assert.deepEqual(empty.pushes, []);
});

void test('the shell moves without reloading, mounts the navigation feel once, and the market detail closes by going back', () => {
  const shell = source('components/noah-shell.tsx');
  assert.match(shell, /gridItems\.map\(\(\{ href, label, Icon \}\) => <Link key=\{href\} href=\{href\} prefetch=\{false\}/);
  assert.match(shell, /<Link href=\{base\} className=\{styles\.gridBrand\}/);
  assert.equal(shell.match(/<NoahNavigationFeel /g)?.length, 1);
  const home = source('components/noah-home.tsx');
  assert.match(home, /if \(noahCanGoBack\(window[^)]*\)\) \{ router\.back\(\); return; \}/);
  const feel = source('components/noah-navigation-feel.tsx');
  assert.match(feel, /addEventListener\('touchmove', onMove, \{ passive: false \}\)/, 'the swipe can stop the page from scrolling sideways');
  assert.match(feel, /if \(!noahNeedsOwnBackSwipe\(navigator\)\) return;/, 'browsers and Android keep their own back');
});
