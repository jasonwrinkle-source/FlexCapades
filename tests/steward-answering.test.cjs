"use strict";
/* Steward answering slice (2026-12-21): chunker flush on mute /
   hold release / unsubscribe / stream end / frame gap, Veiled
   heard anonymously with no relay, typed Steward questions
   answered (group aloud, Steward-alone to the asker only),
   provider degrade visible + logged with reason, drop reasons
   in logs. */
const { test } = require("node:test");
const { familySource } = require("./helpers/family-source.cjs");
const assert = require("node:assert");
const { FacilitatorSession } =
  require("../steward-livekit/src/session.js");
const { LiveKitAdapter, UtteranceChunker } =
  require("../steward-livekit/src/livekit-adapter.js");
const { WorkerManager, cleanSeats } =
  require("../steward-livekit/src/worker.js");

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
function session(over = {}) {
  const logs = [];
  const s = new FacilitatorSession({ room: "K7QX", scope: "group-2",
    skin: "quest",
    mcp: { call: async () => ({}) },
    stt: async () => "hello steward",
    llm: async () => "Here is my answer.",
    tts: async (t) => Buffer.from("wav:" + t),
    speak: async () => {},
    log: (...a) => logs.push(a.join(" ")),
    ...over });
  s.logs = logs;
  return s;
}
const seat = (s, over = {}) => ({ id: "seat-1",
  voiceRoom: s.voiceRoom, consentGranted: true, ...over });
const loud = () => ({ frame: { data: new Int16Array(1600).fill(2000) } });

function adapterWithStream(s, stream, over = {}) {
  const logs = [];
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, log: (...a) => logs.push(a.join(" ")),
    seatMeta: { "seat-1": { consentGranted: true } }, ...over });
  ad.sdk = { AudioStream: class { constructor() { return stream; } } };
  ad.logs = logs;
  return ad;
}
async function* framesThenGate(gate) {
  yield loud();
  await gate;
}

test("chunker: explicit flush (mute) returns buffered speech + stats", () => {
  const c = new UtteranceChunker();
  assert.strictEqual(c.push(new Int16Array(1600).fill(2000)), null);
  const wav = c.flush("track_muted_hold_release");
  assert.ok(Buffer.isBuffer(wav) && wav.length > 44);
  assert.strictEqual(c.lastFlush.reason, "track_muted_hold_release");
  assert.strictEqual(c.lastFlush.frames, 1);
  assert.strictEqual(c.lastFlush.peak, 2000);
  assert.strictEqual(c.flush("stream_end"), null);
});

test("adapter: stream end flushes utterance with no quiet frames", async () => {
  let heard = 0, spoken = [];
  const s = session({ stt: async () => { heard++; return "hi"; },
    speak: async (a) => spoken.push(a.toString()) });
  async function* stream() { yield loud(); }
  const ad = adapterWithStream(s, stream());
  await ad.consume({}, { identity: "seat-1" });
  assert.strictEqual(heard, 1);
  assert.ok(spoken.some((x) => x.includes("Here is my answer")));
  assert.ok(ad.logs.some((l) => l.includes("chunk_flush") &&
    l.includes("stream_end")), ad.logs.join("\n"));
  assert.ok(ad.logs.some((l) => l.includes("consent_verdict") &&
    l.includes("ok")));
});

test("adapter: mute / hold release flushes before stream end", async () => {
  let heard = 0, release;
  const gate = new Promise((r) => { release = r; });
  const s = session({ stt: async () => { heard++; return "hi"; } });
  const ad = adapterWithStream(s, framesThenGate(gate));
  const done = ad.consume({}, { identity: "seat-1" });
  await tick();
  await ad.flushSeat("seat-1", "track_muted_hold_release");
  assert.strictEqual(heard, 1, "answered on mute, not stranded");
  assert.ok(ad.logs.some((l) =>
    l.includes("track_muted_hold_release")));
  release();
  await done;
  assert.strictEqual(heard, 1, "no double delivery at stream end");
});

test("adapter: frame-gap timer flushes when frames just stop", async () => {
  let heard = 0, release;
  const gate = new Promise((r) => { release = r; });
  const s = session({ stt: async () => { heard++; return "hi"; } });
  const ad = adapterWithStream(s, framesThenGate(gate),
    { frameGapMs: 30 });
  const done = ad.consume({}, { identity: "seat-1" });
  await tick(90);
  assert.strictEqual(heard, 1);
  assert.ok(ad.logs.some((l) => l.includes("frame_gap")),
    ad.logs.join("\n"));
  release();
  await done;
});

test("adapter: quiet-only audio drops as vad_no_speech with peak", async () => {
  let heard = 0;
  const s = session({ stt: async () => { heard++; return "hi"; } });
  async function* stream() {
    yield { frame: { data: new Int16Array(1600).fill(50) } };
  }
  const ad = adapterWithStream(s, stream());
  await ad.consume({}, { identity: "seat-1" });
  assert.strictEqual(heard, 0);
  assert.ok(ad.logs.some((l) => l.includes("turn_dropped") &&
    l.includes("vad_no_speech") && l.includes("peak:50") &&
    l.includes("threshold:500")), ad.logs.join("\n"));
});

test("adapter: consent revocation discards buffer, logs reason", async () => {
  let heard = 0, consent = true;
  const s = session({ stt: async () => { heard++; return "hi"; } });
  async function* stream() {
    yield loud();
    consent = false;
    yield loud();
  }
  const ad = adapterWithStream(s, stream(), {
    seatMeta: () => ({ consentGranted: consent }) });
  await ad.consume({}, { identity: "seat-1" });
  assert.strictEqual(heard, 0);
  assert.ok(ad.logs.some((l) => l.includes("turn_dropped") &&
    l.includes("no_consent")), ad.logs.join("\n"));
  assert.ok(ad.logs.some((l) => l.includes("consent_verdict") &&
    l.includes("no_consent")));
});

test("veiled: heard anonymously, identity nowhere, never relayed", async () => {
  const seen = [];
  const s = session({
    llm: async (a) => { seen.push(a); return "Answer for you."; } });
  s.setMcpBinding({ binding_id: "b1", host_secret: "secret-123" });
  const out = await s.turn("my question", seat(s, { veiled: true,
    name: "Real Name", nameSharedScopes: ["group-2"] }));
  assert.match(out.speechText, /Answer for you/);
  assert.strictEqual(seen[0].speaker, "a participant");
  assert.ok(!JSON.stringify(seen[0].transcript)
    .includes("Real Name"));
  assert.ok(s.transcript.every((t) => t.who !== "Real Name"));
  assert.strictEqual(s.counters.veiledTurns, 1);
  assert.ok(!s.voiceQueue.some((q) =>
      q.text.includes("my question") ||
      q.text.includes("Real Name")),
    "veiled words/name are not relayed to the flagship record");
  assert.ok(s.voiceQueue.some((q) =>
      q.source === "worker-facilitator" &&
      q.text.includes("Answer for you")),
    "facilitator's own spoken line relays for echo");
  const cleaned = cleanSeats({ "seat-9": { consentGranted: true,
    veiled: true, name: "Real Name",
    nameSharedScopes: ["group-2"] } });
  assert.strictEqual(cleaned["seat-9"].consentGranted, true);
  assert.strictEqual(cleaned["seat-9"].name, undefined);
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, seatMeta: { "seat-9": { consentGranted: true,
      veiled: true, name: "Real Name" } } });
  const rec = ad.seatFor({ identity: "seat-9" });
  assert.strictEqual(rec.consentGranted, true);
  assert.strictEqual(rec.name, undefined);
  assert.strictEqual(ad.consentVerdict(rec), "ok_veiled_anonymous");
});

test("typed group question: answered aloud despite voice opt-out", async () => {
  const spoken = [];
  // Unique room/scope: announce is once per room+scope process-wide,
  // and earlier tests in this file already announced K7QX/group-2.
  const s = session({ room: "TYPED1", scope: "group-typed",
    speak: async (a) => spoken.push(a.toString()) });
  s.optOut("seat-1");
  const out = await s.typedTurn("steward, what is next?",
    seat(s, { consentGranted: false }), { audience: "group" });
  assert.match(out.speechText, /Here is my answer/);
  assert.strictEqual(out.answerText, out.speechText);
  assert.ok(spoken.length >= 2, "announce + answer spoken");
  const p = session();
  p.pause();
  const paused = await p.typedTurn("anyone there?", seat(p),
    { audience: "group" });
  assert.strictEqual(paused.paused, true);
  assert.match(paused.answerText, /Paused/,
    "typed question while paused gets a visible answer");
});

test("typed steward-alone: asker only, never spoken/queued/filed", async () => {
  const spoken = [], seen = [];
  const s = session({
    speak: async (a) => spoken.push(a.toString()),
    llm: async (a) => { seen.push(a);
      return "[[TOOL:show_topic {}]] Private answer."; } });
  s.setMcpBinding({ binding_id: "b1", host_secret: "secret-123" });
  await s.turn("group words", seat(s));
  const spokenBefore = spoken.length;
  const transcriptBefore = s.transcript.length;
  const out = await s.typedTurn("just between us, steward",
    seat(s, { veiled: true, name: "Real Name" }),
    { audience: "steward_only", id: "ask-1" });
  assert.strictEqual(out.ok, true);
  assert.match(out.answerText, /Private answer/);
  assert.doesNotMatch(out.answerText, /TOOL/);
  assert.strictEqual(out.speechText, null);
  assert.strictEqual(out.relayed, false);
  assert.strictEqual(spoken.length, spokenBefore,
    "steward-alone answer is never spoken to the room");
  assert.strictEqual(s.transcript.length, transcriptBefore,
    "steward-alone words never enter the group transcript");
  assert.ok(!s.voiceQueue.some((q) =>
    q.text.includes("just between us")));
  assert.strictEqual(seen[seen.length - 1].speaker, "a participant");
  assert.ok(!JSON.stringify(seen[seen.length - 1])
    .includes("Real Name"));
  const dup = await s.typedTurn("just between us, steward",
    seat(s), { audience: "steward_only", id: "ask-1" });
  assert.strictEqual(dup.duplicate, true);
});

test("typed steward-alone provider failure: visible reason, logged", async () => {
  const s = session({
    llm: async () => { throw new Error("llm_credits_exhausted"); } });
  const out = await s.typedTurn("help?", seat(s),
    { audience: "steward_only" });
  assert.strictEqual(out.degraded, true);
  assert.match(out.answerText, /llm: llm_credits_exhausted/);
  assert.ok(s.logs.some((l) => l.includes("provider_degrade") &&
    l.includes("llm_credits_exhausted")), s.logs.join("\n"));
});

test("provider degrade: stage+reason in line and log, text fallback", async () => {
  const sent = [];
  const s = session({
    stt: async () => { throw new Error("provider_http_429"); },
    tts: async () => { throw new Error("tts_not_configured"); },
    mcp: { call: async (t, a) => { sent.push([t, a]); return {}; } } });
  s.announceHeard = true;
  const out = await s.turn(Buffer.from("a"), seat(s));
  assert.strictEqual(out.degraded, true);
  assert.strictEqual(out.stage, "stt");
  assert.strictEqual(out.reason, "provider_http_429");
  assert.match(out.speechText, /stt: provider_http_429/);
  assert.ok(s.logs.some((l) => l.includes("provider_degrade") &&
    l.includes("stt") && l.includes("provider_http_429")));
  const ad = new LiveKitAdapter({ url: "wss://x", token: "t",
    session: s, log: (...a) => s.logs.push(a.join(" ")) });
  const honored = await ad.handleResult(out);
  assert.deepStrictEqual(honored, { honored: true, via: "text" });
  assert.strictEqual(sent[0][0], "speak_to_room");
  assert.ok(s.logs.some((l) => l.includes("turn_degraded")));
  const drop = await ad.handleResult(
    { dropped: true, reason: "empty_transcript" });
  assert.strictEqual(drop.via, "drop");
  assert.ok(s.logs.some((l) => l.includes("turn_dropped") &&
    l.includes("empty_transcript")));
});

test("escalation fallback degrade is delivered, not silence", async () => {
  const spoken = [];
  let calls = 0;
  const s = session({ caps: { escalationTimeoutMs: 10 },
    speak: async (a) => spoken.push(a.toString()),
    llm: async () => {
      calls++;
      if (calls === 1) return "[[ESCALATE]]";
      throw new Error("llm_timeout");
    } });
  const out = await s.turn("hard question", seat(s));
  assert.strictEqual(out.escalated, true);
  await tick(80);
  assert.ok(spoken.some((x) => x.includes("llm: llm_timeout")),
    spoken.join(" | "));
  assert.ok(s.logs.some((l) => l.includes("provider_degrade")));
});

test("worker applyUpdate: typed asks answered, alone never relayed", async () => {
  const logs = [], handled = [];
  const m = new WorkerManager({ env: {},
    log: (...a) => logs.push(a.join(" ")),
    adapterFactory: () => ({ connect: async () => {},
      disconnect: async () => {},
      handleResult: async (r) => { handled.push(r);
        return { honored: true }; } }) });
  const b64u = (o) => Buffer.from(JSON.stringify(o))
    .toString("base64url");
  const jwt = b64u({ alg: "HS256" }) + "." + b64u({
    sub: "agent-whole", exp: Math.floor(Date.now() / 1000) + 3600,
    video: { roomJoin: true, room: "capades-K7QX-whole",
      canPublishSources: ["microphone"] } }) + ".sig";
  /* Real session inside the manager uses env providers; swap in
     fakes after start by reaching the stored session. */
  const started = await m.start({ room: "K7QX", scope: "whole",
    skin: "quest", jwt, livekitUrl: "wss://x",
    seats: { "seat-1": { consentGranted: true, veiled: true,
      name: "Real Name" } } });
  assert.strictEqual(started.ok, true);
  const entry = m.sessions.get("K7QX:whole");
  entry.session.llm = async () => "Typed answer.";
  entry.session.tts = async (t) => Buffer.from(t);
  entry.session.speak = async () => {};
  entry.session.announceHeard = true;
  const r = await m.applyUpdate({ room: "K7QX", scope: "whole",
    seats: { "seat-1": { consentGranted: true, veiled: true,
      name: "Real Name" } },
    typed_asks: [
      { id: "t1", seat_id: "seat-1", audience: "group",
        text: "steward, next topic?" },
      { id: "t2", seat_id: "seat-1", audience: "steward_only",
        text: "alone words xyzzy" },
    ] });
  assert.strictEqual(r.answers.length, 2);
  assert.match(r.answers[0].answerText, /Typed answer/);
  assert.match(r.answers[1].answerText, /Typed answer/);
  assert.strictEqual(r.answers[1].relayed, false);
  assert.strictEqual(handled.length, 1,
    "only the group ask goes through room delivery");
  assert.ok(!logs.join("\n").includes("alone words xyzzy"),
    "steward-alone text never reaches logs");
  assert.ok(!logs.join("\n").includes("Real Name"));
  assert.ok(!entry.session.voiceQueue.some((q) =>
      q.text.includes("next topic") ||
      q.text.includes("alone words") ||
      q.text.includes("Real Name")),
    "veiled typed words are not relayed either");
  assert.ok(entry.session.voiceQueue.some((q) =>
      q.clientId === "typed-t1" &&
      q.source === "worker-facilitator"),
    "typed group answer relays once, typed-<id> for dedupe");
  assert.ok(!entry.session.voiceQueue.some((q) =>
      q.clientId === "typed-t2"),
    "steward-alone answer never relays");
  await m.stopAll();
});

test("private scope: veiled voice refused, typed alone answered", async () => {
  const s = new FacilitatorSession({ room: "K7QX",
    scope: "private-abc", skin: "quest",
    mcp: { call: async () => ({}) },
    stt: async () => "hi", llm: async () => "Private typed answer.",
    tts: async (t) => Buffer.from(t), speak: async () => {} });
  const owner = { id: "seat-abc", voiceRoom: s.voiceRoom,
    consentGranted: true, veiled: true };
  const voice = await s.turn(Buffer.from("a"), owner);
  assert.strictEqual(voice.dropped, true);
  assert.strictEqual(voice.reason, "private_veiled_refused");
  const typed = await s.typedTurn("help me catch up", owner, {});
  assert.strictEqual(typed.ok, true);
  assert.match(typed.answerText, /Private typed answer/);
  assert.strictEqual(typed.relayed, false);
});

test("guide prompt: propose advance, host authorizes; discussed free",
  () => {
    const fs = require("node:fs");
    const path = require("node:path");
    // Guide prompt lives in the agenda seams; scope there, as the
    // original enumeration did (the MCP prompt in 10h35 legitimately
    // carries different outside-agenda wording).
    const src = familySource("app/js/modules", /^10h2[a-e]?-.*\.js$/);
    assert.ok(!src.includes("advance topics yourself"),
      "guide must not advance on its own authority");
    assert.ok(!src.includes("outside-agenda topics need no host"),
      "new topics are not exempt from host authorization");
    assert.match(src, /propose the " \+\s*"advance; the host authorizes it/);
    assert.match(src, /topics already discussed is free/);
    assert.match(src, /Advancing to a new topic is propose-only/);
  });

test("facilitator echo relay: order, unique session ids, exclusions",
  async () => {
    const s = session();
    s.setMcpBinding({ binding_id: "b1", host_secret: "secret-123" });
    const posted = [];
    s.fetchImpl = async (url, opts) => {
      posted.push(JSON.parse(opts.body));
      return { ok: true, json: async () => ({ ok: true }) };
    };
    await s.turn("hello steward",
      seat(s, { name: "Jason", nameSharedScopes: ["group-2"] }));
    await tick(30);
    const kinds = posted.map((b) => b.source + ":" + b.name);
    assert.ok(kinds.indexOf("voice:Jason") >= 0, kinds.join(","));
    assert.ok(kinds.indexOf("voice:Jason") <
      kinds.lastIndexOf("worker-facilitator:Facilitator"),
      "participant words relay before the reply");
    const ids = posted.map((b) => b.client_comment_id);
    assert.strictEqual(new Set(ids).size, ids.length,
      "relay ids unique");
    assert.ok(ids.every((id) => id.includes(s.instanceId) ||
      id.startsWith("announce-")), ids.join(","));
    /* A second session instance never reuses relay ids. */
    const s2 = session();
    assert.notStrictEqual(s2.instanceId, s.instanceId);
    s2.queueFacilitatorLine("Again.");
    s.queueFacilitatorLine("Again.");
    assert.notStrictEqual(s2.voiceQueue[0].clientId,
      s.voiceQueue[s.voiceQueue.length - 1].clientId);
    /* Private scope: nothing relays, ever. */
    const priv = new FacilitatorSession({ room: "K7QX",
      scope: "private-abc", skin: "quest",
      mcp: { call: async () => ({}) },
      stt: async () => "hi", llm: async () => "Private line.",
      tts: async (t) => Buffer.from(t), speak: async () => {} });
    priv.setMcpBinding({ binding_id: "b1",
      host_secret: "secret-123" });
    await priv.turn("hi", { id: "seat-abc",
      voiceRoom: priv.voiceRoom, consentGranted: true });
    assert.strictEqual(priv.voiceQueue.length, 0,
      "private facilitator lines never relay");
  });
