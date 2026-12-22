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
  assert.match(panels.headerPanel(host), /Room code/);
  const g = panels.headerPanel({ role: "guest", code: "ABCD",
    info: { hostName: "Jason" }, admitted: false });
  assert.match(g, /waiting for host approval/);
});

test("identity panel: lobby + roster for host", () => {
  const p = panels.identityPanel(host, { uuid: "u" }, {});
  assert.match(p.identityHtml, /<id>/);
  assert.match(p.lobbyHtml, /Room lobby/);
  assert.match(p.rosterHtml, /Live in this room/);
  assert.match(p.rosterHtml, /<members>/);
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
  assert.match(p.topicHtml, /start the first topic/);
  assert.match(p.topicHtml, /<overlay>/);
});

test("assembly panel: host controls first, guest door", () => {
  const parts = { identity: {}, controlsWasOpen: true,
    waitingCount: 0, headerHtml: "<h>", lobbyHtml: "",
    waitingHtml: "", pendingHtml: "", hostHtml: "",
    hostDetailsHtml: "", expectedHtml: "", rosterHtml: "<r>",
    receiptHtml: "", leaveHtml: "<leave>", topicHtml: "<t>",
    identityHtml: "<i>", bindingHtml: "", shareHtml: "",
    nudge: "<n>" };
  const h = panels.assemblePanel(host, parts);
  assert.ok(h.indexOf("Host room controls") <
    h.indexOf("<t>"));
  assert.match(h, /Voice setup/);
  assert.match(h, /data-room-audience-row/);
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
