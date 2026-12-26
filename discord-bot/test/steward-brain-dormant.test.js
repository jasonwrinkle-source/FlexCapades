import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DiscordBackupPoller, resolveBackupConfig,
  DEFAULT_VOICE_TOKEN_URL, DORMANT_STEWARD_ONLY, UNAVAILABLE_GROUP,
} from '../src/backup-poller.js';
import { createStewardSessionHandler } from '../src/steward-session.js';

const quiet = () => {};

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

async function startMockRoomServer() {
  const received = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; });
    req.on('end', () => {
      try { received.push(JSON.parse(raw)); } catch { received.push(raw); }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/mcp/room.php`,
    received,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}

async function waitFor(pred, timeoutMs = 1500) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (pred()) return true;
    await new Promise(r => setTimeout(r, 15));
  }
  return false;
}

const DEFAULT_CONFIG = {
  enabled: true, workerKey: 'w'.repeat(24),
  url: DEFAULT_VOICE_TOKEN_URL, channelId: 'chan-1',
  guildId: '', guildName: '', channelName: '',
  channelConfigured: true, pollMs: 2000, workerId: 'discord-dormant-1',
  // Explicitly mirror resolveBackupConfig({}) default: Steward brain OFF.
  stewardBrainEnabled: false,
};

const ASSIGN = {
  assignment_id: 'asg-dormant-1', room: 'K7QX', scope: 'whole',
  skin: 'quest', transport: 'discord', session_id: 'sess-dormant-1',
  seats: { 'seat-1': { consentGranted: true } },
  mcp_binding: { binding_id: 'bind-k7qx', host_secret: 'sec-123456' },
};

function makeDefaultPoller({ polls = [], handler = null,
  onRoomChat = null, onInterrupt = null } = {}) {
  const bodies = [];
  const typedPosts = [];
  let i = 0;
  const fetchImpl = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    bodies.push(body);
    if (body.action === 'typed_answer') {
      typedPosts.push(body);
      return {
        ok: true,
        json: async () => ({ ok: true, stored: body.typed_answers.length }),
      };
    }
    const payload = polls[Math.min(i, Math.max(0, polls.length - 1))] ||
      { ok: true, server_time: 1, assignments: [], updates: [] };
    i += 1;
    return { ok: true, json: async () => payload };
  };
  const spoken = [];
  const synced = [];
  const logs = [];
  const poller = new DiscordBackupPoller({
    config: DEFAULT_CONFIG,
    fetchImpl,
    speak: async (text, opts) => {
      spoken.push({ text, voice: opts?.voice || 'facilitator' });
      return { spoken: true };
    },
    sessionHandler: handler,
    onRoomChat: onRoomChat || (line => synced.push(line)),
    onInterrupt,
    log: (...a) => logs.push(a.join(' ')),
  });
  return { poller, spoken, synced, logs, bodies, typedPosts };
}

test('config: Steward brain is dormant by default and opt-in via env', () => {
  assert.equal(resolveBackupConfig({}).stewardBrainEnabled, false);
  assert.equal(resolveBackupConfig({
    CAPADES_STEWARD_BRAIN_ENABLED: '0',
  }).stewardBrainEnabled, false);
  assert.equal(resolveBackupConfig({
    CAPADES_STEWARD_BRAIN_ENABLED: 'false',
  }).stewardBrainEnabled, false);
  for (const val of ['1', 'true', 'YES', 'on']) {
    assert.equal(resolveBackupConfig({
      CAPADES_STEWARD_BRAIN_ENABLED: val,
    }).stewardBrainEnabled, true, `expected true for ${val}`);
  }
});

test('steward-session: brain dormant by default even if CAPADES_LLM_URL set', async () => {
  let llmCalls = 0;
  const handler = createStewardSessionHandler({
    env: { CAPADES_LLM_URL: 'https://llm.example/v1' },
    log: quiet,
    deps: {
      ...realCore(),
      makeLlm: () => async () => { llmCalls += 1; return 'should not run'; },
    },
  });
  assert.equal(handler.brainEnabled, false);
  assert.equal(handler.llmConfigured, false);
  const ctx = {
    room: 'K7QX', scope: 'whole', skin: 'quest',
    sessionId: 'sess-1', assignmentId: 'asg-1',
    seats: { 'seat-1': { consentGranted: true } },
    mcpBinding: null, stewardModel: 'byok:openai:gpt-x',
  };
  const group = await handler.answerAsk(ctx, {
    id: 'g1', seat_id: 'seat-1', audience: 'group',
    text: 'hello room?',
  });
  assert.equal(group.dormant, true);
  assert.equal(group.answerText, null);
  assert.deepEqual(group.spokenLines, []);
  assert.equal(llmCalls, 0);
  handler.close(ctx);
});

test('relayVoiceTurn: posts host_comment to room.php, holds privacy locks, buffers until mcpBinding', async () => {
  const srv = await startMockRoomServer();
  try {
    const handler = createStewardSessionHandler({
      env: { CAPADES_ROOM_API_URL: srv.url },
      log: quiet,
    });
    const ctx = {
      room: 'K7QX', scope: 'whole', skin: 'quest',
      sessionId: 'sess-1', assignmentId: 'asg-1',
      seats: {}, mcpBinding: null, stewardModel: null,
    };
    // Private scope and Veiled seats must never relay to room.php.
    assert.deepEqual(
      handler.relayVoiceTurn({ ...ctx, scope: 'private-seat-1' },
        { name: 'Jason', text: 'private thought' }),
      { ok: false, reason: 'private_scope' },
    );
    assert.deepEqual(
      handler.relayVoiceTurn(ctx,
        { name: 'Jason', text: 'veiled thought', veiled: true }),
      { ok: false, reason: 'veiled_refused' },
    );
    assert.deepEqual(
      handler.relayVoiceTurn(ctx, { name: 'Jason', text: '   ' }),
      { ok: false, reason: 'empty' },
    );

    // Before mcpBinding arrives: queued locally, no HTTP post yet.
    const queued = handler.relayVoiceTurn(ctx, {
      name: 'Jason', text: 'testing waker relay before bind',
      source: 'voice',
    });
    assert.equal(queued.ok, true);
    assert.equal(queued.relayedToRoom, false);
    assert.equal(srv.received.length, 0);

    // Binding arrives -> buffered voice turn flushes as host_comment.
    handler.updateContext({
      ...ctx,
      mcpBinding: { binding_id: 'bind-k7qx', host_secret: 'sec-123456' },
    });
    const flushed = await waitFor(() => srv.received.length === 1);
    assert.equal(flushed, true, 'buffered turn should flush on mcpBinding');
    assert.equal(srv.received[0].action, 'host_comment');
    assert.equal(srv.received[0].binding_id, 'bind-k7qx');
    assert.equal(srv.received[0].host_secret, 'sec-123456');
    assert.equal(srv.received[0].name, 'Jason');
    assert.equal(srv.received[0].text, 'testing waker relay before bind');
    assert.equal(srv.received[0].source, 'voice');
    handler.close(ctx);
  } finally {
    await srv.close();
  }
});

test('default poller: voice & Discord text relay to app feed + room.php without LLM or error speech', async () => {
  const srv = await startMockRoomServer();
  try {
    const handler = createStewardSessionHandler({
      env: { CAPADES_ROOM_API_URL: srv.url },
      log: quiet,
    });
    const interrupts = [];
    const { poller, spoken, typedPosts } = makeDefaultPoller({
      polls: [
        { ok: true, server_time: 1, assignments: [ASSIGN], updates: [] },
        { ok: true, server_time: 2, assignments: [], updates: [] },
      ],
      handler,
      onInterrupt: reason => interrupts.push(reason),
    });

    await poller.pollOnce();
    await poller.flushTypedAnswers();
    // Claim in dormant-brain mode must NOT emit a BYOK session pubkey.
    const allPostedAfterClaim = typedPosts.flatMap(p => p.typed_answers);
    assert.equal(
      allPostedAfterClaim.some(a => a.audience === 'byok_session_pubkey'),
      false,
      'no byok_session_pubkey emitted when Steward brain is dormant',
    );

    const ctx = poller.activeWholeCtx();
    // 1) Voice heard in Discord -> app voice_transcript + room.php host_comment.
    const voiceRes = await poller.handleVoice(ctx, {
      text: 'Can you hear me in Discord?',
      name: 'Jason',
      userId: '1001',
    });
    assert.equal(voiceRes.ok, true);
    assert.equal(voiceRes.dormantBrain, true);
    assert.equal(voiceRes.relayedToRoom, true);
    assert.ok(interrupts.includes('voice_barge_in'),
      'barge-in interrupt still fires on heard speech');

    // 2) Discord text -> app voice_transcript + room.php host_comment.
    const textRes = await poller.handleDiscordText(ctx, {
      text: 'Hello from Discord chat',
      name: 'Shel',
      userId: '2002',
      messageId: 'msg-900',
    });
    assert.equal(textRes.ok, true);
    assert.equal(textRes.dormantBrain, true);
    assert.equal(textRes.relayedToRoom, true);

    await poller.flushTypedAnswers();
    const transcripts = typedPosts
      .flatMap(p => p.typed_answers)
      .filter(a => a.audience === 'voice_transcript')
      .map(a => JSON.parse(a.answerText));
    assert.equal(transcripts.length, 2);
    assert.equal(transcripts[0].name, 'Jason');
    assert.equal(transcripts[0].text, 'Can you hear me in Discord?');
    assert.equal(transcripts[1].name, 'Shel (Discord)');
    assert.equal(transcripts[1].text, 'Hello from Discord chat');

    // Both turns must reach room.php as host_comment (dumb fallback waker).
    const reachedRoom = await waitFor(() => srv.received.length === 2);
    assert.equal(reachedRoom, true, 'both Discord inputs relay to room.php');
    assert.equal(srv.received[0].action, 'host_comment');
    assert.equal(srv.received[0].text, 'Can you hear me in Discord?');
    assert.equal(srv.received[1].action, 'host_comment');
    assert.equal(srv.received[1].text, 'Hello from Discord chat');

    // Zero Steward-brain replies or UNAVAILABLE_GROUP error speech!
    assert.deepEqual(spoken, []);
    handler.close(ctx);
  } finally {
    await srv.close();
  }
});

test('default poller: group/start_cue ack silently + sync chat; steward_only private notice; speak_to_room works', async () => {
  const handler = createStewardSessionHandler({ env: {}, log: quiet });
  const interrupts = [];
  const { poller, spoken, synced, typedPosts, bodies } = makeDefaultPoller({
    polls: [
      { ok: true, server_time: 1, assignments: [ASSIGN], updates: [] },
      {
        ok: true,
        server_time: 2,
        assignments: [],
        updates: [{
          room: 'K7QX', scope: 'whole', session_id: 'sess-dormant-1',
          speech_queue: [
            { id: 'sp-1', text: 'Facilitator speaking directly via speak_to_room.' },
          ],
          verbatim: { id: 'vb-1', text: 'Verbatim room line still speaks.' },
        }],
      },
      { ok: true, server_time: 3, assignments: [], updates: [] },
    ],
    handler,
    onInterrupt: reason => interrupts.push(reason),
  });

  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();

  // Room group ask: acked silently (no LLM, no interrupt, no error speech),
  // while human room chat still syncs out to Discord text.
  const grp = await poller.handleAsk(ctx, {
    id: 'ask-g1', seat_id: 'seat-1', audience: 'group',
    name: 'Jason', text: 'Typing to the room.',
  });
  assert.equal(grp.ok, true);
  assert.equal(grp.dormantBrain, true);
  assert.deepEqual(synced, [{
    name: 'Jason', text: 'Typing to the room.', origin: 'room',
  }]);
  assert.equal(interrupts.length, 0);

  // start_cue: acked silently, never speaks UNAVAILABLE_GROUP.
  const cue = await poller.handleAsk(ctx, {
    id: 'ask-cue1', seat_id: 'seat-host', audience: 'start_cue',
    text: 'Begin topic.',
  });
  assert.equal(cue.ok, true);
  assert.equal(cue.dormantBrain, true);

  // Non-deterministic steward_only: private notice, never spoken.
  const priv = await poller.handleAsk(ctx, {
    id: 'ask-p1', seat_id: 'seat-1', audience: 'steward_only',
    text: 'what do you think about this?',
  });
  assert.equal(priv.ok, true);
  assert.equal(priv.dormantBrain, true);

  // Deterministic explicit Steward "say:" still works without a brain.
  const say = await poller.handleAsk(ctx, {
    id: 'ask-say1', seat_id: 'seat-1', audience: 'steward_only',
    text: 'say: Mic check from Steward.',
  });
  assert.equal(say.pending, true);
  await Promise.allSettled([...poller.background]);

  // Flush + poll #2 delivers speech_queue & verbatim (speak_to_room path).
  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);
  await poller.pollOnce();

  const spokenTexts = spoken.map(s => s.text);
  assert.ok(spokenTexts.includes('Mic check from Steward.'),
    'explicit Steward say still speaks');
  assert.ok(spokenTexts.includes('Facilitator speaking directly via speak_to_room.'),
    'speech_queue (speak_to_room) still speaks');
  assert.ok(spokenTexts.includes('Verbatim room line still speaks.'),
    'verbatim still speaks');
  assert.ok(!spokenTexts.some(t => t.includes(UNAVAILABLE_GROUP) ||
    t.includes("hasn't reached the bot")),
    'never speaks Steward-brain unavailable error');

  const allAnswers = typedPosts.flatMap(p => p.typed_answers);
  const dormantNote = allAnswers.find(a => a.id === 'ask-p1');
  assert.ok(dormantNote, 'steward_only dormant notice posted privately');
  assert.equal(dormantNote.audience, 'steward_only');
  assert.equal(dormantNote.relayed, false);
  assert.equal(dormantNote.answerText, DORMANT_STEWARD_ONLY);

  // group + start_cue acks were sent via typed_ask_acks (either on
  // typed_answer flush or assignment_poll).
  const ackedIds = bodies.flatMap(b =>
    (b.typed_ask_acks || []).map(a => (typeof a === 'string' ? a : a.id)),
  );
  assert.ok(ackedIds.includes('ask-g1'), 'group ask acked');
  assert.ok(ackedIds.includes('ask-cue1'), 'start_cue ask acked');
  handler.close(ctx);
});

test('reactivation: CAPADES_STEWARD_BRAIN_ENABLED=1 restores Steward brain', async () => {
  let llmCalls = 0;
  const handler = createStewardSessionHandler({
    env: {
      CAPADES_STEWARD_BRAIN_ENABLED: '1',
      CAPADES_LLM_URL: 'https://llm.example/v1',
    },
    log: quiet,
    deps: {
      ...realCore(),
      makeLlm: () => async () => { llmCalls += 1; return 'Brain reactivated.'; },
    },
  });
  assert.equal(handler.brainEnabled, true);
  assert.equal(handler.llmConfigured, true);
  const ctx = {
    room: 'K7QX', scope: 'whole', skin: 'quest',
    sessionId: 'sess-1', assignmentId: 'asg-1',
    seats: { 'seat-1': { consentGranted: true } },
    mcpBinding: null, stewardModel: null,
  };
  const r = await handler.answerAsk(ctx, {
    id: 'g-react', seat_id: 'seat-1', audience: 'group',
    text: 'are you awake?',
  });
  assert.equal(llmCalls, 1);
  assert.equal(r.answerText, 'Brain reactivated.');
  handler.close(ctx);
});
