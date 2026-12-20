const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

const css = fs.readFileSync("app/css/components/04-header-navigation-skins.css", "utf8");
const head = fs.readFileSync("app/html/00-head.html", "utf8");

test("header controls flush to top, bar thinned", () => {
  assert.match(css, /--sx-view-header-height:46px/);
  assert.match(css, /main\.shell\{padding-top:0\}/);
  assert.match(css, /main\.shell>header\.intro\{align-items:start;padding:0 4px\}/);
});

test("view selector is plain menu text with caret, no button box", () => {
  const block = css.match(/main\.shell>header\.intro>\.map-view-switch\{([^}]*)\}/)[1];
  assert.match(block, /border:0/);
  assert.match(block, /background:transparent/);
  assert.match(block, /box-shadow:none/);
  assert.match(block, /width:auto/);
  assert.match(head, /id="mapListViewButton"[^>]*>Hypermap ▾</);
});

test("skin name carries a visible down arrow and menu semantics", () => {
  assert.match(head, /class="sx-brand-caret">▾</);
  assert.match(head, /aria-controls="skinMenu" aria-haspopup="menu"[^>]*id="openAppAbout"/);
  assert.match(css, /\.sx-brand-caret\{font-size:\.72em[^}]*color:var\(--ink\)/);
});

test("skin picker: three activity across top, stance below in three columns", () => {
  assert.match(css, /\.skin-menu\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:700px\)\{\s*\.skin-menu\{grid-template-columns:repeat\(2/);
  const ctx = { window: {}, document: undefined, location: { hostname: "flex.capades.io", search: "" }, URLSearchParams };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), ctx);
  const menu = { innerHTML: "" };
  ctx.SX.SX_RENDER_SKIN_MENU(menu, "flexcapades");
  const ids = [...menu.innerHTML.matchAll(/data-skin="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, 28); // Responsacapades picker-visible (Jason 2026-12-20)
  assert.deepEqual(ids.slice(0, 3), ["dancecapades", "questcapades", "sexcapades"]);
  assert.ok(menu.innerHTML.indexOf("Activity Maps") < menu.innerHTML.indexOf('data-skin="dancecapades"'));
  assert.ok(menu.innerHTML.indexOf("Stance Maps") > menu.innerHTML.indexOf('data-skin="sexcapades"'));
  assert.ok(menu.innerHTML.indexOf("Stance Maps") < menu.innerHTML.indexOf('data-skin="aesthcapades"'));
});
