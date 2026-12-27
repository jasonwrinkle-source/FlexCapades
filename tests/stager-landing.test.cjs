"use strict";
/* Stager landing (Jason, 2026-12-20): every skin opens on Stager,
   not the hypermap; explicit deep links keep their meaning. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// The pure landing decision, vm-loaded standalone as shipped.
const ctx = { window: {} };
vm.runInNewContext(read("app/js/view-nav/00-landing.js"), ctx);
const landing = ctx.window.SX.sxLandingView;
assert.equal(typeof landing, "function");

test("bare entry lands on Stager for every skin and genre", () => {
  const skins = fs.readdirSync(path.join(root, "app/data/skins"))
    .filter((f) => f.endsWith(".json"));
  assert.equal(skins.length, 37); // Ludo/Chrono/Philia/Teleo/Nomo 2026-12-20; Labor/Kin/Soma/Topo 2026-12-21
  const genres = new Set();
  for (const file of skins) {
    const skin = JSON.parse(read("app/data/skins/" + file));
    genres.add((skin.scribe || {}).genre);
    const id = file.replace(/\.json$/, "");
    // Direct skin URL (subdomain boot), ?skin= pick, gate return.
    assert.equal(landing("", ""), "stager", id + " bare");
    assert.equal(landing("", "?skin=" + id), "stager", id + " ?skin=");
    assert.equal(landing("", "?verified=1&skin=" + id), "stager", id + " gate return");
    assert.equal(landing("#app", ""), "stager", id + " plain app route");
    assert.equal(landing("#", "?utm_source=share"), "stager", id + " campaign");
  }
  // Play/story and discussion skins alike: no genre carve-out.
  assert.ok(genres.has("story") && genres.has("discussion"), [...genres].join(","));
});

test("explicit deep links keep their meaning", () => {
  const cases = [
    ["#app/map", "", "map"], ["#app/mapview", "", "map"], ["#map", "", "map"],
    ["#app/list", "", "list"], ["#app/listview", "", "list"],
    ["#app/import", "", "import"], ["#app/scan", "", "import"],
    ["#app/compare", "", "compare"],
    ["#sentinel", "", "sentinel"],
    ["#setter", "", "setter"], ["#app/setter", "", "setter"],
    ["#stager", "", "stager"], ["#app/stager", "", "stager"], ["#scout", "", "stager"],
    ["#references", "", "references"],
    ["#share=AbC_123-xyz", "", "share"],
    ["#load-profile=AbC_123", "", "load-profile"],
    ["#kinktest", "", "kinktest"],
    // Room join / rejoin QR: explicit intent, opens Sentinel as before.
    ["#room=AB12&k=secretkeyvalue", "", "room"],
    ["#k=secretkeyvalue&room=AB12", "", "room"],
    ["", "?ui=deck", "deck"],
    ["", "?shared-profile=1", "shared-profile"],
    // A route plus the app's layout bookkeeping still routes.
    ["#app/list&layout-solverMidline=1", "", "list"],
    ["#app/map&layout-solverMidline=0", "", "map"]
  ];
  for (const [hash, search, want] of cases) {
    assert.equal(landing(hash, search), want, hash + " " + search);
  }
});

test("returning user: layout bookkeeping alone lands on Stager, no stored view", () => {
  // The app writes layout-* tokens into the hash on every boot;
  // a reload carrying only those is not explicit map intent.
  assert.equal(landing("#layout-solverMidline=1", ""), "stager");
  assert.equal(landing("&layout-solverMidline=1", ""), "stager");
  // Unknown hashes and the removed Scribe door boot like the plain
  // app route: Stager now, hypermap before.
  assert.equal(landing("#scribe", ""), "stager");
  assert.equal(landing("#whatever", ""), "stager");
  // No stored-view restoration exists to reopen the hypermap.
  for (const f of ["00-landing.js", "02-view-menu.js", "03-skin-menu.js"]) {
    const src = read("app/js/view-nav/" + f);
    assert.doesNotMatch(src, /localStorage|sessionStorage/, f + " reads no stored view");
  }
});

test("boot wiring: default door decides after restore, deep links honored, headless untouched", () => {
  const menu = read("app/js/view-nav/02-view-menu.js");
  assert.match(menu, /function bootLanding\(\)/);
  assert.match(menu, /if \(window\.SX\.SX_HEADLESS\) return;/);
  // Story default door (Jason, 2026-12-26 23:03) supersedes the
  // unconditional Stager boot only for a single loaded profile;
  // zero/multi still open Stager through goScout.
  assert.match(menu, /if \(door === "story"\) goStory\(\);\s*\n\s*else if \(door === "stager"\) goScout\(\);/);
  assert.match(menu, /view === "setter"\) \{\s*\n\s*if \(currentView\(\) === "map"\) goSetter\(\);/);
  // In-app hash paste to #stager/#setter works too.
  assert.match(menu, /addEventListener\("hashchange"[\s\S]{0,300}goScout\(\)[\s\S]{0,200}goSetter\(\)/);
  // Selecting Stager still only opens the view: no room is created.
  assert.match(menu, /Start room \/ Join a room are explicit taps/);
  // Join order: the decision module sorts before the view menu in
  // the build's sorted view-nav join.
  const parts = fs.readdirSync(path.join(root, "app/js/view-nav")).sort();
  assert.ok(parts.indexOf("00-landing.js") < parts.indexOf("02-view-menu.js"), parts.join(","));
});

test("skin picker selection lands on Stager on every path", () => {
  const picker = read("app/js/view-nav/03-skin-menu.js");
  // Cross-host pick: leftover hash does not ride along.
  assert.match(picker, /window\.location\.href = "https:\/\/" \+ targetHost \+ pagePath;/);
  assert.doesNotMatch(picker, /targetHost \+ pagePath \+ \(window\.location\.hash/);
  // In-place pick: the default door opens after the skin loads —
  // Story for a single loaded profile (2026-12-26 23:03), else
  // Stager through sxOpenScout.
  assert.match(picker, /loader\.load\(skin, skinName\(item\)\)\.then\(function \(\) \{[\s\S]{0,900}sxOpenStory\(\)[\s\S]{0,200}sxOpenScout\(\)/);
  // Fallback ?skin= navigation carries no hash either.
  assert.match(picker, /window\.location\.href = u\.pathname \+ u\.search;/);
});

test("map still opens correctly after a Stager landing", () => {
  const menu = read("app/js/view-nav/02-view-menu.js");
  // Menu Hypermap closes Stager and routes to the map.
  assert.match(menu, /function goMap\(\) \{[\s\S]{0,200}closeScout\(\);[\s\S]{0,200}closeListViaRoute\(\);/);
  assert.match(menu, /location\.hash = "#app\/map"/);
  // The map route renders on entry when nothing has painted yet,
  // and reuses the boot paint when it has.
  const routes = (read("app/js/modules/06ea-kinktest-routes-layout-apply.js") + read("app/js/modules/06eb-layout-api-deknotter-fit.js") + read("app/js/modules/06ec-deknotter-autofit-boot.js"));
  assert.match(routes, /function sxFollowMapRoute\(\)/);
  assert.match(routes, /In && In\.children\.length > 0 \|\| sxRouteRender\(\)/);
  // View label follows the open Stager section, not the hash.
  assert.match(menu, /if \(scoutDlg && scoutDlg\.open\) return "Stager";/);
});

test("PWA start_url and root router reach the landing decision unchanged", () => {
  const manifests = fs.readdirSync(path.join(root, "site-tree/public_html/manifests"))
    .filter((f) => f.endsWith(".json"));
  assert.ok(manifests.length >= 19, manifests.length + " manifests");
  for (const f of manifests) {
    assert.equal(JSON.parse(read("site-tree/public_html/manifests/" + f)).start_url, "/", f);
  }
  assert.equal(JSON.parse(read("site-tree/public_html/manifest.json")).start_url, "/");
  // Root router forwards query + fragment, so a deep link through
  // "/" stays explicit and a bare "/" lands on Stager in the app.
  const index = read("site-tree/public_html/index.html");
  assert.match(index, /window\.location\.replace\(path \+ qs \+ frag\)/);
});

test("Companion names the landing; ? help still maps Stager", () => {
  const comp = read("app/companion.html");
  assert.match(comp, /Every map opens on <a href="#view-stager">Stager<\/a>/);
  assert.ok(comp.includes('id="view-stager"'), "Stager section exists");
  const help = read("app/js/modules/06d6-context-help.js");
  assert.match(help, /\["#sceneScoutDialog", "view-stager"\]/);
  assert.match(help, /if \(open\("sceneScoutDialog"\)\) return "scout";/);
});
