import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openMonthlySandboxDatabase} from '../scripts/sky-monthly-sandbox-db.mjs';
import {skyAgentLibraryStore} from '../lib/sky-agent-library-store.ts';
import {defaultSkyAgentSettings} from '../lib/sky-agent-library.ts';
import {eveConnection,eveProfile,inspectNoahEve,runNoahEve,noahEveHistory} from '../lib/noah-eve.ts';
import {workStore} from '../lib/work-store.ts';
import {applyWorkCommand} from '../lib/workflow.ts';
const owner='noah-fixture-owner';
export async function fixture(t,{maxRuns=3}={}) {
 const db=openMonthlySandboxDatabase();t.after(()=>db.close());
 const profile={id:'local-fixture-v1',owner,baseUrl:'http://127.0.0.1:4444/v1',model:'eve-fixture',expiresAt:Date.now()+3600000,maxRuns,maxInputBytes:12000,maxOutputTokens:64};
 const env={EVE_RUNTIME_MODE:'local-test',EVE_LOCAL_TEST_PROFILE:JSON.stringify(profile)};
 const agent=await skyAgentLibraryStore(db,owner).save(randomUUID(),0,{...defaultSkyAgentSettings('資料整理Agent','資料の事実と未確定事項を整理する。'),provider:'openai-compatible',model:profile.model},true);
 const input={id:randomUUID(),agentId:agent.id,agentRevision:agent.revision,prompt:'試験資料：締切は12月1日。担当者は未定。整理してください。',consent:true};
 return {db,profile,env,agent,input};
}
const answer=()=>({id:'fixture-response',model:'eve-fixture',choices:[{finish_reason:'stop',message:{content:'締切は12月1日。担当者は未定です。'}}],usage:{prompt_tokens:90,completion_tokens:18,total_tokens:108}});
function provider(calls,mutate=x=>x){return async(url,init)=>{calls.push({url,init});return Response.json(url.endsWith('/models')?{data:[{id:'eve-fixture'}]}:mutate(answer()));};}
void test('unset or cloud-mode deployment cannot become executable; profile is finite, owner-bound and loopback only',()=>{
 assert.equal(eveConnection({},owner).state,'unconfigured');assert.equal(eveConnection({EVE_RUNTIME_MODE:'cloud'},owner).state,'deployment_pending');
 for(const baseUrl of ['https://evil.invalid/v1','http://localhost:4444/v1','http://127.0.0.1:4444/v1?token=secret','http://127.0.0.1:4444/v1#x'])assert.equal(eveProfile({EVE_RUNTIME_MODE:'local-test',EVE_LOCAL_TEST_PROFILE:JSON.stringify({id:'x',owner,baseUrl,model:'eve',expiresAt:Date.now()+60000,maxRuns:1,maxInputBytes:100,maxOutputTokens:20})},owner),null);
});
void test('create, bind Eve, execute, persist and reload actual usage without claiming quality or billing',async t=>{
 const {db,env,agent,input}=await fixture(t);const calls=[];
 const check=await inspectNoahEve(env,owner,provider(calls));assert.equal(check.inferencePerformed,false);
 const result=await runNoahEve(db,owner,input,env,provider(calls));assert.equal(result.status,'review');assert.equal(result.run.state,'observed');assert.equal(result.run.chargeMinor,null);assert.equal(result.run.invoiceVerified,false);
 const sent=JSON.parse(calls.find(c=>c.init.method==='POST').init.body);assert.match(sent.messages[0].content,/資料整理Agent/);assert.equal(sent.max_tokens,64);
 const history=await noahEveHistory(db,owner,agent.id);assert.equal(history.totals.inputTokens,90);assert.equal(history.totals.outputTokens,18);assert.equal(history.totals.cloudRuns,0);assert.equal(history.records[0].run.agentRevision,1);
 const count=calls.length;assert.deepEqual(await runNoahEve(db,owner,input,{},provider(calls)),result);assert.equal(calls.length,count);
 await assert.rejects(noahEveHistory(db,'different-owner',agent.id),{status:404});
 await assert.rejects(runNoahEve(db,owner,{...input,prompt:'changed'},env,provider(calls)),{status:409});
});
void test('old revisions, disabled Agents, consent, unknown deployment and unadvertised model reject before inference',async t=>{
 const {db,env,agent,input}=await fixture(t);const calls=[];const fetcher=provider(calls);
 for(const bad of [{...input,agentRevision:2},{...input,consent:false},{...input,agentId:randomUUID()}])await assert.rejects(runNoahEve(db,owner,bad,env,fetcher));
 await assert.rejects(runNoahEve(db,owner,input,{},fetcher));assert.equal(calls.length,0);
 await assert.rejects(runNoahEve(db,owner,input,env,async()=>Response.json({data:[]})),{status:409});
 assert.equal((await noahEveHistory(db,owner,agent.id)).totals.runs,0);
 await skyAgentLibraryStore(db,owner).save(agent.id,1,{name:agent.name,instructions:agent.instructions,provider:agent.provider,model:agent.model,enabled:false});
 await assert.rejects(runNoahEve(db,owner,{...input,agentRevision:2},env,fetcher));assert.equal(calls.length,0);
});
void test('missing usage and timeout remain unknown, consume allowance and never auto-retry',async t=>{
 const {db,env,agent,input}=await fixture(t,{maxRuns:1});let sends=0;
 const f=async url=>{if(url.endsWith('/models'))return Response.json({data:[{id:'eve-fixture'}]});sends++;throw new Error('lost response');};
 const r=await runNoahEve(db,owner,input,env,f);assert.equal(r.run.state,'unconfirmed');assert.equal(r.run.usage,undefined);
 await runNoahEve(db,owner,input,env,f);assert.equal(sends,1);
 await assert.rejects(runNoahEve(db,owner,{...input,id:randomUUID()},env,f),{status:409});assert.equal(sends,1);
 const h=await noahEveHistory(db,owner,agent.id);assert.equal(h.totals.unconfirmedRuns,1);assert.equal(h.totals.measuredRuns,0);
});
void test('concurrent sends share atomic run cap and duplicate ID claim',async t=>{
 const {db,env,input}=await fixture(t,{maxRuns:1});const calls=[];
 await Promise.allSettled([runNoahEve(db,owner,input,env,provider(calls)),runNoahEve(db,owner,{...input,id:randomUUID()},env,provider(calls)),runNoahEve(db,owner,input,env,provider(calls))]);
 assert.equal(calls.filter(x=>x.init.method==='POST').length,1);
});
void test('cancelled work keeps late metering without publishing late text or reviving the work',async t=>{
 const {db,env,input}=await fixture(t);const calls=[];const f=provider(calls);
 const result=await runNoahEve(db,owner,input,env,async(url,init)=>{
  if(init.method==='POST'){const store=workStore(db),job=await store.get(owner,input.id);const cancelled=applyWorkCommand(job,{id:randomUUID(),action:'cancel'},job.revision);assert.equal(await store.update(owner,cancelled,job.revision),true);}
  return f(url,init);
 });
 assert.equal(result.status,'cancelled');assert.equal(result.run.result,undefined);assert.equal(result.run.usage.totalTokens,108);
});
void test('model/usage mismatches cannot be reported as measured success',async t=>{
 const {db,env,input}=await fixture(t);for(const mutate of [a=>({...a,usage:undefined}),a=>({...a,model:'different'}),a=>({...a,usage:{prompt_tokens:90,completion_tokens:18,total_tokens:107}})]){
  const r=await runNoahEve(db,owner,{...input,id:randomUUID()},env,provider([],mutate));assert.equal(r.run.state,'unconfirmed');assert.equal(r.run.usage,undefined);
 }
});

void test('required Tool and object capabilities are not silently dropped by text-only inference',async t=>{
 const {db,env,agent,input}=await fixture(t);const calls=[];
 const updated=await skyAgentLibraryStore(db,owner).save(agent.id,1,{name:agent.name,instructions:agent.instructions,provider:agent.provider,model:agent.model,enabled:true,
  requirements:{inputFields:['camera'],outputFields:['analysis'],packageKey:'required-tool',executionTarget:'pc'}});
 await assert.rejects(runNoahEve(db,owner,{...input,agentRevision:updated.revision},env,provider(calls)),{status:409});assert.equal(calls.length,0);
});

void test('Agent update during model inspection gives a definite pre-send rejection and permits a corrected new request',async t=>{
 const {db,env,agent,input}=await fixture(t);let sends=0;
 await assert.rejects(runNoahEve(db,owner,input,env,async url=>{
  if(!url.endsWith('/models')){sends++;throw Error('must not send');}
  await skyAgentLibraryStore(db,owner).save(agent.id,1,{name:agent.name,instructions:'更新した役割',provider:agent.provider,model:agent.model,enabled:true});
  return Response.json({data:[{id:'eve-fixture'}]});
 }),{code:'NOAH_EVE_NOT_SUBMITTED'});
 assert.equal(sends,0);assert.equal((await noahEveHistory(db,owner,agent.id)).totals.runs,0);
 const corrected=await runNoahEve(db,owner,{...input,id:randomUUID(),agentRevision:2},env,provider([]));assert.equal(corrected.run.state,'observed');
});

void test('real-model profile pins artifact, keeps credentials server-side and records capped output honestly',async t=>{
 const {db,profile,input}=await fixture(t);
 const artifact='a'.repeat(64),token='b'.repeat(64);
 const env={EVE_RUNTIME_MODE:'local-model',EVE_LOCAL_MODEL_PROFILE:JSON.stringify({...profile,artifactSha256:artifact}),EVE_MODEL_BEARER_TOKEN:token};
 assert.equal(eveConnection(env,owner).state,'local_model_available');
 assert.equal(JSON.stringify(eveConnection(env,owner)).includes(token),false);
 assert.equal(eveProfile({...env,EVE_MODEL_BEARER_TOKEN:undefined},owner),null);
 assert.equal(eveProfile({...env,EVE_LOCAL_MODEL_PROFILE:JSON.stringify({...profile,artifactSha256:artifact,maxRuns:9})},owner),null);
 let sends=0;
 const fetcher=async(url,init)=>{
  assert.equal(init.headers.Authorization,`Bearer ${token}`);assert.equal(init.headers['X-Eve-Profile'],profile.id);
  if(url.endsWith('/models'))return Response.json({data:[{id:profile.model,backend:'mlx',eve_artifact_sha256:artifact}]});
  sends++;assert.equal(init.headers['Idempotency-Key'],input.id);
  return Response.json({...answer(),eve_artifact_sha256:artifact,choices:[{finish_reason:'length',message:{content:'途中の応答'}}]});
 };
 await assert.rejects(runNoahEve(db,owner,input,env,async()=>Response.json({data:[{id:profile.model,backend:'mlx',eve_artifact_sha256:'wrong'}]})),{code:'NOAH_EVE_NOT_SUBMITTED'});
 const result=await runNoahEve(db,owner,input,env,fetcher);
 assert.equal(result.run.executionKind,'local-model');assert.equal(result.run.artifactSha256,artifact);
 assert.equal(result.run.finishReason,'length');assert.match(result.run.error,/途中/);assert.equal(result.run.usage.totalTokens,108);
 assert.equal((await noahEveHistory(db,owner,input.agentId)).totals.localModelRuns,1);
 assert.deepEqual(await runNoahEve(db,owner,input,{},fetcher),result);assert.equal(sends,1);
});

void test('changed real-model artifact on generation stays unconfirmed even with plausible usage',async t=>{
 const {db,profile,input}=await fixture(t);const artifact='a'.repeat(64);
 const env={EVE_RUNTIME_MODE:'local-model',EVE_LOCAL_MODEL_PROFILE:JSON.stringify({...profile,artifactSha256:artifact}),EVE_MODEL_BEARER_TOKEN:'b'.repeat(64)};
 const result=await runNoahEve(db,owner,input,env,async url=>Response.json(url.endsWith('/models')?{data:[{id:profile.model,backend:'mlx',eve_artifact_sha256:artifact}]}:answer()));
 assert.equal(result.run.state,'unconfirmed');assert.equal(result.run.usage,undefined);
});
