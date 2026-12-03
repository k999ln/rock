#!/usr/bin/env node
/**
 * 小さな道具: 選ぶ・作る・確かめる（2026-12-03）。仕様は docs/services/eve-small-tools.md。
 *
 *   node --experimental-strip-types scripts/noah-small-tools.mjs plan
 *     一覧の数と、点の高い順・まだ中身が無い物を出す。
 *   node --experimental-strip-types scripts/noah-small-tools.mjs build --out=<Git の外の dir> [--only=id,id] [--mode=dev|release] ...
 *     拡張機能・入口のページ・ストアの説明を dir に書き、zip にする。売る版（release）は、下の値が無いと止まる:
 *     --price-ja= --price-en= --checkout= --verify= --seller= --contact= --legal= [--store-url=]
 *   node --experimental-strip-types scripts/noah-small-tools.mjs check --out=<Git の外の dir>
 *     開発版を作り、実際の Chromium に入れて、道具ごとの仕事・無料の回数・有料の切り替え・入口のページを確かめる。
 *     結果は <dir>/check.json、確かめた時の画面の写真（1280×800）は <dir>/<道具>/check/ に置く。Playwright（Chromium）が要る。
 *     ストアに出す画面の写真は、売る版を作った後に撮り直す（確かめ用の写真には、試験の値段が写っている）。
 *
 * ツールバーのアイコンを押す操作は自動にできない。なので check は、開発版だけにある「手元の試験のページを読む権限」で、同じ処理を確かめる。
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { eveBuildSmallTool } from '../lib/eve-part-extension.ts';
import { NOAH_TOOL_COPY, eveThinkTools, noahToolBacklog, noahToolCounts } from '../lib/noah-small-tools.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'toolkits', 'small-tools');

const readDir = (dir) => Object.fromEntries(readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => [entry.name, readFileSync(path.join(dir, entry.name), 'utf8')]));
export const smallToolEngines = () => readdirSync(path.join(KIT, 'engines'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

/** 作る側に渡す中身を読む。言葉ごとの入口を持つ部品は、変換の一覧と、実際に変換した例も読む。 */
export async function smallToolSources(engineId) {
  const dir = path.join(KIT, 'engines', engineId);
  const meta = JSON.parse(readFileSync(path.join(dir, 'engine.json'), 'utf8'));
  const sources = { shell: readDir(path.join(KIT, 'shell')), engine: readDir(dir), meta };
  if (meta.variantParam) {
    const core = await import(pathToFileURL(path.join(dir, 'core.js')).href);
    sources.variants = core.TRANSFORM_IDS.map((id) => {
      const item = core.TRANSFORMS[id];
      return { id, label: { ja: item.ja, en: item.en }, keyword: item.keyword, sample: item.sample, result: item.run(item.sample) };
    });
  }
  return sources;
}

function writeFiles(dir, files) {
  for (const [name, value] of Object.entries(files)) {
    const file = path.join(dir, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, value);
  }
}

export async function buildSmallTools({ out, only, mode, options = {} }) {
  const plans = eveThinkTools({ engines: smallToolEngines() }).filter((plan) => plan.buildableNow && NOAH_TOOL_COPY[plan.id] && (!only || only.includes(plan.id)));
  const built = [];
  for (const tool of plans) {
    const build = eveBuildSmallTool({ tool, sources: await smallToolSources(tool.engine), mode, version: options.version ?? '0.1.0', ...options });
    if (mode === 'release' && build.problems.length) throw new Error(`${tool.id}: 売る版を出せません。\n- ${build.problems.join('\n- ')}`);
    const dir = path.join(out, tool.id);
    rmSync(dir, { recursive: true, force: true });
    writeFiles(path.join(dir, 'extension'), build.extension);
    writeFiles(path.join(dir, 'site'), build.site);
    writeFiles(path.join(dir, 'listing'), { 'listing.json': `${JSON.stringify(build.listing, null, 2)}\n`, 'description.ja.txt': `${build.listing.description.ja}\n`, 'description.en.txt': `${build.listing.description.en}\n` });
    execFileSync('zip', ['-q', '-r', '-X', path.join(dir, `${tool.id}-${mode}-extension.zip`), '.'], { cwd: path.join(dir, 'extension') });
    execFileSync('zip', ['-q', '-r', '-X', path.join(dir, `${tool.id}-${mode}-site.zip`), '.'], { cwd: path.join(dir, 'site') });
    built.push({ id: tool.id, dir, problems: build.problems, extensionFiles: Object.keys(build.extension).length, sitePages: Object.keys(build.site).filter((name) => name.endsWith('index.html')).length });
  }
  return built;
}

// ---------------------------------------------------------------------------
// 確かめる（実際の Chromium）
// ---------------------------------------------------------------------------

const FIXTURE = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Fixture [試験] のページ</title>
<meta name="description" content="試験用のページの説明です。"></head><body>
<h1>試験のページ</h1><p id="sel">こんにちは world</p><h2>表</h2>
<table><caption>売上</caption><tr><th>品名</th><th colspan="2">数と値段</th></tr><tr><td>りんご, 大</td><td>3</td><td>"特価" 100</td></tr><tr><td>みかん</td><td>10</td><td>50</td></tr></table>
<h4>段を飛ばした見出し</h4><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="1" height="1"><video id="v"></video>
<script>getSelection().selectAllChildren(document.getElementById('sel'));</script></body></html>`;
const EXPECTED_CSV = String.fromCharCode(0xFEFF) + '品名,数と値段,数と値段\r\n"りんご, 大",3,"""特価"" 100"\r\nみかん,10,50\r\n';
const TEST_KEY = 'TEST-KEY-12345';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };

function fixtureServer(out) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/verify') {
      res.setHeader('access-control-allow-origin', '*');
      res.setHeader('access-control-allow-headers', 'content-type');
      if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
      let body = '';
      req.on('data', (part) => { body += part; });
      req.on('end', () => {
        const key = JSON.parse(body || '{}').key;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ valid: key === TEST_KEY, until: Date.now() + 30 * 86_400_000 }));
      });
      return;
    }
    if (url.pathname.startsWith('/site/')) {
      const [, , id, ...rest] = url.pathname.split('/');
      let file = path.join(out, id, 'site', ...rest);
      if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
      if (!file.startsWith(path.join(out, id, 'site'))) { res.writeHead(403).end(); return; }
      try {
        res.setHeader('content-type', MIME[path.extname(file)] ?? 'application/octet-stream');
        res.end(readFileSync(file));
      } catch { res.writeHead(404).end(); }
      return;
    }
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(FIXTURE);
  });
  return new Promise((resolve) => { server.listen(0, '127.0.0.1', () => resolve(server)); });
}

/** 展開して入れた拡張機能の ID は、置き場所から決まる（SHA-256 の先頭 32 桁を a〜p に替える）。 */
const extensionId = (dir) => Array.from(createHash('sha256').update(dir).digest('hex').slice(0, 32), (hex) => String.fromCharCode(97 + Number.parseInt(hex, 16))).join('');

const expect = (results, name, pass, detail = '') => { results.push({ name, pass: !!pass, ...(pass ? {} : { detail: String(detail).slice(0, 300) }) }); };

/** 道具ごとの仕事を、開発版のポップアップで確かめる。popup は道具の画面、page は試験のページ。 */
const SCENARIOS = {
  'text-count': async ({ popup, results }) => {
    await popup.click('[data-action="selection"]');
    await popup.waitForSelector('[data-stat="chars"]');
    expect(results, '選んだ文字「こんにちは world」は 11 文字', (await popup.textContent('[data-stat="chars"]')) === '11');
    expect(results, '空白を除くと 10 文字', (await popup.textContent('[data-stat="charsNoSpace"]')) === '10');
    expect(results, 'バイト数は 21', (await popup.textContent('[data-stat="bytes"]')) === '21');
  },
  'copy-link': async ({ popup, results, base }) => {
    await popup.click('[data-format="markdown"]');
    await popup.waitForFunction(() => document.getElementById('out').value !== '');
    const value = await popup.inputValue('#out');
    expect(results, 'Markdown のリンク（題の角括弧を文字として出す）', value === `[Fixture \\[試験\\] のページ](${base}/)`, value);
  },
  'table-csv': async ({ popup, results }) => {
    await popup.click('[data-action="find"]');
    await popup.waitForSelector('[data-table="0"]');
    expect(results, '表が 1 つ見つかる', (await popup.locator('[data-table]').count()) === 1);
    const [download] = await Promise.all([popup.waitForEvent('download'), popup.click('[data-table="0"] [data-action="save"]')]);
    const text = readFileSync(await download.path(), 'utf8');
    expect(results, '保存した CSV（列をまたぐ見出し・カンマ・引用符）', text === EXPECTED_CSV, JSON.stringify(text));
  },
  'text-tools': async ({ popup, results }) => {
    await popup.selectOption('#kind', 'zenkaku-to-hankaku');
    await popup.fill('#in', 'ＡＢＣ１２３');
    await popup.click('[data-action="convert"]');
    expect(results, '全角「ＡＢＣ１２３」が半角になる', (await popup.inputValue('#out')) === 'ABC123');
  },
  'page-outline': async ({ popup, results }) => {
    await popup.click('[data-action="read"]');
    await popup.waitForSelector('[data-stat="headings"]');
    expect(results, '見出しは 3 つ', (await popup.textContent('[data-stat="headings"]')) === '3');
    const notes = await popup.locator('[data-note]').evaluateAll((items) => items.map((item) => item.dataset.note));
    expect(results, '段の飛びと alt の無い画像に気づく', notes.includes('skippedLevel') && notes.includes('imagesWithoutAlt') && !notes.includes('noH1'), notes.join(','));
  },
  'media-speed': async ({ popup, page, results }) => {
    await popup.click('[data-rate="1.5"]');
    await popup.waitForFunction(() => document.querySelector('[data-stat="rate"]').textContent === '1.5×');
    expect(results, 'ページの動画が 1.5 倍になる', (await page.evaluate(() => document.getElementById('v').playbackRate)) === 1.5);
    await popup.click('[data-action="reset"]');
    await popup.waitForFunction(() => document.querySelector('[data-stat="rate"]').textContent === '1×');
    expect(results, '元の速さに戻る', (await page.evaluate(() => document.getElementById('v').playbackRate)) === 1);
  },
};

/** 無料の回数（試験では合計 2 回）と、有料の切り替えを確かめる。 */
async function checkGate({ popup, results }) {
  const convert = async (text) => { await popup.fill('#in', text); await popup.click('[data-action="convert"]'); };
  // 前の確かめで使った回数を消して、入れたばかりの状態から始める。
  await popup.evaluate(() => chrome.storage.local.clear());
  await popup.reload();
  await popup.waitForSelector('#app[data-ready="1"]');
  await popup.selectOption('#kind', 'uppercase');
  await convert('one');
  expect(results, '1 回目は動き、残りが 1 になる', (await popup.inputValue('#out')) === 'ONE' && (await popup.getAttribute('#gate [data-left]', 'data-left')) === '1');
  await convert('two');
  expect(results, '2 回目は動き、残りが 0 になる', (await popup.inputValue('#out')) === 'TWO' && (await popup.getAttribute('#gate', 'data-state')) === 'blocked');
  await convert('three');
  expect(results, '3 回目は動かない（無料の回数を使い切った）', (await popup.inputValue('#out')) === 'TWO');
  await popup.fill('#license-key', 'WRONG-KEY-00000');
  await popup.click('#activate');
  await popup.waitForFunction(() => document.getElementById('license-result').textContent !== '');
  expect(results, '違う鍵では有料にならない', (await popup.getAttribute('#gate', 'data-state')) === 'blocked');
  await popup.fill('#license-key', TEST_KEY);
  await popup.click('#activate');
  await popup.waitForFunction(() => document.getElementById('gate').dataset.state === 'paid');
  await convert('three');
  expect(results, '正しい鍵で有料になり、続けて使える', (await popup.inputValue('#out')) === 'THREE');
  await popup.reload();
  await popup.waitForSelector('#app[data-ready="1"]');
  expect(results, '開き直しても有料のまま', (await popup.getAttribute('#gate', 'data-state')) === 'paid');
}

async function checkSite({ context, results, base, id, sources }) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}/site/${id}/`);
  expect(results, '入口のページが開く（題と見出しがある）', (await page.title()).length > 0 && (await page.locator('h1').count()) === 1);
  if (sources.meta.web) {
    await page.waitForSelector('#app[data-ready="1"]');
    if (id === 'text-count') {
      await page.fill('#text', 'こんにちは world');
      await page.click('[data-action="count"]');
      expect(results, '入口のページの中で、道具が動く', (await page.textContent('[data-stat="chars"]')) === '11');
    }
  }
  if (sources.variants?.length) {
    const variant = sources.variants.find((item) => item.id === 'zenkaku-to-hankaku') ?? sources.variants[0];
    await page.goto(`${base}/site/${id}/t/${variant.id}/`);
    await page.waitForSelector('#app[data-ready="1"]');
    expect(results, '言葉ごとの入口は、その変換が選ばれた状態で開く', (await page.inputValue('#kind')) === variant.id);
    await page.fill('#in', variant.sample);
    await page.click('[data-action="convert"]');
    expect(results, '言葉ごとの入口で、ページに書いた例と同じ結果が出る', (await page.inputValue('#out')) === variant.result);
    expect(results, 'ページに、変換の例が書いてある', (await page.locator('.example').textContent()).includes(variant.result.split('\n')[0]));
  }
  expect(results, '入口のページにエラーが出ない', errors.length === 0, errors.join(' / '));
  await page.close();
}

export async function checkSmallTools({ out }) {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { throw new Error('Playwright が見つかりません。Chromium のある所で動かしてください。'); }
  mkdirSync(out, { recursive: true });
  const server = await fixtureServer(out);
  const base = `http://127.0.0.1:${server.address().port}`;
  const license = { checkoutUrl: `${base}/checkout`, verifyUrl: `${base}/verify` };
  const built = await buildSmallTools({ out, mode: 'dev', options: { free: { freeUses: 2, periodMs: 0 }, license, priceLabel: { ja: '試験の値段', en: 'test price' } } });
  const report = { checkedAt: new Date().toISOString(), tools: [] };
  for (const item of built) {
    const results = [];
    const dir = path.join(item.dir, 'extension');
    const sources = await smallToolSources(eveThinkTools({ engines: smallToolEngines() }).find((plan) => plan.id === item.id).engine);
    expect(results, '作る側の点検に通る（開発版）', item.problems.length === 0, item.problems.join(' / '));
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium', headless: true, locale: 'ja-JP', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
      args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, '--lang=ja'], env: { ...process.env, LANGUAGE: 'ja' },
    });
    try {
      const page = await context.newPage();
      await page.goto(`${base}/`);
      const popup = await context.newPage();
      const errors = [];
      popup.on('pageerror', (error) => errors.push(error.message));
      popup.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await popup.goto(`chrome-extension://${extensionId(dir)}/popup.html?tabUrl=${encodeURIComponent(`${base}/`)}`);
      await popup.waitForSelector('#app[data-ready="1"]', { timeout: 15_000 });
      expect(results, '拡張機能が入り、画面が開く', (await popup.locator('h1').textContent()) === NOAH_TOOL_COPY[item.id].name.ja, await popup.locator('h1').textContent());
      await SCENARIOS[item.id]({ popup, page, results, base });
      mkdirSync(path.join(item.dir, 'check'), { recursive: true });
      await popup.screenshot({ path: path.join(item.dir, 'check', 'popup-ja-1280x800.png') });
      if (item.id === 'text-tools') await checkGate({ popup, results });
      expect(results, '道具の画面にエラーが出ない', errors.length === 0, errors.join(' / '));
      await checkSite({ context, results, base, id: item.id, sources });
    } catch (error) {
      expect(results, '確かめの途中で止まらない', false, error?.stack ?? error);
    } finally {
      await context.close();
    }
    report.tools.push({ id: item.id, passed: results.filter((result) => result.pass).length, failed: results.filter((result) => !result.pass).length, results });
  }
  server.close();
  writeFileSync(path.join(out, 'check.json'), `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

// ---------------------------------------------------------------------------

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const flags = Object.fromEntries(rest.filter((arg) => arg.startsWith('--')).map((arg) => { const [key, ...value] = arg.slice(2).split('='); return [key, value.join('=') || '1']; }));
  if (command === 'plan') {
    const plans = eveThinkTools({ engines: smallToolEngines() });
    const counts = noahToolCounts(plans);
    console.log(`道具の一覧: ${counts.tools} 個（端末の中だけで動く ${counts.deviceOnly} / サーバーや AI が要る ${counts.needServer}）。今ある中身で作れる物: ${counts.buildableNow} 個。`);
    console.log(`分類: ${counts.families.map((family) => `${family.label} ${family.count}`).join('、')}`);
    console.log('\n今作れる物（点の高い順）:');
    for (const plan of plans.filter((item) => item.buildableNow)) console.log(`  ${String(plan.score).padStart(5)}  ${plan.id}  ${plan.label} → ${plan.readyStores.join('・')}`);
    console.log('\n次に中身を作る物（点の高い順、20 個）:');
    for (const plan of noahToolBacklog(plans)) console.log(`  ${String(plan.score).padStart(5)}  ${plan.id}  ${plan.label}（${plan.reasons.map((reason) => `${reason.rule} ${reason.points > 0 ? '+' : ''}${reason.points}`).join('、')}）`);
    return;
  }
  if (!flags.out) { console.error('--out=<Git の外の dir> が要ります。'); process.exit(2); }
  const out = path.resolve(flags.out);
  if (out === ROOT || out.startsWith(`${ROOT}${path.sep}`)) { console.error('作った物は、リポジトリの外に置きます（--out に Git の外の dir を渡してください）。'); process.exit(2); }
  if (command === 'build') {
    const mode = flags.mode === 'release' ? 'release' : 'dev';
    const options = {
      ...(flags.version ? { version: flags.version } : {}),
      ...(flags['price-ja'] || flags['price-en'] ? { priceLabel: { ja: flags['price-ja'] ?? '', en: flags['price-en'] ?? '' } } : {}),
      ...(flags.checkout || flags.verify ? { license: { checkoutUrl: flags.checkout ?? '', verifyUrl: flags.verify ?? '' } } : {}),
      ...(flags['store-url'] ? { storeUrl: flags['store-url'] } : {}),
      ...(flags.seller || flags.contact || flags.legal ? { seller: { name: flags.seller ?? '', contactUrl: flags.contact ?? '', legalUrl: flags.legal ?? '' } } : {}),
    };
    const built = await buildSmallTools({ out, mode, only: flags.only?.split(','), options });
    for (const item of built) console.log(`${item.id}: 拡張機能 ${item.extensionFiles} ファイル、入口のページ ${item.sitePages} 枚${item.problems.length ? `、直す事 ${item.problems.length} 件` : ''} → ${item.dir}`);
    return;
  }
  if (command === 'check') {
    const report = await checkSmallTools({ out });
    for (const tool of report.tools) {
      console.log(`${tool.failed ? 'NG' : 'OK'}  ${tool.id}: ${tool.passed} 件合格${tool.failed ? `、${tool.failed} 件不合格` : ''}`);
      for (const result of tool.results.filter((item) => !item.pass)) console.log(`      × ${result.name}: ${result.detail ?? ''}`);
    }
    if (report.tools.some((tool) => tool.failed)) process.exit(1);
    return;
  }
  console.error('使い方: noah-small-tools.mjs plan | build --out=<dir> | check --out=<dir>');
  process.exit(2);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
