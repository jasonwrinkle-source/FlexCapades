// Discord /townhall slash command handlers, consent-gated recording
// capture, QR invite pair generation, and private voice rooms.
import { createWriteStream, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { anonymizeSignal, assignSubgroups, advanceTopic } from './core.js';
import {
  TIERS, PRIVATE_CATEGORY, MAX_PRIVATE_ROOMS_PER_HOST,
  privateOverwrites, slugRoomName,
} from './tiers.js';
import {
  RecordingSession, recordingDirName, twoQrLinks,
  inviteOptions, validateRoomUrl,
} from './remainder.js';

export function createTownhallCommands({
  client,
  voiceApi,
  prism,
  mcp,
  tiers,
  signals,
  recordingRoot,
  AttachmentBuilder,
  listenOptOuts,
  speak,
  profileCommand,
  env = process.env,
  error = (...a) => console.error(...a),
}) {
  const { joinVoiceChannel } = voiceApi;
  let recording = null; // { session, conn, dir, streams: Map, statusMsg }

  function stopTrack(userId) {
    const t = recording?.streams.get(userId);
    if (!t) return;
    recording.streams.delete(userId);
    t.opus.destroy(); t.ogg.end(); t.out.end();
  }

  async function recordCommand(ix) {
    const action = ix.options.getString('action');
    if (action === 'status') {
      return ix.reply({ content: recording ? recording.session.statusLine() : 'Not recording.', ephemeral: true });
    }
    if (!ix.member.permissions.has('ManageGuild'))
      throw new Error('Guild managers (host) only — recording is a host action.');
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
      const conn = joinVoiceChannel({
        channelId: voice.id, guildId: ix.guild.id,
        adapterCreator: voice.guild.voiceAdapterCreator, selfDeaf: false,
        selfMute: false, debug: true,
      });
      recording.conn = conn;
      conn.receiver.speaking.on('start', userId => {
        if (!session.mayCapture(userId) || recording.streams.has(userId)) return;
        const opus = conn.receiver.subscribe(userId, { end: { behavior: 0 } });
        const ogg = new prism.opus.OggLogicalBitstream({
          opusHead: new prism.opus.OpusHead({ channelCount: 2, sampleRate: 48000 }),
          pageSizeControl: { maxPackets: 10 },
        });
        const out = createWriteStream(join(recording.dir, session.trackFile(userId)));
        opus.on('data', chunk => { if (!session.noteChunk(userId, chunk.length)) stopTrack(userId); });
        opus.pipe(ogg).pipe(out);
        recording.streams.set(userId, { opus, ogg, out });
      });
      const msg = await ix.channel.send(`🔴 ${line} ${session.statusLine()}`);
      recording.statusMsg = msg;
      await msg.pin().catch(() => {});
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

  async function qrCommand(ix) {
    if (!ix.member.permissions.has('ManageGuild'))
      throw new Error('Guild managers (host) only — this mints a Discord invite.');
    const roomUrl = ix.options.getString('room-url') || env.CAPADES_ROOM_URL;
    if (!roomUrl) throw new Error('give room-url: (the Capades room join link) or set CAPADES_ROOM_URL on the bot');
    validateRoomUrl(roomUrl);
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
    return ix.reply({
      content: lines.join('\n\n') +
        `\n\nDiscord invite lands in <#${target.id}>, expires in 4h or 100 uses — re-run /townhall qr for a fresh pair.`,
      files, ephemeral: true,
    });
  }

  async function privateCategory(guild) {
    let cat = guild.channels.cache.find(c => c.type === 4 && c.name === PRIVATE_CATEGORY);
    if (!cat) cat = await guild.channels.create({ name: PRIVATE_CATEGORY, type: 4, position: 999 });
    return cat;
  }

  async function ensurePrivateRoom(ix) {
    if (!tiers.hasPrivateVoice(ix.guild.id, ix.user.id))
      throw new Error('Private voice is $5 for 30 days (or included in Church $25/month) — buy on Patreon, then a guild manager records it with /townhall grant. Members never pay.');
    const existing = tiers.roomForHost(ix.guild.id, ix.user.id);
    if (existing) {
      const ch = ix.guild.channels.cache.get(existing.channelId);
      if (ch) return { ch, reused: true };
      tiers.dropRoom(existing.channelId);
    }
    if (tiers.roomsForHost(ix.guild.id, ix.user.id).length >= MAX_PRIVATE_ROOMS_PER_HOST)
      throw new Error(`Private-room cap (${MAX_PRIVATE_ROOMS_PER_HOST} per host) reached.`);
    const cat = await privateCategory(ix.guild);
    const members = ix.member.voice.channel
      ? [...ix.member.voice.channel.members.values()].filter(m => !m.user.bot).map(m => m.id)
      : [ix.user.id];
    const ch = await ix.guild.channels.create({
      name: slugRoomName(ix.options.getString('name'), ix.user.id),
      type: 2, parent: cat.id,
      permissionOverwrites: privateOverwrites(ix.guild.id, members, client.user.id),
    });
    tiers.registerRoom({ guildId: ix.guild.id, hostId: ix.user.id, channelId: ch.id, createdAt: Date.now() });
    return { ch, reused: false };
  }

  async function sweepExpiredPrivateRooms() {
    for (const room of tiers.expiredRooms()) {
      const guild = client.guilds.cache.get(room.guildId);
      const ch = guild?.channels.cache.get(room.channelId);
      if (ch) {
        await ch.send('Private-voice window ended — closing this room. Renew on Patreon to reopen.').catch(() => {});
        await ch.delete('private-voice entitlement expired').catch(() => {});
      }
      tiers.dropRoom(room.channelId);
    }
  }

  function registerRecordingVoiceStateListener() {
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
  }

  function registerInteractionListener() {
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
          const groups = assignSubgroups(members, {
            size: ix.options.getInteger('size') ?? 8,
            primary: ix.options.getString('primary') ?? 'viewpoint',
          });
          const wholePrivate = tiers.data.rooms.some(r => r.channelId === whole.id);
          for (const [i, ids] of groups.entries()) {
            const ch = await ix.guild.channels.create({
              name: `breakout-${i + 1}`, type: 2,
              ...(wholePrivate ? {
                parent: whole.parentId,
                permissionOverwrites: privateOverwrites(ix.guild.id, ids, client.user.id),
              } : {}),
            });
            for (const id of ids) await ix.guild.members.cache.get(id)?.voice.setChannel(ch);
          }
          await mcp.callTool('record_note', { kind: 'split', groups: groups.map(g => g.length) }).catch(() => {});
          await ix.reply({ content: `Split into ${groups.length} subgroups.`, ephemeral: true });
        } else if (sub === 'reconvene') {
          const wholeId = env.WHOLE_ROOM_CHANNEL_ID || tiers.roomForHost(ix.guild.id, ix.user.id)?.channelId || ix.member.voice.channel?.id;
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
          if (!ix.member.permissions.has('ManageGuild'))
            throw new Error('Guild managers only — this records a verified Patreon purchase.');
          const user = ix.options.getUser('user'), tier = ix.options.getString('tier');
          const e = tiers.grant({ guildId: ix.guild.id, userId: user.id, tier });
          await ix.reply({ content: `${TIERS[tier].name} recorded for <@${user.id}> until ${new Date(e.expiresAt).toISOString().slice(0, 10)}.`, ephemeral: true });
        } else if (sub === 'vote') {
          const sig = anonymizeSignal({
            kind: 'vote', vote: ix.options.getString('choice'),
            userId: ix.user.id, veiled: ix.member.roles.cache.some(r => /veil/i.test(r.name)),
          });
          signals.push(sig);
          await mcp.callTool('record_signal', sig).catch(() => {});
          await ix.reply({ content: 'Counted.', ephemeral: true });
        }
      } catch (e) {
        error(`command /${ix.commandName} ${sub} failed:`, e);
        const msg = `Blocked: ${e.message}`;
        if (ix.deferred || ix.replied) await ix.editReply(msg).catch(err => error('editReply failed:', err.message));
        else await ix.reply({ content: msg, ephemeral: true }).catch(err => error('reply failed:', err.message));
      }
    });
  }

  return {
    getRecording: () => recording,
    stopTrack,
    recordCommand,
    qrCommand,
    privateCategory,
    ensurePrivateRoom,
    sweepExpiredPrivateRooms,
    registerRecordingVoiceStateListener,
    registerInteractionListener,
  };
}
