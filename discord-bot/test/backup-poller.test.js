import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DiscordBackupPoller, resolveBackupConfig, chunkForSpeech,
  DEFAULT_VOICE_TOKEN_URL, UNAVAILABLE_GROUP,
  UNAVAILABLE_STEWARD_ONLY, looksIncomplete,
} from '../src/backup-poller.js';

const CONFIG = {
  enabled: true, workerKey: 'w'.repeat(24),
  url: DEFAULT_VOICE_TOKEN_URL, channelId: 'chan-1',
  guildId: '', guildName: '', channelName: '',
  channelConfigured: true, pollMs: 2000, workerId: 'discord-test-1',
  // Opt into the dormant Steward brain for these legacy brain-path tests;
  // default transport-only behavior is covered by steward-brain-dormant.test.js.
  stewardBrainEnabled: true,
};
const ASSIGN = {
  assignment_id: 'asg-1', room: 'K7QX', scope: 'whole',
  skin: 'quest', transport: 'discord', session_id: 'sess-1',
  // LiveKit fields ride the row; the backup must ignore them.
  capability: 'livekit-cap-secret', livekit_url: 'wss://lk.example',
  seats: { 'seat-1': { consentGranted: true } },
};

// Mock feed: queue of poll payloads; records every request body.
function feed(polls, { failTypedPosts = 0 } = {}) {
  const bodies = [];
  const typedPosts = [];
  let i = 0;
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    bodies.push(body);
    if (body.action === 'typed_answer') {
      typedPosts.push(body);
      if (failTypedPosts > 0) {
        failTypedPosts -= 1;
        return { ok: false, status: 500,
          json: async () => ({ ok: false }) };
      }
      return { ok: true, json: async () => ({ ok: true,
        stored: body.typed_answers.length }) };
    }
    assert.equal(body.action, 'assignment_poll');
    const payload = polls[Math.min(i, polls.length - 1)];
    i += 1;
    if (payload instanceof Error) throw payload;
    return { ok: true, json: async () => payload };
  };
  return { fetchImpl, bodies, typedPosts,
    pollBodies: () => bodies.filter(b => b.action === 'assignment_poll') };
}
const okPoll = (extra = {}) => ({ ok: true, server_time: 1,
  assignments: [], updates: [], ...extra });

function makePoller({ polls, handler = null, failTypedPosts = 0,
  ...rest } = {}) {
  const f = feed(polls, { failTypedPosts });
  const spoken = [];
  const logs = [];
  const poller = new DiscordBackupPoller({
    config: CONFIG, fetchImpl: f.fetchImpl,
    speak: async text => { spoken.push(text); return { spoken: true }; },
    sessionHandler: handler,
    log: (...a) => logs.push(a.join(' ')),
    ...rest,
  });
  return { poller, spoken, logs, ...f };
}

test('config: defaults, channel selector forms, https enforced', () => {
  const off = resolveBackupConfig({});
  assert.equal(off.enabled, false);
  assert.equal(off.stewardBrainEnabled, false,
    'Steward brain is dormant by default');
  assert.equal(off.url, 'https://capades.io/hosted/api/voice-token.php');
  assert.equal(off.pollMs, 120);
  assert.equal(off.channelConfigured, false);
  const byId = resolveBackupConfig({ CAPADES_WORKER_KEY: 'k',
    DISCORD_VOICE_CHANNEL_ID: '123' });
  assert.equal(byId.enabled, true);
  assert.equal(byId.channelConfigured, true);
  const byName = resolveBackupConfig({ CAPADES_WORKER_KEY: 'k',
    DISCORD_GUILD_NAME: 'Townhall',
    DISCORD_VOICE_CHANNEL_NAME: 'facilitator' });
  assert.equal(byName.channelConfigured, true);
  const nameAlone = resolveBackupConfig({ CAPADES_WORKER_KEY: 'k',
    DISCORD_VOICE_CHANNEL_NAME: 'facilitator' });
  assert.equal(nameAlone.channelConfigured, false,
    'channel name without a guild is ambiguous: do not claim');
  assert.throws(() => resolveBackupConfig({
    CAPADES_VOICE_TOKEN_URL: 'http://evil.example/x' }), /https/);
});

test('poll claims worker_kind discord only; LiveKit capability ignored', async () => {
  const { poller, bodies, pollBodies } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN,
      { ...ASSIGN, assignment_id: 'asg-lk', room: 'LK99',
        transport: 'livekit' }] }),
    okPoll({ server_time: 2 }),
  ] });
  const r = await poller.pollOnce();
  assert.equal(r.started, 1);
  assert.equal(r.skipped, 1, 'livekit transport row not claimed');
  assert.equal(pollBodies()[0].worker_kind, 'discord');
  assert.deepEqual(pollBodies()[0].running_assignment_ids, []);
  assert.ok(!JSON.stringify(bodies).includes('livekit-cap-secret'),
    'capability never sent anywhere');
  assert.ok(!bodies.some(b => b.action === 'join_token'));
  // Heartbeat: next poll reports the running assignment id.
  await poller.pollOnce();
  assert.deepEqual(pollBodies()[1].running_assignment_ids, ['asg-1']);
  assert.equal(pollBodies()[1].since, 1);
});

test('verbatim spoken as written, replay deduped, long lines chunked', async () => {
  const { poller, spoken } = makePoller({ polls: [
    okPoll({ assignments: [{ ...ASSIGN,
      verbatim: { id: 'v1', text: 'Welcome in, everyone.' } }] }),
    okPoll({ server_time: 2, updates: [{ room: 'K7QX', scope: 'whole',
      session_id: 'sess-1',
      verbatim: { id: 'v1', text: 'Welcome in, everyone.' } }] }),
  ] });
  await poller.pollOnce();
  await poller.pollOnce();
  assert.deepEqual(spoken, ['Welcome in, everyone.']);
  const chunks = chunkForSpeech('Word. '.repeat(300));
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(c => c.length <= 240));
  assert.equal(chunks.join(' '), 'Word. '.repeat(300).trim());
  const first = chunkForSpeech(
    'Short opener here. ' + 'Then a much longer explanation follows ' +
    'with plenty more words to synthesize after it, yes indeed.');
  assert.ok(first[0].startsWith('Short opener here.'),
    'first chunk is the short opening group');
});

test('group + start_cue answers spoken and posted; steward_only never spoken', async () => {
  const handler = {
    ensure() {}, updateContext() {},
    async answerAsk(ctx, ask) {
      return { answerText: 'Answer to ' + ask.id,
        audience: ask.audience === 'start_cue' ? 'group' : ask.audience,
        relayed: ask.audience === 'start_cue' };
    },
  };
  const { poller, spoken, typedPosts, logs } = makePoller({ handler,
    polls: [
      okPoll({ assignments: [ASSIGN] }),
      okPoll({ server_time: 2, updates: [{ room: 'K7QX',
        scope: 'whole', session_id: 'sess-1', typed_asks: [
          { id: 'g1', seat_id: 'seat-1', audience: 'group',
            text: 'group question' },
          { id: 'cue1', seat_id: 'seat-host', audience: 'start_cue',
            text: 'begin' },
          { id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
            text: 'alone question xyzzy' },
        ] }] }),
    ] });
  await poller.pollOnce();
  await poller.pollOnce();
  assert.deepEqual(spoken, ['Answer to g1', 'Answer to cue1'],
    'steward_only answer not spoken');
  const answers = typedPosts.flatMap(p => p.typed_answers);
  const byId = Object.fromEntries(answers.map(a => [a.id, a]));
  assert.equal(byId.p1.audience, 'steward_only');
  assert.equal(byId.p1.relayed, false);
  assert.equal(byId.cue1.audience, 'group');
  assert.equal(byId.cue1.relayed, true);
  assert.ok(!logs.join('\n').includes('alone question xyzzy'),
    'steward-alone words never logged');
});

test('handler spokenLines for steward_only are suppressed (second lock)', async () => {
  const handler = { ensure() {},
    async answerAsk() {
      return { answerText: 'private words',
        spokenLines: ['private words'] };
    } };
  const { poller, spoken, typedPosts } = makePoller({ handler, polls: [
    okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
        text: 'alone' }] }] }),
  ] });
  await poller.pollOnce();
  assert.deepEqual(spoken, []);
  const priv = typedPosts.flatMap(t => t.typed_answers)
    .find(a => a.id === 'p1');
  assert.equal(priv.relayed, false);
});

test('no answer brain: plain unavailable ack+post, group spoken', async () => {
  const { poller, spoken, typedPosts } = makePoller({ polls: [
    okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'g1', seat_id: 'seat-1', audience: 'group', text: 'q' },
      { id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
        text: 'q' },
    ] }] }),
  ] });
  await poller.pollOnce();
  assert.equal(spoken.join(' '), UNAVAILABLE_GROUP);
  const byId = Object.fromEntries(
    typedPosts.flatMap(p => p.typed_answers).map(a => [a.id, a]));
  assert.equal(byId.g1.answerText, UNAVAILABLE_GROUP);
  assert.equal(byId.p1.answerText, UNAVAILABLE_STEWARD_ONLY);
  assert.equal(byId.p1.relayed, false);
});

test('duplicate ask acked, never re-answered; failed post retries', async () => {
  let answers = 0;
  const handler = { ensure() {},
    async answerAsk() { answers += 1;
      return { answerText: 'once' }; } };
  const update = okPoll({ server_time: 2, updates: [{ room: 'K7QX',
    scope: 'whole', session_id: 'sess-1', typed_asks: [
      { id: 'd1', seat_id: 'seat-1', audience: 'steward_only',
        text: 'alone once' }] }] });
  const { poller, typedPosts, pollBodies } = makePoller({ handler,
    // First failed post is the claimed-state relay; second
    // failure hits the answer chunk, which must retry.
    failTypedPosts: 2,
    polls: [okPoll({ assignments: [ASSIGN] }), update, update,
      okPoll({ server_time: 3 })] });
  await poller.pollOnce();
  await poller.pollOnce(); // first answer post fails (500)
  // Steward-alone runs off-poll now; settling it retries
  // the outbox flush, so the failed post lands on retry.
  await Promise.allSettled([...poller.background]);
  assert.equal(poller.pendingTypedAnswers.length, 0);
  // State posts ride the same outbox; count answer posts.
  const answerPosts = typedPosts.filter(t =>
    t.typed_answers.some(a => a.id === 'd1'));
  assert.ok(answerPosts.length >= 1,
    'answer posted after failed-post retries');
  await poller.pollOnce(); // replayed ask is duplicate
  assert.equal(answers, 1);
  await poller.pollOnce(); // ack rides a later poll
  const acks = pollBodies().flatMap(b => b.typed_ask_acks || []);
  assert.ok(acks.some(a => a.id === 'd1' && a.session_id === 'sess-1'));
});

test('cancelled: session dropped, onCancel fired, stays dead', async () => {
  const cancelledCtx = [];
  const { poller, spoken, pollBodies } = makePoller({
    onCancel: async ctx => cancelledCtx.push(ctx.room),
    polls: [
      okPoll({ assignments: [ASSIGN] }),
      okPoll({ server_time: 2, updates: [{ room: 'K7QX',
        scope: 'whole', assignment_id: 'asg-1', cancelled: true }] }),
      okPoll({ server_time: 3, updates: [{ room: 'K7QX',
        scope: 'whole', assignment_id: 'asg-1', session_id: 'sess-1',
        verbatim: { id: 'v9', text: 'should not speak' },
        typed_asks: [{ id: 'g9', seat_id: 'seat-1',
          audience: 'group', text: 'q' }] }] }),
      okPoll({ server_time: 4 }),
    ] });
  await poller.pollOnce();
  await poller.pollOnce();
  assert.deepEqual(cancelledCtx, ['K7QX']);
  assert.deepEqual(poller.runningAssignmentIds(), []);
  await poller.pollOnce();
  assert.deepEqual(spoken, [], 'nothing speaks after cancel');
  await poller.pollOnce();
  const repends = pollBodies()
    .flatMap(b => b.repend_assignment_ids || []);
  assert.ok(!repends.includes('asg-1'),
    'cancelled assignment is never re-pended');
});

test('update for not-running session re-pends for a fresh claim', async () => {
  const { poller, pollBodies } = makePoller({ polls: [
    okPoll({ updates: [{ room: 'K7QX', scope: 'whole',
      assignment_id: 'asg-7', session_id: 'sess-1',
      typed_asks: [{ id: 'g1', seat_id: 'seat-1',
        audience: 'group', text: 'q' }] }] }),
    okPoll({ server_time: 2 }),
  ] });
  await poller.pollOnce();
  await poller.pollOnce();
  assert.deepEqual(pollBodies()[1].repend_assignment_ids, ['asg-7']);
});

test('private scope never speaks into the configured channel', async () => {
  const { poller, spoken, typedPosts } = makePoller({ polls: [
    okPoll({ assignments: [{ ...ASSIGN, scope: 'private-seat-1',
      verbatim: { id: 'v1', text: 'private line' },
      typed_asks: [{ id: 'g1', seat_id: 'seat-1',
        audience: 'group', text: 'q' }] }] }),
  ] });
  await poller.pollOnce();
  assert.deepEqual(spoken, []);
  assert.equal(typedPosts[0].typed_answers[0].audience,
    'steward_only', 'private ask coerced to steward_only post');
});

test('sex-map skin refused, never claimed', async () => {
  const { poller, spoken } = makePoller({ polls: [
    okPoll({ assignments: [{ ...ASSIGN, skin: 'sex',
      verbatim: 'nope' }] }),
  ] });
  const r = await poller.pollOnce();
  assert.equal(r.started, 0);
  assert.deepEqual(spoken, []);
  assert.deepEqual(poller.runningAssignmentIds(), []);
});

test('single-flight: concurrent polls share one fetch; start ticks 2s', async () => {
  let fetches = 0;
  let release;
  const gate = new Promise(r => { release = r; });
  const poller = new DiscordBackupPoller({
    config: CONFIG, log: () => {},
    speak: async () => {},
    fetchImpl: async () => {
      fetches += 1;
      await gate;
      return { ok: true, json: async () => okPoll() };
    },
  });
  const a = poller.pollOnce();
  const b = poller.pollOnce();
  assert.equal(a, b);
  release();
  await a;
  assert.equal(fetches, 1);

  let intervalMs = null, tick = null;
  const poller2 = new DiscordBackupPoller({
    config: CONFIG, log: () => {}, speak: async () => {},
    fetchImpl: async () => ({ ok: true, json: async () => okPoll() }),
    setIntervalImpl: (fn, ms) => { tick = fn; intervalMs = ms;
      return { unref() {} }; },
    clearIntervalImpl: () => {},
  });
  poller2.start();
  assert.equal(intervalMs, 2000); // CONFIG pin
  assert.equal(typeof tick, 'function');
  await poller2.stop();
});

test('poll failure keeps sessions; heartbeat resumes next poll', async () => {
  const { poller, pollBodies } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN] }),
    new Error('network down'),
    okPoll({ server_time: 3 }),
  ] });
  await poller.pollOnce();
  await assert.rejects(poller.pollOnce(), /network down/);
  assert.deepEqual(poller.runningAssignmentIds(), ['asg-1']);
  await poller.pollOnce();
  assert.deepEqual(
    pollBodies().at(-1).running_assignment_ids, ['asg-1']);
});

test('BYOK ask runs off-poll; answer speaks/posts when it lands', async () => {
  let releaseAnswer;
  const handler = { ensure() {}, setByokPoster(fn) {
      this.poster = fn; },
    async answerAsk(ctx) {
      // Simulate the session asking the host browser to generate.
      this.poster(ctx, { id: 'byok-1', payload: '{"provider":"x"}' });
      await new Promise(r => { releaseAnswer = r; });
      return { answerText: 'byok answer' };
    } };
  const { poller, spoken, typedPosts } = makePoller({ handler, polls: [
    okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'g1', seat_id: 'seat-1', audience: 'group', text: 'q',
        steward_model: 'byok:openai:gpt-x' }] }] }),
  ] });
  await poller.pollOnce(); // returns without waiting for generation
  await new Promise(r => setImmediate(r));
  const posted = typedPosts.flatMap(p => p.typed_answers);
  assert.equal(posted[0].audience, 'byok_llm_request');
  assert.equal(posted[0].seat_id, 'seat-host');
  assert.deepEqual(spoken, [], 'nothing spoken before result');
  releaseAnswer();
  await Promise.allSettled([...poller.background]);
  await new Promise(r => setImmediate(r));
  assert.deepEqual(spoken, ['byok answer']);
  const all = typedPosts.flatMap(p => p.typed_answers);
  assert.ok(all.some(a => a.id === 'g1' &&
    a.answerText === 'byok answer'));
});

test('claim joins channel via onClaim before any line; private never', async () => {
  const joins = [];
  const { poller, logs } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN,
      { ...ASSIGN, assignment_id: 'asg-p', scope: 'private-seat-1' }] }),
  ], onClaim: async ctx => { joins.push(ctx.scope); } });
  await poller.pollOnce();
  assert.deepEqual(joins, ['whole'],
    'join on claim, not first spoken line; private scope refused');
  assert.ok(logs.some(l => l.includes('discord_backup_claimed')));
});

test('join failure logs plainly, claim still runs', async () => {
  const { poller, logs } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN] }),
  ], onClaim: async () => { throw new Error('no_connect_perm'); } });
  const r = await poller.pollOnce();
  assert.equal(r.started, 1);
  await Promise.allSettled([...poller.background]);
  assert.ok(logs.some(l =>
    l.includes('discord_backup_join_failed') &&
    l.includes('no_connect_perm')));
});

test('join is off-poll: slow join never blocks the poll', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  const { poller } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN] }),
  ], onClaim: async () => { await gate;
    return { channel: 'General', hearing: true }; } });
  const r = await poller.pollOnce();
  assert.equal(r.started, 1, 'poll returned while join pending');
  const ctx = poller.activeWholeCtx();
  assert.equal(ctx.joinState, 'joining');
  release();
  await Promise.allSettled([...poller.background]);
  assert.equal(ctx.joinState, 'joined');
  assert.equal(ctx.hearingAttached, true);
});

test('failed join retries on later poll until joined; state relayed', async () => {
  let attempts = 0;
  const { poller, typedPosts, logs } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN] }),
    okPoll({ assignments: [ASSIGN] }),
  ], onClaim: async () => {
    attempts += 1;
    if (attempts === 1) throw new Error('join_aborted');
    return { channel: 'General', hearing: true };
  } });
  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);
  const ctx = poller.activeWholeCtx();
  assert.equal(ctx.joinState, 'failed');
  ctx.nextJoinRetryAt = 0; // backoff elapsed
  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);
  assert.equal(attempts, 2, 're-claim/poll retries the join');
  assert.equal(ctx.joinState, 'joined');
  const states = typedPosts.flatMap(t => t.typed_answers)
    .filter(a => a.audience === 'discord_state')
    .map(a => JSON.parse(a.answerText).state);
  assert.ok(states.includes('claimed'));
  assert.ok(states.includes('join_failed'));
  assert.ok(states.includes('joined'));
  assert.ok(logs.some(l => l.includes('discord_backup_joined')));
});

test('markJoinLost rejoins and relays the gap', async () => {
  let attempts = 0;
  const { poller, typedPosts } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN] }),
  ], onClaim: async () => { attempts += 1;
    return { channel: 'General', hearing: true }; } });
  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);
  const ctx = poller.activeWholeCtx();
  assert.equal(ctx.joinState, 'joined');
  poller.markJoinLost(ctx, 'conn_disconnected');
  await Promise.allSettled([...poller.background]);
  assert.equal(attempts, 2, 'lost connection rejoins');
  assert.equal(ctx.joinState, 'joined');
  const states = typedPosts.flatMap(t => t.typed_answers)
    .filter(a => a.audience === 'discord_state')
    .map(a => JSON.parse(a.answerText).state);
  assert.ok(states.includes('join_failed'),
    'app sees the gap, not silent deafness');
});

test('refused claims name their reason (no silent gates)', async () => {
  const { poller, logs } = makePoller({ polls: [
    okPoll({ assignments: [
      { ...ASSIGN, assignment_id: 'a1', skin: null },
      { ...ASSIGN, assignment_id: 'a2', scope: 'BAD SCOPE!' },
      { assignment_id: 'a3' },
    ] }),
  ], onClaim: async () => ({}) });
  await poller.pollOnce();
  assert.ok(logs.some(l => l.includes('reason:no_skin')));
  assert.ok(logs.some(l => l.includes('reason:bad_scope')));
  assert.ok(logs.some(l =>
    l.includes('reason:no_room_or_scope')));
});

test('speak returning spoken:false is NOT relayed (heard-nothing)', async () => {
  // The 20:04 failure shape: answer generated + posted, Discord
  // heard nothing, yet relayed claimed true. A text-fallback /
  // no-listener result must post relayed:false and log the reason.
  const handler = { ensure() {},
    async answerAsk() { return { answerText: 'group answer' }; } };
  const { poller, typedPosts, logs } = makePoller({ handler,
    speak: async () => ({ spoken: false, fallback: 'text',
      reason: 'no_listener' }),
    polls: [okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        text: 'q' }] }] })] });
  await poller.pollOnce();
  const answer = typedPosts.flatMap(p => p.typed_answers)
    .find(a => a.id === 'g1');
  assert.equal(answer.relayed, false);
  assert.ok(logs.some(l =>
    l.includes('discord_backup_speak_not_spoken') &&
    l.includes('reason:no_listener')));
  assert.ok(logs.some(l =>
    l.includes('discord_backup_answer_spoken') &&
    l.includes('spoken:false')));
});

test('speak success logs chunk proof; one unit per voice run', async () => {
  const long = 'Sentence here. '.repeat(80); // ~1200 chars
  const handler = { ensure() {},
    async answerAsk() { return { answerText: long }; } };
  const chunkLens = [];
  const { poller, typedPosts, logs } = makePoller({ handler,
    speak: async text => {
      chunkLens.push(text.length);
      return { spoken: true, playingMs: 5000, listeners: 1 };
    },
    polls: [okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        text: 'q' }] }] })] });
  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);
  await poller.flushTypedAnswers();
  assert.equal(chunkLens.length, 1,
    'one speak unit; speakBackup chunks/pipelines inside');
  const answer = typedPosts.flatMap(p => p.typed_answers)
    .find(a => a.id === 'g1');
  assert.equal(answer.relayed, true);
  assert.ok(logs.some(l =>
    l.includes('discord_backup_spoke_chunk') &&
    l.includes('playing_ms:5000') && l.includes('listeners:1')));
  assert.ok(logs.some(l =>
    l.includes('discord_backup_speak_done') &&
    l.includes('spoken:true')));
});

test('handleVoice routes transcript as group voice ask', async () => {
  const handler = { answerAsk: async (ctx, ask) => {
    assert.equal(ask.voice, true);
    assert.equal(ask.audience, 'group');
    assert.match(ask.seat_id, /^seat-discord-/);
    return { answerText: 'Heard you.', spokenLines: ['Heard you.'] };
  } };
  const { poller, spoken } = makePoller({
    polls: [okPoll({ assignments: [ASSIGN] })], handler });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  assert.ok(ctx);
  await poller.handleVoice(ctx,
    { text: 'What topic is next?', userId: '12345', name: 'Jason' });
  assert.deepEqual(spoken, ['Heard you.']);
  const priv = await poller.handleVoice(
    { ...ctx, scope: 'private-x' }, { text: 'secret' });
  assert.equal(priv.ok, false);
});

test('handleVoice exact repeat inside window dropped (loop-back)', async () => {
  let calls = 0;
  const handler = { ensure() {},
    async answerAsk() { calls += 1;
      return { answerText: 'Heard you.' }; } };
  const { poller } = makePoller({
    polls: [okPoll({ assignments: [ASSIGN] })], handler });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  await poller.handleVoice(ctx,
    { text: 'same sentence here', userId: '12345',
      name: 'Jason', complete: true });
  const dup = await poller.handleVoice(ctx,
    { text: 'same sentence here', userId: '12345',
      name: 'Jason', complete: true });
  assert.equal(dup.duplicate, true);
  assert.equal(calls, 1);
});

test('explicit steward say spoken; group ask interrupts, steward-alone does not', async () => {
  const interrupts = [];
  const spokenVoices = [];
  const handler = { ensure() {},
    async answerAsk(ctx, ask) {
      if (ask.audience === 'steward_only')
        return { answerText: 'Said aloud', relaySpoken: true,
          spokenLines: [{ text: 'hello everyone',
            voice: 'steward' }] };
      return { answerText: 'group answer' };
    } };
  const { poller, spoken, typedPosts } = makePoller({ handler,
    onInterrupt: r => interrupts.push(r),
    speak: async (text, ctx, opts) => {
      spoken.push(text); spokenVoices.push(opts?.voice);
      return { spoken: true }; },
    polls: [okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
        text: 'say: hello everyone' },
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        text: 'next question' },
    ] }] })] });
  await poller.pollOnce();
  assert.deepEqual(spoken, ['hello everyone', 'group answer']);
  assert.deepEqual(spokenVoices, ['steward', 'facilitator']);
  assert.deepEqual(interrupts, ['new_ask'],
    'only the group ask interrupts room speech');
  const byId = Object.fromEntries(
    typedPosts.flatMap(x => x.typed_answers).map(a => [a.id, a]));
  assert.equal(byId.p1.relayed, false,
    'direct answer stays private even when line spoken');
});

test('voice turn posts transcript to app before answer', async () => {
  const handler = { ensure() {},
    async answerAsk() { return { answerText: 'facilitator reply' }; } };
  const { poller, typedPosts } = makePoller({ handler,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  await poller.handleVoice(ctx,
    { text: 'hello from discord', userId: '123', name: 'Jason' });
  await poller.flushTypedAnswers();
  const answers = typedPosts.flatMap(x => x.typed_answers);
  const heard = answers.find(a => a.audience === 'voice_transcript');
  assert.ok(heard, 'transcript posted for app feed');
  assert.match(heard.id, /-heard$/);
  const parsed = JSON.parse(heard.answerText);
  assert.equal(parsed.name, 'Jason');
  assert.equal(parsed.text, 'hello from discord');
  assert.ok(answers.some(a => a.audience === 'group' &&
    a.answerText === 'facilitator reply'));
  const opt = await poller.handleVoice(ctx,
    { text: 'opt out', userId: '123', name: 'Jason' });
  assert.equal(opt.optedOut, true);
});

test('interrupt supersedes pending turn: stale answer never spoken', async () => {
  let releaseFirst;
  const firstGate = new Promise(r => { releaseFirst = r; });
  let calls = 0, cancels = 0;
  const handler = { ensure() {},
    cancelPending() { cancels += 1; return 1; },
    async answerAsk(ctx, ask) {
      calls += 1;
      if (calls === 1) {
        await firstGate; // generation still pending at interrupt
        return { answerText: 'stale answer' };
      }
      return { answerText: 'fresh answer' };
    } };
  const { poller, spoken } = makePoller({ handler,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const p1 = poller.handleAsk(ctx,
    { id: 'a1', seat_id: 'seat-1', audience: 'group', text: 'one' });
  const p2 = poller.handleAsk(ctx,
    { id: 'a2', seat_id: 'seat-1', audience: 'group', text: 'wait' });
  releaseFirst();
  await Promise.allSettled([p1, p2,
    ...poller.background]);
  await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(spoken, ['fresh answer'],
    'only the interrupting answer speaks');
  assert.equal(cancels, 1,
    'only the superseded turn cancelled, not the current');
});

test('voice_choice control ask applies picker, speaks nothing', async () => {
  const picks = [];
  const { poller, spoken } = makePoller({
    polls: [okPoll({ assignments: [ASSIGN] })],
    onVoiceChoice: c => picks.push(c) });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const r = await poller.handleAsk(ctx, { id: 'vc1',
    seat_id: 'seat-1', audience: 'voice_choice',
    facilitator_voice: 'af_bella', steward_voice: 'af_kore',
    text: 'voice_choice:af_bella/af_kore' });
  assert.equal(r.control, 'voice_choice');
  assert.deepEqual(picks, [{ facilitator: 'af_bella',
    steward: 'af_kore' }]);
  assert.deepEqual(spoken, []);
});

test('claim/update payload restores brain + picked voices', async () => {
  // 2026-12-22 live break: bot rebuild/reclaim lost the
  // one-shot steward_model ask and answered brainless.
  // Server now stores brain+voices on the assignment row
  // and rides them on claim/update.
  const picks = [];
  const seen = [];
  const handler = {
    ensure() {}, updateContext(ctx) {
      seen.push(ctx.stewardModel); },
    answerAsk: async () => ({ answerText: 'ok' }),
  };
  const { poller } = makePoller({
    polls: [
      okPoll({ assignments: [{ ...ASSIGN,
        steward_model: 'byok:gemini:gemini-flash-latest',
        facilitator_voice: 'af_bella',
        steward_voice: 'af_kore' }] }),
      okPoll({ updates: [{ room: 'K7QX', scope: 'whole',
        assignment_id: 'asg-1', session_id: 'sess-1',
        steward_model: 'byok:gemini:gemini-flash-latest',
        facilitator_voice: 'af_aoede',
        steward_voice: 'af_sarah', seats: {},
        typed_asks: [] }] }),
    ],
    handler, onVoiceChoice: c => picks.push(c) });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  assert.equal(ctx.stewardModel,
    'byok:gemini:gemini-flash-latest');
  await poller.pollOnce();
  assert.deepEqual(picks, [
    { facilitator: 'af_bella', steward: 'af_kore' },
    { facilitator: 'af_aoede', steward: 'af_sarah' }]);
  assert.ok(seen.includes('byok:gemini:gemini-flash-latest'));
});

test('routed voice fragments coalesce into one reply', async () => {
  let calls = 0, seen = '';
  const handler = { ensure() {},
    async answerAsk(ctx, ask) {
      calls += 1; seen = ask.text;
      return { answerText: 'one reply',
        spokenLines: ['one reply'] };
    } };
  const { poller, spoken, logs } = makePoller({ handler,
    voiceCoalesceMs: 30,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const all = Promise.all([
    poller.handleVoice(ctx,
      { text: 'what is', userId: '123', name: 'Jason' }),
    poller.handleVoice(ctx,
      { text: 'the next', userId: '123', name: 'Jason' }),
    poller.handleVoice(ctx,
      { text: 'topic?', userId: '123', name: 'Jason' }),
  ]);
  await all;
  assert.equal(calls, 1, 'fragments must not supersede each other');
  assert.equal(seen, 'what is the next topic?');
  assert.deepEqual(spoken, ['one reply']);
  assert.ok(logs.some(l =>
    l.includes('discord_backup_voice_coalesced') &&
    l.includes('fragments:3')));
});

test('single complete utterance skips 800ms coalesce wait', async () => {
  const handler = { ensure() {},
    async answerAsk() {
      return { answerText: 'fast reply',
        spokenLines: ['fast reply'] };
    } };
  // Default voiceCoalesceMs (800): a silence-ended complete
  // utterance must flush after the 150ms grace only
  // (live 23:43 fragments:1 waited_ms:801).
  const { poller, spoken, logs } = makePoller({ handler,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const t0 = Date.now();
  await poller.handleVoice(ctx,
    { text: 'what is the next topic?', userId: '123',
      name: 'Jason', complete: true });
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 500,
    'complete utterance not debounced 800ms: ' + elapsed);
  assert.deepEqual(spoken, ['fast reply']);
  const line = logs.find(l =>
    l.includes('discord_backup_voice_coalesced'));
  assert.ok(line && line.includes('fragments:1'), line);
  const waited = Number(
    (line.match(/waited_ms:(\d+)/) || [])[1]);
  assert.ok(waited <= 250, 'waited_ms small: ' + line);
});

test('blocked turn watchdog speaks plain failure, never silence', async () => {
  const handler = { ensure() {}, cancelPending() { return 1; },
    answerAsk: () => new Promise(() => {}) }; // chain blocked
  const { poller, spoken, logs } = makePoller({ handler,
    voiceCoalesceMs: 10, turnTimeoutMs: 60,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const routed = poller.handleVoice(ctx,
    { text: 'can you hear me', userId: '123', name: 'Jason' });
  await new Promise(r => setTimeout(r, 250));
  assert.ok(spoken.some(t => /timed out/.test(t)),
    'plain failure spoken: ' + JSON.stringify(spoken));
  assert.ok(logs.some(l =>
    l.includes('discord_backup_turn_failed') &&
    l.includes('stage:generation_timeout')));
  void routed;
});

test('speech units are paragraphs, not phrases', () => {
  const short = 'Running the whole world gives you immense ' +
    'creative leverage, but sticking to one character lets ' +
    'you be genuinely surprised. When you sit down to play, ' +
    'what matters most?';
  const shortChunks = chunkForSpeech(short);
  assert.ok(shortChunks[0].length <= 120 &&
    short.startsWith(shortChunks[0].slice(0, 40)),
    'opening unit first for fast first audio');
  assert.equal(shortChunks.join(' '), short,
    'no words lost splitting opening from paragraph');
  const long = chunkForSpeech(
    'Opening sentence here for latency. ' +
    'Second sentence adds the main detail about the topic ' +
    'and keeps going with more substance for the room. ' +
    'Third sentence continues the same thought with even ' +
    'more detail so the paragraph reaches a sane size. ' +
    'Fourth sentence rounds it out before the next idea. ' +
    'Fifth sentence starts the next paragraph-sized group ' +
    'with its own detail and substance for everyone. ' +
    'Sixth sentence keeps that group going a while longer.');
  assert.ok(long[0].startsWith('Opening sentence here') &&
    long[0].length <= 160,
    'first unit is a short opening group for first audio');
  assert.ok(long.slice(1, -1).every(c => c.length >= 100),
    'later units paragraph-sized: ' + JSON.stringify(long));
  assert.ok(long.every(c => c.length <= 300));
});

test('opening unit first sentence, rest paragraph', () => {
  const reply = 'Here is the short answer first. ' +
    'Then the detail follows with enough substance to ' +
    'make the whole reply longer than a short paragraph ' +
    'unit, so first audio must not synth all of it.';
  const chunks = chunkForSpeech(reply, 300);
  assert.equal(chunks[0], 'Here is the short answer first.');
  assert.ok(chunks.length >= 2);
  assert.equal(chunks.join(' '), reply);
});

test('watchdog never fires while turn already speaking', async () => {
  const handler = {
    ensure() {}, updateContext() {},
    turnProgress: () => ({ streamedLines: 2,
      generationDone: false }),
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    voiceCoalesceMs: 10, turnTimeoutMs: 60,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleVoice(ctx,
    { text: 'can you hear me', userId: '123', name: 'Jason' });
  await new Promise(r => setTimeout(r, 250));
  assert.ok(!spoken.some(t => /timed out/.test(t)),
    'no failure line over speaking reply');
  assert.ok(logs.some(l =>
    l.includes('discord_backup_turn_speech_bound')));
});

test('steward-alone generation never blocks the poll', async () => {
  // Replies timeout root: a steward-alone BYOK ask awaited
  // inside the single-flight poll blocked delivery of its
  // own result (and group results) until the 60s timeout.
  const handler = { ensure() {},
    answerAsk(ctx, ask) {
      if (ask.audience === 'steward_only')
        return new Promise(() => {}); // generation pending
      return Promise.resolve({ answerText: 'group reply' });
    } };
  const { poller, spoken } = makePoller({ handler,
    polls: [okPoll({ assignments: [{ ...ASSIGN, typed_asks: [
      { id: 'p1', seat_id: 'seat-1', audience: 'steward_only',
        text: 'alone' },
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        text: 'group' },
    ] }] })] });
  await poller.pollOnce(); // must return despite p1 pending
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(spoken, ['group reply']);
});

test('watchdog reposts BYOK once, then reply lands', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  let retries = 0;
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: Date.now() - 50, chainStartedAt: Date.now() - 40,
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: 40, partials: 0, retried: retries > 0 }] }),
    retryPending(ctx, seq) {
      retries += 1;
      setTimeout(() =>
        release({ answerText: 'reposted reply' }), 10);
      return 1;
    },
    answerAsk: () => gate };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 100,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  await new Promise(r => setTimeout(r, 250));
  assert.equal(retries, 1, 'exactly one repost');
  assert.deepEqual(spoken, ['reposted reply'],
    'no failure line after successful repost');
  assert.ok(logs.some(l =>
    l.includes('stage:byok_repost') &&
    l.includes('chain_wait_ms:')));
});

test('watchdog names chain_blocked, ignores stale progress',
  async () => {
  const handler = { ensure() {}, cancelPending() { return 0; },
    // This turn never left the serialized chain.
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: Date.now(), chainStartedAt: null,
      streamedLines: 0, generationDone: false, byok: [] }),
    retryPending() { return 0; },
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 80,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  await new Promise(r => setTimeout(r, 250));
  assert.ok(spoken.some(t => /timed out/.test(t)));
  assert.ok(logs.some(l =>
    l.includes('stage:chain_blocked') &&
    l.includes('chain_wait_ms:') &&
    l.includes('retried:false')), logs.join('\n'));
});

test('watchdog never reposts an acked running generation',
  async () => {
  // Live 2026-12-23: repost at 12s aborted the host
  // generation and restarted it — 21.8s total, then the
  // reply repeated. Acked = running = hands off.
  let retries = 0;
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: Date.now(), chainStartedAt: Date.now(),
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: 40, partials: 0, acked: true }] }),
    retryPending() { retries += 1; return 1; },
    answerAsk: () => new Promise(r =>
      setTimeout(() => r({ answerText: 'one reply only' }), 80)) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 100,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  await new Promise(r => setTimeout(r, 250));
  assert.equal(retries, 0, 'acked generation never reposted');
  assert.deepEqual(spoken, ['one reply only']);
  assert.ok(!logs.some(l => l.includes('stage:byok_repost')));
});

test('poll cursors on since_ms/server_time_ms, not seconds',
  async () => {
  // 2026-12-23: second-granularity cursor hid same-second
  // host updates (BYOK partials) until a later-second update.
  const { poller, pollBodies } = makePoller({ polls: [
    okPoll({ server_time: 100, server_time_ms: 100400 }),
    okPoll({ server_time: 100, server_time_ms: 100600 }),
    // Older server: no server_time_ms; ms cursor holds,
    // second cursor still advances.
    okPoll({ server_time: 101 }),
  ] });
  const r1 = await poller.pollOnce();
  assert.equal(pollBodies()[0].since, 0);
  assert.equal(pollBodies()[0].since_ms, 0);
  assert.equal(r1.serverTime, 100);
  assert.equal(r1.serverTimeMs, 100400);
  const r2 = await poller.pollOnce();
  assert.equal(pollBodies()[1].since, 100);
  assert.equal(pollBodies()[1].since_ms, 100400,
    'same-second poll advances by ms, partials stay visible');
  assert.equal(r2.serverTimeMs, 100600);
  const r3 = await poller.pollOnce();
  assert.equal(pollBodies()[2].since_ms, 100600);
  assert.equal(r3.serverTime, 101);
  assert.equal(r3.serverTimeMs, 100600,
    'no server_time_ms: ms cursor not reset');
});

test('acked turn: no failure before ack+grace, acked stage after',
  async () => {
  // Jason 2026-12-23 build 0008: llm_ms 4156 yet the 20s
  // watchdog still failed acked replies — chain-wait/relay
  // pickup spent the generic bound before generation ran.
  // Host cap is 11s; acked bound is ack + 16s in prod.
  const { ACKED_GENERATION_GRACE_MS } =
    await import('../src/backup-poller.js');
  assert.equal(ACKED_GENERATION_GRACE_MS, 16000);
  const ackAt = Date.now();
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: ackAt, chainStartedAt: ackAt,
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: Date.now() - ackAt, partials: 0,
        acked: true, ackAgeMs: Date.now() - ackAt }] }),
    retryPending() { return 0; },
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 60, ackedGraceMs: 300,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  // Past the generic 60ms bound, before ack+300: silent.
  await new Promise(r => setTimeout(r, 180));
  assert.ok(!spoken.some(t => /timed out/.test(t)),
    'no failure line before ack+grace: ' +
    JSON.stringify(spoken));
  assert.ok(!logs.some(l =>
    l.includes('discord_backup_turn_failed')), logs.join('\n'));
  // After ack+grace: plain failure, acked stage named.
  await new Promise(r => setTimeout(r, 350));
  assert.ok(spoken.some(t => /timed out/.test(t)),
    'plain failure after ack+grace');
  assert.ok(logs.some(l =>
    l.includes('stage:generation_timeout_acked') &&
    l.includes('ack_age_ms:')), logs.join('\n'));
});

test('acked streaming turn never gets a failure line', async () => {
  // Partials landed = reply already speaking: even an ack
  // far past grace must not speak failure over it.
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: Date.now(), chainStartedAt: Date.now(),
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: 10000, partials: 1, acked: true,
        ackAgeMs: 10000 }] }),
    retryPending() { return 0; },
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 60, ackedGraceMs: 50,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  await new Promise(r => setTimeout(r, 250));
  assert.ok(!spoken.some(t => /timed out/.test(t)),
    'no failure line over streaming reply');
  assert.ok(!logs.some(l =>
    l.includes('generation_timeout_acked')), logs.join('\n'));
  assert.ok(logs.some(l =>
    l.includes('discord_backup_turn_speech_bound')));
});

test('turn_timing logs model/thinking from host ack', async () => {
  const handler = { ensure() {},
    answerAsk: async () => ({ answerText: 'reply',
      spokenLines: ['reply'],
      timing: { llmFirstMs: 3247, model: 'gemini-3.8-flash',
        thinking: 'low' } }) };
  const { poller, logs } = makePoller({ handler,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const r = await poller.handleAsk(ctx, { id: 'g1',
    seat_id: 'seat-1', audience: 'group', text: 'q' });
  await r.run;
  const line = logs.find(l =>
    l.includes('discord_backup_turn_timing'));
  assert.ok(line && line.includes('llm_first_ms:3247') &&
    line.includes('model:gemini-3.8-flash') &&
    line.includes('thinking:low'), line);
});

test('cursor held when an update fails to apply', async () => {
  // Jason 2026-12-23 00:32 ignoring on partial-ms-26:
  // cursor advanced on receipt, so a failed apply skipped
  // that update (typed ask / BYOK result) forever.
  const upd = { ...ASSIGN, typed_asks: [] };
  const { poller, pollBodies, logs } = makePoller({ polls: [
    okPoll({ assignments: [ASSIGN],
      server_time: 100, server_time_ms: 100400 }),
    okPoll({ updates: [upd],
      server_time: 101, server_time_ms: 101400 }),
    okPoll({ updates: [upd],
      server_time: 102, server_time_ms: 102400 }),
  ] });
  await poller.pollOnce();
  assert.equal(poller.sinceMs, 100400);
  const realApply = poller.applyUpdate.bind(poller);
  let failOnce = true;
  poller.applyUpdate = async u => {
    if (failOnce) { failOnce = false;
      throw new Error('boom'); }
    return realApply(u);
  };
  await poller.pollOnce();
  assert.equal(poller.sinceMs, 100400,
    'failed apply holds cursor for replay');
  assert.ok(logs.some(l =>
    l.includes('discord_backup_cursor_held')));
  await poller.pollOnce();
  assert.equal(pollBodies()[2].since_ms, 100400,
    'replay poll re-asks from held cursor');
  assert.equal(poller.sinceMs, 102400,
    'cursor advances after successful apply');
});

test('acked heartbeat activity extends watchdog bound', async () => {
  // Live 2026-12-23 14:39: heard, reply timed out before
  // finishing. Ack + grace alone failed a generation the
  // host was still running (migration/status precede the
  // model call). Heartbeats prove activity: deadline runs
  // from last activity; silence after it still fails.
  const t0 = Date.now();
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: t0, chainStartedAt: t0,
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: Date.now() - t0, partials: 0,
        acked: true, ackAgeMs: Date.now() - t0,
        heartbeats: 3,
        // Fresh activity for 350ms, then host goes silent.
        sinceActivityMs: Date.now() - t0 < 350
          ? 0 : Date.now() - t0 - 350 }] }),
    retryPending() { return 0; },
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 400, ackedGraceMs: 200,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  // Well past ack+200 grace, activity still fresh: silent.
  await new Promise(r => setTimeout(r, 320));
  assert.ok(!spoken.some(t => /timed out/.test(t)),
    'no failure while heartbeats land: ' +
    JSON.stringify(spoken));
  // Activity stops at 350ms; grace 200 after it: failure.
  await new Promise(r => setTimeout(r, 450));
  assert.ok(spoken.some(t => /timed out/.test(t)),
    'plain failure after activity silence');
  assert.ok(logs.some(l =>
    l.includes('stage:generation_timeout_acked') &&
    l.includes('since_activity_ms:') &&
    l.includes('heartbeats:3')), logs.join('\n'));
});


test('watchdog host_not_acked: plain named failure', async () => {
  // Live 2026-12-23 15:04: ack_age -1, heartbeats 0,
  // repost also unacked, 30s generic timeout twice.
  const handler = { ensure() {}, cancelPending() { return 0; },
    turnProgress: (ctx, seq) => ({ turnSeq: seq,
      queuedAt: Date.now(), chainStartedAt: Date.now(),
      streamedLines: 0, generationDone: false,
      byok: [{ ageMs: 40, partials: 0, acked: false,
        ackAgeMs: null, sinceActivityMs: null,
        heartbeats: 0 }] }),
    retryPending() { return 1; },
    answerAsk: () => new Promise(() => {}) };
  const { poller, spoken, logs } = makePoller({ handler,
    turnTimeoutMs: 100,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  void poller.handleAsk(ctx, { id: 'g1', seat_id: 'seat-1',
    audience: 'group', text: 'q' });
  await new Promise(r => setTimeout(r, 400));
  assert.ok(spoken.some(t =>
    /host browser never picked up/.test(t)),
    JSON.stringify(spoken));
  assert.ok(logs.some(l =>
    l.includes('stage:host_not_acked') &&
    l.includes('ack_age_ms:-1')), logs.join('\n'));
});

test('incomplete fragment holds for continuation, transcript joined', async () => {
  // Live 15:52: "if you can hear me say stapler" routed as
  // the stub "If you" (complete, 50ms grace) and the feed
  // showed only the stub.
  assert.equal(looksIncomplete('If you'), true);
  assert.equal(looksIncomplete('say stapler'), false);
  assert.equal(looksIncomplete('what is the next topic?'), false);
  let seen = '';
  const handler = { ensure() {},
    async answerAsk(ctx, ask) { seen = ask.text;
      return { answerText: 'stapler' }; } };
  const { poller, typedPosts } = makePoller({ handler,
    voiceIncompleteCoalesceMs: 60, voiceCompleteGraceMs: 5,
    polls: [okPoll({ assignments: [ASSIGN] })] });
  await poller.pollOnce();
  const ctx = poller.activeWholeCtx();
  const first = poller.handleVoice(ctx,
    { text: 'If you', userId: '123', name: 'Jason',
      complete: true });
  await new Promise(r => setTimeout(r, 20));
  const second = poller.handleVoice(ctx,
    { text: 'can hear me say stapler', userId: '123',
      name: 'Jason', complete: true });
  await Promise.all([first, second]);
  assert.equal(seen, 'If you can hear me say stapler');
  await poller.flushTypedAnswers();
  const heard = typedPosts.flatMap(x => x.typed_answers)
    .filter(a => a.audience === 'voice_transcript');
  assert.equal(heard.length, 1, 'one joined transcript');
  assert.equal(JSON.parse(heard[0].answerText).text,
    'If you can hear me say stapler');
});
