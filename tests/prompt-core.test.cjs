// Shared prompt core (2026-12-16, owner-ordered refactor 1 of 3):
// one canonical home (05b0b-prompt-core.js, core bundle, loaded
// before every consumer) for the prompt pieces Scribe
// Discussion/Story, Setter, map talk / zero-profile,
// Interview Me, conversational cartography and Sentinel prompt
// generation share. Each surface prompt carries exactly one
// direction block, one steelman, one full-map appendix and one
// receipt contract as applicable — never a duplicate appendix.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const vm = require("node:vm");

const CORE_SRC = readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8");
const count = (hay, needle) => hay.split(needle).length - 1;
// A receipt delimiter is named once in the contract's block list
// and shown once in its worked example; the block itself is the
// whole-line delimiter, counted here.
const countBlock = (hay, tag) => hay.split("\n").filter((l) => l.trim() === tag).length;

function loadCore(sxExtra) {
    const window = { SX: Object.assign({
        SX_ACTIVE_SKIN: "questcapades",
        SX_SKIN_TOPICS: [
            { id: "t1", name: "Topic One", question: "One?", branch: "B", poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }] },
            { id: "t2", name: "Topic Two", question: "Two?", branch: "B", poles: [{ key: "give", label: "give" }, { key: "receive", label: "receive" }] },
        ],
        SX_TOPIC_RESEARCH: { t1: { a: { reasonList: [{ id: "R:t1:a#1", text: "a reason" }] } } },
        sxErrLog: () => {},
    }, sxExtra || {}) };
    const ctx = vm.createContext({ window, console });
    vm.runInContext(CORE_SRC, ctx);
    return { SX: window.SX, ctx, window };
}

test("core registers every shared piece, flat and namespaced", () => {
    const { SX } = loadCore();
    for (const name of [
        "sxSteelmanText", "sxSteelmanGroundRuleText", "sxFullMapAppendixText",
        "sxFullMapInstructionText", "sxRatingWidgetInstructionText",
        "sxConversationDirectionInstruction", "sxPastebackContractInstruction",
        "sxPredictionPrincipleLines", "sxMentionedInstructionLines",
        "sxPredictedRatingsInstruction", "sxPredictedReasonsInstruction",
        "sxPredictedAnnotationsInstruction", "sxCompactVoiceInstructionText",
        "sxAskWhyStanceText", "sxReasonIdsCiteText", "sxPromptAppendOnce",
        "sxCopyPromptText", "sxCaseFirstInstructionText",
        "sxPontificatingInstructionText",
    ]) assert.equal(typeof SX[name], "function", name);
    assert.ok(SX.sxPromptCore && SX.sxPromptCore.indabaCopy === SX.SX_INDABA_COPY);
    assert.equal(SX.sxSteelmanText(), SX.SX_INDABA_COPY.steelman);
});

test("canonical wording lives in exactly one module", () => {
    const modules = readdirSync("app/js/modules").filter((f) => f.endsWith(".js"));
    const holders = (needle) => modules.filter((f) =>
        readFileSync("app/js/modules/" + f, "utf8").includes(needle));
    assert.deepEqual(holders("STEELMAN — BINDING: Present every voice's reasoning"),
        ["05b0b-prompt-core.js"], "steelman");
    assert.deepEqual(holders("ASK WHY TO FIND THE STANCE"),
        ["05b0b-prompt-core.js"], "ask-why");
    assert.deepEqual(holders("FULL MAP PROVIDED"),
        ["05b0b-prompt-core.js"], "full-map-provided variants");
    assert.deepEqual(holders("HOW TO RUN THIS CONVERSATION — you direct it"),
        ["05b0b-prompt-core.js"], "conversation direction");
    assert.deepEqual(holders("PASTEBACK CONTRACT — how discoveries return"),
        ["05b0b-prompt-core.js"], "receipt contract");
    assert.deepEqual(holders("VOICE POSITIONS BY REFERENCE"),
        ["05b0b-prompt-core.js"], "compact voice reference");
});

test("receipt instruction carries direction and contract exactly once", () => {
    const { SX } = loadCore();
    for (const opts of [{}, { participants: [{ name: "Jason" }, { name: "Shel" }] }]) {
        const text = SX.sxPredictedRatingsInstruction(["t1", "t2"], opts);
        assert.equal(count(text, "HOW TO RUN THIS CONVERSATION"), 1);
        assert.equal(count(text, "PASTEBACK CONTRACT"), 1);
        assert.equal(countBlock(text, "<<<FUTURE_QUESTIONS_START>>>"), 1);
        assert.equal(countBlock(text, "<<<FUTURE_QUESTIONS_END>>>"), 1);
        assert.ok(text.includes("Do not cut it short"));
        assert.ok(text.includes("person draws the conversation to a close"));
        assert.ok(text.includes("Reasons are matched, not paraphrased into notes"));
    }
});

test("full-map appendix stated once; appendOnce refuses a duplicate", () => {
    const { SX } = loadCore();
    const appendix = SX.sxFullMapAppendixText();
    assert.ok(appendix.startsWith("FULL MAP — EVERY TOPIC ON THIS MAP"));
    assert.ok(appendix.includes("[t1]") && appendix.includes("[R:t1:a#1]"));
    const parts = [SX.sxFullMapInstructionText()];
    SX.sxPromptAppendOnce(parts, appendix, "FULL MAP — EVERY TOPIC");
    SX.sxPromptAppendOnce(parts, appendix, "FULL MAP — EVERY TOPIC");
    assert.equal(count(parts.join("\n"), "FULL MAP — EVERY TOPIC"), 1);
    // Variants keep their surface scope, canonical stays default.
    assert.ok(SX.sxFullMapInstructionText().includes("silence is not a position"));
    assert.ok(SX.sxFullMapInstructionText("setter-plan").includes("recorded exclusions stay excluded"));
    assert.ok(SX.sxFullMapInstructionText("reference").includes("stays inside the selected topics"));
    assert.ok(SX.sxFullMapInstructionText("interview").includes("never my position unless I say so"));
});

test("Interview Me prompt: one steelman, one direction, one appendix", () => {
    const { SX, ctx } = loadCore();
    SX.SX_SKINS = { questcapades: { name: "Questcapades" } };
    vm.runInContext(readFileSync("app/js/modules/05b5-interview-me.js", "utf8"), ctx);
    const prompt = SX.sxInterviewMePromptText("t1");
    assert.ok(prompt.length > 1000);
    assert.equal(count(prompt, "STEELMAN — BINDING"), 1);
    assert.equal(count(prompt, "HOW TO RUN THIS CONVERSATION"), 1);
    assert.equal(count(prompt, "PASTEBACK CONTRACT"), 1);
    assert.equal(count(prompt, "FULL MAP — EVERY TOPIC"), 1);
});

test("cartography look-back: one direction, one contract, one appendix", () => {
    const { SX, ctx } = loadCore({
        sxMapTalkSkin: () => ({ name: "Quest", id: "questcapades" }),
        sxMapTalkKnownPositionsBlock: () => "",
        sxMapTalkReasonIdsBlock: () => SX.sxReasonIdsCiteText(),
    });
    // Extract the look-back builder the way the cartography
    // validation harness does; its shared pieces resolve via SX.
    const src = readFileSync("app/js/modules/05b4a-cartography-scope-start.js", "utf8") + readFileSync("app/js/modules/05b4b-cartography-answer-lookback.js", "utf8");
    const extract = (name) => {
        const s = src.indexOf(`function ${name}(`);
        assert.ok(s >= 0, name);
        let i = src.indexOf("{", s), d = 0, str = null, esc = false;
        for (; i < src.length; i++) {
            const c = src[i];
            if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === str) str = null; continue; }
            if (c === '"' || c === "'" || c === "`") { str = c; continue; }
            if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
            if (c === "{") d++; else if (c === "}") { d--; if (!d) return src.slice(s, i + 1); }
        }
        throw new Error(name);
    };
    ctx.SX = SX;
    vm.runInContext("var SX = window.SX;", ctx);
    vm.runInContext(extract("sxCartographyTopicInfo"), ctx);
    vm.runInContext(extract("sxCartographyBuildLookbackPrompt"), ctx);
    const prompt = ctx.sxCartographyBuildLookbackPrompt(
        [{ role: "guide", text: "Q?" }, { role: "person", kind: "answer", text: "I lean A." }],
        ["t1"], null);
    assert.equal(count(prompt, "HOW TO RUN THIS CONVERSATION"), 1);
    assert.equal(count(prompt, "PASTEBACK CONTRACT"), 1);
    assert.equal(count(prompt, "FULL MAP — EVERY TOPIC"), 1);
    assert.equal(countBlock(prompt, "<<<FUTURE_QUESTIONS_START>>>"), 1);
});

test("Scribe and Setter surfaces read the core, keep no copies", () => {
    const scribePrompts = (readFileSync("app/js/modules/05b2a-scribe-pole-encounter-text.js", "utf8") + readFileSync("app/js/modules/05b2b-scribe-composers-match-data.js", "utf8") + readFileSync("app/js/modules/05b2c-scribe-research-finishers.js", "utf8"));
    const setter = (readFileSync("app/js/modules/05da-setter-plan.js", "utf8") + readFileSync("app/js/modules/05db-operation-stance.js", "utf8") + readFileSync("app/js/modules/05dc-zero-profile-setter.js", "utf8") + readFileSync("app/js/modules/05dd-steward-prompt.js", "utf8"));
    const scribe = (readFileSync("app/js/modules/05ba-scribe-cast-match.js", "utf8") + readFileSync("app/js/modules/05bb-scribe-match-data.js", "utf8") + readFileSync("app/js/modules/05bc-scribe-prompt-dialog.js", "utf8"));
    assert.ok(scribePrompts.includes("window.SX.SX_INDABA_COPY.steelman"));
    assert.ok(scribePrompts.includes("window.SX.sxCompactVoiceInstructionText()"));
    assert.ok(setter.includes('sxFullMapInstructionText("setter-plan")'));
    assert.ok(setter.includes('sxFullMapInstructionText("reference")'));
    assert.ok(setter.includes("window.SX.sxAskWhyStanceText()"));
    assert.ok(scribe.includes("window.SX.sxAskWhyStanceText()"));
});

test("copy helper falls back to select-and-copy, reports honestly", async () => {
    const { SX, ctx } = loadCore();
    let selected = false;
    ctx.document = { execCommand: (cmd) => cmd === "copy" };
    ctx.navigator = {};
    const ok = await SX.sxCopyPromptText("prompt", { select: () => { selected = true; } });
    assert.equal(ok, true);
    assert.equal(selected, true);
    ctx.document = { execCommand: () => false };
    assert.equal(await SX.sxCopyPromptText("prompt", { select: () => {} }), false);
});

test("bundle loads the core before its consumers", () => {
    const bundle = readFileSync("app/data/build-bundle.py", "utf8");
    const coreAt = bundle.indexOf('"05b0b-prompt-core.js"');
    assert.ok(coreAt > 0);
    for (const consumer of ['"05b3a-zero-profile-selection.js"', '"05b4a-cartography-scope-start.js"', '"05b4b-cartography-answer-lookback.js"',
        '"05b5-interview-me.js"', '"05ba-scribe-cast-match.js"', '"05bb-scribe-match-data.js"', '"05bc-scribe-prompt-dialog.js"', '"05da-setter-plan.js"']) {
        assert.ok(coreAt < bundle.indexOf(consumer), consumer);
    }
});
