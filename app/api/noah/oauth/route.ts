import { noahOAuthService } from '@/lib/noah-oauth-server';
export const GET = (r: Request) => noahOAuthService().handle(r);
export const POST = GET;
