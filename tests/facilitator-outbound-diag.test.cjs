// Outbound facilitator speech diagnostics (2026-12-21 intermittent
// playback): queued/synthesizing/synthesized/published/played must
// be distinguishable, and a suspended AudioContext must not wedge
// the queue silent. Reworked onto current main 2026-12-21: watchdog
// routes through the timer manager (sxTimers), never a raw timer.
const fs = require("fs");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("assert");
const src = roomSource();
for (const state of ["queued", "synthesizing", "synthesized",
    "playing", "played-local", "published-unconfirmed",
    "local-only", "failed", "stalled"])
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
// Watchdog bounds a stalled chunk via the timer manager foundation,
// not a raw setTimeout (storage-timer gate allowlist stays 14).
assert(src.includes("watchdog = sxTimers().setTimeout"),
  "watchdog routes through timer manager");
assert(!src.includes("watchdog = setTimeout"),
  "no raw watchdog timer");
assert(src.includes("tm.clear(watchdog)"), "watchdog cleared via manager");
// Late synthesis after the watchdog fired must not start playing
// over the next chunk.
assert((src.match(/if \(finished\) return;/g) || []).length >= 2,
  "late-start guarded on finished flag");
// Publication is tracked; the published label is approximate, not a
// per-utterance publish acknowledgement, and says so in detail.
assert(src.includes("b.publication = pub"), "publication tracked");
assert(src.includes("not a "), "published label caveat present");
// Log surface shows the state, not just the words.
assert(src.includes('"state " + (e.state || "queued")'),
  "transcript feed shows facilitator state");

// Worker-spoken lines echo in chat + feed (2026-12-21): relayed
// via host_comment, surfaced as facilitator_lines on host poll,
// deduped by client id, feed-labelled worker facilitator.
assert(src.includes("echoWorkerFacilitatorLines"), "worker echo helper");
assert(src.includes("res.facilitator_lines"), "poll surfaces lines");
assert(src.includes('"worker facilitator"'), "feed source label");
assert(src.includes("_workerFacilitatorLines"), "dedupe store");
const sessionSrc = fs.readFileSync(
  "steward-livekit/src/session.js", "utf8");
assert(sessionSrc.includes("queueFacilitatorLine"),
  "worker relays spoken lines");
assert(sessionSrc.includes('"worker-facilitator"'),
  "relay source labelled");
assert(sessionSrc.includes("instanceId"),
  "unique per-session relay ids");
console.log("facilitator-outbound-diag PASS");

// 2026-12-21 23:18 live: bridge double-claim + played!=heard +
// untimed transcript. Single-flight start, capability_spent
// reissues, monitor unless agent track actually subscribed,
// honest hearing states, timestamped interspersed feed.
assert(src.includes("if (b.starting) {"),
  "bridge start single-flight");
assert(src.includes('code === "capability_spent"'),
  "spent capability reissues");
assert(src.includes("already used"),
  "already-used message treated stale");
assert(src.includes("pub.isSubscribed"),
  "subscription checked on publication, not scope");
assert(src.includes("hearing not confirmed"),
  "published is not claimed heard");
assert(src.includes("played-local"),
  "local hearing confirmed state");
assert(src.includes("toLocaleTimeString"),
  "transcript entries timestamped");
assert(src.includes("e.atMs - y.atMs") ||
  src.includes("x.atMs - y.atMs"),
  "transcript sorted by normalized time");
// 2026-12-21 23:45 cancelled bridge + tab rail off screen:
// bridge identity distinct from worker agent-<scope>, cancelled
// retries once, desktop drawer tabs viewport-bound vh rail.
assert(src.includes('"facilitator-whole"'),
  "bridge seat distinct from worker agent seat");
assert(src.includes("signalFailed"),
  "signal websocket failure retries once");
assert(src.includes("could not reach LiveKit"),
  "signal failure named plainly");
assert(src.includes("ui._lkSetupDraft.open = true"),
  "signal failure opens LiveKit setup recovery");
const php = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8");
assert(php.includes("'facilitator-' . $row['scope']"),
  "bridge token identity facilitator-scope");
const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
for (const top of ["16.66dvh", "33.33dvh", "50dvh", "66.66dvh",
                   "83.33dvh"])
  assert(css.includes("top:" + top), "tab rail in viewport " + top);
assert(!css.includes("calc(46% + 380px)"),
  "transcript tab not below viewport");
assert(css.includes("Mobile tabs right side (Jason, 2026-12-22)"),
  "mobile right-edge tab rail model");
assert(css.includes("height:16.66dvh") &&
  css.includes(".checkin-drawer-handle{top:83.33dvh}"),
  "mobile all tabs in right rail");

// 2026-12-22 live 1849: Start did nothing — a hung join left
// b.starting set forever and every later tap returned it silently.
assert(src.includes("bridge_start_timeout"), "hung bridge start times out");
assert(src.includes("Starting facilitator voice…"), "starting state visible on button");
assert(src.includes("bridge_start_superseded"), "late join after timeout cannot resurrect bridge");
