import { database, requestUser } from '@/lib/fund-store';
import { createNoahWorkspaceApi } from '@/lib/noah-workspace-api';
const handle = (request: Request) =>
  createNoahWorkspaceApi({ db: database(), authenticate: requestUser })(
    request,
  );
export const GET = handle;
export const POST = handle;
