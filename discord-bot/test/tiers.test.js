import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { TIERS, tierForRosterSize, privateOverwrites, slugRoomName, TierStore } from '../src/tiers.js';
test('pricing + roster tiers', () => {
  assert.equal(TIERS.roster_window.priceUSD, 5); assert.equal(TIERS.private_voice.priceUSD, 5);
  assert.equal(TIERS.church.priceUSD, 25); assert.equal(TIERS.church.per, 'month');
  assert.equal(tierForRosterSize(5), 'free'); assert.equal(tierForRosterSize(25), 'roster_window');
  assert.equal(tierForRosterSize(26), 'church'); assert.equal(TIERS.church.privateVoice, true);
});
test('private overwrites hide from @everyone, allow members+bot', () => {
  const ow = privateOverwrites('g1', ['u1', 'u2'], 'bot');
  assert.deepEqual(ow[0], { id: 'g1', deny: ['ViewChannel', 'Connect'] });
  assert.ok(ow.slice(1).every(o => o.allow.includes('Connect')));
  assert.equal(slugRoomName('Sunday School!', '12345678'), 'private-sunday-school-5678');
});
test('entitlement grant/renew/expire + room expiry', () => {
  const s = new TierStore(mkdtempSync(join(tmpdir(), 'tiers-')));
  const now = 1_700_000_000_000;
  const e = s.grant({ guildId: 'g', userId: 'u', tier: 'private_voice', now });
  assert.equal(e.expiresAt, now + 30 * 864e5); assert.ok(s.hasPrivateVoice('g', 'u', now));
  s.grant({ guildId: 'g', userId: 'u', tier: 'private_voice', now: now + 864e5 });
  assert.equal(s.active('g', 'u', 'private_voice', now).expiresAt, now + 60 * 864e5);
  s.registerRoom({ guildId: 'g', hostId: 'u', channelId: 'c1' });
  assert.equal(s.expiredRooms(now).length, 0);
  assert.equal(s.expiredRooms(now + 61 * 864e5).length, 1);
  assert.throws(() => s.grant({ guildId: 'g', userId: 'u', tier: 'free', now }));
});
