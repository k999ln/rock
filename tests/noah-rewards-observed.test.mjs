import assert from 'node:assert/strict';
import test from 'node:test';
import { createNoahRewardsApi } from '../lib/noah-rewards-api.ts';
import { createNoahWorkRevenueApi } from '../lib/noah-work-revenue-api.ts';
import { createReceiptSignature } from '../lib/receipt-signature.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';
import { fixture } from './fixtures/noah/intake.mjs';

await test('signed deposits, complete cost and author fees are recognized once across JST months, without collecting any money', async t => {
  const f=fixture(t);
  const site='https://noah.test';
  let owner='owner';
  const config={providerId:'sample-issuer',secret:'a'.repeat(40),authorOwners:{noellesugar99:'author'},operatorAccounts:{owner:'external-account'}};
  const auth=async()=>{if(!owner)throw Error('UNAUTHORIZED');return owner;};
  const rewards=createNoahRewardsApi({authenticate:auth,database:()=>f.db,now:f.time,revenueConfig:()=>config});
  const work=createNoahWorkRevenueApi({...f.deps,authenticate:auth,revenueConfig:config});
  const read=async month=>{
    const res=await rewards(new Request(site+'/api/noah/rewards/estimate?observedMonth='+month));
    return {status:res.status,...await res.json()};
  };
  const setTime=v=>f.advance(Date.parse(v)-f.time());
  const combinationId='affiliate:ai-tools:blog';
  async function create() {
    const response=await work.start(new Request(site+'/api/noah/revenue/work',{method:'POST',body:JSON.stringify({combinationId,requestId:crypto.randomUUID()}),
      headers:{origin:site,'content-type':'application/json',[OWNER_SCOPE_HEADER]:await ownerScopeFor(owner)}}));
    assert.equal(response.status,201);return (await response.json()).workId;
  }
  const workId=await create();
  async function deliver(stage,source,amountYen,ref,signingKey=config.secret) {
    const raw=JSON.stringify({schema:'noah-revenue-receipt/1',providerId:config.providerId,workId,combinationId,version:1,stage,source,amountYen,currency:'JPY',
      reference:'external-'+ref,observedAt:f.time(),evidenceSha256:ref.repeat(64),operatorRef:'external-account'});
    const signature=await createReceiptSignature(raw,signingKey,Math.floor(f.time()/1000));
    return (await work.receipt(new Request(site+'/api/noah/revenue/receipts',{method:'POST',body:raw,headers:{'content-type':'application/json','avocado-provider-signature':signature}}))).status;
  }
  assert.equal(await deliver('paid','bank-deposit',50000,'a','b'.repeat(40)),401);
  assert.equal(await deliver('paid','bank-deposit',50000,'a'),201);
  assert.equal((await read('2026-11')).state,'unobserved');
  // 00:00 in Japan, December 1.
  setTime('2026-11-30T15:00:00Z');assert.equal(await deliver('cost','final-work-cost',12500,'b'),201);
  assert.equal((await read('2026-11')).netYen,null);
  const dec=await read('2026-12');
  assert.deepEqual([dec.state,dec.matchedWorkCount,dec.paidYen,dec.costYen,dec.authorShareYen,dec.netYen,dec.projectedOwnerYen,dec.projectedCommunityYen,dec.settledCommunityYen],
    ['observed',1,50000,12500,7500,30000,27000,3000,null]);
  const body=JSON.stringify(dec); for(const privateField of ['external-account','sample-issuer',workId,'evidenceSha256'])assert.ok(!body.includes(privateField));
  setTime('2027-01-02T12:00:00Z');assert.equal(await deliver('paid','bank-deposit',25000,'c'),201);
  assert.equal(await deliver('paid','bank-deposit',25000,'c'),200);
  const jan=await read('2027-01');
  assert.deepEqual([jan.paidYen,jan.costYen,jan.authorShareYen,jan.netYen,jan.projectedOwnerYen,jan.projectedCommunityYen],[25000,0,5000,20000,18000,2000]);
  assert.deepEqual(await read('2026-12'),dec);
  // Opening a second work without payment is not a corroborated zero or a collectable tithe.
  await create();const partial=await read('2027-01');
  assert.deepEqual([partial.state,partial.matchedWorkCount,partial.pendingWorkCount,partial.netYen,partial.projectedCommunityYen],['partial',1,1,20000,null]);
  owner='other';const other=await read('2026-12');assert.deepEqual([other.state,other.matchedWorkCount,other.netYen],['unobserved',0,null]);
  assert.equal((await read('2100-01')).status,400);
  owner='';assert.equal((await read('2026-12')).status,401);
});

await test('observation cap never presents a partial scan as an owner-month or exposes another owner count', async t => {
  const f=fixture(t);
  const insert=f.sql.prepare('INSERT INTO work_jobs (id,user_id,payload,revision,updated_at) VALUES (?,?,?,0,?)');
  const at=new Date(f.time()).toISOString();
  const blank=JSON.stringify({templateId:'noah-revenue-operation',createdAt:at,noahRevenue:{schema:'noah-work-revenue/1',receipts:[]}});
  for(let i=0;i<101;i++) insert.run('w'+i,'owner',blank,at);
  insert.run('other','neighbor',blank,at);
  const api=createNoahRewardsApi({authenticate:async req=>req.headers.get('x-test'),database:()=>f.db,now:f.time});
  const read=async owner=>(await api(new Request('https://noah.test/api/noah/rewards/estimate?observedMonth=2026-11',{headers:{'x-test':owner}}))).json();
  const over=await read('owner');assert.equal(over.state,'over-limit');assert.equal(over.netYen,null);assert.equal(over.projectedCommunityYen,null);assert.equal(over.matchedWorkCount,null);
  const neighbor=await read('neighbor');assert.equal(neighbor.pendingWorkCount,1);assert.equal(neighbor.netYen,null);
});
