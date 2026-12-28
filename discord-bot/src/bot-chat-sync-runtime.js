// Discord <-> Room text chat sync runtime (outbound batching + inbound
// messageCreate relay + hard 18+ NSFW channel isolation).
import {
  formatRoomLine, isOwnSyncMessage, isSyncChannel, RateLimiter,
  resolveTextChannelName, NearDuplicateSyncFilter,
  SUPPRESS_NOTIFICATIONS, pickSyncDestination, SyncBatcher,
} from './chat-sync.js';

export function createChatSyncRuntime({
  client,
  chatSyncOn,
  PermissionFlagsBits,
  ChannelType,
  getBackupChannel = () => null,
  getBackupPoller = () => null,
  env = process.env,
  log = (...a) => console.log(...a),
  error = (...a) => console.error(...a),
}) {
  let chatSyncChannel = null;
  let chatSyncState = '';
  const chatSyncPostedIds = new Set();
  const chatSyncOutLimiter = new RateLimiter({ limit: 20, windowMs: 60000 });
  const chatSyncInLimiter = new RateLimiter({ limit: 20, windowMs: 60000 });
  const chatSyncCounts = { received: 0, posted: 0, failed: 0, dropped: 0 };
  const chatSyncOutRecent = new NearDuplicateSyncFilter({ windowMs: 45000 });

  function logChatSyncState(state, ...rest) {
    if (chatSyncState === state) return;
    chatSyncState = state;
    if (state.startsWith('ready'))
      log('discord_chat_sync_ready', ...rest);
    else
      error('discord_chat_sync_unavailable', ...rest);
  }

  async function resolveChatSyncChannel(voiceChannel) {
    const backupChannel = getBackupChannel();
    const backupPoller = getBackupPoller();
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
        client.channels.cache.get(chatSyncChannel.id) === chatSyncChannel &&
        chatSyncChannel.guildId === guild.id)
      return chatSyncChannel;
    let channel = null;
    const textId = String(env.DISCORD_TEXT_CHANNEL_ID || '').trim();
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
      const want = resolveTextChannelName(env,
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
        'reason:missing_channel (resolved channel cannot take text messages)');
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
      'voice_channel:' + (voiceChannel?.name || backupChannel?.name || '?'),
      'voice_id_tail:' + String(voiceChannel?.id || backupChannel?.id || '').slice(-4),
      'claims:' + ([...backupPoller?.sessions?.keys?.() || []].join(',') || 'none'));
    return channel;
  }

  async function flushSyncBatch(lines) {
    const content = lines.join('\n').slice(0, 1900);
    if (!content) return;
    const backupChannel = getBackupChannel();
    const channel = backupChannel?.nsfw === true
      ? backupChannel
      : (chatSyncChannel || await resolveChatSyncChannel(backupChannel));
    // For 18+ voice channels, NEVER fall back to a non-18+ text channel.
    const dest = backupChannel?.nsfw === true
      ? (typeof backupChannel.send === 'function' ? backupChannel : null)
      : pickSyncDestination(channel, backupChannel);
    if (!dest) return;
    if (!chatSyncOutLimiter.allow()) {
      error('discord_chat_sync_out_dropped',
        'reason:rate_limited', `chars:${content.length}`);
      return;
    }
    try {
      const sent = await dest.send({
        content,
        flags: SUPPRESS_NOTIFICATIONS,
        allowedMentions: { parse: [] },
      });
      if (sent?.id) {
        chatSyncPostedIds.add(String(sent.id));
        if (chatSyncPostedIds.size > 500)
          chatSyncPostedIds.delete(chatSyncPostedIds.values().next().value);
      }
      log('discord_chat_sync_out_posted',
        'channel:' + dest.name,
        `chars:${content.length}`, `lines:${lines.length}`,
        'silent:true',
        `received:${chatSyncCounts.received}`,
        `posted:${chatSyncCounts.posted}`);
    } catch (e) {
      chatSyncCounts.failed += 1;
      error('discord_chat_sync_failed',
        'reason:send_failed', 'channel:' + dest.name,
        String(e.message || e),
        `failed:${chatSyncCounts.failed}`);
    }
  }

  const chatSyncBatcher = new SyncBatcher({
    windowMs: 1500,
    onFlush: lines => { flushSyncBatch(lines).catch(() => {}); },
  });

  async function syncRoomChatToDiscord({ name, text } = {}) {
    if (!chatSyncOn) return;
    const ded = chatSyncOutRecent.filter(name, text);
    for (const d of ded.dropped)
      log('discord_chat_sync_out_dropped',
        'reason:near_duplicate_recent', `chars:${d.length}`);
    if (!ded.text) return;
    const content = formatRoomLine(name, ded.text);
    if (!content) return;
    chatSyncBatcher.add(content);
  }

  function registerMessageCreateListener() {
    client.on('messageCreate', async msg => {
      try {
        if (!chatSyncOn || msg.author?.bot) return;
        const backupChannel = getBackupChannel();
        const backupPoller = getBackupPoller();
        const inSync = backupChannel?.nsfw === true
          ? msg.channelId === backupChannel.id
          : isSyncChannel(msg.channelId, chatSyncChannel?.id, backupChannel?.id);
        if (!inSync) return;
        chatSyncCounts.received += 1;
        const where = 'channel:' + (msg.channel?.name || '?') +
          ' channel_id_tail:' + String(msg.channelId || '').slice(-4) +
          ' guild_id_tail:' + String(msg.guildId || '').slice(-4);
        log('discord_chat_sync_received', where,
          `chars:${String(msg.content || '').length}`,
          `received:${chatSyncCounts.received}`,
          'claims:' + ([...backupPoller?.sessions?.keys?.() || []].join(',') || 'none'));
        if (isOwnSyncMessage({
          authorBot: msg.author?.bot,
          authorId: msg.author?.id,
          content: msg.content,
          id: msg.id,
        }, client.user?.id, chatSyncPostedIds)) {
          chatSyncCounts.dropped += 1;
          log('discord_chat_sync_dropped', where,
            'reason:own_or_room_tagged',
            `dropped:${chatSyncCounts.dropped}`);
          return;
        }
        if (!backupPoller) {
          chatSyncCounts.failed += 1;
          error('discord_chat_sync_failed', where,
            'reason:no_poller_not_claiming',
            `failed:${chatSyncCounts.failed}`);
          return;
        }
        const ctx = backupPoller.activeWholeCtx(
          backupChannel?.id || msg.channelId || null);
        if (!ctx || ctx.scope !== 'whole') {
          chatSyncCounts.failed += 1;
          error('discord_chat_sync_failed', where,
            'reason:no_whole_room_claimed',
            'claims:' + ([...backupPoller.sessions.keys()].join(',') || 'none'),
            `failed:${chatSyncCounts.failed}`);
          return;
        }
        const text = String(msg.content || '').trim();
        if (!text) {
          if (!msg.attachments?.size)
            logChatSyncState('unavailable:message_content',
              'reason:message_content (empty message text; ' +
              'enable Message Content Intent in the Discord ' +
              'Developer Portal -> Bot -> Privileged Gateway Intents)');
          chatSyncCounts.dropped += 1;
          log('discord_chat_sync_dropped', where,
            'reason:empty_text',
            `dropped:${chatSyncCounts.dropped}`);
          return;
        }
        if (!chatSyncInLimiter.allow()) {
          chatSyncCounts.dropped += 1;
          error('discord_chat_sync_dropped', where,
            'reason:rate_limited', `chars:${text.length}`,
            `dropped:${chatSyncCounts.dropped}`);
          return;
        }
        const name = msg.member?.displayName ||
          msg.author?.globalName || msg.author?.username ||
          'Discord participant';
        const r = await backupPoller.handleDiscordText(ctx, {
          text, name, userId: msg.author?.id,
          messageId: msg.id,
          at: msg.createdTimestamp || Date.now(),
        });
        if (r?.ok && !r.duplicate) {
          chatSyncCounts.posted += 1;
          log('discord_chat_sync_posted', where,
            'room:' + ctx.room, 'scope:' + ctx.scope,
            `chars:${text.length}`,
            `received:${chatSyncCounts.received}`,
            `posted:${chatSyncCounts.posted}`,
            `failed:${chatSyncCounts.failed}`);
        } else {
          chatSyncCounts.failed += 1;
          error('discord_chat_sync_failed', where,
            'room:' + ctx.room, 'scope:' + ctx.scope,
            'reason:' + (r?.duplicate ? 'duplicate' : r?.reason || 'unknown'),
            `failed:${chatSyncCounts.failed}`);
        }
      } catch (e) {
        chatSyncCounts.failed += 1;
        error('discord_chat_sync_failed',
          'reason:handler_error', String(e.message || e),
          `failed:${chatSyncCounts.failed}`);
      }
    });
  }

  return {
    resolveChatSyncChannel,
    flushSyncBatch,
    syncRoomChatToDiscord,
    registerMessageCreateListener,
    getChatSyncChannel: () => chatSyncChannel,
    getChatSyncCounts: () => ({ ...chatSyncCounts }),
  };
}
