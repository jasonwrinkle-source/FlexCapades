"use strict";
/* Phase 3 seam 6 (2026-12-22): play-by-play integration extracted
   to 10h14-sentinel-agenda-play.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const playMod = require("../app/js/modules/10h14-sentinel-agenda-play.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const noop = () => {};
const deps = { ui: { session: null }, esc: helpers.esc, status: noop,
  renderLive: noop, isCohost: () => false,
  agendaClockStateForSession: () => ({ status: "running" }) };
for (const name of ["agendaActorForSession", "agendaActorKind",
  "agendaAdvanceDecision", "agendaClockControl", "agendaClockVoice",
  "agendaOrderedTopicIds", "agendaPreviewState",
  "agendaSessionElapsedSec", "agendaStepForTopic",
  "authorizeAgendaAdvance", "breakoutActive", "clearAgendaPreview",
  "directPeer", "dismissAgendaAdvance", "displayedTopicId",
  "focusPreviewedTopic", "focusTopic", "isBreakoutFacilitator",
  "ownBreakoutGroup", "pairwiseKey", "previewAgendaTopic",
  "proposeAgendaAdvance", "recordAgendaSignal",
  "refreshAgendaTimingPlan", "reviewDeck", "reviewNavGesture",
  "sendCohostIntent", "tallyAgendaSignals", "topicLabel"]) {
  deps[name] = noop;
}
const api = playMod.create(deps);

test("phase3 seam6: elapsed, server step, clock reset html", () => {
  assert.equal(api.agendaElapsedSec(null), null);
  assert.equal(api.agendaElapsedSec({ agendaPausedElapsed: 42 }), 42);
  assert.equal(api.agendaElapsedSec(
    { agendaStartedAt: 1000 }, 61000), 60);
  const steps = [{ start: 0, end: 60 }, { start: 60, end: 180 }];
  assert.equal(api.serverClockStepAt(steps, 30), 0);
  assert.equal(api.serverClockStepAt(steps, 90), 1);
  assert.equal(api.serverClockStepAt([], 90), -1);
  assert.equal(api.agendaClockResetHtml(null), "");
  const html = api.agendaClockResetHtml(
    { agenda: {}, role: "host" });
  assert.match(html, /Agenda clock: running/);
  assert.match(html, /data-room-agenda-clock-reset/);
});

test("phase3 seam6: room re-exports; bundle order", () => {
  assert.equal(typeof room.handleAgendaControlClick, "function");
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h14-sentinel-agenda-play.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h14-sentinel-agenda-play\.js/g) || [])
    .length, 2);
  const roomSrc = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  assert.ok(!roomSrc.includes("function tickAgendaTimer()"));
});
