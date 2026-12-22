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
