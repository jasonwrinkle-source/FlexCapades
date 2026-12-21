// Private voice mixing integration pins (Jason 2026-12-21).
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
for (const pin of ["createPrivateMixer", "PRIVATE_MIX_MODES",
  "data-room-voice-mix-mode", "data-room-voice-mix-resume",
  "sxPrivateVoiceMixMode", "host_priority", "enter_private",
  "leave_private", "Back with the room", "privateMixPriority",
  "ActiveSpeakersChanged"])
  assert(src.includes(pin), "missing pin " + pin);
assert(!src.includes("setRoomAudioDucked"), "old duck helper must be gone");

// Extract and exercise the inlined state machine.
const m = src.match(/var PRIVATE_MIX_MODES[\s\S]*?\n    function applyPrivateMix/);
assert(m, "mixer block found");
const factory = new Function(m[0].replace(/\n    function applyPrivateMix$/, "") +
  "; return createPrivateMixer;")();
const mix = factory("duck");
let g = mix.dispatch("enter_private");
assert.strictEqual(g.host, 0.15); assert.strictEqual(g.ai, 1);
g = mix.dispatch("ai_speaking"); assert.strictEqual(g.host, 0.15);
g = mix.dispatch("ai_silent"); assert.strictEqual(g.host, 0.15, "latched, no pumping");
g = mix.dispatch({ setMode: "isolate" }); assert.strictEqual(g.host, 0);
g = mix.dispatch({ setMode: "follow" }); assert.strictEqual(g.host, 1);
g = mix.dispatch("host_speaking"); assert.strictEqual(g.ai, 0.2);
g = mix.dispatch("host_priority");
assert.strictEqual(g.host, 1); assert.strictEqual(g.aiPaused, true);
g = mix.dispatch("host_priority_clear"); assert.strictEqual(g.aiPaused, false);
g = mix.dispatch({ setMode: "bogus" }); assert.strictEqual(g.mode, "follow");
g = mix.dispatch("leave_private");
assert.strictEqual(g.catchup, true); assert.strictEqual(g.host, 1);
console.log("private-voice-mixing PASS");
