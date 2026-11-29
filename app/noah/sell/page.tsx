import { redirect } from 'next/navigation';
import type { NoahPageParams } from '@/lib/noah-page-routes';

export default async function Page({ searchParams }: { searchParams: Promise<NoahPageParams> }) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const item of typeof value === 'string' ? [value] : value ?? []) query.append(key, item);
  }
  query.set('step', 'publish');
  query.set('manage', 'sales');
  redirect('/noah/engineering?' + query + '#engineering-work');
}
