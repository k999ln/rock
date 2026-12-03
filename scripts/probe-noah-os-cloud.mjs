// Opt-in: one real, anonymous free Cloud request through the existing OS path.
// Local auth and plan are explicitly synthetic. No payment keys or provisioning.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {loadRouteFixture} from '../tests/route-fixture.mjs';
import {openMonthlySandboxDatabase} from './sky-monthly-sandbox-db.mjs';
import {enrollFreeCloudSandbox} from '../lib/sky-free-cloud-sandbox.ts';
import * as intent from '../lib/owner-intent.ts';
import * as library from '../lib/sky-agent-library.ts';
import * as libraryStore from '../lib/sky-agent-library-store.ts';
import * as workflow from '../lib/workflow.ts';
import * as stream from '../lib/bounded-stream.ts';
import * as service from '../lib/noah-eve.ts';
import * as workStore from '../lib/work-store.ts';
import * as guard from '../lib/remote-ai-guard.ts';
if(process.argv.length!==3)throw Error('usage: node --experimental-strip-types scripts/probe-noah-os-cloud.mjs <new run directory>');
const root=resolve(process.argv[2]);await mkdir(root,{mode:0o700});
const db=openMonthlySandboxDatabase(resolve(root,'state.sqlite')),owner='noah-os-cloud-probe';
const env={SKY_FREE_CLOUD_ENABLED:'true',SKY_FREE_CLOUD_OWNER_ID:owner,SKY_FREE_CLOUD_SANDBOX_SETUP:'true'};
let posts=0;
const fetcher=async(url,init)=>{
 assert.ok(['https://text.pollinations.ai/models','https://text.pollinations.ai/openai'].includes(String(url)));
 if(init?.method==='POST'){
  assert.equal(posts,0,'one real request only');posts++;
  await writeFile(resolve(root,'network-count.json'),JSON.stringify({realPosts:posts,paymentRequests:0})+'\n',{mode:0o600});
 }
 return fetch(url,init);
};
try {
 await enrollFreeCloudSandbox(db,owner,env,'synthetic-free-only-v1');
 const route=loadRouteFixture(new URL('../app/api/noah/eve/route.ts',import.meta.url),new Map([
  ['cloudflare:workers',{env}],['@/lib/fund-store',{database:()=>db,requestUser:async()=>owner}],
  ['@/lib/owner-intent',intent],['@/lib/sky-agent-library-store',libraryStore],['@/lib/workflow',workflow],
  ['@/lib/work-store',workStore],['@/lib/bounded-stream',stream],
  ['@/lib/noah-eve',{...service,runNoahEve:(d,o,i,e)=>service.runNoahEve(d,o,i,e,fetcher),inspectNoahEve:(e,o,_f,d)=>service.inspectNoahEve(e,o,fetcher,d)}],
  ['@/lib/remote-ai-guard',{...guard,authorizeRemoteAiRequest:async()=>owner}],
  ['@/lib/rockstar-service-access',{rockstarServiceScopeAllowed:async()=>true,missingRockstarServiceScope:()=>Response.json({error:'missing'},{status:403})}],
 ]));
 const headers={Origin:'http://noah.local','Content-Type':'application/json','X-Rock-Owner-Scope':await intent.ownerScopeFor(owner)};
 const post=async value=>{const r=await route.POST(new Request('http://noah.local/api/noah/eve',{method:'POST',headers,body:JSON.stringify(value)}));const body=await r.json();assert.equal(r.status,200,JSON.stringify(body));return body;};
 const agent=await libraryStore.skyAgentLibraryStore(db,owner).save(randomUUID(),0,{...library.defaultSkyAgentSettings('接続確認担当','日本語で短く返答してください。外部操作はしません。'),provider:'openai-compatible',model:'openai-fast'},true);
 const check=await post({action:'check'});assert.equal(check.modelIdentity,'provider_catalog_model');
 const input={id:randomUUID(),agentId:agent.id,agentRevision:agent.revision,prompt:'これは接続試験です。2 + 3 の答えを日本語の一文で答えてください。',consent:true};
 const {record}=await post(input);
 await writeFile(resolve(root,'noah-record.json'),JSON.stringify(record,null,2)+'\n',{mode:0o600});
 const child=record.run.providerJobId?await workStore.workStore(db).get(owner,record.run.providerJobId):null;
 await writeFile(resolve(root,'provider-record.json'),JSON.stringify(child,null,2)+'\n',{mode:0o600});
 assert.equal(record.run.state,'observed',child?.freeCloud?.error??'Cloud usage unconfirmed');
 assert.equal(record.run.executionKind,'os-cloud');assert.equal(record.run.chargeMinor,0);
 assert.deepEqual((await post(input)).record,record);assert.equal(posts,1);
 const res=await route.GET(new Request(`http://noah.local/api/noah/eve?agentId=${agent.id}&runId=${input.id}`));const history=await res.json();
 assert.equal(history.totals.cloudRuns,1);assert.equal(history.totals.chargeMinor,0);assert.equal(history.totals.totalTokens,record.run.usage.totalTokens);
 const evidence={schema:'eve.noah-os-cloud/1',observedAt:new Date().toISOString(),executionKind:'os-cloud',provider:'Pollinations Classic',model:record.run.model,reportedModel:record.run.reportedModel,
  runId:record.id,providerJobId:record.run.providerJobId,providerResponseId:record.run.responseId,usage:record.run.usage,finishReason:record.run.finishReason,result:record.run.result,
  chargeMinor:0,currency:'USD',costBasis:record.run.costBasis,realPosts:posts,noahReadbackMatched:true,providerReceiptMatched:child.freeCloud.providerResponseId===record.run.responseId,
  auth:'local test principal',contract:'one-hour synthetic free-only',payments:0,newCloudResources:0,ownMlxAdapterLoaded:false,qualityAccepted:false,productionAuthAccepted:false};
 await writeFile(resolve(root,'connection-evidence.json'),JSON.stringify(evidence,null,2)+'\n',{mode:0o600});console.log(JSON.stringify(evidence));
} finally {db.close();}
