'use client';
import NoahPushSettings from '@/components/noah-push-settings';
import NoahOAuthSettings from '@/components/noah-oauth-settings';
import NoahEnvironmentSettings from '@/components/noah-environment';
import Link from 'next/link';
import NoahAppearanceSetting from '@/components/noah-appearance';
import { NoahHapticsSetting } from '@/components/noah-interaction';
import { NoahLanguageSetting, useNoahLocale } from '@/components/noah-locale';
import styles from '@/components/noah-unified.module.css';
export default function NoahPreferences(){const {t}=useNoahLocale();return <main className={styles.page}><header className={styles.heading}><h1>{t('操作の設定')}</h1></header><NoahLanguageSetting/><NoahAppearanceSetting/><NoahHapticsSetting/><NoahPushSettings/><NoahOAuthSettings/><NoahEnvironmentSettings/><p><Link href="/aquarius">{t('接続の管理')}</Link></p><p><Link href="/sagittarius">{t('端末・実行先')}</Link></p><p><Link href="/noah/shared-compute">{t('参加型計算')}</Link></p><p><Link href="/noah/help">{t('使い方・制限')}</Link></p></main>;}
