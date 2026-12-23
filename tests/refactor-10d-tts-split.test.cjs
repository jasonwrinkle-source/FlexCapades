// Refactor split (2026-12-22): 10d-scribe-tts-narration.js (2,442 lines,
// one sxInit closure) split into four feature-pack modules loaded
// immediately before it, in order:
//   10d0-scribe-tts-audio-core.js    WSOLA / PCM / WAV / base64 / payload
//   10d1-scribe-tts-cast-script.js   voice catalog, cast store, script
//                                    segmentation, auto-casting, brief
//   10d2-scribe-tts-playback.js      playback state S, pause, PCM pump
//   10d3-scribe-tts-orchestration.js live narrator, transport, cast
//                                    panel/audition, multi-cast playback
// 10d keeps panel wiring, settings, entry points, and the
// window.SX.sxScribeNarrate export surface. This test pins the split
// structure, the extracted pure parts against pre-split golden values,
// the playback engine against a fake AudioContext, and the full
// five-module init (export surface, cast panel, browser-engine Play,
// broker-route live session) under vm stubs. Integration
// (build-bundle.py parts[] + FEATURE_PARTS order) is the parent
// landing's pin, not this file's: until the four modules precede 10d
// in the feature pack the built app has no narration init.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const FILES = {
  audio: "app/js/modules/10d0-scribe-tts-audio-core.js",
  cast: "app/js/modules/10d1-scribe-tts-cast-script.js",
  playback: "app/js/modules/10d2-scribe-tts-playback.js",
  orch: "app/js/modules/10d3-scribe-tts-orchestration.js",
  main: "app/js/modules/10d-scribe-tts-narration.js",
};
const src = {};
for (const [k, f] of Object.entries(FILES)) src[k] = fs.readFileSync(f, "utf8");

// --- structure: each moved definition lives in exactly one module ---
const MOVED = [
  ["audio", "createWsolaTimeScaler"], ["audio", "decodePcm16ToFloat32"],
  ["audio", "getAudioPayload"], ["audio", "narrateBase64ToBytes"],
  ["audio", "pcmToWavBlob"],
  ["cast", "sxCastLoadStore"], ["cast", "sxParseNarrationScript"],
  ["cast", "sxSegmentProseBlock"], ["cast", "sxChunkTurnText"],
  ["cast", "sxNarrationVoiceVariation"], ["cast", "sxBuildCast"],
  ["cast", "sxBuildCastingBrief"],
  ["playback", "syncNarrationPauseUI"], ["playback", "setNarrationPaused"],
  ["playback", "narratePumpAudio"], ["playback", "narrateQueuePcmChunk"],
  ["playback", "resetNarrationState"], ["playback", "getPlaybackState"],
  ["orch", "createLiveStoryNarrator"], ["orch", "narrateStreamGeminiAudio"],
  ["orch", "narratePlayGeminiUnary"], ["orch", "sxRefreshCastPanel"],
  ["orch", "sxAuditionSpeaker"], ["orch", "narrateMultiCastGemini"],
  ["orch", "narrateMultiCastBrowser"],
];
for (const [home, name] of MOVED) {
  const def = new RegExp("function " + name + "\\(");
  assert.match(src[home], def, name + " defined in " + FILES[home]);
  assert.ok(!def.test(src.main), name + " no longer defined in 10d");
}
for (const [k, bridge] of [["audio", "__sxScribeTtsAudioCore"],
    ["cast", "__sxScribeTtsCastScript"], ["playback", "__sxScribeTtsPlayback"],
    ["orch", "__sxScribeTtsOrchestration"]]) {
  assert.ok(src[k].includes("window." + bridge + " ="), bridge + " exposed by " + k);
  assert.ok(src.main.includes("window." + bridge), "10d consumes " + bridge);
}
assert.match(src.main, /window\.SX\.sxInit\(function initScribeTtsNarration\(\) \{/);
assert.equal((src.main.match(/window\.SX\.sxScribeNarrate = \{/g) || []).length, 1,
  "sxScribeNarrate assigned exactly once, in 10d");
// No bare former-closure state references survive anywhere: state is
// S.<name> / castState.<name> (declarations became object literals).
const STATE = ["narrateAudioCtx", "narrateGenToken", "narrateActive",
  "narratePaused", "narratePlaybackMode", "narratePcmQueue", "narrateWsola",
  "audioAbortController", "sxCurrentScript", "sxCurrentCast"];
for (const [k, text] of Object.entries(src)) {
  for (const line of text.split("\n")) {
    const code = line.replace(/"(?:[^"\\]|\\.)*"/g, '""').split("//")[0];
    for (const nm of STATE) {
      assert.ok(!new RegExp("(?<![\\w$.])" + nm + "\\b").test(code) ||
        new RegExp("^\\s*" + nm + ":").test(code),
        k + ": bare " + nm + " in: " + line.trim());
    }
  }
}
// Size + line-length conventions for every touched file.
for (const [k, text] of Object.entries(src)) {
  const lines = text.split("\n");
  assert.ok(lines.length <= 901, k + " is " + lines.length + " lines (<= ~900)");
  assert.equal(lines.filter((l) => l.length > 500).length, 0,
    k + " has no >500-char lines");
}

// --- shared stubs ---
function makeStorage() {
  const map = {};
  return { map, local: {
    get: (k) => (k in map ? map[k] : null),
    set: (k, v) => { map[k] = String(v); },
  } };
}
const storage = makeStorage();
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) {
    const el = {
      id, value: "", checked: false, disabled: false, hidden: false,
      textContent: "", innerHTML: "", children: [], listeners: {},
      style: {}, dataset: {}, attrs: {},
      appendChild(x) { this.children.push(x); return x; },
      addEventListener(k, v) { this.listeners[k] = v; },
      setAttribute(k, v) { this.attrs[k] = v; },
      querySelector() { return null; },
      focus() { this.focused = true; },
      play() { this.paused = false; return Promise.resolve(); },
      pause() { this.paused = true; },
    };
    nodes.set(id, el);
  }
  return nodes.get(id);
}
class FakeAudioContext {
  constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
  createBuffer(ch, len, sr) {
    return { duration: len / sr, getChannelData: () => new Float32Array(len) };
  }
  createBufferSource() {
    return { buffer: null, playbackRate: { value: 1 }, onended: null,
      connect() {}, disconnect() {}, stop() {}, start() { this.started = true; } };
  }
  suspend() { this.state = "suspended"; }
  resume() { this.state = "running"; }
  close() { this.state = "closed"; }
}
const spoken = [];
let initFn = null;
const brokerPcm = Buffer.alloc(9600);
for (let i = 0; i < 4800; i++) brokerPcm.writeInt16LE(Math.round(Math.sin(i / 10) * 16000), i * 2);
const ctx = {
  console, Blob, AbortController, TextDecoder,
  setTimeout, clearTimeout, setInterval, clearInterval,
  atob: (s) => Buffer.from(s, "base64").toString("binary"),
  alert: (m) => { ctx.__alert = m; },
  CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; } },
  URL: { createObjectURL: () => "blob:fake", revokeObjectURL: () => {} },
  SexcapadesRuntime: {
    Storage: storage,
    TimerManager: { setTimeout: (fn, ms) => setTimeout(fn, ms) },
  },
  document: {
    getElementById: node,
    createElement: (tag) => node("created-" + tag + "-" + Math.random()),
  },
  window: {
    AudioContext: FakeAudioContext,
    dispatchEvent: () => true,
    speechSynthesis: {
      speaking: false, paused: false,
      speak(u) { spoken.push(u.text); if (u.onend) u.onend(); },
      pause() {}, resume() {}, cancel() {}, getVoices: () => [],
    },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    SX: {
      sxInit: (fn) => { initFn = fn; },
      sxErrLog: () => {},
      sxScribeCastNames: () => ["Maya", "Jonas"],
      sxAiByokCore: {
        getStorageKey: () => "sx_gemini_byok_api_key",
        sxBrokerStatus: async () => ({ hasKey: { gemini: true } }),
        sxBrokerTts: async () => ({ data: brokerPcm.toString("base64"), mimeType: "audio/L16" }),
        sxBrokerGetSettings: async () => null,
        sxBrokerSetSettings: () => {},
        sxMigrateLocalKeysToBroker: async () => {},
        sxGeminiFetch: async () => { throw new Error("no direct fetch in test"); },
      },
    },
  },
};
ctx.window.window = ctx.window;
// The narration code also references the bare global constructor.
ctx.SpeechSynthesisUtterance = ctx.window.SpeechSynthesisUtterance;
vm.createContext(ctx);
for (const k of ["audio", "cast", "playback", "orch", "main"]) {
  vm.runInContext(src[k], ctx, { filename: FILES[k] });
}

// --- 10d0 audio core: pre-split golden values ---
const audio = ctx.window.__sxScribeTtsAudioCore;
assert.deepEqual(Object.keys(audio).sort(),
  ["createWsolaTimeScaler", "decodePcm16ToFloat32", "getAudioPayload",
   "narrateBase64ToBytes", "pcmToWavBlob"]);
const sine = new Float32Array(24000);
for (let i = 0; i < sine.length; i++) sine[i] = Math.sin(i / 10) * 0.5;
const sc1 = audio.createWsolaTimeScaler(24000);
const out1 = sc1.push(sine, 1.0);
assert.equal(out1.length, 23040, "WSOLA 1x output length");
assert.deepEqual(Array.from(out1.slice(0, 5)), Array.from(sine.slice(0, 5)),
  "WSOLA 1x passes samples through bit-identically");
assert.equal(sc1.hasPending(), true);
const sc2 = audio.createWsolaTimeScaler(24000);
assert.equal(sc2.push(sine, 2.0).length + sc2.flush(2.0).length, 12480,
  "WSOLA 2x total length");
assert.equal(audio.createWsolaTimeScaler(24000).push(sine, 0.5).length, 45600,
  "WSOLA 0.5x output length");
const pcmBytes = new Uint8Array([0, 0, 0, 64, 0, 192, 255, 127]);
const decRaw = audio.decodePcm16ToFloat32(pcmBytes);
assert.equal(decRaw.sampleRate, 24000);
assert.deepEqual(Array.from(decRaw.samples), [0, 0.5, -0.5, 0.999969482421875]);
assert.equal(audio.decodePcm16ToFloat32(new Uint8Array([1])), null);
assert.deepEqual(Array.from(audio.narrateBase64ToBytes("aGVsbG8=")),
  [104, 101, 108, 108, 111]);
const payload = audio.getAudioPayload("gemini-2.5-flash-preview-tts", "hello", "Kore");
assert.equal(payload.contents[0].parts[0].text, "hello");
assert.equal(payload.generationConfig.speechConfig.voiceConfig
  .prebuiltVoiceConfig.voiceName, "Kore");
assert.ok(audio.getAudioPayload("gemini-2.5-flash", "hello", "Kore")
  .contents[0].parts[0].text.startsWith("Read the following text aloud"));

// --- 10d1 cast/script: pre-split golden values ---
let brokerSyncs = 0;
let labelled = false;
const cast = ctx.window.__sxScribeTtsCastScript.createCastScript({
  labelledOutputOn: () => labelled,
  brokerSyncOut: () => { brokerSyncs++; },
});
assert.equal(cast.SX_GEMINI_VOICES.length, 30);
assert.equal(cast.SX_GEMINI_VOICES[0].name, "Zephyr");
assert.equal(cast.SX_NEUTRAL_AUDITION_LINES.length, 5);
assert.deepEqual({ ...cast.sxNarrationVoiceVariation("Maya") },
  { pitch: 1.04, rate: 0.95, volume: 0.95 });
assert.deepEqual({ ...cast.sxNarrationVoiceVariation("Jonas") },
  { pitch: 1.09, rate: 1.05, volume: 0.92 });
assert.deepEqual({ ...cast.sxNarrationVoiceVariation("Narrator") },
  { pitch: 0.92, rate: 1.03, volume: 0.93 });
const script = cast.sxParseNarrationScript(
  'The hall was quiet.\n\n"We begin now," Maya said. Jonas nodded.\n\n' +
  "Maya: Then we vote.\n\nChapter: not a speaker line here ok",
  ["Maya", "Jonas"]);
assert.deepEqual(JSON.parse(JSON.stringify(script)), {
  speakers: [
    { id: "narrator", name: "Narrator", kind: "narrator" },
    { id: "spk-maya", name: "Maya", kind: "character" },
  ],
  turns: [
    { speakerId: "narrator", text: "The hall was quiet." },
    { speakerId: "spk-maya", text: "We begin now," },
    { speakerId: "narrator", text: "Jonas nodded." },
    { speakerId: "spk-maya", text: "Then we vote." },
    { speakerId: "narrator", text: "Chapter: not a speaker line here ok" },
  ],
});
const built = cast.sxBuildCast(script, "Aoede");
assert.equal(built[0].voice, "Aoede");
assert.equal(built[1].voice, "Rasalgethi", "deterministic auto-cast voice");
assert.equal(cast.sxBuildCastingBrief(script, built).split("\n")[1],
  "Narrator — Narrator — voice: Aoede (breezy, warm) — 3 turns");
assert.deepEqual([...cast.sxChunkTurnText(
  "One sentence here. Another follows it! And a third one? Yes indeed.")],
  ["One sentence here. Another follows it! And a third one? Yes indeed."]);
// Cast store: same key, same shape, broker write-through on save.
cast.sxCastStoreVoice("Maya", "Kore");
assert.equal(storage.map.sx_scribe_cast_v1, '{"voices":{"maya":"Kore"}}');
assert.equal(cast.sxCastStoredVoice(" maya "), "Kore");
assert.equal(brokerSyncs, 1, "cast save syncs out to broker");
assert.equal(cast.sxBuildCast(script, "Aoede")[1].voice, "Kore",
  "stored voice wins over auto-cast");
cast.sxCastStoreVoice("Maya", "");
assert.equal(cast.sxCastStoredVoice("Maya"), "");
// Labelled mode dep actually reaches the parser.
labelled = true;
const labelledScript = cast.sxParseNarrationScript(
  "Opening words here.\nMaya: A labelled turn follows.", ["Maya"]);
assert.equal(labelledScript.turns[labelledScript.turns.length - 1].speakerId, "spk-maya");
labelled = false;

// --- 10d2 playback engine against a fake AudioContext ---
let finishLiveCalls = 0;
const engine = ctx.window.__sxScribeTtsPlayback.createPlayback({
  startNarrateBtn: node("scribeStartNarrateBtn"),
  pauseNarrateBtn: node("scribePauseNarrateBtn"),
  stopNarrateBtn: node("scribeStopNarrateBtn"),
  narrateStatus: node("scribeNarrateStatus"),
  audioPlayer: node("scribeAudioPlayer"),
  getNarrateSpeed: () => 1,
  applyAudioPlayerSpeed: () => {},
  createWsolaTimeScaler: audio.createWsolaTimeScaler,
  decodePcm16ToFloat32: audio.decodePcm16ToFloat32,
  finishLive: () => { finishLiveCalls++; },
});
const S = engine.state;
assert.equal(S.narrateGenToken, 0);
assert.equal(S.narrateStreamDone, true);
S.narrateActive = true;
S.narrateStreamDone = false;
const token = ++S.narrateGenToken;
assert.equal(engine.narrateQueuePcmChunk(brokerPcm, { flushAfter: true }), true);
assert.equal(S.narratePlaybackMode, "webaudio");
assert.equal(S.narrateChunksPlayed, 1);
assert.ok(S.narrateScheduledNodes.length >= 1, "pump scheduled audio nodes");
assert.equal(engine.setNarrationPaused(true), true);
assert.equal(node("scribePauseNarrateBtn").textContent, "Resume");
assert.equal(engine.toggleNarrationPause(), false);
engine.markNarrationStreamDone(token, "Done.");
// Drain scheduled nodes; the last onended finishes playback.
let guard = 0;
while (S.narrateScheduledNodes.length && guard++ < 50) {
  const n = S.narrateScheduledNodes[0];
  if (n.onended) n.onended(); else break;
}
assert.equal(S.narrateActive, false, "playback finished after drain");
assert.equal(node("scribeNarrateStatus").textContent, "Done.");
engine.resetNarrationState(false);
assert.equal(finishLiveCalls, 1, "reset runs the finishLive teardown");
assert.equal(S.narrateGenToken, token + 1, "reset bumps the generation token");
assert.deepEqual({ ...engine.getPlaybackState() },
  { isSpeaking: false, isPaused: false });

// --- full init: export surface + wiring through all five modules ---
node("scribeNarrateEngine").value = "gemini";
node("scribeGeminiVoice").value = "Aoede";
node("scribeNarrateSpeed").value = "1";
node("scribeNarrateModel").value = "gemini-2.5-pro-preview-tts";
assert.equal(typeof initFn, "function", "10d registered its sxInit");
initFn();
const narrate = ctx.window.SX.sxScribeNarrate;
assert.deepEqual(Object.keys(narrate), [
  "parseScript", "buildCast", "buildCastingBrief", "voiceCatalog",
  "voiceVariation", "lastRateFactor", "setSpeakerVoice", "getStoredVoice",
  "currentCast", "refreshCastPanel", "chunksPlayed", "mode", "audioState",
  "isPaused", "setPaused", "togglePause", "createTimeScaler",
  "populateTtsModelOptions", "ensureAudioCtxRunning", "getPlaybackState",
  "beginLiveSession", "feedLiveChunk", "finishLiveSession",
  "resetNarrationState",
], "sxScribeNarrate surface unchanged (keys + order)");
assert.equal(narrate.voiceCatalog().length, 30);
assert.deepEqual({ ...narrate.voiceVariation("Maya") },
  { pitch: 1.04, rate: 0.95, volume: 0.95 });
assert.equal(narrate.parseScript('"We begin," Maya said.').speakers[1].name, "Maya");
narrate.setSpeakerVoice("Jonas", "Puck");
assert.equal(narrate.getStoredVoice("Jonas"), "Puck");
// Cast panel refresh through 10d3.
node("scribeStoryText").value =
  'The hall was quiet.\n\n"We begin now," Maya said.';
narrate.refreshCastPanel();
assert.equal(node("scribeCastPanel").hidden, false);
assert.match(node("scribeCastSummary").textContent, /Cast: 1 character \+ narrator/);
assert.equal(narrate.currentCast().length, 2);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  // WAV blob header (async readback).
  const blob = audio.pcmToWavBlob(pcmBytes, 24000);
  assert.equal(blob.size, 52);
  assert.equal(blob.type, "audio/wav");
  const wav = new Uint8Array(await blob.arrayBuffer());
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
  assert.equal(new DataView(wav.buffer).getUint32(24, true), 24000);
  assert.deepEqual(Array.from(audio.decodePcm16ToFloat32(wav).samples),
    [0, 0.5, -0.5, 0.999969482421875], "WAV round-trips through decode");

  // Browser-engine Play through the 10d start handler.
  node("scribeNarrateEngine").value = "browser";
  node("scribeStoryText").value = "A plain single voice story.";
  await node("scribeStartNarrateBtn").listeners.click();
  assert.deepEqual(spoken, ["A plain single voice story."]);
  assert.equal(node("scribeNarrateStatus").textContent, "Finished narrating.");

  // Broker-route live session: stream throws (broker), unary broker
  // clip queues as PCM, finish marks the stream done.
  node("scribeNarrateEngine").value = "gemini";
  assert.equal(narrate.beginLiveSession(""), true);
  narrate.feedLiveChunk(
    "This is a live sentence that is long enough to assemble and speak now. ");
  await sleep(150); // broker status check resolves, session starts
  narrate.finishLiveSession();
  await sleep(400);
  assert.ok(narrate.chunksPlayed() >= 1,
    "live broker clip queued (chunksPlayed=" + narrate.chunksPlayed() + ")");
  assert.equal(narrate.mode(), "webaudio");
  narrate.resetNarrationState(false);
  assert.equal(narrate.mode(), null);
  console.log("PASS: refactor-10d-tts-split structure + golden pure parts + engine + init");
})().catch((e) => { console.error(e); process.exit(1); });
