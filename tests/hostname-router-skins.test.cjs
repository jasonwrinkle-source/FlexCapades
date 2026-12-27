// Hostname router must cover every catalog skin prefix (2026-12-25:
// responsa.capades.io fell through to picker when catalog script failed;
// fallback list had only 18 of 37 prefixes, 15 manifests missing).
const fs = require("fs"), assert = require("assert");
const cat = fs.readFileSync("app/js/skin-catalog.js", "utf8");
const prefixes = [...cat.matchAll(/prefix: "([^"]+)"/g)].map(m => m[1]);
assert(prefixes.length >= 37, prefixes.length);
const idx = fs.readFileSync("site-tree/public_html/index.html", "utf8");
const staged = [...cat.matchAll(/prefix: "([^"]+)"[^}]*staged: true/g)].map(m => m[1]);
for (const p of prefixes) {
  if (staged.includes(p)) {
    // Nonpublic staging: no router fallback, no manifest — direct host
    // is 503 (.htaccess), picker-invisible until release clears.
    assert(!idx.includes(p + ": 1") && !idx.includes('"' + p + '": 1'), "staged prefix in router fallback " + p);
    assert(!fs.existsSync("site-tree/public_html/manifests/" + p + ".json"), "staged manifest exists " + p);
    continue;
  }
  assert(idx.includes(p + ": 1") || idx.includes('"' + p + '": 1'), "router fallback missing " + p);
  const mf = "site-tree/public_html/manifests/" + p + ".json";
  assert(fs.existsSync(mf), "manifest missing " + mf);
  JSON.parse(fs.readFileSync(mf, "utf8"));
}
const ht = fs.readFileSync("site-tree/public_html/.htaccess", "utf8");
assert(ht.includes("^([a-z-]+)\\.capades\\.io$"), "manifest rewrite must allow hyphenated prefixes");
console.log("hostname-router-skins: PASS", prefixes.length, "prefixes");
