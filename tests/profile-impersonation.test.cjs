/* Profile impersonation patch (2026-12-19): profile ID is not
   authority; device keypair signs claims; only host-enrolled
   devices bind seats / take co-host preselect / inherit first.
   Run: node tests/profile-impersonation.test.cjs */
"use strict";
const assert = require("node:assert");
const store = {};
global.window = { SX: { sxInit: () => {} }, localStorage: {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
} };
const room = require("../app/js/modules/10h-sentinel-room.js");
const U = "123e4567-e89b-12d3-a456-426614174000";

(async () => {
  // Authority decision is pure and registry-based.
  assert.strictEqual(room.claimAuthority(U, null, {}), "unverified");
  assert.strictEqual(room.claimAuthority(U, "fp1", {}), "new-device");
  assert.strictEqual(room.claimAuthority(U, "fp1", { [U]: ["fp1"] }), "enrolled");
  assert.strictEqual(room.claimAuthority(null, "fp1", {}), "none");

  // Device identity signs; host verifies; tampering fails.
  const s = { code: "ROOM42", me: "guest-1", name: "Jason", profileUuid: U };
  const claim = await room.signProfileClaim(s);
  assert.ok(claim && claim.sig && claim.devicePub, "signed claim produced");
  const fp = await room.verifyProfileClaim("ROOM42", "guest-1",
    { name: "Jason", profileUuid: U, claim });
  assert.strictEqual(fp, room.devicePubFingerprint(claim.devicePub));
  assert.strictEqual(await room.verifyProfileClaim("ROOM42", "guest-2",
    { name: "Jason", profileUuid: U, claim }), null, "seat-bound: replay to another seat fails");
  assert.strictEqual(await room.verifyProfileClaim("OTHER1", "guest-1",
    { name: "Jason", profileUuid: U, claim }), null, "room-bound: replay to another room fails");
  const stale = Object.assign({}, claim, { ts: Date.now() - 60 * 60 * 1000 });
  assert.strictEqual(await room.verifyProfileClaim("ROOM42", "guest-1",
    { name: "Jason", profileUuid: U, claim: stale }), null, "stale claim fails");

  // Shared-copy attacker: same UUID, different (unenrolled) device.
  const loaded = [{ entryId: "listed-" + U, name: "Jason", profileUuid: U,
    source: "existing", sharingScope: "private", localOnly: true }];
  let m = room.matchPreregistration(loaded,
    { profileUuid: U, name: "Jason", authority: "new-device" });
  assert.strictEqual(m.status, "match-unconfirmed", "shared copy cannot bind the loaded seat");
  assert.match(m.warning, /not authority/);
  m = room.matchPreregistration(loaded,
    { profileUuid: U, name: "Jason", authority: "enrolled" });
  assert.strictEqual(m.status, "bound", "enrolled owner device binds");

  // Succession: unenrolled ID claimant never inherits ahead of a
  // plain admitted seat; enrolled claimant may.
  const sess = new room.Session("client");
  sess.me = "guest-plain";
  sess.members = {
    "host-1": { id: "host-1", name: "Host", admitted: true },
    "guest-claim": { id: "guest-claim", name: "Jason", admitted: true,
      profileUuid: U, authority: "new-device" },
    "guest-plain": { id: "guest-plain", name: "Pat", admitted: true },
  };
  assert.strictEqual(room.successorCandidate(sess, "host-1"), "guest-plain",
    "unenrolled claimant does not take over hosting");
  sess.members["guest-claim"].authority = "enrolled";
  assert.strictEqual(room.successorCandidate(sess, "host-1"), "guest-claim");

  // Enrollment persists host-locally.
  room.enrollProfileDevice(U, fp);
  assert.strictEqual(room.claimAuthority(U, fp, room.loadProfileDevices()), "enrolled");
  const fs = require("node:fs");
  const src = fs.readFileSync(__dirname + "/../app/js/modules/10h-sentinel-room.js", "utf8");
  assert.ok(src.includes("data-room-enroll-device"), "one-tap Enroll device button in roster");
  assert.ok(src.includes("enrollMemberDevice"), "enrollment method wired");
  console.log("profile-impersonation ok");
})().catch((e) => { console.error(e); process.exit(1); });
