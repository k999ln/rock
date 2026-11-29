import { automationSignature } from '../../lib/noah-automation-auth';
export default {
  async scheduled(
    _event: ScheduledController,
    env: { NOAH_AUTOMATION_WAKE_KEY: string },
  ) {
    if (typeof env.NOAH_AUTOMATION_WAKE_KEY !== 'string' || env.NOAH_AUTOMATION_WAKE_KEY.length < 32)
      throw Error('Invalid Noah automation wake configuration');
    const time = String(Date.now());
    const response = await fetch('https://avoado.si/api/noah/automation/tick', {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'x-noah-time': time,
        'x-noah-signature': await automationSignature(
          env.NOAH_AUTOMATION_WAKE_KEY,
          time,
        ),
      },
      body: '{}',
      signal: AbortSignal.timeout(240000),
    });
    await response.body?.cancel();
    if (!response.ok) throw Error(`Noah wake HTTP ${response.status}`);
  },
};
