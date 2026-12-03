'use client';
import { noahManagementHref } from '@/lib/noah-management-routes';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readOwnerScope } from '@/lib/owner-intent';
import { workspaceUuid } from '@/lib/noah-workspace';
import styles from './noah-unified.module.css';
/** Uses the existing activity page. No execution/retry is triggered by a notification. */
export default function NoahWorkspaceInbox({ management = false }: { management?: boolean } = {}) {
  const [items, setItems] = useState<
    { id: string; title: string; pending: number }[]
  >([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let reading = false;
    async function refresh() {
      if (reading || document.hidden) return;
      reading = true;
      try {
        const response = await fetch('/api/noah/workspaces', {
          cache: 'no-store',
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15000),
          ]),
        });
        const data = (await response.json()) as {
          ownerScope: string;
          items: { id: string; title: string; pending: number }[];
        };
        if (controller.signal.aborted) return;
        if (
          !response.ok ||
          !readOwnerScope(data.ownerScope) ||
          !Array.isArray(data.items)
        )
          throw Error('検品待ちの資料を読み込めません。');
        setItems(
          data.items.filter(
            (w) =>
              workspaceUuid(w.id) &&
              Number.isSafeInteger(w.pending) &&
              w.pending > 0,
          ),
        );
        setError('');
      } catch {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(
            '検品待ちの資料を読み込めません。画面を開き直してください。',
          );
        }
      } finally {
        reading = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    const focus = () => {
      void refresh();
    };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', focus);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', focus);
    };
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!items.length) return null;
  return (
    <section aria-label="資料と成果の確認待ち" className={styles.groups}>
      <h2 className={styles.groupTitle}>
        資料と成果の確認待ち{' '}
        <span className={styles.count}>
          {items.reduce((n, w) => n + w.pending, 0)}
        </span>
      </h2>
      <ul className={styles.taskList}>
        {items.map((w) => (
          <li key={w.id} className={styles.task} data-attention>
            <Link
              href={
                (management ? noahManagementHref('store', 'saved', { tab: 'results', workspace: w.id })
                  : '/noah/saved?tab=results&workspace=' + encodeURIComponent(w.id)) + '#noah-workspace'
              }
            >
              {w.title} · 要確認 {w.pending}件
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
