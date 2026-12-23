const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");

// Jason, 2026-12-20: Scribe "Choose specific topics" is hierarchical
// (category -> subcategory -> topic), not one flat checkbox list.
test("Scribe specific-topics picker groups by taxonomy", () => {
  const src = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
  const fn = src.slice(src.indexOf("function sxRefreshScribeScope"));
  const body = fn.slice(0, fn.indexOf("window.SX.sxSendGuideToScribe"));
  assert.ok(body.includes("scribe-scope-category"));
  assert.ok(body.includes("scribe-scope-subcategory"));
  assert.ok(body.includes("cat.subcategories"));
  assert.ok(body.includes("parentTopics"));
  // Selection contract unchanged: checkbox inputs carrying topic ids,
  // checked state preserved across rebuilds.
  assert.ok(body.includes('cb.type = "checkbox"'));
  assert.ok(body.includes("wasChecked"));
  assert.ok(body.includes("selected)\""));
  // Unmapped topics still appear rather than vanishing.
  assert.ok(body.includes('"Other topics"'));
  const css = (read("app/css/components/01ba-variables-shell-profile-export.css") + read("app/css/components/01bb-file-profile-converter-setter.css") + read("app/css/components/01bc-setter-outputs-map-outline.css") + read("app/css/components/01bd-ondeck-outline-profile-chips.css"));
  assert.ok(css.includes("#scribeEncounterScope .scribe-scope-topic"));
});
