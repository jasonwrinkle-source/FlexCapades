// P5 unit & architectural pins:
// 1. Shared voice-protocol-core.js (reused by both steward-livekit and discord-bot)
// 2. Split discord-bot/src/bot.js composition root (<250 lines) + 8 testable runtimes
// 3. Direct behavioral tests for bot-commands, bot-tts, bot-chat-sync-runtime, bot-backup-runtime
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCommands } from '../src/bot-commands.js';
import { createTtsRuntime, femaleKokoroVoice } from '../src/bot-tts.js';
import { createChatSyncRuntime } from '../src/bot-chat-sync-runtime.js';
import { createBackupRuntime } from '../src/bot-backup-runtime.js';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..');
const proto = require(join(repoRoot, 'steward-livekit', 'src', 'voice-protocol-core.js'));

test('P5 voice-protocol-core: cleanSeats strips Veiled identity and normalizes explicit-true consent', () => {
  const cleaned = proto.cleanSeats({
    s1: { consentGranted: true, veiled: false, name: 'Alice' },
    s2: { consentGranted: 'yes', veiled: false, name: 'Bob' },
    s3: {
      consentGranted: true, veiled: true, name: 'Secret',
      nameSharedScopes: ['whole'], sharedScopes: ['whole'], nameSharedScope: 'whole',
    },
  });
  assert.equal(cleaned.s1.consentGranted, true);
  assert.equal(cleaned.s1.name, 'Alice');
  assert.equal(cleaned.s2.consentGranted, false);
  assert.equal(cleaned.s3.consentGranted, true);
  assert.equal(cleaned.s3.veiled, true);
  assert.equal('name' in cleaned.s3, false);
  assert.equal('nameSharedScopes' in cleaned.s3, false);
  assert.equal('sharedScopes' in cleaned.s3, false);
  assert.equal('nameSharedScope' in cleaned.s3, false);
});

test('P5 voice-protocol-core: enqueueTypedAnswerEntry priority lane + cap + flushTypedAnswerOutbox chunking', async () => {
  const target = {
    pendingTypedAnswers: [],
    pendingTypedAskAcks: [{ session_id: 'sess-1', scope: 'whole', id: 'dup-1' }],
  };
  proto.enqueueTypedAnswerEntry(target.pendingTypedAnswers, {
    session_id: 'sess-1', scope: 'whole', id: 't-1',
    seat_id: 'seat-1', audience: 'voice_transcript', answerText: 'hello', relayed: true,
  }, { cap: 100, priorityAudience: 'byok_llm_request' });
  proto.enqueueTypedAnswerEntry(target.pendingTypedAnswers, {
    session_id: 'sess-1', scope: 'whole', id: 'byok-1',
    seat_id: 'seat-host', audience: 'byok_llm_request', answerText: '{}', relayed: false,
  }, { cap: 100, priorityAudience: 'byok_llm_request' });
  assert.equal(target.pendingTypedAnswers[0].id, 'byok-1', 'priority audience jumps queue');

  // Duplicate ignored
  const dupRes = proto.enqueueTypedAnswerEntry(target.pendingTypedAnswers, {
    session_id: 'sess-1', scope: 'whole', id: 'byok-1',
    seat_id: 'seat-host', audience: 'byok_llm_request', answerText: '{}', relayed: false,
  }, { cap: 100, priorityAudience: 'byok_llm_request' });
  assert.equal(dupRes.added, false);

  const postedBodies = [];
  const res = await proto.flushTypedAnswerOutbox(target, {
    url: 'https://capades.io/hosted/api/voice-token.php',
    workerKey: 'wk-test',
    fetchImpl: async (_url, init) => {
      postedBodies.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ ok: true }) };
    },
  });
  assert.equal(res.posted, 2);
  assert.equal(res.pending, 0);
  assert.equal(target.pendingTypedAskAcks.length, 0);
  assert.equal(postedBodies.length, 1);
  assert.deepEqual(postedBodies[0].typed_ask_acks, ['dup-1']);
  assert.equal(postedBodies[0].typed_answers[0].id, 'byok-1');
});

test('P5 voice-protocol-core: repend queue respects due time and dedupes to earliest timestamp', () => {
  const list = [];
  proto.queueRependEntry(list, 'a1', 1000, 500);
  proto.queueRependEntry(list, 'a1', 1000, 100);
  proto.queueRependEntry(list, 'a2', 1000, 1000);
  assert.deepEqual(proto.drainDueRependIds(list, 1050), []);
  assert.deepEqual(proto.drainDueRependIds(list, 1100), ['a1']);
  assert.deepEqual(list, [{ id: 'a2', at: 2000 }]);
});

test('P5 bot-commands: pure builder registers /townhall and /profile subcommands without Discord login', () => {
  class FakeBuilder {
    constructor() { this.data = { options: [] }; }
    setName(n) { this.data.name = n; return this; }
    setDescription(d) { this.data.description = d; return this; }
    setRequired(r) { this.data.required = r; return this; }
    addChoices(...c) { this.data.choices = c; return this; }
    addSubcommand(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    addStringOption(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    addIntegerOption(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    addChannelOption(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    addUserOption(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    addAttachmentOption(fn) { const b = new FakeBuilder(); fn(b); this.data.options.push(b.data); return this; }
    toJSON() { return this.data; }
  }
  const cmds = buildCommands(FakeBuilder);
  assert.deepEqual(cmds.map(c => c.name), ['townhall', 'profile']);
  const townhallSubs = cmds[0].options.map(o => o.name);
  const profileSubs = cmds[1].options.map(o => o.name);
  for (const sub of ['topic', 'split', 'reconvene', 'speak', 'vote', 'record', 'listen-optout', 'qr', 'tiers', 'private', 'grant'])
    assert.ok(townhallSubs.includes(sub), 'missing /townhall ' + sub);
  for (const sub of ['share', 'get', 'scope', 'list', 'delete', 'claims', 'revoke', 'unrevoke', 'key', 'claim', 'keys', 'offer'])
    assert.ok(profileSubs.includes(sub), 'missing /profile ' + sub);
});

test('P5 bot-tts: female-only guard, superseded steward voice rejection, picker override, stale speed guard', () => {
  assert.equal(femaleKokoroVoice('am_michael', 'af_heart'), 'af_heart');
  assert.equal(femaleKokoroVoice('af_aoede', 'af_heart'), 'af_aoede');
  const tts = createTtsRuntime({
    env: {
      CAPADES_STEWARD_VOICE: 'af_nicole',
      CAPADES_STEWARD_SPEED: '0.88',
      CAPADES_FACILITATOR_VOICE: 'am_adam',
      CAPADES_FACILITATOR_SPEED: '0.98',
    },
    log: () => {},
    error: () => {},
  });
  assert.equal(tts.kokoroVoiceFor('steward'), 'af_sarah');
  assert.equal(tts.kokoroSpeedFor('steward'), 1.15);
  assert.equal(tts.kokoroVoiceFor('facilitator'), 'af_heart');
  assert.equal(tts.kokoroSpeedFor('facilitator'), 1.05);
  tts.setPickedVoices({ facilitator: 'af_bella', steward: 'am_michael' });
  assert.equal(tts.kokoroVoiceFor('facilitator'), 'af_bella');
  assert.equal(tts.kokoroVoiceFor('steward'), 'af_sarah', 'male voice ignored in picker');
});

test('P5 bot-chat-sync-runtime: 18+ NSFW voice channel stays strictly isolated from #general', async () => {
  const sent = [];
  const generalText = {
    id: 'txt-general', name: 'general', guildId: 'g1', type: 0, nsfw: false,
    isTextBased: () => true,
    permissionsFor: () => ({ has: () => true }),
    send: async p => { sent.push({ ch: 'general', ...p }); return { id: 'm1' }; },
  };
  const nsfwVoice = {
    id: 'vc-nsfw', name: '18-plus', guildId: 'g1', type: 2, nsfw: true,
    isTextBased: () => true,
    permissionsFor: () => ({ has: () => true }),
    send: async p => { sent.push({ ch: 'nsfw', ...p }); return { id: 'm2' }; },
  };
  const guild = {
    id: 'g1',
    members: { me: { id: 'bot-1' } },
    channels: { cache: new Map([['txt-general', generalText], ['vc-nsfw', nsfwVoice]]) },
  };
  nsfwVoice.guild = guild;
  generalText.guild = guild;
  const chatSync = createChatSyncRuntime({
    client: { user: { id: 'bot-1' }, channels: { cache: guild.channels.cache }, on: () => {} },
    chatSyncOn: true,
    PermissionFlagsBits: { ViewChannel: 'ViewChannel', SendMessages: 'SendMessages' },
    ChannelType: { GuildText: 0, GuildAnnouncement: 5, GuildVoice: 2, GuildStageVoice: 13 },
    getBackupChannel: () => nsfwVoice,
    getBackupPoller: () => null,
    env: {},
    log: () => {},
    error: () => {},
  });
  const resolved = await chatSync.resolveChatSyncChannel(nsfwVoice);
  assert.equal(resolved.id, 'vc-nsfw');
  await chatSync.flushSyncBatch(['[room] Alice: hello']);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].ch, 'nsfw');
});

test('P5 bot-backup-runtime: verifyDiscordChannelForCtx enforces vanilla vs 18+ NSFW separation', async () => {
  const vanillaVoice = {
    id: 'vc-gen', name: 'General', guildId: 'g1', type: 2, nsfw: false,
    permissionsFor: () => ({ has: () => true }),
  };
  const adultVoice = {
    id: 'vc-18', name: 'AfterDark', guildId: 'g1', type: 2, nsfw: true,
    permissionsFor: () => ({ has: () => true }),
  };
  const guild = {
    id: 'g1', name: 'TestGuild',
    members: { me: { id: 'bot-1' } },
    channels: { cache: new Map([['vc-gen', vanillaVoice], ['vc-18', adultVoice]]) },
  };
  vanillaVoice.guild = guild;
  adultVoice.guild = guild;
  const backup = createBackupRuntime({
    client: {
      user: { id: 'bot-1' },
      channels: { cache: guild.channels.cache, fetch: async id => guild.channels.cache.get(id) || null },
      guilds: { cache: new Map([['g1', guild]]) },
    },
    voiceApi: { VoiceConnectionStatus: {}, getVoiceConnection: () => null, generateDependencyReport: () => '' },
    PermissionFlagsBits: { ViewChannel: 'ViewChannel', Connect: 'Connect' },
    tts: {},
    voiceRuntime: {},
    hearingRuntime: {},
    chatSyncRuntime: {},
    env: {},
    log: () => {},
    error: () => {},
  });
  const cfg = { channelId: 'vc-gen', guildId: 'g1', channelName: 'General' };
  const okVanilla = await backup.verifyDiscordChannelForCtx(cfg, { skin: 'fores', discordChannelId: 'vc-gen' });
  assert.equal(okVanilla.ok, true);
  const badVanillaOnNsfw = await backup.verifyDiscordChannelForCtx(cfg, { skin: 'fores', discordChannelId: 'vc-18' });
  assert.equal(badVanillaOnNsfw.ok, false);
  assert.equal(badVanillaOnNsfw.reason, 'discord_vanilla_channel_required');
  const badSexOnVanilla = await backup.verifyDiscordChannelForCtx(cfg, { skin: 'sexcapades', discordChannelId: 'vc-gen' });
  assert.equal(badSexOnVanilla.ok, false);
  assert.equal(badSexOnVanilla.reason, 'discord_nsfw_channel_required');
  const okSexOnNsfw = await backup.verifyDiscordChannelForCtx(cfg, { skin: 'sexcapades', discordChannelId: 'vc-18' });
  assert.equal(okSexOnNsfw.ok, true);
  assert.equal(okSexOnNsfw.nsfw, true);
});

test('P5 architecture pins: bot.js is a thin composition root and both workers delegate to voice-protocol-core', () => {
  const botSrc = fs.readFileSync(join(repoRoot, 'discord-bot', 'src', 'bot.js'), 'utf8');
  const botLines = botSrc.replace(/\r\n/g, '\n').split('\n').length;
  assert.ok(botLines <= 250, `bot.js should stay thin composition root (<=250 lines), got ${botLines}`);
  for (const mod of [
    './bot-commands.js', './bot-tts.js', './bot-voice-runtime.js',
    './bot-hearing-runtime.js', './bot-chat-sync-runtime.js',
    './bot-backup-runtime.js', './bot-profile-commands.js',
    './bot-townhall-commands.js',
  ]) {
    assert.ok(botSrc.includes(mod), `bot.js must import ${mod}`);
  }
  const workerSrc = fs.readFileSync(join(repoRoot, 'steward-livekit', 'src', 'worker.js'), 'utf8');
  const pollerSrc = fs.readFileSync(join(repoRoot, 'discord-bot', 'src', 'backup-poller.js'), 'utf8');
  assert.ok(workerSrc.includes('./voice-protocol-core'), 'steward-livekit worker.js must require voice-protocol-core');
  assert.ok(pollerSrc.includes('voice-protocol-core.js'), 'discord-bot backup-poller.js must load voice-protocol-core.js');
  assert.ok(!workerSrc.includes('function cleanSeats('), 'worker.js must not duplicate cleanSeats');
  assert.ok(!pollerSrc.includes('function cleanSeats('), 'backup-poller.js must not duplicate cleanSeats');
});
