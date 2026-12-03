'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, X } from 'lucide-react';
import type { NoahAgentCard } from '@/lib/noah-agent-cards';
import { noahCardOrigin } from '@/lib/noah-pins';
import { noahSignInHref } from '@/lib/noah-navigation';
import { noahReadyDetailHref, type NoahReadyConnection } from '@/lib/noah-ready-view';
import { NoahAgentPinFace } from './noah-agent-pin';
import NoahConnectButton from './noah-connect-button';
import { useNoahLocale } from './noah-locale';
import styles from './noah-swipe-card.module.css';

export function noahHasInlineConnection(card: NoahAgentCard) {
  return !card.marketplace && !card.external && Boolean(card.host);
}

export default function NoahSwipeCard({ card, href, ownerScope, onNext }: {
  card: NoahAgentCard; href: string; ownerScope: string | null;
  onNext: (skipped: boolean) => void;
}) {
  const { t, locale } = useNoahLocale();
  const [connection, setConnection] = useState<NoahReadyConnection | null>(null);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const connecting = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const direct = noahHasInlineConnection(card);
  const connected = connection?.state === 'connected';
  const failed = connection?.state === 'failed';
  const needsDetails = !direct || review || failed;
  const name = card.pinVideo ? card.name : card.pin?.title ?? card.name;
  function advance() {
    if (!connecting.current) onNext(!connected);
  }
  function connect() {
    if (connecting.current || connected) return;
    if (needsDetails || !ownerScope) setReview(true);
    else button.current?.click();
  }
  return <article className={styles.card} data-noah-swipe-card={card.id} aria-label={name}>
    <NoahAgentPinFace id={card.id} name={name} topic={card.topic} href={href} summary={card.summary}
      caption={locale === 'ja' ? card.summaryJa ?? undefined : undefined}
      diagram={card.pin ? { scene: card.pin.scene, tone: 0 } : undefined} video={card.pinVideo}
      cover={card.marketplace?.cover} onSwipeDismiss={advance} onSwipeConnect={connect} />
    <p className={styles.provider}><bdi>{noahCardOrigin(card)}</bdi></p>
    <div className={styles.actions}>
      <button type="button" disabled={busy} onClick={advance}><X size={18} aria-hidden="true" />{t(connected ? '次へ' : '見送る')}</button>
      {direct && ownerScope && !review && !connected && <NoahConnectButton agentId={card.id} listed signedIn ownerScope={ownerScope}
        connection={connection} onChange={setConnection} askAs="none" inline={{
          button, host: card.host!, onReview: () => setReview(true),
          onBusy: value => { connecting.current = value; setBusy(value); },
        }} />}
      {connected ? <Link href={noahReadyDetailHref(card.id)}><Check size={18} aria-hidden="true" />{t('接続済み · 使う')}</Link>
        : (needsDetails || !ownerScope) && <button type="button" onClick={connect}>{t(direct && !needsDetails ? '接続' : '接続を確認')}<ArrowRight size={18} aria-hidden="true" /></button>}
    </div>
    {review && !connected && <div className={styles.requirements} aria-live="polite">
      {direct && !ownerScope
        ? <Link href={noahSignInHref(noahReadyDetailHref(card.id))}>{t('サインインして接続')}</Link>
        : <><p>{t('このAgentの接続・利用条件を確認してください。')}</p><Link href={href}>{t('詳細を開く')}</Link></>}
    </div>}
  </article>;
}
