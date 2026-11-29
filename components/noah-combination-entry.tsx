'use client';

import Link from 'next/link';
import type { ServiceCombination } from '@/lib/noah-combinations';
import NoahGuidedDetail from './noah-guided-detail';
import NoahCombinationForm from './noah-combination-form';
import styles from './noah-project-detail.module.css';

export default function RevenueAgentDetail({ item, returnHref }: { item: ServiceCombination; returnHref: string }) {
  return <NoahGuidedDetail
    id={item.id}
    name={item.title}
    topic="money"
    summary={item.summary}
    overviewTitle="利用条件と、始める前の準備を確認する。"
    actionNote={item.note}
    facts={[item.state === 'ready' ? '準備票を作成できます' : '対応条件を確認', '取引や入金の操作は提供元で行う']}
    intro={<Link className={styles.back} href={returnHref}>タイムラインへ戻る</Link>}
    example="持っている口座や利用目的に合わせて、始める前に確認すべき条件を整理したい。"
    uses={[{ name: '準備票を作る', description: '目的・口座の有無などを選ぶと、確認すべき準備を整理できます。' }]}
    steps={item.preparation}
    safety={item.exclusions}
    workspace={{ id: 'noah-revenue-input', label: '準備を確認する', content: <NoahCombinationForm schemeId={item.id} /> }}
  >
    <h3>利用条件と参照資料</h3>
    <ul>{item.references.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.note}</a></li>)}</ul>
    <p>確認日 {item.checkedAt.slice(0, 10)}。金融商品の元本や利益は保証されません。</p>
  </NoahGuidedDetail>;
}
