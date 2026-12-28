"use strict";
/* Converged private voice (Jason 2026-12-21): one scope
   private-<seat>, direct private_start (no host relay), help
   client UI + latched-duck mixing. Supersedes the parallel
   private-ai-voice / private-help-voice branches. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const php = fs.readFileSync(path.join(root,
  "site-tree/public_html/hosted/api/voice-token.php"), "utf8");
const { roomSource } = require("./helpers/family-source.cjs");
const client = roomSource();

// One naming everywhere; the help- scope is gone.
for (const src of [php, client]) {
  assert(!src.includes('"help-'), "help- scope must be gone");
  assert(!src.includes("help_request"), "host relay must be gone");
}
assert.match(php, /private_start/);
assert.match(php, /'private' => isPrivateScope/);
assert.match(client, /action: "private_start"/);
assert.match(client, /action: "private_stop"/);
assert.match(client, /capability_next/);
assert.match(client, /data-room-voice-help/);
// Server-derived gate: private_start carries no veiled/skin claim;
// host-authenticated actions carry room skin + seat Veil instead.
assert(!/private_start"[\s\S]{0,160}veiled:/.test(client),
  "private_start must not claim veiled");
assert(!/private_start"[\s\S]{0,160}skin:/.test(client),
  "private_start must not claim skin");
assert.match(php, /privateGateSkinOrFail/);
assert.match(php, /voice_seat_state/);
assert.match(client, /voiceConsentSeatVeiled\(s, seat\.id\)/);
assert.match(client, /The room cannot hear|room cannot hear/);
assert.match(client, /ten " \+\s*"minutes|ten minutes/);

// Mixing pins: latched duck, isolate, follow, priority, catch-up.
for (const pin of ["createPrivateMixer", "PRIVATE_MIX_MODES",
  "data-room-voice-mix-mode", "data-room-voice-mix-resume",
  "sxPrivateVoiceMixMode", "host_priority", "enter_private",
  "leave_private", "Back with the room", "privateMixPriority",
  "ActiveSpeakersChanged"])
  assert(client.includes(pin), "missing pin " + pin);
assert(!client.includes("setRoomAudioDucked"),
  "old duck helper must be gone");
const lkSrc = fs.readFileSync(path.join(root,
  "app/js/modules/10h15-sentinel-livekit.js"), "utf8");
const m = lkSrc.match(/var PRIVATE_MIX_MODES[\s\S]*?\r?\n    function applyPrivateMix/);
assert(m, "mixer block found");
const factory = new Function(m[0].replace(/\r?\n    function applyPrivateMix$/, "") +
  "; return createPrivateMixer;")();
const mix = factory("duck");
let g = mix.dispatch("enter_private");
assert.strictEqual(g.host, 0.15); assert.strictEqual(g.ai, 1);
g = mix.dispatch("ai_speaking"); assert.strictEqual(g.host, 0.15);
g = mix.dispatch("ai_silent");
assert.strictEqual(g.host, 0.15, "latched, no pumping");
g = mix.dispatch({ setMode: "isolate" }); assert.strictEqual(g.host, 0);
g = mix.dispatch({ setMode: "follow" }); assert.strictEqual(g.host, 1);
g = mix.dispatch("host_speaking"); assert.strictEqual(g.ai, 0.2);
g = mix.dispatch("host_priority");
assert.strictEqual(g.host, 1); assert.strictEqual(g.aiPaused, true);
g = mix.dispatch("host_priority_clear");
assert.strictEqual(g.aiPaused, false);
g = mix.dispatch({ setMode: "bogus" });
assert.strictEqual(g.mode, "follow");
g = mix.dispatch("leave_private");
assert.strictEqual(g.catchup, true); assert.strictEqual(g.host, 1);
assert(!client.includes("localStorage.getItem(\"sxPrivateVoiceMixMode\")"),
  "mix mode via sxLocalStore");
assert(client.includes('sxLocalStore().get("sxPrivateVoiceMixMode")'));
assert(!/catch \(_\) \{\}/.test(client), "no empty catches");
assert(client.includes("sxTimers().setTimeout(resolve, 200)"),
  "private start poll via sxTimers");
assert(/bindAgendaToRoom[\s\S]{0,3000}relayVoiceConsent\(s\);/.test(client),
  "agenda skin change relays voice gate state");
// Private-word voice: full duplex pair scope, seat-derived server-side.
assert(php.includes("pairwise_start") && php.includes("isPairScope"));
assert(php.includes("Pairwise voice is started by its two seats only"));
assert(client.includes("startPairVoice") && client.includes("data-room-send-message-voice"));
assert(client.includes("data-room-voice-accept"), "invite accept in whisper list");
assert(client.includes("full duplex, no hold-to-talk"));
assert(client.includes("data-room-private-catchup-offer"), "catch-up offered at private voice end");
assert(client.includes('vto === "__steward__") togglePrivateHelp()'),
  "Steward voice uses duck-latched private mixer");
console.log("private-voice-client PASS");
