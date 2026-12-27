"use strict";
/* Regression tests for m134/m135:
   - Unmissable host-phone signal banner for local-voice rooms (host is the doorbell).
   - Auto-clears when Sage calls room_status (picked_up: true).
   - Privacy locks: never leaks guest names/counts on lost/pulse signals or veiled floor holders.
   - Server poll exposes event_deliveries + event_subscriptions for host phone & Steward doorbell. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const livePanels = require("../app/js/modules/10h23-sentinel-live-panels.js");

function makePanels() {
  return livePanels.create({
    esc: s => String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;"),
    canControlRoom: s => s.role === "host",
    roomShareCeiling: () => "host",
    identityLineHtml: () => "",
    surfaceNotice: () => "",
    matchPreregistration: () => ({ status: "none" }),
    isConsoleOnly: () => false,
    publicExpectedGroup: () => null,
    loadPreregistered: () => [],
    duplicateProfileSeats: () => [],
    membersHtml: () => "",
    isCohost: () => false,
    roomCapState: () => ({}),
    roomCapSummaryText: () => "",
    admissionGate: () => ({}),
    rosterInviteButton: () => "",
    loadPreregisteredForRoom: () => [],
    stagedEntryCountsAsIndividual: () => false,
    syncConflictsHtml: () => "",
    configSummaryText: () => "",
    displayedTopicId: () => null,
    roomSkin: () => "teleocapades",
    topicLabel: () => "",
    foreignTopicRecord: () => null,
    ensureForeignTopic: () => null,
    groupOverlayHtml: () => "",
    visualPanelHtml: () => "",
    reviewNavHtml: () => "",
    isMapTopic: () => true,
    homeMapAddress: () => "",
    sourcesDisclosureHtml: () => "",
    speakerBarHtml: () => "",
    proposedTopicPanelHtml: () => "",
    ghostPanelHtml: () => "",
    reasonPanelHtml: () => "",
    mcpPanelHtml: () => "<p data-room-connect-ai-pointer>Connect chat AI</p>",
    isBreakoutFacilitator: () => false,
    breakoutHtml: () => "",
    identityDetailsHtml: () => "",
    sharingScopeHtml: () => "",
    bringAgentHtml: () => "",
    voiceHtml: () => "",
    discordQrPromptHtml: () => "",
    floorHtml: () => "",
    pulsePairHtml: () => "",
    topicFinderHtml: () => "",
    tabletopHtml: () => "",
  });
}

const BASE_PARTS = {
  identity: { name: "Jason", uuid: "u1", recording: true },
  waitingCount: 0,
  headerHtml: "<p>Header</p>",
  lobbyHtml: "",
  waitingHtml: "",
  pendingHtml: "",
  expectedHtml: "",
  rosterHtml: "",
  receiptHtml: "",
  leaveHtml: "",
  topicHtml: "<section>Topic</section>",
  identityHtml: "",
  bindingHtml: "",
  shareHtml: "",
  nudge: "",
};

test("m135: local-voice host phone renders unmissable doorbell banner at top of host live strip", () => {
  const api = makePanels();
  const now = Date.now();
  const s = {
    role: "host",
    code: "T7QX",
    info: { voiceScope: "local" },
    hostLostCueAt: now,
    _localLostAt: now,
    _localLostBand: "host",
    _localLostSeq: 1,
    _doorbellState: {
      roomCode: "TELEO7",
      lostSignal: { cue: true, band: "host", seq: 1, picked_up: false },
      pulseSignal: null,
      floor: { holder: { seatId: "seat-2", name: "SecretVeiledName", veiled: true }, seq: 2 },
      pendingCommentsCount: 2,
      pendingCommentsLatestId: "c-2",
      eventDeliveries: [{
        kind: "event_fired",
        event_id: "evt_1",
        event_name: "room.signal_lost",
        seq: 1,
        outcome: "no_matching_subscription",
      }],
      activeSubscriptions: 0,
    },
  };

  const html = api.assemblePanel(s, BASE_PARTS);
  assert.match(html, /data-room-host-signal-banner/);
  assert.match(html, /role="alert"/);
  assert.match(html, /aria-live="assertive"/);
  assert.match(html, /Local room \(no bot\) — you are the doorbell/);
  assert.match(html, /I’m lost signalled \(host — recap requested\)/);
  assert.match(html, /Floor claimed by anonymous participant/);
  assert.doesNotMatch(html, /SecretVeiledName/, "veiled floor holder name must NEVER leak");
  assert.match(html, /2 room messages waiting for Sage/);
  assert.match(html, /data-room-doorbell-copy/);
  assert.match(html, /Check room_status for room TELEO7/);
  // Must render BEFORE the MCP pointer / rest of host live strip so it is unmissable.
  assert.ok(
    html.indexOf("data-room-host-signal-banner") < html.indexOf("data-room-connect-ai-pointer"),
    "doorbell banner must sit at the very top of host live strip"
  );
});

test("m135: banner auto-clears when Sage calls room_status (picked_up: true) and never shows to guests", () => {
  const api = makePanels();
  const sPicked = {
    role: "host",
    code: "T7QX",
    info: { voiceScope: "local" },
    _doorbellState: {
      roomCode: "TELEO7",
      lostSignal: { cue: true, band: "host", seq: 1, picked_up: true },
      pulseSignal: { cue: true, seq: 2, picked_up: true },
      floor: { holder: null, seq: 0 },
      pendingCommentsCount: 0,
      eventDeliveries: [
        { kind: "event_fired", event_id: "evt_1", event_name: "room.signal_lost", seq: 1, outcome: "no_matching_subscription" },
        { kind: "event_fired", event_id: "evt_2", event_name: "room.signal_regained", seq: 1, outcome: "no_matching_subscription" },
      ],
      activeSubscriptions: 0,
    },
  };
  assert.doesNotMatch(api.assemblePanel(sPicked, BASE_PARTS), /data-room-host-signal-banner/);

  // Guest phone NEVER sees the host doorbell banner.
  const sGuest = {
    role: "guest",
    admitted: true,
    code: "T7QX",
    info: { voiceScope: "local" },
    lostCueAt: Date.now(),
    _localLostAt: Date.now(),
  };
  assert.doesNotMatch(api.assemblePanel(sGuest, BASE_PARTS), /data-room-host-signal-banner/);
});

test("m135: dismiss hides current signature and re-surfaces on newer signal; self-waking non-local room stays quiet", () => {
  const api = makePanels();
  const s = {
    role: "host",
    code: "T7QX",
    info: { voiceScope: "local" },
    _doorbellState: {
      roomCode: "TELEO7",
      lostSignal: { cue: true, band: "several", seq: 1, picked_up: false },
      pulseSignal: null,
      floor: null,
      pendingCommentsCount: 0,
      eventDeliveries: [],
      activeSubscriptions: 0,
    },
  };
  const h1 = api.assemblePanel(s, BASE_PARTS);
  const m = h1.match(/data-doorbell-sig="([^"]+)"/);
  assert.ok(m, "banner must expose signature for dismiss");

  // Dismiss current sig -> hidden.
  s._doorbellDismissedSig = m[1];
  assert.doesNotMatch(api.assemblePanel(s, BASE_PARTS), /data-room-host-signal-banner/);

  // Newer seq arrives -> re-surfaces immediately.
  s._doorbellState.lostSignal = { cue: true, band: "several", seq: 2, picked_up: false };
  assert.match(api.assemblePanel(s, BASE_PARTS), /data-room-host-signal-banner/);

  // Non-local room with active subscription + delivered event does not nag host.
  const sSelfWaking = {
    role: "host",
    code: "WORK",
    info: { voiceScope: "discord" },
    _doorbellState: {
      roomCode: "WORK01",
      lostSignal: { cue: true, band: "several", seq: 1, picked_up: false },
      pulseSignal: null,
      floor: null,
      pendingCommentsCount: 0,
      eventDeliveries: [
        { kind: "event_fired", event_id: "evt_w1", event_name: "room.signal_lost", seq: 1, outcome: "delivering" },
        { kind: "delivery_attempt", event_id: "evt_w1", event_name: "room.signal_lost", seq: 1, outcome: "delivered" },
      ],
      activeSubscriptions: 1,
    },
  };
  assert.doesNotMatch(api.assemblePanel(sSelfWaking, BASE_PARTS), /data-room-host-signal-banner/);
});

test("m135 contracts: PHP poll exposes event_deliveries + event_subscriptions, CSS styles banner, wire handles copy/dismiss", () => {
  const libEvents = fs.readFileSync(
    path.join(__dirname, "../site-tree/public_html/mcp-server/lib-events.php"), "utf8");
  const libHost = fs.readFileSync(
    path.join(__dirname, "../site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8");
  const css = fs.readFileSync(
    path.join(__dirname, "../app/css/components/03a-sentinel-gibberwear-layout-editor.css"), "utf8");
  const wire = fs.readFileSync(
    path.join(__dirname, "../app/js/modules/10h41-sentinel-wire.js"), "utf8");

  assert.match(libEvents, /function cap_events_active_subscriptions\(/);
  assert.match(libHost, /'event_deliveries'\s*=>\s*function_exists\('cap_events_recent_deliveries'\)/);
  assert.match(libHost, /'event_subscriptions'\s*=>\s*function_exists\('cap_events_active_subscriptions'\)/);
  assert.match(css, /\[data-room-host-signal-banner\]/);
  assert.match(css, /grid-column:1\/-1/);
  assert.match(wire, /\[data-room-doorbell-copy\]/);
  assert.match(wire, /\[data-room-doorbell-dismiss\]/);
});
