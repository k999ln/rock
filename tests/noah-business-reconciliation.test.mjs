// Anonymous, local-only evidence. No production records or credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyBusinessLedger,
  applyBusinessCommand,
  businessReport,
} from '../toolkits/noah-affiliate-agents/business-core.mjs';
import {
  applySourceObservation,
  matchBankEntries,
} from '../toolkits/noah-affiliate-agents/business-sources.mjs';

import {
  emptyBusinessAgent,
  runBusinessAgent,
} from '../toolkits/noah-affiliate-agents/business-runner.mjs';

const now = Date.parse('2026-11-23T04:00:00.000Z');
const day = '2026-11-23';
const config = {
  schema: 'noah-business-config/1',
  checkedAt: day,
  validUntil: day,
  offerId: 'fixture-offer',
  publicName: '合成研修',
  publicDescription: '合成説明',
  affiliateUrl: null,
  partnered: false,
  mediaApproved: false,
  contentApproved: false,
  approvalReference: null,
  channels: ['web'],
  rewardYen: 1000,
  approvalDays: 30,
  enabled: false,
};
const conversion = (id, patch = {}) => ({
  id,
  offerId: config.offerId,
  uix: null,
  occurredOn: day,
  status: 'approved',
  rewardYen: 1000,
  decisionOn: day,
  reason: null,
  sourceRef: 'fixture-asp-' + id,
  observedOn: day,
  ...patch,
});
const payout = (id, conversionIds, amountYen = 1000, patch = {}) => ({
  id,
  conversionIds,
  adjustmentsYen: 0,
  adjustmentReason: null,
  amountYen,
  paidOn: day,
  sourceRef: 'fixture-settlement-' + id,
  ...patch,
});
const bank = (id, payoutId, amountYen = 1000) => ({
  id,
  payoutId,
  amountYen,
  receivedOn: day,
  sourceRef: 'fixture-bank-' + id,
});
const apply = (s, action, rows) =>
  applyBusinessCommand(
    s,
    {
      requestId: 'fixture-request-' + s.revision,
      expectedRevision: s.revision,
      action,
      payload: { rows },
    },
    now,
  ).state;
const report = (s, sources = {}, at = now) =>
  businessReport(s, config, at, sources);
function emptyObservation(stream) {
  return {
    schema: 'noah-source-observation/1',
    stream,
    sourceUrl:
      'https://manage.rentracks.jp/manage/' +
      (stream === 'rentracks_payouts' ? 'detail_pay' : 'detail_sales'),
    observedAt: new Date(now).toISOString(),
    sha256: 'b'.repeat(64),
    scope:
      stream === 'rentracks_payouts'
        ? null
        : {
            from: day,
            to: day,
            dateBasis: stream === 'rentracks_orders' ? 'sales' : 'decision',
            allSites: true,
            allStates: true,
          },
    summary: {
      totalRows: 0,
      targetRows: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    },
    rows: [],
  };
}

await test('unobserved is null; observed zero keeps its scope and becomes stale, never bank evidence', () => {
  let ledger = emptyBusinessLedger(),
    sources = {};
  ledger = applyBusinessCommand(
    ledger,
    {
      requestId: 'fixture-campaign',
      expectedRevision: 0,
      action: 'campaign',
      payload: {
        id: 'fixture-campaign',
        channel: 'web',
        landingUrl: 'https://example.com/',
        title: '合成計画',
        budgetYen: 0,
        confirmed: true,
      },
    },
    now,
  ).state;
  const missing = report(ledger);
  assert.equal(missing.campaigns[0].generated, null);
  assert.equal(missing.campaigns[0].approvedYen, null);
  assert.equal(missing.campaigns[0].cashMatchedApprovedYen, null);
  for (const k of [
    'pendingYen',
    'approvedYen',
    'payoutReportedYen',
    'bankMatchedYen',
  ])
    assert.equal(missing.totals[k], null, k);
  assert.equal(missing.stages.orders.state, 'not_observed');
  for (const stream of [
    'rentracks_orders',
    'rentracks_approvals',
    'rentracks_payouts',
  ]) {
    ({ ledger, sources } = applySourceObservation(
      ledger,
      sources,
      emptyObservation(stream),
      config,
      now,
    ));
  }
  const zero = report(ledger, sources);
  assert.equal(zero.campaigns[0].generated, 0);
  assert.equal(zero.campaigns[0].approvedYen, 0);
  assert.equal(zero.campaigns[0].cashMatchedApprovedYen, null);
  assert.equal(zero.totals.pendingYen, 0);
  assert.equal(zero.totals.approvedYen, 0);
  assert.equal(zero.totals.payoutReportedYen, 0);
  assert.equal(zero.totals.bankMatchedYen, null);
  assert.equal(zero.stages.orders.scope.from, day);
  assert.equal(zero.stages.orders.observedAt, new Date(now).toISOString());
  const stale = report(ledger, sources, now + 86400001);
  assert.equal(stale.stages.orders.state, 'stale');
  assert.equal(stale.stages.orders.observedAt, zero.stages.orders.observedAt);
  assert.equal(stale.totals.bankMatchedYen, null);
});

await test('one bank transfer settles explicit multiple conversion lines and adjustments only after matching', () => {
  let s = apply(emptyBusinessLedger(), 'import_conversions', [
    conversion('a'),
    conversion('b', { rewardYen: 2000 }),
  ]);
  s = apply(s, 'import_payouts', [
    payout('combined', ['a', 'b'], 2900, {
      adjustmentsYen: -100,
      adjustmentReason: 'fixture-transfer-fee',
    }),
  ]);
  assert.equal(report(s).totals.approvedYen, 3000);
  assert.equal(report(s).totals.payoutReportedYen, 2900);
  assert.equal(report(s).totals.bankMatchedYen, null);
  assert.deepEqual(report(s).unmatchedPayouts, ['combined']);
  const d = bank('one', 'combined', 2900);
  s = apply(s, 'import_deposits', [d]);
  const retried = apply(s, 'import_deposits', [d]);
  assert.equal(report(retried).totals.bankMatchedYen, 2900);
  assert.equal(
    report(retried).totals.attributedApprovedCashYen,
    0,
    'anonymous media outcomes cannot be assigned to a consultation',
  );
  assert.deepEqual(report(retried).unmatchedPayouts, []);
  assert.equal(report(retried).stages.bank.completeBankCoverageVerified, false);
  assert.throws(() => apply(s, 'import_payouts', [payout('reuse', ['a'])]));
});

await test('rejection/withdrawal is not approval; later cancellation stays a discrepancy and cannot rewrite paid history', () => {
  let s = apply(emptyBusinessLedger(), 'import_conversions', [
    conversion('rejected', { status: 'rejected', reason: '申込取消（合成）' }),
  ]);
  assert.equal(report(s).totals.approvedYen, 0);
  assert.equal(report(s).rejectedReasons[0].reason, '申込取消（合成）');
  assert.throws(() => apply(s, 'import_payouts', [payout('no', ['rejected'])]));
  s = apply(s, 'import_conversions', [conversion('paid')]);
  s = apply(s, 'import_payouts', [payout('payment', ['paid'])]);
  const before = structuredClone(s);
  assert.throws(
    () =>
      apply(s, 'import_conversions', [
        conversion('paid', {
          status: 'rejected',
          reason: '承認後取消（合成）',
        }),
      ]),
    /差異/,
  );
  assert.deepEqual(
    s,
    before,
    'unresolved correction does not destroy the prior record',
  );
  assert.equal(report(s).totals.bankMatchedYen, null);
});

await test('one bank evidence row cannot be renamed and applied to a second payout; batches roll back', () => {
  let s = apply(emptyBusinessLedger(), 'import_conversions', [
    conversion('a'),
    conversion('b'),
  ]);
  s = apply(s, 'import_payouts', [payout('pa', ['a']), payout('pb', ['b'])]);
  const a = bank('a', 'pa'),
    b = { ...bank('b', 'pb'), sourceRef: a.sourceRef };
  const initial = structuredClone(s);
  assert.throws(() => apply(s, 'import_deposits', [a, b]), /銀行明細/);
  assert.deepEqual(s, initial);
  s = apply(s, 'import_deposits', [a]);
  assert.throws(() => apply(s, 'import_deposits', [b]), /銀行明細/);
  assert.equal(report(s).totals.bankMatchedYen, 1000);
  assert.deepEqual(report(s).unmatchedPayouts, ['pb']);
});

await test('legacy duplicate or broken deposit chains are reported unresolved, never operating cash', () => {
  let s = apply(emptyBusinessLedger(), 'import_conversions', [
    conversion('a'),
    conversion('b'),
  ]);
  s = apply(s, 'import_payouts', [payout('pa', ['a']), payout('pb', ['b'])]);
  s.deposits.a = bank('a', 'pa');
  s.deposits.b = { ...bank('b', 'pb'), sourceRef: s.deposits.a.sourceRef };
  let r = report(s);
  assert.equal(r.totals.bankMatchedYen, 0);
  assert.equal(r.stages.bank.state, 'needs_reconciliation');
  assert.equal(r.unmatchedDeposits.length, 2);
  delete s.deposits.b;
  s.deposits.a.amountYen = 999;
  r = report(s);
  assert.equal(r.totals.bankMatchedYen, 0);
  assert.equal(r.unmatchedDeposits[0].reason, 'settlement_mismatch');
});

await test('bank matching preserves ambiguous, wrong payer, missing and unsupported pooled settlements as unresolved', () => {
  const options = { accountMatched: true, payer: 'FIXTURE ASP' };
  const entry = {
    id: 'fixture-bank',
    direction: 'credit',
    payer: options.payer,
    amountYen: 1000,
    receivedOn: day,
    sourceRef: 'fixture-bank-row',
  };
  const p = payout('p', ['a']);
  assert.throws(() =>
    matchBankEntries([p], [entry, { ...entry, id: 'renamed' }], options),
  );
  assert.equal(
    matchBankEntries([p], [{ ...entry, payer: 'OTHER' }], options).unresolved[0]
      .reason,
    'no_match',
  );
  assert.equal(
    matchBankEntries(
      [p],
      [entry, { ...entry, id: 'second', sourceRef: 'another-row' }],
      options,
    ).unresolved[0].reason,
    'ambiguous',
  );
  assert.equal(
    matchBankEntries(
      [p, payout('q', ['b'])],
      [{ ...entry, amountYen: 2000 }],
      options,
    ).unresolved.length,
    2,
    'do not invent allocation between separate payment notices',
  );
  assert.deepEqual(matchBankEntries([p], [], options).rows, []);
});

await test('saved settlement chains require the original conversion evidence and chronology', () => {
  let s = apply(emptyBusinessLedger(), 'import_conversions', [conversion('a')]);
  s = apply(s, 'import_payouts', [payout('pa', ['a'])]);
  s = apply(s, 'import_deposits', [bank('a', 'pa')]);
  assert.equal(report(s).totals.bankMatchedYen, 1000);
  for (const patch of [
    { sourceRef: '' },
    { occurredOn: '2026-11-24' },
    { observedOn: '2026-11-22' },
    { observedOn: '2026-11-24' },
  ]) {
    const broken = structuredClone(s);
    Object.assign(broken.conversions.a, patch);
    const result = report(broken);
    assert.equal(result.totals.bankMatchedYen, 0, JSON.stringify(patch));
    assert.equal(result.unmatchedDeposits[0].reason, 'settlement_mismatch');
    assert.deepEqual(result.unmatchedPayouts, ['pa']);
  }
});

await test('improvement never treats unknown bank cash as zero or stale evidence as current', () => {
  const agent = { ...emptyBusinessAgent(), enabled: true };
  const missing = runBusinessAgent(agent, emptyBusinessLedger(), config, {
    now,
    origin: 'https://example.com',
  });
  assert.equal(missing.agent.decisions[0].evidence.finalDecisions, null);
  let s = apply(
    emptyBusinessLedger(),
    'import_conversions',
    Array.from({ length: 20 }, (_, i) =>
      conversion('final-' + i, { uix: 'nb.' + 'a'.repeat(32) }),
    ),
  );
  s.campaigns['guide-report'] = { id: 'guide-report' };
  s.leads.brief = { uix: 'nb.' + 'a'.repeat(32), campaign: 'guide-report' };
  const unbanked = runBusinessAgent(agent, s, config, {
    now,
    origin: 'https://example.com',
  });
  assert.equal(unbanked.agent.decisions[0].reason, '初期探索');
  s = apply(s, 'import_payouts', [
    payout('batch', Object.keys(s.conversions), 20000),
  ]);
  s = apply(s, 'import_deposits', [bank('bank', 'batch', 20000)]);
  let sources = {};
  for (const stream of [
    'rentracks_orders',
    'rentracks_approvals',
    'rentracks_payouts',
  ]) {
    ({ ledger: s, sources } = applySourceObservation(
      s,
      sources,
      emptyObservation(stream),
      config,
      now,
    ));
  }
  const matched = runBusinessAgent(agent, s, config, {
    now,
    sources,
    origin: 'https://example.com',
  });
  assert.equal(matched.agent.decisions[0].reason, '実績比較');
  const stale = runBusinessAgent(agent, s, config, {
    now: now + 86400001,
    sources,
    origin: 'https://example.com',
  });
  assert.equal(stale.agent.decisions[0].reason, '初期探索');
});
