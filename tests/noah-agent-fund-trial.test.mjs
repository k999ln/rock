import assert from 'node:assert/strict';
import test from 'node:test';
import { eveExample, example, simulateFund } from '../scripts/noah-agent-fund-trial.mjs';

const trial = (changes) => simulateFund({ agents: [{ ...example.agents[0], ...changes }] }).agents[0];

void test('one profitable Agent pays its own holders and the second carries its loss separately', () => {
  const [a, b] = simulateFund(example).agents;
  assert.deepEqual([a.netYen, a.closingLossYen, a.retainedProfitYen, a.distributionYen], [14_000, 0, 3_000, 10_000]);
  assert.deepEqual(a.allocations.map((row) => row.payoutYen), [6_000, 4_000]);
  assert.deepEqual([b.netYen, b.closingLossYen, b.distributionYen, b.allocations[0].payoutYen], [-2_000, 2_000, 0, 0]);
});

void test('previous losses absorb incoming profit before reserve and dividend; untouched capital is never distributed', () => {
  const a = trial({ receiptsYen: 500, deductionsYen: 200, priorLossYen: 400 });
  assert.deepEqual([a.capitalYen, a.closingLossYen, a.retainedProfitYen, a.distributionYen], [100_000, 100, 0, 0]);
  const b = trial({ receiptsYen: 500, deductionsYen: 200, priorLossYen: 100, reserveYen: 900 });
  assert.deepEqual([b.closingLossYen, b.retainedProfitYen, b.distributionYen], [0, 200, 0]);
});

void test('exact largest remainders above floating point precision and stable one-yen ties', () => {
  const contributions = ['c', 'a', 'b'].map((contributorId) => ({ contributorId, amountYen: 1_000_000_001 }));
  const changes = { receiptsYen: 3_000_000_001, deductionsYen: 0, priorLossYen: 0, reserveYen: 0 };
  const result = trial({ ...changes, contributions });
  assert.deepEqual(result.allocations.map((row) => row.payoutYen), [1_000_000_000, 1_000_000_001, 1_000_000_000]);
  const weighted = trial({ ...changes, receiptsYen: 2, contributions: [
    { contributorId: 'a', amountYen: 1 }, { contributorId: 'z', amountYen: 2 },
  ] });
  assert.deepEqual(weighted.allocations.map((row) => row.payoutYen), [1, 1]);
});

void test('refuses ambiguous identities, capital events outside the opening and invalid amounts', () => {
  const agent = example.agents[0];
  assert.throws(() => simulateFund({ agents: [agent, agent] }));
  assert.throws(() => trial({ contributions: [agent.contributions[0], agent.contributions[0]] }));
  for (const value of [-1, null, 1.2, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => trial({ receiptsYen: value }));
  }
  assert.throws(() => trial({ contributions: [] }));
  assert.throws(() => trial({ extraDepositYen: 5_000 }));
});

const engineeringAgent = eveExample.agents[0];
const work = engineeringAgent.engineeringWork[0];

void test('settled Eve work charges actuals once and releases the unused part of its cap', () => {
  const [a, b] = simulateFund(eveExample).agents;
  assert.equal(a.closeStatus, 'closed');
  assert.deepEqual(a.engineering, {
    capitalBudgetYen: 89_000, settledYen: 6_000, reservedYen: 0, availableYen: 83_000, work: [work],
  });
  assert.deepEqual([a.netYen, a.distributionYen], [14_000, 10_000]);
  assert.deepEqual(a.allocations.map((row) => row.payoutYen), [6_000, 4_000]);
  assert.equal(b.netYen, -2_000);
});

void test('unresolved costs reserve at cap until reconciled; even a zero cap requires confirmation', () => {
  const item = { ...work, workId: 'eve-test-2', capYen: 1_500, actualYen: null };
  const a = trial({ ...engineeringAgent, engineeringWork: [work, item] });
  assert.deepEqual([a.closeStatus, a.netYen, a.closingLossYen, a.retainedProfitYen, a.distributionYen],
    ['pending', null, null, null, 0]);
  assert.deepEqual([a.engineering.settledYen, a.engineering.reservedYen, a.engineering.availableYen],
    [6_000, 1_500, 81_500]);
  const released = trial({ ...engineeringAgent, engineeringWork: [work, { ...item, actualYen: 250 }] });
  assert.deepEqual([released.engineering.availableYen, released.distributionYen], [82_750, 9_750]);
  assert.equal(trial({ engineeringWork: [{ ...item, capYen: 0 }] }).closeStatus, 'pending');
});

void test('spending may use only this Agent’s free principal and each Work must have its own ID', () => {
  const item = { ...work, workId: 'build-2', capYen: 84_000, actualYen: null };
  assert.throws(() => trial({ ...engineeringAgent, receiptsYen: 9_999_999, engineeringWork: [work, item] }), /予算/);
  assert.throws(() => trial({ engineeringWork: [{ ...work, actualYen: work.capYen + 1 }] }), /承認額/);
  assert.throws(() => simulateFund({ agents: [engineeringAgent, { ...example.agents[1], engineeringWork: [work] }] }), /ID/);
  assert.throws(() => trial({ engineeringWork: [{ ...work, stage: 'unsupported' }] }), /工程/);
});

void test('opening deposits aggregate by owner before residual yen are awarded', () => {
  const result = trial({
    receiptsYen: 1, deductionsYen: 0, priorLossYen: 0, reserveYen: 0,
    contributions: [
      { contributorId: 'a', amountYen: 1, paymentRef: 'first' },
      { contributorId: 'b', amountYen: 2 },
      { contributorId: 'a', amountYen: 1, paymentRef: 'next' },
    ],
  });
  assert.deepEqual(result.allocations, [
    { contributorId: 'a', payoutYen: 1 }, { contributorId: 'b', payoutYen: 0 },
  ]);
});

void test('all repeated owner deposits require references; allocation line references are unique across pools', () => {
  const legacy = example.agents[0].contributions[0];
  const documented = { ...legacy, paymentRef: 'allocation-1' };
  for (const contributions of [[legacy, documented], [documented, legacy], [documented, documented]]) {
    assert.throws(() => trial({ contributions }));
  }
  assert.throws(() => simulateFund({
    agents: example.agents.map((agent) => ({ ...agent, contributions: [documented] })),
  }), /ID/);
});
