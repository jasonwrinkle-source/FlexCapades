// Paste-back discoverability (2026-12-14): the universal paste-back door
// must be visible in the app header and the Hot List titlebar, and On
// Deck itself must carry a clear paste section — not only a buried
// view-menu item. Source-level guards; behavior is verified in a real
// browser viewport before deploy.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");

const head = readFileSync("app/html/00-head.html", "utf8");
assert.ok(head.includes('id="sxPastebackHeaderBtn"'), "header Paste back button");
assert.ok(head.includes("sx-pasteback-open"), "header button carries the door class");
assert.ok(/>Paste back<\/button>/.test(head), "header button is plainly labelled");

const hotList = readFileSync("app/html/02-hot-list.html", "utf8");
assert.ok(hotList.includes('id="sxPastebackHotListBtn"'), "Hot List titlebar Paste back button");

const talk = readFileSync("app/js/modules/05b3-map-talk.js", "utf8");
assert.ok(talk.includes('closest(".sx-pasteback-open")'), "delegated wiring for header doors");
assert.ok(talk.includes("sxOpenUniversalPasteback()"), "doors open the universal dialog");
assert.ok(talk.includes("sxUniversalPastebackItem"), "view-menu item kept");

const ondeck = readFileSync("app/js/modules/03d4-outline-ondeck.js", "utf8");
assert.ok(ondeck.includes("sx-ondeck-pasteback"), "On Deck paste section");
assert.ok(ondeck.includes("Paste back a receipt"), "On Deck section heading");
assert.ok(ondeck.includes("sxHandleRatingPaste(text.value, [], go, status, null)"),
  "On Deck section uses the whole-map handler");
assert.ok(ondeck.includes("__sxOnDeckPasteText"), "pasted text survives re-renders");
assert.ok(ondeck.includes("Ro.append(__sxOnDeckPastebackPanel())"),
  "panel rendered at the top of On Deck");

const css04 = readFileSync("app/css/components/04-header-navigation-skins.css", "utf8");
assert.ok(css04.includes('"title switch paste center review"'), "header grid has a paste area");
const css01 = readFileSync("app/css/components/01-fonts-variables-base.css", "utf8");
assert.ok(css01.includes(".sx-ondeck-pasteback"), "On Deck panel styled");

console.log("pasteback-discoverability ok");
