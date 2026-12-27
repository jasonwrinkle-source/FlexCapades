// Capades townhall Discord bot — VM-hosted, outbound only.
// Requires operator-supplied DISCORD_TOKEN (created by Jason in the Discord
// developer portal; this code never creates accounts, tokens, or spend).
// Voice TTS is pluggable via CAPADES_TTS_CMD (text on stdin, audio file path
// on stdout); without it, facilitator lines post as text and are flagged.
import { createRequire } from 'node:module';
import { HttpsProxyAgent } from 'https-proxy-agent';

// VM egress is proxy-only: direct TCP to the Discord gateway gets intercepted
// and fails TLS ("wrong version number"). REST goes through undici's
// env-proxy support (NODE_USE_ENV_PROXY=1), but discord.js/@discordjs/ws
// expose no websocket agent option and capture ws.WebSocket at import time —
// so swap in a proxied ws subclass before importing discord.js.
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
const { Client, GatewayIntentBits, SlashCommandBuilder, AttachmentBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType } = await import('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus,
  VoiceConnectionStatus, entersState,
  getVoiceConnection, generateDependencyReport, EndBehaviorType } = await import('@discordjs/voice');
import { execFile, spawn } from 'node:child_process';
import { hearingEnabled, pcm48StereoToWav16Mono,
  utteranceWorthTranscribing, cleanTranscript,
  transcriptPlausible,
  whisperArgs, whisperAudioCtx, receiverFrozenDecision,
  attachDiscordHearing } from './hearing.js';
// Preloaded, never dynamically imported inside speaking-start:
// packets arriving before receiver.subscribe() exists are
// dropped, and a late subscribe after a short utterance left a
// zero-packet stream that leaked the per-user entry and made
// the bot deaf to that person for the process life
// (2026-12-22 23:06 CST hearing failure).
const prism = createRequire(import.meta.url)('prism-media');
import { McpClient } from './mcp.js';
import { assertVanillaRoom, anonymizeSignal, assignSubgroups, advanceTopic, RecordingGate, Floor } from './core.js';
import { ProfileStore, canFetch, extractAvatar } from './profile.js';
import { OfferStore, parseOfferToken, parseKeyCode, sealProfile, pubFingerprint } from './offer.js';
import { TIERS, PRIVATE_CATEGORY, MAX_PRIVATE_ROOMS_PER_HOST, TierStore, privateOverwrites, slugRoomName } from './tiers.js';
import { RecordingSession, recordingDirName, twoQrLinks, inviteOptions,
  validateRoomUrl, planSpeech, SpeechQueue, normalizeTtsCmd } from './remainder.js';
import { DiscordBackupPoller, resolveBackupConfig, chunkForSpeech } from './backup-poller.js';
import { StewardDoorbellWaker, resolveDoorbellConfig } from './doorbell-waker.js';
import { chatSyncEnabled, formatRoomLine, isOwnSyncMessage,
  isSyncChannel, RateLimiter,
  resolveTextChannelName, NearDuplicateSyncFilter,
  SUPPRESS_NOTIFICATIONS, pickSyncDestination,
  SyncBatcher }
  from './chat-sync.js';
import { isSpeakableChannel, isStageChannel, findSpeakableChannel } from './voice-channel.js';
import { createStewardSessionHandler } from './steward-session.js';
import { BACKUP_SPEECH_VERSION, countListeners, waitForListener,
  botAudibilityBlockers, playAndWait, PlaybackError,
  UnheardLineQueue, RecentSpeechDedupe, mergeTinyChunks,
  padWavSilence, redactVoiceDebug,
  wavDurationMs } from './speech-playback.js';
import net from 'node:net';
import { createWriteStream, existsSync, mkdirSync, writeFileSync,
  statSync, readFileSync, mkdtempSync, rmSync, openSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const profileDir = process.env.CAPADES_PROFILE_DIR ||
  join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'profiles');
const profiles = new ProfileStore(profileDir);
const offers = new OfferStore(profileDir);
const tiers = new TierStore(join(profileDir, '..'));
// Sentinel mailbox: "Share via Sentinel" pushes from the app land here
// (the bot is outbound-only, so capades.io holds the mailbox and this
// bot proxies claims, gets, and QR-key tracking from Discord).
const mailboxUrl = process.env.CAPADES_MAILBOX_URL ||
  'https://capades.io/hosted/api/discord-profile.php';
async function mailbox(payload) {
  const r = await fetch(mailboxUrl, { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.ok) throw new Error(j?.error || `Sentinel mailbox failed (${r.status})`);
  return j;
}
// Profile reply with the avatar as embed thumbnail (attachment://).
// Returns { embeds, avatarFile } — avatarFile rides in files[].
function profileEmbed(record, description) {
  const avatar = extractAvatar(record.profileBuf, record.profileFile);
  const embed = new EmbedBuilder()
    .setTitle(record.name || 'Capades profile')
    .setDescription(description)
    .setFooter({ text: `Maps: ${(record.skins || [record.skin]).join(', ')} · ${record.ratingCount} ratings` });
  if (avatar) embed.setThumbnail(`attachment://${avatar.name}`);
  return { embeds: [embed],
    avatarFile: avatar ? new AttachmentBuilder(avatar.buf, { name: avatar.name }) : null };
}

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('DISCORD_TOKEN not set — operator creates the bot app/token; see README. Exiting.'); process.exit(2); }
const mcp = new McpClient();
const gate = new RecordingGate();
const floor = new Floor();
const signals = [];

export const commands = [
  new SlashCommandBuilder().setName('townhall').setDescription('Capades townhall controls')
    .addSubcommand(s => s.setName('topic').setDescription('Advance widgets to a topic (MCP show_topic)')
      .addStringOption(o => o.setName('id').setDescription('Topic id').setRequired(true)))
    .addSubcommand(s => s.setName('split').setDescription('Move members into subgroup voice channels')
      .addIntegerOption(o => o.setName('size').setDescription('Subgroup size'))
      .addStringOption(o => o.setName('primary').setDescription('viewpoint | age-cognitive')))
    .addSubcommand(s => s.setName('reconvene').setDescription('Move everyone back to whole-room channel'))
    .addSubcommand(s => s.setName('speak').setDescription('Facilitator line into a voice channel')
      .addStringOption(o => o.setName('text').setDescription('Line').setRequired(true))
      .addChannelOption(o => o.setName('channel').setDescription('Voice channel (default: yours; use for subgroups)')))
    .addSubcommand(s => s.setName('vote').setDescription('Silent Stay/Next/Suggest')
      .addStringOption(o => o.setName('choice').setDescription('stay|next|suggest').setRequired(true)))
    .addSubcommand(s => s.setName('record').setDescription('Recording capture (host; consent announced first)')
      .addStringOption(o => o.setName('action').setDescription('announce | start | stop | status').setRequired(true)
        .addChoices({ name: 'announce — consent announcement first', value: 'announce' },
          { name: 'start — begin capture (after announce)', value: 'start' },
          { name: 'stop — end capture, write manifest', value: 'stop' },
          { name: 'status', value: 'status' })))
    .addSubcommand(s => s.setName('record-optout').setDescription('Opt out of recording capture for this session'))
    .addSubcommand(s => s.setName('listen-optout').setDescription('Opt out of Steward voice transcription for this session'))
    .addSubcommand(s => s.setName('qr').setDescription('Two QR codes: Capades room + Discord channel (host)')
      .addStringOption(o => o.setName('room-url').setDescription('Capades room join URL (default: CAPADES_ROOM_URL)'))
      .addChannelOption(o => o.setName('channel').setDescription('Discord channel the invite lands in (default: your voice channel)')))
    .addSubcommand(s => s.setName('tiers').setDescription('Freemium tiers, pricing, and your entitlements'))
    .addSubcommand(s => s.setName('private').setDescription('Your private voice room (private-voice or church tier)')
      .addStringOption(o => o.setName('name').setDescription('Room name')))
    .addSubcommand(s => s.setName('close-private').setDescription('Close your private voice room'))
    .addSubcommand(s => s.setName('grant').setDescription('Record a verified Patreon purchase (guild managers)')
      .addUserOption(o => o.setName('user').setDescription('Host/organization payer').setRequired(true))
      .addStringOption(o => o.setName('tier').setDescription('Tier bought').setRequired(true)
        .addChoices({ name: 'Roster window $5/30d', value: 'roster_window' },
          { name: 'Private voice $5/30d', value: 'private_voice' },
          { name: 'Church $25/month', value: 'church' }))),
  new SlashCommandBuilder().setName('profile').setDescription('Share/fetch your Capades profile (with picture) under a consent scope')
    .addSubcommand(s => s.setName('share').setDescription('Upload your app profile export + optional picture')
      .addAttachmentOption(o => o.setName('file').setDescription('Profile export from the app (.CapadesIO/.json/.png)').setRequired(true))
      .addAttachmentOption(o => o.setName('picture').setDescription('Profile picture'))
      .addStringOption(o => o.setName('scope').setDescription('private = only you (device transfer); server = members can fetch')
        .addChoices({ name: 'private — only me', value: 'private' }, { name: 'server — members can fetch', value: 'server' }))
      .addStringOption(o => o.setName('skins').setDescription('Bundle only: maps to keep, e.g. fores,quest (default: maps ticked in the app)')))
    .addSubcommand(s => s.setName('get').setDescription('Fetch a shared profile to import on this device')
      .addUserOption(o => o.setName('user').setDescription('Whose profile (default: yours)')))
    .addSubcommand(s => s.setName('scope').setDescription('Change who may fetch your stored profile')
      .addStringOption(o => o.setName('scope').setDescription('New scope').setRequired(true)
        .addChoices({ name: 'private — only me', value: 'private' }, { name: 'server — members can fetch', value: 'server' })))
    .addSubcommand(s => s.setName('list').setDescription('Profiles shared with this server'))
    .addSubcommand(s => s.setName('delete').setDescription('Delete your stored profile and picture'))
    .addSubcommand(s => s.setName('claims').setDescription('Who got copies of your shared profile'))
    .addSubcommand(s => s.setName('revoke').setDescription('Revoke your Discord share: delete Sentinel copy, stop serving'))
    .addSubcommand(s => s.setName('unrevoke').setDescription('Un-revoke: restore server sharing, or how to restore a revoked share'))
    .addSubcommand(s => s.setName('key').setDescription('Register your app device keys (from Edit profile) for QR offers')
      .addStringOption(o => o.setName('signing-key').setDescription('Your signing key code — authorizes your QR offers'))
      .addStringOption(o => o.setName('recipient-key').setDescription('Your recipient key code — profiles sealed to you')))
    .addSubcommand(s => s.setName('claim').setDescription('Claim a profile offered by QR code, sealed to your key')
      .addStringOption(o => o.setName('code').setDescription('Offer code from the QR landing page').setRequired(true))
      .addStringOption(o => o.setName('key').setDescription('Your recipient key code (only for bearer sync-card offers)')))
    .addSubcommand(s => s.setName('keys').setDescription('Your QR keys Sentinel tracks (permanent cards + temporary)'))
    .addSubcommand(s => s.setName('offer').setDescription('Offer your stored profile to a member, sealed to their registered key')
      .addUserOption(o => o.setName('user').setDescription('Recipient member').setRequired(true))
      .addStringOption(o => o.setName('skin').setDescription('Map to offer (default: first stored map)'))),
].map(c => c.toJSON());

// Chat sync needs message text: MessageContent is a
// privileged intent — it must ALSO be enabled for this app
// in the Discord Developer Portal (Bot -> Privileged Gateway
// Intents -> Message Content Intent), or login is refused
// with disallowed intents. CAPADES_DISCORD_CHAT_SYNC=0
// disables sync AND omits the intent, so the bot still runs
// (voice only) before that portal step is done.
const chatSyncOn = chatSyncEnabled(process.env);
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages,
    ...(chatSyncOn ? [GatewayIntentBits.MessageContent] : [])],
});
client.on('error', e => console.error('client error:', e.message));
client.on('shardError', e => console.error('shard error:', e.message));

const speechQueue = new SpeechQueue();
// 90s window: a slow generation + playback outlived the
// 25s window, so the final reply / speaker echo landed
// after dedupe forgot the streamed sentences (live
// 2026-12-23 repetition after 21.8s generation).
const recentSpeech = new RecentSpeechDedupe(
  { windowMs: 90000 });
// Dialog interrupt / barge-in (Jason 2026-12-22): a new
// whole-room message, a verbatim director line, or a human
// speaking over the bot cuts current speech instead of
// queueing behind it. Epoch drops queued chunks of the
// interrupted line; the new line captures the new epoch.
let speechEpoch = 0;
let currentPlayer = null;
let currentPlayerConn = null;
let botSpeakingSince = 0;
// In-flight TTS adapter children by epoch + waiters woken on
// interrupt. Without these, an interrupted line's pipeline
// synthesis kept running (blocking the serial Kokoro daemon
// and the speech queue unit awaiting it), so the interrupting
// reply's first audio waited behind dead synthesis — the
// horrible interrupt lag.
const ttsChildren = new Map(); // child -> epoch
const epochWaiters = new Set();
function waitEpochChange(epoch) {
  if (epoch !== speechEpoch) return Promise.resolve();
  return new Promise(res => epochWaiters.add(res));
}
function interruptSpeech(reason) {
  speechEpoch += 1;
  // Dedupe survives interrupt (live 23:38 repeating):
  // clearing it let a stale final reply re-speak the
  // streamed opening after the new turn arrived.
  const was = !!currentPlayer;
  try { currentPlayer?.stop(true); } catch { /* already idle */ }
  currentPlayer = null; currentPlayerConn = null;
  let killed = 0;
  for (const [child, ep] of ttsChildren)
    if (ep < speechEpoch) {
      try { child.kill('SIGTERM'); killed += 1; } catch {}
      ttsChildren.delete(child);
    }
  for (const res of epochWaiters) res();
  epochWaiters.clear();
  if (killed) console.log('discord tts synth killed on interrupt',
    'children:' + killed);
  botSpeakingUntil = 0;
  botSpeakingSince = 0;
  console.log('discord speech interrupted', 'reason:' + reason,
    'was_playing:' + was, 'epoch:' + speechEpoch);
  return was;
}
// Female voices only, but clearly two different women
// (Jason 2026-12-22): facilitator af_heart (higher, warm,
// conversational) vs Steward af_sarah (clear, brisker).
// Nicole was retired the same night: Jason said twice her
// slow whisper pace was too slow, even sped to 1.12 — she
// is superseded everywhere (env, picker, stored choice),
// not merely re-defaulted. Env overrides per role; legacy
// CAPADES_KOKORO_VOICE / CAPADES_KOKORO_SPEED still set
// the facilitator. A stale voice naming a superseded
// Steward default, or any male Kokoro voice, is ignored
// so female-only actually holds.
const SUPERSEDED_STEWARD_VOICES = new Set([
  'af_bella', 'af_kore', 'am_michael', 'af_nicole']);
function femaleKokoroVoice(value, fallback) {
  const set = String(value || '').trim();
  return /^[a-z]f_[a-z0-9_]+$/i.test(set) ? set : fallback;
}
// Host voice picker (Jason, 2026-12-22): the room host's
// pick from the app overrides env defaults for the next
// spoken line. Picker list is female-only; anything else
// is ignored. Explicit pick may reuse bella/kore (the
// superseded-env guard below only blocks stale .env).
const PICKER_VOICES = new Set(['af_heart', 'af_bella',
  'af_kore', 'af_sarah', 'af_aoede']);
const pickedVoices = { facilitator: null, steward: null };
function setPickedVoices(choice = {}) {
  for (const role of ['facilitator', 'steward']) {
    const v = String(choice[role] || '').trim();
    if (PICKER_VOICES.has(v)) pickedVoices[role] = v;
  }
  console.log('discord voice choice applied',
    'facilitator_voice:' + kokoroVoiceFor('facilitator'),
    'steward_voice:' + kokoroVoiceFor('steward'));
}
function kokoroVoiceFor(voice) {
  if (voice === 'steward' && pickedVoices.steward)
    return pickedVoices.steward;
  if (voice !== 'steward' && pickedVoices.facilitator)
    return pickedVoices.facilitator;
  if (voice === 'steward') {
    const set = String(process.env.CAPADES_STEWARD_VOICE || '').trim();
    return set && !SUPERSEDED_STEWARD_VOICES.has(set)
      ? femaleKokoroVoice(set, 'af_sarah') : 'af_sarah';
  }
  return femaleKokoroVoice(
    process.env.CAPADES_FACILITATOR_VOICE ||
    process.env.CAPADES_KOKORO_VOICE, 'af_heart');
}
function kokoroSpeedFor(voice) {
  const raw = voice === 'steward'
    ? process.env.CAPADES_STEWARD_SPEED
    : (process.env.CAPADES_FACILITATOR_SPEED ||
       process.env.CAPADES_KOKORO_SPEED);
  // Faster + distinct (Jason 2026-12-22, twice: the slow
  // female voice): Steward Sarah clear @1.15 vs facilitator
  // Heart higher/warm @1.05 — pace itself separates the
  // two women and shaves playback seconds off every reply.
  const fallback = voice === 'steward' ? 1.15 : 1.05;
  const speed = Number(raw);
  // Stale speeds uncommented from older .env.example files
  // (Steward 0.88/0.9/1.0, facilitator 0.98) must not pin
  // the old slow pace; any other value still overrides.
  const stale = voice === 'steward'
    ? [0.88, 0.9, 1.0, 1.12].includes(speed)
    : [0.98, 1.02].includes(speed);
  return Number.isFinite(speed) && speed >= 0.7 &&
    speed <= 1.25 && !stale ? speed : fallback;
}
// Voice joins/destroys serialize per guild (2026-12-22 aborted
// operation): claim-join and speak-join racing on one connection
// meant one path destroyed/rejoined while the other's
// entersState(Ready) was pending — that wait rejects with
// AbortError ("The operation was aborted") and the bot never
// arrived. One join at a time per guild; destroys queue too.
const voiceJoinQueue = new SpeechQueue();
// Bundled TTS adapter beside this file (scripts/tts-adapter.mjs):
// the backup defaults to it when CAPADES_TTS_CMD is unset, so a
// bare `node src/bot.js` / stale .env cannot silently degrade to
// text-only (2026-12-22 heard-nothing). Docker/compose set the
// env explicitly; either way the startup log names the source.
const bundledTtsAdapter = join(
  dirname(fileURLToPath(import.meta.url)), '..', 'scripts',
  'tts-adapter.mjs');
const ttsCmdNotesSeen = new Set();
let envTtsBroken = false;
function resolveTtsCmd(opts = {}) {
  const fromEnv = String(opts.ttsCmd ??
    process.env.CAPADES_TTS_CMD ?? '').trim();
  // Stale .env pointing at the bundled adapter (any path
  // spelling) or an env cmd that failed startup validation:
  // bundled adapter/Kokoro wins, loudly once. Live 23:21
  // tts_source:env timed out 30s on the Steward intro.
  if (fromEnv && /tts-adapter\.mjs/.test(fromEnv) &&
      existsSync(bundledTtsAdapter)) {
    if (!ttsCmdNotesSeen.has('stale-adapter')) {
      ttsCmdNotesSeen.add('stale-adapter');
      console.error('discord tts: CAPADES_TTS_CMD points at ' +
        'the bundled adapter; using bundled Kokoro path ' +
        '(unset CAPADES_TTS_CMD in .env)');
    }
    return { cmd: `node ${bundledTtsAdapter}`,
      source: 'bundled' };
  }
  if (fromEnv && envTtsBroken &&
      existsSync(bundledTtsAdapter))
    return { cmd: `node ${bundledTtsAdapter}`,
      source: 'bundled_fallback' };
  if (fromEnv) {
    const { cmd, note } = normalizeTtsCmd(fromEnv, existsSync);
    if (note && !ttsCmdNotesSeen.has(note)) {
      ttsCmdNotesSeen.add(note);
      console.error('discord tts:', note);
    }
    return { cmd, source: 'env' };
  }
  if (opts.allowBundledTts && existsSync(bundledTtsAdapter))
    return { cmd: `node ${bundledTtsAdapter}`, source: 'bundled' };
  return { cmd: '', source: 'none' };
}
function runTtsCmd(cmd, text, voice = null, epoch = speechEpoch,
  timeoutMs = 5000, extraEnv = {}) {
  const [program, ...args] = cmd.trim().split(/\s+/);
  return new Promise((res, rej) => {
    const child = execFile(program, args, {
      timeout: timeoutMs, killSignal: 'SIGTERM',
      env: { ...process.env, ...extraEnv,
        CAPADES_KOKORO_WAIT_MS: String(Math.max(1000,
          timeoutMs - 1000)),
        ...(voice ? {
          CAPADES_KOKORO_VOICE: kokoroVoiceFor(voice),
          CAPADES_KOKORO_SPEED: String(kokoroSpeedFor(voice)),
        } : {}) },
    }, (e, out, err) => {
      ttsChildren.delete(child);
      // Adapter diagnostics (engine, file bytes) ride stderr;
      // surface them instead of discarding — they prove the TTS
      // stage ran, and a failure's stderr is the actual reason.
      const diag = String(err || '').trim().split('\n')
        .filter(Boolean).slice(-3).join(' | ');
      if (diag) console.log('discord tts stderr:', diag.slice(0, 500));
      if (e) rej(new Error(e.message + (diag ? ` [${diag.slice(0, 300)}]` : '')));
      else res(out);
    });
    ttsChildren.set(child, epoch);
    child.stdin.end(text);
  });
}
// Direct Kokoro socket (latency audit): skip Node adapter
// spawn + WAV inspect per chunk when daemon already up.
// Any failure falls back to adapter path (which starts
// daemon). Returns file path or null.
function kokoroSocketPath() {
  return process.env.CAPADES_KOKORO_SOCKET ||
    '/tmp/capades-kokoro.sock';
}
// One request to the warm daemon. Clients WRITE then wait
// (never half-close): daemon treats FIN-before-reply as
// cancelled. sock.end() here + in adapter made daemon
// skip every synth live 23:38 (synth_ms 10-13s tiny
// chunks, fallback voice). Returns reply object or
// {error:'absent'|'refused'|'timeout'|'failed'}.
function kokoroRequest(req, timeoutMs) {
  const sockPath = kokoroSocketPath();
  if (!existsSync(sockPath))
    return Promise.resolve({ error: 'absent' });
  return new Promise(resolve => {
    const sock = net.createConnection(sockPath);
    let buf = '', doneFlag = false;
    const done = v => { if (doneFlag) return;
      doneFlag = true; clearTimeout(timer);
      try { sock.destroy(); } catch {}
      resolve(v); };
    const timer = setTimeout(
      () => done({ error: 'timeout' }), timeoutMs);
    sock.on('connect', () =>
      sock.write(JSON.stringify(req) + '\n'));
    sock.on('data', d => { buf += d; });
    sock.on('error', e => done({ error:
      /ENOENT/.test(String(e.code || '')) ? 'absent'
      : /ECONNREFUSED/.test(String(e.code || ''))
        ? 'refused' : 'failed' }));
    sock.on('end', () => {
      try {
        const r = JSON.parse(buf.trim());
        done(r.ok ? r : { error: 'failed' });
      } catch { done({ error: 'failed' }); }
    });
  });
}
async function kokoroDirect(text, voice, epoch) {
  // Synth cap scales with size; 30 chars warm should be
  // sub-second to ~2s. Timeout = daemon busy/dead: caller
  // falls back fast, never requeues same daemon.
  const cap = Math.min(6000,
    2000 + String(text).length * 15);
  const r = await kokoroRequest({ text,
    voice: kokoroVoiceFor(voice),
    speed: kokoroSpeedFor(voice) }, cap);
  if (r.error) return r;
  return r.file ? { ...r, path: 'direct' }
    : { error: 'failed' };
}
let kokoroPrewarmPromise = null;
let kokoroDaemonInfo = null;
function spawnKokoroDaemon() {
  const python = process.env.CAPADES_KOKORO_PYTHON ||
    '/opt/kokoro-venv/bin/python';
  const daemon = join(dirname(fileURLToPath(import.meta.url)),
    '..', 'scripts', 'kokoro-daemon.py');
  if (!existsSync(python) || !existsSync(daemon))
    return false;
  try {
    const logFd = openSync('/tmp/capades-kokoro.log', 'a');
    const child = spawn(python, [daemon], {
      detached: true, stdio: ['ignore', logFd, logFd],
      env: process.env });
    child.unref();
    console.log('discord kokoro daemon spawned',
      'spawn_pid:' + child.pid);
    return true;
  } catch (e) {
    console.error('discord kokoro daemon spawn failed:',
      e.message);
    return false;
  }
}
// Prove ONE warm daemon: ping (pid/uptime/model loaded),
// spawn+prewarm once if absent, warm both voices. Intro
// and first reply must not pay model load.
function prewarmKokoro(reason) {
  if (kokoroPrewarmPromise) return kokoroPrewarmPromise;
  const t0 = Date.now();
  kokoroPrewarmPromise = (async () => {
    let ping = await kokoroRequest({ ping: true }, 1500);
    if (ping.error === 'absent' || ping.error === 'refused') {
      spawnKokoroDaemon();
      const deadline = Date.now() + 60000;
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 500));
        ping = await kokoroRequest({ ping: true }, 1500);
        if (!ping.error) break;
      }
    }
    if (ping.error) {
      console.error('discord kokoro daemon NOT warm',
        'reason:' + reason, 'ping:' + ping.error,
        'fallback voice will serve; check ' +
        '/tmp/capades-kokoro.log');
      kokoroPrewarmPromise = null; // retry next claim
      return false;
    }
    kokoroDaemonInfo = ping;
    console.log('discord kokoro daemon warm',
      'reason:' + reason,
      'daemon_pid:' + ping.pid,
      'daemon_uptime_ms:' + ping.uptime_ms,
      'model_loaded:' + ping.model_loaded);
    for (const voice of ['facilitator', 'steward']) {
      const r = await kokoroDirect('Ready.', voice,
        speechEpoch).catch(() => null);
      console.log('discord kokoro voice warmed',
        'voice:' + voice,
        'ok:' + !!(r && r.file),
        'daemon_pid:' + (r?.pid ?? 'unknown'),
        'synth_ms:' + (r?.synth_ms ?? 'unknown'));
    }
    console.log('discord kokoro prewarmed', 'reason:' + reason,
      `prewarm_ms:${Date.now() - t0}`);
    return true;
  })().catch(() => false);
  return kokoroPrewarmPromise;
}
// Validate a custom env TTS cmd once at startup (5s cap);
// failure marks it broken and bundled Kokoro takes over
// loudly instead of timing out live lines for 30s.
async function validateEnvTts() {
  const fromEnv = String(process.env.CAPADES_TTS_CMD || '')
    .trim();
  if (!fromEnv || /tts-adapter\.mjs/.test(fromEnv)) return;
  const t0 = Date.now();
  try {
    await runTtsCmd(fromEnv, 'Ready.', 'facilitator',
      speechEpoch, 5000);
    console.log('discord tts env cmd validated',
      `validate_ms:${Date.now() - t0}`);
  } catch (e) {
    envTtsBroken = true;
    console.error('discord tts env cmd FAILED validation;',
      'bundled Kokoro fallback:', e.message);
  }
}
// One synth path for every line: Kokoro direct socket
// first (5s cap), await prewarm if daemon still loading,
// then adapter/custom cmd (5s cap, child killed on
// timeout). Never a 30s live-speech stall.
async function synthChunk(text, voice, epoch, label) {
  const t0 = Date.now();
  const tts = resolveTtsCmd({ allowBundledTts: true });
  const customEnv = tts.source === 'env';
  if (!customEnv) {
    const direct = await kokoroDirect(text, voice, epoch)
      .catch(() => ({ error: 'failed' }));
    if (direct.file && existsSync(direct.file)) {
      console.log('discord tts direct', label,
        `chars:${text.length}`,
        'tts_path:direct',
        'daemon_pid:' + (direct.pid ?? 'unknown'),
        'daemon_uptime_ms:' + (direct.uptime_ms ?? 'unknown'),
        `synth_ms:${Date.now() - t0}`);
      return { spoken: true, file: direct.file, text,
        durationMs: direct.duration_ms ?? null,
        bytes: statSync(direct.file).size,
        synthMs: Date.now() - t0, source: 'kokoro_direct',
        ttsPath: 'direct', daemonPid: direct.pid ?? null };
    }
    if (direct.error === 'timeout' ||
        direct.error === 'failed') {
      // Daemon busy/dead: adapter would requeue the SAME
      // daemon behind this request (10-13s live). Fast
      // fallback voice instead, loudly.
      console.error('discord kokoro direct failed', label,
        `chars:${text.length}`, 'error:' + direct.error,
        'tts_path:adapter_fallback_skip_kokoro');
      const plan = await planSpeech({ text,
        ttsCmd: tts.cmd,
        run: (cmd, t) => runTtsCmd(cmd, t, voice, epoch,
          5000, { CAPADES_TTS_SKIP_KOKORO: '1' }),
        exists: existsSync, statFile: p => statSync(p),
        readFile: p => readFileSync(p), timeoutMs: 5000 })
        .catch(e => ({ spoken: false, fallback: 'text',
          reason: e.message }));
      return { ...plan, synthMs: Date.now() - t0,
        source: tts.source,
        ttsPath: 'adapter_fallback_skip_kokoro' };
    }
    // absent/refused: adapter spawns daemon once.
    prewarmKokoro('synth_absent');
  }
  const plan = await planSpeech({ text, ttsCmd: tts.cmd,
    run: (cmd, t) => runTtsCmd(cmd, t, voice, epoch, 5000),
    exists: existsSync, statFile: p => statSync(p),
    readFile: p => readFileSync(p), timeoutMs: 5000 })
    .catch(e => ({ spoken: false, fallback: 'text',
      reason: e.message }));
  console.log('discord tts adapter', label,
    `chars:${text.length}`, 'tts_path:adapter',
    `synth_ms:${Date.now() - t0}`);
  return { ...plan, synthMs: Date.now() - t0,
    source: tts.source, ttsPath: 'adapter' };
}
// Who could hear the bot in this channel right now? Merge the
// channel member cache with guild voice states (either can lag a
// join by a beat). Counts only in logs, never names.
function listenerSnapshot(channel) {
  const byId = new Map();
  for (const m of channel.members?.values?.() ?? [])
    if (m?.id) byId.set(m.id, m);
  for (const vs of channel.guild?.voiceStates?.cache?.values?.() ?? [])
    if (vs.channelId === channel.id && vs.member?.id &&
        !byId.has(vs.member.id))
      byId.set(vs.member.id, vs.member);
  return countListeners([...byId.values()], {
    botId: client.user?.id,
    requiredUserId: process.env.DISCORD_LISTENER_USER_ID || null,
  });
}
function watchConnection(conn, channel) {
  if (conn.__capadesWatched) return conn;
  conn.__capadesWatched = true;
  conn.on('stateChange', (oldState, newState) =>
    console.log('discord voice connection', channel.name,
      `${oldState.status}->${newState.status}`));
  conn.on('error', e =>
    console.error('discord voice connection error', channel.name,
      '-', e.message));
  // Voice gateway close codes are the root-cause line when join
  // loops signalling->connecting->signalling (4017 = DAVE/E2EE
  // required, library too old — the 2026-12-22 abort loop).
  conn.__capadesDecryptFailures = 0;
  conn.on('debug', msg => {
    // DAVE/decrypt/transition lines are the hearing root-cause
    // trail; prefix carries 'hearing' so a filtered log grep
    // finds them. Everything else stays suppressed.
    const text = String(msg);
    if (!/close|4017|dave|decrypt|transition/i.test(text))
      return;
    // Decrypt failures arrive per packet (~50/s): count
    // every one (the frozen-receiver watchdog and the
    // hearing status line read the count), log only the
    // first and every 25th so the trail survives without
    // flooding Jason's log paste.
    if (/decrypt/i.test(text) &&
        /fail|error|unable|cannot|invalid/i.test(text)) {
      conn.__capadesDecryptFailures += 1;
      const n = conn.__capadesDecryptFailures;
      if (n !== 1 && n % 25 !== 0) return;
      console.log('discord_hearing_voice_debug', channel.name,
        `decrypt_failures:${n}`, '-',
        redactVoiceDebug(text).slice(0, 300));
      return;
    }
    console.log('discord_hearing_voice_debug', channel.name,
      '-', redactVoiceDebug(text).slice(0, 300));
  });
  return conn;
}
// Reuse a live connection to the same channel instead of calling
// joinVoiceChannel per line (which rejoins/re-signals every line
// and can drop the first audio). A connection stuck out of Ready
// (disconnected UDP, dead signalling) is destroyed and rejoined
// once, loudly — never played into and hoped for.
async function ensureVoiceConnectionLocked(channel, { forceNew = false } = {}) {
  const existing = getVoiceConnection(channel.guild.id);
  // Never reuse a connection that joined deaf: playback
  // works, receiver hears nobody, no error anywhere
  // (live 2026-12-23 00:43 speaking_events:0, never).
  // Every join here passes selfDeaf:false explicitly;
  // this guards a rejoin/reconfigure from any other path.
  if (existing && !forceNew &&
      existing.joinConfig?.selfDeaf &&
      existing.state.status !== VoiceConnectionStatus.Destroyed) {
    console.error('discord voice connection in', channel.name,
      'joined self-deaf — destroying and rejoining undeafened');
    existing.destroy();
  } else if (existing && !forceNew &&
      existing.joinConfig.channelId === channel.id &&
      existing.state.status !== VoiceConnectionStatus.Destroyed) {
    watchConnection(existing, channel);
    if (existing.state.status === VoiceConnectionStatus.Ready) {
      console.log('discord voice connection reused ready in',
        channel.name);
      return existing;
    }
    console.log('discord voice connection in', channel.name,
      'state:' + existing.state.status, '— waiting for ready');
    try {
      await entersState(existing, VoiceConnectionStatus.Ready, 15000);
      console.log('discord voice connection ready in', channel.name);
      return existing;
    } catch (e) {
      console.error('discord voice connection stuck in', channel.name,
        'state:' + existing.state.status,
        '— destroying and rejoining once:', e.message);
      existing.destroy();
    }
  } else if (existing && forceNew &&
      existing.state.status !== VoiceConnectionStatus.Destroyed &&
      !(recording && recording.session.channelId === channel.id)) {
    console.log('discord voice connection force-rejoin in', channel.name);
    existing.destroy();
  } else if (existing &&
      existing.joinConfig.channelId !== channel.id &&
      existing.state.status !== VoiceConnectionStatus.Destroyed &&
      !(recording && recording.session.channelId === existing.joinConfig.channelId)) {
    console.log('discord voice connection switching channel to', channel.name);
    existing.destroy();
  }
  const started = Date.now();
  console.log('discord voice joining', channel.name,
    isStageChannel(channel) ? '(stage)' : '(voice)');
  let lastJoinError = null;
  for (let joinAttempt = 1; joinAttempt <= 2; joinAttempt++) {
    const conn = watchConnection(joinVoiceChannel({
      channelId: channel.id, guildId: channel.guild.id,
      adapterCreator: channel.guild.voiceAdapterCreator,
      // debug:true or DAVE/decrypt failures are invisible:
      // the connection debug callback is only wired when the
      // join asks for it (watchConnection filters the volume).
      selfDeaf: false, selfMute: false, debug: true }), channel);
    try {
      await entersState(conn, VoiceConnectionStatus.Ready, 15000);
      console.log('discord voice connection ready in', channel.name,
        `join_ms:${Date.now() - started}`,
        `join_attempt:${joinAttempt}`);
      return conn;
    } catch (e) {
      lastJoinError = e;
      console.error('discord voice join aborted/failed in',
        channel.name, `join_attempt:${joinAttempt}`,
        'state:' + conn.state.status, '-', e.message,
        joinAttempt < 2 ? '— destroying and rejoining once' : '');
      if (conn.state.status !== VoiceConnectionStatus.Destroyed)
        conn.destroy();
      // A destroyed signalling socket can take a beat to clear;
      // rejoining into its teardown aborts again.
      if (joinAttempt < 2)
        await new Promise(r => setTimeout(r, 750));
    }
  }
  throw lastJoinError;
}
function ensureVoiceConnection(channel, opts = {}) {
  return voiceJoinQueue.enqueue(channel.guild.id,
    () => ensureVoiceConnectionLocked(channel, opts));
}
function destroyVoiceConnectionQueued(guildId) {
  return voiceJoinQueue.enqueue(guildId, async () => {
    getVoiceConnection(guildId)?.destroy();
  });
}
// Clear bot self-deaf and prove it cleared. A deafened bot
// speaks fine and hears nobody, with no error anywhere —
// live 2026-12-23 00:40 hearing attached, whisper warm,
// zero speaking events. Server-deaf cannot be cleared by
// the bot; log it plainly for an admin instead of silence.
let undeafenInFlight = false;
async function ensureBotUndeafened(channel, reason) {
  const me = channel.guild.members.me;
  if (!me?.voice) return false;
  if (me.voice.serverDeaf)
    console.error('discord_hearing_server_deafened in',
      channel.name,
      '— a server admin must undeafen the bot there;',
      'hearing cannot work until then');
  if (!me.voice.selfDeaf) return true;
  if (undeafenInFlight) return false;
  undeafenInFlight = true;
  try {
    console.log('discord_hearing_self_deaf_clearing in',
      channel.name, 'reason:' + reason);
    await me.voice.setDeaf(false);
    for (let i = 0; i < 8 && me.voice?.selfDeaf; i++)
      await new Promise(r => setTimeout(r, 250));
    const cleared = !me.voice?.selfDeaf;
    console.log('discord_hearing_self_deaf_cleared in',
      channel.name, 'cleared:' + cleared,
      'bot_self_deaf:' + (me.voice?.selfDeaf ?? 'unknown'),
      'bot_server_deaf:' + (me.voice?.serverDeaf ?? 'unknown'));
    if (!cleared)
      console.error('discord_hearing_cannot_undeafen_bot in',
        channel.name,
        '— self-deaf still set after setDeaf(false);',
        'undeafen Steward.bot in Discord');
    return cleared;
  } catch (e) {
    console.error('discord_hearing_cannot_undeafen_bot in',
      channel.name, '-', e.message);
    return false;
  } finally {
    undeafenInFlight = false;
  }
}
// Prove the bot itself is audible before playing: Connect/Speak
// permission, not server-muted, stage-unsuppressed. The old code
// logged a failed unsuppress and played anyway — inaudible audio
// counted as spoken. Blockers throw (non-retryable) so the backup
// posts the line as flagged text and stashes it for replay.
async function assertBotAudible(channel) {
  const me = channel.guild.members.me;
  // The bot's own voice state can lag connection Ready by a beat.
  for (let i = 0; i < 8 && me && me.voice?.channelId !== channel.id; i++)
    await new Promise(r => setTimeout(r, 250));
  if (isStageChannel(channel) && me?.voice?.suppress) {
    try {
      await me.voice.setSuppressed(false);
      console.log('discord stage: bot unsuppressed to speaker in',
        channel.name);
    } catch (e) {
      console.error('discord stage: cannot unsuppress bot in',
        channel.name, '-', e.message,
        '| grant the bot Mute Members (stage moderator) there,',
        'invite it to speak, or point DISCORD_VOICE_CHANNEL_NAME',
        'at a regular voice channel');
      await me.voice.setRequestToSpeak(true).catch(() => {});
    }
    for (let i = 0; i < 4 && me.voice?.suppress; i++)
      await new Promise(r => setTimeout(r, 250));
  }
  if (me?.voice?.selfMute)
    await me.voice.setMute(false).catch(e =>
      console.error('discord voice: cannot unmute bot self-mute in',
        channel.name, '-', e.message));
  // A deafened bot receives nobody's audio: speaking works,
  // hearing silently does not. Self-deaf we can clear and
  // then PROVE cleared (state update can lag the call);
  // server-deaf only an admin can clear (plain log below).
  await ensureBotUndeafened(channel, 'audibility');
  const perms = me && channel.permissionsFor?.(me);
  const permissions = perms ? {
    connect: perms.has('Connect'), speak: perms.has('Speak'),
    send: perms.has('SendMessages'), view: perms.has('ViewChannel'),
  } : null;
  const voice = me?.voice ? {
    serverMute: me.voice.serverMute === true,
    selfMute: me.voice.selfMute === true,
    selfDeaf: me.voice.selfDeaf === true,
    serverDeaf: me.voice.serverDeaf === true,
    suppress: me.voice.suppress === true,
    channelId: me.voice.channelId || null,
  } : null;
  const blockers = botAudibilityBlockers({
    voice, permissions, stage: isStageChannel(channel),
    expectedChannelId: channel.id });
  console.log('discord speak audibility', channel.name,
    `bot_voice_channel:${voice?.channelId === channel.id ? 'here' : (voice?.channelId || 'unknown')}`,
    `server_mute:${voice?.serverMute ?? 'unknown'}`,
    `self_mute:${voice?.selfMute ?? 'unknown'}`,
    `bot_self_deaf:${voice?.selfDeaf ?? 'unknown'}`,
    `bot_server_deaf:${voice?.serverDeaf ?? 'unknown'}`,
    `suppress:${voice?.suppress ?? 'unknown'}`,
    `connect_perm:${permissions?.connect ?? 'unknown'}`,
    `speak_perm:${permissions?.speak ?? 'unknown'}`,
    `send_perm:${permissions?.send ?? 'unknown'}`, 
    'blockers:' + (blockers.join(',') || 'none'));
  if (blockers.length)
    throw new PlaybackError('bot_inaudible',
      `bot is inaudible in ${channel.name}: ${blockers.join(', ')}` +
      (blockers.includes('bot_server_muted')
        ? ' — a server admin must unmute the bot there' : '') +
      (blockers.includes('bot_stage_suppressed')
        ? ' — invite the bot to speak / grant Mute Members there' : ''),
      { nonRetryable: true });
  return { voice, permissions };
}
// One chunk, no queue (callers serialize). Proves each stage in
// the log: TTS file bytes/duration -> connection ready ->
// audibility -> listeners -> player playing -> idle after a
// plausible duration. Playback/connection failures retry once on
// a fresh connection; inaudible/no-listener never retry.
async function speakUnlocked(voiceChannel, text, opts = {}) {
  const chars = String(text).length;
  const tts = resolveTtsCmd(opts);
  const epoch = opts.epoch ?? speechEpoch;
  // opts.plan: pre-synthesized while the previous chunk played
  // (pipeline — no synth gap between sentences).
  const plan = opts.plan || await synthChunk(
    text, opts.voice, epoch, voiceChannel.name);
  if (epoch !== speechEpoch)
    throw new PlaybackError('interrupted',
      'speech interrupted before play in ' + voiceChannel.name,
      { nonRetryable: true });
  if (!plan.spoken) {
    console.error('discord speak NOT spoken in', voiceChannel.name,
      `chars:${chars}`, 'fallback:' + plan.fallback,
      'reason:' + plan.reason);
    return plan;
  }
  console.log('discord tts ready', voiceChannel.name,
    `chars:${chars}`, `file:${plan.file}`,
    `bytes:${plan.bytes ?? 'unknown'}`,
    `duration_ms:${plan.durationMs ?? 'unknown'}`,
    `peak:${plan.maxAmplitude ?? 'unknown'}`,
    'tts_source:' + (plan.source || tts.source));
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    // A retry after an interrupt must not play the stale
    // chunk on the fresh connection (only the Idle handler
    // checked epoch before, after the words already played).
    if (epoch !== speechEpoch)
      throw new PlaybackError('interrupted',
        'speech interrupted before play in ' + voiceChannel.name,
        { nonRetryable: true });
    let conn = null;
    try {
      conn = await ensureVoiceConnection(voiceChannel,
        { forceNew: attempt > 1 });
      if (backupChannel?.id === voiceChannel.id)
        attachHearing(conn, voiceChannel);
      await assertBotAudible(voiceChannel);
      const snap = listenerSnapshot(voiceChannel);
      console.log('discord speak listeners', voiceChannel.name,
        `listeners:${snap.listeners}`, `humans:${snap.humans}`,
        `deafened:${snap.deafenedHumans}`,
        `required_present:${snap.requiredPresent}`,
        `heard:${snap.heard}`);
      if (opts.requireListener && !snap.heard)
        throw new PlaybackError('no_listener',
          `no listener who can hear in ${voiceChannel.name} ` +
          `(listeners:${snap.listeners} humans:${snap.humans} ` +
          `deafened:${snap.deafenedHumans}) — not speaking into ` +
          'an empty/deafened channel', { nonRetryable: true });
      console.log('discord speaking in', voiceChannel.name,
        isStageChannel(voiceChannel) ? '(stage)' : '(voice)',
        `chars:${chars}`, `attempt:${attempt}`,
        'voice:' + (opts.voice || 'facilitator') +
        ':' + kokoroVoiceFor(opts.voice));
      // Persistent player per connection: a NEW player +
      // subscription per fragment replaced the subscription
      // while Discord's jitter buffer still held the prior
      // tail — clipped endings (live 2026-12-22 23:13).
      let player = currentPlayer;
      if (!player || currentPlayerConn !== conn) {
        player = createAudioPlayer();
        const subscription = conn.subscribe(player);
        if (!subscription)
          throw new PlaybackError('no_subscription',
            `voice connection in ${voiceChannel.name} refused ` +
            'the audio player subscription — line not spoken');
        currentPlayer = player; currentPlayerConn = conn;
      }
      // Head/tail silence pad so ffmpeg/Opus/jitter edges
      // eat silence, not syllables.
      let playFile = plan.file;
      let expectedMs = plan.durationMs ?? null;
      try {
        const raw = readFileSync(plan.file);
        const padded = padWavSilence(raw);
        if (padded) {
          playFile = plan.file.replace(/\.wav$/i, '') +
            '-padded.wav';
          writeFileSync(playFile, padded);
          expectedMs = wavDurationMs(padded) ?? expectedMs;
        } else expectedMs = wavDurationMs(raw) ?? expectedMs;
      } catch { playFile = plan.file; }
      // Synth truncation guard: no voice speaks 300 chars
      // in under 35ms/char (~1700 chars/min). A WAV that
      // short for its text lost its tail in synthesis
      // (e.g. phoneme cap on a paragraph unit) — text-post
      // the chunk instead of playing a clipped line and
      // counting it spoken.
      if (expectedMs && chars >= 40 &&
          expectedMs < chars * 35)
        throw new PlaybackError('synth_truncated',
          `synth audio ${expectedMs}ms is too short for ` +
          `${chars} chars in ${voiceChannel.name} — ` +
          'synthesis truncated the line; not played',
          { nonRetryable: true });
      if (epoch !== speechEpoch)
        throw new PlaybackError('interrupted',
          'speech interrupted before play in ' +
          voiceChannel.name, { nonRetryable: true });
      // Speech-run start, not chunk start: echo alignment
      // and barge grace measure from when the reply began,
      // across chunk gaps. A run idle >2s starts fresh.
      if (!botSpeakingSince ||
          Date.now() - botSpeakingUntil > 2000)
        botSpeakingSince = Date.now();
      botSpeakingUntil = Date.now() + 3600000; // echo gate
      currentPlayer = player;
      let played;
      try {
        played = await playAndWait({ player,
          resource: createAudioResource(playFile), chars,
          // Drain restored 80->250ms (live 23:52 cut off):
          // Idle is stream-end, not heard-end; the jitter
          // buffer still holds the tail and the next chunk
          // (or speech stop) clips it without this margin.
          drainMs: 250, expectedMs,
          playingStatus: AudioPlayerStatus.Playing,
          idleStatus: AudioPlayerStatus.Idle,
          isInterrupted: () => epoch !== speechEpoch,
          log: (...a) => console.log(...a),
          label: voiceChannel.name });
      } finally {
        // A failed/interrupted play must not leave the echo
        // gate shut for an hour (hearing deaf after one error).
        if (currentPlayer === player) {
          if (epoch !== speechEpoch) {
            currentPlayer = null; currentPlayerConn = null;
          }
          // botSpeakingSince is the run start (kept across
          // chunks; interrupt/idle-gap resets it). The
          // echo gate is botSpeakingUntil: +600ms tail.
          botSpeakingUntil = epoch !== speechEpoch
            ? 0 : Date.now() + 600;
        }
      }
      console.log('discord spoke in', voiceChannel.name,
        `chars:${chars}`, `playing_ms:${played.playingMs}`,
        `total_ms:${played.totalMs}`,
        `resource_playback_ms:${played.playbackDuration ?? 'unknown'}`,
        `expected_ms:${played.expectedMs ?? 'unknown'}`,
        `cut_off_ms:${played.cutOffMs ?? 'unknown'}`,
        `listeners:${snap.listeners}`);
      return { ...plan, playingMs: played.playingMs,
        totalMs: played.totalMs, listeners: snap.listeners,
        attempt };
    } catch (e) {
      lastError = e;
      console.error('discord speak attempt failed in',
        voiceChannel.name, `attempt:${attempt}`,
        'code:' + (e.code || 'error'), '-', e.message);
      if (e.nonRetryable || attempt === 2) throw e;
      console.log('discord speak retrying once on a fresh ' +
        'connection in', voiceChannel.name);
    } finally {
      // Backup keeps the connection: the bot stays present in
      // the channel between lines instead of flickering out
      // after every sentence (claimed-but-absent, 2026-12-22).
      if (conn && !opts.keepConnection &&
          (!recording || recording.session.channelId !== voiceChannel.id))
        conn.destroy();
    }
  }
  throw lastError;
}
async function speak(voiceChannel, text, opts = {}) {
  if (!voiceChannel) throw new Error('join a voice channel first (or pass channel: for a subgroup)');
  console.log('discord speak queued', voiceChannel.name,
    `chars:${String(text).length}`,
    `queue_depth:${speechQueue.depth(voiceChannel.id) + 1}`);
  return speechQueue.enqueue(voiceChannel.id,
    () => speakUnlocked(voiceChannel, text, opts));
}

// Discord hearing (2026-12-22): per-user Opus -> prism decode ->
// 16 kHz WAV -> local whisper.cpp (base.en) on this PC. Audio is
// a temp file, deleted after transcription; words never logged.
// Only while a backup room is claimed, only humans, never while
// the bot itself is speaking (echo), opt-outs honoured. Notice is
// posted in-channel on claim (joinBackupChannel).
let botSpeakingUntil = 0;
const listenOptOuts = new Set();
const hearingStreams = new Map(); // userId -> {started}
function whisperBin() {
  return process.env.CAPADES_WHISPER_BIN || '/opt/whisper/whisper-cli';
}
function whisperModel() {
  return process.env.CAPADES_WHISPER_MODEL ||
    '/opt/whisper/ggml-base.en-q5_1.bin';
}
// Persistent whisper-server (latency, Jason 2026-12-22): the
// per-utterance CLI reloads the model every time someone
// speaks. The server keeps it loaded on localhost; CLI stays
// as fallback if the binary/server is unavailable.
let whisperServer = null; // {proc, ready:Promise<boolean>}
function whisperServerBin() {
  return process.env.CAPADES_WHISPER_SERVER_BIN ||
    '/opt/whisper/whisper-server';
}
function whisperThreads() {
  return Number(process.env.CAPADES_WHISPER_THREADS) ||
    Math.min(8, Math.max(2, availableParallelism?.() || 4));
}
function ensureWhisperServer() {
  if (/^(0|false|off|no)$/i.test(
      String(process.env.CAPADES_WHISPER_SERVER ?? '1')))
    return Promise.resolve(false);
  if (whisperServer) return whisperServer.ready;
  const bin = whisperServerBin();
  if (!existsSync(bin) || !existsSync(whisperModel())) {
    console.log('discord_hearing_whisper_server_unavailable',
      'bin_or_model_missing; per-utterance CLI fallback');
    whisperServer = { proc: null, ready: Promise.resolve(false) };
    return whisperServer.ready;
  }
  const port = Number(process.env.CAPADES_WHISPER_PORT) || 8917;
  const started = Date.now();
  const proc = spawn(bin, ['-m', whisperModel(),
    '-t', String(whisperThreads()),
    '--host', '127.0.0.1', '--port', String(port), '-l', 'en'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stdout.on('data', () => {});
  proc.stderr.on('data', d => {
    const line = String(d).trim().split('\n').pop();
    if (/error|failed/i.test(line || ''))
      console.error('discord whisper-server:', line.slice(0, 300));
  });
  proc.on('exit', code => {
    console.error('discord whisper-server exited', 'code:' + code,
      'CLI fallback until restart');
    if (whisperServer?.proc === proc)
      whisperServer = { proc: null, ready: Promise.resolve(false) };
  });
  const ready = (async () => {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/`,
          { signal: AbortSignal.timeout(1000) });
        if (r.ok || r.status === 404) {
          console.log('discord whisper-server ready',
            `port:${port}`, `load_ms:${Date.now() - started}`,
            'model:' + whisperModel().split('/').pop());
          return true;
        }
      } catch { /* still loading model */ }
      await new Promise(r => setTimeout(r, 250));
    }
    console.error('discord whisper-server not ready in 20s;',
      'CLI fallback');
    return false;
  })();
  whisperServer = { proc, ready, port };
  return ready;
}
async function transcribeViaServer(wav, durationMs) {
  if (!await ensureWhisperServer()) return null;
  const port = whisperServer.port ||
    Number(process.env.CAPADES_WHISPER_PORT) || 8917;
  const form = new FormData();
  form.append('file', new Blob([wav], { type: 'audio/wav' }),
    'utterance.wav');
  form.append('response_format', 'json');
  form.append('temperature', '0.0');
  form.append('temperature_inc', '0.0');
  form.append('beam_size', '1');
  form.append('best_of', '1');
  form.append('language', 'en');
  // Encoder context sized to the utterance, not the full
  // 30s window (stt_ms 1000-1600 for ~1s speech live).
  // Verified 2026-12-22 against whisper.cpp server source:
  // get_req_parameters parses audio_ctx (and the fields
  // below) per request in the pinned v1.7.4; no_context is
  // NOT parsed (server default is already no-context), so
  // max_context 0 carries that intent instead. Token
  // timestamps off: nobody reads them, they cost decode.
  form.append('audio_ctx',
    String(whisperAudioCtx(durationMs)));
  form.append('max_context', '0');
  form.append('token_timestamps', 'false');
  form.append('no_timestamps', 'true');
  form.append('suppress_non_speech', 'true');
  const r = await fetch(`http://127.0.0.1:${port}/inference`, {
    method: 'POST', body: form,
    signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('whisper_server_http_' + r.status);
  const j = await r.json().catch(() => null);
  if (!j || typeof j.text !== 'string')
    throw new Error('whisper_server_bad_shape');
  return j.text;
}
async function transcribePcm(pcm) {
  const { wav, durationMs, peak, rms } = pcm48StereoToWav16Mono(pcm);
  if (!utteranceWorthTranscribing({ durationMs, peak, rms })) {
    console.log('discord_hearing_skip_quiet',
      `duration_ms:${durationMs}`, `peak:${peak}`,
      `rms:${Math.round(rms)}`);
    return '';
  }
  const started = Date.now();
  let out = null, via = 'server';
  try {
    out = await transcribeViaServer(wav, durationMs);
  } catch (e) {
    console.error('discord_hearing_server_failed:', e.message,
      'CLI fallback this utterance');
  }
  if (out === null) {
    via = 'cli';
    const dir = mkdtempSync(join(tmpdir(), 'capades-stt-'));
    const file = join(dir, 'utterance.wav');
    try {
      writeFileSync(file, wav);
      out = await new Promise((resolve, reject) => {
        execFile(whisperBin(), whisperArgs({
          model: whisperModel(), file, durationMs,
          threads: whisperThreads() }),
          { timeout: 60000 }, (e, stdout, stderr) => {
            if (e) reject(new Error(e.message + ' ' +
              String(stderr || '').slice(-300)));
            else resolve(stdout);
          });
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  let text = cleanTranscript(out);
  if (text && !transcriptPlausible(text, durationMs)) {
    console.log('discord_hearing_discard',
      'reason:implausible_transcript_density',
      `duration_ms:${durationMs}`, `chars:${text.length}`,
      `peak:${peak}`, `rms:${Math.round(rms)}`);
    text = '';
  }
  console.log('discord_hearing_transcribed',
    `duration_ms:${durationMs}`, `chars:${text.length}`,
    `raw_chars:${String(out || '').trim().length}`,
    `peak:${peak}`, `rms:${Math.round(rms)}`,
    `stt_ms:${Date.now() - started}`, 'via:' + via,
    `audio_ctx:${whisperAudioCtx(durationMs)}`);
  return text;
}
let whisperWarmed = false;
async function warmWhisper() {
  // First real utterance must not pay first-inference
  // allocation on top of encode (stt_ms 1000-1600 live).
  if (whisperWarmed) return;
  whisperWarmed = true;
  try {
    if (!await ensureWhisperServer()) return;
    const { wav } = pcm48StereoToWav16Mono(
      Buffer.alloc(48000 * 4 / 2));
    const t0 = Date.now();
    await transcribeViaServer(wav, 500);
    console.log('discord_hearing_whisper_warm',
      `stt_ms:${Date.now() - t0}`);
  } catch (e) {
    console.log('discord_hearing_whisper_warm_failed',
      String(e.message || e));
  }
}
// Last routed voice turn's stage stamps (endpoint/STT from
// hearing.js), consumed by the first spoken chunk to log
// the end-to-end first-audio breakdown sum.
let lastVoiceStage = null;
function attachHearing(conn, channel) {
  return attachDiscordHearing(conn, channel, {
    enabled: hearingEnabled(),
    streams: hearingStreams,
    selfId: () => client.user?.id,
    optOuts: listenOptOuts,
    activeCtx: () => backupPoller?.activeWholeCtx?.(
      channel?.id || backupChannel?.id || null),
    backupChannelId: () => backupChannel?.id,
    memberFor: userId => channel.members?.get?.(userId),
    afterSilenceBehavior: EndBehaviorType.AfterSilence,
    // Adaptive endpoint (Jason 2026-12-22 23:55): 320ms
    // fast silence ends loud/decayed/over-bot turns; an
    // unfinished-looking ending holds +380ms (700 total,
    // vs the old flat 550) for a continuation.
    silenceMs: Number(process.env.CAPADES_HEARING_SILENCE_MS) || 240,
    endpointGraceMs:
      Number(process.env.CAPADES_HEARING_ENDPOINT_GRACE_MS) || 300,
    maxMs: Number(process.env.CAPADES_HEARING_MAX_MS) || 30000,
    createDecoder: () => new prism.opus.Decoder(
      { rate: 48000, channels: 2, frameSize: 960 }),
    bargeEnabled: !/^(0|false|off|no)$/i.test(
      String(process.env.CAPADES_BARGE_IN ?? '1')),
    botSpeaking: () => ({
      playing: botSpeakingUntil > Date.now(),
      since: botSpeakingSince, until: botSpeakingUntil }),
    interruptSpeech,
    isEchoTranscript: (t, overBot) =>
      recentSpeech.isEcho(t, { overBot }),
    transcribePcm,
    handleVoice: (ctx, turn) => {
      if (turn?.stage)
        lastVoiceStage = { ...turn.stage,
          routedAt: Date.now() };
      return backupPoller.handleVoice(ctx, turn);
    },
    whisperLabel: whisperModel().split('/').pop(),
    onAttach: () => warmWhisper().catch(() => {}),
    // Periodic hearing proof (hearing.js logStatus):
    // humans in THIS channel, bot deaf state, speaking
    // event count — distinguishes wrong same-named
    // channel / deafened bot / dead receiver in one line.
    statusMs: Number(process.env.CAPADES_HEARING_STATUS_MS)
      || 30000,
    channelSnapshot: () => {
      const me = channel.guild.members.me;
      const snap = listenerSnapshot(channel);
      return {
        humans: snap.humans, listeners: snap.listeners,
        deafenedHumans: snap.deafenedHumans,
        mutedHumans: snap.mutedHumans,
        botInChannel: me?.voice?.channelId === channel.id,
        botSelfDeaf: me?.voice?.selfDeaf === true,
        botServerDeaf: me?.voice?.serverDeaf === true,
        connStatus: getVoiceConnection(channel.guild.id)
          ?.state?.status || 'none',
      };
    },
    ensureUndeafened: reason =>
      ensureBotUndeafened(channel, reason).catch(() => {}),
    decryptFailures: () =>
      conn.__capadesDecryptFailures || 0,
  });
}

// Frozen-receiver watchdog (live 2026-12-23 00:43 CST):
// speaking works, humans present, bot not deaf, conn
// ready — speaking_events:0, never. A missed DAVE
// transition/epoch or stale SSRC map kills receive
// silently while playback stays healthy, and reusing
// the Ready connection preserved the corpse forever.
// Decision is pure (hearing.js receiverFrozenDecision,
// conservative + 10min cooldown); here we recreate the
// connection ONCE and reattach hearing, loudly.
let receiverWatchdogTimer = null;
let receiverRecreateAt = 0;
let receiverRecreating = false;
function startReceiverWatchdog() {
  if (receiverWatchdogTimer) return;
  receiverWatchdogTimer = setInterval(async () => {
    try {
      const channel = backupChannel;
      if (!channel || receiverRecreating) return;
      if (recording &&
          recording.session.channelId === channel.id) return;
      if (botSpeakingUntil > Date.now()) return;
      const conn = getVoiceConnection(channel.guild.id);
      const stats = conn?.__capadesHearingStats?.();
      if (!conn || !stats) return;
      const me = channel.guild.members.me;
      const snap = listenerSnapshot(channel);
      const decision = receiverFrozenDecision({
        attachAgeMs: Date.now() - stats.attachAt,
        speakingEvents: stats.starts,
        lastSpeakingAgoMs: stats.lastSpeakingAt
          ? Date.now() - stats.lastSpeakingAt : null,
        humans: snap.humans,
        botSelfDeaf: me?.voice?.selfDeaf === true,
        botServerDeaf: me?.voice?.serverDeaf === true,
        connStatus: conn.state?.status || 'unknown',
        decryptFailures: conn.__capadesDecryptFailures || 0,
        udpPackets: stats.udpPackets ?? null,
        sinceLastRecreateMs: receiverRecreateAt
          ? Date.now() - receiverRecreateAt : Infinity,
      });
      if (!decision.frozen) return;
      receiverRecreating = true;
      receiverRecreateAt = Date.now();
      console.error('discord_hearing_receiver_frozen',
        channel.name, 'reason:' + decision.reason,
        `speaking_events:${stats.starts}`,
        `decrypt_failures:${conn.__capadesDecryptFailures || 0}`,
        'udp_packets:' + (stats.udpPackets ?? 'unknown'),
        `attach_age_ms:${Date.now() - stats.attachAt}`,
        `humans:${snap.humans}`,
        'action:fresh_connection');
      const fresh = await ensureVoiceConnection(channel,
        { forceNew: true });
      attachHearing(fresh, channel);
      console.log('discord_hearing_receiver_recreated',
        channel.name,
        'conn:' + (fresh.state?.status || 'unknown'));
    } catch (e) {
      console.error('discord_hearing_receiver_recreate_failed:',
        e.message);
    } finally {
      receiverRecreating = false;
    }
  }, 15000);
  receiverWatchdogTimer.unref?.();
}

// Discord backup facilitator (2026-12-22): LiveKit minutes exhausted,
// so transport=discord assignments are claimed here instead — this
// process runs on Jason's PC (Docker, direct UDP egress; the agent VM
// proxy blocks Discord voice UDP). The poller (backup-poller.js)
// claims only worker_kind:'discord', speaks verbatim + group/start_cue
// answers through the speak/TTS queue above into the one configured
// voice channel, and never speaks steward_only. Hearing: local Whisper STT
// (attachHearing above); recording stays consent-gated below.
// Enabled by CAPADES_WORKER_KEY + a channel selector (see README);
// absent either, the townhall bot runs exactly as before.
let backupPoller = null;
let backupChannel = null;
let speakBackupLine = null;
// Chat sync (2026-12-23): room whole-group lines <-> one
// Discord text channel in the voice channel's guild. The
// poller decides what may cross (chat-sync.js privacy lock);
// here we only resolve/send/receive, rate-limited both ways
// (20/min each) so a burst or loop can never flood either
// side. Posted ids are remembered for loop prevention.
let chatSyncChannel = null;
let chatSyncState = ''; // last logged ready/unavailable state
const chatSyncPostedIds = new Set();
const chatSyncOutLimiter = new RateLimiter(
  { limit: 20, windowMs: 60000 });
const chatSyncInLimiter = new RateLimiter(
  { limit: 20, windowMs: 60000 });
// Counts only, never words: every sync stage logs with
// these so one paste shows where a line died.
const chatSyncCounts = { received: 0, posted: 0,
  failed: 0, dropped: 0 };
// Loop-back guard: streamed partial (onLateSpeak) + final
// remainder (speakLines) + typed-answer echo can mirror
// the same facilitator sentence to Discord text more
// than once. Same name+line inside 30s syncs once.
const chatSyncOutRecent = new NearDuplicateSyncFilter(
  { windowMs: 45000 });
function logChatSyncState(state, ...rest) {
  if (chatSyncState === state) return;
  chatSyncState = state;
  if (state.startsWith('ready'))
    console.log('discord_chat_sync_ready', ...rest);
  else
    console.error('discord_chat_sync_unavailable', ...rest);
}
// Resolve the sync text channel in the voice channel's
// guild: DISCORD_TEXT_CHANNEL_ID wins, else by name
// (DISCORD_TEXT_CHANNEL_NAME, else voice name lowercased,
// else 'general'), preferring a real text channel over a
// voice channel's integrated chat. Checks ViewChannel +
// SendMessages; plain ready/unavailable log either way.
// Returns the channel or null; never throws.
async function resolveChatSyncChannel(voiceChannel) {
  if (!chatSyncOn) {
    chatSyncChannel = null;
    logChatSyncState('unavailable:disabled',
      'reason:disabled (CAPADES_DISCORD_CHAT_SYNC=0)');
    return null;
  }
  const guild = voiceChannel?.guild || backupChannel?.guild;
  if (!guild) {
    chatSyncChannel = null;
    logChatSyncState('unavailable:no_guild',
      'reason:missing_channel (no voice guild yet)');
    return null;
  }
  // Hard 18+ chat isolation (Jason 2026-12-26): when the active
  // voice channel is age-restricted (nsfw === true), chat sync
  // stays strictly inside that 18+ voice channel's own integrated
  // chat — NEVER #general or any non-18+ text channel.
  if (voiceChannel?.nsfw === true) {
    const perms = guild.members.me &&
      voiceChannel.permissionsFor?.(guild.members.me);
    if (!voiceChannel.isTextBased?.() ||
        typeof voiceChannel.send !== 'function' ||
        !perms?.has(PermissionFlagsBits.ViewChannel) ||
        !perms?.has(PermissionFlagsBits.SendMessages)) {
      chatSyncChannel = null;
      logChatSyncState('unavailable:nsfw_permissions:' + voiceChannel.id,
        'reason:nsfw_channel_chat_unavailable (bot needs View + Send ' +
        `in 18+ channel #${voiceChannel.name})`);
      return null;
    }
    chatSyncChannel = voiceChannel;
    logChatSyncState('ready:nsfw:' + voiceChannel.id,
      'channel:' + voiceChannel.name,
      'nsfw_isolated:true',
      'channel_id_tail:' + String(voiceChannel.id).slice(-4),
      'guild_id_tail:' + String(guild.id).slice(-4));
    return voiceChannel;
  }
  if (chatSyncChannel &&
      chatSyncChannel.nsfw !== true &&
      client.channels.cache.get(chatSyncChannel.id) ===
        chatSyncChannel &&
      chatSyncChannel.guildId === guild.id)
    return chatSyncChannel;
  let channel = null;
  const textId = String(
    process.env.DISCORD_TEXT_CHANNEL_ID || '').trim();
  if (textId) {
    channel = client.channels.cache.get(textId) ||
      await client.channels.fetch(textId).catch(() => null);
    if (channel && channel.guildId !== guild.id) {
      chatSyncChannel = null;
      logChatSyncState('unavailable:wrong_guild',
        'reason:wrong_guild (DISCORD_TEXT_CHANNEL_ID is ' +
        'not in the voice channel server)');
      return null;
    }
  } else {
    const want = resolveTextChannelName(process.env,
      voiceChannel?.name || backupChannel?.name);
    const named = [...guild.channels.cache.values()]
      .filter(c => c.name?.toLowerCase() === want &&
        c.isTextBased?.() && typeof c.send === 'function');
    channel = named.find(c =>
        c.type === ChannelType.GuildText ||
        c.type === ChannelType.GuildAnnouncement) ||
      named.find(c => c.type !== ChannelType.GuildVoice &&
        c.type !== ChannelType.GuildStageVoice) ||
      named[0] || null;
    if (!channel) {
      chatSyncChannel = null;
      logChatSyncState('unavailable:missing:' + want,
        `reason:missing_channel (no text channel #${want} ` +
        'in this server; set DISCORD_TEXT_CHANNEL_ID or ' +
        'DISCORD_TEXT_CHANNEL_NAME)');
      return null;
    }
  }
  if (!channel?.isTextBased?.() ||
      typeof channel.send !== 'function') {
    chatSyncChannel = null;
    logChatSyncState('unavailable:not_text',
      'reason:missing_channel (resolved channel cannot ' +
      'take text messages)');
    return null;
  }
  const perms = guild.members.me &&
    channel.permissionsFor?.(guild.members.me);
  if (!perms?.has(PermissionFlagsBits.ViewChannel) ||
      !perms?.has(PermissionFlagsBits.SendMessages)) {
    chatSyncChannel = null;
    logChatSyncState('unavailable:permissions:' + channel.id,
      'reason:permissions (bot needs View Channel + ' +
      `Send Messages in #${channel.name})`);
    return null;
  }
  chatSyncChannel = channel;
  logChatSyncState('ready:' + channel.id,
    'channel:' + channel.name,
    'channel_id_tail:' + String(channel.id).slice(-4),
    'guild_id_tail:' + String(guild.id).slice(-4),
    'voice_channel:' +
      (voiceChannel?.name || backupChannel?.name || '?'),
    'voice_id_tail:' +
      String(voiceChannel?.id || backupChannel?.id || '')
        .slice(-4),
    'claims:' +
      ([...backupPoller?.sessions?.keys?.() || []]
        .join(',') || 'none'));
  return channel;
}
// Room -> Discord text. Fire-and-forget from the poller;
// failures log plainly, words never logged.
async function flushSyncBatch(lines) {
  const content = lines.join('\n').slice(0, 1900);
  if (!content) return;
  const channel = backupChannel?.nsfw === true
    ? backupChannel
    : (chatSyncChannel || await resolveChatSyncChannel(backupChannel));
  // ONE silent destination (voice chat preferred): the
  // old both-channels post doubled every mirror and its
  // notification ping (Jason 2026-12-23 12:52).
  // For 18+ voice channels, NEVER fall back to a non-18+ text channel.
  const dest = backupChannel?.nsfw === true
    ? (typeof backupChannel.send === 'function' ? backupChannel : null)
    : pickSyncDestination(channel, backupChannel);
  if (!dest) return; // unavailable already logged
  if (!chatSyncOutLimiter.allow()) {
    console.error('discord_chat_sync_out_dropped',
      'reason:rate_limited', `chars:${content.length}`);
    return;
  }
  try {
    const sent = await dest.send({ content,
      flags: SUPPRESS_NOTIFICATIONS,
      allowedMentions: { parse: [] } });
    if (sent?.id) {
      chatSyncPostedIds.add(String(sent.id));
      if (chatSyncPostedIds.size > 500)
        chatSyncPostedIds.delete(
          chatSyncPostedIds.values().next().value);
    }
    console.log('discord_chat_sync_out_posted',
      'channel:' + dest.name,
      `chars:${content.length}`, `lines:${lines.length}`,
      'silent:true',
      `received:${chatSyncCounts.received}`,
      `posted:${chatSyncCounts.posted}`);
  } catch (e) {
    chatSyncCounts.failed += 1;
    console.error('discord_chat_sync_failed',
      'reason:send_failed', 'channel:' + dest.name,
      String(e.message || e),
      `failed:${chatSyncCounts.failed}`);
  }
}
const chatSyncBatcher = new SyncBatcher({
  windowMs: 1500,
  onFlush: lines => { flushSyncBatch(lines).catch(() => {}); } });
async function syncRoomChatToDiscord({ name, text } = {}) {
  if (!chatSyncOn) return;
  const ded = chatSyncOutRecent.filter(name, text);
  for (const d of ded.dropped)
    console.log('discord_chat_sync_out_dropped',
      'reason:near_duplicate_recent', `chars:${d.length}`);
  if (!ded.text) return;
  const content = formatRoomLine(name, ded.text);
  if (!content) return;
  chatSyncBatcher.add(content);
}
// Group lines nobody could hear (empty/deafened channel, bot
// muted) — replayed once when a listener joins/undeafens or the
// bot is unmuted, instead of being spoken into the void and
// counted relayed (2026-12-22 heard-nothing timing hole).
const unheardLines = new UnheardLineQueue();
let replayingUnheard = false;
// Recent no-listener verdict per channel: the poller calls
// speakBackup per 480-char chunk, and each chunk must not wait
// the full join grace again (3 chunks = 24s before the typed
// answer posts). Within 15s the verdict is rechecked instantly.
let lastNoListener = { channelId: null, at: 0 };
function backupListenerWaitMs() {
  const n = Number(process.env.CAPADES_BACKUP_LISTENER_WAIT_MS);
  return Number.isFinite(n) && process.env.CAPADES_BACKUP_LISTENER_WAIT_MS !== undefined
    ? Math.min(60000, Math.max(0, Math.floor(n))) : 8000;
}
async function replayUnheardLines(reason) {
  if (!speakBackupLine || replayingUnheard || !unheardLines.size)
    return;
  replayingUnheard = true;
  try {
    const { entries, expired } = unheardLines.takeAll();
    console.log('discord_backup_replaying_unheard',
      'reason:' + reason, `lines:${entries.length}`,
      `expired:${expired}`,
      `chars:${entries.reduce((n, e) => n + e.text.length, 0)}`);
    for (const entry of entries)
      await speakBackupLine(entry.text, { replay: true,
        attempts: entry.attempts + 1, listenerWaitMs: 0 });
  } catch (e) {
    console.error('discord_backup_replay_failed:', e.message);
  } finally {
    replayingUnheard = false;
  }
}
let defaultBackupChannel = null;
async function resolveDefaultBackupChannel(config) {
  if (defaultBackupChannel &&
      client.channels.cache.get(defaultBackupChannel.id) === defaultBackupChannel)
    return defaultBackupChannel;
  let channel = null;
  if (config.channelId) {
    channel = client.channels.cache.get(config.channelId) ||
      await client.channels.fetch(config.channelId).catch(() => null);
  } else {
    const guild = config.guildId
      ? client.guilds.cache.get(config.guildId)
      : client.guilds.cache.find(g => g.name === config.guildName);
    channel = guild
      ? findSpeakableChannel(guild.channels.cache, config.channelName)
      : null;
  }
  if (!isSpeakableChannel(channel)) {
    defaultBackupChannel = null;
    throw new Error('discord_backup_channel_not_found: check ' +
      'DISCORD_VOICE_CHANNEL_ID (or guild + channel name) and that ' +
      'the bot is in that server with Connect + Speak there');
  }
  defaultBackupChannel = channel;
  return channel;
}
function listDiscordVoiceChannels(config) {
  const guild = defaultBackupChannel?.guild || backupChannel?.guild ||
    (config.guildId ? client.guilds.cache.get(config.guildId) : null) ||
    (config.guildName ? client.guilds.cache.find(g => g.name === config.guildName) : null) ||
    client.guilds.cache.first();
  if (!guild) return [];
  const me = guild.members.me;
  const defaultId = defaultBackupChannel?.id || config.channelId || null;
  const out = [];
  for (const ch of guild.channels.cache.values()) {
    if (!isSpeakableChannel(ch)) continue;
    const perms = me && ch.permissionsFor?.(me);
    if (perms && (!perms.has(PermissionFlagsBits.ViewChannel) ||
        !perms.has(PermissionFlagsBits.Connect))) continue;
    out.push({
      id: String(ch.id),
      guild_id: String(guild.id),
      guild_name: String(guild.name || ''),
      name: String(ch.name || ''),
      kind: isStageChannel(ch) ? 'stage' : 'voice',
      nsfw: ch.nsfw === true,
      position: Number(ch.rawPosition ?? ch.position ?? 0),
      category: String(ch.parent?.name || ''),
      default: defaultId ? ch.id === defaultId
        : (!ch.nsfw && ch.name.toLowerCase() === 'general'),
    });
  }
  out.sort((a, b) =>
    (b.default ? 1 : 0) - (a.default ? 1 : 0) ||
    (a.nsfw ? 1 : 0) - (b.nsfw ? 1 : 0) ||
    (a.position - b.position) ||
    a.name.localeCompare(b.name));
  return out;
}
async function verifyDiscordChannelForCtx(config, ctx) {
  let isVanilla = true;
  try {
    assertVanillaRoom({ skin: String(ctx?.skin || '') });
  } catch {
    isVanilla = false;
  }
  const baseChannel = await resolveDefaultBackupChannel(config).catch(() => null);
  const guild = baseChannel?.guild ||
    (config.guildId ? client.guilds.cache.get(config.guildId) : null) ||
    (config.guildName ? client.guilds.cache.find(g => g.name === config.guildName) : null) ||
    client.guilds.cache.first();
  if (!guild) return { ok: false, reason: 'discord_guild_not_found' };
  const requestedId = ctx?.discordChannelId
    ? String(ctx.discordChannelId).trim() : null;
  let channel = null;
  if (requestedId) {
    channel = guild.channels.cache.get(requestedId) ||
      await client.channels.fetch(requestedId).catch(() => null);
    if (!channel || channel.guildId !== guild.id || !isSpeakableChannel(channel))
      return { ok: false, reason: 'discord_channel_not_found' };
    if (!isVanilla && channel.nsfw !== true)
      return { ok: false, reason: 'discord_nsfw_channel_required' };
    if (isVanilla && channel.nsfw === true)
      return { ok: false, reason: 'discord_vanilla_channel_required' };
  } else if (!isVanilla) {
    const speakableNsfw = [...guild.channels.cache.values()]
      .filter(c => isSpeakableChannel(c) && c.nsfw === true);
    channel = speakableNsfw.find(c => !isStageChannel(c)) ||
      speakableNsfw[0] || null;
    if (!channel)
      return { ok: false, reason: 'discord_nsfw_channel_unavailable' };
  } else {
    channel = baseChannel;
    if (!channel || channel.nsfw === true)
      return { ok: false, reason: 'discord_vanilla_channel_required' };
  }
  const perms = channel.permissionsFor?.(client.user);
  if (perms && (!perms.has('Connect') || !perms.has('Speak'))) {
    return { ok: false, reason: 'discord_missing_permission' };
  }
  return { ok: true, channelId: String(channel.id),
    channel, nsfw: channel.nsfw === true };
}
async function resolveBackupChannel(config, ctx = null) {
  if (ctx) {
    const res = await verifyDiscordChannelForCtx(config, ctx);
    if (!res.ok || !res.channel) {
      throw new Error(res.reason || 'discord_backup_channel_refused');
    }
    const channel = res.channel;
    if (backupChannel?.id !== channel.id) {
      console.log('discord backup channel:', channel.name,
        `id:${channel.id}`, 'guild:' + (channel.guild?.name || '?'),
        channel.nsfw ? '(18+ nsfw)' : '(vanilla)',
        isStageChannel(channel)
          ? '(stage — bot must be unsuppressed to speaker to be heard)'
          : '(voice)');
    }
    backupChannel = channel;
    return channel;
  }
  if (backupChannel &&
      client.channels.cache.get(backupChannel.id) === backupChannel)
    return backupChannel;
  const channel = await resolveDefaultBackupChannel(config);
  if (backupChannel?.id !== channel.id)
    console.log('discord backup channel:', channel.name,
      `id:${channel.id}`, 'guild:' + (channel.guild?.name || '?'),
      isStageChannel(channel)
        ? '(stage — bot must be unsuppressed to speaker to be heard)'
        : '(voice)');
  backupChannel = channel;
  return channel;
}
async function joinBackupChannel(config, ctx = null) {
  const channel = await resolveBackupChannel(config, ctx);
  const perms = channel.permissionsFor?.(client.user);
  if (perms) {
    const missing = [];
    if (!perms.has('Connect')) missing.push('Connect');
    if (!perms.has('Speak')) missing.push('Speak');
    if (missing.length) {
      throw new Error('discord_missing_permission: missing ' +
        missing.join(' + ') + ' permission in #' + channel.name);
    }
  }
  const conn = await ensureVoiceConnection(channel);
  const hearingAttached = attachHearing(conn, channel);
  if (hearingEnabled() && !hearingAttached)
    console.error('discord_hearing_attach_failed', channel.name,
      'joined but hearing NOT attached; state relayed to app');
  startReceiverWatchdog();
  if (!joinBackupChannel.noticedChannels)
    joinBackupChannel.noticedChannels = new Set();
  if (hearingEnabled() && !joinBackupChannel.noticedChannels.has(channel.id)) {
    joinBackupChannel.noticedChannels.add(channel.id);
    await channel.send('🎧 Steward is listening in this channel ' +
      'while the Capades room is live — speech is transcribed ' +
      'locally on the host PC (not recorded) so the facilitator ' +
      'can hear you. Opt out: /townhall listen-optout or say ' +
      '"opt out".').catch(e =>
      console.error('discord hearing notice failed:', e.message));
  }
  prewarmKokoro('claim');
  const snap = listenerSnapshot(channel);
  console.log('discord backup joined', channel.name,
    isStageChannel(channel) ? '(stage)' : '(voice)',
    `listeners:${snap.listeners}`, `humans:${snap.humans}`,
    `deafened:${snap.deafenedHumans}`, `heard:${snap.heard}`);
  try {
    await assertBotAudible(channel);
  } catch (e) {
    // Present but inaudible (server-muted / suppressed / no Speak):
    // say so at claim time, not after the first unheard answer.
    // Lines will post as flagged text + stash for replay until fixed.
    console.error('discord_backup_joined_but_inaudible',
      channel.name, '-', e.message);
  }
  if (snap.heard && unheardLines.size)
    replayUnheardLines('claim_with_listener').catch(() => {});
  // Steward housekeeping voice, once per process, only when
  // someone can hear it AND hearing is actually live:
  // attached + whisper warm (live 23:27: intro claimed
  // hearing, routed turns never replied). Never claim
  // hearing before it is true; withhold + log instead.
  if (snap.heard && speakBackupLine && !joinBackupChannel.introSpoken) {
    joinBackupChannel.introSpoken = true;
    (async () => {
      let warm = false;
      if (hearingEnabled() && hearingAttached) {
        warm = await Promise.race([
          ensureWhisperServer().catch(() => false),
          new Promise(r => setTimeout(() => r(false), 15000)
            .unref?.()),
        ]);
        // CLI fallback is still real hearing if bin+model exist.
        if (!warm)
          warm = existsSync(whisperServerBin()) &&
            existsSync(whisperModel());
      }
      const kokoroWarm = await Promise.race([
        prewarmKokoro('intro'),
        new Promise(r => setTimeout(() => r(false), 20000)
          .unref?.())]);
      if (!kokoroWarm)
        console.log('discord kokoro not warm before intro;',
          'intro will use fallback voice');
      if (!warm) {
        console.log('discord_steward_intro_withheld',
          'reason:hearing_not_warm',
          'hearing_enabled:' + hearingEnabled(),
          'attached:' + !!hearingAttached);
        joinBackupChannel.introSpoken = false;
        return;
      }
      await speakBackupLine('Steward here — I can hear you.',
        { voice: 'steward' });
    })().catch(e =>
      console.error('discord steward intro failed:', e.message));
  }
  return { channel: channel.name, joined: true,
    hearing: hearingEnabled() ? !!hearingAttached : false };
}
async function startDiscordBackup() {
  let config;
  try { config = resolveBackupConfig(process.env); }
  catch (e) {
    console.error('discord backup disabled:', e.message);
    return;
  }
  if (!config.enabled) {
    console.log('discord backup off (CAPADES_WORKER_KEY unset); ' +
      'townhall commands only');
    return;
  }
  if (!config.channelConfigured) {
    console.error('discord backup NOT claiming: set ' +
      'DISCORD_VOICE_CHANNEL_ID, or DISCORD_GUILD_ID/' +
      'DISCORD_GUILD_NAME + DISCORD_VOICE_CHANNEL_NAME — refusing ' +
      'to claim assignments with nowhere configured to speak');
    return;
  }
  console.log(generateDependencyReport());
  // Exact voice-library versions actually loaded: the
  // image reinstalls npm fresh (no lockfile until now),
  // so a floating range could silently change the
  // receiver/DAVE path between rebuilds. package.json
  // pins exact versions; this line proves them live.
  try {
    const req = createRequire(import.meta.url);
    const ver = name => {
      try { return req(name + '/package.json').version; }
      catch { return 'unknown'; }
    };
    console.log('discord_voice_lib_versions',
      'voice:' + ver('@discordjs/voice'),
      'discord_js:' + ver('discord.js'),
      'davey:' + ver('@snazzah/davey'),
      'prism_media:' + ver('prism-media'));
  } catch { /* version log must never block claiming */ }
  // Prove the configured channel exists BEFORE claiming: a
  // name typo / missing Connect+Speak must refuse plainly at
  // startup, never claim a room and speak into nowhere.
  try {
    const channel = await resolveBackupChannel(config);
    console.log('discord backup channel ready:', channel.name,
      isStageChannel(channel) ? '(stage)' : '(voice)',
      '- bot joins it on claim');
    // Chat sync channel resolves (and logs ready/
    // unavailable) at startup, not on first room line.
    await resolveChatSyncChannel(channel);
  } catch (e) {
    console.error('discord backup NOT claiming:', e.message);
    return;
  }
  const ttsAtStart = resolveTtsCmd({ allowBundledTts: true });
  console.log('discord backup speech_build:' + BACKUP_SPEECH_VERSION,
    'tts_source:' + ttsAtStart.source,
    'tts_cmd_set:' + !!ttsAtStart.cmd,
    `listener_wait_ms:${backupListenerWaitMs()}`,
    'required_listener_configured:' +
      !!process.env.DISCORD_LISTENER_USER_ID,
    'facilitator_voice:' + kokoroVoiceFor('facilitator') +
      '@' + kokoroSpeedFor('facilitator'),
    'steward_voice:' + kokoroVoiceFor('steward') +
      '@' + kokoroSpeedFor('steward'),
    'channel:' + (await resolveBackupChannel(config)).name);
  // Speak one backup line (answer / verbatim / late line). Chunks
  // under the 600-char TTS cap itself (late lines bypass the
  // poller's chunking), waits briefly for a listener, stashes +
  // text-posts anything nobody could hear for replay on join, and
  // text-posts on ANY audio failure — never silence in Discord
  // while the Capades transcript claims relayed.
  const speakBackup = async (text, opts = {}) => {
    const epoch = speechEpoch;
    const voice = opts.voice === 'steward' ? 'steward' : 'facilitator';
    const rawChunks = chunkForSpeech(text, 300);
    const allChunks = mergeTinyChunks(rawChunks);
    if (allChunks.length < rawChunks.length)
      console.log('discord_backup_chunks_merged',
        `raw_chunks:${rawChunks.length}`,
        `merged_chunks:${allChunks.length}`);
    // Doubling safety net: drop chunks already spoken (or
    // queued) in the last 25s — streamed-then-final repeats
    // die here instead of reaching Jason's ears twice.
    const ded = opts.replay
      ? { kept: allChunks, dropped: [] }
      : recentSpeech.filterWithDropped(allChunks, voice);
    const chunks = ded.kept;
    for (const d of ded.dropped)
      console.log('discord_backup_speak_dropped',
        'reason:duplicate_sentence_recent',
        `chars:${d.length}`, 'voice:' + voice);
    if (!allChunks.length)
      return { spoken: false, fallback: 'none', reason: 'empty_line' };
    if (!chunks.length)
      return { spoken: true, deduped: true, fallback: null,
        reason: null, chunks: 0, spokenChunks: 0,
        playingMs: 0, listeners: 0 };
    console.log('discord backup speak queued',
      `chars:${String(text).length}`, `chunks:${chunks.length}`,
      'voice:' + voice + ':' + kokoroVoiceFor(voice),
      opts.replay ? `replay_attempt:${opts.attempts}` : 'live');
    const stash = (line, reason) => {
      if ((opts.attempts ?? 0) >= 3) {
        console.error('discord_backup_unheard_not_stashed',
          'reason:' + reason, `chars:${line.length}`,
          'replay attempts exhausted; text fallback already posted');
        return;
      }
      unheardLines.push(line,
        { attempts: opts.attempts ?? 0, reason });
      console.log('discord_backup_unheard_stashed',
        'reason:' + reason, `chars:${line.length}`,
        `stashed_lines:${unheardLines.size}`,
        'will replay when a listener joins/undeafens');
    };
    let channel;
    try {
      channel = await resolveBackupChannel(config, opts.ctx || null);
    } catch (e) {
      console.error('discord_backup_speak_no_channel:', e.message);
      stash(String(text), 'no_channel');
      return { spoken: false, fallback: 'none',
        reason: 'no_channel: ' + e.message };
    }
    const postTextFallback = async (chunk, reason) => {
      console.error('discord_backup_speak_fallback_text',
        channel.name, `chars:${chunk.length}`,
        'reason:' + reason);
      await channel.send(`🔇 ${chunk}`).catch(e =>
        console.error('discord backup text fallback failed:',
          e.message));
    };
    // Timing gate: an answer that lands before Jason joins General
    // (or while he is deafened) must not be spoken into the void.
    const recentNoListener =
      lastNoListener.channelId === channel.id &&
      Date.now() - lastNoListener.at < 15000;
    const gate = await waitForListener({
      snapshot: () => listenerSnapshot(channel),
      timeoutMs: opts.listenerWaitMs ??
        (recentNoListener ? 0 : backupListenerWaitMs()),
      log: (...a) => console.log(...a), label: channel.name });
    if (gate.heard) lastNoListener = { channelId: null, at: 0 };
    if (!gate.heard) {
      lastNoListener = { channelId: channel.id, at: Date.now() };
      stash(String(text), 'no_listener');
      for (const chunk of chunks)
        await postTextFallback(chunk, 'no_listener');
      return { spoken: false, fallback: 'text',
        reason: 'no_listener', listeners: gate.listeners,
        humans: gate.humans, deafened: gate.deafenedHumans };
    }
    // Whole line as one queue unit: chunks cannot interleave with
    // a late line, and queue depth in the log shows any jam.
    const queueDepth = speechQueue.depth(channel.id);
    if (queueDepth >= 8 && !opts.replay) {
      console.error('discord_backup_speak_dropped',
        'reason:queue_bound', `queue_depth:${queueDepth}`,
        `chars:${String(text).length}`);
      return { spoken: false, fallback: 'none',
        reason: 'queue_bound', chunks: chunks.length,
        spokenChunks: 0, playingMs: 0,
        listeners: gate.listeners };
    }
    console.log('discord backup speak enqueue', channel.name,
      `chunks:${chunks.length}`,
      `queue_depth:${queueDepth + 1}`,
      `listeners:${gate.listeners}`);
    const enqueuedAt = Date.now();
    try { opts.onEnqueued?.(); } catch { /* signal only */ }
    return speechQueue.enqueue(channel.id, async () => {
      const queueWaitMs = Date.now() - enqueuedAt;
      console.log('discord_backup_speak_dequeue', channel.name,
        `queue_wait_ms:${queueWaitMs}`,
        `chunks:${chunks.length}`);
      // Stale speech drop (live 23:38 queue_wait 60s,
      // repetition): a unit queued behind a jam whose
      // turn was superseded never plays old words.
      if (epoch !== speechEpoch) {
        console.log('discord_backup_speak_dropped',
          'reason:stale_turn_superseded',
          `queue_wait_ms:${queueWaitMs}`,
          `chars:${String(text).length}`);
        return { spoken: false, fallback: 'none',
          reason: 'interrupted', chunks: chunks.length,
          spokenChunks: 0, playingMs: 0,
          listeners: gate.listeners };
      }
      let spokenChunks = 0, playingMs = 0, lastReason = null;
      // Pipeline: synthesize chunk N+1 while chunk N plays, so
      // sentence gaps are playback-only, not synth+playback.
      const synth = chunk => synthChunk(
        chunk, voice, epoch, channel.name);
      let nextPlan = chunks.length ? synth(chunks[0]) : null;
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        if (epoch !== speechEpoch) {
          console.log('discord backup speak interrupted',
            channel.name, 'remaining chunks dropped',
            `spoken_chunks:${spokenChunks}/${chunks.length}`);
          return { spoken: false, fallback: 'none',
            reason: 'interrupted', chunks: chunks.length,
            spokenChunks, playingMs,
            listeners: gate.listeners };
        }
        try {
          // Wake immediately on interrupt instead of awaiting
          // dead synthesis; the queue unit exits and the new
          // line starts (orphan synth child killed above).
          const prePlan = await Promise.race([
            nextPlan,
            waitEpochChange(epoch).then(() => null)]);
          if (epoch !== speechEpoch) {
            console.log('discord backup speak interrupted',
              channel.name, 'synthesis abandoned',
              `spoken_chunks:${spokenChunks}/${chunks.length}`);
            return { spoken: false, fallback: 'none',
              reason: 'interrupted', chunks: chunks.length,
              spokenChunks, playingMs,
              listeners: gate.listeners };
          }
          nextPlan = i + 1 < chunks.length
            ? synth(chunks[i + 1]) : null;
          const plan = await speakUnlocked(channel, chunk, {
            keepConnection: true, requireListener: true,
            allowBundledTts: true, voice, epoch,
            plan: prePlan });
          if (!plan.spoken) {
            lastReason = plan.reason || 'tts_unavailable';
            await postTextFallback(chunk, lastReason);
            continue;
          }
          spokenChunks += 1;
          playingMs += plan.playingMs ?? 0;
          console.log('discord_backup_chunk_finished',
            channel.name, `chunk:${i + 1}/${chunks.length}`,
            `chars:${chunk.length}`,
            'tts_path:' + (plan.ttsPath || 'unknown'),
            'daemon_pid:' + (plan.daemonPid ?? 'unknown'),
            `synth_ms:${plan.synthMs ?? 'unknown'}`,
            `queue_wait_ms:${queueWaitMs}`,
            ...(i === 0 ? [`first_audio_ms:${
              queueWaitMs + (plan.synthMs ?? 0)}`] : []),
            `playing_ms:${plan.playingMs ?? 'unknown'}`);
          // End-to-end first-audio breakdown (Jason
          // 2026-12-22 23:55): every stage named, sum
          // checked against speech-end -> now. The middle
          // stage bundles coalesce + relay + llm_first +
          // first-sentence completion (llm_first_ms and
          // relay_pickup_ms split it in turn_timing).
          if (i === 0 && lastVoiceStage &&
              Date.now() - lastVoiceStage.routedAt < 60000) {
            const st = lastVoiceStage;
            lastVoiceStage = null;
            const middleMs = Math.max(0,
              enqueuedAt - st.routedAt);
            const synthMs = plan.synthMs ?? 0;
            console.log('discord_backup_first_audio_breakdown',
              channel.name,
              `endpoint_ms:${st.endpointMs}`,
              `stt_ms:${st.sttMs}`,
              `coalesce_relay_llm_sentence_ms:${middleMs}`,
              `queue_wait_ms:${queueWaitMs}`,
              `synth_ms:${synthMs}`,
              `sum_ms:${st.endpointMs + st.sttMs +
                middleMs + queueWaitMs + synthMs}`,
              ...(st.speechEndAt
                ? [`since_speech_end_ms:${
                    Date.now() - st.speechEndAt -
                    (plan.playingMs ?? 0)}`]
                : []));
          }
        } catch (e) {
          if (e.code === 'interrupted') {
            console.log('discord backup speak interrupted',
              channel.name, 'remaining chunks dropped',
              `spoken_chunks:${spokenChunks}/${chunks.length}`);
            return { spoken: false, fallback: 'none',
              reason: 'interrupted', chunks: chunks.length,
              spokenChunks, playingMs,
              listeners: gate.listeners };
          }
          lastReason = (e.code || 'speak_error') + ': ' + e.message;
          console.error('discord_backup_speak_chunk_failed',
            channel.name, `chunk:${i + 1}/${chunks.length}`,
            'code:' + (e.code || 'error'), '-', e.message);
          if (e.code === 'no_listener' || e.code === 'bot_inaudible') {
            // Nobody can hear the rest either: stash the remainder
            // for replay, text-post it now, stop trying audio.
            const rest = chunks.slice(i).join(' ');
            stash(rest, e.code);
            for (const c of chunks.slice(i))
              await postTextFallback(c, e.code);
            break;
          }
          await postTextFallback(chunk, lastReason);
        }
      }
      const spoken = spokenChunks === chunks.length;
      console.log('discord backup speak result', channel.name,
        `spoken:${spoken}`,
        `spoken_chunks:${spokenChunks}/${chunks.length}`,
        `playing_ms:${playingMs}`,
        ...(spoken ? [] : ['reason:' + lastReason]));
      return { spoken, fallback: spoken ? null : 'text',
        reason: spoken ? null : lastReason,
        chunks: chunks.length, spokenChunks, playingMs,
        listeners: gate.listeners };
    });
  };
  speakBackupLine = speakBackup;
  validateEnvTts().catch(() => {});
  prewarmKokoro('backup_start');
  const sessionHandler = createStewardSessionHandler({
    env: process.env,
    onLateSpeak: (text, ctx, line) => {
      // Streamed facilitator/steward lines bypass the
      // poller's speakLines (they speak as they generate),
      // so mirror them to Discord text here or most replies
      // would never sync. Steward-alone lines never reach
      // onLateSpeak (session core); whole scope only.
      if (ctx?.scope === 'whole')
        syncRoomChatToDiscord({
          name: line?.voice === 'steward'
            ? 'Steward' : 'Facilitator',
          text }).catch(() => {});
      return speakBackup(text, { voice: line?.voice,
        onEnqueued: line?.onEnqueued });
    },
  });
  if (hearingEnabled())
    ensureWhisperServer().catch(() => {}); // model loads now,
    // not on Jason's first sentence
  const doorbellConfig = resolveDoorbellConfig(process.env);
  const doorbellWaker = new StewardDoorbellWaker({
    config: doorbellConfig,
    onProd: async (prod, ctx) => {
      // Doorbell only (m134/m135): NEVER speak as a second brain, NEVER
      // parse conversation. Optional Discord text doorbell ping only if
      // operator opted in via CAPADES_DOORBELL_DISCORD_TEXT=1.
      if (doorbellConfig.discordText && ctx?.scope === 'whole') {
        await syncRoomChatToDiscord({
          name: 'Steward (doorbell)',
          text: prod.message,
        }).catch(() => {});
      }
    },
  });
  console.log('steward_doorbell_ready',
    'enabled:' + doorbellConfig.enabled,
    `poll_ms:${doorbellConfig.pollMs}`,
    'prod_url:' + (doorbellConfig.prodUrl ? 'set' : 'unset'),
    'discord_text:' + doorbellConfig.discordText);
  backupPoller = new DiscordBackupPoller({
    config,
    // Poller speak contract: (chunk, ctx, {voice}).
    speak: (text, ctx, opts) => speakBackup(text, { ...opts, ctx }),
    onInterrupt: reason => interruptSpeech(reason),
    onVoiceChoice: choice => setPickedVoices(choice),
    onRoomChat: line => syncRoomChatToDiscord(line),
    getDiscordChannels: () => listDiscordVoiceChannels(config),
    verifyDiscordChannel: ctx => verifyDiscordChannelForCtx(config, ctx),
    doorbellWaker,
    sessionHandler,
    onClaim: async ctx => {
      console.log('discord_chat_sync_claim',
        'room:' + ctx.room, 'scope:' + ctx.scope,
        'channel_id:' + (ctx.discordChannelId || 'default'));
      const joined = await joinBackupChannel(config, ctx);
      const channel = backupChannel;
      // Re-resolve chat sync on claim: a channel created or
      // permissions fixed since startup picks up here (log
      // only on state change).
      await resolveChatSyncChannel(channel);
      // Easy join (Jason 2026-12-22: button preferred, QR
      // beside it): relay a join link to the host's Discord
      // card. Prefer a real 1-day invite; if the bot lacks
      // Create Invite, fall back to the member channel link
      // (still one tap for anyone already in the server).
      let url = 'https://discord.com/channels/' +
        channel.guild.id + '/' + channel.id;
      let kind = 'channel';
      try {
        const invite = await channel.createInvite({
          maxAge: 86400, maxUses: 0, unique: false,
          reason: 'Capades room Discord voice join' });
        if (invite?.url) { url = invite.url; kind = 'invite'; }
      } catch (e) {
        console.log('discord invite create failed, ' +
          'channel link relayed instead:', e.message);
      }
      console.log('discord join link relayed', kind,
        'channel:' + channel.name, 'url:' + url);
      ctx.discordInvite = { url, channel: channel.name, kind,
        at: Date.now() };
      backupPoller.queueExternalAnswer(ctx, {
        id: 'discord-invite-' + ctx.room + '-' +
          Date.now().toString(36),
        seat_id: 'seat-discord-bot',
        audience: 'discord_invite',
        answerText: JSON.stringify(ctx.discordInvite),
        relayed: true });
      if (ctx.joinState === 'joined')
        backupPoller.emitDiscordState(ctx, 'joined');
      return joined;
    },
    onCancel: async () => {
      if (backupPoller.sessions.size) return; // still claimed
      const dropped = unheardLines.clear();
      if (dropped)
        console.log('discord_backup_unheard_cleared_on_cancel',
          `lines:${dropped}`);
      // Assignment cancelled: leave voice, unless a consent-gated
      // recording is using the connection in that channel.
      const channel = backupChannel;
      if (!channel) return;
      if (recording?.session.recording &&
          recording.session.channelId === channel.id) return;
      destroyVoiceConnectionQueued(channel.guild.id)
        .catch(() => {});
    },
  });
  backupPoller.start();
  // Self-heal (Jason 2026-12-23 15:13 crapshoot): a live
  // claim whose connection died/was destroyed/bot moved
  // out of channel used to stay claimed-but-absent until
  // a spoken line happened to rejoin — hearing dead, app
  // none the wiser. Every 5s prove conn Ready + bot in
  // channel + hearing attached; any gap marks join lost
  // (visible in app) and the poller rejoins with backoff.
  let selfHealBusy = false;
  const selfHeal = setInterval(async () => {
    if (selfHealBusy || !backupPoller || !backupChannel) return;
    const ctx = backupPoller.activeWholeCtx?.(backupChannel?.id || null);
    if (!ctx || ctx.joinState !== 'joined') return;
    if (recording?.session?.recording &&
        recording.session.channelId === backupChannel.id) return;
    const conn = getVoiceConnection(backupChannel.guild.id);
    const me = backupChannel.guild.members.me;
    const inChannel = me?.voice?.channelId === backupChannel.id;
    const ready = conn?.state?.status ===
      VoiceConnectionStatus.Ready;
    if (ready && inChannel) {
      if (hearingEnabled() && !conn.__capadesHearingStats) {
        console.error('discord_hearing_missing_on_ready_conn',
          backupChannel.name, 'reattaching');
        const ok = attachHearing(conn, backupChannel);
        ctx.hearingAttached = !!ok;
        backupPoller.emitDiscordState(ctx, 'joined');
      }
      return;
    }
    selfHealBusy = true;
    try {
      console.error('discord_state_self_heal',
        backupChannel.name,
        'conn:' + (conn?.state?.status || 'none'),
        'bot_in_channel:' + inChannel,
        'action:mark_join_lost_rejoin');
      backupPoller.markJoinLost(ctx,
        !conn ? 'no_connection'
          : !ready ? 'conn_' + conn.state.status
          : 'bot_not_in_channel');
    } finally { selfHealBusy = false; }
  }, 5000);
  selfHeal.unref?.();
  console.log('discord backup claiming transport=discord assignments; ' +
    (!config.stewardBrainEnabled
      ? 'mode: voice-transport (ears/mouth) + fallback waker relay ' +
        '(Steward brain dormant; set CAPADES_STEWARD_BRAIN_ENABLED=1 to reactivate)'
      : sessionHandler
        ? (sessionHandler.llmConfigured
          ? 'typed brain: CAPADES_LLM_URL (+ host BYOK)'
          : 'typed brain: host BYOK only (CAPADES_LLM_URL unset); ' +
            'other typed asks get the plain unavailable answer')
        : 'no steward session core; typed asks get the plain ' +
          'unavailable answer, verbatim still speaks'));
}

// Chat sync in: Discord text -> room. Only the resolved
// sync channel, only while a whole-room session is claimed,
// never bots/our own/[room]-tagged lines (loop prevention),
// rate-limited. The poller posts it to the app feed as
// "Name (Discord)" and routes it as a group ask; the
// facilitator answer speaks and syncs back to this channel.
client.on('messageCreate', async msg => {
  try {
    if (!chatSyncOn || msg.author?.bot) return;
    // Accept the resolved text channel AND the voice
    // channel's integrated chat (live 2026-12-23 00:50:
    // Jason typed in General voice chat, handler matched
    // only #general text id, silent drop, never reached
    // the app). For 18+ voice channels, strictly isolate
    // inbound chat sync to that 18+ channel's own chat.
    const inSync = backupChannel?.nsfw === true
      ? msg.channelId === backupChannel.id
      : isSyncChannel(msg.channelId,
          chatSyncChannel?.id, backupChannel?.id);
    if (!inSync) return;
    chatSyncCounts.received += 1;
    const where = 'channel:' +
      (msg.channel?.name || '?') +
      ' channel_id_tail:' +
      String(msg.channelId || '').slice(-4) +
      ' guild_id_tail:' +
      String(msg.guildId || '').slice(-4);
    console.log('discord_chat_sync_received', where,
      `chars:${String(msg.content || '').length}`,
      `received:${chatSyncCounts.received}`,
      'claims:' +
        ([...backupPoller?.sessions?.keys?.() || []]
          .join(',') || 'none'));
    if (isOwnSyncMessage({ authorBot: msg.author?.bot,
        authorId: msg.author?.id, content: msg.content,
        id: msg.id }, client.user?.id, chatSyncPostedIds)) {
      chatSyncCounts.dropped += 1;
      console.log('discord_chat_sync_dropped', where,
        'reason:own_or_room_tagged',
        `dropped:${chatSyncCounts.dropped}`);
      return;
    }
    if (!backupPoller) {
      chatSyncCounts.failed += 1;
      console.error('discord_chat_sync_failed', where,
        'reason:no_poller_not_claiming',
        `failed:${chatSyncCounts.failed}`);
      return;
    }
    const ctx = backupPoller.activeWholeCtx(
      backupChannel?.id || msg.channelId || null);
    if (!ctx || ctx.scope !== 'whole') {
      chatSyncCounts.failed += 1;
      console.error('discord_chat_sync_failed', where,
        'reason:no_whole_room_claimed',
        'claims:' +
          ([...backupPoller.sessions.keys()].join(',') ||
            'none'),
        `failed:${chatSyncCounts.failed}`);
      return;
    }
    const text = String(msg.content || '').trim();
    if (!text) {
      if (!msg.attachments?.size)
        logChatSyncState('unavailable:message_content',
          'reason:message_content (empty message text; ' +
          'enable Message Content Intent in the Discord ' +
          'Developer Portal -> Bot -> Privileged Gateway ' +
          'Intents)');
      chatSyncCounts.dropped += 1;
      console.log('discord_chat_sync_dropped', where,
        'reason:empty_text',
        `dropped:${chatSyncCounts.dropped}`);
      return;
    }
    if (!chatSyncInLimiter.allow()) {
      chatSyncCounts.dropped += 1;
      console.error('discord_chat_sync_dropped', where,
        'reason:rate_limited', `chars:${text.length}`,
        `dropped:${chatSyncCounts.dropped}`);
      return;
    }
    const name = msg.member?.displayName ||
      msg.author?.globalName || msg.author?.username ||
      'Discord participant';
    const r = await backupPoller.handleDiscordText(ctx,
      { text, name, userId: msg.author?.id,
        messageId: msg.id,
        at: msg.createdTimestamp || Date.now() });
    if (r?.ok && !r.duplicate) {
      chatSyncCounts.posted += 1;
      console.log('discord_chat_sync_posted', where,
        'room:' + ctx.room, 'scope:' + ctx.scope,
        `chars:${text.length}`,
        `received:${chatSyncCounts.received}`,
        `posted:${chatSyncCounts.posted}`,
        `failed:${chatSyncCounts.failed}`);
    } else {
      chatSyncCounts.failed += 1;
      console.error('discord_chat_sync_failed', where,
        'room:' + ctx.room, 'scope:' + ctx.scope,
        'reason:' + (r?.duplicate ? 'duplicate'
          : r?.reason || 'unknown'),
        `failed:${chatSyncCounts.failed}`);
    }
  } catch (e) {
    chatSyncCounts.failed += 1;
    console.error('discord_chat_sync_failed',
      'reason:handler_error', String(e.message || e),
      `failed:${chatSyncCounts.failed}`);
  }
});

// Recording capture: one session per bot process (one townhall at a time).
// Consent announced in-channel first, visible while running (pinned status
// message), leave/mute/opt-out honoured per user. Per-user Ogg/Opus tracks
// + manifest under CAPADES_RECORDING_DIR (default data/recordings/<guild>/).
// Local recording remains the master; this is the convenience copy.
let recording = null; // { session, conn, dir, streams: Map, statusMsg }
const recordingRoot = process.env.CAPADES_RECORDING_DIR ||
  join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'recordings');
async function recordCommand(ix) {
  const action = ix.options.getString('action');
  if (action === 'status') {
    return ix.reply({ content: recording ? recording.session.statusLine() : 'Not recording.', ephemeral: true });
  }
  if (!ix.member.permissions.has('ManageGuild')) throw new Error('Guild managers (host) only — recording is a host action.');
  if (action === 'announce') {
    if (recording?.session.recording) throw new Error('already recording — stop first');
    const voice = ix.member.voice.channel;
    if (!voice) throw new Error('join the voice channel to record first');
    const session = new RecordingSession({ guildId: ix.guild.id, channelId: voice.id, startedBy: ix.user.id });
    const line = session.announce();
    recording = { session, conn: null, dir: null, streams: new Map(), statusMsg: null };
    const msg = await ix.channel.send(`📣 ${line} Host will start capture in <#${voice.id}> only after this announcement.`);
    recording.statusMsg = msg;
    return ix.reply({ content: 'Consent announcement posted. Start with /townhall record action:start when ready.', ephemeral: true });
  }
  if (action === 'start') {
    if (!recording || recording.session.gate.state !== 'announced') {
      throw new Error('announce first: /townhall record action:announce — no announce, no record');
    }
    const { session } = recording;
    const voice = ix.guild.channels.cache.get(session.channelId);
    if (!voice) throw new Error('the announced voice channel is gone — announce again');
    const line = session.start();
    recording.dir = join(recordingRoot, ix.guild.id, recordingDirName(session));
    mkdirSync(recording.dir, { recursive: true });
    const conn = joinVoiceChannel({ channelId: voice.id, guildId: ix.guild.id,
      adapterCreator: voice.guild.voiceAdapterCreator, selfDeaf: false,
      selfMute: false, debug: true });
    recording.conn = conn;
    conn.receiver.speaking.on('start', userId => {
      if (!session.mayCapture(userId) || recording.streams.has(userId)) return;
      const opus = conn.receiver.subscribe(userId, { end: { behavior: 0 } }); // manual end: opt-out/stop
      const ogg = new prism.opus.OggLogicalBitstream({
        opusHead: new prism.opus.OpusHead({ channelCount: 2, sampleRate: 48000 }),
        pageSizeControl: { maxPackets: 10 } });
      const out = createWriteStream(join(recording.dir, session.trackFile(userId)));
      opus.on('data', chunk => { if (!session.noteChunk(userId, chunk.length)) stopTrack(userId); });
      opus.pipe(ogg).pipe(out);
      recording.streams.set(userId, { opus, ogg, out });
    });
    const msg = await ix.channel.send(`🔴 ${line} ${session.statusLine()}`);
    recording.statusMsg = msg;
    await msg.pin().catch(() => {}); // visible while running; pin is best-effort
    return ix.reply({ content: `Recording. Tracks + manifest land in ${recording.dir} on stop.`, ephemeral: true });
  }
  if (action === 'stop') {
    if (!recording?.session.recording) throw new Error('not recording');
    const { session, dir } = recording;
    for (const userId of [...recording.streams.keys()]) stopTrack(userId);
    session.stop();
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(session.manifest(), null, 2));
    recording.conn?.destroy();
    await recording.statusMsg?.unpin().catch(() => {});
    await ix.channel.send(`⏹️ Recording stopped. ${session.manifest().tracks.length} track(s), ` +
      `${session.manifest().optOuts.length} opt-out(s) honoured. Local recording remains the master.`);
    recording = null;
    return ix.reply({ content: `Stopped. Manifest: ${join(dir, 'manifest.json')}`, ephemeral: true });
  }
}
function stopTrack(userId) {
  const t = recording?.streams.get(userId);
  if (!t) return;
  recording.streams.delete(userId);
  t.opus.destroy(); t.ogg.end(); t.out.end();
}
// Replay stashed unheard backup lines when someone who can hear
// arrives in the backup channel (join or undeafen), or when the
// bot itself is unmuted/unsuppressed there. This is the timing
// fix: an answer spoken before Jason joined General is heard
// when he joins, not lost.
client.on('voiceStateUpdate', (oldState, newState) => {
  // Bot deafened in the backup channel = hearing dead with
  // no error. Clear self-deaf the moment it appears,
  // whether or not any lines are stashed for replay.
  if (backupChannel && newState.id === client.user?.id &&
      newState.channelId === backupChannel.id &&
      (newState.selfDeaf || newState.serverDeaf))
    ensureBotUndeafened(backupChannel, 'voice_state')
      .catch(() => {});
  if (!backupChannel || !unheardLines.size) return;
  if (newState.channelId !== backupChannel.id) return;
  const isBot = newState.id === client.user?.id;
  const joined = oldState.channelId !== backupChannel.id;
  const undeafened = (oldState.selfDeaf || oldState.serverDeaf) &&
    !newState.selfDeaf && !newState.serverDeaf;
  const botUnmuted = isBot &&
    ((oldState.serverMute && !newState.serverMute) ||
     (oldState.suppress && !newState.suppress) ||
     (oldState.selfMute && !newState.selfMute));
  if (botUnmuted)
    return void replayUnheardLines('bot_unmuted');
  if (isBot && joined && listenerSnapshot(backupChannel).heard)
    return void setTimeout(
      () => replayUnheardLines('bot_rejoined'), 750).unref?.();
  if (!isBot && (joined || undeafened) &&
      !newState.selfDeaf && !newState.serverDeaf) {
    console.log('discord_backup_listener_joined', backupChannel.name,
      `stashed_lines:${unheardLines.size}`);
    // Let the member cache settle before the listener gate reads it.
    setTimeout(() => replayUnheardLines(
      joined ? 'listener_joined' : 'listener_undeafened'), 750)
      .unref?.();
  }
});

// Leave or mute during capture = opt out, honoured immediately.
client.on('voiceStateUpdate', (oldState, newState) => {
  if (!recording?.session.recording) return;
  const userId = newState.id;
  const left = oldState.channelId === recording.session.channelId &&
    newState.channelId !== recording.session.channelId;
  const muted = newState.channelId === recording.session.channelId &&
    (newState.selfMute || newState.serverMute) && !oldState.selfMute && !oldState.serverMute;
  if (left || muted) {
    recording.session.optOut(userId, left ? 'leave' : 'mute');
    stopTrack(userId);
  }
});

// Two QR codes (host): room QR + Discord QR landing in the right channel.
async function qrCommand(ix) {
  if (!ix.member.permissions.has('ManageGuild')) throw new Error('Guild managers (host) only — this mints a Discord invite.');
  const roomUrl = ix.options.getString('room-url') || process.env.CAPADES_ROOM_URL;
  if (!roomUrl) throw new Error('give room-url: (the Capades room join link) or set CAPADES_ROOM_URL on the bot');
  validateRoomUrl(roomUrl); // refuse (e.g. sex-map) before minting any invite
  const target = ix.options.getChannel('channel') || ix.member.voice.channel || ix.channel;
  const invite = await target.createInvite(inviteOptions())
    .catch(e => { throw new Error(`could not create a Discord invite for <#${target.id}> (${e.message}) — the bot needs Create Invite permission there`); });
  const links = twoQrLinks({ roomUrl, discordInviteUrl: invite.url });
  let QRCode;
  try { QRCode = (await import('qrcode')).default; }
  catch { throw new Error('qrcode not installed — run npm install in discord-bot/ (two-QR dependency)'); }
  const files = [];
  for (const link of links) {
    files.push(new AttachmentBuilder(await QRCode.toBuffer(link.url, { width: 512 }),
      { name: `qr-${link.key}.png` }));
  }
  const lines = links.map(l => `**${l.label}** — ${l.url}\n${l.instruction}`);
  return ix.reply({ content: lines.join('\n\n') +
    `\n\nDiscord invite lands in <#${target.id}>, expires in 4h or 100 uses — re-run /townhall qr for a fresh pair.`,
    files, ephemeral: true });
}

// Private rooms live under a collapsed "Private rooms" category at the
// bottom; Discord hides channels a member cannot access, so they never
// flood the public list. Reuse the host's room; cap per host; expired
// entitlements close the room (sweep below).
async function privateCategory(guild) {
  let cat = guild.channels.cache.find(c => c.type === 4 && c.name === PRIVATE_CATEGORY);
  if (!cat) cat = await guild.channels.create({ name: PRIVATE_CATEGORY, type: 4, position: 999 });
  return cat;
}
async function ensurePrivateRoom(ix) {
  if (!tiers.hasPrivateVoice(ix.guild.id, ix.user.id))
    throw new Error('Private voice is $5 for 30 days (or included in Church $25/month) — buy on Patreon, then a guild manager records it with /townhall grant. Members never pay.');
  const existing = tiers.roomForHost(ix.guild.id, ix.user.id);
  if (existing) { const ch = ix.guild.channels.cache.get(existing.channelId);
    if (ch) return { ch, reused: true }; tiers.dropRoom(existing.channelId); }
  if (tiers.roomsForHost(ix.guild.id, ix.user.id).length >= MAX_PRIVATE_ROOMS_PER_HOST)
    throw new Error(`Private-room cap (${MAX_PRIVATE_ROOMS_PER_HOST} per host) reached.`);
  const cat = await privateCategory(ix.guild);
  const members = ix.member.voice.channel
    ? [...ix.member.voice.channel.members.values()].filter(m => !m.user.bot).map(m => m.id)
    : [ix.user.id];
  const ch = await ix.guild.channels.create({ name: slugRoomName(ix.options.getString('name'), ix.user.id),
    type: 2, parent: cat.id,
    permissionOverwrites: privateOverwrites(ix.guild.id, members, client.user.id) });
  tiers.registerRoom({ guildId: ix.guild.id, hostId: ix.user.id, channelId: ch.id, createdAt: Date.now() });
  return { ch, reused: false };
}
async function sweepExpiredPrivateRooms() {
  for (const room of tiers.expiredRooms()) {
    const guild = client.guilds.cache.get(room.guildId);
    const ch = guild?.channels.cache.get(room.channelId);
    if (ch) { await ch.send('Private-voice window ended — closing this room. Renew on Patreon to reopen.').catch(() => {});
      await ch.delete('private-voice entitlement expired').catch(() => {}); }
    tiers.dropRoom(room.channelId);
  }
}

client.on('interactionCreate', async ix => {
  if (!ix.isChatInputCommand()) return;
  const sub = ix.options.getSubcommand();
  try {
    if (ix.commandName === 'profile') return await profileCommand(ix, sub);
    if (sub === 'topic') {
      await ix.deferReply({ ephemeral: true });
      await advanceTopic(mcp, t => ix.channel.send(t), ix.options.getString('id'));
      await ix.editReply('Widgets advanced.');
    } else if (sub === 'split') {
      const whole = ix.member.voice.channel;
      const members = [...whole.members.values()].filter(m => !m.user.bot)
        .map(m => ({ id: m.id, viewpoint: m.roles.cache.first()?.name ?? '', band: '' }));
      const groups = assignSubgroups(members, { size: ix.options.getInteger('size') ?? 8,
        primary: ix.options.getString('primary') ?? 'viewpoint' });
      const wholePrivate = tiers.data.rooms.some(r => r.channelId === whole.id);
      for (const [i, ids] of groups.entries()) {
        const ch = await ix.guild.channels.create({ name: `breakout-${i + 1}`, type: 2,
          ...(wholePrivate ? { parent: whole.parentId,
            permissionOverwrites: privateOverwrites(ix.guild.id, ids, client.user.id) } : {}) });
        for (const id of ids) await ix.guild.members.cache.get(id)?.voice.setChannel(ch);
      }
      await mcp.callTool('record_note', { kind: 'split', groups: groups.map(g => g.length) }).catch(() => {});
      await ix.reply({ content: `Split into ${groups.length} subgroups.`, ephemeral: true });
    } else if (sub === 'reconvene') {
      const wholeId = process.env.WHOLE_ROOM_CHANNEL_ID || tiers.roomForHost(ix.guild.id, ix.user.id)?.channelId || ix.member.voice.channel?.id;
      if (!wholeId) throw new Error('Join the whole-room voice channel first, then reconvene.');
      for (const ch of ix.guild.channels.cache.filter(c => c.name.startsWith('breakout-')).values()) {
        for (const m of ch.members.values()) await m.voice.setChannel(wholeId);
        await ch.delete().catch(() => {});
      }
      await ix.reply({ content: 'Reconvened.', ephemeral: true });
    } else if (sub === 'record') {
      return await recordCommand(ix);
    } else if (sub === 'listen-optout') {
      listenOptOuts.add(ix.user.id);
      await ix.reply({ content: 'Opted out — Steward will not transcribe your voice this session.', ephemeral: true });
    } else if (sub === 'record-optout') {
      if (!recording?.session.recording) throw new Error('not recording — nothing to opt out of');
      recording.session.optOut(ix.user.id, 'command');
      stopTrack(ix.user.id);
      await ix.reply({ content: 'Opted out — your audio will not be captured for the rest of this recording.', ephemeral: true });
    } else if (sub === 'qr') {
      return await qrCommand(ix);
    } else if (sub === 'speak') {
      const r = await speak(ix.options.getChannel('channel') || ix.member.voice.channel,
        ix.options.getString('text'));
      await ix.reply({ content: r.spoken ? 'Spoken.' : `No TTS configured — line posted: ${r.text}`, ephemeral: !r.spoken });
      if (!r.spoken) await ix.channel.send(r.text);
    } else if (sub === 'tiers') {
      const lines = ['**Free** — roster up to 5, public voice.',
        '**Roster window $5** — one roster over 5 (aimed 20–25), 30-day enrollment window.',
        '**Private voice $5** — private Discord voice room, 30 days.',
        '**Church / large group $25/month** — 25+ roster, longer enrollment, private voice + subgroups included.',
        'Host/organization pays; members never pay. Buy on Patreon; a guild manager records it with /townhall grant.'];
      for (const t of tiers.status(ix.guild.id, ix.user.id))
        if (t.entitlement) lines.push(`Yours: ${t.name} until ${new Date(t.entitlement.expiresAt).toISOString().slice(0, 10)}.`);
      await ix.reply({ content: lines.join('\n'), ephemeral: true });
    } else if (sub === 'private') {
      const { ch, reused } = await ensurePrivateRoom(ix);
      if (ix.member.voice.channel) await ix.member.voice.setChannel(ch).catch(() => {});
      await ix.reply({ content: `${reused ? 'Your private room' : 'Private room created'}: <#${ch.id}> — under “${PRIVATE_CATEGORY}”, invisible to non-members.`, ephemeral: true });
    } else if (sub === 'close-private') {
      const room = tiers.roomForHost(ix.guild.id, ix.user.id);
      if (!room) throw new Error('No private room of yours to close.');
      await ix.guild.channels.cache.get(room.channelId)?.delete('closed by host').catch(() => {});
      tiers.dropRoom(room.channelId);
      await ix.reply({ content: 'Private room closed.', ephemeral: true });
    } else if (sub === 'grant') {
      if (!ix.member.permissions.has('ManageGuild')) throw new Error('Guild managers only — this records a verified Patreon purchase.');
      const user = ix.options.getUser('user'), tier = ix.options.getString('tier');
      const e = tiers.grant({ guildId: ix.guild.id, userId: user.id, tier });
      await ix.reply({ content: `${TIERS[tier].name} recorded for <@${user.id}> until ${new Date(e.expiresAt).toISOString().slice(0, 10)}.`, ephemeral: true });
    } else if (sub === 'vote') {
      const sig = anonymizeSignal({ kind: 'vote', vote: ix.options.getString('choice'),
        userId: ix.user.id, veiled: ix.member.roles.cache.some(r => /veil/i.test(r.name)) });
      signals.push(sig);
      await mcp.callTool('record_signal', sig).catch(() => {});
      await ix.reply({ content: 'Counted.', ephemeral: true });
    }
  } catch (e) {
    console.error(`command /${ix.commandName} ${sub} failed:`, e);
    // A deferred interaction cannot reply() again — edit the deferred
    // "thinking…" message instead, or the user stares at it forever.
    const msg = `Blocked: ${e.message}`;
    if (ix.deferred || ix.replied) await ix.editReply(msg).catch(err => console.error('editReply failed:', err.message));
    else await ix.reply({ content: msg, ephemeral: true }).catch(err => console.error('reply failed:', err.message));
  }
});

async function download(att) {
  if (att.size > 8 * 1024 * 1024) throw new Error(`attachment ${att.name} too large (8 MB max)`);
  let r;
  try {
    r = await fetch(att.url, { signal: AbortSignal.timeout(20000) });
  } catch (e) {
    throw new Error(`download of ${att.name} failed: ${e.name === 'TimeoutError' ? 'timed out after 20s' : (e.cause?.message || e.message)}`);
  }
  if (!r.ok) throw new Error(`download of ${att.name} failed (${r.status})`);
  return Buffer.from(await r.arrayBuffer());
}
async function profileCommand(ix, sub) {
  const guildId = ix.guildId ?? 'dm';
  if (sub === 'share') {
    await ix.deferReply({ ephemeral: true });
    const file = ix.options.getAttachment('file');
    const pic = ix.options.getAttachment('picture');
    console.log(`profile share: file=${file?.name} (${file?.size}b) picture=${pic?.name ?? 'none'} scope=${ix.options.getString('scope') ?? 'private'}`);
    const record = await profiles.save(guildId, ix.user.id, {
      profileBuf: await download(file), profileName: file.name,
      pictureBuf: pic ? await download(pic) : null, pictureName: pic?.name ?? '',
      scope: ix.options.getString('scope') ?? 'private',
      skins: ix.options.getString('skins') ?? '',
    });
    const stored = await profiles.load(guildId, ix.user.id);
    const shareDesc = `Stored — scope: **${record.scope}**. ` +
      (record.scope === 'private' ? 'Only you can fetch it: /profile get on your phone, save the file, import it in the app (Scan / Import).'
        : 'Server members can fetch it with /profile get. Revoke anytime: /profile scope private, or /profile delete.');
    const shareEmbed = profileEmbed(stored || record, shareDesc);
    await ix.editReply({ content: '', embeds: shareEmbed.embeds,
      files: shareEmbed.avatarFile ? [shareEmbed.avatarFile] : [] });
  } else if (sub === 'get') {
    const target = ix.options.getUser('user') ?? ix.user;
    const record = await profiles.load(guildId, target.id);
    if (!record) {
      try {
        const got = await mailbox({ action: 'fetch-discord', discordUserId: target.id, claimerDiscordUserId: ix.user.id });
        const buf = Buffer.from(got.profileJson, 'utf8');
        return ix.reply({ content: `**${got.name}** [${(got.skins || [got.skin]).join(', ')}] — shared via Sentinel from the app. Save the file, then in the app: + → Scan / Import.`,
          files: [new AttachmentBuilder(buf, { name: 'profile.capadesio' })], ephemeral: true });
      } catch { /* fall through to the plain message */ }
      return ix.reply({ content: target.id === ix.user.id ? 'No profile stored yet — Share via Sentinel in the app, or /profile share here.' : 'That member has not shared a profile here.', ephemeral: true });
    }
    if (!canFetch(record, ix.user.id)) return ix.reply({ content: 'That profile is private — only its owner can fetch it.', ephemeral: true });
    if (target.id !== ix.user.id)
      await profiles.recordClaim(guildId, target.id, { userId: ix.user.id, via: 'discord-get' });
    const files = [new AttachmentBuilder(record.profileBuf, { name: record.profileFile })];
    if (record.pictureBuf) files.push(new AttachmentBuilder(record.pictureBuf, { name: record.pictureFile }));
    const getEmbed = profileEmbed(record,
      `Scope ${record.scope}. Save the profile file on this device, then in the app: + → Scan / Import → choose the file.` +
      (record.photoCount ? ' Photos ride inside the file and attach on import.' : record.pictureBuf ? ' Picture attached too — set it in profile details after import.' : ''));
    if (getEmbed.avatarFile) files.push(getEmbed.avatarFile);
    await ix.reply({ content: '', embeds: getEmbed.embeds, files, ephemeral: true });
  } else if (sub === 'scope') {
    const meta = await profiles.setScope(guildId, ix.user.id, ix.options.getString('scope'));
    await ix.reply({ content: `Scope now **${meta.scope}** for **${meta.name}**.`, ephemeral: true });
  } else if (sub === 'list') {
    const shared = await profiles.listServerShared(guildId);
    await ix.reply({ content: shared.length
      ? shared.map(p => `• <@${p.ownerId}> — **${p.name}** [${(p.skins || [p.skin]).join(', ')}] (${p.ratingCount} ratings${p.hasPicture ? ', picture' : ''})`).join('\n')
      : 'No profiles shared with this server yet. Yours: /profile share scope:server', ephemeral: true });
  } else if (sub === 'key') {
    const signing = ix.options.getString('signing-key');
    const recipient = ix.options.getString('recipient-key');
    if (!signing && !recipient) throw new Error('give signing-key and/or recipient-key — copy them from Edit profile in the app');
    await offers.setKeys(guildId, ix.user.id, {
      signingPub: signing ? parseKeyCode(signing) : null,
      recipientPub: recipient ? parseKeyCode(recipient) : null,
    });
    await ix.reply({ content: 'Device keys registered. ' +
      (signing ? 'Your signed QR profile offers can now be claimed here. ' : '') +
      (recipient ? 'Profiles offered to you will be sealed to your recipient key.' : ''), ephemeral: true });
  } else if (sub === 'claim') {
    await ix.deferReply({ ephemeral: true });
    const offer = parseOfferToken(ix.options.getString('code'));
    const record = await profiles.findByProfileId(guildId, offer.profileId, offer.skin);
    if (!record) {
      // App-shared profile: Sentinel's mailbox holds it and seals the claim.
      const supplied0 = ix.options.getString('key');
      const recipientPub0 = offer.recipientPub || (supplied0 ? parseKeyCode(supplied0) : null);
      if (!recipientPub0) throw new Error('add key:<your recipient key code from Edit profile> so it seals to you');
      const got = await mailbox({ action: 'claim', code: ix.options.getString('code'), recipientPub: recipientPub0, discordUserId: ix.user.id });
      return ix.editReply({ content: `**${got.name}** (${got.skin}) — sealed to your key; only your device can open it. Save the file, then in the app: + → Scan / Import → choose it.`,
        files: [new AttachmentBuilder(Buffer.from(JSON.stringify(got.sealed), 'utf8'), { name: 'sealed-profile.capadesio' })] });
    }
    if (offer.ownerDiscordId && String(offer.ownerDiscordId) !== String(record.ownerId)) {
      throw new Error('that offer does not match the stored profile owner — nothing shared');
    }
    const ownerKeys = await offers.keysFor(guildId, record.ownerId);
    if (!ownerKeys?.signingPub || pubFingerprint(ownerKeys.signingPub) !== pubFingerprint(offer.ownerPub)) {
      throw new Error('the profile owner has not registered this signing key with Sentinel (/profile key) — nothing shared');
    }
    let recipientPub = offer.recipientPub || null;
    const supplied = ix.options.getString('key');
    if (recipientPub && supplied && pubFingerprint(parseKeyCode(supplied)) !== pubFingerprint(recipientPub)) {
      throw new Error('this offer is sealed to a named recipient key — only that person can claim it');
    }
    if (!recipientPub) {
      if (!supplied) throw new Error('bearer offer: add key:<your recipient key code from Edit profile> so it seals to you');
      recipientPub = parseKeyCode(supplied);
    }
    if (!offer.reusable) await offers.claimNonce(guildId, offer.nonce, offer.exp);
    await profiles.recordClaim(guildId, record.ownerId,
      { userId: ix.user.id, via: 'qr-claim', label: offer.label || '' });
    const sealed = sealProfile(record.profileBuf, recipientPub, { skin: offer.skin, name: record.name });
    const claimEmbed = profileEmbed(record,
      `${offer.skin} — sealed to your recipient key; only your device can open it. Save the file, then in the app: + → Scan / Import → choose it.`);
    await ix.editReply({ content: '', embeds: claimEmbed.embeds,
      files: [new AttachmentBuilder(sealed, { name: 'sealed-profile.capadesio' }),
        ...(claimEmbed.avatarFile ? [claimEmbed.avatarFile] : [])] });
  } else if (sub === 'offer') {
    await ix.deferReply({ ephemeral: true });
    const target = ix.options.getUser('user');
    const record = await profiles.load(guildId, ix.user.id);
    if (!record) throw new Error('no profile stored yet — /profile share first');
    const skins = record.skins || [record.skin];
    const skin = (ix.options.getString('skin') || skins[0]).toLowerCase();
    if (/^sex/i.test(skin)) throw new Error('vanilla-law: Sex-map profiles are never offered on Discord');
    if (!skins.some(sk => sk === skin || sk.startsWith(skin))) throw new Error(`your stored profile has no ${skin} map (it has: ${skins.join(', ')})`);
    const targetKeys = await offers.keysFor(guildId, target.id);
    if (!targetKeys?.recipientPub) throw new Error('that member has not registered a recipient key yet — they copy it from Edit profile and run /profile key');
    const sealed = sealProfile(record.profileBuf, targetKeys.recipientPub, { skin, name: record.name });
    const offerEmbed = profileEmbed(record,
      `${skin} was offered to you in capades.io, sealed to your recipient key. Save the file, then in the app: + → Scan / Import → choose it.`);
    await target.send({ content: '', embeds: offerEmbed.embeds,
      files: [new AttachmentBuilder(sealed, { name: 'sealed-profile.capadesio' }),
        ...(offerEmbed.avatarFile ? [offerEmbed.avatarFile] : [])] })
      .catch(() => { throw new Error('could not DM that member — they may have DMs closed'); });
    await profiles.recordClaim(guildId, ix.user.id, { userId: target.id, via: 'offer', label: skin });
    await ix.editReply(`Offered **${record.name}** (${skin}) to <@${target.id}>, sealed to their key.`);
  } else if (sub === 'keys') {
    await ix.deferReply({ ephemeral: true });
    const got = await mailbox({ action: 'key-index', discordUserId: ix.user.id });
    const lines = (got.keys || []).map(k =>
      `• **${k.label || k.keyId}** — ${k.mode}${k.reusable ? ', reusable' : ', one claim'} · ${k.skin}` +
      ` · ${k.revoked ? 'REVOKED' : k.exp && k.exp < Date.now() ? 'expired' : 'active'}` +
      ` · ${k.claims} claim${k.claims === 1 ? '' : 's'}` +
      (k.mode === 'temporary' && k.exp ? ` · expires ${new Date(k.exp).toLocaleString()}` : ''));
    await ix.editReply(lines.length
      ? `QR keys Sentinel tracks for you:\n${lines.join('\n')}\nMint, revoke, and un-revoke them in the app: Edit profile → Share via Sentinel → QR keys.`
      : 'No QR keys tracked for you yet — mint them in the app: Edit profile → Share via Sentinel → QR keys. (Bind your Discord user ID there so Sentinel can list yours.)');
  } else if (sub === 'claims') {
    await ix.deferReply({ ephemeral: true });
    const record = await profiles.load(guildId, ix.user.id);
    const local = (record?.claims || []).map(c =>
      `• ${new Date(c.at).toLocaleString()} — <@${c.userId}> via ${c.via}${c.label ? ` (${c.label})` : ''}`);
    let remote = [];
    try {
      const got = await mailbox({ action: 'claims-discord', discordUserId: ix.user.id });
      remote = (got.claims || []).map(c =>
        `• ${new Date(c.at).toLocaleString()} — ${c.discordUserId ? `<@${c.discordUserId}>` : c.recipientFp ? `device ${c.recipientFp}` : 'a device'} via ${c.via}${c.label ? ` (${c.label})` : ''} · ${c.skin}`);
    } catch { /* mailbox claims are additive */ }
    const lines = [...remote, ...local.reverse()];
    await ix.editReply(lines.length
      ? `Who got copies of your shared profile:\n${lines.slice(0, 50).join('\n')}`
      : 'Nobody has loaded a copy yet.');
  } else if (sub === 'revoke') {
    const gone = await profiles.remove(guildId, ix.user.id);
    await ix.reply({ content: gone
      ? 'Revoked — Sentinel deleted its stored copy and will serve no more. Copies already loaded cannot be clawed back; a view-until window governs those. App-shared copies: revoke in Edit profile → Share via Sentinel.'
      : 'Nothing stored to revoke. App-shared copies: revoke in Edit profile → Share via Sentinel.', ephemeral: true });
  } else if (sub === 'unrevoke') {
    const record = await profiles.load(guildId, ix.user.id).catch(() => null);
    if (record && record.scope !== 'server') {
      const meta = await profiles.setScope(guildId, ix.user.id, 'server');
      await ix.reply({ content: `Un-revoked — **${meta.name}** is shared with the server again.`, ephemeral: true });
    } else if (record) {
      await ix.reply({ content: 'Your stored profile is already shared with the server — nothing to un-revoke.', ephemeral: true });
    } else {
      await ix.reply({ content: 'No stored copy to un-revoke: revoking deleted it. Re-share with /profile share, or restore an app share in Edit profile → Share via Sentinel → Restore share (un-revoke). QR keys un-revoke there too, one by one.', ephemeral: true });
    }
  } else if (sub === 'delete') {
    const gone = await profiles.remove(guildId, ix.user.id);
    await ix.reply({ content: gone ? 'Stored profile and picture deleted.' : 'Nothing stored to delete.', ephemeral: true });
  }
}

setInterval(() => sweepExpiredPrivateRooms().catch(e => console.error('private sweep', e.message)), 3600e3).unref?.();
client.once('ready', async () => {
  console.log(`townhall bot ready as ${client.user.tag}; recording gate ${gate.state}; floor ${floor.holder ?? 'open'}; speech_build:${BACKUP_SPEECH_VERSION}`);
  for (const guild of client.guilds.cache.values()) {
    await guild.commands.set(commands).then(
      () => console.log(`slash commands registered in ${guild.name}: ${commands.map(c => '/' + c.name).join(' ')}`),
      e => console.error(`command registration failed in ${guild.name}:`, e.message));
  }
  startDiscordBackup();
});
// Docker stop / Ctrl-C: stop claiming, leave voice, exit cleanly.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    console.log(`${signal}: stopping discord backup + bot`);
    await backupPoller?.stop().catch(() => {});
    for (const guild of client.guilds.cache.values())
      getVoiceConnection(guild.id)?.destroy();
    client.destroy();
    process.exit(0);
  });
}
client.login(token).catch(e => {
  // Disallowed intents = Message Content Intent not yet
  // enabled in the Developer Portal (chat sync). Name the
  // exact fix instead of dying with a bare gateway error;
  // CAPADES_DISCORD_CHAT_SYNC=0 runs voice-only meanwhile.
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
