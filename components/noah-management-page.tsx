'use client';
/* oxlint-disable next/no-html-link-for-pages -- Leaving Agent engineering must trigger its unsaved-changes prompt. */
import type { ReactNode } from 'react';
import Link from 'next/link';
import { noahManagementGroups, type NoahManagementGroup, type NoahManagementView } from './noah-management-groups';
import { noahManagementHref } from '@/lib/noah-management-routes';
import { useNoahLocale } from './noah-locale';
import { NoahRevenuePackMenuItem } from './noah-revenue-pack';
import styles from './noah-management.module.css';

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
    <nav className={styles.tabs} aria-label={t('管理項目')}>
      {items.map(([key, title]) => {
        const href = noahManagementHref(groupId, key);
        const current = view === key ? 'page' : undefined;
        return editingAgent
          ? <a key={key} href={href} aria-current={current}>{t(title)}</a>
          : <Link key={key} href={href} aria-current={current} scroll={false} prefetch={false}>{t(title)}</Link>;
      })}
      {groupId === 'work' && <NoahRevenuePackMenuItem href={noahManagementHref('work', 'revenue')} current={view === 'revenue'} />}
    </nav>
    <div className={styles.panel} data-management-view={view}>{children}</div>
  </section>;
}
