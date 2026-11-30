import { noahProfileApi } from '@/lib/noah-profile-server';
export const GET = (request: Request) => noahProfileApi().companion(request);
export const POST = (request: Request) => noahProfileApi().companion(request);
