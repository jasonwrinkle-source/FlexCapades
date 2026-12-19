// Discord profile offers (2026-12-19): a single QR code joins the
// capades.io Discord (skin channel) and offers a profile the owner has
// already shared with Steward — instead of carrying the whole profile
// in a sequence of QR codes. The QR token is signed by the owner's
// device key; Steward only honours it when that signing key is the one
// the profile's Discord owner registered (/profile key), so a copied
// profile ID or exported file cannot authorize release. The claimed
// profile is sealed to the recipient's public key — embedded in the QR
// for a named recipient (only that person can open it), or supplied at
// claim time for a bearer sync-card handout (one-time, expiring).
// Sharing is therefore neither just private nor whole-server: it is
// recipient-sealed. Sex-map offers are refused (vanilla law).
import { createECDH, createHash, createPublicKey, randomBytes, createCipheriv, verify as cryptoVerify } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const OFFER_KIND = 'capades-profile-offer';
export const SEALED_APP = 'capades-sealed-profile';

const b64u = buf => Buffer.from(buf).toString('base64url');
const unb64u = s => Buffer.from(String(s), 'base64url');

export function pubFingerprint(pub) {
  if (!pub || typeof pub.x !== 'string' || typeof pub.y !== 'string') return null;
  return `${pub.x}.${pub.y}`;
}
// Recipient/signing key codes copied from the app: base64url JSON {x,y},
// or the bare "x.y" fingerprint form.
export function parseKeyCode(code) {
  const s = String(code || '').trim();
  if (!s) return null;
  try {
    const j = JSON.parse(unb64u(s).toString('utf8'));
    if (j && typeof j.x === 'string' && typeof j.y === 'string') return { x: j.x, y: j.y };
  } catch { /* fall through */ }
  const parts = s.split('.');
  if (parts.length === 2 && parts.every(p => /^[A-Za-z0-9_-]{40,}$/.test(p))) {
    return { x: parts[0], y: parts[1] };
  }
  throw new Error('that key code does not parse — copy it from Edit profile in the app');
}
export function keyCode(pub) { return b64u(JSON.stringify({ x: pub.x, y: pub.y })); }

export function offerText(o) {
  if (o.keyId) return ['capades-profile-offer-v2', o.skin, o.profileId,
    o.ownerDiscordId || '', pubFingerprint(o.recipientPub) || '', o.exp, o.nonce,
    o.keyId, o.mode || '', o.reusable ? '1' : '0', o.label || ''].join('|');
  return ['capades-profile-offer-v1', o.skin, o.profileId, o.ownerDiscordId || '',
    pubFingerprint(o.recipientPub) || '', o.exp, o.nonce].join('|');
}

export function parseOfferToken(token) {
  let o;
  try { o = JSON.parse(unb64u(String(token || '').trim()).toString('utf8')); }
  catch { throw new Error('that offer code does not parse — copy it from the QR landing page'); }
  if (!o || o.v !== 1 || o.kind !== OFFER_KIND || !o.skin || !o.profileId
      || !o.nonce || !o.exp || !o.ownerPub || !o.sig) {
    throw new Error('that is not a Capades profile offer code');
  }
  if (/^sex/i.test(String(o.skin))) {
    throw new Error('vanilla-law: Sex-map profiles are never offered on Discord — share that map privately in the app');
  }
  if (Date.now() > Number(o.exp)) throw new Error('that profile offer has expired — ask for a fresh QR');
  const pub = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: o.ownerPub.x, y: o.ownerPub.y }, format: 'jwk' });
  const ok = cryptoVerify('sha256', Buffer.from(offerText(o), 'utf8'),
    { key: pub, dsaEncoding: 'ieee-p1363' }, unb64u(o.sig));
  if (!ok) throw new Error('profile offer signature did not verify — nothing shared');
  return o;
}

// Seal profile bytes to a recipient P-256 public key: ephemeral ECDH,
// shared secret is the AES-256-GCM key (matches WebCrypto deriveKey
// ECDH -> AES-GCM in the app, which opens it on import).
export function sealProfile(profileBuf, recipientPub, meta = {}) {
  const eph = createECDH('prime256v1');
  eph.generateKeys();
  const recip = Buffer.concat([Buffer.from([4]), unb64u(recipientPub.x), unb64u(recipientPub.y)]);
  const secret = eph.computeSecret(recip);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secret, iv);
  const ct = Buffer.concat([cipher.update(profileBuf), cipher.final(), cipher.getAuthTag()]);
  const ephPub = eph.getPublicKey(null, 'uncompressed');
  const envelope = {
    app: SEALED_APP, v: 1, skin: meta.skin || '', name: meta.name || '',
    ephemeralPub: { x: b64u(ephPub.subarray(1, 33)), y: b64u(ephPub.subarray(33, 65)) },
    iv: b64u(iv), ct: b64u(ct),
  };
  return Buffer.from(JSON.stringify(envelope), 'utf8');
}

// Registered keys + claimed-offer nonces, per guild. Keys are public;
// nonces make bearer offers one-time.
export class OfferStore {
  constructor(root) { this.root = root; }
  file(guildId) { return join(this.root, String(guildId), 'offers.json'); }
  async load(guildId) {
    try { return JSON.parse(await readFile(this.file(guildId), 'utf8')); }
    catch { return { keys: {}, claimed: {} }; }
  }
  async save(guildId, data) {
    await mkdir(join(this.root, String(guildId)), { recursive: true });
    await writeFile(this.file(guildId), JSON.stringify(data, null, 2));
  }
  async setKeys(guildId, userId, { signingPub = null, recipientPub = null }) {
    const data = await this.load(guildId);
    const cur = data.keys[String(userId)] || {};
    if (signingPub) cur.signingPub = signingPub;
    if (recipientPub) cur.recipientPub = recipientPub;
    cur.updatedAt = new Date().toISOString();
    data.keys[String(userId)] = cur;
    await this.save(guildId, data);
    return cur;
  }
  async keysFor(guildId, userId) {
    const data = await this.load(guildId);
    return data.keys[String(userId)] || null;
  }
  async claimNonce(guildId, nonce, exp) {
    const data = await this.load(guildId);
    const now = Date.now();
    for (const [n, e] of Object.entries(data.claimed)) if (e < now) delete data.claimed[n];
    const hash = createHash('sha256').update(String(nonce)).digest('hex');
    if (data.claimed[hash]) throw new Error('that profile offer was already claimed — ask for a fresh QR');
    data.claimed[hash] = Number(exp) || now;
    await this.save(guildId, data);
    return true;
  }
}
