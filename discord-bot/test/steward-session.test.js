import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStewardSessionHandler } from '../src/steward-session.js';

// These run the REAL steward-livekit session core (no LiveKit deps:
// session.js is pure, providers.js loads the SDK lazily and only for
// livekit-inference, which this adapter refuses to use).
const CTX = () => ({
  room: 'K7QX', scope: 'whole', skin: 'quest',
  sessionId: 'sess-1', assignmentId: 'asg-1',
  seats: { 'seat-1': { consentGranted: true } },
  mcpBinding: null, stewardModel: null,
});
const quiet = () => {};

test('real session core loads; verbatim collects spoken lines', async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  assert.ok(handler, 'steward-livekit core found beside discord-bot');
  assert.equal(handler.llmConfigured, false);
  const ctx = CTX();
  handler.ensure(ctx);
  const r = await handler.speakVerbatim(ctx,
    { id: 'v1', text: 'Welcome in. Tonight we map it.' });
  assert.deepEqual(r.spokenLines,
    [{ text: 'Welcome in.', voice: 'facilitator' },
     { text: 'Tonight we map it.', voice: 'facilitator' }]);
  const dup = await handler.speakVerbatim(ctx,
    { id: 'v1', text: 'Welcome in. Tonight we map it.' });
  assert.equal(dup.duplicate, true);
  handler.close(ctx);
});

test('no LLM configured and no BYOK model: unavailable (null)', async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX();
  const r = await handler.answerAsk(ctx, {
    id: 'g1', seat_id: 'seat-1', audience: 'group',
    text: 'what is this topic?' });
  assert.equal(r, null, 'poller posts its plain unavailable answer');
  handler.close(ctx);
});

test('livekit-inference provider is ignored, never loaded', async () => {
  const logs = [];
  const handler = createStewardSessionHandler({
    env: { CAPADES_LLM_PROVIDER: 'livekit-inference',
      CAPADES_LLM_URL: 'https://example.invalid/v1' },
    log: (...a) => logs.push(a.join(' ')) });
  assert.equal(handler.llmConfigured, false);
  assert.ok(logs.some(l => l.includes('inference_ignored')));
});

test('group answer spoken via collector; steward_only never collected', async () => {
  const handler = createStewardSessionHandler({
    env: { CAPADES_LLM_URL: 'https://llm.example/v1' },
    log: quiet,
    deps: {
      // Real session core, fake brain: makeLlm is the only seam.
      ...realCore(),
      makeLlm: () => async () => 'A careful answer. Two sentences.',
    },
  });
  assert.equal(handler.llmConfigured, true);
  const ctx = CTX();
  const group = await handler.answerAsk(ctx, {
    id: 'g1', seat_id: 'seat-1', audience: 'group',
    text: 'group question' });
  assert.equal(group.answerText, 'A careful answer. Two sentences.');
  assert.deepEqual(group.spokenLines,
    [{ text: 'A careful answer.', voice: 'facilitator' },
     { text: 'Two sentences.', voice: 'facilitator' }]);
  const alone = await handler.answerAsk(ctx, {
    id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
    text: 'alone question' });
  assert.equal(alone.audience, 'steward_only');
  assert.deepEqual(alone.spokenLines, [],
    'steward-alone answer produces no spoken lines');
  handler.close(ctx);
});

test('start_cue opens the room through the session core', async () => {
  const handler = createStewardSessionHandler({
    // MCP pointed at a dead local port: widget surfacing must fail
    // soft in-session, and tests must never hit the real endpoint.
    env: { CAPADES_LLM_URL: 'https://llm.example/v1',
      CAPADES_MCP_URL: 'http://127.0.0.1:9/mcp' },
    log: quiet,
    deps: { ...realCore(),
      makeLlm: () => async () =>
        'Welcome. What pulls you toward this topic?' },
  });
  const ctx = CTX();
  const r = await handler.answerAsk(ctx, {
    id: 'cue1', seat_id: 'seat-host', audience: 'start_cue',
    text: 'Begin. Topic: quest. Poles: wander vs anchor.',
    topic_id: 'xqu0001' });
  assert.equal(r.audience, 'group');
  assert.equal(r.relayed, true);
  assert.match(r.spokenLines.map(l => l.text).join(' '), /Welcome/);
  assert.ok(!r.spokenLines.map(l => l.text).join(' ')
    .includes('listening'),
    'no false listening announce: this bot does not hear');
  handler.close(ctx);
});

test('host BYOK: request posted, result ask resolves the turn', async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g1', seat_id: 'seat-1', audience: 'group',
    text: 'group question', steward_model: 'byok:openai:gpt-x' });
  await new Promise(r => setImmediate(r));
  assert.equal(requests.length, 1);
  assert.match(requests[0].payload, /"provider":"openai"/);
  const resolved = await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: 'Generated in the host browser.' });
  assert.equal(resolved.audience, 'byok_llm_result');
  const r = await pending;
  assert.equal(r.answerText, 'Generated in the host browser.');
  assert.deepEqual(r.spokenLines,
    [{ text: 'Generated in the host browser.',
       voice: 'facilitator' }]);
  handler.close(ctx);
});

test('vanilla law: sex-map skin refused at ensure', () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  assert.throws(
    () => handler.ensure({ ...CTX(), skin: 'sex' }), /vanilla/);
});

// Load the real core the same way the adapter does, for deps seams.
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
function realCore() {
  const require = createRequire(import.meta.url);
  const dir = join(dirname(fileURLToPath(import.meta.url)),
    '..', '..', 'steward-livekit', 'src');
  return {
    FacilitatorSession: require(join(dir, 'session.js')).FacilitatorSession,
    McpClient: require(join(dir, 'mcp-client.js')).McpClient,
    makeLlm: require(join(dir, 'providers.js')).makeLlm,
  };
}

test('direct Steward: capability + explicit say speak in steward voice', async () => {
  // No LLM/BYOK configured: deterministic paths must still work.
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX();
  const cap = await handler.answerAsk(ctx, {
    id: 'c1', seat_id: 'seat-1', audience: 'steward_only',
    text: 'can you speak?' });
  assert.equal(cap.audience, 'steward_only');
  assert.equal(cap.relaySpoken, true);
  assert.match(cap.answerText, /Yes, I can speak/);
  assert.equal(cap.spokenLines[0].voice, 'steward');
  const say = await handler.answerAsk(ctx, {
    id: 'c2', seat_id: 'seat-1', audience: 'steward_only',
    text: 'say: hello everyone' });
  assert.equal(say.relaySpoken, true);
  assert.deepEqual(say.spokenLines,
    [{ text: 'hello everyone', voice: 'steward' }]);
  assert.match(say.answerText, /Said aloud in my Steward voice/);
  handler.close(ctx);
});

test('BYOK partial: sentences speak live, none repeated', async () => {
  const live = [];
  const handler = createStewardSessionHandler({ env: {}, log: quiet,
    onLateSpeak: async (text, ctx, line) =>
      live.push({ text, voice: line.voice }) });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g2', seat_id: 'seat-1', audience: 'group',
    text: 'group question', steward_model: 'byok:gemini:gemini-flash-latest' });
  await new Promise(r => setImmediate(r));
  assert.equal(requests.length, 1);
  const part = await handler.answerAsk(ctx, {
    id: requests[0].id + '-p1', seat_id: 'seat-host',
    audience: 'byok_llm_partial',
    text: JSON.stringify({ for: requests[0].id,
      text: 'Here is the short answer first.' }) });
  assert.equal(part.resolved, true);
  await new Promise(r => setImmediate(r));
  assert.deepEqual(live,
    [{ text: 'Here is the short answer first.', voice: 'facilitator' }],
    'first sentence spoken before generation completes');
  await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result',
    text: 'Here is the short answer first. And the detail follows.' });
  const r = await pending;
  assert.deepEqual(r.spokenLines, [],
    'every sentence streamed live, none repeated');
  assert.equal(r.streamedLines, 2);
  handler.close(ctx);
});

test('streamed playback does not hold chain; long clause streams', async () => {
  const live = [];
  const handler = createStewardSessionHandler({ env: {}, log: quiet,
    onLateSpeak: (text, ctx, line) => {
      live.push(text); line.onEnqueued?.();
      return new Promise(() => {}); // playback never ends
    } });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const ask = id => handler.answerAsk(ctx, {
    id, seat_id: 'seat-1', audience: 'group', text: 'q ' + id,
    steward_model: 'byok:gemini:gemini-flash-latest' });
  const p1 = ask('g3');
  await new Promise(r => setImmediate(r));
  const longClause = 'This opening clause keeps going with more ' +
    'detail about the topic, and then it continues well past ' +
    'the point where speech should already have started for ' +
    'everyone listening in the room tonight.';
  await handler.answerAsk(ctx, {
    id: requests[0].id + '-p1', seat_id: 'seat-host',
    audience: 'byok_llm_partial',
    text: JSON.stringify({ for: requests[0].id, text: longClause }) });
  await new Promise(r => setImmediate(r));
  assert.ok(live.length >= 1 && live[0].length < longClause.length,
    'first clause streamed before long sentence ends');
  await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: longClause });
  const r1 = await Promise.race([p1,
    new Promise((_, rej) => setTimeout(
      () => rej(new Error('chain held by playback')), 2000))]);
  assert.ok(r1.streamedLines >= 1);
  // Next turn generates immediately despite playback pending.
  const p2 = ask('g4');
  await new Promise(r => setImmediate(r));
  assert.equal(requests.length, 2, 'second turn not queued behind speech');
  await handler.answerAsk(ctx, {
    id: requests[1].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: 'Short reply here.' });
  await p2;
  handler.close(ctx);
});

test('BYOK partial punctuation mismatch does not double-speak', async () => {
  const live = [];
  const handler = createStewardSessionHandler({ env: {}, log: quiet,
    onLateSpeak: async (text, ctx, line) =>
      live.push({ text, voice: line.voice }) });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g9', seat_id: 'seat-1', audience: 'group',
    text: 'group question', steward_model: 'byok:gemini:gemini-flash-latest' });
  await new Promise(r => setImmediate(r));
  await handler.answerAsk(ctx, {
    id: requests[0].id + '-p1', seat_id: 'seat-host',
    audience: 'byok_llm_partial',
    text: JSON.stringify({ for: requests[0].id,
      text: '**Here** is the short answer first!' }) });
  await new Promise(r => setImmediate(r));
  await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result',
    text: 'Here is the short answer first. And the detail follows.' });
  const r = await pending;
  const spoken = live.map(l => l.text).join(' ');
  assert.equal((spoken.match(/short answer first/g) || []).length, 1,
    'streamed sentence spoken once despite punctuation mismatch');
  assert.deepEqual(r.spokenLines, []);
  handler.close(ctx);
});

test('opening sentence first_unit tracks partial, not whole llm', async () => {
  const live = [];
  const handler = createStewardSessionHandler({ env: {}, log: quiet,
    onLateSpeak: async (text, ctx, line) => {
      live.push(text); line.onEnqueued?.(); } });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g10', seat_id: 'seat-1', audience: 'group',
    text: 'group question',
    steward_model: 'byok:gemini:gemini-flash-latest' });
  await new Promise(r => setImmediate(r));
  await handler.answerAsk(ctx, {
    id: requests[0].id + '-p1', seat_id: 'seat-host',
    audience: 'byok_llm_partial',
    text: JSON.stringify({ for: requests[0].id,
      text: 'Short answer first.' }) });
  await new Promise(r => setTimeout(r, 400));
  assert.deepEqual(live, ['Short answer first.'],
    'opening spoken while generation still running');
  await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result',
    text: 'Short answer first. Detail follows after.' });
  const r = await pending;
  assert.ok(r.timing.firstUnitMs < 400,
    'first_unit_ms tracks opening, not whole llm: ' +
    r.timing.firstUnitMs);
  handler.close(ctx);
});

test('BYOK repost: new id, prior id stays aliased for same turn, per-turn progress',
  async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX(); ctx.turnSeq = 7;
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g1', seat_id: 'seat-1', audience: 'group', turnSeq: 7,
    queuedAt: Date.now(),
    text: 'group question', steward_model: 'byok:openai:gpt-x' });
  await new Promise(r => setImmediate(r));
  assert.equal(requests.length, 1);
  const prog = handler.turnProgress(ctx, 7);
  assert.ok(prog.chainStartedAt, 'chain stage stamped');
  assert.equal(prog.byok.length, 1);
  assert.equal(handler.turnProgress(ctx, 8), null,
    'no stale progress for another turn');
  assert.equal(handler.retryPending(ctx, 8), 0,
    'repost never touches another turn');
  assert.equal(handler.retryPending(ctx, 7), 1);
  assert.equal(requests.length, 2);
  assert.notEqual(requests[1].id, requests[0].id,
    'repost under a new id (host dedupes handled ids)');
  assert.equal(handler.retryPending(ctx, 7), 1,
    'second repost (host never acked, 15:04)');
  assert.equal(requests.length, 3);
  assert.equal(handler.retryPending(ctx, 7), 0,
    'twice only');
  // Same turn_key: a racing result from the original id
  // resolves the turn instead of deadlocking against host
  // turn_key idempotency, and the mirrored repost id is
  // cleanly ignored once settled (no double-speak).
  const firstRes = await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: 'First reply.' });
  const dupRes = await handler.answerAsk(ctx, {
    id: requests[2].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: 'Duplicate reply.' });
  assert.equal(firstRes.resolved, true);
  assert.equal(dupRes.resolved, false);
  const r = await pending;
  assert.equal(r.answerText, 'First reply.');
  assert.ok(r.timing.chainWaitMs !== undefined);
  handler.close(ctx);
});

test('superseded queued turn skipped, chain freed', async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const ask = seq => handler.answerAsk(ctx, {
    id: 'g' + seq, seat_id: 'seat-1', audience: 'group',
    turnSeq: seq, queuedAt: Date.now(), text: 'q' + seq,
    steward_model: 'byok:openai:gpt-x' });
  ctx.turnSeq = 1;
  const p1 = ask(1);
  await new Promise(r => setImmediate(r));
  ctx.turnSeq = 2;
  const p2 = ask(2); // queued behind p1
  ctx.turnSeq = 3;
  const p3 = ask(3); // supersedes p2 before it starts
  handler.cancelPending(ctx, { tag: 1 });
  const r2 = await p2;
  assert.equal(r2.superseded, true,
    'queued superseded turn never generates');
  await new Promise(r => setImmediate(r));
  assert.equal(requests.length, 2,
    'only turn 1 and turn 3 posted BYOK requests');
  await handler.answerAsk(ctx, { id: requests[1].id,
    seat_id: 'seat-host', audience: 'byok_llm_result',
    text: 'Third reply.' });
  assert.equal((await p3).answerText, 'Third reply.');
  await p1;
  handler.close(ctx);
});

test('topic reaches voice turns and ctx updates (23:52)', async () => {
  const systems = [];
  const handler = createStewardSessionHandler({
    env: { CAPADES_LLM_URL: 'https://llm.example/v1',
      CAPADES_MCP_URL: 'http://127.0.0.1:9/mcp' },
    log: quiet,
    deps: { ...realCore(),
      makeLlm: () => async (a) => { systems.push(a.system);
        return 'On Trust, then.'; } },
  });
  const ctx = CTX();
  // Discord voice ask carrying the bound topic: prompt
  // must name it, never "none set yet".
  const r = await handler.answerAsk(ctx, {
    id: 'voice-1', seat_id: 'seat-discord-1',
    audience: 'group', voice: true,
    speaker_name: 'Jason', text: 'what is the topic?',
    topic_id: 'xqu0001',
    topic_context: 'Topic: Trust. Poles: earned / given.' });
  assert.equal(r.answerText, 'On Trust, then.');
  assert.match(systems[0], /CURRENT TOPIC \(home base/);
  assert.match(systems[0], /Topic: Trust/);
  assert.doesNotMatch(systems[0], /none set yet/);
  // Durable ctx topic (assignment row) applies on update,
  // and a later voice turn with no topic of its own
  // still prompts the bound topic.
  handler.updateContext({ ...ctx, topicId: 'xqu0023',
    topicContext: 'Topic: Superheroes.' });
  await handler.answerAsk(ctx, {
    id: 'voice-2', seat_id: 'seat-discord-1',
    audience: 'group', voice: true,
    speaker_name: 'Jason', text: 'and now?' });
  assert.match(systems[1], /Topic: Superheroes/);
  handler.close(ctx);
});

test('host ack model/thinking ride timing, cleared per turn',
  async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const ctx = CTX();
  const requests = [];
  handler.setByokPoster((c, req) => requests.push(req));
  const pending = handler.answerAsk(ctx, {
    id: 'g-ack', seat_id: 'seat-1', audience: 'group',
    text: 'group question',
    steward_model: 'byok:gemini:gemini-3.8-flash' });
  await new Promise(r => setImmediate(r));
  await handler.answerAsk(ctx, {
    id: requests[0].id + '-ack', seat_id: 'seat-host',
    audience: 'byok_llm_partial',
    text: JSON.stringify({ for: requests[0].id, ack: true,
      text: '', provider: 'gemini',
      model: 'gemini-3.8-flash', thinking: 'low',
      relay_pickup_ms: 17 }) });
  await handler.answerAsk(ctx, {
    id: requests[0].id, seat_id: 'seat-host',
    audience: 'byok_llm_result', text: 'Acked reply.' });
  const r = await pending;
  assert.equal(r.timing.provider, 'gemini');
  assert.equal(r.timing.model, 'gemini-3.8-flash');
  assert.equal(r.timing.thinking, 'low');
  assert.equal(r.timing.relayPickupMs, 17);
  handler.close(ctx);
});
