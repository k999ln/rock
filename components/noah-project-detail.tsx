'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { NoahAgentSource } from '@/lib/noah-agent-cards';
import { eveNoahProjectHref, type NoahProjectDetail as Detail } from '@/lib/noah-project-view';
import { NOAH_COLLECTION_LABELS } from '@/lib/noah-collection';
import NoahAgentSourceRatings from './noah-agent-source-ratings';
import NoahGuidedDetail from './noah-guided-detail';
import NoahTrainingPlugin from './noah-training-plugin';
import NoahReadyDetail from './noah-ready-detail';
import NoahLoading from './noah-loading';
import NoahCloudAgent from './noah-cloud-agent';
import NoahProviderRunner from './noah-provider-runner';
import { useNoahLocale } from './noah-locale';
import styles from './noah-project-detail.module.css';
import { NOAH_PIN_TOPIC_LABELS } from '@/lib/noah-pins';
import { noahTrainingFilm } from '@/lib/noah-theater-films';
import NoahDetailPending from './noah-detail-pending';
import NoahRegistrationStatus from './noah-registration-status';

function ProjectSources({ sources }: { sources: NoahAgentSource[] }) {
  const { t, locale } = useNoahLocale();
  return <section id="ratings" className={styles.provenance} aria-labelledby="project-sources-heading">
    <h2 id="project-sources-heading">{t('掲載元と確認日')}</h2>
    <ul>{sources.map(source => <li key={source.sourceUrl}>
      <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{NOAH_COLLECTION_LABELS[source.source]} <span aria-hidden="true">↗</span></a>
      <time dateTime={new Date(source.observedAt).toISOString()}>{new Intl.DateTimeFormat(locale, {dateStyle:'medium'}).format(source.observedAt)}</time>
    </li>)}</ul>
    <NoahAgentSourceRatings sources={sources} />
  </section>;
}

export default function NoahProjectDetail({ id, firstJob, initialDetail }: { id: string; firstJob?: string; initialDetail?: Detail }) {
  const { t, locale } = useNoahLocale();
  const [detail, setDetail] = useState<Detail | null>(initialDetail ?? null), [error, setError] = useState(''), [attempt, setAttempt] = useState(0);
  const [opening, setOpening] = useState(false), [url, setUrl] = useState(''), [frameLoaded, setFrameLoaded] = useState(false), [slow, setSlow] = useState(false);
  useEffect(() => {
    if (initialDetail && attempt === 0) return;
    const controller = new AbortController();
    void fetch(`/api/noah/discover/project?${new URLSearchParams(firstJob ? { id, firstJob } : { id })}`, { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const body = await response.json() as Detail & { error?: string };
        if (!response.ok) throw Error(body.error || 'Agentを読み込めません。');
        if (!controller.signal.aborted) setDetail(body);
      }).catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Agentを読み込めません。'); });
    return () => controller.abort();
  }, [id, firstJob, attempt, initialDetail]);
  useEffect(() => {
    if (!url || frameLoaded) return;
    const timer = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(timer);
  }, [url, frameLoaded]);
  async function openSpace() {
    if (opening) return;
    setOpening(true); setError(''); setUrl(''); setSlow(false); setFrameLoaded(false);
    try {
      const response = await fetch(`/api/noah/discover/project?${new URLSearchParams({ id, open: 'space' })}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      const body = await response.json() as { url?: string; error?: string };
      if (!response.ok || typeof body.url !== 'string') throw Error(body.error || '利用画面を確認できません。');
      // A second boundary before rendering third-party content. Never navigate the top-level page.
      const target = new URL(body.url);
      if (target.protocol !== 'https:' || !/^[a-z0-9][a-z0-9-]*\.hf\.space$/.test(target.hostname) || target.port || target.username || target.password || target.pathname !== '/' || target.search || target.hash) throw Error('利用画面を確認できません。');
      setUrl(target.href);
    } catch (e) { setError(e instanceof Error ? e.message : '接続できませんでした。'); }
    finally { setOpening(false); }
  }
  if (firstJob) {
    const job = detail?.firstJob?.id === firstJob ? detail.firstJob : undefined;
    const content = <div className={styles.page}>
      <Link className={styles.back} href="/noah#first-jobs">← {t('目的を選び直す')}</Link>
      {!detail && !error && <NoahLoading label={t('仕事の受付を確認しています…')} />}
      {error && <div className={styles.error} role="alert"><p>{t(error)}</p><button type="button" onClick={() => { setError(''); setAttempt(n => n + 1); }}>{t('読み直す')}</button></div>}
      {detail && (!job ? <p><output>{t('この仕事は現在利用できません。別の目的を選んでください。')}</output></p> : <>
        <dl className={styles.jobFacts} id="noah-project-use" tabIndex={-1}>
          <div><dt>{t('用意するもの')}</dt><dd>{t(job.input)}</dd></div>
          <div><dt>{t('受け取れるもの')}</dt><dd>{t(job.output)}</dd></div>
        </dl>
        {job.operation && detail.connection.kind === 'setup' && <NoahProviderRunner key={id} projectId={id} operation={job.operation}/>}
        {job.id === 'memory' && detail.connection.kind === 'cloud' && detail.connection.profile === 'memory' && <NoahCloudAgent key={id} projectId={id} profile="memory" providerFamilyId={null}/>}
      </>)}
      <Link className={styles.back} href="/noah/saved?tab=results">{t('保存した成果を見る')}</Link>
    </div>;
    return detail && job ? <NoahGuidedDetail id={id} mediaId={`${id}:job:${firstJob}`} name={t(job.title)} provider={detail.card.provider}
      topic={detail.card.topic} summary={t(job.output)} facts={[t('Noahで利用')]}
      steps={[t(job.input), t('依頼内容を確認する'), t('結果を確認する')]}
      feedbackId={id}>{content}</NoahGuidedDetail> : content;
  }
  const sourceNotes = detail?.card.sources?.length ? <ProjectSources sources={detail.card.sources} /> : null;
  const trailer = detail && id === noahTrainingFilm.projectId ? <details className={styles.trailer}>
    <summary>{t('使い方を読む')}</summary><ol>{noahTrainingFilm.scenes.map(scene => <li key={scene.caption}>{t(scene.detail)}</li>)}</ol>
  </details> : null;
  if (detail?.connection.kind === 'ready') {
    return <NoahReadyDetail id={detail.connection.familyId} preview={detail.card} feedbackId={detail.card.feedbackId ?? id} internalOnly sourceNotes={sourceNotes} trailer={trailer} mediaId={id} assignedVideo={detail.card.pinVideo?.gif ? detail.card.pinVideo : undefined} />;
  }
  if (!detail) return !error ? <NoahDetailPending href={`/noah/discover/agent?${new URLSearchParams({ id })}`} /> : <main className={styles.page}><div role="alert" className={styles.error}><p>{error}</p><button onClick={() => { setError(''); setAttempt(n => n + 1); }}>読み直す</button></div></main>;
  const training = id === noahTrainingFilm.projectId;
  // 見つかった物（GitHub など）の説明の日本語の 1 行（`data/noah-project-summary-ja.json`。ホームのカードと同じ物）。spec-74: 提供者が書いた元の説明は「自動翻訳 · 原文」で読める。
  // 絵の場面は、カードと同じく元の説明で選び、絵の中の字だけを日本語にする（一覧と詳細で同じ絵）。
  const translated = locale === 'ja' && detail.card.summaryJa && detail.card.summaryJa !== detail.card.summary ? detail.card.summaryJa : null;
  const card = detail.card;
  return <NoahGuidedDetail id={id} name={card.pinVideo?.gif ? card.name : card.pin?.title ?? card.name} provider={card.provider} summary={translated ?? card.summary} pin={card.pin}
    assignedVideo={card.pinVideo?.gif ? card.pinVideo : undefined}
    artSummary={translated ? detail.card.summary : undefined} original={translated ? detail.card.summary : undefined}
    intro={!training && detail.connection.kind === 'setup' ? <NoahRegistrationStatus key={id} id={id} /> : undefined}
    feedbackId={id} category={detail.card.topic ? `${t('カテゴリ')} · ${t(NOAH_PIN_TOPIC_LABELS[detail.card.topic])}` : undefined}
    topic={card.topic}
    detailsLabel={training ? t('使い方を読む') : undefined}
    facts={[detail.connection.kind === 'cloud' ? 'Noahクラウド' : detail.connection.kind === 'space' ? '提供元の利用画面' : '提供元の接続条件を確認']}
    actionNote={training ? undefined : '利用方法と、どこに接続するかをこのページで確認できます。'}
    steps={training ? undefined : ['提供元と利用条件を確認する', '対応する利用方法を選ぶ', '入力や接続先を確かめて使う']}
    safety={detail.connection.kind === 'space' ? ['提供元の利用画面に入れた内容は、そのサービスに送られます。'] : undefined}
    action={training ? <NoahTrainingPlugin /> : undefined}>
      {training ? <ol>{noahTrainingFilm.scenes.map(scene => <li key={scene.caption}>{t(scene.detail)}</li>)}</ol> : <>
        <div id="noah-project-use" tabIndex={-1} className={styles.usage}>
          {detail.connection.kind === 'cloud' ? <NoahCloudAgent key={id} projectId={id} profile={detail.connection.profile} providerFamilyId={detail.connection.providerFamilyId} /> : <NoahProviderRunner key={id} projectId={id}/>}
        </div>
      </>}
      {sourceNotes}
      {!!detail.card.sources?.length && <p><Link className={styles.back} href={eveNoahProjectHref(id)}>Eveで使い方を組み立てる</Link></p>}
      {training || detail.connection.kind === 'cloud' ? null : detail.connection.kind === 'space' ? <><details><summary>提供元の画面を開く</summary><section className={styles.connection} aria-label="Noah内で使う">
        <h2>Noahで使う</h2><p>この画面でAgentの利用画面を開きます。入力は提供者のHugging Face Spaceに送られます。</p>
        <button className={styles.primary} hidden={Boolean(url)} disabled={opening} onClick={() => void openSpace()}>{opening ? '接続先を確認しています…' : '利用画面を開く'}</button>
        {error && <p><Link className={styles.back} href={`/noah/agents/new?${new URLSearchParams({ sourceUrl: `https://huggingface.co/spaces/${detail.connection.repository}`, name: detail.card.name })}`}>Noahで取込・設定する</Link></p>}
        {url && <><div className={styles.frameHeader}><span>利用画面 · {new URL(url).hostname}</span><button disabled={opening} onClick={() => void openSpace()}>再読み込み</button><button onClick={() => { setUrl(''); setFrameLoaded(false); setSlow(false); }}>閉じる</button></div>
          {!frameLoaded && <NoahLoading compact label="利用画面を読み込んでいます…" />}
          {slow && <output>起動に時間がかかっています。表示できない場合は「再読み込み」を押してください。</output>}
          <iframe className={styles.frame} title={`${detail.card.name}の利用画面`} src={url} sandbox="allow-scripts allow-same-origin allow-forms allow-downloads" referrerPolicy="no-referrer" onLoad={() => { setFrameLoaded(true); setSlow(false); }} />
          <p className={styles.muted}>利用画面に停止や認証の案内が出る場合は、その状態に従ってください。画面の表示だけでは処理の成功を意味しません。</p></>}
      </section></details></> : <details className={styles.connection}><summary>自分で実行設定を追加する</summary>
        <p>通常は「使う」から提供元の接続先を確認できます。自分で接続を追加する場合だけ、取込・設定を開いてください。</p>
        <Link className={styles.back} href={detail.connection.importHref ?? '/noah/agents/new'}>取込・設定</Link>
      </details>}
  </NoahGuidedDetail>;
}
