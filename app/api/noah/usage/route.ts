import { env } from 'cloudflare:workers';
import { database, requestUser } from '@/lib/fund-store';
import { NoahAgentError } from '@/lib/noah-agent-upload';
import { noahCloudUsageReport, noahUsageReport } from '@/lib/noah-usage';
import { noahCloudRuntime } from '@/lib/noah-cloud-api';
import { noahCloudDigest } from '@/lib/noah-cloud-contract';
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Authorization' };
  try {
    const owner = await requestUser(request), query = new URL(request.url).searchParams;
    const config = env as unknown as { NOAH_USAGE_ADMIN_USER_IDS?: string; NOAH_CLOUD_TRIGGER_USD?: string; NOAH_CLOUD_MODE?: string; NOAH_CLOUD_URL?: string; NOAH_CLOUD_KEY?: string };
    if (query.get('view') === 'profile-meter') {
      if (config.NOAH_CLOUD_MODE !== 'free' || !/^https:\/\/noah-free-cloud-agents\.[a-z0-9-]+\.workers\.dev$/.test(config.NOAH_CLOUD_URL ?? '')) {
        return Response.json({ meter: null }, { headers });
      }
      const runtime = noahCloudRuntime({ url: config.NOAH_CLOUD_URL, key: config.NOAH_CLOUD_KEY });
      const response = await runtime({ action: 'owner-usage', owner: await noahCloudDigest(owner) });
      if (!response.ok) {
        await response.body?.cancel();
        return Response.json({ meter: null }, { status: 503, headers });
      }
      const { used, limit } = await response.json() as { used: number; limit: number };
      const meter = Number.isSafeInteger(used) && used >= 0 && Number.isSafeInteger(limit) && limit > 0 ? { used, limit } : null;
      return Response.json({ meter }, { headers });
    }
    const db = database(), now = Date.now(), agent = query.get('agent') || undefined;
    const report = await noahUsageReport(db, owner, { scope: query.get('scope') || undefined, days: query.get('days') || undefined, agent },
      config.NOAH_USAGE_ADMIN_USER_IDS, now);
    if (report.scope === 'operator' && !agent) {
      try {
        report.cloud = await noahCloudUsageReport(db, config.NOAH_CLOUD_TRIGGER_USD, now);
      } catch (error) {
        report.cloudError = error instanceof NoahAgentError ? error.message : 'クラウドの従量記録を読み込めません。';
      }
    }
    return Response.json(report, { headers });
  } catch (e) {
    if (e instanceof NoahAgentError) return Response.json({ error: e.message }, { status: e.status, headers });
    if (e instanceof Error && e.message === 'UNAUTHORIZED') return Response.json({ error: 'サインインすると利用状況を確認できます。' }, { status: 401, headers });
    return Response.json({ error: '利用記録を読み込めません。再試行してください。' }, { status: 503, headers });
  }
}
