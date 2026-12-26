"use strict";
/* Items 21-24 (Jason, 2026-12-25 19:22-19:28 CST, live
   Responsacapades room): facilitator advance read
   room_sync=pending_host_authorization, phones and host
   drifted to different unnumbered steps, playback Start
   started nothing and the scene clock stuck at zero.
   Ruling superseding Dec 21 host-authorizes: facilitator
   controls the agenda, show_topic moves every seat incl
   host immediately, host only suggests via long-press,
   no authorized-move control; pasting the facilitator
   prompt / facilitator bind cues playback + scene clock,
   Stop pauses. Pins: simulated host + 2 participant seats
   move together, host suggestion moves nobody, bind cue
   starts the agenda clock and Stop pauses it, invalid
   advance acks rejected with reason, server has no
   pending_host_authorization topic state. */
const assert = require("node:assert");
const fs = require("node:fs");
const agendaModule = require("../app/js/modules/10h2-sentinel-agenda.js");
const playModule = require(
  "../app/js/modules/10h14-sentinel-agenda-play.js");
const bindingModule = require(
  "../app/js/modules/10h43-sentinel-mcp-binding.js");

(async () => {
  /* --- Simulated seats: host + 2 participants --- */
  const seats = [
    { name: "host", focus: "xra0041" },
    { name: "participant-1", focus: "xra0041" },
    { name: "participant-2", focus: "xra0041" },
  ];
  const api = agendaModule.create({
    esc: (s) => String(s == null ? "" : s),
    uniq: (a) => [...new Set((a || []).filter(Boolean))],
    fmtClock: () => "0:00",
    topicLabel: (id) => "Label " + id,
    isMapTopic: () => true,
    isCohost: () => false,
    isBreakoutFacilitator: () => false,
    focusTopic: (topicId) => {
      seats.forEach((seat) => { seat.focus = topicId; });
      return Promise.resolve({ ok: true, topicId });
    },
    ui: {},
  });
  const agenda = api.normalizeAgenda({
    source: "Guide",
    steps: [
      { start: 0, end: 600, activity: "Open",
        topicIds: ["xra0041"] },
      { start: 600, end: 1200, activity: "Next",
        topicIds: ["xra0004"] },
    ],
    topics: ["xra0041", "xra0004"].map((id) =>
      ({ id, label: "Topic " + id })),
  });
  const s = { role: "host", agenda,
    focus: { topicId: "xra0041", stepIndex: 0 },
    focusHistory: ["xra0041"], members: {} };

  // No proposal/authorize API remains.
  assert.strictEqual(api.proposeAgendaAdvance, undefined);
  assert.strictEqual(api.authorizeAgendaAdvance, undefined);
  assert.strictEqual(api.dismissAgendaAdvance, undefined);

  // Host preview action only suggests; nobody moves.
  api.previewAgendaTopic(s, "xra0004");
  const suggested = await api.focusPreviewedTopic(s, {});
  assert.strictEqual(suggested.suggested, true);
  assert.ok(seats.every((seat) => seat.focus === "xra0041"),
    "host suggestion moves nobody");

  // Facilitator advance moves host + both participants at once.
  const res = await api.focusPreviewedTopic(s,
    { actor: "facilitator" });
  assert.ok(res.ok);
  assert.ok(seats.every((seat) => seat.focus === "xra0004"),
    "host + both participants on the advanced topic");
  assert.strictEqual(
    api.agendaAdvanceDecision(
      { actor: "facilitator", action: "advance" }).effect,
    "move-room");
  assert.strictEqual(
    api.agendaAdvanceDecision(
      { actor: "host", action: "advance", gesture: "long-press" })
      .effect, "suggest");

  /* --- Bind cue: clock starts on facilitator bind, Stop pauses --- */
  const nudges = [];
  const statuses = [];
  const clockSession = { role: "host", agenda,
    focus: { topicId: "xra0041", stepIndex: 0 },
    focusHistory: ["xra0041"], members: {},
    agendaStartedAt: null, agendaPausedElapsed: null };
  const playDeps = {
    ui: { session: clockSession },
    esc: (x) => String(x == null ? "" : x),
    status: (m) => statuses.push(m),
    relay: () => Promise.resolve({ ok: true }),
    renderLive: () => {},
    isCohost: () => false,
    isBreakoutFacilitator: () => false,
    sendNudge: (choice, topicId, opts) => {
      nudges.push({ choice, topicId, opts });
      return Promise.resolve({ ok: true });
    },
    focusTopic: (topicId) => {
      seats.forEach((seat) => { seat.focus = topicId; });
      clockSession.focus = { topicId, stepIndex: 1 };
      return Promise.resolve({ ok: true, topicId });
    },
  };
  // Agenda-play deps it destructures but this sim may not call.
  for (const name of ["agendaActorForSession", "agendaActorKind",
    "agendaAdvanceDecision", "agendaClockControl",
    "agendaClockVoice", "agendaOrderedTopicIds",
    "agendaPreviewState", "agendaSessionElapsedSec",
    "agendaStepForTopic", "breakoutActive", "clearAgendaPreview",
    "directPeer", "displayedTopicId", "ownBreakoutGroup",
    "pairwiseKey", "previewAgendaTopic", "recordAgendaSignal",
    "reviewDeck", "reviewNavGesture", "sendCohostIntent",
    "tallyAgendaSignals", "topicLabel",
    "agendaClockStateForSession"]) {
    if (!playDeps[name]) playDeps[name] = api[name] || (() => null);
  }
  playDeps.agendaClockStateForSession = (sess) => ({
    status: sess.agendaPausedElapsed != null ? "paused"
      : sess.agendaStartedAt ? "running" : "idle",
  });
  const play = playModule.create(playDeps);
  assert.strictEqual(typeof play.cueFacilitatorBind, "function");
  assert.strictEqual(typeof play.toggleAgendaClock, "function");
  assert.strictEqual(typeof play.suggestTopicToFacilitator,
    "function");

  // Idle before bind; cue starts it (no extra Start press).
  assert.strictEqual(clockSession.agendaStartedAt, null);
  await play.cueFacilitatorBind("test-bind");
  assert.ok(clockSession.agendaStartedAt,
    "scene/agenda clock starts at facilitator bind");
  assert.strictEqual(clockSession.agendaPausedElapsed, null);
  // A second poll/bind observation must not restart it.
  const startedAt = clockSession.agendaStartedAt;
  await play.cueFacilitatorBind("test-bind-again");
  assert.strictEqual(clockSession.agendaStartedAt, startedAt);
  // Stop pauses; elapsed freezes.
  await play.toggleAgendaClock();
  assert.ok(clockSession.agendaPausedElapsed != null,
    "Stop pauses the clock");
  const pausedElapsed = clockSession.agendaPausedElapsed;
  await play.cueFacilitatorBind("test-bind-after-stop");
  assert.strictEqual(clockSession.agendaPausedElapsed,
    pausedElapsed, "deliberate Stop is not undone by bind poll");
  // Host suggestion goes to the facilitator, moves nobody.
  seats.forEach((seat) => { seat.focus = "xra0041"; });
  await play.suggestTopicToFacilitator("xra0004");
  assert.deepStrictEqual(nudges.map((n) => [n.choice, n.topicId]),
    [["topic", "xra0004"]]);
  assert.ok(nudges[0].opts && nudges[0].opts.hostSuggestion);
  assert.ok(seats.every((seat) => seat.focus === "xra0041"),
    "suggestion is not a gate and not a move");

  /* --- Host-phone ack mapping --- */
  const posts = [];
  const ui = {
    session: { role: "host",
      agenda: { skin: "responsacapades", steps: [{}], topicIds: [] },
      focus: { topicId: "xra0041", stepIndex: 0 }, members: {}, reasonHighlights: {} },
    mcp: { bindingId: "room1", hostSecret: "x",
      serverContract: true, afterSeq: 13 },
    mcpTransport: (body) => {
      posts.push(body);
      return Promise.resolve({ ok: true });
    },
  };
  let aiResult = { ok: true, topicId: "xra0004" };
  let bindCues = 0;
  const binding = bindingModule.create({
    ui,
    status: () => {},
    renderLive: () => {},
    topicLabel: (id) => id,
    isBreakoutFacilitator: () => false,
    breakoutActive: () => false,
    wanderingAllowed: () => true,
    ratingSurface: (s2, id) => id,
    nudgeTally: () => ({ stay: 0, next: 0, topics: {}, voters: 0, admitted: 0 }),
    roomShareCeiling: () => "group",
    normalizeShareConsent: () => ({ audience: "group" }),
    fmtClock: () => "0:00",
    cueFacilitatorBind: () => { bindCues++; },
    aiFocusTopic: () => Promise.resolve(aiResult),
  });
  await binding.applyMcpEvent({ seq: 14, type: "focus",
    skin: "responsacapades", topic_id: "xra0004",
    source: "mcp-chat" });
  const ack14 = posts.find((p) => p.action === "ack" && p.seq === 14);
  assert.ok(ack14, "seq 14 acked");
  assert.notStrictEqual(ack14.decision, "pending",
    "facilitator advance never acks pending host authorization");
  assert.ok(bindCues >= 1, "first facilitator event cues the clock");

  // Deliberately invalid advance: reason slug rides the ack.
  aiResult = { ok: false, error: "unknown-topic" };
  await binding.applyMcpEvent({ seq: 16, type: "focus",
    skin: "responsacapades", topic_id: "xra9999",
    source: "mcp-chat" });
  const ack16 = posts.find((p) => p.action === "ack" && p.seq === 16);
  assert.strictEqual(ack16.decision, "reject");
  assert.strictEqual(ack16.status, "rejected-unknown-topic");

  /* --- Server: no pending_host_authorization topic state --- */
  const sync = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8");
  const host = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8");
  const tools = fs.readFileSync(
    "site-tree/public_html/mcp-server/mcp-room-tools-lib.php",
    "utf8");
  assert.ok(!sync.includes("'pending_host_authorization'"),
    "room_sync has no pending host authorization state");
  assert.ok(sync.includes("'rejection_reason'") &&
    sync.includes("cap_decision_reason"),
    "room_sync surfaces rejection why");
  assert.ok(host.includes("'pending-host-allow'") &&
    host.includes("decision_reasons"),
    "pending ack is config-Allow only, reason stored");
  assert.ok(!host.includes("host-authorized-advance"),
    "no host-authorized advance reason");
  assert.ok(tools.includes("facilitator_controls_agenda") &&
    !tools.includes("pending_host_authorization"),
    "show_topic: facilitator controls, no pending authorization");

  /* Item 14 (Jason, 2026-12-25): introducing a topic means
     explaining both poles in plain terms, not merely naming
     them — in the generated facilitator prompt, both routes. */
  const protocol = require(
    "../app/js/modules/10h2e-sentinel-agenda-protocol-config.js")
    .create({ esc: (s2) => String(s2), fmtClock: () => "0:00",
      topicLabel: (id) => id, ui: {} });
  for (const route of ["mcp", "marker"]) {
    const text = protocol.mandatoryTopicSyncProtocol(
      route, "responsacapades", "BIND");
    assert.ok(text.includes(
      "explain both poles in plain terms, not merely name them"),
      route + " prompt explains both poles");
    assert.ok(text.includes(
      "reading the pole labels aloud is not an introduction"),
      route + " prompt forbids label-only introduction");
    assert.ok(/control the agenda/i.test(text),
      route + " prompt: facilitator controls the agenda");
  }

  console.log("ok topic-advance facilitator-controls 2026-12-25");
})().catch((e) => { console.error(e); process.exit(1); });
