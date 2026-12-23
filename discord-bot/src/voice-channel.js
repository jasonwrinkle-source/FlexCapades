// Speakable Discord channel types (2026-12-22 stage fix).
// townhall-indabas is a Stage channel (type 13), not a voice channel
// (type 2): resolving only type 2 made every backup speak attempt
// fail channel-not-found while polling/claiming looked healthy.
// A bot joining a stage also lands as suppressed audience — it must
// be unsuppressed (speaker) before audio is heard; see bot.js speak().
export const VOICE_CHANNEL_TYPE = 2; // GuildVoice
export const STAGE_CHANNEL_TYPE = 13; // GuildStageVoice

export function isSpeakableChannel(channel) {
  return !!channel &&
    (channel.type === VOICE_CHANNEL_TYPE ||
     channel.type === STAGE_CHANNEL_TYPE);
}

export function isStageChannel(channel) {
  return !!channel && channel.type === STAGE_CHANNEL_TYPE;
}

export function findSpeakableChannel(channels, name) {
  if (!channels) return null;
  for (const c of channels.values ? channels.values() : channels)
    if (isSpeakableChannel(c) && c.name === name) return c;
  return null;
}
