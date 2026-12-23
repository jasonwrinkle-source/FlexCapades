"use strict";
const test = require("node:test"); const assert = require("node:assert");
const { ttsConfig, makeTts, makeInferenceStt, INFERENCE_TTS_DEFAULT_MODEL } =
  require("../src/providers.js");
test("retired tts model migrates to flash", () => {
  assert.equal(INFERENCE_TTS_DEFAULT_MODEL,
    "inworld/inworld-tts-2-flash");
  assert.equal(ttsConfig({ CAPADES_TTS_PROVIDER: "livekit-inference",
    CAPADES_TTS_MODEL: "inworld/inworld-tts-1.5-mini" }).model,
    "inworld/inworld-tts-2-flash"); });
test("tts circuit breaker: one failure, then robot fast", async () => {
  let calls = 0;
  const tts = makeTts({ CAPADES_TTS_PROVIDER: "livekit-inference" },
    { createTts: () => ({ stream: () => { calls++;
        throw new Error("ws_error"); } }),
      localTts: async () => Buffer.from("robot") });
  assert.equal(String(await tts("hi")), "robot");
  assert.equal(String(await tts("again")), "robot");
  assert.equal(calls, 1); assert.equal(tts.stats.fallback, 2); });

test("stt resolves on final, not stream close", async () => {
  const { pcm16ToWav } = require("../src/providers.js");
  const wav = pcm16ToWav(new Int16Array(16000).fill(1000));
  const stt = makeInferenceStt(
    { CAPADES_STT_PROVIDER: "livekit-inference" },
    { finalGraceMs: 10, frameOf: (x) => x,
      createStt: () => ({ stream: () => ({
        pushFrame() {}, flush() {}, endInput() {},
        async *[Symbol.asyncIterator]() {
          yield { type: 2, alternatives: [{ text: "hello room" }] };
          await new Promise((r) => setTimeout(r, 5000));
          yield { type: 2, alternatives: [{ text: "late" }] };
        } }) }) });
  const t0 = Date.now();
  assert.equal(await stt(wav), "hello room");
  assert.ok(Date.now() - t0 < 2000, "must not wait for close");
});
test("tts resolves on frame idle, not stream close", async () => {
  const tts = makeTts({ CAPADES_TTS_PROVIDER: "livekit-inference" },
    { idleMs: 10,
      createTts: () => ({ stream: () => ({
        pushText() {}, flush() {}, endInput() {},
        async *[Symbol.asyncIterator]() {
          yield { frame: { data: new Int16Array([1, 2, 3]),
            sampleRate: 16000, channels: 1 } };
          await new Promise((r) => setTimeout(r, 5000));
        } }) }),
      localTts: async () => Buffer.from("robot") });
  const t0 = Date.now();
  const wav = await tts("hi", { voice: "steward" });
  assert.ok(wav.length > 44);
  assert.ok(Date.now() - t0 < 2000, "must not wait for close");
});
test("speakText queues playback without awaiting it", async () => {
  const { FacilitatorSession } = require("../src/session.js");
  const s = new FacilitatorSession({ room: "r9", scope: "whole",
    skin: "vanilla", mcp: null, stt: async () => "x",
    llm: async () => "y",
    tts: async () => Buffer.from("wav") });
  let queued = 0;
  s.speak = () => new Promise((r) => setTimeout(r, 5000));
  s.speakQueued = () => { queued += 1; };
  const t0 = Date.now();
  await s.speakText("One. Two.", "steward");
  assert.equal(queued, 2);
  assert.ok(Date.now() - t0 < 1000);
});

test("byok repost only when host never acked; turn_key stable",
  async () => {
  const { FacilitatorSession } = require("../src/session.js");
  const s = new FacilitatorSession({ room: "r9", scope: "whole",
    skin: "vanilla", mcp: null, stt: async () => "x",
    llm: async () => "y", tts: async () => Buffer.from("wav"),
    speak: async () => {} });
  const posted = [];
  s.onByokRequest = (req) => posted.push(req);
  s.byokTag = 7;
  const gen = s.llm({ model: "byok:gemini:gemini-3.8-flash",
    system: "s", text: "hi", maxTokens: 128 });
  gen.catch(() => {});
  assert.equal(posted.length, 1);
  const payload = JSON.parse(posted[0].payload);
  assert.equal(payload.turn_key, "r9:whole:7");
  // Unacked: repost allowed, same turn_key, new id.
  assert.equal(s.retryByokPending(7), 1);
  assert.equal(posted.length, 2);
  assert.notEqual(posted[1].id, posted[0].id);
  assert.equal(JSON.parse(posted[1].payload).turn_key,
    "r9:whole:7");
  // Host ack: generation running, never repost again.
  assert.equal(s.byokPartial(posted[1].id, "",
    { ack: true, relayPickupMs: 12 }), true);
  assert.equal(s.byokPendingInfo(7)[0].acked, true);
  assert.equal(s.retryByokPending(7), 0);
  assert.equal(posted.length, 2);
  s.byokResult(posted[1].id, "one reply only");
  assert.equal(await gen, "one reply only");
});

test("byok ack identity: logged + stored, stale ack ignored",
  async () => {
  const { FacilitatorSession } = require("../src/session.js");
  const logs = [];
  const s = new FacilitatorSession({ room: "r9", scope: "whole",
    skin: "vanilla", mcp: null, stt: async () => "x",
    llm: async () => "y", tts: async () => Buffer.from("wav"),
    speak: async () => {},
    log: (...a) => logs.push(a.join(" ")) });
  const posted = [];
  s.onByokRequest = (req) => posted.push(req);
  // Stale/unknown ack must not label the running turn.
  assert.equal(s.byokPartial("byok-stale", "",
    { ack: true, provider: "gemini",
      model: "gemini-2.5-flash", thinking: "budget0" }), false);
  assert.equal(s.byokTiming?.model, undefined);
  const gen = s.llm({ model: "byok:gemini:gemini-3.8-flash",
    system: "s", text: "hi", maxTokens: 128 });
  gen.catch(() => {});
  // Host ack partial as typedTurn delivers it.
  const r = await s.typedTurn(JSON.stringify({
    for: posted[0].id, ack: true, text: "",
    provider: "gemini", model: "gemini-3.8-flash",
    thinking: "low", relay_pickup_ms: 42 }),
    { id: "seat-host" }, { audience: "byok_llm_partial" });
  assert.equal(r.resolved, true);
  assert.equal(s.byokTiming.provider, "gemini");
  assert.equal(s.byokTiming.model, "gemini-3.8-flash");
  assert.equal(s.byokTiming.thinking, "low");
  assert.equal(s.byokTiming.relayPickupMs, 42);
  const ack = logs.find((l) => l.includes("byok_host_ack"));
  assert.ok(ack && ack.includes("model:gemini-3.8-flash") &&
    ack.includes("thinking:low"), ack);
  s.byokResult(posted[0].id, "one reply");
  assert.equal(await gen, "one reply");
});

test("voice systemPrompt lean, rules pinned", () => {
  const { FacilitatorSession } = require("../src/session.js");
  const mk = (scope, topic) => {
    const s = new FacilitatorSession({ room: "r1", scope,
      skin: "vanilla", mcp: null, stt: async () => "x",
      llm: async () => "y", tts: async () => Buffer.from("w") });
    if (topic) s.setTopicContext(topic, "t1");
    return s;
  };
  const topic = "Trust (xqu0001): poles reliance vs " +
    "guardedness; reasons: earned history, betrayal " +
    "cost, openness.";
  const withTopic = mk("whole", topic).systemPrompt();
  const noTopic = mk("whole").systemPrompt();
  // Was 3381 / 2461 chars (2026-12-23 slice); max topic
  // (800) must fit the 4000-char BYOK system slice whole,
  // tools/escalate included.
  assert.ok(withTopic.length < 2900, withTopic.length);
  assert.ok(noTopic.length < 2200, noTopic.length);
  const maxTopic = mk("whole", "T".repeat(800)).systemPrompt();
  assert.ok(maxTopic.length < 4000, maxTopic.length);
  assert.match(maxTopic.slice(0, 4000), /\[\[ESCALATE\]\]/);
  assert.match(maxTopic, /then you answer anyway\.$/);
  for (const phrase of [
    /Discuss the topic itself, substantively/,
    /not a moderation-only announcer/, /steelman/,
    /Discovery, not agreement/,
    /Never substitute generic moderation/,
    /first under eight words/, /under forty words/,
    /CURRENT TOPIC \(home base, discuss THIS\)/,
    /HOST DIRECTION OUTRANKS THE TOPIC/,
    /TANGENTS FROM ANYONE get engaged, not dismissed/,
    /parked: X — back after this topic/,
    /never riff on the word/,
    /surfacing on every phone/,
    /Never speak a topic identifier\/code/,
    /Do not single anyone out/,
    /never infer emotion or sincerity/,
    /Veiled seats: answer anonymously/,
    /Private\/Steward-alone material never spoken/,
    /never claim either cannot speak/,
    /positive rating is never standing permission/,
    /Stop means stop, immediately/,
    /phone numbers or outside referrals/,
    /Never claim a microphone glitch/,
    /Vanilla room: no sexual material/,
    /\[\[TOOL:show_topic/, /\[\[TOOL:highlight_reasons/,
    /\[\[TOOL:read_ratings/, /\[\[ESCALATE\]\]/,
  ]) assert.match(withTopic, phrase);
  assert.match(noTopic, /No topic set yet/);
  assert.match(noTopic, /never invent a subject/);
  // Steering-none text gone; real steering still lands.
  assert.doesNotMatch(withTopic, /Director steering/);
  const steered = mk("whole", topic);
  steered.steering.push({ id: "1", text: "Ask about cost.",
    applied: false });
  assert.match(steered.systemPrompt(),
    /Director steering \(flagship, follow in this reply\): Ask about cost\./);
  const priv = mk("private-seat1").systemPrompt();
  assert.match(priv, /group cannot/);
  assert.doesNotMatch(priv, /Room tools/);
});

test("streamed partial chunks do not emit duplicate host_comment echoes", async () => {
  const { FacilitatorSession } = require("../src/session.js");
  const s = new FacilitatorSession({
    room: "r1", scope: "whole", skin: "vanilla", mcp: null,
    stt: async () => "hello",
    llm: async ({ onPartial }) => {
      onPartial("Take your time.");
      onPartial("Stepping behind the screen helps.");
      return "Take your time. Stepping behind the screen helps. What feels hardest?";
    },
    tts: async (t) => Buffer.from(t),
    speak: async () => {},
    announced: true,
  });
  const out = await s.typedTurn("can we talk about trust",
    { id: "seat-1", voiceRoom: "capades-r1-whole", consentGranted: true },
    { id: "ask-42", audience: "group" });
  assert.equal(out.answerText,
    "Take your time. Stepping behind the screen helps. What feels hardest?");
  const facLines = s.voiceQueue.filter((q) => q.source === "worker-facilitator");
  assert.equal(facLines.length, 1,
    "exactly one canonical facilitator echo, zero partial fragments");
  assert.equal(facLines[0].clientId, "typed-ask-42");
  assert.equal(facLines[0].text, out.answerText);
});

test("byok repost keeps original request id aliased (no repost/ack deadlock)", async () => {
  const { FacilitatorSession } = require("../src/session.js");
  const posted = [];
  const s = new FacilitatorSession({
    room: "r1", scope: "whole", skin: "vanilla", mcp: null,
    stt: async () => "x", llm: async () => "unused",
    tts: async () => Buffer.from("w"), announced: true,
  });
  s.onByokRequest = (req) => posted.push(req);
  const gen = s.llm({ model: "byok:gemini:gemini-3.8-flash",
    system: "s", speaker: "Jason", text: "say stapler",
    byokTag: 9, transcript: [] });
  assert.equal(posted.length, 1);
  const id1 = posted[0].id;
  // Watchdog reposts before host ack arrives -> id2 issued,
  // id1 MUST remain aliased to the same pending entry!
  assert.equal(s.retryByokPending(9), 1);
  assert.equal(posted.length, 2);
  const id2 = posted[1].id;
  assert.notEqual(id1, id2);
  assert.equal(s.byokPendingInfo(9).length, 1,
    "one logical pending entry despite two aliased ids");
  // Host ack + result arrive for id1 after id2 was posted:
  assert.equal(s.byokPartial(id1, "", { ack: true,
    provider: "gemini", model: "gemini-3.8-flash", thinking: "low" }), true);
  assert.equal(s.byokPendingInfo(9)[0].acked, true);
  assert.equal(s.byokResult(id1, "Stapler!"), true);
  assert.equal(await gen, "Stapler!");
  // Both aliased ids cleared once settled:
  assert.equal(s.byokResult(id2, "Stapler!"), false);
  assert.equal(s.byokPending.size, 0);
});
