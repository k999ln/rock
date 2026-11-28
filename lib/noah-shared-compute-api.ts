import { readReviewInput } from './noah-compute-review-book.ts';
import { boundedNoahBody } from './noah-agent-api.ts';
import {
  NoahAgentError,
  noahSha256,
  noahUploadId,
} from './noah-agent-upload.ts';
import { OWNER_SCOPE_HEADER, ownerScopeFor } from './owner-intent.ts';
import {
  SHARED_COMPUTE_CONSENT,
  createSharedComputeStore,
  EVE_COMPUTE_CONSENT,
  purgeExpiredEveComputeInputs,
} from './noah-shared-compute-store.ts';
import {
  isSharedSampleId,
  SHARED_WORKLOAD_SHA256,
  SHARED_WORKLOAD_VERSION,
} from './noah-shared-workload.ts';
import {
  EVE_AGENT_SHA256,
  EVE_WORKLOAD,
  normalizeEveRecipe,
} from './noah-eve-participant.ts';
import type { ComputePilot } from './noah-compute-pilot.ts';
import type { BillingScope } from './noah-shared-compute-plan.ts';

const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie, Authorization',
      'X-Content-Type-Options': 'nosniff',
    },
  });
const inputError = () => new NoahAgentError('依頼の形式を確認してください。');
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw inputError();
  return value as Record<string, unknown>;
}
function keys(input: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(input).some((key) => !allowed.includes(key)))
    throw inputError();
}
function consent(
  input: Record<string, unknown>,
  version = SHARED_COMPUTE_CONSENT,
) {
  if (input.consentVersion !== version || input.acceptThirdParty !== true) {
    throw new NoahAgentError(
      '第三者の参加端末での処理に明示的な同意が必要です。',
      403,
    );
  }
}

export function createSharedComputeApi(deps: {
  db: Pick<D1Database, 'prepare' | 'batch'>;
  authenticate: (request: Request) => Promise<string>;
  authorize: (
    owner: string,
    target: string,
    action: string,
    digest: string,
    confirmed: boolean,
  ) => Promise<number>;
  scope: BillingScope | null;
  pilot?: ComputePilot | null;
  paidEve?: boolean;
  reviewEnabled?: boolean;
  now?: () => number;
}) {
  const store = createSharedComputeStore(
    deps.db,
    deps.scope,
    deps.pilot,
    deps.paidEve ?? deps.scope?.mode === 'test',
    deps.reviewEnabled,
  );
  async function account(request: Request, write = false) {
    const user = await deps.authenticate(request);
    if (!user || user.startsWith('noah-browser:')) throw Error('UNAUTHORIZED');
    const owner = await ownerScopeFor(user);
    if (write && request.headers.get(OWNER_SCOPE_HEADER) !== owner)
      throw new NoahAgentError(
        'アカウントを確認し、画面を開き直してください。',
        409,
      );
    return { user, owner };
  }
  return async (request: Request) => {
    try {
      const clock = deps.now ?? Date.now;
      if (request.method === 'GET') {
        const { owner } = await account(request);
        const params = new URL(request.url).searchParams;
        if (params.get('reviewBook') === '1') {
          if (!deps.reviewEnabled)
            return respond({ error: '見本帳は準備中です。' }, 404);
          return respond(await store.book.exportBook(owner));
        }
        const query = params.get('requestId');
        const requestId = query === null ? undefined : noahUploadId(query);
        await purgeExpiredEveComputeInputs(deps.db, clock());
        return respond({
          ownerScope: owner,
          consentVersion: SHARED_COMPUTE_CONSENT,
          chainConsentVersion: EVE_COMPUTE_CONSENT,
          ...(await store.status(owner, clock(), requestId)),
        });
      }
      if (request.method !== 'POST')
        return respond({ error: 'この操作は利用できません。' }, 405);
      const origin = request.headers.get('origin');
      if (
        (origin !== null && origin !== new URL(request.url).origin) ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      )
        throw Error('ORIGIN');
      if (
        request.headers.get('content-type')?.split(';')[0].trim() !==
        'application/json'
      )
        return respond({ error: 'JSONで送信してください。' }, 415);
      const input = record(
        JSON.parse(
          new TextDecoder('utf-8', { fatal: true }).decode(
            await boundedNoahBody(request, 96 * 1024),
          ),
        ),
      );
      const action = input.action;
      const runnerKeys = ['action', 'deviceId', 'deviceToken'];
      if (
        action === 'claim' ||
        action === 'heartbeat' ||
        action === 'release' ||
        action === 'complete'
      ) {
        const device = await store.authenticateDevice(
          noahUploadId(input.deviceId),
          noahUploadId(input.deviceToken),
          clock(),
        );
        const now = clock();
        if (action === 'claim') {
          keys(input, [...runnerKeys, 'workloads']);
          if (
            input.workloads !== undefined &&
            (!Array.isArray(input.workloads) ||
              input.workloads.length !== 1 ||
              input.workloads[0] !== EVE_WORKLOAD)
          )
            throw inputError();
          await purgeExpiredEveComputeInputs(deps.db, now);
          return respond(
            await store.claim(device, now, input.workloads !== undefined),
          );
        }
        keys(input, [
          ...runnerKeys,
          'jobId',
          'leaseId',
          ...(action === 'complete' ? ['result', 'elapsedMs'] : []),
        ]);
        const job = noahUploadId(input.jobId),
          lease = noahUploadId(input.leaseId);
        if (action === 'heartbeat')
          return respond(await store.heartbeat(device, job, lease, now));
        if (action === 'release')
          return respond(await store.release(device, job, lease, now));
        const result = record(input.result);
        keys(
          result,
          device.consent === EVE_COMPUTE_CONSENT
            ? ['text', 'steps']
            : ['label', 'score'],
        );
        if (
          !Number.isInteger(input.elapsedMs) ||
          typeof input.elapsedMs !== 'number' ||
          input.elapsedMs < 0 ||
          input.elapsedMs > 750
        )
          throw inputError();
        return respond(
          await store.complete(
            device,
            job,
            lease,
            result,
            input.elapsedMs,
            now,
          ),
        );
      }
      if (origin === null) throw Error('ORIGIN');
      const { owner, user } = await account(request, true);
      switch (action) {
        case 'review':
        case 'forgetReviews':
        case 'reviewPlan': {
          if (!deps.reviewEnabled)
            return respond({ error: '見本帳は準備中です。' }, 404);
          if (action === 'reviewPlan') {
            keys(input, ['action', 'agents', 'funding']);
            return respond(
              await store.reviewPreview(
                owner,
                clock(),
                input.funding,
                input.agents,
              ),
            );
          }
          if (action === 'forgetReviews') {
            keys(input, ['action', 'jobId']);
            return respond(
              await store.book.forget(
                owner,
                input.jobId === undefined
                  ? undefined
                  : noahUploadId(input.jobId),
              ),
            );
          }
          keys(input, [
            'action',
            'jobId',
            'receiptId',
            'operationId',
            'previousOperationId',
            'decision',
            'reason',
            'editedHash',
            'requireSourceNumbers',
          ]);
          return respond(
            await store.book.reviewed(owner, readReviewInput(input), clock()),
          );
        }
        case 'enroll': {
          keys(input, [
            'action',
            'deviceId',
            'workloads',
            'consentVersion',
            'acceptThirdParty',
          ]);
          const chain = input.workloads !== undefined;
          if (
            chain &&
            (!Array.isArray(input.workloads) ||
              input.workloads.length !== 1 ||
              input.workloads[0] !== EVE_WORKLOAD)
          )
            throw inputError();
          consent(input, chain ? EVE_COMPUTE_CONSENT : SHARED_COMPUTE_CONSENT);
          const hostRevision = await deps.authorize(
            user,
            SHARED_WORKLOAD_VERSION,
            'connect',
            SHARED_WORKLOAD_SHA256,
            true,
          );
          const revision = chain
            ? Math.min(
                hostRevision,
                await deps.authorize(
                  user,
                  EVE_WORKLOAD,
                  'connect',
                  EVE_AGENT_SHA256,
                  true,
                ),
              )
            : hostRevision;
          return respond(
            await store.enroll(
              owner,
              noahUploadId(input.deviceId),
              revision,
              clock(),
              chain,
            ),
          );
        }
        case 'revoke':
          keys(input, ['action', 'deviceId']);
          return respond(
            await store.revoke(owner, noahUploadId(input.deviceId), clock()),
          );
        case 'submit':
          keys(input, [
            'action',
            'requestId',
            'sampleId',
            'consentVersion',
            'acceptThirdParty',
          ]);
          consent(input);
          if (!isSharedSampleId(input.sampleId)) {
            throw new NoahAgentError(
              '用意されたサンプルか、端末で変換した4種類の単語数を選んでください。',
            );
          }
          const requestRevision = await deps.authorize(
            user,
            SHARED_WORKLOAD_VERSION,
            'run',
            SHARED_WORKLOAD_SHA256,
            true,
          );
          return respond(
            await store.submit(
              owner,
              noahUploadId(input.requestId),
              input.sampleId,
              requestRevision,
              clock(),
            ),
          );
        case 'submitChain': {
          keys(input, [
            'action',
            'requestId',
            'recipe',
            'funding',
            'reviewRequired',
            'consentVersion',
            'acceptThirdParty',
          ]);
          if (
            input.reviewRequired !== undefined &&
            input.reviewRequired !== true
          )
            throw inputError();
          if (input.reviewRequired && !deps.reviewEnabled)
            throw new NoahAgentError('見本帳の検収は一時停止中です。', 409);
          consent(input, EVE_COMPUTE_CONSENT);
          const funding = input.funding ?? 'pilot';
          if (funding !== 'pilot' && funding !== 'monthly') throw inputError();
          const requestId = noahUploadId(input.requestId);
          let recipe;
          try {
            recipe = normalizeEveRecipe(input.recipe);
          } catch (error) {
            throw new NoahAgentError(
              error instanceof Error
                ? error.message
                : '依頼内容を確認してください。',
            );
          }
          const digest = await noahSha256(
            new TextEncoder().encode(JSON.stringify(recipe)),
          );
          const generic = await deps.authorize(
            user,
            SHARED_WORKLOAD_VERSION,
            'run',
            SHARED_WORKLOAD_SHA256,
            true,
          );
          const revision = await deps.authorize(
            user,
            EVE_WORKLOAD,
            'run',
            EVE_AGENT_SHA256,
            true,
          );
          return respond(
            await store.submit(
              owner,
              requestId,
              digest,
              Math.min(generic, revision),
              clock(),
              recipe,
              funding,
            ),
          );
        }
        case 'cancel':
          keys(input, ['action', 'jobId']);
          return respond(
            await store.cancel(owner, noahUploadId(input.jobId), clock()),
          );
        default:
          throw inputError();
      }
    } catch (e) {
      if (e instanceof NoahAgentError)
        return respond({ error: e.message }, e.status);
      if (e instanceof SyntaxError || e instanceof TypeError)
        return respond({ error: '入力形式を確認してください。' }, 400);
      if (e instanceof Error && e.message === 'UNAUTHORIZED')
        return respond({ error: 'サインインしてください。' }, 401);
      if (e instanceof Error && e.message === 'ORIGIN')
        return respond({ error: 'Noahの画面から操作してください。' }, 403);
      return respond({ error: '計算の受付状況を確認できませんでした。' }, 503);
    }
  };
}
