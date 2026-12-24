// Geometry splits/merges (Jason approved 2026-12-16): oversize carry,
// 7 splits to independent end poles, 2 Sex merges, archive-not-average
// migration, re-freeze lineage.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = join(__dirname, "..");
function loadSkin(name) {
  const skin = JSON.parse(readFileSync(join(root, `app/data/skins/${name}.json`), "utf8"));
  const topics = new Map();
  for (const cat of skin.categories) {
    for (const t of cat.topics || []) topics.set(t.id, t);
    for (const sub of cat.subcategories || [])
      for (const t of sub.topics || []) topics.set(t.id, t);
  }
  return { skin, topics };
}
function counts(name) {
  const { topics } = loadSkin(name);
  let poles = 0, reasons = 0;
  for (const t of topics.values())
    for (const pole of Object.values(t.research || {})) {
      poles += 1;
      reasons += (pole.reasonList || []).length;
    }
  return { topics: topics.size, poles, reasons };
}

// Oversize carry counts (Clawdia geometry scripts, exact).
assert.deepEqual(counts("simulcapades"), { topics: 82, poles: 239, reasons: 693 });
assert.deepEqual(counts("mattercapades"), { topics: 76, poles: 215, reasons: 657 });
assert.deepEqual(counts("quantacapades"), { topics: 75, poles: 231, reasons: 691 });
assert.deepEqual(counts("chemcapades"), { topics: 79, poles: 252, reasons: 973 });
assert.deepEqual(counts("theoricapades"), { topics: 72, poles: 217, reasons: 790 });
assert.deepEqual(counts("forescapades"), { topics: 114, poles: 354, reasons: 1078 }); // Fores Batch 2 geometry integration merged 2026-12-17
assert.deepEqual(counts("praxicapades"), { topics: 75, poles: 233, reasons: 552 });

// Split topics: four independent end poles, floor two reasons each,
// carried reason IDs verbatim.
const splits = {
  praxicapades: ["xpr0069"], simulcapades: ["xsi0074"],
  chemcapades: ["xch0075", "xch0047"], // xqa0065 superseded Batch 4 (duplicate tool dimension removed)
  theoricapades: ["xth0043"],
};
for (const [name, ids] of Object.entries(splits)) {
  const { topics } = loadSkin(name);
  for (const id of ids) {
    const t = topics.get(id);
    assert.equal(t.poles.length, 4, `${id} four end poles`);
    assert.equal(t.widget, "quad-sliders", `${id} independent sliders`);
    assert.equal(t.archetype, "multi-affinity", `${id} multi-affinity`);
    for (const pole of t.poles) {
      const research = t.research[pole.key];
      assert.ok(research && research.reasonList.length >= 2, `${id} ${pole.key} floor two`);
      assert.ok(research.move, `${id} ${pole.key} move trigger`);
    }
  }
}
{
  const { topics } = loadSkin("quantacapades");
  const dm = topics.get("xqa0050");
  assert.deepEqual(dm.poles.map(p => p.key), [
    "wimps-and-thermal-dark-sectors", "primordial-black-holes-pbhs",
    "self-interacting-complex-dark-sectors", "fuzzy-dark-matter", "qcd-axion",
  ]);
  assert.equal(dm.widget, "star-radar");
  const carried = dm.research["qcd-axion"].reasonList.map(r => r.id);
  assert.ok(carried.includes("R:xqa0050:ultralight-wave-fuzzy-axions#2"), "carried ID verbatim");
}
{
  const { skin, topics } = loadSkin("sexcapades");
  assert.ok(!topics.has("t0155") && !topics.has("t0312"), "retired merge topics gone");
  assert.ok(topics.has("t0313"), "Catheters stays separate");
  assert.equal(topics.get("t0154").name, "PVC / vinyl");
  assert.equal(topics.get("t0089").name, "Sounding / urethral play");
  for (const id of ["t0154", "t0089"])
    for (const flank of ["give", "receive"])
      assert.equal(topics.get(id).research[flank].reasonList.length, 4, `${id} ${flank} merged reasons`);
  const ids = topics.get("t0154").research.give.reasonList.map(r => r.id);
  assert.ok(ids.includes("R:t0155:give#1"), "merged reason ID verbatim");
  for (const sample of Object.values(skin.samples)) {
    const ratings = sample.payload.ratings;
    assert.ok(!("t0155" in ratings) && !("t0312" in ratings), "sample retired ratings resolved");
  }
}

// Samples on split topics rate the end poles, never the retired axes.
for (const [name, ids] of Object.entries(splits)) {
  const { skin, topics } = loadSkin(name);
  for (const sample of Object.values(skin.samples))
    for (const id of ids) {
      const entry = sample.payload.ratings[id];
      if (!entry) continue;
      for (const flank of ["advocacy", "receptivity"]) {
        const keys = Object.keys(entry[flank]).filter(k => k !== "intensity");
        assert.deepEqual(keys.sort(), topics.get(id).poles.map(p => p.key).sort(),
          `${name} sample ${id} end poles`);
      }
    }
}

// Import migration: extract the real function and run it.
const ingest = (readFileSync(join(root, "app/js/modules/06c1a-import-result.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1b-import-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1c-apply-ratings.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));
const fnStart = ingest.indexOf("function sxMigrateGeometrySplitsMerges");
const fnEnd = ingest.indexOf("\n        // Widget-fit shape migration", fnStart);
assert.ok(fnStart >= 0 && fnEnd > fnStart, "geometry import migration present");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(ingest.slice(fnStart, fnEnd), ctx);
{
  const profile = {
    skin: "chemcapades", taxonomyVersion: "2026-12-16",
    ratings: {
      xch0075: { advocacy: { "human-bench-craft-or-robotic-automation": -40, intensity: 40 } },
      xch0001: { advocacy: { line: 10, intensity: 50 } },
    },
    notes: { xch0075: ["axis note"] },
  };
  const dropped = [];
  ctx.sxMigrateGeometrySplitsMerges(profile, new Set(), [], dropped);
  assert.deepEqual(Object.keys(profile.ratings), ["xch0001"], "axis rating archived, ends unrated");
  assert.equal(profile.taxonomyVersion, "2026-12-16.1");
  assert.deepEqual(dropped.map(r => `${r.section}:${r.key}`).sort(),
    ["notes:xch0075", "ratings:xch0075"]);
  assert.equal(dropped[0].kind, "retired");
}
{
  // Ultralight archives alone; other dark-matter poles keep ratings.
  const profile = {
    skin: "quantacapades", taxonomyVersion: "2026-12-16",
    ratings: { xqa0050: { advocacy: {
      "wimps-and-thermal-dark-sectors": 45, "ultralight-wave-fuzzy-axions": 40, intensity: 45 } } },
  };
  const dropped = [];
  ctx.sxMigrateGeometrySplitsMerges(profile, new Set(), [], dropped);
  assert.deepEqual(Object.keys(profile.ratings.xqa0050.advocacy).sort(),
    ["intensity", "wimps-and-thermal-dark-sectors"]);
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].value, 40);
}
{
  // Merges: retired-only carries verbatim; both rated, survivor stands
  // and retired archives — never averaged.
  const carry = { skin: "sexcapades", taxonomyVersion: "2026-12-16",
    ratings: { t0155: { give: 30, receive: 20 } } };
  const d1 = [];
  ctx.sxMigrateGeometrySplitsMerges(carry, new Set(), [], d1);
  assert.deepEqual(JSON.parse(JSON.stringify(carry.ratings)), { t0154: { give: 30, receive: 20 } });
  assert.equal(d1.length, 0);
  const both = { skin: "sexcapades", taxonomyVersion: "2026-12-16",
    ratings: { t0154: { give: 10, receive: 10 }, t0155: { give: 90, receive: 90 } } };
  const d2 = [];
  ctx.sxMigrateGeometrySplitsMerges(both, new Set(), [], d2);
  assert.deepEqual(JSON.parse(JSON.stringify(both.ratings)), { t0154: { give: 10, receive: 10 } },
    "survivor stands, no average");
  assert.equal(d2.length, 1);
  assert.equal(d2[0].key, "t0155");
  // Post-geometry exports and samples never archive.
  for (const extra of [{ taxonomyVersion: "2026-12-16.1" }, { sampleProfile: true }]) {
    const p = { skin: "sexcapades", ratings: { t0155: { give: 1 } }, ...extra };
    const d = [];
    ctx.sxMigrateGeometrySplitsMerges(p, new Set(), [], d);
    assert.ok(p.ratings.t0155 && d.length === 0, "post-geometry/sample untouched");
  }
}

// Storage v9 -> v10.
const storage = (readFileSync(join(root, "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/09b-profile-storage-live.js"), "utf8") + readFileSync(join(root, "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
assert.match(storage, /PROFILE_STORAGE_VERSION = 18/);
const migStart = storage.indexOf("function migrateStoredProfilePayload");
const migEnd = storage.indexOf("\n  function readStoredProfilePayload", migStart);
const storageCtx = { console };
vm.createContext(storageCtx);
vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(migStart, migEnd), storageCtx);
{
  const payload = { v: 9, profiles: {
    p1: { data: { skin: "sexcapades", taxonomyVersion: "2026-12-16",
      ratings: { t0312: { give: 5, receive: 6 } } }, savedAt: 1 },
    p2: { data: { skin: "praxicapades", taxonomyVersion: "2026-12-16",
      ratings: { xpr0069: { advocacy: { "idealization-vs-raw-data-wrangling": 25 } } } }, savedAt: 2 },
  } };
  const out = storageCtx.migrateStoredProfilePayload(payload);
  assert.equal(out.v, 18);
  assert.deepEqual(JSON.parse(JSON.stringify(out.profiles.p1.data.ratings)),
    { t0089: { give: 5, receive: 6 } }, "stored merge carries");
  assert.deepEqual(Object.keys(out.profiles.p2.data.ratings), [], "stored axis archives");
  assert.equal(out.profiles.p2.data.droppedKeys.length, 1);
  assert.equal(out.profiles.p2.data.taxonomyVersion, "2026-12-16.1");
}

// Compact QR guard + MCP archive lineage.
{
  const share = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  assert.match(share, /printed before those map topics were split and merged/);
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = readFileSync(join(root, "site-tree/public_html/mcp-server/lib.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-oauth.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-setup.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-ratings.php"), "utf8");
  assert.match(lib, /CAP_TAXONOMY_VERSION = '2026-12-20.2'/);
  assert.match(lib, /cap_is_archived_geometry_row\(\$row\)/);
  assert.match(lib, /version < '2026-12-17.1'/, "Nous threshold at rulings reconciliation");
  for (const id of ["xpr0069", "xqa0050", "t0155", "t0312"])
    assert.ok(lib.includes(`'${id}' => true`), `${id} in MCP geometry archive`);
}

console.log("geometry-splits-merges: PASS");
