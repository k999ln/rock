'use client';
/* oxlint-disable next/no-html-link-for-pages -- Hash destinations work in the local OS as well. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Bot, Home, RefreshCw, Globe, Bookmark, MoreHorizontal, Search, SquareTerminal } from 'lucide-react';
import { noahLegacyHref, type NoahSurfaceMode } from '@/lib/noah-surface';
import { NOAH_PROFILE_PATH, noahShortPageDestination } from '../services/sky-web/noah-page-routes.mjs';
import { useNoahLocale } from './noah-locale';
import styles from './noah-service-shell.module.css';
import { useNoahUsageMeter } from './use-noah-usage-meter';
import { NoahProfileLink } from './noah-profile-link';
import { NoahRevenuePackMenuItem } from './noah-revenue-pack';
import { NoahSurfaceContext } from './noah-surface-context';
import { useNoahAppearance } from './noah-appearance';
import { NoahDetailNavigation } from './noah-detail-navigation';
import NoahDetailPending from './noah-detail-pending';
import { noahManagementGroups } from './noah-management-groups';
import { noahManagementHref } from '@/lib/noah-management-routes';
import NoahNavigationFeel from './noah-navigation-feel';
import type { NoahDetailPreview } from '@/lib/noah-detail-preview';
import { noahBrandScrollsToTop } from '@/lib/noah-back-navigation';

export default function NoahShell({ children, mode = 'local' }: { children: ReactNode; mode?: NoahSurfaceMode }) {
  const browserPath = usePathname();
  const pathname = noahShortPageDestination(browserPath)?.split('?')[0] ?? browserPath;
  const searchParams = useSearchParams();
  const [opening, setOpening] = useState<{ href: string; card: NoahDetailPreview } | null>(null);
  const destination = opening ? new URL(opening.href, 'https://avoado.si') : null;
  const navigating = destination && (pathname !== destination.pathname || searchParams.get('id') !== destination.searchParams.get('id'));
  useEffect(() => {
    if (!opening) return;
    // A failed route must not leave a display-only preview covering the usable page.
    const timeout = window.setTimeout(() => setOpening(null), navigating ? 15000 : 0);
    return () => window.clearTimeout(timeout);
  }, [opening, navigating]);
  const appearance = useNoahAppearance();
  const { t } = useNoahLocale();
  const preview = pathname.startsWith('/noah/public');
  const effectiveMode = preview ? 'public' : mode, base = preview ? '/noah/public' : '/noah';
  const usageMeter = useNoahUsageMeter(effectiveMode === 'public' && !preview && pathname !== '/noah/account');
  const [hash, setHash] = useState('');
  const storeSearchId = useId(), gridMenuId = useId(), gridMenu = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const currentHash = window.location.hash;
      if(currentHash==='#noah-content')return;
      const legacy = noahLegacyHref(currentHash, effectiveMode, base);
      if (currentHash === '#communities' || currentHash.startsWith('#community=') || currentHash === '#social') {
        window.location.replace(`${base}#timeline`);
      } else if (legacy) { window.location.replace(legacy); }
      else setHash(currentHash);
    };
    const frame = requestAnimationFrame(update);
    window.addEventListener('hashchange', update); window.addEventListener('popstate', update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('hashchange', update); window.removeEventListener('popstate', update); };
  }, [pathname, effectiveMode, base]);
  if (pathname === '/noah/account') return <NoahSurfaceContext.Provider value={{ mode: effectiveMode, base, hash }}><div className={styles.shell} data-theme={appearance} data-noah-surface={effectiveMode} data-noah-standalone>{children}</div></NoahSurfaceContext.Provider>;
  const isTimeline = pathname === base || pathname === '/' || pathname === '/os';
  const gridHome = isTimeline;
  const publicStore = effectiveMode === 'public';
  const brandName = publicStore ? 'Nöah' : 'Noah';
  const profileHref = publicStore && !preview ? NOAH_PROFILE_PATH : `${base}/profile`;
  const groupedMenu = publicStore && !preview;
  const closeMenu = () => gridMenu.current?.hidePopover();
  const settingsHref = `${base}/preferences`;
  const legacyMenuItems = publicStore ? [
    { href: '/noah/engineering', label: 'Agent Engineering', Icon: SquareTerminal },
    { href: '/leo', label: '自分のAgent', Icon: Bot },
    { href: `${base}/activity`, label: '実行中', Icon: RefreshCw },
    { href: `${base}/saved?tab=results`, label: '保存した成果を見る', Icon: Bookmark },
  ] : [
    { href: `${base}/activity`, label: '実行中', Icon: RefreshCw },
    { href: `${base}/saved`, label: '保存', Icon: Bookmark },
    { href: `${base}/engineering`, label: 'Agent Engineering', Icon: SquareTerminal },
  ];
  const menu = <>
    <button type="button" className={styles.gridMenuButton} popoverTarget={gridMenuId} aria-label={t('メニュー')}><MoreHorizontal size={22} aria-hidden="true"/></button>
    <div ref={gridMenu} id={gridMenuId} popover="auto" className={styles.gridMenuPanel}>
      <nav aria-label={t('メインメニュー')}>
        <Link href={base} onClick={closeMenu}><Home size={19} aria-hidden="true" />{t('ホーム')}</Link>
        {groupedMenu ? noahManagementGroups.map(({ id, label, Icon }) => {
          const href = noahManagementHref(id);
          return <Link key={id} href={href} prefetch={false} onClick={closeMenu} aria-current={pathname === href ? 'page' : undefined}>
            <Icon size={19} aria-hidden="true" />{t(label)}
          </Link>;
        }) : <>
          <NoahRevenuePackMenuItem onClick={closeMenu} />
          {legacyMenuItems.map(({ href, label, Icon }) => (
            <Link key={href} href={href} prefetch={false} onClick={closeMenu}><Icon size={19} aria-hidden="true" />{t(label)}</Link>
          ))}
        </>}
        <Link href={settingsHref} onClick={closeMenu}><Globe size={19} aria-hidden="true" />{t('操作の設定')}</Link>
      </nav>
    </div>
  </>;
  const searchForm = <form action={base} className={styles.gridSearch} onSubmit={event=>{
          event.preventDefault();
          const params=new URLSearchParams(window.location.search),data=new FormData(event.currentTarget);
          const word=data.get('q');
          const next=new URLSearchParams({q:typeof word==='string'?word:'',collectionSource:params.get('collectionSource')??''});
          const topic=params.get('collectionTopic'); if(topic) next.set('collectionTopic',topic);
          window.location.assign(`${base}?${next}#noah-collection`);
        }}>
          <Search size={18} aria-hidden="true" /><input aria-label={t('Agentを探す')} name="q" key={searchParams.get('q') ?? searchParams.get('collectionQuery') ?? ''} defaultValue={searchParams.get('q') ?? searchParams.get('collectionQuery') ?? ''} maxLength={200} placeholder={t('Agentを探す')} type="search" />
        </form>;
  return <NoahDetailNavigation.Provider value={(href, card) => setOpening({ href, card })}><NoahSurfaceContext.Provider value={{ mode: effectiveMode, base, hash, usageMeter }}>
    <div className={styles.shell} data-theme={appearance} data-noah-surface={effectiveMode} data-noah-standalone>
      <a href="#noah-content" className={styles.skip}>{t('メインコンテンツへ')}</a>
      <header className={styles.gridTopbar} data-store-header={(publicStore && gridHome) || undefined} data-detail-header={!gridHome || undefined}>
        <Link href={base} className={styles.gridBrand} aria-label={brandName} onClick={event => {
          // もう一覧の先頭の画面にいる時は、読み直さずに先頭へ戻す（iOSのタブを押した時と同じ。spec-128）。
          if (!noahBrandScrollsToTop({ path: pathname, base, search: window.location.search })) return;
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }}><Image className={styles.mark} src="/brand/noah-icon-v2.png" width={40} height={40} alt="" unoptimized/><strong>{brandName}</strong></Link>
        <search className={styles.gridSearchSlot}>{searchForm}</search>
        {publicStore && <>
          <button type="button" className={styles.mobileStoreSearch} aria-label={t('Agentを探す')} popoverTarget={storeSearchId}><Search size={21}/></button>
          <search popover="auto" id={storeSearchId} className={styles.storeSearchPanel}>{searchForm}</search>
        </>}
        {menu}
        <NoahProfileLink href={profileHref}/>
      </header>
      <div className={gridHome ? styles.gridBody : styles.content} id="noah-content" ref={content} tabIndex={-1}>{navigating && opening ? <NoahDetailPending href={opening.href} card={opening.card} /> : children}</div>
      <NoahNavigationFeel path={pathname} search={searchParams.toString()} content={content} previewing={!!opening} />
    </div>
  </NoahSurfaceContext.Provider></NoahDetailNavigation.Provider>;
}
