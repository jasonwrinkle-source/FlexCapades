const fs=require('fs'),assert=require('assert');
const { roomSource } = require("./helpers/family-source.cjs");
const html=fs.readFileSync('app/html/03-views.html','utf8');
const byok=((fs.readFileSync('app/js/modules/10e0a-neg-guide-generate.js','utf8') + fs.readFileSync('app/js/modules/10e0b-neg-guide-esign-forms.js','utf8')) + fs.readFileSync('app/js/modules/10e-setter-ai-byok.js','utf8'));
const tip=(fs.readFileSync('app/js/modules/03d5a-outline-render-guided-hotlist.js','utf8') + fs.readFileSync('app/js/modules/03d5b-outline-render-open-close-tooltip-arm.js','utf8'));
const strip=html.indexOf('id="setterSharedAiStrip"'),grid=html.indexOf('setter-output-grid');
assert(strip>0&&strip<grid,'shared strip atop both panels');
for(const id of ['setterAiProvider','setterKeyStatus','setterGeminiModel'])assert(html.indexOf(id)>strip&&html.indexOf(id)<grid,id+' in strip');
assert((html.match(/ai-key-manage-btn/g)||[]).length>=1);
assert(!html.includes('id="setterGenerateBtn"')&&!byok.includes('setterGenerateBtn'),'duplicate top generate removed');
assert(byok.includes('genGuideBtn.textContent = "Pick your AI"'),'no-key state on surviving generate');
assert(byok.includes('Regenerate story guide'),'regenerate preserved');
const play=html.indexOf('id="setterPlayBtn"');
assert(play>html.indexOf('id="setterAiPanel"'),'run inside blue panel');
assert(html.slice(play-200,play+300).includes('#059669'),'run green');
assert(html.includes('data-tooltip-name="Session plan"')&&html.includes('data-tooltip-name="Agreements"'));
assert(tip.includes('querySelector?.("h1,h2,h3,h4")'),'tooltip name excludes surfaced buttons');
assert(!/sPlayBtn\.title|pgPlayBtn\.title/.test(byok),'no native title duplicate on play buttons');
assert(!html.includes('both generations use it'),'prose removed');
const ph=html.indexOf('id="stagerPhasesDetails"');
assert(ph>0&&!html.slice(ph,ph+120).includes(' open'),'phases disclosure collapsed by default');
for(const id of ['setterPhasePreset','setterPhaseWarmupOn','setterPhaseMainOn','setterPhaseCooldownOn'])assert(html.indexOf(id)>ph,id+' preserved in disclosure');

{
  const phBlock = html.slice(ph, html.indexOf("</details>", ph));
  assert(!phBlock.includes("setterPhasesLegend") &&
    !phBlock.includes("Scene phases"),
    "phases inner-box label removed, outer heading only");
  assert(!phBlock.includes("scribe-length-field"),
    "phases inner box framing removed");
  assert(phBlock.includes('id="setterPhasePreset"') &&
    phBlock.includes('id="setterPhaseWarmupOn"'),
    "phase controls remain");
  console.log("phases-inner-label-removed PASS");
}
console.log('setter-symmetry PASS');
const loader=fs.readFileSync('app/js/skin-loader/03a-hostname-taxonomy-apply.js','utf8')+fs.readFileSync('app/js/skin-loader/03b-scribe-setter-panels-chips.js','utf8')+fs.readFileSync('app/js/skin-loader/03c-sample-roster-stack-menus.js','utf8');
assert(!loader.includes('sxQuestDefaultOpen'),'Documents not auto-opened');
assert(!/<details class="setter-documents-details[^>]* open/.test(html),'Documents collapsed on entry');
console.log('documents-closed PASS');
const cast=(fs.readFileSync('app/js/modules/10g0-cast-builder-group-builder.js','utf8') + fs.readFileSync('app/js/modules/10g-cast-builder-evaluate.js','utf8'));
assert(cast.includes('["off","Off"],["campaign"'),'Off in Quest purpose pulldown');
assert(!cast.includes('data-setter-onoff'),'no redundant Setter on/off; purpose Off is the switch');
assert(cast.includes('data-scribe-form-pulldown'),'Scribe form selector in header strip');
assert(cast.lastIndexOf('data-operation-pulldown')<cast.lastIndexOf('data-scribe-form-pulldown'),'operation then form selector');
assert(html.includes('id="scribeFormField" hidden'),'old Scribe fieldset hidden anchor');
const room=roomSource();
assert(!room.includes('data-room-setter'),'dead Setter switch renderer/handler removed Phase 1; pulldown is the one home');
assert(room.includes('SETTER — OFF'),'explicit off in prompt');
console.log('setter-off PASS');
assert(html.includes('id="stagerDiscussionDetails"'),'single surface in Stager');
assert(html.includes('id="setterDiscussionSummary"')&&html.includes('id="scribeDiscussionSummary"'),'one-line summaries both views');
assert(html.includes('id="setterDetailsWrap" style="grid-column: 1 / -1;" hidden'),'setter block removed from view');
const loader2=fs.readFileSync('app/js/skin-loader/03a-hostname-taxonomy-apply.js','utf8')+fs.readFileSync('app/js/skin-loader/03b-scribe-setter-panels-chips.js','utf8')+fs.readFileSync('app/js/skin-loader/03c-sample-roster-stack-menus.js','utf8');
assert(loader2.includes('sxSyncDiscussionDetails')&&loader2.includes('sxTranslateSetterDetailsToScribe(src.value)'),'same state, translated for Scribe');
console.log('discussion-single-surface PASS');

// Discussion details (Jason, 2026-12-22 22:58): chips live in
// the disclosure header row and work collapsed; disclosure
// hides/shows the text field only; options box removed.
{
  const wrap = html.indexOf('id="stagerDiscussionDetailsWrap"');
  const summaryEnd = html.indexOf("</summary>", wrap);
  const chips = html.indexOf('id="stagerDiscussionChips"', wrap);
  const text = html.indexOf('id="stagerDiscussionDetails"', wrap);
  assert(wrap > 0 && chips > wrap && chips < summaryEnd,
    "chips in disclosure header row");
  assert(text > summaryEnd, "text field in disclosure body only");
  assert.strictEqual(
    (html.match(/id="stagerDiscussionChips"/g) || []).length, 1,
    "no duplicate chips in body");
  const block = html.slice(wrap, html.indexOf("</details>", wrap));
  assert(!block.includes("scribe-details-field"),
    "discussion details options box removed");
  assert(block.includes('class="discussion-details-text"'),
    "bare text field remains");
  assert(loader2.includes("ev.stopPropagation()"),
    "chip tap collapsed does not toggle disclosure");
  assert(loader2.includes("area.offsetParent !== null"),
    "chip tap collapsed does not focus hidden text field");
  console.log("discussion-details-chips-header PASS");
}

assert(html.includes('id="scribeGuideBriefDetails"')&&html.includes('Scene guide brief — none'),'brief disclosure collapsed empty');
assert(loader2.includes('riding in the prompt'),'brief state in label');
console.log('guide-brief-disclosure PASS');
assert(html.includes('id="stagerPhasesDetails"')&&html.includes('data-phases-summary'),'phases in Stager, summaries elsewhere');
assert(loader2.includes('Statement of differences')&&loader2.includes('Communion'),'operation document naming');
assert(loader2.includes('Dissertation defense')&&loader2.includes('expSlider.value = "3"'),'depth levels and default');
const toast=(fs.readFileSync('app/js/modules/05b3a-zero-profile-selection.js','utf8') + fs.readFileSync('app/js/modules/05b3b-zero-profile-pasteback-parse.js','utf8') + fs.readFileSync('app/js/modules/05b3c-zero-profile-pending-write.js','utf8'));
assert(toast.includes('duration: 3500')&&!toast.includes('sxShowStatusToast(msg, { tone: "error" })'),'no-receipt toast auto-dismisses');
const unitOrder=html.indexOf('value="minutes"')<html.indexOf('value="words"');
assert(unitOrder,'minutes first');
console.log('amendments-8-13 PASS');
