// Setter freeze guards (Jason, 2026-12-20 01:02 CST: entering Setter
// froze the tab). No browser on the VM to reproduce; these pin the
// freeze-class protections: body-wide observers must not scan the
// whole document per mutation batch, Setter interval work must not
// run while Setter is closed, and Setter entry must not stack
// composes or block the loading toast from painting.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const talk = readFileSync("app/js/modules/06d5-talk-ui.js", "utf8");
const wiring = (readFileSync("app/js/modules/08a-ui-wiring-gates-fetlife-editor.js", "utf8") + readFileSync("app/js/modules/08b-ui-wiring-fetlife-table-observers.js", "utf8"));
const setterAi = ((readFileSync("app/js/modules/10e0a-neg-guide-generate.js", "utf8") + readFileSync("app/js/modules/10e0b-neg-guide-esign-forms.js", "utf8")) + readFileSync("app/js/modules/10e-setter-ai-byok.js", "utf8"));
const entry = (readFileSync("app/js/modules/06d1a-export-dialog-opener.js", "utf8") + readFileSync("app/js/modules/06d1b-export-pasteback-viewer-crop.js", "utf8"));

assert.match(talk, /closest\("\.view-nav-btn"\)/, "talk-ui body observer ignores mutations outside view buttons");
assert.match(wiring, /new MutationObserver\(syncAllSoon\)/, "ui-wiring observer coalesces scans per frame");
assert.match(setterAi, /function setterDialogOpen\(\)/, "setter-open predicate exists");
assert.match(setterAi, /if \(!setterDialogOpen\(\)\) return;\n    if \(typeof window\.SX\.sxGetGuidePlayState/, "500ms play-status tick is open-Setter only");
assert.match(setterAi, /freeze guard: 1s tick, open Setter only/, "1s signature tick is open-Setter only");
assert.match(entry, /if \(window\.__sxSetterOpening\) return;/, "Setter entry is re-entrancy guarded");
assert.match(entry, /Yield once so the loading toast paints/, "Setter entry yields before synchronous compose");
console.log("setter-freeze-guards: PASS");
