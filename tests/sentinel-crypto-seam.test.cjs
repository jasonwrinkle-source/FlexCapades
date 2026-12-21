"use strict";
/* Phase 3 seam 1 (2026-12-21): crypto + relay transport extracted
   to 10h8-sentinel-crypto.js. Behavior harness, not source pins:
   the satellite seals/opens on its own, and the room module
   re-exports the same functions so existing callers are unchanged. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const cryptoMod = require("../app/js/modules/10h8-sentinel-crypto.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const api = cryptoMod.create({
  b64u: helpers.b64u, unb64u: helpers.unb64u,
  RELAY_PATH: "api/relay.php",
  sxLocalStore: () => ({ get: () => null, set: () => {} })
});

test("phase3 seam1: phrase key seals and opens, wrong phrase fails", async () => {
  const hostKey = await api.keyFromPhrase("amber-cedar-lake-onyx", "K7QX");
  const joinKey = await api.keyFromPhrase("Amber-Cedar-Lake-Onyx", "K7QX");
  const env = await api.seal(hostKey, { name: "Alex", rating: { a: 40, b: null } });
  assert.ok(!env.ct.includes("Alex"));
  const opened = await api.open(joinKey, env);
  assert.equal(opened.name, "Alex");
  assert.equal(opened.rating.b, null, "missing flank stays no-position");
  const wrong = await api.keyFromPhrase("amber-cedar-lake-ruby", "K7QX");
  await assert.rejects(() => api.open(wrong, env));
  const raw = await api.exportRoomKey(hostKey);
  const viaLink = await api.importRoomKey(raw);
  assert.equal((await api.open(viaLink, env)).name, "Alex");
});

test("phase3 seam1: pairwise host-only seal, device pack/unpack", async () => {
  const hostPair = await api.makeKeyPair();
  const clientPair = await api.makeKeyPair();
  const toHost = await api.pairwiseKey(clientPair.privateKey, await api.exportPub(hostPair));
  const env = await api.seal(toHost, { secret: 65 });
  const hostSide = await api.pairwiseKey(hostPair.privateKey, await api.exportPub(clientPair));
  assert.equal((await api.open(hostSide, env)).secret, 65);

  const a = await api.deviceEndpoint();
  const b = await api.deviceEndpoint();
  const box = await api.devicePack(a, b.id, "card", "c1", 1, { text: "hi" });
  assert.equal((await api.deviceUnpack(b, a.id, "card", "c1", 1, box)).text, "hi");
  await assert.rejects(() => api.deviceUnpack(b, a.id, "card", "c1", 2, box));
  assert.match(await api.verificationCode(a.id, b.id), /^[0-9a-f]{4}( [0-9a-f]{4}){7}$/);
  assert.throws(() => api.publicPoint("not-a-key"));
});

test("phase3 seam1: room re-exports satellite functions; bundle order", () => {
  for (const name of ["keyFromPhrase", "seal", "open", "devicePack",
                      "openPrivateCards"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h8-sentinel-crypto.js") <
            build.indexOf("10h-sentinel-room.js"),
            "crypto satellite loads before the room module");
  assert.equal((build.match(/10h8-sentinel-crypto\.js/g) || []).length, 2,
               "registered in module order and sentinel pack");
});
