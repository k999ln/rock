'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { OWNER_SCOPE_HEADER, readOwnerScope } from '@/lib/owner-intent';
import {
  emptyWorkspace,
  parseWorkspaceContent,
  workspaceChecks,
  workspaceContextHash,
  workspaceDigest,
  type NoahWorkspace,
  type WorkspaceContent,
  type WorkspaceFile,
  type WorkspaceReview,
} from '@/lib/noah-workspace';
import styles from './noah-workspace-panel.module.css';

type Summary = { id: string; title: string; revision: number; pending: number };
type Source = { id: string; revision: number; files: WorkspaceFile[] };
function download(value: string, name: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([value], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadFile(file: WorkspaceFile) {
  const url = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0))], {
        type: 'application/octet-stream',
      }),
    ),
    a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Review({
  review,
  content,
  disabled,
  onDirty,
  onUse,
  onSave,
}: {
  review: WorkspaceReview;
  content: WorkspaceContent;
  disabled: boolean;
  onDirty: (id: string, dirty: boolean) => void;
  onUse: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  const [corrected, setCorrected] = useState(review.corrected),
    [note, setNote] = useState(review.note),
    [confirmed, setConfirmed] = useState(false),
    [stale, setStale] = useState(true);
  useEffect(() => {
    let live = true;
    void workspaceContextHash(content).then((hash) => {
      if (live) setStale(hash !== review.contextSha256);
    });
    return () => {
      live = false;
    };
  }, [content, review.contextSha256]);
  const checks = workspaceChecks(content, {
    text: corrected,
    files: review.files,
  });
  const changed = corrected !== review.corrected || note !== review.note;
  useEffect(() => {
    onDirty(review.id, changed);
  }, [changed, onDirty, review.id]);
  return (
    <article className={styles.review}>
      <h4>
        {stale
          ? '条件が変わりました。再確認してください。'
          : review.state === 'owner_accepted'
            ? '本人が確認済み'
            : review.state === 'changes_requested'
              ? '修正待ち'
              : '要確認'}
      </h4>
      <p>
        元の仕事 {review.sourceWorkId.slice(0, 8)} · 版 {review.sourceRevision}
      </p>
      <details>
        <summary>受け取った原文とファイル</summary>
        <pre>{review.original}</pre>
        <ul>
          {review.files.map((f) => (
            <li key={f.name}>{f.name}</li>
          ))}
        </ul>
      </details>
      <label>
        修正した本文
        <textarea
          rows={7}
          value={corrected}
          maxLength={65536}
          disabled={disabled}
          onChange={(e) => {
            setCorrected(e.target.value);
            setConfirmed(false);
          }}
        />
      </label>
      <p>
        {corrected === review.original
          ? '原文から変更なし'
          : `原文 ${Array.from(review.original).length}文字 → 修正後 ${Array.from(corrected).length}文字`}
      </p>
      <ul>
        {checks.map((c, i) => (
          <li key={i}>
            {c.passed ? '一致' : '不一致'} ·{' '}
            {c.kind === 'includes'
              ? '含める'
              : c.kind === 'excludes'
                ? '含めない'
                : c.kind === 'maxChars'
                  ? '最大文字数'
                  : '必要なファイル'}
            : {c.value}
          </li>
        ))}
      </ul>
      {!checks.length && <p>自動照合する条件は未設定です。</p>}
      <p>
        条件の照合だけでは事実の正しさを確認できません。元の資料、価格・納期、未確認事項を見比べてください。
      </p>
      <label>
        修正理由・次に頼むこと
        <textarea
          rows={2}
          value={note}
          maxLength={2000}
          disabled={disabled}
          onChange={(e) => {
            setNote(e.target.value);
            setConfirmed(false);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={confirmed}
          disabled={disabled}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        事実と未確認事項を確認しました
      </label>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onSave({
              reviewId: review.id,
              corrected,
              note,
              state: 'changes_requested',
              confirmed: false,
            })
          }
        >
          修正待ちとして保存
        </button>
        <button
          type="button"
          disabled={disabled || !confirmed || checks.some((c) => !c.passed)}
          onClick={() =>
            onSave({
              reviewId: review.id,
              corrected,
              note,
              state: 'owner_accepted',
              confirmed: true,
            })
          }
        >
          本人確認を保存
        </button>
        <button
          type="button"
          disabled={
            changed || disabled || stale || review.state !== 'owner_accepted'
          }
          onClick={onUse}
        >
          修正した本文を次の資料にする
        </button>
        <button
          type="button"
          disabled={
            changed || disabled || stale || review.state !== 'owner_accepted'
          }
          onClick={() =>
            download(
              review.corrected,
              'reviewed-result.txt',
              'text/plain;charset=utf-8',
            )
          }
        >
          確認済みの本文を保存
        </button>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          download(corrected, 'edited-draft.txt', 'text/plain;charset=utf-8')
        }
      >
        修正中の本文を書き出す
      </button>
      <p>本人の確認だけでは外部へ送信しません。納品先での受領確認は別に行います。</p>
    </article>
  );
}
/** Shared across saved results and existing execution forms. Preparing never executes. */
type PanelProps = {
  blocked?: boolean;
  onBusy?: (busy: boolean) => void;
  initialId?: string;
  ownerScope?: string;
  request?: string;
  onPrepared?: (prompt: string) => void;
  source?: Source;
};
export default function NoahWorkspacePanel(props: PanelProps) {
  return (
    <WorkspacePanel
      key={(props.ownerScope ?? 'session') + ':' + (props.initialId ?? '')}
      {...props}
    />
  );
}
function WorkspacePanel({
  ownerScope,
  request = '',
  blocked = false,
  onBusy,
  initialId,
  onPrepared,
  source,
}: PanelProps) {
  const [opened, setOpened] = useState(Boolean(initialId));
  const initialLoaded = useRef(false);
  const [items, setItems] = useState<Summary[]>([]),
    [workspace, setWorkspace] = useState<NoahWorkspace | null>(null),
    [content, setContent] = useState<WorkspaceContent>(emptyWorkspace),
    [scope, setScope] = useState('');
  const [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [names, setNames] = useState<string[]>([]),
    [sourceNames, setSourceNames] = useState<string[]>([]),
    [includeText, setIncludeText] = useState(true),
    [deleteConfirm, setDeleteConfirm] = useState(false),
    [reviewEdits, setReviewEdits] = useState<Record<string, boolean>>({});
  useEffect(() => {
    onBusy?.(busy);
  }, [busy, onBusy]);
  useEffect(
    () => () => {
      onBusy?.(false);
    },
    [onBusy],
  );
  const reviewDirty = Object.values(reviewEdits).some(Boolean);
  const noteReviewEdit = useCallback(
    (id: string, dirty: boolean) =>
      setReviewEdits((v) => (v[id] === dirty ? v : { ...v, [id]: dirty })),
    [],
  );
  const session = useRef({ epoch: 0, scope: '', busy: false });
  const pending = useRef<{ key: string; body: Record<string, unknown> } | null>(
    null,
  );
  const api = useCallback(
    async (body?: Record<string, unknown>, id?: string) => {
      const epoch = session.current.epoch,
        pinned = session.current.scope;
      const r = await fetch(
        '/api/noah/workspaces' + (id ? '?id=' + encodeURIComponent(id) : ''),
        {
          cache: 'no-store',
          method: body ? 'POST' : 'GET',
          headers: {
            ...(pinned ? { [OWNER_SCOPE_HEADER]: pinned } : {}),
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
          signal: AbortSignal.timeout(25000),
        },
      );
      const data = (await r.json()) as {
        ownerScope: string;
        error?: string;
        ownerChanged?: boolean;
        items: Summary[];
        workspace: NoahWorkspace;
        prompt: string;
        deleted?: boolean;
      };
      if (epoch !== session.current.epoch) throw Error('STALE');
      if (
        r.status === 401 ||
        data.ownerChanged ||
        (r.ok && pinned && data.ownerScope !== pinned)
      ) {
        session.current = { epoch: epoch + 1, scope: '', busy: false };
        pending.current = null;
        setWorkspace(null);
        setContent(emptyWorkspace());
        setItems([]);
        setScope('');
        setDirty(false);
        setReviewEdits({});
        setNames([]);
        setSourceNames([]);
        setBusy(false);
        setNotice('');
        setError('アカウントが変わりました。仕事の一覧を読み直してください。');
        throw Error('OWNER_CHANGED');
      }
      if (!r.ok) throw Error(data.error || '資料を読み込めません。');
      if (
        !readOwnerScope(data.ownerScope) ||
        (pinned && data.ownerScope !== pinned)
      )
        throw Error('アカウントが変わりました。読み直してください。');
      session.current.scope = data.ownerScope;
      setScope(data.ownerScope);
      return data;
    },
    [],
  );
  const perform = useCallback(async (run: () => Promise<void>) => {
    if (session.current.busy) return;
    session.current.busy = true;
    setBusy(true);
    setError('');
    setNotice('');
    const epoch = session.current.epoch;
    try {
      await run();
    } catch (e) {
      if (epoch === session.current.epoch)
        setError(e instanceof Error ? e.message : '操作できません。');
    } finally {
      if (epoch === session.current.epoch) {
        session.current.busy = false;
        setBusy(false);
      }
    }
  }, []);
  const adopt = useCallback((w: NoahWorkspace) => {
    setWorkspace(w);
    setContent(w.content);
    setDirty(false);
    setReviewEdits({});
    setNames([]);
    setDeleteConfirm(false);
    setItems((list) => [
      {
        id: w.id,
        title: w.content.title,
        revision: w.revision,
        pending: w.reviews.filter((r) => r.state !== 'owner_accepted').length,
      },
      ...list.filter((i) => i.id !== w.id),
    ]);
  }, []);
  useEffect(() => {
    if (!opened) return;
    session.current = {
      epoch: session.current.epoch + 1,
      scope: ownerScope ?? '',
      busy: false,
    };
    const timer = setTimeout(() => {
      void perform(async () => {
        const data = await api();
        setItems(data.items);
        if (initialId && !initialLoaded.current) {
          adopt((await api(undefined, initialId)).workspace);
          initialLoaded.current = true;
        }
      });
    }, 0);
    return () => {
      clearTimeout(timer);
      session.current.epoch++;
    };
    // Each authenticated owner change creates a new session; in-flight replies cannot cross it.
  }, [ownerScope, api, perform, opened, initialId, adopt]);
  useEffect(() => {
    if (!dirty && !reviewDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, reviewDirty]);
  function edit(next: WorkspaceContent) {
    setContent(next);
    setDirty(true);
    setNotice('');
    setDeleteConfirm(false);
  }
  async function mutate(action: string, extra: Record<string, unknown> = {}) {
    const key = JSON.stringify({
      action,
      id: workspace?.id,
      revision: workspace?.revision,
      extra,
    });
    if (pending.current?.key !== key)
      pending.current = {
        key,
        body: {
          action,
          id: workspace?.id ?? crypto.randomUUID(),
          revision: workspace?.revision ?? 0,
          commandId: crypto.randomUUID(),
          ...extra,
        },
      };
    const data = await api(pending.current.body);
    pending.current = null;
    if (data.workspace) adopt(data.workspace);
    return data;
  }
  async function addFiles(files: File[]) {
    if (!files) return;
    const added = [];
    for (const f of Array.from(files)) {
      if (f.size > 65536) throw Error('資料1件は64KBまでです。');
      const bytes = new Uint8Array(await f.arrayBuffer());
      let binary = '';
      for (const b of bytes) binary += String.fromCharCode(b);
      added.push({
        name: f.name,
        base64: btoa(binary),
        bytes: bytes.length,
        sha256: await workspaceDigest(bytes),
        origin: 'owner' as const,
      });
    }
    const next = await parseWorkspaceContent({
      ...content,
      materials: [...content.materials, ...added],
    });
    next.materials = next.materials.map(
      (f) =>
        content.materials.find(
          (m) => m.name === f.name && m.sha256 === f.sha256,
        ) ?? f,
    );
    edit(next);
  }
  const disabled = busy || blocked || !scope;
  return (
    <details
      className={styles.panel}
      open={opened}
      onToggle={(event) => {
        if (event.target === event.currentTarget)
          setOpened(event.currentTarget.open);
      }}
    >
      <summary>仕事の資料・条件・検品</summary>
      <p>
        この仕事で使う資料と条件だけを本人用にWebへ保存します。保存した条件は次の依頼でも選べます。実行・外部への送信は依頼画面で確認します。
      </p>
      {error && <p role="alert">{error}</p>}
      {notice && <output>{notice}</output>}
      <button
        type="button"
        disabled={busy || dirty || reviewDirty}
        onClick={() =>
          void perform(async () => {
            const data = await api();
            setItems(data.items);
            if (workspace)
              adopt((await api(undefined, workspace.id)).workspace);
          })
        }
      >
        仕事の一覧を読み直す
      </button>
      <label>
        保存した仕事
        <select
          value={workspace?.id ?? ''}
          disabled={disabled || dirty || reviewDirty}
          onChange={(e) => {
            const id = e.target.value;
            void perform(async () => {
              if (id) adopt((await api(undefined, id)).workspace);
              else {
                setWorkspace(null);
                setContent(emptyWorkspace());
                setNames([]);
              }
            });
          }}
        >
          <option value="">新しい仕事</option>
          {items.map((w) => (
            <option key={w.id} value={w.id}>
              {w.title}
              {w.pending ? ` · 要確認 ${w.pending}` : ''}
            </option>
          ))}
        </select>
      </label>
      {(dirty || reviewDirty) && (
        <output>
          変更は未保存です。保存するか、書き出してから読み直してください。
        </output>
      )}
      <label>
        仕事の名前
        <input
          value={content.title}
          maxLength={100}
          disabled={disabled}
          onChange={(e) => edit({ ...content, title: e.target.value })}
        />
      </label>
      <label>
        目的・引き継ぐ条件
        <textarea
          value={content.brief}
          rows={3}
          maxLength={4000}
          disabled={disabled}
          onChange={(e) => edit({ ...content, brief: e.target.value })}
        />
      </label>
      <label>
        本人が確認した事実
        <textarea
          value={content.facts}
          rows={3}
          maxLength={4000}
          disabled={disabled}
          onChange={(e) => edit({ ...content, facts: e.target.value })}
        />
      </label>
      <label>
        まだ分からないこと・確認が必要なこと
        <textarea
          value={content.unknowns}
          rows={2}
          maxLength={2000}
          disabled={disabled}
          onChange={(e) => edit({ ...content, unknowns: e.target.value })}
        />
      </label>
      <fieldset>
        <legend>成果の確認条件</legend>
        {content.criteria.map((c, i) => (
          <div className={styles.actions} key={i}>
            <select
              aria-label={`条件${i + 1}の種類`}
              value={c.kind}
              disabled={disabled}
              onChange={(e) =>
                edit({
                  ...content,
                  criteria: content.criteria.map((v, n) =>
                    n === i
                      ? { ...v, kind: e.target.value as typeof c.kind }
                      : v,
                  ),
                })
              }
            >
              <option value="includes">含める文言</option>
              <option value="excludes">含めない文言</option>
              <option value="maxChars">最大文字数</option>
              <option value="file">必要なファイル名</option>
            </select>
            <input
              aria-label={`条件${i + 1}の値`}
              value={c.value}
              maxLength={200}
              disabled={disabled}
              onChange={(e) =>
                edit({
                  ...content,
                  criteria: content.criteria.map((v, n) =>
                    n === i ? { ...v, value: e.target.value } : v,
                  ),
                })
              }
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                edit({
                  ...content,
                  criteria: content.criteria.filter((_, n) => n !== i),
                })
              }
            >
              条件を外す
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={disabled || content.criteria.length >= 20}
          onClick={() =>
            edit({
              ...content,
              criteria: [...content.criteria, { kind: 'includes', value: '' }],
            })
          }
        >
          確認条件を追加
        </button>
      </fieldset>
      <label>
        資料を追加
        <input
          type="file"
          multiple
          disabled={disabled}
          onChange={(e) => {
            const f = Array.from(e.target.files ?? []);
            e.target.value = '';
            void perform(() => addFiles(f));
          }}
        />
      </label>
      <p>
        1件64KB・合計256KB・16件まで。TXT・MD・CSV・TSV・JSONは本文を依頼に渡せます。PDFや画像などは原本の保管・書き出しのみで、本文の読み取りは未対応です。
      </p>
      <ul className={styles.files}>
        {content.materials.map((f) => (
          <li key={f.name}>
            <label>
              <input
                type="checkbox"
                checked={names.includes(f.name)}
                disabled={
                  disabled || dirty || !/\.(txt|md|csv|tsv|json)$/i.test(f.name)
                }
                onChange={(e) =>
                  setNames(
                    e.target.checked
                      ? [...names, f.name]
                      : names.filter((n) => n !== f.name),
                  )
                }
              />
              {f.name} · {f.bytes} bytes ·{' '}
              {f.origin === 'agent'
                ? 'Agentの成果（事実は未確認）'
                : '本人の資料'}
            </label>
            <button
              type="button"
              disabled={disabled}
              onClick={() => downloadFile(f)}
            >
              原本を保存
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                edit({
                  ...content,
                  materials: content.materials.filter((m) => m.name !== f.name),
                })
              }
            >
              資料を外す
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={disabled || reviewDirty || !content.title.trim()}
          onClick={() =>
            void perform(async () => {
              await mutate(workspace ? 'save' : 'create', { content });
              setNotice('資料と条件を保存しました。');
            })
          }
        >
          資料と条件を保存
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            download(
              JSON.stringify(
                { schema: 'noah-workspace-export/1', content },
                null,
                2,
              ),
              'noah-workspace.json',
            )
          }
        >
          資料と条件を書き出す
        </button>
        <label>
          書き出した条件を読み込む
          <input
            type="file"
            accept=".json"
            disabled={disabled || dirty || reviewDirty}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file)
                void perform(async () => {
                  if (file.size > 1048576)
                    throw Error('ファイルは1MBまでです。');
                  const data = JSON.parse(await file.text());
                  if (data.schema !== 'noah-workspace-export/1')
                    throw Error('Noahの資料書き出しを選んでください。');
                  const parsed = await parseWorkspaceContent(data.content);
                  setWorkspace(null);
                  edit(parsed);
                  setNames([]);
                  setNotice(
                    '新しい仕事として読み込みました。保存前に内容を確認してください。',
                  );
                });
            }}
          />
        </label>
      </div>
      {onPrepared && (
        <>
          <button
            type="button"
            disabled={
              disabled || dirty || reviewDirty || !workspace || !request.trim()
            }
            onClick={() =>
              void perform(async () => {
                const data = await mutate('prepare', { request, names });
                onPrepared(data.prompt);
                setNotice(
                  '依頼欄に条件と選んだ資料を入れました。内容を確認して依頼してください。',
                );
              })
            }
          >
            条件と選んだ資料を依頼欄に入れる
          </button>
          <p>
            選択した資料は省略せず渡します。入力上限を超える場合は止めます。
          </p>
        </>
      )}
      {source && workspace && (
        <fieldset>
          <legend>この成果を検品・次の仕事に使う</legend>
          <label>
            <input
              type="checkbox"
              checked={includeText}
              disabled={disabled || dirty}
              onChange={(e) => setIncludeText(e.target.checked)}
            />
            本文を資料にも追加する
          </label>
          {source.files.map((f) => (
            <label key={f.name}>
              <input
                type="checkbox"
                checked={sourceNames.includes(f.name)}
                disabled={disabled || dirty}
                onChange={(e) =>
                  setSourceNames(
                    e.target.checked
                      ? [...sourceNames, f.name]
                      : sourceNames.filter((n) => n !== f.name),
                  )
                }
              />
              {f.name}を資料にも追加する
            </label>
          ))}
          <button
            type="button"
            disabled={disabled || dirty || reviewDirty}
            onClick={() =>
              void perform(async () => {
                await mutate('attach', {
                  sourceWorkId: source.id,
                  sourceRevision: source.revision,
                  names: sourceNames,
                  includeText,
                });
                setSourceNames([]);
                setNotice('元の成果を残し、検品記録を追加しました。');
              })
            }
          >
            この仕事に成果を取り込む
          </button>
        </fieldset>
      )}
      {workspace?.reviews.map((review) => (
        <Review
          key={review.id + ':' + workspace.revision}
          review={review}
          content={content}
          disabled={disabled || dirty}
          onDirty={noteReviewEdit}
          onUse={() =>
            void perform(async () => {
              await mutate('useReview', { reviewId: review.id });
              setNotice(
                '修正した本文を資料へ追加しました。次の依頼で選べます。',
              );
            })
          }
          onSave={(value) =>
            void perform(async () => {
              await mutate('review', value);
              setNotice('検品記録を保存しました。');
            })
          }
        />
      ))}
      {workspace && (
        <details>
          <summary>この仕事の資料を削除</summary>
          <p>
            保存した資料・条件・検品記録を削除します。元の実行結果は残ります。
          </p>
          <label>
            <input
              type="checkbox"
              disabled={disabled || dirty}
              checked={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.checked)}
            />
            この仕事の資料を削除する
          </label>
          <button
            type="button"
            disabled={disabled || dirty || reviewDirty || !deleteConfirm}
            onClick={() =>
              void perform(async () => {
                const id = workspace.id;
                await mutate('delete');
                setItems(items.filter((w) => w.id !== id));
                setWorkspace(null);
                setContent(emptyWorkspace());
                setNames([]);
                setDeleteConfirm(false);
                setNotice('資料を削除しました。');
              })
            }
          >
            削除する
          </button>
        </details>
      )}
    </details>
  );
}
