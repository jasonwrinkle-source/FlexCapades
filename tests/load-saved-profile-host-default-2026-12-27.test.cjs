"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const prereg = require("../app/js/modules/10h46b-sentinel-preregistration.js");

// Jason, 2026-12-27 (Responsa Stager screenshot): "Not recording"
// with Load saved profile greyed out. Each map is its own origin,
// so no saved profile exists on that map; the menu must say so
// and offer working doors, host creation under a real name must
// create the recording profile, and a derived console-only host
// seat must heal in-room once a profile is loaded/created.

const UUID = "00000000-0000-4000-8000-000000000042";

test("Load saved profile never greys out silently", () => {
  const menu = fs.readFileSync(
    "app/js/modules/09c-profile-storage-menu.js", "utf8");
  assert.doesNotMatch(menu, /choice\.disabled = ids\.length === 0/);
  assert.match(menu, /choice\.disabled = false/);
  assert.match(menu, /No saved profile on this map yet/);
  assert.match(menu, /Profiles saved on another map live there/);
  assert.match(menu, /"New profile", "newBlankProfile"/);
  assert.match(menu, /"Scan or Import", "importProfileChoice"/);
});

test("host creation under a real name creates the recording profile", () => {
  const start = fs.readFileSync(
    "app/js/modules/10h48-sentinel-start-lookup-join.js", "utf8");
  assert.match(start,
    /ensureOwnRecordingProfile\(s\.name,\s*\n\s*\{ createExplicit: !isGenericRoomName\(s\.name\) \}\)/);
});

function healApi(session, statuses) {
  const identity = { recording: true, pid: "p1", name: "Jason", uuid: UUID };
  const ui = { session, mcp: null };
  return prereg.create({
    UUID_RE: /^[0-9a-f-]{36}$/i,
    clearSharedMember: () => {},
    cloneJson: (x) => JSON.parse(JSON.stringify(x)),
    exchangeProfileSync: () => {},
    isConsoleOnly: (s) => !!(s && s.ratingParticipation === false),
    joinProfileOptions: () => [{ pid: "p1", name: "Jason", uuid: UUID }],
    loadSavedJoinProfile: async () => null,
    normalizeShareConsent: () => ({ audience: "group" }),
    postJoin: async () => {},
    rememberJoinProfilePid: () => {},
    rememberedJoinProfilePid: () => null,
    renderLive: () => {},
    roomCapGate: () => ({ allowed: true, alreadyCounted: true, cap: 5 }),
    roomCode: () => session.code,
    roomDisplayNameFor: (n) => n,
    stagedEntryCapKey: () => "",
    status: (m) => statuses.push(m),
    sxLocalStore: () => ({ get: () => null, set: () => {}, remove: () => {} }),
    syncPeers: () => {},
    thisDeviceEnrolled: async () => false,
    topicLabel: () => "",
    ui,
    ownProfileIdentity: () => identity,
    ensureOwnRecordingProfile: () => identity,
  });
}

function hostSession(extra) {
  return Object.assign({
    role: "host", code: "K7QX", me: "host-seat", name: "Guest",
    ratingParticipation: false, consoleOnlyExplicit: false,
    profileUuid: null, roomProfilePid: null, hostProfilePid: null,
    info: { hostConsoleOnly: true },
    members: { "host-seat": { id: "host-seat", name: "Guest",
      consoleOnly: true, profileUuid: null } },
    member(id) { return this.members[id]; },
    post: async () => ({ ok: true }),
    broadcastRoster: async () => {},
  }, extra || {});
}

test("derived console-only host heals when a profile appears", async () => {
  const statuses = [];
  const s = hostSession();
  const api = healApi(s, statuses);
  api.syncOwnIdentity(s);
  for (let i = 0; i < 20 && !s.ratingParticipation; i++)
    await new Promise((r) => setImmediate(r));
  assert.equal(s.ratingParticipation, true);
  assert.equal(s.hostProfilePid, "p1");
  assert.equal(s.profileUuid, UUID);
  assert.equal(s.info.hostConsoleOnly, false);
  assert.match(statuses.join(" "), /now rates as Jason/);
});

test("explicit console-only is honored, never healed over", async () => {
  const statuses = [];
  const s = hostSession({ consoleOnlyExplicit: true });
  const api = healApi(s, statuses);
  api.syncOwnIdentity(s);
  await new Promise((r) => setImmediate(r));
  assert.equal(s.ratingParticipation, false);
  assert.equal(s.hostProfilePid, null);
});
