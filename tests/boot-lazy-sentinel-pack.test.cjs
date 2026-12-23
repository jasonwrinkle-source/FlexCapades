// Boot-bundle lazy packs (Jason, 2026-12-20): Sentinel room modules
// ship in data-sentinel.js, not the boot script; load on room intent
// only (2026-12-22: no idle prefetch, no SW precache); failure
// degrades with retry. Trigger behavior: lazy-pack-triggers.test.cjs.
const assert = require("node:assert");
const { readFileSync, existsSync } = require("node:fs");

const boot = readFileSync("app/data/data-bootstrap.js", "utf8");
assert.ok(existsSync("app/data/data-sentinel.js"), "data-sentinel.js emitted");
const pack = readFileSync("app/data/data-sentinel.js", "utf8");
for (const part of ["10h0-sentinel-helpers.js", "10h1-sentinel-door.js",
  "10h2-sentinel-agenda.js", "10h3-sentinel-receipt.js",
  "10h4-conversational-ledger.js", "10h-sentinel-room.js"]) {
  assert.ok(pack.includes(`/* --- Module: ${part} --- */`), `pack carries ${part}`);
  assert.ok(!boot.includes(`/* --- Module: ${part} --- */`), `boot excludes ${part}`);
}
assert.ok(boot.length < 4000000, `boot script shrank (got ${boot.length})`);

const loader = readFileSync("app/js/modules/01c-feature-loader.js", "utf8");
assert.match(loader, /sxLoadSentinel = function\(\) \{\s*return __sxLoadPackFile\("sentinel", "data-sentinel\.js"\)/);
assert.match(loader, /view === "safety"\) \{[\s\S]{0,300}loadRoomSurface/,
  "Session tap is real intent, loads pack");
assert.ok(!/view === "safety" \|\| view === "scout"/.test(loader),
  "safety/scout split: Stager tap is not unconditional room intent");
assert.match(loader, /view === "scout"[\s\S]{0,900}scoutConn\.saveData[\s\S]{0,200}deviceMemory <= 2[\s\S]{0,200}sxLoadSentinel/,
  "loader-side Stager preload respects saveData and low-memory");
assert.match(loader, /room=\[\^&\]\+/, "room-join fragment intent");
assert.match(loader, /addEventListener\("hashchange"/, "QR while open re-checks");
assert.ok(!loader.includes("requestIdleCallback"), "no idle prefetch");
assert.ok(!loader.includes("kickFeatures"), "no first-interaction kick");
// Pack failure resets the cached promise so the next intent retries.
assert.match(loader, /__sxPackPromises\[name\] = null;/);

const viewNav = readFileSync("app/js/view-nav/02-view-menu.js", "utf8");
assert.match(viewNav, /sxLoadSentinel\(\)\.then/, "Sentinel open loads pack");
assert.match(viewNav, /The room could not be loaded\. Check your connection, then reopen Sentinel to retry\./,
  "failure named with retry");

const importer = (readFileSync("app/js/modules/06ca-fetlife-stage.js", "utf8") + readFileSync("app/js/modules/06cb-qr-import.js", "utf8") + readFileSync("app/js/modules/06cc-sentinel-share.js", "utf8") + readFileSync("app/js/modules/06cd-import-dispatch.js", "utf8"));
assert.ok(!/sxSentinelRoom && window\.__sxLoadFeatures/.test(importer),
  "importer loads sentinel pack, not features, for the room API");
assert.match(importer, /sxLoadSentinel\(\)/);

const interview = readFileSync("app/js/modules/05b5-interview-me.js", "utf8");
assert.match(interview, /!room && window\.SX && window\.SX\.sxLoadSentinel/,
  "Interview Me cold click loads pack before fallback");

const build = readFileSync("app/data/build-bundle.py", "utf8");
assert.match(build, /SENTINEL_PARTS = \{/);
assert.match(build, /"data-sentinel\.js"/);
for (const f of ["packaging-scripts/check-bundle-freshness.py",
  "packaging-scripts/package-deploy.py"]) {
  assert.ok(readFileSync(f, "utf8").includes("data-sentinel.js"), `${f} lists pack`);
}

// --- YoBiche FAIL fixes (2026-12-20): one assertion per blocker ---
const about = (readFileSync("app/js/modules/06d3a-profile-about-projection.js", "utf8") + readFileSync("app/js/modules/06d3b-local-sample-details.js", "utf8"));
assert.ok(!about.includes("__sxLoadFeatures"),
  "Profile About never loads the features pack for room/importer APIs");
assert.match(about, /sxLoadSentinel\(\)\s*\.then\(\(\) => sxRenderDeviceAuth\(profileUuid, true\)\)/,
  "About device-auth loads sentinel pack, retries once");
assert.match(about, /sxLoadImporters\(\)\.then\(\(\) => window\.SX\.sxQrAuthenticate/,
  "About QR-auth loads importer pack");
assert.match(loader, /loaded without registering its API/,
  "hollow sentinel load rejects and resets the cached promise");
assert.ok(!/signDeviceAuth[\s\S]{0,200}__sxLoadFeatures/.test(importer),
  "06c QR-auth loads sentinel pack for signDeviceAuth");
assert.match(interview, /Room-registered check/,
  "Interview Me checks room registration after pack load");
assert.match(interview, /__sxInterviewMeOpening/,
  "Interview Me double-tap cannot open a double room");
const stager = (readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));
assert.match(stager, /function queueRoomTap\(btn\)/,
  "first-open room tap is queued, not lost");
assert.ok(!stager.includes("Room tools are still loading"),
  "no lost-tap status remains in Stager room actions");
assert.match(viewNav, /__stagerConn\.saveData/,
  "Stager preload respects saveData");
assert.match(viewNav, /stewardLoads\.push\(window\.SX\.sxLoadSentinel\(\)\)/,
  "queued Steward intent waits for the sentinel pack too");
assert.ok(!readFileSync("packaging-scripts/package-deploy.py", "utf8")
  .includes('"data-bootstrap.js", "data-sentinel.js"'),
  "SW precache manifest excludes the sentinel pack (packaging)");
assert.ok(!build.includes('"data-sentinel.js",\n    "unrated-map-template.js"'),
  "SW precache manifest excludes the sentinel pack (bundle build)");
const gitignore = readFileSync(".gitignore", "utf8");
assert.ok(gitignore.includes("/app/data/data-sentinel.js"), "pack gitignored");
assert.ok(gitignore.includes("hosted/app-assets/data-sentinel.js"),
  "hosted pack mirror gitignored");

assert.match(importer, /CAPAUTH1:[\s\S]{0,600}await window\.SX\.sxLoadSentinel\(\)[\s\S]{0,400}verifyDeviceAuth/,
  "06c CAPAUTH verify loads sentinel pack before judging the code");
assert.ok(!importer.includes("__sxLoadFeatures"),
  "06c never loads the features pack for room APIs");
assert.match(importer, /!roomApi \|\| !roomApi\.signDeviceAuth/,
  "06c QR-auth guards signing API after pack load");
assert.match(loader, /__sxPackPromises\[name\] = null;\s*\n\s*var hollow/,
  "hollow load clears cached promise so next intent retries");
assert.match(stager, /btn\.click\(\)/,
  "queued first-open tap replays after pack load");
assert.match(viewNav, /navigator\.deviceMemory && navigator\.deviceMemory <= 2/,
  "Stager preload also respects low-memory");

console.log("PASS: boot-lazy-sentinel-pack.test.cjs");
