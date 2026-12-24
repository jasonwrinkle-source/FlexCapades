/* Engagement pulse pins + pure logic (2026-12-21). */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-setup.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-sync.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-host.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
let mcp = read("site-tree/public_html/mcp-server/mcp.php");
mcp += "\n" + read("site-tree/public_html/mcp-server/mcp-helpers-lib.php");
mcp += "\n" + read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
mcp += "\n" + read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php");
const pulse = read("site-tree/public_html/mcp-server/pulse-signal.php");
const room = require("./helpers/family-source.cjs").roomSource()
  + read("app/js/modules/10h18-sentinel-respond-render.js")
  + read("app/js/modules/10h25-sentinel-pulse-render.js");
const doc = read("docs/collaboration/ENGAGEMENT-PULSE.md");
const pair = read("app/js/modules/05-0-pair-engine.js");
const terms = read("app/js/skin-loader/04-domain-terms-skinning.js");
const taxonomy = read("app/js/modules/02a-taxonomy-models.js");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}

/* Pure logic extracted verbatim from the client module:
   lostThreshold + pulseValue/Aggregate/bands/decision. */
function extract(start, end) {
  const a = room.indexOf(start);
  const b = room.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error("extract " + start);
  return room.slice(a, b);
}
const pureSrc =
  extract("function lostThreshold(admitted)", "function admittedCount") +
  extract("var PULSE_TTL_MS", "function notePulse");
const pure = new Function(pureSrc +
  "; return { lostThreshold, pulseValue, pulseAggregate," +
  " pulseMedianBand, pulseShareBand, pulseCueDecision," +
  " depthValue, depthAggregate, depthCueDecision };")();
const { lostThreshold, pulseValue, pulseAggregate,
  pulseCueDecision, depthValue, depthAggregate,
  depthCueDecision } = pure;

pin("unset is not zero",
  pulseValue(null) === null && pulseValue(undefined) === null
  && pulseValue("x") === null && pulseValue(0) === 0);
pin("values clamp and round",
  pulseValue(150) === 100 && pulseValue(-150) === -100
  && pulseValue(33.6) === 34);
pin("aggregate ignores unset",
  pulseAggregate([null, undefined]) === null
  && pulseAggregate([null, -80, 80]).seats === 2);
pin("median odd and even",
  pulseAggregate([-90, 0, 90]).median === 0
  && pulseAggregate([-80, -40]).median === -60);
pin("share low at -40 boundary",
  pulseAggregate([-40, -39, 0, 50]).shareLow === 0.25);
pin("below seat threshold never cues",
  pulseCueDecision(pulseAggregate([-100]), 4, null) === null
  && lostThreshold(4) === 2);
pin("low median cues at threshold",
  (() => { const d = pulseCueDecision(
    pulseAggregate([-80, -60]), 4, null);
    return d && d.medianBand === "very_low" && d.shareBand === "most"; })());
pin("half low cues even if median above -40",
  (() => { const d = pulseCueDecision(
    pulseAggregate([-90, -90, 10, 20]), 6, null);
    return d && d.shareBand === "half"; })());
pin("healthy aggregate silent",
  pulseCueDecision(pulseAggregate([0, 40, 80]), 6, null) === null);
pin("sharp drop cues, small drop does not",
  pulseCueDecision(pulseAggregate([-20, -10, 0]), 6, 60) !== null
  && pulseCueDecision(pulseAggregate([10, 20, 30]), 6, 60) === null
  && pulseCueDecision(pulseAggregate([-20, -10, 0]), 6, 20) === null);
pin("drop landing positive does not cue",
  pulseCueDecision(pulseAggregate([0, 10, 20]), 6, 80) === null);

pin("Help always visible separate from pulse, no disclosure/heading, controls present",
  room.includes("data-room-help-pulse-panel")
  && room.includes("data-room-help-panel")
  && !room.includes("data-room-help-disclosure")
  && !room.includes("<strong>Help</strong>")
  && room.includes("data-room-pulse-clear")
  && room.includes("data-room-send-message")
  && room.includes("data-room-private-catchup")
  && room.includes("data-room-im-lost"));
pin("two sliders, endpoints, unset copy",
  room.includes('"enjoyment", "Enjoyment"')
  && room.includes('"not enjoying this", "enjoying this"')
  && room.includes('"endurance", pulseEnduranceNoun()')
  && room.includes('"running low", "could keep going"')
  && room.includes("not set")
  && room.includes("missing is not neutral"));
pin("sealed direct kind + latest per seat memory only",
  room.includes('"lost-signal","pulse"')
  && room.includes('s.post("pulse", payload, puTargetId, k)')
  && room.includes("s._pulseSeats[seatId] = {")
  && room.includes("PULSE_TTL_MS = 10 * 60 * 1000"));
pin("cue cooldown client and server",
  room.includes("PULSE_CUE_COOLDOWN_MS = 10 * 60 * 1000")
  && pulse.includes("CAP_PULSE_CUE_COOLDOWN = 600")
  && pulse.includes("cue_cooldown"));
pin("server routed + room_status",
  lib.includes("require_once __DIR__ . '/pulse-signal.php';")
  && lib.includes("host_pulse_signal') return cap_host_pulse_signal")
  && lib.includes("'pulse_signal' => cap_pulse_signal_state($room)"));
pin("server bands only, no seat/name/median stored",
  pulse.includes("'median_band' => $part['median_band']")
  && !pulse.includes("seat_id") && !pulse.includes("'name'")
  && pulse.includes("below_threshold")
  && pulse.includes("cap_lost_threshold($admitted)"));
pin("facilitator cue pacing tact only",
  mcp.includes("Engagement-pulse cue")
  && mcp.includes("Pacing tact only")
  && mcp.includes("never single anyone"));
pin("enjoyment kept, no invented synonym",
  !room.toLowerCase().includes("contentment")
  && !pulse.toLowerCase().includes("contentment")
  && !mcp.toLowerCase().includes("contentment")
  && !doc.toLowerCase().includes("contentment")
  && room.includes('"enjoyment", "Enjoyment"')
  && pulse.includes("['enjoyment', 'endurance', 'heat']"));
pin("gibberwear terms cited, heat surfaced",
  doc.includes("Give / Enjoyment (E)")
  && doc.includes("Heat / Intensity (H)")
  && doc.includes("Receive / Capacity (N)")
  && doc.includes("(enjoyment, heat, endurance)")
  && doc.includes("80,60,-20")
  && doc.includes("surface it")
  && doc.includes("profile-level intensity")
  && doc.includes("skinned"));
pin("no record path",
  !pulse.includes("record_note(")
  && pulse.includes("Never ratings, profile, export, record_note"));

pin("profile heat bridge read-only, skinned noun",
  pair.includes("window.SX.sxOwnProfileHeat = sxOwnProfileHeat")
  && pair.includes("sxHeatDisplayFor(Mt)")
  && pair.includes("T.heatNoun")
  && pair.includes('noun: noun'));
pin("heat readout in panel, third ring",
  room.includes("data-room-profile-heat")
  && room.includes("profileHeatHtml(s)")
  && room.includes("ownProfileHeat(s)"));
pin("heat share opt-in default off, veiled never",
  room.includes("this.shareHeat = false")
  && room.includes("s.shareHeat = !!on && !s.veil")
  && room.includes("(s.shareHeat && !s.veil)")
  && room.includes("data-room-heat-share")
  && room.includes("never leaves this device"));
pin("heat aggregate bands only server + cue",
  pulse.includes("['enjoyment', 'endurance', 'heat']")
  && mcp.includes("['enjoyment', 'endurance', 'heat'] as $pulseKey")
  && room.includes('["enjoyment", "endurance", "heat"]'));
pin("endurance noun skinned: Capacity discussion, Endurance original",
  terms.includes('enduranceNoun: { sex: "Endurance", vanilla: "Capacity" }')
  && taxonomy.includes('enduranceNoun: "Endurance"')
  && (taxonomy.match(/enduranceNoun: "Capacity"/g) || []).length >= 7
  && room.includes("function pulseEnduranceNoun()")
  && room.includes("T.enduranceNoun")
  && room.includes(': "Capacity";')
  && !room.includes('"endurance", "Endurance"'));
pin("capacity distinct from enjoyment, endpoints stamina",
  room.includes('"running low", "could keep going"')
  && room.includes("Enjoyment is ")
  && room.includes("is stamina to keep going")
  && room.includes("enjoy it and still be running low")
  && mcp.includes("$enduranceNoun . ' (stamina)'")
  && mcp.includes("=== 'sexcapades'")
  && mcp.includes("? 'endurance' : 'capacity'")
  && mcp.includes("do not ")
  && doc.includes("low Capacity is not merely negative"));
pin("heat noun in term table, per-skin dictionary forms",
  terms.includes('heatNoun: { sex: "Heat", vanilla: "Engagement" }')
  && terms.includes('forescapades: "Devotion"')
  && terms.includes('tripcapades: "Conviction"')
  && terms.includes('oikoscapades: "Commitment"')
  && terms.includes("terms.heatNoun = SX_HEAT_NOUN_BY_SKIN[skinId]"));
pin("heat doc: session state, group lower, unset limit",
  doc.includes("Profile Heat surfaced")
  && doc.includes("lower** of live members")
  && doc.includes("conflates unset with 0"));
pin("veil retracts heat sharing at once",
  room.includes("if (s.shareHeat) { s.shareHeat = false; sendPulse(); }")
  && room.includes("unveiling never silently resumes sharing"));
pin("clear pulse stops heat sharing",
  /function clearPulse\(\) \{[\s\S]{0,300}s\.shareHeat = false;/.test(room));
pin("depth value 1-5 or unset",
  depthValue(null) === null && depthValue(0) === null
  && depthValue(6) === null && depthValue(3) === 3
  && depthValue("x") === null);
pin("depth too deep cues at threshold, below silent",
  depthCueDecision(depthAggregate([1]), 4) === null
  && (() => { const d = depthCueDecision(
    depthAggregate([1, 2]), 4);
    return d && d.direction === "too_deep"
      && d.medianBand === "low"; })());
pin("depth too shallow cues, middle silent",
  (() => { const d = depthCueDecision(
    depthAggregate([4, 5]), 4);
    return d && d.direction === "too_shallow"
      && d.medianBand === "high"; })()
  && depthCueDecision(depthAggregate([3, 3]), 4) === null
  && depthCueDecision(depthAggregate([2, 3, 4]), 6) === null);
pin("depth half signalling cues despite middle median",
  (() => { const d = depthCueDecision(
    depthAggregate([1, 1, 3, 3]), 6);
    return d && d.direction === "too_deep"; })());
pin("depth control skinned label/levels in panel",
  room.includes("data-room-depth")
  && room.includes("depthControlHtml(s)")
  && room.includes("__SX_SCRIBE.explicitness")
  && room.includes("Dissertation defense")
  && room.includes("going over ")
  && room.includes("too shallow"));
pin("depth server bands only + facilitator adjust cue",
  pulse.includes("'too_deep', 'too_shallow'")
  && pulse.includes("adjust_depth_rigor")
  && mcp.includes("Depth cue: desired level is")
  && mcp.includes("talked over") === false
  && mcp.includes("going over ")
  && doc.includes("Depth signal (Jason, 2026-12-21)")
  && doc.includes("scribeExplicitness"));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("mcp-engagement-pulse: PASS");

