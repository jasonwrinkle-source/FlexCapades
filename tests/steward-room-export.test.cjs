const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

// Pasteable room export (2026-12-05): the app generates a copy of the
// Steward room to paste into any AI chat, carrying live profile + match
// data. Extract the builder from 05d and run it with stubbed data
// dependencies, the same pattern as scene-steward.test.cjs.
function extractFunction(src, name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `Could not find ${marker}`);
    let p = src.indexOf("(", start), pDepth = 0;
    for (; p < src.length; p++) {
        if (src[p] === "(") pDepth++;
        else if (src[p] === ")") { pDepth--; if (pDepth === 0) break; }
    }
    let i = src.indexOf("{", p);
    assert.ok(i >= 0, `Could not find opening brace for ${name}`);
    let depth = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
        const ch = src[i];
        if (inStr) {
            if (esc) { esc = false; continue; }
            if (ch === "\\") { esc = true; continue; }
            if (ch === inStr) inStr = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
        if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
        if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; if (i <= 0) break; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") {
            depth--;
            if (depth === 0) return src.slice(start, i + 1);
        }
    }
    throw new Error(`Unterminated function ${name}`);
}

const setterSrc = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
const exportSrc = extractFunction(setterSrc, "sxBuildSceneStewardRoomExport");

// The builder never reads private notes: static guard.
assert.ok(!exportSrc.includes("sxPrivateEncounterNotes"), "export builder must not touch private notes");

function makeCtx(overrides) {
    const base = {
        sxSceneStewardPromptData: () => ({
            castIds: ["a", "b"], names: ["Alex", "Blake"], operation: "minus",
            guideText: "GUIDE TEXT HERE", nextRev: 2, sharedNotes: [],
            disclosure: "Included: 2 steps, 0 shared notes, 0 Veiled ratings, 0 private notes"
        }),
        sxBuildSceneStewardPrompt: () => "SYSTEM PROMPT MARKER",
        sxMinusMatchData: () => ({ established: [{ id: "t1" }], curious: [{ id: "t2" }] }),
        // t2 is Veiled for Blake: it must never reach the block.
        sxTopicPassesVeil: (id, pid) => !(id === "t2" && pid === "b"),
        sxSceneNodeLabel: id => ({ t1: "Topic One", t2: "Topic Two", t3: "Topic Three" }[id] || id),
        sxDecodeTopicStance: (id, pid) => ({ who: pid }),
        sxRatingProseText: st => (st.who === "a" ? 'affirms "Alpha" (80% conviction)' : 'affirms "Beta" (70% conviction)'),
        sxCastNameText: pid => ({ a: "Alex", b: "Blake" }[pid] || pid),
        sxTopicResearchText: id => (id === "t1" ? ' [RESEARCH CONTEXT: "Alpha" — Reasons: reason text. What would move a holder: new evidence.]' : ""),
        sxProfileById: id => ({ id, name: id === "a" ? "Alex Morgan" : "Blake Rivera" }),
        sxRingValuesForCast: () => ({ outer: 42, inner: 35 }),
        sxGroupCompute: () => ({ pairs: [{ straight: { topics: [{ id: "t1", status: "shared" }] } }] }),
        sxIsEntrenched: s => s.id === "t1",
        // The Scribe output cache (IIFE-local in the app). Empty by
        // default: most cases have no Scribe output.
        scribePromptCache: "",
    };
    return Object.assign(base, overrides || {});
}

function build(opts, overrides) {
    const ctx = makeCtx(overrides);
    vm.createContext(ctx);
    vm.runInContext(exportSrc + "\nthis.__out = sxBuildSceneStewardRoomExport(" + JSON.stringify(opts || {}) + ");", ctx);
    return ctx.__out;
}

(function () {
    // Sentinel path (no topicIds): disagreement topics, Veil-filtered.
    const block = build({ guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 2 });
    assert.ok(typeof block === "string" && block.length > 200, "export builds a block");
    assert.match(block, /Alex/);
    assert.match(block, /Blake/);
    assert.match(block, /Participants: Alex \(Alex Morgan\), Blake \(Blake Rivera\)\./, "full names ride with the short names");
    assert.match(block, /affirms "Alpha" \(80% conviction\)/);
    assert.match(block, /affirms "Beta" \(70% conviction\)/);
    assert.match(block, /Topic One/);
    assert.doesNotMatch(block, /Topic Two/, "Veiled topic must not appear");
    assert.match(block, /Circle Minus/);
    assert.match(block, /Difference Score: 42%/);
    assert.match(block, /Difference Factor: 35%/);
    assert.match(block, /Entrenched topics \(strong split, low receptivity on both sides\): Topic One\./);
    assert.match(block, /GUIDE TEXT HERE/);
    assert.match(block, /SYSTEM PROMPT MARKER/, "system prompt is reused, not rewritten");
    assert.match(block, /WRAP-UP/);
    assert.match(block, /discovery receipt/);
    assert.match(block, /What would move someone/);
    assert.match(block, /What would move a holder: new evidence/);
    assert.match(block, /SNAPSHOT NOTE/);
    assert.match(block, /will not be reflected/);
    assert.match(block, /do not re-estimate/i);
    // Section order: how-to-use, system prompt, profiles, match, guide, wrap-up, snapshot.
    // (The guide is labeled STORY GUIDE / STORY GUIDE, never bare "guide".)
    const order = ["HOW TO USE", "SYSTEM PROMPT", "PARTICIPANTS AND THEIR RECORDED POSITIONS", "MATCH DATA", "STORY GUIDE — the timed itinerary", "WRAP-UP — DISCOVERY RECEIPT", "SNAPSHOT NOTE"];
    let prev = -1;
    for (const h of order) {
        const at = block.indexOf(h);
        assert.ok(at > prev, `section ${h} out of order`);
        prev = at;
    }
    assert.doesNotMatch(block, /CURRENT GUIDE/, "the bare 'guide' label must not appear");
    assert.doesNotMatch(block, /SCRIBE OUTPUT/, "no Scribe output on the Sentinel path");

    // Scribe path (opts.topicIds): the room's own scope, not the minus list.
    const scribe = build({ guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 1, topicIds: ["t1", "t3"], discussionOnly: true });
    assert.match(scribe, /Topic Three/);
    assert.match(scribe, /Topic One/);
    assert.doesNotMatch(scribe, /Topic Two/);
    assert.match(scribe, /on the room's scope/);
    assert.match(scribe, /STORY GUIDE — the conversational scope for this room \(not the Capades Companion\)/);

    // Scribe path WITH a matching cached Scribe output: the section appears.
    const scribeCache = "SCRIBE INDABA — CAST: Alex and Blake. Topic One: positions and reasons. Topic Three: meeting points, gaps and one open question.";
    const withScribe = build(
        { guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 1, topicIds: ["t1", "t3"], discussionOnly: true },
        { scribePromptCache: scribeCache }
    );
    assert.match(withScribe, /SCRIBE OUTPUT — the Scribe prompt the app composed for these participants and topics/);
    assert.ok(withScribe.includes(scribeCache), "the cached Scribe output is carried verbatim");
    // ... and it sits after the guide section, before wrap-up.
    assert.ok(withScribe.indexOf("STORY GUIDE") < withScribe.indexOf("SCRIBE OUTPUT"));
    assert.ok(withScribe.indexOf("SCRIBE OUTPUT") < withScribe.indexOf("WRAP-UP — DISCOVERY RECEIPT"));

    // Scribe path with NO cached output: the section is omitted entirely, no stub.
    const noScribe = build({ guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 1, topicIds: ["t1", "t3"], discussionOnly: true });
    assert.doesNotMatch(noScribe, /SCRIBE OUTPUT/);
    assert.doesNotMatch(noScribe, /no Scribe output/i);

    // Sentinel path even WITH a cached Scribe output: not carried (wrong room).
    const sentinelCache = build({ guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 2 }, { scribePromptCache: scribeCache });
    assert.doesNotMatch(sentinelCache, /SCRIBE OUTPUT/);
    assert.doesNotMatch(sentinelCache, /SCRIBE INDABA/);

    // Scribe path with a STALE cache (a participant missing): omitted, never carried.
    const staleCache = "SCRIBE INDABA — CAST: Alex and Dana. Topic One: positions and reasons.";
    const stale = build(
        { guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 1, topicIds: ["t1", "t3"], discussionOnly: true },
        { scribePromptCache: staleCache }
    );
    assert.doesNotMatch(stale, /SCRIBE OUTPUT/);
    assert.doesNotMatch(stale, /SCRIBE INDABA/);

    // One participant is enough to export: a solo room builds a block
    // with the single voice's positions, operation, guide and wrap-up.
    const solo = build({ guideText: "x", castIds: ["a"], rev: 1 }, {
        sxSceneStewardPromptData: () => ({ castIds: ["a"], names: ["Alex"], operation: "cross", guideText: "x", nextRev: 1, sharedNotes: [], disclosure: "" })
    });
    assert.ok(typeof solo === "string" && solo.length > 200, "solo export builds a block");
    assert.match(solo, /Participants: Alex/);
    assert.match(solo, /Operation: Cross \(Communion\)/);
    assert.match(solo, /STORY GUIDE/);
    // Zero participants: nothing to export.
    const none = build({ guideText: "x", castIds: [], rev: 1 }, {
        sxSceneStewardPromptData: () => ({ castIds: [], names: [], operation: "cross", guideText: "x", nextRev: 1, sharedNotes: [], disclosure: "" })
    });
    assert.equal(none, "");

    // Uncomputable match numbers are stated honestly, not invented.
    const nocount = build({ guideText: "GUIDE TEXT HERE", castIds: ["a", "b"], rev: 2 }, {
        sxRingValuesForCast: () => ({ outer: null, inner: null })
    });
    assert.match(nocount, /Difference Score: not computable from the carried data/);
    assert.match(nocount, /Difference Factor: not computable from the carried data/);

    console.log("PASS: steward room pasteable export carries live positions, operation, Difference Score/Factor, entrenchment, guide and wrap-up; Veiled topics excluded; no private-note path");
})();
