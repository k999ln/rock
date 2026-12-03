// 戻る操作と画面の移り方（docs/noah/spec-128-back-and-feel.md）。
// 画面の中身だけを切り替える所にも履歴の1段を持たせ、戻ると1つ前の画面へ戻るようにする。
// 通信も保存もしない式だけを置く（画面の試験の台から本物のまま使う）。

/** Eveの会話を表すURLの名前。 */
export const EVE_CHAT_PARAM = 'eveChat';

/** 端末の会話ID（crypto.randomUUID の形）だけを受け付ける。ほかの文字列は無かった事にする。 */
export function eveChatFromSearch(search: string): string | null {
  const value = new URLSearchParams(search).get(EVE_CHAT_PARAM);
  return value && /^[A-Za-z0-9-]{8,64}$/.test(value) ? value : null;
}

/** 今のURLの道・ほかの条件・#を保ったまま、会話IDだけを入れ替えたURL（同じページの中の移動）。 */
export function eveChatHref(href: string, chatId: string): string {
  const url = new URL(href, 'https://avoado.si');
  url.searchParams.set(EVE_CHAT_PARAM, chatId);
  return url.pathname + url.search + url.hash;
}

/** URLが指す会話へ切り替えるか。URLに会話が無い時と、もう開いている時は切り替えない。 */
export function eveChatToOpen(urlChat: string | null, openChat: string | null): string | null {
  return urlChat && urlChat !== openChat ? urlChat : null;
}

type HistoryLike = { pushState(data: unknown, unused: string, url?: string | URL | null): void; replaceState(data: unknown, unused: string, url?: string | URL | null): void };

/** 履歴を1段積む（ルーターの印は vinext が保つ。中身の状態は持たない）。 */
export function noahPushUrl(url: string, history: HistoryLike = window.history) {
  history.pushState(null, '', url);
}

/** 今の段のURLだけを書き換える（積まない）。 */
export function noahReplaceUrl(url: string, history: HistoryLike = window.history) {
  history.replaceState(null, '', url);
}

type NavigationLike = { canGoBack?: boolean; currentEntry?: { index: number } | null; entries?: () => readonly { url: string | null }[] };
type BackWindow = { navigation?: NavigationLike; history: { state: unknown }; location?: { origin: string } };

/**
 * Noahの中に戻る先があるか。Navigation API があれば、同じサイトの前の段だけを数える canGoBack を使う
 * （Chrome 102・Safari 26.2 から）。新しいタブの空のページ（about:blank）も同じサイトに数えられるため、
 * 前の段のURLがNoahと同じ origin のページかまで確かめる。無ければ、vinext が段ごとに付ける番号が 0 より大きいかで判断する。
 */
export function noahCanGoBack(win: BackWindow): boolean {
  const navigation = win.navigation;
  if (typeof navigation?.canGoBack === 'boolean') {
    if (!navigation.canGoBack) return false;
    const entries = navigation.entries?.(), index = navigation.currentEntry?.index;
    if (!entries || typeof index !== 'number' || !win.location) return true;
    const previous = entries[index - 1]?.url;
    return typeof previous === 'string' && previous.startsWith(win.location.origin + '/');
  }
  const state = win.history.state as { __vinext_historyIndex?: unknown } | null;
  return typeof state?.__vinext_historyIndex === 'number' && state.__vinext_historyIndex > 0;
}

/** iPhoneのホーム画面に追加した形か（その形だけ、OSが戻るスワイプを出さない）。 */
export function noahNeedsOwnBackSwipe(navigator: { standalone?: unknown; userAgent?: string; maxTouchPoints?: number }): boolean {
  return navigator.standalone === true;
}

/** 戻るスワイプの決まり（spec-128 の 5 章の 5）。 */
export const EDGE_SWIPE = Object.freeze({ edge: 24, distance: 80, velocity: 0.5, lock: 10 });

/** 指を置いた所が、戻るスワイプを始めてよい所か。 */
export function edgeSwipeCanStart(input: { x: number; canGoBack: boolean; editing: boolean; ignored: boolean; touches: number }): boolean {
  return input.touches === 1 && input.x <= EDGE_SWIPE.edge && input.canGoBack && !input.editing && !input.ignored;
}

/** 動き始めの向き。横なら戻るスワイプ、縦ならスクロールとして手を引く。決まるまでは待つ。 */
export function edgeSwipeAxis(dx: number, dy: number): 'wait' | 'back' | 'scroll' {
  if (Math.abs(dx) < EDGE_SWIPE.lock && Math.abs(dy) < EDGE_SWIPE.lock) return 'wait';
  return dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.5 ? 'back' : 'scroll';
}

/** 指を離した時に戻るか。80px 以上動かしたか、速く払った（0.5px/ms 以上で 24px 以上）時に戻る。 */
export function edgeSwipeCommits(dx: number, elapsedMs: number): boolean {
  if (dx >= EDGE_SWIPE.distance) return true;
  return dx >= EDGE_SWIPE.edge && elapsedMs > 0 && dx / elapsedMs >= EDGE_SWIPE.velocity;
}

/** 文字を入れている所か（入力中は戻るスワイプを始めない）。 */
export function noahIsEditing(element: { tagName?: string; isContentEditable?: boolean } | null | undefined): boolean {
  if (!element) return false;
  const tag = (element.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable === true;
}

/** 新しい画面へ移った時だけ中身を出す動きを付ける。戻る・進む、動きを減らす設定、同じ画面の中では付けない。 */
export function noahShouldAnimateEnter(input: { previousPath: string | null; path: string; traversing: boolean; reducedMotion: boolean }): boolean {
  return input.previousPath !== null && input.previousPath !== input.path && !input.traversing && !input.reducedMotion;
}

/** 新しい画面へ移った時の動き（160ms。transform と opacity だけ）。 */
export const NOAH_ENTER_KEYFRAMES: Keyframe[] = [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }];
export const NOAH_ENTER_TIMING: KeyframeAnimationOptions = { duration: 160, easing: 'cubic-bezier(0.2, 0, 0, 1)' };

/** ロゴを押した時、もう一覧の先頭の画面にいるなら、移らずに先頭へ戻す。 */
export function noahBrandScrollsToTop(input: { path: string; base: string; search: string }): boolean {
  return input.path === input.base && [...new URLSearchParams(input.search).keys()].length === 0;
}

// PCのキーボードの近道（spec-128 の 5 章の 7。Spotify・Linear と同じ形）。

/** 近道で行く先。共通メニューにある行き先だけを指す（メニューのリンクを押して移る）。 */
export function noahShortcutDestinations(base: string): Record<'h' | 'e' | 'a' | 's', string[]> {
  return { h: [base], e: ['/noah/engineering'], a: [`${base}/activity`], s: [`${base}/saved?tab=results`, `${base}/saved`] };
}

export type NoahShortcut = { kind: 'search' } | { kind: 'help' } | { kind: 'go'; hrefs: string[] };

/** 近道の一覧に出す順と、押すキー。文言は近道の一覧の画面で訳す。 */
/** sequence が true のキーは続けて押す。false のキーは、どれか1つを押す。 */
export const NOAH_SHORTCUT_LIST: readonly { keys: readonly string[]; sequence: boolean; label: string }[] = [
  { keys: ['⌘K', 'Ctrl+K'], sequence: false, label: 'Agentを探す' },
  { keys: ['/'], sequence: false, label: 'Agentを探す' },
  { keys: ['g', 'h'], sequence: true, label: 'ホームへ' },
  { keys: ['g', 'e'], sequence: true, label: 'Agentエンジニアリングへ' },
  { keys: ['g', 'a'], sequence: true, label: '実行中へ' },
  { keys: ['g', 's'], sequence: true, label: '保存した成果へ' },
  { keys: ['?'], sequence: false, label: 'キーボードの近道' },
  { keys: ['Esc'], sequence: false, label: '開いている枠を閉じる' },
];

/** 「g」を押してから次のキーを待つ時間。 */
export const NOAH_SHORTCUT_SEQUENCE_MS = 1500;

/**
 * 押されたキーから近道を決める。Cmd/Ctrl+K だけは文字を入れている途中でも効く（Spotify・Linear と同じ）。
 * それ以外は、入力中・修飾キーつき・日本語の変換中は何もしない。pending は「g」を押した後の待ちの状態。
 */
export function noahShortcutFor(input: { key: string; meta: boolean; ctrl: boolean; alt: boolean; editing: boolean; composing: boolean; pending: 'g' | null; base: string }): { action: NoahShortcut | null; pending: 'g' | null } {
  if (input.composing) return { action: null, pending: null };
  if ((input.meta || input.ctrl) && !input.alt && input.key.toLowerCase() === 'k') return { action: { kind: 'search' }, pending: null };
  if (input.editing || input.meta || input.ctrl || input.alt) return { action: null, pending: null };
  if (input.pending === 'g') {
    const key = input.key.toLowerCase();
    const destinations = noahShortcutDestinations(input.base);
    return { action: key === 'h' || key === 'e' || key === 'a' || key === 's' ? { kind: 'go', hrefs: destinations[key] } : null, pending: null };
  }
  if (input.key === '/') return { action: { kind: 'search' }, pending: null };
  if (input.key === '?') return { action: { kind: 'help' }, pending: null };
  if (input.key === 'g') return { action: null, pending: 'g' };
  return { action: null, pending: null };
}
