import assert from 'node:assert/strict';
import test from 'node:test';
import { screen } from './fixtures/noah/screen.mjs';
import { defaultRewardScenario, estimateNoahRewards } from '../lib/noah-rewards-estimate.ts';
import { OWNER_SCOPE_HEADER } from '../lib/owner-intent.ts';

const owner = 'owner-v1:' + 'a'.repeat(64);
const bookProps = {owner, jobId:'job-1', receiptId:'receipt-1', resultText:'原稿', review:null, plan:{mode:'normal',requestConfirmation:true,taskKind:'文書'}};
void test('採否の送信失敗後は同じ操作IDで再試行し、理由と本人が選んだ決まりを記録する', async () => {
  const saved=[];let refresh=0;
  const ui=screen({fetch(req){assert.equal(req.headers[OWNER_SCOPE_HEADER],owner);saved.push(req.body);return saved.length===1?{status:503,body:{error:'一時停止'}}:{body:{review:req.body}};}});
  const page=ui.mount('components/noah-participant-review.tsx#ParticipantReview',{...bookProps,onRefresh(){refresh++;}});
  await page.click('使わない');assert.ok(page.find('button','採否を記録する')[0].props.disabled);
  await page.change(page.find('select')[0],'missing');const check=page.find('input')[0];
  check.props.onChange({target:{checked:true}});await page.flush();await page.click('採否を記録する');
  assert.match(page.text(),/一時停止/);assert.equal(refresh,0);await page.click('採否を記録する');
  assert.equal(refresh,1);assert.equal(saved[0].operationId,saved[1].operationId);assert.equal(saved[1].reason,'missing');assert.equal(saved[1].requireSourceNumbers,true);
  assert.equal(saved[1].previousOperationId,null);assert.equal(saved[1].receiptId,'receipt-1');
});
void test('採否を付けずに閉じられ、見本を消す操作には本人の再選択が要る',async () => {
 const ui=screen({fetch(){return {body:{ok:true}};}});
 const review={decision:'use',operationId:'saved',reason:null,editedHash:null,at:23};
 const page=ui.mount('components/noah-participant-review.tsx#ParticipantReview',{...bookProps,review,onRefresh(){}});
 await page.click('直して使う'); await page.click('やめる');await page.click('この見本を外す');await page.click('戻る');assert.equal(ui.calls.length,0);
 await page.click('この見本を外す');await page.click('この見本を削除する');assert.equal(ui.calls.length,1);assert.equal(ui.calls[0].body.action,'forgetReviews');
});
void test('eSIMの2案を比較し、試算し直しても選択の保存に明示操作が要る',async () => {
 const ui=screen({fetch(req){
   const env={ownerScope:owner,selectedMode:null,preferenceAvailable:true,preferenceRevision:3};
   if (req.method==='GET') return {body:{...estimateNoahRewards(defaultRewardScenario),...env}};
   assert.equal(req.headers[OWNER_SCOPE_HEADER],owner);
   if(req.body.action==='estimate')return {body:{...estimateNoahRewards(req.body.scenario),...env}};
   assert.deepEqual(req.body,{action:'preference',mode:'card',expectedRevision:3});return {body:{...estimateNoahRewards(defaultRewardScenario),...env,selectedMode:'card',preferenceRevision:4}};
 }});
 const page=ui.mount('components/noah-reward-preview.tsx');await page.flush();
 assert.match(page.text(),/3か月目/);assert.match(page.text(),/2か月目/);
 await page.change(page.find('input')[2],'5');await page.submit(page.find('form')[0]);assert.match(page.text(),/10,450/);
 await page.change(page.find('input')[2],'');
 await page.click('カードで別に払う案を試算用に保存');assert.match(page.text(),/保存済み/);assert.match(page.text(),/10,450/);
 assert.equal(ui.calls.filter(r=>r.body?.action==='preference').length,1);
});
void test('本人の実績は指定月だけ、未確認・所有者違いは確定利益として表示しない',async () => {
 let same=true;const ui=screen({fetch(req){assert.equal(req.headers[OWNER_SCOPE_HEADER],owner);assert.match(req.url,/observedMonth=2026-11$/);
 return {body:{kind:'owner-observations',ownerScope:same?owner:'owner-v1:'+'b'.repeat(64),month:'2026-11',state:'partial',matchedWorkCount:1,pendingWorkCount:2,paidYen:50000,costYen:12500,authorShareYen:7500,netYen:30000,projectedOwnerYen:null,projectedCommunityYen:null}};}});
 const p=ui.mount('components/noah-reward-observations.tsx',{owner});assert.equal(ui.calls.length,0);
 await p.change(p.find('input')[0],'2026-11');await p.submit(p.find('form')[0]);assert.match(p.text(),/30,000円/);assert.match(p.text(),/小計/);assert.doesNotMatch(p.text(),/本人90％/);
 same=false;await p.submit(p.find('form')[0]);assert.match(p.text(),/本人と対象月を照合できません/);assert.doesNotMatch(p.text(),/30,000円/);
});
