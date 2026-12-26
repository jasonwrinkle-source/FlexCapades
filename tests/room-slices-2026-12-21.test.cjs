"use strict";
const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");
const src = roomSource();
const voicePhp = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-token-lib.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-typed-asks-lib.php", "utf8");
const flowPhp = fs.readFileSync(
  "site-tree/public_html/mcp-server/flow-ledger.php", "utf8");

function agendaFixture() {
  return room.normalizeAgenda({
    source: "Guide",
    steps: [
      { start: 0, end: 600, activity: "Open", topicIds: ["t1"] },
      { start: 600, end: 1200, activity: "Deep", topicIds: ["t2"] },
      { start: 1200, end: 1800, activity: "Close", topicIds: ["t3"] },
    ],
    topics: [{ id: "t1", label: "One" },
             { id: "t2", label: "Two" },
             { id: "t3", label: "Three" }],
  }, []);
}

test("host controls removed: no Back/Next/pulldown/timer", () => {
  assert.ok(!src.includes("data-room-back>"));
  assert.ok(!src.includes("data-room-advance>"));
  assert.ok(!src.includes("Show on every phone"));
  assert.ok(!src.includes("data-room-focus-select"));
  assert.ok(!src.includes("data-room-timer>"));
  assert.ok(src.includes("data-room-agenda-clock-reset"),
    "Reset agenda clock lives in Guide");
  assert.ok(src.includes("agendaClockFromVoice(\"voice-start\")"));
  assert.ok(src.includes("agendaClockFromVoice(\"voice-stop\")"));
});

test("agenda preview opts: guest previews, cannot focus room", () => {
  const agenda = agendaFixture();
  const guest = { role: "audience", admitted: true, agenda,
    focus: { topicId: "t1", stepIndex: 0 },
    agendaPreview: { topicId: "t2", stepIndex: 1 },
    agendaStartedAt: Date.now() - 60000,
    agendaPausedElapsed: null, members: {} };
  const opts = room.agendaPreviewOpts(guest, true);
  assert.equal(opts.focusable, true);
  assert.equal(opts.canFocusRoom, false);
  assert.equal(opts.previewTopicId, "t2");
  assert.ok(opts.elapsedSec >= 59);
  assert.equal(opts.sessionLengthSec, 1800);
  const html = room.agendaPreviewHtml(agenda, opts);
  assert.match(html, /data-room-agenda-preview-topic="t2"/);
  assert.ok(!html.includes("data-room-agenda-focus-room"),
    "guest gets no Focus room here button");
  const host = Object.assign({}, guest, { role: "host" });
  const hostOpts = room.agendaPreviewOpts(host, true);
  assert.equal(hostOpts.canFocusRoom, false,
    "facilitator controls agenda; no Focus-room control");
  assert.equal(hostOpts.canSuggestMove, true);
  assert.match(room.agendaPreviewHtml(agenda, hostOpts),
    /data-room-agenda-suggest-topic="t2"/);
  assert.ok(!room.agendaPreviewHtml(agenda, hostOpts)
    .includes("Authorize move"));
});

test("facilitator controls agenda; host suggests (2026-12-25)", () => {
  assert.equal(room.aiAgendaAdvanceProposal, undefined,
    "proposal API gone");
  assert.equal(room.proposeAgendaAdvance, undefined);
  assert.equal(room.authorizeAgendaAdvance, undefined);
  assert.equal(room.agendaAdvanceDecision(
    { actor: "facilitator", action: "advance" }).effect,
    "move-room");
  assert.equal(room.agendaAdvanceDecision(
    { actor: "host", action: "advance", gesture: "long-press" })
    .effect, "suggest");
  assert.equal(typeof room.suggestTopicToFacilitator, "function");
  assert.equal(typeof room.cueFacilitatorBind, "function");
  assert.equal(typeof room.toggleAgendaClock, "function");
});

test("review press layer + signal transport wired", () => {
  assert.equal(room.classifyPress(100), "tap");
  assert.equal(room.classifyPress(room.REVIEW_LONG_PRESS_MS),
    "long-press");
  assert.ok(src.includes("data-room-press-fill"));
  assert.ok(src.includes("_reviewSuppressClickUntil"));
  assert.ok(src.includes('"agenda-signal": function'),
    "agenda-signal dispatch handler (table, not switch)");
  assert.ok(src.includes('"review-live": function'));
  assert.ok(src.includes("recordAgendaSignal(this, env.from"));
});

test("transcript feed intersperses, labels, own steward-alone only", () => {
  const s = { role: "host", members: {}, comments: [
    { name: "Ada", text: "dictated words", source: "dictated",
      anonymous: false, topicId: "t1", forwarded: true,
      at: "2026-12-21T20:00:00Z" },
    { name: "a participant", text: "typed words",
      source: "typed", anonymous: true, topicId: "t1",
      forwarded: false, at: "2026-12-21T20:02:00Z" },
  ], _typedGroupAnswers: [
    { id: "g1", text: "group answer",
      at: "2026-12-21T20:03:00Z" } ] };
  const entries = room.transcriptFeedEntries(s);
  assert.deepEqual(entries.map((e) => e.source),
    ["browser dictation", "typed", "typed group answer"]);
  assert.match(entries[0].detail, /consent: named/);
  assert.match(entries[0].detail, /host_comment acked/);
  assert.match(entries[1].detail, /Veiled\/anonymous/);
  const html = room.transcriptFeedHtml(s);
  assert.match(html, /data-room-transcript-feed/);
  assert.doesNotMatch(html, /Worker STT frames/);
  assert.ok(!html.includes("secret"),
    "no steward-alone words on a device that did not ask");
  // Asker's own device: own exchange visible, labelled.
  const mine = { role: "audience", members: {}, comments: [],
    myPrivateAsks: [{ clientId: "p1", text: "my secret ask",
      at: "2026-12-21T20:01:00Z",
      answer: "steward reply only mine",
      answerAt: "2026-12-21T20:01:30Z" }] };
  const own = room.transcriptFeedEntries(mine);
  assert.deepEqual(own.map((e) => e.source),
    ["Steward alone (only you)", "Steward alone (only you)"]);
  assert.equal(own[0].who, "You");
  assert.equal(own[1].who, "Steward");
  assert.match(room.transcriptFeedHtml(mine),
    /steward reply only mine/);
});

test("typed asks: stable-id dedupe, sealed steward answer", async () => {
  const s = { role: "host", me: "host-seat", members: {},
    roomMessages: [], comments: [],
    myPrivateAsks: [{ clientId: "pask-1", text: "mine",
                      answer: null }],
    post: () => Promise.resolve({ ok: true }) };
  room._ui.session = s;
  try {
    /* Local-only is the default transport (2026-12-23) and
       queueTypedAsk refuses there -- no worker exists to
       answer. Select a worker transport for the dedupe/
       sealed-answer behavior below. */
    assert.equal(room.queueTypedAsk({ id: "pask-local",
      seat_id: "host-seat", audience: "steward_only",
      scope: "whole", text: "no worker" }), false,
      "local-only refuses typed asks");
    room._ui._voiceTransport = "livekit";
    assert.equal(room.queueTypedAsk({ id: "pask-1",
      seat_id: "host-seat", audience: "steward_only",
      scope: "whole", text: "secret question" }), true);
    assert.equal(room.queueTypedAsk({ id: "pask-1",
      seat_id: "host-seat", audience: "steward_only",
      scope: "whole", text: "secret question" }), false,
      "duplicate stable id deduped");
    // Synthetic steward_model/topic_context asks may ride along;
    // the dedupe claim is pask-1 appears exactly once.
    assert.equal(room.typedAsksForScope(s, "whole")
      .filter((a) => a.id === "pask-1").length, 1);
    room.processTypedAnswers([{ id: "pask-1",
      seat_id: "host-seat", audience: "steward_only",
      answerText: "only for you", relayed: false }]);
    assert.equal(s.myPrivateAsks[0].answer, "only for you");
    assert.equal(s.roomMessages.length, 0,
      "steward-alone answer never echoes to chat");
    // Relayed steward answer is refused.
    s.myPrivateAsks.push({ clientId: "pask-2", answer: null });
    room.processTypedAnswers([{ id: "pask-2",
      seat_id: "host-seat", audience: "steward_only",
      answerText: "leaked", relayed: true }]);
    assert.equal(s.myPrivateAsks[1].answer, null);
    // Group answer echoes exact words to chat.
    room.processTypedAnswers([{ id: "g9", seat_id: "guest-1",
      audience: "group", answerText: "spoken group words",
      relayed: true }]);
    assert.equal(s.roomMessages.length, 1);
    assert.equal(s.roomMessages[0].name, "Facilitator");
    assert.equal(s.roomMessages[0].text, "spoken group words");
  } finally {
    room._ui.session = null;
    room._ui._voiceTransport = null;
  }
});

test("facilitator restart: stale cap detection + reissue path", () => {
  room._ui.voiceAgentCaps = { whole: "cap-x" };
  room._ui.voiceAgentCapMeta = { whole: {
    expiresAt: Math.floor(Date.now() / 1000) - 10,
    spent: false } };
  assert.equal(room.agentCapStale("whole"), true);
  room._ui.voiceAgentCapMeta.whole = {
    expiresAt: Math.floor(Date.now() / 1000) + 900,
    spent: true };
  assert.equal(room.agentCapStale("whole"), true);
  room._ui.voiceAgentCapMeta.whole.spent = false;
  assert.equal(room.agentCapStale("whole"), false);
  room._ui.voiceAgentCaps = null;
  room._ui.voiceAgentCapMeta = null;
  assert.ok(src.includes("distributeVoiceCapabilities().then"),
    "reissue via distributeVoiceCapabilities");
  assert.ok(src.includes("unpublishTrack"),
    "own-room stop unpublishes stale track");
  assert.ok(src.includes('data-room-voice-error="'),
    "beside-button errors rendered");
  assert.ok(src.includes("data-room-provider-degrade"));
});

test("group positions rename + summary tooltip", () => {
  assert.ok(src.includes("Group positions on other topics"));
  assert.ok(!src.includes("Whole agenda shape"));
  const tip = room.groupPositionsSummaryTip([
    { topicId: "t2", contributors: 3, series: [
      { path: "Appeals", n: 3, mean: 20, min: -40, max: 80 } ] },
    { topicId: "t3", contributors: 0, series: [] },
  ]);
  assert.match(tip, /1 of 2 other topics/);
  assert.match(tip, /3 positions in the poll/);
  assert.match(tip, /means 20 to 20/);
  assert.match(tip, /spread -40 to 80/);
  assert.match(tip, /No reasons are shown/);
  assert.match(tip, /opening this changes nothing/);
});

test("PHP typed feed + flow for_seat", () => {
  assert.match(voicePhp, /typed_asks_enc/);
  assert.match(voicePhp, /cleanTypedAsks\(\$input\)/);
  assert.match(voicePhp, /'typed_asks' => typedAsksDec/);
  assert.match(voicePhp, /voice_typed_answers/);
  assert.match(voicePhp, /typed_answers_fetch/);
  assert.match(voicePhp, /storeTypedAnswers/);
  assert.match(voicePhp, /relayed:false is the contract/);
  assert.match(flowPhp, /'for_seat_id'/);
  assert.match(flowPhp, /'for_name'/);
});
