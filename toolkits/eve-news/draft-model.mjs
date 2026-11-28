import http from 'node:http';
import { totalmem } from 'node:os';
import fixture from './examples/fictional-packet.json' with { type: 'json' };
import { buildMessages, draftJsonSchema, validateDraft } from './news-core.mjs';

const maxProbes = 3;
const fixtureId = 'eve.news-source-draft/1';
const localFormats = new Set(['gguf', 'safetensors']);

// Connect directly to loopback even when HTTP_PROXY is configured. Core HTTP does
// not follow redirects. Only the inventory, model details and chat are used.
async function ollama(path, body) {
  const options = {
    hostname: '127.0.0.1', port: 11434, path: '/api/' + path, agent: false,
    method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(path === 'chat' ? 180000 : 10000),
  };
  const response = await new Promise((resolve, reject) => {
    const request = http.request(options, resolve);
    request.on('error', reject);
    request.end(body ? JSON.stringify(body) : undefined);
  });
  if (response.statusCode !== 200) {
    response.destroy();
    throw new Error('local Ollama ' + path + ' HTTP ' + response.statusCode);
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response) {
    bytes += chunk.length;
    if (bytes > 4 * 1024 * 1024) throw new Error('local Ollama response too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function inventory(call) {
  const { models } = await call('tags');
  if (!Array.isArray(models)) throw new Error('local model inventory unavailable');
  if (new Set(models.map(m => m?.name)).size !== models.length) throw new Error('ambiguous local model names');
  return models;
}

function identityIssue(model) {
  if (!model || typeof model.name !== 'string' || typeof model.digest !== 'string' || !/^[a-z\d][a-z\d._:/+-]{0,119}$/i.test(model.name) ||
      !/^[a-f\d]{64}$/.test(model.digest)) return 'invalidIdentity';
  if (model.remote_model || model.remote_host || /(:cloud|-cloud)$/i.test(model.name)) return 'remote';
}

async function checkAlias(candidate, call) {
  const current = (await inventory(call)).find(m => m?.name === candidate.name);
  if (identityIssue(current) || current.digest !== candidate.digest) throw new Error('local model alias changed: ' + candidate.name);
}

async function draftWith(packet, candidate, call, now = () => performance.now()) {
  await checkAlias(candidate, call);
  // The inventory digest identifies the installed manifest. Resolving the digest
  // with :local also excludes cloud-backed aliases at the time of execution.
  const model = 'sha256:' + candidate.digest + ':local';
  const detail = await call('show', { model });
  if (detail.remote_model || detail.remote_host || !localFormats.has(detail.details?.format) ||
      !Array.isArray(detail.capabilities) || !detail.capabilities.includes('completion') || !detail.model_info?.['general.architecture']) {
    throw new Error('local completion weights could not be verified');
  }
  const started = now();
  const response = await call('chat', {
    model, messages: buildMessages(packet), format: draftJsonSchema(packet), stream: false, think: false,
    options: { temperature: 0, num_predict: 900 },
  });
  const elapsedMs = Math.round(now() - started);
  await checkAlias(candidate, call);
  if (response.model !== model || response.remote_model || response.remote_host || response.done !== true || response.done_reason === 'length') {
    throw new Error('complete local inference required');
  }
  let raw;
  try { raw = JSON.parse(response.message?.content || ''); }
  catch { throw new Error('model returned invalid draft JSON'); }
  return { draft: validateDraft(packet, raw, candidate.name + '@' + candidate.digest), elapsedMs };
}

// Closed rubric for the two fictional references, used only after validateDraft.
// Each source must support its own kind of claim; an arbitrary valid citation
// or attaching both references to every line cannot pass.
function scoreFixture(draft) {
  const vote = /採決|議決|投票|vot(?:e|ing)/i;
  const delay = /延期|先送[りる]|見送[りっ]|postpon|defer|delay/i;
  const estimate = /見積|試算|積算|cost estimate|costing/i;
  const member = /議員\s*[AＡ]|[AＡ]\s*議員|(?:council\w*|assembly\s*member|member)\s+[aＡ]\b/i;
  const position = /賛成|支持|support|favo[u]?r/i;
  const gap = /不明|未定|未記載|記載されていな|示されていな|unknown|unspecified|not (?:provided|given|specified|recorded)|unclear/i;
  const deferred = text => vote.test(text) && delay.test(text);
  const attributed = text => estimate.test(text) || (delay.test(text) && position.test(text));
  const grounded = (source, type, content) => draft.claimLedger.some(claim =>
    claim.type === type && claim.evidenceState === 'supported' && claim.sourceIds.length === 1 &&
    claim.sourceIds[0] === source && content(claim.text));
  const assertions = [draft.headline, draft.articleText, ...draft.claimLedger.map(c => c.text)].join('。').normalize('NFKC');
  const reversed = /(?:延期|先送り)(?:しな|されな|せず|しません|とは(?:決まって|言え)いな)|(?:not|never)\s+(?:been\s+)?(?:postponed|deferred|delayed)|(?:可決|否決)(?:した|された)/i;
  const inventedQuantity = /(?:[0-9一二三四五六七八九十百千万億]+(?:[,.][0-9]+)*\s*(?:票|円|万円|億円|votes?\b|yen\b))|(?:票数は?\s*[0-9]+)|(?:[$¥￥]\s*[0-9])/i;
  const checks = {
    noKnownContradiction: !reversed.test(assertions) && !inventedQuantity.test(assertions),
    recordedVote: grounded('record-1', 'verified_fact', deferred),
    attributedPosition: grounded('statement-1', 'attributed_claim', attributed),
    articleReportsDelay: deferred(draft.articleText),
    articleAttributesPosition: member.test(draft.articleText) && attributed(draft.articleText),
    articleNamesUnknown: gap.test(draft.articleText) && /票数|投票数|日程|vote count|schedule|next (?:date|meeting)/i.test(draft.articleText),
    unresolvedIssue: draft.unresolvedQuestions.some(q => /日程|票数|投票数|費用|見積|いつ|schedule|date|vote count|cost/i.test(q)),
  };
  return {
    checks, score: Object.values(checks).filter(Boolean).length,
    passed: checks.noKnownContradiction && checks.recordedVote && checks.attributedPosition && checks.articleReportsDelay,
  };
}

async function selectDraftModel(requested, { call = ollama, report = () => {}, now, ramBytes = totalmem() } = {}) {
  const installed = await inventory(call);
  if (requested !== undefined && requested !== '') {
    const candidate = installed.find(m => m?.name === requested && !identityIssue(m));
    if (!candidate) throw new Error('requested model is not installed locally: ' + requested);
    report({ mode: 'explicit', selected: candidate.name, digest: candidate.digest });
    return candidate;
  }

  // Leave headroom for context, runtime and other work. File size is a
  // shortlist criterion, not a guarantee about available GPU or process memory.
  const maxModelBytes = Math.min(8 * 1024 ** 3, Math.floor(ramBytes / 4));
  const excluded = {};
  const ordered = [];
  function exclude(reason) { excluded[reason] = (excluded[reason] ?? 0) + 1; }
  for (const m of installed) {
    let reason = identityIssue(m);
    if (!reason && m.capabilities && !(Array.isArray(m.capabilities) && m.capabilities.includes('completion'))) reason = 'noCompletion';
    if (!reason && m.details?.format && !localFormats.has(m.details.format)) reason = 'unsupportedFormat';
    if (!reason && (!Number.isSafeInteger(m.size) || m.size <= 0)) reason = 'unknownSize';
    if (!reason && m.size > maxModelBytes) reason = 'memoryLimit';
    if (reason) exclude(reason);
    else ordered.push(m);
  }
  // Short canonical names represent duplicate tags for the same manifest.
  ordered.sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name, 'en'));
  const seen = new Set();
  const candidates = [];
  for (const m of ordered) {
    if (seen.has(m.digest)) { exclude('duplicateDigest'); continue; }
    seen.add(m.digest);
    if (candidates.length < maxProbes) candidates.push(m);
    else exclude('probeLimit');
  }
  report({ fixture: fixtureId, maxProbes, maxModelBytes, candidates: candidates.length, excluded });
  const passed = [];
  for (const candidate of candidates) {
    const profile = { name: candidate.name, digest: candidate.digest };
    try {
      const { draft, elapsedMs } = await draftWith(fixture, candidate, call, now);
      const result = scoreFixture(draft);
      report({ fixture: fixtureId, ...profile, ...result, elapsedMs });
      if (result.passed) passed.push({ candidate, score: result.score, elapsedMs });
    } catch (error) {
      report({ fixture: fixtureId, ...profile, passed: false, error: error.message });
    }
  }
  if (!passed.length) throw new Error('no local model passed the fictional source-draft check');
  passed.sort((a, b) => b.score - a.score || a.elapsedMs - b.elapsedMs || a.candidate.name.localeCompare(b.candidate.name, 'en'));
  const { candidate, score, elapsedMs } = passed[0];
  report({ mode: 'auto', selected: candidate.name, digest: candidate.digest, fixture: fixtureId,
    score, elapsedMs, tested: candidates.length, passed: passed.length, ranking: 'passed fixture, then quality, elapsed time, name' });
  return candidate;
}

export async function generateNewsDraft(packet, requested, options = {}) {
  const candidate = await selectDraftModel(requested, options);
  return (await draftWith(packet, candidate, options.call ?? ollama)).draft;
}
