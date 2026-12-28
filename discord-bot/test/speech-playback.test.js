import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  BACKUP_SPEECH_VERSION, countListeners, waitForListener,
  botAudibilityBlockers, playAndWait, PlaybackError,
  UnheardLineQueue, minPlayingMs, maxPlayingMs,
  RecentSpeechDedupe, mergeTinyChunks, padWavSilence,
  redactVoiceDebug, stripStreamedPrefix, StreamCoalescer,
  wavDurationMs, nearDuplicateSentence,
} from '../src/speech-playback.js';

const human = (id, voice = {}) => ({ id, user: { id, bot: false },
  voice: { selfDeaf: false, serverDeaf: false, ...voice } });
const bot = id => ({ id, user: { id, bot: true }, voice: {} });

test('speech build stamp exists for old-zip detection', () => {
  assert.match(BACKUP_SPEECH_VERSION, /2026-12-23-endpoint-hold-40/);
});

test('listeners: bots and deafened humans cannot hear', () => {
  const snap = countListeners(
    [bot('b1'), human('jason'), human('deaf', { selfDeaf: true }),
     human('sdeaf', { serverDeaf: true })], { botId: 'b1' });
  assert.deepEqual(
    [snap.humans, snap.deafenedHumans, snap.listeners, snap.heard],
    [3, 2, 1, true]);
  // Muted humans named in hearing status: speaking_events:0
  // + humans_muted:1 = mic muted, not a dead receiver.
  assert.equal(countListeners(
    [human('jason', { selfMute: true })]).mutedHumans, 1);
  assert.equal(countListeners(
    [human('jason')]).mutedHumans, 0);
  const empty = countListeners([bot('b1')], { botId: 'b1' });
  assert.equal(empty.heard, false, 'bot alone is not heard');
  const deafOnly = countListeners(
    [bot('b1'), human('jason', { selfDeaf: true })], { botId: 'b1' });
  assert.equal(deafOnly.heard, false);
  // Collection-shaped members (discord.js) work too.
  const coll = new Map([['jason', human('jason')]]);
  assert.equal(countListeners(coll).listeners, 1);
});

test('listeners: required listener must be the one present', () => {
  const others = countListeners([bot('b1'), human('someone')],
    { botId: 'b1', requiredUserId: 'jason' });
  assert.equal(others.listeners, 1);
  assert.equal(others.heard, false,
    'someone else present does not mean Jason heard it');
  const jasonDeaf = countListeners(
    [human('jason', { serverDeaf: true })],
    { requiredUserId: 'jason' });
  assert.equal(jasonDeaf.requiredPresent, true);
  assert.equal(jasonDeaf.heard, false);
  const jason = countListeners([human('jason')],
    { requiredUserId: 'jason' });
  assert.equal(jason.heard, true);
});

test('waitForListener: grace wait catches join-in-progress', async () => {
  let t = 0;
  const logs = [];
  const snap = await waitForListener({
    snapshot: () => countListeners(t >= 1000 ? [human('jason')] : []),
    timeoutMs: 8000, pollMs: 500,
    sleep: async ms => { t += ms; }, now: () => t,
    log: (...a) => logs.push(a.join(' ')), label: 'General' });
  assert.equal(snap.heard, true);
  assert.equal(snap.waitedMs, 1000);
  assert.ok(logs.some(l => l.includes('waiting_for_listener')));
  assert.ok(logs.some(l => l.includes('listener_arrived')));
});

test('waitForListener: nobody joins -> timed out, loudly', async () => {
  let t = 0;
  const logs = [];
  const snap = await waitForListener({
    snapshot: () => countListeners([bot('b1')], { botId: 'b1' }),
    timeoutMs: 2000, pollMs: 500,
    sleep: async ms => { t += ms; }, now: () => t,
    log: (...a) => logs.push(a.join(' ')), label: 'General' });
  assert.equal(snap.heard, false);
  assert.equal(snap.timedOut, true);
  assert.ok(logs.some(l => l.includes('discord_backup_no_listener')));
  // Zero wait: immediate verdict, no polling.
  const instant = await waitForListener({
    snapshot: () => countListeners([]), timeoutMs: 0 });
  assert.equal(instant.timedOut, true);
  assert.equal(instant.waitedMs, 0);
});

test('audibility: muted/suppressed/no-perm block, unknown does not', () => {
  assert.deepEqual(botAudibilityBlockers({}), []);
  assert.deepEqual(botAudibilityBlockers({
    voice: { serverMute: true }, permissions: { connect: true,
      speak: true } }), ['bot_server_muted']);
  assert.deepEqual(botAudibilityBlockers({
    voice: { selfMute: true } }), ['bot_self_muted']);
  assert.deepEqual(botAudibilityBlockers({
    voice: { suppress: true }, stage: true }),
    ['bot_stage_suppressed']);
  assert.deepEqual(botAudibilityBlockers({
    voice: { suppress: true }, stage: false }), [],
    'suppress only matters on stage');
  assert.deepEqual(botAudibilityBlockers({
    permissions: { connect: false, speak: false } }),
    ['missing_connect_permission', 'missing_speak_permission']);
});

function fakePlayer(script) {
  const p = new EventEmitter();
  p.played = null;
  p.stopped = false;
  p.play = resource => { p.played = resource; script(p); };
  p.stop = () => { p.stopped = true; };
  return p;
}

test('playAndWait: playing then plausible idle resolves with proof', async () => {
  let t = 1000;
  const logs = [];
  const player = fakePlayer(p => {
    p.emit('stateChange', { status: 'idle' }, { status: 'playing' });
    t += 4000;
    p.emit('idle');
  });
  const r = await playAndWait({ player,
    resource: { playbackDuration: 3950 }, chars: 100,
    now: () => t, log: (...a) => logs.push(a.join(' ')),
    label: 'General' });
  assert.equal(r.playingMs, 4000);
  assert.equal(r.playbackDuration, 3950);
  assert.ok(logs.some(l => l.includes('player playing')));
});

test('playAndWait: idle before playing is a failure, not spoken', async () => {
  const player = fakePlayer(p => p.emit('idle'));
  await assert.rejects(
    playAndWait({ player, resource: {}, chars: 100 }),
    e => e instanceof PlaybackError &&
      e.code === 'player_idle_before_playing');
});

test('playAndWait: idle too fast for the line is a failure', async () => {
  let t = 0;
  const player = fakePlayer(p => {
    p.emit('playing');
    t += 50; // 200 chars cannot be spoken in 50ms
    p.emit('idle');
  });
  await assert.rejects(
    playAndWait({ player, resource: { playbackDuration: 40 },
      chars: 200, now: () => t }),
    e => e.code === 'player_idle_too_fast');
  assert.ok(minPlayingMs(200) > 50);
  assert.ok(maxPlayingMs(480) > minPlayingMs(480));
});

test('playAndWait: player error and play() throw surface', async () => {
  const errPlayer = fakePlayer(p =>
    p.emit('error', new Error('ffmpeg died')));
  await assert.rejects(
    playAndWait({ player: errPlayer, resource: {}, chars: 10 }),
    e => e.code === 'player_error' && /ffmpeg died/.test(e.message));
  const throwPlayer = fakePlayer(() => {});
  throwPlayer.play = () => { throw new Error('no stream'); };
  await assert.rejects(
    playAndWait({ player: throwPlayer, resource: {}, chars: 10 }),
    e => e.code === 'player_play_threw');
});

test('playAndWait: hung player times out and is stopped', async () => {
  const player = fakePlayer(() => {}); // never plays, never idles
  await assert.rejects(
    playAndWait({ player, resource: {}, chars: 10, timeoutMs: 30 }),
    e => e.code === 'player_timeout');
  assert.equal(player.stopped, true,
    'queue cannot jam on a paused player');
});

test('unheard queue: bounded, expiring, replay takes all', () => {
  let t = 100000;
  const q = new UnheardLineQueue({ cap: 2, ttlMs: 60000,
    now: () => t });
  q.push('first', { reason: 'no_listener' });
  q.push('second');
  q.push('third');
  assert.equal(q.size, 2, 'oldest dropped past cap');
  t += 30000;
  q.push('fourth');
  t += 40000; // second/third now expired, fourth fresh
  const { entries, expired } = q.takeAll();
  assert.deepEqual(entries.map(e => e.text), ['fourth']);
  assert.equal(expired, 1);
  assert.equal(q.size, 0);
  q.push('x');
  assert.equal(q.clear(), 1);
  assert.equal(q.push('   '), null);
});

test('audibility: bot dragged to another channel blocks', () => {
  assert.deepEqual(botAudibilityBlockers({
    voice: { channelId: 'other' }, expectedChannelId: 'general' }),
    ['bot_in_wrong_channel']);
  assert.deepEqual(botAudibilityBlockers({
    voice: { channelId: null }, expectedChannelId: 'general' }), [],
    'voice state not yet arrived is unknown, not a blocker');
  assert.deepEqual(botAudibilityBlockers({
    voice: { channelId: 'general' }, expectedChannelId: 'general' }),
    []);
});

test('recent speech dedupe drops repeats, clears on interrupt', () => {
  let at = 1000;
  const d = new RecentSpeechDedupe({ now: () => at });
  assert.deepEqual(d.filter(['Hello there.'], 'facilitator'),
    ['Hello there.']);
  assert.deepEqual(d.filter(['hello there'], 'facilitator'), [],
    'streamed-then-final repeat dropped');
  assert.deepEqual(d.filter(['Hello there.'], 'steward'),
    ['Hello there.'], 'other voice is a different line');
  d.clear();
  assert.deepEqual(d.filter(['Hello there.'], 'facilitator'),
    ['Hello there.'], 'interrupt clears: re-ask speaks');
  at += 26000;
  assert.deepEqual(d.filter(['Hello there.'], 'facilitator'),
    ['Hello there.'], 'window expires');
});

test('mergeTinyChunks keeps first, merges later fragments', () => {
  const out = mergeTinyChunks(['First bit here.',
    'tiny one', 'tiny two', 'tiny three is longer now',
    'x'.repeat(100)]);
  assert.equal(out[0], 'First bit here.');
  assert.ok(out.length < 5);
  assert.ok(out.slice(1).every(c => c.length <= 160));
});

test('padWavSilence adds head/tail silence, fixes sizes', () => {
  const data = Buffer.alloc(4800, 1); // 100ms 24k mono 16-bit
  const h = Buffer.alloc(44);
  h.write('RIFF',0); h.writeUInt32LE(36+data.length,4);
  h.write('WAVE',8); h.write('fmt ',12);
  h.writeUInt32LE(16,16); h.writeUInt16LE(1,20);
  h.writeUInt16LE(1,22); h.writeUInt32LE(24000,24);
  h.writeUInt32LE(48000,28); h.writeUInt16LE(2,32);
  h.writeUInt16LE(16,34); h.write('data',36);
  h.writeUInt32LE(data.length,40);
  const padded = padWavSilence(Buffer.concat([h,data]),
    { headMs: 60, tailMs: 300 });
  assert.ok(padded.length > 44 + data.length + 10000);
  assert.equal(padded.readUInt32LE(40),
    padded.length - 44);
  assert.equal(padWavSilence(Buffer.from('nope')), null);
});

test('playAndWait holds drain margin after idle', async () => {
  const player = new EventEmitter();
  player.play = () => {
    setTimeout(() => player.emit('playing'), 5);
    setTimeout(() => player.emit('idle'), 400);
  };
  player.stop = () => {};
  const t0 = Date.now();
  const r = await playAndWait({ player, resource: {},
    chars: 10, drainMs: 250 });
  assert.ok(Date.now() - t0 >= 640);
  assert.equal(r.drainMs, 250);
});

test('dedupe fuzzy near-duplicate + echo detection', () => {
  const d = new RecentSpeechDedupe();
  const a = d.filterWithDropped(
    ['Chrono Trigger holds up best for me'], 'facilitator');
  assert.equal(a.kept.length, 1);
  const b = d.filterWithDropped(
    ['Chrono Trigger holds up best for me',
     'Chrono Trigger holds up best for you'], 'facilitator');
  // One word different is the live 12:36 vocal repeat:
  // both drop, neither re-speaks.
  assert.equal(b.dropped.length, 2);
  assert.equal(b.kept.length, 0);
  assert.equal(d.isEcho('chrono trigger holds up best'), true);
  assert.equal(d.isEcho('what about orange dice tonight'), false);
  // Mangled echo over the bot: lower bar, else it barges
  // in and cuts the reply off.
  assert.equal(d.isEcho('chrono trigger holds banana split',
    { overBot: true }), true);
  assert.equal(d.isEcho('chrono trigger holds banana split'),
    false);
});

test('voice debug redaction strips session secrets', () => {
  const line = redactVoiceDebug('[WS] >> {"op":0,"d":{' +
    '"session_id":"abc123","token":"tok456",' +
    '"secret_key":[1,2,3],"max_dave_protocol_version":1}} ' +
    'token=xyz789');
  assert.ok(!line.includes('abc123'));
  assert.ok(!line.includes('tok456'));
  assert.ok(!line.includes('[1,2,3]'));
  assert.ok(!line.includes('xyz789'));
  assert.match(line, /max_dave_protocol_version/);
  assert.match(line, /redacted/);
  const camel = redactVoiceDebug(
    '{"sessionId":"s1","secretKey":{"0":9,"1":8}} key=zzz');
  assert.ok(!camel.includes('s1') && !camel.includes('zzz'));
});

test('stripStreamedPrefix remainder-only, punctuation-proof', () => {
  const streamed = ['Running the whole world gives you',
    'immense creative leverage,', 'but sticking to one'];
  assert.equal(stripStreamedPrefix(
    'Running the whole world gives you immense creative ' +
    'leverage — but sticking to one character lets you be ' +
    'surprised.', streamed),
    'character lets you be surprised.');
  assert.equal(stripStreamedPrefix('A different reply here.',
    streamed), 'A different reply here.');
  assert.equal(stripStreamedPrefix('Only this.', []),
    'Only this.');
  // One differing word in a streamed sentence must not
  // re-speak the whole final reply (live repetition).
  assert.equal(stripStreamedPrefix(
    'Curiosity pulls people toward the unknown topic. ' +
    'That tension is exactly where discovery starts.',
    ['Curiosity pulls people toward the unknown subject.']),
    'That tension is exactly where discovery starts.');
});

test('StreamCoalescer first immediate, rest merged', () => {
  const out = [];
  const c = new StreamCoalescer({ minChars: 40,
    emit: l => out.push(l.text),
    setTimer: () => 1, clearTimer: () => {} });
  c.push({ text: 'First fragment here.', voice: 'facilitator' });
  assert.deepEqual(out, ['First fragment here.']);
  c.push({ text: 'second bit', voice: 'facilitator' });
  c.push({ text: 'third bit more', voice: 'facilitator' });
  assert.equal(out.length, 1);
  c.push({ text: 'fourth bit pushes over', voice: 'facilitator' });
  assert.equal(out.length, 2);
  assert.match(out[1], /second bit third bit more fourth/);
  c.push({ text: 'tail', voice: 'facilitator' });
  c.flush();
  assert.equal(out[2], 'tail');
});

test('StreamCoalescer first phrase waits for its sentence', () => {
  const out = [];
  const c = new StreamCoalescer({ minChars: 72,
    emit: l => out.push(l.text),
    setTimer: () => 1, clearTimer: () => {} });
  c.push({ text: 'Running the whole world gives you',
    voice: 'facilitator' });
  assert.deepEqual(out, [], 'phrase fragment not spoken alone');
  c.push({ text: 'immense creative leverage.',
    voice: 'facilitator' });
  assert.deepEqual(out,
    ['Running the whole world gives you immense creative leverage.']);
});

test('sentence dedupe across paragraph units, no repeat', () => {
  const d = new RecentSpeechDedupe();
  const a = d.filterWithDropped(
    ['Here is the short answer first.'], 'facilitator');
  assert.equal(a.kept.length, 1);
  const b = d.filterWithDropped(
    ['Here is the short answer first. And the detail ' +
     'follows with more substance for the room.'],
    'facilitator');
  assert.equal(b.dropped.length, 1, 'opening sentence dropped');
  assert.deepEqual(b.kept,
    ['And the detail follows with more substance for the room.']);
  const c = d.filterWithDropped(
    ['Yes. Here is the short answer first.'], 'facilitator');
  assert.deepEqual(c.kept, ['Yes.'],
    'new short interjection kept');
  // Say-a-word duplication: streamed 1-word sentence then
  // final repeats it — exact repeat drops.
  const e = new RecentSpeechDedupe();
  e.filterWithDropped(['Orange.'], 'facilitator');
  const f = e.filterWithDropped(
    ['Orange. And then the discussion continues here.'],
    'facilitator');
  assert.deepEqual(f.kept,
    ['And then the discussion continues here.']);
});

test('echo: paragraph echo spanning sentences is echo', () => {
  const d = new RecentSpeechDedupe();
  d.filterWithDropped([
    'Running the whole world gives you immense creative ' +
    'leverage over every scene. Sticking to one character ' +
    'lets you be surprised by what the others do. ' +
    'That surprise is where the story lives.'], 'facilitator');
  // Speaker echo transcribes across sentence boundaries:
  // no single stored sentence covers 70% of these tokens.
  assert.equal(d.isEcho(
    'immense creative leverage over every scene sticking ' +
    'to one character lets you be surprised'), true);
  // A real follow-up reusing some topic words is not echo.
  assert.equal(d.isEcho(
    'what about playing a wanderer with orange dice ' +
    'tonight instead of the whole world'), false);
});

test('playAndWait: idle far before expected end is cut off', async () => {
  let t = 0;
  const player = fakePlayer(p => {
    p.emit('playing');
    t += 12000; // paragraph WAV is 20s; idle at 12s
    p.emit('idle');
  });
  await assert.rejects(
    playAndWait({ player, resource: { playbackDuration: 12000 },
      chars: 300, expectedMs: 20000, now: () => t }),
    e => e.code === 'player_cut_off' && !e.nonRetryable);
  // Within tolerance resolves and reports the short tail.
  let t2 = 0;
  const okPlayer = fakePlayer(p => {
    p.emit('playing');
    t2 += 19200;
    p.emit('idle');
  });
  const r = await playAndWait({ player: okPlayer,
    resource: {}, chars: 300, expectedMs: 20000,
    now: () => t2 });
  assert.equal(r.cutOffMs, 800);
});

test('wavDurationMs + default pad protects the tail', () => {
  const data = Buffer.alloc(48000, 1); // 1s 24k mono 16-bit
  const h = Buffer.alloc(44);
  h.write('RIFF',0); h.writeUInt32LE(36+data.length,4);
  h.write('WAVE',8); h.write('fmt ',12);
  h.writeUInt32LE(16,16); h.writeUInt16LE(1,20);
  h.writeUInt16LE(1,22); h.writeUInt32LE(24000,24);
  h.writeUInt32LE(48000,28); h.writeUInt16LE(2,32);
  h.writeUInt16LE(16,34); h.write('data',36);
  h.writeUInt32LE(data.length,40);
  const wav = Buffer.concat([h, data]);
  assert.equal(wavDurationMs(wav), 1000);
  assert.equal(wavDurationMs(Buffer.from('nope')), null);
  const padded = padWavSilence(wav); // defaults 60/250
  assert.ok(wavDurationMs(padded) >= 1300,
    'head+tail pad at least 300ms, got ' +
    wavDurationMs(padded));
});


test('fuzzy dedupe: near-duplicate final does not re-speak', () => {
  const d = new RecentSpeechDedupe({ windowMs: 90000 });
  const first = d.filterWithDropped(
    ['That sounds like a real turning point for you.'],
    'facilitator');
  assert.equal(first.kept.length, 1);
  // Final whole reply, one word changed + new sentence:
  const second = d.filterWithDropped(
    ['That sounds like a genuine turning point for you. ' +
     'What changed first?'], 'facilitator');
  assert.deepEqual(second.kept, ['What changed first?']);
  assert.equal(second.dropped.length, 1);
  // Clause-cut partial then full sentence:
  const d2 = new RecentSpeechDedupe({ windowMs: 90000 });
  d2.filterWithDropped(
    ['I hear how much this matters'], 'facilitator');
  assert.deepEqual(d2.filterWithDropped(
    ['I hear how much this matters to you tonight.'],
    'facilitator').kept, []);
  // Genuinely new sentence sharing topic words survives:
  assert.equal(nearDuplicateSentence(
    'What changed first for you tonight?',
    'That sounds like a real turning point for you.'),
    false);
  // Short interjections exact only:
  assert.equal(nearDuplicateSentence('Yes.', 'Yes please.'),
    false);
});

test('echo: short fragment over bot is echo, human words pass', () => {
  const d = new RecentSpeechDedupe();
  d.filterWithDropped(
    ['That sounds like a real turning point for you tonight.'],
    'facilitator');
  assert.equal(d.isEcho('real turning point',
    { overBot: true }), true);
  assert.equal(d.isEcho('orange dice tonight',
    { overBot: true }), false);
  // Not over the bot: short repeat may be testimony.
  assert.equal(d.isEcho('real turning point'), false);
});
