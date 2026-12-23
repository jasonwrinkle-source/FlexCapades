"use strict";
/* Phase 3 carve (2026-12-22): wire / session / collect / MCP
   binding / join / profile sync / config / flow extracted from
   the room module into 10h36-10h43. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const cloneJson = (v) => JSON.parse(JSON.stringify(v));
const M = (f, deps) =>
  require("../app/js/modules/" + f).create(deps || {});

const config = M("10h36-sentinel-config.js", {
  ui: { session: null }, cloneJson, validSeatId: () => true
});
const profile = M("10h37-sentinel-profile-sync.js", {
  ui: { session: null }, cloneJson, esc
});
const session = M("10h38-sentinel-session.js", {
  ui: { session: null },
  randId: (p) => p + "-1",
  defaultShareConsent: () => ({ audience: "private" }),
  cloneJson
});
const collect = M("10h39-sentinel-collect-agenda.js", {
  ui: { session: null, topicCatalogOverride: [{ id: "t1", label: "Topic One" }] },
  proposedTopicRecord: () => null,
  uniq: (a) => [...new Set(a)]
});
const join = M("10h40-sentinel-join.js", {
  ui: { session: null }, esc, status: () => {}
});
const wire = M("10h41-sentinel-wire.js", { ui: { session: null }, esc });
const flow = M("10h42-sentinel-flow.js", {
  ui: { session: null }, randId: (p) => p + "-1"
});
const mcp = M("10h43-sentinel-mcp-binding.js", {
  ui: { session: null, mcp: null }, status: () => {}
});

test("config: normalize rejects unknown keys, summary reads", () => {
  assert.equal(config.normalizeRoomConfig(null), null);
  assert.equal(config.normalizeRoomConfig({ nope: 1 }), null);
  const ok = config.normalizeRoomConfig({ facilitator_mode: "guide" });
  assert.equal(ok.facilitator_mode, "guide");
  assert.match(config.configSummaryText(ok), /facilitator guide/);
  assert.equal(config.configNeedsAllow({ facilitator_mode: "guide" }),
    false);
});

test("profile sync: entries round-trip, merge applies newer", () => {
  const entries = profile.syncEntriesFor(
    { t1: { give: 1 } }, { t1: { ts: 5 } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].topicId, "t1");
  const merged = profile.mergeSyncEntries({}, {}, entries);
  assert.deepEqual(merged.ratings.t1, { give: 1 });
  assert.equal(profile.devicePubFingerprint({ x: "a", y: "b" }), "a.b");
  assert.equal(profile.devicePubFingerprint(null), null);
});

test("session: constructor state, directOnly kinds, endPrivate", () => {
  const s = new session.Session("host");
  assert.equal(s.role, "host");
  assert.equal(s.me, "host-1");
  assert.deepEqual(s.members, {});
  assert.equal(typeof s.post, "function");
  assert.equal(typeof s.handle, "function");
  assert.equal(session.directOnly("whisper"), true);
  assert.equal(session.directOnly("focus"), false);
  s.key = {}; s.pair = {}; s.whispers = [1];
  session.endPrivateSession(s);
  assert.equal(s.key, null);
  assert.deepEqual(s.whispers, []);
});

test("collect: flank labels, topic label from catalog", () => {
  assert.deepEqual(collect.flankLabels(), ["Advocacy", "Receptivity"]);
  assert.equal(collect.topicLabel("t1"), "Topic One");
  assert.equal(collect.isMapTopic("t1"), true);
  assert.equal(collect.isMapTopic("nope"), false);
});

test("join: QR payload parse, bad payload rejected", () => {
  const parsed = join.parseRoomQrPayload(
    "https://capades.io/app.html#room=ABCD&k=abcdefghijklmnopqrst");
  assert.equal(parsed.code, "ABCD");
  assert.equal(join.parseRoomQrPayload(""), null);
  assert.equal(join.parseRoomQrPayload("not a room"), null);
});

test("wire: exported, no session needed to load", () => {
  assert.equal(typeof wire.wire, "function");
});

test("flow: markers expire, snapshot seq advances", () => {
  const s = { flowMarkers: {
    agreement: { at: Date.now(), band: "several" },
    tension: { at: Date.now() - 60 * 60 * 1000, band: "several" }
  }, flowQuestions: [], flowCommitments: [] };
  const live = flow.liveFlowMarkers(s);
  assert.ok(live.agreement);
  assert.equal(live.tension, undefined);
  assert.equal(flow.liveFlowMarkers(null), null);
  assert.equal(flow.flowSnapshot(s).seq, 1);
  assert.equal(flow.flowSnapshot(s).seq, 2);
});

test("mcp binding: error text, expired without binding", () => {
  assert.equal(mcp.mcpErrorText({ error: "boom" }, "fallback"), "boom");
  assert.equal(mcp.mcpErrorText(null, "fallback"), "fallback");
  assert.equal(typeof mcp.createMcpBinding, "function");
  assert.equal(typeof mcp.pollMcpOnce, "function");
});

test("bundle order + bodies moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const f of ["10h36-sentinel-config.js",
    "10h37-sentinel-profile-sync.js",
    "10h38-sentinel-session.js",
    "10h39-sentinel-collect-agenda.js",
    "10h40-sentinel-join.js",
    "10h41-sentinel-wire.js",
    "10h42-sentinel-flow.js",
    "10h43-sentinel-mcp-binding.js"])
    assert.equal(bundle.split('"' + f + '"').length - 1, 2, f);
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.match(room, /_sentinelConfigApi\.normalizeRoomConfig/);
  assert.match(room, /_sentinelProfileSyncApi\.mergeSyncEntries/);
  assert.match(room, /_sentinelSessionApi\.Session/);
  assert.match(room, /_sentinelCollectAgendaApi\.collectAgenda/);
  assert.match(room, /_sentinelJoinApi\.joinProfileOptions/);
  assert.match(room, /_sentinelWireApi\.wire/);
  assert.match(room, /_sentinelFlowApi\.sendFlow/);
  assert.match(room, /_sentinelMcpBindingApi\.createMcpBinding/);
  assert.doesNotMatch(room, /function normalizeRoomConfig\(/);
  assert.doesNotMatch(room, /function mergeSyncEntries\(/);
  assert.doesNotMatch(room, /function Session\(role\)/);
  assert.doesNotMatch(room, /Session\.prototype\.handle =/);
  assert.doesNotMatch(room, /function collectAgenda\(/);
  assert.doesNotMatch(room, /function joinProfileOptions\(/);
  assert.doesNotMatch(room, /function wire\(card, labels\)/);
  assert.doesNotMatch(room, /function sendFlow\(/);
  assert.doesNotMatch(room, /function createMcpBinding\(/);
  /* ix state and renderLive: live-core seam 10h55
     (2026-12-22). */
  const liveCore = fs.readFileSync(
    "app/js/modules/10h55a-sentinel-ix-cards.js", "utf8") +
    fs.readFileSync("app/js/modules/10h55-sentinel-live-core.js", "utf8");
  assert.match(liveCore, /var ixLocal = null, ixWaiting = null;/);
  assert.match(liveCore, /function renderLive\(force\)/);
  assert.doesNotMatch(room, /function renderLive\(force\)/);
});
