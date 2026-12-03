import { boundedNoahBody } from './noah-agent-api.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import type { DirectoryEntry } from './noah-agent-directory.ts';
import { NOAH_CLOUD_PROFILES, NOAH_CLOUD_LIMITS, NOAH_CLOUD_MODEL, NOAH_EVE_ADVICE_PURPOSE, NOAH_EVE_HERMES_PROJECT, noahCloudDigest, noahCloudId, noahCloudProfile, noahCloudResult, noahCloudUsageOf, type NoahCloudJob, type NoahCloudProfile } from './noah-cloud-contract.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from './owner-intent.ts';
import { createNoahRemoteWork, finishNoahRemoteWork, startNoahRemoteWork } from './noah-remote-work.ts';
import { workStore } from './work-store.ts';
import type { WorkJob } from './workflow.ts';
import { noahCloudReceipt, readNoahCloudReceipt } from './noah-cloud-receipt.ts';
import { eveAdviceProposal, eveProposalBrief, eveProposalTargets, eveReturnedProposal } from './eve-consultation-proposal.ts';
import { NOAH_LOCALES, type NoahLocale } from './noah-i18n.ts';
import { noahProjectSources } from './noah-provider-resolve.ts';
import { noahFirstEarningStore } from './noah-first-earning.ts';

type Dependencies = {
  authenticate: (request: Request) => Promise<string>;
  directory: () => Promise<DirectoryEntry[]>;
  db: Pick<D1Database, 'prepare'>;
  runtime: (body: Record<string, unknown>) => Promise<Response>;
  authorize: (owner: string, target: string, action: string, digest: string, confirmed: boolean) => Promise<void>;
  now?: () => number;
  receiptKey?: string;
  profiles?: readonly NoahCloudProfile[];
  freeRuntime?: boolean;
  firstEarning?: boolean;
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Authorization', 'X-Content-Type-Options': 'nosniff' } });
const active = (job: WorkJob) => ['queued', 'running'].includes(job.noahRemote?.state ?? '');
export function noahCloudEntry(entry: DirectoryEntry) {
  for (const url of noahProjectSources(entry)) {
    if (typeof url !== 'string') continue;
    const profile = noahCloudProfile(url); if (profile) return profile;
  }
  return null;
}
/** The only server-to-runtime path. Credentials never reach the browser or container. */
export function noahCloudRuntime(config: { url?: string; key?: string; timeoutMs?: number }, fetcher: typeof fetch = fetch) {
  return async (body: Record<string, unknown>) => {
    if (!config.url || !/^https:\/\/(?:noah-cloud-agents|noah-free-cloud-agents)\.[a-z0-9-]+\.workers\.dev$/.test(config.url) || !config.key || config.key.length < 32) throw new NoahAgentError('クラウド実行環境を準備しています。', 503);
    const response = await fetcher(`${config.url}/rpc`, { method: 'POST', headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(config.timeoutMs ?? 20000) });
    if (response.status >= 300 && response.status < 400) { await response.body?.cancel(); throw new NoahAgentError('クラウド接続先の転送は許可されていません。', 502); }
    return response;
  };
}
async function receive(db: Dependencies['db'], owner: string, work: WorkJob, remote: NoahCloudJob, now: () => number, requireSettlement = false) {
    const jobs = workStore(db);
    if (remote.id !== work.id || remote.profile !== work.noahRemote?.cloud?.profile || remote.mode !== 'run' || remote.distribution !== work.noahRemote.digest || remote.version !== work.noahRemote.cloud.version) throw new NoahAgentError('実行結果の宛先または配布版が一致しません。', 502);
    const cloud = work.noahRemote.cloud;
    if (remote.purpose !== cloud.runtimePurpose) throw new NoahAgentError('相談結果の実行先が一致しません。', 502);
  if (Number.isSafeInteger(remote.activeMs) && ['returned', 'failed', 'cancelled'].includes(remote.state)) {
    // Worker receipts are server-authenticated. Failure to settle must not
    // prevent a seller from reading their result; the callback retries.
    const settlement = noahFirstEarningStore(db).settle(await ownerScopeFor(owner), work.id, remote.activeMs);
    if (requireSettlement) await settlement;
    else await settlement.catch(() => {});
  }
    if (!active(work)) return work;
    let next = work;
    if (remote.state === 'running') next = startNoahRemoteWork(work, now());
    if (remote.state === 'returned' && cloud.runtimePurpose === NOAH_EVE_ADVICE_PURPOSE) {
      const result = remote.result;
      const proposal = remote.calls === 1 && result?.calls === 1 && result.operationCount === 0 && result.exitCode === 0
        && Array.isArray(result.files) && result.files.length === 0 && typeof result.text === 'string'
        ? eveAdviceProposal(result.text, cloud.proposalTargets ?? {}) : null;
      if (result && proposal) {
        next = finishNoahRemoteWork(work, { state: 'returned', result: { text: result.text, truncated: false, attachments: 0 }, note: 'EveがNoahのクラウドモデルで作成した設計案です。', used: [] }, now());
        next.noahRemote = { ...next.noahRemote!, modelCalls: 1, cloud: { ...cloud, files: [], proposal } };
      } else {
        next = finishNoahRemoteWork(work, { state: 'failed', error: 'Eveのモデルから確認できる組み合わせ案を受け取れませんでした。' }, now());
      }
    } else if (remote.state === 'returned') {
      const result = await noahCloudResult({ type: 'result', ...remote.result }, remote.calls);
      if (result.exitCode !== 0 || result.calls < 1 || result.operationCount !== undefined) throw new NoahAgentError('実行器が正常な結果を返しませんでした。', 502);
      const proposal = cloud.proposalBrief ? eveReturnedProposal(result.text, result.files, cloud.proposalTargets ?? {}) : null;
      const note = `${NOAH_CLOUD_PROFILES[remote.profile].name} ${remote.version} がNoahのクラウドで返した結果です。内容は未検証です。`;
      next = finishNoahRemoteWork(work, { state: 'returned', result: { text: result.text, truncated: false, attachments: result.files.length }, note, used: ['cloud-agent'] }, now());
      next.noahRemote = { ...next.noahRemote!, modelCalls: result.calls, cloud: { ...cloud, files: result.files, ...(proposal ? { proposal } : {}) } };
    } else if (['failed', 'cancelled', 'unknown'].includes(remote.state)) {
      next = finishNoahRemoteWork(work, { state: remote.state as 'failed' | 'cancelled' | 'unknown', error: remote.error || 'クラウド実行を完了できませんでした。' }, now());
    }
    // 使ったモデルの量（無料のクラウドが数えた物）。失敗した依頼でも、使った分は残す。おかしい値は捨てる（結果は捨てない）。
    const usage = next !== work ? noahCloudUsageOf((remote as { usage?: unknown }).usage) : null;
    if (next !== work && next.noahRemote?.cloud) {
      const reportedModelCalls = !active(next) && Number.isSafeInteger(remote.calls) && remote.calls >= 0 && remote.calls <= NOAH_CLOUD_LIMITS.modelCalls ? remote.calls : null;
      next.noahRemote = { ...next.noahRemote, cloud: { ...next.noahRemote.cloud,
        ...(usage ? { usage } : {}), ...(reportedModelCalls !== null ? { reportedModelCalls } : {}),
      } };
    }
    if (next !== work) await jobs.update(owner, next, work.revision);
    return (await jobs.get(owner, work.id))!;
}
/** Server-only completion path persists results even with every customer browser closed. */
export function createNoahCloudResultApi(deps: Pick<Dependencies, 'db' | 'receiptKey' | 'now'>) {
  return async (request: Request) => {
    const secret = deps.receiptKey;
    if (request.method !== 'POST' || request.headers.has('origin') || !secret || secret.length < 32 || await noahCloudDigest(request.headers.get('authorization') ?? '') !== await noahCloudDigest(`Bearer ${secret}`)) return json({ error: 'unauthorized' }, 401);
    try {
      const body = JSON.parse(new TextDecoder().decode(await boundedNoahBody(request, 262144)));
      const ticket = await readNoahCloudReceipt(secret, body.ticket);
      const work = await workStore(deps.db).get(ticket.owner, ticket.jobId);
      if (!work || work.noahRemote?.cloud?.projectId !== ticket.project || work.noahRemote.inputSha256 !== ticket.inputHash || !['returned', 'failed', 'cancelled', 'unknown'].includes(body.job?.state)) return json({ error: 'receipt_mismatch' }, 409);
      const saved = await receive(deps.db, ticket.owner, work, body.job, deps.now ?? Date.now, true);
      return json({ saved: !active(saved) }, active(saved) ? 409 : 200);
    } catch { return json({ error: 'receipt_not_saved' }, 503); }
  };
}
export function createNoahCloudApi(deps: Dependencies) {
  const jobs = workStore(deps.db), now = deps.now ?? Date.now;
  const pilot = deps.firstEarning ? noahFirstEarningStore(deps.db) : null;
  const view = (job: WorkJob) => ({ id: job.id, revision: job.revision, name: job.title, state: job.noahRemote?.state, createdAt: job.createdAt, completedAt: job.noahRemote?.completedAt, prompt: job.noahRemote?.prompt, runtimePurpose: job.noahRemote?.cloud?.runtimePurpose, proposal: job.noahRemote?.cloud?.proposal, result: job.noahRemote?.result, files: job.noahRemote?.cloud?.files ?? [], error: job.noahRemote?.error, calls: job.noahRemote?.cloud?.reportedModelCalls ?? job.noahRemote?.modelCalls ?? 0, usage: job.noahRemote?.cloud?.usage ?? null });
  return async (request: Request) => {
    try {
      if (!['GET', 'POST'].includes(request.method)) return json({ error: 'method_not_allowed' }, 405);
      const owner = await deps.authenticate(request), scope = await ownerScopeFor(owner), runtimeOwner = await noahCloudDigest(owner);
      const mutate = request.method === 'POST';
      if (mutate && (request.headers.get('origin') !== new URL(request.url).origin || request.headers.get('sec-fetch-site') === 'cross-site')) throw new NoahAgentError('同じNoahから操作してください。', 403);
      if (mutate && request.headers.get(OWNER_SCOPE_HEADER) !== scope) throw new NoahAgentError('利用者が変わりました。読み直してください。', 409);
      if (mutate && !request.headers.get('content-type')?.startsWith('application/json')) throw new NoahAgentError('JSONで操作してください。', 415);
      const input = mutate ? JSON.parse(new TextDecoder().decode(await boundedNoahBody(request, 16000))) as Record<string, unknown> : Object.fromEntries(new URL(request.url).searchParams);
      if (!input || Array.isArray(input) || Object.keys(input).some(key => !['action', 'projectId', 'id', 'jobId', 'connectionId', 'prompt', 'confirm', 'purpose', 'proposalLanguage'].includes(key)) || typeof input.projectId !== 'string' || !/^project-[a-f0-9]{64}$/.test(input.projectId)) throw new NoahAgentError('Agentの指定を確認してください。');
      const project = input.projectId;
      const consultation = input.purpose === 'eve-engineering';
      if (input.purpose !== undefined && (!consultation || project !== NOAH_EVE_HERMES_PROJECT)) throw new NoahAgentError('相談の実行先を確認してください。');
      const action = mutate ? input.action : input.jobId ? 'job' : 'status';
      if (!['status', 'connect', 'disconnect', 'start', 'job', 'stop'].includes(String(action)) || !mutate && !['status', 'job'].includes(String(action))) throw new NoahAgentError('操作を確認してください。');
      const language = input.proposalLanguage;
      if (language !== undefined && (!consultation || action !== 'start' || !NOAH_LOCALES.includes(language as NoahLocale))) throw new NoahAgentError('相談の言語を確認してください。');
      // Existing owned work remains stoppable/readable after catalog removal or outage.
      const existing = ['job', 'stop'].includes(String(action)) && noahCloudId(input.jobId) ? await jobs.get(owner, input.jobId) : null;
      const existingCloud = existing?.noahRemote?.cloud;
      const existingAction = ['job', 'stop'].includes(String(action));
      if (existingAction && (!existingCloud || existingCloud.projectId !== project || !Object.hasOwn(NOAH_CLOUD_PROFILES, existingCloud.profile))) throw new NoahAgentError('依頼が見つかりません。', 404);
      if (consultation && existingAction && existingCloud?.purpose !== 'eve-engineering') throw new NoahAgentError('依頼が見つかりません。', 404);
      const directory = existingAction ? [] : await deps.directory();
      const entry = directory.find(row => row.card.feedbackId === project || row.card.id === project);
      const profile = existingAction ? existingCloud!.profile : entry && noahCloudEntry(entry);
      if (!profile) throw new NoahAgentError('このAgentのクラウド実行は現在利用できません。', 404);
      if (consultation && !existingAction && (profile !== 'hermes' || !deps.freeRuntime)) throw new NoahAgentError('Eveの相談用の無料クラウドを現在利用できません。', 503);
      if (!existingAction && deps.profiles && !deps.profiles.includes(profile)) throw new NoahAgentError('このAgentは無料クラウドの対応準備中です。', 403);
      const call = async (extra: Record<string, unknown>, onNotStarted?: () => Promise<void>) => {
        const response = await deps.runtime({ owner: runtimeOwner, project, profile, distribution: NOAH_CLOUD_PROFILES[profile].sha256, ...extra });
        const body = JSON.parse(new TextDecoder().decode(await boundedNoahBody(new Request('https://runtime.invalid', { method: 'POST', body: response.body, duplex: 'half' } as RequestInit), 262144))) as Record<string, unknown>;
        if (!response.ok) {
          if (body.trialNotStarted === true && onNotStarted) await onNotStarted();
          throw new NoahAgentError(typeof body.error === 'string' ? body.error : 'クラウドに接続できませんでした。', response.status >= 400 && response.status < 600 ? response.status : 502);
        }
        return body;
      };
      if (action === 'status') {
        const state = await call({ action });
        const history = (await jobs.list(owner)).filter(job => job.noahRemote?.cloud?.projectId === project && (consultation ? job.noahRemote.cloud.purpose === 'eve-engineering' : job.noahRemote.cloud.runtimePurpose !== NOAH_EVE_ADVICE_PURPOSE)).slice(0, 20);
        const trial = await pilot?.status(scope).catch(() => null);
        return json({ ...state, ownerScope: scope, jobs: history.map(view), profile: { key: profile, ...NOAH_CLOUD_PROFILES[profile] }, ...(trial ? { firstEarning: { availableMs: trial.availableMs, usedMs: trial.usedMs } } : {}) });
      }
      if (['connect', 'start'].includes(String(action))) {
        try { await deps.authorize(owner, project, action === 'connect' ? 'connect' : 'run', await noahCloudDigest(JSON.stringify(NOAH_CLOUD_PROFILES[profile])), input.confirm === true); }
        catch (error) {
          if (error instanceof NoahAgentError && error.status === 409) return json({ error: error.message, confirmationRequired: true }, 409);
          throw error;
        }
      }
      if (action === 'connect') {
        if (!noahCloudId(input.id)) throw new NoahAgentError('操作IDを確認してください。');
        return json({ ...await call({ action, id: input.id }), ownerScope: scope }, 202);
      }
      if (action === 'disconnect') return json({ ...await call({ action }), ownerScope: scope });
      if (!noahCloudId(input.jobId)) throw new NoahAgentError('依頼IDを確認してください。');
      let work = await jobs.get(owner, input.jobId);
      if (action === 'start') {
        if (typeof input.prompt !== 'string' || !input.prompt.trim() || new TextEncoder().encode(input.prompt).length > NOAH_CLOUD_LIMITS.promptBytes || !noahCloudId(input.connectionId)) throw new NoahAgentError('依頼と接続を確認してください。');
        const hashParts = [project, profile, NOAH_CLOUD_PROFILES[profile].sha256, input.connectionId, input.prompt];
        if (language) hashParts.push('eve-combination', language as NoahLocale);
        const hash = await noahCloudDigest(JSON.stringify(hashParts));
        if (work && (work.noahRemote?.cloud?.projectId !== project || work.noahRemote?.inputSha256 !== hash || work.noahRemote.cloud.purpose !== input.purpose)) throw new NoahAgentError('同じ依頼IDの内容は変更できません。', 409);
        if (work && !active(work)) return json({ job: view(work), ownerScope: scope });
        const targets = language ? work?.noahRemote?.cloud?.proposalTargets ?? eveProposalTargets(directory) : undefined;
        const brief = work?.noahRemote?.cloud?.proposalBrief ?? (targets ? eveProposalBrief(input.prompt, language as NoahLocale, targets) : '');
        const runtimePrompt = brief + input.prompt;
        if (new TextEncoder().encode(runtimePrompt).length > NOAH_CLOUD_LIMITS.promptBytes) throw new NoahAgentError('組み合わせの相談文が長すぎます。目的と渡したい素材に絞ってください。');
        let trial;
        if ((!work || now() - Date.parse(work.createdAt) <= NOAH_CLOUD_LIMITS.seconds * 1000) && pilot && await pilot.enrolled(scope)) {
          if (!deps.receiptKey || (await call({ action: 'status', checkTrial: true })).trialProtocol !== 1) {
            throw new NoahAgentError('試行用のクラウド計測を準備しています。', 503);
          }
          trial = await pilot.reserve(scope, input.jobId, deps.freeRuntime ? 'free' : 'managed', now());
        }
        if (!work) {
          if (language && (!deps.receiptKey || deps.receiptKey.length < 32)) throw new NoahAgentError('Eveの相談用の無料クラウドを現在利用できません。', 503);
          const created = createNoahRemoteWork(input.jobId, { connectionId: input.connectionId, familyKey: project, digest: NOAH_CLOUD_PROFILES[profile].sha256, agentName: language ? 'Eve' : entry!.card.name, host: 'Noahクラウド', tool: 'cloud-agent', toolSha256: NOAH_CLOUD_PROFILES[profile].sha256, toolsSha256: NOAH_CLOUD_PROFILES[profile].sha256, args: { prompt: input.prompt }, inputSha256: hash }, now());
          if (language) created.title = 'Eveの組み合わせ相談';
          created.noahRemote = { ...created.noahRemote!, prompt: input.prompt, cloud: { projectId: project, profile, version: NOAH_CLOUD_PROFILES[profile].version, ...(consultation ? { purpose: 'eve-engineering' } : {}), ...(targets ? { runtimePurpose: NOAH_EVE_ADVICE_PURPOSE, runtimeModel: NOAH_CLOUD_MODEL, proposalBrief: brief, proposalTargets: targets } : {}), ...(deps.freeRuntime ? { freeTier: true } : {}) } };
          work = await jobs.create(owner, created);
          if (!work) throw new NoahAgentError('依頼IDが使用されています。', 409);
        }
        if (now() - Date.parse(work.createdAt) > NOAH_CLOUD_LIMITS.seconds * 1000) {
          // Read an already-admitted result before classifying an old lost response.
          // This path must never send another start, even if the runtime lost its record.
          try {
            const remote = await call({ action: 'job', jobId: work.id });
            return json({ job: view(await receive(deps.db, owner, work, remote as unknown as NoahCloudJob, now)), ownerScope: scope });
          } catch (error) { if (!(error instanceof NoahAgentError) || error.status !== 404) throw error; }
          const unknown = finishNoahRemoteWork(work, { state: 'unknown', error: '受付の期限を過ぎました。二重実行を避けるため自動再送していません。' }, now());
          await jobs.update(owner, unknown, work.revision); return json({ job: view(unknown), ownerScope: scope });
        }
        const receipt = deps.receiptKey ? await noahCloudReceipt(deps.receiptKey, { owner, project, jobId: work.id, inputHash: hash }) : undefined;
        let remote;
        const jobId = work.id;
        const runtimePurpose = work.noahRemote?.cloud?.runtimePurpose;
        try { remote = await call({ action, jobId, connectionId: input.connectionId, prompt: runtimePrompt, receipt, ...(trial ? { trial } : {}), ...(runtimePurpose ? { purpose: runtimePurpose } : {}) }, trial && pilot ? () => pilot.settle(scope, jobId, 0) : undefined); }
        catch (error) {
          // A definitive admission rejection did not start a guest. Transport failures remain uncertain.
          if (error instanceof NoahAgentError && [400, 403, 409, 429].includes(error.status)) {
            const failed = finishNoahRemoteWork(work, { state: 'failed', error: error.message }, now());
            await jobs.update(owner, failed, work.revision);
          }
          throw error;
        }
        return json({ job: view(await receive(deps.db, owner, work, remote as unknown as NoahCloudJob, now)), ownerScope: scope }, 202);
      }
      if (!work || work.noahRemote?.cloud?.projectId !== project) throw new NoahAgentError('依頼が見つかりません。', 404);
      if (!active(work)) return json({ job: view(work), ownerScope: scope });
      let remote;
      try { remote = await call({ action, jobId: work.id }); }
      catch (error) {
        if (error instanceof NoahAgentError && error.status === 404 && now() - Date.parse(work.createdAt) > NOAH_CLOUD_LIMITS.seconds * 1000) {
          const unknown = finishNoahRemoteWork(work, { state: 'unknown', error: '実行結果を確認できません。自動で再実行していません。' }, now());
          await jobs.update(owner, unknown, work.revision); return json({ job: view(unknown), ownerScope: scope });
        }
        throw error;
      }
      return json({ job: view(await receive(deps.db, owner, work, remote as unknown as NoahCloudJob, now)), ownerScope: scope });
    } catch (error) {
      if (error instanceof NoahAgentError) return json({ error: error.message }, error.status);
      if (error instanceof Error && error.message === 'UNAUTHORIZED') return json({ error: 'Noahを読み直して利用を開始してください。' }, 401);
      if (error instanceof SyntaxError) return json({ error: '入力形式を確認してください。' }, 400);
      return json({ error: 'クラウドに接続できません。時間をおいて再試行してください。' }, 503);
    }
  };
}
