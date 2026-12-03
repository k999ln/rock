import { env } from 'cloudflare:workers';
import { database, requestUser } from './fund-store';
import { profileKeys } from './noah-profile-store';
import { createNoahExternalAccountStore } from './noah-external-account-store';
import { createNoahPush, parsePushConfig } from './noah-push';
export function noahPushService() {
  const c = env as unknown as {
    BUCKET?: R2Bucket;
    NOAH_PROFILE_KEYS?: string;
    NOAH_PUSH_VAPID?: string;
    NOAH_AUTOMATION_ENABLED?: string;
    NOAH_AUTOMATION_WAKE_KEY?: string;
  };
  return createNoahPush({
    db: database(),
    authenticate: requestUser,
    secrets: createNoahExternalAccountStore(
      c.BUCKET,
      profileKeys(c.NOAH_PROFILE_KEYS),
    ),
    config: parsePushConfig(c.NOAH_PUSH_VAPID),
    enabled:
      c.NOAH_AUTOMATION_ENABLED === 'true' &&
      (c.NOAH_AUTOMATION_WAKE_KEY?.length ?? 0) >= 32,
  });
}
