// Annotation paste-back privacy (2026-12-11, Chatterine-Work HOLD):
// sharing belongs to each exact note string, and Map Talk prompt
// assembly carries only shared, Veil-passing material. Node, vm-based
// like the other suites: live functions are extracted from source and
// run with stubbed module-scope stores.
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

const STATE_SRC = readFileSync("app/js/modules/02j-profile-state.js", "utf8");
const HELPERS = ["sxNoteStrings", "sxSharedNoteStrings", "sxPrivateNoteStrings", "sxNoteSharedState", "sxIsNoteShared", "sxMirrorNoteShared", "sxWriteNoteSharedList", "sxSetNoteShared", "sxAppendNoteWithSharing"];

function makeCtx(extra) {
    const ctx = Object.assign({
        console: { log: () => {} },
        tt: {},
        sxNoteShared: {},
        vt: { p1: {} },
        sxTouchProfile: () => {},
    }, extra || {});
    vm.createContext(ctx);
    for (const name of HELPERS) vm.runInContext(extractFunction(STATE_SRC, name), ctx);
    // Version-mix fail-safe (2026-12-12): pack code resolves the
    // note helpers through window.SX via the pack-local guard.
    const INGEST_GUARD_SRC = readFileSync("app/js/modules/06c1-profile-ingest.js", "utf8");
    for (const name of ["sxNoteStringsFailSafe", "sxWarnMixedAppFiles"]) {
        vm.runInContext(extractFunction(INGEST_GUARD_SRC, name), ctx);
    }
    ctx.window = {
        SX: {
            sxNoteStrings: ctx.sxNoteStrings,
            sxSharedNoteStrings: ctx.sxSharedNoteStrings,
            sxPrivateNoteStrings: ctx.sxPrivateNoteStrings,
        },
    };
    return ctx;
}

// ---------------------------------------------------------- core storage model
{
    const ctx = makeCtx();
    // Legacy topic flag true + new private annotation: the old string
    // stays shared, the new one stays private (defect 1, unchecked).
    ctx.tt = { p1: { t1: ["SHARED-OLD"] } };
    ctx.sxNoteShared = { p1: { t1: true } };
    assert.equal(ctx.sxAppendNoteWithSharing("p1", "t1", "PRIVATE-NEW", false), true);
    assert.deepEqual(h(ctx.tt.p1.t1), ["SHARED-OLD", "PRIVATE-NEW"]);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["SHARED-OLD"]);
    assert.deepEqual(h(ctx.sxPrivateNoteStrings("p1", "t1")), ["PRIVATE-NEW"]);
    assert.deepEqual(h(ctx.sxNoteSharedState("p1", "t1")), ["SHARED-OLD"]);
    assert.equal(ctx.sxIsNoteShared("p1", "t1", "PRIVATE-NEW"), false);
    assert.equal(ctx.sxIsNoteShared("p1", "t1", "SHARED-OLD"), true);
    // Mixed topic reads unchecked as a whole (fail-closed editor).
    assert.equal(ctx.sxIsNoteShared("p1", "t1"), false);

    // Private old + new shared annotation: only the new string shares
    // (defect 1, checked — no silent exposure of the old string).
    ctx.tt = { p1: { t2: ["PRIVATE-OLD"] } };
    ctx.sxNoteShared = { p1: { t2: false } };
    assert.equal(ctx.sxAppendNoteWithSharing("p1", "t2", "SHARED-NEW", true), true);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t2")), ["SHARED-NEW"]);
    assert.deepEqual(h(ctx.sxPrivateNoteStrings("p1", "t2")), ["PRIVATE-OLD"]);

    // Exact duplicate: the Share choice applies to that string.
    ctx.tt = { p1: { t3: ["DUP"] } };
    ctx.sxNoteShared = { p1: { t3: true } };
    assert.equal(ctx.sxAppendNoteWithSharing("p1", "t3", "DUP", false), true);
    assert.deepEqual(h(ctx.tt.p1.t3), ["DUP"]);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t3")), []);
    assert.equal(ctx.sxAppendNoteWithSharing("p1", "t3", "DUP", true), true);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t3")), ["DUP"]);
    assert.equal(ctx.sxNoteSharedState("p1", "t3"), true);
    assert.equal(ctx.sxIsNoteShared("p1", "t3"), true);

    // Whole-topic toggle is explicit and total; absent strings are
    // never pre-shared.
    ctx.tt = { p1: { t4: ["A", "B"] } };
    ctx.sxNoteShared = { p1: { t4: ["A"] } };
    assert.equal(ctx.sxSetNoteShared("p1", "t4", true, "NOT-THERE"), false);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t4")), ["A"]);
    ctx.sxSetNoteShared("p1", "t4", true);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t4")), ["A", "B"]);
    ctx.sxSetNoteShared("p1", "t4", false);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t4")), []);
    assert.equal(ctx.sxNoteSharedState("p1", "t4"), false);

    // 16-note cap: a new string that cannot land returns false and
    // changes no existing status.
    const sixteen = Array.from({ length: 16 }, (_, i) => "N" + i);
    ctx.tt = { p1: { t5: sixteen.slice() } };
    ctx.sxNoteShared = { p1: { t5: ["N0"] } };
    assert.equal(ctx.sxAppendNoteWithSharing("p1", "t5", "SEVENTEENTH", true), false);
    assert.deepEqual(h(ctx.tt.p1.t5), sixteen);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t5")), ["N0"]);
}

// ---------------------------------------------------------- ingest merge rules
{
    const INGEST_SRC = readFileSync("app/js/modules/06c1-profile-ingest.js", "utf8");
    const ctx = makeCtx({
        Ke: new Set(["t1", "t2", "t3"]),
        isCatId: () => false,
        isSubId: () => false,
        Qe: {}, Je: {}, et: {},
    });
    vm.runInContext(extractFunction(INGEST_SRC, "ingestProfileSections"), ctx);
    const dropped = [];
    const record = (key, section, value, kind) => dropped.push({ key, section, value, kind });

    // Mixed payload array: only the listed string is shared.
    ctx.tt = { p1: {} }; ctx.sxNoteShared = {};
    ctx.ingestProfileSections("p1", { notes: { t1: ["SHARED-IN", "PRIVATE-IN"] }, noteShared: { t1: ["SHARED-IN"] } }, record, false);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["SHARED-IN"]);
    assert.deepEqual(h(ctx.sxPrivateNoteStrings("p1", "t1")), ["PRIVATE-IN"]);

    // Legacy boolean true: every imported string shared; missing: none.
    ctx.tt = { p1: {} }; ctx.sxNoteShared = {};
    ctx.ingestProfileSections("p1", { notes: { t1: ["A", "B"], t2: ["C"] }, noteShared: { t1: true } }, record, false);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["A", "B"]);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t2")), []);

    // Merge into a legacy-shared local topic: the imported private
    // string does not inherit sharing; local strings stay shared.
    ctx.tt = { p1: { t1: ["LOCAL-SHARED"] } };
    ctx.sxNoteShared = { p1: { t1: true } };
    ctx.ingestProfileSections("p1", { notes: { t1: ["IMPORTED-PRIVATE"] }, noteShared: { t1: false } }, record, true);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["LOCAL-SHARED"]);
    assert.deepEqual(h(ctx.sxPrivateNoteStrings("p1", "t1")), ["IMPORTED-PRIVATE"]);

    // Merge an imported shared copy of a local private string: the
    // local status wins, the string is not exposed.
    ctx.tt = { p1: { t1: ["SAME-TEXT"] } };
    ctx.sxNoteShared = { p1: { t1: false } };
    ctx.ingestProfileSections("p1", { notes: { t1: ["SAME-TEXT", "NEW-SHARED"] }, noteShared: { t1: true } }, record, true);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["NEW-SHARED"]);
    assert.deepEqual(h(ctx.sxPrivateNoteStrings("p1", "t1")), ["SAME-TEXT"]);

    // A shared string trimmed to 255 on import stays shared.
    const longShared = "x".repeat(300);
    ctx.tt = { p1: {} }; ctx.sxNoteShared = {};
    ctx.ingestProfileSections("p1", { notes: { t1: [longShared] }, noteShared: { t1: [longShared] } }, record, false);
    assert.deepEqual(h(ctx.sxSharedNoteStrings("p1", "t1")), ["x".repeat(255)]);
}

// ---------------------------------------------------------- Map Talk prompt view
{
    const MT_SRC = readFileSync("app/js/modules/05b3-map-talk.js", "utf8");
    const ctx = makeCtx();
    ctx.tt = { p1: { t1: ["SHARED-OK", "PRIVATE-SECRET"], t2: ["VEILED-SECRET"] } };
    ctx.sxNoteShared = { p1: { t1: ["SHARED-OK"], t2: true } };
    ctx.window = {
        FlexcapadesStore: { getProfile: () => ({}) },
        SX: {
            State: {
                getRatings: () => ({ t1: { give: 90, receive: 90 }, t2: { give: 10, receive: 10 } }),
                getNotes: () => ctx.tt.p1,
            },
            sxSharedNoteStrings: ctx.sxSharedNoteStrings,
        },
        __sxTopicPassesVeil: (tid) => tid !== "t2",
        __sxGetReasonWeights: (pid, tid) => tid === "t2" ? { "R:t2:x#1": { weight: 80, source: "steward-stated" } } : {},
    };
    ctx.sxRatingYouProfileId = () => "p1";
    ctx.sxMapTalkTopics = () => [{ id: "t1", label: "Open Topic" }, { id: "t2", label: "Veiled Topic" }];
    ctx.sxMapTalkLadderRatingOrder = (ids) => ids;
    ctx.sxMapTalkReasonLookup = () => ({ "R:t2:x#1": { text: "veiled reason text" } });
    for (const name of ["sxMapTalkPersonRecord", "sxMapTalkRatingValues", "sxMapTalkKnownPositionsBlock"]) {
        vm.runInContext(extractFunction(MT_SRC, name), ctx);
    }
    const block = ctx.sxMapTalkKnownPositionsBlock(["t1", "t2"]);
    assert.ok(block.includes("SHARED-OK"), "shared note still travels");
    assert.ok(!block.includes("PRIVATE-SECRET"), "private note text must not leak");
    assert.ok(!block.includes("VEILED-SECRET"), "Veiled note text must not leak");
    assert.ok(!block.includes("Veiled Topic"), "Veiled label must not leak");
    assert.ok(!block.includes("[t2]"), "Veiled id must not leak");
    assert.ok(!block.includes("veiled reason text"), "Veiled reason weights must not leak");
    assert.ok(!block.includes("give +10"), "Veiled rating must not leak");

    // Fail closed when the Veil predicate is unavailable.
    ctx.window.__sxTopicPassesVeil = null;
    assert.equal(ctx.sxMapTalkKnownPositionsBlock(["t1", "t2"]), "");
}

// ---------------------------------------------------------- Scribe / Steward selection
{
    const SCRIBE_SRC = readFileSync("app/js/modules/05b2-scribe-prompts.js", "utf8");
    const ctx = makeCtx({ sxCastNameText: () => "Ada" });
    ctx.tt = { p1: { t1: ["SHARED-OK", "PRIVATE-SECRET"] } };
    ctx.sxNoteShared = { p1: { t1: ["SHARED-OK"] } };
    for (const name of ["sxPrivateEncounterNotes", "sxPersonalNoteText"]) {
        vm.runInContext(extractFunction(SCRIBE_SRC, name), ctx);
    }
    const personal = ctx.sxPersonalNoteText("t1", ["p1"]);
    assert.ok(personal.includes("SHARED-OK") && !personal.includes("PRIVATE-SECRET"));
    const priv = h(ctx.sxPrivateEncounterNotes("p1", ["t1"]));
    assert.deepEqual(priv, [{ topicId: "t1", text: "PRIVATE-SECRET" }]);

    const SETTER_SRC = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
    ctx.sxProfileNotes = ctx.tt;
    ctx.sxTopicPassesVeil = () => true;
    ctx.sxSceneNodeLabel = (tid) => tid;
    vm.runInContext(extractFunction(SETTER_SRC, "sxStewardCollectSharedNotes"), ctx);
    const collected = h(ctx.sxStewardCollectSharedNotes(["p1"]));
    assert.equal(collected.notes.length, 1);
    assert.equal(collected.notes[0].text, "SHARED-OK");
    assert.equal(collected.privateSkipped, 1);
}

// ---------------------------------------------------------- egress source pins
{
    const shareSrc = readFileSync("app/js/modules/05c-share-qr.js", "utf8");
    assert.match(shareSrc, /const shared = sxSharedNoteStrings\(e, storedKey\)/);
    assert.match(shareSrc, /notes: includePrivate \? c : sharedNotes/);
    const syncSrc = readFileSync("app/js/modules/06c0-sync-card.js", "utf8");
    assert.match(syncSrc, /sxNoteStringsFailSafe\("sxSharedNoteStrings", pid, e\)\.join\(" "\)/);
    const ondeckSrc = readFileSync("app/js/modules/03d4-outline-ondeck.js", "utf8");
    assert.match(ondeckSrc, /sxWritePendingAnnotation\(profileId, topicId, stored, share\.checked\)/);
    assert.doesNotMatch(ondeckSrc, /sxSetNoteShared\(profileId, topicId, true\)/);
}

console.log("annotation-privacy: all checks passed");
