import { noahPushService } from '@/lib/noah-push-server';
export const GET = (r: Request) => noahPushService().handle(r);
export const POST = GET;
