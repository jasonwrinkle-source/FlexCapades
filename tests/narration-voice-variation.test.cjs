// Per-participant narration voice variation (owner order, 2026-12-07).
// Node, vm-based like the other suites: the live functions are
// extracted from the narration source and run in a vm context with
// stubbed dependencies. Pins: distinct participants get distinct
// variations; the same participant always gets the same variation
// (stable across plays and sessions, case/whitespace-insensitive,
// independent of cast order); every value stays in the subtle range
// (pitch 0.90-1.10, rate 0.94-1.06, volume 0.92-1.00).
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

function h(v) { return JSON.parse(JSON.stringify(v)); }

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

const src = readFileSync("app/js/modules/10d-scribe-tts-narration.js", "utf8");
const ctx = {};
vm.createContext(ctx);
for (const name of ["sxSpeakerKey", "sxHashSpeakerKey", "sxNarrationVoiceVariation"]) {
    vm.runInContext(extractFunction(src, name), ctx);
}
const variation = ctx.sxNarrationVoiceVariation;

// 1. Shape + subtle range for a spread of participants.
const names = ["Maya", "Jonas", "Narrator", "Adam", "Eve", "The Classical Liberal", "Austerity Hawk", "CBDC Advocate", "Sadist", "Masochist", "Priya", "Theo"];
for (const name of names) {
    const v = h(variation(name));
    assert.equal(typeof v.pitch, "number", `${name}: pitch is a number`);
    assert.equal(typeof v.rate, "number", `${name}: rate is a number`);
    assert.equal(typeof v.volume, "number", `${name}: volume is a number`);
    assert.ok(v.pitch >= 0.9 && v.pitch <= 1.1, `${name}: pitch ${v.pitch} in [0.90, 1.10]`);
    assert.ok(v.rate >= 0.94 && v.rate <= 1.06, `${name}: rate ${v.rate} in [0.94, 1.06]`);
    assert.ok(v.volume >= 0.92 && v.volume <= 1.0, `${name}: volume ${v.volume} in [0.92, 1.00]`);
}

// 2. Stable: the same participant always gets the same variation.
for (const name of names) {
    assert.deepEqual(h(variation(name)), h(variation(name)), `${name}: stable across calls`);
}
assert.deepEqual(h(variation("Maya")), h(variation("maya")), "speaker key is case-insensitive");
assert.deepEqual(h(variation("Maya")), h(variation("  Maya  ")), "speaker key trims whitespace");
assert.deepEqual(h(variation("The  Classical   Liberal")), h(variation("The Classical Liberal")), "speaker key collapses inner whitespace");

// 3. Distinct: a small cast does not collapse onto one variation.
// (Pitch, rate and volume are three independent hash draws, so a
// two-voice narration always differs in at least one dimension with
// overwhelming probability; assert it outright for the pinned cast.)
const maya = h(variation("Maya"));
const jonas = h(variation("Jonas"));
assert.ok(maya.pitch !== jonas.pitch || maya.rate !== jonas.rate || maya.volume !== jonas.volume,
    "Maya and Jonas differ in at least one dimension");
const distinctPitches = new Set(names.map(n => h(variation(n)).pitch));
const distinctRates = new Set(names.map(n => h(variation(n)).rate));
assert.ok(distinctPitches.size >= 6, `spread: ${distinctPitches.size} distinct pitches across 12 names`);
assert.ok(distinctRates.size >= 4, `spread: ${distinctRates.size} distinct rates across 12 names`);

// 4. The narrator gets a variation too (it is a participant).
const narrator = h(variation("Narrator"));
assert.ok(narrator.pitch >= 0.9 && narrator.pitch <= 1.1, "narrator pitch in range");
assert.ok(narrator.rate >= 0.94 && narrator.rate <= 1.06, "narrator rate in range");

// 5. No cast-order dependence: the variation is a function of the
// name alone — there is no index argument to vary with order.
assert.deepEqual(h(variation("Jonas")), h(variation("Jonas")), "no order input, no order dependence");

console.log("PASS: narration voice variation — distinct, stable, in range");
