'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import type { AutomationRecord } from '@/lib/noah-automation-store';
import type { NoahSchedule, ScheduleTarget } from '@/lib/noah-schedules';
import styles from './noah-workspace-panel.module.css';
type State = {
  ownerScope: string;
  enabled: boolean;
  target?: ScheduleTarget;
  items: AutomationRecord<NoahSchedule>[];
};
const labels = {
  active: '予定あり',
  paused: '停止中',
  attention: '確認が必要',
  completed: '終了',
};
export default function NoahSchedules({
  projectId,
  prompt = '',
  blocked = false,
}: {
  projectId?: string;
  prompt?: string;
  blocked?: boolean;
}) {
  const [data, setData] = useState<State | null>(null),
    [error, setError] = useState(''),
    [pending, setPending] = useState(false),
    [first, setFirst] = useState(''),
    [interval, setIntervalValue] = useState(0),
    [count, setCount] = useState(1),
    [consent, setConsent] = useState('');
  const generation = useRef(0),
    submission = useRef<{ key: string; id: string } | null>(null);
  const consentKey = JSON.stringify([
    prompt,
    first,
    interval,
    count,
    data?.target,
    data?.ownerScope,
  ]);
  const confirmed = consent === consentKey;
  const endpoint =
    '/api/noah/schedules' +
    (projectId ? '?project=' + encodeURIComponent(projectId) : '');
  const read = useCallback(async () => {
    const n = ++generation.current;
    try {
      const r = await fetch(endpoint, {
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok || !Array.isArray(v.items) || !v.ownerScope)
        throw Error(v.error || '予定を確認できません。');
      if (n === generation.current) {
        setData(v);
        setError('');
      }
    } catch (e) {
      if (n === generation.current) {
        setData(null);
        setError(e instanceof Error ? e.message : '予定を確認できません。');
      }
    }
  }, [endpoint]);
  useEffect(() => {
    const version = generation.current;
    const id = setTimeout(() => void read(), 0);
    return () => {
      clearTimeout(id);
      generation.current = version + 1;
    };
  }, [read]);
  async function act(operation: string, row?: AutomationRecord<NoahSchedule>) {
    if (!data || pending || blocked) return;
    setPending(true);
    setError('');
    try {
      let body: Record<string, unknown> = {
        id: row?.id,
        revision: row?.revision,
        action: operation,
        confirm: confirmed ? 'noah-schedule/1' : undefined,
      };
      if (operation === 'create') {
        const firstAt = new Date(first).getTime(),
          maxRuns = interval ? count : 1;
        const spec = {
          ...data.target,
          prompt,
          firstAt,
          intervalMs: interval,
          maxRuns,
          expiresAt: firstAt + Math.max(3600000, interval * (maxRuns - 1)),
          timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
        };
        const key = JSON.stringify(spec);
        if (submission.current?.key !== key)
          submission.current = { key, id: crypto.randomUUID() };
        body = { ...body, id: submission.current.id, revision: 0, spec };
      }
      const r = await fetch('/api/noah/schedules', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [OWNER_SCOPE_HEADER]: data.ownerScope,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(20000),
        }),
        v = (await r.json()) as State & { error?: string };
      if (!r.ok) throw Error(v.error || '予定を保存できません。');
      if (v.ownerScope !== data.ownerScope)
        throw Error('アカウントが変わりました。読み直してください。');
      submission.current = null;
      setConsent('');
      await read();
    } catch (e) {
      setError(e instanceof Error ? e.message : '予定を保存できません。');
    } finally {
      setPending(false);
    }
  }
  const items =
    data?.items.filter(
      (r) => !projectId || r.noahAutomation.value.spec.projectId === projectId,
    ) ?? [];
  return (
    <details className={styles.panel}>
      <summary>予定実行{items.length ? `（${items.length}件）` : ''}</summary>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={pending} onClick={() => void read()}>
        予定を読み直す
      </button>
      {data && !data.enabled && <p>予定実行の接続を準備しています。</p>}
      {projectId && data?.enabled && data.target && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act('create');
          }}
        >
          <p>
            今の入力を同じAgentに送ります。無料クラウドの枠内で、毎回、接続と許可を確認します。応答が不明な回は停止します。
          </p>
          <label>
            開始（{new Intl.DateTimeFormat().resolvedOptions().timeZone}）
            <input
              type="datetime-local"
              value={first}
              required
              onChange={(e) => {
                setFirst(e.target.value);
                setConsent('');
              }}
            />
          </label>
          <label>
            間隔
            <select
              value={interval}
              onChange={(e) => {
                setIntervalValue(Number(e.target.value));
                setConsent('');
              }}
            >
              <option value={0}>1回だけ</option>
              <option value={3600000}>1時間ごと</option>
              <option value={86400000}>24時間ごと</option>
              <option value={604800000}>7日ごと</option>
            </select>
          </label>
          {!!interval && (
            <label>
              最大回数
              <input
                type="number"
                min={1}
                max={100}
                value={count}
                onChange={(e) => {
                  setCount(Number(e.target.value));
                  setConsent('');
                }}
              />
            </label>
          )}
          <p>
            最大30日で終了します。停止中に過ぎた回は実行しません。受付済みの回はAgentの画面から確認できます。
          </p>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConsent(e.target.checked ? consentKey : '')}
            />
            入力・送信先・開始・間隔・回数を確認しました
          </label>
          <button
            disabled={
              !confirmed || !prompt.trim() || !first || pending || blocked
            }
          >
            予定を保存
          </button>
        </form>
      )}
      {items.map((row) => {
        const s = row.noahAutomation.value;
        return (
          <article className={styles.review} key={row.id}>
            <strong>
              {s.spec.name} · {labels[s.state]}
            </strong>
            <p>
              {s.state === 'active' && s.nextAt
                ? new Date(s.nextAt).toLocaleString()
                : '次の実行なし'}{' '}
              · {s.attempts}/{s.spec.maxRuns}回 · {s.spec.timeZone}
            </p>
            {s.error && <output>{s.error}</output>}
            <Link
              href={
                '/noah/discover/agent?' +
                new URLSearchParams({ id: s.spec.projectId })
              }
            >
              Agentで結果を確認
            </Link>
            {s.state === 'active' ? (
              <button disabled={pending} onClick={() => void act('pause', row)}>
                次の回から停止
              </button>
            ) : (
              s.state !== 'completed' && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) =>
                        setConsent(e.target.checked ? consentKey : '')
                      }
                    />
                    保存した入力・送信先・残り回数で再開する
                  </label>
                  <button
                    disabled={
                      pending ||
                      !confirmed ||
                      !!s.current ||
                      s.history[0]?.state === 'unknown'
                    }
                    onClick={() => void act('resume', row)}
                  >
                    再開
                  </button>
                </>
              )
            )}
            {s.state !== 'active' && !s.current && (
              <button
                disabled={pending}
                onClick={() => void act('delete', row)}
              >
                予定を削除
              </button>
            )}
          </article>
        );
      })}
    </details>
  );
}
