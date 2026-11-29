'use client';

import { useEffect, useRef } from 'react';
import type { ServiceCombination } from '@/lib/noah-combinations';
import { NoahAgentPin } from './noah-agent-pin';
import NoahCombinationForm from './noah-combination-form';
import styles from './noah-pins.module.css';

function RevenueAgent({ item, initiallyOpen }: { item: ServiceCombination; initiallyOpen: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (initiallyOpen) dialog.current?.showModal();
  }, [initiallyOpen]);
  return <NoahAgentPin
    id={item.id}
    name={item.title}
    summary={item.summary}
    onSelect={() => dialog.current?.showModal()}
    meta={item.state === 'ready' ? '準備票を作る · 広告を含む場合があります' : '利用条件を確認する'}
    actions={<dialog ref={dialog} aria-label={item.title} className={styles.sheet} style={{ background: 'var(--noah-theme-panel, #fff)' }}>
      <header><h2>{item.title}</h2><button type="button" aria-label="閉じる" onClick={() => dialog.current?.close()}>×</button></header>
      <p>{item.summary}</p>
      <p>{item.note}</p>
      <ol>{item.preparation.map(step => <li key={step}>{step}</li>)}</ol>
      <ul>{item.exclusions.map(condition => <li key={condition}>{condition}</li>)}</ul>
      <NoahCombinationForm schemeId={item.id} />
      <ul>{item.references.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.note}</a></li>)}</ul>
      <p>確認日 {item.checkedAt.slice(0, 10)}。金融商品の元本や利益は保証されません。</p>
    </dialog>}
  />;
}

export default RevenueAgent;
