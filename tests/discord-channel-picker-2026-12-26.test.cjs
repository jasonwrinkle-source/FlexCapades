"use strict";
/* Live Discord Room Picker + 18+ NSFW Safety Locks (2026-12-26):
   - Vanilla maps show non-18+ Voice & Stage channels only; default to General.
   - SexCapades (sex*) maps show 18+ (nsfw:true) channels only; default to nsfw-voice.
   - LiveKit stays strictly Vanilla Law on SexCapades.
   - Selecting a Discord channel relays discord_channel_id to voice-token.php. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const livekitMod = require("../app/js/modules/10h15-sentinel-livekit.js");
const voiceRenderMod = require("../app/js/modules/10h19-sentinel-voice-render.js");

const SAMPLE_CATALOG = {
  ok: true,
  channels: [
    { id: "1575815168275906724", name: "General", kind: "voice", nsfw: false, position: 0 },
    { id: "1576120338012577852", name: "townhall-indabas", kind: "stage", nsfw: false, position: 1 },
    { id: "1576120752715997377", name: "nsfw-voice", kind: "voice", nsfw: true, position: 2 }
  ],
  default_vanilla_id: "1575815168275906724",
  default_nsfw_id: "1576120752715997377",
  worker_fresh: true
};

function makeStore() {
  const m = new Map();
  return {
    get: (k) => (m.has(k) ? m.get(k) : null),
    set: (k, v) => { m.set(k, String(v)); },
    remove: (k) => { m.delete(k); }
  };
}

function makeHarness({ skin = "teleocapades", transport = "discord" } = {}) {
  const store = makeStore();
  store.set("sxVoiceTransportDefault", transport);
  const voicePosts = [];
  const roomPosts = [];
  let renderCount = 0;
  const session = {
    role: "host",
    me: "host1",
    code: skin === "sexcapades" ? "QNGTSB" : "VAN42",
    skin,
    key: {},
    members: {
      host1: { name: "Host", online: true, lastSeen: Date.now() },
      guest1: { name: "Guest", online: true, lastSeen: Date.now() }
    },
    info: { voiceScope: transport },
    voice: null,
    post: (kind, body) => {
      roomPosts.push({ kind, body: JSON.parse(JSON.stringify(body)) });
      return Promise.resolve({ ok: true });
    }
  };
  const ui = {
    session,
    root: null,
    _voiceTransport: transport,
    _discordChannels: {
      channels: SAMPLE_CATALOG.channels.slice(),
      defaultVanillaId: SAMPLE_CATALOG.default_vanilla_id,
      defaultNsfwId: SAMPLE_CATALOG.default_nsfw_id,
      workerFresh: true,
      at: Date.now()
    },
    voiceHost: null,
    mcp: null,
    promptContext: {}
  };
  const lk = livekitMod.create({
    ui,
    el: () => null,
    status: () => {},
    renderLive: () => { renderCount += 1; },
    sxLocalStore: () => store,
    sxTimers: {
      setTimeout: (fn) => { const t = setTimeout(fn, 0); if (t.unref) t.unref(); return t; },
      clearTimeout: (t) => clearTimeout(t),
      setInterval: () => 1,
      clearInterval: () => {}
    },
    rememberedVoiceHostKey: () => "",
    rememberVoiceHostKey: () => {},
    setVoiceButtonError: () => {},
    voicePost: async (_s, body) => {
      voicePosts.push(JSON.parse(JSON.stringify(body)));
      if (body.action === "discord_channels") return SAMPLE_CATALOG;
      if (body.action === "host_register") {
        return {
          ok: true,
          session_id: "sess-1",
          host_secret: "sec-1",
          livekit_url: "",
          discord_only: true
        };
      }
      if (body.action === "assignment_update") return { ok: true, updated: 0 };
      if (body.action === "assign_facilitator") {
        return { ok: true, assignment_id: "asgn-1", status: "pending", transport: body.transport };
      }
      return { ok: true };
    },
    voiceScopeFor: () => "whole",
    voiceRoomName: (code, scope) => `${code}-${scope}`,
    voicePlanFor: () => [{
      scope: "whole",
      voiceRoom: `${session.code}-whole`,
      seats: [
        { kind: "person", id: "host1", name: "Host" },
        { kind: "person", id: "guest1", name: "Guest" }
      ]
    }],
    voiceHostSessionLost: () => false,
    syncSkinOf: (s) => (s && s.skin) || skin,
    restoreMcpBinding: () => null,
    normalizeShareConsent: () => ({}),
    normalizeVoiceDescriptor: (v) => v || null,
    agentCapMeta: () => ({}),
    agentCapStale: () => false,
    breakoutActive: () => false,
    ownBreakoutGroup: () => null,
    loadLivekitClient: async () => { throw new Error("livekit must not load"); },
    directPeer: async () => {},
    dispatchPrivateAnswerAsHost: async () => {},
    echoFacilitatorWords: () => {},
    focusTopic: () => {},
    noteProviderDegrade: () => {},
    queueFlowQuestion: () => {},
    sendWhisper: async () => {},
    topicLabel: (id) => id,
    pairwiseKey: async () => null,
    publicId: () => "pub1",
    speakText: () => {},
    stripForSpeech: (t) => t,
    agendaClockFromVoice: () => {}
  });
  const vr = voiceRenderMod.create({
    ui,
    esc: (x) => String(x == null ? "" : x)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: lk.voiceConsentVanillaOk,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => store,
    stewardModelChoice: () => "host_byok",
    parseStewardByok: () => null,
    rememberedStewardByok: () => null,
    STEWARD_MODELS: [],
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: [],
    DISCORD_VOICES: lk.DISCORD_VOICES,
    discordVoiceChoice: lk.discordVoiceChoice,
    discordChannelsForRoom: lk.discordChannelsForRoom,
    discordChannelChoice: lk.discordChannelChoice,
    fetchDiscordChannels: lk.fetchDiscordChannels,
    discordVoiceAllowed: lk.discordVoiceAllowed,
    LIVEKIT_VOICES: lk.LIVEKIT_VOICES,
    livekitVoiceChoice: lk.livekitVoiceChoice,
    captionsOn: () => false
  });
  return { ui, session, lk, vr, voicePosts, roomPosts, getRenderCount: () => renderCount };
}

test("vanilla map picker shows General + townhall-indabas (Stage) only, hides nsfw-voice, defaults to General", () => {
  const { session, lk, vr } = makeHarness({ skin: "teleocapades", transport: "discord" });
  const visible = lk.discordChannelsForRoom(session);
  assert.deepEqual(visible.map((c) => c.name), ["General", "townhall-indabas"]);
  assert.equal(lk.discordChannelChoice(session), "1575815168275906724");

  const html = vr.voiceSetupHtml(session);
  assert.match(html, /data-room-discord-channel/);
  assert.match(html, /General/);
  assert.match(html, /townhall-indabas \(Stage\)/);
  assert.doesNotMatch(html, /nsfw-voice/);
});

test("SexCapades map picker shows 18+ nsfw-voice ONLY, hides General & Stage, defaults to nsfw-voice", async () => {
  const { session, lk, vr, voicePosts } = makeHarness({ skin: "sexcapades", transport: "discord" });
  assert.equal(lk.voiceConsentVanillaOk(session), false, "LiveKit facilitator must remain refused on SexCapades");
  assert.equal(lk.discordVoiceAllowed(session), true, "Discord 18+ voice allowed on SexCapades");

  const visible = lk.discordChannelsForRoom(session);
  assert.deepEqual(visible.map((c) => c.name), ["nsfw-voice"]);
  assert.equal(lk.discordChannelChoice(session), "1576120752715997377");

  const html = vr.voiceSetupHtml(session);
  assert.match(html, /data-room-discord-channel/);
  assert.match(html, /nsfw-voice \(18\+\)/);
  assert.doesNotMatch(html, /General/);
  assert.doesNotMatch(html, /townhall-indabas/);

  // Relaying voice on SexCapades Discord registers discord_only and enqueues nsfw-voice
  await lk.setVoiceTransport("discord");
  await new Promise((r) => setTimeout(r, 25));

  const reg = voicePosts.find((p) => p.action === "host_register");
  const assign = voicePosts.find((p) => p.action === "assign_facilitator");
  assert.ok(reg, "host_register must fire for SexCapades Discord room");
  assert.equal(reg.transport, "discord");
  assert.equal(reg.discord_channel_id, "1576120752715997377");
  assert.ok(assign, "assign_facilitator must fire for SexCapades Discord room");
  assert.equal(assign.transport, "discord");
  assert.equal(assign.discord_channel_id, "1576120752715997377");
});

test("changing Discord room choice rejects mismatched 18+ channel and relays Stage channel switch", async () => {
  const { session, lk, voicePosts } = makeHarness({ skin: "teleocapades", transport: "discord" });
  await lk.setVoiceTransport("discord");
  await new Promise((r) => setTimeout(r, 25));
  voicePosts.length = 0;

  // Reject picking 18+ channel on vanilla map: choice stays on General
  assert.equal(lk.setDiscordChannelChoice("1576120752715997377", session), "1575815168275906724");
  assert.equal(lk.discordChannelChoice(session), "1575815168275906724");

  // Allow switching to townhall-indabas (Stage)
  assert.equal(lk.setDiscordChannelChoice("1576120338012577852", session), "1576120338012577852");
  assert.equal(lk.discordChannelChoice(session), "1576120338012577852");
  await new Promise((r) => setTimeout(r, 25));
  const upd = voicePosts.find((p) => p.action === "assignment_update" || p.action === "assign_facilitator");
  assert.ok(upd, "channel change must relay to voice-token.php");
  assert.equal(upd.discord_channel_id, "1576120338012577852");
});

test("PHP voice-token & lib enforce voice_discord_channels catalog + 18+ NSFW gate", () => {
  const { voiceTokenSource } = require("./helpers/family-source.cjs");
  const phpMain = voiceTokenSource();
  const phpLib = fs.readFileSync(
    path.join(__dirname, "../site-tree/public_html/hosted/api/voice-token-lib.php"), "utf8"
  );
  assert.match(phpMain, /CREATE TABLE IF NOT EXISTS voice_discord_channels/);
  assert.match(phpMain, /'discord_channels'\s*=>\s*'voice_action_discord_channels'/);
  assert.match(phpMain, /syncDiscordChannels\(\$db,\s*\$input\['discord_channels'\],\s*\$now\)/);
  assert.match(phpLib, /function resolveDiscordChannelForSkin/);
  assert.match(phpLib, /discord_nsfw_channel_required/);
  assert.match(phpLib, /discord_vanilla_channel_required/);
});
