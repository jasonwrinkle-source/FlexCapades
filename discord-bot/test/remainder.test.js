import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RecordingSession, recordingDirName, twoQrLinks, inviteOptions,
  validateRoomUrl, validateDiscordInviteUrl,
  planSpeech, SpeechQueue, findTtsEngine, TTS_MAX_CHARS,
  inspectTtsAudio, normalizeTtsCmd,
} from '../src/remainder.js';

const clock = () => { let t = 1000; return () => (t += 10); };

test('recording: no announce, no capture; announce then start captures', () => {
  const s = new RecordingSession({ guildId: 'g1', channelId: 'c1', startedBy: 'host', now: clock() });
  assert.equal(s.mayCapture('u1'), false);
  assert.equal(s.noteChunk('u1', 100), null);
  assert.throws(() => s.start(), /announcement first/);
  assert.match(s.announce(), /Leave or mute/);
  assert.equal(s.mayCapture('u1'), false); // announced is not recording
  assert.match(s.start(), /🔴 Recording/);
  assert.equal(s.visible, true);
  const t = s.noteChunk('u1', 100);
  assert.equal(t.file, 'u1.ogg');
  s.noteChunk('u1', 50);
  assert.equal(s.tracks.get('u1').bytes, 150);
  assert.match(s.statusLine(), /Local recording remains the master/);
});

test('recording: leave/mute/opt-out stops capture and is in the manifest', () => {
  const s = new RecordingSession({ guildId: 'g1', channelId: 'c1', now: clock() });
  s.announce(); s.start();
  s.noteChunk('u1', 10);
  s.optOut('u1', 'mute');
  assert.equal(s.mayCapture('u1'), false);
  assert.equal(s.noteChunk('u1', 10), null);
  s.optOut('u2', 'leave'); // opted out before ever speaking
  assert.equal(s.noteChunk('u2', 10), null);
  s.noteChunk('u3', 10);
  s.stop();
  const m = s.manifest();
  assert.equal(m.kind, 'capades-discord-recording');
  assert.ok(m.announcedAt < m.startedAt && m.startedAt < m.stoppedAt);
  assert.deepEqual(m.optOuts.map(o => [o.userId, o.how]), [['u1', 'mute'], ['u2', 'leave']]);
  assert.equal(m.tracks.find(t => t.userId === 'u1').optOutHow, 'mute');
  assert.equal(m.tracks.some(t => t.userId === 'u2'), false);
  assert.match(recordingDirName(s), /-c1$/);
});

test('two-QR: room first, Discord second, login stays Discord’s', () => {
  const links = twoQrLinks({
    roomUrl: 'https://flex.capades.io/hosted/app.html?room=ABC',
    discordInviteUrl: 'https://discord.gg/abc123',
  });
  assert.deepEqual(links.map(l => l.key), ['room', 'discord']);
  assert.match(links[1].instruction, /never sees your Discord credentials/);
  assert.equal(validateDiscordInviteUrl('https://discord.com/invite/xyz'),
    'https://discord.com/invite/xyz');
});

test('two-QR: rejects non-https, sex-map room, and non-Discord invite', () => {
  assert.throws(() => validateRoomUrl('http://flex.capades.io/room'), /https/);
  assert.throws(() => validateRoomUrl('https://sex.capades.io/room'), /vanilla-law/);
  assert.throws(() => validateRoomUrl('not a url'), /valid room URL/);
  assert.throws(() => validateDiscordInviteUrl('https://example.com/invite/x'), /discord\.gg/);
  assert.throws(() => twoQrLinks({ roomUrl: 'https://flex.capades.io/r' }), /invite/);
});

test('two-QR invite options are time-boxed, capped, unique', () => {
  assert.deepEqual(inviteOptions({}),
    { maxAge: 4 * 3600, maxUses: 100, unique: true,
      reason: 'Capades townhall two-QR landing (Discord QR)' });
  assert.equal(inviteOptions({ maxAgeSeconds: 99999999 }).maxAge, 7 * 24 * 3600);
  assert.equal(inviteOptions({ maxUses: 0 }).maxUses, 1);
});

test('TTS: unconfigured posts flagged text, never drops the line', async () => {
  const plan = await planSpeech({ text: 'Welcome, everyone.', ttsCmd: '',
    run: async () => { throw new Error('must not run'); } });
  assert.deepEqual(plan, { spoken: false, fallback: 'text',
    text: 'Welcome, everyone.', reason: 'no TTS configured (CAPADES_TTS_CMD unset)' });
});

test('TTS: configured command yields a validated audio path', async () => {
  const plan = await planSpeech({ text: 'Welcome.', ttsCmd: 'node adapter.mjs',
    run: async (cmd, text) => { assert.equal(text, 'Welcome.'); return '/tmp/line.wav\n'; },
    exists: p => p === '/tmp/line.wav' });
  assert.deepEqual(plan, { spoken: true, file: '/tmp/line.wav', text: 'Welcome.' });
  await assert.rejects(planSpeech({ text: 'Welcome.', ttsCmd: 'x',
    run: async () => '/tmp/missing.wav', exists: () => false }), /does not exist/);
  await assert.rejects(planSpeech({ text: 'Welcome.', ttsCmd: 'x',
    run: async () => '  \n' }), /no audio file path/);
});

test('TTS: broken or slow command is a host-visible error, not silence', async () => {
  await assert.rejects(planSpeech({ text: 'Welcome.', ttsCmd: 'x',
    run: async () => { throw new Error('exit 3'); } }), /TTS command failed: exit 3/);
  await assert.rejects(planSpeech({ text: 'Welcome.', ttsCmd: 'x', timeoutMs: 5,
    run: () => new Promise(() => {}) }), /timed out/);
});

test('TTS: empty, overlong, and non-vanilla lines are refused', async () => {
  await assert.rejects(planSpeech({ text: '  ', ttsCmd: '' }), /empty/);
  await assert.rejects(planSpeech({ text: 'a'.repeat(TTS_MAX_CHARS + 1), ttsCmd: '' }), /too long/);
  await assert.rejects(planSpeech({ text: 'sexcapades line', ttsCmd: '' }), /vanilla-law/);
});

test('TTS queue: same channel serial, other channels independent', async () => {
  const q = new SpeechQueue();
  const order = [];
  const job = (label, ms) => async () => {
    await new Promise(r => setTimeout(r, ms)); order.push(label); return label;
  };
  const a = q.enqueue('whole', job('a', 20));
  const b = q.enqueue('whole', job('b', 0));
  const c = q.enqueue('breakout-1', job('c', 0));
  assert.deepEqual(await Promise.all([a, b, c]), ['a', 'b', 'c']);
  assert.ok(order.indexOf('a') < order.indexOf('b'), 'whole-room lines keep order');
  // A failure does not jam the channel queue.
  await assert.rejects(q.enqueue('whole', async () => { throw new Error('boom'); }));
  assert.equal(await q.enqueue('whole', job('d', 0)), 'd');
});

test('TTS engine search: first present wins, none is a named step', () => {
  assert.equal(findTtsEngine(n => n === 'flite'), 'flite');
  assert.equal(findTtsEngine(() => true), 'piper');
  assert.equal(findTtsEngine(n => n !== 'piper'), 'espeak-ng');
  assert.equal(findTtsEngine(() => false), null);
});

// ---- heard-nothing (2026-12-22): TTS file proof + cmd path + depth ----
function wavBuffer({ seconds = 2, amplitude = 8000, sampleRate = 22050 } = {}) {
  const dataBytes = Math.floor(seconds * sampleRate) * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34); buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 44; i + 1 < buf.length; i += 2)
    buf.writeInt16LE(amplitude, i);
  return buf;
}

test('TTS inspect: wav duration/peak; non-wav bytes only', () => {
  const info = inspectTtsAudio(wavBuffer({ seconds: 2 }));
  assert.equal(info.durationMs, 2000);
  assert.ok(info.maxAmplitude > 1000);
  assert.ok(info.bytes > 80000);
  assert.deepEqual(inspectTtsAudio(Buffer.from('not audio'), 999),
    { bytes: 999, durationMs: null, maxAmplitude: null });
});

test('TTS plan: empty, blip, and silent files are refused loudly', async () => {
  const run = async () => '/tmp/line.wav';
  const base = { text: 'Welcome.', ttsCmd: 'x', run,
    exists: () => true };
  const good = await planSpeech({ ...base,
    statFile: () => ({ size: wavBuffer().length }),
    readFile: () => wavBuffer() });
  assert.equal(good.spoken, true);
  assert.equal(good.durationMs, 2000);
  assert.ok(good.bytes > 128);
  await assert.rejects(planSpeech({ ...base,
    statFile: () => ({ size: 44 }),
    readFile: () => wavBuffer({ seconds: 0 }) }), /only 44 bytes/);
  await assert.rejects(planSpeech({ ...base,
    statFile: () => ({ size: 2000 }),
    readFile: () => wavBuffer({ seconds: 0.05 }) }), /only 50ms/);
  await assert.rejects(planSpeech({ ...base,
    statFile: () => ({ size: wavBuffer().length }),
    readFile: () => wavBuffer({ amplitude: 0 }) }),
    /digitally silent/);
});

test('TTS cmd: repo-root vs Docker adapter path normalized', () => {
  const inDocker = p => p === 'scripts/tts-adapter.mjs';
  const fixed = normalizeTtsCmd(
    'node discord-bot/scripts/tts-adapter.mjs', inDocker);
  assert.equal(fixed.cmd, 'node scripts/tts-adapter.mjs');
  assert.match(fixed.note, /not found here/);
  const atRoot = p => p === 'discord-bot/scripts/tts-adapter.mjs';
  assert.equal(normalizeTtsCmd('node scripts/tts-adapter.mjs',
    atRoot).cmd, 'node discord-bot/scripts/tts-adapter.mjs');
  // Correct-as-is and unrelated commands untouched, no note.
  assert.deepEqual(normalizeTtsCmd(
    'node scripts/tts-adapter.mjs', inDocker),
    { cmd: 'node scripts/tts-adapter.mjs', note: null });
  assert.deepEqual(normalizeTtsCmd('my-tts --fast', inDocker),
    { cmd: 'my-tts --fast', note: null });
  assert.deepEqual(normalizeTtsCmd('', inDocker),
    { cmd: '', note: null });
});

test('TTS queue: depth visible, drains after failure too', async () => {
  const q = new SpeechQueue();
  let release;
  const gate = new Promise(r => { release = r; });
  const a = q.enqueue('General', async () => { await gate; });
  const b = q.enqueue('General', async () => {
    throw new Error('boom');
  });
  assert.equal(q.depth('General'), 2);
  release();
  await a;
  await assert.rejects(b);
  assert.equal(q.depth('General'), 0);
});
