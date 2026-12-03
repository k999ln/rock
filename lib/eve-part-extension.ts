/**
 * Eve が作った部品: 小さな道具を組み立てる（能力 tool.build）。2026-12-03。
 *
 * 道具の仕様（lib/noah-small-tools.ts の一覧と売る時の文）と、中身（toolkits/small-tools/ の共通の枠と部品）から、決まった式で次の 3 つを作る。LLM は使わない。
 *   1. Chromium 系のブラウザ（Chrome・Edge）の拡張機能（Manifest V3）
 *   2. ストアに出す説明（日本語と英語。料金・権限・プライバシーを含む）
 *   3. 入口のページ（検索から来た人が読むページ。Web でも動く道具は、そのページの中で動く）
 *
 * 守る事（eveCheckToolBuild が確かめる。1 つでも外れたら、売る版を出さない）:
 * - 作らない物（NOAH_TOOL_EXCLUDED）の言葉が、名前・説明に無い。
 * - 権限は、保存（storage）と、部品が使う物だけ。すべてのサイトを読む権限を付けない。
 * - 外のコードを読まない（スクリプトは全部、道具の中に入れる）。
 * - 有料の線がある時は、説明に料金を書く。売る版は、決済の行き先・確かめ先・値段・販売者の表示が無いと出さない。
 * - 端末の外へ文字を送る部品は、今は作らない（プライバシーの文が嘘になるため）。
 *
 * 中身のファイルは呼ぶ側が渡す（Node・試験で同じ式）。
 */

import { NOAH_TOOL_COPY, NOAH_TOOL_FAMILIES, NOAH_TOOL_FREE_DEFAULT, noahToolExcludedBy, type NoahSmallTool } from './noah-small-tools.ts';

export const EVE_PART_EXTENSION_REF = 'eve-part:small-tool-builder';

type Lang = 'ja' | 'en';
type Both = { ja: string; en: string };

export type EveEngineMeta = {
  id: string; permissions: string[]; web: boolean; files: string[]; variantParam?: string;
  permissionReasons: { ja: Record<string, string>; en: Record<string, string> };
};
/** 言葉ごとの入口（例: 「全角 半角 変換」）。sample と result は、そのページに出す実際の変換の例。 */
export type EveToolVariant = { id: string; label: Both; keyword: string; sample: string; result: string };
export type EveToolSources = {
  shell: Readonly<Record<string, string>>; engine: Readonly<Record<string, string>>; meta: EveEngineMeta; variants?: readonly EveToolVariant[];
};
export type EveToolBuildInput = {
  tool: NoahSmallTool; sources: EveToolSources; mode: 'dev' | 'release'; version: string;
  free?: { freeUses: number; periodMs: number };
  priceLabel?: Both | null;
  license?: { checkoutUrl: string; verifyUrl: string } | null;
  /** 入口のページの「入れる」の行き先（ストアのページ）。 */
  storeUrl?: string | null;
  /** 販売者の表示（名前・問い合わせ先・特定商取引法の表示の URL）。 */
  seller?: { name: string; contactUrl: string; legalUrl: string } | null;
};
export type EveToolListing = {
  name: Both; summary: Both; purpose: Both; description: Both; privacy: Both;
  permissions: { permission: string; reason: Both }[]; paid: boolean;
};
export type EveToolFiles = Record<string, string | Uint8Array>;
export type EveToolBuild = { id: string; extension: EveToolFiles; site: EveToolFiles; listing: EveToolListing; problems: string[] };

const esc = (s: string) => s.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&#39;');
const chars = (s: string) => Array.from(s).length;
const https = (url: string | undefined | null) => typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/u.test(url);

const STORAGE_REASON: Both = { ja: '無料の回数と設定を、この端末の中に残すため。', en: 'To keep the free-use count and settings on this device.' };

// ---------------------------------------------------------------------------
// アイコン（分類の色の角丸の四角に、英語の名前の頭文字 2 つ。外の画像や字形を使わない）
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array): number {
  let c = 0xFFFFFFFF;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function adler32(bytes: Uint8Array): number {
  let a = 1, b = 0;
  for (const byte of bytes) { a = (a + byte) % 65521; b = (b + a) % 65521; }
  return ((b << 16) | a) >>> 0;
}
const u32 = (n: number) => Uint8Array.of((n >>> 24) & 0xFF, (n >>> 16) & 0xFF, (n >>> 8) & 0xFF, n & 0xFF);
function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const body = concat([new TextEncoder().encode(type), data]);
  return concat([u32(data.length), body, u32(crc32(body))]);
}
/** 圧縮しない zlib（どの実行環境でも同じバイト列になる）。 */
function zlibStored(data: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [Uint8Array.of(0x78, 0x01)];
  for (let at = 0; at < data.length || at === 0; at += 65535) {
    const slice = data.subarray(at, Math.min(data.length, at + 65535));
    const last = at + 65535 >= data.length ? 1 : 0;
    parts.push(Uint8Array.of(last, slice.length & 0xFF, slice.length >>> 8, ~slice.length & 0xFF, (~slice.length >>> 8) & 0xFF), slice);
    if (last) break;
  }
  parts.push(u32(adler32(data)));
  return concat(parts);
}
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}
/** 分類ごとの色（分類の順番から決まる。同じ分類はいつも同じ色）。 */
export function eveToolColor(family: string): [number, number, number] {
  const index = Math.max(0, NOAH_TOOL_FAMILIES.findIndex(([id]) => id === family));
  return hslToRgb((index * 137.508) % 360, 0.55, 0.36);
}
export function eveToolIcon(size: number, family: string, letters: string): Uint8Array {
  const pixels = new Uint8Array(size * size);
  const radius = size * 0.22;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = Math.max(radius - x - 0.5, x + 0.5 - (size - radius), 0), dy = Math.max(radius - y - 0.5, y + 0.5 - (size - radius), 0);
    pixels[y * size + x] = dx * dx + dy * dy <= radius * radius ? 1 : 0;
  }
  const glyphs = letters.toUpperCase().split('').filter((letter) => GLYPHS[letter]).slice(0, 2);
  const scale = Math.max(1, Math.floor(size / 16));
  const width = glyphs.length * 5 * scale + Math.max(0, glyphs.length - 1) * scale, height = 7 * scale;
  const left = Math.floor((size - width) / 2), top = Math.floor((size - height) / 2);
  glyphs.forEach((letter, index) => {
    GLYPHS[letter].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (!(bits & (16 >> col))) continue;
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
          const x = left + index * 6 * scale + col * scale + sx, y = top + row * scale + sy;
          if (x >= 0 && x < size && y >= 0 && y < size) pixels[y * size + x] = 2;
        }
      }
    });
  });
  const raw = new Uint8Array(size * (size + 1));
  for (let y = 0; y < size; y++) raw.set(pixels.subarray(y * size, (y + 1) * size), y * (size + 1) + 1);
  const [r, g, b] = eveToolColor(family);
  return concat([
    Uint8Array.of(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A),
    chunk('IHDR', concat([u32(size), u32(size), Uint8Array.of(8, 3, 0, 0, 0)])),
    chunk('PLTE', Uint8Array.of(0, 0, 0, r, g, b, 255, 255, 255)),
    chunk('tRNS', Uint8Array.of(0, 255, 255)),
    chunk('IDAT', zlibStored(raw)),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

// ---------------------------------------------------------------------------
// 説明の文
// ---------------------------------------------------------------------------

function freeLine(free: { freeUses: number; periodMs: number }, lang: Lang): string {
  const { freeUses: n, periodMs } = free;
  if (lang === 'ja') return periodMs === 86_400_000 ? `1 日 ${n} 回まで無料で使えます。` : periodMs === 0 ? `合計 ${n} 回まで無料で使えます。` : `${Math.round(periodMs / 86_400_000)} 日ごとに ${n} 回まで無料で使えます。`;
  return periodMs === 86_400_000 ? `Free for up to ${n} uses per day.` : periodMs === 0 ? `Free for up to ${n} uses in total.` : `Free for up to ${n} uses every ${Math.round(periodMs / 86_400_000)} days.`;
}
function priceLines(input: EveToolBuildInput, free: { freeUses: number; periodMs: number }, lang: Lang): string[] {
  const price = input.priceLabel?.[lang];
  if (lang === 'ja') return [freeLine(free, lang), price ? `それより多く使う時は有料です（${price}）。` : 'それより多く使う時は有料です（値段は公開の前に決めます）。'];
  return [freeLine(free, lang), price ? `More uses need the paid plan (${price}).` : 'More uses need the paid plan (the price is set before release).'];
}
const PRIVACY: Both = {
  ja: 'この道具は、開いているページの中身や、打った文字を外へ送りません。処理は端末の中で終わります。有料版を有効にする時だけ、購入した鍵を確かめ先へ送ります。',
  en: 'This tool does not send page content or the text you type anywhere. All processing stays on your device. Only when you activate the paid plan, the license key is sent to the license server.',
};

function listingFor(input: EveToolBuildInput, free: { freeUses: number; periodMs: number }): EveToolListing {
  const copy = NOAH_TOOL_COPY[input.tool.id];
  const { meta } = input.sources;
  const permissions = [{ permission: 'storage', reason: STORAGE_REASON }, ...meta.permissions.map((permission) => ({ permission, reason: { ja: meta.permissionReasons.ja[permission] ?? '', en: meta.permissionReasons.en[permission] ?? '' } }))];
  const describe = (lang: Lang) => [
    copy.summary[lang], '',
    lang === 'ja' ? '使い方' : 'How to use', ...copy.steps[lang].map((step, index) => `${index + 1}. ${step}`), '',
    lang === 'ja' ? '料金' : 'Price', ...priceLines(input, free, lang), '',
    lang === 'ja' ? '権限' : 'Permissions', ...permissions.map((item) => `- ${item.permission}: ${item.reason[lang]}`), '',
    lang === 'ja' ? 'プライバシー' : 'Privacy', PRIVACY[lang],
  ].join('\n');
  return { name: copy.name, summary: copy.summary, purpose: copy.purpose, description: { ja: describe('ja'), en: describe('en') }, privacy: PRIVACY, permissions, paid: true };
}

// ---------------------------------------------------------------------------
// 入口のページ
// ---------------------------------------------------------------------------

const SITE_CSS = `:root{color-scheme:light dark;--bg:#ffffff;--fg:#1d1d1f;--muted:#5f6368;--line:#d9dde3;--accent:#1f4e79;--accent-fg:#ffffff}
@media (prefers-color-scheme:dark){:root{--bg:#121417;--fg:#eceff3;--muted:#a7adb6;--line:#2c3138;--accent:#7fb2e5;--accent-fg:#0b1220}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.8 system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif}
.page{max-width:680px;margin:0 auto;padding:16px}.page h1{font-size:26px;line-height:1.4;margin:8px 0 12px}.page h2{font-size:20px;margin:32px 0 8px}
.page ol,.page ul{padding-left:1.4em}.cta{display:inline-block;background:var(--accent);color:var(--accent-fg);text-decoration:none;font-weight:700;border-radius:8px;padding:12px 18px;margin:8px 0}
.note{color:var(--muted);font-size:14px}.box{border:1px solid var(--line);border-radius:12px;padding:4px 6px;margin:16px 0}.box .app{width:100%}
.example{border:1px solid var(--line);border-radius:8px;padding:8px 12px;overflow-wrap:anywhere}.page footer{font-size:13px;color:var(--muted);border-top:1px solid var(--line);margin-top:32px;padding-top:12px}
.page a{color:var(--accent)}`;

function sitePage(input: EveToolBuildInput, listing: EveToolListing, free: { freeUses: number; periodMs: number }, lang: Lang, variant: EveToolVariant | null, depth: number): string {
  const { tool, sources } = input;
  const up = '../'.repeat(depth);
  const title = variant ? `${variant.label[lang]} | ${listing.name[lang]}` : `${listing.name[lang]} | ${lang === 'ja' ? tool.job : listing.purpose.en}`;
  const heading = variant ? variant.label[lang] : listing.name[lang];
  const web = sources.meta.web;
  const L = lang === 'ja'
    ? { here: 'このページでそのまま使えます。', how: '使い方', price: '料金', ext: '拡張機能として使う', install: 'ブラウザに入れる', soon: 'ストアでの公開の前です。', perms: '拡張機能が使う権限', privacy: 'プライバシー', seller: '販売者', contact: '問い合わせ', legal: '特定商取引法に基づく表示', dev: '開発版です。販売者の表示は、公開の前に入れます。', example: '例', other: 'ほかの変換', before: '変換の前', after: '変換の後' }
    : { here: 'You can use it right on this page.', how: 'How to use', price: 'Price', ext: 'Use it as a browser extension', install: 'Add to your browser', soon: 'Not yet published in the store.', perms: 'Permissions the extension uses', privacy: 'Privacy', seller: 'Seller', contact: 'Contact', legal: 'Legal notice', dev: 'Development build. Seller information is added before release.', example: 'Example', other: 'Other conversions', before: 'Before', after: 'After' };
  const preset = variant && sources.meta.variantParam ? ` data-preset="${esc(`${sources.meta.variantParam}=${variant.id}`)}"` : '';
  const variants = sources.variants ?? [];
  const body = [
    `<h1>${esc(heading)}</h1>`,
    `<p>${esc(variant ? (lang === 'ja' ? `「${variant.label.ja}」を、このページでそのまま行えます。文字は端末の外へ出ません。` : `Do “${variant.label.en}” right on this page. Your text stays on your device.`) : listing.summary[lang])}</p>`,
    variant ? `<h2>${L.example}</h2><div class="example"><p><strong>${L.before}:</strong> ${esc(variant.sample)}</p><p><strong>${L.after}:</strong> ${esc(variant.result)}</p></div>` : '',
    web ? `<p class="note">${L.here}</p><div class="box"><main class="app" id="app"></main></div>` : '',
    `<h2>${L.how}</h2><ol>${NOAH_TOOL_COPY[tool.id].steps[lang].map((step) => `<li>${esc(step)}</li>`).join('')}</ol>`,
    `<h2>${L.price}</h2><p>${priceLines(input, free, lang).map(esc).join(' ')}</p>`,
    `<h2>${L.ext}</h2>`,
    https(input.storeUrl) ? `<p><a class="cta" href="${esc(input.storeUrl as string)}" rel="noopener">${L.install}</a></p>` : `<p class="note">${L.soon}</p>`,
    `<h2>${L.perms}</h2><ul>${listing.permissions.map((item) => `<li><code>${esc(item.permission)}</code>: ${esc(item.reason[lang])}</li>`).join('')}</ul>`,
    `<h2>${L.privacy}</h2><p>${esc(listing.privacy[lang])}</p>`,
    variants.length ? `<h2>${L.other}</h2><ul>${variants.filter((other) => other.id !== variant?.id).map((other) => `<li><a href="${up}${lang === 'en' ? 'en/' : ''}t/${esc(other.id)}/">${esc(other.label[lang])}</a></li>`).join('')}</ul>` : '',
    input.seller
      ? `<footer><p>${L.seller}: ${esc(input.seller.name)} / <a href="${esc(input.seller.contactUrl)}">${L.contact}</a> / <a href="${esc(input.seller.legalUrl)}">${L.legal}</a></p></footer>`
      : `<footer><p>${L.dev}</p></footer>`,
  ].filter(Boolean).join('\n');
  return `<!doctype html>
<html lang="${lang}"${preset}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${input.mode === 'dev' ? '<meta name="robots" content="noindex">\n' : ''}<title>${esc(title)}</title>
<meta name="description" content="${esc(variant ? `${variant.label[lang]}。${listing.summary[lang]}` : listing.summary[lang])}">
${web ? `<link rel="stylesheet" href="${up}app/style.css">\n` : ''}<style>${SITE_CSS}</style>
</head>
<body>
<div class="page">
${body}
</div>
${web ? `<script type="module" src="${up}app/app.js"></script>\n` : ''}</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// 組み立て
// ---------------------------------------------------------------------------

const buildJs = (config: Record<string, unknown>) => `/** 作る側が書いた設定（手で直さない）。 */\nexport const BUILD = ${JSON.stringify(config, null, 2)};\n`;

export function eveBuildSmallTool(input: EveToolBuildInput): EveToolBuild {
  const { tool, sources, mode } = input;
  const problems: string[] = [];
  const copy = NOAH_TOOL_COPY[tool.id];
  if (!copy) throw new Error(`「${tool.id}」は、売る時の名前と説明がまだありません（lib/noah-small-tools.ts の NOAH_TOOL_COPY）。`);
  if (!tool.engine || tool.engine !== sources.meta.id) throw new Error(`「${tool.id}」の中身（${tool.engine ?? 'なし'}）と、渡された部品（${sources.meta.id}）が合いません。`);
  if (!/^\d+\.\d+\.\d+$/u.test(input.version)) throw new Error('版は「1.2.3」の形で書きます。');
  const free = input.free ?? NOAH_TOOL_FREE_DEFAULT;
  if (!Number.isSafeInteger(free.freeUses) || free.freeUses < 1 || !Number.isSafeInteger(free.periodMs) || free.periodMs < 0) throw new Error('無料の回数は 1 以上、戻る間隔は 0 以上の整数です。');
  const listing = listingFor(input, free);
  const license = input.license ?? null;
  const config = (web: boolean) => ({
    id: tool.id, mode, name: copy.name, paywall: true, freeUses: free.freeUses, periodMs: free.periodMs,
    priceLabel: input.priceLabel ?? null, license, devTab: mode === 'dev' && !web,
  });
  const code: EveToolFiles = {};
  for (const name of ['app.js', 'gate.js', 'store.js', 'dom.js', 'style.css']) {
    if (typeof sources.shell[name] !== 'string') throw new Error(`共通の枠のファイルがありません（${name}）。`);
    code[name] = sources.shell[name];
  }
  for (const name of sources.meta.files) {
    if (typeof sources.engine[name] !== 'string') throw new Error(`部品のファイルがありません（${name}）。`);
    code[name] = sources.engine[name];
  }

  // 1. 拡張機能
  const permissions = ['storage', ...sources.meta.permissions];
  const manifest: Record<string, unknown> = {
    manifest_version: 3, name: '__MSG_name__', description: '__MSG_description__', default_locale: 'ja', version: input.version,
    action: { default_popup: 'popup.html', default_title: '__MSG_name__' },
    icons: { 16: 'icons/16.png', 48: 'icons/48.png', 128: 'icons/128.png' },
    permissions, minimum_chrome_version: '116',
    // 開発版だけ、手元の試験のページ（127.0.0.1）で確かめられるようにする。売る版には付けない。
    ...(mode === 'dev' ? { host_permissions: ['http://127.0.0.1/*'] } : {}),
  };
  const messages = (lang: Lang) => JSON.stringify({ name: { message: copy.name[lang] }, description: { message: copy.summary[lang] } }, null, 2) + '\n';
  const letters = copy.name.en.split(/\s+/u).map((word) => word[0]).join('').slice(0, 2) || tool.id.slice(0, 2);
  const extension: EveToolFiles = {
    'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
    '_locales/ja/messages.json': messages('ja'), '_locales/en/messages.json': messages('en'),
    'popup.html': sources.shell['popup.html'].replace('{{LANG}}', 'ja').replace('{{TITLE}}', esc(copy.name.ja)),
    ...code, 'build.js': buildJs(config(false)),
    'icons/16.png': eveToolIcon(16, tool.family, letters), 'icons/48.png': eveToolIcon(48, tool.family, letters), 'icons/128.png': eveToolIcon(128, tool.family, letters),
  };

  // 2. 入口のページ（日本語と英語。言葉ごとの入口は、部品が持つ変換の数だけ）
  const site: EveToolFiles = {
    'index.html': sitePage(input, listing, free, 'ja', null, 0),
    'en/index.html': sitePage(input, listing, free, 'en', null, 1),
  };
  if (sources.meta.web) {
    for (const [name, value] of Object.entries(code)) site[`app/${name}`] = value;
    site['app/build.js'] = buildJs(config(true));
    for (const variant of sources.variants ?? []) {
      if (!/^[a-z0-9-]+$/u.test(variant.id)) throw new Error(`入口の名前の形が違います（${variant.id}）。`);
      site[`t/${variant.id}/index.html`] = sitePage(input, listing, free, 'ja', variant, 2);
      site[`en/t/${variant.id}/index.html`] = sitePage(input, listing, free, 'en', variant, 3);
    }
  }

  problems.push(...eveCheckToolBuild({ tool, mode, extension, site, listing, input }));
  return { id: tool.id, extension, site, listing, problems };
}

/** 出来た物を点検する。返すのは、直すべき事の一覧（空なら合格）。 */
export function eveCheckToolBuild(args: { tool: NoahSmallTool; mode: 'dev' | 'release'; extension: EveToolFiles; site: EveToolFiles; listing: EveToolListing; input: EveToolBuildInput }): string[] {
  const { tool, mode, extension, site, listing, input } = args;
  const problems: string[] = [];
  const excluded = noahToolExcludedBy({ ...tool, name: `${listing.name.ja} ${listing.name.en}`, summary: `${listing.summary.ja} ${listing.summary.en}` });
  if (excluded.length) problems.push(`作らない物に当たります（${excluded.join('・')}）。`);
  if (tool.runs !== 'device') problems.push('端末の外へ文字を送る道具は、今の作る側では出しません（プライバシーの文と合わなくなるため）。');
  for (const lang of ['ja', 'en'] as const) {
    if (!listing.name[lang] || chars(listing.name[lang]) > 45) problems.push(`名前（${lang}）が空か、45 文字より長いです。`);
    if (!listing.summary[lang] || chars(listing.summary[lang]) > 132) problems.push(`短い説明（${lang}）が空か、132 文字より長いです（${chars(listing.summary[lang])}）。`);
    if (!listing.purpose[lang]) problems.push(`1 つの目的（${lang}）がありません。`);
    if (!/無料|Free/u.test(listing.description[lang]) || !/有料|paid/u.test(listing.description[lang])) problems.push(`説明（${lang}）に、無料の回数と有料の事が書かれていません。`);
    for (const item of listing.permissions) if (!item.reason[lang]) problems.push(`権限「${item.permission}」の理由（${lang}）がありません。`);
  }
  const manifest = JSON.parse(String(extension['manifest.json'])) as { permissions?: string[]; host_permissions?: string[]; content_scripts?: unknown; background?: unknown };
  const allowed = new Set(['storage', 'activeTab', 'scripting']);
  for (const permission of manifest.permissions ?? []) if (!allowed.has(permission)) problems.push(`付けない権限が入っています（${permission}）。`);
  if (mode === 'release' && manifest.host_permissions?.length) problems.push('売る版に、サイトを読む権限（host_permissions）が入っています。');
  if (mode === 'dev' && (manifest.host_permissions ?? []).some((host) => host !== 'http://127.0.0.1/*')) problems.push('開発版のサイトを読む権限は、手元の試験のページだけです。');
  for (const [name, value] of Object.entries({ ...extension, ...Object.fromEntries(Object.entries(site).map(([path, body]) => [`site/${path}`, body])) })) {
    if (typeof value !== 'string' || name.endsWith('build.js')) continue;
    if (/\beval\s*\(|new\s+Function\s*\(/u.test(value)) problems.push(`${name}: 文字をコードとして動かす書き方があります。`);
    if (/<script[^>]+src=["']?https?:/iu.test(value) || /\bimport\s*\(?\s*["']https?:/u.test(value) || /\bfrom\s+["']https?:/u.test(value)) problems.push(`${name}: 外のコードを読んでいます。`);
  }
  if (mode === 'release') {
    if (!input.license || !https(input.license.checkoutUrl) || !https(input.license.verifyUrl)) problems.push('売る版には、決済の行き先と、鍵の確かめ先（どちらも https）が要ります。');
    if (!input.priceLabel?.ja || !input.priceLabel?.en) problems.push('売る版には、値段の表示（日本語と英語）が要ります。');
    if (!input.seller || !input.seller.name || !https(input.seller.contactUrl) || !https(input.seller.legalUrl)) problems.push('売る版の入口のページには、販売者の名前・問い合わせ先・特定商取引法の表示の URL が要ります。');
    if (/"devTab": true/u.test(String(extension['build.js']))) problems.push('売る版に、試験用の切り替えが残っています。');
  }
  return problems;
}
