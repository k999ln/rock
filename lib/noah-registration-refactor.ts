import { inspectNoahSource, noahModelSourceHold, noahInspectionAllowsChange, noahSensitiveSource } from './noah-source-inspection.ts';
import { refactorNoahSource, type NoahSourceProcessing } from './noah-upload-refactor.ts';

type ProcessedSource = { bytes: Uint8Array; report: NoahSourceProcessing };

// The API owns inspection, including for authenticated host receipts. A client
// cannot supply a clean Spider report or skip the check with a receipt token.
export async function refactorNoahRegistration(name: string, bytes: Uint8Array, resolve?: () => Promise<ProcessedSource>): Promise<ProcessedSource> {
  const before = await inspectNoahSource(name, bytes);
  const fallback: NoahSourceProcessing = {
    engine: 'noah-syntax-refactor/1', status: 'unsupported', validation: 'not_run', changes: [],
    originalSha256: before.sha256, sourceSha256: before.sha256,
    message: 'Spiderの確認が必要です。自動変更せず原本を保存しました。',
    spider: { before, after: before, decision: 'retained_original' },
  };
  // A receipt must still be resolved to preserve its authentication/binding and
  // existing retry contract. The local pipeline checks before calling a model.
  if (!resolve && (before.coverageLimited || noahSensitiveSource(before) || noahModelSourceHold(before))) return { bytes, report: fallback };
  const processed = resolve ? await resolve() : await refactorNoahSource(name, bytes);
  const candidate = await inspectNoahSource(name, processed.bytes);
  const changed = candidate.sha256 !== before.sha256;
  if (changed && !noahInspectionAllowsChange(before, candidate)) {
    return { bytes, report: { ...fallback, engine: processed.report.engine, status: 'failed',
      message: '変更後のSpider検査で確認が必要になりました。変更を採用せず原本を保存しました。',
      spider: { before, candidate, after: before, decision: 'retained_original' } } };
  }
  return { bytes: processed.bytes, report: { ...processed.report, originalSha256: before.sha256, sourceSha256: candidate.sha256,
    spider: { before, after: candidate, decision: changed ? 'accepted' : 'retained_original' } } };
}
