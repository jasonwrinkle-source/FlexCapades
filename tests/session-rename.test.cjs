const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
// Display rename: menu + Companion say Session, no standalone Sentinel.
const tail = read('app/html/09-tail.html');
assert.ok(tail.includes('data-tooltip-name="Session"'));
// Sentinel is now the mailbox bot's name (Jason, 2026-12-21);
// companion may name the bot (Share via Sentinel) but never the
// room/view, which is Session.
assert.ok(!/Sentinel (room|view|session)/i.test(read('app/companion.html')));
assert.ok(read('app/companion.html').includes('Share via Sentinel'));
// Internal anchors/routes preserved; #session and legacy #sentinel both explicit.
assert.ok(read('app/companion.html').includes('id="view-sentinel"'));
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(read('app/js/view-nav/00-landing.js'), ctx);
assert.equal(ctx.window.SX.sxLandingView('#session', ''), 'sentinel');
assert.equal(ctx.window.SX.sxLandingView('#sentinel', ''), 'sentinel');
assert.equal(ctx.window.SX.sxLandingView('#app/session', ''), 'sentinel');
// Steward bot name untouched.
assert.ok((read('app/js/modules/05da-setter-plan.js') + read('app/js/modules/05db-operation-stance.js') + read('app/js/modules/05dc-zero-profile-setter.js') + read('app/js/modules/05dd-steward-prompt.js')).includes('Steward facilitates'));

// --- YoBiche FAIL coverage (2026-12-20): no user-facing Sentinel ---
const standalone = /(?<![A-Za-z_$/-])Sentinel(?![A-Za-z_$-])/;
for (const p of ['site-tree/public_html/hosted/quickstart.html',
  'site-tree/public_html/hosted/faq.html',
  'site-tree/public_html/hosted/glossary.html',
  'packaging-scripts/docs_skin_lib/emit.py',
  'site-tree/public_html/picker.html',
  'site-tree/public_html/sw.js',
  'app/gate.html',
  'app/js/modules/06d2a-identity-pickers.js',
  'app/js/avatar-music.js',
  'site-tree/indaba.capades.io/data/metaindabacapades.json']) {
  assert.ok(!standalone.test(read(p)), p + ' still says Sentinel');
}
assert.ok(read('site-tree/public_html/picker.html').includes('#session'),
  'picker links #session');
assert.ok(read('site-tree/public_html/sw.js').includes("/hosted/app.html#session"),
  'SW notification opens #session');
assert.ok(read('app/gate.html').includes('#session'), 'gate nav has Session');
// 24 skin playGuideDesc + Flex xfl0031 renamed; Polis Sentinel ICBM is
// a real-world name and stays.
const skinFiles = fs.readdirSync('app/data/skins').filter(f => f.endsWith('.json'));
let playGuideFixed = 0;
for (const f of skinFiles) {
  const skin = JSON.parse(read('app/data/skins/' + f));
  const desc = skin.sceneSetter && skin.sceneSetter.panel &&
    skin.sceneSetter.panel.playGuideDesc || '';
  assert.ok(!desc.includes('Sentinel'), f + ' playGuideDesc still Sentinel');
  if (desc.includes('Scene Session can read it back')) playGuideFixed++;
}
assert.equal(playGuideFixed, 24, '24 playGuideDesc entries renamed');
const flex = JSON.parse(read('app/data/skins/flexcapades.json'));
const xfl0031 = flex.categories.flatMap(c => c.topics || [])
  .find(t => t.id === 'xfl0031');
assert.equal(xfl0031.name, 'Scene Session');
assert.equal(xfl0031.glyphLabel, 'session shield and clock');
// Case-insensitive over user-facing text; the preserved Companion
// anchor URL (#flex-scene-sentinel) is internal and stays.
const xfl0031Text = JSON.stringify(xfl0031, (k, v) => k === 'url' ? undefined : v);
assert.ok(!/sentinel/i.test(xfl0031Text), 'xfl0031 user-facing text clean, case-insensitive');
const polis = read('app/data/skins/poliscapades.json');
assert.ok(polis.includes('Sentinel ICBM'), 'Polis ICBM name untouched');

console.log('session-rename: PASS');
