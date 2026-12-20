// Responsacapades host integration (accepted proposal 2026-12-20, pilot-gated).
// Fictional cases only; no live pilot until privacy verification passes.
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

const skin = JSON.parse(fs.readFileSync("app/data/skins/responsacapades.json", "utf8"));
const topics = skin.categories.flatMap((c) => c.topics);
assert.equal(skin.skin, "responsacapades");
assert.equal(skin.meter, "welcome");
assert.equal(topics.length, 65);
assert.equal(topics.reduce((n, t) => n + t.poles.length, 0), 130);
assert.equal(new Set(topics.map((t) => t.id)).size, 65);
const reasons = topics.flatMap((t) => Object.values(t.research).flatMap((p) => p.reasonList || []));
assert.equal(reasons.length, 295);
assert.ok(reasons.every((r) => r.basis === "design hypothesis"), "reasons stay labelled design hypotheses");

// Five contexts, separate routes, every routed topic exists.
assert.deepEqual(Object.keys(skin.contexts).sort(),
  ["counseling", "creative", "everyday", "instruction", "research"]);
const ids = new Set(topics.map((t) => t.id));
for (const [ctx, list] of Object.entries(skin.contexts)) {
  assert.ok(list.length >= 30, ctx);
  assert.ok(list.every((id) => ids.has(id)), ctx);
}

// Pilot gate encoded in the skin itself.
assert.equal(skin.pilotGate.livePilot, false);
assert.equal(skin.pilotGate.fictionalCasesDefault, true);
assert.equal(skin.pilotGate.safetyCannotBeRatedOff, true);
assert.equal(skin.pilotGate.stopOverrides, true);
assert.match(skin.pilotGate.consent, /never standing permission/);

// Catalog: subdomain resolves, picker menu hides the pilot-gated skin.
const ctx = { window: {}, location: { hostname: "responsa.capades.io", search: "" }, document: undefined, URLSearchParams, console };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), ctx);
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("responsa.capades.io"), "responsacapades");
assert.equal(ctx.window.SX.SX_SKINS.responsacapades.pilotGated, true);
const menu = { innerHTML: "" };
ctx.window.SX.SX_RENDER_SKIN_MENU(menu, "flexcapades");
assert.ok(!menu.innerHTML.includes("Responsacapades"), "pilot-gated skin stays out of the picker");

// Context-namespaced rating keys: same topic, different context, no collision.
const key = ctx.window.SX.SX_RESPONSA_RATING_KEY;
assert.notEqual(key("counseling", "xra0001"), key("research", "xra0001"));
assert.equal(key("bogus", "xra0001"), null);

// Brief: one context only, blanks excluded, current instruction overrides,
// stop overrides everything.
const brief = ctx.window.SX.SX_RESPONSA_BRIEF;
const ratings = { "responsa:counseling:xra0001": 40, "responsa:counseling:xra0002": "",
  "responsa:research:xra0001": -70 };
assert.deepEqual(brief(ratings, "counseling", null).choices, [{ topic: "xra0001", value: 40 }]);
assert.equal(brief(ratings, "research", "be brief").override, "be brief");
assert.deepEqual(brief(ratings, "counseling", "stop"), { stopped: true, context: "counseling", choices: [] });

console.log("PASS: Responsacapades gated integration (65/130/295, contexts separate, stop/override, picker-hidden)");
