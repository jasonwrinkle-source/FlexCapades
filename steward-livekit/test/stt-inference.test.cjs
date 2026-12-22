"use strict";
/* Inference STT adapter: fake Agents SDK stream, no network, no keys. */
const test = require("node:test");
const assert = require("node:assert");
const { makeStt, makeInferenceStt, sttConfig, wavToPcm16 } =
  require("../src/providers");
const { pcmToWav } = require("../src/livekit-adapter");

function fakeDeps(events, seen = {}) {
  return { frameOf: (slice) => slice,
    createStt: (env) => { seen.env = env; return { stream: () => {
      const queue = [...events]; let ended = false;
      return { pushFrame: (f) => { seen.frames = (seen.frames || 0) + 1;
          seen.samples = (seen.samples || 0) + f.length; },
        flush: () => { seen.flushed = true; },
        endInput: () => { ended = true; seen.ended = true; },
        [Symbol.asyncIterator]: async function* () {
          while (queue.length) yield queue.shift();
          if (!ended) throw new Error("stream_not_ended");
        } }; } }; } };
}
const wav = (seconds = 1) =>
  pcmToWav(new Int16Array(16000 * seconds).fill(1000), 16000);

test("config: inference provider, defaults, byok precedence", () => {
  assert.equal(sttConfig({}).provider, "none");
  assert.equal(sttConfig({ CAPADES_STT_URL: "https://x" }).provider,
    "byok-url");
  const c = sttConfig({ CAPADES_STT_PROVIDER: "livekit-inference",
    CAPADES_STT_URL: "https://x" });
  assert.equal(c.provider, "livekit-inference");
  assert.equal(c.model, "deepgram/nova-3");
  assert.equal(c.language, "en");
});

test("wav parse: mono pcm and sample rate", () => {
  const { pcm, sampleRate } = wavToPcm16(wav(2));
  assert.equal(sampleRate, 16000);
  assert.equal(pcm.length, 32000);
  assert.equal(pcm[0], 1000);
});

test("inference: final transcripts joined, frames pushed, ended", async () => {
  const seen = {};
  const stt = makeInferenceStt(
    { CAPADES_STT_PROVIDER: "livekit-inference" },
    fakeDeps([{ type: 1, alternatives: [{ text: "hel" }] },
      { type: 2, alternatives: [{ text: "hello room" }] },
      { type: 2, alternatives: [{ text: "again" }] }], seen));
  assert.equal(await stt(wav(1)), "hello room again");
  assert.equal(seen.samples, 19200); /* 1s speech + 0.2s silence (latency) */
  assert.equal(seen.flushed, true);
  assert.equal(seen.ended, true);
});

test("inference: interim fallback when no final", async () => {
  const stt = makeInferenceStt({}, fakeDeps(
    [{ type: 1, alternatives: [{ text: "partial words" }] }]));
  assert.equal(await stt(wav(1)), "partial words");
});

test("inference: caps and empty audio refuse before provider", async () => {
  const stt = makeInferenceStt({}, fakeDeps([]));
  await assert.rejects(() => stt(wav(26)), /stt_too_long/);
  await assert.rejects(() => stt(Buffer.alloc(0)), /stt_empty_audio/);
});

test("inference: exhausted credits degrade, never bill", async () => {
  const deps = { frameOf: (s) => s, createStt: () => ({ stream: () => ({
    pushFrame() {}, flush() {}, endInput() {},
    [Symbol.asyncIterator]: async function* () {
      throw new Error("provider_http_429 quota"); } }) }) };
  await assert.rejects(
    () => makeInferenceStt({}, deps)(wav(1)), /stt_credits_exhausted/);
});

test("makeStt: unconfigured still refuses plainly", async () => {
  await assert.rejects(() => makeStt({})(wav(1)), /stt_not_configured/);
});
