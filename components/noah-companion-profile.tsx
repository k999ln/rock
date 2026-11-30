'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { noahCharacter } from '@/lib/noah-companion';
import { companionNameReuseEnabled, NOAH_PROFILE_FIELDS, PROFILE_CONSENT_TEXT, PROFILE_CONSENT_VERSION, type NoahProfileView } from '@/lib/noah-profile-contract';
import NoahCompanionPortrait from './noah-companion-portrait';
import { useNoahLocale } from './noah-locale';
import styles from './noah-profile.module.css';

const firstQuestion = {
  tora: 'なんて呼べばいい？',
  mugi: '呼んでほしい名前、教えてくれる？',
  sora: '次の登録で使う名前は何にしよう？',
} as const;

type Props = {
  profile: NoahProfileView;
  companion: NonNullable<NoahProfileView['companion']>;
  busy: boolean;
  error: string;
  save: (body: Record<string, unknown>) => Promise<NoahProfileView | null>;
};

export default function NoahCompanionProfile({ profile, companion, busy, error, save }: Props) {
  const { t } = useNoahLocale();
  const name = t(noahCharacter(companion.characterId).name);
  const [draft, setDraft] = useState('');
  const savedName = profile.fields.displayName;
  const mayReuse = companionNameReuseEnabled(profile);
  return <main className={styles.page}>
    <Link className={styles.back} href="/noah"><ArrowLeft size={17}/>{t('ホームへ戻る')}</Link>
    <section className={styles.companionPanel}>
      <header className={styles.companionGreeting}>
        <NoahCompanionPortrait characterId={companion.characterId} size={80}/>
        <div><p>{name}</p><h1>{savedName ? t('よろしく、{displayName}さん。', { displayName: savedName }) : t(firstQuestion[companion.characterId])}</h1></div>
      </header>
      {savedName ? <>
        <p>{t(mayReuse ? '登録先で表示名を聞かれたら、この名前を用意するよ。送る前に一緒に確認しよう。' : '登録情報の再利用は停止中')}</p>
        <Link className={styles.primary} href="/noah">{t('{name}とホームへ',{ name })}<ArrowRight size={17}/></Link>
        <Link className={styles.history} href="/aries">{t('登録情報')}</Link>
      </> : <>
        <p>{t('ニックネームでもいいよ。次に登録先で表示名を聞かれたとき、入力を手伝えるよ。')}</p>
        <form onSubmit={async event => {
          event.preventDefault();
          if (!busy && profile.available && draft.trim()) {
            await save({ action: 'displayName', value: draft.trim(), consentVersion: PROFILE_CONSENT_VERSION });
          }
        }}>
          <div className={styles.inputs}><label htmlFor="noah-companion-display-name">{t('表示名')}
            <input id="noah-companion-display-name" name="displayName" autoComplete={NOAH_PROFILE_FIELDS.displayName.autocomplete}
              maxLength={NOAH_PROFILE_FIELDS.displayName.max} value={draft} disabled={busy || !profile.available} onChange={event=>setDraft(event.target.value)}/>
          </label></div>
          <p className={styles.consent}>{t(mayReuse ? PROFILE_CONSENT_TEXT : '入力した情報を暗号化して保存します。再利用は停止したままです。')}</p>
          {!profile.available && <output>{t('保存機能は準備中です。')}</output>}
          {error && <p className={styles.error} role="alert">{t(error)}</p>}
          <div className={styles.companionActions}>
            <button className={styles.primary} type="submit" disabled={busy || !profile.available || !draft.trim()}>{t(busy ? '保存中…' : '同意して保存')}</button>
            <Link className={styles.back} href="/noah">{t('今はスキップ')}</Link>
          </div>
        </form>
      </>}
    </section>
  </main>;
}
