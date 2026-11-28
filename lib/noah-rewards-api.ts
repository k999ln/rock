import { boundedNoahBody } from './noah-agent-api.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { estimateNoahRewards, type NoahRewardMode } from './noah-rewards-estimate.ts';
import { observedNoahRewards } from './noah-rewards-observed.ts';
import type { NoahRevenueConfig } from './noah-revenue-operation.ts';
import { OWNER_SCOPE_HEADER, ownerScopeFor } from './owner-intent.ts';

type Deps = { authenticate: (request: Request) => Promise<string>; database: () => Pick<D1Database, 'prepare'>; now?: () => number; revenueConfig?: () => NoahRevenueConfig };
type Preference = { mode: NoahRewardMode | null; revision: number };
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });

async function readPreference(deps: Deps, owner: string) {
  return await deps.database().prepare('SELECT mode, revision FROM noah_reward_scenarios WHERE owner_id = ?')
    .bind(owner).first<Preference>() ?? { mode: null, revision: 0 };
}

async function savePreference(deps: Deps, owner: string, mode: NoahRewardMode | null, expected: number) {
  // A cleared choice retains its revision, so a delayed request cannot reapply an older choice.
  const result = await deps.database().prepare(`INSERT INTO noah_reward_scenarios (owner_id, mode, revision)
    SELECT ?, ?, ? + 1 WHERE ? = 0 OR EXISTS (SELECT 1 FROM noah_reward_scenarios WHERE owner_id = ? AND revision = ?)
    ON CONFLICT(owner_id) DO UPDATE SET mode = excluded.mode, revision = excluded.revision
    WHERE noah_reward_scenarios.revision = ? AND noah_reward_scenarios.mode IS NOT excluded.mode`)
    .bind(owner, mode, expected, expected, owner, expected, expected).run();
  const current = await readPreference(deps, owner);
  if (!result.meta.changes && current.mode !== mode) throw new NoahAgentError('保存済みの選択が変わりました。最新の選択を確認してください。', 409);
  return current;
}

export function createNoahRewardsApi(deps: Deps) {
  return async (request: Request) => {
    try {
      const write = request.method === 'POST';
      if (!write && request.method !== 'GET') return json({ error: '対応しない操作です。' }, 405);
      if (write && request.headers.get('origin') !== new URL(request.url).origin) return json({ error: '同じNoahから操作してください。' }, 403);
      let owner: string | null = null;
      try { owner = await deps.authenticate(request); }
      catch (error) { if (!(error instanceof Error && error.message === 'UNAUTHORIZED')) throw error; }
      const scope = owner ? await ownerScopeFor(owner) : null;
      const params = new URL(request.url).searchParams;
      if (!write && params.has('observedMonth')) {
        if (!owner || !scope) return json({ error: '本人の着金記録を確認するにはサインインしてください。' }, 401);
        return json(await observedNoahRewards(deps.database(), owner, scope, params.get('observedMonth'), (deps.now ?? Date.now)(), deps.revenueConfig?.()));
      }
      let sample = estimateNoahRewards();
      let preference: Preference = { mode: null, revision: 0 };
      if (write) {
        if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return json({ error: 'JSONで操作してください。' }, 415);
        let input: Record<string, unknown>;
        try { input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await boundedNoahBody(request, 4096))); }
        catch (error) {
          if (error instanceof NoahAgentError && error.status === 413) return json({ error: '入力は4KiBまでです。' }, 413);
          throw new NoahAgentError('入力の形式を確認してください。');
        }
        if (!input || typeof input !== 'object' || Array.isArray(input)) throw new NoahAgentError('操作を確認してください。');
        if (input.action === 'estimate') {
          if (Object.keys(input).length !== 2) throw new NoahAgentError('試算条件を確認してください。');
          sample = estimateNoahRewards(input.scenario ?? null);
        } else if (input.action === 'preference') {
          if (!owner) return json({ error: 'サインインしてください。' }, 401);
          if (request.headers.get(OWNER_SCOPE_HEADER) !== scope) return json({ error: 'アカウントが変わりました。再読込してください。' }, 409);
          const { mode, expectedRevision } = input;
          if (Object.keys(input).length !== 3 || !Object.hasOwn(input, 'mode') || (mode !== null && mode !== 'reward' && mode !== 'card')
            || typeof expectedRevision !== 'number' || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER) {
            throw new NoahAgentError('試算に使う支払方法と保存時の版を確認してください。');
          }
          preference = await savePreference(deps, owner, mode, expectedRevision);
          return json({ ...sample, ownerScope: scope, selectedMode: preference.mode, preferenceRevision: preference.revision, preferenceAvailable: true });
        } else throw new NoahAgentError('対応しない操作です。');
      }
      let available = Boolean(owner);
      if (owner) {
        try { preference = await readPreference(deps, owner); }
        catch { available = false; } // The comparison remains readable while preference storage is unavailable.
      }
      return json({ ...sample, ownerScope: scope, selectedMode: preference.mode, preferenceRevision: preference.revision, preferenceAvailable: available });
    } catch (error) {
      if (error instanceof NoahAgentError) return json({ error: error.message }, error.status);
      return json({ error: '試算の設定を確認できません。再読込してください。' }, 503);
    }
  };
}
