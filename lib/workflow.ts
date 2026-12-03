import type { NoahEveRun } from './noah-eve-contract.ts';
import type {SkyUsageObservation} from './sky-usage-observation.ts';
import {
  parseCompositionPlan, reviseComposition, capabilityFor, runnableCompositionNodes,
  COMPOSITION_TEXT_LIMIT, type CompositionState, type CompositionArtifact,
  compositionRecipe, validateCompositionState,
} from './work-composition.ts';
import {
  createAmcGoal,
  validateAmcGoal,
  applyAmcEvent,
  AMC_TOOL_ID,
  type AmcBrief,
  type AmcEvent,
  type AmcGoal,
} from './amc-tool.ts';
import type { MaterialStudy } from './material-study.ts';
import type { NoahExecution } from './noah-execution.ts';
import type { NoahRemoteExecution } from './noah-remote-work.ts';
import {
  parseJenniferTaskJobCoordination,
  type JenniferTaskJobCoordination,
} from './jennifer-amc-execution.ts';
import { parseSkyAppRequest, parseSkyAppResult, type SkyAppBinding, type SkyAppResult } from './sky-app-contract.ts';

export const workflowTemplates = [
  {id:'noah-eve-text',name:'Eveで文章を作る',description:'Noahの担当でEveを使い、応答と使用量を保存します。',steps:[{id:'generate',title:'Eveの応答と使用量を確認',tool:'noah-eve-text',runner:'noah-eve'}]},
  {id:'free-cloud-text',name:'無料Cloudの文章生成',description:'無料Cloudで生成し、応答と使用量を記録して本人が確認します。',steps:[{id:'generate',title:'応答と使用量を取得',tool:'sky-free-cloud-text',runner:'free-cloud-text'}]},
  {
    id: 'material-invention', name: '物質候補の机上比較',
    description: '配合候補と安全上の不足を保存・確認します。実験、性能評価、装置操作は行いません。',
    steps: [{ id: 'generate', title: '候補と確認事項を生成', tool: 'rockstar-material-invention', runner: 'material-invention' }],
  },
  {
    id: 'sky-code-publication', name: 'Skyコードの公開',
    description: '本人が選んだ保護条件を検証し、コードを版付きで公開します。実行許可ではありません。',
    steps: [{ id: 'publish', title: '公開条件を検証してコードを保存', tool: 'sky-code-publication', runner: 'sky-code-publication' }],
  },
  {
    id: 'spider-security',
    name: 'SPIDERの入力検査',
    description: '明示入力を端末内で静的検査し、結果と範囲を確認します。安全認定や外部送信承認ではありません。',
    steps: [{ id: 'inspect', title: '入力の静的検査を実行する', tool: 'rockstar-spider', runner: 'spider-inspect' }],
  },
  {
    id: 'sky-citation-agent',
    name: 'Sky 出典整理Agent',
    description: 'ブラウザだけで依頼を受け、出典を整理した成果を本人の仕事として保存します。モデル推論や外部検索は行いません。',
    steps: [{ id: 'organize-sources', title: '出典を整理して成果を保存', tool: 'mr-citations', runner: 'sky-first-party' }],
  },
  {
    id: 'article',
    name: '記事の販売準備',
    description: '出典を整理し、無料版を作って内容を確認します。',
    steps: [
      {
        id: 'citations',
        title: '出典を整理',
        tool: 'mr-citations',
        runner: 'citations',
      },
      {
        id: 'free-article',
        title: '無料版を作成',
        tool: 'mr-free-article',
        runner: 'free-article',
      },
    ],
  },
  {
    id: 'coconala',
    name: 'ココナラ納品準備',
    description:
      '案件の条件と、制作後の納品記録を確認します。納品照合にはPC接続が必要です。',
    steps: [
      {
        id: 'eligibility',
        title: '案件の条件を確認',
        tool: 'coconala',
        runner: 'coconala',
      },
      {
        id: 'delivery',
        title: '納品記録を照合',
        tool: 'mr-delivery',
        runner: 'delivery-local',
      },
    ],
  },
  {
    id: 'cloud-agent',
    name: 'クラウドAgentへの委任',
    description: '依頼内容、接続先、見積・上限、実行後の成果確認をEveで管理します。',
    steps: [
      {
        id: 'agent-brief',
        title: '依頼内容と承認条件を確認',
        tool: 'sky-a2a-brief',
        runner: 'a2a-quote-check',
      },
      {
        id: 'agent-result',
        title: '委任結果を確認・記録',
        tool: 'sky-a2a-result',
        runner: 'a2a-result-check',
      },
    ],
  },
] as const;
export type WorkOutcome = 'passed' | 'needs_review' | 'failed';
export type WorkPlanGate =
  | 'none'
  | 'provider_quote_wallet_reservation_and_explicit_cloud_approval'
  | 'terminal_result_captured_with_usage_receipt';
export type WorkPlan = {
  schemaVersion: 1;
  objective: string;
  approvalGates: { stepId: string; requirement: WorkPlanGate }[];
};
export type WorkCommand =
  | {
      id: string;
      action: 'record';
      stepId: string;
      tool: string;
      transport: 'browser' | 'local-mcp' | 'terminal';
      outcome: WorkOutcome;
      sample: boolean;
      durationMs: number;
      delegationId?: string;
  }
  | {
      id: string;
      action: 'edit_plan';
      schemaVersion: 1;
      objective: string;
    }
  | { id: string; action: 'complete'; note: string }
  | { id: string; action: 'amc_event'; event: AmcEvent }
  | { id: string; action: 'cancel' };
/** A client-observed creation disclosure, never a verified price or execution grant.
 * Old clients/jobs omit this versioned field and retain their original contract. */
export type WorkAgentCreationReview = {
  schema: 'rockstaros.work-agent-creation-review/1';
  ownerScope: string; agentId: string; agentRevision: number;
  packageKey: string; manifestSha256: string;
  serverId: string; toolName: string; transport: 'stdio' | 'local_http'; toolDigest: string;
  inputSha256: string;
  pricing: { model: 'free'; packageNote: string; runtimeNote: string; declaration: 'provider_unverified' };
};
export function parseWorkAgentCreationReview(value: unknown): WorkAgentCreationReview {
  const row = objectInput(value, ['schema','ownerScope','agentId','agentRevision','packageKey','manifestSha256',
    'serverId','toolName','transport','toolDigest','inputSha256','pricing']);
  const pricing = objectInput(row.pricing, ['model','packageNote','runtimeNote','declaration']);
  const text = (value: unknown, max: number) => {
    if (typeof value !== 'string' || value.length === 0 || value.length > max) return false;
    // Only inspect UTF-16 units for C0 controls; never split or rewrite text.
    for (let i = 0; i < value.length; i++) if (value.charCodeAt(i) < 32) return false;
    return true;
  };
  if (row.schema !== 'rockstaros.work-agent-creation-review/1' || !text(row.ownerScope, 120) ||
      !text(row.agentId, 120) || !Number.isSafeInteger(row.agentRevision) || Number(row.agentRevision) < 1 ||
      !text(row.packageKey, 200) || !text(row.serverId, 120) || !text(row.toolName, 120) ||
      !['stdio','local_http'].includes(String(row.transport)) ||
      ![row.manifestSha256,row.toolDigest,row.inputSha256].every(v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)) ||
      pricing.model !== 'free' || pricing.declaration !== 'provider_unverified' ||
      ![pricing.packageNote,pricing.runtimeNote].every(v => typeof v === 'string' && v.length <= 2000))
    throw new WorkError('仕事の作成前確認をやり直してください。');
  return { schema: row.schema, ownerScope: row.ownerScope as string, agentId: row.agentId as string,
    agentRevision: row.agentRevision as number, packageKey: row.packageKey as string,
    manifestSha256: row.manifestSha256 as string, serverId: row.serverId as string,
    toolName: row.toolName as string, transport: row.transport as 'stdio' | 'local_http',
    toolDigest: row.toolDigest as string, inputSha256: row.inputSha256 as string,
    pricing: { model: 'free', packageNote: pricing.packageNote as string, runtimeNote: pricing.runtimeNote as string,
      declaration: 'provider_unverified' } };
}
/** Same immutable intent on the UI, create API and read-only reconciliation.
 * Renewal deadlines are deliberately not part of this digest. */
export async function workAgentCreationRequestDigest(job: Pick<WorkJob, 'id' | 'title' | 'templateId' | 'plan' | 'coordination'>,
  agentRef: { id: string; revision: number }, creationReview?: WorkAgentCreationReview): Promise<string> {
  const value = { id: job.id, title: job.title, templateId: job.templateId, plan: job.plan,
    coordination: job.coordination ?? null, agentRef, ...(creationReview ? { creationReview } : {}) };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
/** Immutable provenance of the owner's saved role at job creation. It does not grant execution authority. */
export type WorkAgentBinding = {
  schema: 'rockstaros.work-agent-binding/1';
  agentId: string;
  agentRevision: number;
  requestDigest: string;
  creationReview?: WorkAgentCreationReview;
};
/** Non-secret projection of a Connector's existing one-use approval.
 * Provider declarations and client confirmation are not billing or authority. */
export type WorkToolApprovalContext = {
  schema: 'rockstaros.mcp-approval-context/1'; connectorId: string; toolName: string;
  transport: 'stdio' | 'local_http'; toolDigest: string; inputSha256: string;
  payloadDigest: string; expiresAt: number;
  pricing: { model: 'free'; note: string; declaration: 'provider_unverified' };
};
export type WorkToolExecutionReview = {
  schema: 'rockstaros.work-tool-execution-review/1';
  ownerScope: string; jobId: string; jobRevision: number; agentId: string; agentRevision: number;
  packageKey: string; manifestSha256: string;
  packagePricing: { model: 'free'; note: string; declaration: 'provider_unverified' };
  approvalContext: WorkToolApprovalContext;
};
export type WorkToolCreationRelation = {
  state: 'unchanged' | 'changed' | 'not_recorded'; changedFields: string[];
  creationRequestDigest: string | null;
};
export function parseWorkToolApprovalContext(value: unknown): WorkToolApprovalContext {
  const v = objectInput(value, ['schema','connectorId','toolName','transport','toolDigest','inputSha256','payloadDigest','expiresAt','pricing']);
  const p = objectInput(v.pricing, ['model','note','declaration']);
  const id = (x: unknown) => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x);
  const hash = (x: unknown) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
  if (v.schema !== 'rockstaros.mcp-approval-context/1' || !id(v.connectorId) || !id(v.toolName) ||
      !['stdio','local_http'].includes(String(v.transport)) || !hash(v.toolDigest) || !hash(v.inputSha256) || !hash(v.payloadDigest) ||
      !Number.isSafeInteger(v.expiresAt) || Number(v.expiresAt) < 1 || p.model !== 'free' ||
      p.declaration !== 'provider_unverified' || typeof p.note !== 'string' || p.note.length > 2000)
    throw new WorkError('実行確認のTool・入力・料金申告を読み直してください。');
  return { schema: 'rockstaros.mcp-approval-context/1', connectorId: v.connectorId as string, toolName: v.toolName as string,
    transport: v.transport as 'stdio' | 'local_http', toolDigest: v.toolDigest as string, inputSha256: v.inputSha256 as string,
    payloadDigest: v.payloadDigest as string, expiresAt: v.expiresAt as number,
    pricing: { model: 'free', note: p.note, declaration: 'provider_unverified' } };
}
export function parseWorkToolExecutionReview(value: unknown): WorkToolExecutionReview {
  const v = objectInput(value, ['schema','ownerScope','jobId','jobRevision','agentId','agentRevision','packageKey','manifestSha256','packagePricing','approvalContext']);
  const p = objectInput(v.packagePricing, ['model','note','declaration']);
  if (v.schema !== 'rockstaros.work-tool-execution-review/1' || typeof v.ownerScope !== 'string' || !/^owner-v1:[a-f0-9]{64}$/.test(v.ownerScope) || !Number.isSafeInteger(v.jobRevision) || Number(v.jobRevision) < 0 ||
      typeof v.agentId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,119}$/.test(v.agentId) ||
      !Number.isSafeInteger(v.agentRevision) || Number(v.agentRevision) < 1 ||
      typeof v.packageKey !== 'string' || v.packageKey.length > 205 ||
      !/^[a-z0-9]+(?:[.-][a-z0-9]+)+@(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v.packageKey) ||
      typeof v.manifestSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(v.manifestSha256) || p.model !== 'free' ||
      p.declaration !== 'provider_unverified' || typeof p.note !== 'string' || p.note.length > 2000)
    throw new WorkError('本人・仕事・担当・Packageの実行確認を読み直してください。');
  return { schema: 'rockstaros.work-tool-execution-review/1', ownerScope: v.ownerScope, jobId: workId(v.jobId),
    jobRevision: v.jobRevision as number, agentId: v.agentId, agentRevision: v.agentRevision as number,
    packageKey: v.packageKey, manifestSha256: v.manifestSha256,
    packagePricing: { model: 'free', note: p.note, declaration: 'provider_unverified' },
    approvalContext: parseWorkToolApprovalContext(v.approvalContext) };
}
export async function workToolExecutionReviewDigest(value: WorkToolExecutionReview): Promise<string> {
  const raw = JSON.stringify(parseWorkToolExecutionReview(value));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
/** Compare semantic conditions, excluding expiry/nonce. Never invent old input text. */
export function workToolCreationRelation(binding: WorkAgentBinding | undefined, review: WorkToolExecutionReview): WorkToolCreationRelation {
  const origin = binding?.creationReview ? parseWorkAgentCreationReview(binding.creationReview) : undefined, c = review.approvalContext;
  if (!origin) return { state: 'not_recorded', changedFields: [], creationRequestDigest: binding?.requestDigest ?? null };
  const values: Record<string, [unknown, unknown]> = {
    owner: [origin.ownerScope, review.ownerScope], Agent: [origin.agentId+':'+origin.agentRevision, review.agentId+':'+review.agentRevision],
    Package: [origin.packageKey, review.packageKey], manifest: [origin.manifestSha256, review.manifestSha256],
    connector: [origin.serverId, c.connectorId], Tool: [origin.toolName, c.toolName], transport: [origin.transport, c.transport],
    ToolDigest: [origin.toolDigest, c.toolDigest], input: [origin.inputSha256, c.inputSha256],
    PackagePricing: [origin.pricing.packageNote, review.packagePricing.note], runtimePricing: [origin.pricing.runtimeNote, c.pricing.note],
  };
  const changedFields = Object.entries(values).filter(([, [a,b]]) => a !== b).map(([key]) => key);
  return { state: changedFields.length ? 'changed' : 'unchanged', changedFields, creationRequestDigest: binding!.requestDigest };
}
/** A fenced client attempt; even an observed response is not a verified remote terminal state. */
export type WorkToolAttempt = {
  schema: 'rockstaros.work-tool-attempt/1';
  id: string;
  packageKey: string;
  manifestSha256: string;
  connectorId: string;
  toolName: string;
  inputSha256: string;
  state: 'pending' | 'claimed' | 'cancelled_before_claim' | 'stop_requested' | 'observed_unverified';
  startedAt: string;
  executionReview?: WorkToolExecutionReview;
  executionReviewDigest?: string;
  creationRelation?: WorkToolCreationRelation;
  capabilityHash?: string;
  capabilityExpiresAt?: number;
  claimedAt?: string;
  claimedRevision?: number;
  stopRequestedAt?: string;
  observationId?: string;
};
/** Integrity check for stored history/export, never an execution grant. Expiry
 * remains readable as historical data; admission/claim enforce live deadlines. */
export async function storedWorkToolExecutionReview(job: WorkJob, attempt: WorkToolAttempt): Promise<WorkToolExecutionReview | null> {
  if (!Object.hasOwn(attempt, 'executionReview') && !Object.hasOwn(attempt, 'executionReviewDigest')) {
    if (Object.hasOwn(attempt, 'creationRelation')) throw new WorkError('実行確認の形式を照合できません。', 409);
    return null;
  }
  const r = parseWorkToolExecutionReview(attempt.executionReview), c = r.approvalContext;
  if (await workToolExecutionReviewDigest(r) !== attempt.executionReviewDigest || r.jobId !== job.id ||
      r.agentId !== job.agentBinding?.agentId || r.agentRevision !== job.agentBinding.agentRevision ||
      r.jobRevision >= job.revision || r.packageKey !== attempt.packageKey || r.manifestSha256 !== attempt.manifestSha256 ||
      c.connectorId !== attempt.connectorId || c.toolName !== attempt.toolName || c.inputSha256 !== attempt.inputSha256 ||
      JSON.stringify(attempt.creationRelation) !== JSON.stringify(workToolCreationRelation(job.agentBinding, r)))
    throw new WorkError('保存された実行確認の内容を照合できません。', 409);
  return r;
}
/** Ephemeral capability for a single claim. Only the hash is persisted. */
export async function workToolCapabilityHash(value: {
  owner: string; jobId: string; attemptId: string; inputSha256: string; expiresAt: number; token: string; executionReviewDigest?: string;
}) {
  const encoded = new TextEncoder().encode(JSON.stringify([
    'rockstaros.work-tool-claim/1', value.owner, value.jobId, value.attemptId,
    value.inputSha256, value.expiresAt, value.token, ...(value.executionReviewDigest ? [value.executionReviewDigest] : []),
  ]));
  const hash = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}
export function newWorkToolCapability() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** User-saved, client-observed Tool text. It is evidence to review, not a verified Tool receipt. */
export type WorkToolObservation = {
  schema: 'rockstaros.work-tool-observation/1';
  id: string;
  packageKey: string;
  manifestSha256: string;
  connectorId: string;
  toolName: string;
  text: string;
  verification: 'client_observed_unverified';
  recordedAt: string;
};
export type WorkJob = {
  noahAutomation?: {schema: 'noah-automation/1'; kind: string; value: unknown};
  noahWorkspace?: { schema: 'noah-workspace/1' };
  noahRegistration?: import('./noah-registration-contract.ts').RegistrationRecord;
  resale?: import('./noah-resale.ts').ResaleState;
  noahOutbox?: import('./noah-outbox.ts').NoahOutbox;
  noahOperation?: import('./noah-operations.ts').NoahOperation;
  noahExecution?: NoahExecution;
  /** 相手のサーバーで動く仕事（入力欄から、道具を 1 回呼ぶ）。lib/noah-remote-work.ts。 */
  noahRemote?: NoahRemoteExecution;
  noahRevenue?: import('./noah-revenue-operation.ts').NoahRevenueOperation;
  toolAttempts?: WorkToolAttempt[];
  toolObservations?: WorkToolObservation[];
  agentBinding?: WorkAgentBinding;
  skyApp?: SkyAppBinding;
  eveTool?: {
    schema: 'eve.tool-work/1'; threadId: string; requestSha256: string;
    sourceSha256: string; planner: 'deterministic-citations/1' | 'validated-llm-candidate/1';
    planSha256?: string; outputStepId?: string;
    plannerCandidate?: { sha256: string; origin: 'untrusted-submitted-candidate'; modelLabel: string | null };
    planning?: import('./eve-planner-state.ts').EvePlannerState;
    repairCount?: number;
    pendingFailure?: { stepId: string; code: 'output_limit' | 'verification_failed' | 'adapter_failed'; repairable: boolean };
    failures?: { stepId: string; commandId: string; code: string; at: string; planSha256: string }[];
    verification?: { outputSha256: string; checkedAt: string; checks: { name: string; passed: boolean; detail: string }[] };
  };

  noahEve?: NoahEveRun;
  freeCloud?: {finishReason?: 'stop' | 'length';metering?:SkyUsageObservation;agentBinding?:{id:string;revision:number};requestDigest:string; model:string; state:'prepared'|'sending'|'completed'|'unconfirmed'|'waiting'|'queued'|'cancelled'; source:string; backgroundPrompt?:string; backgroundConsent?:boolean; retryAt?:number; retryDeadline?:number; attempts?:number; autoContinue?:boolean; text?:string; providerResponseId?:string; reportedModel?:string; inputTokens?:number; outputTokens?:number; chargeMinor?:0; error?:string};
  composition?: CompositionState;
  id: string;
  title: string;
  templateId: string;
  eveNews?: import('./eve-news-work.ts').EveNewsWorkState;
  plan: WorkPlan;
  revision: number;
  status: 'active' | 'review' | 'completed' | 'cancelled';
  steps: {
    id: string;
    title: string;
    tool: string;
    runner: string;
    passed: boolean;
  }[];
  events: { at: string; command: WorkCommand }[];
  createdAt: string;
  updatedAt: string;
  amcGoal?: AmcGoal;
  amcCreationDigest?: string;
  materialStudy?: MaterialStudy;
  coordination?: JenniferTaskJobCoordination;
  standaloneAgent?: {
    schema: 'sky.citations.result/1';
    agentId: 'sky-citation-agent';
    inputSha256: string;
    language: 'ja' | 'en';
    text: string;
    sourceCount: number;
    warnings: string[];
    execution: 'first-party-rules';
  };
};
export class WorkError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
const planGateForStep = (templateId: string, stepId: string): WorkPlanGate => {
  if (templateId !== 'cloud-agent') return 'none';
  if (stepId === 'agent-brief')
    return 'provider_quote_wallet_reservation_and_explicit_cloud_approval';
  if (stepId === 'agent-result')
    return 'terminal_result_captured_with_usage_receipt';
  throw new WorkError('Cloud Agent計画の手順が不正です。');
};
function defaultWorkPlan(templateId: string, objective: string): WorkPlan {
  if (templateId === 'amc') return { schemaVersion: 1, objective: boundedText(objective, 1000), approvalGates: [] };
  const template = workflowTemplates.find((item) => item.id === templateId);
  if (!template) throw new WorkError('仕事の種類を選んでください。');
  return {
    schemaVersion: 1,
    objective: boundedText(objective, 1000),
    approvalGates: template.steps.map((step) => ({
      stepId: step.id,
      requirement: planGateForStep(templateId, step.id),
    })),
  };
}
export function normalizeWorkJob(job: WorkJob): WorkJob {
  if (job.templateId === 'noah-automation') {
    if (job.noahAutomation?.schema !== 'noah-automation/1' || job.steps.length || job.status !== 'active') throw new WorkError('予定と接続の記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-workspace') {
    if (job.noahWorkspace?.schema !== 'noah-workspace/1' || job.steps.length || job.status !== 'active') throw new WorkError('仕事の資料を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-registration') {
    if (job.noahRegistration?.schema !== 'noah-registration/1' || job.noahRegistration.verification !== 'registration_agent_reported' || job.steps.length !== 0 || job.status === 'completed') throw new WorkError('登録Agentの記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-resale') {
    if (job.resale?.schema !== 'noah.resale/1' || job.steps.length !== 0 || !Array.isArray(job.resale.items) || !Array.isArray(job.resale.operations)) throw new WorkError('リセールの保存形式を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-outbox') {
    if (job.noahOutbox?.schema !== 'noah-outbox/1' || job.steps.length || !job.noahOutbox.snapshotSha256) throw new WorkError('送信記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-revenue-operation') {
    if (job.noahRevenue?.schema !== 'noah-work-revenue/1' || job.steps.length || !Array.isArray(job.noahRevenue.receipts)) throw new WorkError('収益の仕事の記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-operation') {
    if (job.noahOperation?.schema !== 'noah-operation/1' || job.noahOperation.config.id !== job.id || job.steps.length) throw new WorkError('Noahの運用記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-agent-local') {
    if (!job.noahExecution || job.noahExecution.verification !== 'host_observed_unverified' || job.noahExecution.chargeMinor !== 0 || job.steps.some(s => s.passed)) throw new WorkError('Noahの実行記録を確認してください。');
    return job;
  }
  if (job.templateId === 'noah-agent-remote') {
    // 相手のサーバーが返した内容を、Noah は確かめていない。費用は 0。通った step は無い（家の端末の仕事と同じ決まり）。
    if (!job.noahRemote || job.noahRemote.verification !== 'relay_observed_unverified' || job.noahRemote.chargeMinor !== 0 || job.steps.some(s => s.passed)) throw new WorkError('Noahの実行記録を確認してください。');
    return job;
  }
  if (job.templateId === 'sky-linux-service') {
    if (job.plan?.schemaVersion !== 1 || typeof job.plan.objective !== 'string' || !job.plan.objective.trim() || job.plan.objective.length > 1000 ||
      job.steps.length !== 1 || job.steps[0].id !== 'generate' || job.steps[0].tool !== 'sky-linux-text' || job.steps[0].runner !== 'linux-private')
      throw new WorkError('専用Linuxの仕事の形式を確認してください。');
    return job;
  }
  if (job.templateId === 'sky-app') {
    if (!job.skyApp) throw new WorkError('Sky連携元がありません。');
    const request = parseSkyAppRequest(job.skyApp.request);
    if (job.skyApp.result) parseSkyAppResult(job.skyApp.result, job.id, request);
    return job;
  }
  if (job.templateId === 'eve-news') {
    if (job.eveNews?.schema !== 'eve.news-work/1' || job.steps.length !== 2 || job.steps[0].id !== 'sources' || job.steps[1].id !== 'draft') throw new WorkError('ニュース草稿の保存形式を確認してください。');
    return job;
  }

  if (job.templateId === 'composition') {
    validateCompositionJob(job);
    return job;
  }
  const coordination = job.coordination === undefined
    ? undefined
    : parseJenniferTaskJobCoordination(job.coordination);
  if (job.coordination !== undefined && !coordination)
    throw new WorkError('Jennifer task jobの関連付けが不正です。');
  const expected = defaultWorkPlan(job.templateId, job.title);
  if (
    job.plan?.schemaVersion === 1 &&
    typeof job.plan.objective === 'string' &&
    job.plan.objective.trim().length > 0 &&
    job.plan.objective.length <= 1000 &&
    JSON.stringify(job.plan.approvalGates) === JSON.stringify(expected.approvalGates)
  )
    return coordination ? { ...job, coordination } : job;
  const objective = typeof job.plan?.objective === 'string' &&
    job.plan.objective.trim().length > 0 && job.plan.objective.length <= 1000
    ? job.plan.objective.trim()
    : job.title;
  return {
    ...job,
    ...(coordination ? { coordination } : {}),
    plan: { ...expected, objective },
  };
}
export function objectInput(value: unknown, keys: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((key) => !keys.includes(key))
  )
    throw new WorkError('入力項目を確認してください。');
  return value as Record<string, unknown>;
}
export function workId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
    throw new WorkError('IDの形式が不正です。');
  return value.toLowerCase();
}
function boundedText(value: unknown, max: number) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > max ||
    Array.from(value).some(
      (char) => char.charCodeAt(0) < 32 && !['\t', '\n', '\r'].includes(char),
    )
  )
    throw new WorkError(`文字を入力してください（${max}文字まで）。`);
  return value.trim();
}
export function createWorkJob(
  value: unknown,
  now = new Date().toISOString(),
): WorkJob {
  if (
    value &&
    typeof value === 'object' &&
    'templateId' in value &&
    value.templateId === 'amc'
  ) {
    const input = objectInput(value, [
      'id',
      'templateId',
      'brief',
      'importGoal',
    ]);
    const id = workId(input.id);
    if (Object.hasOwn(input, 'brief') === Object.hasOwn(input, 'importGoal'))
      throw new WorkError('依頼またはGoalファイルを一つ指定してください。');
    let goal: AmcGoal;
    try {
      if (Object.hasOwn(input, 'brief')) {
        const brief = objectInput(input.brief, ['request', 'goal', 'intent']);
        goal = createAmcGoal(id, brief as AmcBrief, now);
      } else goal = validateAmcGoal(input.importGoal);
    } catch (error) {
      throw new WorkError(
        error instanceof Error
          ? error.message
          : 'Goalの形式を確認してください。',
      );
    }
    return syncAmcWorkJob(
      {
        id,
        title: goal.instruction.slice(0, 120),
        templateId: 'amc',
        revision: 0,
        status: 'active',
        steps: [],
        events: [],
        createdAt: now,
        updatedAt: now,
        amcGoal: goal,
        plan: defaultWorkPlan('amc', goal.instruction.slice(0, 120)),
      },
      goal,
    );
  }
  const input = objectInput(value, ['id', 'title', 'templateId', 'plan', 'coordination']);
  if (input.templateId === 'composition') {
    const plan = parseCompositionPlan(input.plan);
    return {
      id: workId(input.id), title: boundedText(input.title, 120), templateId: 'composition',
      plan: { schemaVersion: 1, objective: plan.objective, approvalGates: [] },
      composition: { plan, source: null, artifacts: {}, operations: [] },
      revision: 0, status: 'active', events: [], createdAt: now, updatedAt: now,
      steps: plan.nodes.map((node) => ({ id: node.id, title: capabilityFor(node.tool)!.name, tool: node.tool, runner: 'composition', passed: false })),
    };
  }
  const template = workflowTemplates.find(
    (item) => item.id === input.templateId,
  );
  if (!template) throw new WorkError('仕事の種類を選んでください。');
  const title = boundedText(input.title, 120);
  const plan = input.plan === undefined
    ? defaultWorkPlan(template.id, title)
    : parseWorkPlan(input.plan, template.id, title);
  const coordination = input.coordination === undefined
    ? undefined
    : parseJenniferTaskJobCoordination(input.coordination);
  if (input.coordination !== undefined && !coordination)
    throw new WorkError('Jennifer task jobの関連付けが不正です。');
  if (coordination && template.id !== 'cloud-agent')
    throw new WorkError('Jenniferの担当si jobはCloud Agent形式で作成してください。');
  return {
    id: workId(input.id),
    title,
    templateId: template.id,
    plan,
    revision: 0,
    status: 'active',
    steps: template.steps.map((step) => ({ ...step, passed: false })),
    events: [],
    createdAt: now,
    updatedAt: now,
    ...(coordination ? { coordination } : {}),
  };
}

/** Tab-local lab jobs deliberately have no public API/store creation path.
 * Passing these steps certifies local text processing only, never a Zoom action. */
export function createPrivateZoomWorkJob(
  value: { id: string; title: string; objective: string },
  now = new Date().toISOString(),
): WorkJob {
  return {
    id: workId(value.id), title: boundedText(value.title, 120), templateId: 'sky-zoom-private-lab',
    plan: { schemaVersion: 1, objective: boundedText(value.objective, 1000), approvalGates: [] },
    revision: 0, status: 'active', events: [], createdAt: now, updatedAt: now,
    steps: [
      { id: 'extract', title: '手入力メモを整理', tool: 'sky-private-zoom-extract', runner: 'browser-private', passed: false },
      { id: 'validate', title: '成果の形式を確認', tool: 'sky-private-zoom-validate', runner: 'browser-private', passed: false },
    ],
  };
}

/** Hidden from public createWorkJob templates; only the private Sky adapter endpoint creates these. */
export function createSkyAppWorkJob(id: string, value: unknown, now = new Date().toISOString()): WorkJob {
  const request = parseSkyAppRequest(value);
  return { ...createPrivateZoomWorkJob({ id, title: request.title, objective: request.objective }, now),
    templateId: 'sky-app', skyApp: { request, result: null },
    steps: [
      { id: 'extract', title: 'Skyの制限付き処理を実行', tool: 'sky-app-extract', runner: 'sky-app', passed: false },
      { id: 'validate', title: '連携元と成果形式を確認', tool: 'sky-app-validate', runner: 'sky-app', passed: false },
    ] };
}

/** Owner-local Linux adapter only. Not a public createWorkJob template. */
export function createPrivateLinuxWorkJob(id: string, title: string, objective: string): WorkJob {
  return { ...createPrivateZoomWorkJob({ id, title, objective }), templateId: 'sky-linux-private',
    steps: [{ id: 'generate', title: 'Linuxで文章を作成', tool: 'sky-linux-text', runner: 'linux-private', passed: false }] };
}

export function recordSkyAppResult(job: WorkJob, result: SkyAppResult, revision: number, commandId: string): WorkJob {
  if (job.templateId !== 'sky-app' || !job.skyApp) throw new WorkError('Sky連携の仕事ではありません。');
  const parsed = parseSkyAppResult(result, job.id, job.skyApp.request);
  if (job.events.some((event) => event.command.id === commandId)) {
    if (JSON.stringify(parsed) !== JSON.stringify(job.skyApp.result)) throw new WorkError('同じ実行IDの成果が異なります。', 409);
    return job;
  }
  if (job.revision !== revision || job.status !== 'active' || job.skyApp.result || job.steps.some((s) => s.passed))
    throw new WorkError('仕事の版または実行状態が変わりました。', 409);
  let next = job;
  for (const [index, step] of job.steps.entries()) next = applyWorkCommand(next,
    { id: index === 0 ? commandId : crypto.randomUUID(), action: 'record', stepId: step.id, tool: step.tool,
      transport: 'browser', outcome: 'passed', sample: false, durationMs: 0 }, next.revision);
  return { ...next, skyApp: { request: job.skyApp.request, result: parsed } };
}
function parseWorkPlan(value: unknown, templateId: string, fallbackObjective: string): WorkPlan {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new WorkError('計画の形式を確認してください。');
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some((key) => !['schemaVersion', 'objective'].includes(key)) ||
      input.schemaVersion !== 1)
    throw new WorkError('対応していない計画形式です。');
  return defaultWorkPlan(
    templateId,
    input.objective === undefined ? fallbackObjective : boundedText(input.objective, 1000),
  );
}
export function parseWorkCommand(value: unknown): WorkCommand {
  const base = objectInput(value, [
    'id',
    'action',
    'stepId',
    'tool',
    'transport',
    'outcome',
    'sample',
    'durationMs',
    'delegationId',
    'note',
    'schemaVersion',
    'objective',
    'event',
  ]);
  const id = workId(base.id);
  if (base.action === 'amc_event') {
    objectInput(value, ['id', 'action', 'event']);
    const event = objectInput(base.event, [
      'id',
      'type',
      'actor',
      'role',
      'expectedRevision',
      'at',
      'taskId',
      'reason',
      'outcome',
      'summary',
      'deliverables',
      'evidence',
      'accepted',
      'criterionResults',
      'scopeConfirmed',
      'coverageStatement',
      'acceptanceCriteria',
      'taskPlanReviews',
    ]);
    if (event.id !== undefined && event.id !== id)
      throw new WorkError('記録IDが一致しません。');
    if (
      !Number.isSafeInteger(event.expectedRevision) ||
      typeof event.type !== 'string' ||
      typeof event.actor !== 'string' ||
      !['owner', 'worker', 'reviewer'].includes(String(event.role))
    )
      throw new WorkError('AMC記録の形式を確認してください。');
    const { at: _at, ...stable } = event;
    return { id, action: 'amc_event', event: { ...stable, id } as AmcEvent };
  }
  if (base.action === 'cancel') {
    objectInput(value, ['id', 'action']);
    return { id, action: 'cancel' };
  }
  if (base.action === 'complete') {
    objectInput(value, ['id', 'action', 'note']);
    return { id, action: 'complete', note: boundedText(base.note, 2000) };
  }
  if (base.action === 'edit_plan') {
    objectInput(value, ['id', 'action', 'schemaVersion', 'objective']);
    if (base.schemaVersion !== 1)
      throw new WorkError('対応していない計画形式です。');
    return {
      id,
      action: 'edit_plan',
      schemaVersion: 1,
      objective: boundedText(base.objective, 1000),
    };
  }
  if (base.action !== 'record') throw new WorkError('操作を確認してください。');
  objectInput(value, [
    'id',
    'action',
    'stepId',
    'tool',
    'transport',
    'outcome',
    'sample',
    'durationMs',
    'delegationId',
  ]);
  if (
    typeof base.transport !== 'string' ||
    !['browser', 'local-mcp'].includes(base.transport) ||
    typeof base.outcome !== 'string' ||
    !['passed', 'needs_review', 'failed'].includes(base.outcome) ||
    typeof base.sample !== 'boolean' ||
    !Number.isInteger(base.durationMs) ||
    Number(base.durationMs) < 0 ||
    Number(base.durationMs) > 300000
  )
    throw new WorkError('実行記録の形式を確認してください。');
  if (base.delegationId !== undefined &&
    (typeof base.delegationId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(base.delegationId)))
    throw new WorkError('Agent委任IDの形式を確認してください。');
  return {
    id,
    action: 'record',
    stepId: boundedText(base.stepId, 40),
    tool: boundedText(base.tool, 40),
    transport: base.transport as 'browser' | 'local-mcp',
    outcome: base.outcome as WorkOutcome,
    sample: base.sample,
    durationMs: Number(base.durationMs),
    ...(typeof base.delegationId === 'string' ? { delegationId: base.delegationId.toLowerCase() } : {}),
  };
}
export function applyWorkCommand(
  job: WorkJob,
  value: unknown,
  revision: unknown,
  now = new Date().toISOString(),
): WorkJob {
  const command = parseWorkCommand(value);
  if (job.templateId === 'noah-resale') throw new WorkError('Noahのリセール画面から操作してください。', 409);
  if (job.eveNews && command.action !== 'cancel') throw new WorkError('ニュース草稿は専用の参照検査を使ってください。掲載・真偽確認の完了にはできません。',409);
  if (job.eveTool?.planning?.commands.some(c => c.id === command.id)) throw new WorkError('同じ操作IDを別の操作へ使えません。', 409);
  if (['noah-agent-local', 'noah-agent-remote', 'noah-operation', 'noah-revenue-operation', 'noah-outbox', 'noah-workspace', 'noah-automation'].includes(job.templateId)) throw new WorkError('Noahの専用実行画面から操作してください。', 409);
  if (job.templateId === 'composition' && !['complete', 'cancel'].includes(command.action))
    throw new WorkError('組み合わせの計画・実行は専用画面から行ってください。', 409);
  const duplicate = job.events.find((event) => event.command.id === command.id);
  if (duplicate) {
    if (JSON.stringify(duplicate.command) !== JSON.stringify(command))
      throw new WorkError('同じ記録IDに異なる内容は保存できません。', 409);
    return job;
  }
  if (!Number.isInteger(revision) || revision !== job.revision)
    throw new WorkError(
      '別の操作で更新されています。一覧を再読込してください。',
      409,
    );
  if (job.amcGoal || job.templateId === 'amc') {
    if (!job.amcGoal || command.action !== 'amc_event')
      throw new WorkError(
        'AMCはGoal専用の承認・記録・停止操作を使ってください。',
      );
    if (command.event.expectedRevision !== job.amcGoal.revision)
      throw new WorkError(
        'Goalが更新されています。再読込して確認してください。',
        409,
      );
    if (job.events.length >= 1000)
      throw new WorkError(
        '記録上限です。JSONを保存して次のGoalへ引き継いでください。',
      );
    let goal: AmcGoal;
    try {
      goal = applyAmcEvent(job.amcGoal, { ...command.event, at: now });
    } catch (error) {
      throw new WorkError(
        error instanceof Error ? error.message : 'AMC記録を更新できません。',
      );
    }
    return syncAmcWorkJob(
      {
        ...job,
        revision: job.revision + 1,
        updatedAt: now,
        events: [...job.events, { at: now, command }],
      },
      goal,
    );
  }
  if (command.action === 'amc_event')
    throw new WorkError('AMC以外の仕事にはAMC記録を追加できません。');
  if (job.templateId === 'material-invention' && command.action === 'record' &&
      (!job.materialStudy || command.sample !== job.materialStudy.sample))
    throw new WorkError('物質候補は専用画面で生成し、サンプル区分を維持してください。', 409);
  if (job.status === 'completed' || job.status === 'cancelled')
    throw new WorkError('終了した仕事には記録を追加できません。', 409);
  if (command.action === 'edit_plan') {
    if (job.status !== 'active' || job.toolAttempts?.length || job.events.some((event) => event.command.action === 'record'))
      throw new WorkError('計画は最初の手順を始める前だけ編集できます。', 409);
    if (job.events.length >= 200)
      throw new WorkError('計画の更新履歴上限に達しました。', 409);
    if (command.schemaVersion !== job.plan.schemaVersion)
      throw new WorkError('計画の版が変わりました。再読込してください。', 409);
    return {
      ...job,
      plan: { ...job.plan, objective: command.objective },
      events: [...job.events, { at: now, command }],
      revision: job.revision + 1,
      updatedAt: now,
    };
  }
  if (job.templateId === 'cloud-agent' && command.action === 'record' && !command.delegationId)
    throw new WorkError('Agent手順は保存済みの委任IDと照合してから記録してください。', 409);
  if (job.events.length >= 200 && command.action === 'record')
    throw new WorkError(
      'この仕事の履歴上限に達しました。新しい仕事を作成してください。',
    );
  const next: WorkJob = {
    ...job,
    steps: job.steps.map((step) => ({ ...step })),
    events: [...job.events, { at: now, command }],
    revision: job.revision + 1,
    updatedAt: now,
  };
  if (command.action === 'cancel') {
    next.status = 'cancelled';
    // Plan cancellation cannot certify the state of an already claimed Tool.
    // Preserve its result and distinguish pre-claim revocation from a stop request.
    if (job.toolAttempts) next.toolAttempts = job.toolAttempts.map(attempt => ({
      ...attempt,
      ...(attempt.state === 'pending' ? { state: 'cancelled_before_claim' as const } : {}),
      ...(attempt.state === 'claimed' ? { state: 'stop_requested' as const } : {}),
      ...(['pending', 'claimed', 'observed_unverified'].includes(attempt.state) ? { stopRequestedAt: now } : {}),
    }));
    // A Tool admission can still produce a late observation after cancellation.
    // Preserve previously saved output; cancellation is not an artifact deletion.
    if (job.skyApp && !job.toolAttempts?.length) next.skyApp = { ...job.skyApp, result: null };
  }
  else if (command.action === 'complete') {
    if (job.skyApp && !job.skyApp.result) throw new WorkError('Skyの成果を確認してください。');
    if (job.composition && (job.composition.materialCleared || job.composition.plan.nodes.some((node) => job.composition!.artifacts[node.id]?.status !== 'passed')))
      throw new WorkError('最新の成果と完成条件をすべて検査してください。', 409);
    if (job.status !== 'review' || !job.steps.every((step) => step.passed))
      throw new WorkError('手順をすべて終えてから内容を確認してください。');
    next.status = 'completed';
  } else {
    const step = next.steps.find((item) => !item.passed);
    if (
      job.status !== 'active' ||
      !step ||
      step.id !== command.stepId ||
      step.tool !== command.tool
    )
      throw new WorkError('現在の手順と実行ツールが一致しません。');
    if (step.tool === 'mr-delivery' && command.transport !== 'local-mcp')
      throw new WorkError('納品照合にはPC接続が必要です。');
    if (!command.sample && command.outcome === 'passed') step.passed = true;
    if (next.steps.every((item) => item.passed)) next.status = 'review';
  }
  return next;
}

function syncAmcWorkJob(job: WorkJob, goal: AmcGoal): WorkJob {
  const next: WorkJob = {
    ...job,
    amcGoal: goal,
    status:
      goal.state === 'accepted'
        ? 'completed'
        : goal.state === 'active' &&
            goal.tasks.every((task) => task.status === 'done')
          ? 'review'
          : 'active',
    steps: goal.tasks
      .filter((task) => !task.childTaskIds.length)
      .map((task) => ({
        id: task.id,
        title: task.title,
        tool: AMC_TOOL_ID,
        runner: 'amc',
        passed: task.status === 'done',
      })),
  };
  if (new TextEncoder().encode(JSON.stringify(next)).byteLength > 1_900_000)
    throw new WorkError('履歴を含む保存上限（1.9 MB）です。Goal JSONを保存し、別記録へ引き継いでください。', 413);
  return next;
}

/** The server executes bounded, effect-free adapters before calling this reducer.
 * Public record commands cannot supply or certify composition outputs. */
export function updateComposedWork(
  job: WorkJob,
  update: { id: string; fingerprint: string; revision: number } & (
    { action: 'revise'; plan: unknown } |
    { action: 'clear' } |
    { action: 'fail'; stepId: string } |
    { action: 'save_recipe'; name: string } |
    { action: 'delete_recipe' } |
    { action: 'run'; stepId: string; source: string; result: CompositionArtifact }
  ),
  now = new Date().toISOString(),
): WorkJob {
  if (!job.composition || job.templateId !== 'composition') throw new WorkError('組み合わせの仕事を選んでください。');
  const id = workId(update.id);
  const duplicate = job.composition.operations.find((operation) => operation.id === id);
  if (duplicate) {
    if (duplicate.fingerprint !== update.fingerprint) throw new WorkError('同じ操作IDの内容が異なります。', 409);
    return job;
  }
  if (update.revision !== job.revision) throw new WorkError('別の操作で更新されました。再読込してください。', 409);
  if (!['clear', 'delete_recipe'].includes(update.action) && job.composition.operations.length >= 100) throw new WorkError('操作上限です。手順を保存して新しい仕事を作成してください。', 409);
  if (!['clear', 'save_recipe', 'delete_recipe'].includes(update.action) && ['completed', 'cancelled'].includes(job.status)) throw new WorkError('終了した仕事は変更できません。', 409);
  let composition: CompositionState;
  if (update.action === 'clear') composition = { ...job.composition, source: null, artifacts: {}, materialCleared: true };
  else if (update.action === 'save_recipe') {
    if (!['review', 'completed'].includes(job.status) || job.composition.materialCleared || job.steps.some((step) => !step.passed))
      throw new WorkError('手順と完成条件の検査を終えてからレシピを保存してください。', 409);
    composition = { ...job.composition, recipe: { name: boundedText(update.name, 100), plan: compositionRecipe(job.composition.plan) } };
  } else if (update.action === 'delete_recipe') {
    composition = { ...job.composition };
    delete composition.recipe;
  } else if (update.action === 'revise') composition = reviseComposition(job.composition, parseCompositionPlan(update.plan));
  else if (update.action === 'fail') {
    if (job.status !== 'active' || !runnableCompositionNodes(job.composition).some(node => node.id === update.stepId)) throw new WorkError('失敗を記録できる工程ではありません。', 409);
    composition = { ...job.composition };
  }
  else {
    if (job.status !== 'active' || !runnableCompositionNodes(job.composition).some((node) => node.id === update.stepId))
      throw new WorkError('実行できる手順ではありません。計画と入力元を確認してください。', 409);
    if (!update.source.trim() || update.source.length > COMPOSITION_TEXT_LIMIT ||
        (job.composition.source !== null && job.composition.source !== update.source)) throw new WorkError('素材が不正です。素材を変える場合は先に素材を消去してください。');
    composition = { ...job.composition, source: update.source, artifacts: { ...job.composition.artifacts, [update.stepId]: update.result } };
    if (JSON.stringify(composition.artifacts).length > 100_000) throw new WorkError('成果の合計上限を超えました。仕事を分けてください。', 413);
  }
  composition.operations = [...composition.operations, { id, fingerprint: update.fingerprint }];
  // Erasure remains available even after the operation cap; bound only its audit metadata.
  if (['clear', 'delete_recipe'].includes(update.action)) composition.operations = composition.operations.slice(-100);
  const steps = composition.plan.nodes.map((node) => ({ id: node.id, title: capabilityFor(node.tool)!.name, tool: node.tool, runner: 'composition', passed: composition.artifacts[node.id]?.status === 'passed' }));
  return { ...job, composition, steps,
    plan: { ...job.plan, objective: composition.plan.objective },
    status: ['completed', 'cancelled'].includes(job.status) ? job.status : steps.every((step) => step.passed) ? 'review' : 'active',
    revision: job.revision + 1, updatedAt: now };
}

function validateCompositionJob(job: WorkJob) {
  validateCompositionState(job.composition);
  const state = job.composition;
  if (job.plan?.schemaVersion !== 1 || job.plan.objective !== state.plan.objective || !Array.isArray(job.plan.approvalGates) || job.plan.approvalGates.length !== 0 ||
      !Array.isArray(job.steps) || job.steps.length !== state.plan.nodes.length)
    throw new WorkError('保存された手順と計画が一致しません。');
  for (let i = 0; i < job.steps.length; i++) {
    const step = job.steps[i], node = state.plan.nodes[i];
    if (step.id !== node.id || step.title !== capabilityFor(node.tool)!.name || step.tool !== node.tool || step.runner !== 'composition' || step.passed !== (state.artifacts[node.id]?.status === 'passed'))
      throw new WorkError('保存された手順と成果が一致しません。');
  }
  const allPassed = job.steps.every((step) => step.passed);
  if (!state.materialCleared && ((job.status === 'active' && allPassed) || (['review', 'completed'].includes(job.status) && !allPassed)))
    throw new WorkError('仕事の状態と成果が一致しません。');
}

/** Only the authenticated News adapter imports untrusted drafts; no generic record can certify them. */
export function createEveNewsJob(id: string, state: NonNullable<WorkJob['eveNews']>, now = new Date().toISOString()): WorkJob {
  return {id:workId(id),title:boundedText(state.packet.topic.slice(0,120),120),templateId:'eve-news',eveNews:state,
    plan:{schemaVersion:1,objective:boundedText(state.packet.topic,1000),approvalGates:[]},revision:0,status:'active',events:[],createdAt:now,updatedAt:now,
    steps:[{id:'sources',title:'資料の日時・重複・訂正参照を検査',tool:'eve-news-source-audit',runner:'news-review',passed:false},{id:'draft',title:'草稿と主張台帳の対応を検査',tool:'eve-news-draft-audit',runner:'news-review',passed:false}]};
}
export function recordEveNewsAudit(job: WorkJob, audit: import('./eve-news-audit.ts').NewsAudit, revision: number, commandId: string, durationMs: number): WorkJob {
  if (!job.eveNews || job.status==='cancelled' || job.status==='completed' || revision!==job.revision) throw new WorkError('保存したニュース仕事を読み直してください。',409);
  if (job.events.length>=200) throw new WorkError('ニュース仕事の操作上限に達しました。',409);
  const sourcePassed=audit.checks.filter(check=>['unique_source_urls','source_times','correction_references'].includes(check.id)).every(check=>check.passed),draftPassed=audit.checks.every(check=>check.passed);
  return {...job,events:[...job.events,{at:audit.checkedAt,command:{id:commandId,action:'record',stepId:'draft',tool:'eve-news-draft-audit',transport:'browser',outcome:draftPassed?'passed':'needs_review',sample:false,durationMs}}],eveNews:{...job.eveNews,audit},steps:job.steps.map(step=>({...step,passed:step.id==='sources'?sourcePassed:draftPassed})),status:draftPassed?'review':'active',revision:job.revision+1,updatedAt:audit.checkedAt};
}

/** Owner-supplied revision of a failed draft. Source packet and initial request identity stay fixed. */
export function reviseEveNewsDraft(job: WorkJob, draft: import('./eve-news-audit.ts').NewsDraft, reason: string, hash: string, revision: number, commandId: string): WorkJob {
  const news=job.eveNews, now=new Date().toISOString();
  if(!news||!['active','review'].includes(job.status)||revision!==job.revision||!news.audit)throw new WorkError('検査済みの停止していない草稿だけ修正できます。',409);
  if(news.repairAttempts?.some(attempt=>attempt.state==='sending'&&attempt.leaseUntil>Date.now()))throw new WorkError('モデル修正の結果を確認してください。進行中の草稿は置き換えられません。',409);
  if((news.revisions?.length??0)>=2||job.events.length>=200)throw new WorkError('この仕事の修正上限（2回）に達しました。元の資料と検査結果を確認してください。',409);
  if(JSON.stringify({...news.draft,generatedAt:'',modelProfileIdAndHash:''})===JSON.stringify({...draft,generatedAt:'',modelProfileIdAndHash:''}))throw new WorkError('草稿が変更されていません。');
  const entry={draft:news.draft,audit:news.audit,replacedAt:now,reason,commandId,replacementSha256:hash};
  const {audit:_audit,...rest}=news;
  return {...job,eveNews:{...rest,draft,revisions:[...news.revisions??[],entry]},status:'active',steps:job.steps.map(step=>({...step,passed:false})),revision:job.revision+1,updatedAt:now,
    events:[...job.events,{at:now,command:{id:commandId,action:'record',stepId:'draft',tool:'eve-news-draft-revision',transport:'browser',outcome:'needs_review',sample:false,durationMs:0}}]};
}

/** Append rights-scoped sources while preserving the exact previous source/draft/audit basis. */
export function appendEveNewsSources(job:WorkJob,packet:import('./eve-news-audit.ts').NewsPacket,draft:import('./eve-news-audit.ts').NewsDraft,reason:string,hash:string,revision:number,commandId:string):WorkJob {
 const news=job.eveNews,now=new Date().toISOString();
 if(!news||!['active','review'].includes(job.status)||job.revision!==revision)throw new WorkError('停止していない同じニュース仕事へ追加してください。',409);
 if((news.sourceRevisions?.length??0)>=3||job.events.length>=200)throw new WorkError('資料追加の上限（3回）に達しました。',409);
 if(news.repairAttempts?.some(a=>a.state==='sending'&&a.leaseUntil>Date.now()))throw new WorkError('実行中モデルの結果を確認してから資料を追加してください。',409);
 if(packet.jobId!==news.packet.jobId||packet.topic!==news.packet.topic||packet.sources.length<=news.packet.sources.length||packet.sources.length>12||JSON.stringify(packet.sources.slice(0,news.packet.sources.length))!==JSON.stringify(news.packet.sources))throw new WorkError('元の資料は変更せず、新しい資料を追加してください。',409);
 for(const key of ['headline','articleText','claimLedger','unresolvedQuestions','modelProfileIdAndHash','generatedAt'] as const)if(JSON.stringify(draft[key])!==JSON.stringify(news.draft[key]))throw new WorkError('資料追加では本文や主張を変更できません。',409);
 const {audit:_audit,...rest}=news;
 const entry={packet:news.packet,draft:news.draft,...(news.audit?{audit:news.audit}:{}),replacedAt:now,reason,commandId,replacementSha256:hash};
 return {...job,eveNews:{...rest,packet,draft,sourceRevisions:[...news.sourceRevisions??[],entry]},status:'active',steps:job.steps.map(step=>({...step,passed:false})),revision:job.revision+1,updatedAt:now,events:[...job.events,{at:now,command:{id:commandId,action:'record',stepId:'sources',tool:'eve-news-source-addition',transport:'browser',outcome:'needs_review',sample:false,durationMs:0}}]};
}

/** Purpose-bound dataset preparation permission; never a training or publication grant. */
export function recordEveNewsLearningConsent(job:WorkJob,consent:import('./eve-news-learning.ts').NewsLearningConsent,revision:number):WorkJob{
 const news=job.eveNews;if(!news||job.revision!==revision)throw new WorkError('仕事の版が変わりました。読み直してください。',409);
 const grants=(news.learningConsents??[]).filter(c=>c.status==='granted'),latest=news.learningConsents?.at(-1);
 if(consent.status==='granted'){
  if(!['active','review'].includes(job.status)||grants.length>=10||job.events.length>=200)throw new WorkError('この仕事では準備同意を追加できません。',409);
  if(latest?.status==='granted'&&latest.dataSha256===consent.dataSha256&&latest.split===consent.split)throw new WorkError('この対象への同意は保存済みです。',409);
 }
 const consentHistory=consent.status==='withdrawn'&&latest?.status==='withdrawn'?[...news.learningConsents!.slice(0,-1),consent]:[...news.learningConsents??[],consent];
 const event={at:consent.at,command:{id:consent.commandId,action:'record' as const,stepId:'sources',tool:'eve-news-learning-preparation-consent',transport:'browser' as const,outcome:'needs_review' as const,sample:false,durationMs:0}};
 return {...job,eveNews:{...news,learningConsents:consentHistory},revision:job.revision+1,updatedAt:consent.at,events:job.events.length<200?[...job.events,event]:job.events};
}

/** Server-only repair observation, including late usage after owner stop. */
export function recordEveNewsRepair(job: WorkJob, attempts: NonNullable<NonNullable<WorkJob['eveNews']>['repairAttempts']>): WorkJob {
  if(!job.eveNews)throw new WorkError('ニュース仕事を確認してください。',409);
  return {...job,eveNews:{...job.eveNews,repairAttempts:attempts},revision:job.revision+1,updatedAt:new Date().toISOString()};
}

/** Trusted server planner transition, before any Tool effects, under WorkJob CAS. */
export function updateEveToolPlanner(job: WorkJob, state: NonNullable<NonNullable<WorkJob['eveTool']>['planning']>, commandId: string, fingerprint: string, plan?: import('./work-composition.ts').CompositionPlan): WorkJob {
  if (!job.eveTool?.planning || !job.composition || job.status !== 'active' || job.composition.operations.length || Object.keys(job.composition.artifacts).length) throw new WorkError('実行前の計画作成だけを変更できます。', 409);
  const next = plan ? updateComposedWork(job, { id: commandId, fingerprint, revision: job.revision, action: 'revise', plan }) : { ...job, revision: job.revision + 1, updatedAt: new Date().toISOString() };
  return { ...next, eveTool: { ...job.eveTool, planning: state } };
}

/** Server observation only: terminal job/plan/budget are preserved even for late usage. */
export function recordEvePlannerObservation(job: WorkJob, state: NonNullable<NonNullable<WorkJob['eveTool']>['planning']>): WorkJob {
  if (!job.eveTool?.planning || state.attempts.length !== job.eveTool.planning.attempts.length || state.attempts.some((a, i) => a.id !== job.eveTool!.planning!.attempts[i].id)) throw new WorkError('保存済みの計画試行へ観測を接続してください。', 409);
  return { ...job, eveTool: { ...job.eveTool, planning: state }, revision: job.revision + 1, updatedAt: new Date().toISOString() };
}

/** Only the authenticated resale service may call this reducer after validating its action. */
export function recordResaleWork(job: WorkJob, state: import('./noah-resale.ts').ResaleState, revision: number, commandId: string, action: string, transport: 'browser' | 'terminal' = 'browser'): WorkJob {
  if(job.templateId!=='noah-resale' || state.schema!=='noah.resale/1' || job.revision!==revision)
    throw new WorkError('リセールの保存版が変わりました。',409);
  if(job.status==='cancelled' && !['finish','reconcile'].includes(action)) throw new WorkError('この仕事は停止しています。',409);
  if(job.events.length>=1000)throw new WorkError('監査履歴の上限です。');
  return {...job,resale:state,revision:revision+1,updatedAt:new Date().toISOString(),
    events:[...job.events,{at:new Date().toISOString(),command:{id:workId(commandId),action:'record',stepId:action,tool:'noah-resale',transport,outcome:'needs_review',sample:false,durationMs:0}}]};
}
