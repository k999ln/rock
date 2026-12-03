/**
 * 小さな道具の共通の枠（拡張機能のポップアップと、Web のページの両方で同じ物を使う）。
 * 道具の中身は engine.js。ここは、名前・無料の回数・有料の案内・写す・保存する・開いているページを読む、を受け持つ。
 */
import { BUILD } from './build.js';
import { h } from './dom.js';
import { mount, TEXT } from './engine.js';
import { gateActivate, gateRefresh, gateSpend, gateStatus } from './gate.js';
import { isExtension } from './store.js';

const uiLanguage = isExtension ? chrome.i18n.getUILanguage() : document.documentElement.lang || navigator.language;
const lang = uiLanguage.toLowerCase().startsWith('ja') ? 'ja' : 'en';
document.documentElement.lang = lang;
// 入口のページは、開いた時の設定（例: 変換の種類）を html の data-preset に持つ。URL の ? の設定が勝つ。
const params = new URLSearchParams(document.documentElement.dataset.preset ?? '');
for (const [key, value] of new URLSearchParams(location.search)) params.set(key, value);

const SHELL = {
  ja: {
    left: (n) => `無料の残り: ${n} 回`,
    paid: '有料版を使っています。',
    used: '無料の回数を使い切りました。',
    price: (p) => `有料版: ${p}`,
    buy: '購入のページを開く',
    key: '購入した鍵',
    activate: '有効にする',
    notConnected: 'この版は決済につながっていません（開発版）。',
    done: '有効になりました。',
    format: '鍵の形が違います。',
    invalid: 'この鍵は使えません。',
    network: '確かめ先につながりません。少し後でもう一度試してください。',
    noTab: '開いているページが見つかりません。',
    blockedPage: 'このページでは使えません（ブラウザの設定の画面やストアのページなど）。',
    copied: '写しました。',
    copyFailed: '写せませんでした。下の文字を選んで写してください。',
  },
  en: {
    left: (n) => `Free uses left: ${n}`,
    paid: 'You are on the paid plan.',
    used: 'You have used all free uses.',
    price: (p) => `Paid plan: ${p}`,
    buy: 'Open the purchase page',
    key: 'License key',
    activate: 'Activate',
    notConnected: 'This build is not connected to payments (development build).',
    done: 'Activated.',
    format: 'The key format is not correct.',
    invalid: 'This key cannot be used.',
    network: 'Cannot reach the license server. Try again later.',
    noTab: 'No open page was found.',
    blockedPage: 'This page cannot be used (browser settings pages, the store, and so on).',
    copied: 'Copied.',
    copyFailed: 'Could not copy. Select the text below and copy it.',
  },
};
const shell = SHELL[lang];
const status = h('p', { class: 'status', role: 'status', id: 'status' });
const gate = h('footer', { class: 'gate', id: 'gate', 'aria-live': 'polite' });

const say = (text) => {
  status.textContent = text;
};

function friendly(error) {
  const message = error instanceof Error ? error.message : String(error);
  return /cannot access|cannot be scripted|extensions gallery|chrome:\/\//iu.test(message) ? shell.blockedPage : message;
}

const ctx = {
  lang,
  web: !isExtension,
  params,
  t: (key) => (TEXT[lang] ?? TEXT.en)[key] ?? key,
  say,
  /** 開いているページ。開発版だけ、試験用に ?tabUrl= で始まるページを選べる。 */
  async tab() {
    const forced = BUILD.devTab ? ctx.params.get('tabUrl') : null;
    if (forced) {
      const tabs = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
      const found = tabs.find((tab) => tab.url?.startsWith(forced));
      if (found) return found;
    }
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) throw new Error(shell.noTab);
    return tab;
  },
  /** 開いているページの中で関数を動かし、結果を受け取る。関数は外の変数を使えない。 */
  async inPage(func, args = []) {
    const tab = await ctx.tab();
    const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
    return frame?.result;
  },
  /** 無料の回数に数えない操作（探す・元に戻すなど）。 */
  async act(work) {
    say('');
    try {
      await work();
      return true;
    } catch (error) {
      say(friendly(error));
      return false;
    }
  },
  /** 無料の回数に数える 1 回分の仕事。残りがある時か、有料の時だけ動かす。失敗した時は数えない。 */
  async run(work) {
    const before = await gateStatus();
    if (!before.allowed) {
      await renderGate();
      return false;
    }
    if (!(await ctx.act(work))) return false;
    await gateSpend();
    await renderGate();
    return true;
  },
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      say(shell.copied);
      return true;
    } catch {
      say(shell.copyFailed);
      return false;
    }
  },
  download(name, text, mime) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const link = h('a', { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};

async function renderGate() {
  const state = await gateStatus();
  gate.dataset.state = state.paid ? 'paid' : state.allowed ? 'free' : 'blocked';
  if (!BUILD.paywall) {
    gate.replaceChildren();
    return;
  }
  if (state.paid) {
    gate.replaceChildren(h('p', {}, shell.paid));
    return;
  }
  const parts = [h('p', { 'data-left': state.left }, state.allowed ? shell.left(state.left) : shell.used)];
  const price = BUILD.priceLabel?.[lang] ?? BUILD.priceLabel?.en;
  if (price) parts.push(h('p', { class: 'price' }, shell.price(price)));
  if (!BUILD.license) {
    parts.push(h('p', { class: 'muted' }, shell.notConnected));
    gate.replaceChildren(...parts);
    return;
  }
  const key = h('input', { type: 'text', id: 'license-key', autocomplete: 'off', spellcheck: 'false', 'aria-label': shell.key, placeholder: shell.key });
  const result = h('p', { class: 'muted', id: 'license-result' });
  const activate = async () => {
    const outcome = await gateActivate(key.value);
    if (outcome.ok) {
      await renderGate();
      say(shell.done);
      return;
    }
    result.textContent = outcome.reason === 'format' ? shell.format : outcome.reason === 'invalid' ? shell.invalid : outcome.reason === 'not-connected' ? shell.notConnected : shell.network;
  };
  const open = () => (isExtension ? chrome.tabs.create({ url: BUILD.license.checkoutUrl }) : window.open(BUILD.license.checkoutUrl, '_blank', 'noopener'));
  parts.push(
    h('button', { type: 'button', class: state.allowed ? '' : 'primary', id: 'buy', onclick: open }, shell.buy),
    h('div', { class: 'row' }, key, h('button', { type: 'button', id: 'activate', onclick: activate }, shell.activate)),
    result,
  );
  gate.replaceChildren(...parts);
}

const root = document.getElementById('app');
const tool = h('section', { class: 'tool', id: 'tool' });
// 入口のページでは、ページの側に見出しがあるので、道具の中に名前を重ねない。
if (isExtension) root.append(h('h1', {}, BUILD.name[lang] ?? BUILD.name.en));
root.append(tool, status, gate);
mount(tool, ctx);
await gateRefresh();
await renderGate();
root.dataset.ready = '1';
