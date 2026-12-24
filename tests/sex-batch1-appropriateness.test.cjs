// Sex appropriateness Batch 1 (Jason rulings 2026-12-17, taxonomy
// 2026-12-17.2): 368 -> 377 category topics, 88 changed/retired topics
// archive exact old ratings (never averaged/reinterpreted), 20
// tombstone topics absent, new ends unrated.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const root = join(__dirname, "..");
const raw = readFileSync(join(root, "app/data/skins/sexcapades.json"), "utf8");
// MD5 re-frozen 2026-12-20 for Scene Session rename in playGuideDesc only.
assert.equal(crypto.createHash("md5").update(raw).digest("hex"),
  "740d2ddbdecc409b3364b8c3ce311176", "Sex profile-labels MD5");
const skin = JSON.parse(raw);
const topics = new Map();
for (const cat of skin.categories) {
  for (const t of cat.topics || []) topics.set(t.id, t);
  for (const sub of cat.subcategories || [])
    for (const t of sub.topics || []) topics.set(t.id, t);
}
assert.equal(topics.size, 378); // 377 Batch 1 - 3 retired label topics + 4 gap topics
let poles = 0, reasons = 0;
for (const t of topics.values())
  for (const pole of Object.values(t.research || {})) {
    poles += 1; reasons += (pole.reasonList || []).length;
    assert.ok((pole.reasonList || []).length >= 2, `${t.id} pole reasons >= 2`);
  }
assert.equal(poles, 741);
assert.equal(reasons, 1638);
for (const tomb of ["t0004","t0081","t0124","t0125","t0126","t0130","t0140",
  "t0168","t0230","t0244","t0247","t0268","t0269","t0278","t0280","t0336",
  "t0346","t0370","t0430","t0435"])
  assert.ok(!topics.has(tomb), `${tomb} tombstoned absent`);
for (let i = 439; i <= 467; i++)
  assert.ok(topics.has(`t0${i}`), `t0${i} added`);
// Samples never rate archived/tombstone topics.
const record = JSON.parse(readFileSync(join(root,
  "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json"), "utf8"));
const archive = record.sexBatch1Appropriateness20261217.archiveTopics;
assert.equal(archive.length, 88);
for (const sample of Object.values(skin.samples || {})) {
  for (const tid of Object.keys(sample.payload?.ratings || {}))
    assert.ok(!archive.includes(tid), `sample rating on archived ${tid}`);
}

// Import migration archives pre-batch ratings, keeps untouched topics,
// and never touches post-batch or sample profiles.
{
  const ingest = (readFileSync(join(root, "app/js/modules/06c1a-import-result.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1b-import-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1c-apply-ratings.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));
  const start = ingest.indexOf("function sxMigrateSexBatch1");
  const end = ingest.indexOf("\n        // Widget-fit shape migration", start);
  assert.ok(start >= 0 && end > start, "sxMigrateSexBatch1 present");
  const ctx = { console, window: { SX: {} } };
  vm.createContext(ctx);
  vm.runInContext(ingest.slice(start, end), ctx);
  const profile = {
    skin: "sexcapades",
    ratings: { t0004: { give: 10 }, t0017: { give: 20 }, t0001: { give: 30 } },
    notes: { t0017: "old words" },
    conversationHistory: { entries: [{ topic: "t0017" }, { topic: "t0001" }], futureQuestions: [] },
  };
  const dropped = [];
  ctx.sxMigrateSexBatch1(profile, new Set(topics.keys()), [], dropped);
  assert.deepEqual(Object.keys(profile.ratings), ["t0001"]);
  assert.equal(profile.taxonomyVersion, "2026-12-17.2");
  assert.equal(dropped.length, 4); // 2 ratings + note + history entry
  assert.ok(dropped.every(d => d.kind === "retired" && d.label));
  for (const extra of [{ taxonomyVersion: "2026-12-17.2" }, { sampleProfile: true }]) {
    const p = { skin: "sexcapades", ratings: { t0004: { give: 1 } }, ...extra };
    const d = [];
    ctx.sxMigrateSexBatch1(p, new Set(), [], d);
    assert.ok(p.ratings.t0004 && d.length === 0, "post-batch/sample untouched");
  }
}

// Storage v12 -> v13 runs the same archive.
{
  const storage = (readFileSync(join(root, "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/09b-profile-storage-live.js"), "utf8") + readFileSync(join(root, "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
  assert.match(storage, /PROFILE_STORAGE_VERSION = 18/);
  const start = storage.indexOf("function migrateStoredProfilePayload");
  const end = storage.indexOf("\n  function readStoredProfilePayload", start);
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(start, end), ctx);
  const out = ctx.migrateStoredProfilePayload({
    v: 12,
    profiles: {
      p1: { data: { skin: "sexcapades", taxonomyVersion: "2026-12-17.1",
        ratings: { t0004: { give: 5 }, t0001: { give: 6 } } }, savedAt: 1 },
      p2: { data: { skin: "nouscapades", ratings: { xno0001: { advocacy: { line: 1 } } } }, savedAt: 2 },
    },
  });
  assert.equal(out.v, 18); // v12 -> v13 Batch 1 -> v14 profile labels
  assert.deepEqual(Object.keys(out.profiles.p1.data.ratings), ["t0001"]);
  assert.equal(out.profiles.p1.data.droppedKeys.length, 1);
  assert.equal(out.profiles.p1.data.taxonomyVersion, "2026-12-17.3");
  assert.ok(out.profiles.p2.data.ratings.xno0001, "other skins untouched");
}

// QR: pre-Batch-1 Sex cards refuse; MCP archive list carries all 88.
{
  const share = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  assert.match(share, /sxTaxonomyVersion < "2026-12-17\.3" && e\.sk === "sexcapades"/);
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = readFileSync(join(root, "site-tree/public_html/mcp-server/lib.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-oauth.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-setup.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-ratings.php"), "utf8");
  assert.match(lib, /CAP_TAXONOMY_VERSION = '2026-12-20\.2'/);
  assert.match(lib, /cap_is_archived_sex_batch1_row\(\$row\)/);
  for (const tid of archive)
    assert.ok(lib.includes(`'${tid}' => true`), `${tid} in MCP archive list`);
}

console.log("sex-batch1-appropriateness: PASS");
