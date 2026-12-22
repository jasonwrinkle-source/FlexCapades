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
