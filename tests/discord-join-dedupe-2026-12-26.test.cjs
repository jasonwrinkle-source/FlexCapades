"use strict";
/* Jason 2026-12-26 14:11 screenshot: host Session showed two
   Join Discord buttons and duplicated voice status lines
   (controls block + main/audience surface + consent line).
   One button, one status for the host; guests keep theirs. */
const test = require("node:test");
const assert = require("node:assert/strict");
const voiceRenderMod = require(
  "../app/js/modules/10h19-sentinel-voice-render.js");

function makeRender(ui) {
  return voiceRenderMod.create({
    ui,
    esc: (t) => String(t == null ? "" : t),
    voiceScopeFor: () => "whole",
    voiceConsentVanillaOk: () => true,
    voiceButtonErrorHtml: () => "",
    rememberedVoiceHostKey: () => "",
    voiceRememberEnabled: () => false,
    sxLocalStore: () => ({ get: () => null, set: () => {} }),
    stewardModelChoice: () => "",
    parseStewardByok: () => null,
    rememberedStewardByok: () => null,
    STEWARD_MODELS: null,
    normalizeVoiceDescriptor: (v) => v || null,
    isBreakoutFacilitator: () => false,
    facilitatorBridgeHtml: () => "",
    voiceConsentSeatVeiled: () => false,
    PRIVATE_MIX_MODES: []
  });
}

test("host Session: one Join Discord button, one status", () => {
  const ui = {
    _voiceTransport: "discord",
    _discordInvite: { url: "https://discord.gg/example",
      channel: "nsfw-voice" },
    _discordState: { state: "joined", hearing: true,
      channel: "nsfw-voice", at: Date.now() }
  };
  const render = makeRender(ui);
  const host = { role: "host", me: "h1", code: "ROOM1",
    info: { voiceScope: "discord" },
    voice: { sessionId: "s1" } };
  const controls = render.voiceHtml(host, "controls");
  const main = render.voiceHtml(host, "main");
  const all = controls + main;
  assert.equal((all.match(/data-room-discord-join-btn/g) || [])
    .length, 1, "exactly one Join Discord button");
  assert.equal((all.match(/bot in nsfw-voice/g) || []).length,
    1, "Discord state line once");
  assert.doesNotMatch(all, /Discord voice selected/);
  assert.match(all, /Veiled anonymous/);
  assert.equal(main, "", "host main surface repeats nothing");
});

test("guest keeps one Join Discord button on main", () => {
  const ui = { _voiceTransport: "local" };
  const render = makeRender(ui);
  const guest = { role: "guest", me: "g1", code: "ROOM1",
    info: { voiceScope: "discord",
      discordInvite: { url: "https://discord.gg/example",
        channel: "nsfw-voice" } },
    voice: { sessionId: "s1" } };
  const main = render.voiceHtml(guest, "main");
  assert.equal((main.match(/data-room-discord-join-btn/g) || [])
    .length, 1);
});
