import { inspectProgram, MAX_PROGRAM_BYTES, type ProgramFinding, type ProgramLanguage } from '../toolkits/spider-guard/program-inspector.mjs';
import { noahSha256 } from './noah-agent-upload.ts';
import { readNoahArchive } from './noah-source-archive.ts';
import { inspectModelArtifact, inspectModelConfiguration } from '../toolkits/spider-guard/model-inspector.mjs';

export type NoahSourceInspection = {
  engine: 'spider-upload/1';
  sha256: string;
  state: 'no_findings' | 'needs_review' | 'incomplete';
  coverageLimited: boolean;
  counts: { secret: number; personal: number; code: number; total: number };
  files: { name: string; state: string; reason?: string }[];
  findings: (ProgramFinding & { file: string })[];
};
export type NoahSpiderProcessing = {
  before: NoahSourceInspection;
  after: NoahSourceInspection;
  candidate?: NoahSourceInspection;
  decision: 'accepted' | 'retained_original';
};

const MAX_TOTAL_BYTES = 1024 * 1024;
const MAX_FINDINGS = 200;
function language(name: string): ProgramLanguage | null {
  if (/\.(?:[cm]?[jt]s|jsx|tsx)$/i.test(name)) return 'javascript';
  if (/\.py$/i.test(name)) return 'python';
  if (/\.(?:json|md|txt|ya?ml|toml|ini|cfg|csv|xml|lock)$/i.test(name) || /(?:^|\/)(?:LICENSE|NOTICE|Dockerfile|\.env(?:\..*)?)$/i.test(name)) return 'text';
  return null;
}

// Read-only and bounded. The uploaded program, dependencies and configuration
// are never executed. No matched values or source snippets enter this report.
export async function inspectNoahSource(name: string, bytes: Uint8Array): Promise<NoahSourceInspection> {
  const result: NoahSourceInspection = { engine: 'spider-upload/1', sha256: await noahSha256(bytes), state: 'no_findings', coverageLimited: false,
    counts: { secret: 0, personal: 0, code: 0, total: 0 }, files: [], findings: [] };
  const incomplete = (file: string, reason: string) => {
    result.coverageLimited = true;
    result.files.push({ name: file, state: 'incomplete', reason });
  };
  try {
    const files = /\.zip$/i.test(name) ? readNoahArchive(bytes) : [{ name, bytes }];
    let total = 0;
    for (const file of files) {
      if (file.name.endsWith('/')) continue;
      const lang = language(file.name);
      total += file.bytes.length;
      const append = (findings: ProgramFinding[]) => {
        for (const finding of findings.slice(0, MAX_FINDINGS - result.findings.length)) {
          result.findings.push({ ...finding, file: file.name });
          result.counts[finding.kind]++; result.counts.total++;
        }
      };
      const artifacts = inspectModelArtifact(file.name, file.bytes);
      if (artifacts.length) { append(artifacts); incomplete(file.name, 'モデル・実行ファイルはコード整理で実行せず、専用の検査が必要です。'); continue; }
      if (file.bytes.length > MAX_PROGRAM_BYTES || total > MAX_TOTAL_BYTES || result.findings.length >= MAX_FINDINGS) {
        incomplete(file.name, '検査の容量・検知件数の上限を超えています。'); continue;
      }
      // Unknown UTF-8 formats still receive secret/PII checks. Code coverage
      // remains incomplete, so unsupported code cannot be silently adopted.
      let source: string;
      try { source = new TextDecoder('utf-8', { fatal: true }).decode(file.bytes); }
      catch { incomplete(file.name, 'UTF-8として読み取れません。'); continue; }
      if (source.includes('\0') || /\.zip$/i.test(file.name)) { incomplete(file.name, 'バイナリ・入れ子のZIPは検査対象外です。'); continue; }
      append(inspectModelConfiguration(file.name, source));
      const report = inspectProgram(source, { language: lang ?? 'text' });
      const findings = report.findings.slice(0, MAX_FINDINGS - result.findings.length);
      for (const finding of findings) {
        result.findings.push({ ...finding, file: file.name });
        result.counts[finding.kind]++; result.counts.total++;
      }
      if (!lang || report.coverageLimited || findings.length < report.findings.length) {
        incomplete(file.name, !lang ? 'この言語のコード検査は未対応です。秘密・個人情報候補だけを検査しました。' : '行数・検知件数の上限により全体を検査できません。');
      } else result.files.push({ name: file.name, state: report.state });
    }
    if (!result.files.length) incomplete(name, '検査するファイルがありません。');
  } catch { incomplete(name, 'ファイルの形式・検査結果を確認できません。'); }
  result.state = result.coverageLimited ? 'incomplete' : result.counts.total ? 'needs_review' : 'no_findings';
  return result;
}

export function noahSensitiveSource(report: NoahSourceInspection) {
  return report.counts.secret > 0 || report.counts.personal > 0;
}

export function noahModelSourceHold(report: NoahSourceInspection) {
  return report.findings.some(finding => finding.rule.startsWith('model.'));
}

// Comparing per-file rule counts avoids treating shifted line numbers as new
// findings. A reduction in one rule never conceals an increase in another.
export function noahInspectionAllowsChange(before: NoahSourceInspection, after: NoahSourceInspection) {
  if (before.coverageLimited || after.coverageLimited || noahSensitiveSource(before) || noahSensitiveSource(after) || noahModelSourceHold(before) || noahModelSourceHold(after)) return false;
  const counts = (report: NoahSourceInspection) => {
    const map = new Map<string, number>();
    for (const f of report.findings) {
      const key = JSON.stringify([f.file, f.rule, f.kind, f.severity]);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  };
  const baseline = counts(before);
  return [...counts(after)].every(([key, count]) => count <= (baseline.get(key) ?? 0));
}
