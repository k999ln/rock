import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createNoahRewardsApi } from '../lib/noah-rewards-api.ts';
import { defaultRewardScenario, estimateNoahRewards } from '../lib/noah-rewards-estimate.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';
import { teikibinFixture } from './fixtures/noah/teikibin.mjs';

await test('300 recipients, 120 owners retaining 90%, two 800-yen options and shipment budgets', () => {
  const { estimate: e } = estimateNoahRewards();
  assert.deepEqual([e.retainedOwnerYen, e.ownerMeanYen, e.retainedMeanYen, e.ownerMedianYen, e.profitableShare, e.agentMeanYen],
    [27000, 12000, 10800, 0, .4, null]);
  assert.deepEqual([e.companyShareYen, e.contributionReceivedYen, e.reserveDepositYen, e.distributableYen, e.grossAllocationYen],
    [300000, 360000, 72000, 588000, 1960]);
  for (const [mode, values] of Object.entries({ reward: [27000,1160,3,480,35,87500], card: [26200,1960,2,920,25,62500] })) {
    const m = e.modes[mode];
    assert.deepEqual([m.ownerCashYen, m.monthlyGoodsYen, m.monthsToBox, m.afterBoxYen, m.monthlyBoxJobsPerOwner, m.monthlyBoxProfitPerOwnerYen], values);
    assert.equal(m.ownerCashYen + m.monthlyGoodsYen, 28160);
  }
  assert.deepEqual([e.modes.card.targetCashJobs,e.modes.card.cashAtTargetYen], [5,10450]);
  assert.equal(estimateNoahRewards({ agentCount:240 }).estimate.agentMeanYen,15000);
  assert.equal(estimateNoahRewards({ openingGoodsYen:1000 }).estimate.modes.reward.monthsToBox,2);
});

await test('money is conserved before per-person rounding; incomplete receipts, net losses and unfunded terms remain distinct', () => {
  const { estimate: e } = estimateNoahRewards({ recipientCount:3, profitableOwnerCount:2, jobsPerOwner:1, netPerJobYen:19, companySurplusYen:7 });
  assert.equal(e.contributionDueYen,2);
  assert.equal(e.distributableYen,e.grossAllocationYen*3+e.remainderYen);
  assert.equal(e.ownerMedianYen,19);
  const unreceived = estimateNoahRewards({ receivedContributionYen:0 }).estimate;
  assert.deepEqual([unreceived.companyShareYen,unreceived.contributionDueYen,unreceived.contributionReceivedYen,unreceived.reserveDepositYen,unreceived.grossAllocationYen],[300000,360000,0,0,1000]);
  assert.equal(unreceived.contributionReceiptAssumed,false);
  const downside = { profitableOwnerCount:60, jobsPerOwner:1, netPerJobYen:15000, companySurplusYen:160000 };
  const noPromise = estimateNoahRewards(downside).estimate;
  assert.deepEqual([noPromise.grossAllocationYen,noPromise.modes.reward.status,noPromise.modes.reward.monthsToBox,noPromise.modes.card.monthsToBox],[700,'insufficient',null,5]);
  const committed = estimateNoahRewards({ ...downside, openingReserveYen:900000, fundedMonthsRemaining:3 }).estimate;
  assert.deepEqual([committed.reserveDrawYen,committed.reserveClosingYen,committed.grossAllocationYen],[90000,810000,1000]);
  const full = estimateNoahRewards({ openingReserveYen:900000 }).estimate;
  assert.deepEqual([full.reserveDepositYen,full.grossAllocationYen],[0,2200]);
  const loss = estimateNoahRewards({ netPerJobYen:-2500,profitableOwnerCount:200,agentCount:240 }).estimate;
  assert.deepEqual([loss.ownerMedianYen,loss.ownerMeanYen,loss.agentMeanYen,loss.profitableShare,loss.contributionDueYen],[-30000,-20000,-25000,0,0]);
  for (const input of [{recipientCount:0},{profitableOwnerCount:301},{job:1},{cashGoalYen:-1},{receivedContributionYen:360001},{fundedMonthsRemaining:3}]) assert.throws(()=>estimateNoahRewards(input));
});

await test('unfunded card preview is explicit, including current-month charges and already-funded goods', () => {
  const zero = estimateNoahRewards({profitableOwnerCount:0,companySurplusYen:0,openingGoodsYen:3100}).estimate;
  assert.deepEqual([zero.modes.card.monthsToBox,zero.modes.card.afterBoxYen,zero.modes.card.ownerCashYen],[0,100,-800]);
  assert.equal(zero.modes.reward.status,'insufficient');
  assert.equal(estimateNoahRewards({profitableOwnerCount:0,companySurplusYen:0}).estimate.modes.card.monthsToBox,null);
  assert.throws(()=>estimateNoahRewards({recipientCount:3}));
});

await test('anonymous scenarios and owner-scoped preferences stay distinct from ledger or billing', async t => {
  const f=teikibinFixture(t);
  const api=createNoahRewardsApi({ database:()=>f.db,authenticate:async req=>{
    const owner=req.headers.get('x-test');if(!owner)throw Error('UNAUTHORIZED');return owner;
  }});
  const site='https://noah.test',url=site+'/api/noah/rewards/estimate';
  const call=async(owner=null,body,headers={})=>{
    const h={'content-type':'application/json',origin:site,...(owner?{'x-test':owner,[OWNER_SCOPE_HEADER]:await ownerScopeFor(owner)}:{}),...headers};
    const res=await api(new Request(url,{method:body===undefined?'GET':'POST',headers:h,...(body===undefined?{}:{body:JSON.stringify(body)})}));
    return {status:res.status,body:await res.json()};
  };
  assert.equal((await call()).body.estimate.grossAllocationYen,1960);
  assert.equal((await call('a')).body.preferenceAvailable,false);
  assert.equal((await call('a',{action:'preference',mode:'reward',expectedRevision:0})).status,503);
  f.sql.exec(readFileSync(new URL('../drizzle/0066_noah_reward_scenarios.sql',import.meta.url),'utf8'));
  const prefer=(mode,expectedRevision)=>({action:'preference',mode,expectedRevision});
  assert.equal((await call(null,prefer('reward',0))).status,401);
  assert.equal((await call('a',prefer('card',0),{origin:'https://other.test'})).status,403);
  assert.equal((await call('a',prefer('card',0),{[OWNER_SCOPE_HEADER]:await ownerScopeFor('b')})).status,409);
  assert.equal((await call('a',prefer('other',0))).status,400);
  const a=await call('a',prefer('reward',0));assert.equal(a.body.preferenceRevision,1);
  assert.equal((await call('a',prefer('reward',0))).body.preferenceRevision,1);
  assert.equal((await call('a',prefer('card',0))).status,409);
  assert.equal((await call('a',prefer('card',1))).body.selectedMode,'card');
  assert.equal((await call('b')).body.selectedMode,null);
  assert.equal((await call('a',prefer(null,2))).body.preferenceRevision,3);
  assert.equal((await call('a',prefer('reward',1))).status,409);
  const whatIf=await call(null,{action:'estimate',scenario:{...defaultRewardScenario, jobsPerOwner:25}});
  assert.equal(whatIf.body.estimate.grossAllocationYen,3000);
  assert.equal(whatIf.body.ownerScope,null);
  assert.equal((await call('a',{action:'charge',mode:'reward'})).status,400);
  assert.equal((await call('a',{action:'estimate',scenario:{recipientCount:0}})).status,400);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM noah_teikibin_lines').get().n,0);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM noah_teikibin_entries').get().n,0);
});
