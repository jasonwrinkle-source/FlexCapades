"use strict";
/* Phase 3 live panels seam (2026-12-22): header, identity,
   door, topic, assembly panels extracted from renderLive. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);
const stub = () => "";
const panels = require(
  "../app/js/modules/10h23-sentinel-live-panels.js").create({
    esc, canControlRoom: (s) => s.role === "host",
    roomShareCeiling: () => "group",
    identityLineHtml: () => "<id>", surfaceNotice: () => null,
    matchPreregistration: () => ({ status: "none" }),
    isConsoleOnly: () => false,
    publicExpectedGroup: () => [], loadPreregistered: () => [],
    duplicateProfileSeats: () => [],
    membersHtml: () => "<members>", isCohost: () => false,
    roomCapState: () => ({}), roomCapSummaryText: () => "cap",
    admissionGate: () => ({ allowed: true }),
    rosterInviteButton: stub,
    loadPreregisteredForRoom: () => [],
    stagedEntryCountsAsIndividual: () => true,
    syncConflictsHtml: stub, configSummaryText: () => "cfg",
    displayedTopicId: () => null, roomSkin: () => "quest",
    topicLabel: (id) => id, foreignTopicRecord: () => null,
    ensureForeignTopic: stub, groupOverlayHtml: () => "<overlay>",
    visualPanelHtml: () => "<visual>", reviewNavHtml: stub,
    isMapTopic: () => true, homeMapAddress: () => "x",
    sourcesDisclosureHtml: stub, speakerBarHtml: stub,
    proposedTopicPanelHtml: stub, ghostPanelHtml: stub,
    reasonPanelHtml: stub, mcpPanelHtml: () => "<mcp>",
    isBreakoutFacilitator: () => false,
    breakoutHtml: () => "<breakout>",
    identityDetailsHtml: stub, sharingScopeHtml: stub,
    bringAgentHtml: stub, voiceHtml: () => "<voice>",
    floorHtml: () => "<floor>", pulsePairHtml: () => "<pulse>",
    topicFinderHtml: stub, tabletopHtml: stub
  });
const host = { role: "host", code: "ABCD", phrase: "key",
  info: { approval: true }, members: {}, me: "a",
  admitted: true, agenda: null, questions: [], step: -1 };

test("header panel: host code/phrase, guest waiting", () => {
  const h = panels.headerPanel(host);
  assert.match(h, /data-room-session-qr-disclosure/);
  assert.match(h, /<strong[^>]*>ABCD<\/strong> · <strong>key<\/strong>/);
  const g = panels.headerPanel({ role: "guest", code: "ABCD",
    info: { hostName: "Jason" }, admitted: false });
  assert.match(g, /waiting for host approval/);
});

test("identity panel: lobby + roster for host", () => {
  const p = panels.identityPanel(host, { uuid: "u" }, {});
  assert.match(p.identityHtml, /<id>/);
  assert.match(p.lobbyHtml, /Room lobby/);
  assert.match(p.rosterHtml, /Needs attention \/ Recent speakers/);
  assert.match(p.rosterHtml, /<members>/);
  // Disclosed by default; Show all in Stager button
  // in the disclosure header (Jason, 2026-12-23 12:13).
  assert.match(p.rosterHtml,
    /data-room-live-disclosure open/,
    "Needs attention disclosed by default");
  const summary = p.rosterHtml.split("</summary>")[0];
  assert.match(summary,
    /data-room-all-people-stager>Show all in Stager<\/button>/,
    "Show all in Stager in disclosure header");
  assert.equal(p.rosterHtml.split(
    "Show all in Stager").length - 1, 1,
    "exactly one Show all in Stager");
});

test("door panel: waiting count + cap", () => {
  const s = { ...host, members: { a: { admitted: true },
    b: { admitted: false, name: "Bee" } } };
  const p = panels.doorPanel(s);
  assert.equal(p.waitingCount, 1);
  assert.match(p.waitingHtml, /Waiting at the door/);
  assert.equal(p.pendingHtml, "");
});

test("topic panel: no topic yet", () => {
  const p = panels.topicPanel(host);
  assert.equal(p.q2, null);
  assert.match(p.topicHtml, /Set the first topic/);
  assert.match(p.topicHtml, /<overlay>/);
});

test("assembly panel: host controls first, guest door", () => {
  const parts = { identity: {}, waitingCount: 0, headerHtml: "<h>", lobbyHtml: "",
    waitingHtml: "", pendingHtml: "", hostHtml: "",
    hostDetailsHtml: "", expectedHtml: "", rosterHtml: "<r>",
    receiptHtml: "", leaveHtml: "<leave>", topicHtml: "<t>",
    identityHtml: "<i>", bindingHtml: "", shareHtml: "",
    nudge: "<n>" };
  const h = panels.assemblePanel(host, parts);
  assert.ok(h.indexOf("data-room-host-live-strip") <
    h.indexOf("<t>"));
  assert.match(h, /Voice controls/);
  assert.match(h, /data-room-audience-row/);
  // Leave room beside Split into breakout groups
  // (Jason, 2026-12-23 00:23): immediately after the
  // breakout controls, exactly once, not in the
  // audience row.
  assert.equal(h.split("<leave>").length - 1, 1,
    "exactly one Leave room");
  assert.ok(h.indexOf("<breakout>") <
    h.indexOf("<leave>") &&
    h.indexOf("<leave>") < h.indexOf("<r>"),
    "Leave room right after breakout split controls");
  assert.ok(h.indexOf("<leave>") <
    h.indexOf("data-room-audience-row"),
    "Leave room not in audience row");
  // Split + Leave same line (Jason, 2026-12-23 12:13):
  // one safety-row wraps both.
  assert.match(h,
    /data-room-breakout-leave-row><breakout><leave><\/div>/,
    "Split into breakouts and Leave room same row");
  const guest = { role: "guest", admitted: false, info: {},
    members: {}, me: "b" };
  const g = panels.assemblePanel(guest, parts);
  assert.match(g, /data-room-door-waiting/);
  assert.match(g, /Waiting for the host to admit you/);
});

test("bundle order + body moved out of room", () => {
  const bundle = fs.readFileSync("app/data/build-bundle.py",
    "utf8");
  assert.equal(bundle.split(
    '"10h23-sentinel-live-panels.js"').length - 1, 2);
  const room = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  assert.match(fs.readFileSync(
    "app/js/modules/10h55-sentinel-live-core.js", "utf8"),
    /assemblePanel\(s, \{ identity: identity,/);
  assert.doesNotMatch(room, /Waiting at the door/);
  assert.doesNotMatch(room, /data-room-door-waiting/);
});
