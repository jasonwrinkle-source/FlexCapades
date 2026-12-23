// Responsacapades host integration (accepted 2026-12-20; normal public
// skin per Jason 13:06 CST — no pilot gate/hiding). Sensible basics kept:
// consent semantics, stop/current-instruction overrides, contexts separate
// in storage, safety handling present-not-referral, safety cannot be rated off, honest copy.
// Sharing follows ordinary profile/Veiled rules, same as other skins.
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const vm = require("node:vm");

const skin = JSON.parse(fs.readFileSync("app/data/skins/responsacapades.json", "utf8"));
const topics = skin.categories.flatMap((c) => c.topics);
assert.equal(skin.skin, "responsacapades");
assert.equal(skin.meter, "welcome");
assert.equal(topics.length, 71);
assert.equal(topics.reduce((n, t) => n + t.poles.length, 0), 142);
assert.equal(new Set(topics.map((t) => t.id)).size, 71);
const reasons = topics.flatMap((t) => Object.values(t.research).flatMap((p) => p.reasonList || []));
assert.equal(reasons.length, 331);
assert.ok(reasons.every((r) => r.basis === "design hypothesis"), "reasons stay labelled design hypotheses");

// Six contexts, separate routes, every routed topic exists.
assert.deepEqual(Object.keys(skin.contexts).sort(),
  ["companion", "confidant", "creative", "everyday", "instruction", "research"]);
// Companion/Counselor upgrade (Jason 2026-12-20 14:31 CST): six new
// topics in Confidant (51) and Companion (Confidant+Everyday union
// plus the six = 56); vanilla wording, human-connection guard intact.
const newIds = ["xra0066", "xra0067", "xra0068", "xra0069", "xra0070", "xra0071"];
assert.equal(skin.contexts.confidant.length, 51);
assert.equal(skin.contexts.companion.length, 56);
for (const id of newIds) {
  assert.ok(skin.contexts.confidant.includes(id), id + " in confidant");
  assert.ok(skin.contexts.companion.includes(id), id + " in companion");
}
for (const id of skin.contexts.everyday) {
  assert.ok(skin.contexts.companion.includes(id), id + " everyday union in companion");
}
assert.match(skin.about, /Choose confidant, companion,/);
assert.match(skin.about, /Confidant and Companion name roles, not privileges or promises/);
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
assert.match(skin.about, /not privileges or promises — no confidentiality promise/);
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
  ratings: { "responsa:confidant:xra0001": 40, "responsa:companion:xra0068": 80, xra0002: -10, t0001: 5 },
  notes: { "responsa:research:xra0003": ["private"], t0001: ["keep"] } };
assert.equal(SX.SX_STRIP_RESPONSA(record), 4, "companion answers stripped from shared artifacts too");
assert.deepEqual(record.ratings, { t0001: 5 });
const bag = { "responsa:counseling:xra0001": 1, "responsa:confidant:xra0002": 3,
  "responsa:research:xra0001": 2 };
assert.equal(SX.SX_RESPONSA_CLEAR_CONTEXT(bag, "confidant"), 2, "clear removes legacy + canonical keys");
assert.deepEqual(bag, { "responsa:research:xra0001": 2 });


// Mode-aware background brief (Jason, 2026-12-20 13:41 CST): modes
// never blended; chip beside Copy prompt in Stager/Setter/Scribe.
function modeCtx() {
  const store = {};
  const c = { window: {}, location: { hostname: "quest.capades.io", search: "" },
    document: undefined, URLSearchParams, console,
    SexcapadesRuntime: { Storage: { local: {
      get: (k) => (k in store ? store[k] : null),
      set: (k, v) => { store[k] = String(v); },
      remove: (k) => { delete store[k]; } } } } };
  c.window = c; vm.createContext(c);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), c);
  return c.window.SX;
}
const M = modeCtx();
// Suggestion mapping: research discussion, Scribe creative, solo everyday.
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "setter", skin: "poliscapades" }), "research");
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "setter", skin: "sexcapades" }), "creative");
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "scribe", skin: "questcapades" }), "creative");
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "stager", skin: "questcapades" }), "everyday");
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "stager", skin: "questcapades", group: true }), "research");
assert.equal(M.SX_RESPONSA_SUGGEST_MODE({ surface: "stager", skin: "responsacapades" }), "none",
  "blank context on Responsa itself suggests no brief, never guessed");
// Persisted choice per skin+surface wins over suggestion; None sticks.
assert.equal(M.SX_RESPONSA_GET_MODE_CHOICE("scribe", { skin: "questcapades" }), "creative");
M.SX_RESPONSA_SET_MODE_CHOICE("scribe", "none", { skin: "questcapades" });
assert.equal(M.SX_RESPONSA_GET_MODE_CHOICE("scribe", { skin: "questcapades" }), "none");
assert.equal(M.SX_RESPONSA_GET_MODE_CHOICE("scribe", { skin: "poliscapades" }), "creative",
  "choice is per skin, not global");
M.SX_RESPONSA_SET_MODE_CHOICE("stager", "confidant", { skin: "questcapades" });
assert.equal(M.SX_RESPONSA_GET_MODE_CHOICE("stager", { skin: "questcapades", group: true }), "confidant",
  "stored choice kept; exclusion happens at brief build, not by rewriting choice");

const modeRatings = {
  "responsa:research:xra0001": { advocacy: { line: 80 }, receptivity: { line: -40 } },
  "responsa:research:xra0002": -50,
  "responsa:confidant:xra0001": -90,
  "responsa:everyday:xra0003": 0
};
const researchBrief = M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "research", { personName: "Jason" });
assert.match(researchBrief, /HOW TO RESPOND TO THIS PERSON \(Jason\) — Research mode/);
assert.match(researchBrief, /First move: "Offer a starting point" is strongly welcome/);
assert.match(researchBrief, /Time budget: "Time plan" is welcome/);
assert.match(researchBrief, /current instruction overrides/);
assert.match(researchBrief, /never standing permission or consent/);
assert.ok(!researchBrief.includes("I choose\" is"), "confidant answer never blends into research brief");
// None / blank / unrated / zero-only = no brief.
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "none", {}), "");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, null, {}), "");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT({}, "research", {}), "");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "everyday", {}), "", "zero is midpoint, not a choice");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "instruction", {}), "", "unrated mode stays blank");
// Confidant exclusion: group/shared refused, solo allowed.
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "confidant", { group: true }), "");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "confidant", { shared: true }), "");
assert.match(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "confidant", {}), /Confidant mode/);
assert.match(M.SX_RESPONSA_BRIEF_TEXT(modeRatings, "research", { group: true }),
  /Facilitator-only/, "group brief labelled facilitator-only");
// Companion exclusion mirrors Confidant; new topics brief by label.
const companionRatings = { "responsa:companion:xra0068": 75,
  "responsa:companion:xra0071": -60, "responsa:confidant:xra0066": 50 };
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(companionRatings, "companion", { group: true }), "");
assert.equal(M.SX_RESPONSA_BRIEF_TEXT(companionRatings, "companion", { shared: true }), "");
const companionBrief = M.SX_RESPONSA_BRIEF_TEXT(companionRatings, "companion", {});
assert.match(companionBrief, /Companion mode/);
assert.match(companionBrief, /Affection level: "Friendly only" is strongly welcome/);
assert.match(companionBrief, /Attachment guardrails: "Point me outward" is welcome/);
assert.match(M.SX_RESPONSA_BRIEF_TEXT(companionRatings, "confidant", {}),
  /Continuity: "Start fresh" is welcome/, "confidant upgraded with continuity topic");
// Append: separate headed section, framing-chip text unchanged, idempotent.
const campfire = "Write this as an exploratory campfire conversation: curious and unhurried, nobody has to win, and interesting threads are worth following.";
const composed = "PROMPT\n" + campfire;
const appended = M.SX_RESPONSA_APPEND_BRIEF(composed, "scribe",
  { skin: "poliscapades", ratings: modeRatings, mode: "research" });
assert.ok(appended.startsWith(composed + "\n\nHOW TO RESPOND"), "brief is its own section after framing");
assert.equal(appended.split(campfire).length - 1, 1, "framing chip text unchanged, not duplicated");
assert.equal(M.SX_RESPONSA_APPEND_BRIEF(appended, "scribe",
  { skin: "poliscapades", ratings: modeRatings, mode: "research" }), appended,
  "re-append replaces, never stacks");
assert.equal(M.SX_RESPONSA_APPEND_BRIEF(composed, "scribe",
  { skin: "questcapades", ratings: modeRatings }), composed,
  "stored None on that skin+surface leaves prompt untouched");
// Surfaces wired: chip containers + append points present in sources.
const views = fs.readFileSync("app/html/03-views.html", "utf8");
assert.ok(views.includes('data-responsa-mode-chip="setter"'));
assert.ok(views.includes('data-responsa-mode-chip="scribe"'));
assert.ok((fs.readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + fs.readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"))
  .includes('data-responsa-mode-chip="stager"'));
assert.ok(roomSource()
  .includes('SX_RESPONSA_APPEND_BRIEF(text, "stager"'));


// Roster brief: shared ground + named tensions, never averaged;
// confidant/Veiled excluded; facilitator-only.
const cast = [
  { name: "Ana", ratings: { "responsa:research:xra0001": 70,
      "responsa:research:xra0008": -60, "responsa:confidant:xra0002": 90 } },
  { name: "Ben", ratings: { "responsa:research:xra0001": 40,
      "responsa:research:xra0008": 55, "responsa:research:xra0002": 80 } }
];
const roster = M.SX_RESPONSA_ROSTER_BRIEF_TEXT(cast, "research", {});
assert.match(roster, /HOW THIS GROUP RESPONDS — Research mode/);
assert.match(roster, /Shared ground — First move: "Offer a starting point" is welcome across Ana, Ben/);
assert.match(roster, /Facilitation tension — Quiet: Ana welcome "Room to pause"; Ben welcome "Keep momentum"\. Name it; do not average it away\./);
assert.match(roster, /Facilitator-only/);
assert.ok(!roster.includes("Time budget"), "single-person topic is not roster ground; confidant excluded");
assert.equal(M.SX_RESPONSA_ROSTER_BRIEF_TEXT(cast, "confidant", {}), "",
  "confidant never roster");
assert.equal(M.SX_RESPONSA_ROSTER_BRIEF_TEXT(cast, "companion", {}), "",
  "companion never roster");
assert.equal(M.SX_RESPONSA_ROSTER_BRIEF_TEXT(cast, "none", {}), "");
assert.equal(M.SX_RESPONSA_ROSTER_BRIEF_TEXT([cast[0]], "research", {}), "",
  "one person is a per-person brief, not roster");
const veiledRoster = M.SX_RESPONSA_ROSTER_BRIEF_TEXT(cast, "research",
  { veilCheck: (idx, topic) => !(idx === 0 && topic === "xra0008") });
assert.ok(!veiledRoster.includes("Facilitation tension"),
  "Veiled topic excluded from roster derivation");

// Visible context picker + per-profile persistence (Jason 14:31 CST).
function pickerCtx(sharedStore) {
  const store = sharedStore || {};
  const c = { window: {}, location: { hostname: "responsa.capades.io", search: "" },
    URLSearchParams, console,
    SexcapadesRuntime: { Storage: { local: {
      get: (k) => (k in store ? store[k] : null),
      set: (k, v) => { store[k] = String(v); },
      remove: (k) => { delete store[k]; } } } } };
  c.window = c;
  c.FlexcapadesStore = { getActiveProfileId: () => c.__pid || null };
  const mkEl = () => ({ children: [], classList: { add() {} },
    setAttribute(k, v) { this[k] = v; }, addEventListener(ev, fn) { this.__click = fn; },
    appendChild(ch) { this.children.push(ch); } });
  c.document = { createElement: mkEl, head: null, readyState: "complete",
    querySelector: () => null };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), c);
  return { SX: c.window.SX, mkEl, store, setPid: (p) => { c.__pid = p; } };
}
const P = pickerCtx();
P.setPid("jason");
assert.equal(P.SX.SX_RESPONSA_GET_CONTEXT(), null, "blank until chosen");
const mount = P.mkEl();
P.SX.SX_RESPONSA_RENDER_CONTEXT_PICKER(mount, {});
const labels = mount.children.map((ch) => ch.textContent);
assert.ok(labels.includes("Rating context:"));
for (const name of ["Confidant", "Companion", "Research", "Instruction", "Creative", "Everyday"]) {
  assert.ok(labels.includes(name), "picker offers " + name);
}
assert.ok(labels.some((t) => /Choose a context to rate/.test(t || "")),
  "blank state prompts a choice");
const companionBtn = mount.children.find((ch) => ch["data-responsa-context"] === "companion");
companionBtn.__click({ preventDefault() {} });
assert.equal(P.SX.SX_RESPONSA_GET_CONTEXT(), "companion", "picker sets context");
P.SX.SX_ACTIVE_SKIN = "responsacapades";
assert.equal(P.SX.SX_RESPONSA_STORAGE_KEY("xra0068"), "responsa:companion:xra0068");
P.setPid("other");
assert.equal(P.SX.SX_RESPONSA_GET_CONTEXT(), "companion",
  "in-memory choice holds this session");
// Fresh load: persisted choice returns for that profile only.
const P2 = pickerCtx(P.store);
P2.setPid("jason");
assert.equal(P2.SX.SX_RESPONSA_GET_CONTEXT(), "companion",
  "persisted choice returns on fresh load for that profile");
const P3 = pickerCtx(P.store);
P3.setPid("someone-else");
assert.equal(P3.SX.SX_RESPONSA_GET_CONTEXT(), null,
  "another profile starts blank, choice does not leak");
assert.ok(fs.readFileSync("app/html/01-map.html", "utf8")
  .includes("data-responsa-context-picker"), "picker mount above the map");

console.log("PASS: Responsacapades normal-skin integration (71/142/331, six contexts separate, companion/confidant private, visible picker, stop/override, mode-aware brief)");

// Archetype sample payloads (Jason 2026-12-20 15:33 CST): all eight
// archetypes rated across all 71 topics incl. the six Companion/
// Confidant topics; sign-deep (real aversions, not emphasis-only);
// contexts coherent; no context label or private answer leaks into a
// sample payload. Ratings are authored positions; reasons stay
// design hypotheses (asserted above), never holder-voice research.
const archetypes = Object.values(skin.samples);
assert.equal(archetypes.length, 8, "eight archetypes");
assert.ok(archetypes.every((s) => s.kind === "archetype"),
  "kind archetype, not sample (Archetypes menu, like Flex/Meta/Nous/Tech/Trip 8-archetype skins)");
const topicById = new Map(topics.map((t) => [t.id, t]));
for (const sample of archetypes) {
  const ratings = sample.payload.ratings;
  assert.equal(sample.count, 71, sample.name + " count");
  assert.deepEqual(Object.keys(ratings).sort(), [...ids].sort(),
    sample.name + " rated on every topic");
  for (const id of newIds) assert.ok(ratings[id], sample.name + " " + id);
  let negatives = 0, poleValues = 0;
  for (const [id, rating] of Object.entries(ratings)) {
    const poleKeys = topicById.get(id).poles.map((p) => p.key);
    for (const arm of ["advocacy", "receptivity"]) {
      assert.deepEqual(Object.keys(rating[arm]).sort(),
        [...poleKeys, "intensity"].sort(), sample.name + " " + id + " " + arm);
      for (const key of poleKeys) {
        const v = rating[arm][key];
        assert.ok(Number.isInteger(v) && v >= -100 && v <= 100,
          sample.name + " " + id + " " + arm + " " + key);
        if (arm === "advocacy") { poleValues++; if (v < 0) negatives++; }
      }
      assert.ok(poleKeys.some((k) => rating[arm][k] === rating[arm].intensity),
        sample.name + " " + id + " intensity is a pole value");
    }
  }
  assert.ok(negatives / poleValues >= 0.4,
    sample.name + " sign-deep: " + negatives + "/" + poleValues + " advocacy aversions");
  // Confidant/Companion coherence: every routed topic rated, and the
  // payload itself carries no context-namespaced (private) keys.
  for (const ctx of ["confidant", "companion"]) {
    assert.ok(skin.contexts[ctx].every((id) => ratings[id]),
      sample.name + " covers " + ctx);
  }
  assert.ok(!Object.keys(ratings).some((k) => k.startsWith("responsa:")),
    sample.name + " payload has no private context keys");
  assert.equal(sample.payload.skin, "responsacapades");
  assert.match(sample.emblem, /^images\/emblems\/responsa-the-[a-z-]+\.svg$/);
}
// Archetypes genuinely differ (not one profile reskinned): every pair
// disagrees in sign on at least ten topics' advocacy.
for (let i = 0; i < archetypes.length; i++) {
  for (let j = i + 1; j < archetypes.length; j++) {
    let differ = 0;
    for (const t of topics) {
      const a = archetypes[i].payload.ratings[t.id].advocacy[t.poles[0].key];
      const b = archetypes[j].payload.ratings[t.id].advocacy[t.poles[0].key];
      if (Math.sign(a) !== Math.sign(b)) differ++;
    }
    assert.ok(differ >= 10,
      archetypes[i].name + " vs " + archetypes[j].name + " differ on " + differ);
  }
}
console.log("PASS: Responsacapades archetypes (8 x 71 topics, sign-deep, confidant/companion covered, no private keys)");
