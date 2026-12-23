// Compact voice positions by reference (owner ruling 2026-12-12:
// the map is not repeated per voice — reference the appendix).
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

function loadBuilder(appendix) {
    const ctx = {
        console,
        window: {
            SX: {
                sxFullMapAppendixText: () => appendix,
                sxSharedNoteStrings: (pid, tid) =>
                    pid === "alice" && tid === "xqu0001" ? ["My own words here."] : [],
            },
            SEXCAPADES_SAMPLE_PROFILES: {
                "sample-the-gm": { about: "Runs the table." },
            },
            __sxGetReasonWeights: (pid, tid) =>
                pid === "alice" && tid === "xqu0001"
                    ? { "R:xqu0001:player-joy#1": { weight: 75, source: "steward-stated" } }
                    : {},
        },
        sxCastNameText: (id) => ({ alice: "Alice", "sample-the-gm": "The Forever GM" }[id] || id),
        sxDecodeTopicStance: (tid, pid) => {
            if (tid === "xqu0001" && pid === "alice") return {
                shape: { keys: ["player", "gm"], poleKeys: ["player", "gm"] },
                advocacy: { player: 85, gm: 40, intensity: 85 },
                receptivity: { player: 60, gm: 55, intensity: 60 },
            };
            if (tid === "xqu0076" && pid === "alice") return {
                shape: { widget: "trilinear-line", keys: ["line"], poleKeys: ["plot-armored-arcs", "telegraphed-fair-lethality", "osr-meat-grinder-danger"] },
                advocacy: { "plot-armored-arcs": 80, line: -60, intensity: 55 },
                receptivity: { "osr-meat-grinder-danger": 30, line: 5, intensity: 40 },
                line: -60, lineKnown: true,
            };
            if (tid === "t0001" && pid === "alice") return {
                shape: { keys: ["give", "receive"] },
                give: 80, giveKnown: true, receive: 20, receiveKnown: true,
                advocacy: {}, receptivity: {},
            };
            if (tid === "xqu0001" && pid === "sample-the-gm") return {
                shape: { keys: ["player", "gm"], poleKeys: ["player", "gm"] },
                advocacy: { player: 30, gm: 95, intensity: 95 },
                receptivity: {},
            };
            return { shape: { keys: [] }, advocacy: {}, receptivity: {} };
        },
        sxAnnotationState: () => "",
        sxIsFantasyOnly: () => false,
        sxHasAlreadyTried: () => false,
        sxAliasProfileOneText: (x) => x,
    };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8"), ctx);
    ctx.window.SX.sxFullMapAppendixText = () => appendix; // fixture stub wins over core
    vm.runInContext((readFileSync("app/js/modules/05b2a-scribe-pole-encounter-text.js", "utf8") + readFileSync("app/js/modules/05b2b-scribe-composers-match-data.js", "utf8") + readFileSync("app/js/modules/05b2c-scribe-research-finishers.js", "utf8")), ctx);
    return ctx.window.SX;
}

const GROUPS = [{
    label: "ESTABLISHED",
    items: [
        { id: "xqu0001", label: "Player Agency", score: 72, agreement: 0.8 },
        { id: "t0001", label: "Impact Play", score: 50 },
        { id: "xqu0076", label: "Character Mortality", score: 40 },
    ],
}];

test("compact lines reference topic ids with explicit flank values", () => {
    const SX = loadBuilder("FULL MAP — appendix stub");
    const out = SX.sxCompactVoicePositionsText(["alice", "sample-the-gm"], GROUPS);
    assert.ok(out.includes("VOICE POSITIONS BY REFERENCE"));
    assert.ok(out.includes("FULL MAP appendix"));
    assert.ok(out.includes("xqu0001 | player@advocacy=85, player@receptivity=60, gm@advocacy=40, gm@receptivity=55"));
    assert.ok(out.includes("t0001 | give=80, receive=20"), "give/receive stay plain");
    assert.ok(out.includes("xqu0076 | line@advocacy=-60, line@receptivity=5"), "trilinear voices teach only line assignments");
    assert.ok(!out.includes("plot-armored-arcs@"), "named spectrum poles never appear as compact assignments");
    assert.ok(out.includes("The Forever GM — Runs the table."), "about rides once with the name");
    assert.ok(out.includes("reason weights: R:xqu0001:player-joy#1 +75 (stated)"), "reason selections preserved by id");
    assert.ok(out.includes('note in their own words: "My own words here."'), "personal notes quoted verbatim");
    assert.ok(!out.includes("Player Agency"), "topic names are not repeated");
    assert.ok(!out.includes("Impact Play"), "topic names are not repeated");
    assert.equal(out.split("Alice").length - 1, 1, "voice named once");
});

test("no appendix, no compact block (references never dangle)", () => {
    const SX = loadBuilder("");
    assert.equal(SX.sxCompactVoicePositionsText(["alice"], GROUPS), "");
});
