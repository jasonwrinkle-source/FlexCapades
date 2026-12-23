const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const read = (p) => fs.readFileSync(p, "utf8");

// Jason, 2026-12-20: surface ONE operation stance set beside
// the session plan, following the chosen operation (pared from
// all four the same night), and feed those same canonical
// sets to the prompts so the two performances cannot drift.
// Stance sets are prompts in themselves, not documents: stances
// to talk to an AI with outside prose form; a prose addendum
// turns a set into prose. Positions only, never reasons.

// Run the canonical layer itself against stubbed engines: the
// layer is the one computation both forms render from.
function loadLayer() {
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  const start = setter.indexOf("const SX_OPERATION_STANCE_SETS");
  const end = setter.indexOf("window.SX.sxOperationPromptBlock");
  assert.ok(start >= 0 && end > start, "canonical layer present");
  const layer = setter.slice(start, setter.indexOf("\n", end));
  const item = (id, label, score, extra) => Object.assign({
    id, label, score, kind: "interest",
    detail: "RECEIPT-WITH-REASONS Why: secret reason text"
  }, extra || {});
  const sandbox = {
    window: { SX: {} },
    chosenOp: "",
    genreDefault: "cross",
    sxSetterOperation: function () {
      return sandbox.chosenOp || sandbox.genreDefault;
    },
    sxSetterOperationDefault: function () {
      return sandbox.genreDefault;
    },
    vt: { a: {}, b: {} },
    sxHeatFor: () => 0,
    sxVeilFor: () => 50,
    sxCollisionAwareNames: (ids) => ids.map((id) => id.toUpperCase()),
    sxWriterStamp: () => "COMPARE SETTINGS — stamp",
    sxDecodeTopicStance: () => ({}),
    sxRatingProseText: () => "holds the pole",
    sxTopicPassesVeil: (topicId) => topicId !== "veiled-topic",
    sxEncounterMatchData: (ids, op) => ({
      established: [
        item(op + "-topic", op + " label", 80),
        item("veiled-topic", "Veiled label", 90),
        item("fantasy-topic", "Fantasy label", 70, { fantasyOnly: true })
      ],
      curious: [item(op + "-curious", op + " curious label", 30)]
    })
  };
  vm.createContext(sandbox);
  vm.runInContext(layer, sandbox);
  sandbox.window.SX.__sandbox = sandbox;
  return sandbox.window.SX;
}

test("each operation stance set states its computed set, positions only", () => {
  const SX = loadLayer();
  const built = SX.sxOperationSets(["a", "b"]);
  assert.deepStrictEqual(Object.keys(built.sets).sort(),
    ["cross", "minus", "straight"]);
  for (const op of ["cross", "straight", "minus"]) {
    const doc = SX.sxOperationStanceSetText(["a", "b"], op, built);
    assert.ok(doc.includes(op + " label"), op + " set in document");
    assert.ok(doc.includes("A: holds the pole"), op + " position stated");
    assert.ok(!doc.includes("secret reason"), op + " no reasons leak");
    assert.ok(!doc.includes("RECEIPT"), op + " no receipt detail");
    assert.ok(!doc.includes("Veiled label"), op + " Veiled withheld");
    assert.ok(!doc.includes("Fantasy label"), op + " fantasy-only out");
    assert.ok(doc.includes("Positions only"), op + " positions-only note");
  }
  assert.ok(SX.sxOperationStanceSetText(["a", "b"], "cross", built)
    .includes("WHAT WEAVES TOGETHER — ⋈ COMMUNION"));
  assert.ok(SX.sxOperationStanceSetText(["a", "b"], "straight", built)
    .includes("COMMON CREED — ⊙ COMMON GROUND"));
  assert.ok(SX.sxOperationStanceSetText(["a", "b"], "minus", built)
    .includes("STATEMENT OF DIFFERENCES — ⊖ CIRCLE MINUS"));
});

test("prompt block carries the identical position lines as the stance set", () => {
  const SX = loadLayer();
  const built = SX.sxOperationSets(["a", "b"]);
  for (const op of ["cross", "straight", "minus"]) {
    const doc = SX.sxOperationStanceSetText(["a", "b"], op, built);
    const block = SX.sxOperationPromptBlock(["a", "b"], op, built);
    for (const line of built.sets[op].map((x) => x.line)) {
      assert.ok(doc.includes(line), op + " line in stance set");
      assert.ok(block.includes(line), op + " same line in prompt");
    }
    assert.ok(block.includes("CANONICAL"), op + " framed canonical");
    assert.ok(!block.includes("secret reason"), op + " no reasons");
  }
});

test("full arc is the three in sequence, in document and prompt", () => {
  const SX = loadLayer();
  const built = SX.sxOperationSets(["a", "b"]);
  const doc = SX.sxOperationStanceSetText(["a", "b"], "full_arc", built);
  const order = ["What weaves together", "Common creed",
    "Statement of differences"].map((t) => doc.indexOf(t));
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2],
    "stance set sequence");
  const block = SX.sxOperationPromptBlock(["a", "b"], "full_arc", built);
  const porder = ["⋈ COMMUNION", "⊙ COMMON GROUND", "⊖ CIRCLE MINUS"]
    .map((t) => block.indexOf(t));
  assert.ok(porder[0] >= 0 && porder[0] < porder[1] && porder[1] < porder[2],
    "prompt sequence");
});

test("no stance sets without two rated profiles; co-explore none", () => {
  const SX = loadLayer();
  assert.strictEqual(SX.sxOperationSets(["a"]), null);
  assert.strictEqual(SX.sxOperationStanceSetText(["a"], "straight"), "");
  assert.strictEqual(SX.sxOperationPromptBlock(["a", "b"], "exploration"), "");
});

test("prompts consume the canonical set; Agreements kept", () => {
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  // Setter moderation session plan + conversation/scene guide +
  // play session plan all read the one block builder.
  assert.ok((setter.match(/sxOperationPromptBlock\(/g) || []).length >= 4,
    "definition plus Setter prompt call sites");
  const compose = setter.slice(setter.indexOf("function sxComposeSetterModeration"),
    setter.indexOf("function sxStoreDiscussionAgreement"));
  assert.ok(compose.includes("sxOperationPromptBlock(ids, plan.operation)"),
    "session plan prompt consumes chosen operation set");
  assert.ok(compose.includes("sxGroundRulesBlock(mod)"),
    "ground rules kept beside it");
  // Agreements / negotiation guide untouched as documents.
  assert.ok(setter.includes("function sxStoreDiscussionAgreement"));
  assert.ok(setter.includes("function sxStoreNegotiationGuide"));
  assert.ok(setter.includes("sxStoreOperationStanceSets(t)"),
    "stance sets stored with the guide documents");
  // Scribe explore-each-other prompts consume it too.
  const scribe = (read("app/js/modules/05b2a-scribe-pole-encounter-text.js") + read("app/js/modules/05b2b-scribe-composers-match-data.js") + read("app/js/modules/05b2c-scribe-research-finishers.js"));
  assert.ok(scribe.includes("sxOperationPromptBlock(ids, op)"),
    "Scribe discussion prompt consumes canonical set");
  assert.ok(scribe.includes("sxOperationPromptBlock(o, scribeOperation)"),
    "Scribe guide prompt consumes canonical set");
  // Indaba is the umbrella, never the ⊖ operation name.
  assert.ok(!setter.includes("OPERATION — INDABA (⊖)"));
  assert.ok(setter.includes("OPERATION — CIRCLE MINUS (⊖)"));
});

test("one stance set surfaces, following the chosen operation", () => {
  const SX = loadLayer();
  const box = SX.__sandbox;
  // Genre default: play ⋈, discussion ⊖.
  box.chosenOp = ""; box.genreDefault = "cross";
  assert.strictEqual(SX.sxSurfacedOperationStanceSet(["a", "b"]), "cross",
    "play genre defaults to Communion");
  box.genreDefault = "minus";
  assert.strictEqual(SX.sxSurfacedOperationStanceSet(["a", "b"]), "minus",
    "discussion genre defaults to Circle Minus");
  // Chooser overrides the genre default; full arc included.
  for (const op of ["cross", "straight", "minus", "full_arc"]) {
    box.chosenOp = op;
    assert.strictEqual(SX.sxSurfacedOperationStanceSet(["a", "b"]), op,
      "chooser surfaces " + op);
  }
  // Co-explore and solo surface none.
  box.chosenOp = "exploration";
  assert.strictEqual(SX.sxSurfacedOperationStanceSet(["a", "b"]), null,
    "co-explore surfaces no stance set");
  box.chosenOp = "straight";
  assert.strictEqual(SX.sxSurfacedOperationStanceSet(["a"]), null,
    "solo surfaces no stance set");
  // Exactly one set in the DOM: one card, one body, header buttons.
  const html = read("app/html/03-views.html");
  assert.ok(html.includes('id="operationStanceSetDetails"'));
  assert.strictEqual((html.match(/id="opSetDetails"/g) || []).length, 1,
    "one stance-set disclosure");
  assert.strictEqual((html.match(/id="opSetBody"/g) || []).length, 1,
    "one stance-set body");
  assert.ok(!html.includes('id="opSetDetails-'), "no per-operation rows");
  assert.ok(!html.includes('id="copyOpSet-'), "no per-operation buttons");
  const i = html.indexOf('id="opSetDetails"');
  const header = html.slice(i, html.indexOf("</summary>", i));
  for (const id of ["copyOpSet", "copyOpSetProse", "downloadOpSet"]) {
    assert.ok(header.includes(`id="${id}"`), id + " in header");
  }
  assert.ok(header.includes("sx-header-surfaced"), "header-surfaced");
  assert.ok(html.includes('id="opSetTitle"'), "dynamic title");
  assert.ok(html.includes("following the chosen operation"),
    "pared shape stated in UI");
  const setter = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
  assert.ok(setter.includes("sxSurfacedOperationStanceSet(ids)"),
    "store renders the chosen operation's set");
  assert.ok(setter.includes('e.byId("opSetBody")'), "one body filled");
  const dialog = (read("app/js/modules/06d1a-export-dialog-opener.js") + read("app/js/modules/06d1b-export-pasteback-viewer-crop.js"));
  assert.ok(dialog.includes('e.byId("copyOpSet")'), "copy handler wired");
  assert.ok(dialog.includes('e.byId("downloadOpSet")'),
    "download handler wired");
  assert.ok(dialog.includes("dataset.operationStanceSet"),
    "handlers read the surfaced set");
});

test("Companion carries the understanding; ? help lands on it", () => {
  const comp = read("app/companion.html");
  assert.ok(comp.includes('id="view-setter-operation-stance-sets"'));
  assert.ok(comp.includes('href="#view-setter-operation-stance-sets"'),
    "in Setter contents");
  for (const phrase of [
    "The stance set states; Scribe dramatizes",
    "positions only, never reasons",
    "share a position for entirely different reasons",
    "Circle Minus work hiding inside Common ground",
    "one canonical computed set",
    "three stance sets in sequence",
    "record versus illustration",
    "one stance set is surfaced",
    "following the chosen operation",
    "play maps run ⋈ Communion, discussion maps run ⊖ Circle Minus",
    "Creed is ⊙ work",
    "getting along by complement",
    "the scene guide is the document the AI generates",
    "the guide itself is not a prompt",
    "a Scribe piece is an illustration"
  ]) {
    assert.ok(comp.includes(phrase), phrase);
  }
  const html = read("app/html/03-views.html");
  assert.ok(html.includes('data-help="view-setter-operation-stance-sets"'),
    "new surfaces tagged for click-to-help");
  const help = read("app/js/modules/06d6-context-help.js");
  assert.ok(help.includes('"view-setter-operation-stance-sets"'),
    "help region mapped");
});

test("prose addendum renders the same set into prose, positions only", () => {
  const SX = loadLayer();
  const built = SX.sxOperationSets(["a", "b"]);
  for (const op of ["cross", "straight", "minus", "full_arc"]) {
    const setText = SX.sxOperationStanceSetText(["a", "b"], op, built);
    const prose = SX.sxOperationProsePromptText(["a", "b"], op, built);
    assert.ok(prose.startsWith(setText), op + " prose prompt carries the set");
    assert.ok(prose.includes("PROSE ADDENDUM"), op + " addendum present");
    assert.ok(!prose.includes("secret reason"), op + " no reasons invented");
  }
  assert.ok(SX.sxOperationProsePromptText(["a", "b"], "straight", built)
    .includes("common creed"));
  assert.ok(SX.sxOperationProsePromptText(["a", "b"], "minus", built)
    .includes("statement of differences"));
  const html = read("app/html/03-views.html");
  assert.ok(html.includes('id="copyOpSetProse"'),
    "one prose prompt copy in header");
  assert.ok(html.includes("Copy stance set"), "stance-set copy named");
  assert.ok(html.includes("not a document"), "not-a-document distinction in UI");
  const comp = read("app/companion.html");
  assert.ok(comp.includes("not documents"), "distinction in Companion");
  assert.ok(comp.includes("prompts in themselves"), "prompt definition");
  assert.ok(comp.includes("Stance set, then addendum, then prose"),
    "stance set -> addendum -> prose");
  assert.ok(!comp.includes("scene guide prompt"),
    "scene guide never called a prompt in Companion");
  assert.ok(!html.includes("scene guide and Scribe prompts"),
    "scene guide never called a prompt in UI");
});
