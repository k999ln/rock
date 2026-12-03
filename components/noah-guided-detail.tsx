'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import NoahAppIcon from './noah-app-icon';
import NoahDetailTemplate from './noah-detail-template';
import overview from './noah-detail-overview.module.css';
import plain from './noah-detail-plain.module.css';
import styles from './noah-project-detail.module.css';
import type { NoahPinTopic } from '@/lib/noah-pins';

type Workspace = { id: string; label: string; content: ReactNode; fragmentKey?: string };
type Props = Omit<ComponentProps<typeof NoahDetailTemplate>, 'requestForm' | 'facts' | 'explain'> & {
  topic?: NoahPinTopic;
  facts: readonly string[];
  example?: string;
  uses?: readonly { name: string; description: string }[];
  steps?: readonly string[];
  safety?: readonly string[];
  workspace?: Workspace;
};

export default function NoahGuidedDetail({
  topic, facts, example, intro, uses, steps, safety, workspace, children, ...detail
}: Props) {
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLDivElement>(null);
  const focusRequested = useRef(false);
  const workspaceId = workspace?.id;
  const fragmentKey = workspace?.fragmentKey;

  useEffect(() => {
    if (!workspaceId) return;
    function revealFragment() {
      const fragment = window.location.hash.slice(1);
      if (fragment === workspaceId || (fragmentKey && new URLSearchParams(fragment).has(fragmentKey))) {
        focusRequested.current = true;
        setOpen(true);
      }
    }
    revealFragment();
    window.addEventListener('hashchange', revealFragment);
    return () => window.removeEventListener('hashchange', revealFragment);
  }, [workspaceId, fragmentKey]);

  function focusWorkspace() {
    section.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: 'start' });
  }

  useEffect(() => {
    if (open && focusRequested.current) {
      focusRequested.current = false;
      focusWorkspace();
    }
  }, [open]);

  function openWorkspace() {
    if (open) {
      focusWorkspace();
      return;
    }
    focusRequested.current = true;
    setOpen(true);
  }

  return <NoahDetailTemplate {...detail}
    icon={detail.icon ?? <NoahAppIcon name={detail.name} topic={topic} className={overview.appMark} />}
    action={workspace ? <button type="button" className={styles.primary} aria-expanded={open} aria-controls={workspace.id} onClick={openWorkspace}>{workspace.label}</button> : detail.action}
    facts={facts.length > 0 && <ul aria-label="利用条件">{facts.map(fact => <li key={fact}>{fact}</li>)}</ul>}
    intro={<>{intro}{example && <section className={overview.starter} aria-label="依頼例">
      <h2>依頼例</h2>
      <p>{example}</p>
      {workspace && <button type="button" className={overview.starterAction} onClick={openWorkspace}>{workspace.label}</button>}
    </section>}</>}
    requestForm={workspace && <div className={styles.toolInput} hidden={!open} id={workspace.id} ref={section} tabIndex={-1}>
      {open && workspace.content}
    </div>}
    explain={<>
      {uses?.length ? <section className={plain.section} aria-label="こんな事を頼めます">
        <h2>こんな事を頼めます</h2>
        <div className={plain.uses}>{uses.map(use => <article className={plain.use} key={use.name}><h3>{use.name}</h3><p>{use.description}</p></article>)}</div>
      </section> : null}
      {steps?.length ? <section className={plain.section} aria-label="使い方">
        <h2>使い方</h2>
        <ol className={plain.steps}>{steps.map((step, index) => <li key={index}><strong>{step}</strong></li>)}</ol>
      </section> : null}
      {safety?.length ? <section className={plain.section} aria-label="安全のために">
        <h2>安全のために</h2>
        <ul className={plain.safety}>{safety.map((note, index) => <li key={index}>{note}</li>)}</ul>
      </section> : null}
    </>}
    detailsLabel={detail.detailsLabel ?? '操作の流れと道具'}
  >{children}</NoahDetailTemplate>;
}
