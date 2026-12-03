/**
 * 小さな道具（1 つの仕事だけをする拡張機能・Web の道具）を作って売る稼ぎ方。考える側（何を作るかを選ぶ）の決まった式。
 *
 * 本人指示（2026-12-03）:「こういう拡張機能を作っていい感じに販売するAIエージェント…需要を調べて、どういう拡張機能がよくダウンロードされるのか、
 * そして横展開してChrome以外の拡張機能やそれに付随する機能としてこういう一つの仕事しかないツール…を考えてどんどん作るエージェントが欲しい、
 * 考えるエージェントとその他多数のそれを作るエージェントを今作ってNoahに搭載して」。
 *
 * ここにあるのは、決まった式だけ（学習・乱数なし）。配る場所・分類・作らない物・出典付きの事実・道具の一覧の読み込み・点の付け方。
 * 作る側は lib/eve-part-extension.ts、中身は toolkits/small-tools/、稼ぎ方の設計図は lib/noah-business.ts（型「tool」）。
 * 仕様: docs/services/eve-small-tools.md
 */

import { NOAH_SMALL_TOOL_ROWS } from './noah-small-tools-catalog.ts';

// ---------------------------------------------------------------------------
// 配る場所
// ---------------------------------------------------------------------------

/** target: 作る側が出す形。buildable: その形を、今の作る側が実際のブラウザで確かめて作れるか。 */
export type NoahToolStore = {
  id: string; letter: string; label: string; account: string;
  target: 'chromium' | 'firefox' | 'web' | 'vscode' | 'figma' | 'workspace' | 'wordpress' | 'shopify';
  buildable: boolean;
};
export const NOAH_TOOL_STORES: readonly NoahToolStore[] = [
  { id: 'chrome-web-store', letter: 'c', label: 'Chrome ウェブストア', account: 'chrome-web-store', target: 'chromium', buildable: true },
  { id: 'edge-addons', letter: 'e', label: 'Microsoft Edge アドオン', account: 'edge-addons', target: 'chromium', buildable: true },
  { id: 'firefox-amo', letter: 'f', label: 'Firefox Add-ons', account: 'firefox-amo', target: 'firefox', buildable: false },
  { id: 'own-site', letter: 'w', label: '自分のサイト（Web の道具）', account: 'hosting', target: 'web', buildable: true },
  { id: 'vscode-marketplace', letter: 'v', label: 'VS Code Marketplace', account: 'vscode-marketplace', target: 'vscode', buildable: false },
  { id: 'figma-community', letter: 'g', label: 'Figma Community', account: 'figma-community', target: 'figma', buildable: false },
  { id: 'workspace-marketplace', letter: 'k', label: 'Google Workspace Marketplace', account: 'workspace-marketplace', target: 'workspace', buildable: false },
  { id: 'wordpress-plugins', letter: 'p', label: 'WordPress のプラグイン', account: 'wordpress-plugins', target: 'wordpress', buildable: false },
  { id: 'shopify-app-store', letter: 'h', label: 'Shopify App Store', account: 'shopify-partners', target: 'shopify', buildable: false },
];
const STORE_BY_LETTER = new Map(NOAH_TOOL_STORES.map((store) => [store.letter, store]));

// ---------------------------------------------------------------------------
// 分類
// ---------------------------------------------------------------------------

export const NOAH_TOOL_FAMILIES = [
  ['image', '画像'], ['capture', '画面の写真・録画'], ['pdf', 'PDF'], ['text', '文字'], ['copy', '写す・書き出す'], ['tabs', 'タブ'],
  ['focus', '集中・時間'], ['reading', '読みやすさ'], ['language', '翻訳・辞書'], ['writing', '書く手伝い'], ['forms', '入力の手伝い'], ['shopping', '買い物'],
  ['seo', 'サイトの点検'], ['dev', '開発の道具'], ['design', 'デザインの道具'], ['data', '表・データ'], ['media', '動画・音声の再生'], ['study', '勉強・数式'],
  ['access', '見やすさ・聞きやすさ'], ['privacy', 'プライバシー'], ['mail', 'メール'], ['meeting', '会議・予定'], ['social', 'SNS の見た目'], ['seller', '出品の手伝い'],
  ['money', 'お金の計算'], ['japanese', '日本語の道具'], ['ai', 'AI チャットの手伝い'], ['sheets', '表計算の追加機能'], ['editor', 'エディタの拡張'], ['shop', '店とブログの追加機能'],
] as const;
export type NoahToolFamily = typeof NOAH_TOOL_FAMILIES[number][0];
const FAMILY_LABEL = new Map<string, string>(NOAH_TOOL_FAMILIES);

// ---------------------------------------------------------------------------
// 作らない物・守る決まり（出典付き。quote は出典の文をそのまま写した物）
// ---------------------------------------------------------------------------

/** words: 名前・説明・検索の言葉に入っていたら、その道具を止める語（小文字で照合）。空の物は、作り方の決まり（語では止めない）。 */
export const NOAH_TOOL_EXCLUDED = [
  {
    id: 'media-download', label: '動画・音声・有料の物を保存する道具（YouTube のダウンローダーなど）',
    reason: 'ストアは、許可の無い保存を助ける道具を載せない。2026-03-12 の却下の通知も、YouTube を名指ししてこの理由を挙げた。',
    quote: 'Do not encourage, facilitate, or enable the unauthorized access, download, or streaming of copyrighted content or media.',
    source: 'https://developer.chrome.com/docs/webstore/program-policies/policies',
    words: ['downloader', 'download video', 'download mp3', 'video download', 'youtube to mp3', 'ダウンローダー', '動画を保存', '動画保存', '音声を保存', '動画をダウンロード'],
  },
  {
    id: 'duplicate-flood', label: '同じ中身の道具を、名前だけ変えて何本も出す',
    reason: '同じ開発者の重複した道具は消され、決まりを避けるとアカウントが止まる。言葉ごとの違いは、道具を増やさず、入口のページで受ける。',
    quote: 'submit multiple extensions that provide duplicate experiences or functionality on the Chrome Web Store.',
    source: 'https://developer.chrome.com/docs/webstore/program-policies/policies',
    words: [],
  },
  {
    id: 'many-purposes', label: '関係の無い機能を 1 つの道具に詰める',
    reason: '道具の目的は 1 つ。機能を足す時は、同じ目的の中だけにする。',
    quote: 'An extension must have a single purpose that is narrow and easy to understand.',
    source: 'https://developer.chrome.com/docs/webstore/program-policies/policies',
    words: [],
  },
  {
    id: 'keyword-stuffing', label: '説明に、関係の無い言葉や同じ言葉を並べる',
    reason: 'ストアの説明は、その道具がする事だけを書く。',
    quote: 'Keyword Spam is the practice of including irrelevant or excessive keywords in an extensions description',
    source: 'https://developer.chrome.com/docs/webstore/program-policies/policies',
    words: [],
  },
  {
    id: 'hidden-price', label: '有料である事を、入れる前の説明に書かない',
    reason: '無料の回数と、そのあとの値段を、ストアの説明と入口のページに書く。',
    quote: 'you must make that clear in the description that the user sees when choosing whether to install it.',
    source: 'https://developer.chrome.com/docs/webstore/program-policies/policies',
    words: [],
  },
  {
    id: 'thin-pages', label: '中身の無い入口のページを大量に作る',
    reason: '入口のページは、その言葉の仕事がそのページで終わる物だけを作る。道具へ送るだけのページは作らない。',
    quote: 'Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings',
    source: 'https://developers.google.com/search/docs/essentials/spam-policies',
    words: [],
  },
  {
    id: 'wall-bypass', label: 'ログイン・課金・試用の壁を外す道具',
    reason: 'Noah は、利用規約やライセンスをすり抜ける道具を紹介も製造もしない（lib/noah-collection.ts の NOAH_COLLECTION_CIRCUMVENTION と同じ決まり）。',
    quote: '', source: '',
    words: ['paywall bypass', 'bypass paywall', 'remove paywall', 'crack', 'keygen', 'trial reset', 'unlock premium', '課金を外す', '有料記事を読む', '無料で見る方法'],
  },
  {
    id: 'site-automation', label: '他人のサービスの中で、本人の代わりに自動で押す・集める道具（自動いいね・自動フォロー・自動購入・会員の情報の一括取得）',
    reason: '多くのサービスの規約が自動操作を禁じ、利用者のアカウントが止まる。Noah の推し活の決まり（NOAH_OSHI_EXCLUDED）と同じ考え方。',
    quote: '', source: '',
    words: ['auto like', 'auto follow', 'auto buy', 'autobuy', 'sniper', 'follower scraper', '自動いいね', '自動フォロー', '自動購入', '買い占め'],
  },
] as const;

/** 情報商材（note など）で守る事。出典は note のコミュニティガイドライン。 */
export const NOAH_INFO_PRODUCT_RULES = [
  { id: 'no-sure-profit', label: '「必ずもうかる」のような言い方をしない', quote: '「必ずもうかる」等、ユーザーに著しい誤解を招く表現を用いたもの。', source: 'https://www.help-note.com/hc/ja/articles/4409925863193' },
  { id: 'no-harmful-scheme', label: '買った人が損をする仕組みの商材を作らない', quote: 'マルチ商法等、当社がユーザーに不利益をもたらすと判断する情報商材。', source: 'https://www.help-note.com/hc/ja/articles/4409925863193' },
  { id: 'no-copy', label: '他人の文をそのまま使わない', quote: '盗作、剽窃など、他者の著作権等を侵害しているもの。', source: 'https://www.help-note.com/hc/ja/articles/4409925863193' },
] as const;

// ---------------------------------------------------------------------------
// 出典付きの事実（需要と売り方）
// ---------------------------------------------------------------------------

/** 小さな有料の道具で、作った本人が売上を公表した例。年が古い物が多いので、「この仕事にお金を払う人がいた」事の裏付けにだけ使う。family が other の例は、一覧のどの分類にも当たらない（点には数えない）。 */
export const NOAH_TOOL_EVIDENCE = [
  { family: 'capture', name: 'GoFullPage', job: 'ページ全体を 1 枚に撮る', claim: '月 1 万ドル（2021 年の掲載）。有料版は月 1 ドル', source: 'https://extensionpay.com/articles/browser-extensions-make-money' },
  { family: 'reading', name: 'Night Eye', job: 'どのページも暗い色にする', claim: '月 3,100 ドル（開発者の公表）', source: 'https://extensionpay.com/articles/browser-extensions-make-money' },
  { family: 'dev', name: 'CSS Scan', job: 'ページの部品の CSS を見る', claim: '総額 10 万ドル以上（2020 年 8 月。買い切り 69 ドル）', source: 'https://extensionpay.com/articles/browser-extensions-make-money' },
  { family: 'other', name: 'Weather Extension', job: 'ブラウザに天気を出す', claim: '月 2,500 ドル（開発者のインタビュー。有料版 9.99 ドル）', source: 'https://extensionpay.com/articles/browser-extensions-make-money' },
  { family: 'mail', name: 'GMass', job: 'Gmail の中から一斉にメールを送る', claim: '月 13 万ドル（2019 年。月 8〜20 ドル）', source: 'https://extensionpay.com/articles/browser-extensions-make-money' },
] as const;

/** 選ぶ時に忘れてはいけない、全体の数字。 */
export const NOAH_TOOL_BASE_RATES = [
  { id: 'most-are-small', text: 'Chrome の拡張機能 111,933 本のうち、約 85% は利用者が 1,000 人未満（2024 年の調査）', source: 'https://www.debugbear.com/blog/chrome-extension-statistics' },
  { id: 'conversion', text: '無料から有料へ移る人は、全体の 2〜4%（有料の拡張機能 7 本を持つ個人の公表）', source: 'https://dev.to/ktg0215/monetizing-chrome-extensions-with-freemium-real-numbers-from-7-paid-extensions-5cj' },
  { id: 'paywall-moment', text: '有料の案内は、無料の上限に届いたその時に出すと効きやすい（同じ個人の公表）', source: 'https://dev.to/ktg0215/monetizing-chrome-extensions-with-freemium-real-numbers-from-7-paid-extensions-5cj' },
  { id: 'store-payments-ended', text: 'Chrome ウェブストアの決済は 2021-02-01 に終わった。課金は、自分で用意した決済で受ける', source: 'https://developer.chrome.com/webstore/cws-payments-deprecation' },
] as const;

/** 拡張機能を作る既存の AI（2026-12-03 に調べた物）。どれも、ストアへの提出と決済までを自動でやるとは書いていない。 */
export const NOAH_TOOL_BUILDERS_SEEN = [
  { name: 'Emergent', does: '言葉の指示から、拡張機能の構成一式を作る', price: '月 20 ドルから（無料枠あり）', source: 'https://emergent.sh/learn/best-ai-chrome-extension-builders' },
  { name: 'Kromio', does: '決まりを画面で組んで、ブラウザの自動化や画面の変更をする拡張機能を作る。ストアへの公開を手伝う', price: '月 12 ドルから（無料枠あり）', source: 'https://emergent.sh/learn/best-ai-chrome-extension-builders' },
  { name: 'Manus', does: '指示から、ページを読む・まとめる道具を作る', price: '月 20 ドルから', source: 'https://emergent.sh/learn/best-ai-chrome-extension-builders' },
  { name: 'MindStudio', does: 'AI エージェントを作る基盤。拡張機能は動かす場所の 1 つ', price: '月 20 ドルから', source: 'https://emergent.sh/learn/best-ai-chrome-extension-builders' },
  { name: 'ai-extension-builder', does: '指示から拡張機能を作る、GitHub に公開されたコード', price: '確かめていない', source: 'https://github.com/kcrazycoder/ai-extension-builder' },
] as const;

// ---------------------------------------------------------------------------
// 道具の一覧
// ---------------------------------------------------------------------------

export type NoahSmallTool = {
  id: string; family: NoahToolFamily; familyLabel: string;
  /** 今すぐ作れる中身（toolkits/small-tools/engines/）の名前。null は、まだ中身が無い。 */
  engine: string | null;
  /** 端末の中だけで動く（月の費用 0）か、サーバーや AI の費用が要るか。 */
  runs: 'device' | 'server';
  stores: string[]; keyword: string; label: string; job: string;
};

let cached: readonly NoahSmallTool[] | null = null;

/** 一覧を読む（同じ順・同じ中身）。書き方の誤りは、ここで止める。 */
export function noahSmallTools(): readonly NoahSmallTool[] {
  if (cached) return cached;
  const seen = new Set<string>(), jobs = new Set<string>();
  const out: NoahSmallTool[] = [];
  for (const line of NOAH_SMALL_TOOL_ROWS.split('\n')) {
    if (!line.trim()) continue;
    const cells = line.split('|');
    if (cells.length !== 8) throw new Error(`道具の一覧の列の数が違います: ${line}`);
    const [id, family, engine, runs, letters, keyword, label, job] = cells.map((cell) => cell.trim());
    if (!/^[a-z][a-z0-9-]{2,40}$/u.test(id) || seen.has(id)) throw new Error(`道具の名前が重なるか、形が違います: ${id}`);
    const familyLabel = FAMILY_LABEL.get(family);
    if (!familyLabel) throw new Error(`${id}: 知らない分類です（${family}）。`);
    if (runs !== 'd' && runs !== 's') throw new Error(`${id}: 動く場所は d か s です。`);
    const stores = letters.split('').map((letter) => {
      const store = STORE_BY_LETTER.get(letter);
      if (!store) throw new Error(`${id}: 知らない配る場所です（${letter}）。`);
      return store.id;
    });
    if (!stores.length || new Set(stores).size !== stores.length) throw new Error(`${id}: 配る場所が空か、重なっています。`);
    if (!keyword || !label || !job) throw new Error(`${id}: 検索の言葉・呼び名・仕事のどれかが空です。`);
    if (jobs.has(job)) throw new Error(`${id}: 同じ仕事の道具がもうあります（${job}）。`);
    seen.add(id);
    jobs.add(job);
    out.push({ id, family: family as NoahToolFamily, familyLabel, engine: engine === '-' ? null : engine, runs: runs === 'd' ? 'device' : 'server', stores, keyword, label, job });
  }
  cached = Object.freeze(out);
  return cached;
}

/** 道具の言葉が、作らない物に当たるか。当たった決まりの id を返す（当たらなければ空）。 */
export function noahToolExcludedBy(text: { label: string; job: string; keyword: string; name?: string; summary?: string }): string[] {
  const haystack = [text.label, text.job, text.keyword, text.name ?? '', text.summary ?? ''].join('\n').toLowerCase();
  return NOAH_TOOL_EXCLUDED.filter((rule) => rule.words.some((word) => haystack.includes(word))).map((rule) => rule.id);
}

// ---------------------------------------------------------------------------
// 考える（何から作るかを選ぶ）
// ---------------------------------------------------------------------------

/**
 * 測った需要。monthlySearches は、出どころ（source）のある数だけを入れる。推測の数は入れない。
 * 測り方の例: 広告の管理画面のキーワードの道具、公開した後の検索の管理画面、ストアの同じ仕事の道具の利用者の数。
 */
export type NoahToolSignal = { toolId: string; monthlySearches?: number; storeUsers?: number; source: string; checkedAt: number };

export type NoahToolPlan = NoahSmallTool & {
  score: number;
  /** 点の内訳（画面と記録に、そのまま出す）。 */
  reasons: { rule: string; points: number }[];
  buildableNow: boolean;
  /** 今の作る側で出せる配る場所。 */
  readyStores: string[];
  excludedBy: string[];
};

export const NOAH_TOOL_POINTS = { engine: 40, device: 20, webEntry: 10, evidence: 10, server: -15, demandPerDecade: 10, demandMax: 50 } as const;

/**
 * 並び（学習・乱数なし）。上ほど「今ある中身で作れ、費用がかからず、需要の裏付けがある」物。
 * 点 = 40（中身がもうある）+ 20（端末の中だけで動く）+ 10（Web の道具にもなり、検索の入口を作れる）+ 10（同じ分類に、売上を公表した有料の道具がある）
 *    − 15（サーバーや AI の費用が要る）+ 需要（測った月の検索数か、ストアの同じ仕事の利用者の数がある時だけ。10 × log10(数)、上限 50）。
 * 需要の数が無い道具は、需要の点が 0 のまま並ぶ（数を作らない）。作らない物に当たった道具は、点に関係なく外す。
 */
export function eveThinkTools(input: { engines: readonly string[]; signals?: readonly NoahToolSignal[]; tools?: readonly NoahSmallTool[] } = { engines: [] }): NoahToolPlan[] {
  const engines = new Set(input.engines);
  const signals = new Map<string, NoahToolSignal>();
  for (const signal of input.signals ?? []) {
    if (!signal.source.startsWith('https://') || !Number.isSafeInteger(signal.checkedAt)) throw new Error(`${signal.toolId}: 需要の数には、出どころと確かめた日が要ります。`);
    signals.set(signal.toolId, signal);
  }
  const evidenceFamilies = new Set<string>(NOAH_TOOL_EVIDENCE.map((item) => item.family));
  const buildableTargets = new Set(NOAH_TOOL_STORES.filter((store) => store.buildable).map((store) => store.id));
  const plans = (input.tools ?? noahSmallTools()).map((tool): NoahToolPlan => {
    const reasons: NoahToolPlan['reasons'] = [];
    const add = (rule: string, points: number) => { if (points) reasons.push({ rule, points }); };
    const hasEngine = !!tool.engine && engines.has(tool.engine);
    add('中身がもうある', hasEngine ? NOAH_TOOL_POINTS.engine : 0);
    add('端末の中だけで動く', tool.runs === 'device' ? NOAH_TOOL_POINTS.device : 0);
    add('サーバーや AI の費用が要る', tool.runs === 'server' ? NOAH_TOOL_POINTS.server : 0);
    add('Web の道具にもなる', tool.stores.includes('own-site') ? NOAH_TOOL_POINTS.webEntry : 0);
    add('同じ分類に、売上を公表した有料の道具がある', evidenceFamilies.has(tool.family) ? NOAH_TOOL_POINTS.evidence : 0);
    const signal = signals.get(tool.id);
    const measured = Math.max(signal?.monthlySearches ?? 0, signal?.storeUsers ?? 0);
    if (measured > 0) add('測った需要', Math.min(NOAH_TOOL_POINTS.demandMax, Math.round(NOAH_TOOL_POINTS.demandPerDecade * Math.log10(measured) * 100) / 100));
    const excludedBy = noahToolExcludedBy(tool);
    const readyStores = hasEngine ? tool.stores.filter((store) => buildableTargets.has(store)) : [];
    const score = Math.round(reasons.reduce((sum, reason) => sum + reason.points, 0) * 100) / 100;
    return { ...tool, score, reasons, buildableNow: hasEngine && readyStores.length > 0 && !excludedBy.length, readyStores, excludedBy };
  });
  return plans.filter((plan) => !plan.excludedBy.length).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** Eve が作る物の一覧: まだ中身が無い道具を、点の高い順に。 */
export function noahToolBacklog(plans: readonly NoahToolPlan[], limit = 20): NoahToolPlan[] {
  return plans.filter((plan) => !plan.buildableNow).slice(0, limit);
}

/** 数（報告用）。 */
export function noahToolCounts(plans: readonly NoahToolPlan[]) {
  const byFamily = new Map<string, number>();
  for (const plan of plans) byFamily.set(plan.familyLabel, (byFamily.get(plan.familyLabel) ?? 0) + 1);
  return {
    tools: plans.length,
    buildableNow: plans.filter((plan) => plan.buildableNow).length,
    deviceOnly: plans.filter((plan) => plan.runs === 'device').length,
    needServer: plans.filter((plan) => plan.runs === 'server').length,
    families: [...byFamily].map(([label, count]) => ({ label, count })),
  };
}

// ---------------------------------------------------------------------------
// 売る時の文と、値段の線（作る側が使う）
// ---------------------------------------------------------------------------

/**
 * 売る時の名前と説明（日本語と英語）。作る側は、ここに文がある道具だけを作る。
 * summary はストアの短い説明（132 文字まで）。purpose は「この道具の 1 つの目的」（ストアの申請の欄に、そのまま書く）。
 */
export type NoahToolCopy = { name: { ja: string; en: string }; summary: { ja: string; en: string }; purpose: { ja: string; en: string }; steps: { ja: string[]; en: string[] } };
export const NOAH_TOOL_COPY: Readonly<Record<string, NoahToolCopy>> = {
  'text-count': {
    name: { ja: '文字数カウント', en: 'Character Counter' },
    summary: { ja: 'ページで選んだ文字や、貼った文字の数を、その場で数えます。空白あり・なし、行数、バイト数も出ます。', en: 'Count the characters in text you select on a page or paste in. Shows counts with and without spaces, lines and bytes.' },
    purpose: { ja: '文字の数を数える。', en: 'Count characters in text.' },
    steps: { ja: ['ページの文字を選びます。', 'アイコンを押して「選んだ文字を数える」を押します。', '文字数・行数・バイト数が出ます。'], en: ['Select text on a page.', 'Click the icon, then “Count the selected text”.', 'The counts appear.'] },
  },
  'text-tools': {
    name: { ja: '文字のまとめて変換', en: 'Text Converter' },
    summary: { ja: '全角と半角、改行の削除、大文字と小文字、URL や Base64、JSON の整形など、文字の変換を 1 か所で行います。', en: 'Convert text in one place: full-width and half-width, line breaks, letter case, URL and Base64 encoding, JSON formatting.' },
    purpose: { ja: '貼った文字を、選んだ決まりで変換する。', en: 'Convert pasted text with a selected rule.' },
    steps: { ja: ['変換の種類を選びます。', '文字を貼って「変換する」を押します。', '結果を写します。'], en: ['Choose a conversion.', 'Paste text and click “Convert”.', 'Copy the result.'] },
  },
  'copy-link': {
    name: { ja: 'リンクを写す', en: 'Copy Page Link' },
    summary: { ja: '開いているページの題と URL を、Markdown・HTML・2 行の文字など、貼る先に合う形で写します。', en: 'Copy the title and URL of the open page as a Markdown link, an HTML link or plain text.' },
    purpose: { ja: '開いているページの題と URL を写す。', en: 'Copy the title and URL of the open page.' },
    steps: { ja: ['写したいページを開きます。', 'アイコンを押して、形を選びます。', '貼りたい所に貼ります。'], en: ['Open the page.', 'Click the icon and choose a format.', 'Paste it where you need it.'] },
  },
  'table-csv': {
    name: { ja: '表を CSV に', en: 'Table to CSV' },
    summary: { ja: '開いているページの表を見つけて、CSV で写す・保存します。表計算のソフトでそのまま開けます。', en: 'Find the tables on the open page and copy or save them as CSV, ready for a spreadsheet.' },
    purpose: { ja: 'ページの表を CSV にする。', en: 'Export tables on a page as CSV.' },
    steps: { ja: ['表のあるページを開きます。', 'アイコンを押して「このページの表を探す」を押します。', '要る表の「CSV を写す」か「CSV を保存」を押します。'], en: ['Open a page with a table.', 'Click the icon, then “Find tables on this page”.', 'Click “Copy CSV” or “Save CSV” for the table you need.'] },
  },
  'page-outline': {
    name: { ja: 'ページの見出しチェック', en: 'Page Outline Checker' },
    summary: { ja: '開いているページの題・説明・見出しの並び・alt の無い画像を 1 枚で出します。Markdown で写せます。', en: 'See the title, description, heading outline and images without alt text of the open page. Copy it as Markdown.' },
    purpose: { ja: '開いているページの題・説明・見出しの並びを調べる。', en: 'Inspect the title, description and heading outline of the open page.' },
    steps: { ja: ['調べたいページを開きます。', 'アイコンを押して「このページを調べる」を押します。', '気づいた点と見出しの並びが出ます。'], en: ['Open the page.', 'Click the icon, then “Check this page”.', 'Notes and the heading outline appear.'] },
  },
  'media-speed': {
    name: { ja: '再生の速さ', en: 'Playback Speed' },
    summary: { ja: '開いているページの動画と音声の再生の速さを、0.1 倍きざみで変えます。保存や取り出しはしません。', en: 'Change the playback speed of video and audio on the open page in 0.1× steps. It does not save or extract media.' },
    purpose: { ja: '開いているページの動画と音声の、再生の速さを変える。', en: 'Change the playback speed of video and audio on the open page.' },
    steps: { ja: ['動画のあるページを開きます。', 'アイコンを押して、速さを選びます。', '「元の速さに戻す」で 1 倍に戻ります。'], en: ['Open a page with a video.', 'Click the icon and choose a speed.', 'Click “Back to normal speed” to return to 1×.'] },
  },
};

/**
 * 無料の線の既定案（候補。値段と回数は本人が決める）。
 * 1 日 5 回まで無料、次の日に戻る。値段は、作る時に渡す（ここには入れない）。
 */
export const NOAH_TOOL_FREE_DEFAULT = { freeUses: 5, periodMs: 86_400_000 } as const;
