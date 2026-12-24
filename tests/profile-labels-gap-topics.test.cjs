// Sex profile labels + gap topics (Jason rulings 2026-12-17,
// taxonomy 2026-12-17.3): BDSM archetypes / Top-bottom-side /
// Erotic love styles retired as rated topics, poles become unrated
// self-declared "I call myself" labels (never scored), ratings
// archive exact and are never silently converted; four gap topics
// (brat dynamic, switch fluidity, power appetite, pain sting/thud).
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = join(__dirname, "..");
const skin = JSON.parse(readFileSync(join(root, "app/data/skins/sexcapades.json"), "utf8"));
const topics = new Map();
for (const cat of skin.categories) {
  for (const t of cat.topics || []) topics.set(t.id, t);
  for (const sub of cat.subcategories || [])
    for (const t of sub.topics || []) topics.set(t.id, t);
}
for (const tid of ["t0407", "t0420", "t0423"])
  assert.ok(!topics.has(tid), `${tid} retired absent`);
for (const tid of ["t0468", "t0469", "t0470", "t0471"]) {
  const t = topics.get(tid);
  assert.ok(t, `${tid} gap topic present`);
  assert.ok(t.glyph && t.glyphLabel, `${tid} emblem glyph`);
  for (const pole of Object.values(t.research)) {
    assert.ok(pole.reasonList.length >= 2, `${tid} >=2 holder-voice reasons per pole`);
    assert.ok(pole.statistic, `${tid} labelled statistic or none-found`);
  }
}
assert.equal(topics.get("t0468").type, "give_receive");
assert.equal(topics.get("t0469").type, "single");
assert.equal(topics.get("t0470").type, "give_receive");
assert.deepEqual(topics.get("t0471").poles.map(p => p.key),
  ["give-sting", "give-thud", "receive-sting", "receive-thud"],
  "pain quality x direction, never contracted");
for (const sample of Object.values(skin.samples || {}))
  for (const tid of Object.keys(sample.payload?.ratings || {}))
    assert.ok(!["t0407", "t0420", "t0423"].includes(tid), "samples never rate retired topics");
assert.ok(skin.samples.brat.payload.ratings.t0468, "brat archetype rated on brat dynamic");
assert.deepEqual(skin.samples.brat.payload.selfLabels, ["archetype:brat"]);

// Label catalog: 9+3+6 grouped by source topic; normalize drops junk.
const pickers = readFileSync(join(root, "app/js/modules/06d2a-identity-pickers.js"), "utf8");
{
  const start = pickers.indexOf("const SX_SELF_LABEL_GROUPS");
  const end = pickers.indexOf("function sxRenderSelfLabels", start);
  assert.ok(start >= 0 && end > start);
  const ctx = { console, sxSelfLabels: {}, droppedKeyRecords: {
    p1: [{ key: "t0423", section: "ratings", kind: "retired",
           value: { brat: 80, sadist: 40, slave: -20, switch: 90 } },
         { key: "t0420", section: "ratings", kind: "retired",
           value: { eros: 60, agape: 10 } }],
  } };
  vm.createContext(ctx);
  vm.runInContext(pickers.slice(start, end) + "\n;globalThis.SX_SELF_LABELS = SX_SELF_LABELS; globalThis.SX_SELF_LABEL_GROUPS = SX_SELF_LABEL_GROUPS;", ctx);
  assert.equal(Object.keys(ctx.SX_SELF_LABELS).length, 18);
  assert.equal(JSON.stringify(ctx.SX_SELF_LABEL_GROUPS.map(g => g.labels.length)), "[9,3,6]");
assert.equal(JSON.stringify(ctx.sxNormalizeSelfLabels(["seat:top", "junk", "seat:top", "love-style:eros"])), '["seat:top","love-style:eros"]');
  // Suggestions: highest positive poles, legacy switch pole skipped,
  // negative never suggested; nothing stored by suggesting.
assert.equal(JSON.stringify(ctx.sxSuggestedSelfLabels("p1")), '["archetype:brat","archetype:sadist","love-style:eros","love-style:agape"]');
  assert.deepEqual(ctx.sxSelfLabels, {}, "suggestion converts nothing");
  ctx.sxSelfLabels.p1 = ["seat:side"];
  assert.equal(ctx.sxSuggestedSelfLabels("p1").length, 0, "no re-suggest once labels chosen");
}

// Import migration archives exact, converts nothing.
{
  const ingest = (readFileSync(join(root, "app/js/modules/06c1a-import-result.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1b-import-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1c-apply-ratings.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c1d-ingest-dispatch.js"), "utf8"));
  const start = ingest.indexOf("function sxMigrateSexProfileLabels");
  const end = ingest.indexOf("\n        // Widget-fit shape migration", start);
  const ctx = { console, window: { SX: {} } };
  vm.createContext(ctx);
  vm.runInContext(ingest.slice(start, end), ctx);
  const profile = { skin: "sexcapades", taxonomyVersion: "2026-12-17.2",
    ratings: { t0423: { brat: 80 }, t0407: { top: 50 }, t0420: { eros: 60 }, t0001: { give: 3 } } };
  const dropped = [];
  ctx.sxMigrateSexProfileLabels(profile, new Set(), [], dropped);
  assert.deepEqual(Object.keys(profile.ratings), ["t0001"]);
  assert.equal(dropped.length, 3);
  assert.ok(dropped.every(d => d.kind === "retired" && d.label));
  assert.equal(profile.selfDeclaredLabels, undefined, "no silent label conversion");
  assert.equal(profile.taxonomyVersion, "2026-12-17.3");
  const post = { skin: "sexcapades", taxonomyVersion: "2026-12-17.3", ratings: { t0423: { brat: 1 } } };
  ctx.sxMigrateSexProfileLabels(post, new Set(), [], []);
  assert.ok(post.ratings.t0423, "post-retirement untouched");
}

// Storage v13 -> v14 same archive.
{
  const storage = (readFileSync(join(root, "app/js/modules/09a-profile-storage-migrations.js"), "utf8") + readFileSync(join(root, "app/js/modules/09b-profile-storage-live.js"), "utf8") + readFileSync(join(root, "app/js/modules/09c-profile-storage-menu.js"), "utf8"));
  const start = storage.indexOf("function migrateStoredProfilePayload");
  const end = storage.indexOf("\n  function readStoredProfilePayload", start);
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext("var PROFILE_STORAGE_VERSION = 18;\n" + storage.slice(start, end), ctx);
  const out = ctx.migrateStoredProfilePayload({ v: 13, profiles: {
    p1: { data: { skin: "sexcapades", taxonomyVersion: "2026-12-17.2",
      ratings: { t0420: { eros: 60 }, t0001: { give: 6 } } }, savedAt: 1 },
  } });
  assert.equal(out.v, 18);
  assert.deepEqual(Object.keys(out.profiles.p1.data.ratings), ["t0001"]);
  assert.equal(out.profiles.p1.data.droppedKeys[0].label, "Erotic love styles");
}

// Export/QR/MCP wiring; labels absent from scoring code.
{
  const share = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb0-profile-serialize.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  assert.match(share, /selfDeclaredLabelsNote: "Self-declared labels/);
  assert.match(share, /selfDeclaredLabels: Array\.isArray\(e\.sl\)/);
  const sync = (readFileSync(join(root, "app/js/modules/06c0a-sync-card-parse-merge.js"), "utf8") + readFileSync(join(root, "app/js/modules/06c0b-sync-card-serialize-converter.js"), "utf8"));
  assert.match(sync, /S\.sl = sxNormalizeSelfLabels/);
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = readFileSync(join(root, "site-tree/public_html/mcp-server/lib.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-oauth.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-setup.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8")
      + "\n" + readFileSync(join(root, "site-tree/public_html/mcp-server/lib-ratings.php"), "utf8");
  assert.match(lib, /CAP_SEX_LABELS_ARCHIVED_TOPICS/);
  assert.match(lib, /cap_is_archived_sex_labels_row\(\$row\)/);
  for (const f of ["05-0-pair-engine.js", "05-compat-a-scribe-dialog.js", "05-compat-b-export-share.js", "05b1b-pair-compute.js", "05b0-score-terms.js"]) {
    const src = readFileSync(join(root, "app/js/modules", f), "utf8");
    assert.ok(!src.includes("sxSelfLabels") && !src.includes("selfDeclaredLabels"),
      `${f}: labels never in scoring/match math`);
  }
}
console.log("profile-labels-gap-topics: PASS");

// Map archetype labels outside Sex + sticky defaults (2026-12-19).
{
  const pickers2 = readFileSync(join(root, "app/js/modules/06d2a-identity-pickers.js"), "utf8");
  assert.match(pickers2, /map-archetype:/, "map archetype label keys");
  assert.match(pickers2, /This map's archetypes/, "archetype picker outside Sex");
  // Role / "I call myself" is ONE dropdown (Jason, 2026-12-19):
  // sex roles only on Sex, archetypes elsewhere, no checkbox list.
  assert.ok(!pickers2.includes("data-self-label"), "no self-label checkbox list");
  assert.match(pickers2, /sxRolePickerSkin/, "picker configured per map");
  assert.match(pickers2, /"sexcapades" !== sxRolePickerSkin/, "sex roles not editable/shown off Sex");
  const profileHtml = readFileSync(join(root, "app/html/04-profile.html"), "utf8");
  assert.ok(!profileHtml.includes("profileSelfLabels"), "checkbox field removed from dialog");
  assert.match(profileHtml, /id="roleFieldLabel">I call myself</, "one field, one name");
  const share2 = (readFileSync(join(root, "app/js/modules/05ca-share-qr-codec.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb0-profile-serialize.js"), "utf8") + readFileSync(join(root, "app/js/modules/05cb-share-export-card.js"), "utf8"));
  assert.match(share2, /roles: "sexcapades" ===/, "sex roles stripped from vanilla exports");
  assert.ok(!pickers2.includes('field.hidden = "sexcapades" !== skin'), "labels no longer Sex-only");
  const about = (readFileSync(join(root, "app/js/modules/06d3a-profile-about-projection.js"), "utf8") + readFileSync(join(root, "app/js/modules/06d3b-local-sample-details.js"), "utf8"));
  assert.match(about, /defaultsSticky: promoteIdentity/, "promote choice stored on save");
  assert.match(about, /promote\.checked = Boolean\(Hy && sxProfileIdentity\(Hy\)/, "promote checkbox restored on open");
  const state = readFileSync(join(root, "app/js/modules/02j-profile-state.js"), "utf8");
  assert.match(state, /defaultsSticky: Boolean\(src\.defaultsSticky\)/, "sticky flag survives identity normalize");
}
console.log("profile-labels-gap-topics: ok");
