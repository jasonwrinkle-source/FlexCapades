/* Sentinel room crypto/protocol unit tests (2026-12-16).
   Run: node tests/sentinel-room.test.cjs
   The two-browser behavioral check lives outside the repo harness;
   this file pins the sealing contract the relay depends on. */
"use strict";
const assert = require("node:assert");
const room = require("../app/js/modules/10h-sentinel-room.js");

(async () => {
  // Key phrase derives the same key on host and typed-code joiner.
  const hostKey = await room.keyFromPhrase("amber-cedar-lake-onyx", "K7QX");
  const joinKey = await room.keyFromPhrase("Amber-Cedar-Lake-Onyx", "K7QX");
  const env = await room.seal(hostKey, { name: "Alex", rating: { a: 40, b: null } });
  assert.ok(!env.ct.includes("Alex"), "ciphertext must not contain the name");
  const opened = await room.open(joinKey, env);
  assert.strictEqual(opened.name, "Alex");
  assert.strictEqual(opened.rating.a, 40);
  assert.strictEqual(opened.rating.b, null, "missing flank stays no-position, never neutral");

  // The short room code alone is not the key: wrong phrase cannot open.
  const wrong = await room.keyFromPhrase("amber-cedar-lake-ruby", "K7QX");
  await assert.rejects(() => room.open(wrong, env));

  // QR/link fragment key round-trips.
  const raw = await room.exportRoomKey(hostKey);
  const viaLink = await room.importRoomKey(raw);
  assert.strictEqual((await room.open(viaLink, env)).name, "Alex");

  // Host-only distribution: pairwise seal opens for host, not for a
  // third member who holds only the room key.
  const hostPair = await room.makeKeyPair();
  const clientPair = await room.makeKeyPair();
  const hostPub = await room.exportPub(hostPair);
  const clientPub = await room.exportPub(clientPair);
  const toHost = await room.pairwiseKey(clientPair.privateKey, hostPub);
  const profileEnv = await room.seal(toHost, { profile: { ratings: { q1: { a: -20, b: 65 } } } });
  await assert.rejects(() => room.open(hostKey, profileEnv), "room key must not open host-only payload");
  const hostSide = await room.pairwiseKey(hostPair.privateKey, clientPub);
  assert.strictEqual((await room.open(hostSide, profileEnv)).profile.ratings.q1.b, 65);

  // Codes/phrases have the promised shape.
  assert.match(room.roomCode(), /^[A-Z2-9]{4}$/);
  assert.match(room.keyPhrase(), /^[a-z]+-[a-z]+-[a-z]+-[a-z]+$/);
  assert.strictEqual(room.FREE_JOINERS, 5);

  console.log("sentinel-room: all crypto/protocol checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
