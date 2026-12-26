"use strict";
/* Agenda randomization at creation (Jason, 2026-12-25): the
   exploration draw is baked in when the agenda is created and
   stored on it; prompt paste/re-paste/reconnect use it verbatim
   and never reshuffle. */
const assert = require("node:assert");
const agendaModule = require("../app/js/modules/10h2-sentinel-agenda.js");
const promptModule = require("../app/js/modules/10h35-sentinel-prompt-text.js");

const catalog = Array.from({ length: 30 }, (_, i) =>
  ({ id: "t" + (i + 1), label: "Topic " + (i + 1) }));
const uniq = (a) => [...new Set((a || []).filter(Boolean))];

const agendaApi = agendaModule.create({
  esc: (s) => String(s == null ? "" : s),
  uniq,
  fmtClock: (s) => String(s),
  topicLabel: (id) => "Label " + id,
  isMapTopic: () => true,
  isCohost: () => false,
  isBreakoutFacilitator: () => false,
  focusTopic: () => Promise.resolve({ ok: true }),
  ui: {}
});
const promptApi = promptModule.create({
  ui: {}, topicCatalog: () => catalog, uniq,
  topicLabel: (id) => "Label " + id
});

// Creation bakes the draw: 12 picks, none from the agenda itself.
const created = agendaApi.normalizeAgenda(
  { source: "Room agenda", topicIds: ["t1", "t2", "t3"] }, catalog);
assert.strictEqual(created.explorationDraw.length, 12,
  "draw baked at creation");
assert.ok(created.explorationDraw.every((id) =>
  !["t1", "t2", "t3"].includes(id)), "draw excludes agenda topics");
assert.strictEqual(new Set(created.explorationDraw).size, 12,
  "draw has no duplicates");

// Paste and re-paste: identical prompt text, order verbatim.
const paste1 = promptApi.shuffledExplorationText(created);
const paste2 = promptApi.shuffledExplorationText(created);
assert.ok(paste1.length > 0, "prompt carries the draw");
assert.strictEqual(paste1, paste2, "re-paste does not reshuffle");
const positions = created.explorationDraw.map((id) =>
  paste1.indexOf(id + " ("));
assert.ok(positions.every((p, i) => p >= 0 &&
  (i === 0 || p > positions[i - 1])),
  "prompt lists the stored draw in stored order");
assert.match(paste1, /baked in when this agenda was created/);
assert.doesNotMatch(paste1, /reshuffled every session/);

// Reconnect/receipt: normalize of the stored agenda (even with a
// catalog in hand, even after JSON round-trip) preserves the draw.
const received = agendaApi.normalizeAgenda(
  JSON.parse(JSON.stringify(created)), catalog);
assert.deepStrictEqual(received.explorationDraw,
  created.explorationDraw, "receipt preserves baked draw");
const receivedNoCatalog = agendaApi.normalizeAgenda(
  JSON.parse(JSON.stringify(created)));
assert.deepStrictEqual(receivedNoCatalog.explorationDraw,
  created.explorationDraw, "catalog-less receipt preserves draw");

// Legacy agenda with no stored draw: prompt never draws at paste.
const legacy = agendaApi.normalizeAgenda(
  { source: "Room agenda", topicIds: ["t1"] });
assert.deepStrictEqual(legacy.explorationDraw, []);
assert.strictEqual(promptApi.shuffledExplorationText(legacy), "",
  "no paste-time randomization for legacy agendas");

console.log("agenda-randomization-at-creation: ok");
