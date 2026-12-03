import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openMonthlySandboxDatabase} from '../scripts/sky-monthly-sandbox-db.mjs';
import {enrollFreeCloudSandbox} from '../lib/sky-free-cloud-sandbox.ts';
import {skyAgentLibraryStore} from '../lib/sky-agent-library-store.ts';
import {defaultSkyAgentSettings} from '../lib/sky-agent-library.ts';
import {eveConnection,inspectNoahEve,runNoahEve,noahEveHistory} from '../lib/noah-eve.ts';
import {workStore} from '../lib/work-store.ts';
async function setup(t){
 const db=openMonthlySandboxDatabase();t.after(()=>db.close());const owner='noah-os-owner';
 const env={SKY_FREE_CLOUD_ENABLED:'true',SKY_FREE_CLOUD_OWNER_ID:owner,SKY_FREE_CLOUD_SANDBOX_SETUP:'true'};
 await enrollFreeCloudSandbox(db,owner,env,'synthetic-free-only-v1');
 const agent=await skyAgentLibraryStore(db,owner).save(randomUUID(),0,{...defaultSkyAgentSettings('調査担当','事実を短く整理する'),provider:'openai-compatible',model:'openai-fast'},true);
 return {db,owner,env,agent,input:{id:randomUUID(),agentId:agent.id,agentRevision:agent.revision,prompt:'接続確認です。',consent:true}};
}
const catalog=()=>Response.json([{name:'openai-fast',tier:'anonymous',input_modalities:['text'],output_modalities:['text']}]);
const answer=()=>({id:'cloud-response',model:'gpt-oss-20b',user_tier:'anonymous',choices:[{finish_reason:'stop',message:{content:'確認しました。',tool_calls:[]}}],usage:{prompt_tokens:99,completion_tokens:11,total_tokens:110}});
void test('Noah uses the existing OS Cloud gates and receipt, records actual model and zero free-inference fee',async t=>{
 const {db,owner,env,input}=await setup(t);let sends=0;
 assert.equal(eveConnection(env,owner).state,'os_cloud_available');assert.equal(eveConnection(env,'other').state,'unconfigured');
 const fetcher=async(url,init)=>{assert.ok(url.startsWith('https://text.pollinations.ai/'));if(url.endsWith('/models'))return catalog();sends++;const body=JSON.parse(init.body);assert.equal(body.max_tokens,256);assert.match(body.messages[0].content,/調査担当/);assert.equal(init.headers.Authorization,undefined);return Response.json(answer());};
 assert.equal((await inspectNoahEve(env,owner,fetcher,db)).modelIdentity,'provider_catalog_model');
 const record=await runNoahEve(db,owner,input,env,fetcher);
 assert.equal(record.run.executionKind,'os-cloud');assert.equal(record.run.reportedModel,'gpt-oss-20b');assert.equal(record.run.chargeMinor,0);
 const child=await workStore(db).get(owner,record.run.providerJobId);assert.equal(child.freeCloud.providerResponseId,record.run.responseId);
 const h=await noahEveHistory(db,owner,input.agentId);assert.equal(h.totals.cloudRuns,1);assert.equal(h.totals.chargeMinor,0);assert.equal(h.totals.totalTokens,110);
 assert.deepEqual(await runNoahEve(db,owner,input,{},fetcher),record);assert.equal(sends,1);
});
void test('expired OS contract blocks Noah before a send and missing usage never becomes a zero-cost observation',async t=>{
 const {db,owner,env,input}=await setup(t);let sends=0;const fetcher=async url=>{if(url.endsWith('/models'))return catalog();sends++;return Response.json({...answer(),usage:undefined});};
 db.sqlite.prepare("UPDATE sky_recurring_contracts SET status='past_due'").run();
 await assert.rejects(runNoahEve(db,owner,input,env,fetcher),{code:'NOAH_EVE_NOT_SUBMITTED'});assert.equal(sends,0);
 db.sqlite.prepare("UPDATE sky_recurring_contracts SET status='active'").run();
 const r=await runNoahEve(db,owner,input,env,fetcher);assert.equal(r.run.state,'unconfirmed');assert.equal(r.run.chargeMinor,null);
 const h=await noahEveHistory(db,owner,input.agentId);assert.equal(h.totals.cloudUnconfirmedRuns,1);assert.equal(h.totals.chargeMinor,null);
 await runNoahEve(db,owner,input,env,fetcher);assert.equal(sends,1);
});
void test('OS Cloud explicitly bounded length results preserve usage but output over the limit rejects',async t=>{
 const {db,owner,env,input}=await setup(t);
 const response=answer();response.choices[0].finish_reason='length';
 const fetcher=async url=>url.endsWith('/models')?catalog():Response.json(response);
 const r=await runNoahEve(db,owner,input,env,fetcher);assert.equal(r.run.finishReason,'length');assert.match(r.run.error,/途中/);
 response.usage={prompt_tokens:99,completion_tokens:257,total_tokens:356};
 const bad=await runNoahEve(db,owner,{...input,id:randomUUID()},env,fetcher);assert.equal(bad.run.state,'unconfirmed');
});
void test('eight-run allowance applies across Agents and retains failed sends without opening paid fallback',async t=>{
 const {db,owner,env,input}=await setup(t);let sends=0;
 const fetcher=async url=>{if(url.endsWith('/models'))return catalog();sends++;return Response.json({error:{code:'FREE_LIMIT'}},{status:402,headers:{'Retry-After':'30'}});};
 const results=await Promise.allSettled(Array.from({length:10},()=>runNoahEve(db,owner,{...input,id:randomUUID()},env,fetcher)));
 assert.equal(sends,8);assert.equal(results.filter(x=>x.status==='rejected').length,2);
 assert.equal((await noahEveHistory(db,owner,input.agentId)).totals.cloudUnconfirmedRuns,8);
});
