// Coupling inventory scan (Phase 4, 2026-12-22): every global
// coupling surface in hand-written sources, categorized so the
// freeze gate (tests/coupling-freeze.test.cjs) can ratchet the
// legacy surfaces down without blocking the sanctioned ones.
//
// Categories:
//   windowDunder    window.__NAME — legacy globals. FROZEN: no new
//                   names, no new writer files for existing names.
//                   Includes the skin-catalog exportsMap keys, which
//                   mint window.__<key> dynamically.
//   globalThisDunder globalThis.__NAME — sentinel satellite module
//                   bridges (generated wiring reads them). FROZEN
//                   the same way; a new satellite updates the
//                   baseline deliberately.
//   customWindow    window.NAME that is neither a browser builtin
//                   nor SX — legacy named globals (FlexcapadesStore,
//                   minified $a/ba, ...). FROZEN the same way.
//   dynamicDunder   window["__" + x] sites per file — the only
//                   sanctioned dynamic minting (SX registry
//                   forwarding, skin-catalog exports). FROZEN counts.
//   sxMembers       window.SX.NAME — the sanctioned registry.
//                   Inventoried, NOT frozen: new code belongs here
//                   (or in module deps), not in a new __ global.
//   registry        names mirrored by 01-dispatcher.js forwarding
//                   accessors (SX.<name> === window.__<name>).
//
// Scope: hand-written app/js (generated joins excluded via
// source-scan) plus hand-written HTML shells (app/html/*.html,
// app/*.html except the generated sexcapades-5.0.html), whose
// inline scripts also touch globals. Comments/strings are blanked
// before matching, so prose mentions never count.
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { jsFiles, stripCommentsAndStrings } = require('./source-scan.cjs');

// Browser/platform properties: reading these off window is not
// coupling to another module. Vendor globals we deliberately load
// (QRCode, jsQR, jspdf, ggwave_factory, LiveKitClient) are NOT
// here — they are inventoried as customWindow so a new vendor
// global is a deliberate baseline update.
const BUILTINS = new Set([
  'AudioContext', 'CSS', 'FaceDetector', 'MutationObserver',
  'PerformanceObserver', 'Promise', 'SVGElement', 'SpeechRecognition',
  'SpeechSynthesisUtterance', 'TextDecoder', 'addEventListener',
  'alert', 'caches', 'cancelAnimationFrame', 'clearInterval',
  'clearTimeout', 'confirm', 'console', 'createImageBitmap',
  'crypto', 'devicePixelRatio', 'dispatchEvent', 'fetch',
  'getComputedStyle', 'getSelection', 'history', 'indexedDB',
  'innerHeight', 'innerWidth', 'isSecureContext', 'launchQueue',
  'localStorage', 'location', 'matchMedia', 'navigator', 'open',
  'performance', 'prompt', 'removeEventListener',
  'requestAnimationFrame', 'requestIdleCallback', 'screen',
  'scrollTo', 'scrollX', 'scrollY',
  'sessionStorage', 'setInterval', 'setTimeout', 'speechSynthesis',
  'webkitAudioContext', 'webkitSpeechRecognition'
]);

function htmlFiles(root) {
  const out = [];
  for (const name of readdirSync(join(root, 'app/html'))) {
    if (name.endsWith('.html')) out.push(join('app/html', name).replace(/\\/g, '/'));
  }
  for (const name of readdirSync(join(root, 'app'))) {
    if (name.endsWith('.html') && name !== 'sexcapades-5.0.html') {
      out.push(join('app', name).replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

function entry(map, name) {
  if (!map[name]) map[name] = { refs: 0, writers: {}, files: {} };
  return map[name];
}

function scanCoupling(root) {
  const cats = {
    windowDunder: {}, globalThisDunder: {}, customWindow: {},
    sxMembers: {}
  };
  const dynamicDunder = {};
  let sxAliasRefs = 0; // window.SexcapadesEngine.NAME (same object)
  const files = [...jsFiles(join(root, 'app/js')).map(
    (f) => f.slice(root.length + 1)), ...htmlFiles(root)];

  for (const file of files) {
    const raw = readFileSync(join(root, file), 'utf8');
    const src = stripCommentsAndStrings(raw);
    const dyn = (raw.match(
      /\b(?:window|globalThis)\s*\[\s*["']__/g) || []).length;
    if (dyn) dynamicDunder[file] = dyn;

    const hit = (cat, name, isWrite) => {
      const e = entry(cats[cat], name);
      e.refs++;
      e.files[file] = (e.files[file] || 0) + 1;
      if (isWrite) e.writers[file] = (e.writers[file] || 0) + 1;
    };
    let m;
    const winRe = /\bwindow\.([A-Za-z_$][\w$]*)(\s*(?:\|\|=|&&=|\?\?=|\+=|-=|=(?!=)))?/g;
    while ((m = winRe.exec(src))) {
      const name = m[1];
      if (name === 'SX' || name === 'SexcapadesEngine') continue;
      if (name.startsWith('__')) hit('windowDunder', name, !!m[2]);
      else if (!BUILTINS.has(name)) hit('customWindow', name, !!m[2]);
    }
    const gtRe = /\bglobalThis\.(__[\w$]+)(\s*(?:\|\|=|&&=|\?\?=|\+=|-=|=(?!=)))?/g;
    while ((m = gtRe.exec(src))) hit('globalThisDunder', m[1], !!m[2]);
    const sxRe = /\bwindow\.SX\.([\w$]+)(\s*(?:\|\|=|&&=|\?\?=|\+=|-=|=(?!=)))?/g;
    while ((m = sxRe.exec(src))) hit('sxMembers', m[1], !!m[2]);
    sxAliasRefs += (src.match(/\bwindow\.SexcapadesEngine\.[\w$]+/g) ||
      []).length;
  }

  // skin-catalog exportsMap mints window.__<key> + window.SX.<key>
  // for each key; those __ names are real globals with that writer.
  const catalog = readFileSync(join(root, 'app/js/skin-catalog.js'),
    'utf8');
  const mapBody = catalog.slice(catalog.indexOf('var exportsMap = {'),
    catalog.indexOf('};', catalog.indexOf('var exportsMap = {')));
  let exportsMapKeys = 0;
  for (const m of mapBody.matchAll(/^\s{6}([A-Za-z_$][\w$]*):/gm)) {
    exportsMapKeys++;
    const e = entry(cats.windowDunder, '__' + m[1]);
    e.writers['app/js/skin-catalog.js'] =
      (e.writers['app/js/skin-catalog.js'] || 0) + 1;
    e.files['app/js/skin-catalog.js'] =
      (e.files['app/js/skin-catalog.js'] || 0) + 1;
  }

  // SX registry mirror list in the dispatcher.
  const dispatcher = readFileSync(
    join(root, 'app/js/modules/01-dispatcher.js'), 'utf8');
  const regBody = dispatcher.slice(
    dispatcher.indexOf('["SEXCAPADES'),
    dispatcher.indexOf('].forEach'));
  const registry = [...regBody.matchAll(/"([A-Za-z_][\w]*)"/g)]
    .map((m) => m[1]).sort();

  const summarize = (map) => Object.keys(map).sort().map((name) => ({
    name,
    refs: map[name].refs,
    writerFiles: Object.keys(map[name].writers).sort(),
    fileCount: Object.keys(map[name].files).length
  }));
  const totals = {};
  for (const [cat, map] of Object.entries(cats)) {
    totals[cat] = {
      names: Object.keys(map).length,
      refs: Object.values(map).reduce((n, e) => n + e.refs, 0)
    };
  }
  totals.sxAliasRefs = sxAliasRefs;
  totals.registryNames = registry.length;
  totals.exportsMapKeys = exportsMapKeys;
  totals.dynamicDunderSites =
    Object.values(dynamicDunder).reduce((n, c) => n + c, 0);

  return {
    filesScanned: files.length,
    totals,
    registry,
    dynamicDunder,
    windowDunder: summarize(cats.windowDunder),
    globalThisDunder: summarize(cats.globalThisDunder),
    customWindow: summarize(cats.customWindow),
    sxMembers: summarize(cats.sxMembers)
  };
}

// The frozen slice of a scan: exact name sets plus, per name, the
// exact set of files allowed to write it. Reference counts and
// reader files are inventory only — using an existing global from
// a new reader is not new coupling surface; minting a name or a
// new writer is.
function frozenSlice(scan) {
  const slice = (rows) => Object.fromEntries(
    rows.map((r) => [r.name, r.writerFiles]));
  return {
    windowDunder: slice(scan.windowDunder),
    globalThisDunder: slice(scan.globalThisDunder),
    customWindow: slice(scan.customWindow),
    dynamicDunder: scan.dynamicDunder
  };
}

module.exports = { BUILTINS, scanCoupling, frozenSlice };
