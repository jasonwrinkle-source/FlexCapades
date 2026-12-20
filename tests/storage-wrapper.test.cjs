// Storage wrapper (Jason 2026-12-20 refactor): SexcapadesRuntime.Storage
// local/session get/set/remove preserve raw Web Storage semantics,
// including throw propagation (callers keep their own try/catch).
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function fakeArea() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };
}

const listeners = {};
const window = {
  localStorage: fakeArea(),
  sessionStorage: fakeArea(),
  setTimeout, setInterval, clearTimeout, clearInterval,
  requestAnimationFrame: (fn) => setTimeout(() => fn(0), 0),
  cancelAnimationFrame: clearTimeout,
  addEventListener: (name, fn) => { listeners[name] = fn; }
};
const document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => []
};
const context = vm.createContext({ window, document, console, Map, Array, Object, String, TypeError });
vm.runInContext(readFileSync('app/js/shell-runtime.js', 'utf8'), context);

const Storage = window.SexcapadesRuntime.Storage;
assert.ok(Storage && Storage.local && Storage.session, 'runtime exposes Storage.local/session');

assert.equal(Storage.local.get('missing'), null);
Storage.local.set('k', 'v');
assert.equal(Storage.local.get('k'), 'v');
assert.equal(window.localStorage.getItem('k'), 'v', 'writes land in real localStorage');
Storage.local.remove('k');
assert.equal(Storage.local.get('k'), null);

Storage.session.set('s', '1');
assert.equal(Storage.session.get('s'), '1');
assert.equal(Storage.local.get('s'), null, 'areas are independent');

// Throw propagation: quota/privacy errors reach the caller unchanged.
window.localStorage.setItem = () => { throw new Error('quota'); };
assert.throws(() => Storage.local.set('k', 'v'), /quota/);

console.log('storage-wrapper ok');
