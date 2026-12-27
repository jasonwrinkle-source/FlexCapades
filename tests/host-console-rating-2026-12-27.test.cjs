"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const binding = require("../app/js/modules/10h43-sentinel-mcp-binding.js");
const floor = require("../app/js/modules/10h52-sentinel-floor-actions.js");
const liveCore = require("../app/js/modules/10h55-sentinel-live-core.js");

// Host-console rating (2026-12-27): picking a Host profile (or
// going console only) after the Sage binding exists must sync
// to the server; the rating host is addressable; an explicit
// console-only pick survives refresh; live room_status host
// line overrides the copied prompt's initial host line.

const UUID = "00000000-0000-4000-8000-000000000042";

function bindingApi(ui, posts) {
  ui.mcpTransport = async (body) => {
    posts.push(body);
    return { ok: true, host_profile_uuid: body.host_profile_uuid };
  };
  return binding.create({
    ui,
    isConsoleOnly: (s) => !!(s && s.ratingParticipation === false),
    ownProfileIdentity: () => ({ recording: false, uuid: null }),
    persistMcpBinding: () => true,
    forwardFloorToMcp: () => Promise.resolve(null),
    forwardRatingStateToMcp: () => Promise.resolve(null),
    updateMcpPanel: () => {},
    status: () => {},
    facilitatorPreparationText: () => "prep",
    facilitatorLiveRulesText: () => "live",
    facilitatorReferenceText: () => "ref",
    mandatoryTopicSyncProtocol: () => "sync",
    reasonHighlightProtocol: () => "reasons",
    ghostProtocol: () => "ghost",
    taxoPolemicsProtocol: () => "taxo",
    liveConfigProtocolText: () => "config",
    richPromptContextText: () => "ctx",
  });
}

test("console-created binding syncs when host starts rating, and back", async () => {
  const s = { role: "host", ratingParticipation: false, profileUuid: null };
  const ui = { session: s, mcp: { bindingId: "room1", hostSecret: "x",
    bindingCode: "B", hostProfileUuid: null } };
  const posts = [];
  const api = bindingApi(ui, posts);
  // No change: deduped, no post.
  await api.syncHostProfileToMcp();
  assert.equal(posts.length, 0);
  // Host picks a profile in Stager mid-room.
  s.ratingParticipation = true; s.profileUuid = UUID;
  await api.syncHostProfileToMcp();
  assert.equal(posts.length, 1);
  assert.equal(posts[0].action, "host_profile");
  assert.equal(posts[0].host_profile_uuid, UUID);
  assert.equal(ui.mcp.hostProfileUuid, UUID);
  assert.equal(ui.mcp.pendingHostProfile, false);
  // Host goes console only again.
  s.ratingParticipation = false; s.profileUuid = null;
  await api.syncHostProfileToMcp();
  assert.equal(posts.length, 2);
  assert.equal(posts[1].host_profile_uuid, null);
  assert.equal(ui.mcp.hostProfileUuid, null);
});

test("rating host without a profile UUID never fakes console-only", async () => {
  const s = { role: "host", ratingParticipation: true, profileUuid: null };
  const ui = { session: s, mcp: { bindingId: "room1", hostSecret: "x",
    bindingCode: "B", hostProfileUuid: UUID } };
  const posts = [];
  const api = bindingApi(ui, posts);
  await api.syncHostProfileToMcp();
  assert.equal(posts.length, 0, "server claim untouched");
  assert.match(ui.mcp.hostProfileError, /no profile ID/);
});

test("prompt host line carries live room_status precedence both ways", () => {
  const ui = { session: null, mcp: null };
  const api = bindingApi(ui, []);
  const agenda = { topics: [{ id: "t1", label: "One" }] };
  const consolePrompt = api.mcpPromptText("B", "questcapades", agenda,
    { consoleOnly: true });
  assert.match(consolePrompt, /HOST CONSOLE ONLY \(at prompt copy time\)/);
  assert.match(consolePrompt, /PRECEDENCE: if room_status later reports the host device rates/);
  const ratingPrompt = api.mcpPromptText("B", "questcapades", agenda,
    { consoleOnly: false });
  assert.match(ratingPrompt, /HOST RATES \(at prompt copy time\)/);
  assert.match(ratingPrompt, /PRECEDENCE: if room_status later reports the host device console only/);
});

test("rating host seat is addressable; console host is not", () => {
  const api = floor.create({
    ui: {},
    isConsoleOnly: (s) => s.ratingParticipation === false,
    memberConsoleOnly: (s, id) => id === s.me
      ? s.ratingParticipation === false : !!s.members[id].consoleOnly,
    memberLabel: (s, m) => m.name,
    breakoutActive: () => false,
    ratingSurface: (s, id) => id,
    hostAssignmentOf: (s) => ({ hostSeatId: s.me, cohostSeatIds: [] }),
    orderedMemberIds: (s) => Object.keys(s.members),
    ownProfileDetails: () => ({}),
    normalizeShareConsent: () => ({ audience: "private", detailFields: [] }),
    sanitizeProfileDetails: (d) => d,
  });
  const mk = (rating) => ({
    role: "host", me: "host-seat", hostId: "host-seat", name: "Jason",
    ratingParticipation: rating, veil: false, info: null, share: null,
    members: {
      "host-seat": { id: "host-seat", name: "Jason", admitted: true,
        consoleOnly: !rating, profileUuid: rating ? UUID : null },
      "guest-1": { id: "guest-1", name: "Shel", admitted: true },
    },
  });
  assert.deepEqual(api.buildParticipantsSnapshot(mk(true)).addressable,
    ["Jason", "Shel"]);
  assert.deepEqual(api.buildParticipantsSnapshot(mk(false)).addressable,
    ["Shel"]);
  // Not-yet-claimed host (ratingParticipation null) stays out.
  const unclaimed = mk(true); unclaimed.ratingParticipation = null;
  unclaimed.members["host-seat"].consoleOnly = false;
  assert.deepEqual(api.buildParticipantsSnapshot(unclaimed).addressable,
    ["Shel"]);
});

async function restoreWith(rec, identity) {
  const ui = { session: null, _restoringRoom: true };
  const statuses = [];
  class Session {
    constructor(role) {
      this.role = role; this.me = "seat-0"; this.members = {}; this.posts = [];
    }
    member(id) {
      if (!this.members[id]) this.members[id] = { id };
      return this.members[id];
    }
    post(kind, msg) { this.posts.push({ kind, msg }); return Promise.resolve({ ok: true }); }
    startPolling() {}
    broadcastRoster() { return Promise.resolve(); }
  }
  const api = liveCore.create({
    Session, ui,
    ownProfileIdentity: () => identity,
    seatIdFor: () => ({ id: "host-seat" }),
    keyFromPhrase: async () => "key",
    relay: async () => ({ ok: true, last: 1, envelopes: [{ kind: "info" }] }),
    open: async () => ({ hostConsoleOnly: true, hostName: "Guest",
      questions: [], agenda: null }),
    normalizeAgenda: (a) => a, agendaQuestions: () => [],
    applyHostAssignment: () => {}, makeKeyPair: async () => ({}),
    exportPub: async () => "pub",
    cloneJson: (x) => JSON.parse(JSON.stringify(x)),
    defaultShareConsent: () => ({ audience: "group" }),
    syncRoomCapInfo: () => {}, sendShareSnapshot: () => {},
    postDoorState: async () => {}, postJoin: async () => {},
    restoreMcpBinding: () => {}, renderLive: () => {},
    status: (m) => statuses.push(m), clearActiveRoom: () => {},
    sxTimers: () => ({ setTimeout }),
  });
  api.restoreHostRoom(Object.assign(
    { code: "K7QX", phrase: "phrase", name: "Guest" }, rec));
  for (let i = 0; i < 20 && !statuses.length; i++)
    await new Promise((r) => setImmediate(r));
  return ui.session;
}

test("explicit console-only survives refresh; derived console heals", async () => {
  const ident = { recording: true, name: "Jason", uuid: UUID, pid: "p1" };
  const explicit = await restoreWith(
    { consoleOnly: true, consoleOnlyExplicit: true }, ident);
  assert.equal(explicit.ratingParticipation, false);
  assert.equal(explicit.consoleOnlyExplicit, true);
  assert.equal(explicit.profileUuid, null);
  assert.equal(explicit.info.hostConsoleOnly, true);
  const derived = await restoreWith({ consoleOnly: true }, ident);
  assert.equal(derived.ratingParticipation, true,
    "stale derived consoleOnly still heals (1251)");
  assert.equal(derived.profileUuid, UUID);
});

test("server host_profile action + room_status host line are wired", () => {
  const host = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8");
  assert.match(host, /function cap_host_profile\(/);
  assert.match(host, /\$action === 'host_profile'/);
  assert.match(host, /'host_profile', 'host_disconnect_facilitator'/);
  assert.match(host, /breakout_host_profile_forbidden/);
  const tools = fs.readFileSync(
    "site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8");
  assert.match(tools, /console only on that device: claims no rating profile/);
  assert.match(tools, /rates on the host device as an addressable participant/);
  const pre = fs.readFileSync(
    "app/js/modules/10h46b-sentinel-preregistration.js", "utf8");
  assert.doesNotMatch(pre, /disconnect and copy a fresh prompt/);
  assert.match(pre, /consoleOnlyExplicit = !on/);
});

test("host rates by default; disconnect result beside button (m157)", () => {
  const fs = require("fs");
  const start = fs.readFileSync("app/js/modules/10h48-sentinel-start-lookup-join.js", "utf8");
  assert.match(start, /Host rates by default \(Jason, 2026-12-27 m157\)/);
  assert.match(start, /hostIdent = ensureOwnRecordingProfile\(s\.name\)/);
  assert.match(start, /consoleOnlyExplicit: false/);
  const bind = fs.readFileSync("app/js/modules/10h43-sentinel-mcp-binding.js", "utf8");
  assert.match(bind, /data-room-mcp-disconnect-status/);
  assert.match(bind, /disconnectInFlight/);
  assert.match(bind, /8000/);
  for (const f of ["app/js/modules/10g0-cast-builder-group-builder.js",
                   "app/js/modules/10h31-sentinel-followup-mcp-render.js"]) {
    assert.match(fs.readFileSync(f, "utf8"), /data-room-mcp-disconnect-status/, f);
  }
});
