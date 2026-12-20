"use strict";
/* Group strength = min-of-bests (owner ruling 2026-12-01, alignment
   build ordered 2026-12-20): each member measured by their best
   relevant pairing, group = minimum over members. Regression guard
   against the previous construction (each member's weakest pairing,
   then minimum), which collapses to the weakest pair overall. */
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

const src = fs.readFileSync("app/js/modules/05b1-sync-compute.js", "utf8");
const start = src.indexOf("function sxGroupCompute");
assert.ok(start >= 0, "sxGroupCompute present");
// Function ends where the two-ring scores section begins.
const end = src.indexOf("/* ===== Two-ring scores", start);
assert.ok(end > start, "sxGroupCompute extent found");

// Pair strengths by "i-j" key, set per scenario.
let pairStrengths = {};
let pairOutcomes = {};
let topicData = {};
let groupRole = { cross: 0, straight: 0, enemy: 0, factor: 0, debate: 0 };
const ctx = {
    sxAllTopicIds: () => ["t1"],
    sxMeta: () => ({ label: "Topic One", branch: "b" }),
    sxTopicData: () => topicData,
    sxPairFromData: (a, b) => {
        const key = a.idx + "-" + b.idx;
        return {
            a: a.name, b: b.name, live: true,
            topicsById: { t1: {
                outcome: pairOutcomes[key] || "match",
                strength: key in pairStrengths ? pairStrengths[key] : null,
                countClass: false, hotContribution: 0,
                crossFitGive: null, crossFitReceive: null
            } },
            straight: { byId: {} }
        };
    },
    sxPlayEpsilon: () => 1,
    sxPlayMemberTotal: () => 0,
    sxParlayMemberTotal: () => 0,
    sxParlayTableFlags: () => 0,
    sxPlayTableFlags: () => 0,
    sxPlayGeoMean: () => 0,
    sxSplitMagnitude: () => null,
    sxGroupRoleScore: () => groupRole,
    sxClamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    sxDebateFactor: () => 0,
    sxLowestSet: () => ({ lowest: [] }),
    takeTop: () => {},
    byStrength: (x, y) => (y.strength || 0) - (x.strength || 0),
    byLabel: (x, y) => x.label.localeCompare(y.label),
    sxPlayWeightedPct: () => ({ pct: 0, counted: 0, considered: 0 }),
    sxTerm: () => "",
    sxHeadlineText: () => "",
    sxSides: () => ({ give: "none", receive: "none" })
};
vm.createContext(ctx);
vm.runInContext(src.slice(start, end), ctx);
const group = (names) => ctx.sxGroupCompute(
    names.map((name, idx) => ({ name, idx })), {}
).topicsById.t1;

// 90/90/10: every member has a 90 best; the weak 10 pair must not
// set the group number (old construction returned 10).
pairStrengths = { "0-1": 90, "0-2": 90, "1-2": 10 };
let rec = group(["A", "B", "C"]);
assert.equal(rec.strength, 90, "min-of-bests: 90/90/10 group strength is 90");
assert.deepEqual(JSON.parse(JSON.stringify(rec.memberBests)),
    [{ name: "A", best: 90 }, { name: "B", best: 90 }, { name: "C", best: 90 }],
    "member bests travel with the number");
assert.equal(rec.relevantPlayPairs, 3, "per-pair records unchanged");
assert.equal(rec.pairOutcomes.length, 3, "pair outcomes unchanged");

// Least well-served member floors the group: bests 90/90/40 -> 40,
// and that member is named as limiting.
pairStrengths = { "0-1": 90, "0-2": 40, "1-2": 40 };
rec = group(["A", "B", "C"]);
assert.equal(rec.strength, 40, "group floored at least well-served member");
assert.equal(rec.limitingMember, "C", "limiting member named");

// Two-person cast: identical to the pair strength.
pairStrengths = { "0-1": 55 };
rec = group(["A", "B"]);
assert.equal(rec.strength, 55, "two-person identity");

// Member with no relevant pairing carrying a strength is left out
// (existing semantics): D's pairs are invisible, group reads A/B/C.
pairStrengths = { "0-1": 90, "0-2": 90, "1-2": 10, "0-3": 5, "1-3": 5, "2-3": 5 };
pairOutcomes = { "0-3": "invisible", "1-3": "invisible", "2-3": "invisible" };
rec = group(["A", "B", "C", "D"]);
assert.equal(rec.strength, 90, "member with no relevant pairing left out");
assert.equal(rec.memberBests.length, 3, "unpaired member absent from memberBests");

// No relevant pairings at all: strength stays null.
pairOutcomes = { "0-1": "invisible" };
pairStrengths = { "0-1": 70 };
rec = group(["A", "B"]);
assert.equal(rec.strength, null, "no relevant pairs -> null strength");

// Pole topic, 3+ holders: whole-cast combo score must NOT overwrite
// rec.strength (min-of-bests by ruling); it travels as comboStrength.
// Pair bests 90/90/90 -> strength 90 even though combo reads 30.
pairOutcomes = {};
pairStrengths = { "0-1": 90, "0-2": 90, "1-2": 10 };
topicData = { polesKnown: true, poles: [1, 0, 0], intensity: 80 };
groupRole = { cross: 0.5, straight: 0.2, enemy: 0, factor: 0.6, debate: 0 };
rec = group(["A", "B", "C"]);
assert.equal(rec.strength, 90, "pole topic strength stays min-of-bests");
assert.equal(rec.comboStrength, 30, "combo score in its own field");
assert.equal(rec.playOutcome, "match", "combo still sets play outcome");

// Pole combo that does not play (aversion): comboStrength null,
// strength still min-of-bests, outcome mismatched.
groupRole = { cross: 0.5, straight: 0, enemy: 0, factor: 0.6, debate: 0, aversion: true };
rec = group(["A", "B", "C"]);
assert.equal(rec.strength, 90, "aversion combo leaves strength alone");
assert.equal(rec.comboStrength, null, "non-playing combo is null, not a number");
assert.equal(rec.playOutcome, "mismatched", "aversion outcome unchanged");

// Non-pole topic, 3+ holders: no combo construction, comboStrength
// stays null and strength is min-of-bests.
topicData = {};
groupRole = { cross: 0.5, straight: 0.2, enemy: 0, factor: 0.6, debate: 0 };
rec = group(["A", "B", "C"]);
assert.equal(rec.strength, 90, "non-pole strength min-of-bests");
assert.equal(rec.comboStrength, null, "non-pole comboStrength null");

console.log("group-strength-min-of-bests: PASS");
