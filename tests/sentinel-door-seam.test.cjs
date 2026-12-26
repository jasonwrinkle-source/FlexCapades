"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const doorModule = require("../app/js/modules/10h1-sentinel-door.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

// Seam 2 (2026-12-20): room cap / held at the door, extracted verbatim
// from 10h-sentinel-room.js behind create(deps). Fabricated deps stand
// in for the room-internal names; the pure cap logic is exercised
// directly, without a room session.
let stagedStub = [];
const door = doorModule.create({
  FREE_JOINERS: 5,
  WINDOW_JOINERS: 25,
  DOOR_HEARTBEAT_MS: 30000,
  UUID_RE: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  cloneJson: (x) => (x == null ? x : JSON.parse(JSON.stringify(x))),
  isGenericRoomName: (name) => !name || name === "Guest",
  loadPreregistered: () => [],
  loadPreregisteredForRoom: () => stagedStub,
  loadProfileDevices: () => ({}),
  publicExpectedGroup: (entries) => entries,
  savePreregistered: () => {},
  sha256Hex: async (text) => "tok:" + text,
});

const uuid = (n) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

test("seam 2 door: entitlement normalization", () => {
  assert.equal(door.normalizeRoomCapEntitlement(null), null);
  assert.equal(door.normalizeRoomCapEntitlement("nope"), null);
  // At or under the window tier is not a large-group entitlement.
  assert.equal(
    door.normalizeRoomCapEntitlement({ cap: 25, verified: true }), null);
  // Unverified claims do not raise the cap.
  assert.equal(door.normalizeRoomCapEntitlement({ cap: 40 }), null);
  assert.deepEqual(
    door.normalizeRoomCapEntitlement({ cap: 40.9, verified: true }),
    { cap: 40, tier: "large", expiresAt: null,
      label: "Church / large group" });
  assert.equal(
    door.normalizeRoomCapEntitlement(
      { cap: 40, tier: "large", expiresAt: 1000 }, 2000),
    null, "expired entitlement is refused");
  // Free default when no freemium/entitlement is present.
  const ent = door.roomCapEntitlement(
    { role: "host", code: "K7QX", info: null }, { staged: [] });
  assert.equal(ent.cap, 5);
  assert.equal(ent.tier, "free");
  assert.equal(ent.buyUrl, door.ROOM_CAP_BUY_URL);
});

test("seam 2 door: guestLimit interpolation between tiers", () => {
  assert.deepEqual(
    [5, 12, 25, 40, 99, 100, 250].map(door.guestLimit),
    [2, 3, 5, 8, 19, 20, 20]);
});

test("seam 2 door: staged/member cap keys", () => {
  assert.equal(door.stagedEntryCountsAsIndividual(
    { sourceClass: "archetype-reference" }), false);
  assert.equal(door.stagedEntryCountsAsIndividual(
    { sourceClass: "individual" }), true);
  assert.equal(door.stagedEntryCapKey(
    { sourceClass: "catalog-sample", profileUuid: uuid(1) }), null);
  assert.equal(door.stagedEntryCapKey(
    { profileUuid: uuid(1).toUpperCase() }), "uuid:" + uuid(1));
  assert.equal(door.stagedEntryCapKey({ entryId: "e1" }), "entry:e1");
  assert.equal(door.stagedEntryCapKey({ profileLocalId: "p1" }), "local:p1");
  assert.equal(door.stagedEntryCapKey({ name: "  Alex " }), "name:alex");
  assert.equal(door.memberCapKey("seat1", { consoleOnly: true }), null);
  assert.equal(door.memberCapKey("seat1", { capToken: "abc" }), "token:abc");
  assert.equal(door.memberCapKey("seat1", { profileUuid: uuid(2) }),
    "uuid:" + uuid(2));
  assert.equal(door.memberCapKey("seat1", {}), "seat:seat1");
});

test("seam 2 door: roomCapState/Gate hold the sixth distinct person", () => {
  const staged = [1, 2, 3, 4, 5].map((n) => ({ profileUuid: uuid(n) }));
  const s = { role: "host", code: "K7QX", members: {}, info: null,
              me: "host-seat", hostId: "host-seat" };
  const state = door.roomCapState(s, { staged });
  assert.equal(state.count, 5);
  assert.equal(state.cap, 5);
  assert.equal(state.full, true);
  const sixth = door.roomCapGate(s, { profileUuid: uuid(6) }, { staged });
  assert.equal(sixth.allowed, false);
  assert.equal(sixth.reason, "room-full");
  // A staged person (same profile, another device) is already counted.
  const again = door.roomCapGate(s, { profileUuid: uuid(3) }, { staged });
  assert.equal(again.allowed, true);
  assert.equal(again.alreadyCounted, true);
  // Console-only consumes no slot.
  const consoleOnly = door.roomCapGate(
    s, { consoleOnly: true, seatId: "host-seat" }, { staged });
  assert.equal(consoleOnly.allowed, true);
  assert.match(door.roomCapSummaryText(state), /Room full at 5/);
});

test("seam 2 door: guest limit on a staged roster", () => {
  const staged = [{ profileUuid: uuid(1) }];
  const s = { role: "host", code: "K7QX", info: null,
              me: "host-seat", hostId: "host-seat",
              members: {
                g1: { admitted: true, profileUuid: uuid(11) },
                g2: { admitted: true, profileUuid: uuid(12) },
              } };
  const gate = door.roomCapGate(
    s, { profileUuid: uuid(13), seatId: "g3" }, { staged });
  assert.equal(gate.roster, true);
  assert.equal(gate.guest, true);
  assert.equal(gate.guestCount, 2);
  assert.equal(gate.guestLimit, 2);
  assert.equal(gate.allowed, false);
  assert.equal(gate.reason, "guest-limit");
});

test("seam 2 door: admissionGate requires a named profile only with approval on", () => {
  stagedStub = [{ profileUuid: uuid(1) }];
  const s = { role: "host", code: "K7QX", info: { approval: true },
              me: "host-seat", hostId: "host-seat",
              members: {
                a: { admitted: false, profileUuid: uuid(1),
                     name: "(joining…)", authority: "enrolled" },
              } };
  const gate = door.admissionGate(s, "a", false);
  assert.equal(gate.allowed, false);
  assert.equal(gate.reason, "named-profile-required");
  stagedStub = [];
});

test("seam 2 door: capTokenForKey hashes code + key via dep", async () => {
  assert.equal(await door.capTokenForKey({ code: "K7QX" }, "uuid:x"),
    "tok:K7QX|uuid:x");
  assert.equal(await door.capTokenForKey({ code: "K7QX" }, null), null);
});

test("seam 2: bundle order and room re-exports unchanged", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h0-sentinel-helpers.js") <
            build.indexOf("10h1-sentinel-door.js"),
            "helpers load before the door module in the bundle");
  assert.ok(build.indexOf("10h1-sentinel-door.js") <
            build.indexOf("10h-sentinel-room.js"),
            "door module loads before the room module in the bundle");
  for (const name of ["normalizeRoomCapEntitlement", "roomCapEntitlement",
                      "stagedEntryCountsAsIndividual", "guestLimit",
                      "admissionGate", "inviteRosterMember", "roomCapState",
                      "roomCapGate", "roomCapSummaryText",
                      "maybePostDoorHeartbeat"]) {
    assert.equal(typeof room[name], "function", "room re-exports " + name);
  }
  assert.deepEqual([5, 25, 100].map(room.guestLimit),
                   [5, 25, 100].map(door.guestLimit));
  assert.equal(room.DOOR_HEARTBEAT_MS, 30000);
  assert.equal(room.FREE_JOINERS, 5);
});

test("default room: staged roster alone never holds a phone joiner (Jason 2026-12-25 21:35)", () => {
  stagedStub = [{ profileUuid: uuid(1) }, { profileUuid: uuid(2) }];
  const s = { role: "host", code: "K7QX", info: { approval: false },
              me: "host-seat", hostId: "host-seat",
              members: {
                "host-seat": { admitted: true, profileUuid: uuid(1), name: "Jason" },
                phone: { admitted: false, profileUuid: uuid(9),
                         name: "Guest", authority: "none" },
              } };
  const gate = door.admissionGate(s, "phone", false);
  assert.equal(gate.roster, true);
  assert.equal(gate.guest, true);
  assert.equal(gate.allowed, true, "guest joins straight in");
  assert.equal(gate.manual, false, "no manual admit step");
  stagedStub = [];
});

test("default room: duplicate same-profile device joins straight in", () => {
  stagedStub = [{ profileUuid: uuid(1) }];
  const s = { role: "host", code: "K7QX", info: { approval: false },
              me: "host-seat", hostId: "host-seat",
              members: {
                "host-seat": { admitted: true, profileUuid: uuid(1), name: "Jason" },
                phone: { admitted: false, profileUuid: uuid(1),
                         name: "Jason", authority: "none" },
              } };
  const gate = door.admissionGate(s, "phone", false);
  assert.equal(gate.allowed, true);
  assert.equal(gate.manual, false);
  stagedStub = [];
});
