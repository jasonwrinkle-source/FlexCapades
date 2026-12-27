const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const css = fs.readFileSync(
  'app/css/components/04-header-navigation-skins.css', 'utf8');
const menu = fs.readFileSync('app/js/view-nav/03-skin-menu.js', 'utf8');
const catalog = fs.readFileSync('app/js/skin-catalog.js', 'utf8');

test('questions still rendered per map row', () => {
  assert.ok(catalog.includes('skin-questions'));
  assert.ok(catalog.includes('SKIN_QUESTIONS'));
});

test('desktop flyout: inline questions never expand the row', () => {
  assert.match(css, /@media\(hover:hover\) and \(pointer:fine\)\{[^}]*\.skin-questions\{display:none\}/);
  assert.ok(css.includes('.skin-questions-flyout{position:fixed'));
  assert.ok(css.includes('.skin-questions-flyout[hidden]{display:none}'));
  // The old in-menu hover expansion is gone.
  assert.ok(!css.includes(
    '.view-nav-item:hover .skin-questions,.skin-menu .view-nav-item:focus-visible .skin-questions{display:flex}'));
});

test('touch: inline expansion, flyout suppressed', () => {
  assert.match(css, /@media\(hover:none\),\(pointer:coarse\)\{/);
  assert.ok(css.includes('.skin-questions-flyout{display:none!important}'));
  assert.ok(css.includes(
    '.view-nav-item.is-questions-open .skin-questions'));
  assert.ok(css.includes('Tap again to open'));
});

test('flyout wiring: delay, flip at edge, dismiss paths', () => {
  assert.ok(menu.includes('skin-questions-flyout'));
  assert.ok(menu.includes('(hover:hover) and (pointer:fine)'));
  assert.ok(menu.includes('}, 180);')); // hover delay, no flash on sweep
  assert.ok(menu.includes('mr.right + 8')); // beside the Picker
  assert.ok(menu.includes('mr.left - fw - 8')); // flips near edge
  assert.ok(menu.includes('addEventListener("mouseleave", hideFlyout)'));
  assert.ok(menu.includes('addEventListener("scroll", hideFlyout)'));
  assert.ok(menu.includes('focusin')); // keyboard focus shows flyout
  // closeMenu hides the flyout too.
  assert.match(menu, /function closeMenu\(\) \{\s*hideFlyout\(\);/);
});

test('touch first tap expands inline, second tap opens', () => {
  assert.ok(menu.includes('!fineHover()'));
  assert.ok(menu.includes('is-questions-open'));
  const guard = menu.indexOf('!fineHover()');
  const choose = menu.indexOf('choose(it);', guard);
  assert.ok(guard !== -1 && choose > guard);
});
