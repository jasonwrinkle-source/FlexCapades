"use strict";
const assert = require("node:assert");
const { FacilitatorSession } = require("../src/session");
(async () => {
  const spoken = [];
  const s = new FacilitatorSession({ room: "R1", scope: "whole",
    skin: "quest",
    mcp: { call: async () => ({ ok: true }) },
    llm: async () => "Welcome in. First topic: trust. Who starts?",
    tts: async (t) => Buffer.from(t),
    speak: async (a) => { spoken.push(a.toString()); } });
  s.announceHeard = true;
  const r = await s.typedTurn("Begin now (agenda-playback).",
    { id: "seat-host" }, { audience: "start_cue", id: "cue-1" });
  assert.equal(r.startCue, true);
  assert.match(r.answerText, /Welcome in/);
  assert.ok(spoken.some((t) => /Welcome in/.test(t)), "spoken aloud");
  assert.ok(!s.voiceQueue.some((q) => /Begin now/.test(q.text)), "cue never relayed as participant words");
  const dup = await s.typedTurn("Begin now.", { id: "seat-host" },
    { audience: "start_cue", id: "cue-1" });
  assert.equal(dup.duplicate, true);
  console.log("start-cue ok");
})().catch((e) => { console.error(e); process.exit(1); });
/* Topic steering pins (2026-12-22 'what' riff). */
(async () => {
  const systems = [];
  const s = new FacilitatorSession({ room: "R2", scope: "whole",
    skin: "quest", mcp: { call: async () => ({ ok: true }) },
    llm: async (a) => { systems.push(a.system);
      return "On Superheroes, GM versus player is the tension."; },
    tts: async (t) => Buffer.from(t),
    speak: async () => {} });
  s.announceHeard = true;
  const ctx = "Topic: Superheroes (xqu0023). Poles: as GM / as player.";
  await s.typedTurn("Begin now.", { id: "seat-host" },
    { audience: "start_cue", id: "cue-2", topicId: "xqu0023",
      topicContext: ctx });
  assert.equal(s.topicContext, ctx, "cue context lands");
  assert.equal(s.lastTopic, "xqu0023");
  assert.match(systems[0], /CURRENT TOPIC \(home base/);
  assert.match(systems[0], /Superheroes/);
  assert.match(systems[0], /never riff on/);
  const silent = await s.typedTurn("Topic: Trust.",
    { id: "seat-host" }, { audience: "topic_context",
      id: "ctx-1", topicId: "xqu0001",
      topicContext: "Topic: Trust (xqu0001)." });
  assert.equal(silent.relayed, false);
  assert.equal(silent.answerText, null, "context update silent");
  assert.match(s.topicContext, /Trust/, "focus change re-anchors");
  console.log("topic-steering ok");
})().catch((e) => { console.error(e); process.exit(1); });

/* Tangent/host-direction + widget surface pins
   (Jason 2026-12-22: dismissive of host tangents,
   widget never surfaced). */
(async () => {
  const calls = []; const systems = [];
  const s = new FacilitatorSession({ room: "R3", scope: "whole",
    skin: "quest",
    mcp: { call: async (tool, args) => {
      calls.push([tool, args]); return { ok: true }; } },
    llm: async (a) => { systems.push(a.system);
      return "Surfacing the widget now, Jason."; },
    tts: async (t) => Buffer.from(t),
    speak: async () => {} });
  s.announceHeard = true;
  await s.typedTurn("Begin now.", { id: "seat-host" },
    { audience: "start_cue", id: "cue-3", topicId: "xqu0001",
      topicContext: "Topic: Seating roles." });
  assert.ok(calls.some(([tool, a]) => tool === "show_topic" &&
    a.topic_id === "xqu0001"), "cue surfaces widget");
  assert.match(systems[0], /HOST DIRECTION OUTRANKS/);
  assert.match(systems[0], /TANGENTS FROM ANYONE get engaged/);
  assert.doesNotMatch(systems[0],
    /Every reply must be about this topic/);
  calls.length = 0;
  await s.typedTurn("you need to surface the topic widget",
    { id: "seat-host", voiceRoom: s.voiceRoom }, { audience: "group", id: "ask-3",
      topicId: "xqu0001",
      topicContext: "Topic: Seating roles." });
  assert.ok(calls.some(([tool]) => tool === "show_topic"),
    "asked surfaces widget");
  console.log("tangent-widget ok");
})().catch((e) => { console.error(e); process.exit(1); });

/* Topic propagation pins (Jason 23:52 build 2349:
   facilitator said no topic set yet). Voice turns apply
   topic opts; cue text never becomes topic context;
   explicit empty clears a stale topic. */
(async () => {
  const systems = [];
  const s = new FacilitatorSession({ room: "R4", scope: "whole",
    skin: "quest", mcp: { call: async () => ({ ok: true }) },
    llm: async (a) => { systems.push(a.system);
      return "On Trust, then: who goes first?"; },
    tts: async (t) => Buffer.from(t),
    speak: async () => {} });
  s.announceHeard = true;
  const seat = { id: "seat-1", voiceRoom: s.voiceRoom,
    consentGranted: true };
  await s.turn("what is the topic?", seat,
    { topicId: "xqu0001",
      topicContext: "Topic: Trust. Poles: earned / given." });
  assert.match(systems[0], /CURRENT TOPIC \(home base/);
  assert.match(systems[0], /Topic: Trust/);
  assert.doesNotMatch(systems[0], /none set yet/);
  assert.equal(s.lastTopic, "xqu0001");
  s.clearTopicContext();
  assert.equal(s.topicContext, null);
  assert.equal(s.lastTopic, null);
  await s.typedTurn("Begin now (discord-voice).",
    { id: "seat-host" },
    { audience: "start_cue", id: "cue-4" });
  assert.ok(!s.topicContext,
    "cue text is direction, never stored as the topic");
  assert.match(systems[systems.length - 1],
    /no topic is set yet/);
  console.log("topic-propagation ok");
})().catch((e) => { console.error(e); process.exit(1); });
