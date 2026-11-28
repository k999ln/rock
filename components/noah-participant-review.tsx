'use client';
import { useEffect, useRef, useState } from 'react';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import ui from './noah-unified.module.css';
import styles from './noah-participant-review.module.css';

const decisions = { use: 'そのまま使う', edit: '直して使う', reject: '使わない' };
const reasons = { format: '形が違う', content: '中身が違う', missing: '足りない', other: 'その他' };
type Decision = keyof typeof decisions;
type Reason = keyof typeof reasons;
type Review = { decision: Decision; reason: Reason | null; editedHash: string | null; operationId: string; at: number; requireSourceNumbers?: boolean };
export type ReviewPlan = { mode: 'normal' | 'strict' | 'sample' | 'paused'; requestConfirmation: boolean; taskKind: string; needsRevision?: boolean; waiting?: boolean };
export type ParticipantReviewState = { reviewForgotten?: boolean; review?: Review | null; reviewPlan?: ReviewPlan | null };

const endpoint = '/api/noah/shared-compute';
const fallback = '採否を確認できませんでした。接続を確認して再試行してください。';
class ReviewRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
async function reviewRequest<T>(owner: string, signal: AbortSignal, body?: object): Promise<T> {
  const response = await fetch(body ? endpoint : endpoint + '?reviewBook=1', {
    method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
    headers: { [OWNER_SCOPE_HEADER]: owner, ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  const data = await response.json();
  if (!response.ok) throw new ReviewRequestError(data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' ? data.error : fallback, response.status);
  return data as T;
}
function reviewError(error: unknown) { return error instanceof ReviewRequestError ? error.message : fallback; }

export function ReviewPlanNotice({ plan }: { plan: ReviewPlan }) {
  const copy = {
    normal: '同じ種類の仕事は毎回、本人が成果を確認します。',
    strict: plan.waiting ? '同じ仕事の先の依頼が確認待ちです。参加端末の成果を確認してから次を依頼してください。' : 'この種類の仕事は1件ずつ進め、次の成果を本人が確認します。',
    sample: plan.requestConfirmation ? 'この仕事は5件に1件の確認対象です。今回の成果を確認してください。' : 'この仕事は5件に1件を確認します。今回も成果を開き、採否を記録できます。',
    paused: 'この組み合わせの新しい依頼は停止中です。Eveで工程を見直してください。',
  };
  return <p className={styles.note}>{copy[plan.mode]}</p>;
}

export function ParticipantReview({ owner, jobId, receiptId, resultText, review, plan, onRefresh }: {
  owner: string; jobId: string; receiptId: string; resultText: string; review: Review | null; plan: ReviewPlan; onRefresh: () => void;
}) {
  const [choice, setChoice] = useState<Decision | null>(null);
  const [reason, setReason] = useState<Reason | ''>('');
  const [edit, setEdit] = useState('');
  const [requireSourceNumbers, setSourceNumbers] = useState(false);
  const [notice, setNotice] = useState(''), [error, setError] = useState('');
  const [busy, setBusy] = useState(false), [confirmForget, setConfirmForget] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const retry = useRef<{ signature: string; operationId: string } | null>(null);
  useEffect(() => () => controller.current?.abort(), [owner, jobId, receiptId]);
  function select(value: Decision) {
    setChoice(value); setReason(review?.decision === value ? review.reason ?? '' : ''); setEdit('');
    setSourceNumbers(review?.requireSourceNumbers ?? false); setConfirmForget(false); setError(''); setNotice('');
  }
  async function submit(forget = false) {
    if (controller.current || (!forget && !choice)) return;
    const ctl = new AbortController();
    controller.current = ctl; setBusy(true); setError(''); setNotice('');
    try {
      if (forget) {
        await reviewRequest(owner, ctl.signal, { action: 'forgetReviews', jobId });
      } else {
        let editedHash: string | null = null;
        if (choice === 'edit') {
          const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(edit));
          editedHash = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
        }
        const fields = { action: 'review', jobId, receiptId, decision: choice, requireSourceNumbers, previousOperationId: review?.operationId ?? null,
          ...(choice === 'reject' && { reason }), ...(editedHash && { editedHash }) };
        const signature = JSON.stringify(fields);
        if (retry.current?.signature !== signature) retry.current = { signature, operationId: crypto.randomUUID() };
        if (ctl.signal.aborted) return;
        await reviewRequest(owner, ctl.signal, { ...fields, operationId: retry.current.operationId });
      }
      if (ctl.signal.aborted) return;
      retry.current = null; setChoice(null); setEdit(''); setReason(''); setConfirmForget(false);
      setNotice(forget ? 'この見本を削除しました。' : '採否を記録しました。'); onRefresh();
    } catch (err) {
      if (!ctl.signal.aborted) {
        setError(reviewError(err));
        if (err instanceof ReviewRequestError && err.status === 409) { setChoice(null); setEdit(''); onRefresh(); }
      }
    } finally { controller.current = null; if (!ctl.signal.aborted) setBusy(false); }
  }
  const canSave = choice === 'use' || (choice === 'reject' && reason !== '') || (choice === 'edit' && edit.trim() !== '' && edit !== resultText);
  return <section className={styles.review} aria-label="成果の採否">
    <h4>この成果をどう使いましたか？</h4>
    {review && <p>記録した採否　<strong>{decisions[review.decision]}</strong>{review.reason && '（' + reasons[review.reason] + '）'}</p>}
    <div className={styles.choices}>{(Object.keys(decisions) as Decision[]).map(value =>
      <button className={ui.secondary} type="button" key={value} aria-pressed={choice === value} disabled={busy} onClick={() => select(value)}>{decisions[value]}</button>)}</div>
    {choice && <fieldset className={styles.edit} disabled={busy}>
      <legend>見本帳に記録する内容</legend>
      {choice === 'edit' && <label>直して使った文章<textarea rows={4} maxLength={32000} value={edit} onChange={e => setEdit(e.target.value)} placeholder="直した版を貼り付ける" /></label>}
      {choice === 'reject' && <label>使わなかった理由<select value={reason} onChange={e => setReason(e.target.value as Reason | '')}>
        <option value="">理由を選んでください</option>{(Object.keys(reasons) as Reason[]).map(id => <option key={id} value={id}>{reasons[id]}</option>)}
      </select></label>}
      <p>{choice === 'edit' ? '元の成果の記録、採否、直した版を照合するための識別値を保存します。入力した文章はこの端末で処理します。' :
          choice === 'reject' ? '元の成果の記録、採否と選んだ理由を保存します。' : '元の成果の記録と「そのまま使う」を保存します。'}</p>
      <label className={styles.rule}><input type="checkbox" checked={requireSourceNumbers} onChange={e => setSourceNumbers(e.target.checked)} />今後の同じ種類の成果に原文の数値を残す</label>
      <div className={styles.choices}>
        <button className={ui.secondary} type="button" disabled={!canSave || busy} onClick={() => void submit()}>採否を記録する</button>
        <button className={ui.secondary} type="button" onClick={() => { setChoice(null); setEdit(''); }}>やめる</button>
      </div>
    </fieldset>}
    {review?.requireSourceNumbers && <p>有効な決まり　原文の数値を残す</p>}
    <ReviewPlanNotice plan={plan} />
    {review && !choice && (confirmForget ? <div className={styles.edit}>
      <p>この見本を今後の検収から外します。</p>
      <div className={styles.choices}><button className={ui.secondary} type="button" disabled={busy} onClick={() => void submit(true)}>この見本を削除する</button>
        <button className={ui.secondary} type="button" disabled={busy} onClick={() => setConfirmForget(false)}>戻る</button></div>
    </div> : <button className={ui.secondary} type="button" disabled={busy} onClick={() => setConfirmForget(true)}>この見本を外す</button>)}
    {notice && <output>{notice}</output>}{error && <p role="alert">{error}</p>}
  </section>;
}

export function ParticipantReviewBook({ owner, onRefresh }: { owner: string; onRefresh: () => void }) {
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), [owner]);
  async function act(erase: boolean) {
    if (controller.current) return;
    const ctl = new AbortController(); controller.current = ctl; setBusy(true); setError(''); setNotice('');
    try {
      if (erase) {
        await reviewRequest(owner, ctl.signal, { action: 'forgetReviews' });
        if (ctl.signal.aborted) return;
        setConfirm(false); setNotice('見本帳を空にしました。'); onRefresh();
      } else {
        const book = await reviewRequest<{ownerScope: string}>(owner, ctl.signal);
        if (ctl.signal.aborted) return;
        if (book.ownerScope !== owner) throw new ReviewRequestError('見本帳の所有者を確認できません。画面を更新してください。', 409);
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([JSON.stringify(book, null, 2)], {type:'application/json'}));
        link.href = url; link.download = 'noah-review-book.json'; link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice('見本帳を書き出しました。');
      }
    } catch (err) { if (!ctl.signal.aborted) setError(reviewError(err)); }
    finally { controller.current = null; if (!ctl.signal.aborted) setBusy(false); }
  }
  return <details className={styles.book}><summary>見本帳を管理する</summary>
    <p>自分の仕事の採否と参照先をまとめて保存できます。</p>
    {confirm ? <><p>すべての見本を削除して、今後の検収から外します。成果と元の検収番号は残ります。</p>
      <div className={styles.choices}><button className={ui.secondary} type="button" disabled={busy} onClick={() => void act(true)}>見本をすべて削除する</button><button className={ui.secondary} type="button" disabled={busy} onClick={() => setConfirm(false)}>戻る</button></div></> :
      <div className={styles.choices}><button className={ui.secondary} type="button" disabled={busy} onClick={() => void act(false)}>全部を書き出す</button><button className={ui.secondary} type="button" disabled={busy} onClick={() => setConfirm(true)}>見本帳を空にする</button></div>}
    {notice && <output>{notice}</output>}{error && <p role="alert">{error}</p>}
  </details>;
}
