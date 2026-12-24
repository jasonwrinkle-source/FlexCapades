// Nous architecture batch (2026-12-16) + pilot-rulings reconciliation
// (2026-12-17.1): general philosophy-of-mind map, rulings structure
// (66 topics) with retained grounding ported, archive-not-reinterpret
// migration in two stages, rulings-archived samples.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = join(__dirname, "..");
const skin = JSON.parse(readFileSync(join(root, "app/data/skins/nouscapades.json"), "utf8"));
const topics = new Map();
for (const cat of skin.categories) {
  for (const topic of cat.topics || []) {
    assert.ok(!topics.has(topic.id), `duplicate topic ${topic.id}`);
    topics.set(topic.id, { ...topic, category: cat.name });
  }
}

assert.equal(topics.size, 66);
assert.match(skin.domain, /Minds, Selves/);
assert.match(skin.about, /general philosophy-of-mind map/);
assert.match(skin.about, /one major witness among others/);
for (const retired of ["xno0048", "xno0051"]) {
  assert.ok(!topics.has(retired), `${retired} retired`);
}
for (const added of ["xno0061", "xno0062", "xno0063", "xno0064", "xno0065", "xno0066", "xno0067", "xno0068"]) {
  assert.ok(topics.has(added), `${added} added`);
}

// Jason's pilot rulings as applied by Clawdia, grounding ported.
assert.equal(topics.get("xno0002").name, "Cognitive light cone: a being’s capacity");
assert.equal(topics.get("xno0002").widget, "xy-switchbox");
assert.equal(topics.get("xno0035").name, "Your own light cone: should reach");
assert.equal(topics.get("xno0035").widget, "xy-switchbox");
assert.deepEqual(topics.get("xno0035").poles.map(p => p.key),
  ["should-reach-in-space", "should-reach-in-time"]);
assert.equal(topics.get("xno0046").name, "Is the light cone a good measure of a self?");
assert.deepEqual(topics.get("xno0067").poles.map(p => p.key),
  ["physicalism", "dualism", "panpsychism", "process"]);
assert.deepEqual(topics.get("xno0040").poles.map(p => p.key),
  ["stochastic-parrots", "proto-cognitive-world-models"]);
assert.deepEqual(topics.get("xno0062").poles.map(p => p.key),
  ["no-precaution", "proportionate-precaution", "strong-precaution"]);
assert.deepEqual(topics.get("xno0043").poles.map(p => p.key),
  ["desirable-digital-continuance", "uncanny-copy-trap"]);
assert.deepEqual(topics.get("xno0063").poles.map(p => p.key),
  ["refuse", "conditional", "embrace"]);
assert.deepEqual(topics.get("xno0068").poles.map(p => p.key),
  ["damage", "both", "forgetting"]);
// Grounding survived reconciliation: 509 reasons over 188 poles.
{
  let poles = 0, reasons = 0;
  for (const topic of topics.values()) {
    poles += (topic.poles || []).length;
    for (const pole of Object.values(topic.research || {})) reasons += (pole.reasonList || []).length;
  }
  assert.equal(poles, 188);
  assert.equal(reasons, 509);
}

// False spectra become independent claims; allocation becomes independent
// granting/boundaries. These are the homeless-position checks in data form:
// world-model/no-precaution and parrot/precaution are separate topics;
// meditation and psychedelic perturbation/insight can both be high;
// compatibilist, libertarian, and illusionist positions are distinct
// combinations of free-will-real and indeterminacy-required.
const independent = {
  xno0003: "star-radar",
  xno0008: "triangle", // Nous gates 2026-12-17: star-radar -> triangle (3 poles)
  xno0044: "linear-sliders",
  xno0045: "linear-sliders",
  xno0047: "linear-sliders",
  xno0054: "linear-sliders",
  xno0055: "linear-sliders",
  xno0067: "linear-sliders",
  xno0064: "star-radar",
};
for (const [id, widget] of Object.entries(independent)) {
  assert.equal(topics.get(id).widget, widget, `${id} independent widget`);
}
assert.deepEqual(topics.get("xno0055").poles.map(p => p.key),
  ["grounded-in-indeterminacy", "compatible-with-determinism", "an-illusion"]);
assert.deepEqual(topics.get("xno0054").poles.map(p => p.key),
  ["combination-real", "combination-hard", "combination-nonissue", "no-micro-experience"]);
for (const id of ["xno0016", "xno0017", "xno0018", "xno0019", "xno0020"]) {
  assert.match(topics.get(id).hovertip.issue, /Interpretation stance/);
}

// Samples keep the rulings archive: ambiguous topics start unrated
// (30 of 66 rated), counts exact, pole keys resolve, taxonomy current.
const samples = Object.values(skin.samples);
assert.equal(samples.length, 8);
for (const sample of samples) {
  assert.equal(sample.payload.taxonomyVersion, "2026-12-17.1", sample.name);
  assert.equal(sample.count, Object.keys(sample.payload.ratings).length, sample.name);
  assert.equal(sample.count, 30, sample.name);
  for (const [id, rating] of Object.entries(sample.payload.ratings)) {
    const topic = topics.get(id);
    assert.ok(topic, `${sample.name} ${id} resolves`);
    for (const flank of ["advocacy", "receptivity"]) {
      const holder = rating[flank];
      if (!holder) continue;
      if (topic.widget === "trilinear-line" && topic.poles.length === 2) {
        assert.ok(Number.isFinite(holder.line), `${sample.name} ${id} ${flank} line`);
      } else if (topic.poles.length) {
        const vals = topic.poles.map(p => holder[p.key]);
        assert.ok(vals.some(Number.isFinite), `${sample.name} ${id} ${flank} pole values`);
      }
    }
  }
}

// Import migration: extract the real function and run it.
const ingest = (readFileSync(join(root, "app/js/modules/06c1a-import-result.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1b-import-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1c-apply-ratings.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));
const fnStart = ingest.indexOf("function sxMigrateNousArchitectureBatch");
const fnEnd = ingest.indexOf("\n        // Widget-fit shape migration", fnStart);
assert.ok(fnStart >= 0 && fnEnd > fnStart, "Nous import migration present");
const importCtx = { window: { SX: { SX_ACTIVE_SKIN: "nouscapades" } }, console };
vm.createContext(importCtx);
vm.runInContext(ingest.slice(fnStart, fnEnd), importCtx);

function oldProfile(extra = {}) {
  return {
    skin: "nouscapades",
    taxonomyVersion: "2026-11-14",
    ratings: {
      xno0001: { advocacy: { line: 20, intensity: 70 }, receptivity: { line: 10, intensity: 40 } },
      xno0002: { advocacy: { "reach-in-space": 80, "reach-in-time": 70, intensity: 80 } },
      xno0008: { advocacy: { "the-skin": 60, "the-bioelectric-boundary": 25, "the-story": 15, intensity: 60 } },
      xno0040: { advocacy: { "stochastic-parrots": 10, "proto-cognitive-world-models": 70, "glimmers-of-moral-patiency": 60, intensity: 70 } },
      xno0048: { advocacy: { line: 25, intensity: 60 } },
      xno0052: { advocacy: { "real-irreducible": 80, "real-embodied": 20, epiphenomenal: -40, intensity: 80 } },
    },
    ratingSources: {
      xno0002: { advocacy: "manual" },
      xno0001: { advocacy: "manual" },
    },
    annotations: { xno0040: "favorite", xno0001: "favorite" },
    notes: { xno0040: ["patiency note"], xno0001: ["keep me"] },
    noteShared: { xno0040: true },
    profileReasonWeights: { xno0040: { "R:xno0040:glimmers-of-moral-patiency#1": { weight: 80 } } },
    conversationHistory: {
      v: 1,
      entries: [
        { topic: "xno0040", poles: ["glimmers-of-moral-patiency"], reasons: [], source: "manual", at: "2026-12-01T00:00:00.000Z" },
        { topic: "xno0001", poles: [], reasons: [], source: "manual", at: "2026-12-01T00:00:00.000Z" },
      ],
      fatigue: { xno0040: { n: 1, last: "2026-12-01T00:00:00.000Z" }, xno0001: { n: 1, last: "2026-12-01T00:00:00.000Z" } },
      futureQuestions: [{ topic: "xno0046", question: "threshold?", source: "paste-back", at: "2026-12-01T00:00:00.000Z" }],
    },
    ...extra,
  };
}
{
  const profile = oldProfile();
  const parked = [], dropped = [];
  importCtx.sxMigrateNousArchitectureBatch(profile, new Set(topics.keys()), parked, dropped);
  assert.deepEqual(Object.keys(profile.ratings), ["xno0001"], "sound rating preserved, ambiguous archived");
  assert.deepEqual(Object.keys(profile.ratingSources), ["xno0001"]);
  assert.equal(profile.taxonomyVersion, "2026-12-16");
  assert.deepEqual(dropped.map(r => `${r.section}:${r.key}`).sort(), [
    "annotations:xno0040", "conversationHistory.entries:xno0040",
    "conversationHistory.futureQuestions:xno0046", "noteShared:xno0040",
    "notes:xno0040", "profileReasonWeights:xno0040",
    "ratingSources:xno0002", "ratings:xno0002", "ratings:xno0008",
    "ratings:xno0040", "ratings:xno0048", "ratings:xno0052",
  ]);
  assert.deepEqual(profile.notes, { xno0001: ["keep me"] }, "sound-topic notes preserved");
  assert.deepEqual(profile.annotations, { xno0001: "favorite" });
  assert.deepEqual(JSON.parse(JSON.stringify(profile.conversationHistory.entries.map(e => e.topic))), ["xno0001"]);
  assert.deepEqual(Object.keys(profile.conversationHistory.fatigue), ["xno0001"]);
  assert.equal(profile.conversationHistory.futureQuestions.length, 0);
  assert.ok(dropped.every(r => r.kind === "retired" && r.label), "archive records carry old labels");
  assert.equal(dropped.find(r => r.key === "xno0052").value.advocacy["real-irreducible"], 80);
}
{
  // Current-taxonomy ratings and authored samples are never archived.
  for (const extra of [{ taxonomyVersion: "2026-12-17.1" }, { sampleProfile: true }]) {
    const profile = oldProfile(extra);
    const dropped = [];
    importCtx.sxMigrateNousArchitectureBatch(profile, new Set(topics.keys()), [], dropped);
    assert.equal(Object.keys(profile.ratings).length, 6);
    assert.equal(dropped.length, 0);
  }
}

// Remembered-profile storage migration: real wrapper shape {data, savedAt}.
const storage = (readFileSync(join(root, "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/09b-profile-storage-live.js"), "utf8") + readFileSync(join(root, "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
assert.match(storage, /PROFILE_STORAGE_VERSION = 18/); // Sex Batch 1 v12->v13
const migStart = storage.indexOf("function migrateStoredProfilePayload");
const migEnd = storage.indexOf("\n  function readStoredProfilePayload", migStart);
assert.ok(migStart >= 0 && migEnd > migStart, "storage migration present");
const storageCtx = { console };
vm.createContext(storageCtx);
vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(migStart, migEnd), storageCtx);
{
  const payload = {
    v: 8,
    profiles: {
      p1: { data: oldProfile(), savedAt: 123 },
      p2: { data: { skin: "questcapades", ratings: { xqu0001: { advocacy: { line: 1 } } } }, savedAt: 124 },
    },
  };
  const out = storageCtx.migrateStoredProfilePayload(payload);
  assert.equal(out.v, 18);
  assert.deepEqual(Object.keys(out.profiles.p1.data.ratings), ["xno0001"]);
  assert.equal(out.profiles.p1.data.droppedKeys.length, 12);
  assert.equal(out.profiles.p1.data.taxonomyVersion, "2026-12-17.1");
  assert.ok(out.profiles.p2.data.ratings.xqu0001, "other skins untouched");
}

// Freeze record lineage and totals.
const record = JSON.parse(readFileSync(join(root,
  "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json"), "utf8"));
assert.deepEqual(record.skins.nouscapades, { poles: 188, reasons: 509 });
assert.equal(record.nousRulingsReconciliation20261217.totals.poles, 4019);
assert.equal(record.nousRulingsReconciliation20261217.totals.reasons, 13044);
assert.ok(record.nousArchitectureBatch20261216.removedPoles
  .includes("nouscapades|xno0052|real-irreducible"));


// Compact QR: new cards carry taxonomy version; pre-batch Nous cards
// refuse loudly instead of decoding positional indices against the
// rebuilt catalog. Non-Nous legacy cards still decode.
{
  const share = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  const sync = (readFileSync(join(root, "app/js/modules/06c0a-sync-card-parse-merge.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c0b-sync-card-serialize-converter.js"), "utf8"));
  assert.match(sync, /tv: "2026-12-20.2"/, "compact encoder stamps taxonomy version");
  const start = share.indexOf("function sxDecodeQrProfile");
  const end = share.indexOf("\n        async function sxRenderSyncCard", start);
  assert.ok(start >= 0 && end > start, "QR decoder located");
  const qrCtx = {
    window: { SX: { SX_SKIN_TOPICS: [] } }, Vw: {}, console,
    sxCreateImportedTopic: () => null,
    sxClampVeilLevel: v => Number(v) || 0,
    sxNormalizeTimers: () => ({}),
  };
  vm.createContext(qrCtx);
  vm.runInContext(share.slice(start, end), qrCtx);
  const cu = ["xno0001", "xno0040"];
  assert.throws(
    () => qrCtx.sxDecodeQrProfile({ a: "capades", v: 8, sk: "nouscapades", r: [[1, 80, null]] }, cu),
    /printed before the Nous map was rebuilt/);
  const fresh = qrCtx.sxDecodeQrProfile(
    { a: "capades", v: 8, tv: "2026-12-17.1", sk: "nouscapades", r: [[1, 80, null]] }, cu);
  assert.equal(fresh.taxonomyVersion, "2026-12-17.1");
  assert.deepEqual(JSON.parse(JSON.stringify(fresh.ratings)), { xno0040: { give: 80 } });
  const legacyOther = qrCtx.sxDecodeQrProfile({ a: "capades", v: 7, r: [[0, 10, null]] }, ["xqu0001"]);
  assert.equal(legacyOther.taxonomyVersion, "");
}

// MCP server-side rows: pre-batch Nous ratings on changed topics are
// archived by omission from reads/exports; new rows stamp the version.
{
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = readFileSync(join(root, "site-tree/public_html/mcp-server/lib.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-oauth.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-setup.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-ratings.php"), "utf8");
  assert.match(lib, /CAP_TAXONOMY_VERSION = '2026-12-20.2'/);
  assert.match(lib, /'taxonomy_version' => CAP_TAXONOMY_VERSION/);
  assert.match(lib, /cap_is_archived_nous_row\(\$row\)/);
  for (const id of ["xno0002", "xno0008", "xno0040", "xno0048", "xno0055"]) {
    assert.ok(lib.includes(`'${id}' => true`), `${id} in MCP archive list`);
  }
}

console.log("nous-architecture-batch: PASS");
