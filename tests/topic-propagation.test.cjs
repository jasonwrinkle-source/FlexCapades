"use strict";
/* Topic propagation (Jason live 2026-12-22 23:52, build
   2349: facilitator said no topic set yet in a room with
   a bound agenda). Pins: bound topic resolves focus ->
   current step -> first agenda across agenda shapes;
   the name relays (never the id); topic_context re-sends
   on a cadence instead of once-ever; topic rides every
   relay top-level and is durable server-side; widget
   forced open live; genuinely-none is plain + one tap. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const livekit = require(
  "../app/js/modules/10h15-sentinel-livekit.js");

function api() {
  const store = {};
  return livekit.create({
    ui: {},
    topicLabel: (id) => id,
    sxLocalStore: () => ({
      get: (k) => store[k] ?? null,
      set: (k, v) => { store[k] = v; } }),
    voiceTransport: () => "discord",
    focusTopic: () => {},
    renderLive: () => {},
    status: () => {},
    sxTimers: () => ({ setTimeout, clearTimeout }),
  });
}

test("bound topic: focus, else current step, else first agenda", () => {
  const a = api();
  // Focus wins over agenda order.
  assert.equal(a.boundTopicId({
    focus: { topicId: "t2" },
    agenda: { topicIds: ["t1", "t2"] } }), "t2");
  // Steps-only agenda, focus null: used to resolve null.
  assert.equal(a.boundTopicId({
    focus: null,
    agenda: { steps: [
      { activity: "Opening", topicIds: [] },
      { activity: "Exploring", topicIds: ["t1", "t2"] }] },
    questions: [] }), "t1");
  // Step topics as records; topics-only agenda.
  assert.equal(a.boundTopicId({
    focus: null,
    agenda: { steps: [{ topics: [{ id: "t9" }] }] } }), "t9");
  assert.equal(a.boundTopicId({
    focus: null,
    agenda: { topics: [{ id: "t3", label: "Three" }] } }),
    "t3");
  // Current step beats first agenda topic.
  assert.equal(a.boundTopicId({
    focus: null, step: -1,
    agenda: { currentStepIndex: 1, steps: [
      { topicIds: ["t1"] }, { topicIds: ["t2"] }] } }), "t2");
  assert.equal(a.boundTopicId({
    focus: null, step: 1,
    agenda: { topicIds: ["t1", "t2"] } }), "t2");
  // Questions only; genuinely none.
  assert.equal(a.boundTopicId({
    focus: null, agenda: null,
    questions: [{ id: "t7", label: "Seven" }] }), "t7");
  assert.equal(a.boundTopicId({
    focus: null, agenda: { steps: [], topicIds: [] },
    questions: [] }), null);
  assert.equal(a.roomTopicContext({
    focus: null, agenda: null, questions: [] }), null);
});

test("topic context carries the name, never the id", () => {
  const a = api();
  const ctx = a.roomTopicContext({
    focus: null, step: -1,
    agenda: {
      steps: [{ topicIds: ["xqu0023", "xqu0001"] }],
      topics: [
        { id: "xqu0023", label: "Superheroes" },
        { id: "xqu0001", label: "Seating roles" }] },
    questions: [] });
  assert.equal(ctx.topicId, "xqu0023");
  assert.match(ctx.text, /Topic: Superheroes\./);
  assert.match(ctx.text, /Coming up: Seating roles\./);
  assert.ok(!ctx.text.includes("xqu0023"),
    "identifier never spoken");
});

test("topic_context re-sends on cadence, not once-ever", () => {
  const a = api();
  const s = { role: "host", me: "seat-host", focus: null,
    step: -1, questions: [],
    agenda: { topicIds: ["t1"],
      topics: [{ id: "t1", label: "Trust" }] } };
  const first = a.typedAsksForScope(s, "whole")
    .filter((x) => x.audience === "topic_context");
  assert.equal(first.length, 1);
  assert.match(first[0].topic_context, /Topic: Trust\./);
  a.clearSentTypedAsks(s, first);
  const again = a.typedAsksForScope(s, "whole")
    .filter((x) => x.audience === "topic_context");
  assert.equal(again.length, 0, "no flood inside cadence");
  // Bot rebuilt/reclaimed 21s later: re-anchor unprompted.
  s._topicCtxSentAt.whole = Date.now() - 21000;
  const resent = a.typedAsksForScope(s, "whole")
    .filter((x) => x.audience === "topic_context");
  assert.equal(resent.length, 1, "cadence re-send lands");
  assert.notEqual(resent[0].id, first[0].id,
    "fresh id so worker dedupe cannot eat it");
});

test("topic rides every relay and is durable server-side", () => {
  const host = fs.readFileSync(
    "app/js/modules/10h15-sentinel-livekit.js", "utf8");
  assert.match(host, /topic_id: ctx \? ctx\.topicId : ""/);
  assert.match(host, /topic_context: ctx \? ctx\.text : ""/);
  assert.equal(
    (host.match(/brainRelayFields\(s\)/g) || []).length - 1, 3,
    "assign + update + distribute all carry topic");
  assert.match(host, /ui\._topicRelayedKey !== topicKey/,
    "focus/agenda move relays from the render path");
  const { voiceTokenSource } = require("./helpers/family-source.cjs");
  const php = voiceTokenSource();
  const lib = fs.readFileSync(
    "site-tree/public_html/hosted/api/" +
    "voice-typed-asks-lib.php", "utf8");
  assert.match(lib, /function topicFromInput/);
  assert.match(lib, /function topicContextEnc/);
  assert.match(php, /'topic_id',\s*\n?\s*'topic_context_enc'/);
  assert.equal(
    (php.match(/'topic_context' =>\s*\n?\s*topicContextDec/g)
      || []).length, 2,
    "claim and update payloads both restore topic");
  assert.match(php, /carryTopicId/,
    "transport switch carries the topic");
});

test("widget forced open live; none is plain + one tap", () => {
  const panels = fs.readFileSync(
    "app/js/modules/10h23-sentinel-live-panels.js", "utf8");
  assert.match(panels, /boundTopicIdForPanel\(s\)/,
    "agenda-bound topic shows before focus lands");
  assert.match(panels, /data-room-no-topic>No topic set yet\./);
  assert.match(panels, /data-room-set-first-topic/);
  assert.match(panels, /Set first topic/);
  const core = fs.readFileSync(
    "app/js/modules/10h55-sentinel-live-core.js", "utf8");
  assert.match(core, /if \(q2 && q2\.id\) widgetOpen = true;/);
  const wire = fs.readFileSync(
    "app/js/modules/10h41-sentinel-wire.js", "utf8");
  assert.match(wire,
    /data-room-set-first-topic.*advance\(1\)/s);
});
