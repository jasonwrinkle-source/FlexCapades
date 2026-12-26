"use strict";
/* Phase 3 UI render seams (2026-12-22): Voice (10h19),
   Members (10h20), Sharing/nudge (10h21), Floor (10h22)
   panels extracted from 10h-sentinel-room.js. Voice setup
   full width (Jason, 2026-12-22). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const esc = (t) => String(t == null ? "" : t);

const voice = require("../app/js/modules/10h19-sentinel-voice-render.js")
  .create({
    ui: { _voiceTransport: "livekit" }, esc, voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => ({ get: () => null }),
    stewardModelChoice: () => "default",
    parseStewardByok: () => null,
    rememberedStewardByok: () => null,
    STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "<bridge>",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: []
  });

test("voice seam: setup full width, LiveKit header, Enable", () => {
  const html = voice.voiceSetupHtml(false);
  assert.match(html, /data-room-voice-setup/);
  assert.match(html, /display:block;width:100%/);
  assert.match(html, /LiveKit connection/);
  assert.match(html, /Enable LiveKit voice/);
  assert.match(html, />Discord<\/button>/);
  assert.match(html, /LiveKit voice/);
  assert.doesNotMatch(html, /backup/i);
  assert.match(html, /Remember host voice key/);
  assert.match(html, /data-room-voice-key-label[^>]*>.*?<span>Host voice key<\/span>/s);
  assert.match(html, /data-room-voice-key[^>]*style="flex:0 1 18rem;width:18rem;max-width:100%;min-width:12rem/);
  assert.match(html, /placeholder="Paste host voice key"/);
  const controls = voice.voiceHtml({ role: "host" }, "controls");
  // Session: live status only, NO duplicate scope selector
  // (Jason 2026-12-26 12:39); Stager host control is the
  // one switch. Setup/voices/BYOK stay in Stager.
  assert.match(controls, /data-room-voice-session-toggle/);
  assert.match(controls, /Using (Discord|LiveKit) voice/);
  assert.doesNotMatch(controls, /data-room-voice-transport/);
  assert.doesNotMatch(controls, /data-room-voice-service-selector/);
  assert.match(html, /data-room-voice-transport="local"/);
  assert.match(html, /data-room-voice-transport="discord"/);
  assert.match(html, /data-room-voice-transport="livekit"/);
  assert.doesNotMatch(controls, /data-room-voice-setup[ >]/);
  assert.doesNotMatch(controls, /data-room-discord-voice=/);
  assert.doesNotMatch(controls, /Shared Steward brain/);
  assert.match(controls, /Stager/);
});

test("voice seam: LiveKit setup draft/open/eye survive re-render", () => {
  const ui = { _voiceTransport: "livekit", _lkSetupDraft: { open: true,
      url: "wss://x.livekit.cloud", key: "APIKEY",
      secret: "s3cr3t", hostKey: "hostkey" },
    _voiceReveal: { secret: true } };
  const v = require("../app/js/modules/10h19-sentinel-voice-render.js")
    .create({ ui, esc, voiceScopeFor: () => "whole",
      voiceConsentVanillaOk: () => true,
      voiceButtonErrorHtml: () => "",
      rememberedVoiceHostKey: () => "",
      voiceRememberEnabled: () => false,
      sxLocalStore: () => ({ get: () => null }),
      stewardModelChoice: () => "default",
      parseStewardByok: () => null,
      rememberedStewardByok: () => null, STEWARD_MODELS: null,
      normalizeVoiceDescriptor: (x) => x || null,
      isBreakoutFacilitator: () => false,
      facilitatorBridgeHtml: () => "",
      voiceConsentSeatVeiled: () => false, PRIVATE_MIX_MODES: [] });
  const html = v.voiceSetupHtml(false);
  assert.match(html, /data-room-voice-lk-setup open/);
  assert.match(html, /value="wss:\/\/x\.livekit\.cloud"/);
  assert.match(html, /value="APIKEY"/);
  assert.match(html, /type="text" data-room-voice-lk-secret[^>]*value="s3cr3t"/);
  assert.match(html, /value="hostkey"/);
  assert.match(html, /data-room-voice-reveal="host"/);
  assert.match(html, /data-room-voice-reveal="secret"/);
  assert.match(html, /aria-label="Hide LiveKit API secret"/);
  assert.match(html, /aria-label="Show host voice key"/);
  assert.match(html,
    /data-room-voice-reveal="host"[^>]*><svg[^>]*style="pointer-events:none"/,
    "eyeball SVG is click-through so reveal dispatch matches the button");
});

test("voice seam: CSS spans both drawer columns", () => {
  const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  assert.match(css,
    /\[data-room-voice-controls-block\]\{grid-column:1\/-1/);
});

const members = require(
  "../app/js/modules/10h20-sentinel-members-render.js").create({
    esc, isCohost: () => false,
    orderedMemberIds: (s) => Object.keys(s.members),
    memberLabel: (s, id) => id, memberConsoleOnly: () => false,
    admissionGate: () => ({ guest: false }),
    packMember: (m) => m, ratingSurface: () => "",
    ratingSummary: () => "",
    normalizeShareConsent: () => ({ audience: "group" }),
    shareConsentLabel: () => "Whole group",
    shareAllowsTopic: () => true
  });

test("members seam: whisper targets exclude self/veiled", () => {
  const s = { role: "host", me: "a", members: {
    a: { admitted: true }, b: { admitted: true },
    c: { admitted: true, veil: true },
    d: { admitted: false } } };
  assert.deepEqual(members.whisperTargets(s), ["b"]);
  assert.equal(members.rosterInviteButton(
    { role: "guest", members: {} }, "b", {}), "");
});

const sharing = require(
  "../app/js/modules/10h21-sentinel-sharing-render.js").create({
    ui: {}, esc, displayedTopicId: () => "t1",
    isConsoleOnly: () => false, isCohost: () => false,
    nudgeTallyHtml: () => "<tally>",
    normalizeShareConsent: () => ({ audience: "group",
      cohostOptIn: false, detailFields: [] }),
    roomShareCeiling: () => "group",
    shareConsentLabel: () => "Whole group",
    PROFILE_DETAIL_FIELDS: ["about"],
    validateVisual: () => null
  });

test("sharing seam: rating sharing + suggest button", () => {
  const s = { role: "host", admitted: true };
  assert.match(sharing.sharingHtml(s), /Rating sharing/);
  assert.match(sharing.sharingHtml(s), /Whole group/);
  assert.match(sharing.topicFinderHtml(s),
    /I want to talk about this/);
  assert.equal(sharing.visualPanelHtml(s), "");
});

const floor = require(
  "../app/js/modules/10h22-sentinel-floor-render.js").create({
    ui: {}, esc, voiceChannelScope: () => null,
    captionsOn: () => false,
    voiceHtml: () => "<join-voice>"
  });

test("floor seam: hold-to-talk + join voice, no captions", () => {
  const html = floor.floorHtml({ role: "host", me: "a" });
  assert.match(html, /Hold to talk/);
  assert.match(html, /<join-voice>/);
  // Captions beside Use LiveKit voice only
  // (Jason, 2026-12-23 00:25).
  assert.doesNotMatch(html, /Captions/);
});

test("panel seams: bundle order x2; bodies moved; lazy deps", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  for (const f of ["10h19-sentinel-voice-render.js",
      "10h20-sentinel-members-render.js",
      "10h21-sentinel-sharing-render.js",
      "10h22-sentinel-floor-render.js"]) {
    assert.equal((build.match(new RegExp(
      f.replace(/\./g, "\\."), "g")) || []).length, 2, f);
    assert.ok(build.indexOf(f) <
      build.indexOf("10h-sentinel-room.js"), f);
  }
  const room = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  for (const fn of ["voiceSetupHtml", "voiceHtml", "membersHtml",
      "whisperTargets", "sharingHtml", "nudgeHtml", "floorHtml",
      "speakerBarHtml", "stewardModelHtml"])
    assert.ok(!new RegExp("function " + fn + "\\(").test(room), fn);
  /* Init-captured deps resolve lazily, never undefined. */
  assert.match(room,
    /voiceHostSessionLost: function \(s, v\)/);
  assert.match(room, /whisperTargets: function \(s\)/);
  assert.match(room, /whisperListHtml: function \(s\)/);
});

test("worker: rate cap is pace guard, not facilitation limit", () => {
  const src = fs.readFileSync(
    "steward-livekit/src/session.js", "utf8");
  assert.match(src, /maxTurnsPerMinute: 30/);
  assert.match(src, /reason === "rate_cap"/);
  assert.match(src, /Give me a moment/);
});

test("audience controls: header removed, one row", () => {
  const room = fs.readFileSync(
    "app/js/modules/10h23-sentinel-live-panels.js", "utf8");
  assert.ok(!room.includes(">Audience room controls</strong>"));
  assert.equal((room.match(/data-room-audience-row/g) || [])
    .length, 2);
});

test("worker: limit claim carries reason + counted usage", () => {
  const src = fs.readFileSync(
    "steward-livekit/src/worker.js", "utf8");
  assert.match(src, /3198\/5000/);
  assert.match(src, /liveParticipantMinutes\(\)/);
  assert.match(src, /maxParticipantMinutes/);
});

test("bring agent renamed Copy prompt, no heading", () => {
  const src = fs.readFileSync(
    "app/js/modules/10h18-sentinel-respond-render.js", "utf8");
  assert.match(src, /Copy invite for my personal agent \(optional\)<\/button>/);
  assert.doesNotMatch(src, /Paste it to your own AI agent/);
  assert.match(src, /participant — not facilitator or co-host/);
  assert.ok(!src.includes(">Copy agent prompt</button>"));
  assert.ok(!src.includes(">Bring my agent</strong>"));
});

test("announce once durable: announced flag, deduped silent", async () => {
  const { FacilitatorSession } = require(
    "../steward-livekit/src/session.js");
  let spoken = 0;
  const s = new FacilitatorSession({ room: "TEST1",
    scope: "whole", skin: "vanilla", announced: true,
    mcp: { call: async () => ({}) },
    stt: async () => "", llm: async () => "x",
    tts: async () => { spoken++; return Buffer.alloc(0); },
    speak: async () => {} });
  const a = await s.announceSpoken();
  assert.equal(a.announced, true);
  assert.equal(a.speechText, null);
  assert.equal(spoken, 0);
  const php = fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-token.php", "utf8");
  assert.match(php, /announced_at = COALESCE\(announced_at/);
  assert.match(php, /'announced' => !empty\(\$row\['announced_at'\]\)/);
});
