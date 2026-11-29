import SkyToolPage from '@/app/sky/tools/[toolId]/page';
import SkyToolWorkspace from '@/components/sky-tool-workspace';
import { noahTimelineToolIds } from '@/lib/catalog';

export const metadata = { title: 'Toolの詳細 — Noah' };

type Props = Parameters<typeof SkyToolPage>[0];

export default async function NoahToolPage(props: Props) {
  const { toolId } = await props.params;
  if (toolId === 'coconala') return <SkyToolWorkspace toolId={toolId} workspace noah />;
  if (!noahTimelineToolIds.some(id => id === toolId)) return <SkyToolPage {...props} />;

  const query = await props.searchParams;
  const language = [query?.lang].flat().includes('en') ? 'en' : 'ja';
  return <SkyToolWorkspace toolId={toolId} workspace noah language={language} />;
}
