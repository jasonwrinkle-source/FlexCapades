"use strict";
/* Phase 3 seam 7 (2026-12-22): LiveKit voice lane extracted to
   10h15-sentinel-livekit.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const livekitMod = require("../app/js/modules/10h15-sentinel-livekit.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const ui = { session: null };
const stub = () => null;
const api = livekitMod.create({
  agendaClockFromVoice: stub, agentCapMeta: stub, agentCapStale: stub,
  breakoutActive: () => false, directPeer: stub,
  dispatchPrivateAnswerAsHost: stub, echoFacilitatorWords: stub,
  el: stub, focusTopic: stub, loadLivekitClient: stub,
  normalizeVoiceDescriptor: (v) => v || null, noteProviderDegrade: stub,
  ownBreakoutGroup: stub, rememberVoiceHostKey: stub,
  rememberedVoiceHostKey: () => "", renderLive: stub,
  restoreMcpBinding: stub, sendWhisper: stub, setVoiceButtonError: stub,
  status: stub, sxTimers: stub, syncSkinOf: () => "quest",
  topicLabel: (id) => id, ui, voiceHostSessionLost: stub,
  voicePlanFor: () => [], voicePost: stub,
  voiceRoomName: (c, s) => "capades-" + c + "-" + s,
  voiceScopeFor: () => "whole",
  normalizeShareConsent: stub, pairwiseKey: stub, publicId: stub,
  speakText: () => false, stripForSpeech: (t) => t, sxLocalStore: stub
});

test("phase3 seam7: speech chunks, bridge state, consent gates", () => {
  assert.deepEqual(api.speechChunks("One. Two!"), ["One. Two!"]);
  assert.deepEqual(api.speechChunks(""), []);
  const b = api.facilitatorBridgeState();
  assert.equal(b.on, false);
  assert.equal(api.facilitatorBridgeState(), b);
  assert.equal(api.voiceConsentVanillaOk(null), true);
  assert.equal(api.voiceEligible(null, "x", "whole"), false);
});

test("phase3 seam7: room re-exports; bundle order; body moved", () => {
  for (const name of ["queueTypedAsk", "cueRoomStart", "speechChunks",
                      "queueFacilitatorSpeech"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h15-sentinel-livekit.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h15-sentinel-livekit\.js/g) || []).length, 2);
  const roomSrc = fs.readFileSync(
    "app/js/modules/10h-sentinel-room.js", "utf8");
  assert.ok(!/function enableVoice\(/.test(roomSrc));
  assert.ok(!/function joinVoice\(/.test(roomSrc));
});
