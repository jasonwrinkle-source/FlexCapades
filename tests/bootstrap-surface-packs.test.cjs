// Bootstrap surface packs (2026-12-22): talk / deknotter / export
// carved out of data-bootstrap.js as intent-only A2 packs.
// Pins: pack membership in build-bundle, moved bodies absent from
// bootstrap and present in their pack, serializers stay core,
// registration markers, hash-gated sxImportShareHash stub, and
// bootstrap gzip materially below the 939KB pre-split size.
// Requires a fresh build (packaging runs build-bundle first).
const assert = require("node:assert");
const { readFileSync, existsSync } = require("node:fs");
const { gzipSync } = require("node:zlib");
const vm = require("node:vm");

const build = readFileSync("app/data/build-bundle.py", "utf8");
for (const [list, parts] of [
  ["TALK_PARTS", ["05b0b-prompt-core.js", "05b3a-zero-profile-selection.js",
    "05b3b-zero-profile-pasteback-parse.js",
    "05b3c-zero-profile-pending-write.js",
    "05b4a-cartography-scope-start.js",
    "05b4b-cartography-answer-lookback.js", "05b5-interview-me.js"]],
  ["DEKNOTTER_PARTS", ["02n1-deknotter-diagnostics.js",
    "02n2-deknotter-solver.js", "02n3-cascade-steps.js",
    "02n4-cascade-shrink.js", "02na-deknotter-cascade-setup.js",
    "02nb-deknotter-cascade-shrink-finish.js", "02n5-deknotter-api.js"]],
  ["EXPORT_PARTS", ["05ca-share-qr-codec.js", "05cb-share-export-card.js",
    "06aa-export-pdf-png.js", "06ab-export-card-hypermap.js"]],
]) {
  const start = build.indexOf(list + " = [");
  assert.ok(start >= 0, list + " exists");
  const block = build.slice(start, build.indexOf("]", start));
  for (const part of parts)
    assert.ok(block.includes(part), `${list} includes ${part}`);
  assert.ok(!block.includes("05cb0-profile-serialize.js"),
    list + " excludes core serializers");
}
// Serializers are in parts (bootstrap), immediately before 05cb.
const serAt = build.indexOf('"05cb0-profile-serialize.js"');
const cardAt = build.indexOf('"05cb-share-export-card.js"');
assert.ok(serAt >= 0 && serAt < cardAt, "05cb0 before 05cb in parts");

for (const f of ["data-talk.js", "data-deknotter.js", "data-export.js"])
  assert.ok(existsSync("app/data/" + f), f + " built (run build-bundle)");

const boot = readFileSync("app/data/data-bootstrap.js", "utf8");
const talk = readFileSync("app/data/data-talk.js", "utf8");
const dek = readFileSync("app/data/data-deknotter.js", "utf8");
const exp = readFileSync("app/data/data-export.js", "utf8");

// Moved module banners: in their pack, never in bootstrap.
for (const [pack, name, mods] of [
  [talk, "talk", ["05b0b-prompt-core", "05b3a-zero-profile-selection",
    "05b4a-cartography-scope-start", "05b5-interview-me"]],
  [dek, "deknotter", ["02n1-deknotter-diagnostics",
    "02na-deknotter-cascade-setup", "02n5-deknotter-api"]],
  [exp, "export", ["05ca-share-qr-codec", "05cb-share-export-card",
    "06aa-export-pdf-png", "06ab-export-card-hypermap"]],
]) {
  for (const m of mods) {
    assert.ok(pack.includes(`/* --- Module: ${m}.js --- */`),
      `${m} in ${name} pack`);
    assert.ok(!boot.includes(`/* --- Module: ${m}.js --- */`),
      `${m} out of bootstrap`);
  }
  assert.ok(pack.includes(`window.SX.__sxPackRegistered_${name} = true`),
    name + " registration marker");
  assert.ok(pack.includes(`sxRegisterPack("${name}"`),
    name + " registers through pack bridge");
}
// Substrate + serializers + boot stay core.
for (const m of ["02l1-deknotter-clouds", "02l-deknotter-session",
    "02m-fit-targets", "05cb0-profile-serialize",
    "06ec-deknotter-autofit-boot", "06d1a-export-dialog-opener"])
  assert.ok(boot.includes(`/* --- Module: ${m}.js --- */`),
    m + " stays in bootstrap");
assert.ok(boot.includes("function sxSerializeProfileOut"),
  "serializer body in bootstrap");
assert.ok(!exp.includes("function sxSerializeProfileOut"),
  "serializer body not in export pack");
// Shared-function transform landed in packs (assignment, not decl).
assert.ok(dek.includes("dkRunCascade = async function dkRunCascade"),
  "dkRunCascade assigns through scope");
assert.ok(exp.includes("sxImportShareHash = async function sxImportShareHash"),
  "sxImportShareHash assigns through scope");
assert.ok(exp.includes("sxShareLinkToken = sxShareLinkToken === __sxPackUnset"),
  "sxShareLinkToken sentinel-guarded");

// Bootstrap shrank materially (939,498 gzip pre-split).
const bootGz = gzipSync(boot, { level: 9 }).length;
assert.ok(bootGz < 820000, `bootstrap gzip ${bootGz} < 820000`);

// Hash-gated stub: no share token -> no pack load; share token ->
// load then reinvoke real function exactly once.
async function hashGate() {
  const bridge = readFileSync("app/js/modules/02a1-pack-bridge.js", "utf8");
  const stubAt = bridge.indexOf("var sxImportShareHash = function()");
  assert.ok(stubAt >= 0, "hash-gated stub exists");
  const stubSrc = bridge.slice(stubAt,
    bridge.indexOf("sxImportShareHash.__sxPackStub = true;") +
    "sxImportShareHash.__sxPackStub = true;".length);
  for (const [hash, expectLoads] of [["", 0], ["#list", 0], ["#share=abc", 1]]) {
    let loads = 0, realCalls = 0;
    const sandbox = {
      location: { hash },
      window: { SX: { sxLoadExport: () => {
        loads++;
        sandbox.sxImportShareHash = () => { realCalls++; };
        return Promise.resolve(true);
      } } },
    };
    vm.createContext(sandbox);
    vm.runInContext(stubSrc, sandbox);
    await sandbox.sxImportShareHash();
    assert.strictEqual(loads, expectLoads, `hash ${hash || "(empty)"} loads`);
    assert.strictEqual(realCalls, expectLoads, `hash ${hash || "(empty)"} reinvokes`);
  }
}

hashGate().then(() => console.log(
  `PASS: bootstrap-surface-packs.test.cjs (bootstrap gzip ${bootGz})`));
