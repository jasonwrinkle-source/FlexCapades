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
const { Client, GatewayIntentBits, SlashCommandBuilder, AttachmentBuilder, EmbedBuilder } = await import('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } = await import('@discordjs/voice');
import { execFile } from 'node:child_process';
import { McpClient } from './mcp.js';
import { assertVanillaRoom, anonymizeSignal, assignSubgroups, advanceTopic, RecordingGate, Floor } from './core.js';
import { ProfileStore, canFetch, extractAvatar } from './profile.js';
import { OfferStore, parseOfferToken, parseKeyCode, sealProfile, pubFingerprint } from './offer.js';
import { TIERS, PRIVATE_CATEGORY, MAX_PRIVATE_ROOMS_PER_HOST, TierStore, privateOverwrites, slugRoomName } from './tiers.js';
import { RecordingSession, recordingDirName, twoQrLinks, inviteOptions,
  validateRoomUrl, planSpeech, SpeechQueue } from './remainder.js';
import { createWriteStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages],
});
client.on('error', e => console.error('client error:', e.message));
client.on('shardError', e => console.error('shard error:', e.message));

const speechQueue = new SpeechQueue();
function runTtsCmd(cmd, text) {
  const [program, ...args] = cmd.trim().split(/\s+/);
  return new Promise((res, rej) => {
    const child = execFile(program, args,
      (e, out) => e ? rej(new Error(e.message)) : res(out));
    child.stdin.end(text);
  });
}
async function speak(voiceChannel, text) {
  if (!voiceChannel) throw new Error('join a voice channel first (or pass channel: for a subgroup)');
  return speechQueue.enqueue(voiceChannel.id, async () => {
    const plan = await planSpeech({ text, ttsCmd: process.env.CAPADES_TTS_CMD,
      run: runTtsCmd, exists: existsSync,
      timeoutMs: Number(process.env.CAPADES_TTS_TIMEOUT_MS) || 30000 });
    if (!plan.spoken) return plan;
    const conn = joinVoiceChannel({ channelId: voiceChannel.id, guildId: voiceChannel.guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator, selfDeaf: false });
    try {
      const player = createAudioPlayer();
      conn.subscribe(player);
      player.play(createAudioResource(plan.file));
      await new Promise((res, rej) => {
        player.once(AudioPlayerStatus.Idle, res);
        player.once('error', rej);
      });
    } finally {
      if (!recording || recording.session.channelId !== voiceChannel.id) conn.destroy();
    }
    return plan;
  });
}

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
    let prism;
    try { prism = await import('prism-media'); }
    catch { throw new Error('prism-media not installed — run npm install in discord-bot/ (recording capture dependency)'); }
    const line = session.start();
    recording.dir = join(recordingRoot, ix.guild.id, recordingDirName(session));
    mkdirSync(recording.dir, { recursive: true });
    const conn = joinVoiceChannel({ channelId: voice.id, guildId: ix.guild.id,
      adapterCreator: voice.guild.voiceAdapterCreator, selfDeaf: false });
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
  console.log(`townhall bot ready as ${client.user.tag}; recording gate ${gate.state}; floor ${floor.holder ?? 'open'}`);
  for (const guild of client.guilds.cache.values()) {
    await guild.commands.set(commands).then(
      () => console.log(`slash commands registered in ${guild.name}: ${commands.map(c => '/' + c.name).join(' ')}`),
      e => console.error(`command registration failed in ${guild.name}:`, e.message));
  }
});
client.login(token);
