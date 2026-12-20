import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RecordingSession, recordingDirName, twoQrLinks, inviteOptions,
  validateRoomUrl, validateDiscordInviteUrl,
  planSpeech, SpeechQueue, findTtsEngine, TTS_MAX_CHARS,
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
  assert.equal(findTtsEngine(() => true), 'espeak-ng');
  assert.equal(findTtsEngine(() => false), null);
});
