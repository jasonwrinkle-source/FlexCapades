"use strict";
/* Private AI voice (Jason 2026-12-21): one participant's full-duplex
   voice conversation with the AI, independent of the group. */
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { FacilitatorSession } = require("../src/session.js");
const { WorkerManager } = require("../src/worker.js");

function priv(over = {}) {
  return new FacilitatorSession({ room: "K7QX", scope: "private-abc123",
    skin: "flexcapades",
    mcp: { call: async () => { throw new Error("mcp_must_not_be_called"); } },
    stt: async () => "how do I rate this topic?",
    llm: async () => "Tap a pole, then drag toward how strongly it fits.",
    tts: async (s) => Buffer.from("wav:" + s),
    speak: async () => {}, ...over });
}
const owner = (s, over = {}) => ({ id: "seat-abc123",
  voiceRoom: s.voiceRoom, consentGranted: true, ...over });

test("private scope: own LiveKit room, owner seat only", async () => {
  const s = priv();
  assert.strictEqual(s.voiceRoom, "capades-K7QX-private-abc123");
  assert.strictEqual(s.identity, "agent-private-abc123");
  assert.strictEqual(s.private, true);
  await assert.rejects(
    () => s.turn("hi", owner(s, { id: "seat-other" })),
    /private_scope_wrong_seat/);
  const voices = [];
  s.tts = async (text, opts) => {
    voices.push(opts.voice); return Buffer.from("wav"); };
  const out = await s.turn("hi", owner(s));
  assert.match(out.speechText, /Tap a pole/);
  assert.ok(voices.length && voices.every((v) => v === "steward"),
    "private Steward voice stays Ashley, distinct from room");
});

test("private: short voice intro, full disclaimer in text", async () => {
  const s = priv();
  assert.match(s.announce(), /Private Steward voice/);
  assert.match(s.announce(), /Full privacy note is in text above/);
  assert.ok(s.announce().length < 110, "voice intro stays very short");
  assert.doesNotMatch(s.announce(), /ten minutes|opt out/);
  assert.match(s.systemPrompt(), /group cannot/);
  assert.doesNotMatch(s.systemPrompt(), /Room tools/);
  /* Once per room+seat: a reconnected session for the same
     private scope does not repeat the intro. */
  let spoken = 0;
  const first = priv({ room: "ONCE1",
    speak: async () => { spoken++; } });
  await first.announceSpoken();
  const afterFirst = spoken;
  assert.ok(afterFirst > 0);
  const again = priv({ room: "ONCE1",
    speak: async () => { spoken++; } });
  const a = await again.announceSpoken();
  assert.strictEqual(a.deduped, true);
  assert.strictEqual(spoken, afterFirst);
});

test("private: no record_note, no room tools, no escalate, no steering",
  async () => {
    let mcpCalls = 0;
    const s = priv({
      mcp: { call: async () => { mcpCalls++; return {}; } },
      llm: async () => '[[TOOL:show_topic {"topic":"x"}]] Try the slider.' });
    const out = await s.turn("hi", owner(s));
    assert.strictEqual(mcpCalls, 0);
    assert.deepStrictEqual(out.tools,
      [{ tool: "show_topic", ok: false,
         reason: "private_scope_no_room_tools" }]);
    assert.doesNotMatch(out.speechText, /TOOL/);
    assert.deepStrictEqual(s.addSteering("slow down"),
      { ok: false, reason: "private_scope" });
    const esc = priv({ llm: async () => "[[ESCALATE]]" });
    const out2 = await esc.turn("hi", owner(esc));
    assert.notStrictEqual(out2.escalated, true);
    assert.strictEqual(esc.pendingEscalation, null);
  });

test("private: caps are ceilings, assignment cannot raise them", () => {
  const s = priv({ caps: { maxDurationMinutes: 180, maxTokens: 99999,
    maxParticipants: 12 } });
  assert.strictEqual(s.caps.maxDurationMinutes, 10);
  assert.strictEqual(s.caps.maxTokens, 4000);
  assert.strictEqual(s.caps.maxParticipants, 1);
});

test("private: consent still explicit, vanilla still law", async () => {
  const s = priv();
  assert.strictEqual(
    (await s.turn("hi", owner(s, { consentGranted: false }))).dropped,
    true);
  assert.throws(() => priv({ skin: "sexcapades" }), /vanilla_law/);
});

test("worker: private assignment shape refused unless owner+consent",
  async () => {
    const wm = new WorkerManager({ env: {}, log: () => {} });
    const base = { room: "K7QX", scope: "private-abc123",
      skin: "flexcapades", capability: "x".repeat(30),
      tokenUrl: "https://capades.io/voice-token.php" };
    await assert.rejects(() => wm.start({ ...base, seats: {} }),
      /private_scope_seat_mismatch/);
    await assert.rejects(() => wm.start({ ...base, seats: {
      "seat-other": { consentGranted: true } } }),
      /private_scope_seat_mismatch/);
    await assert.rejects(() => wm.start({ ...base, seats: {
      "seat-abc123": { consentGranted: false } } }),
      /private_scope_seat_mismatch/);
    await assert.rejects(() => wm.start({ ...base, seats: {
      "seat-abc123": { consentGranted: true, veiled: true } } }),
      /private_scope_seat_mismatch/);
  });

test("worker: private concurrency cap degrades plainly", async () => {
  const wm = new WorkerManager({ env: {}, log: () => {},
    caps: { maxPrivateSessions: 1 } });
  wm.sessions.set("K7QX:private-a", { startedAt: Date.now(),
    session: { scope: "private-a", seats: new Map(),
      participantMinutes: () => 0 } });
  assert.strictEqual(wm.capHit("private-b"), "private_session_cap");
  assert.strictEqual(wm.capHit("whole"), null);
});

test("php: private_start contract pins", () => {
  const php = ["voice-token.php", "voice-token-lib.php",
    "voice-typed-asks-lib.php", "voice-token-store-lib.php",
    "voice-token-session-actions-lib.php",
    "voice-token-facilitator-actions-lib.php",
    "voice-token-private-actions-lib.php"].map((f) => fs.readFileSync(
    path.join(__dirname, "..", "..", "site-tree", "public_html",
      "hosted", "api", f), "utf8")).join("\n");
  for (const pin of ["private_start", "private_stop",
      "private_consent_required", "private_veiled_refused",
      "private_concurrent_cap", "private_start_rate_cap",
      "private_scope_no_director", "private_scope_seat_owned",
      "voice_private_starts", "validVoiceScope",
      "voice_seat_state", "recordVoiceGate",
      "privateGateSkinOrFail", "private_gate_unknown",
      "session_skin"])
    assert.ok(php.includes(pin), pin);
  // Gate is server-derived: participant claims are not read.
  assert.ok(!php.includes("$input['veiled']"),
    "private_start must not read client veiled claim");
  const privSrc = fs.readFileSync(
    path.join(__dirname, "..", "..", "site-tree", "public_html",
      "hosted", "api", "voice-token-private-actions-lib.php"), "utf8");
  assert.ok(!privSrc.includes("$input['skin']"),
    "private_start must not read client skin claim");
});

test("private: joinSeat refuses other seats (help build guard kept)", () => {
  const s = priv();
  assert.strictEqual(s.joinSeat({ id: "seat-other" }).ok, false);
  assert.strictEqual(s.joinSeat({ id: "seat-abc123" }).ok, true);
  assert.match(s.systemPrompt(), /widgets, sliders, poles/);
});
