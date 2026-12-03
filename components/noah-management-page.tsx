'use client';
/* oxlint-disable next/no-html-link-for-pages -- Leaving Agent engineering must trigger its unsaved-changes prompt. */
import type { ReactNode } from 'react';
import Link from 'next/link';
import { noahManagementGroups, type NoahManagementGroup, type NoahManagementView } from './noah-management-groups';
import { noahManagementHref } from '@/lib/noah-management-routes';
import { useNoahLocale } from './noah-locale';
import { NoahRevenuePackMenuItem } from './noah-revenue-pack';
import styles from './noah-management.module.css';

// Keep the active link in the tab strip without moving an anchored content panel.
function revealTab(link: HTMLAnchorElement | null) {
  const strip = link?.parentElement;
  if (!link || !strip || strip.scrollWidth <= strip.clientWidth) return;
  const tab = link.getBoundingClientRect();
  const nav = strip.getBoundingClientRect();
  if (tab.left < nav.left) strip.scrollBy(tab.left - nav.left, 0);
  else if (tab.right > nav.right) strip.scrollBy(tab.right - nav.right, 0);
}

export default function NoahManagementPage({ groupId, view, children }: {
  groupId: NoahManagementGroup['id'];
  view: NoahManagementView;
  children: ReactNode;
}) {
  const { t } = useNoahLocale();
  const group = noahManagementGroups.find(candidate => candidate.id === groupId)!;
  const { Icon, label, items } = group;
  const editingAgent = view === 'engineering' || view === 'publish';
  return <section className={styles.page} aria-labelledby="noah-management-title">
    <header className={styles.heading}>
      <Icon size={26} aria-hidden="true" />
      <h1 id="noah-management-title">{t(label)}</h1>
    </header>
    <nav className={styles.tabs} data-agent-tabs={groupId === 'store' || undefined} aria-label={t('管理項目')}>
      {items.map(([key, title]) => {
        const href = noahManagementHref(groupId, key);
        const current = view === key ? 'page' : undefined;
        return editingAgent
          ? <a key={key} href={href} ref={current && groupId === 'store' ? revealTab : undefined} aria-current={current}>{t(title)}</a>
          : <Link key={key} href={href} ref={current && groupId === 'store' ? revealTab : undefined} aria-current={current} scroll={false} prefetch={false}>{t(title)}</Link>;
      })}
      {groupId === 'store' && <NoahRevenuePackMenuItem href={noahManagementHref('store', 'revenue')} current={view === 'revenue'} editingAgent={editingAgent} activeRef={view === 'revenue' ? revealTab : undefined} />}
    </nav>
    <div className={styles.panel} data-management-view={view}>{children}</div>
  </section>;
}
