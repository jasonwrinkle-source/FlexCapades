// Batch 5 appropriateness (Jason rulings 2026-12-17, taxonomy
// 2026-12-17.4): Meta/Sage/Discourse/Aesth/Bio/Dharma 301 topics;
// re-pole/split/merge ratings archive exact, additive/wording keep;
// Dietary Identity 9 poles nonad-radar; Decision rule sortition.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const root = join(__dirname, "..");
const expected = { metaindabacapades:[56,113,355], sagecapades:[54,190,763],
  discoursecapades:[50,110,355], aesthcapades:[50,148,609],
  biocapades:[48,108,443], dharmacapades:[43,152,455] };
let total = 0;
const bySkin = {};
for (const [skin, [nt, np, nr]] of Object.entries(expected)) {
  const data = JSON.parse(readFileSync(join(root, `app/data/skins/${skin}.json`), "utf8"));
  const topics = new Map();
  for (const cat of data.categories) {
    for (const t of cat.topics || []) topics.set(t.id, t);
    for (const sub of cat.subcategories || []) for (const t of sub.topics || []) topics.set(t.id, t);
  }
  bySkin[skin] = topics; total += topics.size;
  assert.equal(topics.size, nt, `${skin} topics`);
  let poles = 0, reasons = 0;
  for (const t of topics.values()) for (const pole of Object.values(t.research || {})) {
    poles += 1; reasons += (pole.reasonList || []).length;
    assert.ok((pole.reasonList || []).length >= 2, `${t.id} reasons>=2`);
  }
  assert.equal(poles, np, `${skin} poles`); assert.equal(reasons, nr, `${skin} reasons`);
}
assert.equal(total, 301);
const diet = bySkin.aesthcapades.get("xae0027");
assert.equal(diet.widget, "nonad-radar"); assert.equal(diet.poles.length, 9);
assert.ok(diet.poles.some(p => /Flexitarian/.test(p.label || p.name || "")));
assert.ok(diet.poles.some(p => /Lacto-Vegetarian/.test(p.label || p.name || "")));
const decision = bySkin.discoursecapades.get("xdi0025");
assert.equal(decision.poles.length, 5);
assert.ok(decision.poles.some(p => /Sortition/.test(p.label || p.name || "")));
assert.ok(decision.poles.some(p => /Supermajority/.test(p.label || p.name || "")));
assert.deepEqual(bySkin.sagecapades.get("xsa0002").poles.map(p => p.key),
  ["claude","chatgpt","gemini","copilot","dedicated-coding-tool","other-none"]);
assert.equal(bySkin.sagecapades.get("xsa0005").poles.length, 7);
// Import migration: archive re-pole, keep additive, brand pole-level.
{
  const ingest = (readFileSync(join(root, "app/js/modules/06c1a-import-result.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1b-import-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1c-apply-ratings.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));
  const start = ingest.indexOf("function sxMigrateBatch5");
  const end = ingest.indexOf("\n        // Widget-fit shape migration", start);
  assert.ok(start >= 0 && end > start);
  const ctx = { console, window: { SX: {} } }; vm.createContext(ctx);
  vm.runInContext(ingest.slice(start, end), ctx);
  const profile = { skin: "sagecapades", taxonomyVersion: "2026-12-17.3",
    ratings: { xsa0010: { advocacy: { a: 10 } },
      xsa0049: { advocacy: { claude: 50 } },
      xsa0002: { advocacy: { claude: 80, deepseek: 30, grok: 20 }, receptivity: { grok: 5 } } },
    conversationHistory: { entries: [{ topic: "xsa0010" }, { topic: "xsa0049" }], futureQuestions: [] } };
  const dropped = [];
  ctx.sxMigrateBatch5(profile, new Set(), [], dropped);
  assert.ok(!profile.ratings.xsa0010, "re-pole archived");
  assert.equal(profile.ratings.xsa0049.advocacy.claude, 50, "additive kept");
  assert.deepEqual(Object.keys(profile.ratings.xsa0002.advocacy), ["claude"], "brand staying kept, leaving archived");
  assert.equal(profile.taxonomyVersion, "2026-12-17.4");
  assert.ok(dropped.length >= 4 && dropped.every(d => d.kind === "retired" && d.label));
  const post = { skin: "sagecapades", taxonomyVersion: "2026-12-17.4", ratings: { xsa0010: { a: 1 } } };
  const d2 = []; ctx.sxMigrateBatch5(post, new Set(), [], d2);
  assert.ok(post.ratings.xsa0010 && d2.length === 0, "post-batch untouched");
}
// Storage v14 -> v15.
{
  const storage = (readFileSync(join(root, "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/09b-profile-storage-live.js"), "utf8") + readFileSync(join(root, "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
  assert.match(storage, /PROFILE_STORAGE_VERSION = 18/);
  const start = storage.indexOf("function migrateStoredProfilePayload");
  const end = storage.indexOf("\n  function readStoredProfilePayload", start);
  const ctx = { console }; vm.createContext(ctx);
  vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(start, end), ctx);
  const out = ctx.migrateStoredProfilePayload({ v: 14, profiles: {
    p1: { data: { skin: "dharmacapades", taxonomyVersion: "2026-12-17.3",
      ratings: { xdh0001: { advocacy: { a: 5 } }, xdh0009: { advocacy: { moksha: 60 } } } }, savedAt: 1 } } });
  assert.equal(out.v, 18);
  assert.deepEqual(Object.keys(out.profiles.p1.data.ratings), ["xdh0009"]);
  assert.equal(out.profiles.p1.data.taxonomyVersion, "2026-12-17.4");
}
// QR guard + MCP archive.
{
  const share = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  assert.match(share, /sxTaxonomyVersion < "2026-12-17\.4"/);
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = readFileSync(join(root, "site-tree/public_html/mcp-server/lib.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-oauth.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-setup.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-ratings.php"), "utf8");
  assert.match(lib, /CAP_TAXONOMY_VERSION = '2026-12-20\.2'/);
  assert.match(lib, /cap_is_archived_batch5_row\(\$row\)/);
  for (const tid of ["xmi0025","xdi0025","xsa0010","xae0011","xbi0028","xdh0001"])
    if (tid !== "xdi0025") assert.ok(lib.includes(`'${tid}'`), `${tid} MCP archive`);
}
console.log("batch5-appropriateness: PASS");
