'use client';
import { useEffect, useRef, useState } from 'react';
import type { NoahOwnerObservation } from '@/lib/noah-rewards-observed';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import styles from './sky-commerce.module.css';

const labels = {
  observed: 'この月の対象記録を照合しました。',
  partial: '照合待ちの仕事があります。以下は照合できた分の小計です。',
  unobserved: 'この月は照合済みの記録がありません。',
  'over-limit': '対象件数が集計上限を超えたため、月の合計は未確定です。',
};
const yen = (value: number | null) => value === null ? '未確定' : value.toLocaleString('ja-JP') + '円';
export default function NoahRewardObservations({ owner }: {owner: string}) {
  const [month, setMonth] = useState(() => new Intl.DateTimeFormat('sv-SE', {year:'numeric',month:'2-digit',timeZone:'Asia/Tokyo'}).format(new Date()));
  const [data, setData] = useState<NoahOwnerObservation | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    function clear() { request.current?.abort(); request.current = null; setData(null); setError(''); setBusy(false); }
    window.addEventListener('pagehide',clear);
    return () => { window.removeEventListener('pagehide',clear); request.current?.abort(); };
  }, [owner]);
  async function load() {
    if (request.current || !/^\d{4}-\d{2}$/.test(month)) return;
    const ctl = new AbortController(); request.current = ctl; setBusy(true); setData(null); setError('');
    try {
      const response = await fetch('/api/noah/rewards/estimate?observedMonth='+encodeURIComponent(month), {
        credentials:'same-origin',cache:'no-store',headers:{[OWNER_SCOPE_HEADER]:owner},signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(15000)]),
      });
      const next = await response.json() as NoahOwnerObservation & {error?:string};
      if (!response.ok) throw new Error(next.error || 'この月の記録を読み込めませんでした。');
      if (next.kind !== 'owner-observations' || next.ownerScope !== owner || next.month !== month) throw new Error('本人と対象月を照合できません。');
      if (!ctl.signal.aborted) setData(next);
    } catch (err) { if (!ctl.signal.aborted) setError(err instanceof Error ? err.message : '通信できませんでした。'); }
    finally { if (request.current === ctl) { request.current = null; setBusy(false); } }
  }
  return <details id="reward-observations" className={styles.rewardConditions}>
    <summary>自分のAgentの実績を月ごとに確認する</summary>
    <p>本人の仕事で、入金・最終費用・作者の取り分を照合できた金額を表示します。</p>
    <form onSubmit={e => { e.preventDefault(); void load(); }}><fieldset disabled={busy}>
      <label>対象月（日本時間）<input type="month" value={month} required onChange={e => {setMonth(e.target.value);setData(null);setError('');}} /></label>
    </fieldset><button className={styles.secondary} type="submit" disabled={busy || !month}>{busy ? '照合中…' : 'この月の実績を表示'}</button></form>
    {error && <p role="alert">{error}</p>}
    {data && <div className={styles.esimPlanCard} aria-live="polite"><h3>{data.month}の本人実績</h3><p>{labels[data.state]}</p>
      {data.matchedWorkCount !== null && data.pendingWorkCount !== null && <p>照合済み {data.matchedWorkCount}件　照合待ち {data.pendingWorkCount}件</p>}
      {data.netYen !== null && <dl>
        <div><dt>入金</dt><dd>{yen(data.paidYen)}</dd></div><div><dt>確定費用</dt><dd>{yen(data.costYen)}</dd></div>
        <div><dt>作者の取り分</dt><dd>{yen(data.authorShareYen)}</dd></div><div><dt>費用と作者分を引いた利益</dt><dd>{yen(data.netYen)}</dd></div>
      </dl>}
      {data.projectedOwnerYen !== null && <p>本人90％・共同10％を仮に適用すると、本人{yen(data.projectedOwnerYen)}、共同{yen(data.projectedCommunityYen)}です。返金調整・繰越・受注時の同意を確かめる前の参考額です。</p>}
    </div>}
  </details>;
}
