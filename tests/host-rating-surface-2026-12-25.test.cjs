"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const liveCore = require("../app/js/modules/10h55-sentinel-live-core.js");
const doorModule = require("../app/js/modules/10h1-sentinel-door.js");

// Item 1 (Jason, 2026-12-25): the host computer rates as the
// selected Host / Recording-as profile; console-only only when
// none is selected. Regression: restoreHostRoom hardcoded
// ratingParticipation=false, so a refresh demoted the host to a
// non-rating console and Stager Host selection never flipped it.

const UUID = "00000000-0000-4000-8000-000000000042";

function fakeSessionClass() {
  return class Session {
    constructor(role) {
      this.role = role; this.me = "seat-0"; this.members = {};
      this.posts = [];
    }
    member(id) {
      if (!this.members[id]) this.members[id] = { id };
      return this.members[id];
    }
    post(kind, msg) { this.posts.push({ kind, msg }); return Promise.resolve({ ok: true }); }
    startPolling() {}
    broadcastRoster() { return Promise.resolve(); }
  };
}

async function restoreWith(identity) {
  const ui = { session: null, _restoringRoom: true };
  const statuses = [];
  const api = liveCore.create({
    Session: fakeSessionClass(),
    ui,
    ownProfileIdentity: () => identity,
    seatIdFor: () => ({ id: "host-seat" }),
    keyFromPhrase: async () => "key",
    relay: async () => ({ ok: true, last: 1,
      envelopes: [{ kind: "info" }] }),
    open: async () => ({ hostConsoleOnly: true, hostName: "Guest",
      questions: [], agenda: null }),
    normalizeAgenda: (a) => a,
    agendaQuestions: () => [],
    applyHostAssignment: () => {},
    makeKeyPair: async () => ({}),
    exportPub: async () => "pub",
    cloneJson: (x) => JSON.parse(JSON.stringify(x)),
    defaultShareConsent: () => ({ audience: "group" }),
    syncRoomCapInfo: () => {},
    sendShareSnapshot: () => {},
    postDoorState: async () => {},
    postJoin: async () => {},
    restoreMcpBinding: () => {},
    renderLive: () => {},
    status: (m) => statuses.push(m),
    clearActiveRoom: () => {},
    sxTimers: () => ({ setTimeout }),
  });
  api.restoreHostRoom({ code: "K7QX", phrase: "phrase", name: "Guest" });
  // Let the restore promise chain settle.
  for (let i = 0; i < 20 && !statuses.length; i++)
    await new Promise((r) => setImmediate(r));
  return { s: ui.session, statuses };
}

test("restored host rates as selected Recording-as profile", async () => {
  const { s, statuses } = await restoreWith(
    { recording: true, name: "Jason", uuid: UUID, pid: "p1" });
  assert.ok(s, "session restored");
  assert.equal(s.ratingParticipation, true);
  assert.equal(s.profileUuid, UUID);
  assert.equal(s.name, "Jason");
  assert.equal(s.info.hostConsoleOnly, false);
  assert.equal(s.info.hostName, "Jason");
  const self = s.members[s.me];
  assert.equal(self.consoleOnly, false);
  assert.equal(self.profileUuid, UUID);
  assert.equal(self.authority, "unverified");
  const infoPost = s.posts.find((p) => p.kind === "info");
  assert.equal(infoPost.msg.hostConsoleOnly, false);
  assert.match(statuses.join(" "), /You rate as Jason/);
});

test("restored host with no recording profile stays console-only", async () => {
  for (const identity of [
    { recording: false, reason: "none", name: "", uuid: null },
    { recording: false, reason: "sample", name: "Archetype", uuid: null },
  ]) {
    const { s } = await restoreWith(identity);
    assert.equal(s.ratingParticipation, false);
    assert.equal(s.profileUuid, null);
    assert.equal(s.info.hostConsoleOnly, true);
    assert.equal(s.members[s.me].consoleOnly, true);
    assert.equal(s.members[s.me].authority, "none");
  }
});

test("cap gate: console host flipping to rating is not double-counted", () => {
  const door = doorModule.create({
    FREE_JOINERS: 5, WINDOW_JOINERS: 25, DOOR_HEARTBEAT_MS: 30000,
    UUID_RE: /^[0-9a-f-]{36}$/i,
    cloneJson: (x) => x,
    isGenericRoomName: (n) => !n,
    loadPreregistered: () => [],
    loadPreregisteredForRoom: () => [],
    loadProfileDevices: () => ({}),
    publicExpectedGroup: (e) => e,
    savePreregistered: () => {},
    sha256Hex: async (t) => t,
  });
  const uuid = (n) =>
    "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
  // Full room: console host seat + 4 admitted = cap 5.
  const members = { "host-seat": { admitted: true, consoleOnly: true } };
  for (let i = 1; i <= 4; i++)
    members["g" + i] = { admitted: true, profileUuid: uuid(i) };
  const s = { role: "host", code: "K7QX", info: null,
              me: "host-seat", hostId: "host-seat", members };
  assert.equal(door.roomCapState(s, { staged: [] }).count, 5);
  const gate = door.roomCapGate(s,
    { profileUuid: uuid(42), seatId: "host-seat" },
    { staged: [], replaceSeatId: "host-seat" });
  assert.equal(gate.allowed, true,
    "same person already counted as the host seat");
  // A genuinely sixth distinct person is still held.
  const sixth = door.roomCapGate(s,
    { profileUuid: uuid(6), seatId: "g6" }, { staged: [] });
  assert.equal(sixth.allowed, false);
});

test("Stager Host selection flips the open room seat to rating", () => {
  const stager = fs.readFileSync(
    "app/js/modules/10g0-cast-builder-group-builder.js", "utf8");
  assert.match(stager, /function rateAsHostInOpenRoom\(profile\)/);
  assert.match(stager,
    /api\.setRatingParticipation\(true, profile\.id\)/);
  assert.match(stager, /rateAsHostInOpenRoom\(chosen/);
  assert.match(stager, /rateAsHostInOpenRoom\(newHost\)/);
  // Wiring passes the identity accessor restore depends on.
  const wiring = fs.readFileSync(
    "app/js/modules/10h59-sentinel-wiring-d.js", "utf8");
  assert.match(wiring, /ownProfileIdentity: ownProfileIdentity,\n\s+pairwiseKey/);
});

test("stale persisted consoleOnly does not block host rating (1251)", () => {
  const core = fs.readFileSync("app/js/modules/10h55-sentinel-live-core.js", "utf8");
  assert.doesNotMatch(core, /if \(rec\.consoleOnly !== true\)/);
  assert.match(core, /ignore stale rec\.consoleOnly/);
  const pre = fs.readFileSync("app/js/modules/10h46b-sentinel-preregistration.js", "utf8");
  assert.match(pre, /_rec\.consoleOnly = !on/);
});
