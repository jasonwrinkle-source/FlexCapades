const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const fs = require("fs");

// Refactor (2026-12-22): verbatim adjacent chunk splits, same pattern
// as 05b3a/b/c and 06c1a-d. No banner comments inside the chunks, so
// concatenating them in order reproduces the original fragment
// byte-for-byte (build-bundle.py adds its own Module banner, which it
// strips from the pack-reference scan). The sha256 pins below are the
// pre-split originals; a deliberate edit to either fragment must
// update the pin in the same change.
const DIR = "app/js/modules/";
const SCRIBE_CHUNKS = [
  "05ba-scribe-cast-match.js",
  "05bb-scribe-match-data.js",
  "05bc-scribe-prompt-dialog.js",
];
const COMPAT_CHUNKS = [
  "05-compat-a-scribe-dialog.js",
  "05-compat-b-export-share.js",
];

function concat(chunks) {
  return Buffer.concat(chunks.map((c) => fs.readFileSync(DIR + c)));
}
function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
function lineCount(buf) {
  return buf.toString("utf8").split("\n").length - 1;
}

test("original fragments are gone, replaced by chunks", () => {
  assert.ok(!fs.existsSync(DIR + "05b-scribe.js"), "05b-scribe.js still exists");
  assert.ok(!fs.existsSync(DIR + "05-compatibility.js"), "05-compatibility.js still exists");
  for (const c of [...SCRIBE_CHUNKS, ...COMPAT_CHUNKS]) {
    assert.ok(fs.existsSync(DIR + c), c + " missing");
  }
});

test("scribe chunks concatenate byte-identically to old 05b-scribe.js", () => {
  const joined = concat(SCRIBE_CHUNKS);
  assert.strictEqual(lineCount(joined), 1576);
  assert.strictEqual(
    sha256(joined),
    "7f88fe125df11a7519e61684c98dabb5c27da89facfca2dcb54c82593d708917"
  );
  // Order markers: each chunk opens at a top-level boundary.
  const [a, b, c] = SCRIBE_CHUNKS.map((n) => fs.readFileSync(DIR + n, "utf8"));
  assert.ok(a.startsWith('        const Oc = e.byId("scribeDialog");'));
  assert.ok(b.startsWith("        function sxCastMatchData(e, t, sxSettings) {"));
  assert.ok(c.startsWith("        function sxBuildScribePrompt(precomputed) {"));
  assert.ok(c.endsWith("        window.SX.sxMapTalkOpName = sxMapTalkOpName;\n\n"));
  // Shared-state declarations stay in the first chunk (pack transform
  // rewrites them in place; they must remain in SCRIBE_PARTS).
  assert.ok(a.includes("        const Bc = e.byId("));
  assert.ok(b.includes('        let scribeMode = "porn";'));
});

test("compat chunks concatenate byte-identically to old 05-compatibility.js", () => {
  const joined = concat(COMPAT_CHUNKS);
  assert.strictEqual(lineCount(joined), 1352);
  assert.strictEqual(
    sha256(joined),
    "aa03d295152ebc4da92c804bb1fea8b6c173bb36dc307d9ec9c96cbaf41293f8"
  );
  const [a, b] = COMPAT_CHUNKS.map((n) => fs.readFileSync(DIR + n, "utf8"));
  assert.ok(a.startsWith("        function sxMintPairGroup(pairOp) {"));
  assert.ok(b.startsWith("        // F8 companion note (sharing-sync refactor):"));
  assert.ok(b.includes("        async function sxRenderExportMap(t, n, i = {}) {"));
  assert.ok(!a.includes("function sxRenderExportMap"));
});

// Refactor (2026-12-22, build 1322 lineage): same verbatim adjacent
// chunk split for skin-loader/03 (build-bundle.py joins skin-loader/
// in sorted filename order, so 03a/03b/03c sort after 02-* and before
// 04-*), 05b4, and 02n (02na/02nb sort after the existing 02n1-02n4
// siblings). Pins are the pre-split originals.
const LOADER_CHUNKS = [
  "app/js/skin-loader/03a-hostname-taxonomy-apply.js",
  "app/js/skin-loader/03b-scribe-setter-panels-chips.js",
  "app/js/skin-loader/03c-sample-roster-stack-menus.js",
];
const CARTO_CHUNKS = [
  "app/js/modules/05b4a-cartography-scope-start.js",
  "app/js/modules/05b4b-cartography-answer-lookback.js",
];
const CASCADE_CHUNKS = [
  "app/js/modules/02na-deknotter-cascade-setup.js",
  "app/js/modules/02nb-deknotter-cascade-shrink-finish.js",
];
function concatPaths(paths) {
  return Buffer.concat(paths.map((c) => fs.readFileSync(c)));
}

test("loader/carto/cascade originals are gone, replaced by chunks", () => {
  assert.ok(!fs.existsSync("app/js/skin-loader/03-taxonomy-loader-layout.js"));
  assert.ok(!fs.existsSync(DIR + "05b4-conversational-cartography.js"));
  assert.ok(!fs.existsSync(DIR + "02n-deknotter-cascade.js"));
  for (const c of [...LOADER_CHUNKS, ...CARTO_CHUNKS, ...CASCADE_CHUNKS]) {
    assert.ok(fs.existsSync(c), c + " missing");
  }
  // skin-loader join is sorted-filename order: chunks must sort
  // between 02-* and 04-*.
  const loaderDir = fs.readdirSync("app/js/skin-loader").filter((f) => f.endsWith(".js")).sort();
  assert.deepStrictEqual(
    loaderDir.filter((f) => f.startsWith("03")),
    ["03a-hostname-taxonomy-apply.js", "03b-scribe-setter-panels-chips.js", "03c-sample-roster-stack-menus.js"]
  );
  assert.ok(loaderDir.indexOf("02-samples-rosters.js") < loaderDir.indexOf("03a-hostname-taxonomy-apply.js"));
  assert.ok(loaderDir.indexOf("03c-sample-roster-stack-menus.js") < loaderDir.indexOf("04-domain-terms-skinning.js"));
});

test("loader chunks concatenate byte-identically to old 03-taxonomy-loader-layout.js", () => {
  const joined = concatPaths(LOADER_CHUNKS);
  assert.strictEqual(lineCount(joined), 1724);
  assert.strictEqual(
    sha256(joined),
    "edccbeb71e24c4cd22713c736ba4ff2bb6489b3c5ea0a23a9b48f6ab5cc7aa5f"
  );
  const [a, b, c] = LOADER_CHUNKS.map((n) => fs.readFileSync(n, "utf8"));
  assert.ok(b.startsWith("  var scribePanelOriginal = null;\n  function setScribe(scribe) {"));
  assert.ok(c.startsWith("  function rebuildSampleMenu(samples) {"));
  assert.ok(!a.includes("function rebuildSampleMenu"));
});

// Pin updated 2026-12-22: 05b4a header comment corrected for the
// talk pack (+2 lines); body unchanged.
test("carto chunks concatenate byte-identically to old 05b4-conversational-cartography.js", () => {
  const joined = concatPaths(CARTO_CHUNKS);
  assert.strictEqual(lineCount(joined), 1007);
  assert.strictEqual(
    sha256(joined),
    "5d7d783cee8175a695f3a467f185834164953058ce9cad2b583290b1aa14c6b3"
  );
  const [a, b] = CARTO_CHUNKS.map((n) => fs.readFileSync(n, "utf8"));
  assert.ok(b.startsWith("    // The user answers the current question."));
  assert.ok(b.includes("    function sxCartographyAnswer(text) {"));
  assert.ok(!a.includes("function sxCartographyAnswer"));
  assert.ok(b.endsWith("})();\n"));
});

test("cascade chunks concatenate byte-identically to old 02n-deknotter-cascade.js", () => {
  const joined = concatPaths(CASCADE_CHUNKS);
  assert.strictEqual(lineCount(joined), 1079);
  assert.strictEqual(
    sha256(joined),
    "827dd6a3e7e4c39f1f694fede3990552f582c0575edc16f8e30705d238527603"
  );
  const [a, b] = CASCADE_CHUNKS.map((n) => fs.readFileSync(n, "utf8"));
  // Single async function split inside its try block at the F4 STEP 4
  // section boundary; neither chunk parses alone, concat identity is
  // the proof.
  assert.ok(a.startsWith("        async function dkRunCascade(branchName, opts) {"));
  assert.ok(b.startsWith("                // F4 STEP 4 - onset setup"));
  assert.ok(b.includes("await stepShrinkLadders("));
  assert.ok(!a.includes("stepShrinkLadders"));
});

// Next-tier batch (2026-12-22, superseding build 1322): six more
// verbatim adjacent chunk splits, same pattern and pins.
const NEXT_TIER = [
  ["03a1-midline-energy.js", 1197,
    "7b52974624a8806f4537e0fdd5a1060392bcdd7f0e6178ffb4b0fb6dce667b22",
    ["03a1a-midline-energy-eval.js", "03a1b-scc-geometry-build-reprice.js"]],
  ["05b2-scribe-prompts.js", 1177,
    "274d303e4950f511d3f540c0ccef4ed9514b0127b6e0ce912f7f6a5b52e42c3f",
    ["05b2a-scribe-pole-encounter-text.js", "05b2b-scribe-composers-match-data.js",
     "05b2c-scribe-research-finishers.js"]],
  ["06b-fetlife-importer.js", 1182,
    "5199979a9310f1aae6204d7561a5515f6171214d03afcd1e7a5fc722f3906f24",
    ["06ba-fetlife-alias-editor.js", "06bb-fetlife-pipeline.js"]],
  // Export-pack split (2026-12-22): serializers moved verbatim out
  // of 05cb into core 05cb0 (+7-line header, order 05ca+05cb0+05cb),
  // so this pin is the post-split concatenation, not old 05c.
  ["05c-share-qr.js", 1189,
    "8b1dce6b3dfe67b90cef8c83a2b143e2c4b5838721c669bf8511cf5685046c01",
    ["05ca-share-qr-codec.js", "05cb0-profile-serialize.js",
     "05cb-share-export-card.js"]],
  ["06a-export-renderers.js", 1021,
    "86afc512faa31d8cd84d781841a12fb89e2e50424df043d35000b57c00be039e",
    ["06aa-export-pdf-png.js", "06ab-export-card-hypermap.js"]],
];

test("next-tier originals are gone, replaced by chunks", () => {
  for (const [orig, , , chunks] of NEXT_TIER) {
    assert.ok(!fs.existsSync(DIR + orig), orig + " still exists");
    for (const c of chunks) assert.ok(fs.existsSync(DIR + c), c + " missing");
  }
});

// Deknotter cascade pack carve (2026-12-22): the 06e chunks no
// longer concatenate to the old 06e-kinktest-routes.js - the
// deknotter API object moved verbatim out of 06eb/06ec into the
// lazy pack part 02n5-deknotter-api.js, leaving a pre-load stub in
// 06eb and the boot remainder in 06ec. Pin the new locations
// instead of the superseded byte-identity.
test("deknotter API lives in 02n5 pack part, stub in 06eb, boot in 06ec", () => {
  assert.ok(!fs.existsSync(DIR + "06e-kinktest-routes.js"));
  const pack = fs.readFileSync(DIR + "02n5-deknotter-api.js", "utf8");
  const eb = fs.readFileSync(DIR + "06eb-layout-api-deknotter-fit.js", "utf8");
  const ec = fs.readFileSync(DIR + "06ec-deknotter-autofit-boot.js", "utf8");
  assert.ok(pack.includes("window.SX.SEXCAPADES_LAYOUT_API.deknotter = {"));
  assert.ok(pack.includes("window.SX.SEXCAPADES_LAYOUT_API.anneal = window.SX.SEXCAPADES_LAYOUT_API.deknotter;"));
  for (const m of ["begin(e)", "applyPhase(e, t)", "shrinkKinksToLabel(branch)",
                   "autofitMeasure(branches)", "computeAutofitPatch(branches)",
                   "measureCloud(branch, adjacent)", "run(branch, opts)"]) {
    assert.ok(pack.includes(m), "02n5 missing " + m);
    assert.ok(!eb.includes(m) && !ec.includes(m), m + " still in core chunks");
  }
  assert.ok(eb.includes("__sxPackStub"), "06eb carries the pre-load stub");
  assert.ok(eb.includes("sxLoadDeknotter"), "stub loads the pack");
  assert.ok(ec.startsWith("        }, window.SX.SEXCAPADES_LAYOUT_API.anneal="),
    "06ec starts at the layout-API close / anneal alias");
});

for (const [orig, lines, pin, chunks] of NEXT_TIER) {
  test(`chunks concatenate byte-identically to old ${orig}`, () => {
    const joined = concat(chunks);
    assert.strictEqual(lineCount(joined), lines);
    assert.strictEqual(sha256(joined), pin);
  });
}

// Remaining-tier batch (2026-12-22, superseding build 1333): nineteen
// more verbatim adjacent chunk splits — bootstrap/profile/feature
// modules, sorted-join part directories, and CSS components. Same
// pattern: no banners inside chunks, concatenation byte-identical to
// the pre-split original (build joins add only banner comments).
const REMAINING_TIER = [
  ["app/js/modules/05b1a-sync-metrics.js", 1108,
    "002d8378d5bbede743101a4f7f1ba4627933d021deaead40c870dc7378afa137",
    ["app/js/modules/05b1aa-sync-metrics-normalize-pole-match.js",
     "app/js/modules/05b1ab-sync-metrics-group-play-reveal.js"]],
  ["app/js/modules/03d-outline.js", 1078,
    "6179facc09dd18604b7737d0f6d5c33696b2bc3999fbf45d6163b856ed26a332",
    ["app/js/modules/03da-outline-drag-profile-load.js",
     "app/js/modules/03db-outline-search-tooltip-tabs.js"]],
  ["app/js/modules/03d5-outline-render.js", 1056,
    "1a26881d06e08a9c98f20ec8d2dfc5ea2a67d9c1e29f80379e6932afb530cc1b",
    ["app/js/modules/03d5a-outline-render-guided-hotlist.js",
     "app/js/modules/03d5b-outline-render-open-close-tooltip-arm.js"]],
  ["app/js/modules/03d0-outline-state.js", 999,
    "73e557f6afc7d3bf93af13da1229112a2cef188f850d4b0af3f87375caa52160",
    ["app/js/modules/03d0a-outline-state-hotlist-guided-ladder.js",
     "app/js/modules/03d0b-outline-state-progress-milestones-tabs.js"]],
  ["app/js/modules/02c-layout-solver.js", 988,
    "879cdcdae1c573a64d1bf0dde7d7c260958942fc20dbd6acf96c86de1e174064",
    ["app/js/modules/02ca-layout-solver-spoke-collision-relief.js",
     "app/js/modules/02cb-layout-solver-footprints-branch-order.js"]],
  ["app/js/modules/03e4-paint-generator.js", 938,
    "7c16bfcebd1786dd97659ab26a1d670b726d2293bfef4968996b0c1ddcb49a46",
    ["app/js/modules/03e4b-paint-generator-tapers-markup-build.js",
     "app/js/modules/03e4c-paint-generator-splice-settle-stacks.js"]],
  ["app/js/modules/06d3-profile-about.js", 1077,
    "56f6695af7bfd89c0adada3a95fe4d0199abc00564628375f821d49640199351",
    ["app/js/modules/06d3a-profile-about-projection.js",
     "app/js/modules/06d3b-local-sample-details.js"]],
  // Pin updated 2026-12-22: sxOpenProfileExport gained the
  // export-pack load gate (+16 lines in 06d1a); Setter paste
  // field gained the talk-pack cold-path catch-up (+45 in 06d1b).
  ["app/js/modules/06d1-export-dialog.js", 1104,
    "954c07b2e5491bd65b747c12848821e1c138a9fcb88cc1071cd537158633b9b5",
    ["app/js/modules/06d1a-export-dialog-opener.js",
     "app/js/modules/06d1b-export-pasteback-viewer-crop.js"]],
  ["app/js/modules/06c0-sync-card.js", 999,
    "784be1e5711aa07accda344a9ebf89f969404be220dc47e3592590999be27d1c",
    ["app/js/modules/06c0a-sync-card-parse-merge.js",
     "app/js/modules/06c0b-sync-card-serialize-converter.js"]],
  ["app/js/modules/06d-profile-sheet.js", 929,
    "279f2154565696fa29e77e17119471774c0eaf2615d6077171a4efa6b70c86aa",
    ["app/js/modules/06da-profile-sheet-menus-records.js",
     "app/js/modules/06db-profile-sheet-legacy-tabs.js"]],
  ["app/js/modules/10e0-neg-guide-esign.js", 1024,
    "46d9605da1174f436d3f04c5abb109c05c2fec7d43bba5430a6e57ea034cc55d",
    ["app/js/modules/10e0a-neg-guide-generate.js",
     "app/js/modules/10e0b-neg-guide-esign-forms.js"]],
  ["app/js/modules/10f-guided-socratic.js", 919,
    "7be2702cf236a4f17b000924c805bd2a6bafcf43e8e4537f977e50c5c2bf078c",
    ["app/js/modules/10fa-guided-socratic-encounter.js",
     "app/js/modules/10fb-guided-socratic-synthesis-ui.js"]],
  ["app/js/modules/08-ui-wiring.js", 898,
    "a3c26145a91fc233a3e6690749be5fc582385355984025a919ad8a3d75e6f5d3",
    ["app/js/modules/08a-ui-wiring-gates-fetlife-editor.js",
     "app/js/modules/08b-ui-wiring-fetlife-table-observers.js"]],
  ["app/css/components/01b-variables-base.css", 2164,
    "4ac3a41b68db63a03528d873457aad98ed53f3761151628b4a5c890cef8fe0ba",
    ["app/css/components/01ba-variables-shell-profile-export.css",
     "app/css/components/01bb-file-profile-converter-setter.css",
     "app/css/components/01bc-setter-outputs-map-outline.css",
     "app/css/components/01bd-ondeck-outline-profile-chips.css"]],
  ["app/css/components/03-scene-sentinel-layout-editor.css", 923,
    "c08bd0d599175fad0e2414c709c7ec449c2d10ecf4802584d53479138d2935b4",
    ["app/css/components/03a-sentinel-gibberwear-layout-editor.css",
     "app/css/components/03b-room-drawers-respond-consent.css"]],
  ["app/js/layout-editor/04-metrics-engine.js", 1143,
    "b146561db23ddbdd456f0b25df13c676bda01d61aca94f823d3005eb20152f01",
    ["app/js/layout-editor/04a-metrics-registry-geometry.js",
     "app/js/layout-editor/04b-metrics-overlap-overlay-scores.js"]],
  ["app/js/scene-sentinel/02-watch-link.js", 917,
    "425c6ead6a1615560bd2bf13779e417589a45c0126e7009a029a86b2c810542d",
    ["app/js/scene-sentinel/02a-watch-journal-drawers.js",
     "app/js/scene-sentinel/02b-watch-mic-ble-link.js"]],
  ["app/js/scene-sentinel/03-guide.js", 950,
    "f3efc86719e8c564f2cda91a270b5e7d114be75999d19600775250d1e3e93836", // pin updated 2026-12-25 item 24 cued playback
    ["app/js/scene-sentinel/03a-guide-parse-playback.js",
     "app/js/scene-sentinel/03b-guide-hotswap-import-boot.js"]],
  ["app/js/skin-loader/05-roster-freemium.js", 739,
    "5cbb3599c82d5ddb89000bf94e5fca6990eb076e2cc26f4b517d5b08ce0bcc9e",
    ["app/js/skin-loader/05a-roster-freemium-gates.js",
     "app/js/skin-loader/05b-roster-patreon-oauth-ui.js"]],
];

test("remaining-tier originals are gone, replaced by chunks", () => {
  for (const [orig, , , chunks] of REMAINING_TIER) {
    assert.ok(!fs.existsSync(orig), orig + " still exists");
    for (const c of chunks) assert.ok(fs.existsSync(c), c + " missing");
  }
  // Sorted-join directories: chunks must occupy the original's slot.
  const css = fs.readdirSync("app/css/components").filter((f) => f.endsWith(".css")).sort();
  assert.deepStrictEqual(css.slice(0, 6), [
    "01-fonts.css",
    "01ba-variables-shell-profile-export.css",
    "01bb-file-profile-converter-setter.css",
    "01bc-setter-outputs-map-outline.css",
    "01bd-ondeck-outline-profile-chips.css",
    "02-hypermap-boot-pill.css",
  ]);
  assert.ok(css.indexOf("03a-sentinel-gibberwear-layout-editor.css") >
    css.indexOf("02-hypermap-boot-pill.css"));
  assert.ok(css.indexOf("03b-room-drawers-respond-consent.css") <
    css.indexOf("04-header-navigation-skins.css"));
  const sentinel = fs.readdirSync("app/js/scene-sentinel").filter((f) => f.endsWith(".js")).sort();
  assert.deepStrictEqual(sentinel, [
    "01-checkin.js", "02a-watch-journal-drawers.js", "02b-watch-mic-ble-link.js",
    "03a-guide-parse-playback.js", "03b-guide-hotswap-import-boot.js",
  ]);
});

for (const [orig, lines, pin, chunks] of REMAINING_TIER) {
  test(`chunks concatenate byte-identically to old ${orig}`, () => {
    const joined = concatPaths(chunks);
    assert.strictEqual(lineCount(joined), lines);
    assert.strictEqual(sha256(joined), pin);
  });
}
