'use client';
// 画面の移り方（docs/noah/spec-128-back-and-feel.md の 5 章の 3・5・6・7）。
// 最初の描画では何も触らず、画面を移った時と、指を動かした時と、キーを押した時だけ動く。
import { useEffect, useId, useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import {
  NOAH_ENTER_KEYFRAMES, NOAH_ENTER_TIMING, NOAH_SHORTCUT_LIST, NOAH_SHORTCUT_SEQUENCE_MS, edgeSwipeAxis, edgeSwipeCanStart, edgeSwipeCommits,
  noahCanGoBack, noahIsEditing, noahNeedsOwnBackSwipe, noahShortcutFor, noahShouldAnimateEnter,
} from '@/lib/noah-back-navigation';
import { useNoahLocale } from './noah-locale';
import styles from './noah-navigation-feel.module.css';

type Props = {
  /** 今の道（? と # を除く）。 */
  path: string;
  /** 今の ? の中身。 */
  search: string;
  /** 動かす中身の要素。 */
  content: RefObject<HTMLElement | null>;
  /** 一覧のカードの控えを先に出している間は、中身を出す動きを付けない（控えから本物へ、ちらつかせない）。 */
  previewing: boolean;
};

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const shell = () => document.querySelector<HTMLElement>('[data-noah-standalone]');
/** 戻るスワイプで動かした殻を、動きなしで元の位置へ戻す。 */
function resetShell(element = shell()) {
  document.documentElement.style.backgroundColor = ''; document.body.style.backgroundColor = '';
  if (!element) return;
  element.style.transition = 'none'; element.style.transform = ''; element.style.boxShadow = '';
}
/** 殻をずらした時に後ろからのぞく所を、今の画面の色に合わせる（暗い表示で明るい地が見えないように）。 */
function matchBackdrop(element: HTMLElement) {
  // iOSの戻るスワイプと同じく、後ろは今の画面より少し暗くして、動いている画面の端を見せる。
  const color = `color-mix(in srgb, ${getComputedStyle(element).backgroundColor} 86%, #000)`;
  document.documentElement.style.backgroundColor = color; document.body.style.backgroundColor = color;
}

/** 開いているメニューと検索の枠を閉じる（:popover-open が使えない古いブラウザーでは何もしない）。 */
function closeOpenPopovers() {
  try {
    for (const element of document.querySelectorAll<HTMLElement>(':popover-open')) element.hidePopover();
  } catch { /* The selector or the API is missing; the page still navigates. */ }
}

/** 上の帯の検索欄へ入る。スマホ幅で欄が隠れている時は、検索の枠を開いてから入る。 */
function focusSearch() {
  const inputs = [...document.querySelectorAll<HTMLInputElement>('header input[name="q"]')];
  const visible = inputs.find(input => input.getClientRects().length > 0);
  if (visible) { visible.focus(); visible.select(); return; }
  const panel = document.querySelector<HTMLElement>('header search[popover]');
  if (!panel) return;
  try { panel.showPopover(); } catch { /* Already open or unsupported. */ }
  requestAnimationFrame(() => panel.querySelector<HTMLInputElement>('input[name="q"]')?.focus());
}

/** 共通メニューにある行き先のリンクを押して移る（メニューと同じ、読み直さない移り方）。 */
function goTo(hrefs: readonly string[]) {
  for (const href of hrefs) {
    const link = [...document.querySelectorAll<HTMLAnchorElement>('header nav a[href]')].find(item => item.getAttribute('href') === href);
    if (link) { link.click(); return; }
  }
}

export default function NoahNavigationFeel({ path, search, content, previewing }: Props) {
  const { t } = useNoahLocale();
  const previousPath = useRef<string | null>(null), previousPlace = useRef<string | null>(null);
  const traversing = useRef(false), swiping = useRef(false);
  const help = useRef<HTMLDialogElement>(null), titleId = useId();
  const base = path.startsWith('/noah/public') ? '/noah/public' : '/noah';
  const currentBase = useRef(base);
  useEffect(() => { currentBase.current = base; }, [base]);

  // PCのキーボードの近道。Cmd/Ctrl+K と「/」で検索、? で近道の一覧、g→h・e・a・s でメニューの行き先へ。
  useEffect(() => {
    let pending: 'g' | null = null, timer = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const result = noahShortcutFor({
        key: event.key, meta: event.metaKey, ctrl: event.ctrlKey, alt: event.altKey,
        editing: noahIsEditing(event.target as HTMLElement | null), composing: event.isComposing || event.key === 'Process',
        pending, base: currentBase.current,
      });
      window.clearTimeout(timer);
      pending = result.pending;
      if (pending) timer = window.setTimeout(() => { pending = null; }, NOAH_SHORTCUT_SEQUENCE_MS);
      const action = result.action;
      if (!action) return;
      event.preventDefault();
      if (action.kind === 'search') focusSearch();
      else if (action.kind === 'help') { if (help.current && !help.current.open) help.current.showModal(); }
      else goTo(action.hrefs);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  }, []);

  // 戻る・進むで来たかを覚える（ブラウザー自身がスワイプの絵を出すので、二重に動かさない）。
  // 自分の戻るスワイプで画面の外へ出した殻は、戻った先が描けた後（2コマ後）に元へ戻す。同じページの中で戻った時も同じ。
  useEffect(() => {
    const mark = () => {
      traversing.current = true;
      if (swiping.current) requestAnimationFrame(() => requestAnimationFrame(() => { swiping.current = false; resetShell(); }));
    };
    window.addEventListener('popstate', mark);
    return () => window.removeEventListener('popstate', mark);
  }, []);

  // 移った時と戻った時に、開いているメニューと検索の枠を閉じる。
  useEffect(() => {
    const place = path + '?' + search;
    if (previousPlace.current !== null && previousPlace.current !== place) closeOpenPopovers();
    previousPlace.current = place;
  }, [path, search]);

  // 新しい画面へ移った時だけ、中身を短く出す。
  useEffect(() => {
    if (!previewing && noahShouldAnimateEnter({ previousPath: previousPath.current, path, traversing: traversing.current, reducedMotion: reducedMotion() })) {
      content.current?.animate?.(NOAH_ENTER_KEYFRAMES, NOAH_ENTER_TIMING);
    }
    previousPath.current = path; traversing.current = false;
  }, [path, previewing, content]);

  // iPhoneのホーム画面版だけ、左端からの戻るスワイプを作る（OSが出さないため）。
  useEffect(() => {
    if (!noahNeedsOwnBackSwipe(navigator)) return;
    let gesture: { x: number; y: number; at: number; axis: 'wait' | 'back' } | null = null;
    let restore = 0;
    const surface = shell;
    const settle = (element: HTMLElement, transform: string, after?: () => void) => {
      element.style.transition = 'transform 180ms cubic-bezier(0.2, 0, 0, 1)';
      element.style.transform = transform;
      window.setTimeout(() => { after?.(); }, 180);
    };
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0], target = event.target as Element | null;
      if (!touch) return;
      const ignored = Boolean(target?.closest?.('[data-noah-swipe-ignore]'));
      if (!edgeSwipeCanStart({ x: touch.clientX, canGoBack: noahCanGoBack(window as unknown as Parameters<typeof noahCanGoBack>[0]), editing: noahIsEditing(document.activeElement as HTMLElement | null), ignored, touches: event.touches.length })) return;
      gesture = { x: touch.clientX, y: touch.clientY, at: performance.now(), axis: 'wait' };
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!gesture || !touch) return;
      const dx = touch.clientX - gesture.x, dy = touch.clientY - gesture.y;
      if (gesture.axis === 'wait') {
        const axis = edgeSwipeAxis(dx, dy);
        if (axis === 'scroll') { gesture = null; return; }
        if (axis === 'wait') return;
        gesture.axis = 'back';
        const element = surface();
        if (element && !reducedMotion()) matchBackdrop(element);
      }
      event.preventDefault();
      const element = surface();
      if (!element || reducedMotion()) return;
      element.style.transition = 'none';
      element.style.transform = `translateX(${Math.max(0, dx)}px)`;
      element.style.boxShadow = '-12px 0 24px rgb(0 0 0 / 0.14)';
    };
    const onEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0], current = gesture;
      gesture = null;
      if (!current || current.axis !== 'back' || !touch) return;
      const element = surface();
      if (edgeSwipeCommits(touch.clientX - current.x, performance.now() - current.at)) {
        swiping.current = true;
        const leave = () => window.history.back();
        if (element && !reducedMotion()) settle(element, 'translateX(100vw)', leave); else leave();
        // 戻る段の通知が来なかった時（OSに止められた時など）のため、少し後に殻を元へ戻す。
        window.clearTimeout(restore);
        restore = window.setTimeout(() => { if (swiping.current) { swiping.current = false; resetShell(element); } }, 1200);
      } else if (element) {
        settle(element, 'translateX(0)', () => resetShell(element));
      }
    };
    const onCancel = () => {
      const element = surface();
      if (gesture?.axis === 'back' && element) settle(element, 'translateX(0)', () => resetShell(element));
      gesture = null;
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onCancel);
    return () => {
      window.clearTimeout(restore);
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onCancel);
    };
  }, []);

  // 外側を押して閉じるのはブラウザーの closedby="any" に任せる（対応していないブラウザーでは閉じるボタンと Esc）。
  return <dialog ref={help} className={styles.shortcuts} aria-labelledby={titleId} {...{ closedby: 'any' }}>
    <div className={styles.head}>
      <h2 id={titleId}>{t('キーボードの近道')}</h2>
      <button type="button" className={styles.close} aria-label={t('近道の一覧を閉じる')} onClick={() => help.current?.close()}><X size={18} aria-hidden="true" /></button>
    </div>
    <dl className={styles.list}>
      {NOAH_SHORTCUT_LIST.map(({ keys, sequence, label }) => <div key={keys.join(' ') + label} className={styles.row}>
        <dt>{keys.map((key, index) => <span key={key} className={styles.key}>
          {index > 0 && <span className={styles.joiner}>{sequence ? t('続けて押す') : '/'}</span>}
          <kbd>{key}</kbd>
        </span>)}</dt>
        <dd>{t(label)}</dd>
      </div>)}
    </dl>
  </dialog>;
}
