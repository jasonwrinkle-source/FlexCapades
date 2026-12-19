// Capades profile sharing via Steward — consent-scoped store.
// A member uploads their app profile export (JSON/PNG/SVG carrying the
// sexcapades-profile payload) plus an optional picture. Scopes mirror the
// app's sharing scopes: private = only the owner can fetch it back (device
// transfer), server = any server member can fetch it (whole-group share).
// Sex-map profiles may only be private: Discord surfaces stay vanilla.
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export const SCOPES = ['private', 'server'];
export const MAX_PROFILE_BYTES = 8 * 1024 * 1024;
export const MAX_PICTURE_BYTES = 8 * 1024 * 1024;

const PROFILE_EXTS = ['.json', '.png', '.svg'];
const PICTURE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

function extOf(name = '') {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i).toLowerCase();
}

// Extract the export payload object from JSON text or PNG/SVG bytes.
export function parseProfileExport(buf, filename = '') {
  const ext = extOf(filename);
  if (!PROFILE_EXTS.includes(ext)) throw new Error('profile file must be the app export: .json, .png, or .svg');
  if (buf.length > MAX_PROFILE_BYTES) throw new Error('profile file too large (8 MB max)');
  let payload = null;
  if (ext === '.json') {
    try { payload = JSON.parse(buf.toString('utf8')); } catch { throw new Error('profile JSON does not parse'); }
    // Share-envelope / multi-profile wrappers carry profiles[0].
    if (payload && !payload.ratings && Array.isArray(payload.profiles)) payload = payload.profiles[0];
  } else {
    const text = buf.toString('latin1');
    const marker = text.indexOf('sexcapades-profile:');
    const tag = text.match(/<sexcapades-profile>([\s\S]*?)<\/sexcapades-profile>/);
    try {
      if (tag) payload = JSON.parse(tag[1]);
      else if (marker >= 0) {
        const b64 = text.slice(marker + 'sexcapades-profile:'.length).match(/^[A-Za-z0-9+/=]+/)?.[0];
        payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      }
    } catch { payload = null; }
    if (!payload) throw new Error('no Capades profile payload found in that image — export it from the app first');
  }
  if (!payload || typeof payload !== 'object' || !('ratings' in payload || 'profileName' in payload || 'app' in payload)) {
    throw new Error('that file is not a Capades profile export');
  }
  return {
    name: String(payload.profileName || payload.name || 'Untitled profile').slice(0, 80),
    skin: String(payload.skin || payload.skinId || ''),
    app: String(payload.app || ''),
    ratingCount: payload.ratings ? Object.keys(payload.ratings).length : 0,
  };
}

export function validatePicture(buf, filename = '') {
  if (!PICTURE_EXTS.includes(extOf(filename))) throw new Error('picture must be .png, .jpg, .webp, or .gif');
  if (buf.length > MAX_PICTURE_BYTES) throw new Error('picture too large (8 MB max)');
  return true;
}

export function assertScopeAllowed(meta, scope) {
  if (!SCOPES.includes(scope)) throw new Error(`scope must be one of: ${SCOPES.join(', ')}`);
  const sexMap = /^sex/i.test(meta.skin) || meta.app === 'sexcapades' && /^sex/i.test(meta.skin);
  if (scope !== 'private' && sexMap) {
    throw new Error('vanilla-law: a Sex-map profile can only be shared privately (only you) on Discord');
  }
  return true;
}

// Who may fetch: owner always; server scope = any member of that guild.
export function canFetch(record, requesterId) {
  if (!record) return false;
  if (record.ownerId === requesterId) return true;
  return record.scope === 'server';
}

export class ProfileStore {
  constructor(root) { this.root = root; }
  dir(guildId, userId) { return join(this.root, String(guildId), String(userId)); }

  async save(guildId, userId, { profileBuf, profileName, pictureBuf = null, pictureName = '', scope = 'private' }) {
    const meta = parseProfileExport(profileBuf, profileName);
    assertScopeAllowed(meta, scope);
    if (pictureBuf) validatePicture(pictureBuf, pictureName);
    const dir = this.dir(guildId, userId);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    const profileFile = `profile${extOf(profileName)}`;
    await writeFile(join(dir, profileFile), profileBuf);
    let pictureFile = null;
    if (pictureBuf) {
      pictureFile = `picture${extOf(pictureName)}`;
      await writeFile(join(dir, pictureFile), pictureBuf);
    }
    const record = { ownerId: String(userId), guildId: String(guildId), scope,
      profileFile, pictureFile, ...meta, updatedAt: new Date().toISOString() };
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

  async listServerShared(guildId) {
    const base = join(this.root, String(guildId));
    let users = [];
    try { users = await readdir(base); } catch { return []; }
    const out = [];
    for (const u of users) {
      const r = await this.load(guildId, u);
      if (r && r.scope === 'server') out.push({ ownerId: r.ownerId, name: r.name, skin: r.skin, ratingCount: r.ratingCount, hasPicture: Boolean(r.pictureFile) });
    }
    return out;
  }
}
