import { env } from 'cloudflare:workers';
import { database, requestUser } from '@/lib/fund-store';
import { ownerScopeFor, rejectChangedOwner, OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import { authorizeRemoteAiRequest, RemoteAiGuardError } from '@/lib/remote-ai-guard';
import { rockstarServiceScopeAllowed, missingRockstarServiceScope } from '@/lib/rockstar-service-access';
import { readBoundedStream } from '@/lib/bounded-stream';
import { skyAgentLibraryStore } from '@/lib/sky-agent-library-store';
import { NoahEveNotSubmitted, eveConnection, inspectNoahEve, noahEveHistory, noahEveRecord, runNoahEve, type EveRuntimeEnv } from '@/lib/noah-eve';
import { workStore } from '@/lib/work-store';
import { WorkError } from '@/lib/workflow';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
function failure(error:unknown) {
  if(error instanceof NoahEveNotSubmitted)return json({error:error.message,code:error.code},error.status);
  if(error instanceof WorkError) return json({error:error.message},error.status);
  if(error instanceof RemoteAiGuardError) return json({error:'本人認証・操作権限を確認してください。'},error.status);
  if(error instanceof Error && ['UNAUTHORIZED','ORIGIN'].includes(error.message)) return json({error:'サインインして、この画面から操作してください。'},error.message==='ORIGIN'?403:401);
  return json({error:'接続または保存状態を確認できません。実行IDで結果を照合してください。'},503);
}
export async function GET(request:Request) {
  try {
    const db=database(), owner=await requestUser(request), url=new URL(request.url);
    const changed=await rejectChangedOwner(request,owner); if(changed)return changed;
    const agentId=url.searchParams.get('agentId'), runId=url.searchParams.get('runId');
    if(runId && !/^[a-f0-9-]{36}$/.test(runId))throw new WorkError('実行IDを確認してください。');
    const job=runId?await workStore(db).get(owner,runId):null;
    return json({ownerScope:await ownerScopeFor(owner),connection:eveConnection(env as EveRuntimeEnv,owner),agents:await skyAgentLibraryStore(db,owner).list(),
      ...(agentId?await noahEveHistory(db,owner,agentId):{}),...(runId?{record:job?.noahEve?noahEveRecord(job):null}:{})});
  } catch(error) {return failure(error);}
}
export async function POST(request:Request) {
  try {
    if(request.headers.get('origin')!==new URL(request.url).origin) throw new WorkError('この画面から操作してください。',403);
    const db=database(), owner=await authorizeRemoteAiRequest(request,'noah-eve',db);
    if(!request.headers.has(OWNER_SCOPE_HEADER))throw new WorkError('保存先の本人確認が必要です。',403);
    const changed=await rejectChangedOwner(request,owner);if(changed)return changed;
    const runtime=env as EveRuntimeEnv & {ROCKSTAR_SERVICE_ENTITLEMENTS_REQUIRED?:string};
    if(!await rockstarServiceScopeAllowed(db,owner,'rockstaros_access',runtime.ROCKSTAR_SERVICE_ENTITLEMENTS_REQUIRED,env,request))return missingRockstarServiceScope('RockstarOS');
    const reader=request.body?.getReader();if(!reader)throw new WorkError('入力がありません。');
    const value=JSON.parse(new TextDecoder().decode(await readBoundedStream(reader,28000,()=>new WorkError('入力が長すぎます。',413)))) as Record<string,unknown>;
    if(value && Object.keys(value).length===1 && value.action==='check') return json(await inspectNoahEve(runtime,owner,undefined,db));
    return json({record:await runNoahEve(db,owner,value,runtime)});
  }catch(error){return failure(error);}
}
