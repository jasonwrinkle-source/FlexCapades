// Outbound facilitator speech diagnostics (2026-12-21 intermittent
// playback): queued/synthesizing/synthesized/published/played must
// be distinguishable, and a suspended AudioContext must not wedge
// the queue silent.
const fs = require("fs");
const assert = require("assert");
const src = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
for (const state of ["queued", "synthesizing", "synthesized",
    "published", "played", "local-only", "failed", "stalled"])
  assert(src.includes('"' + state + '"'), "diag state " + state);
assert(src.includes("facilitatorDiag"), "diag helper present");
assert(src.includes("history:"), "diag history recorded");
// AudioContext created/resumed synchronously in the tap gesture,
// before the async join can expire transient activation.
const toggle = src.slice(src.indexOf("function toggleFacilitatorBridge"));
assert(toggle.indexOf("new AC0()") < toggle.indexOf("var join = agentCap"),
  "context created before async join");
assert(src.includes('b.audioCtx.state === "suspended"'),
  "pump resumes suspended context");
// Watchdog bounds a stalled chunk; publication is tracked.
assert(src.includes("watchdog"), "stall watchdog present");
assert(src.includes("b.publication = pub"), "publication tracked");
// Log surface shows the state, not just the words.
assert(src.includes('esc(e.state || "queued")'), "log shows state");
console.log("facilitator-outbound-diag PASS");
