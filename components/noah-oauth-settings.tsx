'use client';
import { useCallback, useEffect, useState } from 'react';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import styles from './noah-workspace-panel.module.css';
type State = {
  ownerScope: string;
  available: boolean;
  providers: {
    id: string;
    name: string;
    host: string;
    scopes: string[];
    state: string;
    expiresAt: number | null;
  }[];
};
export default function NoahOAuthSettings() {
  const [data, setData] = useState<State | null>(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const read = useCallback(async () => {
    try {
      const r = await fetch('/api/noah/oauth', {
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok) throw Error(v.error);
      setData(v);
    } catch (e) {
      setData(null);
      setMessage(e instanceof Error ? e.message : '接続を確認できません。');
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      void read();
      if (new URLSearchParams(window.location.search).get('oauth') === 'reauth')
        setMessage('認証を確認できませんでした。接続をやり直してください。');
    }, 0);
    return () => clearTimeout(timer);
  }, [read]);
  async function act(provider: string, action: string) {
    if (!data || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/noah/oauth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [OWNER_SCOPE_HEADER]: data.ownerScope,
          },
          body: JSON.stringify({ provider, action }),
          signal: AbortSignal.timeout(20000),
        }),
        v = (await r.json()) as {
          ownerScope: string;
          authorizationUrl?: string;
          error?: string;
        };
      if (!r.ok || v.ownerScope !== data.ownerScope)
        throw Error(
          v.error || 'アカウントが変わりました。読み直してください。',
        );
      if (v.authorizationUrl) {
        window.location.assign(v.authorizationUrl);
        return;
      }
      await read();
      setMessage(
        'Noahに保存した接続情報を削除しました。提供元の利用権限は提供元の設定で解除できます。',
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '接続できません。');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel}>
      <h2>外部サービスの接続</h2>
      <p>許可した接続を期限前に更新します。失効した場合は再認証が必要です。</p>
      {data && !data.providers.length && <p>接続先の登録を準備しています。</p>}
      {data?.providers.map((p) => (
        <article className={styles.review} key={p.id}>
          <strong>{p.name}</strong>
          <p>
            {p.host} ·{' '}
            {p.state === 'connected'
              ? '接続済み'
              : p.state === 'pending'
                ? '認証待ち'
                : p.state === 'reauth'
                  ? '再認証が必要'
                  : '未接続'}
          </p>
          <p>許可する範囲: {p.scopes.join('、') || '提供元の基本権限'}</p>
          <button
            disabled={busy || !data.available}
            onClick={() => void act(p.id, 'connect')}
          >
            {p.state === 'connected' ? '接続を更新' : '提供元で認証する'}
          </button>
          {p.state !== 'disconnected' && (
            <button
              disabled={busy}
              onClick={() => void act(p.id, 'disconnect')}
            >
              Noahから切断
            </button>
          )}
        </article>
      ))}
      <button disabled={busy} onClick={() => void read()}>
        接続を読み直す
      </button>
      {message && <output>{message}</output>}
    </section>
  );
}
