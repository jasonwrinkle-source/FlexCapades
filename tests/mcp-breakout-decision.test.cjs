/* Breakout synthesis + decision protocol pins (Slice E,
   2026-12-21): consent-based carryback themes, convergence /
   divergence / minority report, no subgroup leak, decision
   stages with owner + revisit, dissent preserved, no emotion
   inference. Behavioral checks on the pure client helpers,
   pins on server/tool wiring. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const room = require("../app/js/modules/10h-sentinel-room.js");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = read("site-tree/public_html/mcp-server/mcp.php")
  + read("site-tree/public_html/mcp-server/tool-schema.php")
  + read("site-tree/public_html/mcp-server/tool-registry.php");
const bd = read("site-tree/public_html/mcp-server/breakout-decision.php");
const client = read("app/js/modules/10h-sentinel-room.js")
  + read("app/js/modules/10h11-sentinel-synthesis.js"); // Phase 3 seam 4
const doc = read("docs/collaboration/BREAKOUT-DECISION.md");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}

// Consent gate: no tick, no theme. Stance is self-chosen only.
assert.strictEqual(room.normalizeCarrybackTheme(
  { id: "t1", text: "x", stance: "convergence" }), null,
  "unconsented theme refused");
assert.strictEqual(room.normalizeCarrybackTheme(
  { id: "t1", text: "x", stance: "angry", consented: true }),
  null, "emotion is not a stance");
const theme = room.normalizeCarrybackTheme(
  { id: "t1", text: "We agree on pacing",
    stance: "convergence", consented: true,
    name: "Person9", seat_id: "guest-9",
    groupId: "group-2", subgroup: "Group 2" });
assert.deepStrictEqual(Object.keys(theme).sort(),
  ["at", "id", "stance", "text", "topicId"],
  "identity/subgroup fields stripped by construction");

// Synthesis: sections apart, minority preserved, no attribution.
const synth = room.carrybackSynthesisText([
  theme,
  { id: "t2", text: "Split on timing", stance: "divergence" },
  { id: "t3", text: "One of us dissents on scope",
    stance: "minority" }]);
assert.match(synth, /Convergence:\n- We agree on pacing/);
assert.match(synth, /Divergence:\n- Split on timing/);
assert.match(synth, /Minority report:\n- One of us dissents/);
assert.ok(!synth.includes("Person9") &&
  !synth.includes("group-2") && !synth.includes("Group 2"),
  "synthesis leaks no person or subgroup");
assert.match(room.carrybackSynthesisText([]),
  /rather than inferring/);

// Decision stages: forward only, decided needs owner+revisit.
const open = room.normalizeDecisionState(
  { id: "d1", proposal: "Ship it", stage: "clarifying" });
assert.strictEqual(room.decisionStageAdvance(
  open, "objections").ok, false, "no skipping stages");
assert.strictEqual(room.decisionStageAdvance(
  open, "reactions").ok, true);
assert.strictEqual(room.decisionStageAdvance(
  open, "deferred").ok, true, "defer from any open stage");
const amendments = room.normalizeDecisionState(
  { id: "d1", proposal: "Ship it", stage: "amendments" });
assert.strictEqual(room.decisionStageAdvance(
  amendments, "decided").error,
  "decided-needs-owner-revisit");
const ready = room.normalizeDecisionState(
  { id: "d1", proposal: "Ship it", stage: "amendments",
    owner: "Sam", revisit: "next week",
    dissent: [{ id: "x1", text: "Too fast",
      anonymous: true, name: "Person9" }] });
assert.strictEqual(room.decisionStageAdvance(
  ready, "decided").ok, true);
assert.strictEqual(ready.dissent[0].name, "a participant",
  "anonymous dissent stays anonymous");
const claimed = room.normalizeDecisionState(
  { id: "d1", proposal: "Ship it", stage: "decided" });
assert.strictEqual(claimed.stage, "amendments",
  "decided without owner/revisit falls back");
assert.deepStrictEqual(room.DECISION_STAGES,
  ["clarifying", "reactions", "objections", "amendments",
   "decided", "deferred"]);

// Server: consent required, identity stripped, whole-room only.
pin("server module required + room_status + host action",
  lib.includes("breakout-decision.php") &&
  lib.includes("'breakout_decision' => cap_breakout_decision_state") &&
  lib.includes("host_breakout_decision"));
pin("theme consent + stance whitelist, no identity stored",
  bd.includes("empty($raw['consented'])") &&
  bd.includes("['convergence', 'divergence', 'minority']") &&
  !bd.includes("'seat_id' => $raw") &&
  !bd.includes("'group_id' => $raw") &&
  !bd.includes("'subgroup' => $raw"));
pin("decided needs owner + revisit server-side",
  bd.includes("decided_needs_owner_revisit") &&
  bd.includes("$stage = 'amendments'"));
pin("breakout subgroup refused both doors",
  bd.includes("breakout_decision_forbidden") &&
  mcp.includes("breakout subgroup connection; synthesis"));
pin("stage order enforced server-side",
  bd.includes("stage_out_of_order") &&
  bd.includes("'clarifying', 'reactions', 'objections'"));
pin("guidance: no attribution, no emotion inference",
  bd.includes("never assign a theme to a person") &&
  bd.includes("never infer") &&
  bd.includes("minority report is preserved"));

// Tool: terse, write scope, dispatched, deduped events.
pin("facilitator tool wired",
  mcp.includes("'name' => 'breakout_decision'") &&
  mcp.includes("'breakout_decision' => ['scope' => 'capades.write'") &&
  mcp.includes("tool_breakout_decision") &&
  mcp.includes("propose_decision") &&
  mcp.includes("advance_stage") &&
  bd.includes("decision_update"));

// Client: sealed kinds, host-only apply, consent UI, counts only.
pin("sealed carryback/decision kinds direct-only",
  client.includes('"carryback","decision"') &&
  client.includes('s.post("breakout-decision"') &&
  client.includes('action: "host_breakout_decision"'));
pin("carryback accepted host-only, whole room only",
  client.includes('case "carryback"') &&
  client.includes("applyCarrybackAsHost(msg)"));
pin("consent checkbox + share at reconvene",
  client.includes("data-carryback-consent") &&
  client.includes("data-carryback-share") &&
  client.includes("Themes cross back at reconvene"));
pin("reactions explicit taps, breakdown withheld small room",
  client.includes("data-decision-reaction") &&
  client.includes("breakdown withheld in a small room") &&
  client.includes("_decisionReactionSeats"));
pin("decision UI: stages, owner/revisit, dissent list",
  client.includes("data-decision-advance") &&
  client.includes("data-decision-owner-save") &&
  client.includes("Dissent / minority report"));
pin("doc records design + limits",
  doc.includes("minority report") &&
  doc.includes("YoBiche validation deferred"));

if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("mcp-breakout-decision PASS");
