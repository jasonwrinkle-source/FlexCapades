// Scribe story restoration (owner ruling 2026-12-14): two forms
// Discussion/Story on every map, skin genre default + explicitness
// ceiling only, prompted installments inside story mode, story
// receipt, Scene Guide rename.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const read = p => readFileSync(p, "utf8");
const scribe = (read("app/js/modules/05ba-scribe-cast-match.js") + read("app/js/modules/05bb-scribe-match-data.js") + read("app/js/modules/05bc-scribe-prompt-dialog.js"));
const prompts = (read("app/js/modules/05b2a-scribe-pole-encounter-text.js") + read("app/js/modules/05b2b-scribe-composers-match-data.js") + read("app/js/modules/05b2c-scribe-research-finishers.js"));
const compat = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
const html = read("app/html/03-views.html");
const manual = read("app/companion.html");

// Form chooser in dialog, delivery inside story.
for (const id of ["scribeFormDiscussion", "scribeFormStory", "scribeDeliveryOneshot", "scribeDeliveryInstallments", "scribeDeliveryWrap"])
  assert.ok(html.includes(id), id);
assert.ok(html.includes("Installments with prompting"));

// Skin genre is default only; user choice overrides.
assert.ok(scribe.includes("sxScribeSkinDefaultForm"));
assert.ok(scribe.includes("sxScribeFormChoice"));
assert.ok(scribe.includes("window.SX.sxSetScribeForm"));
assert.ok(compat.includes("sxSyncScribeFormField"));

// Explicitness ceiling: erotic composer only under Explicitness label.
assert.ok(scribe.includes("sxScribeExplicitCeiling"));
assert.ok(scribe.includes("sxComposeScribeStoryVanilla(promptCtx)"));
assert.ok(prompts.includes("function sxComposeScribeStoryVanilla"));
assert.ok(prompts.includes("reasons ride as character motivation"));

// Prompted installments delivery contract.
assert.ok(prompts.includes("DELIVERY — INSTALLMENTS WITH PROMPTING"));
assert.ok(prompts.includes("participant in the story"));
assert.ok(prompts.includes("DELIVERY — ONE-SHOT"));

// Story receipt in same paste-back grammar.
assert.ok(scribe.includes("STORY RECEIPT"));
assert.ok(scribe.includes("const ratingSection = isStory"));

// Scene Guide rename; story owns its name.
assert.ok(!html.includes("Story Guide"), "html rename");
assert.ok(!manual.includes("Story Guide"), "manual rename");
assert.ok(manual.includes("two forms on every map"));
assert.ok(!manual.includes("depends on the skin, not on the button"));

// Form chooser (2026-12-16): compact Discussion/Story segmented
// control surfaced on every map — no disclosure hiding Story.
// Sex segment reads "Story — custom literotica".
assert.ok(html.includes("scribeFormStoryLabel"));
assert.ok(html.includes("sx-form-segmented"), "segmented form control in html");
assert.ok(html.includes("sx-form-segment"), "segment labels in html");
assert.ok(!compat.includes("Story form (optional)"), "no story disclosure summary");
assert.ok(!compat.includes("Story stays available under the disclosure"));
assert.ok(compat.includes("Story — custom literotica"));
assert.ok(compat.includes("both first-class forms here"));
assert.ok(manual.includes("segmented control on every map"));
assert.ok(!manual.includes("deemphasized but never removed"));

// Scribe switch (2026-12-19): Off is a first-class segment.
assert.ok(html.includes('name="scribeForm" value="off"'), "Off radio in Scribe view");
assert.ok(compat.includes("independent, both on by default"), "Off explained plainly, independent switches default on");
assert.ok(compat.includes("only its explicit Off segment stops it"), "visiting/skipping Scribe flips nothing");

console.log("scribe-story-restoration: PASS");
