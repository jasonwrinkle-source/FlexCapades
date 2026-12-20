// Freemium tiers (Jason, 2026-12-19): free roster 5 + public voice;
// $5/30-day roster window (one roster, aimed 20-25); $5/30-day private
// Discord voice; church/large-group $25/month (25+, longer enrollment,
// private voice + subgroups included). Host/organization pays; members
// never pay individually. Purchase verification is Patreon; until the
// new Patreon products exist, a guild manager records a verified
// purchase with /townhall grant — entitlements live here, not in chat.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const TIERS = {
  free: { name: 'Free', priceUSD: 0, rosterCap: 5, privateVoice: false },
  roster_window: { name: 'Roster window', priceUSD: 5, days: 30, rosterCap: 25, privateVoice: false },
  private_voice: { name: 'Private voice', priceUSD: 5, days: 30, rosterCap: 5, privateVoice: true },
  church: { name: 'Church / large group', priceUSD: 25, per: 'month', days: 30,
    rosterCap: Infinity, enrollmentDays: 90, privateVoice: true, subgroups: true },
};
export const PRIVATE_CATEGORY = 'Private rooms';
export const MAX_PRIVATE_ROOMS_PER_HOST = 3;

export function tierForRosterSize(n) {
  if (n <= TIERS.free.rosterCap) return 'free';
  if (n <= TIERS.roster_window.rosterCap) return 'roster_window';
  return 'church';
}
export function privateOverwrites(guildId, memberIds, botId) {
  // @everyone (id == guild id) cannot see or join; host/invited + Steward can.
  const allow = ['ViewChannel', 'Connect', 'Speak'];
  const ow = [{ id: guildId, deny: ['ViewChannel', 'Connect'] }];
  for (const id of new Set([...memberIds, botId].filter(Boolean)))
    ow.push({ id, allow });
  return ow;
}
export function slugRoomName(name, hostId) {
  const s = String(name || 'private-room').toLowerCase().replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 40) || 'private-room';
  return `private-${s}-${String(hostId).slice(-4)}`;
}

export class TierStore {
  constructor(dir) {
    this.file = join(dir, 'tiers.json');
    this.data = { entitlements: [], rooms: [] };
    try { if (existsSync(this.file)) this.data = { ...this.data, ...JSON.parse(readFileSync(this.file, 'utf8')) }; }
    catch { /* corrupt store: start clean rather than crash the bot */ }
  }
  save() { mkdirSync(dirname(this.file), { recursive: true }); writeFileSync(this.file, JSON.stringify(this.data, null, 2)); }
  grant({ guildId, userId, tier, days, now = Date.now(), source = 'patreon' }) {
    if (!TIERS[tier] || tier === 'free') throw new Error(`unknown paid tier: ${tier}`);
    const span = (days || TIERS[tier].days || 30) * 864e5;
    const cur = this.active(guildId, userId, tier, now);
    const e = cur || { guildId, userId, tier, grantedAt: now, expiresAt: now, source };
    e.expiresAt = Math.max(e.expiresAt, now) + span; // renewal extends, never shortens
    if (!cur) this.data.entitlements.push(e);
    this.save(); return e;
  }
  active(guildId, userId, tier, now = Date.now()) {
    return this.data.entitlements.find(e => e.guildId === guildId && e.userId === userId &&
      e.tier === tier && e.expiresAt > now) || null;
  }
  hasPrivateVoice(guildId, userId, now = Date.now()) {
    return Boolean(this.active(guildId, userId, 'private_voice', now) ||
      this.active(guildId, userId, 'church', now));
  }
  status(guildId, userId, now = Date.now()) {
    return Object.keys(TIERS).filter(t => t !== 'free')
      .map(t => ({ tier: t, ...TIERS[t], entitlement: this.active(guildId, userId, t, now) }));
  }
  registerRoom(room) { this.data.rooms = this.data.rooms.filter(r => r.channelId !== room.channelId);
    this.data.rooms.push(room); this.save(); return room; }
  roomForHost(guildId, hostId) {
    return this.data.rooms.find(r => r.guildId === guildId && r.hostId === hostId) || null;
  }
  roomsForHost(guildId, hostId) {
    return this.data.rooms.filter(r => r.guildId === guildId && r.hostId === hostId);
  }
  dropRoom(channelId) { this.data.rooms = this.data.rooms.filter(r => r.channelId !== channelId); this.save(); }
  expiredRooms(now = Date.now()) {
    // A private room lives while its host holds private-voice/church.
    return this.data.rooms.filter(r => !this.hasPrivateVoice(r.guildId, r.hostId, now));
  }
}
