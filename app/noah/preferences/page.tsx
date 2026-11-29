'use client';
import NoahPushSettings from '@/components/noah-push-settings';
import NoahOAuthSettings from '@/components/noah-oauth-settings';
import NoahEnvironmentSettings from '@/components/noah-environment';
import Link from 'next/link';
import NoahAppearanceSetting from '@/components/noah-appearance';
import { NoahHapticsSetting } from '@/components/noah-interaction';
import { NoahLanguageSetting, useNoahLocale } from '@/components/noah-locale';
import styles from '@/components/noah-unified.module.css';
const settingsLinks = [
  ['/aquarius', '接続の管理'],
  ['/sagittarius', '端末・実行先'],
  ['/connect/device', '端末の追加・解除'],
  ['/noah/mac/connect', 'Mac Runnerの接続承認'],
  ['/noah/shared-compute', '参加型計算'],
  ['/noah/help', '使い方・制限'],
] as const;

export default function NoahPreferences() {
  const { t } = useNoahLocale();
  return <main className={styles.page}>
    <header className={styles.heading}><h1>{t('操作の設定')}</h1></header>
    <NoahLanguageSetting />
    <NoahAppearanceSetting />
    <NoahHapticsSetting />
    <NoahPushSettings />
    <NoahOAuthSettings />
    <NoahEnvironmentSettings />
    <nav className={styles.settingsLinks} aria-label={t('操作の設定')}>
      {settingsLinks.map(([href, label]) => <Link key={href} href={href}>{t(label)}</Link>)}
    </nav>
  </main>;
}
