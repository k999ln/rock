'use client';
import { useCallback, useEffect, useState } from 'react';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import styles from './noah-workspace-panel.module.css';
type State = { ownerScope: string; enabled: boolean; publicKey: string | null };
export default function NoahPushSettings() {
  const [data, setData] = useState<State | null>(null),
    [active, setActive] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const supported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;
  const read = useCallback(async () => {
    try {
      const r = await fetch('/api/noah/push', {
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok) throw Error(v.error);
      setData(v);
      if (supported) {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const sub = await registration?.pushManager.getSubscription();
        if (!sub) setActive(false);
        else {
          const check = await fetch('/api/noah/push', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              [OWNER_SCOPE_HEADER]: v.ownerScope,
            },
            body: JSON.stringify({ action: 'check', endpoint: sub.endpoint }),
          });
          const result = (await check.json()) as {
            active: boolean;
            ownerScope: string;
          };
          if (!check.ok || result.ownerScope !== v.ownerScope)
            throw Error('通知の設定を読み直してください。');
          setActive(result.active);
        }
      }
    } catch (e) {
      setData(null);
      setMessage(e instanceof Error ? e.message : '通知を確認できません。');
    }
  }, [supported]);
  useEffect(() => {
    const timer = setTimeout(() => void read(), 0);
    return () => clearTimeout(timer);
  }, [read]); // explicit changes also refresh the owner scope
  async function change(enable: boolean) {
    if (!data || busy || !supported) return;
    setBusy(true);
    setMessage('');
    try {
      const registration = await navigator.serviceWorker.getRegistration('/');
      if (!registration?.active)
        throw Error('Noahを再読み込みしてから設定してください。');
      let subscription = await registration.pushManager.getSubscription();
      if (enable) {
        if (!data.enabled || !data.publicKey)
          throw Error('画面外通知の接続を準備しています。');
        if ((await Notification.requestPermission()) !== 'granted')
          throw Error('ブラウザの通知許可を確認してください。');
        const key = Uint8Array.from(
          atob(data.publicKey.replaceAll('-', '+').replaceAll('_', '/')),
          (c) => c.charCodeAt(0),
        );
        subscription ??= await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
      }
      if (subscription) {
        const check = await fetch('/api/noah/push', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [OWNER_SCOPE_HEADER]: data.ownerScope,
          },
          body: JSON.stringify({
            action: 'check',
            endpoint: subscription.endpoint,
          }),
          signal: AbortSignal.timeout(15000),
        });
        const before = (await check.json()) as {
          revision: number;
          ownerScope: string;
        };
        if (!check.ok || before.ownerScope !== data.ownerScope)
          throw Error('通知の設定を読み直してください。');
        const r = await fetch('/api/noah/push', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              [OWNER_SCOPE_HEADER]: data.ownerScope,
            },
            body: JSON.stringify({
              action: enable ? 'subscribe' : 'unsubscribe',
              revision: before.revision,
              endpoint: subscription.endpoint,
            }),
            signal: AbortSignal.timeout(15000),
          }),
          v = (await r.json()) as State & { error?: string };
        if (!r.ok) throw Error(v.error);
        if (v.ownerScope !== data.ownerScope)
          throw Error('アカウントが変わりました。読み直してください。');
        if (!enable) await subscription.unsubscribe();
      }
      await read();
      setMessage(
        enable
          ? 'この端末への通知を有効にしました。'
          : 'この端末への通知を停止しました。',
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '通知を設定できません。');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel}>
      <h2>画面外通知</h2>
      <p>
        依頼の完了や確認が必要になったとき、この端末に知らせます。依頼文・成果・接続情報は通知に含めません。
      </p>
      {!supported && (
        <p>
          このブラウザは画面外通知に対応していません。iPhoneではホーム画面に追加して開いてください。
        </p>
      )}
      {data && !data.enabled && <p>通知サービスの接続を準備しています。</p>}
      <button
        disabled={!supported || !data || busy || (!active && !data.enabled)}
        onClick={() => void change(!active)}
      >
        {active ? 'この端末の通知を停止' : 'この端末で通知を受け取る'}
      </button>
      <button disabled={busy} onClick={() => void read()}>
        設定を読み直す
      </button>
      {message && <output>{message}</output>}
    </section>
  );
}
