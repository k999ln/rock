'use client';
/* oxlint-disable next/no-html-link-for-pages -- The dedicated cloud form is served by a Route Handler. */
import { useState } from 'react';
import { useNoahLocale } from './noah-locale';
import styles from './noah-management.module.css';

export default function NoahCloudConnectionStatus() {
  const { t } = useNoahLocale();
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    setReady(false);
    setMessage('');
    try {
      const response = await fetch('/api/noah/cloud-work', {
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
      });
      void response.body?.cancel().catch(() => {});
      setReady(response.ok);
      setMessage(response.ok ? '専用クラウドに接続できます。' : response.status === 401 || response.status === 403
        ? '有効なNoah用eSIMで接続してください。'
        : '接続を確認できませんでした。');
    } catch {
      setMessage('接続を確認できませんでした。');
    } finally {
      setChecking(false);
    }
  }

  return <section className={styles.status}>
    <h2>{t('専用クラウドの接続状況を確認')}</h2>
    <button type="button" onClick={() => void check()} disabled={checking}>
      {t(checking ? '接続を確認しています…' : '接続状況を確認')}
    </button>
    <output>{message && t(message)}</output>
    {ready && <a href="/api/noah/cloud-work">{t('NoahクラウドでAgentを使う')}</a>}
  </section>;
}
