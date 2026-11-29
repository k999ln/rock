import SkyToolPage from '@/app/sky/tools/[toolId]/page';
import SkyToolWorkspace from '@/components/sky-tool-workspace';
import NoahDetailTemplate from '@/components/noah-detail-template';
import { MrToolRunner } from '@/components/mr-tool-runner';
import { catalog, noahTimelineToolIds } from '@/lib/catalog';
import detailStyles from '@/components/noah-project-detail.module.css';

export const metadata = { title: 'Toolの詳細 — Noah' };

type Props = Parameters<typeof SkyToolPage>[0];

export default async function NoahToolPage(props: Props) {
  const { toolId } = await props.params;
  if (toolId === 'coconala') return <SkyToolWorkspace toolId={toolId} workspace noah />;
  if (!noahTimelineToolIds.some(id => id === toolId)) return <SkyToolPage {...props} />;

  const query = await props.searchParams;
  const language = [query?.lang].flat().includes('en') ? 'en' : 'ja';
  const tool = catalog.find(item => item.id === toolId);
  if (!tool || (tool.runner !== 'citations' && tool.runner !== 'free-article')) return <SkyToolPage {...props} />;
  return <NoahDetailTemplate
    id={tool.id}
    name={tool.name}
    category={tool.category}
    summary={tool.description}
    action={<a className={detailStyles.primary} href="#noah-tool-input">使う</a>}
    requestForm={<div className={detailStyles.toolInput} id="noah-tool-input">
      <MrToolRunner tool={tool.runner} language={language} />
    </div>}
  />;
}
