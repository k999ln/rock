'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import type {
  NoahEnvironment,
  EnvironmentCandidate,
} from '@/lib/noah-environment';
import styles from './noah-workspace-panel.module.css';
type State = {
  ownerScope: string;
  revision: number;
  environment: NoahEnvironment;
  candidates: EnvironmentCandidate[];
  excluded: number;
  unknown: number;
};
export default function NoahEnvironmentSettings() {
  const [data, setData] = useState<State | null>(null),
    [draft, setDraft] = useState<NoahEnvironment | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function load(save = false) {
    if (busy || (save && (!data || !draft))) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/noah/environment', {
          ...(save
            ? {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  [OWNER_SCOPE_HEADER]: data!.ownerScope,
                },
                body: JSON.stringify({
                  revision: data!.revision,
                  environment: draft,
                }),
              }
            : {}),
          cache: 'no-store',
          signal: AbortSignal.timeout(20000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok || (save && v.ownerScope !== data!.ownerScope))
        throw Error(v.error || 'アカウントが変わりました。');
      setData(v);
      setDraft(v.environment);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : '候補を確認できません。');
    } finally {
      setBusy(false);
    }
  }
  const read = useCallback(async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/noah/environment', {
          cache: 'no-store',
          signal: AbortSignal.timeout(20000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok) throw Error(v.error);
      setData(v);
      setDraft(v.environment);
      setError('');
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : '候補を確認できません。');
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void read(), 0);
    return () => clearTimeout(timer);
  }, [read]);
  return (
    <section className={styles.panel}>
      <h2>使う環境に合う候補</h2>
      <p>
        選んだ環境と、Noahで確認できる実行方法を照合します。環境の選択は実行の許可にはなりません。
      </p>
      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(true);
          }}
        >
          <label>
            使う端末
            <select
              disabled={busy}
              value={draft.os}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  os: e.target.value as NoahEnvironment['os'],
                })
              }
            >
              {[
                ['unknown', '未指定'],
                ['mac', 'Mac'],
                ['windows', 'Windows'],
                ['linux', 'Linux'],
                ['android', 'Android'],
                ['ios', 'iPhone・iPad'],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            実行方法
            <select
              disabled={busy}
              value={draft.runtime}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  runtime: e.target.value as NoahEnvironment['runtime'],
                })
              }
            >
              {[
                ['any', '指定しない'],
                ['cloud', 'クラウド'],
                ['local-model', 'ローカルモデル'],
                ['codex', '本人のCodex'],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            費用の条件
            <select
              disabled={busy}
              value={draft.cost}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  cost: e.target.value as NoahEnvironment['cost'],
                })
              }
            >
              <option value="free">無料の実行枠のみ</option>
              <option value="existing-account">本人の既存契約も使う</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={draft.allowCloud}
              onChange={(e) =>
                setDraft({ ...draft, allowCloud: e.target.checked })
              }
            />
            入力をクラウドに送る候補も表示する
          </label>
          <button disabled={busy || !data}>環境を保存して候補を選ぶ</button>
        </form>
      )}
      <button disabled={busy} onClick={() => void load()}>
        保存した環境を読み直す
      </button>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <p>
            保存した環境の候補: {data.candidates.length}件。条件に合わない経路{' '}
            {data.excluded}件、対応条件が未確認の掲載 {data.unknown}件。
          </p>
          {!data.candidates.length && (
            <p>
              この条件で確認できる候補はありません。条件を変えるか、Agentの詳細で対応環境を確認してください。
            </p>
          )}
          {data.candidates.map((c) => (
            <article className={styles.review} key={c.id}>
              <Link href={c.href}>{c.name}</Link>
              <p>
                {c.state === 'compatible'
                  ? '対応する実行経路あり'
                  : '準備が必要'}{' '}
                · {c.reason}
              </p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
