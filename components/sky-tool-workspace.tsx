'use client';
import AmcWorkspace from '@/components/amc-workspace';
import SpiderWorkspace from '@/components/spider-workspace';
import MaterialInventionWorkspace from '@/components/material-invention-workspace';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CircleDashed,
} from 'lucide-react';
import { catalog } from '@/lib/catalog';
import { capabilityFor } from '@/lib/work-composition';
import type { JobTool } from '@/lib/operations';
import { MrToolRunner } from '@/components/mr-tool-runner';
import { SkyCandidateRunner } from '@/components/sky-candidate-runner';
import { FashionBrandOpsRunner } from '@/components/fashion-brand-ops-runner';
import WorkspaceShell from '@/components/workspace-shell';
import NoahGuidedDetail from './noah-guided-detail';
import detailStyles from './noah-project-detail.module.css';
import { skyToolUiState } from '@/lib/sky-tool-ui';
import { skyToolExecutionScope } from '@/lib/sky-tool-execution-scope';
import { useSkyToolContext } from '@/lib/use-sky-tool-context';
import { ToolIcon } from '@/components/tool-icon';
import { Dialog } from '@/components/ui/dialog';
import SkyToolOverview from '@/components/sky-tool-overview';
import SkyLibrarySave from '@/components/sky-library-save';
import ZemaNavigation from '@/components/zema-navigation';
import CoconalaTeamWorkspace from '@/components/coconala-team-workspace';
import SkyConnectionCenter from '@/components/sky-connection-center';
import CsvBusinessWorkspace from '@/components/csv-business-workspace';
import {
  catalogHostMismatch,
  detectSkyHost,
  type SkyHostEnvironment,
} from '@/lib/sky-tool-compatibility';
import styles from '@/components/sky-tool-workspace.module.css';

const subscribeHost = () => () => undefined;
const browserHost = (): SkyHostEnvironment =>
  detectSkyHost(navigator.userAgent, navigator.maxTouchPoints);
const serverHost = (): null => null;

export default function SkyToolWorkspace({
  toolId,
  workspace = false,
  noah = false,
  language = 'ja',
  entry,
}: {
  toolId: string;
  workspace?: boolean;
  noah?: boolean;
  language?: 'ja' | 'en';
  entry?: string;
}) {
  const runtimeContext = useSkyToolContext();
  const [infoOpen, setInfoOpen] = useState(false);
  const [voiceSetupOpen, setVoiceSetupOpen] = useState(false);
  const tool = catalog.find((item) => item.id === toolId);
  const host = useSyncExternalStore(subscribeHost, browserHost, serverHost);

  if (language === 'en') {
    if (!noah && toolId === 'rockstar-amc') return <AmcWorkspace language="en" cardEntry={entry === 'columbia-card'} />;
    if (!noah && toolId === 'mr-citations') return <MrToolRunner tool="citations" language="en" entry={entry} />;
    if (!noah && toolId === 'rockstar-patent-assistant') return <MrToolRunner tool="patent-assistant" language="en" entry={entry} />;
  }
  if (workspace && toolId === 'rockstar-amc') return <AmcWorkspace />;
  if (workspace && toolId === 'coconala') return <CoconalaTeamWorkspace workspace={workspace} noah={noah} />;
  if (workspace && toolId === 'rockstar-csv-cleanup') return <CsvBusinessWorkspace workspace={workspace} />;

  if (!tool) {
    return (
      <WorkspaceShell
        title="smis"
        tone="sky"
        contentClassName={styles.shell}
        hideTopActions
      >
        <section className={styles.missing}>
          <p className={styles.eyebrow}>TOOL NOT FOUND</p>
          <h1>このツールは見つかりません</h1>
          <Link className={styles.back} href="/sky/marketplace">
            <ArrowLeft size={16} /> マーケットへ戻る
          </Link>
        </section>
      </WorkspaceShell>
    );
  }

  const state = skyToolUiState(tool, runtimeContext);
  const isLocalCandidate = tool.runner === 'candidate-local';
  const isJevRouter = tool.id === 'jev-router';
  const isPcApp = tool.id === 'rockstar-ip-studio';
  const hostMismatch = host ? catalogHostMismatch(tool, host) : null;
  const pcAppUnavailable = isPcApp && (!host || host === 'unknown' || Boolean(hostMismatch));
  const routerHostMismatch = isJevRouter ? hostMismatch : null;
  const executionScope = skyToolExecutionScope(tool);
  const needsConnection = executionScope.startsWith('pc-') ||
    executionScope === 'connection-required' || executionScope === 'connection-plan';

  if (noah) {
    const id = encodeURIComponent(tool.id);
    const launchQuery = new URLSearchParams();
    if (language === 'en') launchQuery.set('lang', language);
    if (entry) launchQuery.set('entry', entry);
    const launchHref = `/zema/tools/${id}${launchQuery.size ? `?${launchQuery}` : ''}`;
    return <NoahGuidedDetail
      id={tool.id}
      name={tool.name}
      category={tool.category}
      summary={tool.description}
      action={<Link className={detailStyles.primary} href={launchHref}>Zemaで開く</Link>}
      actionNote={state.detail}
      facts={[state.label, tool.environment]}
      uses={[{ name: tool.category, description: tool.description }]}
      steps={tool.steps}
      safety={[tool.note, tool.cost]}
    >
      {hostMismatch && <p>{hostMismatch}</p>}
      {needsConnection && <p><Link href="/noah/network">接続条件を確認する</Link></p>}
      {capabilityFor(tool.id)?.available && <p><Link href={`/zema/compose?tool=${id}`}>このToolで仕事を組む</Link></p>}
      <p><a href={tool.source} target="_blank" rel="noopener noreferrer">提供元・出典</a> · <a href={tool.licenseUrl}>{tool.license}</a></p>
      <SkyLibrarySave key={tool.id} toolId={tool.id} returnTo={`/noah/tools/${id}`} />
    </NoahGuidedDetail>;
  }

  return (
    <WorkspaceShell
      title={tool.name}
      tone="sky"
      contentClassName={styles.shell}
      hideTopActions
    >
      <section className={styles.page} aria-labelledby="sky-tool-title">
        {workspace && !noah && <ZemaNavigation active="library" />}
        <header className={styles.header}>
          <div className={styles.headerTop}>
            <Link className={styles.back} href={noah ? '/noah#timeline' : workspace ? '/zema/library' : '/sky/marketplace'}>
              <ArrowLeft size={16} /> {noah ? 'タイムラインへ戻る' : workspace ? 'ライブラリへ戻る' : 'マーケットへ戻る'}
            </Link>
            {!noah && <Link className={styles.skyLink} href="/sky">
              smisアプリ一覧 <ArrowUpRight size={15} />
            </Link>}
          </div>
          <div className={styles.heading}>
            <button
              type="button"
              className={`${styles.mark} ${styles.markButton} rock-icon-${tool.color}`}
              aria-label={`${tool.name}の機能を見る`}
              aria-haspopup="dialog"
              aria-expanded={infoOpen}
              title={`${tool.name}の機能を見る`}
              onClick={() => setInfoOpen(true)}
            >
              <ToolIcon id={tool.id} size={28} />
              <span>機能</span>
            </button>
            <div>
              <p className={styles.eyebrow}>{tool.category}</p>
              <h1 id="sky-tool-title">{tool.name}</h1>
              {tool.id === 'coconala' && <Link className={styles.skyLink} href="/noah/coconala">Noahで返信・応募・納品する <ArrowUpRight size={15} /></Link>}
              <p className={styles.status} aria-label="現在の利用状態">
                {tool.status === 'candidate' ? (
                  <CircleDashed size={14} />
                ) : (
                  <CheckCircle2 size={14} />
                )}
                <span>{state.label}</span>
              </p>
            </div>
          </div>
        </header>

        <div className={styles.body}>
          {!workspace && <SkyLibrarySave key={tool.id} toolId={tool.id} />}
          {!workspace ? (
            <section className={styles.openCard} aria-label="商品の利用条件">
              <h2>Zemaで使う</h2>
              <p>{tool.description}</p>
              <dl>
                <dt>利用環境</dt><dd>{tool.environment}</dd>
                <dt>料金・実費</dt><dd>{tool.cost}</dd>
                <dt>利用条件</dt><dd>{state.detail}</dd>
              </dl>
              {executionScope === 'browser-processing' && (
                <p>ブラウザ内で処理できます。PC接続は必須ではありません。</p>
              )}
              {hostMismatch && <p>{hostMismatch}</p>}
              {needsConnection && (
                <Link className={styles.action} href="/sky/network">
                  接続条件を確認する <ArrowUpRight size={16} />
                </Link>
              )}
              <p>入力・実行・進捗の確認はZemaで行います。商品を開くことや保存することだけでは、購入や実行の承認は行いません。</p>
              <Link className={styles.action} href={`/zema/tools/${encodeURIComponent(tool.id)}`}>
                Zemaで開く <ArrowUpRight size={16} />
              </Link>
              {capabilityFor(tool.id)?.available && <Link className={styles.action} href={`/zema/compose?tool=${encodeURIComponent(tool.id)}`}>
                このToolで仕事を組む <ArrowUpRight size={16} />
              </Link>}
              {tool.id === 'rockstar-csv-cleanup' && capabilityFor(tool.id)?.available && <p>仕事の組み立てでは小さなCSVの処理と検査を使えます。有料CSV受付の注文・決済・納品記録は作成しません。</p>}
            </section>
          ) : tool.id === 'rockstar-spider' ? (
            <SpiderWorkspace />
          ) : tool.id === 'rockstar-material-invention' ? (
            <MaterialInventionWorkspace />
          ) : isJevRouter ? (
            <section className={styles.openCard}>
              <h2>
                {routerHostMismatch
                  ? 'この端末からは接続できません'
                  : 'smisからのワンクリック接続は準備中'}
              </h2>
              <p>
                {routerHostMismatch ??
                  '現在はPCのCLIから利用できます。smis Web・専用OS・スマホアプリからの自動接続は未実装です。'}
              </p>
              {!routerHostMismatch && host && host !== 'unknown' && (
                <ul className={styles.requirements}>
                  <li>本人のPCにNode.js 20.12以上</li>
                  <li>ログイン済みのCodex CLIまたはClaude Code</li>
                  <li>TypeSafeのJEV_API_KEYと、依頼文を外部送信する同意</li>
                </ul>
              )}
              <a
                className={styles.action}
                href={tool.source}
                target="_blank"
                rel="noopener noreferrer"
              >
                公式の導入手順を見る <ArrowUpRight size={16} />
              </a>
            </section>
          ) : pcAppUnavailable ? (
            <section className={styles.openCard}>
              <p className={styles.eyebrow}>PCの専用アプリ</p>
              <h2>{host ? 'PCでIP Studioを開いてください' : '利用環境を確認中'}</h2>
              <p>
                IP Studioは、起動したPCのブラウザから利用します。
                スマートフォンからPCのアプリへ接続する機能は準備中です。
              </p>
            </section>
          ) : tool.launchPath ? (
            <section className={styles.openCard}>
              <p className={styles.eyebrow}>専用アプリ</p>
              <h2>{tool.name}を開く</h2>
              <p>
                {isPcApp
                  ? 'このPCでIP Studioを起動してから開いてください。アプリの起動・接続状態は、この画面では確認できません。'
                  : 'このツールは共通チャットを経由せず、専用の入力画面で操作します。'}
              </p>
              <Link className={styles.action} href={tool.launchPath}>
                専用画面を開く <ArrowUpRight size={16} />
              </Link>
            </section>
          ) : isLocalCandidate ? (
            <SkyCandidateRunner
              tool={tool.id as JobTool}
              name={tool.name}
              onRunningChange={() => undefined}
            />
          ) : tool.runner && tool.runner !== 'candidate-local' ? (
            <MrToolRunner
              tool={tool.runner}
              onRunningChange={() => undefined}
              language={language}
              entry={entry}
            />
          ) : tool.integration === 'fashion-brand-ops' ? (
            <FashionBrandOpsRunner />
          ) : (
            <section className={styles.openCard}>
              <p className={styles.eyebrow}>接続待ち</p>
              <h2>このツールの実行器を接続してください</h2>
              <p>smisに登録済みですが、専用の実行器がまだ接続されていません。</p>
              <Link className={styles.action} href="/studio">
                Studioで接続する <ArrowUpRight size={16} />
              </Link>
            </section>
          )}
        </div>
        {workspace && tool.id === 'rockstar-ip-studio' && (
          <section className={styles.openCard} aria-label="IPの音声・電話連携">
            <p className={styles.eyebrow}>LIVEKIT AGENTS</p>
            <h2>キャラクターと話す</h2>
            <p>作ったIPとの音声会話や電話対応に使う接続先を登録できます。音声会話だけでも設定でき、電話回線は必要な場合に追加します。</p>
            <p>現在は設定の保存まで利用できます。IP Studio本体との音声・通話接続は準備中です。</p>
            <button type="button" className={styles.action} onClick={() => setVoiceSetupOpen(true)}>音声・電話の接続設定</button>
          </section>
        )}
        <details className={styles.guide}>
          <summary>使い方・ライセンス</summary>
          <ol>
            {tool.steps.map((step, index) => (
              <li key={`${tool.id}-${index}`}>{step}</li>
            ))}
          </ol>
          <p className={styles.license}>
            ライセンス：
            {pcAppUnavailable ? (
              <span>{tool.license}（PCの専用アプリ内で確認）</span>
            ) : (
              <a href={tool.licenseUrl} target="_blank" rel="noopener noreferrer">
                {tool.license} <ArrowUpRight size={13} />
              </a>
            )}
          </p>
          <p className={styles.note}>{tool.note}</p>
        </details>
      </section>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <SkyToolOverview
          tool={tool}
          state={state}
          hostMismatch={hostMismatch}
        />
      </Dialog>
      {workspace && tool.id === 'rockstar-ip-studio' && voiceSetupOpen && (
        <SkyConnectionCenter open={voiceSetupOpen} onOpenChange={setVoiceSetupOpen} initialProvider="livekit" />
      )}
    </WorkspaceShell>
  );
}
