import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRouteFixture} from './route-fixture.mjs';
import {ownerScopeFor} from '../lib/owner-intent.ts';
import * as intent from '../lib/owner-intent.ts';
import * as guard from '../lib/remote-ai-guard.ts';
import * as workflow from '../lib/workflow.ts';
import * as stream from '../lib/bounded-stream.ts';
import * as service from '../lib/noah-eve.ts';
function route({deny=false,allowed=true}={}) {
 const calls=[];
 const loaded=loadRouteFixture(new URL('../app/api/noah/eve/route.ts',import.meta.url),new Map([
  ['cloudflare:workers',{env:{}}],['@/lib/fund-store',{database:()=>({}),requestUser:async()=>{if(deny)throw Error('UNAUTHORIZED');return 'owner';}}],
  ['@/lib/owner-intent',intent],['@/lib/remote-ai-guard',{...guard,authorizeRemoteAiRequest:async()=>{if(deny)throw new guard.RemoteAiGuardError('UNAUTHORIZED',401);return 'owner';}}],
  ['@/lib/rockstar-service-access',{rockstarServiceScopeAllowed:async()=>allowed,missingRockstarServiceScope:()=>Response.json({error:'missing'},{status:403})}],
  ['@/lib/bounded-stream',stream],['@/lib/sky-agent-library-store',{skyAgentLibraryStore:()=>({list:async()=>[]})}],
  ['@/lib/work-store',{workStore:()=>({get:async()=>null})}],['@/lib/workflow',workflow],
  ['@/lib/noah-eve',{...service,runNoahEve:async(...a)=>{calls.push(a);return {id:'test'};},inspectNoahEve:async()=>{calls.push('inspect');return {};}}],
 ]));return {...loaded,calls};
}
void test('Noah route requires same-origin authenticated owner intent and service access before dispatch',async()=>{
 const scope=await ownerScopeFor('owner');const input=()=>({method:'POST',headers:{Origin:'https://test.invalid','Content-Type':'application/json','X-Rock-Owner-Scope':scope},body:JSON.stringify({action:'check'})});
 for(const [configure,mutate,status] of [[{deny:true},x=>x,401],[{},x=>{delete x.headers.Origin;return x;},403],[{},x=>{delete x.headers['X-Rock-Owner-Scope'];return x;},403],[{},x=>{x.headers['X-Rock-Owner-Scope']='owner-v1:'+'0'.repeat(64);return x;},409],[{allowed:false},x=>x,403]]){
  const r=route(configure);const res=await r.POST(new Request('https://test.invalid/api/noah/eve',mutate(input())));assert.equal(res.status,status);assert.equal(r.calls.length,0);
 }
 const r=route();const res=await r.POST(new Request('https://test.invalid/api/noah/eve',input()));assert.equal(res.status,200);assert.deepEqual(r.calls,['inspect']);assert.equal(res.headers.get('cache-control'),'no-store');
});
void test('Noah read path is authenticated, private and shows unconfigured instead of fabricated readiness',async()=>{
 const r=route();const res=await r.GET(new Request('https://test.invalid/api/noah/eve'));const body=await res.json();assert.equal(body.connection.state,'unconfigured');assert.equal(body.connection.model,null);assert.equal(res.headers.get('cache-control'),'no-store');
 assert.equal((await route({deny:true}).GET(new Request('https://test.invalid/api/noah/eve'))).status,401);
});
