import { NoahAgentError } from './noah-agent-upload.ts';
import { isNoahRevenueOperation, noahRevenueReadContext, storedRevenueDispatch, type NoahRevenueConfig, type NoahRevenueOperation } from './noah-revenue-operation.ts';
import { noahWorkRevenueReceipt } from './noah-work-revenue-receipt.ts';
import { teikibinMonth } from './noah-teikibin.ts';
import type { WorkJob } from './workflow.ts';

export type NoahOwnerObservation = {
  kind: 'owner-observations'; month: string; ownerScope: string;
  state: 'observed' | 'partial' | 'unobserved' | 'over-limit';
  matchedWorkCount: number | null; pendingWorkCount: number | null;
  paidYen: number | null; costYen: number | null; authorShareYen: number | null; netYen: number | null;
  projectedOwnerYen: number | null; projectedCommunityYen: number | null; settledCommunityYen: null;
};
const sources = { approved: 'asp-approval', paid: 'bank-deposit', cost: 'final-work-cost' } as const;
const hash = /^[a-f0-9]{64}$/;
const workLimit = 100;

function position(operation: NoahRevenueOperation, owner: string, cutoff: number) {
  const receipts = operation.receipts.filter(receipt => receipt.observedAt < cutoff);
  const r = noahWorkRevenueReceipt({ ...operation, receipts }, owner);
  if (r.paidYen === null || r.costYen === null || !['confirmed', 'not-applicable'].includes(r.authorShareStatus)) return null;
  return { paid: r.paidYen, cost: r.costYen, author: r.authorShareYen ?? 0 };
}

/** A job first enters the subtotal when both deposit and final cost have been attested.
 * Subsequent installments contribute only the difference between the two JST month boundaries. */
export async function observedNoahRewards(db: Pick<D1Database, 'prepare'>, owner: string, scope: string, inputMonth: string | null, now: number, config?: NoahRevenueConfig): Promise<NoahOwnerObservation> {
  const month = teikibinMonth(inputMonth, now);
  const [year, oneBasedMonth] = month.split('-').map(Number);
  const start = Date.UTC(year, oneBasedMonth - 1, 1, -9);
  const end = Math.min(Date.UTC(year, oneBasedMonth, 1, -9), now + 1);
  const rows = await db.prepare(`SELECT payload FROM work_jobs WHERE user_id=?
    AND json_extract(payload,'$.noahRevenue.schema')='noah-work-revenue/1'
    AND json_extract(payload,'$.templateId') IN ('noah-revenue-operation','noah-agent-remote')
    AND ((json_extract(payload,'$.createdAt') >= ? AND json_extract(payload,'$.createdAt') < ?)
      OR EXISTS(SELECT 1 FROM json_each(payload,'$.noahRevenue.receipts') r
        WHERE json_extract(r.value,'$.observedAt') >= ? AND json_extract(r.value,'$.observedAt') < ?))
    LIMIT ?`).bind(owner, new Date(start).toISOString(), new Date(end).toISOString(), start, end, workLimit + 1).all<{ payload: string }>();
  const summary: NoahOwnerObservation = { kind: 'owner-observations', month, ownerScope: scope, state: 'unobserved',
    matchedWorkCount: 0, pendingWorkCount: 0, paidYen: null, costYen: null, authorShareYen: null, netYen: null,
    projectedOwnerYen: null, projectedCommunityYen: null, settledCommunityYen: null };
  if (rows.results.length > workLimit) return { ...summary, state: 'over-limit', matchedWorkCount: null, pendingWorkCount: null };
  let paid = 0, cost = 0, author = 0, matched = 0, pending = 0;
  for (const row of rows.results) {
    const job = JSON.parse(row.payload) as WorkJob;
    const operation = noahRevenueReadContext(job, owner, config)?.operation;
    if (!operation?.issuer || (!isNoahRevenueOperation(job) && !storedRevenueDispatch(job)) || !Array.isArray(operation.receipts)
      || !operation.receipts.every(r => r && Object.hasOwn(sources, r.stage) && r.source === sources[r.stage]
        && hash.test(r.reference) && hash.test(r.evidenceSha256) && Number.isSafeInteger(r.observedAt) && r.observedAt > 0)) {
      pending++;
      continue;
    }
    const after = position(operation, owner, end);
    if (!after) { pending++; continue; }
    const before = position(operation, owner, start);
    if (before && !operation.receipts.some(r => r.stage !== 'approved' && r.observedAt >= start && r.observedAt < end)) continue;
    paid += after.paid - (before?.paid ?? 0);
    cost += after.cost - (before?.cost ?? 0);
    author += after.author - (before?.author ?? 0);
    matched++;
  }
  const net = paid - cost - author;
  if (![paid, cost, author, net].every(Number.isSafeInteger)) throw new NoahAgentError('金額の集計上限を超えました。', 422);
  summary.matchedWorkCount = matched;
  summary.pendingWorkCount = pending;
  if (!matched) return summary;
  const community = pending ? null : Math.floor(Math.max(0, net) / 10);
  return { ...summary, state: pending ? 'partial' : 'observed', paidYen: paid, costYen: cost, authorShareYen: author, netYen: net,
    projectedCommunityYen: community, projectedOwnerYen: community === null ? null : net - community };
}
