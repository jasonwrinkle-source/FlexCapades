// Discord voice connection, audibility, interrupt/epoch state,
// speech playback, and unheard-line replay runtime.
import { writeFileSync, readFileSync } from 'node:fs';
import { SpeechQueue } from './remainder.js';
import { isStageChannel } from './voice-channel.js';
import {
  countListeners, botAudibilityBlockers, playAndWait, PlaybackError,
  UnheardLineQueue, RecentSpeechDedupe, padWavSilence,
  redactVoiceDebug, wavDurationMs,
} from './speech-playback.js';

export function createVoiceRuntime({
  client,
  voiceApi,
  tts,
  ttsChildren = new Map(),
  getBackupChannel = () => null,
  getRecording = () => null,
  attachHearing = () => false,
  env = process.env,
  log = (...a) => console.log(...a),
  error = (...a) => console.error(...a),
}) {
  const {
    joinVoiceChannel, createAudioPlayer, createAudioResource,
    AudioPlayerStatus, VoiceConnectionStatus, entersState,
    getVoiceConnection,
  } = voiceApi;

  const speechQueue = new SpeechQueue();
  // 90s window: a slow generation + playback outlived the
  // 25s window, so the final reply / speaker echo landed
  // after dedupe forgot the streamed sentences.
  const recentSpeech = new RecentSpeechDedupe({ windowMs: 90000 });
  // Voice joins/destroys serialize per guild so claim-join and
  // speak-join never race and abort entersState(Ready).
  const voiceJoinQueue = new SpeechQueue();
  const unheardLines = new UnheardLineQueue();

  let speechEpoch = 0;
  let currentPlayer = null;
  let currentPlayerConn = null;
  let botSpeakingSince = 0;
  let botSpeakingUntil = 0;
  let lastVoiceStage = null;
  let undeafenInFlight = false;
  let replayingUnheard = false;
  let speakBackupLine = null;

  const epochWaiters = new Set();

  function getSpeechEpoch() { return speechEpoch; }

  function waitEpochChange(epoch) {
    if (epoch !== speechEpoch) return Promise.resolve();
    return new Promise(res => epochWaiters.add(res));
  }

  function interruptSpeech(reason) {
    speechEpoch += 1;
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
    if (killed) log('discord tts synth killed on interrupt',
      'children:' + killed);
    botSpeakingUntil = 0;
    botSpeakingSince = 0;
    log('discord speech interrupted', 'reason:' + reason,
      'was_playing:' + was, 'epoch:' + speechEpoch);
    return was;
  }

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
      requiredUserId: env.DISCORD_LISTENER_USER_ID || null,
    });
  }

  function watchConnection(conn, channel) {
    if (conn.__capadesWatched) return conn;
    conn.__capadesWatched = true;
    conn.on('stateChange', (oldState, newState) =>
      log('discord voice connection', channel.name,
        `${oldState.status}->${newState.status}`));
    conn.on('error', e =>
      error('discord voice connection error', channel.name, '-', e.message));
    conn.__capadesDecryptFailures = 0;
    conn.on('debug', msg => {
      const text = String(msg);
      if (!/close|4017|dave|decrypt|transition/i.test(text))
        return;
      if (/decrypt/i.test(text) &&
          /fail|error|unable|cannot|invalid/i.test(text)) {
        conn.__capadesDecryptFailures += 1;
        const n = conn.__capadesDecryptFailures;
        if (n !== 1 && n % 25 !== 0) return;
        log('discord_hearing_voice_debug', channel.name,
          `decrypt_failures:${n}`, '-',
          redactVoiceDebug(text).slice(0, 300));
        return;
      }
      log('discord_hearing_voice_debug', channel.name,
        '-', redactVoiceDebug(text).slice(0, 300));
    });
    return conn;
  }

  async function ensureVoiceConnectionLocked(channel, { forceNew = false } = {}) {
    const existing = getVoiceConnection(channel.guild.id);
    const recording = getRecording();
    if (existing && !forceNew &&
        existing.joinConfig?.selfDeaf &&
        existing.state.status !== VoiceConnectionStatus.Destroyed) {
      error('discord voice connection in', channel.name,
        'joined self-deaf — destroying and rejoining undeafened');
      existing.destroy();
    } else if (existing && !forceNew &&
        existing.joinConfig.channelId === channel.id &&
        existing.state.status !== VoiceConnectionStatus.Destroyed) {
      watchConnection(existing, channel);
      if (existing.state.status === VoiceConnectionStatus.Ready) {
        log('discord voice connection reused ready in', channel.name);
        return existing;
      }
      log('discord voice connection in', channel.name,
        'state:' + existing.state.status, '— waiting for ready');
      try {
        await entersState(existing, VoiceConnectionStatus.Ready, 15000);
        log('discord voice connection ready in', channel.name);
        return existing;
      } catch (e) {
        error('discord voice connection stuck in', channel.name,
          'state:' + existing.state.status,
          '— destroying and rejoining once:', e.message);
        existing.destroy();
      }
    } else if (existing && forceNew &&
        existing.state.status !== VoiceConnectionStatus.Destroyed &&
        !(recording && recording.session.channelId === channel.id)) {
      log('discord voice connection force-rejoin in', channel.name);
      existing.destroy();
    } else if (existing &&
        existing.joinConfig.channelId !== channel.id &&
        existing.state.status !== VoiceConnectionStatus.Destroyed &&
        !(recording && recording.session.channelId === existing.joinConfig.channelId)) {
      log('discord voice connection switching channel to', channel.name);
      existing.destroy();
    }
    const started = Date.now();
    log('discord voice joining', channel.name,
      isStageChannel(channel) ? '(stage)' : '(voice)');
    let lastJoinError = null;
    for (let joinAttempt = 1; joinAttempt <= 2; joinAttempt++) {
      const conn = watchConnection(joinVoiceChannel({
        channelId: channel.id, guildId: channel.guild.id,
        adapterCreator: channel.guild.voiceAdapterCreator,
        selfDeaf: false, selfMute: false, debug: true,
      }), channel);
      try {
        await entersState(conn, VoiceConnectionStatus.Ready, 15000);
        log('discord voice connection ready in', channel.name,
          `join_ms:${Date.now() - started}`,
          `join_attempt:${joinAttempt}`);
        return conn;
      } catch (e) {
        lastJoinError = e;
        error('discord voice join aborted/failed in',
          channel.name, `join_attempt:${joinAttempt}`,
          'state:' + conn.state.status, '-', e.message,
          joinAttempt < 2 ? '— destroying and rejoining once' : '');
        if (conn.state.status !== VoiceConnectionStatus.Destroyed)
          conn.destroy();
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

  async function ensureBotUndeafened(channel, reason) {
    const me = channel.guild.members.me;
    if (!me?.voice) return false;
    if (me.voice.serverDeaf)
      error('discord_hearing_server_deafened in',
        channel.name,
        '— a server admin must undeafen the bot there;',
        'hearing cannot work until then');
    if (!me.voice.selfDeaf) return true;
    if (undeafenInFlight) return false;
    undeafenInFlight = true;
    try {
      log('discord_hearing_self_deaf_clearing in',
        channel.name, 'reason:' + reason);
      await me.voice.setDeaf(false);
      for (let i = 0; i < 8 && me.voice?.selfDeaf; i++)
        await new Promise(r => setTimeout(r, 250));
      const cleared = !me.voice?.selfDeaf;
      log('discord_hearing_self_deaf_cleared in',
        channel.name, 'cleared:' + cleared,
        'bot_self_deaf:' + (me.voice?.selfDeaf ?? 'unknown'),
        'bot_server_deaf:' + (me.voice?.serverDeaf ?? 'unknown'));
      if (!cleared)
        error('discord_hearing_cannot_undeafen_bot in',
          channel.name,
          '— self-deaf still set after setDeaf(false);',
          'undeafen Steward.bot in Discord');
      return cleared;
    } catch (e) {
      error('discord_hearing_cannot_undeafen_bot in',
        channel.name, '-', e.message);
      return false;
    } finally {
      undeafenInFlight = false;
    }
  }

  async function assertBotAudible(channel) {
    const me = channel.guild.members.me;
    for (let i = 0; i < 8 && me && me.voice?.channelId !== channel.id; i++)
      await new Promise(r => setTimeout(r, 250));
    if (isStageChannel(channel) && me?.voice?.suppress) {
      try {
        await me.voice.setSuppressed(false);
        log('discord stage: bot unsuppressed to speaker in', channel.name);
      } catch (e) {
        error('discord stage: cannot unsuppress bot in',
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
        error('discord voice: cannot unmute bot self-mute in',
          channel.name, '-', e.message));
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
      expectedChannelId: channel.id,
    });
    log('discord speak audibility', channel.name,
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

  async function speakUnlocked(voiceChannel, text, opts = {}) {
    const chars = String(text).length;
    const ttsCmd = tts.resolveTtsCmd(opts);
    const epoch = opts.epoch ?? speechEpoch;
    const plan = opts.plan || await tts.synthChunk(
      text, opts.voice, epoch, voiceChannel.name);
    if (epoch !== speechEpoch)
      throw new PlaybackError('interrupted',
        'speech interrupted before play in ' + voiceChannel.name,
        { nonRetryable: true });
    if (!plan.spoken) {
      error('discord speak NOT spoken in', voiceChannel.name,
        `chars:${chars}`, 'fallback:' + plan.fallback,
        'reason:' + plan.reason);
      return plan;
    }
    log('discord tts ready', voiceChannel.name,
      `chars:${chars}`, `file:${plan.file}`,
      `bytes:${plan.bytes ?? 'unknown'}`,
      `duration_ms:${plan.durationMs ?? 'unknown'}`,
      `peak:${plan.maxAmplitude ?? 'unknown'}`,
      'tts_source:' + (plan.source || ttsCmd.source));
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (epoch !== speechEpoch)
        throw new PlaybackError('interrupted',
          'speech interrupted before play in ' + voiceChannel.name,
          { nonRetryable: true });
      let conn = null;
      try {
        conn = await ensureVoiceConnection(voiceChannel,
          { forceNew: attempt > 1 });
        if (getBackupChannel()?.id === voiceChannel.id)
          attachHearing(conn, voiceChannel);
        await assertBotAudible(voiceChannel);
        const snap = listenerSnapshot(voiceChannel);
        log('discord speak listeners', voiceChannel.name,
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
        log('discord speaking in', voiceChannel.name,
          isStageChannel(voiceChannel) ? '(stage)' : '(voice)',
          `chars:${chars}`, `attempt:${attempt}`,
          'voice:' + (opts.voice || 'facilitator') +
          ':' + tts.kokoroVoiceFor(opts.voice));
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
        let playFile = plan.file;
        let expectedMs = plan.durationMs ?? null;
        try {
          const raw = readFileSync(plan.file);
          const padded = padWavSilence(raw);
          if (padded) {
            playFile = plan.file.replace(/\.wav$/i, '') + '-padded.wav';
            writeFileSync(playFile, padded);
            expectedMs = wavDurationMs(padded) ?? expectedMs;
          } else expectedMs = wavDurationMs(raw) ?? expectedMs;
        } catch { playFile = plan.file; }
        if (expectedMs && chars >= 40 && expectedMs < chars * 35)
          throw new PlaybackError('synth_truncated',
            `synth audio ${expectedMs}ms is too short for ` +
            `${chars} chars in ${voiceChannel.name} — ` +
            'synthesis truncated the line; not played',
            { nonRetryable: true });
        if (epoch !== speechEpoch)
          throw new PlaybackError('interrupted',
            'speech interrupted before play in ' + voiceChannel.name,
            { nonRetryable: true });
        if (!botSpeakingSince || Date.now() - botSpeakingUntil > 2000)
          botSpeakingSince = Date.now();
        botSpeakingUntil = Date.now() + 3600000;
        currentPlayer = player;
        let played;
        try {
          played = await playAndWait({
            player,
            resource: createAudioResource(playFile),
            chars,
            drainMs: 250,
            expectedMs,
            playingStatus: AudioPlayerStatus.Playing,
            idleStatus: AudioPlayerStatus.Idle,
            isInterrupted: () => epoch !== speechEpoch,
            log,
            label: voiceChannel.name,
          });
        } finally {
          if (currentPlayer === player) {
            if (epoch !== speechEpoch) {
              currentPlayer = null; currentPlayerConn = null;
            }
            botSpeakingUntil = epoch !== speechEpoch ? 0 : Date.now() + 600;
          }
        }
        log('discord spoke in', voiceChannel.name,
          `chars:${chars}`, `playing_ms:${played.playingMs}`,
          `total_ms:${played.totalMs}`,
          `resource_playback_ms:${played.playbackDuration ?? 'unknown'}`,
          `expected_ms:${played.expectedMs ?? 'unknown'}`,
          `cut_off_ms:${played.cutOffMs ?? 'unknown'}`,
          `listeners:${snap.listeners}`);
        return {
          ...plan, playingMs: played.playingMs,
          totalMs: played.totalMs, listeners: snap.listeners, attempt,
        };
      } catch (e) {
        lastError = e;
        error('discord speak attempt failed in',
          voiceChannel.name, `attempt:${attempt}`,
          'code:' + (e.code || 'error'), '-', e.message);
        if (e.nonRetryable || attempt === 2) throw e;
        log('discord speak retrying once on a fresh connection in',
          voiceChannel.name);
      } finally {
        const recording = getRecording();
        if (conn && !opts.keepConnection &&
            (!recording || recording.session.channelId !== voiceChannel.id))
          conn.destroy();
      }
    }
    throw lastError;
  }

  async function speak(voiceChannel, text, opts = {}) {
    if (!voiceChannel)
      throw new Error('join a voice channel first (or pass channel: for a subgroup)');
    log('discord speak queued', voiceChannel.name,
      `chars:${String(text).length}`,
      `queue_depth:${speechQueue.depth(voiceChannel.id) + 1}`);
    return speechQueue.enqueue(voiceChannel.id,
      () => speakUnlocked(voiceChannel, text, opts));
  }

  function backupListenerWaitMs() {
    const n = Number(env.CAPADES_BACKUP_LISTENER_WAIT_MS);
    return Number.isFinite(n) && env.CAPADES_BACKUP_LISTENER_WAIT_MS !== undefined
      ? Math.min(60000, Math.max(0, Math.floor(n))) : 8000;
  }

  async function replayUnheardLines(reason) {
    if (!speakBackupLine || replayingUnheard || !unheardLines.size)
      return;
    replayingUnheard = true;
    try {
      const { entries, expired } = unheardLines.takeAll();
      log('discord_backup_replaying_unheard',
        'reason:' + reason, `lines:${entries.length}`,
        `expired:${expired}`,
        `chars:${entries.reduce((n, e) => n + e.text.length, 0)}`);
      for (const entry of entries)
        await speakBackupLine(entry.text, {
          replay: true, attempts: entry.attempts + 1, listenerWaitMs: 0,
        });
    } catch (e) {
      error('discord_backup_replay_failed:', e.message);
    } finally {
      replayingUnheard = false;
    }
  }

  function registerVoiceStateListener() {
    client.on('voiceStateUpdate', (oldState, newState) => {
      const backupChannel = getBackupChannel();
      if (backupChannel && newState.id === client.user?.id &&
          newState.channelId === backupChannel.id &&
          (newState.selfDeaf || newState.serverDeaf))
        ensureBotUndeafened(backupChannel, 'voice_state').catch(() => {});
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
      if (botUnmuted) return void replayUnheardLines('bot_unmuted');
      if (isBot && joined && listenerSnapshot(backupChannel).heard)
        return void setTimeout(
          () => replayUnheardLines('bot_rejoined'), 750).unref?.();
      if (!isBot && (joined || undeafened) &&
          !newState.selfDeaf && !newState.serverDeaf) {
        log('discord_backup_listener_joined', backupChannel.name,
          `stashed_lines:${unheardLines.size}`);
        setTimeout(() => replayUnheardLines(
          joined ? 'listener_joined' : 'listener_undeafened'), 750)
          .unref?.();
      }
    });
  }

  return {
    speechQueue,
    recentSpeech,
    unheardLines,
    ttsChildren,
    getSpeechEpoch,
    waitEpochChange,
    interruptSpeech,
    getBotSpeakingState: () => ({
      playing: botSpeakingUntil > Date.now(),
      since: botSpeakingSince,
      until: botSpeakingUntil,
    }),
    setLastVoiceStage: st => { lastVoiceStage = st; },
    consumeLastVoiceStage: () => {
      const st = lastVoiceStage;
      if (st && Date.now() - st.routedAt < 60000) {
        lastVoiceStage = null;
        return st;
      }
      return null;
    },
    listenerSnapshot,
    watchConnection,
    ensureVoiceConnection,
    destroyVoiceConnectionQueued,
    ensureBotUndeafened,
    assertBotAudible,
    speakUnlocked,
    speak,
    backupListenerWaitMs,
    replayUnheardLines,
    setSpeakBackupLine: fn => { speakBackupLine = fn; },
    getSpeakBackupLine: () => speakBackupLine,
    registerVoiceStateListener,
  };
}
