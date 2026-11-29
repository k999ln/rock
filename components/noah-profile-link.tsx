'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { UserRound } from 'lucide-react';
import { useNoahLocale } from './noah-locale';
import styles from './noah-service-shell.module.css';

type Meter = { used: number; limit: number };

export function NoahProfileLink({ href, showUsage }: { href: string; showUsage: boolean }) {
  const { t, locale } = useNoahLocale();
  const description = useId();
  const [meter, setMeter] = useState<Meter | null>(null);
  useEffect(() => {
    if (!showUsage) return;
    let active: AbortController | undefined;
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      active?.abort();
      if (document.visibilityState !== 'visible') return;
      timer = window.setTimeout(refresh, 30000);
      const request = new AbortController();
      active = request;
      fetch('/api/noah/usage?view=profile-meter', { signal: request.signal, cache: 'no-store' })
        .then(async response => response.ok ? (await response.json() as { meter: Meter | null }).meter : null)
        .then(value => { if (!request.signal.aborted) setMeter(value); })
        .catch(() => { if (!request.signal.aborted) setMeter(null); });
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active?.abort();
      document.removeEventListener('visibilitychange', refresh);
      window.clearTimeout(timer);
    };
  }, [showUsage]);

  const fraction = showUsage && meter ? Math.min(1, meter.used / meter.limit) : null;
  const remaining = fraction === null ? '' : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(1 - fraction);
  const summary = fraction === null ? undefined : `${t('今日の無料クラウド枠の残り')} ${remaining}`;
  return <Link href={href} className={styles.gridAccount} aria-label={t('プロフィール')} aria-describedby={summary ? description : undefined} title={summary ?? t('プロフィール')}>
    <UserRound size={22} aria-hidden="true"/>
    {fraction !== null && <>
      <svg className={styles.accountUsageRing} viewBox="0 0 44 44" aria-hidden="true">
        <circle className={styles.accountUsageTrack} cx="22" cy="22" r="19"/>
        {fraction > 0 && <circle className={styles.accountUsageFill} cx="22" cy="22" r="19" pathLength="1" strokeDasharray={`${fraction} 1`} transform="rotate(-90 22 22)"/>}
      </svg>
      <span id={description} hidden>{summary}</span>
    </>}
  </Link>;
}
