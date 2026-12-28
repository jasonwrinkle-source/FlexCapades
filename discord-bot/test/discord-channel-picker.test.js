import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  DiscordBackupPoller,
  DEFAULT_VOICE_TOKEN_URL,
} from '../src/backup-poller.js';
import { createStewardSessionHandler } from '../src/steward-session.js';

const require = createRequire(import.meta.url);
const { FacilitatorSession } = require('../../steward-livekit/src/session.js');

const CHANNELS = [
  { id: '1575815168275906724', name: 'General', kind: 'voice', nsfw: false, position: 0 },
  { id: '1576120338012577852', name: 'townhall-indabas', kind: 'stage', nsfw: false, position: 1 },
  { id: '1576120752715997377', name: 'nsfw-voice', kind: 'voice', nsfw: true, position: 2 },
];

const CONFIG = {
  enabled: true,
  workerKey: 'w'.repeat(24),
  url: DEFAULT_VOICE_TOKEN_URL,
  channelId: '1575815168275906724',
  guildId: '1575815167789244466',
  guildName: '',
  channelName: '',
  channelConfigured: true,
  pollMs: 2000,
  workerId: 'discord-picker-test',
  stewardBrainEnabled: true,
};

function makeFeed(polls) {
  const bodies = [];
  let i = 0;
  const fetchImpl = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    bodies.push(body);
    if (body.action === 'typed_answer') {
      return { ok: true, json: async () => ({ ok: true, stored: body.typed_answers.length }) };
    }
    const payload = polls[Math.min(i, polls.length - 1)];
    i += 1;
    return { ok: true, json: async () => payload };
  };
  return { fetchImpl, bodies };
}

function makeVerifier(channels = CHANNELS) {
  return async (ctx) => {
    const isAdult = /^sex/i.test(String(ctx.skin || ''));
    const requestedId = String(ctx.discordChannelId || '');
    const ch = channels.find((c) => c.id === requestedId) || null;
    if (!ch) return { ok: false, reason: 'discord_channel_not_found' };
    if (isAdult && !ch.nsfw) return { ok: false, reason: 'discord_nsfw_channel_required' };
    if (!isAdult && ch.nsfw) return { ok: false, reason: 'discord_vanilla_channel_required' };
    return { ok: true, channelId: ch.id, channelName: ch.name, nsfw: !!ch.nsfw };
  };
}

test('poller publishes voice + stage + 18+ channels on assignment_poll and updates on change', async () => {
  const { fetchImpl, bodies } = makeFeed([
    { ok: true, assignments: [], updates: [], server_time_ms: 1000 },
    { ok: true, assignments: [], updates: [], server_time_ms: 2000 },
    { ok: true, assignments: [], updates: [], server_time_ms: 3000 },
  ]);
  let list = CHANNELS.slice(0, 2);
  const poller = new DiscordBackupPoller({
    config: CONFIG,
    fetchImpl,
    getDiscordChannels: () => list,
    speak: async () => {},
    log: () => {},
    error: () => {},
  });
  await poller.pollOnce();
  await poller.pollOnce(); // unchanged -> omitted
  list = CHANNELS.slice(); // added nsfw-voice -> resent
  await poller.pollOnce();

  assert.equal(bodies.length, 3);
  assert.equal(bodies[0].discord_channels.length, 2);
  assert.equal(bodies[0].discord_channels[1].kind, 'stage');
  assert.equal(bodies[0].discord_channels[1].name, 'townhall-indabas');
  assert.equal(bodies[1].discord_channels, undefined);
  assert.equal(bodies[2].discord_channels.length, 3);
  assert.equal(bodies[2].discord_channels[2].nsfw, true);
});

test('adult sexcapades claim allowed ONLY on verified 18+ nsfw channel; non-nsfw refused', async () => {
  const claims = [];
  const logs = [];
  const assignBad = {
    assignment_id: 'asg-sex-bad',
    room: 'QNGTSB',
    scope: 'whole',
    skin: 'sexcapades',
    transport: 'discord',
    session_id: 'sess-sex-1',
    discord_channel_id: '1575815168275906724', // General (nsfw:false)
    seats: { 'seat-1': { consentGranted: true } },
  };
  const assignGood = {
    ...assignBad,
    assignment_id: 'asg-sex-good',
    discord_channel_id: '1576120752715997377', // nsfw-voice (nsfw:true)
  };
  const { fetchImpl } = makeFeed([
    { ok: true, assignments: [assignBad], updates: [], server_time_ms: 1000 },
    { ok: true, assignments: [assignGood], updates: [], server_time_ms: 2000 },
  ]);
  const poller = new DiscordBackupPoller({
    config: CONFIG,
    fetchImpl,
    verifyDiscordChannel: makeVerifier(),
    onClaim: async (ctx) => {
      claims.push({ room: ctx.room, channelId: ctx.discordChannelId, nsfw: ctx.nsfwChannelVerified });
      return { inviteUrl: 'https://discord.gg/nsfw123', channel: 'nsfw-voice' };
    },
    speak: async () => {},
    log: (...a) => logs.push(a.join(' ')),
    error: () => {},
  });

  await poller.pollOnce();
  assert.equal(claims.length, 0, 'sexcapades on General must be refused');
  assert.ok(logs.some((l) => l.includes('discord_nsfw_channel_required')));

  await poller.pollOnce();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(claims.length, 1, 'sexcapades on verified 18+ nsfw-voice must be claimed');
  assert.equal(claims[0].channelId, '1576120752715997377');
  assert.equal(claims[0].nsfw, true);
});

test('vanilla room refused on 18+ channel and allowed to live-switch to stage channel', async () => {
  const claims = [];
  const logs = [];
  const assignBad = {
    assignment_id: 'asg-van-bad',
    room: 'VAN1',
    scope: 'whole',
    skin: 'quest',
    transport: 'discord',
    session_id: 'sess-van-1',
    discord_channel_id: '1576120752715997377', // nsfw-voice
    seats: { 'seat-1': { consentGranted: true } },
  };
  const assignGood = {
    ...assignBad,
    assignment_id: 'asg-van-good',
    discord_channel_id: '1575815168275906724', // General
  };
  const switchToStage = {
    assignment_id: 'asg-van-good',
    room: 'VAN1',
    scope: 'whole',
    skin: 'quest',
    transport: 'discord',
    session_id: 'sess-van-1',
    discord_channel_id: '1576120338012577852', // townhall-indabas (Stage)
    seats: { 'seat-1': { consentGranted: true } },
  };
  const { fetchImpl } = makeFeed([
    { ok: true, assignments: [assignBad], updates: [], server_time_ms: 1000 },
    { ok: true, assignments: [assignGood], updates: [], server_time_ms: 2000 },
    { ok: true, assignments: [], updates: [switchToStage], server_time_ms: 3000 },
  ]);
  const poller = new DiscordBackupPoller({
    config: CONFIG,
    fetchImpl,
    verifyDiscordChannel: makeVerifier(),
    onClaim: async (ctx) => {
      claims.push({ room: ctx.room, channelId: ctx.discordChannelId, nsfw: ctx.nsfwChannelVerified });
      return { inviteUrl: 'https://discord.gg/ok', channel: ctx.discordChannelId };
    },
    speak: async () => {},
    log: (...a) => logs.push(a.join(' ')),
    error: () => {},
  });

  await poller.pollOnce();
  assert.equal(claims.length, 0);
  assert.ok(logs.some((l) => l.includes('discord_vanilla_channel_required')));

  await poller.pollOnce();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(claims.length, 1);
  assert.equal(claims[0].channelId, '1575815168275906724');

  await poller.pollOnce();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(claims.length, 2, 'live discord_channel_id update must trigger rejoin on Stage channel');
  assert.equal(claims[1].channelId, '1576120338012577852');
});

test('FacilitatorSession + steward-session allow sexcapades ONLY with allowAdultNsfwChannel and never private', async () => {
  assert.throws(
    () => new FacilitatorSession({ room: 'QNGTSB', scope: 'whole', skin: 'sexcapades' }),
    /vanilla_law/,
    'default FacilitatorSession must still refuse adult skins'
  );
  assert.throws(
    () => new FacilitatorSession({
      room: 'QNGTSB', scope: 'private-seat1', skin: 'sexcapades',
      ownerSeatId: 'seat1', allowAdultNsfwChannel: true,
    }),
    /vanilla_law/,
    'private scope must stay refused on adult skins even with allowAdultNsfwChannel'
  );
  const s = new FacilitatorSession({
    room: 'QNGTSB', scope: 'whole', skin: 'sexcapades',
    allowAdultNsfwChannel: true,
  });
  assert.equal(s.skin, 'sexcapades');

  const h = createStewardSessionHandler({ env: { CAPADES_STEWARD_BRAIN_ENABLED: '1' }, log: () => {} });
  assert.throws(
    () => h.ensure({
      room: 'QNGTSB', scope: 'whole', skin: 'sexcapades',
      sessionId: 'sess-bad', assignmentId: 'asg-bad', seats: {},
      nsfwChannelVerified: false,
    }),
    /vanilla_law/
  );
  const okCtx = {
    room: 'QNGTSB', scope: 'whole', skin: 'sexcapades',
    sessionId: 'sess-ok', assignmentId: 'asg-ok', seats: {},
    nsfwChannelVerified: true,
  };
  h.ensure(okCtx);
  const res = await h.speakVerbatim(okCtx, { id: 'v-nsfw-1', text: 'Welcome to 18+ room.' });
  assert.deepEqual(res.spokenLines, [{ text: 'Welcome to 18+ room.', voice: 'facilitator' }]);
  h.close(okCtx);
});

test('bot.js isolates 18+ channel chat sync (never falls back to #general)', () => {
  const srcDir = new URL('../src/', import.meta.url);
  const botSrc = fs.readdirSync(srcDir)
    .filter((f) => /^bot(?:-[a-z0-9-]+)?\.js$/.test(f))
    .map((f) => fs.readFileSync(new URL(f, srcDir), 'utf8'))
    .join('\n');
  assert.match(botSrc, /if \(voiceChannel\?\.nsfw === true\)/, 'resolveChatSyncChannel must isolate 18+ channels');
  assert.match(botSrc, /backupChannel\?\.nsfw === true/, 'flushSyncBatch and messageCreate must isolate 18+ channels');
  assert.match(botSrc, /ChannelType\.GuildStageVoice/, 'bot must include Stage channels in catalog');
  assert.match(botSrc, /verifyDiscordChannelForCtx/, 'bot must verify Discord channels against skin/nsfw');
});
