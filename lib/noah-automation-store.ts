import { ownerRevisionJsonStore } from './owner-revision-json-store.ts';
import { NoahAgentError } from './noah-agent-upload.ts';
import { workspaceDigest } from './noah-workspace.ts';
export type AutomationDb = Pick<D1Database, 'prepare'>;
export type AutomationKind = 'schedule' | 'push' | 'notice' | 'environment';
export type AutomationRecord<T> = {
  id: string;
  revision: number;
  updatedAt: string;
  createdAt: string;
  templateId: 'noah-automation';
  title: string;
  status: 'active';
  plan: { schemaVersion: 1; objective: string; approvalGates: [] };
  steps: [];
  events: [];
  noahAutomation: {
    schema: 'noah-automation/1';
    kind: AutomationKind;
    value: T;
  };
};
export async function automationId(key: string) {
  const h = await workspaceDigest(key);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
export function automationStore<T>(
  db: AutomationDb,
  kind: AutomationKind,
  now = Date.now,
) {
  const store = ownerRevisionJsonStore<AutomationRecord<T>>(db, 'work_jobs');
  async function get(owner: string, id: string) {
    const row = await store.get(owner, id);
    return row?.templateId === 'noah-automation' &&
      row.noahAutomation?.schema === 'noah-automation/1' &&
      row.noahAutomation.kind === kind
      ? row
      : null;
  }
  function record(id: string, value: T, title: string): AutomationRecord<T> {
    const at = new Date(now()).toISOString();
    return {
      id,
      revision: 1,
      createdAt: at,
      updatedAt: at,
      templateId: 'noah-automation',
      title,
      status: 'active',
      plan: { schemaVersion: 1, objective: '', approvalGates: [] },
      steps: [],
      events: [],
      noahAutomation: { schema: 'noah-automation/1', kind, value },
    };
  }
  return {
    get,
    record,
    async list(owner: string) {
      const rows = await db
        .prepare(
          "SELECT payload FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.noahAutomation.kind')=? AND COALESCE(json_extract(payload,'$.noahAutomation.value.deleted'),0)=0 ORDER BY updated_at DESC,id DESC LIMIT 100",
        )
        .bind(owner, kind)
        .all<{ payload: string }>();
      return rows.results.map(
        (r) => JSON.parse(r.payload) as AutomationRecord<T>,
      );
    },
    async create(owner: string, row: AutomationRecord<T>, cap: number) {
      await db
        .prepare(
          "INSERT INTO work_jobs(id,user_id,payload,revision,updated_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM work_jobs WHERE user_id=? AND json_extract(payload,'$.noahAutomation.kind')=? AND COALESCE(json_extract(payload,'$.noahAutomation.value.deleted'),0)=0)<? ON CONFLICT(id) DO NOTHING",
        )
        .bind(
          row.id,
          owner,
          JSON.stringify(row),
          row.revision,
          row.updatedAt,
          owner,
          kind,
          cap,
        )
        .run();
      return get(owner, row.id);
    },
    async save(owner: string, row: AutomationRecord<T>, value: T) {
      const next = {
        ...row,
        revision: row.revision + 1,
        updatedAt: new Date(now()).toISOString(),
        noahAutomation: { ...row.noahAutomation, value },
      };
      if (!(await store.update(owner, next, row.revision)))
        throw new NoahAgentError(
          '別の画面で更新されています。読み直してください。',
          409,
        );
      return next;
    },
    async remove(owner: string, row: AutomationRecord<T>) {
      const r = await db
        .prepare(
          'DELETE FROM work_jobs WHERE id=? AND user_id=? AND revision=?',
        )
        .bind(row.id, owner, row.revision)
        .run();
      if (r.meta.changes !== 1)
        throw new NoahAgentError('更新されています。読み直してください。', 409);
    },
  };
}
