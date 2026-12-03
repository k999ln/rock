'use client';

import { useEffect, useRef, useState } from 'react';
import example from '@/examples/eve-agent-engineering/meeting-actions.json';
import { buildEngineeringAgent, parseEngineeringRules, type EngineeringSelection } from '@/lib/eve-agent-engineering';
import { OWNER_SCOPE_HEADER } from '@/lib/owner-intent';
import styles from './noah-agent-catalog.module.css';

type Build = ReturnType<typeof buildEngineeringAgent>;
export default function EveEngineeringBuilder({ scope, canApply, compareAvailable, onUse }: { scope: string; canApply: boolean; compareAvailable: boolean; onUse: (build: Build) => void }) {
  const [source, setSource] = useState(JSON.stringify(example, null, 2));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [built, setBuilt] = useState<{ build: Build; selection: EngineeringSelection } | null>(null);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => { current.current?.abort(); }, []);
  async function generate(compare: boolean) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setPending(true); setError(''); setBuilt(null);
    try {
      let input: unknown;
      try { input = JSON.parse(source); } catch { throw new Error('設計ルールのJSONを確認してください。'); }
      const rules = parseEngineeringRules(input);
      let selection: EngineeringSelection | undefined;
      if (compare) {
        const reply = await fetch('/__noah/models/compare-agent', { method: 'POST', headers: {
          'Content-Type': 'application/json', [OWNER_SCOPE_HEADER]: scope,
        }, body: JSON.stringify(rules), signal: controller.signal, cache: 'no-store' });
        if (!reply.headers.get('content-type')?.includes('application/json')) throw new Error('本人のMacのNoahでモデルを比較できます。');
        const data = await reply.json() as { ownerScope?: string; selection?: EngineeringSelection; error?: string };
        if (!reply.ok || data.ownerScope !== scope || typeof data.selection?.model !== 'string' || typeof data.selection.reason !== 'string') throw new Error(data.error || 'モデルの比較結果を確認できませんでした。');
        selection = data.selection;
      }
      const build = buildEngineeringAgent(rules, selection);
      if (!controller.signal.aborted) setBuilt({ build, selection: build.selection });
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '生成できませんでした。');
    } finally {
      if (!controller.signal.aborted) setPending(false);
      current.current = null;
    }
  }
  return <section className={styles.notice} aria-label="設計ルールからAgentを作る">
    <h3>設計ルールからAgentを作る</h3>
    <p>会議メモの例を、自分のAgentの目的・入力・成果・合格条件に書き換えてください。</p>
    <div className={styles.fields}><label>設計ルール（JSON）<textarea rows={9} maxLength={20000} spellCheck={false} value={source} disabled={pending}
      onChange={e => { setSource(e.target.value); setBuilt(null); setError(''); }} /></label></div>
    <div className={styles.actions}>
      {compareAvailable && <button type="button" className={styles.primary} disabled={pending} onClick={() => void generate(true)}>このMacのLLMで例題を比較して生成</button>}
      <button type="button" className={styles.primary} disabled={pending} onClick={() => void generate(false)}>用途からモデルを選んで生成</button>
    </div>
    {pending && <output>モデルを比較中…</output>}
    {error && <p role="alert">{error}</p>}
    {built && <div aria-live="polite"><p><strong>{built.selection.model}</strong> · {built.selection.reason}</p>
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={() => {
        const url = URL.createObjectURL(new Blob([new Uint8Array(built.build.bytes)], { type: 'application/zip' }));
        const link = document.createElement('a'); link.href = url; link.download = built.build.name; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>ZIPをダウンロード</button>
      <button type="button" className={styles.primary} disabled={!canApply} onClick={() => onUse(built.build)}>このAgentを登録フォームに使う</button></div>
    </div>}
  </section>;
}
