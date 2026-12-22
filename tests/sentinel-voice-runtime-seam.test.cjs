"use strict";
/* Phase 3 seam 5 (2026-12-22): voice runtime extracted to
   10h13-sentinel-voice-runtime.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const voiceMod = require("../app/js/modules/10h13-sentinel-voice-runtime.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

const ui = { session: null, voiceAgentCaps: {}, voiceAgentCapMeta: {} };
const api = voiceMod.create({
  ui, esc: helpers.esc, status: () => {}, renderLive: () => {},
  normalizeVoiceDescriptor: (v) => v || null
});

test("phase3 seam5: client url, pin, remembered key, cap expiry", () => {
  assert.equal(api.livekitClientUrl("/hosted/app.html"),
    "/hosted/app-assets/vendor/livekit-client.umd.js");
  assert.equal(api.LIVEKIT_CLIENT_PIN.version, "2.26.3");
  const store = { m: {}, getItem(k) { return this.m[k] ?? null; },
    setItem(k, v) { this.m[k] = v; }, removeItem(k) { delete this.m[k]; } };
  assert.equal(api.voiceRememberEnabled(store), true);
  assert.equal(api.rememberVoiceHostKey("k1", store), true);
  assert.equal(api.rememberedVoiceHostKey(store), "k1");
  api.forgetVoiceHostKey(store);
  assert.equal(api.rememberedVoiceHostKey(store), "");
  ui.voiceAgentCaps.whole = "cap";
  ui.voiceAgentCapMeta.whole = { spent: true };
  assert.equal(api.agentCapStale("whole"), true);
  assert.equal(api.agentCapStale("nope"), false);
});

test("phase3 seam5: room re-exports; bundle order", () => {
  for (const name of ["agentCapStale", "voiceRememberEnabled"]) {
    assert.equal(typeof room[name], "function", name);
  }
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h13-sentinel-voice-runtime.js") <
            build.indexOf("10h-sentinel-room.js"));
  assert.equal((build.match(/10h13-sentinel-voice-runtime\.js/g) || []).length, 2);
});
