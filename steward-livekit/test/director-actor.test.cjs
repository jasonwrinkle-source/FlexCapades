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
  assert.ok(mcpCalls.some(([t]) => t === "record_note"),
    "transcript flows back as MCP-readable record");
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
  console.log("director-actor pilot PASS");
})().catch((e) => { console.error(e); process.exit(1); });
