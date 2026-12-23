const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");

// Jason, 2026-12-20: audit the symmetry between the Agreements and
// session plan documents in Setter; pull out the common elements.
test("both document headers carry Copy + Download, disclosed or not", () => {
  const html = read("app/html/03-views.html");
  const header = (id) => {
    const i = html.indexOf(`id="${id}"`);
    assert.ok(i >= 0, id);
    return html.slice(i, html.indexOf("</summary>", i));
  };
  const agreements = header("negotiationGuideDetails");
  assert.ok(agreements.includes('id="copyNegotiationGuide"'));
  assert.ok(agreements.includes('id="downloadNegotiationGuide"'));
  assert.ok(agreements.includes("sx-header-surfaced"));
  const plan = header("playGuideDetails");
  assert.ok(plan.includes('id="copyNegotiation"'));
  assert.ok(plan.includes('id="downloadPlayGuide"'),
    "download session plan prompt sits in the header with copy");
  assert.ok(plan.includes("sx-header-surfaced"));
  // exactly one download button, not a body duplicate
  assert.strictEqual((html.match(/id="downloadPlayGuide"/g) || []).length, 1);
  // header buttons never float/stick (standing ruling)
  const css = read("app/css/components/09-talk-ui.css");
  assert.ok(!/\.sx-header-surfaced\{[^}]*(sticky|fixed)/.test(css));
});

test("no Compare settings name collision; intros are truthful", () => {
  const html = read("app/html/03-views.html");
  assert.ok(html.includes("Details, lengths &amp; phases"),
    "controls disclosure renamed");
  assert.ok(!html.includes("Compare settings &amp; scene details"));
  assert.ok(!html.includes("each carries the compare-settings stamp"),
    "false Documents intro claim gone");
  assert.ok(html.includes("They do not carry identical contents"));
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  assert.ok(!setter.includes("idea pool the AI may arrange into a plan"),
    "overstated source-material intro gone");
  assert.ok(setter.includes("instead of this phase grouping"));
  assert.ok(setter.includes(
    "carried in the copy/download session plan prompt"));
});

test("one shared Compare settings block; dead builder removed", () => {
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  assert.ok(setter.includes("function sxCompareSettingsBlockHtml(ids)"));
  assert.strictEqual(
    (setter.match(/sxCompareSettingsBlockHtml\(/g) || []).length, 3,
    "definition + discussion panel + map-talk panel");
  assert.ok(!setter.includes("sxDiscussionDataBlock"),
    "uncalled discussion-data builder removed");
  const dialog = (read("app/js/modules/06d1a-export-dialog-opener.js") + read("app/js/modules/06d1b-export-pasteback-viewer-crop.js"));
  assert.ok(dialog.includes("sxCompareSettingsBlockHtml(i.ids)"),
    "play panel uses the same block, not a bare stamp");
  assert.ok(read("app/js/modules/02a1-pack-bridge.js")
    .includes("var sxCompareSettingsBlockHtml = sxPackStub"));
  assert.ok(read("app/data/build-bundle.py")
    .includes('"sxCompareSettingsBlockHtml"'));
});

test("length legends use Agreements / session plan naming", () => {
  const html = read("app/html/03-views.html");
  assert.ok(html.includes(">Agreements length</legend>"));
  assert.ok(html.includes(">Session plan length</legend>"));
});

test("help covers Documents and the three blocks", () => {
  const comp = read("app/companion.html");
  for (const a of ["view-setter-documents", "view-setter-compare-settings",
    "view-setter-ground-rules", "view-setter-discussion-source"]) {
    assert.ok(comp.includes(`id="${a}"`), a);
    assert.ok(comp.includes(`href="#${a}"`), a + " in Setter contents");
  }
  const help = read("app/js/modules/06d6-context-help.js");
  assert.ok(help.includes('"view-setter-documents"'));
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  for (const a of ["view-setter-compare-settings",
    "view-setter-ground-rules", "view-setter-discussion-source"]) {
    assert.ok(setter.includes(`data-help="${a}"`), a + " tagged");
  }
  const html = read("app/html/03-views.html");
  assert.strictEqual(
    (html.match(/data-help="view-setter-documents"/g) || []).length, 2);
});

test("session plan prompt carries stamp + ground rules (Jason 2026-12-20)", () => {
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  // the moderation composer is the one prompt copy/download/generate read
  const i = setter.indexOf("function sxComposeSetterModeration");
  const body = setter.slice(i, setter.indexOf("function sxStoreDiscussionAgreement", i));
  assert.ok(body.includes("sxWriterStamp(ids)"), "stamp in session plan prompt");
  assert.ok(body.includes("sxGroundRulesBlock(mod)"),
    "shared ground-rules block, not a fork");
  assert.ok(!body.includes("DISCUSSION DATA") && !body.includes("warmup"),
    "idea pool stays out of the session plan prompt");
  // copy + download + generate all read playGuidePromptText (no divergence)
  const dialog = (read("app/js/modules/06d1a-export-dialog-opener.js") + read("app/js/modules/06d1b-export-pasteback-viewer-crop.js"));
  assert.ok((dialog.match(/playGuidePromptText\(\)/g) || []).length >= 2,
    "copy and download read the same prompt");
  const byok = ((read("app/js/modules/10e0a-neg-guide-generate.js") + read("app/js/modules/10e0b-neg-guide-esign-forms.js")) + read("app/js/modules/10e-setter-ai-byok.js"));
  assert.ok(byok.includes("sxPlayGuidePromptText()"),
    "generate reads the same prompt");
  // conversation-guide prompt injects the block once, separately
  const j = setter.indexOf("function negotiationDiscussionPlanPromptText");
  const guide = setter.slice(j, setter.indexOf("window.SX.sxNegotiationDiscussionPlanPromptText", j));
  assert.strictEqual((guide.match(/sxGroundRulesBlock\(/g) || []).length, 1,
    "no double injection in conversation-guide prompt");
  // intros/help now say so truthfully
  assert.ok(read("app/html/03-views.html").includes(
    "session plan prompt carries the stamp, the ground rules"));
  const comp = read("app/companion.html");
  assert.ok(comp.includes("carried in the copy/download session plan prompt"));
  assert.ok(!comp.includes("instead of this block"));
});
