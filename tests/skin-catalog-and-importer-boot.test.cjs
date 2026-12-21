require("./helpers/ensure-bundles.cjs"); // generated bundles: build once if absent
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Regression pins for the two post-merge packaged-QA defects (2026-12-07):
// 1. skin-catalog.js runs in <head> before 01-dispatcher.js installs the
//    window.SX forwarding accessors, while skin-loader.js reads
//    window.SX.SX_HOSTNAME_SKINS / SX_SKIN_IDS / SX_SKIN_FOR_HOSTNAME /
//    SX_SKIN_FROM_URL / SX_TARGET_SKIN before data-bootstrap.js arrives.
//    skin-catalog.js must mirror its exports onto window.SX.* immediately.
// 2. #fileInput and #qrImageInput live in the shell DOM while 06c ships
//    in lazy data-importers.js. Core (06d-profile-sheet.js) must wire the
//    single change listener + chooseFile/chooseQrImage click handlers and
//    lazy-load data-importers.js on cold selection without double-binding.

const catalogSrc = readFileSync("app/js/skin-catalog.js", "utf8");
const shellHeadSrc = readFileSync("app/js/shell-head.js", "utf8");
const dispatcherSrc = readFileSync("app/js/modules/01-dispatcher.js", "utf8");
const buildPy = readFileSync("app/data/build-bundle.py", "utf8");
const bridgeSrc = readFileSync("app/js/modules/02a1-pack-bridge.js", "utf8");
const bootstrap = readFileSync("app/data/data-bootstrap.js", "utf8");
const scribePack = readFileSync("app/data/data-scribe.js", "utf8");
const importersPack = readFileSync("app/data/data-importers.js", "utf8");

// --- 1. Early window.SX handoff before 01-dispatcher.js ---
const ctx = {
    location: { hostname: "localhost", search: "?verified=1&skin=poliscapades", pathname: "/qa/app.html", hash: "#app/map" },
    URLSearchParams,
    console,
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(catalogSrc, ctx);

const catalogKeys = [
    "SX_SKINS", "SX_SKIN_IDS", "SX_HOSTNAME_SKINS", "SX_SKIN_SUBDOMAIN",
    "SX_GATE_SKINS", "SX_SKIN_FOR_HOSTNAME", "SX_SKIN_PREFIX_FOR",
    "SX_SKIN_FROM_URL", "SX_TARGET_SKIN", "SX_RESOLVE_SKIN",
    "SX_RENDER_SKIN_MENU", "SX_SET_INITIAL_TITLE", "SX_INJECT_PRELOAD", "SX_SKIN_CLUSTERS",
];
for (const key of catalogKeys) {
    assert.ok(ctx.window.SX[key] !== undefined, `skin-catalog.js must mirror window.SX.${key} before 01-dispatcher.js`);
    assert.equal(ctx.window.SX[key], ctx.window["__" + key], `window.SX.${key} must match window.__${key}`);
}
assert.equal(ctx.window.SX.SX_SKIN_FROM_URL(), "poliscapades", "?skin=poliscapades must resolve via window.SX.SX_SKIN_FROM_URL");
assert.equal(ctx.window.SX.SX_TARGET_SKIN("localhost"), "poliscapades", "boot target on ?skin=poliscapades must be poliscapades");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("polis.capades.io"), "poliscapades", "polis.capades.io must resolve to poliscapades");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("dance.capades.io"), "dancecapades", "dance.capades.io must resolve to dancecapades");
// Picker/boot default (Jason, 2026-12-20): unknown/new hosts default
// Flexcapades, not Sexcapades; known hosts keep their own skin and
// ?skin= deep links still win.
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("philia.capades.io"), "philiacapades", "philia.capades.io resolves Philiacapades (integrated 2026-12-20)");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("labor.capades.io"), "laborcapades", "labor.capades.io resolves Laborcapades (integrated 2026-12-21)");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("kin.capades.io"), "kincapades", "kin.capades.io resolves Kincapades (integrated 2026-12-21)");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("soma.capades.io"), "somacapades", "soma.capades.io resolves Somacapades (integrated 2026-12-21)");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("topo.capades.io"), "topocapades", "topo.capades.io resolves Topocapades (integrated 2026-12-21)");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("localhost"), "flexcapades", "localhost must default flexcapades");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("sex.capades.io"), "sexcapades", "sex.capades.io must still resolve to sexcapades");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("sexcapades.io"), "sexcapades", "sexcapades.io must still resolve to sexcapades");
assert.equal(ctx.window.SX.SX_SKIN_FOR_HOSTNAME("flex.capades.io"), "flexcapades", "flex.capades.io must resolve to flexcapades");
assert.equal(ctx.window.SX.SX_SKIN_PREFIX_FOR("no-such-skin"), "flex", "unknown skin prefix must fall back to flex");
assert.ok(ctx.window.SX.SX_SKIN_IDS.includes("poliscapades"), "SX_SKIN_IDS must include poliscapades");

// shell-head.js must also mirror window.SX.sxErrLog before 01-dispatcher.js
const headErrStubEnd = shellHeadSrc.indexOf("// Age-gate enforcement");
assert.ok(headErrStubEnd > 0);
vm.runInContext(shellHeadSrc.slice(0, headErrStubEnd), ctx);
assert.equal(typeof ctx.window.SX.sxErrLog, "function", "shell-head.js must mirror window.SX.sxErrLog");

// After 01-dispatcher.js installs forwarding accessors, all catalog exports remain intact and live-forwarded.
const regEnd = dispatcherSrc.indexOf("window.__sxLazyTable");
assert.ok(regEnd > 0);
vm.runInContext(dispatcherSrc.slice(0, regEnd), ctx);
for (const key of catalogKeys) {
    assert.ok(ctx.window.SX[key] !== undefined, `window.SX.${key} must survive 01-dispatcher.js upgrade`);
    assert.equal(ctx.window.SX[key], ctx.window["__" + key], `window.SX.${key} must forward to window.__${key}`);
}
ctx.window.SX.SX_ACTIVE_SKIN = "poliscapades";
assert.equal(ctx.window.__SX_ACTIVE_SKIN, "poliscapades", "SX_ACTIVE_SKIN writes must forward to __SX_ACTIVE_SKIN");
assert.equal(ctx.window.SX.SX_RESOLVE_SKIN("localhost"), "poliscapades");

// --- 2. Core #fileInput / #qrImageInput cold lazy-load bridge ---
assert.ok(buildPy.includes('"sxImportSelectedFile"'), "build-bundle.py PACK_SHARED_FUNCTIONS.importers must include sxImportSelectedFile");
assert.ok(bridgeSrc.includes("var sxImportSelectedFile = sxPackStub("), "02a1-pack-bridge.js must predeclare sxImportSelectedFile as a pack stub");
assert.ok(bootstrap.includes('fileInput = e.byId("fileInput")') && bootstrap.includes("sxLoadImporters().then("),
    "data-bootstrap.js must wire core #fileInput change listener to lazy-load data-importers.js");
assert.ok(importersPack.includes("sxImportSelectedFile = function sxImportSelectedFile("),
    "data-importers.js must register the real sxImportSelectedFile onto the pack scope");
assert.ok(importersPack.includes("e.sxCapturedFile"),
    "data-importers.js sxImportSelectedFile must honor the captured File passed from the core lazy-load bridge");
assert.ok(!importersPack.includes('Nx.addEventListener("change", sxImportSelectedFile)'),
    "data-importers.js must NOT attach a duplicate #fileInput change listener");
assert.ok(!importersPack.includes('_x.addEventListener("change", sxImportSelectedFile)'),
    "data-importers.js must NOT attach a duplicate #qrImageInput change listener");

// --- 3. Scribe prompt shared state vars in pack bridge (05-compatibility <-> 05b-scribe) ---
for (const name of ["scribeLengthDisplay", "scribeLengthUnit", "scribeDetailLevel", "scribeRigor"]) {
    assert.ok(buildPy.includes(`"${name}"`), `PACK_SHARED_STATE must list ${name}`);
    assert.ok(bridgeSrc.includes(name), `02a1-pack-bridge.js must predeclare ${name}`);
    assert.ok(bootstrap.includes(`get ${name}() { return ${name}; }`), `data-bootstrap.js __sxPackScope must forward ${name}`);
    assert.ok(scribePack.includes(`${name} = ${name} === __sxPackUnset`), `data-scribe.js must guard ${name} with __sxPackUnset`);
}

// --- 4. Skin picker stays on-screen and scrolls to late skins (Trip) ---
const pickerMenu = { innerHTML: "" };
ctx.window.SX.SX_RENDER_SKIN_MENU(pickerMenu, "flexcapades");
assert.ok(pickerMenu.innerHTML.includes('data-skin="tripcapades"'), "skin picker must render Trip");
assert.ok(pickerMenu.innerHTML.indexOf("Belief and ultimate questions") < pickerMenu.innerHTML.indexOf('data-skin="tripcapades"'), "Trip must render under Belief and ultimate questions");
assert.ok(pickerMenu.innerHTML.indexOf('data-skin="tripcapades"') < pickerMenu.innerHTML.indexOf("Society, tech and dialogue"), "Trip must render before the Society cluster");
for (const file of ["app/css/components/04-header-navigation-skins.css", "app/gate-assets/gate.css"]) {
    const css = readFileSync(file, "utf8");
    assert.ok(css.includes("max-height:calc(100dvh - 16px)") || css.includes("max-height: calc(100dvh - 16px)"), `${file} skin menu must be viewport-bounded`);
    assert.ok(css.includes("overflow-y:auto") || css.includes("overflow-y: auto"), `${file} skin menu must scroll internally`);
    assert.ok(css.includes("overscroll-behavior:contain") || css.includes("overscroll-behavior: contain"), `${file} skin menu scroll must not chain to the page`);
}
const skinMenuSrc = readFileSync("app/js/view-nav/03-skin-menu.js", "utf8");
assert.ok(skinMenuSrc.includes("menu.contains(ev.target)"), "scrolling inside the skin menu must not dismiss it");

console.log("PASS: skin-catalog early window.SX handoff + core fileInput lazy-load bridge + Scribe shared state + bounded scrolling skin picker");
