const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

// Regression test for reason-weight orphan filtering in packaged bundles
// (2026-12-07): 02j-profile-state.js is bundled in core data-bootstrap.js,
// while sxTopicReasonList lives in lazy data-scribe.js and is published on
// window.SX.sxTopicReasonList. sxGetReasonWeights must fail closed on
// orphaned reason IDs both when data-scribe.js is loaded (window.SX) and
// before data-scribe.js loads (directly via SX_RESEARCH_FOR_TOPIC), while
// preserving orphaned entries in the underlying store.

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

const src = fs.readFileSync("app/js/modules/02j-profile-state.js", "utf8");
const code = [
    "sxReasonWeightsMap",
    "sxGetReasonWeights",
    "sxSetReasonWeight",
    "sxClearReasonWeight",
].map(n => extractFunction(src, n)).join("\n");

function makeHarness(windowObj) {
    const store = { profileReasonWeights: {} };
    const ctx = {
        Ve: store,
        window: windowObj || {},
        sxTouchProfile: () => {},
        Object,
        Array,
        Math,
        Number,
        Date,
    };
    vm.createContext(ctx);
    vm.runInContext(code, ctx);
    return { ctx, store };
}

// 1. Packaged mode with data-scribe.js loaded: bare sxTopicReasonList is
//    undefined in data-bootstrap.js IIFE, only window.SX.sxTopicReasonList exists.
{
    const { ctx, store } = makeHarness({
        SX: {
            sxTopicReasonList: (tid) => tid === "xae0001"
                ? { representational: [{ id: "R:xae0001:representational#1", text: "live reason" }] }
                : null,
        },
    });
    assert.equal(ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:representational#1", 80, "steward-stated"), true);
    assert.equal(ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:ORPHAN#999", 95, "steward-stated"), true);

    const visible = ctx.sxGetReasonWeights("p1", "xae0001");
    assert.deepEqual(Object.keys(visible), ["R:xae0001:representational#1"], "orphan must be filtered via window.SX.sxTopicReasonList");
    assert.equal(visible["R:xae0001:representational#1"].weight, 80);
    assert.ok(store.profileReasonWeights.p1.xae0001["R:xae0001:ORPHAN#999"], "orphan must remain preserved in raw store, not deleted");
}

// 2. Cold boot before lazy data-scribe.js loads: neither bare nor
//    window.SX.sxTopicReasonList exists, only window.SX.SX_RESEARCH_FOR_TOPIC.
{
    const { ctx, store } = makeHarness({
        SX: {
            SX_RESEARCH_FOR_TOPIC: (tid) => tid === "xae0001"
                ? { representational: { reasons: "live reason", reasonList: [{ id: "R:xae0001:representational#1", text: "live reason" }] } }
                : null,
        },
    });
    ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:representational#1", -60, "steward-inferred");
    ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:ORPHAN#999", 70, "steward-stated");

    const visible = ctx.sxGetReasonWeights("p1", "xae0001");
    assert.deepEqual(Object.keys(visible), ["R:xae0001:representational#1"], "orphan must be filtered via SX_RESEARCH_FOR_TOPIC before data-scribe.js loads");
    assert.equal(visible["R:xae0001:representational#1"].weight, -60);
    assert.ok(store.profileReasonWeights.p1.xae0001["R:xae0001:ORPHAN#999"], "orphan remains preserved in raw store");
}

// 3. Fallback via window.__SX_RESEARCH_FOR_TOPIC when window.SX is absent.
{
    const { ctx } = makeHarness({
        __SX_RESEARCH_FOR_TOPIC: (tid) => tid === "xae0001"
            ? { representational: { reasonList: [{ id: "R:xae0001:representational#1", text: "live" }] } }
            : null,
    });
    ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:representational#1", 120, "bogus-source");
    ctx.sxSetReasonWeight("p1", "xae0001", "R:xae0001:ORPHAN#999", 50, "steward-stated");
    const visible = ctx.sxGetReasonWeights("p1", "xae0001");
    assert.deepEqual(Object.keys(visible), ["R:xae0001:representational#1"]);
    assert.equal(visible["R:xae0001:representational#1"].weight, 100, "weight clamped to 100");
    assert.equal(visible["R:xae0001:representational#1"].source, "steward-inferred", "unknown source normalized");
}

// 4. Unsplit topic (no reasonList): stored weights returned as-is; clear works.
{
    const { ctx } = makeHarness({
        SX: {
            SX_RESEARCH_FOR_TOPIC: () => ({ representational: { reasons: "prose only" } }),
        },
    });
    ctx.sxSetReasonWeight("p1", "t999", "R:t999:a#1", 40, "steward-stated");
    assert.deepEqual(Object.keys(ctx.sxGetReasonWeights("p1", "t999")), ["R:t999:a#1"]);
    assert.equal(ctx.sxClearReasonWeight("p1", "t999", "R:t999:a#1"), true);
    assert.deepEqual(Object.keys(ctx.sxGetReasonWeights("p1", "t999")), []);
}

console.log("PASS: steward-reason-weights.test.cjs (fail-closed orphan filter works in packaged bundles both with and without lazy data-scribe.js)");
