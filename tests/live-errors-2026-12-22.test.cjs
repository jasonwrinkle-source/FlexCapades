"use strict";
/* Jason screenshot 2026-12-22 22:26 CST: Gemini 400,
   relay.php 400 x2, LiveKit 429 on a Discord night, and
   facilitator prose inventing a mic glitch. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const livekitMod = require(
  "../app/js/modules/10h15-sentinel-livekit.js");
const renderMod = require(
  "../app/js/modules/10h19-sentinel-voice-render.js");
const { FacilitatorSession } = require(
  "../steward-livekit/src/session.js");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("relay accepts every app post/handler kind", () => {
  const relay = read(
    "site-tree/public_html/hosted/api/relay.php");
  const kindsBlock = relay.match(/\$KINDS = \[([\s\S]*?)\];/)[1];
  const accepted = new Set(
    [...kindsBlock.matchAll(/'([a-z0-9_-]+)'/g)]
      .map((m) => m[1]));
  const modules = fs.readdirSync(path.join(root, "app/js/modules"))
    .filter((f) => /^10h.*\.js$/.test(f));
  const needed = new Set();
  for (const f of modules) {
    const src = read("app/js/modules/" + f);
    for (const m of src.matchAll(/\.post\("([a-z0-9-]+)"/g))
      needed.add(m[1]);
    for (const m of src.matchAll(
        /sendSealedToHost\("([a-z0-9-]+)"/g))
      needed.add(m[1]);
    for (const m of src.matchAll(
        /postSharePayload\(s, "([a-z0-9-]+)"/g))
      needed.add(m[1]);
  }
  const session = read("app/js/modules/10h38-sentinel-session.js");
  for (const m of session.matchAll(/"([a-z0-9-]+)": function/g))
    needed.add(m[1]);
  for (const kind of needed)
    assert.ok(accepted.has(kind),
      "relay.php must accept kind " + kind);
  assert.ok(accepted.has("facilitator-text"));
  assert.ok(accepted.has("room-message"));
  /* Door protections stay (host or co-host only, Dec 25). */
  assert.match(relay,
    /in_array\(\$kind, \['admit','reject'\], true\) && !\$isHost && !\$isCohost/);
  assert.match(relay,
    /in_array\(\$kind, \['door','info','focus','step','cohost'\], true\) && !\$isHost && !\$isCohost/);
});

test("Gemini lowest thinking is model-specific", () => {
  const broker = read("site-tree/ai-keys.capades.io/broker.js");
  const core = read("app/js/modules/10b-ai-byok-core.js");
  for (const src of [broker, core]) {
    assert.match(src, /geminiThinkingConfig/);
    assert.match(src, /thinkingLevel: ["']minimal["']/);
    assert.match(src, /flash-lite/);
    assert.match(src, /gemini-helium/);
    assert.match(src,
      /gemini-\[3-9\][\s\S]*?thinkingLevel: ["']low["']/);
    assert.doesNotMatch(src,
      /\/\^gemini-3\/[\s\S]{0,80}thinkingLevel: ["']minimal["']/);
  }
  assert.match(core, /"gemini-helium"/);
  assert.match(core, /model = "gemini-helium"/);
  const lk = read("app/js/modules/10h15-sentinel-livekit.js");
  assert.match(lk, /One labelled user message/);
  assert.match(lk, /Math\.max\(256/);
});

function makeLivekit(opts = {}) {
  const store = new Map(Object.entries(opts.store || {}));
  const calls = { load: 0, connect: 0, disconnect: 0,
    posts: [], statuses: [], errors: [] };
  const s = { role: "host", me: "seat-a", code: "ROOM1",
    admitted: true,
    voice: { enabled: true, sessionId: "sess1" },
    voiceCapability: { sessionId: "sess1", scope: "whole",
      capability: "cap1",
      expiresAt: Math.floor(Date.now() / 1000) + 3600 },
    members: { "seat-a": { admitted: true } }, info: {} };
  const ui = { session: s,
    voiceHost: { sessionId: "sess1", secret: "hostsecret" },
    _voiceRelayAt: Date.now() };
  const stub = () => null;
  class Room {
    constructor() { this.localParticipant = {
      setMicrophoneEnabled: async () => {} }; }
    on() {}
    async connect() {
      calls.connect++;
      if (opts.connectError) throw opts.connectError;
    }
    disconnect() { calls.disconnect++; }
  }
  const api = livekitMod.create({
    agendaClockFromVoice: stub, agentCapMeta: stub,
    agentCapStale: () => false, breakoutActive: () => false,
    directPeer: stub,
    dispatchPrivateAnswerAsHost: () =>
      Promise.resolve({ ok: true }),
    echoFacilitatorWords: stub, el: stub, focusTopic: stub,
    loadLivekitClient: async () => {
      calls.load++;
      return { Room, RoomEvent: {} };
    },
    normalizeVoiceDescriptor: (v) => v || null,
    noteProviderDegrade: stub, ownBreakoutGroup: stub,
    queueFlowQuestion: stub,
    rememberVoiceHostKey: stub, rememberedVoiceHostKey: () => "",
    renderLive: stub, restoreMcpBinding: stub,
    sendWhisper: stub,
    setVoiceButtonError: (kind, msg) => {
      calls.errors.push([kind, msg]); },
    status: (m) => { calls.statuses.push(m); },
    sxTimers: () => ({ setTimeout: () => 1, clear: stub }),
    syncSkinOf: () => "quest", topicLabel: (id) => id, ui,
    voiceHostSessionLost: () => false,
    voicePlanFor: () => [{ scope: "whole", seats: [
      { kind: "person", id: "seat-a", name: "Host" }] }],
    voicePost: async (sess, body) => {
      calls.posts.push(body);
      if (body.action === "join_token") {
        if (opts.joinError) return opts.joinError;
        return { ok: true, scope: "whole",
          voice_room: "capades-ROOM1-whole",
          livekit_url: "wss://example.invalid",
          token: "tok" };
      }
      return { ok: true, updated: 1, typed_answers: [] };
    },
    voiceRoomName: (c, scope) => "capades-" + c + "-" + scope,
    voiceScopeFor: () => "whole",
    normalizeShareConsent: () => ({}), pairwiseKey: stub,
    publicId: stub, speakText: () => false,
    stripForSpeech: (t) => t,
    sxLocalStore: () => ({
      get: (k) => store.has(k) ? store.get(k) : null,
      set: (k, v) => store.set(k, v),
      remove: (k) => store.delete(k) })
  });
  return { api, ui, s, calls, store };
}

async function flush() {
  for (let i = 0; i < 8; i++)
    await new Promise((r) => setImmediate(r));
}

test("Discord selected: zero LiveKit join attempts", async () => {
  const realSetInterval = global.setInterval;
  global.setInterval = () => 1;
  try {
    const { api, ui, calls, store } = makeLivekit({
      store: { sxVoiceTransportDefault: "discord",
        "sxFacilitatorBridge.v1": JSON.stringify(
          { roomCode: "ROOM1", on: true }) } });
    ui.voiceAgentCaps = { whole: "agentcap" };
    let staleDisconnects = 0;
    ui.voiceRoom = { scope: "whole", muted: true,
      room: { disconnect: () => staleDisconnects++ } };
    ui.pairVoice = { scope: "pair-x",
      room: { disconnect: () => staleDisconnects++ } };
    ui.voiceHelp = { scope: "private-seat-a",
      room: { disconnect: () => staleDisconnects++ } };

    api.maybeAutoVoice();
    await flush();
    assert.equal(calls.load, 0,
      "maybeAutoVoice must not load LiveKit on Discord");
    assert.equal(calls.connect, 0);
    assert.ok(staleDisconnects >= 2,
      "stale LiveKit media is stopped");
    assert.equal(store.has("sxFacilitatorBridge.v1"), false,
      "bridge-wanted cleared so restore cannot resurrect it");
    assert.equal(ui.voiceRoom, null);
    assert.equal(ui.pairVoice, null);

    const speech = api.queueFacilitatorSpeech(
      { text: "Hello room", client_id: "x1" });
    assert.equal(speech.ok, false);
    assert.match(speech.error, /discord-selected/);
    await api.toggleVoice();
    await api.toggleFacilitatorBridge();
    await api.togglePrivateHelp();
    await api.startPairVoice("seat-b", false);
    assert.equal(await api.holdTalkVoice({}), false);
    api.maybeAutoVoice();
    await flush();
    assert.equal(calls.load, 0,
      "no LiveKit client load from any Discord path");
    assert.equal(calls.connect, 0,
      "zero LiveKit join attempts while Discord selected");
    assert.ok(!calls.posts.some(
      (p) => p.action === "join_token"));
    assert.ok(calls.statuses.some(
      (m) => /Discord voice is selected/.test(m)));
  } finally {
    global.setInterval = realSetInterval;
  }
});

test("switching to LiveKit may start it; quota stops plainly",
  async () => {
    const realSetInterval = global.setInterval;
    global.setInterval = () => 1;
    try {
      const ok = makeLivekit({
        store: { sxVoiceTransportDefault: "discord" } });
      ok.api.setVoiceTransport("livekit");
      ok.api.maybeAutoVoice(); /* render path */
      await flush();
      assert.equal(ok.calls.load, 1);
      assert.equal(ok.calls.connect, 1);

      const quota = makeLivekit({
        store: { sxVoiceTransportDefault: "discord" },
        joinError: { ok: false, error: "429 Too Many Requests",
          _status: 429 } });
      quota.api.setVoiceTransport("livekit");
      quota.api.maybeAutoVoice(); /* render path */
      await flush();
      assert.equal(quota.calls.connect, 0);
      const joinErr = quota.calls.errors
        .find(([kind]) => kind === "join");
      assert.ok(joinErr, "quota error beside Join control");
      assert.match(joinErr[1], /participant minutes are exhausted/);
      assert.match(joinErr[1], /will not keep retrying/);
      assert.match(joinErr[1], /Discord voice/);
    } finally {
      global.setInterval = realSetInterval;
    }
  });

test("Discord render hides LiveKit join/private controls", () => {
  const ui = { _voiceTransport: "discord" };
  const stub = () => null;
  const api = renderMod.create({
    ui, esc: (x) => String(x == null ? "" : x),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => ({ get: () => "discord" }),
    stewardModelChoice: () => "", parseStewardByok: stub,
    DISCORD_VOICES: [], discordVoiceChoice: stub,
    LIVEKIT_VOICES: [], livekitVoiceChoice: stub,
    rememberedStewardByok: stub, STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: [] });
  const html = api.voiceHtml(
    { role: "client", admitted: true, me: "seat-b",
      voice: { enabled: true, sessionId: "sess1" } }, "main");
  assert.match(html, /Discord voice selected/);
  assert.doesNotMatch(html, /Join LiveKit/);
  assert.doesNotMatch(html, /Private LiveKit voice/);
});

test("Sage never invents mic glitch; failures plain",
  () => {
    const s = new FacilitatorSession({ room: "R1",
      scope: "whole", skin: "quest",
      llm: async () => "ok", stt: async () => "",
      tts: async () => null });
    assert.match(s.systemPrompt(),
      /Never claim a microphone glitch/);
    assert.equal(
      s.sanitizeReply(
        "Mic glitch on my end. What matters here?"),
      "What matters here?");
    const d = s.degrade("llm",
      new Error("no_gemini_key_in_broker"));
    assert.match(d.speechText, /no provider key/);
    assert.match(d.speechText, /not a microphone problem/);
    assert.doesNotMatch(d.speechText, /hit a snag/);
    // Invented relay diagnosis (live 2026-12-23) stripped,
    // incl. streamed partials that bypass final sanitize.
    assert.equal(s.sanitizeReply(
      "Looks like a relay failure looped that feed. " +
      "What matters here?"), "What matters here?");
    assert.equal(s.inventedFailureSentence(
      "Looks like a relay failure looped that feed."), true);
    assert.equal(s.inventedFailureSentence(
      "Holding back can leave a newer GM exposed."), false);
    assert.match(s.plainFailure("llm", "byok_token_limit"),
      /hit its token limit/);
  });

test("Discord -> Local only switches in one call without stack overflow or LiveKit join",
  async () => {
    const realSetInterval = global.setInterval;
    global.setInterval = () => 1;
    try {
      const store = new Map([["sxVoiceTransportDefault", "discord"]]);
      const calls = { load: 0, posts: [], errors: [], renders: 0 };
      const s = { role: "host", me: "seat-a", code: "ROOM1",
        admitted: true,
        voice: { enabled: true, sessionId: "sess1" },
        members: { "seat-a": { admitted: true } }, info: {} };
      const ui = { session: s,
        voiceHost: { sessionId: "sess1", secret: "hostsecret" },
        _voiceRelayAt: Date.now(),
        _discordState: { state: "joined", hearing: true, channel: "General", at: Date.now() },
        _discordInvite: { url: "https://discord.gg/abc123", channel: "General" } };
      const stub = () => null;
      let api;
      const renderLive = () => {
        calls.renders++;
        /* Mirrors 10h55 renderLive -> maybeAutoVoice() */
        api.maybeAutoVoice();
      };
      api = livekitMod.create({
        agendaClockFromVoice: stub, agentCapMeta: stub,
        agentCapStale: () => false, breakoutActive: () => false,
        directPeer: stub,
        dispatchPrivateAnswerAsHost: () => Promise.resolve({ ok: true }),
        echoFacilitatorWords: stub, el: stub, focusTopic: stub,
        loadLivekitClient: async () => { calls.load++; return {}; },
        normalizeVoiceDescriptor: (v) => v || null,
        noteProviderDegrade: stub, ownBreakoutGroup: stub,
        queueFlowQuestion: stub,
        rememberVoiceHostKey: stub, rememberedVoiceHostKey: () => "",
        renderLive, restoreMcpBinding: stub, sendWhisper: stub,
        setVoiceButtonError: (kind, msg) => {
          calls.errors.push([kind, msg]);
          /* Mirrors 10h13 setVoiceButtonError -> renderLive(true) */
          renderLive(true);
        },
        status: stub, sxTimers: stub, syncSkinOf: () => "quest",
        topicLabel: (id) => id, ui, voiceHostSessionLost: () => false,
        voicePlanFor: () => [{ scope: "whole", seats: [
          { kind: "person", id: "seat-a", name: "Host" }] }],
        voicePost: (sess, body) => {
          calls.posts.push(body);
          return Promise.resolve({ ok: true, updated: 1, typed_answers: [] });
        },
        voiceRoomName: (c, sc) => "capades-" + c + "-" + sc,
        voiceScopeFor: () => "whole",
        normalizeShareConsent: () => ({}), pairwiseKey: stub,
        publicId: stub, speakText: () => false,
        stripForSpeech: (t) => t,
        sxLocalStore: () => ({
          get: (k) => (store.has(k) ? store.get(k) : null),
          set: (k, v) => { store.set(k, String(v)); },
          remove: (k) => { store.delete(k); }
        })
      });

      assert.equal(api.voiceTransport(), "discord");
      /* One call must not throw RangeError (infinite recursion) */
      assert.equal(api.setVoiceTransport("local"), "local");
      await flush();
      assert.equal(store.get("sxVoiceTransportDefault"), "local");
      assert.equal(ui._voiceTransport, "local");
      assert.equal(ui._discordState, null);
      assert.equal(ui._discordInvite, null);
      assert.equal(calls.errors.length, 0,
        "switching to Local only must not trigger a LiveKit join error");
      assert.equal(calls.load, 0);
      assert.ok(calls.posts.some(
        (p) => p.action === "assignment_update" && p.transport === "local"),
        "relays transport=local immediately to cancel Discord assignment");
      assert.equal(await api.holdTalkVoice({}), false,
        "hold-to-talk falls back to local dictation in Local only mode");
      const speech = api.queueFacilitatorSpeech(
        { text: "Hello room", client_id: "x2" });
      assert.equal(speech.ok, false);
      assert.match(speech.error, /local-selected/);
      await api.togglePrivateHelp();
      await api.startPairVoice("seat-b", false);
      await api.toggleFacilitatorBridge();
      assert.equal(calls.load, 0,
        "zero LiveKit loads from any Local only path");
    } finally {
      global.setInterval = realSetInterval;
    }
  });
