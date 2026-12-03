'use client';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import NoahPinHome from './noah-pin-home';
import NoahLoading from './noah-loading';
import NoahCompanionTutorial from './noah-companion-tutorial';
import type { ReactNode } from 'react';
import type { NoahSurfaceMode } from '@/lib/noah-surface';
const MarketDetail = dynamic(() => import('./sky-marketplace'), { ssr: false, loading: () => <NoahLoading variant="page" /> });
// Search and legacy timeline anchors use the same home, without replacing it.
export default function NoahHome({ mode = 'local', tools }: { mode?: NoahSurfaceMode; base?: string; tools?: ReactNode }) {
  const params = useSearchParams();
  const packageKey = params.get('package')?.slice(0, 256), model = packageKey ? null : params.get('model')?.slice(0, 200);
  if (packageKey || model) {
    const back = new URLSearchParams(params.toString());
    back.delete('package');
    back.delete('model');
    const returnHref = `/noah${back.size ? `?${back}` : ''}#timeline`;
    return <MarketDetail key={`${packageKey ?? ''}:${model ?? ''}`} initialPackageKey={packageKey ?? null}
      initialModel={model ?? null} detailsOnly returnHref={returnHref} />;
  }
  const query = (params.get('q') ?? params.get('collectionQuery') ?? '').slice(0, 200);
  const source = params.get('collectionSource') ?? '';
  function clearQuery() {
    const url = new URL(window.location.href);
    url.searchParams.delete('q'); url.searchParams.delete('collectionQuery');
    window.location.assign(url.pathname + url.search + '#noah-collection');
  }
  return <>
    {mode === 'public' && !query && !source && !tools && <NoahCompanionTutorial/>}
    <NoahPinHome key={source} searchQuery={query} initialSource={source} onClearQuery={clearQuery} showFirstJobs={mode === 'public' && !query}/>
    {tools}
  </>;
}
