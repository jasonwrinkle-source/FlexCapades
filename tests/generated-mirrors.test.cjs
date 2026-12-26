// Slice C+F (2026-12-25, refactor Phase 1): tracked hosted mirrors
// are build-generated. Generated sets must equal their source sets
// byte-for-byte, retired vendor aliases must stay absent, and the
// built app.css must carry no embedded data:font (slice F residue:
// the tracked built app.css with 16 base64 fonts is untracked; the
// CSS source references external url(fonts/*.woff2) files).
require("./helpers/ensure-bundles.cjs");
const fs = require("fs");
const assert = require("assert");
const path = require("path");

const ROOT = path.join(__dirname, "..");

function walk(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, base));
    else out.push(path.relative(base, p));
  }
  return out.sort();
}

function assertMirror(srcRel, dstRel) {
  const src = path.join(ROOT, srcRel);
  const dst = path.join(ROOT, dstRel);
  assert(fs.existsSync(dst), `generated mirror missing: ${dstRel} (run build)`);
  const srcFiles = walk(src);
  const dstFiles = walk(dst);
  assert.deepStrictEqual(dstFiles, srcFiles,
    `${dstRel} file set == ${srcRel} file set`);
  for (const rel of srcFiles) {
    assert(fs.readFileSync(path.join(src, rel))
      .equals(fs.readFileSync(path.join(dst, rel))),
      `${dstRel}/${rel} byte-identical to ${srcRel}/${rel}`);
  }
  return srcFiles.length;
}

const counts = {
  citations: assertMirror("app/data/citations",
    "site-tree/public_html/hosted/data/citations"),
  images: assertMirror("app/images",
    "site-tree/public_html/hosted/images"),
  assetsData: assertMirror("site-tree/public_html/assets/data",
    "site-tree/public_html/hosted/assets/data"),
};
assert(counts.citations >= 37, "citations mirror substantial");
assert(counts.images >= 479, "hosted/images includes moved emblems/QRs");

// Legacy vendor dirs: exact generated sets from app/vendor.
function assertVendor(dstRel, expected) {
  const dst = path.join(ROOT, dstRel);
  assert.deepStrictEqual(fs.readdirSync(dst).sort(), [...expected].sort(),
    `${dstRel} exact generated set`);
  for (const name of expected) {
    assert(fs.readFileSync(path.join(ROOT, "app/vendor", name))
      .equals(fs.readFileSync(path.join(dst, name))),
      `${dstRel}/${name} byte-identical to app/vendor/${name}`);
  }
}
assertVendor("site-tree/public_html/assets/vendor",
  ["jspdf.umd.min.js", "svg2pdf.umd.min.js"]);
assertVendor("site-tree/public_html/hosted/assets/vendor",
  ["jspdf.umd.min.js", "svg2pdf.umd.min.js", "qrcode.min.js"]);

// Retired aliases: html2canvas.min.js was byte-identical svg2pdf,
// qrcode-local.js/qrcode.bundle.js headerless older qrcode copies.
for (const retired of [
  "site-tree/public_html/assets/vendor/html2canvas.min.js",
  "site-tree/public_html/assets/vendor/qrcode-local.js",
  "site-tree/public_html/hosted/assets/vendor/html2canvas.min.js",
  "site-tree/public_html/hosted/assets/vendor/qrcode-local.js",
  "site-tree/public_html/hosted/assets/qrcode.bundle.js",
]) {
  assert(!fs.existsSync(path.join(ROOT, retired)),
    `retired vendor alias absent: ${retired}`);
}

// Slice F: built app.css references external fonts only.
const css = fs.readFileSync(path.join(ROOT, "app/css/app.css"), "utf8");
assert(!css.includes("data:font"), "built app.css has no data:font");
const fontRefs = [...new Set(
  [...css.matchAll(/url\(fonts\/([^)]+)\)/g)].map((m) => m[1]))];
assert(fontRefs.length >= 16, `external font refs: ${fontRefs.length}`);
for (const name of fontRefs) {
  const p = path.join(ROOT, "app/css/fonts", name);
  assert(fs.existsSync(p), `referenced font exists: ${name}`);
  assert.strictEqual(fs.readFileSync(p).subarray(0, 4).toString("latin1"),
    "wOF2", `font magic wOF2: ${name}`);
}

console.log("generated-mirrors PASS", JSON.stringify(counts),
  `fonts=${fontRefs.length}`);
