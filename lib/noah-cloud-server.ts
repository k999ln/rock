import { env } from 'cloudflare:workers';
import { database, requestUser } from './fund-store';
import { noahAgentDirectory } from './noah-agent-directory-server';
import { noahProfileStore } from './noah-profile-server';
import {
  createNoahCloudApi,
  noahCloudRuntime,
  noahCloudEntry,
} from './noah-cloud-api';
import {
  noahCloudSupported,
  noahCloudDigest,
  NOAH_CLOUD_PROFILES,
} from './noah-cloud-contract';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from './owner-intent';
import { NoahAgentError } from './noah-agent-upload';
import {
  createNoahSchedules,
  type ScheduleSpec,
  type ScheduleTarget,
} from './noah-schedules';
export function noahCloudDependencies(authenticate = requestUser) {
  const config = env as unknown as Record<string, string | undefined>;
  const freeRuntime =
    config.NOAH_CLOUD_MODE === 'free' &&
    /^https:\/\/noah-free-cloud-agents\.[a-z0-9-]+\.workers\.dev$/.test(
      config.NOAH_CLOUD_URL ?? '',
    );
  return {
    authenticate,
    profiles: noahCloudSupported(config.NOAH_CLOUD_MODE),
    freeRuntime,
    firstEarning: config.NOAH_FIRST_EARNING === 'true',
    db: database(),
    directory: noahAgentDirectory,
    authorize: noahProfileStore().authorize,
    receiptKey: config.NOAH_CLOUD_KEY,
    runtime: noahCloudRuntime({
      url: config.NOAH_CLOUD_URL,
      key: config.NOAH_CLOUD_KEY,
    }),
  };
}
export const noahCloudApi = () => createNoahCloudApi(noahCloudDependencies());
export function noahScheduleService(
  notify?: (owner: string, id: string) => Promise<void>,
) {
  const config = env as unknown as Record<string, string | undefined>,
    base = noahCloudDependencies();
  async function call(
    owner: string,
    spec: Pick<ScheduleSpec, 'projectId'>,
    action: string,
    body: Record<string, unknown> = {},
  ) {
    // Server-only identity comes from the owned schedule record, never a request parameter.
    const api = createNoahCloudApi({
      ...base,
      authenticate: async () => owner,
    });
    const url = 'https://avoado.si/api/noah/cloud-agents';
    const r = await api(
      action === 'status' || action === 'job'
        ? new Request(
            url +
              '?' +
              new URLSearchParams({
                projectId: spec.projectId,
                ...(action === 'job' ? { jobId: String(body.jobId) } : {}),
              }),
          )
        : new Request(url, {
            method: 'POST',
            headers: {
              Origin: 'https://avoado.si',
              'Content-Type': 'application/json',
              [OWNER_SCOPE_HEADER]: await ownerScopeFor(owner),
            },
            body: JSON.stringify({
              projectId: spec.projectId,
              action,
              ...body,
              confirm: false,
            }),
          }),
    );
    const data = (await r.json()) as {
      error?: string;
      connection?: { id: string; state: string };
      job?: { state: string; error?: string };
    };
    if (!r.ok)
      throw new NoahAgentError(
        data.error ?? 'クラウドを確認できません。',
        r.status,
      );
    return data;
  }
  const enabled =
    base.freeRuntime &&
    config.NOAH_AUTOMATION_ENABLED === 'true' &&
    (config.NOAH_AUTOMATION_WAKE_KEY?.length ?? 0) >= 32;
  return createNoahSchedules({
    db: database(),
    authenticate: requestUser,
    enabled,
    notify,
    async inspect(owner, projectId) {
      const entry = (await noahAgentDirectory()).find(
          (e) => e.card.feedbackId === projectId || e.card.id === projectId,
        ),
        profile = entry && noahCloudEntry(entry);
      if (!profile || !base.profiles.includes(profile))
        throw new NoahAgentError(
          'このAgentは無料クラウドの予定実行に対応していません。',
          409,
        );
      const state = await call(owner, { projectId }, 'status');
      if (state.connection?.state !== 'connected')
        throw new NoahAgentError(
          '先にAgentのクラウドへ接続してください。',
          409,
        );
      return {
        projectId,
        connectionId: state.connection.id,
        digest: await noahCloudDigest(
          JSON.stringify(NOAH_CLOUD_PROFILES[profile]),
        ),
        name: entry!.card.name,
      };
    },
    authorize: (owner: string, t: ScheduleTarget) =>
      base.authorize(owner, t.projectId, 'run', t.digest, false),
    async start(owner, spec, id) {
      return (
        (
          await call(owner, spec, 'start', {
            jobId: id,
            connectionId: spec.connectionId,
            prompt: spec.prompt,
          })
        ).job ?? { state: 'unknown' }
      );
    },
    async poll(owner, spec, id) {
      try {
        return (await call(owner, spec, 'job', { jobId: id })).job ?? null;
      } catch (e) {
        if (e instanceof NoahAgentError && e.status === 404) return null;
        throw e;
      }
    },
  });
}
