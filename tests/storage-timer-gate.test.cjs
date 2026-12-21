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
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const GENERATED = new Set([
  'app/js/layout-editor.js', 'app/js/skin-loader.js',
  'app/js/view-nav.js', 'app/js/scene-sentinel.js',
  'app/js/docs-skin.js'
]);

function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...jsFiles(p));
    else if (name.endsWith('.js') && !GENERATED.has(p)) out.push(p);
  }
  return out;
}

// Blank out comments and string/template literal text (keeping
// newlines and template ${} code) so mentions in prose or copy
// never count as call sites.
function stripCommentsAndStrings(src) {
  const out = src.split('');
  const blank = (i) => { if (out[i] !== '\n') out[i] = ' '; };
  let i = 0;
  const stack = []; // {type:'template'} | {type:'expr', depth}
  while (i < src.length) {
    const c = src[i], d = src[i + 1] || '';
    const top = stack[stack.length - 1];
    if (top && top.type === 'template') {
      if (c === '\\') { blank(i); blank(i + 1); i += 2; continue; }
      if (c === '`') { blank(i); stack.pop(); i++; continue; }
      if (c === '$' && d === '{') { blank(i); blank(i + 1); stack.push({ type: 'expr', depth: 1 }); i += 2; continue; }
      blank(i); i++; continue;
    }
    if (c === '/' && d === '/') {
      while (i < src.length && src[i] !== '\n') blank(i++);
      continue;
    }
    if (c === '/' && d === '*') {
      blank(i); blank(i + 1); i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) blank(i++);
      if (i < src.length) { blank(i); blank(i + 1); i += 2; }
      continue;
    }
    if (c === '"' || c === "'") {
      blank(i++);
      while (i < src.length && src[i] !== c && src[i] !== '\n') {
        if (src[i] === '\\') { blank(i); if (i + 1 < src.length) blank(i + 1); i += 2; }
        else blank(i++);
      }
      if (i < src.length && src[i] === c) blank(i++);
      continue;
    }
    if (c === '`') { blank(i); stack.push({ type: 'template' }); i++; continue; }
    if (top && top.type === 'expr') {
      if (c === '{') top.depth++;
      else if (c === '}' && --top.depth === 0) { blank(i); stack.pop(); i++; continue; }
    }
    i++;
  }
  return out.join('');
}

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
  'app/js/scene-sentinel/01-checkin.js': 3,
  'app/js/scene-sentinel/02-watch-link.js': 3,
  'app/js/shell-head.js': 8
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
  'app/js/modules/05b4-conversational-cartography.js': 1,
  'app/js/modules/06c-converter-pipeline.js': 5,
  'app/js/modules/06c0-sync-card.js': 2,
  'app/js/modules/06d1-export-dialog.js': 1,
  'app/js/modules/06d4-card-deck.js': 2,
  'app/js/modules/06d5-talk-ui.js': 2,
  'app/js/modules/10a-init-queue.js': 1,
  'app/js/modules/10b-ai-byok-core.js': 3,
  'app/js/modules/10c-scribe-story-gen.js': 2,
  'app/js/modules/10d-scribe-tts-narration.js': 2,
  'app/js/modules/10e-setter-ai-byok.js': 7,
  'app/js/modules/10f-guided-socratic.js': 1,
  'app/js/modules/10g-cast-builder-evaluate.js': 2,
  'app/js/modules/10h-sentinel-room.js': 14,
  'app/js/modules/10i-accessibility.js': 4,
  'app/js/scene-sentinel/02-watch-link.js': 2,
  'app/js/scene-sentinel/03-guide.js': 1,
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
