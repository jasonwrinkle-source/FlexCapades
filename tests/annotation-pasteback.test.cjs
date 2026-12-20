// Annotation paste-back — parser, scope keys, stored text, and the
// prompt instruction (2026-12-11, owner order). Node, vm-based like
// the other suites: the live functions are extracted from the source
// files and run in a vm context with stubbed dependencies.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Values created inside a vm context live in another realm, so
// assert.deepStrictEqual rejects them against host-realm literals
// (different Array/Object prototypes). Round-trip plain data into
// the host realm before comparing.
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

// ---------------------------------------------------------------- fixtures
const SRC = readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8") + "\n" + readFileSync("app/js/modules/05b3-map-talk.js", "utf8");
const ctx = {
    console: { log: () => {} },
};
vm.createContext(ctx);
for (const name of ["sxParsePredictedAnnotations", "sxAnnotationScopeKey", "sxAnnotationStoredText", "sxPredictedAnnotationsInstruction", "sxParsePredictedRatings"]) {
    vm.runInContext(extractFunction(SRC, name), ctx);
}
const parse = ctx.sxParsePredictedAnnotations;
const scopeKey = ctx.sxAnnotationScopeKey;
const storedText = ctx.sxAnnotationStoredText;
const instruction = ctx.sxPredictedAnnotationsInstruction;
const parseRatings = ctx.sxParsePredictedRatings;

// Two rated topics, one unrated topic (no archetype poles — the
// annotation parser must still accept a topic-level note for it),
// and two recorded reasons.
const VALID = {
    xpo0001: { label: "Climate Change", poles: ["support", "oppose"] },
    xpo0002: { label: "Border Enforcement", poles: ["support", "oppose"] },
    xtr0001: { label: "Unrated Topic", poles: [] },
};
const LOOKUP = {
    "R:xpo0001:support#LT1": { topicId: "xpo0001", label: "R1", text: "reason text" },
    "R:xpo0002:support#LT1": { topicId: "xpo0002", label: "R2", text: "reason text" },
};
const block = (body) => "<<<ANNOTATIONS_START>>>\n" + body + "\n<<<ANNOTATIONS_END>>>";

// ---------------------------------------------------------------- parser: scopes
{
    const res = parse(block("xpo0001 | stated | remember this for me"), VALID, LOOKUP);
    assert.equal(res.delimited, true);
    assert.equal(res.invalid, false);
    assert.equal(res.annotations.length, 1);
    assert.deepEqual(h(res.annotations[0]), {
        topicId: "xpo0001", label: "Climate Change", scope: "topic", target: null,
        basis: "stated", text: "remember this for me", stored: "remember this for me", profileName: null,
    });
}
{
    const res = parse(block("xpo0001 | pole:support | inferred | only when the room is quiet"), VALID, LOOKUP);
    assert.equal(res.invalid, false);
    assert.deepEqual(h(res.annotations[0]), {
        topicId: "xpo0001", label: "Climate Change", scope: "pole", target: "support",
        basis: "inferred", text: "only when the room is quiet",
        stored: "[pole:support] only when the room is quiet", profileName: null,
    });
}
{
    const res = parse(block("xpo0001 | reason:R:xpo0001:support#LT1 | stated | this reason is why I stay"), VALID, LOOKUP);
    assert.equal(res.invalid, false);
    assert.deepEqual(h(res.annotations[0]), {
        topicId: "xpo0001", label: "Climate Change", scope: "reason", target: "R:xpo0001:support#LT1",
        basis: "stated", text: "this reason is why I stay",
        stored: "[reason:R:xpo0001:support#LT1] this reason is why I stay", profileName: null,
    });
}
{
    // All three scopes in one block, plus an unrated topic.
    const res = parse(block([
        "xpo0001 | stated | topic note",
        "xpo0001 | pole:oppose | inferred | pole note",
        "xpo0002 | reason:R:xpo0002:support#LT1 | stated | reason note",
        "xtr0001 | stated | note on a topic nobody rated",
    ].join("\n")), VALID, LOOKUP);
    assert.equal(res.invalid, false);
    assert.equal(res.annotations.length, 4);
    assert.equal(res.annotations[3].topicId, "xtr0001");
    assert.equal(res.annotations[3].scope, "topic");
}

// ---------------------------------------------------------------- parser: boundaries
// The cap is 255 characters on the STORED note (scope tag included),
// owner ruling 2026-12-11. Overlength is rejected whole with an
// actionable error — never silently truncated.
{
    const text254 = "a".repeat(254);
    assert.equal(parse(block("xpo0001 | stated | " + text254), VALID, LOOKUP).invalid, false);
    const text255 = "a".repeat(255);
    assert.equal(parse(block("xpo0001 | stated | " + text255), VALID, LOOKUP).invalid, false);
    const over = parse(block("xpo0001 | stated | " + "a".repeat(256)), VALID, LOOKUP);
    assert.equal(over.invalid, true);
    assert.match(over.error, /256 characters/);
    assert.match(over.error, /255/);
    assert.match(over.error, /Shorten it and paste again/);
    assert.equal(over.annotations.length, 0);
}
{
    // Pole-level: "[pole:support] " is 15 characters, so the text
    // may be 240 characters (stored 255) and not 241 (stored 256).
    assert.equal(parse(block("xpo0001 | pole:support | stated | " + "b".repeat(240)), VALID, LOOKUP).invalid, false);
    assert.equal(parse(block("xpo0001 | pole:support | stated | " + "b".repeat(241)), VALID, LOOKUP).invalid, true);
    // Reason-level: the tag is longer, so the text budget is smaller.
    const tag = "[reason:R:xpo0001:support#LT1] ";
    assert.equal(tag.length, 31);
    assert.equal(parse(block("xpo0001 | reason:R:xpo0001:support#LT1 | stated | " + "c".repeat(224)), VALID, LOOKUP).invalid, false);
    assert.equal(parse(block("xpo0001 | reason:R:xpo0001:support#LT1 | stated | " + "c".repeat(225)), VALID, LOOKUP).invalid, true);
}

// ---------------------------------------------------------------- parser: malformed
{
    // Absent block is not delimited, not invalid.
    const res = parse("no block here at all", VALID, LOOKUP);
    assert.equal(res.delimited, false);
    assert.equal(res.invalid, false);
}
{
    // Duplicate block.
    assert.equal(parse(block("xpo0001 | stated | one") + "\n" + block("xpo0001 | stated | two"), VALID, LOOKUP).invalid, true);
}
{
    // Empty block.
    assert.equal(parse("<<<ANNOTATIONS_START>>>\n<<<ANNOTATIONS_END>>>", VALID, LOOKUP).invalid, true);
}
{
    // Unknown topic / pole / reason / reason on the wrong topic.
    assert.equal(parse(block("xpo9999 | stated | nope"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | pole:whatever | stated | nope"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | reason:R:xpo0002:support#LT1 | stated | nope"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | reason:R:nope | stated | nope"), VALID, LOOKUP).invalid, true);
    // Pole on an unrated topic: no poles recorded, so none is valid.
    assert.equal(parse(block("xtr0001 | pole:support | stated | nope"), VALID, LOOKUP).invalid, true);
}
{
    // Bad basis, bad scope prefix, wrong part count, empty text.
    assert.equal(parse(block("xpo0001 | maybe | text"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | thing:support | stated | text"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | stated"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | stated | text | extra | more"), VALID, LOOKUP).invalid, true);
    assert.equal(parse(block("xpo0001 | stated |   "), VALID, LOOKUP).invalid, true);
}
{
    // A bad line rejects the WHOLE block — never a partial write.
    const res = parse(block("xpo0001 | stated | good one\nxpo0002 | pole:nope | stated | bad one"), VALID, LOOKUP);
    assert.equal(res.invalid, true);
    assert.equal(res.annotations.length, 0);
}
{
    // A duplicate scope keeps the last line, per person.
    const res = parse(block("xpo0001 | stated | first\nxpo0001 | stated | second"), VALID, LOOKUP);
    assert.equal(res.invalid, false);
    assert.equal(res.annotations.length, 1);
    assert.equal(res.annotations[0].text, "second");
    // But a different scope on the same topic is a separate entry.
    const res2 = parse(block("xpo0001 | stated | topic\nxpo0001 | pole:support | stated | pole"), VALID, LOOKUP);
    assert.equal(res2.invalid, false);
    assert.equal(res2.annotations.length, 2);
}

// ---------------------------------------------------------------- parser: multi-person
{
    const res = parse(block([
        "PROFILE: Ada",
        "xpo0001 | stated | ada note",
        "PROFILE: Ben",
        "xpo0002 | pole:oppose | inferred | ben pole note",
    ].join("\n")), VALID, LOOKUP, ["Ada", "Ben"]);
    assert.equal(res.invalid, false);
    assert.equal(res.annotations.length, 2);
    assert.equal(res.annotations[0].profileName, "Ada");
    assert.equal(res.annotations[1].profileName, "Ben");
    // Lines before the first PROFILE line belong to no one.
    assert.equal(parse(block("xpo0001 | stated | orphan\nPROFILE: Ada\nxpo0001 | stated | ada"), VALID, LOOKUP, ["Ada", "Ben"]).invalid, true);
    // Unknown person.
    assert.equal(parse(block("PROFILE: Zara\nxpo0001 | stated | zara"), VALID, LOOKUP, ["Ada", "Ben"]).invalid, true);
    // A PROFILE line in a one-person talk is malformed.
    assert.equal(parse(block("PROFILE: Ada\nxpo0001 | stated | ada"), VALID, LOOKUP).invalid, true);
}

// ---------------------------------------------------------------- independence
{
    // A bad annotations block never voids a good ratings block, or
    // the reverse: the parsers are independent.
    const text = "<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=80, oppose@advocacy=20 | the person said so\n<<<PREDICTED_RATINGS_END>>>\n" + block("xpo0001 | pole:nope | stated | bad");
    assert.equal(parseRatings(text, VALID).invalid, false);
    assert.equal(parseRatings(text, VALID).predictions.length, 1);
    assert.equal(parse(text, VALID, LOOKUP).invalid, true);
    const text2 = block("xpo0001 | stated | good annotation") + "\n<<<PREDICTED_RATINGS_START>>>\nxpo9999 | support@advocacy=80 | reason text\n<<<PREDICTED_RATINGS_END>>>";
    assert.equal(parse(text2, VALID, LOOKUP).invalid, false);
    assert.equal(parseRatings(text2, VALID).invalid, true);
}

// ---------------------------------------------------------------- scope keys + stored text
{
    assert.equal(scopeKey("xpo0001", "topic", null), "xpo0001|topic|");
    assert.equal(scopeKey("xpo0001", "pole", "support"), "xpo0001|pole|support");
    assert.equal(scopeKey("xpo0001", "reason", "R:xpo0001:support#LT1"), "xpo0001|reason|R:xpo0001:support#LT1");
    assert.equal(storedText("topic", null, " plain "), "plain");
    assert.equal(storedText("pole", "support", "text"), "[pole:support] text");
    assert.equal(storedText("reason", "R:xpo0001:support#LT1", "text"), "[reason:R:xpo0001:support#LT1] text");
}

// ---------------------------------------------------------------- instruction
{
    const one = instruction(["xpo0001", "xpo0002"]);
    assert.match(one, /<<<ANNOTATIONS_START>>>/);
    assert.match(one, /255 characters/);
    assert.match(one, /topic-id \| stated \| annotation text/);
    assert.match(one, /pole:<pole-key>/);
    assert.match(one, /reason:<reason-id>/);
    assert.match(one, /rejected whole/);
    const two = instruction(["xpo0001"], { participants: [{ name: "Ada" }, { name: "Ben" }] });
    assert.match(two, /PROFILE: <name>/);
    assert.match(two, /Ada, Ben/);
}

// ---------------------------------------------------------------- import trim (255 cap)
// Owner ruling 2026-12-11 ("lift it"): the import note trim is 255,
// matching the annotation cap, so a 255-char annotation survives
// export/import round trip intact. A note over 255 is still trimmed
// to 255 WITH RECORD, never silently shortened. The trim lives in
// ingestProfileSections (06c1-profile-ingest.js); run the real
// function in a vm context with stubbed module-scope stores.
const INGEST_SRC = readFileSync("app/js/modules/06c1-profile-ingest.js", "utf8");
{
    const ictx = {
        console: { log: () => {} },
        Ke: new Set(["xpo0001", "xpo0002"]),
        isCatId: () => false,
        isSubId: () => false,
        Qe: {},
        Je: {},
        et: {},
        tt: {},
        sxNoteShared: {},
    };
    vm.createContext(ictx);
    // Ingest now resolves per-string sharing through the real 02j
    // helpers (privacy fix 2026-12-11).
    const STATE_SRC = readFileSync("app/js/modules/02j-profile-state.js", "utf8");
    for (const name of ["sxNoteStrings", "sxSharedNoteStrings", "sxPrivateNoteStrings", "sxNoteSharedState", "sxIsNoteShared", "sxMirrorNoteShared", "sxWriteNoteSharedList", "sxSetNoteShared"]) {
        vm.runInContext(extractFunction(STATE_SRC, name), ictx);
    }
    // Version-mix fail-safe (2026-12-12): ingest resolves the note
    // helpers through window.SX via the pack-local guard in 06c1.
    for (const name of ["sxNoteStringsFailSafe", "sxWarnMixedAppFiles"]) {
        vm.runInContext(extractFunction(INGEST_SRC, name), ictx);
    }
    ictx.window = {
        SX: {
            sxNoteStrings: ictx.sxNoteStrings,
            sxSharedNoteStrings: ictx.sxSharedNoteStrings,
            sxPrivateNoteStrings: ictx.sxPrivateNoteStrings,
        },
    };
    vm.runInContext(extractFunction(INGEST_SRC, "ingestProfileSections"), ictx);
    const ingest = ictx.ingestProfileSections;
    const dropped = [];
    const record = (key, section, value, kind) => { dropped.push({ key, section, value, kind }); };
    function run(notes, mergeNotes) {
        ictx.tt = { test: {} };
        ictx.sxNoteShared = {};
        dropped.length = 0;
        ingest("test", { notes }, record, mergeNotes);
        return h(ictx.tt.test);
    }
    const n255 = "a".repeat(255);
    const n256 = "b".repeat(256);
    const n300 = "c".repeat(300);
    // 255 survives intact, no record.
    let out = run({ xpo0001: [n255] }, false);
    assert.equal(out.xpo0001[0], n255);
    assert.equal(out.xpo0001[0].length, 255);
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 0);
    // 256 is trimmed to 255 WITH RECORD.
    out = run({ xpo0001: [n256] }, false);
    assert.equal(out.xpo0001[0].length, 255);
    assert.equal(out.xpo0001[0], "b".repeat(255));
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 1);
    assert.equal(dropped[0].value, n256);
    assert.equal(dropped[0].section, "notes");
    // 300 likewise.
    out = run({ xpo0001: [n300] }, false);
    assert.equal(out.xpo0001[0].length, 255);
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 1);
    // Scoped stored form: a 255-char pole annotation note (tag + text)
    // survives; a 256-char one is trimmed to 255.
    const scoped255 = "[pole:support] " + "d".repeat(255 - "[pole:support] ".length);
    assert.equal(scoped255.length, 255);
    out = run({ xpo0001: [scoped255] }, false);
    assert.equal(out.xpo0001[0], scoped255);
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 0);
    const scoped256 = "[pole:support] " + "e".repeat(256 - "[pole:support] ".length);
    assert.equal(scoped256.length, 256);
    out = run({ xpo0001: [scoped256] }, false);
    assert.equal(out.xpo0001[0].length, 255);
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 1);
    // Merge path (load-into) trims the same way.
    out = run({ xpo0001: [n256] }, true);
    assert.equal(out.xpo0001[0].length, 255);
    assert.equal(dropped.filter(d => d.kind === "trimmed").length, 1);
}
// Dialog line and trim expression name the 255 limit; no 64 remains.
assert.match(INGEST_SRC, /a note over 255 characters, trimmed to fit/);
assert.doesNotMatch(INGEST_SRC, /a note over 64 characters/);
assert.match(INGEST_SRC, /v\.length > 255/);
assert.match(INGEST_SRC, /v\.slice\(0, 255\)/);
assert.doesNotMatch(INGEST_SRC, /v\.length > 64/);
assert.doesNotMatch(INGEST_SRC, /v\.slice\(0, 64\)/);
assert.match(INGEST_SRC, /64 -> 255 by owner ruling 2026-12-11/);
