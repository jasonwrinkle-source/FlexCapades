// Discord chat sync (2026-12-23): room <-> Discord text channel.
//
// Pure/testable helpers; bot.js owns the discord.js wiring and
// backup-poller.js owns the room-side routing. Privacy law:
// only whole-scope, group-audience, non-anonymous (non-Veiled),
// non-voice room lines ever cross to Discord text. Steward-alone,
// private, control, and Discord-origin lines never sync out —
// the last also breaks the echo loop, together with the [room]
// origin tag and the posted-id set bot.js keeps.
export const ROOM_ORIGIN_TAG = '[room]';
export const CHAT_SYNC_MAX_CHARS = 1900; // under Discord's 2000

const CONTROL_AUDIENCES = new Set(
  ['byok_llm_result', 'byok_llm_partial', 'byok_llm_request',
   'steward_model', 'topic_context', 'voice_choice',
   'voice_transcript', 'discord_invite']);

export function chatSyncEnabled(env = {}) {
  const v = String(env.CAPADES_DISCORD_CHAT_SYNC ?? '')
    .trim().toLowerCase();
  return !['0', 'false', 'no', 'off'].includes(v);
}

// '[room] Name: text', one Discord message, truncated to
// CHAT_SYNC_MAX_CHARS total. Empty text -> '' (send nothing).
export function formatRoomLine(name, text) {
  const clean = String(text ?? '').trim();
  if (!clean) return '';
  const who = String(name ?? '').replace(/\s+/g, ' ').trim()
    .slice(0, 80) || 'Room';
  const line = `${ROOM_ORIGIN_TAG} ${who}: ${clean}`;
  if (line.length <= CHAT_SYNC_MAX_CHARS) return line;
  return line.slice(0, CHAT_SYNC_MAX_CHARS - 1).trimEnd() + '…';
}

export function isOriginTagged(content) {
  return String(content ?? '').trimStart()
    .startsWith(ROOM_ORIGIN_TAG);
}

// May this room line cross to Discord text? Whole scope and
// group audience only; anonymous/Veiled, voice turns (already
// heard in the voice channel), steward_only/private/control
// audiences, and Discord-origin lines never sync.
export function isSyncableRoomLine({ audience, scope,
  anonymous, veiled, origin, voice } = {}) {
  if (scope !== 'whole') return false;
  if (String(audience || '').toLowerCase() !== 'group')
    return false;
  if (anonymous === true || veiled === true) return false;
  if (voice === true) return false;
  if (origin === 'discord') return false;
  const aud = String(audience || '').toLowerCase();
  if (CONTROL_AUDIENCES.has(aud) ||
      ['steward_only', 'steward-alone', 'steward_alone',
       'private'].includes(aud))
    return false;
  return true;
}

// Loop prevention for inbound Discord messages: anything from
// a bot (including us), anything we posted (by id), and any
// [room]-tagged line (our sync format, whoever relayed it)
// must never re-enter the room as a fresh Discord ask.
export function isOwnSyncMessage({ authorBot, authorId,
  content, id, messageId } = {}, botId = null,
  postedIds = null) {
  if (authorBot === true) return true;
  if (botId && authorId && String(authorId) === String(botId))
    return true;
  const mid = id ?? messageId;
  if (mid != null && postedIds) {
    const has = typeof postedIds.has === 'function'
      ? postedIds.has(mid) || postedIds.has(String(mid))
      : Array.isArray(postedIds) &&
        (postedIds.includes(mid) ||
         postedIds.includes(String(mid)));
    if (has) return true;
  }
  return isOriginTagged(content);
}

// Sliding-window limiter: at most `limit` allows per
// `windowMs`. allow() records the hit only when it allows.
export class RateLimiter {
  constructor({ limit = 20, windowMs = 60000,
    now = () => Date.now() } = {}) {
    this.limit = Math.max(1, Math.floor(limit) || 20);
    this.windowMs = Math.max(1, Math.floor(windowMs) || 60000);
    this.now = now;
    this.hits = [];
  }
  allow(at = this.now()) {
    const cutoff = at - this.windowMs;
    while (this.hits.length && this.hits[0] <= cutoff)
      this.hits.shift();
    if (this.hits.length >= this.limit) return false;
    this.hits.push(at);
    return true;
  }
}

// Text channel to sync with, by name: explicit
// DISCORD_TEXT_CHANNEL_NAME wins, else the voice channel's
// name lowercased (voice "General" -> text "general"), else
// 'general'. Normalized the way Discord names text channels.
export function resolveTextChannelName(envOrOpts = {},
  voiceChannelName = null) {
  let env = envOrOpts || {};
  let voiceName = voiceChannelName;
  if (env && typeof env === 'object' &&
      ('env' in env || 'voiceChannelName' in env)) {
    voiceName = env.voiceChannelName ?? voiceName;
    env = env.env || {};
  }
  const raw = String(env.DISCORD_TEXT_CHANNEL_NAME || '')
    .trim() || String(voiceName || '').trim() || 'general';
  const name = raw.replace(/^#+/, '').trim().toLowerCase()
    .replace(/\s+/g, '-');
  return name || 'general';
}

// Sync sources/destinations: the resolved text channel
// AND the voice channel's integrated text chat. Jason
// typed in General (voice) chat live 2026-12-23 00:50
// and it never reached the app: messageCreate matched
// only the #general text channel id, silently. A voice
// channel's chat is where people in voice actually type.
export function syncChannelIds(textChannelId, voiceChannelId) {
  const ids = [];
  for (const id of [textChannelId, voiceChannelId])
    if (id != null && String(id) &&
        !ids.includes(String(id)))
      ids.push(String(id));
  return ids;
}
export function isSyncChannel(channelId, textChannelId,
    voiceChannelId) {
  return channelId != null &&
    syncChannelIds(textChannelId, voiceChannelId)
      .includes(String(channelId));
}
