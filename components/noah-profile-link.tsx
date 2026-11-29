'use client';

import { useId } from 'react';
import Link from 'next/link';
import { UserRound } from 'lucide-react';
import { useNoahLocale } from './noah-locale';
import { useNoahSurface } from './noah-surface-context';
import { noahRemainingPercent, noahUsedFraction } from './use-noah-usage-meter';
import styles from './noah-service-shell.module.css';

const arcLength = 312 / 360;

export function NoahProfileLink({ href }: { href: string }) {
  const { t, locale } = useNoahLocale();
  const description = useId();
  const meter = useNoahSurface()?.usageMeter;
  const fraction = meter ? noahUsedFraction(meter) : null;
  const summary = !meter ? undefined : `${t('今日の無料クラウド枠の残り')} ${noahRemainingPercent(meter, locale)}`;
  return <Link href={href} className={styles.gridAccount} aria-label={t('プロフィール')} aria-describedby={summary ? description : undefined} title={summary ?? t('プロフィール')}>
    <UserRound size={22} aria-hidden="true"/>
    {fraction !== null && <>
      <svg className={styles.accountUsageRing} viewBox="0 0 44 44" aria-hidden="true">
        <circle className={styles.accountUsageTrack} cx="22" cy="22" r="19" pathLength="1" strokeDasharray={`${arcLength} 1`} transform="rotate(114 22 22)"/>
        {fraction > 0 && <circle className={styles.accountUsageFill} cx="22" cy="22" r="19" pathLength="1" strokeDasharray={`${fraction * arcLength} 1`} transform="rotate(114 22 22)"/>}
      </svg>
      <span id={description} hidden>{summary}</span>
    </>}
  </Link>;
}
