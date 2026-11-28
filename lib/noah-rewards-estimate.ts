import { NoahAgentError } from './noah-agent-upload.ts';
import { TEIKIBIN_LIMITS } from './noah-teikibin.ts';

export type NoahRewardMode = 'reward' | 'card';
export type NoahRewardScenario = {
  recipientCount: number;
  profitableOwnerCount: number;
  jobsPerOwner: number;
  netPerJobYen: number;
  companySurplusYen: number;
  agentCount: number | null;
  receivedContributionYen: number | null;
  openingReserveYen: number;
  fundedMonthsRemaining: number;
  openingGoodsYen: number;
  monthlyUsageYen: number;
  boxCostYen: number;
  cashGoalYen: number;
};

export const defaultRewardScenario: NoahRewardScenario = {
  recipientCount: 300, profitableOwnerCount: 120, jobsPerOwner: 12, netPerJobYen: 2500,
  companySurplusYen: 400000, agentCount: null, receivedContributionYen: null,
  openingReserveYen: 0, fundedMonthsRemaining: 0, openingGoodsYen: 0, monthlyUsageYen: 0, boxCostYen: 3000, cashGoalYen: 10000,
};
const esimPrice = 800;
const floorPerPerson = 1000;
const termMonths = 3;

function intIn(value: unknown, low: number, high: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < low || value > high) {
    throw new NoahAgentError(`${label}は${low}〜${high}の整数で指定してください。`);
  }
  return value;
}

export function rewardScenario(value: unknown): NoahRewardScenario {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new NoahAgentError('試算条件を確認してください。');
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some(key => !Object.hasOwn(defaultRewardScenario, key))) throw new NoahAgentError('試算の項目を確認してください。');
  const p = { ...defaultRewardScenario, ...input };
  const n = intIn(p.recipientCount, 1, TEIKIBIN_LIMITS.people, '受取人数');
  intIn(p.profitableOwnerCount, 0, n, '仕事をする人数');
  intIn(p.jobsPerOwner, 0, 10000, '1人の有償件数');
  intIn(p.netPerJobYen, -1000000, 1000000, '1件の純利益');
  intIn(p.companySurplusYen, -1000000000, 1000000000, '会社の対象余剰');
  if (p.agentCount !== null) intIn(p.agentCount, 1, 1000000, '対象Agent数');
  if (p.receivedContributionYen !== null) intIn(p.receivedContributionYen, 0, 5000000000000, '照合済み拠出');
  intIn(p.openingReserveYen, 0, 1000000000, '繰越準備金');
  intIn(p.fundedMonthsRemaining, 0, termMonths, '資金を確保した残りの月数');
  if (p.openingReserveYen < p.fundedMonthsRemaining * n * floorPerPerson) throw new NoahAgentError('確約に必要な準備金が不足しています。');
  intIn(p.openingGoodsYen, 0, 1000000000, '繰越現物予算');
  intIn(p.monthlyUsageYen, 0, 1000000000, '月の従量料');
  intIn(p.boxCostYen, 1, 1000000, '1箱の総原価');
  intIn(p.cashGoalYen, 0, 1000000000, '本人の現金目標');
  return p;
}

type FundingPreview = {
  status: 'ready' | 'insufficient';
  cashOutlayYen: number | null;
  ownerCashYen: number | null;
  monthlyGoodsYen: number | null;
  monthsToBox: number | null;
  afterBoxYen: number | null;
  targetCashJobs: number | null;
  cashAtTargetYen: number | null;
  monthlyBoxJobsPerOwner: number | null;
  monthlyBoxProfitPerOwnerYen: number | null;
};

function fundingPreview(mode: NoahRewardMode, p: NoahRewardScenario, allocation: number, ownerRetained: number, company: number): FundingPreview {
  const cashOutlay = mode === 'card' ? esimPrice : 0;
  const goods = allocation - p.monthlyUsageYen - (esimPrice - cashOutlay);
  const collective = monthlyBoxTarget(p, company, mode);
  const goals = { monthlyBoxJobsPerOwner: collective.jobsPerOwner, monthlyBoxProfitPerOwnerYen: collective.profitPerOwnerYen };
  if (goods < 0) return { ...goals, targetCashJobs: null, cashAtTargetYen: null, status: 'insufficient', cashOutlayYen: null, ownerCashYen: null, monthlyGoodsYen: null, monthsToBox: null, afterBoxYen: null };
  const needed = Math.max(0, p.boxCostYen - p.openingGoodsYen);
  const months = needed === 0 ? 0 : goods === 0 ? null : Math.ceil(needed / goods);
  const required = p.cashGoalYen + cashOutlay;
  const profitNeeded = required ? Math.floor(10 * (required - 1) / 9) + 1 : 0;
  const targetCashJobs = profitNeeded === 0 ? 0 : p.netPerJobYen > 0 ? Math.ceil(profitNeeded / p.netPerJobYen) : null;
  const earned = targetCashJobs === null ? null : targetCashJobs * p.netPerJobYen;
  return { ...goals, targetCashJobs, cashAtTargetYen: earned === null ? null : earned - Math.floor(earned / 10) - cashOutlay,
    status: 'ready', cashOutlayYen: cashOutlay, ownerCashYen: ownerRetained - cashOutlay, monthlyGoodsYen: goods,
    monthsToBox: months, afterBoxYen: months === null ? null : p.openingGoodsYen + goods * months - p.boxCostYen };
}

function monthlyPool(company: number, received: number, p: NoahRewardScenario) {
  const incoming = received + company;
  const monthFloor = p.recipientCount * floorPerPerson;
  const cap = monthFloor * termMonths;
  const deposit = Math.min(Math.floor(received / 5), Math.max(0, cap - p.openingReserveYen), Math.max(0, incoming - monthFloor));
  const draw = p.fundedMonthsRemaining > 0 ? Math.max(0, monthFloor - incoming) : 0;
  return { cap, deposit, draw, distributable: incoming - deposit + draw };
}

/** Integer search includes rounding of each owner's contribution and the cap on the reserve. */
function monthlyBoxTarget(p: NoahRewardScenario, company: number, mode: NoahRewardMode) {
  const target = (p.boxCostYen + p.monthlyUsageYen + (mode === 'reward' ? esimPrice : 0)) * p.recipientCount;
  const enough = (profit: number) => {
    const received = p.receivedContributionYen ?? Math.floor(profit / 10) * p.profitableOwnerCount;
    return monthlyPool(company, received, p).distributable >= target;
  };
  if (p.receivedContributionYen !== null) {
    if (!enough(0)) return { profitPerOwnerYen: null, jobsPerOwner: null };
    // A fixed receipt cannot imply less work than it already took to fund it.
    const minimum = p.profitableOwnerCount ? 10 * Math.ceil(p.receivedContributionYen / p.profitableOwnerCount) : 0;
    return { profitPerOwnerYen: minimum, jobsPerOwner: minimum === 0 ? 0 : p.netPerJobYen > 0 ? Math.ceil(minimum / p.netPerJobYen) : null };
  }
  if (enough(0)) return { profitPerOwnerYen: 0, jobsPerOwner: 0 };
  if (!p.profitableOwnerCount) return { profitPerOwnerYen: null, jobsPerOwner: null };
  let low = 0;
  // Even while 20% is reserved, a contribution of 2 × the whole target covers the monthly requirement.
  let high = 20 * Math.ceil(target / p.profitableOwnerCount);
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (enough(mid)) high = mid;
    else low = mid;
  }
  return { profitPerOwnerYen: high, jobsPerOwner: p.netPerJobYen > 0 ? Math.ceil(high / p.netPerJobYen) : null };
}

/** Monthly what-if: identical trading owners plus zero-profit recipients; signed profits include failed work and costs.
 * Inputs represent a post-eligibility month and costs/author/device payments have already been deducted once.
 * Receipts, asset balances and contracts are never written by this calculation. */
export function estimateNoahRewards(input: unknown = {}) {
  const p = rewardScenario(input);
  const n = p.recipientCount;
  const owners = p.profitableOwnerCount;
  const ownerProfit = owners > 0 ? p.netPerJobYen * p.jobsPerOwner : 0;
  const ownerDue = Math.floor(Math.max(ownerProfit, 0) / 10);
  const due = ownerDue * owners;
  // Null means assume full receipt only in the simulation; explicit zero means no cash was received.
  const received = p.receivedContributionYen ?? due;
  if (received > due) throw new NoahAgentError('照合済み拠出は当月の拠出見込額を超えられません。');
  const company = Math.floor(Math.max(0, p.companySurplusYen) * 0.75);
  const { cap, deposit, draw, distributable } = monthlyPool(company, received, p);
  const allocation = Math.floor(distributable / n);
  const retained = ownerProfit - ownerDue;
  const middle = owners * 2 === n ? ownerProfit / 2 : owners * 2 > n ? ownerProfit : 0;
  return {
    kind: 'simulation' as const, scenario: p,
    estimate: {
      retainedOwnerYen: retained, ownerProfitYen: ownerProfit, ownerContributionYen: ownerDue,
      aggregateProfitsYen: ownerProfit * owners, contributionDueYen: due, contributionReceivedYen: received,
      companyShareYen: company, reserveDepositYen: deposit, reserveDrawYen: draw, reserveClosingYen: p.openingReserveYen + deposit - draw,
      reserveTargetYen: cap, floorFunded: p.fundedMonthsRemaining > 0,
      distributableYen: distributable, grossAllocationYen: allocation, remainderYen: distributable % n,
      ownerMeanYen: ownerProfit * owners / n, retainedMeanYen: retained * owners / n, ownerMedianYen: middle,
      profitableShare: ownerProfit > 0 ? owners / n : 0, agentMeanYen: p.agentCount === null ? null : ownerProfit * owners / p.agentCount,
      contributionReceiptAssumed: p.receivedContributionYen === null,
      modes: { reward: fundingPreview('reward', p, allocation, retained, company), card: fundingPreview('card', p, allocation, retained, company) },
    },
  };
}
export type NoahRewardView = ReturnType<typeof estimateNoahRewards> & { ownerScope: string | null; selectedMode: NoahRewardMode | null; preferenceAvailable: boolean; preferenceRevision: number };
