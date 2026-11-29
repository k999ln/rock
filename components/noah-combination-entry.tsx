'use client';

import Link from 'next/link';
import type { ServiceCombination } from '@/lib/noah-combinations';
import NoahDetailTemplate from './noah-detail-template';
import NoahCombinationForm from './noah-combination-form';
import styles from './noah-project-detail.module.css';

export default function RevenueAgentDetail({ item, returnHref }: { item: ServiceCombination; returnHref: string }) {
  return <NoahDetailTemplate
    id={item.id}
    name={item.title}
    summary={item.summary}
    action={<a className={styles.primary} href="#noah-revenue-input">自分の準備を確認する</a>}
    intro={<>
      <Link className={styles.back} href={returnHref}>タイムラインへ戻る</Link>
      <p>{item.note}</p>
      <ul>{item.exclusions.map(condition => <li key={condition}>{condition}</li>)}</ul>
    </>}
    requestForm={<div className={styles.toolInput} id="noah-revenue-input"><NoahCombinationForm schemeId={item.id} /></div>}
    detailsLabel="利用条件と参照資料"
  >
    <ol>{item.preparation.map(step => <li key={step}>{step}</li>)}</ol>
    <ul>{item.references.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.note}</a></li>)}</ul>
    <p>確認日 {item.checkedAt.slice(0, 10)}。金融商品の元本や利益は保証されません。</p>
  </NoahDetailTemplate>;
}
