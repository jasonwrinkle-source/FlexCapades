// Interview Me (2026-12-12, owner ruling): guided-tour prompt from
// the Hot List — full map appendix, questions in Hot List order
// (popularity of answers, most popular first), one at a time with
// poles listed, clarification welcome, purely a tour: no ratings
// block, no predicted ratings, no paste-back. Node, vm-based like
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
    const scores = { "t-low": 0.1, "t-high": 0.9, "t-mid": 0.5 };
    return {
        SX_SKIN_TOPICS: catalog,
        SX_ACTIVE_SKIN: "questcapades",
        SX_SKINS: { questcapades: { name: "Questcapades" } },
        sxO6: { popularity: (id) => (id in scores ? scores[id] : null) },
        sxFullMapAppendixText: () => "FULL MAP — EVERY TOPIC ON THIS MAP (stub appendix)"
    };
}

test("tour order is popularity descending, unscored last", () => {
    const SX = loadInterviewMe(fixtureSx());
    const order = SX.sxInterviewMeTourOrder();
    assert.deepEqual(JSON.parse(JSON.stringify(order.map((t) => t.id))), ["t-high", "t-mid", "t-low", "t-none"]);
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
    assert.ok(prompt.includes("1. High Topic [t-high]: High?"));
    assert.ok(prompt.includes("2. Mid Topic [t-mid]: Mid?"));
    assert.ok(prompt.includes("4. No Score Topic [t-none]: None?"));
    assert.ok(prompt.includes("FULL MAP — EVERY TOPIC ON THIS MAP (stub appendix)"));
    assert.ok(prompt.indexOf("TOUR ORDER") < prompt.indexOf("FULL MAP"));
});

test("prompt is purely a tour: no ratings format anywhere", () => {
    const SX = loadInterviewMe(fixtureSx());
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(prompt.includes("PURELY A TOUR — NO RATINGS"));
    assert.ok(!prompt.includes("@advocacy="));
    assert.ok(!prompt.includes("@receptivity="));
    assert.ok(!prompt.includes("<<<"));
    assert.ok(!/predicted ratings? (block|line)/i.test(prompt.replace("no ratings block", "")));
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
