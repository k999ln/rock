import { env } from 'cloudflare:workers';
import { noahRevenueConfig } from '@/lib/noah-revenue-operation';
import { database, requestUser } from '@/lib/fund-store';
import { createNoahRewardsApi } from '@/lib/noah-rewards-api';

const handle = createNoahRewardsApi({
  authenticate: requestUser, database,
  revenueConfig: () => noahRevenueConfig(env as unknown as Record<string, string | undefined>),
});
export const GET = handle;
export const POST = handle;
