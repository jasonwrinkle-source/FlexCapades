// Setter purpose selector (2026-12-18, Jason's ruling): Quest,
// Sex, Fores and Dance each carry a second purpose the same topics
// serve; the selector in Setter switches prompt framing. Third
// purposes in where genuinely distinct (Sex
// aftercare debrief, Dance teaching); Fores sermon prep collapses
// into propagating and is not a third purpose.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const SETTER = (readFileSync("app/js/modules/05da-setter-plan.js", "utf8") + readFileSync("app/js/modules/05db-operation-stance.js", "utf8") + readFileSync("app/js/modules/05dc-zero-profile-setter.js", "utf8") + readFileSync("app/js/modules/05dd-steward-prompt.js", "utf8"));
const CHIPS = (readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));

test("four skins carry purposes, defaults prompt-free", () => {
    for (const skin of ["questcapades", "sexcapades", "forescapades", "dancecapades"])
        assert.ok(SETTER.includes(skin + ": ["), skin);
    for (const label of ["Campaign guide", "Session zero",
        "Scene guide", "Negotiation", "Aftercare & debrief", "Private Reflection",
        "Explore & find common belief", "Propagate / Sunday school",
        "Social dance", "Performance", "Teaching a class"])
        assert.ok(SETTER.includes('label: "' + label + '"'), label);
    assert.equal((SETTER.match(/prompt: ""/g) || []).length, 8, "Off plus one prompt-free default per skin");
    assert.equal((SETTER.match(/id: "off"/g) || []).length, 4, "Off in every purpose pulldown");
});

test("non-default purposes carry distinct prompt blocks", () => {
    for (const head of ["PURPOSE — SESSION ZERO",
        "PURPOSE — NEGOTIATION", "PURPOSE — AFTERCARE & DEBRIEF",
        "PURPOSE — PRIVATE REFLECTION (PRIVATE INDABA)",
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

test("Sex Private Reflection is private and non-pathologizing", () => {
    for (const phrase of ["private, solo reflection", "not a scene, negotiation, group discussion or therapy",
        "Keep it private by default", "Reasons are self-chosen only", "never inferred from ratings",
        "Never diagnose, pathologize, hunt for a wound", "kink itself is not a disorder",
        "'It's just hot' is a complete answer"])
        assert.ok(SETTER.includes(phrase), phrase);
    assert.ok(CHIPS.includes('["private_reflection","Private Reflection"]'), "selector option");
    assert.ok(SETTER.includes("const solo = (t || []).slice(0, 1)"), "one profile only");
    assert.ok(SETTER.includes("delete panel.dataset.encounterPlan"), "no room agenda carry");
    assert.ok(SETTER.includes('panel.dataset.playGuide = ""'), "no playable/distributable guide");
    assert.ok(SETTER.includes("AI PRIVATE REFLECTION REQUEST"), "reflection request replaces scene request");
});
