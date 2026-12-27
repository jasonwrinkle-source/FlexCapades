// Gate (Jason 2026-12-20 refactor, ITEM 2): storage and timer call
// sites route through SexcapadesRuntime.Storage / .TimerManager.
// Raw localStorage/sessionStorage calls and raw setTimeout/
// setInterval references may only exist at the deliberately-raw
// sites below, each of which carries a "raw storage:" / "raw
// timer:" comment at the site explaining why (pre-runtime shell
// scripts, Node-test fallbacks, and timers that must survive
// pagehide/bfcache because TimerManager.clearAll() on pagehide
// would kill a poll/clock/watchdog with no pageshow re-arm).
// Allowlist is exact per-file counts, robust to line shifts: a
// new raw site (or a migrated one) fails here until the count and
// its justification are updated together. Generated joins
// (layout-editor.js, skin-loader.js, view-nav.js,
// scene-sentinel.js, docs-skin.js) are excluded — they duplicate
// their part directories and are rebuilt by the one build command.
// Clears are not gated: convention is native clearTimeout/
// clearInterval stay (same id pool, works for TimerManager ids);
// TimerManager.clear/t.clear remain where already used.
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const { jsFiles, stripCommentsAndStrings } =
  require('./helpers/source-scan.cjs');

const STORAGE_CALL =
  /(?<![\w$.])(?:window\.)?(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem|clear|key)\s*\(/g;
const TIMER_REF = /(?<![\w$.])(?:window\.)?(?:setTimeout|setInterval)\b/g;

// Deliberately-raw storage call sites, exact counts per file:
// shell-head runs before shell-runtime loads; the sentinel drawer
// sxStore fallbacks are the single raw adapter per file (browser
// path is Storage.local). The 10h/10j/10k/10l family adapter is
// sxLocalStore() in 10h0-sentinel-helpers.js (Phase 1 slice D),
// which reaches localStorage through a resolved reference, so it
// has no direct window.localStorage call sites to allowlist.
const STORAGE_ALLOWLIST = {
  'app/js/modules/10h12-sentinel-arrange.js': 3,
  'app/js/scene-sentinel/01-checkin.js': 3,
  'app/js/scene-sentinel/02a-watch-journal-drawers.js': 3,
  'app/js/shell-head.js': 8,
  'app/js/skin-catalog.js': 3
};

// Deliberately-raw timer references, exact counts per file. Each
// site carries its reason in a "raw timer:" comment: poll/clock/
// pump loops and watchdogs that must survive bfcache, boot polls,
// flag-reset latches, pre-runtime shell scripts, runtime
// definitions (shell-runtime/dispatcher), and Node fallbacks.
const TIMER_ALLOWLIST = {
  'app/js/layout-editor/05-actuators-autofit.js': 4,
  'app/js/modules/01-dispatcher.js': 5,
  'app/js/modules/03e-map-paint.js': 4,
  'app/js/modules/05b4b-cartography-answer-lookback.js': 1,
  'app/js/modules/06c0a-sync-card-parse-merge.js': 2,
  'app/js/modules/06ca-fetlife-stage.js': 2,
  'app/js/modules/06cc-sentinel-share.js': 2,
  'app/js/modules/06cd-import-dispatch.js': 1,
  'app/js/modules/06d1a-export-dialog-opener.js': 1,
  'app/js/modules/06d4-card-deck.js': 2,
  'app/js/modules/06d5-talk-ui.js': 2,
  'app/js/modules/10a-init-queue.js': 1,
  'app/js/modules/10b-ai-byok-core.js': 3,
  'app/js/modules/10c-scribe-story-gen.js': 2,
  'app/js/modules/10d2-scribe-tts-playback.js': 2,
  'app/js/modules/10e-setter-ai-byok.js': 3,
  'app/js/modules/10e0a-neg-guide-generate.js': 1,
  'app/js/modules/10e1-steward-room.js': 3,
  'app/js/modules/10fb-guided-socratic-synthesis-ui.js': 1,
  'app/js/modules/10g-cast-builder-evaluate.js': 2,
  'app/js/modules/10h12-sentinel-arrange.js': 1,
  'app/js/modules/10h15-sentinel-livekit.js': 9,
  'app/js/modules/10h29-sentinel-reason-render.js': 1,
  'app/js/modules/10h38-sentinel-session.js': 1,
  'app/js/modules/10h40-sentinel-join.js': 1,
  'app/js/modules/10h41-sentinel-wire.js': 1,
  'app/js/modules/10h43-sentinel-mcp-binding.js': 1,
  'app/js/modules/10h48-sentinel-start-lookup-join.js': 1,
  'app/js/modules/10h55-sentinel-live-core.js': 2,
  'app/js/modules/10h55a-sentinel-ix-cards.js': 3,
  'app/js/modules/10h56-sentinel-wiring-a.js': 4,
  'app/js/modules/10i-accessibility.js': 4,
  'app/js/scene-sentinel/02a-watch-journal-drawers.js': 1,
  'app/js/scene-sentinel/02b-watch-mic-ble-link.js': 1,
  'app/js/scene-sentinel/03a-guide-parse-playback.js': 1,
  'app/js/shell-boot.js': 1,
  'app/js/shell-overlay.js': 4,
  'app/js/shell-runtime.js': 6,
  'app/js/skin-loader/04-domain-terms-skinning.js': 4,
  'app/js/view-nav/02-view-menu.js': 1
};

function countByFile(re) {
  const counts = {};
  for (const file of jsFiles('app/js')) {
    const src = stripCommentsAndStrings(readFileSync(file, 'utf8'));
    const n = (src.match(re) || []).length;
    if (n) counts[file] = n;
  }
  return counts;
}

test('gate: no new raw storage call sites outside the allowlist', () => {
  assert.deepEqual(countByFile(STORAGE_CALL), STORAGE_ALLOWLIST,
    'Raw localStorage/sessionStorage call sites changed — route through ' +
    'SexcapadesRuntime.Storage.local/session.get/set/remove, or update ' +
    'STORAGE_ALLOWLIST with a "raw storage:" justification at the site.');
});

test('gate: no new raw timer sites outside the allowlist', () => {
  assert.deepEqual(countByFile(TIMER_REF), TIMER_ALLOWLIST,
    'Raw setTimeout/setInterval sites changed — route through ' +
    'SexcapadesRuntime.TimerManager, or keep raw only where pagehide ' +
    'clearing would break bfcache restore, with a "raw timer:" comment ' +
    'at the site and a TIMER_ALLOWLIST update.');
});

// Runtime semantics the migration relies on (storage-wrapper.test.cjs
// covers basic Storage get/set/remove; this pins throw preservation
// on every method and TimerManager clear/clearAll/pagehide).
function loadRuntime() {
  const listeners = {};
  const cleared = { timeout: [], interval: [], raf: [] };
  let nextId = 1;
  const area = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { map.set(k, String(v)); },
      removeItem: (k) => { map.delete(k); }
    };
  };
  const window = {
    localStorage: area(),
    sessionStorage: area(),
    setTimeout: () => nextId++,
    setInterval: () => nextId++,
    clearTimeout: (id) => cleared.timeout.push(id),
    clearInterval: (id) => cleared.interval.push(id),
    requestAnimationFrame: () => nextId++,
    cancelAnimationFrame: (id) => cleared.raf.push(id),
    addEventListener: (name, fn) => { listeners[name] = fn; }
  };
  const document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => []
  };
  const context = vm.createContext(
    { window, document, console, Map, Array, Object, String, TypeError });
  vm.runInContext(readFileSync('app/js/shell-runtime.js', 'utf8'), context);
  return { window, listeners, cleared };
}

test('runtime: Storage preserves throws on get/set/remove, both areas', () => {
  const { window } = loadRuntime();
  const Storage = window.SexcapadesRuntime.Storage;
  for (const [areaName, area] of [['local', Storage.local], ['session', Storage.session]]) {
    const backing = window[areaName + 'Storage'];
    for (const [method, backingMethod, args] of [
      ['get', 'getItem', ['k']],
      ['set', 'setItem', ['k', 'v']],
      ['remove', 'removeItem', ['k']]
    ]) {
      const original = backing[backingMethod];
      backing[backingMethod] = () => { throw new Error('denied-' + backingMethod); };
      assert.throws(() => area[method](...args),
        new RegExp('denied-' + backingMethod),
        `${areaName}.${method} must propagate the raw throw`);
      backing[backingMethod] = original;
    }
  }
});

test('runtime: TimerManager clear is kind-aware; clearAll/pagehide clears all', () => {
  const { window, listeners, cleared } = loadRuntime();
  const TM = window.SexcapadesRuntime.TimerManager;
  const t1 = TM.setTimeout(() => {}, 10);
  const i1 = TM.setInterval(() => {}, 10);
  const r1 = TM.requestAnimationFrame(() => {});
  assert.equal(TM.size(), 3);
  TM.clear(i1);
  assert.deepEqual(cleared.interval, [i1], 'interval id clears as interval');
  assert.equal(TM.size(), 2);
  TM.clear(null);
  TM.clear(undefined);
  assert.equal(TM.size(), 2, 'clear(null/undefined) is a no-op');
  // pagehide is the clearAll trigger the classification relies on.
  assert.equal(typeof listeners.pagehide, 'function');
  listeners.pagehide();
  assert.deepEqual(cleared.timeout, [t1]);
  assert.deepEqual(cleared.raf, [r1]);
  assert.equal(TM.size(), 0);
  // clearAll on empty is harmless; unknown ids fall back to clearTimeout
  // (native clearTimeout/clearInterval share the id pool in browsers,
  // which is why native clears remain the convention at call sites).
  TM.clearAll();
  TM.clear(9999);
  assert.deepEqual(cleared.timeout, [t1, 9999]);
});
