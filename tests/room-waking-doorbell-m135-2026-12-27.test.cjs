"use strict";
/* Regression tests for m134/m135:
   - Unmissable host-phone signal banner for local-voice rooms (host is the doorbell).
   - Pickup is not proof of recap: banner persists 2 min past
     picked_up_at, then clears (legacy picked_up with no stamp clears).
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
      activeSubscriptionEvents: ["room.signal_lost"],
    },
  };
  assert.doesNotMatch(api.assemblePanel(sSelfWaking, BASE_PARTS), /data-room-host-signal-banner/);
});

test("I'm-lost 2026-12-27: banner persists past pickup, any-sub does not cover, skipped delivery surfaces", () => {
  const api = makePanels();
  const now = Date.now();
  const base = (db, scope) => ({
    role: "host", code: "T7QX",
    info: { voiceScope: scope || "local" },
    _doorbellState: Object.assign({
      roomCode: "TELEO7", lostSignal: null, pulseSignal: null,
      floor: null, pendingCommentsCount: 0, eventDeliveries: [],
      activeSubscriptions: 0, activeSubscriptionEvents: [],
    }, db),
  });

  // Picked up just now: banner persists with recap-due wording.
  let html = api.assemblePanel(base({
    lostSignal: { cue: true, band: "host", seq: 3, picked_up: true,
      picked_up_at_ts: Math.floor(now / 1000) },
  }), BASE_PARTS);
  assert.match(html, /data-room-host-signal-banner/);
  assert.match(html, /picked up by Sage \(host\) — spoken recap should follow now/);

  // Picked up beyond the grace window: cleared.
  html = api.assemblePanel(base({
    lostSignal: { cue: true, band: "host", seq: 3, picked_up: true,
      picked_up_at_ts: Math.floor(now / 1000) - 121 },
  }), BASE_PARTS);
  assert.doesNotMatch(html, /data-room-host-signal-banner/);

  // Client-stamped pickup (older server, no picked_up_at) persists too.
  html = api.assemblePanel(base({
    lostSignal: { cue: true, band: "several", seq: 4, picked_up: true },
    lostPickedUpSeq: 4, lostPickedUpAtClient: now,
  }), BASE_PARTS);
  assert.match(html, /picked up by Sage \(several — no names\)/);

  // Non-local: a floor-only subscription does NOT cover a lost cue.
  html = api.assemblePanel(base({
    lostSignal: { cue: true, band: "several", seq: 5, picked_up: false },
    activeSubscriptions: 1,
    activeSubscriptionEvents: ["room.floor_claimed"],
  }, "discord"), BASE_PARTS);
  assert.match(html, /data-room-host-signal-banner/);
  assert.match(html, /I’m lost signalled \(several — no names\)/);

  // Non-local: floor claim covered by its own subscription stays quiet.
  html = api.assemblePanel(base({
    floor: { holder: { seatId: "s2", name: "Ana" }, seq: 2 },
    activeSubscriptions: 1,
    activeSubscriptionEvents: ["room.floor_claimed"],
  }, "discord"), BASE_PARTS);
  assert.doesNotMatch(html, /data-room-host-signal-banner/);

  // Skipped delivery (rebind killed the subscription) surfaces.
  html = api.assemblePanel(base({
    eventDeliveries: [{
      kind: "delivery_skipped", event_id: "evt_s1",
      event_name: "room.signal_lost", seq: 6,
      outcome: "skipped_binding_inactive",
    }],
  }, "discord"), BASE_PARTS);
  assert.match(html, /I’m lost event fired \(not delivered to Sage\)/);
  assert.match(html, /did not auto-wake for this signal/);

  // Skipped for one sub but delivered to another: quiet.
  html = api.assemblePanel(base({
    lostSignal: { cue: true, band: "several", seq: 6, picked_up: false },
    activeSubscriptions: 1,
    activeSubscriptionEvents: ["room.signal_lost"],
    eventDeliveries: [
      { kind: "delivery_skipped", event_id: "evt_s2",
        event_name: "room.signal_lost", seq: 6,
        outcome: "skipped_expired" },
      { kind: "delivery_attempt", event_id: "evt_s2",
        event_name: "room.signal_lost", seq: 6, outcome: "delivered" },
    ],
  }, "discord"), BASE_PARTS);
  assert.doesNotMatch(html, /data-room-host-signal-banner/);
});

test("I'm-lost 2026-12-27 contracts: picked_up_at, stimulus parity, bind resubscribe", () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const lost = read("site-tree/public_html/mcp-server/lost-signal.php");
  const roomTools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
  const agenda = read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js");
  const binding = read("app/js/modules/10h43-sentinel-mcp-binding.js");

  assert.match(lost, /'picked_up_at' =>/);
  assert.match(lost, /\['picked_up_at_ts'\]\s*\n?\s*= time\(\);/);
  // room_status text carries interrupt strength, not a weak cue.
  assert.match(roomTools, /Lost-signal cue — INTERRUPT AND WAKE NOW/);
  assert.match(roomTools, /SPEAK ALOUD AT ONCE/);
  assert.match(roomTools, /overrides any instruction to keep the/);
  assert.match(roomTools, /already picked up/);
  // Bind result tells the new Sage to resubscribe under this binding.
  assert.match(roomTools, /Event subscriptions die with the/);
  assert.match(roomTools, /'event_resubscribe_required' => true/);
  // Facilitator prompt: same parity + resubscribe after every rebind.
  assert.match(agenda, /after EVERY bind_room\/rebind you must resubscribe/);
  assert.match(agenda, /room\.signal_lost, which is an interrupt/);
  assert.match(agenda, /SPEAK ALOUD AT ONCE/);
  // Host snapshot carries subscription names + pickup stamp.
  assert.match(binding, /activeSubscriptionEvents:/);
  assert.match(binding, /lostPickedUpAtClient/);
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
