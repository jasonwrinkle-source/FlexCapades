// Scribe <-> hypermap topic selection mirroring (item 6,
// 2026-12-20): ONE selection, visibly in sync both ways.
// Behavioral harness: the real scope-selection block from
// 02p-spoke-selection.js runs against a minimal fake DOM
// (fresh-profile state: empty set, nothing checked), swept at
// desktop and phone viewport widths. No layout engine exists
// in this suite, so width is a parameter sweep plus CSS pins
// for the touch-target sizes; every state assertion must hold
// identically at both widths. Text pins cover the wiring that
// lives in files too entangled to eval (outline build, vault
// restore, Generate eligibility gate).
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// ---- minimal DOM -------------------------------------------------
function matchCompound(el, compound) {
  const re = /(^|[.#:])([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let m, saw = false;
  while ((m = re.exec(compound))) {
    saw = true;
    if (m[3]) { // [attr] / [attr="v"]
      const v = m[3] === "data-layout-key" ? el.dataset.layoutKey
        : m[3] === "type" ? el.type : el[m[3]];
      if (m[4] === undefined ? v === undefined : String(v) !== m[4])
        return false;
    } else if (m[1] === ".") {
      if (!el.classList.contains(m[2])) return false;
    } else if (m[1] === "#") {
      if (el.id !== m[2]) return false;
    } else if (m[1] === ":") {
      if (m[2] === "checked" && !el.checked) return false;
    } else if (el.tagName !== m[2].toUpperCase()) return false;
  }
  return saw;
}
function matches(el, selector) {
  const parts = selector.trim().split(/\s+/);
  if (!matchCompound(el, parts[parts.length - 1])) return false;
  let anc = el.parentNode;
  for (let i = parts.length - 2; i >= 0; i--) {
    while (anc && !matchCompound(anc, parts[i])) anc = anc.parentNode;
    if (!anc) return false;
    anc = anc.parentNode;
  }
  return true;
}
class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = [];
    this.parentNode = null; this.dataset = {}; this.style = {};
    this.textContent = ""; this.hidden = false; this.checked = false;
    this.value = ""; this.type = ""; this.id = ""; this.attrs = {};
    this.listeners = {};
    const set = new Set();
    this.classList = {
      add: (...c) => c.forEach(x => set.add(x)),
      remove: (...c) => c.forEach(x => set.delete(x)),
      toggle: (c, on) => on ? set.add(c) : set.delete(c),
      contains: c => set.has(c),
    };
  }
  append(...kids) { kids.forEach(k => { k.parentNode = this; this.children.push(k); }); }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { (this.listeners.click || []).forEach(f => f({})); }
  *walk() { for (const c of this.children) { yield c; yield* c.walk(); } }
  querySelectorAll(sel) { return [...this.walk()].filter(el => matches(el, sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function el(tag, cls, text) {
  const e = new El(tag);
  if (cls) cls.split(" ").forEach(c => e.classList.add(c));
  if (text) e.textContent = text;
  return e;
}

// ---- fixture: map + outline, fresh profile -----------------------
// Taxonomy: cat1 -> sub1 -> t1,t2 ; cat1 -> t3 ; cat1 -> t4.
// t4 is Veiled/fantasy/ineligible for the cast: on the map, but
// the outline (eligible-only) has no checkbox for it.
function buildWorld(viewportWidth) {
  const registry = {
    cat1: { kind: "Category" }, sub1: { kind: "Subcategory" },
    t1: { kind: "Topic" }, t2: { kind: "Topic" },
    t3: { kind: "Topic" }, t4: { kind: "Topic" },
  };
  const kids = { cat1: ["sub1", "t3", "t4"], sub1: ["t1", "t2"] };
  const doc = el("html");
  const svg = el("svg"); svg.id = "mapSvg";
  const layer = el("g");
  const nodeGroup = (id) => {
    const g = el("g", "node-group");
    g.dataset.layoutKey = id;
    g.append(el("text", "map-label", id), el("path", "concept-hit"));
    return g;
  };
  const paintMap = () => { // repaint replaces node DOM wholesale
    layer.children = []; layer.append(...Object.keys(registry).map(nodeGroup));
  };
  paintMap();
  svg.append(layer);
  const btn = el("button"); btn.id = "mapSelectTopics";
  const chip = el("span", "map-select-chip"); chip.id = "mapSelectChip"; chip.hidden = true;
  const count = el("span"); count.id = "mapSelectCount"; count.textContent = "0 selected";
  const clear = el("button"); clear.id = "mapSelectClear";
  const done = el("button"); done.id = "mapSelectDone";
  chip.append(count, clear, done);
  // Scribe outline as sxRefreshScribeScope builds it.
  const scope = el("details"); scope.id = "scribeEncounterScope";
  const scopeSummary = el("summary", "", "Choose specific topics (optional)");
  const cat = el("details", "scribe-scope-group scribe-scope-category");
  const catSummary = el("summary", "", "Cat One");
  catSummary.dataset.sxScopeName = "Cat One";
  const sub = el("details", "scribe-scope-group scribe-scope-subcategory");
  const subSummary = el("summary", "", "Sub One");
  subSummary.dataset.sxScopeName = "Sub One";
  const boxes = {};
  const topic = (id) => {
    const label = el("label", "scribe-scope-topic");
    const cb = el("input"); cb.type = "checkbox"; cb.value = id;
    boxes[id] = cb; label.append(cb); return label;
  };
  sub.append(subSummary, topic("t1"), topic("t2"));
  cat.append(catSummary, topic("t3"), sub);
  scope.append(scopeSummary, cat);
  doc.append(svg, btn, chip, scope);
  const byId = (id) => [...doc.walk()].find(e => e.id === id) || null;

  const src = read("app/js/modules/02p-spoke-selection.js");
  const block = src.slice(src.indexOf("// Map selection mode"),
    src.indexOf("window.SX.sxWireMapSelect = sxWireMapSelect;") +
    "window.SX.sxWireMapSelect = sxWireMapSelect;".length);
  const sandbox = {
    window: { SX: {}, innerWidth: viewportWidth },
    document: doc, In: layer, Cn: svg,
    e: { byId }, CSS: { escape: s => s },
    sxNodeRegistry: registry,
    sxNodeById: id => registry[id] || null,
    sxNodeChildrenIds: id => kids[id] || [],
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(block, sandbox);
  const SX = sandbox.window.SX;
  SX.sxWireMapSelect();
  const marked = () => layer.querySelectorAll(".node-group.sx-scope-selected")
    .map(g => g.dataset.layoutKey).sort();
  return { SX, doc, layer, paintMap, btn, chip, count, clear, done,
    boxes, scopeSummary, catSummary, subSummary, marked };
}

for (const width of [1280, 390]) {
  const w = buildWorld(width);
  const at = ` @${width}px`;

  // Fresh profile: nothing selected, chip hidden, mode off.
  assert.deepEqual(w.marked(), [], "fresh: no marking" + at);
  assert.equal(w.chip.hidden, true, "fresh: chip hidden" + at);
  assert.equal(w.SX.sxMapSelectActive(), false);

  // Outline pick -> map marking visible with select mode OFF,
  // count obvious on BOTH surfaces.
  w.SX.sxScopeSelectedIds.add("t1"); // checkbox change handler's set write
  w.SX.sxApplyScopeMarking();
  assert.deepEqual(w.marked(), ["t1"], "outline pick marks map, mode off" + at);
  assert.equal(w.boxes.t1.checked, true);
  assert.equal(w.chip.hidden, false,
    "map count chip visible with mode off once selection exists" + at);
  assert.equal(w.count.textContent, "1 selected");
  assert.equal(w.done.hidden, true, "Done only while selecting" + at);
  assert.match(w.scopeSummary.textContent, /\(1 selected\)/,
    "Scribe summary carries total count" + at);
  assert.equal(w.catSummary.textContent, "Cat One (1 selected)");
  assert.equal(w.subSummary.textContent, "Sub One (1 selected)");

  // Repaint: node DOM replaced, paint re-wires (sxWireMapListeners
  // -> sxWireMapSelect -> apply) and marking is restored.
  w.paintMap();
  assert.deepEqual(w.marked(), [], "repaint drops classes first" + at);
  w.SX.sxWireMapSelect();
  assert.deepEqual(w.marked(), ["t1"], "marking restored after repaint" + at);

  // View switch away/back: map DOM persists hidden; marking and
  // counts are untouched. Vault restore of a stale fragment is
  // re-marked by the restore path (pinned below); apply itself
  // corrects a stale fragment:
  w.layer.querySelectorAll(".node-group").forEach(g =>
    g.classList.remove("sx-scope-selected"));
  w.SX.sxApplyScopeMarking();
  assert.deepEqual(w.marked(), ["t1"], "stale fragment re-marked" + at);

  // Map pick -> outline checkbox + group counts follow.
  w.SX.sxSetMapSelectMode(true);
  assert.equal(w.btn.textContent, "Selecting topics…");
  assert.equal(w.done.hidden, false);
  w.SX.sxToggleScopeNode("t2");
  assert.deepEqual(w.marked(), ["t1", "t2"]);
  assert.equal(w.boxes.t2.checked, true, "map pick checks outline" + at);
  assert.equal(w.count.textContent, "2 selected");
  assert.equal(w.subSummary.textContent, "Sub One (2 selected)",
    "group count follows map pick" + at);
  assert.equal(w.catSummary.textContent, "Cat One (2 selected)");
  assert.match(w.scopeSummary.textContent, /\(2 selected\)/);

  // Branch tap picks whole subtree, including ineligible t4.
  w.SX.sxToggleScopeNode("cat1");
  assert.deepEqual([...w.SX.sxScopeSelectedIds].sort(),
    ["t1", "t2", "t3", "t4"], "branch tap = whole subtree" + at);
  assert.equal(w.boxes.t3.checked, true);
  assert.equal(w.count.textContent, "4 selected");

  // Exclusions/Veil: outline refresh prunes the shared set to
  // eligible topics, so t4 leaves marking, counts, and scope.
  const removed = w.SX.sxPruneScopeToEligible(["t1", "t2", "t3"]);
  assert.equal(removed, 1, "ineligible pruned" + at);
  assert.deepEqual(w.marked(), ["t1", "t2", "t3"]);
  assert.equal(w.count.textContent, "3 selected");
  assert.deepEqual(w.SX.sxScribeScopeIds().sort(), ["t1", "t2", "t3"]);

  // Deselect from map: tap again; deselect from outline: uncheck.
  w.SX.sxToggleScopeNode("t2");
  assert.equal(w.boxes.t2.checked, false, "map deselect unchecks" + at);
  assert.equal(w.subSummary.textContent, "Sub One (1 selected)");
  w.SX.sxScopeSelectedIds.delete("t1"); // outline uncheck write
  w.SX.sxApplyScopeMarking();
  assert.deepEqual(w.marked(), ["t3"], "outline deselect unmarks map" + at);
  assert.equal(w.subSummary.textContent, "Sub One",
    "group count clears at zero" + at);

  // Done leaves select mode; selection + chip stay obvious.
  w.done.click();
  assert.equal(w.SX.sxMapSelectActive(), false);
  assert.equal(w.chip.hidden, false, "chip survives Done" + at);
  assert.equal(w.count.textContent, "1 selected");

  // Clear from map surface deselects everywhere.
  w.clear.click();
  assert.deepEqual(w.marked(), []);
  assert.equal(w.boxes.t3.checked, false);
  assert.equal(w.chip.hidden, true, "chip hides when empty + mode off" + at);
  assert.equal(w.scopeSummary.textContent,
    "Choose specific topics (optional)");
  assert.equal(w.catSummary.textContent, "Cat One");
}

// ---- wiring pins ---------------------------------------------------
const spoke = read("app/js/modules/02p-spoke-selection.js");
const compat = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
const vault = read("app/js/modules/03c-map-vault.js");
const scribe = (read("app/js/modules/05ba-scribe-cast-match.js") + read("app/js/modules/05bb-scribe-match-data.js") + read("app/js/modules/05bc-scribe-prompt-dialog.js"));
const gesture = read("app/js/modules/06-1-map-widget-gesture.js");
const css = read("app/css/components/02-hypermap-boot-pill.css");

// Marking style is NOT gated on select mode; touch targets >= 44px.
assert.match(css, /#mapSvg \.node-group\.sx-scope-selected \.map-label/);
assert.ok(!css.includes(".sx-select-mode .node-group.sx-scope-selected"),
  "marking must show with select mode off");
assert.match(css, /\.map-select-topics\{min-height:44px/);
assert.match(css, /\.map-select-chip\{[^}]*min-height:44px/);

// Outline checkbox handler writes the shared set and re-marks.
assert.match(compat, /cb\.checked \? set\.add\(x\.id\) : set\.delete\(x\.id\)/);
assert.match(compat, /sxApplyScopeMarking\(\)/);
// Outline eligibility excludes fantasy-only; refresh prunes set.
assert.match(compat, /\.filter\(x=>!x\.fantasyOnly\)/);
assert.match(compat, /sxPruneScopeToEligible/);
// Group summaries carry their base name for live recounts.
assert.match(compat, /dataset\.sxScopeName = name/);
// Opening Scribe re-syncs counts/marking.
assert.match(compat, /scope\.open = false;[\s\S]{0,400}sxApplyScopeMarking/);

// Paint + warm-boot re-wire (hence re-mark); vault restore re-marks.
assert.match((read("app/js/modules/03e4b-paint-generator-tapers-markup-build.js") + read("app/js/modules/03e4c-paint-generator-splice-settle-stacks.js")),
  /sxWireMapListeners\(\);/);
assert.match(vault, /sxWireMapSelect && window\.SX\.sxWireMapSelect\(\)/);
const restore = vault.slice(vault.indexOf("function sxVaultTryRestore"),
  vault.indexOf("function sxWireMapListeners"));
assert.match(restore, /sxApplyScopeMarking/,
  "vault restore must re-mark (fragment may predate selection)");

// Tap routing: select mode toggles scope, drag still pans (gesture
// layer only routes taps); keyboard path too.
assert.match(gesture, /sxMapSelectActive\(\)\) \{[\s\S]{0,400}sxToggleScopeNode\(n\.id\)/);
assert.match(vault, /sxMapSelectActive\(\)\) \{ window\.SX\.sxToggleScopeNode\(n\); return; \}/);
assert.match(spoke, /if \(sxMapSelectMode\) return void sxToggleScopeNode\(n\);/);

// Generate: unavailable (ineligible/Veiled/fantasy) user picks are
// dropped by the plan, never blocking; only an exact Setter
// handoff blocks. Plan itself filters fantasy-only.
assert.match(scribe,
  /promptMatchData\.unavailableSelected\?\.length && scribeEncounterHandoff/);
assert.match(scribe,
  /plan\.unavailableSelected\?\.length && Array\.isArray\(scribeEncounterHandoff\?\.topicIds\)/);
assert.match((read("app/js/modules/05b2a-scribe-pole-encounter-text.js") + read("app/js/modules/05b2b-scribe-composers-match-data.js") + read("app/js/modules/05b2c-scribe-research-finishers.js")),
  /const est = \(raw\.established \|\| \[\]\)\.filter\(x => !x\.fantasyOnly\)/);

console.log("scribe-hypermap-mirroring: ok");
