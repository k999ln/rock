import { noahOAuthService } from '@/lib/noah-oauth-server';
export async function GET(
  r: Request,
  context: { params: Promise<{ provider: string }> },
) {
  return noahOAuthService().callback(r, (await context.params).provider);
}
