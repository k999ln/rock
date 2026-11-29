import SkyConnectedRuntime from '@/components/sky-connected-runtime';
import type { NoahPageParams } from '@/lib/noah-page-routes';

export const metadata = { title: '端末・実行先 — Noah', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<NoahPageParams> }) {
  const { agent } = await searchParams;
  return <SkyConnectedRuntime embedded initialAgent={typeof agent === 'string' ? agent : undefined} />;
}
