// Lazy-pack triggers (2026-12-22 audit): intent only. A generic
// first tap/keypress loads nothing; each surface loads exactly the
// packs it needs; no idle prefetch; sentinel not SW-precached.
const assert = require("node:assert");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

function bootLoader(hash, opts = {}) {
  const loads = [];
  const listeners = {};
  const window = {
    SX: {
      sxErrLog() {},
      SX_TARGET_SKIN: () => opts.skin || "flexcapades",
    },
    addEventListener(type, fn) {
      (listeners[type] = listeners[type] || []).push(fn);
    },
    dispatchEvent() { return true; },
  };
  const document = {
    currentScript: { src: "https://x.test/hosted/app-assets/data-bootstrap.js" },
    scripts: [],
    readyState: "complete",
    querySelector: () => null,
    createElement: () => ({}),
    head: {
      appendChild(el) {
        loads.push(el.src);
        if (/data-sentinel\.js/.test(el.src)) window.SX.sxSentinelRoom = {};
        const reg = el.src.match(/data-(talk|deknotter|export)\.js/);
        if (reg) window.SX["__sxPackRegistered_" + reg[1]] = true;
        el.onload && el.onload();
      },
    },
    documentElement: {},
  };
  const sandbox = {
    window, document,
    location: { hash: hash || "", hostname: "flex.capades.io" },
    navigator: opts.navigator || {},
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    console,
  };
  window.window = window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync("app/js/modules/01c-feature-loader.js", "utf8"), sandbox);
  const fire = (type, ev) => (listeners[type] || []).forEach((fn) => fn(ev || {}));
  const viewTap = (view) => fire("pointerdown", {
    target: { closest: (q) => (q === "[data-view-target]"
      ? { getAttribute: () => view } : null) },
  });
  const selectorTap = (sel) => fire("pointerdown", {
    target: { closest: (q) => (q.includes(sel) ? {} : null) },
  });
  return { loads, fire, viewTap, selectorTap, window };
}
const packs = (loads) => loads.map((u) => u.split("/").pop().split("?")[0]).sort();

// Generic interaction loads nothing (the old kick loaded 3 packs).
{
  const { loads, fire, viewTap } = bootLoader("");
  fire("pointerdown", { target: { closest: () => null } });
  fire("keydown", {});
  viewTap("map");
  assert.deepStrictEqual(packs(loads), [], "generic tap/key/map load no packs");
}
// Hot List intent: talk only (Interview Me / pasteback / On Deck).
{
  const { loads, viewTap } = bootLoader("");
  viewTap("list");
  assert.deepStrictEqual(packs(loads), ["data-talk.js"], "list");
}
// Surface buttons without a view target load exactly their pack.
for (const [sel, pack] of [
  ["#sxUniversalPastebackItem", "data-talk.js"],
  ["#interviewMeButton", "data-talk.js"],
  ["[data-save-profile]", "data-export.js"],
  ["#outlinePayoffCard", "data-export.js"],
  ["#layoutAnnealBtn", "data-deknotter.js"],
  ["#layoutAutofitBtn", "data-deknotter.js"],
]) {
  const { loads, selectorTap } = bootLoader("");
  selectorTap(sel);
  assert.deepStrictEqual(packs(loads), [pack], sel);
}
// Scribe/Setter intent: scribe + features + talk (prompt builders
// read prompt-core/zero-profile unguarded), never importers/sentinel.
for (const view of ["scribe", "setter"]) {
  const { loads, viewTap } = bootLoader("");
  viewTap(view);
  assert.deepStrictEqual(packs(loads),
    ["data-features.js", "data-scribe.js", "data-talk.js"], view);
}
{
  const { loads } = bootLoader("#scribe");
  assert.deepStrictEqual(packs(loads),
    ["data-features.js", "data-scribe.js", "data-talk.js"], "hash scribe");
}
// Session intent: sentinel + features + scribe + talk.
{
  const { loads, viewTap } = bootLoader("");
  viewTap("safety");
  assert.deepStrictEqual(packs(loads),
    ["data-features.js", "data-scribe.js", "data-sentinel.js", "data-talk.js"], "safety");
}
// Stager: features always (panel lives there); sentinel preload
// only when not data-saver / low-memory.
{
  const { loads, viewTap } = bootLoader("");
  viewTap("scout");
  assert.deepStrictEqual(packs(loads),
    ["data-features.js", "data-sentinel.js", "data-talk.js"], "scout");
  const saver = bootLoader("", { navigator: { connection: { saveData: true } } });
  saver.viewTap("scout");
  assert.deepStrictEqual(packs(saver.loads),
    ["data-features.js", "data-talk.js"], "scout data-saver");
  const lowMem = bootLoader("", { navigator: { deviceMemory: 2 } });
  lowMem.viewTap("scout");
  assert.deepStrictEqual(packs(lowMem.loads),
    ["data-features.js", "data-talk.js"], "scout low-memory");
}
// Room-join fragment: sentinel + features (host BYOK core), at boot
// and on hashchange, exactly once each.
{
  const { loads, fire } = bootLoader("#room=ABCD&k=secret");
  assert.deepStrictEqual(packs(loads),
    ["data-features.js", "data-sentinel.js", "data-talk.js"], "join fragment");
  fire("hashchange");
  assert.strictEqual(loads.length, 3, "pack loads are once-only");
}
// Import intent: export (sync codec reads) + importers + sex tables.
async function importIntent() {
  const { loads } = bootLoader("#import");
  await new Promise((r) => setImmediate(r));
  assert.deepStrictEqual(packs(loads),
    ["data-export.js", "data-importers.js", "sex-tables.js"], "hash import");
  const share = bootLoader("#share=abc123");
  await new Promise((r) => setImmediate(r));
  assert.deepStrictEqual(packs(share.loads),
    ["data-export.js", "data-importers.js", "sex-tables.js"], "hash share");
}
// No idle prefetch machinery remains; sentinel leaves the SW
// precache manifest in both lists that must stay in sync.
const loader = readFileSync("app/js/modules/01c-feature-loader.js", "utf8");
assert.ok(!loader.includes("requestIdleCallback"), "no idle prefetch");
assert.ok(!loader.includes("kickFeatures"), "no first-interaction kick");
for (const f of ["packaging-scripts/package-deploy.py", "app/data/build-bundle.py"]) {
  const src = readFileSync(f, "utf8");
  const anchor = src.includes("EXPECTED_MANIFEST_FILES = [")
    ? "EXPECTED_MANIFEST_FILES = [" : "_manifest_files = [";
  const manifest = src.slice(src.indexOf(anchor));
  const list = manifest.slice(0, manifest.indexOf("]"));
  for (const lazy of ["data-sentinel.js", "data-talk.js",
      "data-deknotter.js", "data-export.js", "data-features.js",
      "data-scribe.js", "data-importers.js"])
    assert.ok(!list.includes(lazy), `${f} manifest excludes ${lazy}`);
  assert.ok(list.includes("data-bootstrap.js"), `${f} manifest keeps bootstrap`);
}
// Keyboard entry loads features without a pointerdown preload.
const viewNav = readFileSync("app/js/view-nav/02-view-menu.js", "utf8");
assert.match(viewNav, /function goSetter\(\) \{[\s\S]{0,400}__sxLoadFeatures/);
assert.match(viewNav, /function goScribe\(\) \{[\s\S]{0,200}__sxLoadFeatures/);

importIntent().then(() => console.log("PASS: lazy-pack-triggers.test.cjs"));
