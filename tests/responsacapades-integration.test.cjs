// Responsacapades host integration (accepted 2026-12-20; normal public
// skin per Jason 13:06 CST — no pilot gate/hiding). Sensible basics kept:
// consent semantics, stop/current-instruction overrides, contexts separate
// in storage, safety handling present-not-referral, safety cannot be rated off, honest copy.
// Sharing follows ordinary profile/Veiled rules, same as other skins.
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
  ["confidant", "creative", "everyday", "instruction", "research"]);
const ids = new Set(topics.map((t) => t.id));
for (const [ctx, list] of Object.entries(skin.contexts)) {
  assert.ok(list.length >= 30, ctx);
  assert.ok(list.every((id) => ids.has(id)), ctx);
}

// Privacy basics encoded in the skin itself; no pilot gate.
assert.equal(skin.pilotGate, undefined, "no pilot gate (Jason 2026-12-20)");
assert.equal(skin.privacy.safetyCannotBeRatedOff, true);
assert.equal(skin.privacy.stopOverrides, true);
assert.equal(skin.privacy.currentInstructionOverridesStored, true);
assert.equal(skin.privacy.crisisOwner, undefined, "no crisis-owner/referral language (Jason 2026-12-20)");
assert.match(skin.privacy.safetyHandling, /stays present/);
assert.match(skin.privacy.safetyHandling, /no hotline\/number peppering/);
assert.match(skin.privacy.consent, /never standing permission/);
assert.match(skin.privacy.sharing, /excluded from shared artifacts/);
assert.match(skin.privacy.sharing, /no confidentiality promise/);
assert.match(skin.about, /No rating grants consent or waives safety/);
assert.match(skin.about, /stop overrides everything/);
assert.match(skin.about, /Confidant names the role, not a privilege/);
assert.ok(!/counseling|therapist|clinician/i.test(JSON.stringify(skin)),
  "no clinical label anywhere in the skin (Jason 2026-12-20 13:19)");

// Catalog: normal public skin — subdomain and ?skin= boot, picker lists it.
function catalogCtx(search, hostname) {
  const c = { window: {}, location: { hostname: hostname || "flex.capades.io", search: search || "" },
    document: undefined, URLSearchParams, console };
  c.window = c; vm.createContext(c);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), c);
  return c;
}
const ctx = catalogCtx("?context=counseling", "responsa.capades.io");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("responsa.capades.io"), "responsacapades");
assert.equal(catalogCtx("?skin=responsacapades").window.SX.SX_SKIN_FROM_URL(), "responsacapades");
assert.equal(ctx.window.SX.SX_SKINS.responsacapades.pilotGated, undefined);
const menu = { innerHTML: "" };
ctx.window.SX.SX_RENDER_SKIN_MENU(menu, "flexcapades");
assert.ok(menu.innerHTML.includes("Responsacapades"), "picker-visible like every other skin");

// Context-namespaced rating keys: same topic, different context, no collision.
const key = ctx.window.SX.SX_RESPONSA_RATING_KEY;
assert.notEqual(key("confidant", "xra0001"), key("research", "xra0001"));
assert.equal(key("counseling", "xra0001"), "responsa:confidant:xra0001", "alias key canonicalizes");
assert.equal(key("bogus", "xra0001"), null);

// Brief: one context only, blanks excluded, current instruction overrides,
// stop overrides everything.
const brief = ctx.window.SX.SX_RESPONSA_BRIEF;
const ratings = { "responsa:counseling:xra0001": 40, "responsa:counseling:xra0002": "",
  "responsa:research:xra0001": -70 };
assert.deepEqual(brief(ratings, "confidant", null).choices, [{ topic: "xra0001", value: 40 }],
  "pre-rename stored keys migrate on read");
assert.deepEqual(brief({ ...ratings, "responsa:confidant:xra0001": 55 }, "counseling", null).choices,
  [{ topic: "xra0001", value: 55 }], "canonical key wins over legacy alias key");
assert.equal(brief(ratings, "research", "be brief").override, "be brief");
assert.deepEqual(brief(ratings, "counseling", "stop"), { stopped: true, context: "confidant", choices: [] });
assert.deepEqual(brief(ratings, "confidant", " STOP ").choices, []);

// Context state: blank until chosen; writes without a context refused;
// same topic in two contexts stored separately, never overwriting.
const SX = ctx.window.SX;
assert.equal(SX.SX_RESPONSA_GET_CONTEXT(), "confidant", "pre-rename ?context=counseling aliases to confidant");
SX.SX_ACTIVE_SKIN = "responsacapades";
assert.equal(SX.SX_RESPONSA_STORAGE_KEY("xra0001"), "responsa:confidant:xra0001");
SX.SX_RESPONSA_SET_CONTEXT("research");
assert.equal(SX.SX_RESPONSA_STORAGE_KEY("xra0001"), "responsa:research:xra0001");
SX.SX_RESPONSA_SET_CONTEXT("bogus");
assert.equal(SX.SX_RESPONSA_GET_CONTEXT(), null, "invalid context returns to blank");
assert.equal(SX.SX_RESPONSA_STORAGE_KEY("xra0001"), null, "no context = write refused, blank stays blank");
SX.SX_ACTIVE_SKIN = "questcapades";
assert.equal(SX.SX_RESPONSA_STORAGE_KEY("xra0001"), "xra0001", "other skins keep bare keys");

// Shared-artifact protection: strip removes responsa answers from a
// share record; clear-context deletes one context only.
const record = { skin: "responsacapades",
  ratings: { "responsa:confidant:xra0001": 40, xra0002: -10, t0001: 5 },
  notes: { "responsa:research:xra0003": ["private"], t0001: ["keep"] } };
assert.equal(SX.SX_STRIP_RESPONSA(record), 3);
assert.deepEqual(record.ratings, { t0001: 5 });
const bag = { "responsa:counseling:xra0001": 1, "responsa:confidant:xra0002": 3,
  "responsa:research:xra0001": 2 };
assert.equal(SX.SX_RESPONSA_CLEAR_CONTEXT(bag, "confidant"), 2, "clear removes legacy + canonical keys");
assert.deepEqual(bag, { "responsa:research:xra0001": 2 });

console.log("PASS: Responsacapades normal-skin integration (65/130/295, contexts separate, stop/override, picker-visible)");
