// Capades townhall Discord bot — thin composition root (P5).
// Requires operator-supplied DISCORD_TOKEN (created by Jason in the Discord
// developer portal; this code never creates accounts, tokens, or spend).
// Domain runtimes live in bot-commands.js, bot-tts.js, bot-voice-runtime.js,
// bot-hearing-runtime.js, bot-chat-sync-runtime.js, bot-backup-runtime.js,
// bot-profile-commands.js, and bot-townhall-commands.js.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpsProxyAgent } from 'https-proxy-agent';

// VM egress is proxy-only: swap in a proxied ws subclass before importing
// discord.js so gateway websockets honor HTTPS_PROXY.
const proxyUrl = process.env.HTTPS_PROXY || process.env.https_proxy;
if (proxyUrl) {
  const agent = new HttpsProxyAgent(proxyUrl);
  const wsPkg = createRequire(import.meta.url)('ws');
  const OriginalWebSocket = wsPkg.WebSocket;
  class ProxiedWebSocket extends OriginalWebSocket {
    constructor(url, protocols, options = {}) {
      super(url, protocols, { ...options, agent });
    }
  }
  wsPkg.WebSocket = ProxiedWebSocket;
  globalThis.WebSocket = ProxiedWebSocket;
}

const {
  Client, GatewayIntentBits, SlashCommandBuilder, AttachmentBuilder,
  EmbedBuilder, PermissionFlagsBits, ChannelType,
} = await import('discord.js');
const voiceApi = await import('@discordjs/voice');
// Preloaded, never dynamically imported inside speaking-start (hearing reliability).
const prism = createRequire(import.meta.url)('prism-media');

import { McpClient } from './mcp.js';
import { RecordingGate, Floor } from './core.js';
import { ProfileStore } from './profile.js';
import { OfferStore } from './offer.js';
import { TierStore } from './tiers.js';
import { chatSyncEnabled } from './chat-sync.js';
import { BACKUP_SPEECH_VERSION } from './speech-playback.js';
import { buildCommands } from './bot-commands.js';
import { createTtsRuntime } from './bot-tts.js';
import { createVoiceRuntime } from './bot-voice-runtime.js';
import { createHearingRuntime } from './bot-hearing-runtime.js';
import { createChatSyncRuntime } from './bot-chat-sync-runtime.js';
import { createBackupRuntime } from './bot-backup-runtime.js';
import { createProfileCommands } from './bot-profile-commands.js';
import { createTownhallCommands } from './bot-townhall-commands.js';

const here = dirname(fileURLToPath(import.meta.url));
const profileDir = process.env.CAPADES_PROFILE_DIR ||
  join(here, '..', 'data', 'profiles');
const recordingRoot = process.env.CAPADES_RECORDING_DIR ||
  join(here, '..', 'data', 'recordings');
const mailboxUrl = process.env.CAPADES_MAILBOX_URL ||
  'https://capades.io/hosted/api/discord-profile.php';

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('DISCORD_TOKEN not set — operator creates the bot app/token; see README. Exiting.');
  process.exit(2);
}

const profiles = new ProfileStore(profileDir);
const offers = new OfferStore(profileDir);
const tiers = new TierStore(join(profileDir, '..'));
const mcp = new McpClient();
const gate = new RecordingGate();
const floor = new Floor();
const signals = [];

export const commands = buildCommands(SlashCommandBuilder);

// Chat sync needs MessageContent (privileged intent); CAPADES_DISCORD_CHAT_SYNC=0
// disables sync AND omits the intent so voice-only runs without that portal toggle.
const chatSyncOn = chatSyncEnabled(process.env);
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    ...(chatSyncOn ? [GatewayIntentBits.MessageContent] : []),
  ],
});
client.on('error', e => console.error('client error:', e.message));
client.on('shardError', e => console.error('shard error:', e.message));

const ttsChildren = new Map(); // child -> epoch
let voiceRuntime;
let hearingRuntime;
let backupRuntime;
let townhallCommands;

const tts = createTtsRuntime({
  env: process.env,
  getSpeechEpoch: () => voiceRuntime?.getSpeechEpoch?.() ?? 0,
  ttsChildren,
});

voiceRuntime = createVoiceRuntime({
  client,
  voiceApi,
  tts,
  ttsChildren,
  getBackupChannel: () => backupRuntime?.getBackupChannel?.() ?? null,
  getRecording: () => townhallCommands?.getRecording?.() ?? null,
  attachHearing: (conn, ch) => hearingRuntime.attachHearing(conn, ch),
  env: process.env,
});

hearingRuntime = createHearingRuntime({
  client,
  voiceApi,
  prism,
  voiceRuntime,
  getBackupChannel: () => backupRuntime?.getBackupChannel?.() ?? null,
  getBackupPoller: () => backupRuntime?.getBackupPoller?.() ?? null,
  getRecording: () => townhallCommands?.getRecording?.() ?? null,
  env: process.env,
});

const chatSyncRuntime = createChatSyncRuntime({
  client,
  chatSyncOn,
  PermissionFlagsBits,
  ChannelType,
  getBackupChannel: () => backupRuntime?.getBackupChannel?.() ?? null,
  getBackupPoller: () => backupRuntime?.getBackupPoller?.() ?? null,
  env: process.env,
});

backupRuntime = createBackupRuntime({
  client,
  voiceApi,
  PermissionFlagsBits,
  tts,
  voiceRuntime,
  hearingRuntime,
  chatSyncRuntime,
  getRecording: () => townhallCommands?.getRecording?.() ?? null,
  env: process.env,
});

const profileCommands = createProfileCommands({
  profiles,
  offers,
  mailboxUrl,
  AttachmentBuilder,
  EmbedBuilder,
});

townhallCommands = createTownhallCommands({
  client,
  voiceApi,
  prism,
  mcp,
  tiers,
  signals,
  recordingRoot,
  AttachmentBuilder,
  listenOptOuts: hearingRuntime.listenOptOuts,
  speak: (ch, text, opts) => voiceRuntime.speak(ch, text, opts),
  profileCommand: (ix, sub) => profileCommands.profileCommand(ix, sub),
  env: process.env,
});

voiceRuntime.registerVoiceStateListener();
chatSyncRuntime.registerMessageCreateListener();
townhallCommands.registerRecordingVoiceStateListener();
townhallCommands.registerInteractionListener();

setInterval(() => townhallCommands.sweepExpiredPrivateRooms()
  .catch(e => console.error('private sweep', e.message)), 3600e3).unref?.();

client.once('ready', async () => {
  console.log(`townhall bot ready as ${client.user.tag}; recording gate ${gate.state}; floor ${floor.holder ?? 'open'}; speech_build:${BACKUP_SPEECH_VERSION}`);
  for (const guild of client.guilds.cache.values()) {
    await guild.commands.set(commands).then(
      () => console.log(`slash commands registered in ${guild.name}: ${commands.map(c => '/' + c.name).join(' ')}`),
      e => console.error(`command registration failed in ${guild.name}:`, e.message));
  }
  backupRuntime.startDiscordBackup();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    console.log(`${signal}: stopping discord backup + bot`);
    await backupRuntime.getBackupPoller()?.stop().catch(() => {});
    for (const guild of client.guilds.cache.values())
      voiceApi.getVoiceConnection(guild.id)?.destroy();
    client.destroy();
    process.exit(0);
  });
}

client.login(token).catch(e => {
  if (/disallowed intent/i.test(String(e.message || e)))
    console.error('discord_chat_sync_unavailable ' +
      'reason:message_content (login refused: enable ' +
      'Message Content Intent in the Discord Developer ' +
      'Portal -> your app -> Bot -> Privileged Gateway ' +
      'Intents, then restart; or set ' +
      'CAPADES_DISCORD_CHAT_SYNC=0 to run without chat sync)');
  else console.error('discord login failed:', e.message);
  process.exit(2);
});
