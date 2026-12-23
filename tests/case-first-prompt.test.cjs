// Case-first prompt (Jason ruling 2026-12-17): Interview Me + Hot
// List rating capture opens each topic with a concrete case;
// conversation/pontificating elsewhere records no ratings.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

const core = readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8");
const window = { SX: { SX_ACTIVE_SKIN: "questcapades", SX_SKIN_TOPICS: [], sxErrLog: () => {} } };
const ctx = vm.createContext({ window, console });
vm.runInContext(core, ctx);
const SX = window.SX;

assert.equal(typeof SX.sxCaseFirstInstructionText, "function");
assert.equal(typeof SX.sxPontificatingInstructionText, "function");

const cf = SX.sxCaseFirstInstructionText();
for (const needle of [
  "CASE-FIRST", "concrete case, not the abstract question",
  "competing explanations even-handedly", "must not presuppose a pole",
  "Invite one reaction, then stop", "narrate uninterrupted",
  "Interruptions are allowed both ways", "redirect is honored at once",
  "do not rephrase the question louder", "comparison instead",
  "observed from how they interpreted it", "Track example provenance",
  "fresh comparable case framed the other way", "uncertain:, not inferred:",
  "Pontificating",
]) assert.ok(cf.includes(needle), `case-first carries: ${needle}`);

const pont = SX.sxPontificatingInstructionText();
for (const needle of [
  "CONVERSATION MODE", "records no ratings", "not a rating instrument",
  "Interview Me from the Hot List", "case-first rating capture",
]) assert.ok(pont.includes(needle), `pontificating carries: ${needle}`);

// Direction carries case-first only when asked; default unchanged.
assert.ok(!SX.sxConversationDirectionInstruction().includes("CASE-FIRST"));
assert.ok(SX.sxConversationDirectionInstruction({ caseFirst: true }).includes("CASE-FIRST"));
const receipt = SX.sxPredictedRatingsInstruction(["t1"], { caseFirst: true });
assert.equal(receipt.split("CASE-FIRST").length - 1, 1, "case-first exactly once in receipt instruction");
assert.ok(!SX.sxPredictedRatingsInstruction(["t1"], {}).includes("CASE-FIRST"),
  "non-capture surfaces do not get case-first by default");

// Interview Me wires case-first as its default shape.
const interview = readFileSync("app/js/modules/05b5-interview-me.js", "utf8");
assert.ok(interview.includes("HOW THE TOUR WORKS — CASE-FIRST"));
assert.ok(interview.includes("caseFirst: true"));
assert.ok(!interview.includes("list its poles by their labels"),
  "question-and-pole-list opening retired");
assert.ok(interview.includes("Open it case-first"));

// Guided Socratic is conversation mode: pontificating, no ratings.
const socratic = (readFileSync("app/js/modules/10fa-guided-socratic-encounter.js", "utf8") + readFileSync("app/js/modules/10fb-guided-socratic-synthesis-ui.js", "utf8"));
assert.ok(socratic.includes("sxPontificatingInstructionText"));

// Companion describes the case-first tour.
const companion = readFileSync("app/companion.html", "utf8");
assert.ok(companion.includes("case-first: a concrete case"));
assert.ok(!companion.includes("Purely a tour: no ratings are suggested"));

console.log("case-first-prompt: PASS");
