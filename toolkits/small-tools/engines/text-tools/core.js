/**
 * 文字の変換（決まった式だけ。文字は端末の外へ出ない）。
 * id は入口のページの名前にも使う。ja / en は画面の呼び名、keyword は検索で使われる言い方。
 */
const utf8ToBase64 = (text) => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const base64ToUtf8 = (text) => {
  const binary = atob(text.replace(/\s+/gu, ''));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};
const lines = (text) => text.split(/\r\n|\r|\n/u);
/** 全角の空白（U+3000）。見分けにくいので、文字の番号で書く。 */
const WIDE_SPACE = String.fromCharCode(0x3000);
const WIDE_SPACE_ALL = new RegExp(WIDE_SPACE, 'gu');
const SPACES = new RegExp(`[ \\t${WIDE_SPACE}]+`, 'gu');

export const TRANSFORMS = {
  'zenkaku-to-hankaku': {
    ja: '全角の英数字と記号を半角にする', en: 'Full-width to half-width', keyword: '全角 半角 変換', sample: 'ＡＢＣ　１２３！',
    run: (text) => text.replace(/[！-～]/gu, (char) => String.fromCharCode(char.charCodeAt(0) - 0xFEE0)).replace(WIDE_SPACE_ALL, ' '),
  },
  'hankaku-to-zenkaku': {
    ja: '半角の英数字と記号を全角にする', en: 'Half-width to full-width', keyword: '半角 全角 変換', sample: 'ABC 123!',
    run: (text) => text.replace(/[!-~]/gu, (char) => String.fromCharCode(char.charCodeAt(0) + 0xFEE0)).replace(/ /gu, WIDE_SPACE),
  },
  'hankaku-kana-to-zenkaku': {
    ja: '半角カタカナを全角にする', en: 'Half-width katakana to full-width', keyword: '半角カナ 全角 変換', sample: 'ｶﾞｲﾄﾞ ﾌﾞｯｸ',
    run: (text) => text.replace(/[｡-ﾟ]+/gu, (part) => part.normalize('NFKC')),
  },
  'remove-line-breaks': {
    ja: '改行を消す', en: 'Remove line breaks', keyword: '改行 削除', sample: 'これは PDF から\n写した文です。\nline one\nline two',
    // 英数字どうしの間の改行は空白にし、それ以外（日本語の途中など）は詰める。
    // 改行の続きは [\r\n]+ と書く。(?:\r\n|\r|\n)+ と書くと、\r\n の読み方が 2 通りになり、空の行が多い文で極端に遅くなる。
    run: (text) => text.replace(/([A-Za-z0-9,.;:!?)])[\r\n]+(?=[A-Za-z0-9(])/gu, '$1 ').replace(/[\r\n]+/gu, ''),
  },
  'trim-spaces': {
    ja: '余分な空白を消す', en: 'Remove extra spaces', keyword: '空白 削除', sample: '  東京都　　新宿区   1-2-3  ',
    run: (text) => lines(text).map((line) => line.replace(SPACES, ' ').trim()).join('\n'),
  },
  uppercase: { ja: '大文字にする', en: 'UPPERCASE', keyword: '大文字 変換', sample: 'hello world', run: (text) => text.toUpperCase() },
  lowercase: { ja: '小文字にする', en: 'lowercase', keyword: '小文字 変換', sample: 'HELLO World', run: (text) => text.toLowerCase() },
  'title-case': {
    ja: '単語の先頭を大文字にする', en: 'Title Case', keyword: 'title case converter', sample: 'the quick brown fox',
    run: (text) => text.toLowerCase().replace(/(^|[^A-Za-zÀ-ɏ'’])([a-zß-ÿ])/gu, (_, before, letter) => before + letter.toUpperCase()),
  },
  'dedupe-lines': {
    ja: '重複した行を消す', en: 'Remove duplicate lines', keyword: '重複行 削除', sample: 'りんご\nみかん\nりんご',
    run: (text) => [...new Set(lines(text))].join('\n'),
  },
  'sort-lines': {
    ja: '行を並べ替える', en: 'Sort lines', keyword: '行 並べ替え', sample: 'みかん\nりんご\nいちご',
    run: (text) => lines(text).sort((a, b) => a.localeCompare(b, 'ja')).join('\n'),
  },
  'url-encode': { ja: 'URL エンコード', en: 'URL encode', keyword: 'URL エンコード', sample: '東京 タワー', run: (text) => encodeURIComponent(text) },
  'url-decode': { ja: 'URL デコード', en: 'URL decode', keyword: 'URL デコード', sample: '%E6%9D%B1%E4%BA%AC+%E3%82%BF%E3%83%AF%E3%83%BC', run: (text) => decodeURIComponent(text.replace(/\+/gu, ' ')) },
  'base64-encode': { ja: 'Base64 エンコード', en: 'Base64 encode', keyword: 'Base64 エンコード', sample: 'こんにちは', run: utf8ToBase64 },
  'base64-decode': { ja: 'Base64 デコード', en: 'Base64 decode', keyword: 'Base64 デコード', sample: '44GT44KT44Gr44Gh44Gv', run: base64ToUtf8 },
  'json-pretty': { ja: 'JSON を整形する', en: 'Format JSON', keyword: 'JSON 整形', sample: '{"name":"Noah","tools":[1,2]}', run: (text) => JSON.stringify(JSON.parse(text), null, 2) },
  'json-minify': { ja: 'JSON を 1 行にする', en: 'Minify JSON', keyword: 'JSON 圧縮', sample: '{\n  "name": "Noah"\n}', run: (text) => JSON.stringify(JSON.parse(text)) },
};

export const TRANSFORM_IDS = Object.keys(TRANSFORMS);
