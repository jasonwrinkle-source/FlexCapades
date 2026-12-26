"use strict";
/* Play-by-play/agenda: Coming up phases with ordered topics
   nested and ~estimates; row poke = local preview for host and
   audience; clock not blind; voice start/stop couples to clock
   start/pause, Reset confirmed; three-layer
   Previous/Next/Return-Live. Facilitator controls the agenda
   (Jason 2026-12-25, superseding Dec 21 host-authorizes):
   facilitator advance moves the room at once, host long-press
   only suggests, audience voice never commands. */
const assert = require("node:assert");
const fs = require("node:fs");
const agendaModule = require("../app/js/modules/10h2-sentinel-agenda.js");

let focusCalls = [];
const api = agendaModule.create({
  esc: (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
  uniq: (a) => [...new Set((a || []).filter(Boolean))],
  fmtClock: (s) => Math.floor(s / 60) + ":" +
    String(Math.round(s % 60)).padStart(2, "0"),
  topicLabel: (id) => "Label " + id,
  isMapTopic: () => true,
  isCohost: (s) => !!(s && s._cohost),
  isBreakoutFacilitator: () => false,
  focusTopic: (topicId, opts) => {
    focusCalls.push({ topicId, opts });
    return Promise.resolve({ ok: true, topicId });
  },
  ui: {}
});

const agenda = api.normalizeAgenda({
  source: "Guide",
  steps: [
    { start: 0, end: 600, activity: "Open", topicIds: ["t1", "t2"] },
    { start: 600, end: 1800, activity: "Deepen", topicIds: ["t3"] },
    { start: 1800, end: 2400, activity: "Close", topicIds: ["t4", "t5"] }
  ],
  topics: ["t1", "t2", "t3", "t4", "t5"].map((id) =>
    ({ id, label: "Topic " + id }))
});

// --- Timing plan: phase windows, nested ordered topics, states ---
let plan = api.agendaTimingPlan(agenda,
  { currentTopicId: "t3", currentStepIndex: 1 });
assert.strictEqual(plan.source, "phase-window");
assert.strictEqual(plan.totalSec, 2400);
assert.deepStrictEqual(plan.phases.map((p) => p.activity),
  ["Open", "Deepen", "Close"]);
assert.deepStrictEqual(plan.phases.map((p) => p.state),
  ["done", "current", "upcoming"]);
assert.strictEqual(plan.phases[0].estimateLabel, "~10 min");
assert.strictEqual(plan.phases[1].estimateLabel, "~20 min");
assert.deepStrictEqual(plan.topics.map((t) => t.topicId),
  ["t1", "t2", "t3", "t4", "t5"], "topics stay in agenda order");
assert.strictEqual(plan.topics[0].estimateLabel, "~5 min",
  "topic estimate splits its phase window");
assert.strictEqual(plan.topics[2].state, "current");
assert.strictEqual(plan.topics[4].position, 5);

// Untimed steps split the session length by topic weight.
const untimed = api.normalizeAgenda({
  steps: [
    { activity: "A", topicIds: ["a1", "a2", "a3"] },
    { activity: "B", topicIds: ["b1"] }
  ]
});
plan = api.agendaTimingPlan(untimed, { sessionLengthSec: 3600 });
assert.strictEqual(plan.source, "session-length");
assert.strictEqual(plan.phases[0].estimateSec, 2700);
assert.strictEqual(plan.phases[1].estimateSec, 900);
assert.strictEqual(api.agendaTimingPlan(untimed, {}).source, "untimed");
assert.strictEqual(api.agendaTimingPlan(untimed, {})
  .phases[0].estimateLabel, "", "no window, no invented estimate");

// Reallocation: jumping to Close at 10:00 elapsed leaves 30 min
// for Close alone; lingering in Open past its window compresses
// everything after instead of marching stale windows.
plan = api.reallocateAgendaTimings(agenda,
  { currentTopicId: "t4", currentStepIndex: 2, elapsedSec: 600 });
assert.strictEqual(plan.reallocated, true);
assert.strictEqual(plan.remainingSec, 1800);
assert.strictEqual(plan.phases[2].estimateSec, 1800);
assert.strictEqual(plan.phases[0].remainingSec, 0);
plan = api.reallocateAgendaTimings(agenda,
  { currentTopicId: "t2", currentStepIndex: 0, elapsedSec: 1200 });
assert.strictEqual(plan.remainingSec, 1200);
const future = plan.phases.reduce((a, p) => a + p.remainingSec, 0);
assert.ok(Math.abs(future - 1200) < 1,
  "remaining phases share only the time actually left");
// Complexity weighting: more poles/reasons, bigger share.
plan = api.agendaTimingPlan(agenda, {
  complexityByTopic: {
    t1: { poles: 1, reasons: 3 },
    t2: { poles: 4, reasons: 16 }
  }
});
assert.ok(plan.topics[1].estimateSec >
  plan.topics[0].estimateSec * 1.8,
  "complex topic outweighs simple topic in same phase");
assert.ok(Math.abs(plan.topics[0].estimateSec +
  plan.topics[1].estimateSec - 600) < 1,
  "weighted shares still sum to the phase window");
assert.strictEqual(plan.topics[1].poleCount, 4);
assert.strictEqual(plan.topics[1].reasonCount, 16);
const untimedWeighted = api.agendaTimingPlan(untimed, {
  sessionLengthSec: 3600,
  complexityByTopic: { a1: 1, a2: 1, a3: 1, b1: 3 }
});
assert.strictEqual(untimedWeighted.phases[0].estimateSec, 1800,
  "untimed phases split by summed topic complexity");
assert.strictEqual(untimedWeighted.phases[1].estimateSec, 1800);
/* Bookends scale down (Jason 2026-12-22): 5-min Opening/
   Synthesis in a 30-min session cap at 2 min, excess to topics. */
const bookend = api.agendaTimingPlan({ steps: [
  { start: 0, end: 300, activity: "Opening", topicIds: [] },
  { start: 300, end: 1500, activity: "Exploring the map",
    topicIds: ["a1"] },
  { start: 1500, end: 1800, activity: "Synthesis", topicIds: [] }],
  topicIds: ["a1"], topics: [{ id: "a1", label: "A1" }] }, {});
assert.ok(bookend.phases[0].estimateSec <= 120,
  "opening capped, not 5 min");
assert.ok(bookend.phases[2].estimateSec <= 120,
  "synthesis capped, not 5 min");
assert.ok(Math.abs(bookend.phases.reduce(
  (a, ph) => a + ph.estimateSec, 0) - 1800) < 1,
  "bookend excess lands in exploring, total preserved");
console.log("agenda timing plan ok");

// --- Clock: start/resume/pause/reset, voice coupling, guards ---
let clock = api.createAgendaClockState();
let t = api.agendaClockTransition(clock, "start",
  { actor: "host", nowMs: 1000 });
assert.strictEqual(t.effect, "start");
t = api.agendaClockTransition(t.state, "pause",
  { actor: "host", nowMs: 61000 });
assert.strictEqual(t.elapsedSec, 60);
t = api.agendaClockVoiceAction(t.state, "voice-start",
  { nowMs: 121000 });
assert.strictEqual(t.effect, "resume", "voice start resumes");
t = api.agendaClockVoiceAction(t.state, "voice-stop",
  { nowMs: 181000 });
assert.strictEqual(t.effect, "pause", "voice stop pauses");
assert.strictEqual(t.elapsedSec, 120);
const unconfirmed = api.agendaClockTransition(t.state, "reset",
  { actor: "host", nowMs: 181000 });
assert.strictEqual(unconfirmed.ok, false);
assert.strictEqual(unconfirmed.requiresConfirm, true);
assert.strictEqual(unconfirmed.state.status, "paused",
  "unconfirmed reset changes nothing");
t = api.agendaClockTransition(t.state, "reset",
  { actor: "host", confirmed: true, nowMs: 181000 });
assert.strictEqual(t.state.status, "idle");
assert.strictEqual(t.elapsedSec, 0);
assert.strictEqual(api.agendaClockTransition(clock, "start",
  { actor: "audience" }).ok, false, "audience cannot run the clock");
assert.strictEqual(api.agendaClockTransition(clock, "start",
  { actor: "facilitator" }).ok, false, "AI cannot run the clock");
assert.strictEqual(api.agendaClockVoiceAction(clock, "voice-reset").ok,
  false, "voice never resets");
// Session binding writes the fields 10h renders.
const clockSession = { role: "host", agenda };
api.agendaClockVoice(clockSession, "voice-start", { nowMs: 100000 });
assert.strictEqual(clockSession.agendaPausedElapsed, null);
assert.ok(clockSession.agendaStartedAt <= 100000);
api.agendaClockVoice(clockSession, "voice-stop", { nowMs: 160000 });
assert.strictEqual(clockSession.agendaPausedElapsed, 60);
console.log("agenda clock ok");

// --- Advance authority ---
const decide = api.agendaAdvanceDecision;
assert.strictEqual(decide({ actor: "audience", action: "preview" })
  .effect, "local-preview");
assert.strictEqual(decide({ actor: "host", action: "preview" })
  .effect, "local-preview", "host poke is local too");
assert.strictEqual(decide({ actor: "audience", action: "advance",
  gesture: "voice" }).allowed, false, "audience voice never commands");
assert.strictEqual(decide({ actor: "audience", action: "advance",
  gesture: "long-press" }).effect, "aggregate-signal");
assert.strictEqual(decide({ actor: "facilitator", action: "advance" })
  .effect, "move-room", "facilitator controls the agenda");
assert.strictEqual(decide({ actor: "ai", action: "advance" })
  .effect, "move-room", "no host authorization step");
assert.strictEqual(decide({ actor: "host", action: "advance",
  gesture: "long-press" }).effect, "suggest",
  "host only suggests to the facilitator");
assert.strictEqual(decide({ actor: "timer", action: "advance" })
  .allowed, false, "stopped clock timer does not move the room");
assert.strictEqual(decide({ actor: "timer", action: "advance",
  clockRunning: true }).effect, "move-room",
  "host-started clock boundary may move");
console.log("agenda authority ok");

// --- Three-layer Previous/Next/Return-Live ---
const ids = ["t1", "t2", "t3", "t4", "t5"];
const gesture = (control, g, actor, extra) => api.reviewNavGesture(
  Object.assign({ control, gesture: g, actor, orderedIds: ids,
    shownId: "t2", liveId: "t3" }, extra || {}));
assert.strictEqual(api.classifyPress(100), "tap");
assert.strictEqual(api.classifyPress(api.REVIEW_LONG_PRESS_MS),
  "long-press");
let g = gesture("next", "tap", "host");
assert.strictEqual(g.effect, "return-local",
  "tap next from preview steps locally onto live");
g = gesture("previous", "tap", "audience");
assert.deepStrictEqual([g.effect, g.targetTopicId],
  ["local-preview", "t1"]);
g = gesture("next", "long-press", "host");
assert.deepStrictEqual([g.effect, g.targetTopicId],
  ["suggest", "t4"], "host long-press suggests from LIVE, not preview");
g = gesture("previous", "long-press", "cohost");
assert.deepStrictEqual([g.effect, g.targetTopicId], ["suggest", "t2"]);
g = gesture("next", "long-press", "audience");
assert.deepStrictEqual([g.effect, g.signal],
  ["aggregate-signal", "ready-to-move"]);
g = gesture("previous", "long-press", "audience");
assert.strictEqual(g.signal, "stay");
g = gesture("return-live", "tap", "audience");
assert.deepStrictEqual([g.effect, g.targetTopicId],
  ["return-local", "t3"]);
g = gesture("return-live", "long-press", "host");
assert.strictEqual(g.effect, "bring-all-live");
g = gesture("return-live", "long-press", "audience");
assert.deepStrictEqual([g.effect, g.signal],
  ["aggregate-signal", "return-live"]);
g = gesture("next", "voice", "audience");
assert.strictEqual(g.allowed, false);
g = gesture("next", "long-press", "facilitator");
assert.deepStrictEqual([g.effect, g.targetTopicId], ["move-room", "t4"]);
g = api.reviewNavGesture({ control: "next", gesture: "long-press",
  actor: "host", orderedIds: ids, shownId: "t5", liveId: "t5" });
assert.strictEqual(g.effect, "none");
assert.strictEqual(g.reason, "at-end");
assert.match(api.reviewNavGestureHints("host").next,
  /long-press suggests to the facilitator/);
assert.match(api.reviewNavGestureHints("audience").next,
  /long-press signals/);
console.log("review nav gestures ok");

// --- Preview vs Focus on a session ---
function makeSession(role) {
  return { role, agenda, questions: ids.map((id) => ({ id })),
    focus: { topicId: "t3", stepIndex: 1, seq: 1 },
    focusHistory: ["t3"], proposedTopics: {},
    agendaStartedAt: Date.now() - 600000, agendaPausedElapsed: null };
}
(async () => {
  focusCalls = [];
  const host = makeSession("host");
  let state = api.previewAgendaTopic(host, "t5");
  assert.strictEqual(state.previewing, true);
  assert.strictEqual(state.canFocusRoom, false,
    "no Focus-room control: facilitator moves the room");
  assert.strictEqual(state.canSuggestMove, true);
  assert.strictEqual(api.displayedTopicId(host), "t5",
    "host preview shows locally");
  assert.strictEqual(host.focus.topicId, "t3",
    "host poke does not move/spoil the room");
  assert.strictEqual(focusCalls.length, 0, "preview never broadcasts");
  const suggested = await api.focusPreviewedTopic(host, {});
  assert.strictEqual(suggested.ok, false);
  assert.strictEqual(suggested.suggested, true,
    "host preview action is a suggestion, not a move");
  assert.strictEqual(focusCalls.length, 0, "suggestion moves nobody");
  const focused = await api.focusPreviewedTopic(host,
    { actor: "facilitator" });
  assert.strictEqual(focused.ok, true);
  assert.deepStrictEqual(focusCalls.map((c) => c.topicId), ["t5"]);
  assert.strictEqual(focusCalls[0].opts.stepIndex, 2);
  assert.ok(focused.plan && focused.plan.reallocated,
    "facilitator move reallocates timings");
  assert.strictEqual(host.agendaPreview, null);

  const guest = makeSession("guest");
  state = api.previewAgendaTopic(guest, "t1");
  assert.strictEqual(api.displayedTopicId(guest), "t1");
  assert.strictEqual(state.canFocusRoom, false);
  focusCalls = [];
  const denied = await api.focusPreviewedTopic(guest, {});
  assert.strictEqual(denied.ok, false, "audience Focus denied");
  assert.strictEqual(focusCalls.length, 0);
  api.clearAgendaPreview(guest);
  assert.strictEqual(api.displayedTopicId(guest), "t3");

  // No proposal/authorize API remains (2026-12-25).
  assert.strictEqual(api.proposeAgendaAdvance, undefined);
  assert.strictEqual(api.authorizeAgendaAdvance, undefined);
  assert.strictEqual(api.dismissAgendaAdvance, undefined);
  const room2 = makeSession("host");

  // Aggregate signals tally, advisory only.
  let tally = api.recordAgendaSignal(room2, "seat1",
    { signal: "ready-to-move", direction: 1 });
  tally = api.recordAgendaSignal(room2, "seat2",
    { signal: "stay", direction: -1 });
  tally = api.recordAgendaSignal(room2, "seat1",
    { signal: "stay", direction: -1 });
  assert.deepStrictEqual(
    [tally.ready, tally.stay, tally.total], [0, 2, 2],
    "one signal per seat, latest wins");

  // Facilitator/Steward move reallocates + clears preview.
  const room3 = makeSession("guest");
  api.previewAgendaTopic(room3, "t5");
  api.noteLiveFocus(room3, { topicId: "t4", stepIndex: 2, seq: 2 });
  assert.strictEqual(room3.agendaPreview, null,
    "live transition returns everyone to live");
  assert.ok(room3.agendaTimingPlan &&
    room3.agendaTimingPlan.currentTopicId === "t4" &&
    room3.agendaTimingPlan.reallocated,
    "Steward topic change reallocates the clock");
  console.log("preview/suggest/facilitator-move ok");

  // --- Coming up rendering ---
  const html = api.agendaPreviewHtml(agenda, {
    focusable: true, clock: true, currentTopicId: "t3",
    currentStepIndex: 1, previewTopicId: "t5", canSuggestMove: true,
    elapsedSec: 600,
    signalTally: { ready: 2, stay: 1, returnLive: 0, total: 3 }
  });
  assert.match(html, /data-room-coming-up/);
  assert.doesNotMatch(html, /<strong>Coming up<\/strong>/, "one agenda only, no duplicate header");
  assert.match(html, /data-room-phase-estimate>~20 min</,
    "phase estimate from its window (reallocated share)");
  assert.match(html, /5 of 5 · Topic t5 \(previewing\) · ~/,
    "nested topic row: place, preview state, estimate");
  assert.match(html, /data-room-agenda-preview-topic="t5"/);
  assert.match(html, /data-room-agenda-suggest-topic="t5"/,
    "Suggest to facilitator on the previewed row");
  assert.strictEqual(
    (html.match(/data-room-agenda-suggest-topic=/g) || []).length, 1,
    "Suggest only on the previewed row, not every row");
  assert.doesNotMatch(html, /data-room-agenda-focus-room|Authorize move/,
    "no Focus-room/Authorize control on the host screen");
  assert.match(html, /Step 2 of 3/,
    "phase numbering consistent with the agenda");
  assert.doesNotMatch(html, /data-room-back|data-room-advance>/,
    "no Back/Next in play-by-play rendering");
  assert.doesNotMatch(html, /data-room-agenda-advance-allow/,
    "no authorized-move control");
  assert.match(html, /2 ready to move · 1 stay/);
  assert.match(html, /left/, "remaining time in summary");
  const audienceHtml = api.agendaPreviewHtml(agenda, {
    focusable: true, currentTopicId: "t3", currentStepIndex: 1,
    previewTopicId: "t5", canSuggestMove: false
  });
  assert.doesNotMatch(audienceHtml, /data-room-agenda-suggest-topic/);
  assert.doesNotMatch(audienceHtml, /data-room-agenda-advance-allow/);
  const readOnly = api.agendaPreviewHtml(agenda, {});
  assert.doesNotMatch(readOnly, /data-room-agenda-focus/,
    "read-only preview has no poke/Focus buttons");
  assert.doesNotMatch(readOnly, /<strong>Coming up<\/strong>/);

  // Review nav: order, hints, press fill.
  const navSession = makeSession("host");
  navSession.focusHistory = ["t1", "t2", "t3"];
  api.setLocalReview(navSession, "t2");
  const nav = api.reviewNavHtml(navSession, "t2");
  assert.ok(nav.indexOf("data-room-review-prev") <
    nav.indexOf("data-room-review-next") &&
    nav.indexOf("data-room-review-next") <
    nav.indexOf("data-room-review-live"), "Previous, Next, Return order");
  assert.match(nav, /long-press suggests to the facilitator/);
  assert.match(nav, /data-room-press-fill/);
  assert.match(nav, />Return</);
  const guestNav = api.reviewNavHtml(makeSession("guest"), "t3");
  assert.match(guestNav, /long-press signals the room/,
    "audience nav names the aggregate layer");

  // Source guard: no Back/Next rendering owned by this file.
  const src = fs.readFileSync(
    "app/js/modules/10h2-sentinel-agenda.js", "utf8");
  assert.doesNotMatch(src, /data-room-back|data-room-advance"/);
  console.log("agenda-play-by-play ok");
})().catch((e) => { console.error(e); process.exit(1); });
