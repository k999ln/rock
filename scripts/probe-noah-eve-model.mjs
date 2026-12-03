// Explicit opt-in integration probe; never part of npm test. Auth is a local
// test principal. Inference goes through the real Noah route/store and MLX HTTP.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {loadRouteFixture} from '../tests/route-fixture.mjs';
import {openMonthlySandboxDatabase} from './sky-monthly-sandbox-db.mjs';
import * as intent from '../lib/owner-intent.ts';
import * as library from '../lib/sky-agent-library.ts';
import * as libraryStore from '../lib/sky-agent-library-store.ts';
import * as workflow from '../lib/workflow.ts';
import * as stream from '../lib/bounded-stream.ts';
import * as service from '../lib/noah-eve.ts';
import * as workStore from '../lib/work-store.ts';
import * as guard from '../lib/remote-ai-guard.ts';

if(process.argv.length!==3)throw Error('usage: node --experimental-strip-types scripts/probe-noah-eve-model.mjs <fresh gateway root>');
const root=resolve(process.argv[2]),env=JSON.parse(await readFile(resolve(root,'noah-env.json'),'utf8'));
assert.equal(env.EVE_RUNTIME_MODE,'local-model');
const profile=JSON.parse(env.EVE_LOCAL_MODEL_PROFILE),owner=profile.owner,db=openMonthlySandboxDatabase();
try {
 const route=loadRouteFixture(new URL('../app/api/noah/eve/route.ts',import.meta.url),new Map([
  ['cloudflare:workers',{env}],['@/lib/fund-store',{database:()=>db,requestUser:async()=>owner}],
  ['@/lib/owner-intent',intent],['@/lib/sky-agent-library-store',libraryStore],['@/lib/workflow',workflow],
  ['@/lib/work-store',workStore],['@/lib/bounded-stream',stream],['@/lib/noah-eve',service],
  ['@/lib/remote-ai-guard',{...guard,authorizeRemoteAiRequest:async()=>owner}],
  ['@/lib/rockstar-service-access',{rockstarServiceScopeAllowed:async()=>true,missingRockstarServiceScope:()=>Response.json({error:'missing'},{status:403})}],
 ]));
 const headers={Origin:'http://noah.local','Content-Type':'application/json','X-Rock-Owner-Scope':await intent.ownerScopeFor(owner)};
 const post=async value=>{const r=await route.POST(new Request('http://noah.local/api/noah/eve',{method:'POST',headers,body:JSON.stringify(value)}));const body=await r.json();assert.equal(r.status,200,JSON.stringify(body));return body;};
 const gatewayHeaders={Authorization:`Bearer ${env.EVE_MODEL_BEARER_TOKEN}`,'X-Eve-Profile':profile.id};
 assert.equal((await fetch(`${profile.baseUrl}/models`)).status,403);
 assert.equal((await fetch(`${profile.baseUrl}/models`,{headers:{...gatewayHeaders,Origin:'http://noah.local'}})).status,403);
 const agent=await libraryStore.skyAgentLibraryStore(db,owner).save(randomUUID(),0,{...library.defaultSkyAgentSettings('Eve接続確認','日本語で短く返答してください。外部操作はしません。'),provider:'openai-compatible',model:profile.model},true);
 const check=await post({action:'check'});assert.equal(check.modelIdentity,'pinned_artifact_reported');
 const input={id:randomUUID(),agentId:agent.id,agentRevision:agent.revision,prompt:'これは接続試験です。「Eveの接続を確認しました」と一文だけ返してください。',consent:true};
 const {record}=await post(input);
 await writeFile(resolve(root,`noah-record-${input.id}.json`),JSON.stringify(record,null,2)+'\n',{mode:0o600});
 assert.equal(record.run.state,'observed','Noah did not observe complete usage; inspect owned worker stderr/resource record');
 assert.equal(record.run.executionKind,'local-model');assert.equal(record.run.artifactSha256,profile.artifactSha256);
 assert.ok(record.run.usage.inputTokens>0 && record.run.usage.outputTokens>0);assert.equal(record.status,'review');
 assert.deepEqual((await post(input)).record,record);
 const historyResponse=await route.GET(new Request(`http://noah.local/api/noah/eve?agentId=${agent.id}&runId=${input.id}`));
 const history=await historyResponse.json();assert.equal(history.totals.runs,1);assert.equal(history.totals.localModelRuns,1);assert.equal(history.totals.cloudRuns,0);
 const receipt=await (await fetch(`${profile.baseUrl}/receipts/${input.id}`,{headers:gatewayHeaders})).json();
 const replay=await (await fetch(`${profile.baseUrl}/chat/completions`,{method:'POST',headers:{...gatewayHeaders,'Content-Type':'application/json','Idempotency-Key':input.id},body:JSON.stringify({model:profile.model,messages:[{role:'system',content:library.skyAgentSystem(agent)},{role:'user',content:input.prompt}],max_tokens:profile.maxOutputTokens,stream:false})})).json();
 assert.deepEqual(replay,receipt);assert.equal(receipt.usage.total_tokens,record.run.usage.totalTokens);
 const evidence={schema:'eve.noah-real-connection/1',observedAt:new Date().toISOString(),placement:'local Apple Silicon MLX',auth:'local test principal; real route owner checks and gateway bearer',
  model:profile.model,artifactSha256:profile.artifactSha256,runId:input.id,agentId:agent.id,agentRevision:agent.revision,
  usage:record.run.usage,workerMetrics:receipt.eve_metrics,finishReason:record.run.finishReason,result:record.run.result,
  noahReadbackMatched:true,gatewayReplayMatched:true,gatewayUnauthorizedDenied:true,browserDirectAccessDenied:true,
  cloudRuns:0,cloudDeployed:false,qualityAccepted:false,adaptV02Trained:false,chargeMinor:null,invoiceVerified:false};
 await writeFile(resolve(root,'connection-evidence.json'),JSON.stringify(evidence,null,2)+'\n',{mode:0o600});
 console.log(JSON.stringify(evidence));
} finally {db.close();}
