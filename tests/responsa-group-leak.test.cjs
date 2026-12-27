// Responsa group leak wiring (YoBiche 2026-12-20 validation verdicts
// section 3): Confidant/Companion briefs must never reach a
// multi-profile Setter prompt or a cast >= 2 Scribe prompt, and the
// private mode chips must be disabled in those group contexts.
// Solo Setter/Scribe keeps the private brief; non-private modes in a
// group stay facilitator-only. The hook functions are extracted from
// the shipped modules and run against the real skin-catalog core, so
// this fails if a call site drops its group flag again.
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const vm = require("node:vm");

const setterSrc = (fs.readFileSync("app/js/modules/06d1a-export-dialog-opener.js", "utf8") + fs.readFileSync("app/js/modules/06d1b-export-pasteback-viewer-crop.js", "utf8"));
const scribeSrc = (fs.readFileSync("app/js/modules/05-compat-a-scribe-dialog.js", "utf8") + fs.readFileSync("app/js/modules/05-compat-b-export-share.js", "utf8"));

// No brief entry may go out without a group decision.
assert.ok(!setterSrc.includes('SX_RESPONSA_APPEND_BRIEF(text, "setter", {})'),
  "Setter brief entry carries a group flag, never {}");
assert.ok(!scribeSrc.includes('SX_RESPONSA_APPEND_BRIEF(text, "scribe", {})'),
  "Scribe brief entry carries a group flag, never {}");
assert.ok(!setterSrc.includes('SX_RESPONSA_RENDER_MODE_CHIP(chip, "setter", {})'),
  "Setter chip rendered with group state, never {}");
assert.ok(!scribeSrc.includes('SX_RESPONSA_RENDER_MODE_CHIP(chip, "scribe", {})'),
  "Scribe chip rendered with group state, never {}");
// Chips refresh when the group context is entered, not only at copy.
assert.ok(setterSrc.includes("window.__sxResponsaRefreshSetterChip && " +
  "window.__sxResponsaRefreshSetterChip(), sxOpenModalDialog"),
  "Setter chip refreshed on dialog open with the participant cast");
assert.ok(scribeSrc.includes(
  'if (typeof window.__sxResponsaRefreshScribeChip === "function") ' +
  "window.__sxResponsaRefreshScribeChip();"),
  "Scribe chip refreshed when the cast is set on open");
// Host facilitator surface is occupancy-aware (Jason, 2026-12-27):
// solo room keeps the private brief, a second admitted person
// strips it — never hardcoded group+shared again.
const sentinelSrc = roomSource();
assert.ok(sentinelSrc.includes('SX_RESPONSA_APPEND_BRIEF(text, "stager",') &&
  sentinelSrc.includes("{ group: !soloRoom, shared: !soloRoom, solo: soloRoom }"),
  "Stager/host brief is occupancy-aware solo vs group");
assert.ok(!sentinelSrc.includes(
  'SX_RESPONSA_APPEND_BRIEF(text, "stager",\n                    { group: true, shared: true })'),
  "Stager brief no longer hardcoded group+shared");

function extract(src, startMarker, endMarker, label) {
  const start = src.indexOf(startMarker);
  assert.ok(start >= 0, label + " start marker present");
  const end = src.indexOf(endMarker, start);
  assert.ok(end > start, label + " end marker present");
  return src.slice(start, end);
}

const ratings = {
  "responsa:confidant:xra0001": -90,
  "responsa:companion:xra0068": 75,
  "responsa:research:xra0001": 80
};
const otherRatings = { "responsa:research:xra0001": 60 };

function mkEl() {
  const el = { children: [], classList: { add() {} },
    setAttribute(k, v) { this[k] = v; },
    addEventListener(ev, fn) { this.__click = fn; },
    appendChild(ch) { this.children.push(ch); } };
  Object.defineProperty(el, "innerHTML", {
    get() { return ""; },
    set() { el.children = []; }
  });
  return el;
}

function hookCtx() {
  const store = {};
  const chips = { setter: mkEl(), scribe: mkEl() };
  const state = { setterIds: ["me"], participants: "me" };
  const c = {
    location: { hostname: "quest.capades.io", search: "" },
    URLSearchParams, console,
    SexcapadesRuntime: { Storage: { local: {
      get: (k) => (k in store ? store[k] : null),
      set: (k, v) => { store[k] = String(v); },
      remove: (k) => { delete store[k]; } } } },
    document: {
      createElement: mkEl, head: null, readyState: "complete",
      querySelector: (sel) => sel.includes('"setter"') ? chips.setter
        : sel.includes('"scribe"') ? chips.scribe : null
    },
    e: { byId: () => ({ dataset: { participants: state.participants } }) },
    vt: { me: ratings, other: otherRatings },
    wt: { me: "Me", other: "Other" },
    setterParticipantIds: () => state.setterIds.slice(),
    scribeCastIds: ["me"], scribeLeadId: "me",
    currentScribePrompt: () => "SCRIBE PROMPT"
  };
  c.window = c;
  c.FlexcapadesStore = {
    getActiveProfileId: () => "me",
    getProfile: () => ratings,
    getProfileName: () => "Me"
  };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), c);
  c.window.SX.SX_ACTIVE_SKIN = "questcapades";
  // Shipped Setter hook block (defines __sxResponsaSetterPrompt).
  const setterBlock = extract(setterSrc,
    "(function () {\n            // Responsa group leak fix",
    "\n        })(), e.byId(\"copyNegotiation\")", "setter hook");
  vm.runInContext(setterBlock + "\n        })();", c);
  // Shipped Scribe hook functions + chip refresh IIFE.
  const scribeBlock = extract(scribeSrc,
    "        function responsaScribeCastIds()",
    "        // Filename slug", "scribe hook");
  vm.runInContext(scribeBlock +
    "\n        window.__responsaScribePromptForTest = responsaScribePrompt;", c);
  return { c, chips, state, SX: c.window.SX };
}

function chipButton(chip, mode) {
  return chip.children.find((ch) => ch["data-responsa-mode"] === mode);
}
function assertPrivateChips(chip, disabled, label) {
  for (const mode of ["confidant", "companion"]) {
    const b = chipButton(chip, mode);
    assert.ok(b, label + " chip offers " + mode);
    assert.equal(Boolean(b.disabled), disabled,
      label + " " + mode + " chip disabled=" + disabled);
  }
}

const { c, chips, state, SX } = hookCtx();

// Setter, multi-profile: private briefs withheld, chips disabled.
for (const mode of ["confidant", "companion"]) {
  SX.SX_RESPONSA_SET_MODE_CHOICE("setter", mode, { skin: "questcapades" });
  state.setterIds = ["me", "other"]; state.participants = "me,other";
  const out = c.window.__sxResponsaSetterPrompt("SETTER PROMPT");
  assert.ok(!out.includes("HOW TO RESPOND TO THIS PERSON"),
    "multi-profile Setter withholds " + mode + " brief");
  assertPrivateChips(chips.setter, true, "group Setter");
  // Setter, solo: private brief preserved, chips enabled.
  state.setterIds = ["me"]; state.participants = "me";
  const solo = c.window.__sxResponsaSetterPrompt("SETTER PROMPT");
  assert.ok(solo.includes("HOW TO RESPOND TO THIS PERSON"),
    "solo Setter keeps " + mode + " brief");
  assertPrivateChips(chips.setter, false, "solo Setter");
}
// Setter, multi-profile, non-private mode: facilitator-only brief kept.
SX.SX_RESPONSA_SET_MODE_CHOICE("setter", "research", { skin: "questcapades" });
state.setterIds = ["me", "other"]; state.participants = "me,other";
const setterGroup = c.window.__sxResponsaSetterPrompt("SETTER PROMPT");
assert.match(setterGroup, /Research mode/);
assert.match(setterGroup, /Sage-only/,
  "group Setter research brief labelled Sage-only");

// Scribe, cast >= 2: private briefs withheld, chips disabled.
for (const mode of ["confidant", "companion"]) {
  SX.SX_RESPONSA_SET_MODE_CHOICE("scribe", mode, { skin: "questcapades" });
  c.scribeCastIds = ["me", "other"]; c.scribeLeadId = "me";
  const out = c.window.__responsaScribePromptForTest();
  assert.ok(!out.includes("HOW TO RESPOND TO THIS PERSON"),
    "cast>=2 Scribe withholds " + mode + " brief");
  assertPrivateChips(chips.scribe, true, "group Scribe");
  // Scribe, solo: private brief preserved, chips enabled.
  c.scribeCastIds = ["me"]; c.scribeLeadId = "me";
  const solo = c.window.__responsaScribePromptForTest();
  assert.ok(solo.includes("HOW TO RESPOND TO THIS PERSON"),
    "solo Scribe keeps " + mode + " brief");
  assertPrivateChips(chips.scribe, false, "solo Scribe");
}
// Scribe, cast >= 2, non-private mode: facilitator-only brief kept.
SX.SX_RESPONSA_SET_MODE_CHOICE("scribe", "research", { skin: "questcapades" });
c.scribeCastIds = ["me", "other"]; c.scribeLeadId = "me";
const scribeGroup = c.window.__responsaScribePromptForTest();
assert.match(scribeGroup, /Research mode/);
assert.match(scribeGroup, /Sage-only/,
  "group Scribe research brief labelled Sage-only");

console.log("PASS: Responsa group leak wiring (multi-profile Setter and " +
  "cast>=2 Scribe withhold Confidant/Companion briefs, private chips " +
  "disabled in group, solo private brief and group Sage-only " +
  "non-private brief preserved)");
