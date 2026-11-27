import {
  createNoahBrowserQuota,
  NOAH_BROWSER_QUOTA_MESSAGE,
} from './noah-browser-quota.ts';
import { ownerScopeFor, OWNER_SCOPE_HEADER } from './owner-intent.ts';
import { boundedNoahBody } from './noah-agent-api.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { ownerRevisionJsonStore } from './owner-revision-json-store.ts';
import {
  WORKSPACE_LIMITS,
  WorkspaceError,
  emptyWorkspace,
  parseWorkspaceContent,
  validateWorkspaceFiles,
  workspaceBytes,
  workspaceChecks,
  workspaceContextHash,
  workspaceDigest,
  workspacePrompt,
  workspaceUuid,
  type NoahWorkspace,
  type WorkspaceReview,
} from './noah-workspace.ts';
type Db = Pick<D1Database, 'prepare'>;
type Stored = NoahWorkspace & {
  templateId: 'noah-workspace';
  deleted?: boolean;
  title: string;
  status: 'active';
  createdAt: string;
  plan: { schemaVersion: 1; objective: string; approvalGates: [] };
  steps: [];
  events: [];
  noahWorkspace: { schema: 'noah-workspace/1' };
  lastCommand: { id: string; digest: string };
};
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie, Authorization',
      'X-Content-Type-Options': 'nosniff',
    },
  });
const publicValue = (w: Stored): NoahWorkspace => ({
  id: w.id,
  revision: w.revision,
  content: w.content,
  reviews: w.reviews,
  updatedAt: w.updatedAt,
});
function fail(message: string, status = 400): never {
  throw new WorkspaceError(message, status);
}
async function sourceResult(
  db: Db,
  owner: string,
  id: string,
  revision: number,
) {
  const row = await db
    .prepare('SELECT payload,revision FROM work_jobs WHERE user_id=? AND id=?')
    .bind(owner, id)
    .first<{ payload: string; revision: number }>();
  if (!row) fail('本人の成果が見つかりません。', 404);
  if (row.revision !== revision)
    fail('成果が更新されています。読み直してください。', 409);
  const job = JSON.parse(row.payload);
  let text: unknown, files: unknown;
  if (
    job.noahExecution?.state === 'returned' &&
    job.noahExecution.result?.exitCode === 0
  ) {
    text = job.noahExecution.result.text;
    files = job.noahExecution.result.files;
  } else if (
    job.noahRemote?.state === 'returned' &&
    job.noahRemote.result &&
    job.noahRemote.cloud
  ) {
    if (job.noahRemote.result.truncated)
      fail(
        '成果本文が省略されています。元の完全な成果ファイルを確認してください。',
        409,
      );
    text = job.noahRemote.result.text;
    files = job.noahRemote.cloud.files ?? [];
  } else fail('正常に受け取った成果を選んでください。', 409);
  if (typeof text !== 'string' || workspaceBytes(text) > 65536)
    fail('検品できる本文は64KBまでです。');
  return { text: text as string, files: await validateWorkspaceFiles(files) };
}
export function createNoahWorkspaceApi(deps: {
  db: Db;
  authenticate: (request: Request) => Promise<string>;
  now?: () => number;
}) {
  const quota = createNoahBrowserQuota(deps.db, deps.now);
  const store = ownerRevisionJsonStore<Stored>(deps.db, 'work_jobs'),
    now = () => new Date((deps.now ?? Date.now)()).toISOString();
  async function get(owner: string, id: string) {
    const w = await store.get(owner, id);
    if (
      !w ||
      w.deleted ||
      w.templateId !== 'noah-workspace' ||
      w.noahWorkspace?.schema !== 'noah-workspace/1'
    )
      fail('仕事の資料が見つかりません。', 404);
    return w;
  }
  return async (request: Request) => {
    try {
      if (!['GET', 'POST'].includes(request.method))
        return json({ error: '対応しない操作です。' }, 405);
      const owner = await deps.authenticate(request),
        ownerScope = await ownerScopeFor(owner),
        url = new URL(request.url);
      if (
        (request.method === 'POST' ||
          request.headers.has(OWNER_SCOPE_HEADER)) &&
        request.headers.get(OWNER_SCOPE_HEADER) !== ownerScope
      )
        return json(
          {
            error: 'アカウントが変わりました。読み直してください。',
            ownerChanged: true,
          },
          409,
        );
      if (request.method === 'GET') {
        const id = url.searchParams.get('id');
        if (id) {
          if (!workspaceUuid(id)) fail('仕事を選び直してください。');
          return json({
            ownerScope,
            workspace: publicValue(await get(owner, id)),
          });
        }
        const rows = await deps.db
          .prepare(`SELECT id,revision,updated_at AS updatedAt,json_extract(payload,'$.title') AS title,
          (SELECT COUNT(*) FROM json_each(json_extract(payload,'$.reviews')) r WHERE json_extract(r.value,'$.state')!='owner_accepted') AS pending
          FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.templateId')='noah-workspace'
          AND COALESCE(json_extract(payload,'$.deleted'),0)=0 ORDER BY updated_at DESC,id DESC LIMIT 20`)
          .bind(owner)
          .all();
        return json({ ownerScope, items: rows.results });
      }
      if (
        request.headers.get('origin') !== url.origin ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      )
        fail('同じNoahから操作してください。', 403);
      if (
        request.headers.get('content-type')?.split(';')[0].trim() !==
        'application/json'
      )
        fail('JSONで操作してください。', 415);
      const body = JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(
          await boundedNoahBody(request, WORKSPACE_LIMITS.bodyBytes),
        ),
      );
      if (
        !body ||
        Array.isArray(body) ||
        !workspaceUuid(body.id) ||
        !workspaceUuid(body.commandId) ||
        !Number.isSafeInteger(body.revision) ||
        body.revision < 0
      )
        fail('仕事と操作の版を確認してください。');
      const actions: Record<string, string[]> = {
        create: ['content'],
        save: ['content'],
        delete: [],
        prepare: ['request', 'names'],
        attach: ['sourceWorkId', 'sourceRevision', 'names', 'includeText'],
        review: ['reviewId', 'corrected', 'state', 'note', 'confirmed'],
        useReview: ['reviewId'],
      };
      if (
        !Object.hasOwn(actions, body.action) ||
        Object.keys(body).some(
          (k) =>
            ![
              'action',
              'id',
              'commandId',
              'revision',
              ...actions[body.action],
            ].includes(k),
        )
      )
        fail('操作の形式を確認してください。');
      const digest = await workspaceDigest(JSON.stringify(body));
      const existing = await store.get(owner, body.id);
      if (existing && existing.templateId !== 'noah-workspace')
        fail('このIDは使用済みです。', 409);
      if (existing && existing.lastCommand?.id === body.commandId) {
        if (existing.lastCommand.digest !== digest)
          fail('同じ操作IDで内容を変更できません。', 409);
        return json(
          existing.deleted
            ? { ownerScope, deleted: true }
            : { ownerScope, workspace: publicValue(existing) },
        );
      }
      if (existing?.deleted)
        fail(
          'この仕事の資料は削除済みです。新しい仕事を作成してください。',
          410,
        );
      if (body.action === 'create') {
        if (existing || body.revision !== 0)
          fail('仕事がすでにあります。読み直してください。', 409);
        const content = await parseWorkspaceContent(body.content),
          time = now();
        const w: Stored = {
          id: body.id,
          revision: 1,
          content,
          reviews: [],
          updatedAt: time,
          createdAt: time,
          templateId: 'noah-workspace',
          title: content.title,
          status: 'active',
          plan: {
            schemaVersion: 1,
            objective: content.brief,
            approvalGates: [],
          },
          steps: [],
          events: [],
          noahWorkspace: { schema: 'noah-workspace/1' },
          lastCommand: { id: body.commandId, digest },
        };
        if (
          !(await quota.take(
            owner,
            'workMaterialBytes',
            workspaceBytes(JSON.stringify(w)),
          ))
        )
          fail(NOAH_BROWSER_QUOTA_MESSAGE, 429);
        await deps.db
          .prepare(
            "INSERT INTO work_jobs(id,user_id,payload,revision,updated_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.templateId')='noah-workspace' AND COALESCE(json_extract(payload,'$.deleted'),0)=0)<20 ON CONFLICT(id) DO NOTHING",
          )
          .bind(w.id, owner, JSON.stringify(w), w.revision, time, owner)
          .run();
        const saved = await store.get(owner, w.id);
        if (!saved || saved.lastCommand?.digest !== digest)
          fail('保存できません。仕事は20件までです。', 409);
        return json({ ownerScope, workspace: publicValue(saved) }, 201);
      }
      const w = await get(owner, body.id);
      if (w.revision !== body.revision)
        fail(
          '別の画面で更新されています。入力を保管してから読み直してください。',
          409,
        );
      if (body.action === 'delete') {
        const tombstone: Stored = {
          ...w,
          deleted: true,
          title: '削除済みの資料',
          content: emptyWorkspace(),
          reviews: [],
          plan: { schemaVersion: 1, objective: '', approvalGates: [] },
          revision: w.revision + 1,
          updatedAt: now(),
          lastCommand: { id: body.commandId, digest },
        };
        if (!(await store.update(owner, tombstone, w.revision)))
          fail('更新されています。読み直してください。', 409);
        return json({ ownerScope, deleted: true });
      }
      if (body.action === 'prepare') {
        if (
          typeof body.request !== 'string' ||
          !Array.isArray(body.names) ||
          !body.names.every((n: unknown) => typeof n === 'string')
        )
          fail('依頼と資料を確認してください。');
        return json({
          ownerScope,
          prompt: workspacePrompt(w.content, body.request, body.names),
          workspaceId: w.id,
          revision: w.revision,
          contextSha256: await workspaceContextHash(w.content),
        });
      }
      if (body.action === 'save') {
        const content = await parseWorkspaceContent(body.content);
        content.materials = content.materials.map((f) => {
          const previous = w.content.materials.find(
            (p) => p.name === f.name && p.sha256 === f.sha256,
          );
          return previous ?? f;
        });
        if (
          (await workspaceContextHash(content)) !==
          (await workspaceContextHash(w.content))
        )
          w.reviews = w.reviews.map((r) => ({ ...r, state: 'needs_review' }));
        w.content = content;
        w.title = content.title;
        w.plan.objective = content.brief;
      }
      if (body.action === 'attach') {
        if (
          !workspaceUuid(body.sourceWorkId) ||
          !Number.isSafeInteger(body.sourceRevision) ||
          !Array.isArray(body.names) ||
          body.names.length > 16 ||
          !body.names.every((n: unknown) => typeof n === 'string') ||
          new Set(body.names).size !== body.names.length ||
          typeof body.includeText !== 'boolean'
        )
          fail('成果とファイルを選んでください。');
        const result = await sourceResult(
          deps.db,
          owner,
          body.sourceWorkId,
          body.sourceRevision,
        );
        if (w.reviews.length >= WORKSPACE_LIMITS.reviews)
          fail('この仕事の検品記録は12件までです。別の仕事に分けてください。');
        const picked = body.names.map(
          (name: string) =>
            result.files.find((f) => f.name === name) ??
            fail('選んだファイルが成果にありません。'),
        );
        if (body.includeText) {
          const bytes = new TextEncoder().encode(result.text);
          let binary = '';
          for (const b of bytes) binary += String.fromCharCode(b);
          picked.push({
            name: `result-${body.sourceWorkId.slice(0, 8)}-${body.sourceRevision}.txt`,
            base64: btoa(binary),
            bytes: bytes.length,
            sha256: await workspaceDigest(bytes),
          });
        }
        const additions = picked.map((f: (typeof result.files)[number]) => ({
          ...f,
          origin: 'agent' as const,
          sourceWorkId: body.sourceWorkId,
          sourceRevision: body.sourceRevision,
        }));
        const materials = [...w.content.materials, ...additions];
        await validateWorkspaceFiles(materials);
        w.content = { ...w.content, materials };
        w.reviews = w.reviews.map((r) => ({ ...r, state: 'needs_review' }));
        w.reviews.push({
          id: body.commandId,
          sourceWorkId: body.sourceWorkId,
          sourceRevision: body.sourceRevision,
          original: result.text,
          corrected: result.text,
          files: result.files,
          contextSha256: await workspaceContextHash(w.content),
          state: 'needs_review',
          note: '',
          updatedAt: now(),
        });
      }
      if (body.action === 'useReview') {
        const review = w.reviews.find((r) => r.id === body.reviewId);
        if (
          !review ||
          review.state !== 'owner_accepted' ||
          review.contextSha256 !== (await workspaceContextHash(w.content))
        )
          fail(
            '保存済みの本人確認を選んでください。条件を変えた後は再確認が必要です。',
            409,
          );
        const bytes = new TextEncoder().encode(review.corrected);
        let binary = '';
        for (const b of bytes) binary += String.fromCharCode(b);
        const file = {
          name: `reviewed-${review.id.slice(0, 8)}-${w.revision}.txt`,
          base64: btoa(binary),
          bytes: bytes.length,
          sha256: await workspaceDigest(bytes),
          origin: 'owner' as const,
        };
        await validateWorkspaceFiles([...w.content.materials, file]);
        w.content = { ...w.content, materials: [...w.content.materials, file] };
        review.contextSha256 = await workspaceContextHash(w.content);
        w.reviews = w.reviews.map((r) =>
          r.id === review.id ? r : { ...r, state: 'needs_review' },
        );
      }
      if (body.action === 'review') {
        const review = w.reviews.find((r) => r.id === body.reviewId);
        if (
          !review ||
          typeof body.corrected !== 'string' ||
          workspaceBytes(body.corrected) > 65536 ||
          typeof body.note !== 'string' ||
          body.note.length > 2000 ||
          !['needs_review', 'changes_requested', 'owner_accepted'].includes(
            body.state,
          )
        )
          fail('検品内容を確認してください。');
        if (
          body.state === 'owner_accepted' &&
          (body.confirmed !== true ||
            workspaceChecks(w.content, {
              text: body.corrected,
              files: review.files,
            }).some((c) => !c.passed))
        )
          fail(
            '条件の不一致を修正し、事実と未確認事項を本人が確認してください。',
            409,
          );
        Object.assign(review, {
          corrected: body.corrected,
          state: body.state as WorkspaceReview['state'],
          note: body.note,
          contextSha256: await workspaceContextHash(w.content),
          updatedAt: now(),
        });
      }
      w.revision++;
      w.updatedAt = now();
      w.lastCommand = { id: body.commandId, digest };
      if (workspaceBytes(JSON.stringify(w)) > WORKSPACE_LIMITS.bodyBytes)
        fail('この仕事の保存量を超えます。別の仕事に分けてください。', 413);
      if (
        !(await quota.take(
          owner,
          'workMaterialBytes',
          workspaceBytes(JSON.stringify(w)),
        ))
      )
        fail(NOAH_BROWSER_QUOTA_MESSAGE, 429);
      if (!(await store.update(owner, w, body.revision)))
        fail('別の画面で更新されています。読み直してください。', 409);
      return json({ ownerScope, workspace: publicValue(w) });
    } catch (error) {
      if (error instanceof WorkspaceError || error instanceof NoahAgentError)
        return json({ error: error.message }, error.status);
      if (error instanceof SyntaxError || error instanceof TypeError)
        return json({ error: '入力の形式を確認してください。' }, 400);
      if (error instanceof Error && error.message === 'UNAUTHORIZED')
        return json({ error: 'サインインしてください。' }, 401);
      return json(
        {
          error: '仕事の資料を保存できません。入力を残して再試行してください。',
        },
        503,
      );
    }
  };
}
