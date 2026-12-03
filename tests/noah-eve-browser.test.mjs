import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,readFile,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadRouteFixture} from './route-fixture.mjs';
import {openMonthlySandboxDatabase} from '../scripts/sky-monthly-sandbox-db.mjs';
import * as intent from '../lib/owner-intent.ts';
import * as library from '../lib/sky-agent-library.ts';
import * as libraryStore from '../lib/sky-agent-library-store.ts';
import * as workflow from '../lib/workflow.ts';
import * as stream from '../lib/bounded-stream.ts';
import * as service from '../lib/noah-eve.ts';
import * as workStore from '../lib/work-store.ts';
import * as operations from '../lib/operations.ts';
import * as guard from '../lib/remote-ai-guard.ts';
import {enrollFreeCloudSandbox} from '../lib/sky-free-cloud-sandbox.ts';
const root=fileURLToPath(new URL('..',import.meta.url));
const chrome=process.env.ROCK_TEST_CHROME||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const osCloud of [false,true])void test(`Noah browser creates, executes, meters and reloads ${osCloud?'OS Cloud':'local'} without replay`, {timeout:90000,skip:!chrome&&'Chrome is not installed'},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'noah-browser-')),db=openMonthlySandboxDatabase();const resources={child:null,server:null,socket:null};const owner='noah-browser-fixture',env={EVE_RUNTIME_MODE:osCloud?'os-cloud':'local-test',...(osCloud?{SKY_FREE_CLOUD_ENABLED:'true',SKY_FREE_CLOUD_OWNER_ID:owner,SKY_FREE_CLOUD_SANDBOX_SETUP:'true'}:{})};let sends=0;
 if(osCloud)await enrollFreeCloudSandbox(db,owner,env,'synthetic-free-only-v1');
 const cloudFetch=async(url,init)=>{if(url.endsWith('/models'))return Response.json([{name:'openai-fast',tier:'anonymous',input_modalities:['text'],output_modalities:['text']}]);sends++;assert.equal(url,'https://text.pollinations.ai/openai');assert.equal(JSON.parse(init.body).max_tokens,256);return Response.json({id:'cloud-browser-fixture',model:'gpt-oss-20b',user_tier:'anonymous',choices:[{finish_reason:'stop',message:{content:'合成Cloud応答',tool_calls:[]}}],usage:{prompt_tokens:91,completion_tokens:19,total_tokens:110}});};
 t.after(async()=>{resources.socket?.close();if(resources.child && resources.child.exitCode===null && resources.child.signalCode===null){const done=new Promise(r=>resources.child.once('exit',r));resources.child.kill('SIGTERM');await done;}if(resources.server){resources.server.closeAllConnections();await new Promise(r=>resources.server.close(r));}db.close();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100});});
 const bundle=await build({entryPoints:[path.join(root,'tests/fixtures/noah/entry.tsx')],outfile:'bundle.js',bundle:true,write:false,platform:'browser',jsx:'automatic',logLevel:'silent',plugins:[{name:'aliases',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve('./'+a.path.slice(2),{resolveDir:root,kind:a.kind}));}}]});
 const javascript=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
 const dependencies=new Map([
 ['cloudflare:workers',{env}],['@/lib/fund-store',{database:()=>db,requestUser:async()=>owner}],['@/lib/operations',operations],
 ['@/lib/owner-intent',intent],['@/lib/sky-agent-library',library],['@/lib/sky-agent-library-store',libraryStore],
 ['@/lib/workflow',workflow],['@/lib/work-store',workStore],['@/lib/bounded-stream',stream],['@/lib/noah-eve',osCloud?{...service,runNoahEve:(d,o,i,e)=>service.runNoahEve(d,o,i,e,cloudFetch),inspectNoahEve:(e,o,_f,d)=>service.inspectNoahEve(e,o,cloudFetch,d)}:service],
 ['@/lib/remote-ai-guard',{...guard,authorizeRemoteAiRequest:async()=>owner}],
 ['@/lib/rockstar-service-access',{rockstarServiceScopeAllowed:async()=>true,missingRockstarServiceScope:()=>Response.json({}, {status:403})}]
 ]);
 const agents=loadRouteFixture(new URL('../app/api/sky/agents/route.ts',import.meta.url),dependencies),eve=loadRouteFixture(new URL('../app/api/noah/eve/route.ts',import.meta.url),dependencies);
 const server=resources.server=createServer(async(req,res)=>{try{
  const origin=`http://127.0.0.1:${server.address().port}`,u=new URL(req.url,origin);let response;
  if(u.pathname==='/v1/models')response=Response.json({data:[{id:'eve-browser-fixture'}]});
  else if(u.pathname==='/v1/chat/completions'){sends++;const chunks=[];for await(const x of req)chunks.push(x);const body=JSON.parse(Buffer.concat(chunks));assert.equal(body.model,'eve-browser-fixture');assert.match(body.messages[0].content,/資料整理Agent/);response=Response.json({id:'synthetic-response-1',model:'eve-browser-fixture',choices:[{finish_reason:'stop',message:{content:'合成応答：締切は12月1日。担当者は未定です。'}}],usage:{prompt_tokens:91,completion_tokens:19,total_tokens:110}});}
  else if(u.pathname.startsWith('/api/')){const chunks=[];for await(const x of req)chunks.push(x);const body=Buffer.concat(chunks);const request=new Request(u,{method:req.method,headers:req.headers,...(body.length?{body}: {})});const route=u.pathname==='/api/sky/agents'?agents:eve;response=await route[req.method](request);}
  else if(u.pathname==='/bundle.js')response=new Response(javascript,{headers:{'Content-Type':'application/javascript'}});
  else if(u.pathname==='/bundle.css')response=new Response(css,{headers:{'Content-Type':'text/css'}});
  else response=new Response('<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/bundle.css"><title>Noah local acceptance</title><body style="margin:0;background:#101719"><div style="background:#493a19;color:#ffe6ae;padding:10px;text-align:center;font:13px system-ui">ローカル受入試験・本人認証とEve応答は合成fixture・実クラウド利用なし</div><div id="root"></div><script src="/bundle.js"></script></body></html>',{headers:{'Content-Type':'text/html'}});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(String(e));}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 env.EVE_LOCAL_TEST_PROFILE=JSON.stringify({id:'browser-fixture-v1',owner,baseUrl:origin+'/v1',model:'eve-browser-fixture',expiresAt:Date.now()+3600000,maxRuns:3,maxInputBytes:12000,maxOutputTokens:64});
 resources.child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${dir}`,'about:blank'],{stdio:'ignore'});
 let port;for(let i=0;i<100;i++){try{port=(await readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await sleep(100);}}assert.ok(port,'Chrome debugging port');
 const tabs=await(await fetch(`http://127.0.0.1:${port}/json`)).json();const socket=resources.socket=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 let sequence=0;const pending=new Map();socket.addEventListener('message',event=>{const v=JSON.parse(event.data);if(v.id&&pending.has(v.id)){const {resolve,reject}=pending.get(v.id);pending.delete(v.id);if(v.error)reject(Error(JSON.stringify(v.error)));else resolve(v.result);}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 // Page.navigate and Page.reload return before the new document has a body, so a check can run while
 // document.body is still null. That is "not yet", not a failure; any other error still fails the test.
 const notYet=error=>/Cannot read properties of null \(reading 'innerText'\)/.test(String(error));
 const until=async expression=>{for(let i=0;i<100;i++){let met=false;try{met=await evaluate(expression);}catch(error){if(!notYet(error))throw error;}if(met)return;await sleep(100);}throw Error('Browser condition timed out: '+expression+'\n'+await evaluate('document.body.innerText'));};
 const click=async label=>{await until(`([...document.querySelectorAll('button')].some(x=>x.textContent.trim()===${JSON.stringify(label)}&&!x.disabled))`);return evaluate(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!e||e.disabled)throw Error('button unavailable');e.click();})()`);};
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:1100,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:origin+'/noah'});
 await until(`document.body.innerText.includes('${osCloud?'OSの既存クラウド':'ローカル試験のみ'}')`);await click('Eveを使うAgentを保存');await until(`document.body.innerText.includes('Agentを保存しました')`);
 await click('接続を確認');await until(`document.body.innerText.includes('設定したモデルIDを接続先で確認しました')`);
 await evaluate(`(()=>{const e=document.querySelector('[aria-label="Agentへの依頼"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'資料：締切は12月1日。担当者は未定。整理してください。');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate(`document.querySelector('input[type=checkbox]').click()`);
 env.EVE_RUNTIME_MODE='cloud';await click('このAgentでEveを使う');await until(`document.body.innerText.includes('Eveのクラウド実行先と使用上限は未定です')`);
 await until(`![...Object.keys(sessionStorage)].some(k=>k.startsWith('noah.eve-run.v1:'))`);assert.equal(sends,0);
 env.EVE_RUNTIME_MODE=osCloud?'os-cloud':'local-test';await click('このAgentでEveを使う');await until(`document.body.innerText.includes('合計 110 tokens')`);assert.equal(sends,1);
 assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM sky_agent_settings').get().n,1);assert.match(await evaluate('document.body.innerText'),osCloud?/US\$0\.00/:/料金[\s\S]*未確定/);
 const screenshots=path.join(root,osCloud?'work/noah-os-cloud-preview':'work/noah-eve-preview');await mkdir(screenshots,{recursive:true});const png=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(screenshots,'noah-desktop.png'),Buffer.from(png.data,'base64'));
 await call('Page.reload');await until(`document.body.innerText.includes('${osCloud?'OSの既存クラウド':'ローカル試験のみ'}')`);await evaluate(`([...document.querySelectorAll('button')].find(x=>x.textContent.startsWith('資料整理Agent'))).click()`);await until(`document.body.innerText.includes('合計 110 tokens')`);assert.equal(sends,1);
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});assert.ok(await evaluate('document.documentElement.scrollWidth <= 390'));
 const mobile=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(screenshots,'noah-mobile.png'),Buffer.from(mobile.data,'base64'));
});
