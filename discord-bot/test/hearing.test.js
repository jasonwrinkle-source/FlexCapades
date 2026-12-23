import test from 'node:test';
import assert from 'node:assert/strict';
import { hearingEnabled, pcm48StereoToWav16Mono,
  utteranceWorthTranscribing, cleanTranscript,
  whisperArgs, whisperAudioCtx, endpointDecision,
  pcmTailRatio, earlyBargeDecision,
  isExplicitInterrupt } from '../src/hearing.js';

function tonePcm(seconds = 1, amp = 8000) {
  const frames = Math.floor(48000 * seconds);
  const buf = Buffer.alloc(frames * 4);
  for (let i = 0; i < frames; i++) {
    const v = Math.round(amp * Math.sin(2 * Math.PI * 220 * i / 48000));
    buf.writeInt16LE(v, i * 4); buf.writeInt16LE(v, i * 4 + 2);
  }
  return buf;
}
test('pcm48 stereo -> wav16 mono header/duration/energy', () => {
  const { wav, durationMs, peak, rms } =
    pcm48StereoToWav16Mono(tonePcm(1));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(24), 16000);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.ok(Math.abs(durationMs - 1000) <= 2);
  assert.ok(peak > 7000 && rms > 4000);
  assert.ok(utteranceWorthTranscribing({ durationMs, peak, rms }));
});
test('quiet/short utterances skipped', () => {
  const q = pcm48StereoToWav16Mono(tonePcm(1, 100));
  assert.equal(utteranceWorthTranscribing(q), false);
  const short = pcm48StereoToWav16Mono(tonePcm(0.1));
  assert.equal(utteranceWorthTranscribing(short), false);
});
test('transcript cleaning drops hallucinations, keeps speech', () => {
  assert.equal(cleanTranscript('[BLANK_AUDIO]'), '');
  assert.equal(cleanTranscript('Thank you for watching.'), '');
  assert.equal(cleanTranscript('(music)'), '');
  assert.equal(cleanTranscript('hello hello hello hello hello hello'), '');
  assert.equal(cleanTranscript('  What   topic is next? '),
    'What topic is next?');
  // Loop-back live 2026-12-23: same full sentence ~10x in
  // one utterance collapses to one, trailing partial too.
  const loop = "I don't think I would be in any kind of " +
    'danger doing that. ';
  assert.equal(cleanTranscript(
    loop.repeat(9) + "I don't think I would be in any kind"),
    loop.trim());
  // Deliberate double repeat survives.
  assert.equal(cleanTranscript(loop.repeat(2)), loop.repeat(2).trim());
  // No-punctuation word cycle collapses.
  assert.equal(cleanTranscript(
    'danger doing that today '.repeat(4)),
    'danger doing that today');
});
test('hearing env + whisper args', () => {
  assert.equal(hearingEnabled({}), true);
  assert.equal(hearingEnabled({ CAPADES_DISCORD_HEARING: '0' }), false);
  const args = whisperArgs({ model: 'm.bin', file: 'a.wav', threads: 6 });
  assert.deepEqual(args.slice(0, 4), ['-m', 'm.bin', '-f', 'a.wav']);
  assert.ok(args.includes('-nt') && args.includes('6'));
});

// --- attachDiscordHearing lifecycle (2026-12-22 hearing failure) ---
import { EventEmitter } from 'node:events';
import { Readable, Transform } from 'node:stream';
import { attachDiscordHearing } from '../src/hearing.js';

function fakeConn() {
  const conn = new EventEmitter();
  const speaking = new EventEmitter();
  speaking.users = new Map();
  conn.receiver = {
    speaking,
    subscriptions: new Map(),
    subscribe(userId) {
      const stream = new Readable({
        objectMode: true, read() {} });
      conn.receiver.subscriptions.set(userId, stream);
      return stream;
    },
  };
  return conn;
}
function fakeDeps(over = {}) {
  const logs = [];
  const deps = {
    enabled: true, streams: new Map(), optOuts: new Set(),
    selfId: () => 'bot-id',
    activeCtx: () => ({ room: 'E324', scope: 'whole' }),
    backupChannelId: () => 'chan-1',
    memberFor: () => ({ user: { bot: false },
      displayName: 'Jason' }),
    afterSilenceBehavior: 1, silenceMs: 50, maxMs: 5000,
    endpointGraceMs: 60,
    noPacketMs: 60,
    createDecoder: () => new Transform({
      transform(chunk, enc, cb) {
        cb(null, Buffer.alloc(chunk.length * 10)); } }),
    bargeEnabled: true,
    botSpeaking: () => ({ playing: false, since: 0, until: 0 }),
    interruptSpeech: () => {},
    transcribePcm: async () => 'can you hear me',
    handleVoice: async () => ({ pending: true }),
    whisperLabel: 'base.en',
    log: (...a) => logs.push(a.join(' ')),
    error: (...a) => logs.push(a.join(' ')),
    ...over,
  };
  return { deps, logs };
}
const channel = { id: 'chan-1', name: 'General' };
const tick = ms => new Promise(r => setTimeout(r, ms));

test('hearing: speaking start logs, utterance routes, entry cleared', async () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps();
  let heard = null;
  deps.handleVoice = async (ctx, turn) => {
    heard = turn; return { pending: true }; };
  assert.equal(attachDiscordHearing(conn, channel, deps), true);
  conn.receiver.speaking.users.set('user-1', Date.now());
  conn.receiver.speaking.emit('start', 'user-1');
  const opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200));
  opus.push(Buffer.alloc(200));
  await tick(20);
  opus.push(null);
  await tick(900); // short-utterance hold 760ms
  assert.equal(heard?.text, 'can you hear me');
  assert.equal(heard?.complete, true,
    'silence-ended utterance marked complete (no 800ms debounce)');
  assert.equal(deps.streams.size, 0);
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_speaking_start')));
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_utterance') &&
    l.includes('opus_packets:2')));
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_routed')));
});

test('hearing: zero-packet stream does not leak the user entry', async () => {
  // The 23:06 deafness: subscribe created, no packets ever
  // arrived (DAVE/SSRC drop), decoder never ended, entry
  // leaked, every later utterance silently ignored.
  const conn = fakeConn();
  const { deps, logs } = fakeDeps();
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  assert.equal(deps.streams.size, 1);
  await tick(150); // no-packet watchdog (60ms) fires
  assert.equal(deps.streams.size, 0);
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_utterance') &&
    l.includes('reason:no_packets')));
  // Same user speaks again: not stuck on already_streaming.
  conn.receiver.speaking.emit('start', 'user-1');
  assert.equal(deps.streams.size, 1);
  assert.ok(!logs.some(l =>
    l.includes('reason:already_streaming')));
  conn.receiver.subscriptions.get('user-1')
    .destroy(new Error('dave decrypt failed'));
  await tick(30);
  assert.equal(deps.streams.size, 0);
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_opus_error')));
});

test('hearing: every discard path logs its reason', async () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps();
  deps.optOuts.add('opted');
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'bot-id');
  conn.receiver.speaking.emit('start', 'opted');
  deps.activeCtx = () => null;
  conn.receiver.speaking.emit('start', 'user-2');
  deps.activeCtx = () => ({ room: 'E324', scope: 'whole' });
  deps.backupChannelId = () => 'other-chan';
  conn.receiver.speaking.emit('start', 'user-3');
  deps.backupChannelId = () => 'chan-1';
  deps.memberFor = () => ({ user: { bot: true } });
  conn.receiver.speaking.emit('start', 'user-4');
  for (const reason of ['self', 'opted_out', 'no_active_room',
      'wrong_channel', 'bot_member'])
    assert.ok(logs.some(l =>
      l.includes('discord_hearing_discard') &&
      l.includes('reason:' + reason)), reason);
  assert.equal(deps.streams.size, 0);
});

test('hearing: disabled logs once; destroyed conn detaches', async () => {
  const conn = fakeConn();
  const off = fakeDeps({ enabled: false });
  assert.equal(attachDiscordHearing(conn, channel, off.deps),
    false);
  assert.equal(attachDiscordHearing(conn, channel, off.deps),
    false);
  assert.equal(off.logs.filter(l =>
    l.includes('discord_hearing_disabled')).length, 1);
  const conn2 = fakeConn();
  const { deps, logs } = fakeDeps();
  attachDiscordHearing(conn2, channel, deps);
  conn2.receiver.speaking.emit('start', 'user-1');
  assert.equal(deps.streams.size, 1);
  conn2.emit('stateChange', { status: 'ready' },
    { status: 'destroyed' });
  assert.equal(deps.streams.size, 0);
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_detached')));
});

test('quiet pcm gain-normalized and padded for whisper', () => {
  const { wav, peak } = pcm48StereoToWav16Mono(tonePcm(0.5, 1000));
  assert.ok(peak >= 900 && peak <= 1100);
  // 0.5s + 400ms padding at 16kHz mono s16 + header
  assert.equal(wav.length, 44 + (8000 + 6400) * 2);
  let max = 0;
  for (let i = 44; i + 1 < wav.length; i += 2)
    max = Math.max(max, Math.abs(wav.readInt16LE(i)));
  assert.ok(max >= 8000, 'gain applied: ' + max);
});

test('echo-level speech over bot does not PCM-barge', async () => {
  const conn = fakeConn();
  let interrupted = 0;
  const { deps, logs } = fakeDeps({
    botSpeaking: () => ({ playing: true,
      since: Date.now() - 5000, until: Date.now() + 60000 }),
    interruptSpeech: () => { interrupted += 1; },
    transcribePcm: async () => 'echo words from the bot itself',
    isEchoTranscript: () => true,
    createDecoder: () => new Transform({
      transform(chunk, enc, cb) {
        const b = Buffer.alloc(192 * 700);
        for (let i = 0; i + 1 < b.length; i += 2)
          b.writeInt16LE(8672, i);
        cb(null, b);
      } }),
  });
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  const opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200));
  await tick(30);
  opus.push(null);
  await tick(900); // short-utterance hold 760ms
  assert.equal(interrupted, 0);
  assert.ok(logs.some(l => l.includes('echo_transcript')));
});

test('continuous speech extends one utterance, no restart churn', async () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps();
  let routed = 0;
  deps.handleVoice = async () => { routed += 1;
    return { pending: true }; };
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  const opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200));
  await tick(20);
  // Speaking-start flap while packets are recent: extend.
  conn.receiver.speaking.emit('start', 'user-1');
  assert.ok(logs.some(l => l.includes('discord_hearing_extend')));
  assert.ok(!logs.some(l => l.includes('discord_hearing_restart')));
  assert.equal(conn.receiver.subscriptions.get('user-1'), opus,
    'same subscription, one utterance');
  opus.push(Buffer.alloc(200));
  await tick(20);
  opus.push(null);
  await tick(900); // short-utterance hold 760ms
  assert.equal(routed, 1, 'one routed turn for continuous speech');
});

test('dead stream restart-finalizes and resubscribes', async () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps({ extendWindowMs: 10 });
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  conn.receiver.subscriptions.get('user-1')
    .push(Buffer.alloc(200));
  await tick(40); // packets now stale past extend window
  conn.receiver.speaking.emit('start', 'user-1');
  assert.ok(logs.some(l => l.includes('discord_hearing_restart')));
});

test('whisper audio ctx sized to utterance, not 30s window', () => {
  // Floor 192 (~3.84s window): short turns no longer encode
  // the old 512 floor's ~10.2s of positions.
  assert.equal(whisperAudioCtx(1200), 160);
  assert.equal(whisperAudioCtx(5000), 300);
  assert.ok(whisperAudioCtx(10000) > 512 &&
    whisperAudioCtx(10000) < 1000);
  assert.equal(whisperAudioCtx(30000), 1500);
  const args = whisperArgs({ model: 'm', file: 'a.wav',
    threads: 4, durationMs: 1200 });
  assert.ok(args.includes('--audio-ctx') &&
    args.includes('160') && args.includes('--no-fallback'));
});

test('adaptive endpoint: fast on decay/loud/over-bot, hold otherwise', () => {
  assert.equal(endpointDecision({ durationMs: 2000,
    peak: 3000, tailRatio: 0.3 }).reason, 'sentence_decay');
  // Loud without decay = mid-sentence pause (live 15:52
  // "If you" cut): hold, never fast-finalize.
  const loudHold = endpointDecision({ durationMs: 2000,
    peak: 9000, tailRatio: 0.9 });
  assert.equal(loudHold.fast, false);
  assert.equal(loudHold.reason, 'no_decay');
  assert.ok(loudHold.holdMs >= 500);
  assert.ok(endpointDecision({ durationMs: 300,
    peak: 9000, tailRatio: 0.9 }).holdMs >= 700);
  // Short loud burst with decay ("If you" at 300ms, live 15:52):
  // MUST hold for continuation, NEVER fast-cut.
  const shortLoudDecay = endpointDecision({ durationMs: 300,
    peak: 9000, tailRatio: 0.2 });
  assert.equal(shortLoudDecay.fast, false);
  assert.equal(shortLoudDecay.reason, 'short');
  assert.ok(shortLoudDecay.holdMs >= 700);
  assert.equal(endpointDecision({ durationMs: 300,
    peak: 9000, tailRatio: 0.9, overBot: true }).reason,
    'over_bot');
  assert.equal(endpointDecision({ durationMs: 300,
    peak: 9000, tailRatio: 0.9 }).fast, false);
  assert.equal(endpointDecision({ durationMs: 2000,
    peak: 1000, tailRatio: 0.9 }).reason, 'quiet');
  assert.equal(endpointDecision({ durationMs: 2000,
    peak: 4000, tailRatio: 0.9 }).reason, 'no_decay');
  // Tail ratio: loud body, quiet tail decays; flat stays ~1.
  const loud = tonePcm(1, 8000);
  const quietTail = Buffer.alloc(48000 * 4 / 4);
  assert.ok(pcmTailRatio([loud, quietTail]) < 0.55);
  assert.ok(pcmTailRatio([loud]) > 0.8);
});

test('held endpoint resumes into same utterance, then completes', async () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps({ endpointGraceMs: 500 });
  let heard = null, transcribes = 0;
  deps.transcribePcm = async () => {
    transcribes += 1; return 'one thought continued'; };
  deps.handleVoice = async (ctx, turn) => {
    heard = turn; return { pending: true }; };
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  let opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200)); // short + silent PCM: hold
  await tick(20);
  opus.push(null);
  await tick(80);
  assert.equal(heard, null, 'held, not routed at fast silence');
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_endpoint') &&
    l.includes('decision:hold')));
  // Continuation inside grace: same utterance, no fragment.
  conn.receiver.speaking.emit('start', 'user-1');
  opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200));
  await tick(20);
  opus.push(null);
  await tick(900); // second hold (760ms short) expires
  assert.equal(transcribes, 1, 'one utterance, one STT');
  assert.equal(heard?.complete, true);
  assert.ok(heard?.stage?.endpointMs >= 700,
    'stage endpoint includes the hold');
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_endpoint_resume')));
  assert.equal(deps.streams.size, 0);
});

test('early barge decision gates echo-prone snapshots', () => {
  const base = { pcmMs: 600, peak: 9000, rms: 3000,
    botPlaying: true, botAgeMs: 2000, checks: 0 };
  assert.equal(earlyBargeDecision(base).check, true);
  assert.equal(earlyBargeDecision(
    { ...base, pcmMs: 300 }).reason, 'too_short');
  assert.equal(earlyBargeDecision(
    { ...base, peak: 1000, rms: 100 }).reason, 'too_quiet');
  assert.equal(earlyBargeDecision(
    { ...base, botAgeMs: 100 }).reason, 'bot_just_started');
  assert.equal(earlyBargeDecision(
    { ...base, checks: 6 }).reason, 'check_cap');
  assert.equal(isExplicitInterrupt('Stop.'), true);
  assert.equal(isExplicitInterrupt('hold on please'), true);
  assert.equal(isExplicitInterrupt('go on'), false);
});

test('loud speech over bot early-barges before utterance ends', async () => {
  const conn = fakeConn();
  let interrupted = 0;
  const { deps, logs } = fakeDeps({
    botSpeaking: () => ({ playing: true,
      since: Date.now() - 5000, until: Date.now() + 60000 }),
    interruptSpeech: () => { interrupted += 1; },
    transcribePcm: async () => 'stop wait a moment please',
    isEchoTranscript: () => false,
    createDecoder: () => new Transform({
      transform(chunk, enc, cb) {
        // >2s of PCM at peak 20000: the old PCM barge
        // gate fired here, including on speaker echo.
        const b = Buffer.alloc(192 * 2100);
        for (let i = 0; i + 1 < b.length; i += 2)
          b.writeInt16LE(20000, i);
        cb(null, b);
      } }),
  });
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  const opus = conn.receiver.subscriptions.get('user-1');
  opus.push(Buffer.alloc(200));
  await tick(30);
  assert.equal(interrupted, 1,
    'early non-echo partial interrupts while still talking');
  assert.ok(logs.some(l =>
    l.includes('reason:early_transcript_confirmed')));
  opus.push(null);
  await tick(900); // short-utterance hold 760ms
  assert.equal(interrupted, 1,
    'final transcript does not interrupt twice');
});

test('hearing status log: humans/deaf/speaking counts, undeafen on self-deaf', async () => {
  // Live 2026-12-23 00:40: attached + whisper warm, zero
  // speaking events when Jason spoke, no way to tell wrong
  // channel from deafened bot from dead receiver.
  const conn = fakeConn();
  let undeafenCalls = 0;
  const { deps, logs } = fakeDeps({
    statusMs: 40,
    channelSnapshot: () => ({
      humans: 1, listeners: 1, deafenedHumans: 0,
      botInChannel: true, botSelfDeaf: true,
      botServerDeaf: false, connStatus: 'ready' }),
    ensureUndeafened: () => { undeafenCalls += 1; },
  });
  attachDiscordHearing(conn, channel, deps);
  const first = logs.find(l =>
    l.includes('discord_hearing_status'));
  assert.ok(first?.includes('humans:1'), first);
  assert.ok(first?.includes('bot_self_deaf:true'), first);
  assert.ok(first?.includes('speaking_events:0'), first);
  assert.ok(first?.includes('last_speaking_ago_ms:never'),
    first);
  assert.ok(undeafenCalls >= 1,
    'self-deaf snapshot triggers undeafen');
  conn.receiver.speaking.emit('start', 'user-1');
  await tick(120);
  const later = logs.filter(l =>
    l.includes('discord_hearing_status')).at(-1);
  assert.ok(later?.includes('speaking_events:1'), later);
  conn.emit('stateChange', { status: 'ready' },
    { status: 'destroyed' });
  const count = logs.filter(l =>
    l.includes('discord_hearing_status')).length;
  await tick(100);
  assert.equal(logs.filter(l =>
    l.includes('discord_hearing_status')).length, count,
    'status timer stops on destroy');
});

test('re-attach re-registers a dropped speaking listener', () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps({ statusMs: 0 });
  attachDiscordHearing(conn, channel, deps);
  // Simulate the handler being lost on a reused connection.
  conn.receiver.speaking.removeAllListeners('start');
  assert.equal(
    conn.receiver.speaking.listenerCount('start'), 0);
  assert.equal(attachDiscordHearing(conn, channel, deps),
    true);
  assert.equal(
    conn.receiver.speaking.listenerCount('start'), 1,
    'start handler restored, not duplicated');
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_listener_reregistered')));
  // Healthy re-attach does not double-register.
  attachDiscordHearing(conn, channel, deps);
  assert.equal(
    conn.receiver.speaking.listenerCount('start'), 1);
});

import { receiverFrozenDecision } from '../src/hearing.js';

test('frozen receiver: zero events + human + ready = recreate', () => {
  // Live 2026-12-23 00:43: humans:1, not deaf, conn
  // ready, speaking works, speaking_events:0 never.
  const base = { humans: 1, connStatus: 'ready',
    speakingEvents: 0, decryptFailures: 0 };
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 61000 }).frozen, true);
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 61000 }).reason,
    'no_speaking_events');
  // Too soon: human may not have spoken yet.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 30000 }).frozen, false);
  // Decrypt failures prove packets arrive and die:
  // recreate sooner.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 31000, decryptFailures: 9 })
    .reason, 'decrypt_failures');
  // Guards: nobody there, deaf bot, conn not ready,
  // cooldown after a recreate, healthy events.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000, humans: 0 }).frozen,
    false);
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000, botSelfDeaf: true })
    .frozen, false);
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000,
      connStatus: 'signalling' }).frozen, false);
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000,
      sinceLastRecreateMs: 60000 }).frozen, false);
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000, speakingEvents: 3,
      lastSpeakingAgoMs: 5000 }).frozen, false);
  // Events happened, then heavy decrypt failures and
  // long silence: stale DAVE epoch, recreate.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 999000, speakingEvents: 3,
      lastSpeakingAgoMs: 300000, decryptFailures: 40 })
    .frozen, true);
});

test('hearing status carries attach age + decrypt failures', () => {
  const conn = fakeConn();
  const { deps, logs } = fakeDeps({
    statusMs: 0, decryptFailures: () => 7 });
  attachDiscordHearing(conn, channel, deps);
  const line = logs.find(l =>
    l.includes('discord_hearing_status'));
  assert.ok(line?.includes('decrypt_failures:7'), line);
  assert.ok(/attach_age_ms:\d+/.test(line), line);
  const stats = conn.__capadesHearingStats();
  assert.equal(stats.starts, 0);
  assert.ok(stats.attachAt > 0);
  conn.emit('stateChange', { status: 'ready' },
    { status: 'destroyed' });
  assert.equal(conn.__capadesHearingStats, null);
});

test('frozen decision: UDP proof separates dead receiver from no transmission', () => {
  const base = { humans: 1, connStatus: 'ready',
    speakingEvents: 0, decryptFailures: 0 };
  // Packets arriving, zero speaking: receiver/DAVE/SSRC
  // is eating them — recreate fast, not after 60s.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 16000, udpPackets: 400 })
    .reason, 'packets_no_speaking');
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 10000, udpPackets: 400 })
    .frozen, false, 'still too soon to call it');
  // Zero UDP: Discord sends the bot nothing (mic/PTT/
  // VAD). Recreating cannot fix it — never rejoin blind,
  // however long it lasts.
  const none = receiverFrozenDecision(
    { ...base, attachAgeMs: 999000, udpPackets: 0 });
  assert.equal(none.frozen, false);
  assert.equal(none.reason, 'no_udp_packets');
  // Counter unbound (null): old 60s rule still applies.
  assert.equal(receiverFrozenDecision(
    { ...base, attachAgeMs: 61000, udpPackets: null })
    .reason, 'no_speaking_events');
});

test('hearing status carries raw udp_packets + ssrc_updates', () => {
  const conn = fakeConn();
  const udp = new EventEmitter();
  conn.state = { status: 'ready', networking: { udp } };
  conn.receiver.ssrcMap = new EventEmitter();
  const { deps, logs } = fakeDeps({ statusMs: 0 });
  attachDiscordHearing(conn, channel, deps);
  for (let i = 0; i < 5; i++) udp.emit('message', Buffer.alloc(10));
  conn.receiver.ssrcMap.emit('update', {});
  conn.__capadesHearingStatus();
  const line = logs.filter(l =>
    l.includes('discord_hearing_status')).at(-1);
  assert.ok(line?.includes('udp_packets:5'), line);
  assert.ok(line?.includes('ssrc_updates:1'), line);
  assert.equal(conn.__capadesHearingStats().udpPackets, 5);
  // No UDP socket reachable: unknown, never a fake zero.
  const conn2 = fakeConn();
  const second = fakeDeps({ statusMs: 0 });
  attachDiscordHearing(conn2, channel, second.deps);
  const line2 = second.logs.find(l =>
    l.includes('discord_hearing_status'));
  assert.ok(line2?.includes('udp_packets:unknown'), line2);
  assert.equal(conn2.__capadesHearingStats().udpPackets, null);
});

test('hallucination stock phrases + implausible density', async () => {
  const { transcriptPlausible } = await import('../src/hearing.js');
  assert.equal(cleanTranscript('Thank you so much.'), '');
  assert.equal(cleanTranscript(
    'That is my point. Thank you for watching.'),
    'That is my point.');
  assert.equal(cleanTranscript('See you next time.'), '');
  // Fluent sentence from a 400ms noise tail: invented.
  assert.equal(transcriptPlausible(
    'the committee decided to postpone the hearing until ' +
    'next Tuesday morning', 400), false);
  assert.equal(transcriptPlausible(
    'what topic is next for us', 2000), true);
  assert.equal(transcriptPlausible('stop', 300), true);
});

test('continuous subscription: mid-sentence pause resumes in-stream without speaking-start', async () => {
  // Live 15:52 cutoff regression: "if you" -> 100ms pause ->
  // "can hear me say stapler". Subscription stays alive across
  // silence + hold (subscribe duration >= 2600ms), so packets
  // resume seamlessly on the SAME Opus stream even when Discord
  // SpeakingMap never emits a second speaking 'start'.
  const conn = fakeConn();
  let subDuration = null;
  const origSub = conn.receiver.subscribe.bind(conn.receiver);
  conn.receiver.subscribe = (uid, opts) => {
    subDuration = opts?.end?.duration;
    return origSub(uid, opts);
  };
  let heard = null, transcribes = 0, totalPcm = 0;
  const { deps, logs } = fakeDeps({
    silenceMs: 60,
    endpointGraceMs: 250,
    createDecoder: () => new Transform({
      transform(chunk, enc, cb) {
        // Non-zero PCM voice energy (peak 8000, ~40ms per chunk)
        const b = Buffer.alloc(192 * 40);
        for (let i = 0; i + 1 < b.length; i += 2)
          b.writeInt16LE(8000, i);
        cb(null, b);
      } }),
    transcribePcm: async (buf) => {
      transcribes += 1;
      totalPcm = buf.length;
      return 'if you can hear me say stapler';
    },
    handleVoice: async (ctx, turn) => {
      heard = turn; return { pending: true };
    },
  });
  attachDiscordHearing(conn, channel, deps);
  conn.receiver.speaking.emit('start', 'user-1');
  assert.ok(subDuration >= 2500,
    'receiver subscribe duration keeps stream alive: ' + subDuration);
  const opus = conn.receiver.subscriptions.get('user-1');
  // First clause: "if you" (~200ms)
  for (let i = 0; i < 5; i++) opus.push(Buffer.alloc(50));
  await tick(120); // past silenceMs (60ms) -> enters in-stream hold
  assert.equal(heard, null, 'short first clause held in-stream');
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_endpoint') &&
    l.includes('decision:hold') &&
    l.includes('stream_alive:true')));
  // Second clause arrives on the SAME subscription with NO
  // second speaking.emit('start')!
  for (let i = 0; i < 15; i++) opus.push(Buffer.alloc(50));
  await tick(30);
  assert.ok(logs.some(l =>
    l.includes('discord_hearing_endpoint_resume') &&
    l.includes('mode:in_stream_pcm')));
  assert.equal(conn.receiver.subscriptions.get('user-1'), opus,
    'same subscription kept open, no teardown/resubscribe');
  // Now finish speaking and wait for silence + hold expiry.
  await tick(900);
  assert.equal(transcribes, 1, 'one complete STT call');
  assert.equal(totalPcm, 20 * 192 * 40,
    'all 20 chunks from both clauses preserved without drop');
  assert.equal(heard?.text, 'if you can hear me say stapler');
  assert.equal(heard?.complete, true);
  assert.equal(deps.streams.size, 0);
});
