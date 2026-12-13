// Interview Me (2026-12-12, owner ruling): guided-tour prompt from
// the Hot List — full map appendix, questions in Guided Ladder
// order (the Hot List display order, phases in order), one at a
// time with
// poles listed, clarification welcome, collecting ratings via
// surfaced widgets into the paste-back receipt (owner correction
// 2026-12-12). Node, vm-based like
// the other suites: the module runs against a stubbed window.SX.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const src = readFileSync("app/js/modules/05b5-interview-me.js", "utf8");

function loadInterviewMe(sx) {
    const window = { SX: sx };
    const ctx = vm.createContext({ window, console });
    vm.runInContext(src, ctx);
    return window.SX;
}

function fixtureSx() {
    const catalog = [
        { id: "t-low", name: "Low Topic", question: "Low?", poles: [{ key: "a", label: "A" }] },
        { id: "t-high", name: "High Topic", question: "High?", poles: [{ key: "b", label: "B" }] },
        { id: "t-none", name: "No Score Topic", question: "None?", poles: [] },
        { id: "t-mid", name: "Mid Topic", question: "Mid?", poles: [{ key: "c", label: "C" }] }
    ];
    return {
        SX_SKIN_TOPICS: catalog,
        SX_ACTIVE_SKIN: "questcapades",
        SX_SKINS: { questcapades: { name: "Questcapades" } },
        // Guided Ladder phases deliberately disagree with both
        // catalog order and popularity: Phase 1 first, then Core;
        // t-none is omitted by the ladder and must ride last.
        SX_GUIDED_LADDER: () => ({
            phases: [
                { key: "first", ids: ["t-mid", "t-high"] },
                { key: "core", ids: ["t-low"] }
            ],
            totalTopics: 4
        }),
        sxFullMapAppendixText: () => "FULL MAP — EVERY TOPIC ON THIS MAP (stub appendix)",
        sxPredictedRatingsInstruction: (ids, opts) => "PREDICTED RATINGS (stub) DUAL TAB Hot List On Deck " + ids.join(",") + (opts && opts.participants ? " PROFILE" : "")
    };
}

test("tour order is Guided Ladder order, phases in order, omitted topics last", () => {
    const SX = loadInterviewMe(fixtureSx());
    const order = SX.sxInterviewMeTourOrder();
    assert.deepEqual(JSON.parse(JSON.stringify(order.map((t) => t.id))), ["t-mid", "t-high", "t-low", "t-none"]);
});

test("no most-answered wording anywhere in the prompt", () => {
    const SX = loadInterviewMe(fixtureSx());
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(!/most-answered/i.test(prompt));
    assert.ok(prompt.includes("HOT LIST PAGE ORDER"));
});

test("prompt carries instructions, ordered questions, and the appendix", () => {
    const SX = loadInterviewMe(fixtureSx());
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(prompt.includes("INTERVIEW ME — A GUIDED TOUR OF THE QUESTCAPADES MAP"));
    assert.ok(prompt.includes("one at a time"));
    assert.ok(prompt.includes("list its poles"));
    assert.ok(prompt.includes("clarify"));
    assert.ok(prompt.includes("research context"));
    assert.ok(prompt.includes("STEELMAN — BINDING"));
    assert.ok(prompt.includes("skip a question"));
    assert.ok(prompt.includes("each one introduces themselves by name at the start of every turn, every time they speak"));
    assert.ok(prompt.includes("1. [t-mid] Mid Topic — Mid?"), "tour order numbered as Hot List rows, name+question inline, ladder first");
    assert.ok(prompt.includes("HOT LIST PAGE ORDER"));
    assert.ok(prompt.includes("2. [t-high]"));
    assert.ok(prompt.includes("4. [t-none]"));
    assert.ok(prompt.includes("FULL MAP — EVERY TOPIC ON THIS MAP (stub appendix)"));
    assert.ok(prompt.indexOf("TOUR ORDER") < prompt.indexOf("FULL MAP"));
});

test("prompt collects ratings: dual-tab Hot List + paste-back instruction", () => {
    const SX = loadInterviewMe(fixtureSx());
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(prompt.includes("COLLECTING RATINGS ON THE TOUR"));
    assert.ok(prompt.includes("Hot List open in a second tab"));
    assert.ok(prompt.includes("DUAL TAB"));
    assert.ok(!prompt.includes("widgets/all.html"), "library frame deprecated");
    assert.ok(!prompt.includes("iframe"), "no frame surfacing");
    assert.ok(prompt.includes("set by hand"));
    assert.ok(!prompt.includes("PURELY A TOUR"));
    assert.ok(prompt.indexOf("COLLECTING RATINGS") < prompt.indexOf("PREDICTED RATINGS"));
});

test("steelman wording comes from the canonical indaba copy when loaded", () => {
    const sx = fixtureSx();
    sx.SX_INDABA_COPY = { steelman: "STEELMAN — CANONICAL STUB" };
    const SX = loadInterviewMe(sx);
    assert.ok(SX.sxInterviewMePromptText().includes("STEELMAN — CANONICAL STUB"));
});

test("no catalog, no prompt (dialog says so plainly instead)", () => {
    const SX = loadInterviewMe({ sxFullMapAppendixText: () => "" });
    assert.equal(SX.sxInterviewMePromptText(), "");
    assert.deepEqual(JSON.parse(JSON.stringify(SX.sxInterviewMeTourOrder())), []);
});
