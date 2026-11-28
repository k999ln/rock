import {
  createNoahBrowserQuota,
  NOAH_BROWSER_QUOTA_MESSAGE,
} from './noah-browser-quota.ts';
import {
  automationId,
  automationStore,
  type AutomationDb,
} from './noah-automation-store.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { boundedNoahBody } from './noah-agent-api.ts';
import { OWNER_SCOPE_HEADER, ownerScopeFor } from './owner-intent.ts';
import { RECIPES } from './noah-execution-contract.mjs';
import { noahCloudEntry } from './noah-cloud-api.ts';
import type { DirectoryEntry } from './noah-agent-directory.ts';
import type { NoahCloudProfile } from './noah-cloud-contract.ts';
export type NoahEnvironment = {
  os: 'unknown' | 'mac' | 'windows' | 'linux' | 'android' | 'ios';
  runtime: 'any' | 'cloud' | 'local-model' | 'codex';
  cost: 'free' | 'existing-account';
  allowCloud: boolean;
};
export type EnvironmentCandidate = {
  id: string;
  name: string;
  href: string;
  state: 'compatible' | 'setup';
  reason: string;
};
export const defaultEnvironment: NoahEnvironment = {
  os: 'unknown',
  runtime: 'any',
  cost: 'free',
  allowCloud: false,
};
export function parseNoahEnvironment(v: unknown): NoahEnvironment {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw new NoahAgentError('使う環境を確認してください。');
  const e = v as NoahEnvironment;
  if (
    Object.keys(e).sort().join(',') !== 'allowCloud,cost,os,runtime' ||
    !['unknown', 'mac', 'windows', 'linux', 'android', 'ios'].includes(e.os) ||
    !['any', 'cloud', 'local-model', 'codex'].includes(e.runtime) ||
    !['free', 'existing-account'].includes(e.cost) ||
    typeof e.allowCloud !== 'boolean'
  )
    throw new NoahAgentError('使う環境を確認してください。');
  return { ...e };
}
export function environmentCandidates(
  e: NoahEnvironment,
  directory: DirectoryEntry[],
  profiles: readonly NoahCloudProfile[],
  freeRuntime: boolean,
  localAvailable: boolean,
) {
  const candidates: EnvironmentCandidate[] = [],
    known = new Set<string>();
  let excluded = 0;
  for (const entry of directory) {
    const p = noahCloudEntry(entry),
      id = entry.card.feedbackId ?? entry.card.id;
    if (!p) continue;
    known.add(id);
    if (!e.allowCloud || !['any', 'cloud'].includes(e.runtime)) {
      excluded++;
      continue;
    }
    if (!freeRuntime || !profiles.includes(p)) {
      excluded++;
      continue;
    }
    candidates.push({
      id,
      name: entry.card.name,
      href: '/noah/discover/agent?' + new URLSearchParams({ id }),
      state: 'compatible',
      reason:
        'ブラウザから使える無料クラウドに対応。入力はクラウドへ送信。接続・利用枠・本人の許可は実行前に確認。',
    });
  }
  for (const [id, recipe] of Object.entries(RECIPES)) {
    const runtime = recipe.provider ? 'codex' : 'local-model';
    if (
      e.os !== 'mac' ||
      !['any', runtime].includes(e.runtime) ||
      (runtime === 'codex' && (!e.allowCloud || e.cost === 'free'))
    ) {
      excluded++;
      continue;
    }
    candidates.push({
      id,
      name: recipe.name,
      href: '/noah/agents/' + encodeURIComponent(id),
      state: 'setup',
      reason:
        runtime === 'codex'
          ? 'Mac用の実行経路に対応。本人のCodex契約とサインイン、専用環境の準備が必要。追加利用条件は契約先で確認。'
          : localAvailable
            ? 'Macのローカルモデル用の実行経路に対応。専用環境とモデルの準備・稼働状態はAgentの画面で確認。'
            : 'Macのローカルモデル用の実行経路に対応。この公開画面からは起動できないため、MacのNoahで開いて準備。',
    });
  }
  return {
    candidates: candidates.sort(
      (a, b) =>
        Number(b.state === 'compatible') - Number(a.state === 'compatible') ||
        a.name.localeCompare(b.name, 'ja'),
    ),
    excluded,
    unknown: directory.filter((d) => !known.has(d.card.feedbackId ?? d.card.id))
      .length,
  };
}
export function createNoahEnvironment(deps: {
  db: AutomationDb;
  authenticate: (r: Request) => Promise<string>;
  directory: () => Promise<DirectoryEntry[]>;
  profiles: readonly NoahCloudProfile[];
  freeRuntime: boolean;
}) {
  const store = automationStore<NoahEnvironment>(deps.db, 'environment');
  const json = (v: unknown, status = 200) =>
    Response.json(v, {
      status,
      headers: {
        'Cache-Control': 'private, no-store',
        Vary: 'Cookie, Authorization',
      },
    });
  return async (request: Request) => {
    try {
      const owner = await deps.authenticate(request),
        ownerScope = await ownerScopeFor(owner),
        id = await automationId('environment:' + owner);
      let row = await store.get(owner, id);
      if (!['GET', 'POST'].includes(request.method))
        return json({ error: '対応しない操作です。' }, 405);
      if (request.method === 'POST') {
        if (
          request.headers.get('origin') !== new URL(request.url).origin ||
          request.headers.get('sec-fetch-site') === 'cross-site'
        )
          throw new NoahAgentError('同じNoahから操作してください。', 403);
        if (request.headers.get(OWNER_SCOPE_HEADER) !== ownerScope)
          throw new NoahAgentError('アカウントが変わりました。', 409);
        if (
          !request.headers.get('content-type')?.startsWith('application/json')
        )
          throw new NoahAgentError('JSONで操作してください。', 415);
        const b = JSON.parse(
          new TextDecoder().decode(await boundedNoahBody(request, 2000)),
        );
        if (
          !b ||
          Object.keys(b).some(
            (k) => !['revision', 'environment'].includes(k),
          ) ||
          !Number.isSafeInteger(b.revision) ||
          b.revision !== (row?.revision ?? 0)
        )
          throw new NoahAgentError(
            '環境が更新されています。読み直してください。',
            409,
          );
        const value = parseNoahEnvironment(b.environment);
        if (
          !(await createNoahBrowserQuota(deps.db).take(
            owner,
            'workMaterialBytes',
            new TextEncoder().encode(JSON.stringify(value)).length,
          ))
        )
          throw new NoahAgentError(NOAH_BROWSER_QUOTA_MESSAGE, 429);
        if (row) row = await store.save(owner, row, value);
        else {
          const created = store.record(id, value, '候補選定に使う環境');
          row = await store.create(owner, created, 1);
          if (
            !row ||
            JSON.stringify(row.noahAutomation.value) !== JSON.stringify(value)
          )
            throw new NoahAgentError(
              '環境が更新されています。読み直してください。',
              409,
            );
        }
      }
      const environment = row?.noahAutomation.value ?? defaultEnvironment;
      return json({
        ownerScope,
        revision: row?.revision ?? 0,
        environment,
        ...environmentCandidates(
          environment,
          await deps.directory(),
          deps.profiles,
          deps.freeRuntime,
          owner === 'local-preview:rockstar-owner' &&
            ['127.0.0.1', 'localhost', '[::1]'].includes(
              new URL(request.url).hostname,
            ),
        ),
      });
    } catch (e) {
      return json(
        {
          error:
            e instanceof NoahAgentError
              ? e.message
              : '環境に合う候補を確認できません。',
        },
        e instanceof NoahAgentError
          ? e.status
          : e instanceof SyntaxError
            ? 400
            : e instanceof Error && e.message === 'UNAUTHORIZED'
              ? 401
              : 503,
      );
    }
  };
}
