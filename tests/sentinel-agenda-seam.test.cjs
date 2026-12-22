"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const agendaModule = require("../app/js/modules/10h2-sentinel-agenda.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

// Seam 3 (2026-12-20): agenda + LLM focus contract, extracted verbatim
// from 10h-sentinel-room.js behind create(deps). Fabricated deps stand
// in for the room-internal names; the pure agenda/marker/normalize
// logic is exercised directly, without a room session.
const noop = () => null;
const uiStub = { session: null, facilitatorMode: null, promptContext: null,
                 pendingAgenda: null, mcp: null };
const agenda = agendaModule.create({
  ackMcpEvent: noop,
  breakoutActive: () => false,
  broadcastFocus: noop,
  collectAgenda: noop,
  ensureOwnRecordingProfile: () => ({}),
  esc: (s) => String(s == null ? "" : s)
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;",
                                   '"': "&quot;", "'": "&#39;" }[c])),
  flankLabels: () => ({}),
  fmtClock: (sec) => sec + "s",
  focusTopic: noop,
  foreignTopicRecord: (topicId) => topicId === "t1" ? { topic: {
    poles: [{ key: "self", label: "This Appeals" }],
    research: { self: { reasonList: [{ id: "R:t1#a1", text: "because" }] } },
  } } : null,
  forwardConfigToMcp: noop,
  homeProfilePid: noop,
  isBreakoutFacilitator: () => false,
  isCohost: () => false,
  isConsoleOnly: () => false,
  isMapTopic: () => true,
  mcpPost: async () => null,
  memberLabel: () => "",
  ownBreakoutGroup: noop,
  pairwiseKey: async () => "",
  queueCanonicalSend: noop,
  refreshPoleTipReasons: noop,
  renderLive: noop,
  roomSkin: () => "questcapades",
  status: noop,
  topicCatalog: () => [{ id: "t1", label: "One" }],
  topicLabel: (id) => id,
  ui: uiStub,
  uniq: (list) => [...new Set((list || [])
    .filter((x) => x != null && x !== ""))],
  updateReasonPanel: noop,
});

test("seam 3 agenda: normalizeAgenda dedupes, labels, unplaced stay unplaced", () => {
  const out = agenda.normalizeAgenda({
    skin: "questcapades", source: "Guide",
    steps: [
      { start: 0, end: 10, activity: "Open", topicIds: ["t1", "t1"] },
      { start: 10, end: 20, activity: "Deep", topics: ["t2"] },
    ],
    topicIds: ["t3"],
    topics: [{ id: "t2", label: "Two" }],
  }, [{ id: "t1", label: "One" }, { id: "t3", label: "Three" }]);
  assert.equal(out.version, 1);
  assert.equal(out.mode, "co_explore");
  assert.deepEqual(out.steps[0].topicIds, ["t1"]);
  // Unplaced t3 is NOT forced into a phase (Jason,
  // 2026-12-21: phases are unrelated to agenda topics);
  // it stays in the flat list, never dropped.
  assert.deepEqual(out.steps[1].topicIds, ["t2"]);
  assert.ok(out.topicIds.includes("t3"));
  assert.deepEqual(out.topics.map((t) => t.label), ["Three", "One", "Two"]);
  // No steps: one untimed step per topic.
  const flat = agenda.normalizeAgenda({ topicIds: ["t1", "t2"] }, []);
  assert.deepEqual(agenda.agendaQuestions(flat).map((q) => q.id),
                   ["t1", "t2"]);
  assert.equal(agenda.agendaStepForTopic(flat, "t2"), 1);
  assert.equal(agenda.agendaStepForTopic(flat, "nope"), -1);
  assert.deepEqual(agenda.normalizeAgenda(null, null).topicIds, []);
});

test("seam 3 agenda: ROOM_FOCUS marker extraction", () => {
  const ok = agenda.extractRoomFocus(
    "hi <<<ROOM_FOCUS>>>topic=t1|step=2<<<ROOM_FOCUS_END>>> bye");
  assert.equal(ok.invalid, false);
  assert.deepEqual(ok.focus,
                   { topicId: "t1", stepIndex: 1, action: "focus" });
  assert.equal(ok.text, "hi  bye");
  // No marker: plain text passes through.
  assert.deepEqual(agenda.extractRoomFocus("just talk"),
    { delimited: false, invalid: false, focus: null, text: "just talk" });
  // Two markers: none applied.
  const two = agenda.extractRoomFocus(
    "<<<ROOM_FOCUS>>>topic=t1<<<ROOM_FOCUS_END>>> " +
    "<<<ROOM_FOCUS>>>topic=t2<<<ROOM_FOCUS_END>>>");
  assert.equal(two.invalid, true);
  assert.equal(two.focus, null);
  // step and stepIndex competing: refused, never guessed.
  assert.equal(agenda.extractRoomFocus(
    "<<<ROOM_FOCUS>>>topic=t1|step=1|stepIndex=0<<<ROOM_FOCUS_END>>>")
    .invalid, true);
});

test("seam 3 agenda: ROOM_REASONS / ROOM_BREADCRUMB markers", () => {
  const reasons = agenda.extractRoomReasons(
    "x <<<ROOM_REASONS>>>topic=t1\n" +
    "reason=R:t1#a1|pole=self|flank=advocacy<<<ROOM_REASONS_END>>>");
  assert.equal(reasons.invalid, false);
  assert.equal(reasons.highlights.topicId, "t1");
  assert.deepEqual(reasons.highlights.reasons,
    [{ reasonId: "R:t1#a1", poleKey: "self",
       flank: "advocacy", state: "discussed" }]);
  assert.equal(agenda.extractRoomReasons(
    "<<<ROOM_REASONS>>>topic=t1<<<ROOM_REASONS_END>>>").invalid, true,
    "marker with no reasons is malformed");
  const crumb = agenda.extractRoomBreadcrumb(
    "<<<ROOM_BREADCRUMB>>>topic=t1|classification=additional-pole|" +
    "wording=needs a third pole|participant=Ada<<<ROOM_BREADCRUMB_END>>>");
  assert.equal(crumb.invalid, false);
  assert.equal(crumb.breadcrumb.classification, "additional-pole");
  assert.equal(crumb.breadcrumb.participant, "Ada");
  assert.equal(crumb.text, "");
});

test("seam 3 agenda: reason/breadcrumb/note/meta normalization", () => {
  // this-appeals canonicalizes to the stored self pole key.
  const hl = agenda.normalizeReasonHighlights({ topicId: "t1",
    reasons: [{ reasonId: "R:t1#a1", poleKey: "this-appeals" }] });
  assert.equal(hl.reasons[0].poleKey, "self");
  assert.equal(agenda.normalizeReasonHighlights(
    { topicId: "t1", mode: "bogus", reasons: [] }), null);
  assert.equal(agenda.normalizeReasonHighlights(
    { topicId: "t1", reasons: [{ reasonId: "nope" }] }), null);
  // Validation against the topic's recorded reasons (foreign stub).
  assert.ok(agenda.validateReasonHighlights({ topicId: "t1",
    reasons: [{ reasonId: "R:t1#a1", poleKey: "self", flank: "advocacy" }] }));
  assert.equal(agenda.validateReasonHighlights({ topicId: "t1",
    reasons: [{ reasonId: "R:t1#zz", poleKey: "self", flank: "advocacy" }] }),
    null, "unrecorded reason id is refused");
  assert.equal(agenda.normalizeBreadcrumb(
    { topicId: "t1", classification: "bogus", wording: "x" }), null);
  assert.equal(agenda.normalizeBreadcrumb(
    { topicId: "t1", classification: "additional-topic",
      wording: "  spaced   out " }).wording, "spaced out");
  assert.deepEqual(agenda.normalizeRoomNote(
    { text: "  hello   world ", client_id: "c1", shared: true }),
    { clientId: "c1", topicId: null, text: "hello world", participant: "",
      provenance: "participant-confirmed", shared: true });
  assert.equal(agenda.normalizeRoomNote({ text: "   " }), null);
  assert.deepEqual(agenda.normalizeMetaFeedback(
    { text: "slow", category: "pacing" }),
    { clientId: "", category: "pacing", text: "slow", topicId: null });
  assert.equal(agenda.normalizeMetaFeedback(
    { text: "x", category: "bogus" }), null);
});

test("seam 3 agenda: ghost proposal validation stays private-safe", () => {
  const ok = agenda.normalizeGhostProposal({
    client_id: "g1", topic_id: "t1", participant: "Ada",
    basis: "said so", advocacy: { leaning: 40.4, appetite: 60 } });
  assert.deepEqual(ok.flanks, { advocacy: { leaning: 40, appetite: 60 } });
  assert.equal(ok.provenance, "facilitator-inference");
  // Veiled/unnamed participants cannot be addressed.
  assert.equal(agenda.normalizeGhostProposal({
    client_id: "g1", topic_id: "t1", participant: "veiled",
    basis: "x", advocacy: { leaning: 1, appetite: 1 } }), null);
  // Out-of-range flank values are refused, never clamped into record.
  assert.equal(agenda.normalizeGhostProposal({
    client_id: "g1", topic_id: "t1", participant: "Ada",
    basis: "x", advocacy: { leaning: 101, appetite: 1 } }), null);
  // Mixed stance/give-receive vocabularies are refused.
  assert.equal(agenda.normalizeGhostProposal({
    client_id: "g1", topic_id: "t1", participant: "Ada", basis: "x",
    advocacy: { leaning: 1, appetite: 1 },
    give: { leaning: 1, appetite: 1 } }), null);
  // Host validation: known topic passes, unknown topic refused.
  assert.ok(agenda.validateGhostProposal({
    client_id: "g1", topic_id: "t1", participant: "Ada",
    basis: "said so", advocacy: { leaning: 40, appetite: 60 } }));
  assert.equal(agenda.validateGhostProposal({
    client_id: "g1", topic_id: "nope", participant: "Ada",
    basis: "x", advocacy: { leaning: 1, appetite: 1 } }), null);
});

test("seam 3 agenda: ui dep is the live shared object", () => {
  assert.equal(agenda.ownGhostProposal("t1"), null);
  uiStub.session = { ghostProposals: { t1: { topicId: "t1" } } };
  assert.deepEqual(agenda.ownGhostProposal("t1"), { topicId: "t1" },
    "mutations after create() are visible through the dep");
  uiStub.session = null;
});

test("seam 3: bundle order and room re-exports unchanged", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h1-sentinel-door.js") <
            build.indexOf("10h2-sentinel-agenda.js"),
            "door module loads before the agenda module in the bundle");
  assert.ok(build.indexOf("10h2-sentinel-agenda.js") <
            build.indexOf("10h-sentinel-room.js"),
            "agenda module loads before the room module in the bundle");
  for (const name of ["normalizeAgenda", "agendaQuestions",
                      "extractRoomFocus", "extractRoomReasons",
                      "extractRoomBreadcrumb", "normalizeReasonHighlights",
                      "normalizeBreadcrumb", "normalizeRoomNote",
                      "normalizeMetaFeedback", "normalizeGhostProposal",
                      "validateGhostProposal", "recordNoteAsHost",
                      "recordMetaFeedbackAsHost", "agendaPreviewHtml",
                      "facilitatorModeHtml", "setFacilitatorMode"]) {
    assert.equal(typeof room[name], "function", "room re-exports " + name);
  }
  assert.deepEqual(
    room.extractRoomFocus("<<<ROOM_FOCUS>>>topic=t1<<<ROOM_FOCUS_END>>>"),
    agenda.extractRoomFocus("<<<ROOM_FOCUS>>>topic=t1<<<ROOM_FOCUS_END>>>"));
  assert.equal(Object.keys(agenda).length, 111,
               "all 111 section names are returned by create() (81 + 30 play-by-play/clock/advance exports, 2026-12-21)");
  for (const name of ["formatEstimate", "agendaTimingPlan",
                      "agendaClockVoice", "agendaClockControl",
                      "classifyPress", "reviewNavGesture",
                      "tallyAgendaSignals", "previewAgendaTopic",
                      "focusPreviewedTopic", "proposeAgendaAdvance",
                      "authorizeAgendaAdvance",
                      "dismissAgendaAdvance", "recordAgendaSignal"]) {
    assert.equal(typeof room[name], "function",
                 "room re-exports " + name);
  }
});
