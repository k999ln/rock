import { parseCsv } from './csv-table.ts';
import {
  NoahAgentError,
  noahSha256,
  noahUploadId,
} from './noah-agent-upload.ts';
import {
  EVE_AGENT_IDS,
  EVE_AGENT_SHA256,
  isEveParticipantAgent,
} from './noah-eve-participant.ts';

type Database = Pick<D1Database, 'prepare' | 'batch'>;
type Decision = 'use' | 'edit' | 'reject';
type Mode = 'normal' | 'strict' | 'sample' | 'paused';
type Reason = 'format' | 'content' | 'missing' | 'other';
type Group = {
  owner: string;
  environment: string;
  kind: string;
  version: string;
};
type Feedback = {
  operationId: string;
  decision: Decision;
  reason: Reason | null;
  editedHash: string | null;
  requireSourceNumbers: boolean;
  at: number;
};
type Input = Omit<Feedback, 'at'> & {
  jobId: string;
  receiptId: string;
  previousOperationId: string | null;
};
type EventRow = {
  jobId: string;
  operationId: string;
  decision: Decision;
  reason: Reason | null;
  editedHash: string | null;
  numbers: number;
  at: number;
  previousOperationId: string | null;
};
const feedback = (e: EventRow): Feedback => ({
  operationId: e.operationId,
  decision: e.decision,
  reason: e.reason,
  editedHash: e.editedHash,
  requireSourceNumbers: e.numbers === 1,
  at: e.at,
});
const eventFields = `e.job_id AS jobId,e.operation_id AS operationId,e.decision,e.reason,
  e.edited_hash AS editedHash,e.require_numbers AS numbers,e.recorded_at AS at,e.prior_operation AS previousOperationId`;
const groupFilter =
  'b.owner_scope=? AND b.environment=? AND b.task_kind=? AND b.agent_version=?';
const groupArgs = (g: Group) => [g.owner, g.environment, g.kind, g.version];
const changed = () =>
  new NoahAgentError(
    '見本が更新されました。再読み込みして確認してください。',
    409,
  );
const missing = () =>
  new NoahAgentError('評価できる成果が見つかりません。', 404);
export const reviewModeSql = `SELECT COALESCE(SUM(1+b.revision),0) FROM noah_compute_review_jobs b WHERE ${groupFilter}`;

export function reviewGroup(
  owner: string,
  environment: string,
  agents: unknown,
): Group {
  if (
    !Array.isArray(agents) ||
    agents.length < 1 ||
    agents.length > 4 ||
    !agents.every(isEveParticipantAgent) ||
    (agents.includes(EVE_AGENT_IDS[2]) &&
      agents.some((x) => x !== EVE_AGENT_IDS[2]))
  ) {
    throw new NoahAgentError('対応するAgentの組み合わせを確認してください。');
  }
  const last = agents[agents.length - 1];
  const kind =
    last === EVE_AGENT_IDS[2]
      ? 'CSVの整形'
      : last === EVE_AGENT_IDS[1]
        ? '記事の下書き'
        : '出典の整形';
  return {
    owner,
    environment,
    kind,
    version: EVE_AGENT_SHA256 + '/' + agents.join('+'),
  };
}

export function readReviewInput(body: Record<string, unknown>): Input {
  const {
    decision,
    reason = null,
    editedHash = null,
    requireSourceNumbers = false,
  } = body;
  if (
    (decision !== 'use' && decision !== 'edit' && decision !== 'reject') ||
    (reason !== null &&
      (decision !== 'reject' ||
        typeof reason !== 'string' ||
        !['format', 'content', 'missing', 'other'].includes(reason))) ||
    (editedHash !== null &&
      (decision !== 'edit' ||
        typeof editedHash !== 'string' ||
        !/^[a-f0-9]{64}$/u.test(editedHash))) ||
    typeof requireSourceNumbers !== 'boolean'
  )
    throw new NoahAgentError('採否と保存する項目を確認してください。');
  return {
    decision,
    reason: reason as Reason | null,
    editedHash,
    requireSourceNumbers,
    operationId: noahUploadId(body.operationId),
    jobId: noahUploadId(body.jobId),
    receiptId: noahUploadId(body.receiptId),
    previousOperationId:
      body.previousOperationId === null
        ? null
        : noahUploadId(body.previousOperationId),
  };
}

// The requester confirmation schedule never replaces independent execution/verification.
export function nextReviewMode(history: Decision[]): Mode {
  let mode: Mode = 'normal',
    strictCount = 0,
    strictRejects = 0,
    consecutiveUses = 0;
  for (const [i, decision] of history.entries()) {
    consecutiveUses = decision === 'use' ? consecutiveUses + 1 : 0;
    if (mode === 'strict') {
      strictCount++;
      if (decision === 'reject') strictRejects++;
      if (strictCount === 5) {
        if (strictRejects) return 'paused';
        mode = 'normal';
      }
      continue;
    }
    if (
      history
        .slice(Math.max(0, i - 4), i + 1)
        .filter((value) => value === 'reject').length >= 2
    ) {
      mode = 'strict';
      strictCount = 0;
      strictRejects = 0;
    } else {
      mode = consecutiveUses >= 10 ? 'sample' : 'normal';
    }
  }
  return mode;
}
// Compare multiplicities. Grouping separators and Unicode presentation are normalized within
// each cell, so adjacent CSV fields are never mistaken for a single grouped number.
export function preservesSourceNumbers(
  source: string,
  result: string,
  csv = false,
) {
  function tokens(text: string) {
    const table = csv ? parseCsv(text) : null;
    const fields = table ? [...table.headers, ...table.rows.flat()] : [text];
    const out: string[] = [];
    for (const field of fields) {
      const normalized = field.normalize('NFKC').replaceAll('−', '-');
      const found =
        normalized.match(
          /[+-]?(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.[0-9]+)?(?:e[+-]?[0-9]+)?/giu,
        ) ?? [];
      for (const value of found)
        out.push(value.toLowerCase().replaceAll(',', '').replace(/^\+/u, ''));
    }
    return out;
  }
  const available = new Map<string, number>();
  for (const token of tokens(result))
    available.set(token, (available.get(token) ?? 0) + 1);
  for (const token of tokens(source)) {
    const count = available.get(token) ?? 0;
    if (!count) return false;
    available.set(token, count - 1);
  }
  return true;
}

export function createComputeReviewBook(db: Database) {
  const q = (sql: string, ...args: (string | number | null)[]) =>
    db.prepare(sql).bind(...args);
  async function ledgerAvailable() {
    // The rollout switch controls new feedback. Turning it off must not discard units
    // already earned or reverse holds, but pre-migration installations still work.
    const row = await q(
      "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('noah_compute_review_jobs','noah_compute_review_events','noah_compute_review_quota_adjustments')",
    ).first<{ n: number }>();
    if (row?.n === 0) return false;
    if (row?.n !== 3)
      throw new NoahAgentError('検収台帳の更新を確認してください。', 503);
    return true;
  }
  async function usesBook(owner: string, environment: string, kind: string) {
    return !!(await q(
      'SELECT 1 FROM noah_compute_review_jobs WHERE owner_scope=? AND environment=? AND task_kind=? AND forgotten=0 LIMIT 1',
      owner,
      environment,
      kind,
    ).first());
  }
  async function plan(group: Group, now: number) {
    const rows = await q(
      `SELECT b.revision,b.mode,b.forgotten,b.needs_revision,e.decision,j.status,j.deadline FROM noah_compute_review_jobs b
      JOIN noah_compute_jobs j ON j.id=b.job_id LEFT JOIN noah_compute_review_events e ON e.operation_id=b.last_operation
      WHERE ${groupFilter} ORDER BY b.rowid`,
      ...groupArgs(group),
    ).all<{
      revision: number;
      mode: Mode;
      forgotten: number;
      needs_revision: number;
      decision: Decision | null;
      status: string;
      deadline: number;
    }>();
    const entries = rows.results;
    const decisions = entries.flatMap((x) =>
      x.forgotten || !x.decision ? [] : [x.decision],
    );
    const mode = nextReviewMode(decisions);
    const sampled = entries.filter(
      (x) =>
        x.mode === 'sample' &&
        !x.needs_revision &&
        (x.status === 'completed' ||
          (['queued', 'leased'].includes(x.status) && x.deadline > now)),
    ).length;

    return {
      mode,
      taskKind: group.kind,
      requestConfirmation: mode !== 'sample' || (sampled + 1) % 5 === 0,
      watermark: entries.reduce((total, x) => total + 1 + x.revision, 0),
      waiting:
        mode === 'strict' &&
        entries.some(
          (x) =>
            x.mode === 'strict' &&
            !x.needs_revision &&
            !x.forgotten &&
            !x.decision &&
            (x.status === 'completed' ||
              (['queued', 'leased'].includes(x.status) && x.deadline > now)),
        ),
    };
  }
  async function reviewed(owner: string, input: Input, now: number) {
    const base = await q(
      `SELECT j.receipt_id,c.result_json,b.forgotten FROM noah_compute_jobs j
      JOIN noah_compute_review_jobs b ON b.job_id=j.id JOIN noah_compute_chain_payloads c ON c.job_id=j.id
      WHERE j.id=? AND j.owner_scope=? AND j.status='completed' AND j.receipt_id=? AND b.needs_revision=0`,
      input.jobId,
      owner,
      input.receiptId,
    ).first<{ receipt_id: string; result_json: string; forgotten: number }>();
    if (!base?.result_json) throw missing();
    if (base.forgotten) throw changed();
    const outputHash = await noahSha256(
      new TextEncoder().encode(JSON.parse(base.result_json).text),
    );
    await db.batch([
      q(
        `INSERT INTO noah_compute_review_events(operation_id,job_id,prior_operation,decision,reason,edited_hash,require_numbers,output_hash,recorded_at)
        SELECT ?,b.job_id,?,?,?,?,?,?,? FROM noah_compute_review_jobs b WHERE b.job_id=? AND b.owner_scope=?
        AND b.forgotten=0 AND b.last_operation IS ? AND (SELECT count(*) FROM noah_compute_review_jobs v
        JOIN noah_compute_review_events h ON h.job_id=v.job_id WHERE v.owner_scope=b.owner_scope AND h.recorded_at>?) < 30
        ON CONFLICT(operation_id) DO NOTHING`,
        input.operationId,
        input.previousOperationId,
        input.decision,
        input.reason,
        input.editedHash,
        Number(input.requireSourceNumbers),
        outputHash,
        now,
        input.jobId,
        owner,
        input.previousOperationId,
        now - 60000,
      ),
      q(
        `UPDATE noah_compute_review_jobs SET last_operation=?,revision=revision+1,quota_released=CASE WHEN ? < period_end THEN ? ELSE quota_released END WHERE job_id=? AND owner_scope=?
        AND forgotten=0 AND last_operation IS ? AND EXISTS (SELECT 1 FROM noah_compute_review_events e WHERE e.operation_id=? AND e.job_id=? AND e.prior_operation IS ?)`,
        input.operationId,
        now,
        Number(input.decision === 'reject'),
        input.jobId,
        owner,
        input.previousOperationId,
        input.operationId,
        input.jobId,
        input.previousOperationId,
      ),
      q(
        `INSERT INTO noah_compute_review_quota_adjustments(operation_id,job_id,contract_attempt,provider_subscription,delta,recorded_at,period_start)
        SELECT op,job,contract,subscription,delta,?,target FROM (
        SELECT e.operation_id AS op,b.job_id AS job,j.contract_attempt AS contract,b.provider_subscription AS subscription,
        (e.decision='reject')-b.quota_released-COALESCE((SELECT sum(a.delta) FROM noah_compute_review_quota_adjustments a WHERE a.job_id=b.job_id),0) AS delta,
        CASE WHEN s.period_start>=b.period_end AND s.period_start<=? AND ?<s.period_end AND s.closed=0 AND s.status IN ('active','ending')
          AND s.owner_scope=b.owner_scope AND b.environment=json_array(s.mode,s.stripe_account) AND s.subscription_id=b.provider_subscription
          THEN s.period_start END AS target
        FROM noah_compute_review_jobs b JOIN noah_compute_jobs j ON j.id=b.job_id
        JOIN noah_compute_review_events e ON e.operation_id=b.last_operation LEFT JOIN noah_compute_subscriptions s ON s.attempt=j.contract_attempt
        WHERE b.job_id=? AND b.owner_scope=? AND e.operation_id=? AND b.provider_subscription IS NOT NULL AND b.period_end<=?)
        WHERE delta IN (-1,1) ON CONFLICT(operation_id) DO NOTHING`,
        now,
        now,
        now,
        input.jobId,
        owner,
        input.operationId,
        now,
      ),
    ]);
    const saved = await q(
      `SELECT ${eventFields} FROM noah_compute_review_events e JOIN noah_compute_review_jobs b ON b.job_id=e.job_id
      WHERE b.owner_scope=? AND e.operation_id=?`,
      owner,
      input.operationId,
    ).first<EventRow>();
    if (
      !saved &&
      (await q(
        `SELECT 1 FROM noah_compute_review_jobs b WHERE b.job_id=? AND b.owner_scope=? AND b.forgotten=0 AND b.last_operation IS ?
      AND (SELECT count(*) FROM noah_compute_review_jobs v JOIN noah_compute_review_events h ON h.job_id=v.job_id
      WHERE v.owner_scope=b.owner_scope AND h.recorded_at>?) >= 30`,
        input.jobId,
        owner,
        input.previousOperationId,
        now - 60000,
      ).first())
    ) {
      throw new NoahAgentError(
        '短時間の採否の更新上限に達しました。少し待ってから再度お試しください。',
        429,
      );
    }
    if (
      !saved ||
      saved.jobId !== input.jobId ||
      saved.previousOperationId !== input.previousOperationId ||
      saved.decision !== input.decision ||
      saved.editedHash !== input.editedHash ||
      saved.reason !== input.reason ||
      saved.numbers !== Number(input.requireSourceNumbers)
    )
      throw changed();
    return { review: feedback(saved) };
  }
  async function decorate(owner: string, ids: string[]) {
    if (!ids.length) return new Map();
    const rows = await q(
      `SELECT b.job_id AS id,b.mode,b.task_kind AS taskKind,b.request_confirmation AS confirmation,b.needs_revision AS needsRevision,
      b.forgotten,${eventFields} FROM noah_compute_review_jobs b LEFT JOIN noah_compute_review_events e ON b.last_operation=e.operation_id
      WHERE b.owner_scope=? AND b.job_id IN (${ids.map(() => '?').join(',')})`,
      owner,
      ...ids,
    ).all<
      EventRow & {
        id: string;
        mode: Mode;
        taskKind: string;
        confirmation: number;
        needsRevision: number;
        forgotten: number;
      }
    >();
    return new Map(
      rows.results.map((x) => [
        x.id,
        {
          review: x.operationId ? feedback(x) : null,
          reviewForgotten: !!x.forgotten,
          reviewPlan: {
            mode: x.mode,
            taskKind: x.taskKind,
            requestConfirmation: !!x.confirmation,
            needsRevision: !!x.needsRevision,
          },
        },
      ]),
    );
  }
  async function exportBook(owner: string) {
    const rows = await q(
      `SELECT ${eventFields},e.output_hash AS outputHash,b.task_kind AS taskKind,b.agent_version AS agentVersion,
      j.receipt_id AS receiptId,b.last_operation=e.operation_id AS current FROM noah_compute_review_events e
      JOIN noah_compute_review_jobs b ON b.job_id=e.job_id JOIN noah_compute_jobs j ON j.id=b.job_id
      WHERE b.owner_scope=? AND b.forgotten=0 ORDER BY b.rowid,e.rowid`,
      owner,
    ).all();
    return {
      schema: 'noah-review-book/1',
      ownerScope: owner,
      examples: rows.results,
    };
  }
  async function forget(owner: string, jobId?: string) {
    const match =
      'owner_scope=? AND last_operation IS NOT NULL' +
      (jobId ? ' AND job_id=?' : '');
    const args = jobId ? [owner, jobId] : [owner];
    await db.batch([
      q(
        `DELETE FROM noah_compute_review_events WHERE job_id IN (SELECT job_id FROM noah_compute_review_jobs WHERE ${match})`,
        ...args,
      ),
      q(
        `UPDATE noah_compute_review_jobs SET forgotten=1,last_operation=NULL,revision=revision+1 WHERE ${match}`,
        ...args,
      ),
    ]);
    return { ok: true };
  }
  async function adjustments(
    owner: string,
    scope: { mode: string; accountId: string } | null,
  ) {
    if (!scope) return [];
    const rows = await q(
      `SELECT a.job_id AS jobId,a.delta,a.period_start AS periodStart,a.recorded_at AS at
      FROM noah_compute_review_quota_adjustments a JOIN noah_compute_review_jobs b ON b.job_id=a.job_id
      WHERE b.owner_scope=? AND b.environment=? ORDER BY a.rowid DESC LIMIT 50`,
      owner,
      JSON.stringify([scope.mode, scope.accountId]),
    ).all();
    return rows.results;
  }
  return {
    plan,
    reviewed,
    decorate,
    exportBook,
    forget,
    adjustments,
    ledgerAvailable,
    usesBook,
  };
}
