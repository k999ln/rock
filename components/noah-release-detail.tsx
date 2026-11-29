'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import NoahDetailTemplate from './noah-detail-template';
import NoahLoading from './noah-loading';
import detailStyles from './noah-project-detail.module.css';
import { noahReleaseCoverUrl } from '@/lib/noah-cover';
import type { SkyToolPackage } from '@/lib/sky-tool-package';
import styles from './noah-agent-catalog.module.css';
type Release = { id: string; packageKey: string; manifestSha256: string; manifest: SkyToolPackage };
export default function NoahReleaseDetail({ digest }: { digest: string }) {
  const [release,setRelease] = useState<Release|null>(null),[error,setError] = useState(''),[attempt,setAttempt] = useState(0);
  useEffect(()=>{
    const c=new AbortController();
    void fetch(`/api/noah/releases?manifest=${encodeURIComponent(digest)}`,{cache:'no-store',signal:c.signal}).then(async r=>{
      const d=await r.json() as { release?:Release; error?:string };
      if(!r.ok||!d.release)throw new Error(d.error||'配布版を読み込めません。');
      if(!c.signal.aborted){setRelease(d.release);setError('');}
    }).catch(e=>{if(!c.signal.aborted){setRelease(null);setError(e instanceof Error?e.message:'配布版を読み込めません。');}});
    return()=>c.abort();
  },[digest,attempt]);
  if (release) {
    const { manifest, packageKey, manifestSha256 } = release;
    return <NoahDetailTemplate
      id={packageKey}
      name={manifest.name}
      provider={manifest.developer.displayName}
      summary={manifest.summary}
      meta={<span>v{manifest.version} · {manifest.source.license}</span>}
      cover={manifest.cover ? {type:manifest.cover.type, url:noahReleaseCoverUrl(packageKey,manifestSha256)} : undefined}
      action={<Link className={detailStyles.primary} href={`/noah/launch?agent=${release.id}`}>自分のMacで接続・実行</Link>}
      intro={<section className={styles.notice}><p>{manifest.pricing.note}</p><p>このMacの隔離環境で実行します。購入した配布版を固定し、起動時に利用権と配布状態を再確認します。</p></section>}
      detailsLabel="配布版の照合情報"
    >
      <p>{packageKey}</p><p className={styles.digest}>{manifestSha256}</p><p className={styles.digest}>{manifest.source.artifact?.sha256}</p>
    </NoahDetailTemplate>;
  }

  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/noah/saved?tab=agents">自分のAgent</Link><Link href="/noah">マーケット</Link><Link href="/noah/purchases">購入履歴</Link></nav>
    {error ? <section className={styles.notice}><h1>配布版の利用条件を確認してください</h1><p role="alert">{error}</p><button onClick={()=>setAttempt(n=>n+1)}>再確認</button><p>購入・審査・配布の有効性を確認してから接続します。購入履歴から支払い状況を確認できます。</p></section> : <NoahLoading label="配布版と利用権を確認中…" />}
  </main>;
}
