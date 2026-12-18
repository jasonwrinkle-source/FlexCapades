// Setter purpose selector (2026-12-18, Jason's ruling): Quest,
// Sex, Fores and Dance each carry a second purpose the same topics
// serve; the selector in Setter switches prompt framing. Third
// purposes in where genuinely distinct (Sex
// aftercare debrief, Dance teaching); Fores sermon prep collapses
// into propagating and is not a third purpose.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const SETTER = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
const CHIPS = readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8");

test("four skins carry purposes, defaults prompt-free", () => {
    for (const skin of ["questcapades", "sexcapades", "forescapades", "dancecapades"])
        assert.ok(SETTER.includes(skin + ": ["), skin);
    for (const label of ["Campaign guide", "Session zero",
        "Scene guide", "Negotiation", "Aftercare & debrief",
        "Explore & find common belief", "Propagate / Sunday school",
        "Social dance", "Performance", "Teaching a class"])
        assert.ok(SETTER.includes('label: "' + label + '"'), label);
    assert.equal((SETTER.match(/prompt: ""/g) || []).length, 4, "one prompt-free default per skin");
});

test("non-default purposes carry distinct prompt blocks", () => {
    for (const head of ["PURPOSE — SESSION ZERO",
        "PURPOSE — NEGOTIATION", "PURPOSE — AFTERCARE & DEBRIEF",
        "PURPOSE — PROPAGATE", "PURPOSE — PERFORMANCE", "PURPOSE — TEACHING"])
        assert.ok(SETTER.includes(head), head);
    assert.ok(!SETTER.includes("PURPOSE — SERMON"), "no Fores third purpose");
    assert.ok(!SETTER.includes("ONE-SHOT"), "Quest one-shot removed: campaign at shorter length");
});

test("purpose block reaches every Setter prompt path", () => {
    assert.ok(SETTER.includes('"AI ENCOUNTER PLAN — SCENE SETTER",\n                sxSetterPurposeBlock(),'), "moderation compose");
    assert.ok(SETTER.includes("sxSetterPurposeBlock() ? [sxSetterPurposeBlock()] : []"), "sex scene guide");
    assert.ok(SETTER.includes('copy = sxSetterPurposeBlock() + "\\n\\n" + copy'), "map-talk outline");
});

test("selector renders in Setter chips only, persists per skin", () => {
    assert.ok(CHIPS.includes('anchorId === "negotiationProfiles"'), "Setter anchor only");
    assert.ok(CHIPS.includes("data-purpose-pulldown"), "pulldown rendered");
    assert.ok(CHIPS.includes('"sx-setter-purpose-"'), "per-skin storage");
    assert.ok(CHIPS.includes("sxSetSetterPurpose"), "change applies through Setter");
});

test("Fores propagation names the unfair split and the child's portal", () => {
    assert.ok(SETTER.includes("unfair split"), "Sunday-school split named");
    assert.ok(SETTER.includes("child is their own connection portal to the divine"), "child divine connection");
    assert.ok(SETTER.includes("never treats their assent as the goal"), "assent not the goal");
});
