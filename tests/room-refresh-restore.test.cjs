"use strict";
/* Seamless refresh restore (Jason, 2026-12-20): rejoining after
   a page refresh worked, but users should not need to. The
   active room record persists on-device at host-create and
   join-confirm, boot restores it, and leave/close clears it. */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const store = new Map();
global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
};
const room = require("../app/js/modules/10h-sentinel-room.js");

// Participant record round-trips with join choices intact.
assert.strictEqual(room.readActiveRoom(), null, "no record before join");
assert.ok(room.persistActiveRoom({
  code: "k7qx", role: "client", rawKey: "abc123",
  name: "Jason", profilePid: "p1", veil: true, privateChoice: false,
}));
const rec = room.readActiveRoom();
assert.strictEqual(rec.code, "K7QX");
assert.strictEqual(rec.role, "client");
assert.strictEqual(rec.rawKey, "abc123");
assert.strictEqual(rec.profilePid, "p1");
assert.strictEqual(rec.veil, true);

// Host record carries the phrase; a record without key material
// is refused, and clearing removes the restore path (leave/close).
assert.ok(room.persistActiveRoom({
  code: "AB2C", role: "host", phrase: "amber-cedar-lake-onyx", name: "Shel",
}));
assert.strictEqual(room.readActiveRoom().role, "host");
assert.strictEqual(room.persistActiveRoom({ code: "AB2C", role: "host" }), false,
  "no key material, no record");
room.clearActiveRoom();
assert.strictEqual(room.readActiveRoom(), null, "leave/close clears restore");

// Stale records expire instead of resurrecting ancient rooms.
store.set(room.ACTIVE_ROOM_KEY, JSON.stringify({
  v: 1, code: "K7QX", role: "client", rawKey: "abc123",
  ts: Date.now() - 8 * 24 * 3600 * 1000,
}));
assert.strictEqual(room.readActiveRoom(), null, "week-old record expires");

// Wiring pins: persist at host-create and join-confirm, restore
// at boot, clear on leave/close, loader treats a stored record
// as room intent so the pack loads before first paint settles.
/* Pins read the whole 10h family: the Dec 22 carves moved
   persist/restore/clear into seam modules (10h48/10h55/10h49);
   the shell alone no longer contains them. Same assertions. */
const { roomSource } = require("./helpers/family-source.cjs");
const roomSrc = roomSource();
assert.match(roomSrc, /persistActiveRoom\(\{ code: s\.code, role: "host"/,
  "host create persists");
assert.match(roomSrc, /persistActiveRoom\(\{ code: s\.code, role: "client"/,
  "join confirm persists");
assert.match(roomSrc, /buildUi\(\);\s*\n\s*restoreActiveRoom\(\);/,
  "boot restores");
assert.ok((roomSrc.match(/clearActiveRoom\(\);/g) || []).length >= 2,
  "leave and close clear");
assert.match(roomSrc, /opts\.restore/, "participant restore auto-confirms");
const loaderSrc = fs.readFileSync(path.join(__dirname,
  "../app/js/modules/01c-feature-loader.js"), "utf8");
assert.match(loaderSrc, /sxActiveRoom\.v1/,
  "loader loads room pack for refresh restore");

assert.match(roomSrc, /refreshJoinProfilePicker\(card\);[\s\S]{0,400}restoreActiveRoom\(\);\s*\n\s*maybeAutoJoinFromFragment/,
  "restore retries when the Session card is built (boot may precede it — host refresh, 2026-12-21)");
assert.ok(!/could not be restored[\s\S]{0,200}clearActiveRoom/.test(roomSrc),
  "transient restore failure keeps the record for retry");
assert.match(roomSrc, /return "Not connected\.";/,
  "Connect explanation lives in the tooltip, not inline (2026-12-21)");
assert.ok(!roomSrc.includes("then connect this room. Guests need only"),
  "duplicate connect wording combined into one tooltip");
console.log("room-refresh-restore: ok");
