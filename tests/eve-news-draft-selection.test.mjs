import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { generateNewsDraft } from '../toolkits/eve-news/draft-model.mjs';
import fixture from '../toolkits/eve-news/examples/fictional-packet.json' with {type: 'json'};

const ownerPacket = { ...fixture, jobId: 'owner-job', topic: 'PRIVATE_INPUT_ONLY_FOR_WINNER',
  sources: fixture.sources.map(s => ({...s, excerpt: 'PRIVATE_EXCERPT_ONLY_FOR_WINNER'})) };
const modelInput = packet => ({topic: packet.topic, sources: packet.sources.map(s => ({
  sourceId: s.sourceId, sourceType: s.sourceType, publisherOrSpeaker: s.publisherOrSpeaker, language: s.language, excerpt: s.excerpt,
}))});
const model = (name, char) => ({name, digest: char.repeat(64), size: 500_000_000});
const goodDraft = {
  headline: '架空市議会、交通予算案の採決を延期',
  articleText: '架空市議会は交通予算案の採決を延期した。議員Aは追加見積もりを求めた。票数と次回日程は不明。',
  claimLedger: [
    {id: 'f', text: '採決を延期した', type: 'verified_fact', evidenceState: 'supported', sourceIds: ['record-1'], reason: '議事録に記載'},
    {id: 'a', text: '費用の見積もりが必要', type: 'attributed_claim', evidenceState: 'supported', sourceIds: ['statement-1'], reason: '議員Aの発言'},
  ],
  unresolvedQuestions: ['次回の採決日程はいつか'],
};

function runtime(models, onChat = () => goodDraft) {
  const events = [];
  const chats = [];
  let clock = 0;
  const options = {
    ramBytes: 16 * 1024 ** 3, now: () => clock, report: event => events.push(event),
    call: async (path, body) => {
      if (path === 'tags') return {models};
      const candidate = models.find(m => 'sha256:' + m.digest + ':local' === body.model);
      assert.ok(candidate, 'show and chat require the pinned local manifest reference');
      if (path === 'show') return {
        model_info: {'general.architecture': 'test'}, details: {format: 'gguf'}, capabilities: ['completion'],
      };
      assert.equal(path, 'chat');
      assert.match(body.messages[0].content, /Give an event date only when the excerpt explicitly dates the event/);
      const packet = JSON.parse(body.messages[1].content);
      assert.equal(body.format.properties.claimLedger.items.properties.sourceIds.items.enum.length, 2);
      chats.push({ name: candidate.name, packet });
      const result = onChat(candidate.name, packet);
      clock += candidate.duration ?? 10;
      return {model:body.model, done:true, done_reason:'stop', message:{content: JSON.stringify(result)}};
    },
  };
  return {options, events, chats};
}

void test('benchmarks fictional sources once per eligible digest, ranking quality before time, then name', async () => {
  const weak = model('fast', 'a'), best = model('best', 'b'), slower = model('slow', 'c');
  weak.duration = 5; best.duration = 30; slower.duration = 45;
  const r = runtime([weak, best, slower, {...best, name: 'duplicate-best'}], name =>
    name === 'fast' ? {...goodDraft, unresolvedQuestions: []} : goodDraft);
  const result = await generateNewsDraft(ownerPacket, undefined, r.options);
  assert.equal(result.modelProfileIdAndHash, best.name + '@' + best.digest);
  assert.equal(result.jobId, ownerPacket.jobId);
  assert.equal(result.sourceReferences[0].publishedAtOrUnknown, ownerPacket.sources[0].publishedAtOrUnknown);
  assert.equal(result.sourceReferences[0].retrievedAt, ownerPacket.sources[0].retrievedAt);
  assert.equal(result.sourceReferences[0].canonicalUrl, ownerPacket.sources[0].canonicalUrl);
  assert.equal(result.sourceReferences[0].rightsScope, ownerPacket.sources[0].rightsScope);
  assert.equal(result.reviewStatus, 'needs_human_review');
  assert.equal(result.publicationStatus, 'not_published');
  assert.equal(r.chats.length, 4);
  for (const {packet} of r.chats.slice(0, -1)) assert.deepEqual(packet, modelInput(fixture));
  assert.deepEqual(r.chats.at(-1), {name: 'best', packet: modelInput(ownerPacket)});
  assert.equal(r.events[0].excluded.duplicateDigest, 1);
  assert.equal(r.events.at(-1).elapsedMs, 30);
  assert.equal(r.events.at(-1).passed, 3);
  for (const m of [best, slower]) m.duration = 40;
  const tied = runtime([slower, best]);
  await generateNewsDraft(ownerPacket, undefined, tied.options);
  assert.equal(tied.events.at(-1).selected, 'best');
});

void test('rejects reversed claims, invented tallies and wrongly attributed claims without sending the owner packet', async () => {
  for (const wrong of [
    {...goodDraft, articleText: '採決は延期されなかった。'},
    {...goodDraft, articleText: goodDraft.articleText + '票数42票と決定した。'},
    {...goodDraft, claimLedger: goodDraft.claimLedger.map(c => ({...c, sourceIds: ['record-1', 'statement-1']}))},
    {...goodDraft, claimLedger: goodDraft.claimLedger.map(c => ({...c, sourceIds: ['not-in-packet']}))},
  ]) {
    const r = runtime([model('bad', 'a')], () => wrong);
    await assert.rejects(generateNewsDraft(ownerPacket, undefined, r.options), /no local model passed/);
    assert.equal(r.chats.length, 1);
    assert.deepEqual(r.chats[0].packet, modelInput(fixture));
    assert.equal(r.events.at(-1).passed, false);
  }
});

void test('only benchmarks three unique models of known size within the device RAM allowance', async () => {
  const small = ['a','b','c','d'].map(c => model(c, c));
  const r = runtime([
    ...small, {...model('huge', 'e'), size: 2 * 1024 ** 3}, {...model('unknown', 'f'), size: undefined},
    {...model('remote-copy', '1'), remote_model:'upstream'}, {...model('embed', '2'), capabilities:['embedding']},
    model('new:8b-cloud', '3'),
  ]);
  r.options.ramBytes = 4 * 1024 ** 3;
  await generateNewsDraft(ownerPacket, undefined, r.options);
  assert.deepEqual(r.events[0].excluded, {memoryLimit:1, unknownSize:1, remote:2, noCompletion:1, probeLimit:1});
  assert.deepEqual(r.chats.map(c => c.name), ['a', 'b', 'c', 'a']);
});

void test('an empty model environment setting keeps automatic selection', async () => {
  const r = runtime([model('local', 'a')]);
  await generateNewsDraft(ownerPacket, '', r.options);
  assert.deepEqual(r.chats.map(c => c.packet.topic), [fixture.topic, ownerPacket.topic]);
  assert.equal(r.events.at(-1).mode, 'auto');
});

void test('an explicit choice processes only the owner packet, and a missing or failing choice stops', async () => {
  const named = model('named', 'a'), other = model('other', 'b');
  const r = runtime([other, named]);
  assert.equal((await generateNewsDraft(ownerPacket, 'named', r.options)).modelProfileIdAndHash, 'named@' + named.digest);
  assert.deepEqual(r.chats, [{name:'named', packet:modelInput(ownerPacket)}]);
  assert.deepEqual(r.events, [{mode: 'explicit', selected: 'named', digest: named.digest}]);
  for (const name of ['missing', ' ']) await assert.rejects(generateNewsDraft(ownerPacket, name, r.options), /not installed locally/);
  const failing = runtime([named, other], () => ({}));
  await assert.rejects(generateNewsDraft(ownerPacket, 'named', failing.options), /claimLedger/);
  assert.deepEqual(failing.chats.map(c => c.name), ['named']);
});

void test('rejects cloud proxies, unavailable local metadata and a mismatched response identity', async () => {
  const named = model('innocent-name', 'a');
  for (const [endpoint, change, expectedChats] of [
    ['show', {remote_host:'https://ollama.com'}, 0],
    ['show', {model_info: {}}, 0],
    ['chat', {model:'other'}, 1],
    ['chat', {done_reason:'length'}, 1],
    ['chat', {remote_model:'proxied'}, 1],
  ]) {
    const r = runtime([named]);
    const original = r.options.call;
    r.options.call = async (path, body) => {
      const response = await original(path, body);
      return path === endpoint ? {...response, ...change} : response;
    };
    await assert.rejects(generateNewsDraft(ownerPacket, named.name, r.options), /local/);
    assert.equal(r.chats.length, expectedChats);
  }
});

void test('aborts on alias changes after inference or between the fixture and the actual packet', async () => {
  for (const [requested, changeOnRead] of [['chosen', 3], [undefined, 4]]) {
    const named = model('chosen', 'a');
    const r = runtime([named]);
    let inventoryReads = 0;
    const original = r.options.call;
    r.options.call = async (path, body) => {
      if (path === 'tags' && ++inventoryReads === changeOnRead) return {models: [{...named, digest:'b'.repeat(64)}]};
      return original(path, body);
    };
    await assert.rejects(generateNewsDraft(ownerPacket, requested, r.options), /local model alias changed/);
    assert.equal(r.chats.length, 1);
    if (!requested) assert.deepEqual(r.chats[0].packet, modelInput(fixture));
  }
});

void test('loopback service redirects terminate without an HTTP request to the destination', async t => {
  let calls = 0;
  t.mock.method(http, 'request', (options, callback) => {
    calls++;
    assert.equal(options.hostname, '127.0.0.1');
    assert.equal(options.port, 11434);
    assert.equal(options.agent, false);
    const response = Readable.from([]);
    response.statusCode = 307;
    response.headers = {location: 'https://example.com/unwanted'};
    const req = new EventEmitter();
    req.end = () => callback(response);
    return req;
  });
  await assert.rejects(generateNewsDraft(ownerPacket, 'named'), /HTTP 307/);
  assert.equal(calls, 1);
});
