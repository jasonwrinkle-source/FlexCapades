import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProfileStore, parseProfileExport, canFetch } from '../src/profile.js';

const json = (o) => Buffer.from(JSON.stringify(o));
const quest = { app: 'capades', version: 17, skin: 'questcapades', profileName: 'Jason', ratings: { t1: {}, t2: {} } };
const sex = { app: 'capades', version: 17, skin: 'sexcapades', profileName: 'Jason', ratings: { t1: {} } };
const legacySex = { app: 'sexcapades', version: 16, profileName: 'Jason', ratings: { t1: {} } };
const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');

test('parse json export + reject junk', () => {
  const m = parseProfileExport(json(quest), 'jason.json');
  assert.equal(m.name, 'Jason'); assert.equal(m.ratingCount, 2); assert.equal(m.skin, 'questcapades');
  assert.throws(() => parseProfileExport(json({ hello: 1 }), 'x.json'), /not a valid/);
  assert.throws(() => parseProfileExport(json(quest), 'x.txt'), /must be/);
});

test('parse default .CapadesIO hypermap export (and .hypermap)', () => {
  const m = parseProfileExport(json(quest), 'Jason-Quest_2.CapadesIO');
  assert.equal(m.name, 'Jason'); assert.equal(m.ratingCount, 2);
  assert.equal(parseProfileExport(json(quest), 'Jason-Quest.hypermap').skin, 'questcapades');
  assert.throws(() => parseProfileExport(json({ app: 'capades', ratings: {} }), 'x.CapadesIO'), /not a valid/);
  assert.throws(() => parseProfileExport(Buffer.from('not json'), 'x.CapadesIO'), /does not parse/);
});

test('svg refused (scripting risk), png payload accepted', () => {
  const svg = Buffer.from(`<svg><metadata><sexcapades-profile>${JSON.stringify(quest)}</sexcapades-profile></metadata></svg>`);
  assert.throws(() => parseProfileExport(svg, 'p.svg'), /SVG not accepted/);
  const png = Buffer.concat([png1x1, Buffer.from(`sexcapades-profile:${Buffer.from(JSON.stringify(quest)).toString('base64')}`)]);
  assert.equal(parseProfileExport(png, 'p.png').name, 'Jason');
});

test('private scope: owner only; server scope: members; revoke works', async () => {
  const store = new ProfileStore(await mkdtemp(join(tmpdir(), 'prof-')));
  const rec = await store.save('g1', 'u1', { profileBuf: json(quest), profileName: 'j.json',
    pictureBuf: png1x1, pictureName: 'me.png', scope: 'private' });
  assert.equal(rec.pictureFile, null, 'picture embedded, no second file');
  assert.equal(rec.photoCount, 1);
  assert.equal(canFetch(rec, 'u1'), true);
  assert.equal(canFetch(rec, 'u2'), false);
  await store.setScope('g1', 'u1', 'server');
  const loaded = await store.load('g1', 'u1');
  assert.equal(canFetch(loaded, 'u2'), true);
  assert.equal(loaded.pictureBuf, null);
  const embedded = parseProfileExport(loaded.profileBuf, 'profile.capadesio').payload;
  assert.equal(embedded.photos.length, 1, 'avatar rides inside the one profile file');
  assert.match(embedded.photos[0].data, /^data:image\/png;base64,/);
  assert.equal((await store.listServerShared('g1')).length, 1);
  await store.setScope('g1', 'u1', 'private');
  assert.equal(canFetch(await store.load('g1', 'u1'), 'u2'), false);
  assert.equal(await store.remove('g1', 'u1'), true);
  assert.equal(await store.load('g1', 'u1'), null);
});

test('sex-map profile private-only on Discord', async () => {
  const store = new ProfileStore(await mkdtemp(join(tmpdir(), 'prof-')));
  await assert.rejects(store.save('g1', 'u1', { profileBuf: json(sex), profileName: 's.json', scope: 'server' }), /vanilla-law/);
  const rec = await store.save('g1', 'u1', { profileBuf: json(sex), profileName: 's.json', scope: 'private' });
  assert.equal(rec.scope, 'private');
  // Legacy export with no skin field is Sex-map: private-only too.
  await assert.rejects(store.save('g1', 'u2', { profileBuf: json(legacySex), profileName: 'Jason.CapadesIO', scope: 'server' }), /vanilla-law/);
  const legacy = await store.save('g1', 'u2', { profileBuf: json(legacySex), profileName: 'Jason.CapadesIO', scope: 'private' });
  assert.equal(legacy.skin, 'sexcapades'); assert.equal(legacy.profileFile, 'profile.capadesio');
});

test('selectable-skins bundle: kept whole, sex blocks server, skins filter drops maps', async () => {
  const fores = { app: 'capades', version: 17, skin: 'forescapades', profileName: 'Jason', ratings: { t9: {} } };
  const bundle = { app: 'capades-share', version: 1, kind: 'profile-bundle',
    skins: ['forescapades', 'sexcapades'], profiles: [fores, sex] };
  const m = parseProfileExport(json(bundle), 'Jason-bundle.CapadesIO');
  assert.deepEqual(m.skins, ['forescapades', 'sexcapades']);
  assert.equal(m.ratingCount, 2);
  const store = new ProfileStore(await mkdtemp(join(tmpdir(), 'prof-')));
  // Sex ticked in the bundle -> server scope refused, private fine.
  await assert.rejects(store.save('g1', 'u1', { profileBuf: json(bundle), profileName: 'b.CapadesIO', scope: 'server' }), /includes the Sex map/);
  const rec = await store.save('g1', 'u1', { profileBuf: json(bundle), profileName: 'b.CapadesIO',
    pictureBuf: png1x1, pictureName: 'me.png', scope: 'private' });
  assert.deepEqual(rec.skins, ['forescapades', 'sexcapades']);
  const storedBuf = (await store.load('g1', 'u1')).profileBuf;
  assert.ok(!storedBuf.toString('utf8').includes('forescapades\"') || storedBuf.toString('utf8').includes('capades-encrypted-profile'),
    'stored encrypted, not plaintext');
  const stored = parseProfileExport(storedBuf, 'profile.capadesio').payload;
  assert.equal(stored.profiles.length, 2, 'whole bundle stored, not first profile only');
  assert.ok(stored.profiles.every(pr => pr.photos.length === 1), 'avatar rides every map');
  // skins:fores drops Sex -> server scope allowed.
  const rec2 = await store.save('g1', 'u1', { profileBuf: json(bundle), profileName: 'b.CapadesIO', scope: 'server', skins: 'fores' });
  assert.deepEqual(rec2.skins, ['forescapades']);
  await assert.rejects(store.save('g1', 'u1', { profileBuf: json(bundle), profileName: 'b.CapadesIO', skins: 'dance' }), /none of those maps/);
});

test('encrypted export: round-trip, ciphertext only, view expiry refused', async () => {
  const { encryptProfilePayload, isEncryptedProfile } = await import('../src/profile.js');
  const env = encryptProfilePayload(sex, { skin: 'sexcapades' });
  assert.ok(isEncryptedProfile(env));
  assert.ok(!JSON.stringify(env).includes('ratings'), 'no plaintext ratings in envelope');
  const m = parseProfileExport(json(env), 'Jason.CapadesIO');
  assert.equal(m.name, 'Jason'); assert.equal(m.skin, 'sexcapades');
  const expired = encryptProfilePayload(sex, { skin: 'sexcapades', viewUntil: Date.now() - 1000 });
  assert.throws(() => parseProfileExport(json(expired), 'Jason.CapadesIO'), /view window has expired/);
  const tampered = { ...env, viewUntil: Date.now() + 999999 };
  assert.throws(() => parseProfileExport(json(tampered), 'Jason.CapadesIO'), /damaged/);
});

test('claim list records who got copies', async () => {
  const store = new ProfileStore(await mkdtemp(join(tmpdir(), 'prof-')));
  await store.save('g1', 'u1', { profileBuf: json(quest), profileName: 'j.json', scope: 'server' });
  await store.recordClaim('g1', 'u1', { userId: 'u2', via: 'discord-get' });
  await store.recordClaim('g1', 'u1', { userId: 'u3', via: 'qr-claim', label: 'Sync card' });
  const loaded = await store.load('g1', 'u1');
  assert.equal(loaded.claims.length, 2);
  assert.equal(loaded.claims[1].userId, 'u3');
  assert.equal(await store.remove('g1', 'u1'), true, 'revoke deletes stored copy');
});
