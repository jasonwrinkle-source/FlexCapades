"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { FacilitatorSession } = require("../src/session.js");
const { WorkerManager } = require("../src/worker.js");
const { UtteranceChunker, pcmToWav, wavToPcm } =
  require("../src/livekit-adapter.js");
const { McpClient } = require("../src/mcp-client.js");
function session(over = {}) {
  return new FacilitatorSession({ room: "K7QX", scope: "group-2",
    mcp: { call: async () => ({}) }, stt: async () => "hello room",
    llm: async () => "Welcome. Who would like to begin?",
    tts: async (s) => Buffer.from("wav:" + s), ...over });
}
const seat = (s, over = {}) => ({ id: "seat-1", voiceRoom: s.voiceRoom,
  consentGranted: true, ...over });
test("vanilla law: sex-map skin refused at construct and turn", async () => {
  assert.throws(() => session({ skin: "sexcapades" }), /vanilla_law/);
  const s = session();
  await assert.rejects(() => s.turn("x", seat(s, { skin: "sex" })),
    /vanilla_law/);
});
test("consent: no grant or opt-out drops audio before STT", async () => {
  let heard = 0;
  const s = session({ stt: async () => { heard++; return "hi"; } });
  assert.strictEqual((await s.turn(Buffer.from("a"),
    seat(s, { consentGranted: false }))).dropped, true);
  s.optOut("seat-1");
  assert.strictEqual((await s.turn(Buffer.from("a"), seat(s))).dropped, true);
  assert.strictEqual(heard, 0);
  assert.match(s.announce(), /opt out/);
  assert.match(s.announce(), /Nothing is recorded/);
});
test("spoken opt-out and pause stop capture/advance; resume recaps", async () => {
  const s = session({ stt: async () => "opt out" });
  assert.strictEqual((await s.turn(Buffer.from("a"), seat(s))).optedOut, true);
  const p = session(); p.lastTopic = "belonging";
  assert.match(p.pause(), /Paused/);
  assert.strictEqual((await p.turn("hello", seat(p))).paused, true);
  assert.match(p.resume(), /belonging/);
});
test("degrade: STT/LLM/TTS failure falls back to nonvoice text", async () => {
  for (const stage of ["stt", "llm", "tts"]) {
    const over = {}; over[stage] = async () => { throw new Error("down"); };
    const s = session(over);
    const out = await s.turn(Buffer.from("a"), seat(s));
    assert.strictEqual(out.degraded, true, stage);
    assert.strictEqual(out.fallback, "nonvoice", stage);
    assert.ok(out.speechText.length > 0, stage);
  }
});
test("caps: participants, rate, tokens, duration degrade plainly", async () => {
  const s = session({ caps: { maxParticipants: 1, maxTurnsPerMinute: 1 } });
  assert.ok(s.joinSeat({ id: "a" }).ok);
  assert.strictEqual(s.joinSeat({ id: "b" }).reason, "participant_cap");
  await s.turn("one", seat(s));
  assert.strictEqual((await s.turn("two", seat(s))).reason, "rate_cap");
  let t = 0;
  const d = session({ now: () => t, caps: { maxDurationMinutes: 1 } });
  t = 61000;
  assert.strictEqual((await d.turn("x", seat(d))).reason, "duration_cap");
  const k = session({ caps: { maxTokens: 1 } }); k.tokensUsed = 5;
  assert.strictEqual((await k.turn("x", seat(k))).reason, "token_cap");
});
test("privacy: transcript ring capped, cleared on close, no referral lines", async () => {
  const s = session({ caps: { maxTranscriptTurns: 2 },
    llm: async () => "Stay with me. Call 988 or a hotline now. Go on." });
  const out = await s.turn("I am struggling", seat(s, { veiled: true,
    name: "Secret", nameSharedScopes: ["group-2"] }));
  assert.ok(!/988|hotline/.test(out.speechText));
  assert.strictEqual(s.counters.veiledTurns, 1);
  await s.turn("more", seat(s)); await s.turn("more", seat(s));
  assert.ok(s.transcript.length <= 2);
  s.close(); assert.strictEqual(s.transcript.length, 0);
  assert.ok(!/hotline|988|helpline/i.test(s.systemPrompt().replace(
    "phone numbers or outside referrals", "")));
});
test("conduct prompt: steelman, deference only at 5+, counters only", () => {
  const s = session();
  assert.match(s.systemPrompt(), /steelman/);
  assert.match(s.systemPrompt(), /Do not single anyone out/);
  for (let i = 0; i < 5; i++) s.joinSeat({ id: "s" + i });
  assert.match(s.systemPrompt(), /deference/);
  assert.match(s.systemPrompt(), /never infer emotion/);
});
test("manager: many rooms isolated, free-tier cap degrades, sex refused", async () => {
  const joined = [];
  const m = new WorkerManager({ caps: { maxRooms: 2 }, log: () => {},
    adapterFactory: ({ session }) => ({ connect: async () => {
      joined.push(session.voiceRoom); }, disconnect: async () => {} }) });
  const a = { room: "AAAA", scope: "whole", jwt: "j", livekitUrl: "wss://x" };
  assert.ok((await m.start(a)).ok);
  assert.ok((await m.start({ ...a, room: "BBBB", scope: "group-1" })).ok);
  const third = await m.start({ ...a, room: "CCCC", scope: "whole" });
  assert.strictEqual(third.fallback, "nonvoice");
  assert.deepStrictEqual(joined,
    ["capades-AAAA-whole", "capades-BBBB-group-1"]);
  await assert.rejects(() => m.start({ ...a, room: "DDDD",
    skin: "sexcapades" }), /vanilla_law/);
  await m.stopAll(); assert.strictEqual(m.status().rooms.length, 0);
});
test("chunker: silence ends utterance; wav round-trips", () => {
  const c = new UtteranceChunker({ silenceMs: 40 });
  const loud = new Int16Array(1600).fill(2000);
  const quiet = new Int16Array(1600);
  assert.strictEqual(c.push(loud), null);
  const wav = c.push(quiet);
  assert.ok(Buffer.isBuffer(wav));
  const { pcm, sampleRate } = wavToPcm(wav);
  assert.strictEqual(sampleRate, 16000); assert.ok(pcm.length >= 1600);
  assert.strictEqual(wavToPcm(pcmToWav(new Int16Array([1, -2, 3]))).pcm[1], -2);
});
test("mcp client: JSON-RPC tools/call, errors surface", async () => {
  let seen;
  const c = new McpClient({ url: "https://capades.io/mcp",
    fetchImpl: async (url, opts) => { seen = JSON.parse(opts.body);
      return { ok: true, text: async () =>
        JSON.stringify({ result: { ok: 1 } }) }; } });
  assert.deepStrictEqual(await c.call("room_state", { scope: "whole" }),
    { ok: 1 });
  assert.strictEqual(seen.method, "tools/call");
  assert.strictEqual(seen.params.name, "room_state");
});
