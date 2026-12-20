const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const read = (p) => fs.readFileSync(p, "utf8");

// Jason, 2026-12-20: surface each operation's computed stance
// set alongside the session plan, and feed those same canonical
// sets to the prompts so the two performances cannot drift.
// Stance sets are prompts in themselves, not documents: stances
// to talk to an AI with outside prose form; a prose addendum
// turns a set into prose. Positions only, never reasons.

// Run the canonical layer itself against stubbed engines: the
// layer is the one computation both forms render from.
function loadLayer() {
  const setter = read("app/js/modules/05d-scene-setter.js");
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
  const setter = read("app/js/modules/05d-scene-setter.js");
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
  const scribe = read("app/js/modules/05b2-scribe-prompts.js");
  assert.ok(scribe.includes("sxOperationPromptBlock(ids, op)"),
    "Scribe discussion prompt consumes canonical set");
  assert.ok(scribe.includes("sxOperationPromptBlock(o, scribeOperation)"),
    "Scribe guide prompt consumes canonical set");
  // Indaba is the umbrella, never the ⊖ operation name.
  assert.ok(!setter.includes("OPERATION — INDABA (⊖)"));
  assert.ok(setter.includes("OPERATION — CIRCLE MINUS (⊖)"));
});

test("documents surface beside the session plan with header Copy/Download", () => {
  const html = read("app/html/03-views.html");
  assert.ok(html.includes('id="operationStanceSetsDetails"'));
  for (const op of ["cross", "straight", "minus", "full_arc"]) {
    const i = html.indexOf(`id="opSetDetails-${op}"`);
    assert.ok(i >= 0, op + " document row");
    const header = html.slice(i, html.indexOf("</summary>", i));
    assert.ok(header.includes(`id="copyOpSet-${op}"`), op + " copy in header");
    assert.ok(header.includes(`id="downloadOpSet-${op}"`),
      op + " download in header");
    assert.ok(header.includes("sx-header-surfaced"), op + " header-surfaced");
    assert.ok(html.includes(`id="opSetBody-${op}"`), op + " body");
  }
  for (const title of ["What weaves together", "Common creed",
    "Statement of differences", "Full arc"]) {
    assert.ok(html.includes(title), title);
  }
  const dialog = read("app/js/modules/06d1-export-dialog.js");
  assert.ok(dialog.includes('"copyOpSet-" + op'), "copy handlers wired");
  assert.ok(dialog.includes('"downloadOpSet-" + op'), "download handlers wired");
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
    "record versus illustration"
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
  for (const op of ["cross", "straight", "minus", "full_arc"]) {
    assert.ok(html.includes(`id="copyOpSetProse-${op}"`),
      op + " prose prompt copy in header");
  }
  assert.ok(html.includes("Copy stance set"), "stance-set copy named");
  assert.ok(html.includes("not documents"), "not-documents distinction in UI");
  const comp = read("app/companion.html");
  assert.ok(comp.includes("not documents"), "distinction in Companion");
  assert.ok(comp.includes("prompts in themselves"), "prompt definition");
  assert.ok(comp.includes("Stance set, then addendum, then prose"),
    "stance set -> addendum -> prose");
});
