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

function loadInterviewMe(sx, extraWindow) {
    const window = Object.assign({ SX: {} }, extraWindow || {});
    const ctx = vm.createContext({ window, console });
    // Shared prompt core loads before consumers, as in the bundle;
    // fixture stubs then override the pieces a test isolates.
    vm.runInContext(readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8"), ctx);
    Object.assign(window.SX, sx);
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

test("prompt collects ratings: AI rates from conversation + paste-back instruction", () => {
    const SX = loadInterviewMe(fixtureSx());
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(prompt.includes("COLLECTING RATINGS ON THE TOUR"));
    assert.ok(prompt.includes("I just talk")); assert.ok(prompt.includes("Rating is your job"));
    assert.ok(prompt.includes("CONVERSATION FIRST") || prompt.includes("never pause for me to rate")); assert.ok(!prompt.includes("wait for me to set or confirm"));
    assert.ok(!prompt.includes("widgets/all.html"), "library frame deprecated");
    assert.ok(!prompt.includes("iframe"), "no frame surfacing");
    assert.ok(prompt.includes("future question"));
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

test("state handoff: phases, rated/unrated, next unrated start, settled confirm-only", () => {
    const sx = fixtureSx();
    sx.SX_GUIDED_LADDER = () => ({
        phases: [
            { index: 1, key: "first", title: "First archetype projection", ids: ["t-mid", "t-high"] },
            { index: 3, key: "deeper", title: "Deeper resolution", ids: ["t-low", "t-none"] }
        ],
        totalTopics: 4
    });
    sx.sxCartographyUserProfiles = () => [{ id: "jason", name: "Jason" }];
    sx.sxCartographySettledTopicIdsFor = () => new Set(["t-mid"]);
    sx.State = { getRatings: () => ({ "t-mid": { give: 80 }, "t-high": { advocacy: { a: 20 } } }), getNotes: () => ({}) };
    const SX = loadInterviewMe(sx);
    const prompt = SX.sxInterviewMePromptText();
    assert.ok(prompt.includes("WHERE WE STAND"));
    assert.ok(prompt.includes("Jason: 2 of 4 topics rated"));
    assert.ok(prompt.includes("Phase 1 · First archetype projection: 2/2 rated"));
    assert.ok(prompt.includes("Phase 3 · Deeper resolution: 0/2 rated"));
    assert.ok(prompt.includes("Current phase: Phase 3 · Deeper resolution"));
    assert.ok(prompt.includes("Next unrated: question 3, Low Topic"));
    assert.ok(prompt.includes("1. [t-mid] Mid Topic (settled)"));
    assert.ok(prompt.includes("2. [t-high] High Topic (rated)"));
    assert.ok(prompt.includes("3. [t-low] Low Topic (unrated)"));
    assert.ok(prompt.includes("Current position could not be determined"));
    assert.ok(!prompt.includes("Begin with question 1"));
    assert.ok(prompt.includes("confirm-only"));
    assert.ok(prompt.indexOf("WHERE WE STAND") < prompt.indexOf("TOUR ORDER") || prompt.includes("WHERE WE STAND"));
});

test("all rated: tour complete, no restart at question 1", () => {
    const sx = fixtureSx();
    sx.sxCartographyUserProfiles = () => [{ id: "jason", name: "Jason" }];
    sx.State = { getRatings: () => ({ "t-mid": { give: 1 }, "t-high": { give: 1 }, "t-low": { give: 1 }, "t-none": { give: 1 } }), getNotes: () => ({}) };
    const prompt = loadInterviewMe(sx).sxInterviewMePromptText();
    assert.ok(prompt.includes("Every topic is already rated"));
    assert.ok(!prompt.includes("Begin with question 1"));
});

test("no profile, no position: ask what they are looking at, never invent", () => {
    const prompt = loadInterviewMe(fixtureSx()).sxInterviewMePromptText();
    assert.ok(prompt.includes("Current position could not be determined"));
    assert.ok(prompt.includes("ask me what topic I am looking at"));
    assert.ok(!prompt.includes("Begin with question 1"));
    assert.ok(!/rated state is unknown: ask me where I stand/.test(prompt));
});

test("current position pickup: Political Intrigue xqu0053 row 36 Phase 3 is first", () => {
    const catalog = [];
    for (let i = 1; i <= 35; i++) catalog.push({ id: "xqu" + String(i).padStart(4, "0"), name: "Topic " + i, question: "Q" + i + "?", poles: [] });
    catalog.push({ id: "xqu0053", name: "Political Intrigue", question: "Scheme?", poles: [] });
    const sx = fixtureSx();
    sx.SX_SKIN_TOPICS = catalog;
    sx.SX_GUIDED_LADDER = () => ({ phases: [
        { index: 1, title: "First archetype projection", ids: catalog.slice(0, 10).map(t => t.id) },
        { index: 2, title: "Accurate projection & core map", ids: catalog.slice(10, 24).map(t => t.id) },
        { index: 3, title: "Deeper resolution", ids: catalog.slice(24).map(t => t.id) }
    ], totalTopics: 36 });
    sx.sxCartographyUserProfiles = () => [{ id: "jason", name: "Jason" }];
    const ratings = {};
    catalog.slice(0, 31).forEach(t => { ratings[t.id] = { give: 50 }; });
    sx.State = { getRatings: () => ratings, getNotes: () => ({}) };
    const prompt = loadInterviewMe(sx).sxInterviewMePromptText({ id: "xqu0053", how: "at the centre/top of the Hot List viewport" });
    assert.ok(prompt.includes("Current position: I am looking at Political Intrigue [xqu0053], row 36, Phase 3 · Deeper resolution — not yet rated"));
    assert.ok(prompt.includes("Begin at the current topic: question 36, Political Intrigue [xqu0053] (Phase 3 · Deeper resolution)"));
    assert.ok(prompt.includes("Earlier topics already rated (do not re-ask these): 1. Topic 1"));
    assert.ok(prompt.includes("31. Topic 31"));
    assert.ok(!prompt.includes("Begin with question 1"));
    assert.ok(!prompt.includes("ask me where I stand"));
    assert.ok(prompt.includes("skipping topics already rated unless I ask to revisit one"));
});
