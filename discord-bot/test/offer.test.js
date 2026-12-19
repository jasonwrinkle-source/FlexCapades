import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, createECDH, createDecipheriv } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseOfferToken, offerText, sealProfile, parseKeyCode, keyCode, OfferStore, pubFingerprint } from '../src/offer.js';
import { ProfileStore } from '../src/profile.js';

const b64u = b => Buffer.from(b).toString('base64url');
function ecKeys() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  return { pub: { x: jwk.x, y: jwk.y }, privateKey };
}
function makeToken(owner, recipientPub, over = {}) {
  const o = { v: 1, kind: 'capades-profile-offer', skin: 'questcapades',
    profileId: 'pid-1', name: 'Jason', ownerDiscordId: '',
    recipientPub: recipientPub || null, exp: Date.now() + 60000,
    nonce: 'nonce-1', ownerPub: owner.pub, ...over };
  o.sig = b64u(sign('sha256', Buffer.from(offerText(o), 'utf8'),
    { key: owner.privateKey, dsaEncoding: 'ieee-p1363' }));
  return b64u(JSON.stringify(o));
}

test('signed offer token verifies; tamper/sex/expired refuse', () => {
  const owner = ecKeys(), recip = ecKeys();
  const tok = makeToken(owner, recip.pub);
  const o = parseOfferToken(tok);
  assert.equal(o.profileId, 'pid-1');
  assert.equal(pubFingerprint(o.recipientPub), pubFingerprint(recip.pub));
  const bad = JSON.parse(Buffer.from(tok, 'base64url').toString());
  bad.profileId = 'pid-2';
  assert.throws(() => parseOfferToken(b64u(JSON.stringify(bad))), /signature/);
  assert.throws(() => parseOfferToken(makeToken(owner, null, { skin: 'sexcapades' })), /vanilla-law/);
  assert.throws(() => parseOfferToken(makeToken(owner, null, { exp: Date.now() - 1 })), /expired/);
});

test('sealed profile opens only with recipient private key', () => {
  const recipEcdh = createECDH('prime256v1'); recipEcdh.generateKeys();
  const pub = recipEcdh.getPublicKey(null, 'uncompressed');
  const recipPub = { x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) };
  const sealed = JSON.parse(sealProfile(Buffer.from('{"ratings":{}}'), recipPub, { skin: 'questcapades' }).toString());
  assert.equal(sealed.app, 'capades-sealed-profile');
  const eph = Buffer.concat([Buffer.from([4]),
    Buffer.from(sealed.ephemeralPub.x, 'base64url'), Buffer.from(sealed.ephemeralPub.y, 'base64url')]);
  const secret = recipEcdh.computeSecret(eph);
  const ct = Buffer.from(sealed.ct, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', secret, Buffer.from(sealed.iv, 'base64url'));
  decipher.setAuthTag(ct.subarray(ct.length - 16));
  const plain = Buffer.concat([decipher.update(ct.subarray(0, ct.length - 16)), decipher.final()]);
  assert.equal(plain.toString(), '{"ratings":{}}');
  const other = createECDH('prime256v1'); other.generateKeys();
  const wrong = createDecipheriv('aes-256-gcm', other.computeSecret(eph), Buffer.from(sealed.iv, 'base64url'));
  wrong.setAuthTag(ct.subarray(ct.length - 16));
  assert.throws(() => Buffer.concat([wrong.update(ct.subarray(0, ct.length - 16)), wrong.final()]));
});

test('key codes roundtrip; claim nonce one-time; profile found by id+skin', async () => {
  const k = ecKeys();
  assert.deepEqual(parseKeyCode(keyCode(k.pub)), k.pub);
  assert.deepEqual(parseKeyCode(`${k.pub.x}.${k.pub.y}`), k.pub);
  const root = await mkdtemp(join(tmpdir(), 'capades-offer-'));
  const offers = new OfferStore(root);
  await offers.setKeys('g1', 'u1', { signingPub: k.pub });
  assert.equal(pubFingerprint((await offers.keysFor('g1', 'u1')).signingPub), pubFingerprint(k.pub));
  await offers.claimNonce('g1', 'n1', Date.now() + 60000);
  await assert.rejects(() => offers.claimNonce('g1', 'n1', Date.now() + 60000), /already claimed/);
  const store = new ProfileStore(root);
  const profile = { app: 'capades', version: 17, skin: 'questcapades',
    profileName: 'Jason', identity: { id: 'pid-1' }, ratings: { a: 1 } };
  await store.save('g1', 'u1', { profileBuf: Buffer.from(JSON.stringify(profile)),
    profileName: 'j.capadesio', scope: 'private' });
  const found = await store.findByProfileId('g1', 'pid-1', 'questcapades');
  assert.equal(found.ownerId, 'u1');
  assert.equal(await store.findByProfileId('g1', 'pid-1', 'forescapades'), null);
  assert.equal(await store.findByProfileId('g1', 'other', 'questcapades'), null);
});

test('avatar thumbnail extracted from profile photos', async () => {
  const { extractAvatar } = await import('../src/profile.js');
  const png = Buffer.from([137, 80, 78, 71]);
  const profile = { app: 'capades', version: 17, skin: 'questcapades',
    profileName: 'Jason', identity: { id: 'pid-1' }, ratings: {},
    photos: [{ data: `data:image/png;base64,${png.toString('base64')}` }] };
  const avatar = extractAvatar(Buffer.from(JSON.stringify(profile)));
  assert.equal(avatar.name, 'avatar.png');
  assert.deepEqual(avatar.buf, png);
  const bare = { ...profile, photos: [] };
  assert.equal(extractAvatar(Buffer.from(JSON.stringify(bare))), null);
});

test('v2 QR keys: permanent reusable and temporary verify; label tamper refuses', () => {
  const owner = ecKeys();
  const perm = parseOfferToken(makeToken(owner, null, {
    keyId: 'qrk-1', mode: 'permanent', reusable: true, label: 'Sync card',
    exp: Date.now() + 365 * 24 * 3600 * 1000 }));
  assert.equal(perm.mode, 'permanent');
  assert.equal(perm.reusable, true);
  const temp = parseOfferToken(makeToken(owner, null, {
    keyId: 'qrk-2', mode: 'temporary', reusable: false, label: 'Phone display' }));
  assert.equal(temp.reusable, false);
  const bad = JSON.parse(Buffer.from(makeToken(owner, null, {
    keyId: 'qrk-3', mode: 'permanent', reusable: true, label: 'Sync card' }), 'base64url').toString());
  bad.label = 'Forged card';
  assert.throws(() => parseOfferToken(b64u(JSON.stringify(bad))), /signature/);
});
