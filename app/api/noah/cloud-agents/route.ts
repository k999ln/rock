import { noahCloudApi } from '@/lib/noah-cloud-server';
export const GET=(request:Request)=>noahCloudApi()(request);
export const POST=(request:Request)=>noahCloudApi()(request);
