import { NoahOAuthRequired } from './noah-oauth-error.ts';
import type { AutomationDb } from './noah-automation-store.ts';
import {
  createNoahBrowserQuota,
  NOAH_BROWSER_QUOTA_MESSAGE,
} from './noah-browser-quota.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { boundedNoahBody } from './noah-agent-api.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from './owner-intent.ts';
import { workspaceDigest } from './noah-workspace.ts';
import type {
  ExternalAccountSlot,
  NoahExternalAccountStore,
  OAuthCredentials,
} from './noah-external-account-store.ts';
export type OAuthProvider = {
  id: string;
  name: string;
  authorizationUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret?: string;
  scopes: string[];
  resources: string[];
  redirectUri: string;
  /** Verified authorization-server issuer; require RFC 9207 on its callback. */
  issuer?: string;
  /** RFC 8707 audience, independently of the exact Bearer destination allowlist. */
  resource?: string;
};
const publicHttps = (s: string) => {
  const u = new URL(s);
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.hash ||
    u.port ||
    !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(u.hostname) ||
    /\.(local|localhost|internal|test)$/.test(u.hostname) ||
    /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)
  )
    throw Error('url');
  return u.href;
};
export function parseOAuthProviders(raw: string | undefined): OAuthProvider[] {
  try {
    const list = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list) || list.length > 12) throw Error();
    const ids = new Set(),
      resources = new Set();
    return list.map((p: OAuthProvider) => {
      if (
        !p ||
        Object.keys(p).some(
          (k) =>
            ![
              'id',
              'name',
              'authorizationUrl',
              'tokenUrl',
              'clientId',
              'clientSecret',
              'scopes',
              'resources',
              'redirectUri',
              'issuer',
              'resource',
            ].includes(k),
        ) ||
        !/^[a-z][a-z0-9_-]{0,39}$/.test(p.id) ||
        ids.has(p.id) ||
        typeof p.name !== 'string' ||
        p.name.length > 100 ||
        typeof p.clientId !== 'string' ||
        !p.clientId ||
        p.clientId.length > 500 ||
        (p.clientSecret !== undefined &&
          (typeof p.clientSecret !== 'string' ||
            p.clientSecret.length > 2000)) ||
        !Array.isArray(p.scopes) ||
        p.scopes.length > 30 ||
        p.scopes.some(
          (s) =>
            typeof s !== 'string' ||
            !/^[\x21\x23-\x5b\x5d-\x7e]{1,200}$/.test(s),
        ) ||
        !Array.isArray(p.resources) ||
        !p.resources.length ||
        p.resources.length > 10
      )
        throw Error();
      ids.add(p.id);
      publicHttps(p.authorizationUrl);
      publicHttps(p.tokenUrl);
      if (p.issuer !== undefined) {
        publicHttps(p.issuer);
        if (
          new URL(p.authorizationUrl).origin !== p.issuer ||
          new URL(p.tokenUrl).origin !== p.issuer
        )
          throw Error();
      }
      if (
        p.resource !== undefined &&
        (publicHttps(p.resource) !== p.resource ||
          !p.resources.includes(p.resource))
      )
        throw Error();
      if (p.redirectUri !== `https://avoado.si/api/noah/oauth/callback/${p.id}`)
        throw Error();
      p.resources.forEach((r) => {
        if (publicHttps(r) !== r || resources.has(r)) throw Error();
        resources.add(r);
      });
      return p;
    });
  } catch {
    return [];
  }
}
const random = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const reauth = () => new NoahOAuthRequired();
/** Stream without buffering an unbounded MCP event stream; keep a token-sized boundary. */
export function redactOAuthResponse(response: Response, secrets: string[]) {
  const values = secrets.filter(Boolean),
    keep = Math.max(1, ...values.map((v) => v.length)) - 1;
  const decoder = new TextDecoder(),
    encoder = new TextEncoder();
  let pending = '';
  const redact = (s: string) =>
    values.reduce((out, key) => out.split(key).join('[redacted]'), s);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  for (const [key, value] of headers) headers.set(key, redact(value));
  if (!response.body)
    return new Response(null, { status: response.status, headers });
  const stream = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        pending = redact(pending + decoder.decode(chunk, { stream: true }));
        const end = Math.max(
          0,
          pending.length - keep,
          pending.lastIndexOf('\n') + 1,
        );
        if (end) {
          controller.enqueue(encoder.encode(pending.slice(0, end)));
          pending = pending.slice(end);
        }
      },
      flush(controller) {
        controller.enqueue(encoder.encode(redact(pending + decoder.decode())));
      },
    }),
  );
  return new Response(stream, { status: response.status, headers });
}
export function createNoahOAuth(deps: {
  store: NoahExternalAccountStore;
  db: AutomationDb;
  providers: OAuthProvider[];
  authenticate: (r: Request) => Promise<string>;
  fetcher?: typeof fetch;
  now?: () => number;
}) {
  const now = deps.now ?? Date.now,
    fetcher = deps.fetcher ?? fetch,
    slot = (p: OAuthProvider) => 'oauth-' + p.id;
  const digest = (p: OAuthProvider) => workspaceDigest(JSON.stringify(p));
  async function clear(
    owner: string,
    p: OAuthProvider,
    old: ExternalAccountSlot,
  ) {
    return deps.store.save(owner, slot(p), old, {
      version: 1,
      job: crypto.randomUUID(),
      state: 'failed',
      configurationDigest: await digest(p),
      updatedAt: now(),
      oauth: { phase: 'reauth', expiresAt: 0, scopes: [] },
    });
  }
  async function exchange(
    owner: string,
    p: OAuthProvider,
    old: ExternalAccountSlot,
    params: URLSearchParams,
    refresh: boolean,
  ) {
    if (p.clientSecret) params.set('client_secret', p.clientSecret);
    params.set('client_id', p.clientId);
    if (p.resource) params.set('resource', p.resource);
    try {
      const r = await fetcher(p.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: params,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      const body = JSON.parse(
        new TextDecoder().decode(
          await boundedNoahBody(
            new Request('https://oauth-response.invalid', {
              method: 'POST',
              body: r.body,
              duplex: 'half',
            } as RequestInit),
            16384,
          ),
        ),
      );
      if (
        !r.ok ||
        typeof body.access_token !== 'string' ||
        !body.access_token ||
        body.access_token.length > 2048 ||
        Array.from(body.access_token as string).some(
          (c) => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127,
        ) ||
        String(body.token_type).toLowerCase() !== 'bearer' ||
        !Number.isSafeInteger(body.expires_in) ||
        body.expires_in < 60 ||
        body.expires_in > 365 * 86400 ||
        (body.refresh_token !== undefined &&
          (typeof body.refresh_token !== 'string' ||
            !body.refresh_token ||
            body.refresh_token.length > 2048 ||
            Array.from(body.refresh_token as string).some(
              (c) => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127,
            )))
      )
        throw reauth();
      const scopes =
        body.scope === undefined
          ? (old.account?.oauth?.scopes ?? p.scopes)
          : typeof body.scope === 'string'
            ? body.scope.split(' ').filter(Boolean)
            : [];
      if (
        scopes.some((s: string) => !p.scopes.includes(s)) ||
        p.scopes.some((s) => !scopes.includes(s))
      )
        throw reauth();
      const oauth: OAuthCredentials = {
        phase: 'ready',
        expiresAt: now() + body.expires_in * 1000,
        refreshToken:
          body.refresh_token ??
          (refresh ? old.account?.oauth?.refreshToken : undefined),
        scopes,
      };
      return await deps.store.save(owner, slot(p), old, {
        version: 1,
        job: old.account!.job,
        state: 'ready',
        credential: body.access_token,
        configurationDigest: await digest(p),
        oauth,
        updatedAt: now(),
      });
    } catch (e) {
      try {
        await clear(owner, p, old);
      } catch {
        /* A concurrent disconnect or reconnect wins. */
      }
      if (e instanceof NoahAgentError && e.status === 409) throw e;
      throw reauth();
    }
  }
  async function access(owner: string, p: OAuthProvider) {
    const old = await deps.store.load(owner, slot(p)),
      a = old.account;
    if (
      !a ||
      a.configurationDigest !== (await digest(p)) ||
      a.oauth?.phase !== 'ready' ||
      a.state !== 'ready' ||
      !a.credential
    )
      throw reauth();
    if (a.oauth.expiresAt > now() + 60000) return old;
    if (!a.oauth.refreshToken) {
      await clear(owner, p, old);
      throw reauth();
    }
    const reserved = await deps.store.save(owner, slot(p), old, {
      ...a,
      state: 'registered',
      oauth: { ...a.oauth, phase: 'refreshing' },
      updatedAt: now(),
    });
    return exchange(
      owner,
      p,
      reserved,
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: a.oauth.refreshToken,
      }),
      true,
    );
  }
  const json = (v: unknown, status = 200) =>
    Response.json(v, {
      status,
      headers: {
        'Cache-Control': 'private, no-store',
        'Referrer-Policy': 'no-referrer',
        Vary: 'Cookie, Authorization',
      },
    });
  return {
    access,
    ownerFetch(owner: string, url: string): typeof fetch | null {
      const p = deps.providers.find((p) => p.resources.includes(url));
      if (!p) return null;
      return async (input, init) => {
        const requested =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : input.url;
        if (requested !== url)
          throw new NoahAgentError('認証情報の送信先が変わりました。', 403);
        const current = await access(owner, p),
          headers = new Headers(
            input instanceof Request ? input.headers : undefined,
          );
        new Headers(init?.headers).forEach((v, k) => headers.set(k, v));
        headers.set('Authorization', 'Bearer ' + current.account!.credential);
        const r = await fetcher(input, { ...init, headers, redirect: 'error' });
        if (r.status === 401) {
          try {
            await clear(owner, p, current);
          } catch {
            /* Keep a newer connection. */
          }
          throw reauth();
        }
        return redactOAuthResponse(r, [
          current.account!.credential!,
          current.account!.oauth?.refreshToken ?? '',
        ]);
      };
    },
    async callback(request: Request, provider: string) {
      try {
        const p = deps.providers.find((p) => p.id === provider);
        if (!p) throw reauth();
        const owner = await deps.authenticate(request),
          u = new URL(request.url),
          old = await deps.store.load(owner, slot(p)),
          a = old.account;
        if (
          !a ||
          a.configurationDigest !== (await digest(p)) ||
          a.oauth?.phase !== 'pending' ||
          a.oauth.expiresAt < now() ||
          !a.oauth.state ||
          u.searchParams.getAll('state').length !== 1 ||
          u.searchParams.get('state') !== a.oauth.state
        )
          throw reauth();
        if (
          p.issuer &&
          (u.searchParams.getAll('iss').length !== 1 ||
            u.searchParams.get('iss') !== p.issuer)
        )
          throw reauth();
        if (u.searchParams.has('error')) {
          await clear(owner, p, old);
          throw reauth();
        }
        const code = u.searchParams.get('code');
        if (
          !code ||
          code.length > 4096 ||
          u.searchParams.getAll('code').length !== 1
        )
          throw reauth();
        const reserved = await deps.store.save(owner, slot(p), old, {
          ...a,
          oauth: { ...a.oauth, phase: 'exchanging', state: undefined },
          updatedAt: now(),
        });
        await exchange(
          owner,
          p,
          reserved,
          new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: p.redirectUri,
            code_verifier: a.oauth.verifier!,
          }),
          false,
        );
        return new Response(null, {
          status: 303,
          headers: {
            Location: '/noah/preferences?oauth=connected',
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
          },
        });
      } catch {
        return new Response(null, {
          status: 303,
          headers: {
            Location: '/noah/preferences?oauth=reauth',
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
          },
        });
      }
    },
    async handle(request: Request) {
      try {
        const owner = await deps.authenticate(request),
          ownerScope = await ownerScopeFor(owner);
        if (request.method === 'GET')
          return json({
            ownerScope,
            available: deps.store.available,
            providers: await Promise.all(
              deps.providers.map(async (p) => {
                const a = deps.store.available
                  ? (await deps.store.load(owner, slot(p))).account
                  : null;
                const valid = a?.configurationDigest === (await digest(p));
                return {
                  id: p.id,
                  name: p.name,
                  scopes: p.scopes,
                  host: new URL(p.authorizationUrl).hostname,
                  state:
                    valid && a?.oauth?.phase === 'ready'
                      ? 'connected'
                      : valid &&
                          a?.oauth?.phase === 'pending' &&
                          a.oauth.expiresAt > now()
                        ? 'pending'
                        : a
                          ? 'reauth'
                          : 'disconnected',
                  expiresAt:
                    valid && a?.oauth?.phase === 'ready'
                      ? a.oauth.expiresAt
                      : null,
                };
              }),
            ),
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
          new TextDecoder().decode(await boundedNoahBody(request, 2000)),
        );
        if (
          !b ||
          Object.keys(b).some((k) => !['action', 'provider'].includes(k))
        )
          throw reauth();
        const p = deps.providers.find((p) => p.id === b.provider);
        if (!p) throw reauth();
        const old = await deps.store.load(owner, slot(p));
        if (b.action === 'disconnect') {
          await clear(owner, p, old);
          return json({ ownerScope, disconnected: true });
        }
        if (b.action !== 'connect') throw reauth();
        if (
          !(await createNoahBrowserQuota(deps.db, now).take(
            owner,
            'connections',
          ))
        )
          throw new NoahAgentError(NOAH_BROWSER_QUOTA_MESSAGE, 429);
        const state = random(),
          verifier = random(),
          challenge = btoa(
            String.fromCharCode(
              ...new Uint8Array(
                await crypto.subtle.digest(
                  'SHA-256',
                  new TextEncoder().encode(verifier),
                ),
              ),
            ),
          )
            .replaceAll('+', '-')
            .replaceAll('/', '_')
            .replaceAll('=', '');
        await deps.store.save(owner, slot(p), old, {
          version: 1,
          job: crypto.randomUUID(),
          state: 'registering',
          configurationDigest: await digest(p),
          updatedAt: now(),
          oauth: {
            phase: 'pending',
            state,
            verifier,
            expiresAt: now() + 600000,
            scopes: p.scopes,
          },
        });
        const u = new URL(p.authorizationUrl);
        u.searchParams.set('response_type', 'code');
        if (p.resource) u.searchParams.set('resource', p.resource);
        u.searchParams.set('client_id', p.clientId);
        u.searchParams.set('redirect_uri', p.redirectUri);
        u.searchParams.set('scope', p.scopes.join(' '));
        u.searchParams.set('state', state);
        u.searchParams.set('code_challenge', challenge);
        u.searchParams.set('code_challenge_method', 'S256');
        return json({ ownerScope, authorizationUrl: u.href });
      } catch (e) {
        return json(
          {
            error:
              e instanceof NoahAgentError
                ? e.message
                : '接続を確認できません。',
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
