"use strict";
/* Jason 2026-12-27: include all 18 potent clusters from the
   preset-doors audit as named doors in Stager. Compact form
   (same night, cards were a wall): one pull-down grouped
   Solo / Group, unavailable doors greyed options naming the
   short reason, hovertip on the select carries the selected
   door's configuration and why it shines. */
const assert = require("node:assert");
const fs = require("node:fs");
const js = fs.readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8");
const css = fs.readFileSync("app/css/components/09-talk-ui.css", "utf8");
const cfg = fs.readFileSync("app/js/modules/10h36-sentinel-config.js", "utf8");
const collect = fs.readFileSync("app/js/modules/10h39-sentinel-collect-agenda.js", "utf8");

const doors = [...js.matchAll(/\{ id: "([a-z-]+)", row: "(solo|group)", name: "([^"]+)"/g)]
  .map((m) => ({ id: m[1], row: m[2], name: m[3] }));
assert.strictEqual(doors.length, 18, "all 18 clusters are doors");
assert.strictEqual(doors.filter((d) => d.row === "solo").length, 10, "10 solo doors");
assert.strictEqual(doors.filter((d) => d.row === "group").length, 8, "8 group doors");
assert.deepStrictEqual(doors.map((d) => d.name), [
  "Story Explore", "Story Fulfill", "Confidant", "Companion", "Research",
  "Instruction", "Private Indaba", "Interview Me", "Map Talk", "Guided Socratic",
  "Group Indaba", "Communion", "Common Ground", "Full Arc", "Explore Each Other",
  "Group Story", "Breakouts", "Negotiation",
], "door names match the audit clusters, in audit order");

// Every door carries a one-line use and a plain explanation:
// what happens, when to use it, and why it shines — never a
// keyword plus a cryptic list of settings (Jason 2026-12-28).
assert.strictEqual((js.match(/line: "/g) || []).length >= 18, true);
assert.strictEqual((js.match(/tip: "/g) || []).length, 18, "18 explanations");
assert.doesNotMatch(js, /tip: "Sets /, "explanations are plain, not settings lists");
assert.strictEqual((js.match(/It shines/g) || []).length, 18, "every door says why it shines");
assert.match(js, /preset-door-detail[\s\S]*selected\.tip/, "explanation is visible, not hover-only");
assert.match(js, /Start with the kind of conversation you want/);
assert.match(js, /data-ui-tooltip="' \+ escHtml\(tip\)/);
assert.match(js, /title="' \+ escHtml\(tip\)/);
assert.match(js, /<optgroup label="' \+ label \+ '">/);
assert.match(js, /group\("solo", "Solo"\) \+ group\("group", "Group"\)/);
assert.match(js, /data-preset-door-select/);
assert.match(js, /Choose a conversation door/);
assert.doesNotMatch(js, /preset-door-grid|class="preset-door[ "]/, "no card wall");

// Door configs only use valid room-config enum values.
const enums = {
  form: ["off", "discussion", "story"],
  story_purpose: ["explore", "fulfill"],
  reply_mode: ["confidant", "companion", "everyday", "research", "instruction", "creative", "none"],
  operation: ["exploration", "cross", "straight", "minus", "full_arc"],
  mode: ["co_explore", "explore_each_other"],
  facilitator_mode: ["guide", "moderate", "participate"],
  setter: ["on", "off"],
  carry: ["both", "plan", "zero"],
};
for (const [key, values] of Object.entries(enums)) {
  for (const m of js.matchAll(new RegExp("[{, ]" + key + ': "([a-z_]+)"', "g"))) {
    assert.ok(values.includes(m[1]), key + "=" + m[1] + " is a valid enum value");
  }
}
// Explore Each Other is the simple flip: mode only, rest preserved.
assert.match(js, /id: "explore-each-other"[\s\S]{0,600}config: \{ mode: "explore_each_other" \}/);

// Greyed options name the short reason in the label; the full
// reason rides the detail line and hovertip when selected.
assert.match(js, /door\.row === "group" && !presetGroupAvailable\(\)/);
assert.match(js, /needs another profile/);
assert.match(js, /sex\.capades\.io only/);
assert.match(js, /solo only/);
assert.match(js, /\(short \? " disabled" : ""\)/);
assert.match(js, /preset-door-detail/);
assert.match(js, /if \(reason\) \{ status\(reason\); return; \}/);
assert.match(js, /confidant.*companion.*!stagerSolo\(\)/s, "private doors grey in a group room");
assert.match(js, /negotiation.*sexcapades/s, "Negotiation is skin-gated");
assert.match(css, /\.preset-door-select option:disabled/);
assert.match(css, /\[data-preset-doors\]\{display:grid;grid-template-columns:auto/);
assert.match(css, /\.preset-door-detail\{grid-column:1\/-1/);
assert.doesNotMatch(css, /preset-door-grid/, "compact pull-down, no card grid");

// One choice sets fragments pre-room and live config in a host room.
assert.match(js, /applyPresetFragments\(config\)/);
assert.match(js, /api\.applyRoomConfig\(config\)/);
assert.match(js, /SX_RESPONSA_SET_MODE_CHOICE\("stager", config\.reply_mode/);
assert.match(js, /sxSetOperationFor\(ids, config\.operation\)/);
// Special doors launch their existing flow, never a duplicate.
for (const fn of ["sxInterviewMeOpen", "sxCartographyChoosePathway",
  "sxCartographyStartPathway", "data-group-breakout-builder", "openNegotiation"]) {
  assert.ok(js.includes(fn), "special door launches " + fn);
}
// Pre-room story purpose / mode flip ride into the room.
assert.match(js, /__sxStoryPurposeChoice = config\.story_purpose/);
assert.match(cfg, /__sxStoryPurposeChoice/);
assert.match(js, /__sxPresetModeChoice = config\.mode/);
assert.match(collect, /__sxPresetModeChoice/);
// Doors render above the reply chip and refresh with occupancy.
assert.ok(js.indexOf("data-preset-doors") < js.indexOf('data-responsa-mode-chip="stager"'),
  "doors above reply chip");
assert.match(js, /refreshResponsaChip\(false\);\s+renderPresetDoors\(\);/);
// Interview Me button retired, door remains (Jason 2026-12-28).
assert.ok(!js.includes("Copy interview prompt") && !js.includes("data-room-interview-me"),
  "no Copy interview prompt button beside the door");
assert.ok(doors.some((d) => d.name === "Interview Me"), "Interview Me door remains");
console.log("preset-doors-2026-12-27: ok (18 doors)");
