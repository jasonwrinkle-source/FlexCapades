// Boot-bundle lazy packs (Jason, 2026-12-20): Sentinel room modules
// ship in data-sentinel.js, not the boot script; load on room intent
// or idle prefetch; failure degrades with retry.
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
assert.match(loader, /view === "safety" \|\| view === "scout"/, "view intent preloads");
assert.match(loader, /room=\[\^&\]\+/, "room-join fragment intent");
assert.match(loader, /addEventListener\("hashchange"/, "QR while open re-checks");
assert.match(loader, /requestIdleCallback\(run, \{ timeout: 8000 \}\)/, "idle prefetch");
assert.match(loader, /conn\.saveData/, "data-saver skips prefetch");
assert.match(loader, /deviceMemory <= 2/, "low-memory skips prefetch");
// Pack failure resets the cached promise so the next intent retries.
assert.match(loader, /__sxPackPromises\[name\] = null;/);

const viewNav = readFileSync("app/js/view-nav/02-view-menu.js", "utf8");
assert.match(viewNav, /sxLoadSentinel\(\)\.then/, "Sentinel open loads pack");
assert.match(viewNav, /The room could not be loaded\. Check your connection, then reopen Sentinel to retry\./,
  "failure named with retry");

const importer = readFileSync("app/js/modules/06c-converter-pipeline.js", "utf8");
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
console.log("PASS: boot-lazy-sentinel-pack.test.cjs");
