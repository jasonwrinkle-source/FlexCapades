"use strict";
/* P3 refactor tests: unified RoomStore (single source of truth for
   Stager 10g0 <-> Session 10h*), domain namespaces on sentinel API,
   and generated wiring freshness gate. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const roomStoreSingleton = require("../app/js/modules/01d-room-store.js");
const sentinelRoom = require("../app/js/modules/10h-sentinel-room.js");

const UUID_HOST = "00000000-0000-4000-8000-000000000042";
const UUID_GUEST = "00000000-0000-4000-8000-000000000099";

test("RoomStore: slice updates dedupe, increment version only on diff, filter subscribers", () => {
  const store = roomStoreSingleton.createRoomStore();
  assert.equal(store.getState().version, 0);
  assert.equal(store.getState().session.active, false);
  assert.equal(store.getState().occupancy.solo, true);

  const allEvents = [];
  const mcpEvents = [];
  const unsubAll = store.subscribe((next, _prev, changed, meta) => {
    allEvents.push({ v: next.version, changed, reason: meta && meta.reason });
  });
  const unsubMcp = store.subscribe((next, _prev, changed) => {
    mcpEvents.push({ v: next.version, changed, text: next.mcp.statusText });
  }, ["mcp"]);

  // Identical patch produces no notification.
  assert.equal(store.update({ session: { active: false } }, { reason: "noop" }), false);
  assert.equal(store.getState().version, 0);
  assert.equal(allEvents.length, 0);

  // Session update fires allEvents, not mcpEvents.
  assert.equal(store.update({ session: { active: true, code: "AB12", role: "host" } }, { reason: "open" }), true);
  assert.equal(store.getState().version, 1);
  assert.equal(allEvents.length, 1);
  assert.deepEqual(allEvents[0].changed, ["session"]);
  assert.equal(mcpEvents.length, 0);

  // MCP update fires both.
  assert.equal(store.update({ mcp: { hasBinding: true, canStop: true, statusText: "Sage: Claude connected" } }, { reason: "bind" }), true);
  assert.equal(store.getState().version, 2);
  assert.equal(mcpEvents.length, 1);
  assert.equal(mcpEvents[0].text, "Sage: Claude connected");

  unsubAll();
  unsubMcp();
  store.reset("cleanup");
  assert.equal(allEvents.length, 2);
  assert.equal(store.getState().session.active, false);
});

test("RoomStore: throwing subscriber never blocks sibling subscribers", () => {
  const store = roomStoreSingleton.createRoomStore();
  let siblingSaw = 0;
  store.subscribe(() => { throw new Error("boom"); });
  store.subscribe(() => { siblingSaw++; });
  store.update({ session: { active: true, code: "XY99" } });
  assert.equal(siblingSaw, 1);
});

test("m160 invariant: host consoleOnly vs rating profile stays unified across Session and Stager", () => {
  const store = roomStoreSingleton.createRoomStore();
  const seen = [];
  store.subscribe((next) => {
    seen.push({
      active: next.session.active,
      consoleOnly: next.hostSeat.consoleOnly,
      consoleOnlyExplicit: next.hostSeat.consoleOnlyExplicit,
      profilePid: next.hostSeat.profilePid,
      profileUuid: next.hostSeat.profileUuid,
      recording: next.hostSeat.recording,
    });
  }, ["session", "hostSeat"]);

  // 1. Host opens room rating as Jason.
  const ui = {
    session: {
      code: "H7K2", role: "host", me: "host-1", hostId: "host-1",
      name: "Jason", ratingParticipation: true, consoleOnlyExplicit: false,
      roomProfilePid: "p-jason", hostProfilePid: "p-jason", profileUuid: UUID_HOST,
      admitted: true,
      members: {
        "host-1": { id: "host-1", name: "Jason", admitted: true, consoleOnly: false, profileUuid: UUID_HOST },
      },
    },
    mcp: null,
  };
  store.syncFromSentinel(ui, {
    ownProfileIdentity: () => ({ pid: "p-jason", uuid: UUID_HOST, name: "Jason", recording: true }),
  }, "start-host");
  assert.equal(seen.length, 1);
  assert.equal(seen[0].consoleOnly, false);
  assert.equal(seen[0].recording, true);
  assert.equal(seen[0].profileUuid, UUID_HOST);

  // 2. Host switches to Console only (explicit) in Session: RoomStore immediately flips.
  ui.session.ratingParticipation = false;
  ui.session.consoleOnlyExplicit = true;
  ui.session.roomProfilePid = null;
  ui.session.hostProfilePid = null;
  ui.session.profileUuid = null;
  ui.session.members["host-1"].consoleOnly = true;
  ui.session.members["host-1"].profileUuid = null;
  store.syncFromSentinel(ui, {
    ownProfileIdentity: () => ({ pid: "p-jason", uuid: UUID_HOST, name: "Jason", recording: true }),
  }, "rating-participation");
  assert.equal(seen.length, 2);
  assert.equal(seen[1].consoleOnly, true);
  assert.equal(seen[1].consoleOnlyExplicit, true);
  assert.equal(seen[1].recording, false);
  assert.equal(seen[1].profileUuid, null);
  assert.equal(seen[1].profilePid, null);

  // 3. Host selects profile again in Stager -> RoomStore immediately reflects rating seat.
  ui.session.ratingParticipation = true;
  ui.session.consoleOnlyExplicit = false;
  ui.session.roomProfilePid = "p-jason";
  ui.session.profileUuid = UUID_HOST;
  ui.session.members["host-1"].consoleOnly = false;
  ui.session.members["host-1"].profileUuid = UUID_HOST;
  store.syncFromSentinel(ui, {
    ownProfileIdentity: () => ({ pid: "p-jason", uuid: UUID_HOST, name: "Jason", recording: true }),
  }, "rating-participation");
  assert.equal(seen.length, 3);
  assert.equal(seen[2].consoleOnly, false);
  assert.equal(seen[2].recording, true);
  assert.equal(seen[2].profileUuid, UUID_HOST);
});

test("m156 invariant: MCP bind, disconnectInFlight, aiDisconnected, and leaveRoom fan out immediately", () => {
  const store = roomStoreSingleton.createRoomStore();
  const mcpLog = [];
  store.subscribe((next) => {
    mcpLog.push({
      canStop: next.mcp.canStop,
      disconnectInFlight: next.mcp.disconnectInFlight,
      aiDisconnected: next.mcp.aiDisconnected,
      disconnectStatus: next.mcp.disconnectStatus,
      facilitatorName: next.mcp.facilitatorName,
      statusText: next.mcp.statusText,
    });
  }, ["mcp"]);

  const ui = {
    session: { code: "M5Q8", role: "host", me: "host-1", hostId: "host-1", members: {} },
    mcp: {
      bindingId: "room-m5q8", mcpRoomCode: "M5Q8-MCP", bound: true,
      stopped: false, aiDisconnected: false, disconnectInFlight: false,
      facilitator: { name: "Claude" }, disconnectStatus: "",
    },
  };
  store.syncFromSentinel(ui, {
    mcpStatusText: () => "Sage: Claude connected and syncing.",
    mcpStatusTip: () => "Tip",
  }, "mcp-bind");
  assert.equal(mcpLog.length, 1);
  assert.equal(mcpLog[0].canStop, true);
  assert.equal(mcpLog[0].facilitatorName, "Claude");

  // Disconnect in flight disables button and surfaces progress text.
  ui.mcp.disconnectInFlight = true;
  ui.mcp.disconnectStatus = "Disconnecting Claude…";
  store.syncFromSentinel(ui, {
    mcpStatusText: () => "Sage: Claude connected and syncing.",
  }, "mcp-disconnect-start");
  assert.equal(mcpLog.length, 2);
  assert.equal(mcpLog[1].canStop, true);
  assert.equal(mcpLog[1].disconnectInFlight, true);
  assert.equal(mcpLog[1].disconnectStatus, "Disconnecting Claude…");

  // Disconnect succeeds: canStop becomes false, aiDisconnected true, status preserved.
  ui.mcp.disconnectInFlight = false;
  ui.mcp.bound = false;
  ui.mcp.facilitator = null;
  ui.mcp.aiDisconnected = true;
  ui.mcp.disconnectStatus = "Claude disconnected.";
  store.syncFromSentinel(ui, {
    mcpStatusText: () => "AI disconnected. Room code unchanged.",
  }, "mcp-disconnect-done");
  assert.equal(mcpLog.length, 3);
  assert.equal(mcpLog[2].canStop, false);
  assert.equal(mcpLog[2].aiDisconnected, true);
  assert.equal(mcpLog[2].disconnectStatus, "Claude disconnected.");

  // Leave room resets session & MCP back to pre-room defaults.
  ui.session = null;
  ui.mcp = null;
  ui.leftRoomCode = "M5Q8";
  store.syncFromSentinel(ui, {}, "leave-room");
  assert.equal(store.getState().session.active, false);
  assert.equal(store.getState().session.leftRoomCode, "M5Q8");
  assert.equal(store.getState().mcp.canStop, false);
  assert.equal(store.getState().mcp.statusText, "Start room first.");
});

test("Occupancy slice flips solo -> group immediately when a second person is admitted", () => {
  const store = roomStoreSingleton.createRoomStore();
  const soloHistory = [];
  store.subscribe((next) => soloHistory.push(next.occupancy.solo), ["occupancy"]);

  const ui = {
    session: {
      code: "S0L0", role: "host", me: "host-1", hostId: "host-1",
      members: {
        "host-1": { id: "host-1", name: "Jason", admitted: true, consoleOnly: false, profileUuid: UUID_HOST },
      },
    },
  };
  store.syncFromSentinel(ui, {}, "solo-start");
  assert.equal(store.getState().occupancy.solo, true);
  assert.equal(store.getState().occupancy.admittedCount, 1);

  ui.session.members["guest-1"] = {
    id: "guest-1", name: "Shel", admitted: true, consoleOnly: false, profileUuid: UUID_GUEST,
  };
  store.syncFromSentinel(ui, {}, "guest-admitted");
  assert.equal(store.getState().occupancy.solo, false);
  assert.equal(store.getState().occupancy.admittedCount, 2);
  assert.deepEqual(soloHistory, [true, false]);
});

test("Sentinel exports unified roomStore + cohesive domain namespaces", () => {
  assert.equal(sentinelRoom.roomStore, roomStoreSingleton);
  assert.ok(sentinelRoom.domains);
  assert.equal(sentinelRoom.domains.store.roomStore, roomStoreSingleton);
  assert.equal(sentinelRoom.domains.store.ui, sentinelRoom._ui);
  assert.equal(sentinelRoom.domains.session.leaveRoom, sentinelRoom.leaveRoom);
  assert.equal(sentinelRoom.domains.session.roomOccupancy, sentinelRoom.roomOccupancy);
  assert.equal(sentinelRoom.domains.hostSeat.setRatingParticipation, sentinelRoom.setRatingParticipation);
  assert.equal(sentinelRoom.domains.hostSeat.isConsoleOnly, sentinelRoom.isConsoleOnly);
  assert.equal(sentinelRoom.domains.mcp.createMcpBinding, sentinelRoom.createMcpBinding);
  assert.equal(sentinelRoom.domains.mcp.stopMcpBinding, sentinelRoom.stopMcpBinding);
  assert.equal(sentinelRoom.domains.voice.voiceSetupHtml, sentinelRoom.voiceSetupHtml);
  assert.equal(sentinelRoom.domains.agenda.focusTopic, sentinelRoom.focusTopic);
  assert.equal(sentinelRoom.domains.breakout.startBreakout, sentinelRoom.startBreakout);

  // Stager (10g0) subscribes to RoomStore and renders console-only honestly.
  const stagerSrc = fs.readFileSync(
    path.join(__dirname, "..", "app/js/modules/10g0-cast-builder-group-builder.js"), "utf8");
  assert.match(stagerSrc, /window\.SX && window\.SX\.sxRoomStore/);
  assert.match(stagerSrc, /applyMcpFromStore\(\)/);
  assert.match(stagerSrc, /rsSub\.subscribe\(/);
  assert.match(stagerSrc, /Host \(console only\)/);
});

test("generate-sentinel-wiring.py --check stays fresh (no hand-edited drift in 10h56-10h60)", () => {
  const py = process.platform === "win32" ? "python" : "python3";
  const out = execFileSync(py, [path.join(__dirname, "..", "app/data/generate-sentinel-wiring.py"), "--check"], {
    encoding: "utf8",
  });
  assert.match(out, /check ok/);
});
