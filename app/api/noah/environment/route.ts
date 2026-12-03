import { createNoahEnvironment } from '@/lib/noah-environment';
import { noahCloudDependencies } from '@/lib/noah-cloud-server';
export const GET = (r: Request) =>
  createNoahEnvironment(noahCloudDependencies())(r);
export const POST = GET;
