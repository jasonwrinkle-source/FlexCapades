"use strict";
/* Bug 13 (Jason, 2026-12-25 live Responsacapades room):
   facilitator show_topic Opening stretch seq 14 read
   room_sync=rejected, confirmed stayed Personal context, host
   acked 13, no reason surfaced. Root cause: a forward agenda
   advance is a host-authorization proposal, but the host phone
   acked "proposed-awaiting-host" as decision "reject" and the
   server discarded the reason. Pins: proposal ack is pending
   (never reject), authorize moves host + 2 participant seats
   and acks the original seq applied, dismiss/invalid ack with
   a reason slug, server stores + surfaces the reason. */
const assert = require("node:assert");
const fs = require("node:fs");
const agendaModule = require("../app/js/modules/10h2-sentinel-agenda.js");
const bindingModule = require(
  "../app/js/modules/10h43-sentinel-mcp-binding.js");

(async () => {
  /* --- Simulated seats: host + 2 participants --- */
  const seats = [
    { name: "host", focus: "xra0041" },
    { name: "participant-1", focus: "xra0041" },
    { name: "participant-2", focus: "xra0041" },
  ];
  const acks = [];
  const api = agendaModule.create({
    esc: (s) => String(s == null ? "" : s),
    uniq: (a) => [...new Set((a || []).filter(Boolean))],
    fmtClock: () => "0:00",
    topicLabel: (id) => "Label " + id,
    isMapTopic: () => true,
    isCohost: () => false,
    isBreakoutFacilitator: () => false,
    ackMcpEvent: (seq, status) => {
      acks.push({ seq, status });
      return Promise.resolve({ ok: true });
    },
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

  // Facilitator advance proposal carries the MCP seq; nothing
  // moves until the host authorizes (2026-12-21 ruling).
  const proposal = api.proposeAgendaAdvance(s, {
    topicId: "xra0004", by: "mcp-chat", mcpSeq: 14 });
  assert.ok(proposal.proposed);
  assert.strictEqual(s.pendingAgendaAdvance.mcpSeq, 14);
  assert.ok(seats.every((seat) => seat.focus === "xra0041"),
    "proposal alone moves nobody");

  // Host authorizes: every seat's widget/focus updates and the
  // original seq 14 is acked applied (room_sync -> confirmed).
  const res = await api.authorizeAgendaAdvance(s);
  assert.ok(res.ok);
  assert.ok(seats.every((seat) => seat.focus === "xra0004"),
    "host + both participants on Opening stretch");
  assert.deepStrictEqual(acks, [{ seq: 14, status: "applied" }]);

  // Host dismisses a later proposal: reason-bearing ack.
  api.proposeAgendaAdvance(s, {
    topicId: "xra0041", by: "mcp-chat", mcpSeq: 15 });
  assert.ok(api.dismissAgendaAdvance(s).ok);
  assert.deepStrictEqual(acks[1],
    { seq: 15, status: "rejected-host-dismissed-advance" });

  /* --- Host-phone ack mapping (the actual bug) --- */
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
  let aiResult = { ok: false, proposed: true,
    needsApproval: true, topicId: "xra0004" };
  const binding = bindingModule.create({
    ui,
    status: () => {},
    renderLive: () => {},
    topicLabel: (id) => id,
    isBreakoutFacilitator: () => false,
    breakoutActive: () => false,
    wanderingAllowed: () => true,
    ratingSurface: (s, id) => id,
    nudgeTally: () => ({ stay: 0, next: 0, topics: {}, voters: 0, admitted: 0 }),
    roomShareCeiling: () => "group",
    normalizeShareConsent: () => ({ audience: "group" }),
    fmtClock: () => "0:00",
    aiFocusTopic: () => Promise.resolve(aiResult),
  });
  await binding.applyMcpEvent({ seq: 14, type: "focus",
    skin: "responsacapades", topic_id: "xra0004",
    source: "mcp-chat" });
  const ack14 = posts.find((p) => p.action === "ack" && p.seq === 14);
  assert.ok(ack14, "seq 14 acked");
  assert.strictEqual(ack14.decision, "pending",
    "proposal ack is pending, never reject");
  assert.strictEqual(ack14.status, "proposed-awaiting-host");

  // Deliberately invalid advance: reason slug rides the ack.
  aiResult = { ok: false, error: "unknown-topic" };
  await binding.applyMcpEvent({ seq: 16, type: "focus",
    skin: "responsacapades", topic_id: "xra9999",
    source: "mcp-chat" });
  const ack16 = posts.find((p) => p.action === "ack" && p.seq === 16);
  assert.strictEqual(ack16.decision, "reject");
  assert.strictEqual(ack16.status, "rejected-unknown-topic");

  /* --- Server: pending state + stored/surfaced reason --- */
  const sync = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8");
  const host = fs.readFileSync(
    "site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8");
  const tools = fs.readFileSync(
    "site-tree/public_html/mcp-server/mcp-room-tools-lib.php",
    "utf8");
  assert.ok(sync.includes("'pending_host_authorization'"),
    "room_sync names the pending state");
  assert.ok(sync.includes("'rejection_reason'") &&
    sync.includes("'pending_reason'") &&
    sync.includes("cap_decision_reason"),
    "room_sync surfaces why");
  assert.ok(host.includes("'pending-host-authorization'") &&
    host.includes("decision_reasons"),
    "ack stores pending + reason, discards nothing");
  assert.ok(host.includes("host-authorized-advance"),
    "host move to proposed topic approves original seq");
  assert.ok(tools.includes("pending_host_authorization") &&
    tools.includes("room_sync.reason"),
    "show_topic result explains the blocker route");

  /* Item 14 (Jason, 2026-12-25): introducing a topic means
     explaining both poles in plain terms, not merely naming
     them — in the generated facilitator prompt, both routes. */
  const protocol = require(
    "../app/js/modules/10h2e-sentinel-agenda-protocol-config.js")
    .create({ esc: (s) => String(s), fmtClock: () => "0:00",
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
  }

  console.log("ok topic-advance-rejection-2026-12-25");
})().catch((e) => { console.error(e); process.exit(1); });
