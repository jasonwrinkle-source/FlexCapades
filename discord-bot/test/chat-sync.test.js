import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOM_ORIGIN_TAG, chatSyncEnabled, formatRoomLine,
  isOriginTagged, isOwnSyncMessage, isSyncableRoomLine,
  RateLimiter, resolveTextChannelName, syncChannelIds,
  isSyncChannel, NearDuplicateSyncFilter,
  SUPPRESS_NOTIFICATIONS, pickSyncDestination,
  SyncBatcher,
} from '../src/chat-sync.js';
import {
  DiscordBackupPoller, DEFAULT_VOICE_TOKEN_URL,
} from '../src/backup-poller.js';

test('formatRoomLine: [room] tag, name, truncation, empty', () => {
  assert.equal(formatRoomLine('Jason', 'hello room'),
    '[room] Jason: hello room');
  assert.equal(formatRoomLine('', 'hi'), '[room] Room: hi');
  assert.equal(formatRoomLine('  A\n B ', ' hi '),
    '[room] A B: hi');
  assert.equal(formatRoomLine('Jason', '   '), '');
  assert.equal(formatRoomLine('Jason', null), '');
  const long = formatRoomLine('Jason', 'x'.repeat(5000));
  assert.ok(long.length <= 1900, 'truncated: ' + long.length);
  assert.ok(long.startsWith('[room] Jason: xxx'));
  assert.ok(isOriginTagged(long));
  assert.ok(!isOriginTagged('Jason: hi'));
  assert.equal(ROOM_ORIGIN_TAG, '[room]');
});

test('privacy: only whole/group/non-anon/typed/room syncs', () => {
  const base = { audience: 'group', scope: 'whole' };
  assert.equal(isSyncableRoomLine(base), true);
  // Never sync: steward-alone, private, control audiences.
  for (const audience of ['steward_only', 'steward-alone',
      'private', 'byok_llm_result', 'byok_llm_partial',
      'steward_model', 'topic_context', 'voice_choice',
      'voice_transcript', 'start_cue'])
    assert.equal(isSyncableRoomLine({ ...base, audience }),
      false, audience);
  // Never sync: non-whole scopes.
  for (const scope of ['private-seat-1', 'group-a', undefined])
    assert.equal(isSyncableRoomLine({ ...base, scope }),
      false, String(scope));
  // Never sync: anonymous / Veiled.
  assert.equal(isSyncableRoomLine(
    { ...base, anonymous: true }), false);
  assert.equal(isSyncableRoomLine(
    { ...base, veiled: true }), false);
  // Never sync: voice turns, Discord-origin (echo loop).
  assert.equal(isSyncableRoomLine({ ...base, voice: true }),
    false);
  assert.equal(isSyncableRoomLine(
    { ...base, origin: 'discord' }), false);
  assert.equal(isSyncableRoomLine({}), false);
  assert.equal(isSyncableRoomLine(), false);
});

test('loop prevention: bots, own id, posted ids, [room] tag', () => {
  const posted = new Set(['111']);
  assert.equal(isOwnSyncMessage(
    { authorBot: true, authorId: '9', content: 'hi' },
    'bot1', posted), true, 'any bot ignored');
  assert.equal(isOwnSyncMessage(
    { authorBot: false, authorId: 'bot1', content: 'hi' },
    'bot1', posted), true, 'own author id ignored');
  assert.equal(isOwnSyncMessage(
    { authorBot: false, authorId: '9', content: 'hi',
      id: '111' }, 'bot1', posted), true,
    'posted id ignored');
  assert.equal(isOwnSyncMessage(
    { authorBot: false, authorId: '9',
      content: '[room] Jason: hi' }, 'bot1', posted), true,
    'origin-tagged ignored whoever relayed it');
  assert.equal(isOwnSyncMessage(
    { authorBot: false, authorId: '9', content: 'real text',
      id: '222' }, 'bot1', posted), false,
    'human message passes');
  assert.equal(isOwnSyncMessage(
    { authorBot: false, authorId: '9',
      content: 'real [room] mention mid-line' },
    'bot1', posted), false, 'tag only counts as prefix');
});

test('RateLimiter: sliding window, default 20/min', () => {
  let now = 1000000;
  const rl = new RateLimiter({ now: () => now });
  for (let i = 0; i < 20; i++)
    assert.equal(rl.allow(), true, 'allow ' + i);
  assert.equal(rl.allow(), false, '21st in a minute denied');
  now += 30000;
  assert.equal(rl.allow(), false, 'still inside window');
  now += 30001; // first hits slide out
  assert.equal(rl.allow(), true, 'window slid open');
  const small = new RateLimiter(
    { limit: 2, windowMs: 1000, now: () => now });
  assert.equal(small.allow(), true);
  assert.equal(small.allow(), true);
  assert.equal(small.allow(), false);
  now += 1001;
  assert.equal(small.allow(), true);
});

test('text channel name + enable flag resolution', () => {
  assert.equal(resolveTextChannelName(
    { DISCORD_TEXT_CHANNEL_NAME: '#Town-Hall' }, 'General'),
    'town-hall', 'env wins, normalized');
  assert.equal(resolveTextChannelName({}, 'General'),
    'general', 'voice name lowercased');
  assert.equal(resolveTextChannelName({}, 'Town Hall'),
    'town-hall');
  assert.equal(resolveTextChannelName({}, null), 'general');
  assert.equal(resolveTextChannelName(
    { env: {}, voiceChannelName: 'Lobby' }), 'lobby');
  assert.equal(chatSyncEnabled({}), true);
  assert.equal(chatSyncEnabled(
    { CAPADES_DISCORD_CHAT_SYNC: '1' }), true);
  assert.equal(chatSyncEnabled(
    { CAPADES_DISCORD_CHAT_SYNC: '0' }), false);
  assert.equal(chatSyncEnabled(
    { CAPADES_DISCORD_CHAT_SYNC: 'off' }), false);
});

// ---- poller level (same harness pattern as
// backup-poller.test.js: mock feed, record typed posts) ----
const CONFIG = {
  enabled: true, workerKey: 'w'.repeat(24),
  url: DEFAULT_VOICE_TOKEN_URL, channelId: 'chan-1',
  guildId: '', guildName: '', channelName: '',
  channelConfigured: true, pollMs: 2000,
  workerId: 'discord-test-sync',
  // Opt into dormant Steward brain for legacy sync-with-brain tests;
  // default transport-only sync is covered by steward-brain-dormant.test.js.
  stewardBrainEnabled: true,
};
const ASSIGN = {
  assignment_id: 'asg-1', room: 'K7QX', scope: 'whole',
  skin: 'quest', transport: 'discord', session_id: 'sess-1',
  seats: { 'seat-1': { consentGranted: true } },
};
function makePoller({ handler = null, onRoomChat = null } = {}) {
  const typedPosts = [];
  let polls = 0;
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (body.action === 'typed_answer') {
      typedPosts.push(body);
      return { ok: true, json: async () => ({ ok: true,
        stored: body.typed_answers.length }) };
    }
    polls += 1;
    return { ok: true, json: async () => ({ ok: true,
      server_time: polls,
      assignments: polls === 1 ? [ASSIGN] : [], updates: [] }) };
  };
  const spoken = [];
  const synced = [];
  const poller = new DiscordBackupPoller({
    config: CONFIG, fetchImpl,
    speak: async text => {
      spoken.push(text); return { spoken: true }; },
    sessionHandler: handler,
    onRoomChat: onRoomChat || (line => synced.push(line)),
    log: () => {},
  });
  return { poller, spoken, synced, typedPosts };
}
const settle = poller =>
  Promise.allSettled([...poller.background]);

test('poller: room group ask + facilitator answer sync out',
  async () => {
    const handler = { ensure() {},
      async answerAsk() {
        return { answerText: 'Facilitator reply.',
          spokenLines: [{ text: 'Facilitator reply.',
            voice: 'facilitator' }] };
      } };
    const { poller, synced } = makePoller({ handler });
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    const r = await poller.handleAsk(ctx,
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        name: 'Jason', text: 'hello from the room' });
    await r.run;
    assert.deepEqual(synced, [
      { name: 'Jason', text: 'hello from the room',
        origin: 'room' },
      { name: 'Facilitator', text: 'Facilitator reply.',
        origin: 'room' },
    ]);
    // Replay of the same ask id never re-syncs.
    const dup = await poller.handleAsk(ctx,
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        name: 'Jason', text: 'hello from the room' });
    assert.equal(dup.duplicate, true);
    assert.equal(synced.length, 2);
  });

test('poller: steward_only / anonymous / voice never sync',
  async () => {
    const handler = { ensure() {},
      async answerAsk(ctx, ask) {
        return { answerText: 'answer ' + ask.id };
      } };
    const { poller, synced, spoken } = makePoller({ handler });
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    await poller.handleAsk(ctx,
      { id: 'p1', seat_id: 'seat-1',
        audience: 'steward_only', name: 'Jason',
        text: 'alone words' });
    await settle(poller);
    const anon = await poller.handleAsk(ctx,
      { id: 'g2', seat_id: 'seat-1', audience: 'group',
        anonymous: true, name: 'Jason',
        text: 'veiled words' });
    await anon.run;
    const voice = await poller.handleAsk(ctx,
      { id: 'g3', seat_id: 'seat-1', audience: 'group',
        voice: true, speaker_name: 'Jason',
        text: 'spoken words' });
    await voice.run;
    // Only the two group ANSWERS sync (facilitator lines);
    // no ask text crosses, steward-alone nothing at all.
    assert.ok(synced.every(l => l.name === 'Facilitator'),
      JSON.stringify(synced));
    assert.ok(!JSON.stringify(synced).includes('alone words'));
    assert.ok(!JSON.stringify(synced).includes('veiled words'));
    assert.ok(!JSON.stringify(synced).includes('spoken words'));
    assert.ok(!spoken.join(' ').includes('alone'));
  });

test('poller: Discord text -> transcript + ask, no echo back',
  async () => {
    const seen = [];
    const handler = { ensure() {},
      async answerAsk(ctx, ask) {
        seen.push(ask);
        return { answerText: 'Answer for Discord.',
          spokenLines: ['Answer for Discord.'] };
      } };
    const { poller, synced, typedPosts } =
      makePoller({ handler });
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    const r = await poller.handleDiscordText(ctx,
      { text: 'hi from discord text', name: 'Shel',
        userId: '4242', messageId: '9001' });
    await r.run;
    await poller.flushTypedAnswers();
    // Transcript posted for the app feed, attributed.
    const answers = typedPosts.flatMap(p => p.typed_answers);
    const heard = answers.find(
      a => a.audience === 'voice_transcript');
    assert.ok(heard, 'transcript posted');
    const parsed = JSON.parse(heard.answerText);
    assert.equal(parsed.name, 'Shel (Discord)');
    assert.equal(parsed.text, 'hi from discord text');
    // Ask routed as group, origin discord, not voice.
    assert.equal(seen.length, 1);
    assert.equal(seen[0].audience, 'group');
    assert.equal(seen[0].origin, 'discord');
    assert.equal(seen[0].voice, false);
    assert.match(seen[0].seat_id, /^seat-discord-4242$/);
    // No echo of the Discord line back out; only the
    // facilitator answer syncs to Discord text.
    assert.deepEqual(synced, [
      { name: 'Facilitator', text: 'Answer for Discord.',
        origin: 'room' }]);
    // Same Discord message id deduped per ctx.
    const dup = await poller.handleDiscordText(ctx,
      { text: 'hi from discord text', name: 'Shel',
        userId: '4242', messageId: '9001' });
    assert.equal(dup.duplicate, true);
    assert.equal(seen.length, 1);
    // Non-whole scope refused outright.
    const priv = await poller.handleDiscordText(
      { ...ctx, scope: 'private-seat-1' },
      { text: 'secret', name: 'Shel', messageId: '9002' });
    assert.equal(priv.ok, false);
    const grp = await poller.handleDiscordText(
      { ...ctx, scope: 'group-a' },
      { text: 'subgroup', name: 'Shel', messageId: '9003' });
    assert.equal(grp.ok, false);
  });

test('poller: onRoomChat failure never breaks speech/asks',
  async () => {
    const handler = { ensure() {},
      async answerAsk() {
        return { answerText: 'still spoken' }; } };
    const { poller, spoken } = makePoller({ handler,
      onRoomChat: () => { throw new Error('discord down'); } });
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    const r = await poller.handleAsk(ctx,
      { id: 'g1', seat_id: 'seat-1', audience: 'group',
        name: 'Jason', text: 'hello' });
    await r.run;
    assert.deepEqual(spoken, ['still spoken']);
  });

test('sync channels: text + voice integrated chat both', () => {
  // Live 2026-12-23 00:50: typed in General voice chat,
  // handler matched only #general text id, silent drop.
  assert.deepEqual(syncChannelIds('111', '222'),
    ['111', '222']);
  assert.deepEqual(syncChannelIds('111', '111'), ['111']);
  assert.deepEqual(syncChannelIds(null, '222'), ['222']);
  assert.equal(isSyncChannel('222', '111', '222'), true,
    'voice channel chat accepted');
  assert.equal(isSyncChannel('111', '111', '222'), true);
  assert.equal(isSyncChannel('333', '111', '222'), false);
  assert.equal(isSyncChannel(null, '111', '222'), false);
});

test('poller: Discord text logs received/posted counts',
  async () => {
    const logs = [];
    const handler = { ensure() {},
      async answerAsk() {
        return { answerText: 'ok',
          spokenLines: ['ok'] }; } };
    const { poller } = makePoller({ handler });
    poller.log = (...a) => logs.push(a.join(' '));
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    await poller.handleDiscordText(ctx,
      { text: 'hello app', name: 'Jason',
        userId: '1', messageId: '7001' });
    assert.ok(logs.some(l =>
      l.includes('discord_chat_sync_received') &&
      l.includes('K7QX') && l.includes('whole')),
      logs.join('\n'));
    assert.ok(logs.some(l =>
      l.includes('discord_chat_sync_posted')),
      logs.join('\n'));
    assert.ok(!logs.join(' ').includes('hello app'),
      'words never logged');
  });

test('poller: no session_id -> chat_sync_failed named',
  async () => {
    const logs = [];
    const handler = { ensure() {},
      async answerAsk() {
        return { answerText: 'ok',
          spokenLines: ['ok'] }; } };
    const { poller } = makePoller({ handler });
    poller.log = (...a) => logs.push(a.join(' '));
    await poller.pollOnce();
    const ctx = poller.activeWholeCtx();
    ctx.sessionId = null;
    await poller.handleDiscordText(ctx,
      { text: 'lost?', name: 'Jason',
        userId: '1', messageId: '7002' });
    assert.ok(logs.some(l =>
      l.includes('discord_chat_sync_failed') &&
      l.includes('session:MISSING')), logs.join('\n'));
    assert.ok(logs.some(l =>
      l.includes('discord_backup_typed_unroutable')),
      logs.join('\n'));
  });


test('sync filter: partial+final near-duplicate mirrors remainder only', () => {
  const f = new NearDuplicateSyncFilter({ windowMs: 45000 });
  assert.equal(f.filter('Facilitator',
    'That sounds like a real turning point for you.').text,
    'That sounds like a real turning point for you.');
  const second = f.filter('Facilitator',
    'That sounds like a genuine turning point for you. ' +
    'What changed first?');
  assert.equal(second.text, 'What changed first?');
  assert.equal(second.dropped.length, 1);
  // Whole near-duplicate drops entirely; other speaker unaffected.
  assert.equal(f.filter('Facilitator',
    'What changed first?').text, null);
  assert.equal(f.filter('Jason',
    'What changed first?').text, 'What changed first?');
});


test('silent single-destination batched mirror (ping fix)', () => {
  assert.equal(SUPPRESS_NOTIFICATIONS, 4096);
  const text = { id: 't', send() {} };
  const voice = { id: 'v', send() {} };
  assert.equal(pickSyncDestination(text, voice), voice);
  assert.equal(pickSyncDestination(text, null), text);
  assert.equal(pickSyncDestination(null, null), null);
  const flushed = [];
  let timerFn = null;
  const b = new SyncBatcher({ windowMs: 1500,
    onFlush: lines => flushed.push(lines),
    setTimer: fn => { timerFn = fn; return 1; },
    clearTimer: () => {} });
  b.add('[room] Facilitator: one');
  b.add('[room] Facilitator: two');
  assert.equal(flushed.length, 0, 'burst held for batch');
  timerFn();
  assert.deepEqual(flushed,
    [['[room] Facilitator: one',
      '[room] Facilitator: two']],
    'one Discord message per burst');
});
