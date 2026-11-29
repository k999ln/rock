import { env } from 'cloudflare:workers';
import { automationWakeAuthorized } from '@/lib/noah-automation-auth';
import { noahPushService } from '@/lib/noah-push-server';
import { noahScheduleService } from '@/lib/noah-cloud-server';
export async function POST(request: Request) {
  const config = env as unknown as { NOAH_AUTOMATION_WAKE_KEY?: string };
  if (
    !(await automationWakeAuthorized(request, config.NOAH_AUTOMATION_WAKE_KEY))
  )
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  const schedules = await noahScheduleService().tick();
  const notifications = await noahPushService().tick();
  return Response.json(
    { schedules, notifications },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
