// Accessibility slice A (2026-12-21): captions / plain language /
// text-only parity / reduced motion / keyboard-SR audit.
// Privacy gates under test: captions are verbatim text plus an
// optional speaker label -- no emotion inference fields survive,
// Veiled speakers stay unnamed, prefs are device-local only.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const a11y = require("../app/js/modules/10i-accessibility.js");
const src = readFileSync("app/js/modules/10i-accessibility.js", "utf8");
const css = readFileSync("app/css/components/90-accessibility.css", "utf8");

// --- captions: verbatim, labelled, no inference -------------------
const cap = a11y.normalizeCaption({
  speaker: "Ada", text: "  I lean toward the quiet option. ",
  emotion: "joyful", sentiment: 0.9, tone: "warm", intent: "persuade",
});
assert.equal(cap.text, "I lean toward the quiet option.");
assert.equal(a11y.captionLine(cap), "Ada: I lean toward the quiet option.");
for (const field of a11y.FORBIDDEN_FIELDS) {
  assert.equal(cap[field], undefined, field + " must be stripped");
}
assert.equal(a11y.normalizeCaption({ text: "   " }), null, "empty dropped");
assert.equal(a11y.normalizeCaption(null), null);

// Veiled / unnamed speakers are never unmasked.
for (const name of ["Veiled", "veiled", "", "anonymous", undefined]) {
  const c = a11y.normalizeCaption({ speaker: name, text: "hello" });
  assert.equal(c.speaker, "A participant", String(name));
}
// Non-speech kinds carry no speaker; sound is bracketed verbatim.
assert.equal(a11y.captionLine(a11y.normalizeCaption(
  { kind: "sound", speaker: "Ada", text: "doorbell" })), "[doorbell]");
assert.equal(a11y.captionLine(a11y.normalizeCaption(
  { kind: "narration", text: "The room settles." })), "The room settles.");
assert.equal(a11y.normalizeCaption({ kind: "bogus", text: "x" }).kind,
  "speech", "unknown kind falls back to speech");

// Interim lines are replaced by their final version, buffer is capped.
const bus = a11y.createCaptionBus({ limit: 3 });
bus.push({ id: "u1", speaker: "Ada", text: "I think", final: false });
bus.push({ id: "u1", speaker: "Ada", text: "I think so.", final: true });
assert.equal(bus.lines().length, 1);
assert.equal(bus.text(), "Ada: I think so.");
for (let i = 0; i < 5; i++) bus.push({ text: "line " + i });
assert.equal(bus.lines().length, 3, "ring buffer caps history");
let heard = 0;
const off = bus.onChange(() => { heard++; });
bus.push({ text: "again" });
off();
bus.push({ text: "unheard" });
assert.equal(heard, 1, "unsubscribe works");

// --- plain language -------------------------------------------------
assert.equal(a11y.plainText("Your advocacy and receptivity"),
  "Your what you want and what you are open to");
assert.equal(a11y.plainText("A ghost rating is not a rating"),
  "A suggested rating is not a rating", "longest term wins");
assert.equal(a11y.plainText("Veiled stays private"),
  "Kept private stays private", "leading capital kept");
assert.ok(a11y.explain("indaba").includes("not a debate"));
assert.equal(a11y.explain("nonexistent-term"), null);
for (const term of Object.keys(a11y.GLOSSARY)) {
  assert.ok(a11y.GLOSSARY[term].plain.length > 0, term + " has plain words");
  assert.ok(a11y.GLOSSARY[term].means.length > 20, term + " is explained");
}

// data-plain swap round-trips exactly.
function fakeEl(text, attrs) {
  return {
    textContent: text,
    getAttribute: (k) => (attrs && attrs[k]) || null,
  };
}
const span = fakeEl("advocacy", { "data-plain": "what you want" });
const plainRoot = { querySelectorAll: () => [span] };
assert.equal(a11y.applyPlainLanguage(plainRoot, true), 1);
assert.equal(span.textContent, "what you want");
assert.equal(a11y.applyPlainLanguage(plainRoot, false), 1);
assert.equal(span.textContent, "advocacy", "original restored exactly");

// --- text-only parity ----------------------------------------------
const described = a11y.describeWidget({
  topic: "Quiet evenings",
  poles: { positive: "quiet", negative: "lively" },
  advocacy: { leaning: 60, appetite: 80 },
  receptivity: null,
});
assert.ok(described.includes("Topic: Quiet evenings."));
assert.ok(described.includes("leans clearly toward quiet"));
assert.ok(described.includes("appetite strongly (80 of 100)"));
assert.ok(described.includes(
  "What you are open to: no position set."),
  "unset is no position, never neutral");
assert.ok(!/neutral/i.test(described));
const giveReceive = a11y.describeWidget({
  topic: "Close embrace",
  poles: { positive: "close", negative: "apart" },
  give: { leaning: -30, appetite: 20 },
  receive: undefined,
});
assert.ok(giveReceive.includes("Giving: leans somewhat toward apart"));
assert.ok(giveReceive.includes("Receiving: no position set."));
assert.ok(!/advocacy|receptivity/i.test(giveReceive),
  "give/receive keep their own words");
assert.equal(a11y.describeTopics([]), "No topics selected.");
assert.ok(a11y.describeTopics([{ topic: "A" }, { topic: "B" }])
  .startsWith("1. Topic: A."));

// --- prefs: device-local, normalized, motion resolution -------------
const store = {
  data: {},
  getItem(k) { return this.data[k] || null; },
  setItem(k, v) { this.data[k] = v; },
};
const saved = a11y.savePrefs(
  { captions: true, motion: "bogus", profileId: "pid-ada" }, store);
assert.equal(saved.captions, true);
assert.equal(saved.motion, "auto", "invalid motion normalized");
assert.equal(saved.profileId, undefined, "only known pref keys persist");
assert.deepEqual(a11y.loadPrefs(store), saved);
assert.deepEqual(a11y.loadPrefs({ getItem: () => "{broken" }),
  a11y.normalizePrefs(null), "corrupt storage falls back to defaults");
assert.equal(a11y.reducedMotion({ motion: "reduce" }, false), true);
assert.equal(a11y.reducedMotion({ motion: "full" }, true), false);
assert.equal(a11y.reducedMotion({ motion: "auto" }, true), true);
assert.equal(a11y.reducedMotion({ motion: "auto" }, false), false);
// No network, no profile/room writes in the module, by construction.
assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(src), "no network");
assert.ok(!/FlexcapadesStore|appendNote|sxApply/.test(src),
  "prefs never touch profile or room state");

// --- keyboard / screen-reader audit + safe fixes --------------------
function stubEl(tag, attrs, text) {
  const el = {
    tagName: tag.toUpperCase(), id: (attrs && attrs.id) || "",
    textContent: text || "", attrs: Object.assign({}, attrs),
    listeners: {},
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = v; },
    hasAttribute(k) { return k in this.attrs; },
    addEventListener(k, fn) { this.listeners[k] = fn; },
    closest() { return null; },
    click() { this.clicked = (this.clicked || 0) + 1; },
  };
  return el;
}
const img = stubEl("img", { src: "x.png" });
const iconBtn = stubEl("button", { title: "Close" });
const bareInput = stubEl("input", { type: "text", id: "name" });
const clickDiv = stubEl("div", { "data-sx-clickable": "" }, "Open");
const tabDiv = stubEl("div", { tabindex: "3" }, "Jump");
const okBtn = stubEl("button", {}, "Save");
const bareBtn = stubEl("button", {});
const bySelector = {
  "img": [img],
  "button, [role='button']": [iconBtn, okBtn, bareBtn],
  "input, select, textarea": [bareInput],
  "[data-sx-clickable]": [clickDiv],
  "[tabindex]": [tabDiv],
  "button": [iconBtn, okBtn],
};
const root = {
  querySelectorAll: (sel) => bySelector[sel] || [],
  querySelector: () => null,
};
const rules = a11y.audit(root).map((f) => f.rule).sort();
assert.deepEqual(rules, [
  "button-name", "clickable-keyboard", "img-alt",
  "input-label", "positive-tabindex",
]);
const fixed = a11y.fix(root);
assert.equal(fixed, 2, "clickable tabindex + icon-button name");
assert.equal(clickDiv.getAttribute("tabindex"), "0");
assert.equal(clickDiv.getAttribute("role"), "button");
assert.equal(iconBtn.getAttribute("aria-label"), "Close");
let prevented = false;
clickDiv.listeners.keydown({
  key: "Enter", preventDefault: () => { prevented = true; },
});
assert.equal(clickDiv.clicked, 1, "Enter activates the clickable");
assert.ok(prevented);
assert.equal(a11y.fix(root), 0, "fixes are idempotent");
assert.deepEqual(a11y.audit(null), [], "audit tolerates no root");

// --- CSS contract -----------------------------------------------------
for (const needle of [
  ".sx-captions", ".sx-sr-only", "prefers-reduced-motion",
  ".sx-reduced-motion", ".sx-text-only", ":focus-visible",
]) {
  assert.ok(css.includes(needle), "css covers " + needle);
}

console.log("accessibility-captions: all assertions passed");
