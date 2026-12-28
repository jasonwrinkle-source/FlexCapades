"use strict";
/* YOBICHE-BOT-DISCORD-JOIN-LINK (2026-12-26):
   Switching a live room to Discord voice (or starting in Discord)
   without a LiveKit host voice key must register a Discord-only
   voice session, skip LiveKit capability issuing, enqueue a
   transport=discord facilitator assignment, and heal/broadcast
   the bot-relayed join link to both host and guest phones. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const livekitMod = require("../app/js/modules/10h15-sentinel-livekit.js");
const voiceRenderMod = require("../app/js/modules/10h19-sentinel-voice-render.js");

function makeStore() {
  const m = new Map();
  return {
    get: (k) => (m.has(k) ? m.get(k) : null),
    set: (k, v) => { m.set(k, String(v)); },
    remove: (k) => { m.delete(k); },
    _map: m
  };
}

function makeHarness() {
  const store = makeStore();
  const voicePosts = [];
  const roomPosts = [];
  const statuses = [];
  const session = {
    role: "host",
    me: "host1",
    code: "DISC42",
    skin: "teleocapades",
    key: {},
    members: {
      host1: { name: "Host", online: true, lastSeen: Date.now() },
      guest1: { name: "Guest", online: true, lastSeen: Date.now() }
    },
    info: { voiceScope: "local" },
    voice: null,
    post: (kind, body) => {
      roomPosts.push({ kind, body: JSON.parse(JSON.stringify(body)) });
      return Promise.resolve({ ok: true });
    }
  };
  const ui = {
    session,
    root: null,
    _voiceTransport: "local",
    _voiceOptOutRoom: "DISC42",
    _voiceAutoEnableAt: Date.now(),
    voiceHost: null,
    mcp: null,
    promptContext: {}
  };
  const lk = livekitMod.create({
    ui,
    el: () => null,
    status: (msg) => statuses.push(msg),
    renderLive: () => {},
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
      if (body.action === "host_register") {
        return {
          ok: true,
          session_id: "sess-disc-1",
          host_secret: "secret-disc-1",
          livekit_url: "",
          discord_only: true
        };
      }
      if (body.action === "assignment_update") {
        return { ok: true, updated: false };
      }
      if (body.action === "assign_facilitator") {
        return { ok: true, assignment_id: "asgn-disc-1", status: "pending", transport: body.transport };
      }
      if (body.action === "typed_answers_ack") {
        return { ok: true };
      }
      return { ok: true };
    },
    voiceScopeFor: () => "whole",
    voiceRoomName: (code, scope) => `${code}-${scope}`,
    voicePlanFor: () => [{ scope: "whole", voiceRoom: "DISC42-whole", seats: ["host1", "guest1"] }],
    voiceHostSessionLost: () => false,
    syncSkinOf: (s) => (s && s.skin) || "teleocapades",
    restoreMcpBinding: () => null,
    normalizeShareConsent: () => ({}),
    normalizeVoiceDescriptor: (v) => v || null,
    agentCapMeta: () => ({}),
    agentCapStale: () => false,
    breakoutActive: () => false,
    ownBreakoutGroup: () => null,
    loadLivekitClient: async () => { throw new Error("livekit must not load for discord"); },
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
  return { lk, ui, session, store, voicePosts, roomPosts, statuses };
}

test("switching live to Discord without LiveKit key registers discord_only session and enqueues assign_facilitator", async () => {
  const { lk, ui, session, voicePosts } = makeHarness();
  assert.strictEqual(lk.voiceTransport(), "local");
  lk.setVoiceTransport("discord");
  // Let async enableVoice -> host_register -> assign_facilitator settle.
  await new Promise((r) => setTimeout(r, 30));

  assert.strictEqual(lk.voiceTransport(), "discord");
  assert.strictEqual(ui._voiceOptOutRoom, null, "opt-out cleared on explicit switch");
  assert.strictEqual(ui._voiceAutoEnableAt, 0, "auto-enable throttle cleared on explicit switch");

  const reg = voicePosts.find((p) => p.action === "host_register");
  assert(reg, "host_register called on switch to Discord");
  assert.strictEqual(reg.transport, "discord");
  assert.strictEqual(reg.tenant_key, "", "empty LiveKit tenant_key allowed for discord");

  const issue = voicePosts.find((p) => p.action === "issue");
  assert.strictEqual(issue, undefined, "LiveKit issue skipped for discord_only session");

  const assign = voicePosts.find((p) => p.action === "assign_facilitator");
  assert(assign, "assign_facilitator enqueued for Discord bot");
  assert.strictEqual(assign.transport, "discord");
  assert.strictEqual(assign.session_id, "sess-disc-1");
  assert.strictEqual(ui.voiceHost.discordOnly, true);
  assert.strictEqual(session.voice.sessionId, "sess-disc-1");
});

test("discord_state heartbeat heals invite link, broadcasts to guest phones, and surfaces join_failed error", async () => {
  const { lk, ui, session, store, roomPosts } = makeHarness();
  ui._voiceTransport = "discord";
  ui.voiceHost = {
    room: "DISC42",
    sessionId: "sess-disc-1",
    secret: "secret-disc-1",
    discordOnly: true
  };
  session.voice = { enabled: true, sessionId: "sess-disc-1", endpoint: "api/voice-token.php" };

  // 1) join_failed with explicit permission error renders plainly on waiting button + state line
  lk.processTypedAnswers([{
    id: "st-fail-1",
    seat_id: "seat-discord-bot",
    audience: "discord_state",
    answerText: JSON.stringify({
      state: "join_failed",
      channel: "General",
      error: "discord_missing_permission: missing Connect + Speak permission in #General",
      attempt: 1,
      at: Date.now()
    })
  }], "whole");

  assert.strictEqual(ui._discordState.state, "join_failed");
  assert.match(ui._discordState.error, /discord_missing_permission/);

  const voiceRender = voiceRenderMod.create({
    ui,
    esc: (t) => String(t == null ? "" : t),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => store,
    stewardModelChoice: () => "default",
    parseStewardByok: () => null,
    rememberedStewardByok: () => null,
    STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: []
  });

  const waitingHtml = voiceRender.voiceHtml(session, "controls");
  assert.match(waitingHtml, /data-room-discord-join-waiting/);
  assert.match(waitingHtml, /discord_missing_permission/);

  // 2) discord_state joined heartbeat carries invite_url -> heals ui._discordInvite + broadcasts to guest phones
  const inviteUrl = "https://discord.gg/capades-live-proof";
  lk.processTypedAnswers([{
    id: "st-join-1",
    seat_id: "seat-discord-bot",
    audience: "discord_state",
    answerText: JSON.stringify({
      state: "joined",
      hearing: true,
      channel: "General",
      invite_url: inviteUrl,
      invite_kind: "invite",
      at: Date.now()
    })
  }], "whole");

  assert.strictEqual(ui._discordInvite.url, inviteUrl);
  assert.strictEqual(ui._discordInvite.channel, "General");
  assert.strictEqual(session.info.discordInvite.url, inviteUrl);
  assert(roomPosts.some((p) => p.kind === "info" && p.body.discordInvite && p.body.discordInvite.url === inviteUrl),
    "host broadcasts discordInvite in room info for guest phones");
  assert(store.get("sxDiscordInvite.v1"), "invite persisted in local storage");

  const hostJoinedHtml = voiceRender.voiceHtml(session, "controls");
  assert.match(hostJoinedHtml, /data-room-discord-join-btn/);
  assert(hostJoinedHtml.includes(inviteUrl), "host button resolves to invite URL");

  // Guest phone sees the same resolved join link from s.info.discordInvite
  const guestSession = {
    role: "guest",
    me: "guest1",
    code: "DISC42",
    info: { voiceScope: "discord", discordInvite: session.info.discordInvite }
  };
  const guestVoiceRender = voiceRenderMod.create({
    ui: { _voiceTransport: "local" },
    esc: (t) => String(t == null ? "" : t),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => makeStore(),
    stewardModelChoice: () => "default",
    parseStewardByok: () => null,
    rememberedStewardByok: () => null,
    STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: []
  });
  const guestHtml = guestVoiceRender.voiceHtml(guestSession, "controls");
  assert.match(guestHtml, /data-room-discord-join-btn/);
  assert(guestHtml.includes(inviteUrl), "guest phone button resolves to invite URL");
});

test("PHP server & Discord bot contracts enforce discord_only isolation, max_claims, permissions, and invite heartbeat", () => {
  const { voiceTokenSource } = require("./helpers/family-source.cjs");
  const lib = fs.readFileSync("site-tree/public_html/hosted/api/voice-token-lib.php", "utf8");
  const vt = voiceTokenSource();
  const bot = fs.readFileSync("discord-bot/src/bot.js", "utf8");
  const poller = fs.readFileSync("discord-bot/src/backup-poller.js", "utf8");

  assert(lib.includes("function discordVirtualTenant("), "discordVirtualTenant helper defined");
  assert(lib.includes("function sessionTenantFor("), "sessionTenantFor helper defined");
  assert(vt.includes("'__discord__'"), "discord virtual tenant name used");
  assert(vt.includes("'discord_only' => $discordOnly"), "host_register returns discord_only flag");
  assert(vt.includes("livekit_not_configured"), "discord_only sessions refuse LiveKit actions/transport");
  assert(vt.includes("max_claims"), "assignment_poll respects max_claims");

  assert(bot.includes("discord_missing_permission"), "bot checks Connect + Speak before joining");
  assert(bot.includes("ctx.discordInvite = { url, channel: channel.name"), "bot stores ctx.discordInvite");
  assert(poller.includes("invite_url: ctx.discordInvite?.url || null"), "discord_state carries invite_url");
  assert(poller.includes("ctx.lastJoinError"), "join_failed carries error reason");
});
