'use client';
import { noahManagementHref } from '@/lib/noah-management-routes';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useNoahLocale } from './noah-locale';
import NoahSchedules from './noah-schedules';
import NoahWorkList from './noah-work-list';
import NoahWorkspaceInbox from './noah-workspace-inbox';
import styles from './noah-unified.module.css';
export default function NoahWorkPage({
  results = false,
  embedded = false,
  management = false,
  legacyResults,
}: {
  results?: boolean;
  embedded?: boolean;
  management?: boolean;
  legacyResults?: ReactNode;
}) {
  const { t } = useNoahLocale();
  const Container = embedded ? 'section' : 'main';
  return (
    <Container
      className={styles.page}
      aria-label={embedded ? t(results ? '成果' : '実行中') : undefined}
    >
      {!embedded && (
        <header className={styles.heading}>
          <h1>{t(results ? '成果' : '実行中')}</h1>
        </header>
      )}
      {!results && <><NoahWorkspaceInbox management={management} /><NoahSchedules /></>}
      <NoahWorkList
        ownerScope={null}
        refresh={0}
        only={results ? 'succeeded' : undefined}
        management={management}
        showEmpty
      />
      {results && (
        <details className={styles.meta}>
          <summary>{t('以前に保存した成果')}</summary>
          {legacyResults ?? (
            <Link href={management ? noahManagementHref('store', 'saved', { tab: 'results' }) : '/noah/saved?tab=results'}>
              {t('保存した成果を開く')}
            </Link>
          )}
        </details>
      )}
    </Container>
  );
}
