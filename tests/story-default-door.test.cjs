"use strict";
/* Story default door (Jason, 2026-12-26 23:03): a map with a
   single profile loaded opens Story by default; multi-profile
   and room flows unchanged; maps one step away; deep links
   unchanged. Candidate on the Story PR #594 base. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const ctx = { window: {} };
vm.runInNewContext(read("app/js/view-nav/00-landing.js"), ctx);
const landing = ctx.window.SX.sxLandingView;

test("default door: exactly one loaded profile opens Story, else Stager", () => {
  for (const hash of ["", "#", "#app", "#scribe", "#whatever", "#layout-solverMidline=1"]) {
    assert.equal(landing(hash, "", 1), "story", hash + " single");
    assert.equal(landing(hash, "", 0), "stager", hash + " zero unchanged");
    assert.equal(landing(hash, "", 2), "stager", hash + " multi unchanged");
    assert.equal(landing(hash, "", 5), "stager", hash + " many unchanged");
    assert.equal(landing(hash, ""), "stager", hash + " unknown count keeps Stager");
    assert.equal(landing(hash, "", null), "stager", hash + " null count keeps Stager");
  }
  assert.equal(landing("", "?skin=questcapades", 1), "story");
  assert.equal(landing("", "?verified=1&skin=sexcapades", 1), "story", "gate return");
  assert.equal(landing("", "?utm_source=share", 1), "story", "campaign");
});

test("explicit deep links keep their meaning at any profile count", () => {
  const cases = [
    ["#app/map", "map"], ["#app/list", "list"], ["#app/import", "import"],
    ["#app/compare", "compare"], ["#session", "sentinel"], ["#sentinel", "sentinel"],
    ["#setter", "setter"], ["#stager", "stager"], ["#scout", "stager"],
    ["#references", "references"], ["#share=AbC_123-xyz", "share"],
    ["#load-profile=AbC_123", "load-profile"], ["#kinktest", "kinktest"],
    // Room join/rejoin: room flow unchanged, never Story.
    ["#room=AB12&k=secretkeyvalue", "room"],
    ["#k=secretkeyvalue&room=AB12", "room"]
  ];
  for (const [hash, want] of cases) {
    for (const count of [0, 1, 2]) {
      assert.equal(landing(hash, "", count), want, hash + " count=" + count);
    }
  }
  assert.equal(landing("", "?ui=deck", 1), "deck");
  assert.equal(landing("", "?shared-profile=1", 1), "shared-profile");
});

test("loaded count is per-map and a lone group counts as multi", () => {
  const state = read("app/js/modules/02j-profile-state.js");
  assert.match(state, /window\.SX\.sxLandingProfileCount = function \(\)/);
  // Same skin filter as the tab strip: other-skin tags excluded,
  // untagged shows everywhere.
  assert.match(state, /!profileSkins\[id\] \|\| !skin \|\| profileSkins\[id\] === skin/);
  // A group profile expands to its cast in Scribe: never the
  // single-profile door.
  assert.match(state, /ids\.length === 1 && ft\[ids\[0\]\] && "group" === ft\[ids\[0\]\]\.kind\) return 2;/);
});

test("boot waits for profile restore, then decides once, capped", () => {
  const menu = read("app/js/view-nav/02-view-menu.js");
  assert.match(menu, /function bootLanding\(\)/);
  assert.match(menu, /if \(window\.SX\.SX_HEADLESS\) return;/);
  // Explicit Setter deep link still opens immediately.
  assert.match(menu, /view === "setter"\) \{\s*\n\s*if \(currentView\(\) === "map"\) goSetter\(\);/);
  // Default door waits on the restore-settle signal with a cap,
  // and stands down if another view already claimed the boot.
  assert.match(menu, /var settled = window\.SX\.sxProfilesRestoreSettled;/);
  assert.match(menu, /settled\.then\(once, once\);/);
  assert.match(menu, /TimerManager\.setTimeout\(once, 5000\);/);
  assert.match(menu, /if \(currentView\(\) !== "map"\) return;/);
  assert.match(menu, /var door = landingDecision\(loadedProfileCount\(\)\);/);
  assert.match(menu, /if \(door === "story"\) goStory\(\);\s*\n\s*else if \(door === "stager"\) goScout\(\);/);
  // hashchange keeps explicit-only handling (no count): a pasted
  // #stager/#setter still routes, nothing yanks to Story mid-use.
  assert.match(menu, /addEventListener\("hashchange", function \(\) \{\s*\n\s*var view = landingDecision\(\);/);
});

test("Story door opens Scribe in Story form; map stays one step away", () => {
  const menu = read("app/js/view-nav/02-view-menu.js");
  assert.match(menu, /function goStory\(\) \{[\s\S]{0,300}sxSetScribeForm\("story"\)[\s\S]{0,200}goScribe\(\);/);
  assert.match(menu, /window\.SX\.sxOpenStory = goStory;/);
  // One step to the map: the view menu's Hypermap item closes
  // Scribe and routes to the map, same as from Stager.
  assert.match(menu, /function goMap\(\) \{[\s\S]{0,200}closeScribe\(\);/);
  const tail = read("app/html/09-tail.html");
  assert.match(tail, /data-view-target="map"/);
  assert.match(tail, /data-view-target="scribe"/);
  assert.match(tail, /data-view-target="scout"/);
});

test("restore settle resolves on every entry path", () => {
  const a = read("app/js/modules/09a-profile-storage-migrations.js");
  assert.match(a, /window\.SX\.sxProfilesRestoreSettled = new Promise/);
  assert.match(a, /function settleProfilesRestore\(\)/);
  const b = read("app/js/modules/09b-profile-storage-live.js");
  // Both the unavailable-store return and the restore finally.
  assert.equal((b.match(/settleProfilesRestore\(\);/g) || []).length, 2);
  const c = read("app/js/modules/09c-profile-storage-menu.js");
  // Missing control, poll give-up, and Remember-off entry.
  assert.equal((c.match(/settleProfilesRestore\(\);/g) || []).length, 3);
});

test("in-place skin pick uses the same door, room view untouched", () => {
  const picker = read("app/js/view-nav/03-skin-menu.js");
  assert.match(picker, /sxLandingProfileCount\(\) === 1/);
  assert.match(picker, /!\(sessionDlg && sessionDlg\.open\)[\s\S]{0,120}sxOpenStory\(\)/);
  assert.match(picker, /else if \(typeof window\.SX\.sxOpenScout === "function"\) window\.SX\.sxOpenScout\(\);/);
  // Cross-host and fallback picks still navigate bare, so the
  // boot landing decides on the new map.
  assert.match(picker, /window\.location\.href = "https:\/\/" \+ targetHost \+ pagePath;/);
  assert.match(picker, /window\.location\.href = u\.pathname \+ u\.search;/);
});

test("ruling and scope recorded as candidate", () => {
  const rulings = read("docs/collaboration/RULINGS.md");
  assert.match(rulings, /2026-12-26 23:03 CST \| Story default door \(candidate\)/);
  assert.match(rulings, /multi-profile and room flows unchanged/);
  assert.match(rulings, /not on main, not hosted/);
});
