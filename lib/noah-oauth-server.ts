import { env } from 'cloudflare:workers';
import { database, requestUser } from './fund-store';
import { profileKeys } from './noah-profile-store';
import { createNoahExternalAccountStore } from './noah-external-account-store';
import { createNoahOAuth, parseOAuthProviders } from './noah-oauth';
export function noahOAuthService() {
  const c = env as unknown as {
    BUCKET?: R2Bucket;
    NOAH_PROFILE_KEYS?: string;
    NOAH_OAUTH_PROVIDERS?: string;
  };
  return createNoahOAuth({
    db: database(),
    store: createNoahExternalAccountStore(
      c.BUCKET,
      profileKeys(c.NOAH_PROFILE_KEYS),
    ),
    providers: parseOAuthProviders(c.NOAH_OAUTH_PROVIDERS),
    authenticate: requestUser,
  });
}
