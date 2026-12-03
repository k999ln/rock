'use client';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { catalog, noahTimelineToolIds } from '@/lib/catalog';
import type { NoahFirstJob } from '@/lib/noah-first-jobs';
import { useNoahLocale } from './noah-locale';
import { NOAH_PIN_TOPIC_LABELS, noahPinShape, noahPinTopic } from '@/lib/noah-pins';
import { NOAH_COLLECTION_LABELS, NOAH_COLLECTION_SOURCES } from '@/lib/noah-collection';
import { NoahAgentPin } from './noah-agent-pin';
import NoahPinGrid, {type NoahPinView} from './noah-pin-grid';
import { NoahRevenuePackCard, NoahRevenuePackDetail } from './noah-revenue-pack';
import Link from 'next/link';
import RevenueAgentDetail from './noah-combination-entry';
import type { ServiceCombination } from '@/lib/noah-combinations';
import NoahLoading from './noah-loading';
import { useNoahAutoPage } from './use-noah-auto-page';
import NoahSwipeCard, { noahHasInlineConnection } from './noah-swipe-card';
import { noahCardHref } from '@/lib/noah-project-view';
import { noahReadyDetailHref } from '@/lib/noah-ready-view';
import styles from './noah-pins.module.css';
const timelineTools = noahTimelineToolIds.flatMap(id => {
  const tool = catalog.find(item => item.id === id && item.status === 'ready');
  return tool ? [tool] : [];
});

const mobileQuery = '(max-width: 600px)';
const isMobile = () => typeof window.matchMedia === 'function' && window.matchMedia(mobileQuery).matches;
function watchMobile(notify: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}
function featuredCard(id: string, name: string, summary: string, href: string): NoahPinView {
  return { id, name, summary, href, external: false, host: null, provider: 'Noah', users: 0,
    oneTap: false, savedIn: [], shape: noahPinShape(id), topic: noahPinTopic(name, summary) };
}

type Page={items:NoahPinView[];nextCursor:string|null;ownerScope:string|null;total:number;firstJobs?:NoahFirstJob[]};
export default function NoahPinHome({fallback,searchQuery='',initialSource='',onClearQuery,showFirstJobs=false}:{fallback?:ReactNode;searchQuery?:string;initialSource?:string;onClearQuery?:()=>void;showFirstJobs?:boolean}) {
  const params=useSearchParams();
  const {t}=useNoahLocale();
  // スマホでも、探した結果は一覧で見せる（1 枚ずつだと、結果を見比べられない）。1 枚ずつ見せるのは、ホームの並びだけ。
  const phone = useSyncExternalStore(watchMobile, isMobile, () => false), mobile = phone && !searchQuery;
  const [passed, setPassed] = useState<{ id: string; name: string; skipped: boolean }[]>([]);
  const passedIds = new Set(passed.map(item => item.id));
  const lastPassed = passed.at(-1);
  const [revenueAgents, setRevenueAgents] = useState<ServiceCombination[] | null>(null);
  const [source,setSource]=useState(params.get('collectionSource')??initialSource),[attempt,setAttempt]=useState(0);
  const [topic,setTopic]=useState(params.get('collectionTopic')??'');
  const [order,setOrder]=useState<'hot'|'new'>('hot');
  const [state,setState]=useState<{key:string;page?:Page;error?:string;more?:boolean;restart?:boolean}>();
  const prioritizeVideos = showFirstJobs && !searchQuery && !source && !topic && order === 'hot';
  const key=new URLSearchParams({q:searchQuery,source,order,cursor:'0',...(topic?{topic}:{}),...(showFirstJobs?{firstJobs:'1'}:{}),...(prioritizeVideos?{homeVideos:'1'}:{})}).toString(),current=state?.key===key?state:undefined;
  const generation=useRef(0), inFlight=useRef<string|null>(null);
  function chooseSource(value:string){
    setSource(value);
    const url=new URL(window.location.href);url.searchParams.set('collectionSource',value);
    window.history.replaceState(window.history.state,'',url);
  }
  function chooseTopic(value:string){
    setTopic(value);
    const url=new URL(window.location.href);
    if(value) url.searchParams.set('collectionTopic',value); else url.searchParams.delete('collectionTopic');
    window.history.replaceState(window.history.state,'',url);
  }
  useEffect(()=>{
    const restore=()=>{
      const search=new URLSearchParams(window.location.search);
      setSource(search.get('collectionSource')??initialSource);
      setTopic(search.get('collectionTopic')??'');
    };
    window.addEventListener('popstate',restore);return()=>window.removeEventListener('popstate',restore);
  },[initialSource]);
  useEffect(()=>{
    const version=++generation.current,controller=new AbortController();
    inFlight.current=null;
    void fetch(`/api/noah/discover?${key}`,{cache:'no-store',signal:controller.signal}).then(async r=>{
      const page=await r.json() as Page & {error?:string;restart?:boolean};
      if(!r.ok || !Array.isArray(page.items))throw Error(page.error??'一覧を読み込めませんでした。');
      if(version===generation.current)setState({key,page});
    }).catch(e=>{if(!controller.signal.aborted && version===generation.current)setState({key,error:e.message});});
    return ()=>controller.abort();
  },[key,attempt]);
  useEffect(() => {
    if (!showFirstJobs) return;
    const abort = new AbortController();
    void fetch('/api/noah/combinations', { signal: abort.signal })
      .then(async response => {
        if (!response.ok) throw Error();
        const items = await response.json() as ServiceCombination[];
        if (!Array.isArray(items)) throw Error();
        if (!abort.signal.aborted) setRevenueAgents(items);
      }).catch(() => { if (!abort.signal.aborted) setRevenueAgents([]); });
    return () => abort.abort();
  }, [showFirstJobs]);
  async function more(){
    if(!current?.page?.nextCursor || current.more || inFlight.current)return;
    const cursor=current.page.nextCursor,version=generation.current, requestKey=`${key}:${version}:${cursor}`;
    inFlight.current=requestKey;
    setState({...current,more:true,error:undefined});
    try{
      const params=new URLSearchParams(key);params.set('cursor',cursor);params.delete('firstJobs');
      const r=await fetch(`/api/noah/discover?${params}`,{cache:'no-store'}),page=await r.json() as Page & {error?:string;restart?:boolean};
      if(r.status===409 && page.restart){
        if(version!==generation.current)return;
        if(page.ownerScope!==current.page.ownerScope){setState(undefined);setAttempt(n=>n+1);return;}
        setState(old=>old?.key===key?{...old,more:false,error:page.error,restart:true}:old);
        return;
      }
      if(!r.ok || !Array.isArray(page.items))throw Error(page.error??'続きを読み込めませんでした。');
      if(version!==generation.current)return;
      if(page.nextCursor===cursor)throw Error('続きを確認できませんでした。再試行してください。');
      if(page.ownerScope!==current.page.ownerScope){setState(undefined);setAttempt(n=>n+1);return;}
      const known=new Set(current.page.items.map(i=>i.feedbackId??i.id));
      setState(old=>old?.key===key && old.page ? {key,page:{...page,firstJobs:old.page.firstJobs,items:[...old.page.items,...page.items.filter(i=>{const id=i.feedbackId??i.id;if(known.has(id))return false;known.add(id);return true;})]}}:old);
    }catch(e){if(version===generation.current)setState(old=>old?.key===key?{...old,more:false,error:e instanceof Error?e.message:'続きを読み込めませんでした。'}:old);}
    finally{if(inFlight.current===requestKey)inFlight.current=null;}
  }
  async function hide(id:string){
    if(!current?.page)return;
    const version=generation.current;
    const r=await fetch('/api/noah/boards',{method:'POST',headers:{'Content-Type':'application/json','X-Rock-Owner-Scope':current.page.ownerScope??''},body:JSON.stringify({action:'hide',familyId:id})});
    if(version!==generation.current)return;
    if(r.ok)setState(old=>{
      if(old?.key!==key || !old.page)return old;
      const projectId=old.page.items.find(item=>item.id===id)?.feedbackId??id;
      const firstJobs=old.page.firstJobs?.filter(job=>!job.href || new URL(job.href,window.location.href).searchParams.get('id')!==projectId);
      return {...old,page:{...old.page,firstJobs,items:old.page.items.filter(item=>item.id!==id)}};
    });
    else setState({...current,error:'非表示にできませんでした。再試行してください。'});
  }
  const selectedRevenueAgent = params.get('revenueAgent');
  const revenueParams = new URLSearchParams(params.toString());
  revenueParams.delete('revenueAgent');
  revenueParams.delete('pack');
  const timelineHref = revenueParams.size ? `/noah?${revenueParams}#timeline` : '/noah#timeline';
  const packParams = new URLSearchParams(revenueParams);
  packParams.set('pack', 'revenue');
  const featured = showFirstJobs && !source && !topic;
  const packHref = `/noah?${packParams}`;
  const revenueCards = featured ? (revenueAgents ?? []).map(item => {
    const next = new URLSearchParams(revenueParams);
    next.set('revenueAgent', item.id);
    return { item, href: `/noah?${next}` };
  }) : [];
  const timelineEntries = featured && !mobile && (!prioritizeVideos || current)
    ? [
        ...timelineTools.map(tool => <NoahAgentPin key={tool.id} id={tool.id} name={tool.name}
          summary={tool.description} href={`/noah/tools/${tool.id}`} />),
        <NoahRevenuePackCard key="noah-revenue-pack" href={packHref} />,
        ...revenueCards.map(({ item, href }) => <NoahAgentPin key={item.id} id={item.id} name={item.title} summary={item.summary}
          href={href} meta={item.state === 'ready' ? '準備票を作る · 広告を含む場合があります' : '利用条件を確認する'} />),
      ] : [];
  const items = current?.page?.items ?? [];
  const mobileFeatured = featured && mobile ? [
    ...timelineTools.map(tool => featuredCard(tool.id, tool.name, tool.description, `/noah/tools/${tool.id}`)),
    featuredCard('noah-revenue-pack', '収益業務パック', '商品設計、納品サンプル、提案書を3つの担当で作る', packHref),
    ...revenueCards.map(({ item, href }) => ({
      ...featuredCard(item.id, item.title, item.summary, href),
      notice: item.state === 'ready' ? 'noah-ad' as const : undefined,
    })),
  ] : [];
  const featuredIds = new Set(mobileFeatured.map(item => item.id));
  const remaining = mobile && current?.page ? items.filter(item => !passedIds.has(item.id)
    && !(item.marketplace?.kind === 'tool' && featuredIds.has(item.marketplace.key))) : [];
  const active = (prioritizeVideos ? remaining.find(item => item.homeVideo) : undefined) ?? remaining.find(noahHasInlineConnection)
    ?? mobileFeatured.find(item => (!prioritizeVideos || current) && !passedIds.has(item.id)) ?? remaining[0];
  const activeHref = active ? noahCardHref(active, Object.fromEntries(params)) ?? noahReadyDetailHref(active.id) : null;
  // A short swipe deck reaches the pagination marker only after the current batch is exhausted.
  const canLoadMore = Boolean(current?.page && !current.more && !current.error && (!mobile || !active));
  const end = useNoahAutoPage(canLoadMore, current?.page?.nextCursor, more);
  if (showFirstJobs && params.get('pack') === 'revenue') return <NoahRevenuePackDetail returnHref={timelineHref} />;
  if (showFirstJobs && selectedRevenueAgent) {
    const item = revenueAgents?.find(agent => agent.id === selectedRevenueAgent);
    if (item) return <RevenueAgentDetail key={item.id} item={item} returnHref={timelineHref} />;
    if (!revenueAgents) return <NoahLoading variant="page" />;
    return <section className={styles.status} role="alert">
      <p>このAgentの詳細を読み込めませんでした。</p>
      <Link href={timelineHref}>タイムラインへ戻る</Link>
    </section>;
  }
  const availableJobs=current?.page?.firstJobs?.filter((job):job is NoahFirstJob & {href:string}=>job.href!==null);
  return <><span id="timeline" /><span id="first-jobs" tabIndex={-1} />
  <section id="noah-collection" className={styles.home} aria-label="Agent一覧">
    <h1 className={styles.feedTitle}>{t(searchQuery ? '検索結果' : 'Agentを見つける')}</h1>
    <div className={styles.timelineTools}>
      <div className={styles.timelineTabs} aria-label="Agentを絞り込む">
        {[['','すべて'],['noah','接続できる'],['discovered','新しく見つかった']].map(([value,label])=><button key={value} type="button" aria-pressed={source===value && !topic} onClick={()=>{chooseSource(value);chooseTopic('');}}>{label}</button>)}
        {Object.entries(NOAH_PIN_TOPIC_LABELS).map(([id,label])=><button key={id} type="button" aria-pressed={topic===id} onClick={()=>{chooseSource('');chooseTopic(id);}}>{t(label)}</button>)}
      </div>
      <details className={styles.timelineOptions}>
        <summary aria-label="一覧の表示設定">＋</summary>
        <div className={styles.timelineMenu}>
          <label>並び<select aria-label="並び" value={order} onChange={event=>setOrder(event.target.value as 'hot'|'new')}><option value="hot">おすすめ順</option><option value="new">出た順</option></select></label>
          <label>提供元<select aria-label="提供元で絞り込む" value={source} onChange={event=>chooseSource(event.target.value)}><option value="">すべて</option><option value="noah">接続できる</option><option value="discovered">新しく見つかった</option>{NOAH_COLLECTION_SOURCES.map(value=><option key={value} value={value}>{NOAH_COLLECTION_LABELS[value]}</option>)}</select></label>
          {current?.page && <span>{current.page.total.toLocaleString('ja-JP')}件</span>}
        </div>
      </details>
    </div>
    {(searchQuery && onClearQuery) && <button type="button" className={styles.recovery} onClick={()=>{onClearQuery?.();}}>検索条件をクリア</button>}
    {!current && <NoahLoading label="読み込んでいます…" variant="cards"/>}
    {current?.error && <div role="alert" className={styles.status}>{current.error}<button type="button" className={styles.recovery} onClick={()=>current.page&&!current.restart?void more():setAttempt(n=>n+1)}>{current.restart?'一覧を読み直す':'再試行'}</button></div>}
    {!mobile && current?.page?.items.length === 0 && <p className={styles.status}>この条件のAgentはまだありません。</p>}
    {mobile && active && activeHref && <>
      <p className={styles.swipeHint}>{t('← 見送る / 接続 →')}</p>
      <NoahSwipeCard key={`${current?.page?.ownerScope ?? ''}:${active.id}`} card={active} href={activeHref} ownerScope={current?.page?.ownerScope ?? null}
        onNext={skipped => setPassed(previous => previous.some(item => item.id === active.id)
          ? previous : [...previous, { id: active.id, name: active.pinVideo ? active.name : active.pin?.title ?? active.name, skipped }])} />
    </>}
    {mobile && current?.page && !active && !current.page.nextCursor && <p className={styles.status}>{t('表示できるAgentはここまでです。')}</p>}
    {mobile && lastPassed && <div className={styles.swipeUndo}><output>{lastPassed.skipped ? t('{agent}を見送りました', { agent: lastPassed.name }) : lastPassed.name}</output>
      <button type="button" onClick={() => setPassed(previous => previous.slice(0, -1))}>{t('元に戻す')}</button></div>}
    {!mobile && (current?.page || timelineEntries.length > 0) && <div className={styles.desktopGrid} data-search-results={phone && searchQuery ? '' : undefined}><NoahPinGrid entries={timelineEntries} entriesAfter={prioritizeVideos ? items.filter(item => item.homeVideo).length : 0} jobs={availableJobs} items={items} signedIn={Boolean(current?.page?.ownerScope)} ownerScope={current?.page?.ownerScope ?? null} onChange={(id,savedIn)=>setState(old=>old?.key===key && old.page?{...old,page:{...old.page,items:old.page.items.map(i=>i.id===id?{...i,savedIn}:i)}}:old)} onHide={id=>void hide(id)}/></div>}
    {current?.page?.nextCursor && <output ref={end} className={styles.moreRow} data-noah-feed-end aria-live="polite">{current.more || (mobile && !active && !current.error) ? '読み込み中…' : ''}</output>}
    {current?.error && !current.page && fallback}
  </section></>;
}
