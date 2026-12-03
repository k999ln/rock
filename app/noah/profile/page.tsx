import NoahProfile from '@/components/noah-profile';
export const metadata={title:'プロフィール — Noah'};
export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  return <NoahProfile fromCompanion={(await searchParams).from === 'companion'}/>;
}
