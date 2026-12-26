"use strict";
/* Jason 2026-12-26: (1) events test correction + server delivery
   log so wake vs mere claim is distinguishable; (2) voice scope
   Local only <-> Discord <-> LiveKit switches LIVE in the same
   room: host control, room config, facilitator notified via
   room_status voice_scope + room.voice_scope_changed, local
   forbids speak_to_room/Steward server-side, guests see the
   change; (3) Join this Discord channel button, host + phones,
   when scope is Discord. No PHP CLI in this VM: PHP contract is
   source-pinned, client behavior is simulated host+guest. */
const assert = require("node:assert");
const fs = require("node:fs");
const read = (p) => fs.readFileSync(p, "utf8");

/* ---- delivery log contract (PHP source pins) ---- */
const ev = read("site-tree/public_html/mcp-server/lib-events.php");
for (const kind of ["subscription_created", "subscription_removed",
    "subscription_verification_failed", "event_fired",
    "delivery_skipped", "delivery_attempt"])
  assert(ev.includes("'" + kind + "'"), "log kind " + kind);
for (const field of ["event_id", "event_name", "room_code",
    "subscription_id", "seq", "attempt", "status", "outcome",
    "callback_host", "response_excerpt", "matching_subscriptions",
    "at_epoch"])
  assert(ev.includes("'" + field + "'"), "log field " + field);
assert(ev.includes("skipped_expired") &&
  ev.includes("skipped_binding_inactive") &&
  ev.includes("no_matching_subscription"), "skip outcomes named");
assert(ev.includes("'delivered'") && ev.includes("'retrying'") &&
  ev.includes("'failed'"), "attempt outcomes");
/* Redaction: allowlist only, excerpt capped, host not URL. */
const logFn = ev.split("function cap_events_log")[1]
  .split("function cap_events_recent_deliveries")[0];
assert(!/secret|binding_hash|'url'/.test(logFn),
  "log entry never carries secret/binding/callback URL");
assert(logFn.includes("? 200 : 120"), "response excerpt capped 200");
assert(ev.includes("CAP_EVENT_LOG_MAX = 500"), "log capped");
assert(ev.includes("unset($e['room_id'])"),
  "internal room_id stripped from exposed log");

/* ---- room_status exposure + facilitator instruction ---- */
const tools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
assert(tools.includes("'event_deliveries' => cap_events_recent_deliveries"),
  "room_status carries recent event deliveries");
assert(tools.includes("'voice_scope' => cap_voice_scope_state"),
  "room_status carries voice_scope state");
assert(tools.includes("a delivered attempt proves the webhook answered, not that the model woke"),
  "delivery is not wake proof, stated in result");
/* Local-only server guards. */
assert((tools.match(/cap_room_voice_scope\(\$room\) === 'local'/g) || [])
  .length === 2, "speak_to_room + director_steer refuse when local");
assert(tools.includes("speak_to_room is forbidden in this room"));
assert(tools.includes("there is no Steward to steer"));

/* ---- voice scope state + change event (server) ---- */
const setup = read("site-tree/public_html/mcp-server/lib-rooms-setup.php");
assert(setup.includes("function cap_room_voice_scope"));
assert(setup.includes("'speak_to_room_allowed' => $scope !== 'local'"));
assert(setup.includes("'room.voice_scope_changed'"),
  "switch queues Sage event");
assert(setup.includes("voice_scope_previous") &&
  setup.includes("voice_scope_changed_at") &&
  setup.includes("config_revision"), "change tracked with revision");
assert(ev.includes("'room.voice_scope_changed'") &&
  ev.includes("'previous_voice_scope'"), "event type listed");
const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
assert(schema.includes("'voice_scope' => ['type' => 'string', 'enum' => ['local', 'discord', 'livekit']"),
  "update_room_config schema carries voice_scope");

/* ---- correction doc: inconclusive + decisive test ---- */
const doc = read(
  "docs/collaboration/RESEARCH/2026-12-26-mcp-events-feasibility.md");
assert(doc.includes("INCONCLUSIVE") && doc.includes("did not wake itself"));
assert(doc.includes("Decisive wake test") &&
  doc.includes("NO voice") === false &&
  doc.includes("nobody speaks") &&
  doc.includes("sole stimulus") &&
  doc.includes("event_deliveries"), "decisive test steps documented");

/* ---- simulated host: facilitator config switch applies live ---- */
const configModule = require("../app/js/modules/10h36-sentinel-config.js");
const posts = [];
const session = { role: "host", me: "host1", code: "ABCD12",
  key: {}, members: {}, agenda: null, info: { voiceScope: "local" },
  post: (kind, msg) => { posts.push([kind, JSON.parse(JSON.stringify(msg))]);
    return Promise.resolve({}); } };
const ui = { session, promptContext: {}, _voiceTransport: "local",
  mcp: null };
let transportCalls = [];
ui._setVoiceTransport = (t, opts) => {
  transportCalls.push([t, opts]); ui._voiceTransport = t; return t; };
const api = configModule.create({
  ui,
  uniq: (a) => [...new Set((a || []).filter(Boolean))],
  currentFacilitatorMode: () => "guide",
  setterEnabled: () => true, currentCarry: () => "both",
  hostAssignmentOf: () => ({ hostSeatId: "host1", cohostSeatIds: [] }),
  validSeatId: () => true, topicLabel: (id) => id,
  normalizeAgenda: (a) => Object.assign({ topicIds: [], steps: [] }, a),
  agendaQuestions: () => [], agendaStepForTopic: () => 0,
  topicCatalog: () => [], isMapTopic: () => true,
  roomSkin: () => "questcapades", renderLive: () => {},
  status: () => {}, cloneJson: (x) => JSON.parse(JSON.stringify(x)),
  broadcastFocus: () => Promise.resolve(),
  setFacilitatorMode: () => {}, applyHostAssignment: () => {},
  breakoutActive: () => false, mcpPost: () => Promise.resolve({}),
  persistMcpBinding: () => {}, ackMcpEvent: () => {},
  isCohost: () => false, pairwiseKey: () => Promise.resolve(null)
});
assert.deepStrictEqual(api.normalizeRoomConfig({ voice_scope: "discord" }),
  { voice_scope: "discord" },
  "client config accepts voice_scope (was rejected as unknown)");
assert.strictEqual(api.normalizeRoomConfig({ voice_scope: "zoom" }), null);
(async () => {
  const res = await api.applyRoomConfig({ voice_scope: "discord" });
  assert(res.ok, "host applies Sage voice_scope switch");
  assert.deepStrictEqual(transportCalls, [["discord", { fromConfig: true }]],
    "transport switched through voice module, same room");
  assert.strictEqual(session.info.voiceScope, "discord",
    "guest info carries new scope");
  assert(posts.some(([k, m]) => k === "info" && m.voiceScope === "discord"),
    "scope broadcast sealed to guests");
  assert.strictEqual(api.currentRoomConfig().voice_scope, "discord",
    "forwarded room config reports discord to Sage");
  const back = await api.applyRoomConfig({ voice_scope: "local" });
  assert(back.ok && ui._voiceTransport === "local" &&
    session.info.voiceScope === "local", "switch back to Local only live");
  assert.match(api.liveConfigProtocolText("tok"), /voice_scope/);
  assert.match(api.configSummaryText({ voice_scope: "local" }),
    /voice scope Local only/);

  /* ---- simulated guest + host render: scope + Discord join ---- */
  const renderModule = require(
    "../app/js/modules/10h19-sentinel-voice-render.js");
  const gui = { _voiceTransport: "livekit", _discordInvite: null };
  const render = renderModule.create({
    ui: gui, esc: (s) => String(s).replace(/"/g, "&quot;"),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "", voiceRememberEnabled: () => false,
    sxLocalStore: () => ({ get: () => null }),
    stewardModelChoice: () => "", parseStewardByok: () => null,
    rememberedStewardByok: () => null, STEWARD_MODELS: [],
    normalizeVoiceDescriptor: () => null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false, PRIVATE_MIX_MODES: [],
    DISCORD_VOICES: [], discordVoiceChoice: () => null,
    LIVEKIT_VOICES: [], livekitVoiceChoice: () => null
  });
  const invite = { url: "https://discord.com/channels/111/222",
    channel: "capades-voice" };
  const guestDiscord = { role: "client", admitted: true, me: "g1",
    info: { voiceScope: "discord", discordInvite: invite } };
  let html = render.voiceHtml(guestDiscord, "main");
  assert(html.includes("Join this Discord channel"),
    "guest phone sees Join this Discord channel button");
  assert(html.includes('href="https://discord.com/channels/111/222"'),
    "button deep-links the channel");
  assert(html.includes("capades-voice"), "channel named on button");
  const guestWaiting = { role: "client", admitted: true, me: "g1",
    info: { voiceScope: "discord" } };
  html = render.voiceHtml(guestWaiting, "main");
  assert(html.includes("Join this Discord channel — bot not in the channel yet") &&
    html.includes("no channel assignment relayed"),
    "button visible (waiting) before bot relays link");
  const guestLocal = { role: "client", admitted: true, me: "g1",
    info: { voiceScope: "local", discordInvite: invite } };
  html = render.voiceHtml(guestLocal, "main");
  assert(html.includes("Local only voice") &&
    !html.includes("Join this Discord channel"),
    "guest sees Local only, no Discord join, despite own device default");
  /* Audience Stager: no voice controls, room scope only. */
  html = render.voiceSetupHtml(false, false, "", guestDiscord,
    false, { stager: true });
  assert(!html.includes("data-room-voice-transport") &&
    !html.includes("data-room-voice-service-selector"),
    "audience sees no voice-scope selector");
  assert(html.includes('data-room-voice-audience') &&
    !html.includes("Join this Discord channel"),
    "audience Stager: room scope only, join lives in Session");
  html = render.voiceSetupHtml(false, false, "", guestLocal,
    false, { stager: true });
  assert(html.includes("Local only voice") &&
    !html.includes("Join this Discord channel") &&
    !html.includes("data-room-voice-transport"),
    "audience local room: status only, no controls");
  /* Host Session: NO duplicate selector (Jason 2026-12-26
     12:39) — Stager is the one host control; Session keeps
     status + join button when discord. */
  gui._voiceTransport = "discord"; gui._discordInvite = invite;
  const host = { role: "host", admitted: true, me: "h1", info: {} };
  html = render.voiceHtml(host, "controls");
  assert(!html.includes("data-room-voice-transport") &&
    !html.includes("data-room-voice-service-selector"),
    "host Session has no duplicate voice-scope selector");
  const stagerHtml = render.voiceSetupHtml(false, false, "",
    host, false, { stager: true });
  assert(stagerHtml.includes('data-room-voice-transport="local"') &&
    stagerHtml.includes('data-room-voice-transport="discord"') &&
    stagerHtml.includes('data-room-voice-transport="livekit"'),
    "Stager host control keeps Local/Discord/LiveKit selector");
  assert(html.includes("Join this Discord channel"),
    "host Session carries Discord join button");
  assert(!stagerHtml.includes("Join this Discord channel"),
    "host Stager has no duplicate Join Discord button");

  /* Host switch path pins: guest broadcast + config forward. */
  const livekit = read("app/js/modules/10h15-sentinel-livekit.js");
  assert(livekit.includes("sess.info.voiceScope = next"));
  assert(livekit.includes("ui._forwardConfigToMcp()"));
  assert(livekit.includes("s.info.discordInvite"),
    "bot invite relayed into sealed room info for phones");
  assert(livekit.includes("Voice scope is the host's switch"),
    "guest cannot switch scope");
  const sess = read("app/js/modules/10h38-sentinel-session.js");
  assert(sess.includes("Voice scope switched live"),
    "guest announced on scope change");
  console.log("event-log-voice-scope: ok");
})().catch((e) => { console.error(e); process.exit(1); });
