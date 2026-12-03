import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Two independent, fictional pools of the team's own capital. All amounts are yen.
export const example = {
  agents: [
    {
      agentId: 'agent-a',
      contributions: [
        { contributorId: 'own-a', amountYen: 60_000 },
        { contributorId: 'own-b', amountYen: 40_000 },
      ],
      receiptsYen: 30_000, deductionsYen: 16_000, priorLossYen: 1_000, reserveYen: 3_000,
    },
    {
      agentId: 'agent-b',
      contributions: [{ contributorId: 'own-b', amountYen: 20_000 }],
      receiptsYen: 3_000, deductionsYen: 5_000, priorLossYen: 0, reserveYen: 0,
    },
  ],
};

export const eveExample = {
  agents: [
    {
      ...example.agents[0],
      contributions: [
        { contributorId: 'own-a', amountYen: 20_000, paymentRef: 'payment-1-a' },
        { contributorId: 'own-a', amountYen: 40_000, paymentRef: 'payment-2-a' },
        { contributorId: 'own-b', amountYen: 40_000, paymentRef: 'payment-3-a' },
      ],
      deductionsYen: 10_000,
      engineeringWork: [
        { workId: 'eve-build-1', authorId: 'author-a', stage: 'build', capYen: 7_000, actualYen: 6_000 },
      ],
    },
    example.agents[1],
  ],
};

function requireFields(value, keys, optional = []) {
  const allowed = [...keys, ...optional];
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !Object.keys(value).every((key) => allowed.includes(key)) || !keys.every((key) => Object.hasOwn(value, key))) {
    throw new Error(`入力項目を確認してください。必須項目は ${keys.join(', ')} です。`);
  }
}

const validId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id);

function uniqueId(id, seen) {
  if (!validId(id) || seen.has(id)) {
    throw new Error('IDには重複のない半角英数字・ハイフン・下線を指定してください。');
  }
  seen.add(id);
}

function yen(value, key, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${key}には${minimum}円以上の安全に表現できる整数を指定してください。`);
  }
  return BigInt(value);
}

function outputYen(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new Error('計算結果が円単位の表示上限を超えました。');
  return number;
}

function positive(value) {
  return value > 0n ? value : 0n;
}

function allocate(contributions, capital, distribution) {
  const rows = contributions.map(({ contributorId, amount }) => {
    const numerator = amount * distribution;
    return { contributorId, payout: numerator / capital, remainder: numerator % capital };
  });
  const extra = distribution - rows.reduce((sum, row) => sum + row.payout, 0n);
  // Give residual yen to the largest fractional claims, breaking ties by ASCII ID.
  const rank = [...rows].sort((a, b) => {
    if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
    return Number(a.contributorId > b.contributorId) - Number(a.contributorId < b.contributorId);
  });
  for (let index = 0; index < Number(extra); index++) rank[index].payout++;
  return rows.map(({ contributorId, payout }) => ({ contributorId, payoutYen: outputYen(payout) }));
}

function engineeringBudget(work, ceiling, workIds) {
  if (!Array.isArray(work)) throw new Error('engineeringWorkは作業の配列で指定してください。');
  let settled = 0n;
  let reserved = 0n;
  let pending = false;
  for (const item of work) {
    requireFields(item, ['workId', 'authorId', 'stage', 'capYen', 'actualYen']);
    uniqueId(item.workId, workIds);
    if (!validId(item.authorId) || !['design', 'build', 'test', 'improve'].includes(item.stage)) {
      throw new Error('開発Workの作者IDと工程を確認してください。');
    }
    const cap = yen(item.capYen, 'capYen');
    if (cap > ceiling) throw new Error('開発Workの上限がこのAgentの予算を超えています。');
    if (item.actualYen === null) {
      pending = true;
      reserved += cap;
    } else {
      const actual = yen(item.actualYen, 'actualYen');
      if (actual > cap) throw new Error('開発Workの確定費用が承認額を超えています。');
      settled += actual;
    }
  }
  const available = ceiling - settled - reserved;
  if (available < 0n) throw new Error('開発Workの予約額と確定費用の合計がこのAgentの予算を超えています。');
  return {
    settled,
    pending,
    report: {
      capitalBudgetYen: outputYen(ceiling),
      settledYen: outputYen(settled),
      reservedYen: outputYen(reserved),
      availableYen: outputYen(available),
      work: work.map((item) => ({ ...item })),
    },
  };
}

// Capital is fixed at period open. paymentRef identifies an allocation line within a transfer.
function openingContributions(entries, paymentRefs) {
  if (!Array.isArray(entries) || !entries.length) {
    throw new Error('各Agentに1件以上の期首出資が必要です。');
  }
  const holders = new Map();
  for (const entry of entries) {
    requireFields(entry, ['contributorId', 'amountYen'], ['paymentRef']);
    const { contributorId } = entry;
    if (!validId(contributorId)) throw new Error('出資者IDを確認してください。');
    const referenced = Object.hasOwn(entry, 'paymentRef');
    if (referenced) uniqueId(entry.paymentRef, paymentRefs);
    const holder = holders.get(contributorId);
    if (holder && !(referenced && holder.referenced)) {
      throw new Error('同じ人の複数回の期首出資には、すべての行に一意な入金配賦番号が必要です。');
    }
    const amount = yen(entry.amountYen, 'amountYen', 1) + (holder?.amount ?? 0n);
    holders.set(contributorId, { contributorId, amount, referenced });
  }
  return [...holders.values()];
}

function closeAgent(agent, agentIds, workIds, paymentRefs) {
  requireFields(agent, ['agentId', 'contributions', 'receiptsYen', 'deductionsYen', 'priorLossYen', 'reserveYen'], ['engineeringWork']);
  uniqueId(agent.agentId, agentIds);
  const contributions = openingContributions(agent.contributions, paymentRefs);
  const capital = contributions.reduce((sum, entry) => sum + entry.amount, 0n);
  const receipts = yen(agent.receiptsYen, 'receiptsYen');
  // For itemized inputs deductionsYen contains only non-engineering expenses/obligations.
  const otherDeductions = yen(agent.deductionsYen, 'deductionsYen');
  const priorLoss = yen(agent.priorLossYen, 'priorLossYen');
  const reserve = yen(agent.reserveYen, 'reserveYen');
  const engineering = Object.hasOwn(agent, 'engineeringWork')
    ? engineeringBudget(agent.engineeringWork, positive(capital - priorLoss - otherDeductions), workIds)
    : null;
  const pending = engineering?.pending;
  const net = receipts - otherDeductions - (engineering?.settled ?? 0n);
  const remaining = net - priorLoss;
  const distribution = pending ? 0n : positive(remaining - reserve);
  return {
    agentId: agent.agentId,
    capitalYen: outputYen(capital),
    ...(engineering && { closeStatus: pending ? 'pending' : 'closed', engineering: engineering.report }),
    netYen: pending ? null : outputYen(net),
    closingLossYen: pending ? null : outputYen(positive(-remaining)),
    retainedProfitYen: pending ? null : outputYen(positive(remaining) - distribution),
    distributionYen: outputYen(distribution),
    allocations: allocate(contributions, capital, distribution),
  };
}

export function simulateFund(input) {
  requireFields(input, ['agents']);
  if (!Array.isArray(input.agents) || !input.agents.length) throw new Error('Agentを1件以上指定してください。');
  const ids = new Set();
  const workIds = new Set();
  const paymentRefs = new Set();
  return { mode: 'simulation', currency: 'JPY', agents: input.agents.map((agent) => closeAgent(agent, ids, workIds, paymentRefs)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1) throw new Error('引数は試算用JSONのパス1件または --eve-example です。');
    let input = example;
    if (args[0] === '--eve-example') input = eveExample;
    else if (args.length) input = JSON.parse(await readFile(args[0], 'utf8'));
    process.stdout.write(JSON.stringify(simulateFund(input), null, 2) + '\n');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
