const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
// Display rename: menu + Companion say Session, no standalone Sentinel.
const tail = read('app/html/09-tail.html');
assert.ok(tail.includes('data-tooltip-name="Session"'));
assert.ok(!/(?<![A-Za-z_$])Sentinel(?![A-Za-z_$])/.test(read('app/companion.html')));
// Internal anchors/routes preserved; #session and legacy #sentinel both explicit.
assert.ok(read('app/companion.html').includes('id="view-sentinel"'));
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(read('app/js/view-nav/00-landing.js'), ctx);
assert.equal(ctx.window.SX.sxLandingView('#session', ''), 'sentinel');
assert.equal(ctx.window.SX.sxLandingView('#sentinel', ''), 'sentinel');
assert.equal(ctx.window.SX.sxLandingView('#app/session', ''), 'sentinel');
// Steward bot name untouched.
assert.ok(read('app/js/modules/05d-scene-setter.js').includes('Steward facilitates'));
console.log('session-rename: PASS');
