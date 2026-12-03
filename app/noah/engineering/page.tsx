import { NOAH_LOCALES } from '@/lib/noah-i18n';
import NoahEngineering from '@/components/noah-engineering';
import { noahEngineeringSelection } from '@/lib/noah-engineering';
import type { NoahPageParams } from '@/lib/noah-page-routes';

export const metadata = { title: 'Agent Engineering — Noah' };

export default async function Page({ searchParams }: { searchParams: Promise<NoahPageParams> }) {
  const params = await searchParams;
  const selection = noahEngineeringSelection(params);
  const starter = !selection.step && params.starter === 'club-agenda' ? params.starter : undefined;
  return <NoahEngineering manageListings={params.manage === 'listings'} manageSales={params.manage === 'sales'} {...selection} starter={starter} draftLocale={NOAH_LOCALES.find(value => value === params.lang)} />;
}
