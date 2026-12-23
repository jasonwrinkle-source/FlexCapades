const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const read = (p) => fs.readFileSync(p, "utf8");

// Jason, 2026-12-20: hypermap selection mode — tap toggles a topic,
// branch tap toggles its subtree, count chip with Done/Clear, and
// the set feeds Scribe's specific-topics selection both ways.
test("map select mode: subtree toggle logic", () => {
  const src = read("app/js/modules/02p-spoke-selection.js");
  const start = src.indexOf("let sxMapSelectMode");
  const end = src.indexOf("function sxOnSpokeClick");
  assert.ok(start > 0 && end > start);
  const nodes = {
    c1: { kind: "Category" }, s1: { kind: "Subcategory" },
    t1: { kind: "Topic" }, t2: { kind: "Topic" }, t3: { kind: "Topic" },
  };
  const kids = { c1: ["s1", "t3"], s1: ["t1", "t2"] };
  const ctx = {
    window: { SX: {} },
    document: { querySelectorAll: () => [] },
    CSS: { escape: (s) => s },
    In: null, Cn: null,
    e: { byId: () => null },
    sxNodeRegistry: nodes,
    sxNodeById: (id) => nodes[id] || null,
    sxNodeChildrenIds: (id) => kids[id] || [],
  };
  vm.createContext(ctx);
  vm.runInContext(src.slice(start, end), ctx);
  const SX = ctx.window.SX;
  // Topic tap toggles one.
  SX.sxToggleScopeNode("t1");
  assert.deepEqual(SX.sxScribeScopeIds(), ["t1"]);
  // Branch tap selects whole subtree (incl. already-picked).
  SX.sxToggleScopeNode("c1");
  assert.deepEqual(SX.sxScribeScopeIds().sort(), ["t1", "t2", "t3"]);
  // Branch tap again deselects the whole subtree.
  SX.sxToggleScopeNode("cat-c1");
  assert.deepEqual(SX.sxScribeScopeIds(), []);
  // Subcategory subtree only.
  SX.sxToggleScopeNode("s1");
  assert.deepEqual(SX.sxScribeScopeIds().sort(), ["t1", "t2"]);
});

test("map select mode: wiring and Scribe feed", () => {
  const html = read("app/html/01-map.html");
  assert.ok(html.includes('id="mapSelectTopics"'));
  assert.ok(html.includes('id="mapSelectChip"'));
  assert.ok(html.includes('id="mapSelectDone"'));
  assert.ok(html.includes('id="mapSelectClear"'));
  assert.ok(html.includes('id="mapSelectCount"'));
  const gesture = read("app/js/modules/06-1-map-widget-gesture.js");
  assert.ok(gesture.includes("sxMapSelectActive"));
  assert.ok(gesture.includes("sxToggleScopeNode(n.id)"));
  const compat = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
  assert.ok(compat.includes("sxScopeSelectedIds.forEach"));
  assert.ok(compat.includes("sxApplyScopeMarking"));
  const scribe = (read("app/js/modules/05ba-scribe-cast-match.js") + read("app/js/modules/05bb-scribe-match-data.js") + read("app/js/modules/05bc-scribe-prompt-dialog.js"));
  assert.equal((scribe.match(/sxScribeScopeIds\(\)/g) || []).length, 4);
  const css = read("app/css/components/02-hypermap-boot-pill.css");
  assert.ok(css.includes(".sx-scope-selected"));
  assert.ok(css.includes(".map-select-chip"));
});
