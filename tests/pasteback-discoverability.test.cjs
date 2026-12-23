// Paste-back placement (2026-12-14): no full Paste back button takes
// header or Hot List screen space. "Paste back" is listed plainly in
// the view picker under Map & Rate and opens the universal dialog;
// On Deck itself carries a clear paste section. Source-level guards;
// behavior is verified in a real browser viewport before deploy.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");

const head = readFileSync("app/html/00-head.html", "utf8");
assert.ok(!head.includes("sxPastebackHeaderBtn"), "no header Paste back button");
assert.ok(!head.includes("sx-pasteback-open"), "no header paste-back door class");

const hotList = readFileSync("app/html/02-hot-list.html", "utf8");
assert.ok(!hotList.includes("sxPastebackHotListBtn"), "no Hot List Paste back button");

const tail = readFileSync("app/html/09-tail.html", "utf8");
const itemAt = tail.indexOf('id="sxUniversalPastebackItem"');
assert.ok(itemAt > tail.indexOf(">Hot List</strong>"), "picker item after Hot List");
assert.ok(itemAt < tail.indexOf(">Hypermap</strong>"), "picker item before Hypermap, clear of its tooltip");
assert.ok(tail.includes("<strong>Paste back</strong>"), "picker item plainly labelled");
assert.ok(tail.includes("Paste a receipt → On Deck"), "picker item says where it lands");

const talk = (readFileSync("app/js/modules/05b3a-zero-profile-selection.js", "utf8") + readFileSync("app/js/modules/05b3b-zero-profile-pasteback-parse.js", "utf8") + readFileSync("app/js/modules/05b3c-zero-profile-pending-write.js", "utf8"));
assert.ok(!talk.includes("sx-pasteback-open"), "no header-door wiring remains");
assert.ok(talk.includes('getElementById("sxUniversalPastebackItem")'),
  "installer wires the static picker item");
assert.ok(talk.includes("sxPastebackWired"), "picker item wired once");
assert.ok(talk.includes("menu.hidden = true; sxOpenUniversalPasteback();"),
  "picker item closes the menu and opens the dialog");

const ondeck = readFileSync("app/js/modules/03d4-outline-ondeck.js", "utf8");
assert.ok(ondeck.includes("sx-ondeck-pasteback"), "On Deck paste section");
assert.ok(ondeck.includes("Paste back a receipt"), "On Deck section heading");
assert.ok(ondeck.includes("sxHandleRatingPaste(text.value, [], go, status, null)"),
  "On Deck section uses the whole-map handler");
assert.ok(ondeck.includes("__sxOnDeckPasteText"), "pasted text survives re-renders");
assert.ok(ondeck.includes("Ro.append(__sxOnDeckPastebackPanel())"),
  "panel rendered at the top of On Deck");

for (const cssPath of [
  "app/css/components/04-header-navigation-skins.css",
  "app/css/components/05-outline-relations-importers.css",
]) {
  const css = readFileSync(cssPath, "utf8");
  assert.ok(!css.includes("pasteback-header-btn"), cssPath + ": no header button style");
  assert.ok(!css.includes("switch paste"), cssPath + ": no paste grid area");
}
const css01 = (readFileSync("app/css/components/01ba-variables-shell-profile-export.css", "utf8") + readFileSync("app/css/components/01bb-file-profile-converter-setter.css", "utf8") + readFileSync("app/css/components/01bc-setter-outputs-map-outline.css", "utf8") + readFileSync("app/css/components/01bd-ondeck-outline-profile-chips.css", "utf8"));
assert.ok(css01.includes(".sx-ondeck-pasteback"), "On Deck panel styled");

console.log("pasteback-discoverability ok");
