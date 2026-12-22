"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { FacilitatorSession } = require("../src/session.js");
const { WorkerManager } = require("../src/worker.js");
const { LiveKitAdapter, UtteranceChunker, pcmToWav, wavToPcm } =
  require("../src/livekit-adapter.js");
const { McpClient } = require("../src/mcp-client.js");
let roomSeq = 0;
function session(over = {}) {
  return new FacilitatorSession({ room: "K7QX" + (++roomSeq),
    scope: "group-2",
    mcp: { call: async () => ({}) }, stt: async () => "hello room",
    llm: async () => "Welcome. Who would like to begin?",
    tts: async (s) => Buffer.from("wav:" + s),
    speak: async () => {}, ...over });
}
const seat = (s, over = {}) => ({ id: "seat-1", voiceRoom: s.voiceRoom,
  consentGranted: true, ...over });
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function mintJwt(room, scope, video = {}, claims = {}) {
  return b64u({ alg: "HS256", typ: "JWT" }) + "." + b64u({
    sub: "agent-" + scope, exp: Math.floor(Date.now() / 1000) + 3600,
    video: { roomJoin: true, room: `capades-${room}-${scope}`,
      canPublish: true, canSubscribe: true, canPublishData: false,
      canPublishSources: ["microphone"], ...video }, ...claims }) +
    ".sig";
}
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
  assert.ok(s.joinSeat({ id: "seat-1" }).ok);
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
  const a = { room: "AAAA", scope: "whole", skin: "flexcapades",
    jwt: mintJwt("AAAA", "whole"), livekitUrl: "wss://x" };
  assert.ok((await m.start(a)).ok);
  assert.ok((await m.start({ ...a, room: "BBBB", scope: "group-1",
    jwt: mintJwt("BBBB", "group-1") })).ok);
  const third = await m.start({ ...a, room: "CCCC", scope: "whole",
    jwt: mintJwt("CCCC", "whole") });
  assert.strictEqual(third.fallback, "nonvoice");
  assert.deepStrictEqual(joined,
    ["capades-AAAA-whole", "capades-BBBB-group-1"]);
  await assert.rejects(() => m.start({ ...a, room: "DDDD",
    skin: "sexcapades", jwt: mintJwt("DDDD", "whole") }), /vanilla_law/);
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

test("YoBiche FAIL: consent never fabricated in adapter", () => {
  const src = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "../src/livekit-adapter.js"), "utf8");
  assert.ok(!/consentGranted:\s*true/.test(src),
    "adapter must not fabricate consentGranted:true");
  assert.match(src, /consentGranted: meta\.consentGranted === true/);
  assert.match(src, /!room\.name \|\| room\.name !== this\.session\.voiceRoom/,
    "room handling fails closed on unnamed room");
  assert.match(src, /announceSpoken\(\)/, "announce result used on connect");
  assert.match(src, /turn_degraded/, "degrade result not discarded");
});
test("YoBiche FAIL: announce unspoken refuses transcription", async () => {
  let heard = 0;
  const s = session({ speak: null,
    stt: async () => { heard++; return "hi"; } });
  const out = await s.turn(Buffer.from("a"), seat(s));
  assert.strictEqual(out.degraded, true);
  assert.strictEqual(out.stage, "announce");
  assert.strictEqual(heard, 0);
});
test("YoBiche FAIL: caps enforced live (participant-minutes, connections)", async () => {
  let t = 0;
  const s = session({ now: () => t,
    caps: { maxParticipantMinutes: 1 } });
  s.joinSeat({ id: "a" }); s.joinSeat({ id: "b" });
  t = 61000;
  assert.strictEqual((await s.turn("x", seat(s))).reason,
    "participant_minutes_cap");
  const m = new WorkerManager({ caps: { maxConcurrentConnections: 1 },
    log: () => {}, adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {} }) });
  const a = { room: "AAAA", scope: "whole", skin: "flexcapades",
    jwt: mintJwt("AAAA", "whole"), livekitUrl: "wss://x" };
  assert.ok((await m.start(a)).ok);
  assert.strictEqual((await m.start({ ...a, room: "BBBB" })).fallback,
    "nonvoice");
  await m.stopAll();
});
test("YoBiche FAIL: skin required, token PHP fields verified", async () => {
  const m = new WorkerManager({ log: () => {},
    adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {} }) });
  await assert.rejects(() => m.start({ room: "AAAA", scope: "whole",
    jwt: mintJwt("AAAA", "whole") }), /missing_skin_vanilla_unverified/);
  const realFetch = global.fetch;
  try {
    global.fetch = async () => ({ ok: true, json: async () => ({
      ok: true, token: "jwt", livekit_url: "wss://x",
      voice_room: "capades-AAAA-group-1", scope: "group-1",
      identity: "seat-9" }) });
    await assert.rejects(() => m.exchangeCapability(
      { room: "AAAA", scope: "whole", capability: "c".repeat(24),
        tokenUrl: "https://x/token", livekitUrl: "wss://x" }),
      /join_token_room_mismatch/);
  } finally { global.fetch = realFetch; }
});

test("consent: adapter seatFor never fabricates; metadata strict", () => {
  const s = session();
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, seatMeta: { "seat-9": { consentGranted: true,
      name: "Nia", nameSharedScopes: ["group-2"] } } });
  assert.strictEqual(ad.seatFor({ identity: "seat-1" })
    .consentGranted, false);
  assert.strictEqual(ad.seatFor({ identity: "seat-9" })
    .consentGranted, true);
  assert.strictEqual(ad.seatFor({ identity: "seat-2",
    metadata: JSON.stringify({ consent: true, scope: "group-2" }) })
    .consentGranted, true);
  assert.strictEqual(ad.seatFor({ identity: "seat-2",
    metadata: JSON.stringify({ consent: true, scope: "whole" }) })
    .consentGranted, false);
  assert.strictEqual(ad.seatFor({ identity: "seat-2",
    metadata: JSON.stringify({ capades: true,
      max_participants: 12 }) }).consentGranted, false);
  assert.strictEqual(ad.seatFor({ identity: "agent-whole" }), null);
  assert.strictEqual(ad.seatFor({}), null);
  /* Display name never becomes a speaker name on its own. */
  assert.strictEqual(ad.seatFor({ identity: "seat-3",
    name: "Shown" }).name, undefined);
});
test("announce: once per room, no re-announce duplicates", async () => {
  let spoken = 0;
  const s = session({ speak: async () => { spoken++; } });
  assert.strictEqual(s.announced, false);
  s.announce(); assert.strictEqual(s.announced, false);
  await s.turn("hi", seat(s));
  const afterFirst = spoken; /* announce sentences + reply */
  await s.turn("hi", seat(s));
  const afterSecond = spoken;
  assert.ok(afterSecond > afterFirst);
  s.noteSeatJoined();
  await s.turn("hi", seat(s));
  const afterThird = spoken;
  assert.ok(afterThird > afterSecond);
  const again = session({ room: s.room,
    speak: async () => { spoken++; } });
  const a = await again.announceSpoken();
  assert.strictEqual(a.deduped, true);
  assert.strictEqual(spoken, afterThird);
});
test("degrade honored: spoken, else MCP text, never discarded", async () => {
  const s = session({ tts: async () => { throw new Error("down"); },
    mcp: { call: async (t, a) => { s.sent = [t, a]; return {}; } } });
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, log: () => {} });
  const out = await ad.handleResult({ degraded: true, stage: "stt",
    speechText: "Voice hit a snag; text continues." });
  assert.deepStrictEqual(out, { honored: true, via: "text" });
  assert.strictEqual(s.sent[0], "speak_to_room");
  assert.match(s.sent[1].text, /text continues/);
  assert.strictEqual(s.sent[1].scope, "group-2");
  const s2 = session();
  const ad2 = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s2, log: () => {} });
  assert.deepStrictEqual(await ad2.handleResult({ degraded: true,
    reason: "rate_cap", speechText: "At its limit." }),
    { honored: true, via: "speech" });
});
function fakeSdk({ name, identity }) {
  class Room {
    constructor() { this.handlers = {}; this.remoteParticipants =
      new Map(); this.localParticipant = { identity,
        publishTrack: async () => {} }; }
    on(ev, fn) { this.handlers[ev] = fn; }
    async connect() { this.name = name; }
    async disconnect() { this.disconnected = true; }
  }
  return { Room, RoomEvent: { TrackSubscribed: "ts",
      ParticipantConnected: "pc", ParticipantDisconnected: "pd",
      Disconnected: "dc" },
    TrackKind: { KIND_AUDIO: "audio" },
    AudioSource: class { async captureFrame() {} },
    LocalAudioTrack: { createAudioTrack: () => ({}) },
    TrackPublishOptions: class {},
    TrackSource: { SOURCE_MICROPHONE: "microphone" },
    AudioFrame: class {}, AudioStream: class {} };
}
test("room handling fails closed: unnamed, wrong identity, announce", async () => {
  for (const [name, identity] of [[undefined, "agent-group-2"],
      ["capades-OTHER-group-3", "agent-group-2"],
      ["capades-OTHER-group-2", "agent-whole"],
      ["capades-OTHER-group-2", undefined]]) {
    const s = session({ tts: async () => pcmToWav(new Int16Array(160)) });
    const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
      session: s, sdkFactory: async () => fakeSdk({ name, identity }) });
    await assert.rejects(() => ad.connect(), /wrong_voice_room/);
    assert.strictEqual(s.announceHeard, false);
  }
  const s = session({ tts: async () => { throw new Error("down"); } });
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, sdkFactory: async () =>
      fakeSdk({ name: s.voiceRoom, identity: s.identity }) });
  await assert.rejects(() => ad.connect(), /announce_failed/);
  const ok = session({ tts: async () => pcmToWav(new Int16Array(160)) });
  const adOk = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: ok, sdkFactory: async () =>
      fakeSdk({ name: ok.voiceRoom, identity: ok.identity }) });
  assert.strictEqual((await adOk.connect()).announced, true);
  await adOk.disconnect();
  assert.strictEqual(ok.transcript.length, 0);
});
test("caps live: participant-minutes accrue on leave; rate counts STT", async () => {
  let t = 0;
  const s = session({ now: () => t });
  s.joinSeat({ id: "a" }); t = 120000; s.leaveSeat("a");
  assert.strictEqual(s.participantMinutes(), 2);
  let heard = 0;
  const r = session({ caps: { maxTurnsPerMinute: 1 },
    stt: async () => { heard++; return "opt out"; } });
  assert.strictEqual((await r.turn(Buffer.from("a"), seat(r)))
    .optedOut, true);
  const second = await r.turn(Buffer.from("a"),
    seat(r, { id: "seat-2" }));
  assert.strictEqual(second.reason, "rate_cap");
  assert.strictEqual(heard, 1);
});
test("caps live: manager enforceCaps stops over-cap voice", async () => {
  let t = 0;
  const m = new WorkerManager({ caps: { maxAgentMinutes: 1 },
    now: () => t, log: () => {},
    adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {} }) });
  assert.ok((await m.start({ room: "AAAA", scope: "whole",
    skin: "flexcapades", jwt: mintJwt("AAAA", "whole"),
    livekitUrl: "wss://x" })).ok);
  t = 61000;
  assert.deepStrictEqual(await m.enforceCaps(), ["AAAA:whole"]);
  assert.strictEqual(m.status().rooms.length, 0);
  assert.ok(m.agentMinutesUsed >= 1);
});
test("token contract: claims verified, capability spent or rotated", async () => {
  const m = new WorkerManager({ log: () => {} });
  const base = { room: "AAAA", scope: "whole", skin: "flexcapades",
    tokenUrl: "https://capades.io/api/voice-token.php",
    livekitUrl: "wss://x", capability: "c".repeat(24) };
  const reply = (over = {}, video = {}) => async () => ({ ok: true,
    json: async () => ({ ok: true, livekit_url: "wss://x",
      voice_room: "capades-AAAA-whole", scope: "whole",
      identity: "agent-whole",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token: mintJwt("AAAA", "whole", video), ...over }) });
  /* Current PHP grants are not microphone-only: refused. */
  m.fetchImpl = reply({}, { canPublishSources: undefined });
  await assert.rejects(() => m.exchangeCapability({ ...base }),
    /token_grant_not_microphone_only/);
  m.fetchImpl = reply({}, { canPublishData: true });
  await assert.rejects(() => m.exchangeCapability({ ...base }),
    /grants_too_wide/);
  m.fetchImpl = reply({ identity: "seat-9" });
  await assert.rejects(() => m.exchangeCapability({ ...base }),
    /identity_mismatch/);
  const spent = { ...base };
  m.fetchImpl = reply();
  assert.ok(await m.exchangeCapability(spent));
  assert.strictEqual(spent.capability, undefined);
  assert.strictEqual(spent.capabilitySpent, true);
  const rotated = { ...base };
  m.fetchImpl = reply({ capability_next: "n".repeat(24) });
  assert.ok(await m.exchangeCapability(rotated));
  assert.strictEqual(rotated.capability, "n".repeat(24));
  await assert.rejects(() => m.exchangeCapability({ ...base,
    jwt: mintJwt("AAAA", "group-1") }), /identity_mismatch/);
});
test("worker path: secret refused, caps only tighten, degrade result", async () => {
  const m = new WorkerManager({ log: () => {},
    adapterFactory: () => ({ connect: async () => {
      throw new Error("announce_failed_tts"); },
      disconnect: async () => {} }) });
  await assert.rejects(() => m.start({ room: "AAAA", scope: "whole",
    skin: "flexcapades", livekitApiSecret: "x" }),
    /secret_must_not_reach_worker/);
  const out = await m.start({ room: "AAAA", scope: "whole",
    skin: "flexcapades", jwt: mintJwt("AAAA", "whole"),
    livekitUrl: "wss://x", caps: { maxParticipants: 999 } });
  assert.strictEqual(out.fallback, "nonvoice");
  assert.match(out.reason, /announce_failed/);
  assert.strictEqual(m.status().rooms.length, 0);
  const m2 = new WorkerManager({ log: () => {},
    adapterFactory: ({ session }) => ({ connect: async () => {
      assert.strictEqual(session.caps.maxParticipants, 12); },
      disconnect: async () => {} }) });
  assert.ok((await m2.start({ room: "AAAA", scope: "whole",
    skin: "flexcapades", jwt: mintJwt("AAAA", "whole"),
    livekitUrl: "wss://x", caps: { maxParticipants: 999 } })).ok);
  await m2.stopAll();
});
