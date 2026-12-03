import { NOAH_CODE_LIMIT, NOAH_SOURCE_LIMIT, noahPublicUrl, type NoahAgentManifest } from './noah-agent-upload.ts';

export type EveExistingAgent = {
  manifest: Partial<NoahAgentManifest>;
  code?: string;
  codeName?: string;
  file?: File;
  repository?: boolean;
};

/** Prepare editable input only. Never fetch, execute, grant rights, or publish. */
export function prepareEveExistingAgent(input: string, file?: File): EveExistingAgent {
  if (file) {
    if (!file.size || file.size > NOAH_SOURCE_LIMIT) throw new Error('ファイルは1バイト〜10MiBまでです。');
    return { manifest: { adapter: 'source', endpointUrl: null, name: file.name.replace(/\.[^.]+$/, '').slice(0, 100) }, file };
  }
  const value = input.trim();
  if (!value) throw new Error('既存AgentのURLかコードを貼るか、ファイルを選んでください。');
  if (/^https?:\/\/\S+$/i.test(value)) {
    const url = new URL(noahPublicUrl(value));
    const parts = url.pathname.split('/').filter(Boolean);
    const repository = url.hostname === 'github.com' && parts.length === 2 || url.hostname === 'huggingface.co' &&
      (parts.length === 2 && !['spaces', 'datasets'].includes(parts[0]) || parts.length === 3 && ['spaces', 'datasets'].includes(parts[0]));
    return { repository, manifest: { sourceUrl: url.href, name: (parts.at(-1) || url.hostname).slice(0, 100),
      adapter: repository ? 'source' : 'web', endpointUrl: repository ? null : url.href } };
  }
  const fenced = /^```(\w*)\r?\n([\s\S]*?)\r?\n```$/.exec(value);
  const code = fenced ? fenced[2] : input;
  if (new TextEncoder().encode(code).length > NOAH_CODE_LIMIT) throw new Error('貼り付けコードは64KiBまでです。');
  const extensions: Record<string, string> = { python: 'py', py: 'py', javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', tsx: 'tsx', jsx: 'jsx', json: 'json' };
  const extension = fenced ? extensions[fenced[1].toLowerCase()] || 'txt' : /^(?:from \S+ import |import \w+\s*$|(?:async )?def \w+\()/m.test(code) ? 'py' : 'ts';
  return { manifest: { adapter: 'source', endpointUrl: null }, code, codeName: `agent.${extension}` };
}
