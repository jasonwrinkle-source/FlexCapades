// Widget library declared-shape rendering (owner order 2026-12-12):
// every topic on every skin resolves to a library rendering of its
// declared shape (or the explicit notice — currently none), and the
// receipt assignments for the polygon shapes stay in the paste-back
// grammar (pole@advocacy / pole@receptivity, -100..100).
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = join(__dirname, "..");
const src = readFileSync(join(root, "site-tree/public_html/widgets/placard-widget.js"), "utf8");
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const W = ctx.window.SXPlacardWidget;
assert.ok(W, "SXPlacardWidget exported");

function h(v) { return JSON.parse(JSON.stringify(v)); }

// Census: declared widget -> library rendering, all skins.
const census = {};
let topics = 0;
for (const file of readdirSync(join(root, "app/data/skins")).filter(f => f.endsWith(".json"))) {
  const data = JSON.parse(readFileSync(join(root, "app/data/skins", file), "utf8"));
  const seen = new Set();
  const absorb = list => {
    for (const t of list || []) {
      if (!t || !t.id || seen.has(t.id)) continue;
      seen.add(t.id);
      topics++;
      const key = (t.widget || "(none/" + (t.type || "?") + ")") + " -> " + W.shapeOf(t);
      census[key] = (census[key] || 0) + 1;
    }
  };
  const walk = cat => {
    absorb(cat.parentTopics);
    absorb(cat.topics);
    for (const sub of cat.subcategories || []) walk(sub);
  };
  for (const cat of data.categories || []) walk(cat);
}
console.log("topics", topics);
for (const [k, v] of Object.entries(census).sort((a, b) => b[1] - a[1])) console.log(v, k);
assert.ok(topics > 1900, "census covers the corpus");
// No topic silently mis-renders and none needs the notice today:
// every declared shape has a faithful library rendering.
assert.equal(Object.keys(census).filter(k => k.endsWith("-> notice")).length, 0,
  "no declared shape falls back to the notice");
assert.equal(census["triangle -> triangle"], 263); // +18 Labor/Kin/Soma/Topo triangles, 2026-12-21
assert.equal(census["trilinear-line -> cross"], 815); // +49 Labor/Kin/Soma/Topo (Kin 2, Soma 46, Topo 1), 2026-12-21
assert.equal(census["nonad-radar -> nonad-radar"], 1); // Dietary Identity 9 poles, Jason 2026-12-17

// Quest anchors stay triangle, pole order unchanged.
const quest = JSON.parse(readFileSync(join(root, "app/data/skins/questcapades.json"), "utf8"));
const byId = {};
(function walkAll(cats) {
  for (const cat of cats) {
    for (const t of [...(cat.parentTopics || []), ...(cat.topics || [])]) byId[t.id] = t;
    walkAll(cat.subcategories || []);
  }
})(quest.categories);
assert.equal(W.shapeOf(byId.xqu0001), "triangle");
assert.deepEqual(byId.xqu0001.poles.map(p => p.key), ["game-master", "player", "rotating"]);
assert.equal(W.shapeOf(byId.xqu0002), "triangle");

// Unknown declarations get the notice, never a wrong shape.
assert.equal(W.shapeOf({ widget: "hypercube", poles: [{ key: "a" }] }), "notice");
assert.equal(W.shapeOf({ widget: "triangle", poles: [{ key: "a" }, { key: "b" }] }), "notice");

// Seed grammar.
assert.deepEqual(h(W.parsePoleSeeds("game-master:60,player:20,rotating:-5")),
  { "game-master": 60, player: 20, rotating: -5 });
assert.equal(W.parsePoleSeeds(""), null);
assert.equal(W.parsePoleSeeds("nonsense"), null);

// Triangle receipt: weights x intensity per pole, both flanks,
// parser-range clamped; an unrated (dragged-off) flank writes
// nothing.
const triPoles = byId.xqu0001.poles;
assert.deepEqual(
  h(W.shapeFlankAssignments("triangle", triPoles, "advocacy",
    { vals: [0.6, 0.2, 0.2], intensity: 70, rated: true })),
  ["game-master@advocacy=42", "player@advocacy=14", "rotating@advocacy=14", "appetite@advocacy=70"]);
assert.deepEqual(
  h(W.shapeFlankAssignments("triangle", triPoles, "receptivity",
    { vals: [1 / 3, 1 / 3, 1 / 3], intensity: 0, rated: false })),
  []);
assert.deepEqual(
  h(W.shapeFlankAssignments("triangle", triPoles, "advocacy",
    { vals: [1, 0, 0], intensity: 300, rated: true })),
  ["game-master@advocacy=100", "player@advocacy=0", "rotating@advocacy=0", "appetite@advocacy=100"]);

// Radar and compass receipts stay in range; compass sums to its
// intensity (the app storage invariant).
const quad = [{ key: "a" }, { key: "b" }, { key: "c" }, { key: "d" }];
assert.deepEqual(
  h(W.shapeFlankAssignments("diamond", quad, "advocacy",
    { vals: [100, 50, 0, 25], intensity: 80, rated: true })),
  ["a@advocacy=80", "b@advocacy=40", "c@advocacy=0", "d@advocacy=20", "appetite@advocacy=80"]);
const compass = h(W.shapeFlankAssignments("quad-compass", quad, "receptivity",
  { u: 0.25, v: 0.75, intensity: 70, rated: true }));
assert.equal(compass.filter(a => !a.startsWith("appetite@"))
  .reduce((s, a) => s + parseInt(a.split("=")[1], 10), 0), 70);
assert.equal(compass[compass.length - 1], "appetite@receptivity=70");

// Signed radar spokes (Batch 4 validation defect, 2026-12-20):
// seeding mixed approval/opposition must round-trip with signs
// intact, not magnitude-normalized. seedFlank is internal; extract
// it the way the Batch 4 probe did.
{
  const seedCtx = { clamp: (x, lo, hi) => Math.min(hi, Math.max(lo, x)) };
  vm.createContext(seedCtx);
  const start = src.indexOf("function seedFlank(");
  const end = src.indexOf("shapeState = {", start);
  assert.ok(start >= 0 && end > start, "seedFlank found");
  const star = ["a", "b", "c", "d", "e"].map(key => ({ key }));
  seedCtx.poles = star; seedCtx.shape = "star-radar"; seedCtx.isRadar = true;
  seedCtx.state = {};
  vm.runInContext(src.slice(start, end), seedCtx);
  const seeded = seedCtx.seedFlank({ a: 80, b: -40, c: 0, d: 100, e: 70 }, 100, 100);
  assert.deepEqual(h(W.shapeFlankAssignments("star-radar", star, "advocacy", seeded)),
    ["a@advocacy=80", "b@advocacy=-40", "c@advocacy=0", "d@advocacy=100",
     "e@advocacy=70", "appetite@advocacy=100"],
    "mixed-sign radar seed round-trips signed");
  // No appetite seed: pole values are already scaled, identity.
  const bare = seedCtx.seedFlank({ a: 80, b: -40, c: 0, d: 100, e: 70 }, null, 100);
  assert.equal(bare.intensity, 100);
  assert.deepEqual(h(bare.vals), [80, -40, 0, 100, 70]);
}

console.log("widget-shapes: PASS");
