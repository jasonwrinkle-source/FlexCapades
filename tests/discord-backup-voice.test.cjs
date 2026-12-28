"use strict";
/* Discord/LiveKit peer voice services (Jason, 2026-12-22). Server: assignment rows carry transport
   (livekit default | discord); host assign/update accept it;
   assignment_poll worker_kind claims only matching transport
   and updates only its own rows. App: separate Discord and LiveKit control sections (Discord
   is not a backup), transport rides every relay, and LiveKit
   429/quota errors point at Discord voice. PHP half runs
   through the disposable harness (fixture secrets only). */
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const livekitMod = require("../app/js/modules/10h15-sentinel-livekit.js");
const renderMod = require("../app/js/modules/10h19-sentinel-voice-render.js");
const flowMod = require("../app/js/modules/10h42-sentinel-flow.js");
const { requirePhp, makeDisposableTree, startPhpServer,
  request } = require("./helpers/php-harness.cjs");

function makeLivekit(ui, posts, parked) {
  const stub = () => null;
  return livekitMod.create({
    agendaClockFromVoice: stub, agentCapMeta: stub,
    agentCapStale: stub, breakoutActive: () => false,
    directPeer: stub,
    dispatchPrivateAnswerAsHost: () =>
      Promise.resolve({ ok: true }),
    echoFacilitatorWords: stub, el: stub, focusTopic: stub,
    loadLivekitClient: stub,
    normalizeVoiceDescriptor: (v) => v || null,
    noteProviderDegrade: stub, ownBreakoutGroup: stub,
    queueFlowQuestion: (text, audience, opts) => {
      if (parked) parked.push({ text, audience, opts });
      /* Mirror the real queueFlowQuestion: the entry lands
         in myFlowQuestions synchronously. */
      if (ui.session) {
        ui.session.myFlowQuestions =
          ui.session.myFlowQuestions || [];
        ui.session.myFlowQuestions.push({ text,
          status: opts && opts.parked ? "parked" : "open" });
      }
      return Promise.resolve({ ok: true });
    },
    rememberVoiceHostKey: stub, rememberedVoiceHostKey: () => "",
    renderLive: stub, restoreMcpBinding: stub, sendWhisper: stub,
    setVoiceButtonError: stub, status: (m) => { ui._status = m; },
    sxTimers: stub, syncSkinOf: () => "quest",
    topicLabel: (id) => id, ui, voiceHostSessionLost: stub,
    voicePlanFor: () => [{ scope: "whole", seats: [
      { kind: "person", id: "seat-a", name: "Host" }] }],
    voicePost: (s, body) => {
      posts.push(body);
      return Promise.resolve({ ok: true, updated: 1,
        typed_answers: [] });
    },
    voiceRoomName: (c, s) => "capades-" + c + "-" + s,
    voiceScopeFor: () => "whole",
    normalizeShareConsent: () => ({}), pairwiseKey: stub,
    publicId: stub, speakText: () => false,
    stripForSpeech: (t) => t,
    sxLocalStore: () => ({ get: () => null, set: () => {} })
  });
}

test("app: transport defaults local, explicit choices preserved", async () => {
  const posts = [];
  const s = { role: "host", me: "seat-a", code: "ROOM1",
    voice: { sessionId: "sess1" }, members: { "seat-a": {} },
    info: {} };
  const ui = { session: s,
    voiceHost: { sessionId: "sess1", secret: "hostsecret" } };
  const api = makeLivekit(ui, posts);
  assert.equal(api.voiceTransport(), "local");
  await api.relayVoiceConsent(s);
  assert.equal(posts.at(-1).action, "assignment_update");
  assert.equal(posts.at(-1).transport, "local");
  assert.equal(api.queueTypedAsk({ id: "q1", text: "hi" }),
    false, "local only queues no worker ask");
  api.setVoiceTransport("discord");
  assert.equal(api.voiceTransport(), "discord");
  api.setVoiceTransport("livekit");
  assert.equal(api.voiceTransport(), "livekit");
  api.setVoiceTransport("discord");
  assert.equal(api.voiceTransport(), "discord");
  assert.match(ui._status, /Discord voice selected/);
  assert.match(ui._status, /Discord voice channel/);
  /* setVoiceTransport re-relays immediately (fire-and-forget). */
  await new Promise((r) => setImmediate(r));
  assert.equal(posts.at(-1).transport, "discord");
  api.setVoiceTransport("bogus");
  assert.equal(api.voiceTransport(), "local");
});

test("app: 429/quota errors point at Discord voice", () => {
  const api = makeLivekit({ session: null }, []);
  assert.match(api.voiceQuotaHint("Too many requests", 429),
    /Choose Discord voice/);
  assert.match(api.voiceQuotaHint("quota exceeded"),
    /participant minutes are exhausted/);
  assert.equal(api.voiceQuotaHint("Voice join refused."),
    "Voice join refused.");
});

test("app: segmented service selector, selected setup only, Local only default", () => {
  const ui = {};
  const stub = () => null;
  const api = renderMod.create({
    ui, esc: (x) => String(x == null ? "" : x),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => ({ get: () => null }),
    stewardModelChoice: () => "", parseStewardByok: stub,
    DISCORD_VOICES: [["af_heart", "Heart — warm"],
      ["af_sarah", "Sarah — clear, brisk"]],
    discordVoiceChoice: () => ({ facilitator: "af_heart",
      steward: "af_sarah" }),
    LIVEKIT_VOICES: [["Selene", "Selene — soft"],
      ["Ashley", "Ashley — warm"]],
    livekitVoiceChoice: () => ({ facilitator: "Selene",
      steward: "Ashley" }),
    rememberedStewardByok: stub, STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: []
  });
  // No saved choice: Local only default (Jason 2026-12-23).
  let html = api.voiceSetupHtml(false, false,
    "<livekit-bridge>", { role: "host" }, true);
  assert.doesNotMatch(html, /backup/i);
  assert.match(html,
    /data-room-voice-service-selector[\s\S]*data-room-voice-transport="local" aria-pressed="true" disabled[\s\S]*>Local only<\/button>[\s\S]*data-room-voice-transport="discord" aria-pressed="false"[\s\S]*>Discord<\/button>[\s\S]*data-room-voice-transport="livekit" aria-pressed="false"[\s\S]*>LiveKit<\/button>/,
    "segmented Local only|Discord|LiveKit selector, Local default");
  assert.match(html, /data-room-voice-local-setup/);
  assert.doesNotMatch(html,
    /LiveKit connection|<livekit-bridge>|Join the Discord|data-room-voice-voices-row/,
    "Local only: no worker setup or voices rendered");
  // Explicit Discord choice preserved; only its setup shows.
  ui._voiceTransport = "discord";
  html = api.voiceSetupHtml(false, false,
    "<livekit-bridge>", { role: "host" }, true);
  assert.match(html,
    /data-room-voice-transport="discord" aria-pressed="true" disabled/);
  assert.match(html, /data-room-voice-discord-setup/);
  assert.match(html, /Discord voice channel — Steward hears\/speaks there/);
  assert.match(html, /waiting for bot to claim and join/);
  assert.doesNotMatch(html,
    /LiveKit connection|<livekit-bridge>|data-room-livekit-voice=/,
    "Discord selected: no LiveKit setup rendered");
  assert.match(html,
    /data-room-voice-voices-row>[\s\S]*>Voices<\/strong>[\s\S]*data-room-discord-voice="facilitator"[\s\S]*data-room-discord-voice="steward"/,
    "shared voices row, Discord options");
  assert.match(html, /Sarah — clear, brisk/);
  assert.doesNotMatch(html, /Nicole/);
  // Explicit LiveKit choice preserved; only its setup shows.
  ui._voiceTransport = "livekit";
  html = api.voiceSetupHtml(false, false,
    "<livekit-bridge>", { role: "host" }, true);
  assert.match(html,
    /data-room-voice-transport="livekit" aria-pressed="true" disabled/);
  assert.match(html, /data-room-voice-livekit-setup/);
  assert.match(html, /Enable LiveKit voice/);
  assert.ok(html.indexOf("<livekit-bridge>") <
    html.indexOf("LiveKit connection"));
  const notHeard = "LiveKit group voice not being heard yet";
  assert.ok(html.indexOf(notHeard) <
    html.indexOf("LiveKit connection"),
    "LiveKit not-heard line in selected setup");
  assert.doesNotMatch(html,
    /Discord voice selected|Join the Discord voice channel|data-room-discord-voice=/,
    "LiveKit selected: no Discord setup rendered");
  assert.match(html,
    /data-room-voice-voices-row>[\s\S]*data-room-livekit-voice="facilitator"[\s\S]*data-room-livekit-voice="steward"/,
    "shared voices row, LiveKit options");
  assert.match(html, /Selene — soft/);
  assert.match(html, /Ashley — warm/);
  ui._voiceTransport = "discord";
  ui._discordInvite = { url: "https://discord.gg/abc123",
    channel: "General", qr: "data:image/png;base64,xx" };
  html = api.voiceSetupHtml(false, false, "",
    { role: "host" }, true);
  assert.match(html, /Join button lives in Session/);
  assert.doesNotMatch(html, /data-room-discord-join-qr/,
    "Discord QR out (Jason 2026-12-22 23:48); Join button lives in Session only (Jason 2026-12-26 14:15)");
  // Brain durable: host relays model+voices top-level
  // every relay; server stores + returns on claim/update.
  const lk = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h15-sentinel-livekit.js"), "utf8");
  assert.match(lk, /brainRelayFields/);
  assert.match(lk, /livekit_facilitator_voice/);
  assert.match(lk, /ui\._voiceTransport = "local"/,
    "Local only is the no-saved-choice default");
  const php = fs.readFileSync(path.join(__dirname,
    "../site-tree/public_html/hosted/api/voice-token.php"),
    "utf8");
  assert.match(php, /steward_model = COALESCE/);
  assert.match(php, /'steward_model' => \$row\['steward_model'\]/);
  assert.match(php, /lk_facilitator_voice/);
  // Stager is the setup home; Session toggle only.
  const stager = api.voiceSetupHtml(false, false, "",
    null, false, { stager: true });
  assert.match(stager, /data-room-voice-service-selector/);
  assert.match(stager, /data-room-discord-voice="steward"/);
  assert.doesNotMatch(stager, /data-room-livekit-voice=/);
  assert.match(stager, /Save\/Enable LiveKit need a started room/);
  const toggle = api.voiceHtml({ role: "host" }, "controls");
  assert.match(toggle, /data-room-voice-session-toggle/);
  // Exactly ONE Join Discord button total on the host UI
  // (Jason, 2026-12-26 14:11/14:15: moved out of Stager setup
  // into Session controls; host main surface does not repeat it).
  const joinCount = (h) =>
    (h.match(/data-room-discord-join-btn/g) || []).length;
  assert.equal(joinCount(html), 0,
    "Stager Discord voice setup: no duplicate Join button");
  assert.equal(joinCount(toggle), 1,
    "Session toggle: the one Join button");
  const main = api.voiceHtml(
    { role: "host", voice: { sessionId: "sess1" } },
    "main");
  assert.equal(main, "",
    "Host Session main: does not repeat Discord status/Join");
  assert.equal(joinCount(html + toggle + main), 1,
    "host room UI total: exactly one Join button");
  const guestMain = api.voiceHtml(
    { role: "guest", voice: { sessionId: "sess1" } },
    "main");
  assert.match(guestMain, /Discord voice selected/);
  assert.equal(joinCount(guestMain), 1,
    "Guest Session main: guest's one Join button");
  // Captions beside Use LiveKit voice, LiveKit only
  // (Jason, 2026-12-23 00:25): hidden on Discord,
  // shown right after the LiveKit button on LiveKit,
  // gone from the hold-to-talk floor row.
  assert.doesNotMatch(toggle, /data-conv-captions-toggle/,
    "Discord selected: no captions button");
  ui._voiceTransport = "livekit";
  const lkToggle = api.voiceHtml({ role: "host" },
    "controls");
  assert.match(lkToggle,
    /Using LiveKit voice<\/span><button[^>]*data-conv-captions-toggle/,
    "captions immediately beside LiveKit voice status");
  // Session selector buttons duplicate Stager — gone
  // (Jason, 2026-12-23 00:31); status only here.
  assert.doesNotMatch(toggle + lkToggle,
    /data-room-voice-transport|Use Discord voice|Use LiveKit voice/,
    "no Discord/LiveKit selector buttons in Session");
  // Selection is not presence (Jason 2026-12-23 15:13):
  // no bot state relayed yet = waiting line, not a claim
  // she is there; joined+hearing state names it plainly.
  assert.match(toggle, /waiting for bot to claim and join/);
  ui._voiceTransport = "discord";
  ui._discordState = { state: "joined", hearing: true,
    channel: "General", attempt: 1, at: Date.now() };
  assert.match(api.voiceHtml({ role: "host" }, "controls"),
    /bot in General, hearing/);
  ui._discordState = { state: "join_failed", hearing: null,
    channel: "General", attempt: 2, at: Date.now() };
  assert.match(api.voiceHtml({ role: "host" }, "controls"),
    /bot join failed, retrying/);
  delete ui._discordState;
  assert.match(html, /data-room-voice-service-selector/,
    "selector's one home is Stager setup");
  assert.equal(
    (lkToggle.match(/data-conv-captions-toggle/g) || [])
      .length, 1, "exactly one captions button");
  ui._voiceTransport = "discord";
  const floorSrc = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h22-sentinel-floor-render.js"),
    "utf8");
  assert.doesNotMatch(floorSrc, /data-conv-captions-toggle/,
    "captions not on hold-to-talk floor row");
  assert.doesNotMatch(toggle, /data-room-discord-voice=/);
  assert.doesNotMatch(toggle, /data-room-steward-model/);
  const stagerSrc = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10g0-cast-builder-group-builder.js"),
    "utf8");
  assert.match(stagerSrc, /data-group-voice-setup/);
  assert.match(stagerSrc, /Voice setup/);
  assert.match(stagerSrc,
    /data-group-connect-voice-box>[\s\S]*data-group-connect-ai-box>[\s\S]*data-group-voice-setup-box>/,
    "Connect + voice one combined Stager section");
  assert.doesNotMatch(stagerSrc,
    /<details[^>]*data-group-voice-setup-box/,
    "voice setup essentials not disclosure-hidden");
  const wire = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h41-sentinel-wire.js"), "utf8");
  assert.match(wire, /data-room-voice-transport/);
  assert.match(wire, /setVoiceTransport\(/);
  // Stager handlers document-delegated, slot-scoped; BYOK
  // manage opens the shared Setter/Scribe ai-keys dialog.
  assert.match(wire, /_stagerVoiceWired/);
  assert.match(wire, /data-group-voice-setup/);
  assert.match(wire, /sxOpenAiKeyDialog/);
});


test("app: whole-room text queues group ask in Discord mode only", () => {
  const queued = [];
  const s = { role: "host", me: "seat-a", veil: false,
    focus: { topicId: "t1" }, roomMessages: [],
    post: () => Promise.resolve({ ok: true }) };
  const ui = { session: s, _voiceTransport: "discord" };
  const stub = () => null;
  const api = flowMod.create({
    ui, status: stub, renderLive: stub,
    queueTypedAsk: (a) => queued.push(a),
    randId: () => "x", mcpPost: stub, pairwiseKey: stub,
    sendRoomComment: stub, breakoutActive: () => false,
    isBreakoutFacilitator: () => false,
    isPersonRecipient: () => false, ownBreakoutGroup: stub,
    directPeer: stub, admittedCount: () => 1,
    lostThreshold: () => 1, bringAgentHtml: stub,
    flowLedgerHtml: stub, messageHtml: stub,
    respondPrivacyText: stub, LOST_CUE_COOLDOWN_MS: 1 });
  api.sendWholeRoomMessage("what is life?");
  assert.equal(queued.length, 1,
    "Discord Steward claimed but silent root: no ask queued");
  assert.equal(queued[0].audience, "group");
  assert.equal(queued[0].text, "what is life?");
  assert.equal(queued[0].name, "Host",
    "sender name rides the ask for Discord chat sync");
  assert.equal(typeof s.roomMessages[0].at, "number",
    "own-device line carries send time, not time unknown");
  ui._voiceTransport = "livekit";
  api.sendWholeRoomMessage("again");
  assert.equal(queued.length, 1, "LiveKit behavior unchanged");
});

test("app: Sage parked prose files parked flow question", () => {
  const parked = [];
  const s = { role: "host", me: "seat-a", members: {},
    roomMessages: [], myPrivateAsks: [],
    post: () => Promise.resolve({ ok: true }) };
  const ui = { session: s };
  const api = makeLivekit(ui, [], parked);
  /* Extraction: em dash, sentence end, multiple, placeholder. */
  assert.deepEqual(
    api.parkedQuestionsFromFacilitatorText(
      "Good tangent — parked: what is love — back after " +
      "this topic. Parked: why now? Later."),
    ["what is love", "why now"]);
  assert.deepEqual(
    api.parkedQuestionsFromFacilitatorText(
      "parked: X — back after this topic"), [],
    "prompt placeholder never parks");
  assert.deepEqual(
    api.parkedQuestionsFromFacilitatorText("no park here"), []);
  /* Group typed answer queues exactly one parked group
     flow question; replaying the same answer id dedupes. */
  const ans = { id: "g-park-1", seat_id: "guest-1",
    audience: "group", relayed: true,
    answerText: "parked: what is love — back after " +
      "this topic" };
  api.processTypedAnswers([ans]);
  api.processTypedAnswers([ans]);
  assert.deepEqual(parked, [{ text: "what is love",
    audience: "group", opts: { parked: true } }]);
  /* Worker facilitator line: same bridge, deduped by line
     id and against the already-parked same text. */
  api.echoWorkerFacilitatorLines([{ client_comment_id: "w1",
    text: "parked: what is love — back after this topic" }]);
  api.echoWorkerFacilitatorLines([{ client_comment_id: "w2",
    text: "parked: what is trust — back after this topic" }]);
  api.echoWorkerFacilitatorLines([{ client_comment_id: "w2",
    text: "parked: what is trust — back after this topic" }]);
  assert.deepEqual(parked.map((p) => p.text),
    ["what is love", "what is trust"]);
  /* Steward-alone words are sealed: never parked, even
     when they contain the prose. */
  s.myPrivateAsks.push({ clientId: "p-park", answer: null });
  api.processTypedAnswers([{ id: "p-park",
    seat_id: "seat-a", audience: "steward_only",
    relayed: false,
    answerText: "parked: secret thing — back later" }]);
  assert.equal(parked.length, 2,
    "steward_only answer never parks");
});

const php = requirePhp();
if (php === null) {
  test("discord backup routing waived (CAP_ALLOW_NO_PHP=1)",
    { skip: "no usable php on this lane" }, () => {});
} else {
  let tree, server;
  test.before(async () => {
    tree = makeDisposableTree(["voice-token.php"]);
    const tenantKey = "discord-backup-tenant-key-0123456789";
    const workerKey = "discord-backup-worker-key-0123456789";
    const sha = (x) => crypto.createHash("sha256")
      .update(x).digest("hex");
    fs.writeFileSync(path.join(tree.canonicalDataDir,
      "voice-tenants.json"), JSON.stringify({ harness: {
        tenant_key_hash: sha(tenantKey),
        livekit_url: "wss://livekit.harness.test",
        livekit_api_key: "harness-api-key",
        livekit_api_secret:
          "harness-livekit-secret-0123456789abcdef",
        max_participants: 12, session_ttl_seconds: 21600,
        capability_ttl_seconds: 900, token_ttl_seconds: 3600
      } }) + "\n", { mode: 0o600 });
    fs.writeFileSync(path.join(tree.canonicalDataDir,
      "voice-worker.json"), JSON.stringify({
        worker_key_hash: sha(workerKey) }) + "\n",
      { mode: 0o600 });
    tree.tenantKey = tenantKey;
    tree.workerKey = workerKey;
    server = await startPhpServer(php, tree);
  });
  test.after(async () => {
    if (server) await server.stop();
    if (tree) tree.cleanup();
  });
  const post = (json) => request(server.base,
    "/hosted/api/voice-token.php", { json });

  test("server: transport routing claim/update/switch", async () => {
    const reg = await post({ action: "host_register",
      tenant_key: tree.tenantKey, room: "ROOM1",
      host_seat: "seat-a", skin: "quest" });
    assert.equal(reg.json.ok, true, reg.text);
    const host = { session_id: reg.json.session_id,
      host_secret: reg.json.host_secret };
    const seats = [{ id: "seat-a", name: "Host",
      consentGranted: true, veiled: false }];

    /* Invalid transport refused, never silently rerouted. */
    const bad = await post({ action: "assign_facilitator",
      ...host, scope: "whole", skin: "quest", seats,
      transport: "carrier-pigeon" });
    assert.equal(bad.status, 400);
    assert.equal(bad.json.code, "bad_transport");

    /* Discord assignment: livekit poll claims nothing. */
    const asg = await post({ action: "assign_facilitator",
      ...host, scope: "whole", skin: "quest", seats,
      transport: "discord" });
    assert.equal(asg.json.ok, true, asg.text);
    assert.equal(asg.json.transport, "discord");
    const lkPoll = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "lk-1",
      since: 0 });
    assert.equal(lkPoll.json.worker_kind, "livekit");
    assert.deepEqual(lkPoll.json.assignments, []);
    const dcPoll = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "dc-1",
      worker_kind: "discord", since: 0 });
    assert.equal(dcPoll.json.assignments.length, 1);
    assert.equal(dcPoll.json.assignments[0].transport,
      "discord");
    assert.equal(dcPoll.json.assignments[0].assignment_id,
      asg.json.assignment_id);

    /* Updates only own: livekit worker sees none of dc-1's. */
    const upd = await post({ action: "assignment_update",
      ...host, scope: "whole", skin: "quest", seats,
      transport: "discord" });
    assert.equal(upd.json.updated, 1);
    const lkPoll2 = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "lk-1",
      since: 0 });
    assert.deepEqual(lkPoll2.json.updates, []);
    const dcPoll2 = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "dc-1",
      worker_kind: "discord", since: 0 });
    assert.equal(dcPoll2.json.updates.length, 1);
    assert.equal(dcPoll2.json.updates[0].transport, "discord");

    /* Switch back via assignment_update: updated=0, old worker
       gets the cancellation, re-enqueue lands on livekit. */
    const sw = await post({ action: "assignment_update",
      ...host, scope: "whole", skin: "quest", seats,
      transport: "livekit" });
    assert.equal(sw.json.updated, 0);
    assert.equal(sw.json.transport_switched, true);
    const dcPoll3 = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "dc-1",
      worker_kind: "discord", since: 0 });
    assert.equal(dcPoll3.json.updates.length, 1);
    assert.equal(dcPoll3.json.updates[0].cancelled, true);
    const re = await post({ action: "assign_facilitator",
      ...host, scope: "whole", skin: "quest", seats,
      transport: "livekit" });
    assert.equal(re.json.transport, "livekit");
    const lkPoll3 = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "lk-1",
      since: 0 });
    assert.equal(lkPoll3.json.assignments.length, 1);
    assert.equal(lkPoll3.json.assignments[0].transport,
      "livekit");

    /* Default transport (field absent) stays livekit. */
    const def = await post({ action: "assign_facilitator",
      ...host, scope: "whole", skin: "quest", seats });
    assert.equal(def.json.transport, "livekit");
    assert.equal(def.json.existing, true);

    /* Vanilla law still gates Discord; private refused. */
    const adult = await post({ action: "assign_facilitator",
      ...host, scope: "group-g1", skin: "sexcapades", seats,
      transport: "discord" });
    assert.equal(adult.json.code, "vanilla_law_refused");
    const priv = await post({ action: "assign_facilitator",
      ...host, scope: "private-seat-a", skin: "quest", seats,
      transport: "discord" });
    assert.equal(priv.json.code, "discord_private_refused");
    const badKind = await post({ action: "assignment_poll",
      worker_key: tree.workerKey, worker_id: "x-1",
      worker_kind: "smoke-signal", since: 0 });
    assert.equal(badKind.status, 400);
    assert.equal(badKind.json.code, "bad_transport");
  });
}

test("host BYOK relay wakes, times out, and reports stale", () => {
  const livekit = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h15-sentinel-livekit.js"), "utf8");
  const runtime = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h13-sentinel-voice-runtime.js"), "utf8");
  const render = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h19-sentinel-voice-render.js"), "utf8");
  assert.match(livekit, /new Worker\(URL\.createObjectURL/,
    "worker timer beats background-tab throttling");
  assert.match(livekit, /BroadcastChannel\("sx-byok-relay"\)/);
  assert.match(livekit, /"pageshow", byokRelayNow/);
  assert.match(runtime, /AbortSignal\.timeout\(timeoutMs \|\| 8000\)/,
    "hung voice POST cannot wedge single-flight relay");
  assert.match(render, /data-room-byok-relay-stale/);
  assert.match(render, /Host browser /);
});

test("app: BYOK partial cutter streams first sentence at sentence end", async () => {
  // Live 23:43: llm_first_ms 1549, first_unit_ms 3392 (whole
  // generation) — complete sentence at delta end waited for
  // trailing whitespace / next sentence; flush timer was
  // unreachable after the extraction loop's return.
  const parts = [];
  const cutter = livekitMod.createByokPartialCutter(
    (p) => parts.push(p), { flushMs: 30 });
  cutter.push("Here is the short answer first.");
  assert.deepEqual(parts, [], "held only for the pause check");
  await new Promise((r) => setTimeout(r, 90));
  assert.deepEqual(parts, ["Here is the short answer first."],
    "opening sentence streams before generation completes");
  cutter.push("And the detail follows. More after that");
  assert.deepEqual(parts, ["Here is the short answer first.",
    "And the detail follows."],
    "sentence with trailing space emits immediately");
  cutter.dispose();
});

test("app: BYOK heartbeat + generation cap starts at generation", () => {
  // Live 2026-12-23 14:39: heard, reply timed out before
  // finishing. Ack preceded key migration/broker status;
  // the 11s cap ran during that preamble and its abort
  // was swallowed. Heartbeats prove activity to the
  // watchdog; cap arms only when generation starts.
  const fs = require("node:fs");
  const path = require("node:path");
  const livekit = fs.readFileSync(path.join(__dirname, "..",
    "app/js/modules/10h15-sentinel-livekit.js"), "utf8");
  assert.match(livekit, /heartbeat: true, text: ""/);
  assert.match(livekit, /armGenTimer\(\);\s+return gen\(\);/);
  assert.match(livekit, /genTimedOut = true;/);
  assert.match(livekit,
    /if \(!genTimedOut && byokAbort !== ctl\)/);
});

test("app: BYOK idle poll uses read-only typed_answers_fetch and first chunk cuts early", () => {
  const livekit = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h15-sentinel-livekit.js"), "utf8");
  const voicePhp = fs.readFileSync(path.join(__dirname,
    "../site-tree/public_html/hosted/api/voice-token.php"), "utf8");
  assert.match(livekit, /function fetchByokTypedAnswers\(/);
  assert.match(livekit, /action:\s*"typed_answers_fetch"/);
  assert.match(voicePhp, /joined_at IS NULL OR joined_at < :now - 10/);

  const parts = [];
  const cutter = livekitMod.createByokPartialCutter(
    (p) => parts.push(p), { flushMs: 25 });
  cutter.push("That is a really interesting tension, because people often disagree");
  assert.equal(parts.length, 1, "first long unpunctuated clause cuts early");
  assert.equal(parts[0], "That is a really interesting tension,");
  cutter.dispose();
});

test("app: QR2155 single-QR Discord prompt wired across sentinel modules", () => {
  const voiceRender = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h19-sentinel-voice-render.js"), "utf8");
  const joinMod = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h40-sentinel-join.js"), "utf8");
  const linkMod = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h53-sentinel-followup-pause-llm.js"), "utf8");
  assert.match(voiceRender, /function discordQrPromptHtml\(/);
  assert.match(joinMod, /function rememberDiscordQrPrompt\(/);
  assert.match(linkMod, /&voice=discord/);
});
