import {
  createNoahBrowserQuota,
  NOAH_BROWSER_QUOTA_MESSAGE,
} from './noah-browser-quota.ts';
import {
  automationStore,
  automationId,
  type AutomationDb,
} from './noah-automation-store.ts';
import type { NoahExternalAccountStore } from './noah-external-account-store.ts';
import { boundedNoahBody } from './noah-agent-api.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { OWNER_SCOPE_HEADER, ownerScopeFor } from './owner-intent.ts';
export type PushConfig = {
  publicKey: string;
  privateKey: JsonWebKey;
  subject: string;
};
type Device = {
  deleted?: boolean;
  slot: string;
  state: 'enabled' | 'disabled';
  since: number;
};
type Notice = {
  source: string;
  devices: Record<string, 'sent' | 'unknown' | 'gone' | 'sending'>;
  done: boolean;
};
const b64 = (a: Uint8Array) =>
  btoa(String.fromCharCode(...a))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const enc = (s: string) => new TextEncoder().encode(s);
export function pushEndpoint(value: unknown): string {
  if (typeof value !== 'string' || value.length > 1800)
    throw new NoahAgentError('通知先を確認してください。');
  const u = new URL(value);
  if (
    u.protocol !== 'https:' ||
    u.port ||
    u.username ||
    u.password ||
    u.hash ||
    !(
      (u.hostname === 'fcm.googleapis.com' &&
        u.pathname.startsWith('/fcm/send/')) ||
      (u.hostname === 'updates.push.services.mozilla.com' &&
        u.pathname.startsWith('/wpush/')) ||
      (u.hostname === 'web.push.apple.com' && u.pathname.startsWith('/'))
    )
  )
    throw new NoahAgentError('対応していない通知先です。');
  return u.href;
}
export function parsePushConfig(raw: string | undefined): PushConfig | null {
  try {
    const c = JSON.parse(raw ?? '');
    if (
      !/^[A-Za-z0-9_-]{87}$/.test(c.publicKey) ||
      c.privateKey?.kty !== 'EC' ||
      c.privateKey.crv !== 'P-256' ||
      !c.privateKey.d ||
      !/^mailto:[^\s@]+@[^\s@]+$/.test(c.subject)
    )
      return null;
    return c;
  } catch {
    return null;
  }
}
export async function pushAuthorization(
  config: PushConfig,
  endpoint: string,
  now = Date.now(),
) {
  const header = b64(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))),
    payload = b64(
      enc(
        JSON.stringify({
          aud: new URL(endpoint).origin,
          exp: Math.floor(now / 1000) + 3600,
          sub: config.subject,
        }),
      ),
    ),
    input = header + '.' + payload;
  const key = await crypto.subtle.importKey(
    'jwk',
    config.privateKey,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    enc(input),
  );
  return `vapid t=${input}.${b64(new Uint8Array(signature))}, k=${config.publicKey}`;
}
export function createNoahPush(deps: {
  db: AutomationDb;
  secrets: NoahExternalAccountStore;
  authenticate: (r: Request) => Promise<string>;
  config: PushConfig | null;
  enabled: boolean;
  now?: () => number;
  fetcher?: typeof fetch;
}) {
  const now = deps.now ?? Date.now,
    devices = automationStore<Device>(deps.db, 'push', now),
    notices = automationStore<Notice>(deps.db, 'notice', now),
    fetcher = deps.fetcher ?? fetch;
  const enabled = deps.enabled && !!deps.config && deps.secrets.available;
  async function send(owner: string, source: string) {
    const list = (await devices.list(owner)).filter(
      (d) => d.noahAutomation.value.state === 'enabled',
    );
    if (!list.length) return;
    const id = await automationId('notice:' + owner + ':' + source);
    let row =
      (await notices.get(owner, id)) ??
      (await notices.create(
        owner,
        notices.record(
          id,
          { source, devices: {}, done: false },
          '通知の送信記録',
        ),
        1000,
      ));
    if (!row || row.noahAutomation.value.done) return;
    for (const d of list) {
      if (row.noahAutomation.value.devices[d.id]) continue;
      // Claim before delivery. An ambiguous network response is never automatically replayed.
      row = await notices.save(owner, row, {
        ...row.noahAutomation.value,
        devices: { ...row.noahAutomation.value.devices, [d.id]: 'sending' },
      });
      let result: 'sent' | 'unknown' | 'gone' = 'unknown';
      try {
        const latest = await devices.get(owner, d.id);
        if (latest?.noahAutomation.value.state !== 'enabled') result = 'gone';
        else {
          const secret = await deps.secrets.load(
            owner,
            d.noahAutomation.value.slot,
          );
          if (secret.account?.state !== 'ready' || !secret.account.credential)
            result = 'gone';
          else {
            const endpoint = pushEndpoint(secret.account.credential),
              r = await fetcher(endpoint, {
                method: 'POST',
                headers: {
                  Authorization: await pushAuthorization(
                    deps.config!,
                    endpoint,
                    now(),
                  ),
                  TTL: '300',
                  Urgency: 'normal',
                },
                redirect: 'error',
                signal: AbortSignal.timeout(10000),
              });
            result = r.ok
              ? 'sent'
              : [404, 410].includes(r.status)
                ? 'gone'
                : 'unknown';
            if (result === 'gone')
              await devices.save(owner, latest, {
                ...latest.noahAutomation.value,
                state: 'disabled',
                deleted: true,
              });
          }
        }
      } catch {
        /* No provider errors or credentials are exposed. */
      }
      row = await notices.save(owner, row, {
        ...row.noahAutomation.value,
        devices: { ...row.noahAutomation.value.devices, [d.id]: result },
      });
    }
    await notices.save(owner, row, { ...row.noahAutomation.value, done: true });
  }
  return {
    devices,
    notices,
    async tick() {
      if (!enabled) return { processed: 0 };
      // Scan durable terminal work records. A crash between completion and this scan does not lose an event.
      const candidates = await deps.db
        .prepare(
          "SELECT w.user_id,w.id,CASE WHEN json_extract(w.payload,'$.noahAutomation.kind')='schedule' THEN w.id || ':' || w.revision ELSE w.id END AS source FROM work_jobs w WHERE w.updated_at>=? AND (json_extract(w.payload,'$.noahRemote.state') IN ('returned','failed','cancelled','unknown') OR (json_extract(w.payload,'$.noahAutomation.kind')='schedule' AND json_extract(w.payload,'$.noahAutomation.value.state')='attention')) AND EXISTS(SELECT 1 FROM work_jobs d WHERE d.user_id=w.user_id AND json_extract(d.payload,'$.noahAutomation.kind')='push' AND json_extract(d.payload,'$.noahAutomation.value.state')='enabled' AND strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(d.payload,'$.noahAutomation.value.since')/1000.0,'unixepoch')<=w.updated_at) AND NOT EXISTS(SELECT 1 FROM work_jobs n WHERE n.user_id=w.user_id AND json_extract(n.payload,'$.noahAutomation.kind')='notice' AND json_extract(n.payload,'$.noahAutomation.value.source')=(CASE WHEN json_extract(w.payload,'$.noahAutomation.kind')='schedule' THEN w.id || ':' || w.revision ELSE w.id END) AND json_extract(n.payload,'$.noahAutomation.value.done')=1) ORDER BY w.updated_at ASC,w.id LIMIT 30",
        )
        .bind(new Date(now() - 7 * 86400000).toISOString())
        .all<{ user_id: string; id: string; source: string }>();
      let processed = 0;
      for (const c of candidates.results)
        try {
          await send(c.user_id, c.source);
          processed++;
        } catch {
          /* The next tick can claim undelivered devices; sending devices are not replayed. */
        }
      await deps.db
        .prepare(
          "DELETE FROM work_jobs WHERE json_extract(payload,'$.noahAutomation.kind')='notice' AND updated_at<?",
        )
        .bind(new Date(now() - 8 * 86400000).toISOString())
        .run();
      return { processed };
    },
    async handle(request: Request) {
      const json = (v: unknown, status = 200) =>
        Response.json(v, {
          status,
          headers: {
            'Cache-Control': 'private, no-store',
            Vary: 'Cookie, Authorization',
          },
        });
      try {
        const owner = await deps.authenticate(request),
          ownerScope = await ownerScopeFor(owner);
        if (request.method === 'GET')
          return json({
            ownerScope,
            enabled,
            publicKey: enabled ? deps.config!.publicKey : null,
            devices: (await devices.list(owner)).map((r) => ({
              id: r.id,
              revision: r.revision,
              state: r.noahAutomation.value.state,
            })),
          });
        if (request.method !== 'POST')
          return json({ error: '対応しない操作です。' }, 405);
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
          new TextDecoder().decode(await boundedNoahBody(request, 2400)),
        );
        if (
          !b ||
          Object.keys(b).some(
            (k) => !['action', 'endpoint', 'revision'].includes(k),
          ) ||
          !['subscribe', 'unsubscribe', 'check'].includes(b.action)
        )
          throw new NoahAgentError('通知の設定を確認してください。');
        const endpoint = pushEndpoint(b.endpoint),
          id = await automationId('push:' + owner + ':' + endpoint),
          slot = 'push-' + id;
        const old = await devices.get(owner, id);
        if (b.action === 'check')
          return json({
            ownerScope,
            active: old?.noahAutomation.value.state === 'enabled',
            revision: old?.revision ?? 0,
          });
        if (
          !Number.isSafeInteger(b.revision) ||
          b.revision !== (old?.revision ?? 0)
        )
          throw new NoahAgentError(
            '通知の設定が変わりました。読み直してください。',
            409,
          );
        if (b.action === 'unsubscribe') {
          if (old)
            await devices.save(owner, old, {
              ...old.noahAutomation.value,
              state: 'disabled',
              deleted: true,
            });
          const secret = await deps.secrets.load(owner, slot);
          if (secret.account)
            await deps.secrets.save(owner, slot, secret, {
              version: 1,
              job: id,
              state: 'failed',
              updatedAt: now(),
            });
          return json({ ownerScope, disabled: true });
        }
        if (!enabled)
          throw new NoahAgentError('画面外通知の接続を準備しています。', 503);
        const list = await devices.list(owner);
        if (
          !old &&
          list.filter((d) => d.noahAutomation.value.state === 'enabled')
            .length >= 5
        )
          throw new NoahAgentError('通知先は5台までです。', 409);
        if (
          !(await createNoahBrowserQuota(deps.db, now).take(
            owner,
            'connections',
          ))
        )
          throw new NoahAgentError(NOAH_BROWSER_QUOTA_MESSAGE, 429);
        const secret = await deps.secrets.load(owner, slot);
        await deps.secrets.save(owner, slot, secret, {
          version: 1,
          job: id,
          state: 'ready',
          credential: endpoint,
          updatedAt: now(),
        });
        const value: Device = { slot, state: 'enabled', since: now() };
        let saved;
        if (old) {
          const next = {
            ...old,
            revision: old.revision + 1,
            updatedAt: new Date(now()).toISOString(),
            noahAutomation: { ...old.noahAutomation, value },
          };
          const updated = await deps.db
            .prepare(
              "UPDATE work_jobs SET payload=?,revision=?,updated_at=? WHERE id=? AND user_id=? AND revision=? AND (json_extract(payload,'$.noahAutomation.value.state')='enabled' OR (SELECT COUNT(*) FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.noahAutomation.kind')='push' AND json_extract(payload,'$.noahAutomation.value.state')='enabled')<5)",
            )
            .bind(
              JSON.stringify(next),
              next.revision,
              next.updatedAt,
              old.id,
              owner,
              old.revision,
              owner,
            )
            .run();
          if (updated.meta.changes !== 1)
            throw new NoahAgentError(
              '通知先は5台までです。設定を読み直してください。',
              409,
            );
          saved = next;
        } else
          saved = await devices.create(
            owner,
            devices.record(id, value, '画面外通知'),
            5,
          );
        if (!saved) throw new NoahAgentError('通知先を保存できません。', 409);
        return json({ ownerScope, id: saved.id });
      } catch (e) {
        return json(
          {
            error:
              e instanceof NoahAgentError
                ? e.message
                : '通知の設定を確認できません。',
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
    },
  };
}
