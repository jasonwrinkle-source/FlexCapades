"use strict";
/* Steward live feedback 2026-12-19: host could not locate Setter
   recommended topics / agenda preview after launch. Root cause:
   agenda list existed only inside the closed Room controls drawer,
   unlabelled. Fix: named Agenda preview on host main surface +
   Stager room options before launch. */
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");
const agendaSrc = roomSource();
const src = roomSource(); // seam 3: agenda/focus moved out

const agenda = room.normalizeAgenda({
  source: "Setter encounter topics",
  topicIds: ["t1", "t2", "t3"],
  steps: [
    { activity: "Opening", topicIds: ["t1"], start: 0, end: 300 },
    { activity: "Development", topicIds: ["t2"] }
  ],
  topics: [
    { id: "t1", label: "Trust" }, { id: "t2", label: "Care" },
    { id: "t3", label: "Repair" }
  ]
});

// Host live view: named, counted, next topic, tappable, current marked.
const live = room.agendaPreviewHtml(agenda, {
  focusable: true, clock: true, currentTopicId: "t1", currentStepIndex: 0,
  stepLabel: "step 1 of 2"
});
assert.match(live, /data-room-agenda-preview/);
assert.match(live, /Agenda — recommended topics/);
assert.match(live, /3 topics · step 1 of 2 · next: Care/);
assert.match(live, /data-room-agenda-focus="t2"/, "recommended topic tappable to focus");
assert.match(live, /aria-current="step"/, "current step marked");
assert.match(live, /data-room-agenda-focus="t3"/, "every recommended topic listed");
// Unstepped topics list expanded under Agenda topics (raw agenda shape).
const loose = room.agendaPreviewHtml(
  { source: "Setter", topicIds: ["a", "b"], steps: [{ activity: "Open", topicIds: ["a"] }] },
  { focusable: true });
assert.match(loose, /Agenda topics/);
assert.match(loose, /data-room-agenda-focus="b"/);
assert.match(live, /data-room-clock/, "agenda clock rides the preview");

// Pre-launch / read-only: same list, no focus buttons.
const preview = room.agendaPreviewHtml(agenda, {});
assert.match(preview, /Agenda — recommended topics/);
assert.doesNotMatch(preview, /data-room-agenda-focus/);

// Empty state explains itself instead of vanishing.
assert.match(room.agendaPreviewHtml(null, {}), /Agenda — recommended topics/);

// Placement (Jason, 2026-12-21): agenda merged into the
// play-by-play drawer — same steps, one home, Back/Next with it.
assert.match(src, /playByPlayHtml = guidePlayByPlayHtml\(s, agendaWasOpen\)/);
assert.match(src, /return agendaPreviewHtml\(s\.agenda,[\s\S]{0,120}agendaClockResetHtml\(s\)/, "agenda merged into Guide play-by-play");
assert.match(src, /gwRoomAgendaSlot/);
assert.doesNotMatch(src, /agendaPreview \+ bindingHtml/,
  "agenda disclosure duplicate off the main surface");
assert.doesNotMatch(src, /breakoutHtml\(s, "controls"\) \+\s*agendaHtml/,
  "agenda no longer buried in Room controls drawer");
// Pre-launch: facilitator/room-options html carries the preview;
// Sentinel drawer suppresses the duplicate.
assert.doesNotMatch(agendaSrc, /hideAgendaPreview/, "Stager agenda stage retired; drawer is the one flow surface");
assert.doesNotMatch(src, /hostDetailsHtml \+= facilitatorModeHtml/,
  "control homes 2026-12-21: setup bundle out of room controls");
// Row poke previews locally for everyone; host Suggest sends
// to the facilitator, who moves the room (2026-12-25).
assert.match(src, /previewAgendaTopic\(s, tid\)/);
assert.match(src, /data-room-agenda-suggest-topic[\s\S]{0,400}suggestTopicToFacilitator/);
assert.ok(!src.includes("data-room-agenda-focus-room"),
  "no Focus-room control");
assert.match(src, /sendCohostIntent\("focus_topic"/);

console.log("setter-agenda-visibility: ok");
