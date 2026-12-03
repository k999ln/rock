import type SkyToolPage from '@/app/sky/tools/[toolId]/page';
import SkyToolWorkspace from '@/components/sky-tool-workspace';
import NoahGuidedDetail from '@/components/noah-guided-detail';
import { MrToolRunner } from '@/components/mr-tool-runner';
import { catalog } from '@/lib/catalog';
import { noahPinTopic } from '@/lib/noah-pins';

export const metadata = { title: 'Toolの詳細 — Noah' };

type Props = Parameters<typeof SkyToolPage>[0];

export default async function NoahToolPage(props: Props) {
  const { toolId } = await props.params;
  if (toolId === 'coconala') return <SkyToolWorkspace toolId={toolId} workspace noah />;

  const query = await props.searchParams;
  const language = [query?.lang].flat().includes('en') ? 'en' : 'ja';
  const tool = catalog.find(item => item.id === toolId);
  if (!tool || (tool.runner !== 'citations' && tool.runner !== 'free-article')) {
    const entry = [query?.entry].flat().includes('columbia-card') ? 'columbia-card' : undefined;
    return <SkyToolWorkspace toolId={toolId} language={language} entry={entry} noah />;
  }

  const citations = tool.runner === 'citations';
  return <NoahGuidedDetail
    id={tool.id}
    name={tool.name}
    topic={noahPinTopic(tool.name, tool.description)}
    category={tool.category}
    summary={tool.description}
    overviewTitle={citations ? '本文の出典リンクをひとつの欄にまとめる。' : '完全版の原稿から無料で読める紹介記事を作る。'}
    actionNote="入力欄を開きます。実行にはNoahへのサインインが必要です。"
    facts={['サインインが必要', 'ブラウザ内で処理', '無料']}
    example={citations ? '下書きに散らばった出典リンクを整理して、末尾の出典一覧にまとめたい。' : '完全版の原稿から、要点と出典を残した無料の紹介記事を作りたい。'}
    uses={[{ name: citations ? '本文と出典を整える' : '無料版の記事を作る', description: tool.description }]}
    steps={tool.steps}
    safety={[tool.note, '入力した原稿はこのブラウザで処理します。実行履歴と処理量などのメタデータを保存します。']}
    workspace={{ id: 'noah-tool-input', label: '使う', content: <MrToolRunner tool={tool.runner} language={language} /> }}
  >
    <a href={tool.source} target="_blank" rel="noopener noreferrer">実装の出典</a>
    <p><a href={tool.licenseUrl}>ライセンス（{tool.license}）</a></p>
  </NoahGuidedDetail>;
}
