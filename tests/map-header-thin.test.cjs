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

test("skin picker: action maps across top, then clusters in three columns", () => {
  assert.match(css, /\.skin-menu\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:700px\)\{\s*\.skin-menu\{grid-template-columns:repeat\(2/);
  const ctx = { window: {}, document: undefined, location: { hostname: "flex.capades.io", search: "" }, URLSearchParams };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/js/skin-catalog.js", "utf8"), ctx);
  const menu = { innerHTML: "" };
  ctx.SX.SX_RENDER_SKIN_MENU(menu, "flexcapades");
  const ids = [...menu.innerHTML.matchAll(/data-skin="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, 33); // Ludo/Chrono/Philia/Teleo/Nomo picker-visible (Jason 2026-12-20)
  assert.deepEqual(ids.slice(0, 3), ["dancecapades", "questcapades", "sexcapades"]);
  // Five clusters (Jason, 2026-12-20): action on top, then science,
  // belief, society, everyday — each skin under its own header.
  const headers = ["Action maps — give / receive", "Science and math",
    "Belief and ultimate questions", "Society, tech and dialogue", "Everyday life"];
  const at = headers.map(h => menu.innerHTML.indexOf(h));
  assert.ok(at.every((v, i) => v >= 0 && (i === 0 || v > at[i - 1])), "cluster headers in order");
  assert.ok(at[0] < menu.innerHTML.indexOf('data-skin="dancecapades"'));
  assert.ok(menu.innerHTML.indexOf('data-skin="chemcapades"') > at[1]);
  assert.ok(menu.innerHTML.indexOf('data-skin="tripcapades"') > at[2]);
  assert.ok(menu.innerHTML.indexOf('data-skin="tripcapades"') < at[3]);
  assert.ok(menu.innerHTML.indexOf('data-skin="aesthcapades"') > at[4]);
  assert.deepEqual(ids.slice(3, 6), ["chemcapades", "biocapades", "quantacapades"]);
  for (const id of ids) assert.ok(ctx.SX.SX_SKINS[id].cluster, id + " carries a cluster");
  assert.equal(ctx.SX.SX_SKIN_CLUSTERS.length, 5);
});
