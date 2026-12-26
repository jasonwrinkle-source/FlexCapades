"use strict";
/* Director-and-actor pilot (Jason 2026-12-20): two steering notes
   land in the next reply, one verbatim escalation spoken as
   written, tool directives consent-scoped, transcript recorded. */
const assert = require("node:assert");
const { FacilitatorSession } = require("../src/session");
const { llmConfig } = require("../src/providers");
(async () => {
  const spoken = [], mcpCalls = [], systems = [];
  let reply = "Pressing on cost, as directed. [[TOOL:highlight_reasons {}]]";
  const s = new FacilitatorSession({ room: "R1", scope: "whole",
    skin: "quest",
    mcp: { call: async (tool, args) => { mcpCalls.push([tool, args]);
      return { ok: true }; } },
    stt: async () => "what about cost",
    llm: async ({ system }) => { systems.push(system); return reply; },
    tts: async (t) => Buffer.from(t),
    speak: async (audio) => { spoken.push(audio.toString()); } });
  s.joinSeat({ id: "seat-1" });
  const seat = { id: "seat-1", voiceRoom: s.voiceRoom,
    consentGranted: true, skin: "quest" };
  s.addSteering("press on the cost reason");
  s.addSteering("wrap this topic after one more voice");
  let r = await s.turn("audio", seat);
  assert.match(systems[0], /press on the cost reason/);
  assert.match(systems[0], /wrap this topic/);
  assert.match(r.speechText, /Pressing on cost/);
  assert.equal(r.tools[0].tool, "highlight_reasons");
  /* Transcript relay (voice-before-bind, 2026-12-21):
     participant words queue for host_comment and flush when
     the MCP binding lands; no record_note call. */
  assert.ok(s.voiceQueue.some((q) => q.text === "audio" && q.source === "voice"),
    "transcript queued for flagship record");
  const relayed = [];
  s.fetchImpl = async (url, opts) => {
    relayed.push(JSON.parse(opts.body));
    return { ok: true, status: 200,
      json: async () => ({ ok: true }) };
  };
  s.setMcpBinding({ binding_id: "bind-1",
    host_secret: "test-secret" });
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(relayed.some((b) => b.action === "host_comment" &&
    b.text === "audio"),
    "transcript flows back as host_comment on bind");
  assert.ok(s.steering.every((n) => n.applied));
  // Escalation: worker holds floor, flagship line verbatim.
  reply = "[[ESCALATE]]";
  r = await s.turn("audio", seat);
  assert.equal(r.escalated, true);
  assert.ok(s.pendingEscalation);
  const line = "We pause here; the director will take this one.";
  r = await s.speakVerbatim(line);
  assert.equal(r.verbatim, true);
  assert.equal(spoken[spoken.length - 1], line);
  assert.equal(s.pendingEscalation, null);
  // Disallowed tool refused, read_ratings maps to room_state.
  reply = "Checking. [[TOOL:read_ratings {}]] [[TOOL:record_note {}]]";
  r = await s.turn("audio", seat);
  assert.equal(r.tools[0].tool, "room_state");
  assert.equal(r.tools[1].ok, false);
  // BYOK default, LiveKit Inference pilot-only.
  assert.equal(llmConfig({ CAPADES_LLM_URL: "https://broker/x",
    CAPADES_LLM_MODEL: "flagship" }).pilot, false);
  assert.equal(llmConfig({ CAPADES_LLM_PROVIDER:
    "livekit-inference" }).pilot, true);
  // Replay dedupe: poll re-delivery never re-queues/re-applies.
  const note = { id: "n1", text: "hold the recap" };
  assert.equal(s.addSteering(note).duplicate, undefined);
  assert.equal(s.addSteering(note).duplicate, true);
  assert.equal(s.addSteering({ id: "n1", text: "hold the recap" })
    .duplicate, true);
  assert.equal(s.addSteering("hold the recap").duplicate, true);
  reply = "Recapping.";
  r = await s.turn("audio", seat);
  assert.match(systems[systems.length - 1], /hold the recap/);
  assert.equal(s.addSteering(note).duplicate, true,
    "applied note replay still deduped");
  // Verbatim replay spoken once.
  const vline = { id: "v1", text: "Director line, once only." };
  await s.speakVerbatim(vline);
  const spokenCount = spoken.length;
  r = await s.speakVerbatim(vline);
  assert.equal(r.duplicate, true);
  assert.equal(spoken.length, spokenCount);
  // Malformed model tool JSON degrades, reply still spoken.
  reply = "Still here. [[TOOL:show_topic {topic: broken}]]";
  r = await s.turn("audio", seat);
  assert.match(r.speechText, /Still here/);
  assert.equal(r.tools[0].ok, false);
  assert.equal(r.tools[0].reason, "malformed_tool_json");
  console.log("director-actor pilot PASS");
})().catch((e) => { console.error(e); process.exit(1); });
