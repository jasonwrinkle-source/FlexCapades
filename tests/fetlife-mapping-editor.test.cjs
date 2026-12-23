// FetLife mapping editor: every control in the dialog is wired, edits
// persist on-device, Download/Reset enable only when edits exist.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const wiring = (fs.readFileSync(
  path.join(root, "app/js/modules/08a-ui-wiring-gates-fetlife-editor.js"), "utf8") + fs.readFileSync(
  path.join(root, "app/js/modules/08b-ui-wiring-fetlife-table-observers.js"), "utf8"));
const importer = (fs.readFileSync(
  path.join(root, "app/js/modules/06ba-fetlife-alias-editor.js"), "utf8") + fs.readFileSync(
  path.join(root, "app/js/modules/06bb-fetlife-pipeline.js"), "utf8"));
const tools = fs.readFileSync(
  path.join(root, "app/html/06-tools.html"), "utf8");

test("every fetlifeMap dialog control id is referenced by the wiring", () => {
  const dialog = tools.slice(tools.indexOf('id="fetlifeMapDialog"'));
  const ids = [...dialog.matchAll(/ id="(fetlifeMap[A-Za-z]+|closeFetlifeMap|openFetlifeMap)"/g)]
    .map((m) => m[1]).filter((id) => id !== "fetlifeMapTitle");
  assert.ok(ids.length >= 18, `expected dialog controls, got ${ids.length}`);
  for (const id of ids) {
    assert.ok(wiring.includes(`"${id}"`), `${id} is not wired in 08a/08b-ui-wiring`);
  }
});

test("editor actions call the mapping API, not just lookup", () => {
  for (const call of ["setMapping(", "removeMapping(", "resetMappings(",
                      "editedRows()", "targets()"]) {
    assert.ok(wiring.includes(`fetlifeMap.${call}`), `wiring never calls ${call}`);
  }
  assert.ok(wiring.includes("fetlife-mapping-edits.json"), "download filename");
  assert.ok(wiring.includes("downloadBtn.disabled = !n"), "download gated on edits");
  assert.ok(wiring.includes("resetBtn.disabled = !n"), "reset gated on edits");
});

test("edits persist on-device and reapply on importer load", () => {
  assert.ok(importer.includes("sxFetlifeMapEditsV1"), "storage key");
  assert.ok(importer.includes("flm.persistEdits = function"), "persist fn");
  assert.ok(importer.includes("flm.applySavedEdits();"), "reapply on load");
  assert.ok(!tools.includes("Edits last for this session only"),
    "copy must not claim session-only");
  assert.ok(tools.includes("saved on this device"), "honest persistence copy");
});

test("no module line over 500 chars in touched modules", () => {
  for (const [name, src] of [["08a/08b-ui-wiring", wiring], ["06ba/06bb-fetlife", importer]]) {
    const long = src.split("\n").filter((l) => l.length > 500);
    assert.equal(long.length, 0, `${name} has ${long.length} lines >500`);
  }
});
