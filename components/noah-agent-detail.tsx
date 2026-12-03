'use client';
/* oxlint-disable next/no-html-link-for-pages -- API downloads and external apps require document navigation. */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { aniccaAgent } from '@/lib/noah-agent-upload';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import type { NoahUpload } from '@/lib/noah-agent-store';
import { adapterLabels } from './noah-agent-catalog';
import { permissionLabels } from './noah-agent-upload-form';
import styles from './noah-agent-catalog.module.css';
import { NOAH_COVER_TYPES, noahPrivateCoverUrl } from '@/lib/noah-cover';
import NoahDetailTemplate from './noah-detail-template';
import NoahLocalConnectionPanel from './noah-local-connection';
import NoahLaunch from './noah-launch';
import NoahEngineeringMcpTrial from './noah-engineering-mcp-trial';
import NoahManagedInstallation from './noah-managed-installation';
import { NoahInviteManager } from './noah-invites';
import { NOAH_TEST_MANIFEST_SHA256 } from '@/lib/noah-local-connection';
import { isNoahTrainingPlugin, NOAH_TRAINING_PROJECT } from '@/lib/noah-training-plugin';
import NoahProviderRunner from './noah-provider-runner';
export default function NoahAgentDetail({ id, remote = false, engineering = false }: { id: string; remote?: boolean; engineering?: boolean }) {
  const router = useRouter(), builtin = id === 'anicca';
  const [upload, setUpload] = useState<NoahUpload | null>(null), [scope, setScope] = useState('');
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [pending, setPending] = useState(false);
  const [launchUrl, setLaunchUrl] = useState(''), [attempt, setAttempt] = useState(0), [confirmDelete, setConfirmDelete] = useState(false);
  const [retryCover, setRetryCover] = useState<File | null>(null);
  const [retrySource, setRetrySource] = useState<File | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    if (builtin) return () => controller.abort();
    fetch(`/api/noah/agents/${id}`, { cache: 'no-store', signal: controller.signal }).then(async r => {
      const data = await r.json() as { agent: NoahUpload; ownerScope: string; error?: string }; if (!r.ok) throw new Error(data.error || '取得できません。');
      if (!controller.signal.aborted) { setUpload(data.agent); setScope(data.ownerScope); }
    }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [id, builtin, attempt]);
  const m = builtin ? aniccaAgent : upload?.manifest;
  const testConnection = upload?.manifestSha256 === NOAH_TEST_MANIFEST_SHA256;
  const trainingPlugin = upload?.uploadState === 'ready' && isNoahTrainingPlugin(m);
  async function connect() {
    if (!m || pending || (upload && upload.uploadState !== 'ready')) return;
    setPending(true); setError(''); setMessage(''); setLaunchUrl('');
    try {
      if (m.adapter === 'source') { setMessage('コードを保存しました。実行方式と必要な環境の設定が必要です。'); return; }
      if (m.adapter === 'web') { setLaunchUrl(m.endpointUrl!); setMessage('専用画面でサインインや必要な設定を行ってください。実行状態はAgent側で確認できます。'); return; }
      const url = m.adapter === 'local_app' ? '/__noah/local-apps/anicca/connect' : m.adapter === 'mcp_http' ? '/api/sky/mcp/inspect' : '/api/sky/a2a-agents';
      const payload = m.adapter === 'local_app' ? {} : m.adapter === 'mcp_http' ? { endpointUrl: m.endpointUrl } : { origin: new URL(m.endpointUrl!).origin };
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({ error: 'この接続は対応するPCホストで利用してください。' })) as { error?: string; url: string; status: string; toolCount: number; message?: string; agent: { agentName: string } };
      if (!response.ok) throw new Error(data.error || '接続できませんでした。');
      if (m.adapter === 'local_app') {
        if (data.url !== 'http://127.0.0.1:18791') throw new Error('起動先を確認できません。');
        setLaunchUrl(data.url); setMessage('このMacで初期設定画面が起動しました。業務アカウントやモデルの設定を続けてください。');
      } else if (m.adapter === 'mcp_http') {
        setMessage(data.status === 'ready' ? `MCPの接続を確認しました。${data.toolCount}個のToolがあります。Eveで実行するには、Tool定義と権限の登録・審査が必要です。` : data.message || '接続先で認証・設定が必要です。');
      } else { setMessage(`${data.agent.agentName}のAgent Cardを登録しました。業務実行には対応するTool定義と実行許可の設定が必要です。`); }
    } catch (e) { setError(e instanceof Error ? e.message : '接続できませんでした。'); }
    finally { setPending(false); }
  }
  async function disconnectLocal() {
    setPending(true); setError('');
    try { const r = await fetch('/__noah/local-apps/anicca/disconnect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error('停止を確認できませんでした。'); setLaunchUrl(''); setMessage('Noahから起動した初期設定画面を停止しました。');
    } catch (e) { setError((e as Error).message); } finally { setPending(false); }
  }
  async function remove() {
    if (!scope || pending) return; setPending(true); setError('');
    try {
      if (testConnection) {
        const stopped = await fetch(`/__noah/connections/${id}/disconnect`, { method: 'POST', headers: { 'Content-Type': 'application/json', [OWNER_SCOPE_HEADER]: scope }, body: '{}' });
        if (!stopped.ok) throw new Error('テストAgentの停止を確認してから削除してください。');
      }
      const r = await fetch(`/api/noah/agents/${id}`, { method: 'DELETE', headers: { [OWNER_SCOPE_HEADER]: scope } }); const d = await r.json() as { error?: string }; if (!r.ok) throw new Error(d.error); router.push('/noah/saved?tab=agents'); }
    catch (e) { setError((e as Error).message); } finally { setPending(false); }
  }
  async function retryUpload() {
    if (!upload || !scope || (upload.original && !retrySource) || (!retrySource && !retryCover) || pending) return;
    setPending(true); setError('');
    try {
      const form = new FormData(); form.set('id', upload.id); form.set('manifest', JSON.stringify(upload.manifest)); form.set('rightsConfirmed', 'true');
      if (retrySource) form.set('source', retrySource);
      if (retryCover) form.set('cover', retryCover);
      const response = await fetch('/api/noah/agents', { method: 'POST', headers: { [OWNER_SCOPE_HEADER]: scope }, body: form });
      const data = await response.json() as { agent: NoahUpload; error?: string };
      if (!response.ok) throw new Error(data.error || 'ファイルを保存できません。');
      setUpload(data.agent); setRetrySource(null); setRetryCover(null); setMessage('ファイルの保存が完了しました。');
    } catch (e) { setError((e as Error).message); } finally { setPending(false); }
  }
  const content = <div className={engineering ? styles.formPage : `${styles.page} ${styles.formPage}`}>
    {!engineering && <nav className={styles.nav}><Link href="/noah/explore">← Agent一覧</Link><Link href="/noah/saved?tab=agents">自分のAgent</Link></nav>}
    {error && <div role="alert" className={styles.error}>{error} {!m && <button onClick={() => setAttempt(n => n + 1)}>再試行</button>}</div>}
    {!m && !error && <output>読み込んでいます…</output>}
    {m && <>
      <div className={styles.facts}><div><small>接続方式</small><strong>{builtin ? '背景実行・本人Codex接続' : m.runtime ? 'ターミナル用テンプレート' : testConnection ? 'テストAgent接続' : adapterLabels[m.adapter]}</strong></div><div><small>作者 / 版</small><strong>{m.author} / {m.version}</strong></div><div><small>実行する場所</small><strong>{builtin || m.runtime ? 'このMacの隔離環境' : testConnection ? 'クラウド / このMac' : m.adapter === 'source' ? '未設定' : m.adapter === 'local_app' ? '隔離環境の対応待ち' : '接続先のサービス'}</strong></div></div>
      {testConnection && upload?.uploadState === 'ready' && <NoahLocalConnectionPanel key={id + scope} id={id} ownerScope={scope} />}
      {builtin && !remote && <NoahManagedInstallation key={id} id={id} />}
      <section className={styles.notice}><h2>利用条件</h2>{!builtin && !engineering && upload?.uploadState === 'ready' && <p><Link href={`/noah/outbox?agent=${id}`}>このAgentの情報を送る →</Link></p>}<p>{m.priceNote}</p><p>必要な権限：{m.permissions.map(p => permissionLabels[p]).join('、') || '申告なし'}</p><p>ライセンス：{m.license}</p>
        {m.endpointUrl && <p>{testConnection ? '元の登録URL（テストでは使用しません）' : '接続先'}：<a href={m.endpointUrl} target="_blank" rel="noopener noreferrer">{m.endpointUrl}</a></p>}
        {m.sourceUrl && <p><a href={m.sourceUrl} target="_blank" rel="noopener noreferrer">ソースを見る ↗</a></p>}
      </section>
      {upload?.uploadState === 'pending' ? <div className={styles.notice}><p>ファイルの保存が未完了です。登録時と同じファイルで再試行できます。</p>
        {upload.original && <label>再送する原本ファイル · {upload.original.name}<input type="file" disabled={pending} onChange={e => setRetrySource(e.target.files?.[0] || null)} /></label>}
        {m.cover && <label>未保存のカバーを再送<input type="file" accept={NOAH_COVER_TYPES.join(',')} disabled={pending} onChange={e => setRetryCover(e.target.files?.[0] || null)} /></label>}
        <button disabled={Boolean(upload.original && !retrySource) || (!retrySource && !retryCover) || pending} onClick={() => void retryUpload()}>アップロードを再試行</button></div> :
        !trainingPlugin && !testConnection && !builtin && m.adapter !== 'source' && <div className={styles.actions}><button className={styles.primary} disabled={pending} onClick={() => void connect()}>{pending ? '確認しています…' : engineering && m.adapter !== 'web' ? '接続を試す' : '接続する'}</button>
          {launchUrl && <a className={styles.primary} href={launchUrl} target="_blank" rel="noopener noreferrer">{m.adapter === 'local_app' ? 'Aniccaの設定画面を開く ↗' : 'Agentを使う ↗'}</a>}
          {launchUrl && m.adapter === 'local_app' && <button disabled={pending} onClick={() => void disconnectLocal()}>設定画面を停止</button>}</div>}
      {trainingPlugin && scope && <NoahProviderRunner key={id + scope} projectId={NOAH_TRAINING_PROJECT} />}
      {engineering && m.adapter === 'mcp_http' && upload?.uploadState === 'ready' && scope && <NoahEngineeringMcpTrial key={id + scope} id={id} ownerScope={scope} />}
      {engineering && m.adapter === 'source' && upload?.uploadState === 'ready' && (m.runtime && upload.source
        ? <NoahLaunch key={id + scope} engineeringAgentId={id} expectedOwnerScope={scope} />
        : <p className={styles.notice}>この版を動かすには、起動ファイルを含むコードと実行設定が必要です。「自分のAgentを作る」で、NodeまたはPythonのテンプレートから登録できます。</p>)}
      {remote && !engineering && (builtin || m.runtime) && <p><Link href={m.runtime ? `/noah/engineering?step=test&agent=${id}#engineering-work` : `/noah/activity?agent=${id}`}>自分のMacを選んで接続・実行</Link></p>}
      {!remote && m.adapter === 'source' && (m.runtime && upload?.uploadState === 'ready' ? <NoahManagedInstallation key={id + scope} id={id} terminal /> : <p className={styles.notice}>コードを保存しています。実行方式と必要な環境の準備が完了すると接続できます。</p>)}
      {message && <output className={styles.notice}>{message}</output>}
      
        {upload?.processing && <section className={styles.notice}><h3>{{ refactored: 'リファクタして保存しました', unchanged: '変更なしで保存しました', unsupported: '自動整理の対象外・原本を保存', failed: '整理・検証を完了できず・原本を保存' }[upload.processing.status]}</h3><p>{upload.processing.message}</p>
          {upload.processing.changes.length > 0 && <details><summary>変更内容を見る（{upload.processing.changes.length}件）</summary>{upload.processing.changes.map((c, i) => <div key={i}><p>{c.file && `${c.file} · `}{c.line}行目 · {c.rule === 'agent-refactor' ? 'Agentによる整理・固定テスト確認済み' : 'booleanを返す条件分岐'}</p><p>変更前</p><pre>{c.before}</pre><p>変更後</p><pre>{c.after}</pre></div>)}</details>}
          {upload.processing.files && <details><summary>ファイル別の処理結果</summary>{upload.processing.files.map(f => <p key={f.name}>{f.name} · {f.message}</p>)}</details>}
          {upload.processing.spider && <div>
            <h3>Spiderの検査結果</h3>
            <p>確認箇所：変更前 {upload.processing.spider.before.counts.total}件 → 保存版 {upload.processing.spider.after.counts.total}件</p>
            <p>{upload.processing.spider.after.coverageLimited ? '検査できていない範囲があります。原本を保持して確認が必要です。' : upload.processing.spider.after.counts.total ? '未解決の確認箇所があります。掲載前に内容を確認してください。' : '対応する静的ルールでは検知なし。動作・安全性・掲載の合格を示すものではありません。'}</p>
            {upload.processing.spider.after.findings.length > 0 && <details><summary>確認する箇所を見る</summary>{upload.processing.spider.after.findings.map((finding, i) => <div key={i}><p>{finding.file} · {finding.line}行目 · {finding.title}</p><p>{finding.remediation}</p></div>)}</details>}
            {upload.processing.spider.after.coverageLimited && <details><summary>検査できなかった範囲</summary>{upload.processing.spider.after.files.filter(file => file.reason).map((file, i) => <p key={i}>{file.name} · {file.reason}</p>)}</details>}
          </div>}
          <small>処理器: {upload.processing.engine} · 実行・公開の合格ではありません。</small>
        </section>}
      {upload && !engineering && <section className={styles.notice}><h2>登録したファイル</h2><p>{upload.source ? `${upload.source.name} · ${(upload.source.bytes / 1024).toFixed(1)} KiB` : '接続先と定義を保存しています。'}</p>
        <p><Link href={`/noah/usage?scope=publisher&agent=${encodeURIComponent(`noah-upload:${upload.id}`)}`}>このAgentの利用状況を見る →</Link></p>
        <details><summary>外部Agentから利用状況を送る</summary><p>サーバー側の報告キーは <code>noah-upload:{upload.id}</code>。既存の開発者キーと利用報告APIを使います。<Link href="/sky/publish">開発者キーの管理</Link></p><p>接続だけでは使用量は届きません。作者がAgentの実行完了・失敗時に報告処理を組み込みます。</p></details>

        <div className={styles.actions}>{upload.source && upload.uploadState === 'ready' && <a href={`/api/noah/agents/${id}/source`}>保存したコード・ファイルをダウンロード</a>}
          {upload.original && <a href={`/api/noah/agents/${id}/source?variant=original`}>元コード・原本をダウンロード</a>}</div>
        {upload.original && <details><summary>コードの照合情報</summary><code className={styles.digest}>原本 SHA-256: {upload.original.sha256}</code><code className={styles.digest}>保存版 SHA-256: {upload.source?.sha256}</code></details>}
        <details><summary>定義・照合情報</summary><code className={styles.digest}>SHA-256: {upload.manifestSha256}</code><pre>{JSON.stringify(m, null, 2)}</pre></details>
        <p><Link href="/noah/publisher">マーケットへの掲載を申請する →</Link></p>
        <p className={styles.muted}>掲載申請は別途入力・審査が必要です。本人用ファイルは自動公開されません。</p>
        {!confirmDelete ? <button onClick={() => setConfirmDelete(true)}>自分の一覧から削除</button> : <div className={styles.actions}><span>この登録を削除します。外部Agent本体は停止しません。</span><button disabled={pending} onClick={() => void remove()}>削除する</button><button onClick={() => setConfirmDelete(false)}>戻る</button></div>}
      </section>}
      {!engineering && upload?.uploadState === 'ready' && scope && <NoahInviteManager key={`${id}/${scope}`} agentId={id} scope={scope} hasSource={Boolean(upload.source)} hasRuntime={Boolean(upload.manifest.runtime)} />}
    </>}
  </div>;
  return !engineering && m ? <NoahDetailTemplate id={id} mediaId={trainingPlugin ? NOAH_TRAINING_PROJECT : id}
    name={m.name} provider={m.author} summary={m.summary} privateAgent
    cover={m.cover && upload?.uploadState === 'ready' ? { type: m.cover.type, url: noahPrivateCoverUrl(id) } : undefined}
    meta={<span>{m.priceNote}</span>}>{content}</NoahDetailTemplate> : content;
}
