// Discord backup facilitator runtime: channel resolution/verification,
// claim-join flow, pipelined backup TTS playback, StewardDoorbellWaker,
// DiscordBackupPoller wiring, and connection self-heal watchdog.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { assertVanillaRoom } from './core.js';
import { hearingEnabled } from './hearing.js';
import { DiscordBackupPoller, resolveBackupConfig, chunkForSpeech } from './backup-poller.js';
import { StewardDoorbellWaker, resolveDoorbellConfig } from './doorbell-waker.js';
import { isSpeakableChannel, isStageChannel, findSpeakableChannel } from './voice-channel.js';
import { createStewardSessionHandler } from './steward-session.js';
import { BACKUP_SPEECH_VERSION, waitForListener, mergeTinyChunks } from './speech-playback.js';

export function createBackupRuntime({
  client,
  voiceApi,
  PermissionFlagsBits,
  tts,
  voiceRuntime,
  hearingRuntime,
  chatSyncRuntime,
  getRecording = () => null,
  env = process.env,
  log = (...a) => console.log(...a),
  error = (...a) => console.error(...a),
}) {
  const { VoiceConnectionStatus, getVoiceConnection, generateDependencyReport } = voiceApi;

  let backupPoller = null;
  let backupChannel = null;
  let defaultBackupChannel = null;
  let lastNoListener = { channelId: null, at: 0 };
  const noticedChannels = new Set();
  let introSpoken = false;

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
    return {
      ok: true, channelId: String(channel.id),
      channel, nsfw: channel.nsfw === true,
    };
  }

  async function resolveBackupChannel(config, ctx = null) {
    if (ctx) {
      const res = await verifyDiscordChannelForCtx(config, ctx);
      if (!res.ok || !res.channel) {
        throw new Error(res.reason || 'discord_backup_channel_refused');
      }
      const channel = res.channel;
      if (backupChannel?.id !== channel.id) {
        log('discord backup channel:', channel.name,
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
      log('discord backup channel:', channel.name,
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
    const conn = await voiceRuntime.ensureVoiceConnection(channel);
    const hearingAttached = hearingRuntime.attachHearing(conn, channel);
    if (hearingEnabled(env) && !hearingAttached)
      error('discord_hearing_attach_failed', channel.name,
        'joined but hearing NOT attached; state relayed to app');
    hearingRuntime.startReceiverWatchdog();
    if (hearingEnabled(env) && !noticedChannels.has(channel.id)) {
      noticedChannels.add(channel.id);
      await channel.send('🎧 Steward is listening in this channel ' +
        'while the Capades room is live — speech is transcribed ' +
        'locally on the host PC (not recorded) so the facilitator ' +
        'can hear you. Opt out: /townhall listen-optout or say ' +
        '"opt out".').catch(e =>
        error('discord hearing notice failed:', e.message));
    }
    tts.prewarmKokoro('claim');
    const snap = voiceRuntime.listenerSnapshot(channel);
    log('discord backup joined', channel.name,
      isStageChannel(channel) ? '(stage)' : '(voice)',
      `listeners:${snap.listeners}`, `humans:${snap.humans}`,
      `deafened:${snap.deafenedHumans}`, `heard:${snap.heard}`);
    try {
      await voiceRuntime.assertBotAudible(channel);
    } catch (e) {
      error('discord_backup_joined_but_inaudible', channel.name, '-', e.message);
    }
    if (snap.heard && voiceRuntime.unheardLines.size)
      voiceRuntime.replayUnheardLines('claim_with_listener').catch(() => {});
    const speakBackupLine = voiceRuntime.getSpeakBackupLine();
    if (snap.heard && speakBackupLine && !introSpoken) {
      introSpoken = true;
      (async () => {
        let warm = false;
        if (hearingEnabled(env) && hearingAttached) {
          warm = await Promise.race([
            hearingRuntime.ensureWhisperServer().catch(() => false),
            new Promise(r => setTimeout(() => r(false), 15000).unref?.()),
          ]);
          if (!warm)
            warm = existsSync(hearingRuntime.whisperServerBin()) &&
              existsSync(hearingRuntime.whisperModel());
        }
        const kokoroWarm = await Promise.race([
          tts.prewarmKokoro('intro'),
          new Promise(r => setTimeout(() => r(false), 20000).unref?.()),
        ]);
        if (!kokoroWarm)
          log('discord kokoro not warm before intro; intro will use fallback voice');
        if (!warm) {
          log('discord_steward_intro_withheld',
            'reason:hearing_not_warm',
            'hearing_enabled:' + hearingEnabled(env),
            'attached:' + !!hearingAttached);
          introSpoken = false;
          return;
        }
        await speakBackupLine('Steward here — I can hear you.', { voice: 'steward' });
      })().catch(e => error('discord steward intro failed:', e.message));
    }
    return {
      channel: channel.name, joined: true,
      hearing: hearingEnabled(env) ? !!hearingAttached : false,
    };
  }

  async function startDiscordBackup() {
    let config;
    try { config = resolveBackupConfig(env); }
    catch (e) {
      error('discord backup disabled:', e.message);
      return;
    }
    if (!config.enabled) {
      log('discord backup off (CAPADES_WORKER_KEY unset); townhall commands only');
      return;
    }
    if (!config.channelConfigured) {
      error('discord backup NOT claiming: set ' +
        'DISCORD_VOICE_CHANNEL_ID, or DISCORD_GUILD_ID/' +
        'DISCORD_GUILD_NAME + DISCORD_VOICE_CHANNEL_NAME — refusing ' +
        'to claim assignments with nowhere configured to speak');
      return;
    }
    log(generateDependencyReport());
    try {
      const req = createRequire(import.meta.url);
      const ver = name => {
        try { return req(name + '/package.json').version; }
        catch { return 'unknown'; }
      };
      log('discord_voice_lib_versions',
        'voice:' + ver('@discordjs/voice'),
        'discord_js:' + ver('discord.js'),
        'davey:' + ver('@snazzah/davey'),
        'prism_media:' + ver('prism-media'));
    } catch { /* version log must never block claiming */ }
    try {
      const channel = await resolveBackupChannel(config);
      log('discord backup channel ready:', channel.name,
        isStageChannel(channel) ? '(stage)' : '(voice)',
        '- bot joins it on claim');
      await chatSyncRuntime.resolveChatSyncChannel(channel);
    } catch (e) {
      error('discord backup NOT claiming:', e.message);
      return;
    }
    const ttsAtStart = tts.resolveTtsCmd({ allowBundledTts: true });
    log('discord backup speech_build:' + BACKUP_SPEECH_VERSION,
      'tts_source:' + ttsAtStart.source,
      'tts_cmd_set:' + !!ttsAtStart.cmd,
      `listener_wait_ms:${voiceRuntime.backupListenerWaitMs()}`,
      'required_listener_configured:' + !!env.DISCORD_LISTENER_USER_ID,
      'facilitator_voice:' + tts.kokoroVoiceFor('facilitator') +
        '@' + tts.kokoroSpeedFor('facilitator'),
      'steward_voice:' + tts.kokoroVoiceFor('steward') +
        '@' + tts.kokoroSpeedFor('steward'),
      'channel:' + (await resolveBackupChannel(config)).name);

    const speakBackup = async (text, opts = {}) => {
      const epoch = voiceRuntime.getSpeechEpoch();
      const voice = opts.voice === 'steward' ? 'steward' : 'facilitator';
      const rawChunks = chunkForSpeech(text, 300);
      const allChunks = mergeTinyChunks(rawChunks);
      if (allChunks.length < rawChunks.length)
        log('discord_backup_chunks_merged',
          `raw_chunks:${rawChunks.length}`,
          `merged_chunks:${allChunks.length}`);
      const ded = opts.replay
        ? { kept: allChunks, dropped: [] }
        : voiceRuntime.recentSpeech.filterWithDropped(allChunks, voice);
      const chunks = ded.kept;
      for (const d of ded.dropped)
        log('discord_backup_speak_dropped',
          'reason:duplicate_sentence_recent',
          `chars:${d.length}`, 'voice:' + voice);
      if (!allChunks.length)
        return { spoken: false, fallback: 'none', reason: 'empty_line' };
      if (!chunks.length)
        return {
          spoken: true, deduped: true, fallback: null,
          reason: null, chunks: 0, spokenChunks: 0,
          playingMs: 0, listeners: 0,
        };
      log('discord backup speak queued',
        `chars:${String(text).length}`, `chunks:${chunks.length}`,
        'voice:' + voice + ':' + tts.kokoroVoiceFor(voice),
        opts.replay ? `replay_attempt:${opts.attempts}` : 'live');
      const stash = (line, reason) => {
        if ((opts.attempts ?? 0) >= 3) {
          error('discord_backup_unheard_not_stashed',
            'reason:' + reason, `chars:${line.length}`,
            'replay attempts exhausted; text fallback already posted');
          return;
        }
        voiceRuntime.unheardLines.push(line,
          { attempts: opts.attempts ?? 0, reason });
        log('discord_backup_unheard_stashed',
          'reason:' + reason, `chars:${line.length}`,
          `stashed_lines:${voiceRuntime.unheardLines.size}`,
          'will replay when a listener joins/undeafens');
      };
      let channel;
      try {
        channel = await resolveBackupChannel(config, opts.ctx || null);
      } catch (e) {
        error('discord_backup_speak_no_channel:', e.message);
        stash(String(text), 'no_channel');
        return {
          spoken: false, fallback: 'none',
          reason: 'no_channel: ' + e.message,
        };
      }
      const postTextFallback = async (chunk, reason) => {
        error('discord_backup_speak_fallback_text',
          channel.name, `chars:${chunk.length}`,
          'reason:' + reason);
        await channel.send(`🔇 ${chunk}`).catch(e =>
          error('discord backup text fallback failed:', e.message));
      };
      const recentNoListener =
        lastNoListener.channelId === channel.id &&
        Date.now() - lastNoListener.at < 15000;
      const listenerGate = await waitForListener({
        snapshot: () => voiceRuntime.listenerSnapshot(channel),
        timeoutMs: opts.listenerWaitMs ??
          (recentNoListener ? 0 : voiceRuntime.backupListenerWaitMs()),
        log, label: channel.name,
      });
      if (listenerGate.heard) lastNoListener = { channelId: null, at: 0 };
      if (!listenerGate.heard) {
        lastNoListener = { channelId: channel.id, at: Date.now() };
        stash(String(text), 'no_listener');
        for (const chunk of chunks)
          await postTextFallback(chunk, 'no_listener');
        return {
          spoken: false, fallback: 'text',
          reason: 'no_listener', listeners: listenerGate.listeners,
          humans: listenerGate.humans, deafened: listenerGate.deafenedHumans,
        };
      }
      const queueDepth = voiceRuntime.speechQueue.depth(channel.id);
      if (queueDepth >= 8 && !opts.replay) {
        error('discord_backup_speak_dropped',
          'reason:queue_bound', `queue_depth:${queueDepth}`,
          `chars:${String(text).length}`);
        return {
          spoken: false, fallback: 'none',
          reason: 'queue_bound', chunks: chunks.length,
          spokenChunks: 0, playingMs: 0,
          listeners: listenerGate.listeners,
        };
      }
      log('discord backup speak enqueue', channel.name,
        `chunks:${chunks.length}`,
        `queue_depth:${queueDepth + 1}`,
        `listeners:${listenerGate.listeners}`);
      const enqueuedAt = Date.now();
      try { opts.onEnqueued?.(); } catch { /* signal only */ }
      return voiceRuntime.speechQueue.enqueue(channel.id, async () => {
        const queueWaitMs = Date.now() - enqueuedAt;
        log('discord_backup_speak_dequeue', channel.name,
          `queue_wait_ms:${queueWaitMs}`,
          `chunks:${chunks.length}`);
        if (epoch !== voiceRuntime.getSpeechEpoch()) {
          log('discord_backup_speak_dropped',
            'reason:stale_turn_superseded',
            `queue_wait_ms:${queueWaitMs}`,
            `chars:${String(text).length}`);
          return {
            spoken: false, fallback: 'none',
            reason: 'interrupted', chunks: chunks.length,
            spokenChunks: 0, playingMs: 0,
            listeners: listenerGate.listeners,
          };
        }
        let spokenChunks = 0, playingMs = 0, lastReason = null;
        const synth = chunk => tts.synthChunk(chunk, voice, epoch, channel.name);
        let nextPlan = chunks.length ? synth(chunks[0]) : null;
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          if (epoch !== voiceRuntime.getSpeechEpoch()) {
            log('discord backup speak interrupted',
              channel.name, 'remaining chunks dropped',
              `spoken_chunks:${spokenChunks}/${chunks.length}`);
            return {
              spoken: false, fallback: 'none',
              reason: 'interrupted', chunks: chunks.length,
              spokenChunks, playingMs,
              listeners: listenerGate.listeners,
            };
          }
          try {
            const prePlan = await Promise.race([
              nextPlan,
              voiceRuntime.waitEpochChange(epoch).then(() => null),
            ]);
            if (epoch !== voiceRuntime.getSpeechEpoch()) {
              log('discord backup speak interrupted',
                channel.name, 'synthesis abandoned',
                `spoken_chunks:${spokenChunks}/${chunks.length}`);
              return {
                spoken: false, fallback: 'none',
                reason: 'interrupted', chunks: chunks.length,
                spokenChunks, playingMs,
                listeners: listenerGate.listeners,
              };
            }
            nextPlan = i + 1 < chunks.length ? synth(chunks[i + 1]) : null;
            const plan = await voiceRuntime.speakUnlocked(channel, chunk, {
              keepConnection: true, requireListener: true,
              allowBundledTts: true, voice, epoch, plan: prePlan,
            });
            if (!plan.spoken) {
              lastReason = plan.reason || 'tts_unavailable';
              await postTextFallback(chunk, lastReason);
              continue;
            }
            spokenChunks += 1;
            playingMs += plan.playingMs ?? 0;
            log('discord_backup_chunk_finished',
              channel.name, `chunk:${i + 1}/${chunks.length}`,
              `chars:${chunk.length}`,
              'tts_path:' + (plan.ttsPath || 'unknown'),
              'daemon_pid:' + (plan.daemonPid ?? 'unknown'),
              `synth_ms:${plan.synthMs ?? 'unknown'}`,
              `queue_wait_ms:${queueWaitMs}`,
              ...(i === 0 ? [`first_audio_ms:${queueWaitMs + (plan.synthMs ?? 0)}`] : []),
              `playing_ms:${plan.playingMs ?? 'unknown'}`);
            if (i === 0) {
              const st = voiceRuntime.consumeLastVoiceStage();
              if (st) {
                const middleMs = Math.max(0, enqueuedAt - st.routedAt);
                const synthMs = plan.synthMs ?? 0;
                log('discord_backup_first_audio_breakdown',
                  channel.name,
                  `endpoint_ms:${st.endpointMs}`,
                  `stt_ms:${st.sttMs}`,
                  `coalesce_relay_llm_sentence_ms:${middleMs}`,
                  `queue_wait_ms:${queueWaitMs}`,
                  `synth_ms:${synthMs}`,
                  `sum_ms:${st.endpointMs + st.sttMs + middleMs + queueWaitMs + synthMs}`,
                  ...(st.speechEndAt
                    ? [`since_speech_end_ms:${Date.now() - st.speechEndAt - (plan.playingMs ?? 0)}`]
                    : []));
              }
            }
          } catch (e) {
            if (e.code === 'interrupted') {
              log('discord backup speak interrupted',
                channel.name, 'remaining chunks dropped',
                `spoken_chunks:${spokenChunks}/${chunks.length}`);
              return {
                spoken: false, fallback: 'none',
                reason: 'interrupted', chunks: chunks.length,
                spokenChunks, playingMs,
                listeners: listenerGate.listeners,
              };
            }
            lastReason = (e.code || 'speak_error') + ': ' + e.message;
            error('discord_backup_speak_chunk_failed',
              channel.name, `chunk:${i + 1}/${chunks.length}`,
              'code:' + (e.code || 'error'), '-', e.message);
            if (e.code === 'no_listener' || e.code === 'bot_inaudible') {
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
        log('discord backup speak result', channel.name,
          `spoken:${spoken}`,
          `spoken_chunks:${spokenChunks}/${chunks.length}`,
          `playing_ms:${playingMs}`,
          ...(spoken ? [] : ['reason:' + lastReason]));
        return {
          spoken, fallback: spoken ? null : 'text',
          reason: spoken ? null : lastReason,
          chunks: chunks.length, spokenChunks, playingMs,
          listeners: listenerGate.listeners,
        };
      });
    };

    voiceRuntime.setSpeakBackupLine(speakBackup);
    tts.validateEnvTts().catch(() => {});
    tts.prewarmKokoro('backup_start');
    const sessionHandler = createStewardSessionHandler({
      env,
      onLateSpeak: (text, ctx, line) => {
        if (ctx?.scope === 'whole')
          chatSyncRuntime.syncRoomChatToDiscord({
            name: line?.voice === 'steward' ? 'Steward' : 'Facilitator',
            text,
          }).catch(() => {});
        return speakBackup(text, {
          voice: line?.voice,
          onEnqueued: line?.onEnqueued,
        });
      },
    });
    if (hearingEnabled(env))
      hearingRuntime.ensureWhisperServer().catch(() => {});
    const doorbellConfig = resolveDoorbellConfig(env);
    const doorbellWaker = new StewardDoorbellWaker({
      config: doorbellConfig,
      onProd: async (prod, ctx) => {
        if (doorbellConfig.discordText && ctx?.scope === 'whole') {
          await chatSyncRuntime.syncRoomChatToDiscord({
            name: 'Steward (doorbell)',
            text: prod.message,
          }).catch(() => {});
        }
      },
    });
    log('steward_doorbell_ready',
      'enabled:' + doorbellConfig.enabled,
      `poll_ms:${doorbellConfig.pollMs}`,
      'prod_url:' + (doorbellConfig.prodUrl ? 'set' : 'unset'),
      'discord_text:' + doorbellConfig.discordText);

    backupPoller = new DiscordBackupPoller({
      config,
      speak: (text, ctx, opts) => speakBackup(text, { ...opts, ctx }),
      onInterrupt: reason => voiceRuntime.interruptSpeech(reason),
      onVoiceChoice: choice => tts.setPickedVoices(choice),
      onRoomChat: line => chatSyncRuntime.syncRoomChatToDiscord(line),
      getDiscordChannels: () => listDiscordVoiceChannels(config),
      verifyDiscordChannel: ctx => verifyDiscordChannelForCtx(config, ctx),
      doorbellWaker,
      sessionHandler,
      onClaim: async ctx => {
        log('discord_chat_sync_claim',
          'room:' + ctx.room, 'scope:' + ctx.scope,
          'channel_id:' + (ctx.discordChannelId || 'default'));
        const joined = await joinBackupChannel(config, ctx);
        const channel = backupChannel;
        await chatSyncRuntime.resolveChatSyncChannel(channel);
        let url = 'https://discord.com/channels/' +
          channel.guild.id + '/' + channel.id;
        let kind = 'channel';
        try {
          const invite = await channel.createInvite({
            maxAge: 86400, maxUses: 0, unique: false,
            reason: 'Capades room Discord voice join',
          });
          if (invite?.url) { url = invite.url; kind = 'invite'; }
        } catch (e) {
          log('discord invite create failed, channel link relayed instead:', e.message);
        }
        log('discord join link relayed', kind,
          'channel:' + channel.name, 'url:' + url);
        ctx.discordInvite = { url, channel: channel.name, kind, at: Date.now() };
        backupPoller.queueExternalAnswer(ctx, {
          id: 'discord-invite-' + ctx.room + '-' + Date.now().toString(36),
          seat_id: 'seat-discord-bot',
          audience: 'discord_invite',
          answerText: JSON.stringify(ctx.discordInvite),
          relayed: true,
        });
        if (ctx.joinState === 'joined')
          backupPoller.emitDiscordState(ctx, 'joined');
        return joined;
      },
      onCancel: async () => {
        if (backupPoller.sessions.size) return;
        const dropped = voiceRuntime.unheardLines.clear();
        if (dropped)
          log('discord_backup_unheard_cleared_on_cancel', `lines:${dropped}`);
        const channel = backupChannel;
        if (!channel) return;
        const recording = getRecording();
        if (recording?.session.recording &&
            recording.session.channelId === channel.id) return;
        voiceRuntime.destroyVoiceConnectionQueued(channel.guild.id).catch(() => {});
      },
    });
    backupPoller.start();

    let selfHealBusy = false;
    const selfHeal = setInterval(async () => {
      if (selfHealBusy || !backupPoller || !backupChannel) return;
      const ctx = backupPoller.activeWholeCtx?.(backupChannel?.id || null);
      if (!ctx || ctx.joinState !== 'joined') return;
      const recording = getRecording();
      if (recording?.session?.recording &&
          recording.session.channelId === backupChannel.id) return;
      const conn = getVoiceConnection(backupChannel.guild.id);
      const me = backupChannel.guild.members.me;
      const inChannel = me?.voice?.channelId === backupChannel.id;
      const ready = conn?.state?.status === VoiceConnectionStatus.Ready;
      if (ready && inChannel) {
        if (hearingEnabled(env) && !conn.__capadesHearingStats) {
          error('discord_hearing_missing_on_ready_conn',
            backupChannel.name, 'reattaching');
          const ok = hearingRuntime.attachHearing(conn, backupChannel);
          ctx.hearingAttached = !!ok;
          backupPoller.emitDiscordState(ctx, 'joined');
        }
        return;
      }
      selfHealBusy = true;
      try {
        error('discord_state_self_heal',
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

    log('discord backup claiming transport=discord assignments; ' +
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

  return {
    getBackupPoller: () => backupPoller,
    getBackupChannel: () => backupChannel,
    resolveDefaultBackupChannel,
    listDiscordVoiceChannels,
    verifyDiscordChannelForCtx,
    resolveBackupChannel,
    joinBackupChannel,
    startDiscordBackup,
  };
}
