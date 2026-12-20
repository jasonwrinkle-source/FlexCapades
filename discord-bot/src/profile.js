// Capades profile sharing via Steward — consent-scoped store.
// A member uploads their app profile export (.CapadesIO/.hypermap JSON —
// the app's default hypermap format — or PNG carrying the
// sexcapades-profile payload) plus an optional picture. SVG is refused:
// it can carry scripts. Scopes mirror the
// app's sharing scopes: private = only the owner can fetch it back (device
// transfer), server = any server member can fetch it (whole-group share).
// Sex-map profiles may only be private: Discord surfaces stay vanilla.
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Encrypted profile files (2026-12-19): exports are AES-GCM envelopes
// (app-held key, same taps on import). Steward decrypts only to
// validate/scope/avatar, and stores re-encrypted — never plaintext.
const FILE_KEY = createHash('sha256').update('capades-encrypted-profile-v1').digest();
function envelopeHeader(env) {
  const h = { app: env.app, version: env.version, kind: env.kind, alg: env.alg,
    skin: env.skin || '' };
  if (env.viewUntil) h.viewUntil = env.viewUntil;
  h.exportedAt = env.exportedAt;
  return h;
}
export function isEncryptedProfile(v) {
  return Boolean(v && v.app === 'capades-encrypted-profile'
    && v.kind === 'encrypted-profile' && typeof v.ciphertext === 'string');
}
export function decryptProfileEnvelope(env) {
  if (env.viewUntil && Date.now() > env.viewUntil)
    throw new Error('that shared profile view window has expired — ask its owner for a fresh share');
  const ct = Buffer.from(env.ciphertext, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', FILE_KEY, Buffer.from(env.iv, 'base64'));
  decipher.setAAD(Buffer.from(JSON.stringify(envelopeHeader(env)), 'utf8'));
  decipher.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([decipher.update(ct.subarray(0, ct.length - 16)), decipher.final()]);
  return JSON.parse(pt.toString('utf8'));
}
export function encryptProfilePayload(payload, { skin = '', viewUntil = 0 } = {}) {
  const header = { app: 'capades-encrypted-profile', version: 1,
    kind: 'encrypted-profile', alg: 'AES-GCM',
    skin: String(skin || payload.skin || '').toLowerCase() };
  if (viewUntil) header.viewUntil = viewUntil;
  header.exportedAt = new Date().toISOString();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', FILE_KEY, iv);
  cipher.setAAD(Buffer.from(JSON.stringify(header), 'utf8'));
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return { ...header, iv: iv.toString('base64'),
    ciphertext: Buffer.concat([ct, cipher.getAuthTag()]).toString('base64') };
}

export const SCOPES = ['private', 'server'];
export const MAX_PROFILE_BYTES = 8 * 1024 * 1024;
export const MAX_PICTURE_BYTES = 8 * 1024 * 1024;

const PROFILE_EXTS = ['.capadesio', '.hypermap', '.json', '.png'];
const JSON_EXTS = ['.capadesio', '.hypermap', '.json'];
const PICTURE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

function extOf(name = '') {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i).toLowerCase();
}

// Extract the export payload object from .CapadesIO/JSON text or PNG bytes.
// Mirrors the app's own payload check (sxIsProfilePayload): app is
// capades/sexcapades, version 16/17, ratings object required. A selectable-
// skins share bundle (capades-share) wraps profiles[] — one skin-tagged
// profile per map the owner chose to include (current skin checked by
// default in the app; Sex only if they were on it or ticked it). The whole
// bundle is kept, never just the first profile.
export function parseProfileExport(buf, filename = '') {
  const ext = extOf(filename);
  if (!PROFILE_EXTS.includes(ext)) throw new Error('profile file must be the app export: .CapadesIO, .json, or .png (SVG not accepted)');
  if (buf.length > MAX_PROFILE_BYTES) throw new Error('profile file too large (8 MB max)');
  let payload = null;
  if (JSON_EXTS.includes(ext)) {
    try { payload = JSON.parse(buf.toString('utf8')); } catch { throw new Error('profile file does not parse as JSON'); }
  } else {
    const text = buf.toString('latin1');
    const marker = text.indexOf('sexcapades-profile:');
    try {
      if (marker >= 0) {
        const b64 = text.slice(marker + 'sexcapades-profile:'.length).match(/^[A-Za-z0-9+/=]+/)?.[0];
        payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      }
    } catch { payload = null; }
    if (!payload) throw new Error('no Capades profile payload found in that image — export it from the app first');
  }
  let viewUntil = 0;
  if (isEncryptedProfile(payload)) {
    viewUntil = payload.viewUntil || 0;
    try { payload = decryptProfileEnvelope(payload); }
    catch (e) { throw new Error(e.message.includes('view window') ? e.message
      : 'that encrypted profile file is damaged or incomplete'); }
  }
  const bundle = payload && !payload.ratings && Array.isArray(payload.profiles)
    && ['capades-share', 'sexcapades-share'].includes(payload.app) ? payload : null;
  const profiles = bundle ? bundle.profiles : [payload];
  if (!profiles.length || profiles.some(pr => !pr || typeof pr !== 'object'
      || !['capades', 'sexcapades'].includes(pr.app)
      || ![16, 17].includes(pr.version)
      || !pr.ratings || typeof pr.ratings !== 'object' || Array.isArray(pr.ratings))) {
    throw new Error('that file is not a valid current Capades profile export');
  }
  const skins = profiles.map(pr => String(pr.skin || pr.skinId || 'sexcapades').toLowerCase());
  return {
    name: String(profiles[0].profileName || profiles[0].name || 'Untitled profile').slice(0, 80),
    // Legacy profiles carry no skin field and are Sex-map by definition
    // (app's sxCheckSkinCompatibility) — default so vanilla-law holds.
    skin: skins[0],
    skins,
    profileIds: profiles.map(pr => String(pr.profileUuid || pr.identity?.id || '')).filter(Boolean),
    bundle: Boolean(bundle), viewUntil,
    app: String(payload.app || ''),
    ratingCount: profiles.reduce((n, pr) => n + Object.keys(pr.ratings).length, 0),
    photoCount: Math.max(...profiles.map(pr => Array.isArray(pr.photos) ? pr.photos.length : 0)),
    payload,
    profiles,
  };
}

export function validatePicture(buf, filename = '') {
  if (!PICTURE_EXTS.includes(extOf(filename))) throw new Error('picture must be .png, .jpg, .webp, or .gif');
  if (buf.length > MAX_PICTURE_BYTES) throw new Error('picture too large (8 MB max)');
  return true;
}

const PICTURE_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

// Avatar/images transport: fold the picture INTO the profile payload
// photos[] (first = avatar/center photo) so one .CapadesIO file
// carries everything and app import attaches it automatically —
// no second file, no manual set-picture step on the phone.
export function embedPicture(profileBuf, profileName, pictureBuf, pictureName) {
  validatePicture(pictureBuf, pictureName);
  const meta = parseProfileExport(profileBuf, profileName);
  const payload = meta.payload;
  const data = `data:${PICTURE_MIME[extOf(pictureName)]};base64,${pictureBuf.toString('base64')}`;
  if (data.length > 6_400_000) throw new Error('picture too large to embed in the profile (about 4.8 MB max) — shrink it and share again');
  // Avatar rides every map in the bundle so each skin's record shows it.
  for (const pr of meta.profiles) {
    const existing = (Array.isArray(pr.photos) ? pr.photos : [])
      .filter(ph => ph && typeof ph.data === 'string' && ph.data !== data);
    pr.photos = [{ data, width: 512, height: 512, cropX: 0.5, cropY: 0.5,
      cropZoom: 1, cropRotation: 0, cropReady: true, manualCrop: false },
      ...existing].slice(0, 8);
  }
  return { buf: Buffer.from(JSON.stringify(payload), 'utf8'),
    name: 'profile.capadesio', photoCount: meta.profiles[0].photos.length };
}

export function assertScopeAllowed(meta, scope) {
  if (!SCOPES.includes(scope)) throw new Error(`scope must be one of: ${SCOPES.join(', ')}`);
  const skins = meta.skins || [meta.skin || 'sexcapades'];
  if (scope !== 'private' && skins.some(sk => /^sex/i.test(sk))) {
    throw new Error('vanilla-law: this bundle includes the Sex map, so it can only be shared privately (only you) on Discord — re-export without Sex ticked for server scope');
  }
  return true;
}

// Who may fetch: owner always; server scope = any member of that guild.
export function canFetch(record, requesterId) {
  if (!record) return false;
  if (record.ownerId === requesterId) return true;
  return record.scope === 'server';
}

// Optional /profile share skins: fores,quest — keep only those maps from
// a bundle (prefix or full skin id). Selection normally happens in the
// app export dialog; this is the second chance to drop a map (e.g. Sex)
// before it reaches the server.
export function filterBundleSkins(buf, filename, skinsOpt) {
  if (!skinsOpt) return buf;
  const wanted = String(skinsOpt).split(/[\s,]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!wanted.length) return buf;
  const meta = parseProfileExport(buf, filename);
  const keep = meta.profiles.filter((pr, i) => wanted.some(w =>
    meta.skins[i] === w || meta.skins[i].startsWith(w)));
  if (!keep.length) throw new Error(`none of those maps are in this file (it has: ${meta.skins.join(', ')})`);
  if (keep.length === meta.profiles.length) return buf;
  const out = keep.length === 1 ? keep[0]
    : { app: 'capades-share', version: 1, kind: 'profile-bundle',
        skins: keep.map(pr => String(pr.skin || 'sexcapades').toLowerCase()), profiles: keep };
  return Buffer.from(JSON.stringify(out), 'utf8');
}

export class ProfileStore {
  constructor(root) { this.root = root; }
  dir(guildId, userId) { return join(this.root, String(guildId), String(userId)); }

  async save(guildId, userId, { profileBuf, profileName, pictureBuf = null, pictureName = '', scope = 'private', skins = '' }) {
    profileBuf = filterBundleSkins(profileBuf, profileName, skins);
    const meta = parseProfileExport(profileBuf, profileName);
    assertScopeAllowed(meta, scope);
    if (pictureBuf) validatePicture(pictureBuf, pictureName);
    const dir = this.dir(guildId, userId);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    let storedBuf = profileBuf, profileFile = `profile${extOf(profileName)}`;
    const pictureFile = null;
    if (pictureBuf) {
      const embedded = embedPicture(profileBuf, profileName, pictureBuf, pictureName);
      storedBuf = embedded.buf; profileFile = embedded.name;
      meta.photoCount = embedded.photoCount;
    }
    // Store encrypted, whatever arrived: plaintext legacy uploads are
    // encrypted here; picture embedding already produced plaintext.
    const finalMeta = parseProfileExport(storedBuf, profileFile);
    storedBuf = Buffer.from(JSON.stringify(encryptProfilePayload(finalMeta.payload,
      { skin: finalMeta.skin, viewUntil: finalMeta.viewUntil })), 'utf8');
    profileFile = 'profile.capadesio';
    await writeFile(join(dir, profileFile), storedBuf);
    const { payload, profiles, ...metaClean } = meta;
    const record = { ownerId: String(userId), guildId: String(guildId), scope,
      profileFile, pictureFile, ...metaClean, updatedAt: new Date().toISOString() };
    await writeFile(join(dir, 'meta.json'), JSON.stringify(record, null, 2));
    return record;
  }

  async load(guildId, userId) {
    try {
      const dir = this.dir(guildId, userId);
      const record = JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'));
      record.profileBuf = await readFile(join(dir, record.profileFile));
      record.pictureBuf = record.pictureFile ? await readFile(join(dir, record.pictureFile)) : null;
      return record;
    } catch { return null; }
  }

  // Claim list: who got copies of the stored profile (get/claim/offer).
  async recordClaim(guildId, ownerId, claim) {
    const record = await this.load(guildId, ownerId);
    if (!record) return null;
    const { profileBuf, pictureBuf, ...meta } = record;
    meta.claims = [...(meta.claims || []),
      { at: new Date().toISOString(), ...claim }].slice(-200);
    await writeFile(join(this.dir(guildId, ownerId), 'meta.json'), JSON.stringify(meta, null, 2));
    return meta.claims;
  }

  async setScope(guildId, userId, scope) {
    const record = await this.load(guildId, userId);
    if (!record) throw new Error('no profile stored yet — /profile share first');
    assertScopeAllowed(record, scope);
    const { profileBuf, pictureBuf, ...meta } = record;
    meta.scope = scope;
    meta.updatedAt = new Date().toISOString();
    await writeFile(join(this.dir(guildId, userId), 'meta.json'), JSON.stringify(meta, null, 2));
    return meta;
  }

  async remove(guildId, userId) {
    const existed = await this.load(guildId, userId);
    await rm(this.dir(guildId, userId), { recursive: true, force: true });
    return Boolean(existed);
  }

  // Find a stored profile by profile ID + skin for a QR offer claim.
  // The offer signature + registered signing key (checked by caller)
  // authorize release; the ID alone never does.
  async findByProfileId(guildId, profileId, skin) {
    const base = join(this.root, String(guildId));
    let users = [];
    try { users = await readdir(base); } catch { return null; }
    for (const u of users) {
      const r = await this.load(guildId, u);
      if (!r) continue;
      const skins = r.skins || [r.skin];
      if ((r.profileIds || []).includes(String(profileId))
          && skins.some(sk => sk === String(skin).toLowerCase() || sk.startsWith(String(skin).toLowerCase()))) return r;
    }
    return null;
  }

  async listServerShared(guildId) {
    const base = join(this.root, String(guildId));
    let users = [];
    try { users = await readdir(base); } catch { return []; }
    const out = [];
    for (const u of users) {
      const r = await this.load(guildId, u);
      if (r && r.scope === 'server') out.push({ ownerId: r.ownerId, name: r.name, skin: r.skin, skins: r.skins || [r.skin], ratingCount: r.ratingCount, hasPicture: Boolean(r.pictureFile || r.photoCount) });
    }
    return out;
  }
}

// Avatar thumbnail for Discord embeds: first photo of the first profile
// in the stored export (avatar rides photos[0]), as a file buffer.
// Returns null when the profile carries no picture.
export function extractAvatar(profileBuf, profileName = 'profile.capadesio') {
  try {
    const meta = parseProfileExport(profileBuf, profileName);
    for (const pr of meta.profiles) {
      const photo = (Array.isArray(pr.photos) ? pr.photos : [])
        .find(ph => ph && typeof ph.data === 'string' && ph.data.startsWith('data:image/'));
      if (!photo) continue;
      const m = photo.data.match(/^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!m) continue;
      const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
      return { buf: Buffer.from(m[3], 'base64'), name: `avatar.${ext}`, mime: m[1] };
    }
  } catch { /* no avatar */ }
  return null;
}
