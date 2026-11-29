'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChartNoAxesColumnIncreasing } from 'lucide-react';
import type { NoahUsageReport, NoahUsageSource } from '@/lib/noah-usage';
import styles from './noah-pins.module.css';
import { useNoahLocale } from './noah-locale';

const labels: Record<NoahUsageSource, string> = {
  platform_agent: 'Noah経由の外部Agent',
  local_agent: 'このMacで実行したAgent',
  model: 'LLMの利用',
  reported: 'Agentからの利用報告',
};

export default function NoahTimelineUsage() {
  const { t, locale } = useNoahLocale();
  const [open, setOpen] = useState(false);
  const [sources, setSources] = useState<NoahUsageReport['sources'] | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void fetch('/api/noah/usage?scope=personal&days=7', {
      cache: 'no-store',
      signal: controller.signal,
    }).then(async response => {
      if (response.status === 401) {
        if (!controller.signal.aborted) setStatus('サインインすると利用状況を確認できます。');
        return;
      }
      if (!response.ok) throw new Error('usage');
      const report = await response.json() as NoahUsageReport;
      if (report.scope !== 'personal' || !Array.isArray(report.sources)) throw new Error('usage');
      if (!controller.signal.aborted) setSources(report.sources);
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('利用記録を読み込めません。再試行してください。');
    });
    return () => controller.abort();
  }, [open]);

  const max = Math.max(1, ...(sources ?? []).map(row => row.metrics.runs));
  const formatted = new Intl.NumberFormat(locale);
  return <details className={styles.timelineUsage} onToggle={event => {
    const next = event.currentTarget.open;
    if (next === open) return;
    setSources(null);
    setStatus('');
    setOpen(next);
  }}>
    <summary aria-label={t('利用状況')}>
      <ChartNoAxesColumnIncreasing size={19} aria-hidden="true" />
      <span>{t('利用状況')}</span>
    </summary>
    <div className={styles.usagePanel} aria-label={t('過去7日')}>
      <h2>{t('過去7日')}</h2>
      {status ? <p role="status">{t(status)}</p> : sources ? (
        sources.length ? <ul>{sources.map(row => (
          <li key={row.source}>
            <label><span>{t(labels[row.source])}</span><strong>{formatted.format(row.metrics.runs)}</strong></label>
            <meter aria-label={t(labels[row.source])} min={0} max={max} value={row.metrics.runs} />
          </li>
        ))}</ul> : <p>{t('この範囲の利用記録はまだありません。')}</p>
      ) : <p role="status">{t('記録を読み込んでいます…')}</p>}
      <Link href="/noah/usage">{t('利用状況とクラウド明細')}</Link>
    </div>
  </details>;
}
