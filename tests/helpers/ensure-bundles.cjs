// Generated bundles are not tracked in git (2026-12-16). Tests that
// read a built bundle require this first: if any primary output is
// missing (fresh clone), run the one build command once. A lock
// directory serializes parallel test files so two builds never write
// the same outputs at once. Present-but-stale bundles are the
// freshness checker's job (packaging-scripts/check-bundle-freshness.py
// proves determinism; packaging always rebuilds).
const { existsSync, mkdirSync, rmdirSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const PRIMARY = [
    "app/data/data-bootstrap.js", "app/data/sex-tables.js",
    "app/data/data-features.js", "app/data/data-scribe.js",
    "app/data/data-importers.js", "app/data/data-sentinel.js",
    "app/data/data-talk.js", "app/data/data-deknotter.js",
    "app/data/data-export.js",
    "app/js/layout-editor.js", "app/js/skin-loader.js",
    "app/js/view-nav.js", "app/js/scene-sentinel.js",
    "app/js/docs-skin.js", "app/css/app.css",
    "app/sexcapades-5.0.html",
    // Slice C mirrors (2026-12-25): hosted citations/images are
    // generated now, so a fresh clone must build before tests that
    // read them (mcp-citations, generated-mirrors).
    "site-tree/public_html/hosted/data/citations/sexcapades.json",
    "site-tree/public_html/hosted/images/avatar-anon.webp",
    "site-tree/public_html/hosted/assets/data/popularity.json",
];
const missing = () => PRIMARY.some((f) => !existsSync(path.join(ROOT, f)));

if (missing()) {
    const lock = path.join(ROOT, ".bundle-build-lock");
    let waited = 0;
    for (;;) {
        try { mkdirSync(lock); break; }
        catch (e) {
            if (e.code !== "EEXIST") throw e;
            if (!missing()) break; // another test file built them
            if (++waited > 600) throw new Error("bundle build lock stuck");
            execFileSync(process.execPath, ["-e", "setTimeout(()=>{},100)"]);
        }
    }
    try {
        if (missing()) {
            const { pythonBin } = require("./shared.cjs");
            execFileSync(pythonBin(), ["app/data/build-bundle.py"],
                         { cwd: ROOT, stdio: "inherit" });
        }
    } finally {
        try { rmdirSync(lock); } catch (e) { /* already released */ }
    }
}
