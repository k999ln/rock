import { engineeringInstructions, engineeringModels } from '../lib/eve-agent-engineering.ts';
import { localModel } from './noah-isolated-runtime.mjs';
import { InstallError } from './noah-source-fetch.mjs';

const running = new WeakSet();

// Compare the exact same prompts the generated Agent will send through Noah's relay.
export async function compareEngineeringModels(rules, manager, signal, infer = localModel) {
  if (running.has(manager)) throw new InstallError('このMacでモデルを比較中です。終了後にもう一度試してください。', 409);
  running.add(manager);
  try {
    const inventory = await manager.list();
    const results = [];
    for (const candidate of engineeringModels) {
      signal.throwIfAborted();
      const installed = inventory.find(row => row.id === candidate.id && (row.prepared || row.sourceAvailable));
      if (!installed) continue;
      const tag = installed.prepared ? installed.alias : installed.id;
      const validate = async () => {
        const row = (await manager.list()).find(row => row.id === installed.id);
        if (!(installed.prepared ? row?.prepared && row.alias === tag : row?.sourceAvailable))
          throw new InstallError('計測中にモデルの固定版が変わりました。', 409);
      };
      const start = performance.now();
      let passed = 0, completed = 0;
      for (const example of rules.examples) {
        signal.throwIfAborted();
        try {
          const messages = [{ role: 'system', content: engineeringInstructions(rules) }, { role: 'user', content: example.prompt }];
          const reply = await infer({ messages }, signal, fetch, candidate.id, undefined, { model: tag, validate });
          await validate();
          const choice = reply.choices[0], answer = choice.message.content;
          completed++;
          if (choice.finish_reason === 'stop' && example.includes.every(term => answer.includes(term)) &&
              example.excludes.every(term => !answer.includes(term))) passed++;
        } catch {
          signal.throwIfAborted();
          break;
        }
      }
      results.push({ model: candidate.id, digest: candidate.digest, completed, passed, total: rules.examples.length,
        durationMs: Math.round(performance.now() - start), bytes: candidate.bytes });
    }
    signal.throwIfAborted();
    const [best] = results.filter(row => row.passed === row.total)
      .sort((a, b) => a.durationMs - b.durationMs || a.bytes - b.bytes || a.model.localeCompare(b.model));
    if (!best) throw new InstallError(results.length
      ? '全例の条件を満たすモデルがありません。' + results.map(r => r.model + ' ' + r.passed + '/' + r.total + (r.completed < r.total ? '（計測未完了）' : '')).join('、')
      : '比較できる固定版がありません。Noahのモデル管理で準備してください。', 422);
    return { model: best.model, reason: 'このMacの' + results.length + '候補を比較。全' + best.total +
      '例の語句条件を満たした候補から実測時間で選択（' + (best.durationMs / 1000).toFixed(1) + '秒）。', results };
  } finally { running.delete(manager); }
}
