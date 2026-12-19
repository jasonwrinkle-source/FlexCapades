import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProfileStore, parseProfileExport, canFetch } from '../src/profile.js';

const json = (o) => Buffer.from(JSON.stringify(o));
const quest = { app: 'capades', skin: 'questcapades', profileName: 'Jason', ratings: { t1: {}, t2: {} } };
const sex = { app: 'capades', skin: 'sexcapades', profileName: 'Jason', ratings: { t1: {} } };
const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');

test('parse json export + reject junk', () => {
  const m = parseProfileExport(json(quest), 'jason.json');
  assert.equal(m.name, 'Jason'); assert.equal(m.ratingCount, 2);
  assert.throws(() => parseProfileExport(json({ hello: 1 }), 'x.json'), /not a Capades/);
  assert.throws(() => parseProfileExport(json(quest), 'x.txt'), /must be/);
});

test('parse svg-embedded payload', () => {
  const svg = Buffer.from(`<svg><metadata><sexcapades-profile>${JSON.stringify(quest)}</sexcapades-profile></metadata></svg>`);
  assert.equal(parseProfileExport(svg, 'p.svg').name, 'Jason');
});

test('private scope: owner only; server scope: members; revoke works', async () => {
  const store = new ProfileStore(await mkdtemp(join(tmpdir(), 'prof-')));
  const rec = await store.save('g1', 'u1', { profileBuf: json(quest), profileName: 'j.json',
    pictureBuf: png1x1, pictureName: 'me.png', scope: 'private' });
  assert.equal(rec.pictureFile, 'picture.png');
  assert.equal(canFetch(rec, 'u1'), true);
  assert.equal(canFetch(rec, 'u2'), false);
  await store.setScope('g1', 'u1', 'server');
  const loaded = await store.load('g1', 'u1');
  assert.equal(canFetch(loaded, 'u2'), true);
  assert.ok(loaded.pictureBuf.length > 0);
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
});
