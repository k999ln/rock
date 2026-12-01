'use client';
import { useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type TouchEvent as ReactTouchEvent } from 'react';
import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { noahPinShape, noahPinTopic, type NoahPinTopic } from '@/lib/noah-pins';
import { NoahPinMotion, type NoahCoverView, type NoahPinDiagramView } from './noah-art-motion';
import { isNoahWidePinVideo, type NoahPinVideo } from '@/lib/noah-pin-video';
import pins from './noah-pins.module.css';
import styles from './noah-agent-pin.module.css';
import { NOAH_DETAIL_PREVIEW_KEY, noahDetailPreviewRecord, noahDetailTarget } from '@/lib/noah-detail-preview';
import { NoahDetailNavigation } from './noah-detail-navigation';
import { useNoahLocale } from './noah-locale';

export function NoahAgentPinGrid({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const grid = list.current;
    if (!grid || typeof ResizeObserver === 'undefined') return;
    // Each grid item spans four-pixel rows. Measure its article at natural height,
    // including the independent save buttons, ratings and any expanded actions.
    const resize = (article: Element, height: number) => {
      const item = article.parentElement;
      const span = `span ${Math.max(1, Math.ceil(height / 4))}`;
      if (item && item.style.gridRowEnd !== span) item.style.gridRowEnd = span;
    };
    const pending = new Map<Element, number>();
    let frame = 0;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) pending.set(entry.target, entry.borderBoxSize?.[0]?.blockSize ?? entry.target.getBoundingClientRect().height);
      // Writing grid spans inside the observer can trigger another layout in the
      // same delivery cycle. Coalesce writes into the next frame instead.
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        for (const [article, height] of pending) resize(article, height);
        pending.clear();
      });
    });
    const articles = Array.from(grid.children, item => item.firstElementChild).filter((article): article is Element => article !== null);
    const heights = articles.map(article => article.getBoundingClientRect().height);
    articles.forEach((article, index) => {
      resize(article, heights[index]);
      observer.observe(article, { box: 'border-box' });
    });
    grid.dataset.measured = 'true';
    return () => { observer.disconnect(); cancelAnimationFrame(frame); pending.clear(); };
  }, [children]);
  return <ul className={styles.grid} data-agent-pin-grid={compact ? 'compact' : 'list'} ref={list}>{children}</ul>;
}

type PinFaceProps = {
  id: string; name: string; href?: string; prefetch?: false; topic?: NoahPinTopic; shape?: 0 | 1 | 2;
  summary?: string; cover?: NoahCoverView; diagram?: NoahPinDiagramView; video?: NoahPinVideo; onSelect?: () => void; disabled?: boolean; pressed?: boolean;
  /** カードに見せる説明（日本語の 1 行など）。無ければ summary。絵を選ぶのは、いつも summary（元の説明）。 */
  caption?: string;
  /** 題名だけのカード（本人の指示 2026-11-25「文章いらない、題名だけ」）。説明の字を出さない（summary は絵を選ぶためだけに使う）。 */
  plain?: boolean;
  onSwipeDismiss?: () => void;
  onSwipeConnect?: () => void;
};
type PinGesture = { id: number; startX: number; startY: number; horizontal: boolean };
const swipeStartDistance = 12;
const swipeCommitDistance = 48;
const swipeDirectionRatio = 1.3;

export function NoahAgentPinFace({ id, name, href, prefetch, topic, shape, summary, caption, cover, diagram, video, onSelect, disabled, pressed, plain, onSwipeDismiss, onSwipeConnect }: PinFaceProps) {
  const openDetail = useContext(NoahDetailNavigation);
  const { t } = useNoahLocale();
  const swipeTarget = useRef<HTMLAnchorElement>(null);
  const swipeEnabled = Boolean(href && onSwipeDismiss);
  const gesture = useRef<PinGesture | null>(null);
  const suppressTap = useRef(false);
  const [drag, setDrag] = useState(0);

  function cancel() {
    gesture.current = null;
    setDrag(0);
  }

  function start(event: ReactTouchEvent<HTMLAnchorElement>) {
    if (event.touches.length !== 1 || window.innerWidth > 600) {
      cancel();
      return;
    }
    suppressTap.current = false;
    const touch = event.touches[0];
    gesture.current = { id: touch.identifier, startX: touch.clientX, startY: touch.clientY, horizontal: false };
  }

  useLayoutEffect(() => {
    const target = swipeTarget.current;
    if (!target || !swipeEnabled) return;
    function move(event: TouchEvent) {
      const active = gesture.current;
      if (!active) return;
      if (event.touches.length !== 1) {
        gesture.current = null;
        setDrag(0);
        return;
      }
      const touch = event.touches[0];
      if (touch.identifier !== active.id) return;
      const dx = touch.clientX - active.startX;
      const dy = touch.clientY - active.startY;
      if (!active.horizontal) {
        if (Math.abs(dy) >= swipeStartDistance && Math.abs(dy) >= Math.abs(dx)) {
          gesture.current = null;
          return;
        }
        if (Math.abs(dx) < swipeStartDistance || Math.abs(dx) < Math.abs(dy) * swipeDirectionRatio) return;
        active.horizontal = true;
        suppressTap.current = true;
      }
      if (event.cancelable) event.preventDefault();
      setDrag(dx);
    }

    // React delegates touchmove passively. The card needs to cancel only horizontal drags.
    target.addEventListener('touchmove', move, { passive: false });
    return () => target.removeEventListener('touchmove', move);
  }, [swipeEnabled]);

  function finish(event: ReactTouchEvent<HTMLAnchorElement>) {
    const active = gesture.current;
    if (!active) return;
    const touch = Array.from(event.changedTouches).find(point => point.identifier === active.id);
    if (!touch) return;
    cancel();
    const dx = touch.clientX - active.startX;
    const dy = touch.clientY - active.startY;
    if (Math.abs(dx) < swipeCommitDistance || Math.abs(dx) < Math.abs(dy) * swipeDirectionRatio) return;
    suppressTap.current = true;
    if (event.cancelable) event.preventDefault();
    if (dx < 0) onSwipeDismiss?.();
    else if (onSwipeConnect) onSwipeConnect();
    else event.currentTarget.click();
  }

  const category = topic ?? noahPinTopic(name, summary ?? '');
  const wideVideo = !cover && !!video && isNoahWidePinVideo(video);
  const attributes = { className: `${styles.face} ${pins.tone}`, 'data-shape': shape ?? noahPinShape(id), 'data-topic': category,
    'data-noah-wide-cover': wideVideo ? '' : undefined };
  const videoTitle = !wideVideo && Boolean(video || cover?.type.startsWith('video/'));
  const shown = caption || summary;
  const contents = <>
    <span className={`${pins.panel} ${(videoTitle || wideVideo) ? styles.videoPanel : ''}`} style={onSwipeDismiss ? { '--swipe-offset': `${Math.max(-34, Math.min(drag / 2, 34))}px` } as CSSProperties : undefined}>
      {drag !== 0 && <span aria-hidden="true" className={styles.swipeCue} data-swipe-direction={drag < 0 ? 'left' : 'right'}>
        {drag < 0 ? <X size={16} /> : <ArrowRight size={16} />}
        {t(drag < 0 ? '見送る' : '接続を確認')}
      </span>}
      <NoahPinMotion id={id} name={name} summary={summary} caption={caption} cover={cover} diagram={diagram} video={video} />
      {videoTitle && <span className={styles.videoTitle}>
        <strong>{name}</strong>
        {shown && <span className={video ? pins.srOnly : undefined}>{shown}</span>}
      </span>}
    </span>
    {!videoTitle && <strong className={wideVideo ? styles.wideCoverName : styles.name}>{name}</strong>}
    {shown && wideVideo && <span className={pins.srOnly}>{shown}</span>}
    {shown && !plain && !videoTitle && !wideVideo && <span className={styles.summary}>{shown}</span>}
  </>;
  if (href) return <Link {...attributes} href={href} data-noah-swipe={swipeEnabled ? '' : undefined}
    ref={swipeEnabled ? swipeTarget : undefined}
    onPointerDown={swipeEnabled ? event => {
      if (event.pointerType !== 'touch') suppressTap.current = false;
    } : undefined}
    onTouchStart={swipeEnabled ? start : undefined} onTouchEnd={swipeEnabled ? finish : undefined}
    onTouchCancel={swipeEnabled ? cancel : undefined}
    onClickCapture={swipeEnabled ? event => {
      if (suppressTap.current && event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    } : undefined}
    scroll={/^\/noah\?.*(?:package|model)=/.test(href) ? false : undefined} prefetch={noahDetailTarget(href) ? false : prefetch} onClick={event => {
    const preview = { id, name, summary: shown ?? '' };
    const record = noahDetailPreviewRecord(href, preview);
    if (record) try { window.sessionStorage.setItem(NOAH_DETAIL_PREVIEW_KEY, record); } catch { /* Browsing still works without storage. */ }
    if (record && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) openDetail(href, preview);
  }}>{contents}</Link>;
  if (onSelect) return <button {...attributes} type="button" onClick={onSelect} disabled={disabled} aria-pressed={pressed}>{contents}</button>;
  return <div {...attributes}>{contents}</div>;
}

export function NoahAgentPin({ meta, actions, menu = false, ...face }: PinFaceProps & { meta?: ReactNode; actions?: ReactNode;
  /** 保存と「その他」を、PC はマウスを乗せた時だけ絵の上に、スマホはカードの右下の「…」から出すカード（ホームの並び）。題名だけのカードも同じ。 */
  menu?: boolean }) {
  const topic = face.topic ?? noahPinTopic(face.name, face.summary ?? '');
  const shape = face.shape ?? noahPinShape(face.id);
  // 保存と「その他」を、PC はマウスを乗せた時だけ絵の上に、スマホは絵に重ねず右下の「…」から出す（本人の決定 2026-11-25「乗せた時だけ出す」）。
  return <li data-agent-pin-id={face.id} data-topic={topic} data-shape={shape}>
    <article className={styles.card} aria-label={face.name} data-plain={face.plain ? '' : undefined} data-menu={menu || face.plain ? '' : undefined}>
      <NoahAgentPinFace {...face} topic={topic} shape={shape} />
      {meta && <div className={styles.meta}>{meta}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  </li>;
}
