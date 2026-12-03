/* oxlint-disable next/no-html-link-for-pages -- Full-page navigation also abandons local drafts explicitly. */
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createEveAgent, prepareEveAgentPending, readEveAgentPending, reconcileEveAgentCreation, type EveAgentPending } from '@/lib/eve-agent-creation';
import type { SkyLibraryAgent } from '@/lib/sky-agent-library';
import { readOwnerScope } from '@/lib/owner-intent';
import type { NoahEveOverview, NoahEveRecord } from '@/lib/noah-eve-contract';
import styles from './noah-workspace.module.css';
type Overview = NoahEveOverview & {agents:SkyLibraryAgent[];record?:NoahEveRecord|null};
type PendingRun={id:string;agentId:string};
const pendingKey=(owner:string)=>`noah.eve-run.v1:${owner}`;
class NoahRequestError extends Error { constructor(message:string, readonly notSubmitted:boolean){super(message);} }
async function request(path:string,options:RequestInit={}) {
  const response=await fetch(path,{cache:'no-store',...options});
  const body=await response.json() as Record<string,unknown>;
  if(!response.ok)throw new NoahRequestError(response.status===401?'サインインしてください。':typeof body.error==='string'?body.error:'処理結果を確認できません。',body.code==='NOAH_EVE_NOT_SUBMITTED');
  return body;
}
export default function NoahWorkspace() {
  const [data,setData]=useState<Overview|null>(null),[selected,setSelected]=useState<SkyLibraryAgent|null>(null);
  const [name,setName]=useState('資料整理Agent'),[role,setRole]=useState('渡された資料を読み、決まったこと・未確定なこと・次の作業を、根拠とともに整理する。資料にないことは断定しない。');
  const [prompt,setPrompt]=useState(''),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [pendingAgent,setPendingAgent]=useState<EveAgentPending|null>(null),[pendingRun,setPendingRun]=useState<PendingRun|null>(null);
  const flight=useRef(false),generation=useRef(0),mounted=useRef(true),owner=useRef<string|null>(null);
  const load=useCallback(async(agentId?:string,runId?:string)=>{
    const token=++generation.current;
    try {
      const q=new URLSearchParams();if(agentId)q.set('agentId',agentId);if(runId)q.set('runId',runId);
      const result=await request(`/api/noah/eve?${q}`,owner.current?{headers:{'X-Rock-Owner-Scope':owner.current}}:{} ) as Overview;
      if(!mounted.current || token!==generation.current)return;
      const scope=readOwnerScope(result.ownerScope);if(!scope)throw new Error('保存先の本人を確認できません。');
      if(owner.current && owner.current!==scope)throw new Error('アカウントが変わりました。画面を開き直してください。');
      owner.current=scope;setData(result);setSelected(result.agents.find(a=>a.id===agentId)??null);
      setPendingAgent(readEveAgentPending(sessionStorage,scope));
      const raw=sessionStorage.getItem(pendingKey(scope));
      if(raw){const p=JSON.parse(raw) as PendingRun;if(!p || typeof p.id!=='string'|| !/^[a-f0-9-]{36}$/.test(p.id) || typeof p.agentId!=='string')throw new Error('保留中の実行を確認できません。');setPendingRun(p);}
      if(runId && result.record?.id===runId && result.record.run.state==='observed') {sessionStorage.removeItem(pendingKey(scope));setPendingRun(null);}
    }catch(e){if(mounted.current && token===generation.current){setError(e instanceof Error?e.message:'読み込めません。');setData(null);setSelected(null);}}
  },[]);
  const abandon=useCallback(()=>{mounted.current=false;generation.current++;},[]);
  useEffect(()=>{mounted.current=true;void load();return abandon;},[load,abandon]);
  async function action(fn:()=>Promise<void>) {
    if(flight.current)return;flight.current=true;setBusy(true);setError('');setNotice('');
    try{await fn();}catch(e){if(mounted.current)setError(e instanceof Error?e.message:'結果を確認してください。');}
    finally{flight.current=false;if(mounted.current)setBusy(false);}
  }
  async function save() {
    if(!owner.current || !data || pendingAgent)return;
    const scope=owner.current;
    const settings={name,instructions:role,provider:'openai-compatible' as const,model:data.connection.model??'eve',enabled:true};
    const creation={ownerScope:scope,id:crypto.randomUUID(),settings};
    const pending=await prepareEveAgentPending(creation);
    const result=await createEveAgent(fetch,creation,pending,sessionStorage);
    if(!mounted.current)return;
    if(result.state==='saved'){setNotice('Agentを保存しました。共通知能はEveです。');await load(result.agent.id);}
    else{setPendingAgent(readEveAgentPending(sessionStorage,scope));throw new Error(result.error);}
  }
  async function reconcileAgent() {
    if(!pendingAgent)return;
    const result=await reconcileEveAgentCreation(fetch,pendingAgent,sessionStorage);
    if(!mounted.current)return;
    if(result.state!=='saved')throw new Error(result.error);await load(result.agent.id);
  }
  async function bindCurrentEve() {
    if(!selected || !data?.connection.model || !owner.current)return;
    const {id,revision,sourceTool:_sourceTool,updatedAt:_updatedAt,source:_source,...settings}=selected;
    const response=await request('/api/sky/agents',{method:'PUT',headers:{'Content-Type':'application/json','X-Rock-Owner-Scope':owner.current},
      body:JSON.stringify({id,revision,settings:{...settings,provider:'openai-compatible',model:data.connection.model},create:false})});
    if(!response.agent)throw new Error('保存した接続設定を確認できません。');
    if(mounted.current){setNotice('現在のEve接続を新しいAgent版に保存しました。');setConsent(false);await load(id);}
  }
  async function run() {
    if(!owner.current || !selected || !data || !consent || !prompt.trim() || pendingRun)return;
    const pending={id:crypto.randomUUID(),agentId:selected.id};
    sessionStorage.setItem(pendingKey(owner.current),JSON.stringify(pending));
    if(sessionStorage.getItem(pendingKey(owner.current))!==JSON.stringify(pending))throw new Error('実行前の記録を保存できません。');
    setPendingRun(pending);
    const scope=owner.current;
    try { await request('/api/noah/eve',{method:'POST',headers:{'Content-Type':'application/json','X-Rock-Owner-Scope':scope},body:JSON.stringify({id:pending.id,agentId:selected.id,agentRevision:selected.revision,prompt,consent:true})}); }
    catch(e) {
      if(e instanceof NoahRequestError && e.notSubmitted && sessionStorage.getItem(pendingKey(scope))===JSON.stringify(pending)) {
        sessionStorage.removeItem(pendingKey(scope));if(mounted.current)setPendingRun(null);
      }
      throw e;
    }
    if(mounted.current)await load(selected.id,pending.id);
  }
  const cloud=data?.connection.state==='os_cloud_available';
  const real=data?.connection.state==='local_model_available';
  const ready=cloud||real||data?.connection.state==='local_test_available';
  return <main className={styles.page}>
    <header className={styles.header}><a href="/chat">Eveへ戻る</a><span>NOAH / AGENT STUDIO</span></header>
    <section className={styles.hero}><p>共通知能はEve。役割を組み合わせる。</p><h1>あなたのAgentを作る</h1><p>役割を保存し、Eveにつなぎ、使った量を確認します。</p></section>
    {error&&<p className={styles.error} role="alert">{error} <a href="/signin-with-chatgpt?return_to=%2Fnoah">サインイン</a></p>}
    {notice&&<output>{notice}</output>}
    <section className={styles.connection} aria-label="Eveの接続状態"><div><h2>Eveの接続</h2><p>{data?.connection.message??'接続状態を確認中…'}</p><strong>{cloud?'OSの既存クラウド':real?'実モデル接続（手元）':ready?'ローカル試験のみ':'クラウド未接続'}</strong></div>
      <div><p>モデル：{data?.connection.model??'未定'}</p><button disabled={!ready||busy} onClick={()=>void action(async()=>{await request('/api/noah/eve',{method:'POST',headers:{'Content-Type':'application/json','X-Rock-Owner-Scope':owner.current!},body:JSON.stringify({action:'check'})});if(mounted.current)setNotice('設定したモデルIDを接続先で確認しました。推論は開始していません。');})}>接続を確認</button></div></section>
    <div className={styles.columns}><section className={styles.card}><h2>1. Agentを作る</h2><form onSubmit={e=>{e.preventDefault();void action(save);}}><fieldset disabled={!data||busy||!!pendingAgent}>
      <label>名前<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>役割・使ってよい知識<textarea required rows={6} maxLength={1200} value={role} onChange={e=>setRole(e.target.value)}/></label>
      <p>記憶はこの依頼の入力だけ。Tool実行は含みません。役割と依頼をEveへ渡します。</p><button type="submit">Eveを使うAgentを保存</button></fieldset></form>
      {pendingAgent&&<button disabled={busy} onClick={()=>void action(reconcileAgent)}>保存結果を照合</button>}
      <h3>保存したAgent</h3><div className={styles.agents}>{data?.agents.filter(a=>a.source==='personal').map(a=><button key={a.id} disabled={busy} aria-pressed={selected?.id===a.id} onClick={()=>{setConsent(false);void action(()=>load(a.id));}}>{a.name}<small>版 {a.revision} · {a.model}</small></button>)}</div>
    </section><section className={styles.card}><h2>2. Eveで実行する</h2>{selected?<><h3>{selected.name}</h3><p>{selected.instructions}</p><p>保存版 {selected.revision} · {selected.model}</p>{ready&&(selected.model!==data.connection.model||selected.provider!=='openai-compatible')&&<button disabled={busy||!!pendingRun} onClick={()=>void action(bindCurrentEve)}>現在のEve接続をこのAgentへ保存</button>}</>:<p>保存したAgentを選んでください。</p>}
      {(selected?.requirements||selected?.attachment)&&<p>この担当にはToolや機器の接続条件があります。文章だけのEve試験では実行できません。</p>}
      <label>依頼と資料<textarea aria-label="Agentへの依頼" rows={6} maxLength={8000} value={prompt} disabled={busy||!!pendingRun} onChange={e=>{setPrompt(e.target.value);setConsent(false);}}/></label>
      <label className={styles.check}><input type="checkbox" checked={consent} disabled={!ready||busy||!!pendingRun} onChange={e=>setConsent(e.target.checked)}/>役割と依頼を、表示中のEve試験環境へ送信する</label>
      {ready&&<p>上限：1回 {data.connection.maxInputBytes} bytes・出力 {data.connection.maxOutputTokens} tokens、{cloud?'このUTC時間枠で':'この試験枠で'}合計 {data.connection.maxRuns} 回。失敗・結果不明も回数に含みます。</p>}
      <button disabled={!ready||!selected?.enabled||!!selected.requirements||!!selected.attachment||selected.provider!=='openai-compatible'||selected.model!==data?.connection.model||!consent||!prompt.trim()||busy||!!pendingRun} onClick={()=>void action(run)}>{busy?'処理中…':'このAgentでEveを使う'}</button>
      {pendingRun&&<p>実行ID {pendingRun.id}<br/>結果が不明な間は再送しません。<button disabled={busy} onClick={()=>void action(()=>load(pendingRun.agentId,pendingRun.id))}>実行結果を確認</button></p>}
    </section></div>
    <section className={styles.card} aria-label="Eveの使用量"><h2>3. 使用量と結果</h2><p>選択したAgentの全保存記録の合計です。履歴は最新50件を表示します。</p>
      <div className={styles.metrics}><div><span>クラウド実行</span><strong>{data?.totals?.cloudRuns??0} 回</strong><small>{cloud?'既存の無料Cloud':'クラウド未接続'}</small></div><div><span>試験の実測入力</span><strong>{data?.totals?.inputTokens??'—'}</strong><small>tokens</small></div><div><span>試験の実測出力</span><strong>{data?.totals?.outputTokens??'—'}</strong><small>tokens</small></div><div><span>料金</span><strong>{data?.totals?.chargeMinor===0?'US$0.00':'未確定'}</strong><small>{data?.totals?.chargeMinor===0?'観測済みの無料推論分':'請求額は未確認'}</small></div></div>
      {data?.totals&&<p>試験 {data.totals.runs} 件（手元の実モデル {data.totals.localModelRuns??0} 件） / 使用量確認済み {data.totals.measuredRuns} 件 / 未確認 {data.totals.unconfirmedRuns} 件。未確認分の使用量を0として計算しません。</p>}
      {data?.records?.map(r=><article className={styles.record} key={r.id}><h3>{r.run.agentName} · {r.run.state==='observed'?'応答・使用量を観測':r.run.state==='sending'?'送信済み・結果確認中':'結果・使用量が未確認'}</h3><p>{r.run.executionKind==='os-cloud'?'OSの既存クラウド':r.run.executionKind==='local-model'?'実モデル（手元）':'合成応答の接続試験'} · 版 {r.run.agentRevision} · {r.run.reportedModel??r.run.model} · {r.status==='cancelled'?'停止済み':'内容は未検収'}</p><p>{r.run.usage?`入力 ${r.run.usage.inputTokens} / 出力 ${r.run.usage.outputTokens} / 合計 ${r.run.usage.totalTokens} tokens · ${r.run.usage.elapsedMs} ms`:'使用量は未確認です。'}</p>{r.run.result&&<pre>{r.run.result}</pre>}{r.run.error&&<p>{r.run.error}</p>}<small>実行ID {r.id}</small></article>)}
    </section>
  </main>;
}
