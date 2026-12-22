"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { LiveKitAdapter, wavToPcm, resamplePcm, pcmToWav } =
  require("../src/livekit-adapter.js");

function wav({ rate = 22050, channels = 1, bits = 16, format = 1,
  samples }) {
  const bytes = bits / 8, dataLen = samples.length * bytes;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + dataLen, 4);
  buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(format, 20); buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * channels * bytes, 28);
  buf.writeUInt16LE(channels * bytes, 32);
  buf.writeUInt16LE(bits, 34);
  buf.write("data", 36); buf.writeUInt32LE(dataLen, 40);
  samples.forEach((s, i) => {
    const o = 44 + i * bytes;
    if (format === 3) buf.writeFloatLE(s, o);
    else if (bits === 8) buf[o] = s;
    else if (bits === 16) buf.writeInt16LE(s, o);
    else if (bits === 32) buf.writeInt32LE(s, o);
  });
  return buf;
}

test("stereo wav downmixes to mono, rate preserved", () => {
  const { pcm, sampleRate } = wavToPcm(wav({ channels: 2,
    samples: [1000, 3000, -2000, -4000] }));
  assert.equal(sampleRate, 22050);
  assert.deepEqual([...pcm], [2000, -3000]);
});
test("float32 and 8-bit wav decode to Int16 range", () => {
  assert.deepEqual([...wavToPcm(wav({ format: 3, bits: 32,
    samples: [0.5, -1] })).pcm], [16384, -32767]);
  assert.deepEqual([...wavToPcm(wav({ bits: 8,
    samples: [128, 255] })).pcm], [0, 32512]);
});
test("resample 22050->16000 keeps duration and level", () => {
  const pcm = new Int16Array(22050).fill(8000);
  const out = resamplePcm(pcm, 22050, 16000);
  assert.equal(out.length, 16000);
  assert.ok(out.every((v) => v === 8000));
});
test("published frames own their buffers at offset 0", async () => {
  /* rtc-node protoInfo() points native code at data.buffer
     ignoring byteOffset: subarray frames all publish the
     utterance's first 20ms looped (farting buzz live). */
  const a = Object.create(LiveKitAdapter.prototype);
  const frames = [];
  a.sdk = { AudioFrame: class {
    constructor(data) { this.data = data; } } };
  a.source = { captureFrame: async (f) => frames.push(f.data) };
  const pcm = new Int16Array(320 * 4);
  for (let i = 0; i < 4; i++) pcm.fill(1000 * (i + 1), i * 320, (i + 1) * 320);
  await a.publish(pcmToWav(pcm, 16000));
  const speech = frames.slice(0, 4);
  assert.deepEqual(speech.map((f) => f[0]), [1000, 2000, 3000, 4000]);
  for (const f of speech) {
    assert.equal(f.byteOffset, 0);
    assert.equal(f.buffer.byteLength, f.byteLength);
  }
});
test("concurrent publish calls never interleave frames", async () => {
  const a = Object.create(LiveKitAdapter.prototype);
  const order = [];
  a.sdk = { AudioFrame: class {
    constructor(data) { this.data = data; } } };
  a.source = { captureFrame: async (f) => {
    await new Promise((r) => setTimeout(r, 1));
    order.push(f.data[0]); } };
  const mk = (v) => pcmToWav(new Int16Array(320 * 3).fill(v), 16000);
  await Promise.all([a.publish(mk(111)), a.publish(mk(222))]);
  const first222 = order.indexOf(222);
  assert.ok(first222 >= 3, "second utterance starts after first");
  assert.ok(!order.slice(first222).includes(111));
});
