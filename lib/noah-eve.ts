import { discoverFreeCloudModels, freeCloudEnabled, runFreeCloudText, type FreeCloudRuntime } from './sky-free-cloud.ts';
import { skyRecurringUsage } from './sky-recurring-plan.ts';
import { assertSafeOutbound } from '../toolkits/spider-guard/detector.mjs';
import { readBoundedStream } from './bounded-stream.ts';
import { skyAgentLibraryStore } from './sky-agent-library-store.ts';
import { skyAgentSystem, type SkyLibraryAgent } from './sky-agent-library.ts';
import { workStore } from './work-store.ts';
import { applyWorkCommand, createWorkJob, WorkError, type WorkJob } from './workflow.ts';
import type { NoahEveConnection, NoahEveRecord, NoahEveRun } from './noah-eve-contract.ts';

type DB = Pick<D1Database, 'prepare' | 'batch'>;
export class NoahEveNotSubmitted extends WorkError { readonly code = 'NOAH_EVE_NOT_SUBMITTED'; }
export type EveRuntimeEnv = { EVE_RUNTIME_MODE?: string; EVE_LOCAL_TEST_PROFILE?: string; EVE_LOCAL_MODEL_PROFILE?: string; EVE_MODEL_BEARER_TOKEN?: string } & FreeCloudRuntime;
type Profile = { id: string; owner: string; baseUrl: string; model: string; expiresAt: number; maxRuns: number; maxInputBytes: number; maxOutputTokens: number; artifactSha256?: string; kind?: 'os-cloud' };
const message = 'Eveのクラウド実行先と使用上限は未定です。Agentは保存できます。';
export function eveProfile(env: EveRuntimeEnv, owner: string, now = Date.now()): Profile | null {
  // Reuse the OS's owner-bound free Cloud capability. Paid gates stay closed.
  if ((!env.EVE_RUNTIME_MODE || env.EVE_RUNTIME_MODE==='os-cloud') && freeCloudEnabled(env,owner)) {
    const hour=Math.floor(now/3600000);
    return {id:`os-cloud-${hour}`,owner,baseUrl:'https://text.pollinations.ai',model:'openai-fast',expiresAt:(hour+1)*3600000,maxRuns:8,maxInputBytes:12000,maxOutputTokens:256,kind:'os-cloud'};
  }
  const real = env.EVE_RUNTIME_MODE === 'local-model';
  const raw = real ? env.EVE_LOCAL_MODEL_PROFILE : env.EVE_LOCAL_TEST_PROFILE;
  if ((!real && env.EVE_RUNTIME_MODE !== 'local-test') || !raw) return null;
  if (real && !/^[a-f0-9]{64}$/.test(env.EVE_MODEL_BEARER_TOKEN ?? '')) return null;
  try {
    const p = JSON.parse(raw) as Profile;
    const url = new URL(p.baseUrl);
    if (Object.keys(p).sort().join(',') !== ['id','owner','baseUrl','model','expiresAt','maxRuns','maxInputBytes','maxOutputTokens',...(real?['artifactSha256']:[])].sort().join(',') ||
      (real && !/^[a-f0-9]{64}$/.test(p.artifactSha256 ?? '')) ||
      typeof p.id !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(p.id) || p.owner !== owner ||
      typeof p.model !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,119}$/.test(p.model) ||
      url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.pathname !== '/v1' || url.username || url.password || url.search || url.hash ||
      !Number.isSafeInteger(p.expiresAt) || p.expiresAt <= now || p.expiresAt > now + (real ? 1 : 24) * 3600000 ||
      !Number.isSafeInteger(p.maxRuns) || p.maxRuns < 1 || p.maxRuns > (real ? 8 : 20) ||
      !Number.isSafeInteger(p.maxInputBytes) || p.maxInputBytes < 1 || p.maxInputBytes > 12000 ||
      !Number.isSafeInteger(p.maxOutputTokens) || p.maxOutputTokens < 1 || p.maxOutputTokens > (real ? 256 : 1024)) return null;
    return p;
  } catch { return null; }
}
export function eveConnection(env: EveRuntimeEnv, owner: string, now = Date.now()): NoahEveConnection {
  const p = eveProfile(env, owner, now);
  return p ? {state:p.kind==='os-cloud'?'os_cloud_available':p.artifactSha256?'local_model_available':'local_test_available',model:p.model,profileId:p.id,executionKind:p.kind==='os-cloud'?'os-cloud':p.artifactSha256?'local-model':'local-test',maxRuns:p.maxRuns,maxInputBytes:p.maxInputBytes,maxOutputTokens:p.maxOutputTokens,expiresAt:p.expiresAt,
    message:p.kind==='os-cloud'?'RockstarOSの既存無料Cloudを使います。送信時に契約と無料対象を確認します。Eve専用adapterは未適用です。':p.artifactSha256?'手元の学習済みEve候補へ接続します。実モデルですが、品質は未合格・クラウドは未接続です。':'ローカルの接続試験環境です。クラウドの実利用・料金・モデル品質の受入ではありません。'} :
    {state:env.EVE_RUNTIME_MODE === 'cloud' ? 'deployment_pending':'unconfigured',model:null,profileId:null,executionKind:null,maxRuns:0,maxInputBytes:0,maxOutputTokens:0,expiresAt:null,message};
}
export function noahEveRecord(job: WorkJob): NoahEveRecord {
  if (!job.noahEve) throw new WorkError('Eveの実行記録がありません。',404);
  return {id:job.id,status:job.status,revision:job.revision,run:job.noahEve};
}
export async function noahEveHistory(db: DB, owner: string, agentId: string) {
  if (!await skyAgentLibraryStore(db,owner).get(agentId)) throw new WorkError('担当が見つかりません。',404);
  const where = "user_id=? AND json_extract(payload,'$.noahEve.agentId')=?";
  const rows = await db.prepare(`SELECT payload FROM work_jobs WHERE ${where} ORDER BY updated_at DESC,id DESC LIMIT 50`).bind(owner,agentId).all<{payload:string}>();
  const total = await db.prepare(`SELECT COUNT(*) AS runs,
    COALESCE(SUM(CASE WHEN json_extract(payload,'$.noahEve.executionKind') = 'os-cloud' THEN 1 ELSE 0 END),0) AS cloudRuns,
    COALESCE(SUM(CASE WHEN json_extract(payload,'$.noahEve.executionKind') = 'os-cloud' AND json_extract(payload,'$.noahEve.chargeMinor') IS NULL THEN 1 ELSE 0 END),0) AS cloudUnconfirmedRuns,
    COALESCE(SUM(CASE WHEN json_extract(payload,'$.noahEve.executionKind') = 'local-model' THEN 1 ELSE 0 END),0) AS localModelRuns,
    COALESCE(SUM(CASE WHEN json_extract(payload,'$.noahEve.usage') IS NOT NULL THEN 1 ELSE 0 END),0) AS measuredRuns,
    COALESCE(SUM(CASE WHEN json_extract(payload,'$.noahEve.usage') IS NULL THEN 1 ELSE 0 END),0) AS unconfirmedRuns,
    COALESCE(SUM(json_extract(payload,'$.noahEve.usage.inputTokens')),0) AS inputTokens,
    COALESCE(SUM(json_extract(payload,'$.noahEve.usage.outputTokens')),0) AS outputTokens,
    COALESCE(SUM(json_extract(payload,'$.noahEve.usage.totalTokens')),0) AS totalTokens FROM work_jobs WHERE ${where}`).bind(owner,agentId).first<{runs:number;cloudRuns:number;cloudUnconfirmedRuns:number;localModelRuns:number;measuredRuns:number;unconfirmedRuns:number;inputTokens:number;outputTokens:number;totalTokens:number}>();
  return {records:rows.results.map(r=>noahEveRecord(JSON.parse(r.payload) as WorkJob)),totals:{...total!,chargeMinor:total!.cloudRuns>0&&total!.cloudUnconfirmedRuns===0?0:null}};
}
async function boundedJson(response: Response) {
  if (!response.ok || !response.body) throw new WorkError('Eveの応答を確認できません。',502);
  const bytes = await readBoundedStream(response.body.getReader(),64000,()=>new WorkError('Eveの応答が上限を超えました。',502));
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as Record<string,unknown>;
}
function modelHeaders(profile: Profile, env: EveRuntimeEnv): Record<string,string> {
  return profile.artifactSha256 ? {Authorization:`Bearer ${env.EVE_MODEL_BEARER_TOKEN}`, 'X-Eve-Profile':profile.id} : {};
}
async function models(profile: Profile, fetcher: typeof fetch, env: EveRuntimeEnv) {
  if(profile.kind==='os-cloud'){
    if(!(await discoverFreeCloudModels(fetcher)).some(m=>m.model===profile.model))throw new WorkError('既存Cloudに無料対象モデルがありません。',409);
    return;
  }
  const data = await boundedJson(await fetcher(`${profile.baseUrl}/models`,{redirect:'error',signal:AbortSignal.timeout(5000),headers:modelHeaders(profile,env)}));
  if (!Array.isArray(data.data) || !data.data.some((m:unknown)=>m && typeof m==='object' && (m as {id?:unknown}).id===profile.model && (!profile.artifactSha256 || ((m as {eve_artifact_sha256?:unknown}).eve_artifact_sha256===profile.artifactSha256 && (m as {backend?:unknown}).backend==='mlx'))))
    throw new WorkError('設定したEveモデルを接続先で確認できません。',409);
}
export async function inspectNoahEve(env: EveRuntimeEnv, owner: string, fetcher: typeof fetch = fetch, db?: DB) {
  const profile=eveProfile(env,owner); if (!profile) throw new WorkError(message,503);
  if(profile.kind==='os-cloud' && (!db || (await skyRecurringUsage(db,owner)).reason!=='available'))throw new WorkError('OSのクラウド利用条件を確認してください。',403);
  await models(profile,fetcher,env);
  return {connection:eveConnection(env,owner),observedAt:Date.now(),inferencePerformed:false,modelIdentity:profile.kind==='os-cloud'?'provider_catalog_model':profile.artifactSha256?'pinned_artifact_reported':'reported_id_only'};
}
async function digest(value: unknown) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,'0')).join(''); }
function agentAllowed(agent: SkyLibraryAgent | null, revision: number, profile: Profile) {
  if (agent?.requirements || agent?.attachment)
    throw new NoahEveNotSubmitted('この担当にはToolや機器の接続条件があります。文章だけのEve試験では実行できません。',409);
  if (!agent || agent.revision !== revision || !agent.enabled || agent.source !== 'personal' || agent.provider !== 'openai-compatible' || agent.model !== profile.model)
    throw new NoahEveNotSubmitted('担当の版とEveの接続設定を確認してください。',409);
}
export async function runNoahEve(db: DB, owner: string, input: unknown, env: EveRuntimeEnv, fetcher: typeof fetch = fetch) {
  if (!input || typeof input!=='object' || Array.isArray(input)) throw new NoahEveNotSubmitted('依頼の形式を確認してください。');
  const v=input as Record<string,unknown>;
  if (Object.keys(v).sort().join(',')!==['id','agentId','agentRevision','prompt','consent'].sort().join(',') ||
    typeof v.id!=='string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v.id) ||
    typeof v.agentId!=='string' || !/^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/.test(v.agentId) || !Number.isSafeInteger(v.agentRevision) || Number(v.agentRevision)<1 ||
    typeof v.prompt!=='string' || !v.prompt.trim() || v.prompt.length>12000 || v.consent!==true) throw new NoahEveNotSubmitted('担当・依頼・送信への同意を確認してください。');
  const hash=await digest({agentId:v.agentId,agentRevision:v.agentRevision,prompt:v.prompt});
  const store=workStore(db), previous=await store.get(owner,v.id);
  if(previous) {
    if(previous.noahEve?.requestDigest!==hash) throw new WorkError('同じ実行IDの内容が変わっています。',409);
    return noahEveRecord(previous); // readback never sends again, even after configuration or agent edits
  }
  const profile=eveProfile(env,owner); if(!profile) throw new NoahEveNotSubmitted(message,503);
  const agent=await skyAgentLibraryStore(db,owner).get(v.agentId); agentAllowed(agent,Number(v.agentRevision),profile);
  const system=skyAgentSystem(agent!);
  const cloudPrompt=`役割と指示:\n${system}\n\n今回の依頼:\n${v.prompt}`;
  if(new TextEncoder().encode(profile.kind==='os-cloud'?cloudPrompt:system+v.prompt).byteLength>profile.maxInputBytes) throw new NoahEveNotSubmitted('役割と依頼の合計が入力上限を超えています。',413);
  try {
    if(profile.kind==='os-cloud' && (await skyRecurringUsage(db,owner)).reason!=='available')throw new WorkError('OSのクラウド利用条件を確認してください。',403);
    assertSafeOutbound({system,prompt:v.prompt}); await models(profile,fetcher,env); }
  catch { throw new NoahEveNotSubmitted('入力またはEveの接続を確認できません。推論は送信していません。',409); }
  const startedAt=Date.now(), monotonicStart=performance.now();
  const job=createWorkJob({id:v.id,templateId:'noah-eve-text',title:`${agent!.name}のEve実行`});
  job.noahEve={schema:'noah.eve-run/1',agentId:agent!.id,agentRevision:agent!.revision,agentName:agent!.name,requestDigest:hash,
    profileId:profile.id,model:profile.model,executionKind:profile.kind==='os-cloud'?'os-cloud':profile.artifactSha256?'local-model':'local-test',...(profile.artifactSha256?{artifactSha256:profile.artifactSha256}:{}),...(profile.kind==='os-cloud'?{providerJobId:crypto.randomUUID()}:{}),state:'sending',outputLimit:profile.maxOutputTokens,startedAt,chargeMinor:null,invoiceVerified:false};
  // One SQLite statement binds owner, Agent revision and the finite profile allowance to the send claim.
  const claim=await db.prepare(`INSERT INTO work_jobs(id,user_id,payload,revision,updated_at)
    SELECT ?,?,?,?,? WHERE ? > CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)
    AND EXISTS(SELECT 1 FROM sky_agent_settings WHERE owner_user_id=? AND id=? AND revision=? AND source_tool IS NULL AND json_extract(settings,'$.enabled')=1)
    AND (SELECT COUNT(*) FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.noahEve.profileId')=?) < ?
    ON CONFLICT(id) DO NOTHING`).bind(job.id,owner,JSON.stringify(job),job.revision,job.updatedAt,profile.expiresAt,owner,agent!.id,agent!.revision,owner,profile.id,profile.maxRuns).run();
  if(claim.meta.changes!==1) {
    const raced=await store.get(owner,job.id);
    if(raced?.noahEve?.requestDigest===hash) return noahEveRecord(raced);
    throw new NoahEveNotSubmitted('担当が更新されたか、接続試験の回数上限に達しました。',409);
  }
  let observation: Partial<NoahEveRun>;
  try {
    if(profile.kind==='os-cloud'){
      const child=await runFreeCloudText({db,owner,id:job.noahEve.providerJobId!,prompt:cloudPrompt,model:profile.model,consent:true,runtime:env,fetcher,maxOutputTokens:profile.maxOutputTokens});
      const r=child.freeCloud;
      if(r?.state!=='completed'||r.chargeMinor!==0||r.inputTokens===undefined||r.outputTokens===undefined)throw new WorkError('Cloud使用量を確認できません。',502);
      observation={state:'observed',finishReason:r.finishReason??'stop',responseId:r.providerResponseId,reportedModel:r.reportedModel,result:r.text,finishedAt:Date.now(),chargeMinor:0,costBasis:'anonymous-classic-free-tier',
        ...(r.finishReason==='length'?{error:'出力上限に達しました。使用量は観測済みですが、応答は途中です。'}:{}),
        usage:{inputTokens:r.inputTokens,outputTokens:r.outputTokens,totalTokens:r.inputTokens+r.outputTokens,elapsedMs:Math.max(0,Math.round(performance.now()-monotonicStart))}};
    } else {
    const body=await boundedJson(await fetcher(`${profile.baseUrl}/chat/completions`,{method:'POST',redirect:'error',signal:AbortSignal.timeout(profile.artifactSha256?115000:30000),headers:{'Content-Type':'application/json',...modelHeaders(profile,env),'Idempotency-Key':job.id},
      body:JSON.stringify({model:profile.model,messages:[{role:'system',content:system},{role:'user',content:v.prompt}],max_tokens:profile.maxOutputTokens,stream:false})}));
    const usage=body.usage as Record<string,unknown>|undefined;
    const choice=(body.choices as Array<{finish_reason?:unknown;message?:{content?:unknown;tool_calls?:unknown}}> | undefined)?.[0];
    if((profile.artifactSha256 && body.eve_artifact_sha256!==profile.artifactSha256) || body.model!==profile.model || typeof body.id!=='string' || !body.id || body.id.length>200 || !usage ||
      ![usage.prompt_tokens,usage.completion_tokens,usage.total_tokens].every(n=>Number.isSafeInteger(n) && Number(n)>=0) ||
      Number(usage.prompt_tokens)+Number(usage.completion_tokens)!==usage.total_tokens || Number(usage.completion_tokens)>profile.maxOutputTokens ||
      !choice || !['stop','length'].includes(String(choice.finish_reason)) || choice.message?.tool_calls || typeof choice.message?.content!=='string' || !choice.message.content.trim() || choice.message.content.length>24000)
      throw new WorkError('応答と使用量が一致しません。',502);
    observation={state:'observed',finishReason:choice!.finish_reason as 'stop'|'length',...(choice!.finish_reason==='length'?{error:'出力上限に達しました。使用量は観測済みですが、応答は途中です。'}:{}),responseId:body.id,result:choice.message.content,finishedAt:Date.now(),usage:{inputTokens:Number(usage.prompt_tokens),outputTokens:Number(usage.completion_tokens),totalTokens:Number(usage.total_tokens),elapsedMs:Math.max(0,Math.round(performance.now()-monotonicStart))}};
    }
  } catch {
    observation={state:'unconfirmed',error:'送信後の結果・使用量を確認できません。同じ依頼を再送せず、この実行IDで照合してください。',finishedAt:Date.now()};
  }
  // Keep late usage after cancellation without reviving the cancelled work or accepting its output.
  for(let attempt=0;attempt<3;attempt++) {
    const current=await store.get(owner,job.id);
    if(!current?.noahEve || current.noahEve.requestDigest!==hash) throw new WorkError('実行記録の照合が必要です。',409);
    if(current.noahEve.state!=='sending') return noahEveRecord(current);
    let next: WorkJob={...current,noahEve:{...current.noahEve,...observation,...(current.status==='cancelled'?{result:undefined}:{})}};
    if(observation.state==='observed' && current.status==='active') next=applyWorkCommand(next,{id:job.id,action:'record',stepId:'generate',tool:'noah-eve-text',outcome:'passed',transport:'browser',sample:false,durationMs:observation.usage!.elapsedMs},current.revision);
    else next={...next,revision:current.revision+1,updatedAt:new Date().toISOString()};
    if(await store.update(owner,next,current.revision)) return noahEveRecord(next);
  }
  throw new WorkError('結果の保存を照合してください。再送はしません。',409);
}
