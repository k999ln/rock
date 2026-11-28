import { noahScheduleService } from '@/lib/noah-cloud-server';
export const GET = (request: Request) => noahScheduleService().handle(request);
export const POST = (request: Request) => noahScheduleService().handle(request);
