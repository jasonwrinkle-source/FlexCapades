const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

/* Jason, 2026-12-27: capades.io picker was different and ugly.
   Root: gate/picker shared the app renderer (expanding categories,
   questions, picker-life) but gate.css still styled the old
   two-column all-maps grid and gate.js had no category toggle,
   flyout, or touch first-tap. Pin parity with the app picker. */
const gateCss = fs.readFileSync(
  'site-tree/public_html/hosted/gate-assets/gate.css', 'utf8');
const gateJs = fs.readFileSync(
  'site-tree/public_html/hosted/gate-assets/gate.js', 'utf8');
const picker = fs.readFileSync('site-tree/public_html/picker.html', 'utf8');
const appCss = fs.readFileSync(
  'app/css/components/04-header-navigation-skins.css', 'utf8');

test('gate picker layout matches app: column of categories, 560px', () => {
  assert.ok(appCss.includes(
    '.skin-menu{display:flex;flex-direction:column;gap:2px;' +
    'width:min(560px,calc(100vw - 16px))'));
  assert.match(gateCss, /\.skin-menu \{[^}]*display: flex;/);
  assert.match(gateCss, /\.skin-menu \{[^}]*flex-direction: column;/);
  assert.ok(gateCss.includes('width: min(560px, calc(100vw - 16px))'));
  // Old all-maps grid is gone from the gate picker.
  assert.ok(!gateCss.includes('grid-template-columns: 1fr 1fr'));
  assert.ok(!gateCss.includes('max-width: min(660px'));
});

test('category, group, life, question styles exist on gate', () => {
  for (const sel of ['.skin-menu-category', '.skin-menu-category-caret',
    '.skin-menu-category-count', '.skin-menu-category-carried',
    '.skin-menu-group', '.skin-menu .skin-questions',
    '.skin-menu .skin-life', '.skin-menu .skin-carried',
    '.skin-questions-flyout']) {
    assert.ok(gateCss.includes(sel), sel);
    assert.ok(appCss.includes(sel.replace(' {', '{').split(' {')[0]) ||
      appCss.includes(sel), 'app has ' + sel);
  }
  assert.match(gateCss, /\.skin-menu-group \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.ok(gateCss.includes(
    '@media (max-width: 700px)'));
  assert.ok(gateCss.includes(
    '.skin-menu-group { grid-template-columns: 1fr; }'));
});

test('gate palette pinned to app picker tokens', () => {
  for (const token of ['--panel: #202521', '--paper-2: #1e221f',
    '--ink: #eff2ec', '--muted: #c5cbc5', '--line: #3b423d',
    '--focus: #63c2c8']) {
    assert.ok(gateCss.includes(token), token);
  }
});

test('desktop flyout, touch inline — same media split as app', () => {
  assert.ok(gateCss.includes('@media (hover: hover) and (pointer: fine)'));
  assert.ok(gateCss.includes('@media (hover: none), (pointer: coarse)'));
  assert.ok(gateCss.includes('.skin-questions-flyout { display: none !important; }'));
  assert.ok(gateCss.includes('Tap again to open'));
});

test('gate.js wires category toggle, flyout, touch first tap', () => {
  assert.ok(gateJs.includes('[data-skin-category]'));
  assert.ok(gateJs.includes('[data-skin-group]'));
  assert.ok(gateJs.includes('skin-questions-flyout'));
  assert.ok(gateJs.includes('(hover:hover) and (pointer:fine)'));
  assert.ok(gateJs.includes('}, 180);'));
  assert.ok(gateJs.includes('mr.right + 8'));
  assert.ok(gateJs.includes('mr.left - fw - 8'));
  assert.match(gateJs, /function closeMenu\(\) \{\s*hideFlyout\(\);/);
  const guard = gateJs.indexOf('!fineHover() && !it.classList');
  const choose = gateJs.indexOf('choose(it);', guard);
  assert.ok(guard !== -1 && choose > guard);
});

test('picker.html does not flash the static fallback grid', () => {
  assert.ok(!picker.includes('openPickerNow'));
  assert.ok(picker.includes('class="view-nav-menu skin-menu"'));
  assert.ok(!picker.includes('__SX_AUTO_OPEN_PICKER')); // front door: talk-door renders menu in-flow, no auto-open overlay
});
