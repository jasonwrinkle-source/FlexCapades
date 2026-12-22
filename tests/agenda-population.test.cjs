"use strict";
/* Jason, 2026-12-21 (4th/5th agenda debug): agenda silently
   null when map-talk catalog empty, and when topics were
   picked but no Scribe context built. Proven pre-fix null,
   post-fix populated. */
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");
global.window = { SX: { SX_ACTIVE_SKIN: "questcapades" },
  location: { hostname: "x" } };
window.SX.sxSetterEncounterPlan = () => null;
window.SX.sxScribeStewardContext = () => null;
window.SX.sxGetGuidePlayState = () => null;
room._ui.topicCatalogOverride = null;
window.SX.sxMapTalkTopics = () => [];
window.SX.SX_SKIN_TOPICS = Array.from({ length: 15 },
  (_, i) => ({ id: "d" + i, label: "D" + i }));
assert.strictEqual(room.collectAgenda().topicIds.length, 12,
  "core catalog fallback populates default session");
room._ui.topicCatalogOverride = window.SX.SX_SKIN_TOPICS;
window.SX.sxScribeScopeIds = () => ["d5", "d6"];
assert.deepStrictEqual(room.collectAgenda().topicIds,
  ["d5", "d6"], "picked topics are the agenda");
delete window.SX.sxScribeScopeIds;
assert.strictEqual(room.collectAgenda().topicIds.length, 12);
const src = fs.readFileSync(
  "app/js/modules/10h-sentinel-room.js", "utf8");
assert.ok(src.includes("ui._agendaBindBusy"),
  "agenda bind retries while host agenda-less");
assert.ok(src.includes("data-room-agenda-empty"),
  "guide drawer explains empty agenda, never blank");
console.log("agenda-population ok");

/* Topic list/step mismatch (Jason, 2026-12-21): ~10 topics
   in 3 steps listed as comma buttons; clicking one read
   "step 2 of 3" as its place. Rows now carry N of M. */
const many = room.normalizeAgenda({
  source: "Guide", steps: [
    { start: 0, end: 300, activity: "Open", topicIds: [] },
    { start: 300, end: 900, activity: "Middle", topicIds: [] },
    { start: 900, end: 1800, activity: "Close", topicIds: [] }],
  topicIds: Array.from({ length: 10 }, (_, i) => "t" + i),
}, Array.from({ length: 10 },
  (_, i) => ({ id: "t" + i, label: i === 6 ? "Superheroes" : "T" + i })));
const preview = room.agendaPreviewHtml(many,
  { focusable: true, currentTopicId: "t6", currentStepIndex: 1 });
assert.ok(preview.includes("7 of 10 · Superheroes (current)"),
  "topic row carries its place in the whole agenda");
assert.ok(!preview.includes("</button>,"),
  "no comma-joined topic buttons");
assert.strictEqual((preview.match(/data-room-agenda-focus=/g) || []).length,
  10, "every topic is its own row/button");
console.log("agenda topic-list ok");
const agendaSrc = fs.readFileSync(
  "app/js/modules/10h2-sentinel-agenda.js", "utf8");
const navAt = agendaSrc.indexOf("data-room-review-prev");
assert.ok(navAt > -1 &&
  navAt < agendaSrc.indexOf("data-room-review-next", navAt) &&
  agendaSrc.indexOf("data-room-review-next", navAt) <
    agendaSrc.indexOf("data-room-review-live", navAt),
  "topic nav order Previous, Next, Return to Live");
console.log("topic nav order ok");
