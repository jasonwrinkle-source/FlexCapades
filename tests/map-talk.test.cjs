// Zero-profile talk — core state, adapter carve-outs, Steward
// prompt-data branch, and Sentinel outline parsing.
// (2026-12-07, owner order; reworked 2026-12-07: no separate Map Talk
// mode — the four standard scene views key on "no profiles in play AND
// a selection for the current skin".) Node, vm-based like the other
// suites:
// the live functions are extracted from the source files and run in a
// vm context with stubbed dependencies.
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
// Polis-like stance samples (pole-keyed ratings) and Sex-like activity
// samples (give/receive ratings), shaped like the skin JSONs' samples.
const SAMPLES = {
    "pol-democrat": {
        kind: "archetype", name: "Democratic Party platform", count: 111,
        payload: {
            ratings: {
                xpo0001: { advocacy: { support: 80, oppose: -70, intensity: 80 }, receptivity: { support: 60, oppose: 20, intensity: 60 } },
                xpo0002: { advocacy: { support: 45, intensity: 45 }, receptivity: { support: 30, intensity: 30 } }
            }
        }
    },
    "pol-republican": {
        kind: "archetype", name: "Republican Party platform", count: 98,
        payload: {
            ratings: {
                xpo0001: { advocacy: { support: -60, oppose: 75, intensity: 75 }, receptivity: { support: 10, oppose: 55, intensity: 55 } },
                xpo0002: { advocacy: { support: -40, intensity: -40 }, receptivity: { support: 5, intensity: 5 } }
            }
        }
    },
    "sadist": {
        kind: "archetype", name: "Sadist", count: 49,
        payload: { ratings: { t0001: { give: 90, receive: -20 }, t0002: 70 } }
    },
    "masochist": {
        kind: "sample", name: "Masochist", count: 41,
        payload: { ratings: { t0001: { give: -10, receive: 85 }, t0002: 60 } }
    },
    "no-ratings": {
        kind: "archetype", name: "Empty Archetype", count: 0,
        payload: {}
    }
};
const TOPIC_IDS = ["xpo0001", "xpo0002", "t0001", "t0002"];
const NODE_REGISTRY = {
    xpo0001: { label: "Climate Change", branch: "Environment" },
    xpo0002: { label: "Electoral Systems", branch: "Government" },
    t0001: { label: "Impact Play", branch: "Sensation" },
    t0002: { label: "Bondage", branch: "Sensation" }
};

// ---------------------------------------------------------------- core (05b3)
const coreCtx = {
    window: {
        SX: {
            SX_SKINS: {
                poliscapades: { id: "poliscapades", name: "Polis", type: "stance" },
                sexcapades: { id: "sexcapades", name: "Sex", type: "activity" }
            },
            SX_ACTIVE_SKIN: "poliscapades",
            sxErrLog: () => {}
        },
        SEXCAPADES_SAMPLE_PROFILES: SAMPLES
    },
    sxAllTopicIds: () => TOPIC_IDS.slice(),
    sxNodeRegistry: NODE_REGISTRY
};
vm.createContext(coreCtx);
vm.runInContext(readFileSync("app/js/modules/05b3-map-talk.js", "utf8"), coreCtx);
const SX = coreCtx.window.SX;

// 1. Skin: Polis is a stance skin; Sex is an activity skin.
assert.equal(SX.sxMapTalkSkin().id, "poliscapades");
assert.equal(SX.sxMapTalkSkin().name, "Polis");
assert.equal(SX.sxMapTalkSkin().type, "stance");
coreCtx.window.SX.SX_ACTIVE_SKIN = "sexcapades";
assert.equal(SX.sxMapTalkSkin().type, "activity");
assert.equal(SX.sxMapTalkSkin().name, "Sex");
coreCtx.window.SX.SX_ACTIVE_SKIN = "poliscapades";

// 2. Topics: map order, label + branch, no imported topics.
const topics = SX.sxMapTalkTopics();
assert.deepEqual(h(topics.map(t => t.id)), TOPIC_IDS);
assert.equal(topics[0].label, "Climate Change");
assert.equal(topics[0].branch, "Environment");

// 3. Archetypes: both kinds, sorted by name, ratings required.
const arch = SX.sxMapTalkArchetypes();
assert.deepEqual(h(arch.map(a => a.id)), ["pol-democrat", "masochist", "pol-republican", "sadist"],
    "sorted by recorded name: Democratic Party platform, Masochist, Republican Party platform, Sadist");
assert.ok(!arch.some(a => a.id === "no-ratings"), "a sample without ratings is not a voice");

// 4. Start: validates, records the context, populates the registry.
assert.equal(SX.sxMapTalkStart({ topicIds: [], archetypeIds: ["pol-democrat"] }), null, "no topics -> null");
assert.equal(SX.sxMapTalkStart({ topicIds: ["xpo0001"], archetypeIds: [] }), null, "no voices -> null");
assert.equal(SX.sxMapTalkStart({ topicIds: ["xpo0001"], archetypeIds: ["no-ratings"] }), null, "no voice with ratings -> null");
const started = SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross", kind: "discussion" });
assert.ok(started, "a valid selection starts");
assert.equal(started.skinId, "poliscapades");
assert.equal(started.operation, "cross");
assert.equal(started.kind, "discussion");
assert.deepEqual(h(started.archetypeIds), ["pol-democrat", "pol-republican"]);
assert.ok(SX.sxMapTalkReference && SX.sxMapTalkReference.ratings["pol-democrat"], "registry populated from the samples");
assert.equal(SX.sxMapTalkReference.ratings["pol-democrat"]["xpo0001"].advocacy.intensity, 80, "registry carries the recorded ratings");
assert.equal(SX.sxMapTalkReference.names["pol-republican"], "Republican Party platform");
assert.equal(SX.sxMapTalkHasContext(), true, "context exists after start");

// 4b. Default selection (direct entry, owner ruling 2026-12-09):
// the whole map — all topics, all archetype voices, Communion,
// discussion plan (play guide on activity skins). No picker.
const def = SX.sxMapTalkStartDefault();
assert.ok(def, "the default selection starts on a map with voices");
assert.deepEqual(h(def.topicIds), TOPIC_IDS, "all the skin's topics");
assert.deepEqual(h(def.archetypeIds), ["pol-democrat", "masochist", "pol-republican", "sadist"], "all the map's archetype voices");
assert.equal(def.operation, "cross");
assert.equal(def.kind, "discussion", "a stance skin gets the discussion plan");
// (Stub the profile selectors, as section 5 does — the bare
// context fails closed to "profiles present".)
coreCtx.sxScoringProfileIds = () => [];
coreCtx.sxListLiveSelections = () => [];
assert.equal(SX.sxZeroProfileActive(), true, "the default selection puts the talk in effect");
coreCtx.window.SX.SX_ACTIVE_SKIN = "sexcapades";
const defSex = SX.sxMapTalkStartDefault();
assert.ok(defSex, "the default selection starts on an activity skin");
assert.equal(defSex.kind, "play", "an activity skin gets the play guide");
assert.equal(defSex.skinId, "sexcapades");
coreCtx.window.SX.SX_ACTIVE_SKIN = "poliscapades";
SX.sxMapTalkStartDefault();
assert.equal(SX.sxMapTalkContext.skinId, "poliscapades", "a Polis default is restored for the sections below");
// (Drop the stubs again — section 5 checks the bare context first.)
delete coreCtx.sxScoringProfileIds;
delete coreCtx.sxListLiveSelections;

// 5. Zero-profile detection (reworked 2026-12-07): no active-view
// machinery remains — the views key on "no profiles in play AND a
// selection for the current skin". The removed functions are gone.
assert.equal(typeof SX.sxMapTalkIsActive, "undefined", "no mode flag");
assert.equal(typeof SX.sxMapTalkSetActiveView, "undefined", "no active-view setter");
assert.equal(typeof SX.sxMapTalkGetActiveView, "undefined", "no active-view getter");
assert.equal(typeof SX.sxMapTalkClearActiveView, "undefined", "no active-view clearer");
assert.equal(SX.sxMapTalkActiveView, undefined, "no active-view state");
assert.equal(SX.sxMapTalkContext.lastView, undefined, "no last-view resume target");
// Fail-closed in a bare context: with no profile selectors
// available, this reads as "profiles present".
assert.equal(SX.sxZeroProfileSelected(), false, "bare context fails closed");
assert.equal(SX.sxZeroProfileActive(), false, "bare context -> no zero-profile talk");
// With stubbed selectors: empty scoring set + empty multi-select.
coreCtx.sxScoringProfileIds = () => [];
coreCtx.sxListLiveSelections = () => [];
assert.equal(SX.sxZeroProfileSelected(), true, "empty scoring set + empty multi-select");
assert.equal(SX.sxZeroProfileActive(), true, "selection in effect for the current skin");
coreCtx.sxScoringProfileIds = () => ["profile-1"];
assert.equal(SX.sxZeroProfileSelected(), false, "a profile in play -> personal");
assert.equal(SX.sxZeroProfileActive(), false, "a profile in play -> no zero-profile talk");
coreCtx.sxScoringProfileIds = () => [];
coreCtx.sxListLiveSelections = () => ["profile-1"];
assert.equal(SX.sxZeroProfileSelected(), false, "a live multi-select counts as profiles in play");
coreCtx.sxListLiveSelections = () => [];
// A selection for another skin is stale and does not count.
SX.sxMapTalkStart({ topicIds: ["xpo0001"], archetypeIds: ["pol-democrat"], operation: "cross", kind: "discussion", skinId: "sexcapades", skinName: "Sex" });
assert.equal(SX.sxZeroProfileActive(), false, "selection for another skin does not count");
SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross", kind: "discussion" });
assert.equal(SX.sxZeroProfileActive(), true, "selection restored for the current skin");

// 6b. Re-confirming the same selection keeps the generated outline
// and illustration; changing the selection starts fresh.
const keep = SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross", kind: "discussion" });
keep.outline = "GENERATED OUTLINE";
keep.illustration = "GENERATED ILLUSTRATION";
const kept = SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross", kind: "discussion" });
assert.equal(kept.outline, "GENERATED OUTLINE", "re-confirming the same selection keeps the outline");
assert.equal(kept.illustration, "GENERATED ILLUSTRATION", "re-confirming the same selection keeps the illustration");
const changed = SX.sxMapTalkStart({ topicIds: ["xpo0001"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross", kind: "discussion" });
assert.equal(changed.outline, "", "a changed selection drops the stale outline");
assert.equal(changed.illustration, "", "a changed selection drops the stale illustration");

// 6. End: context and registry go (there is no view state to clear).
SX.sxMapTalkEnd();
assert.equal(SX.sxMapTalkContext, null);
assert.equal(SX.sxMapTalkReference, null);
assert.equal(SX.sxMapTalkActiveView, undefined);
assert.equal(SX.sxMapTalkHasContext(), false);
assert.equal(SX.sxZeroProfileActive(), false, "ending the selection ends the talk");

// ------------------------------------------------------- carve-outs (Gap 1)
// The registry is empty here, so every carve-out must be a no-op.
const decodeSrc = readFileSync("app/js/modules/02o2-stance-scales.js", "utf8");
const syncSrc = readFileSync("app/js/modules/05b1-sync-compute.js", "utf8");
const scribeSrc = readFileSync("app/js/modules/05b-scribe.js", "utf8");
const carveCtx = {
    window: { SX: { sxMapTalkReference: null, sxErrLog: () => {} } },
    // Personal profile registries (the carve-outs must not touch these).
    Et: "et", At: { xpo0001: 50 },
    vt: { adam: { xpo0001: 40, xpo0002: -10 }, eve: { xpo0001: -30, xpo0002: 20 } },
    wt: { adam: "Adam", eve: "Eve" },
    Qe: {}, Je: {}, et: {}, at: {}, rt: {}, ot: {},
    sxWidgetConfig: (e) => (e === "xpo0001" || e === "xpo0002")
        ? { keys: ["support", "oppose"], poleKeys: ["support", "oppose"], widget: "stance" }
        : null,
    sxFirstWordText: t => String(t || "").split(/\s+/)[0] || "",
    sxNormalizeGenders: () => [], sxNormalizeOrientations: () => [],
    sxHeatFor: () => 0, sxVeilFor: () => 50, vht: {},
    sxPairCompute: (a, b) => ({ pair: [a.id, b.id] })
};
vm.createContext(carveCtx);
[
    [decodeSrc, "sxPlacementIntensity"],
    [decodeSrc, "sxPlacementMirrors"],
    [decodeSrc, "sxDeriveTrilinearLine"],
    [decodeSrc, "sxDecodeTopicStance"],
    [syncSrc, "sxProfileById"],
    [syncSrc, "sxPairByIds"],
    [scribeSrc, "sxCastNameText"],
    [scribeSrc, "sxCastFullNameText"]
].forEach(([src, fn]) => vm.runInContext(extractFunction(src, fn), carveCtx));

// 7. No-registry no-op: personal ids behave exactly as before.
assert.equal(carveCtx.sxDecodeTopicStance("xpo0001", "adam").give, 40, "personal decode unchanged without the registry");
assert.equal(carveCtx.sxProfileById("adam").name, "Adam");
assert.deepEqual(h(carveCtx.sxPairByIds("adam", "eve", {})), { pair: ["adam", "eve"] }, "profile-profile pair present without the registry");
assert.equal(carveCtx.sxCastNameText("adam"), "Adam");
assert.equal(carveCtx.sxCastNameText("nobody"), "Participant");

// 8. Registry populated: archetype ids decode from the recorded ratings.
SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"] });
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
const demStance = carveCtx.sxDecodeTopicStance("xpo0001", "pol-democrat");
assert.equal(demStance.advocacy.support, 80, "archetype decode reads the registry (advocacy support 80)");
assert.equal(demStance.advocacy.oppose, -70, "archetype decode reads the registry (advocacy oppose -70)");
assert.equal(demStance.receptivity.support, 60, "archetype decode reads the registry (receptivity support 60)");
assert.equal(demStance.intensity, 80, "archetype decode reads the recorded intensity");
assert.equal(demStance.poles.support, 80, "the pole values are promoted from the advocacy side");
const repStance = carveCtx.sxDecodeTopicStance("xpo0001", "pol-republican");
assert.equal(repStance.advocacy.oppose, 75, "the other voice reads its own recorded ratings");
assert.equal(carveCtx.sxDecodeTopicStance("xpo0001", "adam").give, 40, "personal decode still reads vt with the registry live");
// Sex-shaped ratings (give/receive) decode the same way from the registry.
SX.sxMapTalkStart({ topicIds: ["t0001", "t0002"], archetypeIds: ["sadist", "masochist"] });
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
const sadistStance = carveCtx.sxDecodeTopicStance("t0001", "sadist");
assert.equal(sadistStance.give, 90, "a Sex-shaped registry rating decodes give");
assert.equal(sadistStance.receive, -20, "a Sex-shaped registry rating decodes receive");
const plainStance = carveCtx.sxDecodeTopicStance("t0002", "sadist");
assert.equal(plainStance.give, 70, "a plain-number registry rating decodes give=receive");
assert.equal(plainStance.receive, 70);
SX.sxMapTalkEnd();
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"] });
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
const demProfile = carveCtx.sxProfileById("pol-democrat");
assert.equal(demProfile.name, "Democratic Party platform");
assert.equal(demProfile.ratings["xpo0001"].advocacy.intensity, 80);
assert.deepEqual(h(demProfile.annotations), {}, "an archetype profile-like object carries no annotations");
assert.deepEqual(h(demProfile.genders), [], "an archetype profile-like object carries no identity");
assert.equal(carveCtx.sxProfileById("adam").name, "Adam", "personal profiles still read vt/wt");

// 9. Pairs: archetype-archetype present, mixed fails closed.
assert.deepEqual(h(carveCtx.sxPairByIds("pol-democrat", "pol-republican", {})), { pair: ["pol-democrat", "pol-republican"] }, "archetype-archetype pair present");
assert.equal(carveCtx.sxPairByIds("pol-democrat", "adam", {}), null, "mixed pair fails closed — a profile is never merged into a map talk's voices");
assert.equal(carveCtx.sxPairByIds("adam", "pol-republican", {}), null, "mixed pair fails closed either way round");
assert.equal(carveCtx.sxPairByIds("pol-democrat", "pol-democrat", {}), null, "a voice paired with itself is null");
assert.equal(carveCtx.sxPairByIds("pol-democrat", "nobody", {}), null, "an unknown id is null");

// 10. Names: full recorded name, no first-word truncation.
assert.equal(carveCtx.sxCastNameText("pol-democrat"), "Democratic Party platform");
assert.equal(carveCtx.sxCastFullNameText("pol-republican"), "Republican Party platform");
assert.equal(carveCtx.sxCastNameText("adam"), "Adam");

// 11. End clears the registry, so the carve-outs go back to no-op.
SX.sxMapTalkEnd();
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
assert.equal(carveCtx.sxDecodeTopicStance("xpo0001", "pol-democrat").giveKnown, false, "after end, an archetype id decodes nothing (vt has no such profile)");
assert.equal(carveCtx.sxPairByIds("pol-democrat", "pol-republican", {}), null, "after end, the archetype pair is gone");

// ------------------------------------------------- Steward prompt data (05d)
// The map-talk branch: cast = archetype voices, names = full recorded
// names, isModeration true, disclosure names the map talk, one human.
const setterSrc = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
const stewardCtx = {
    window: { SX: { sxErrLog: () => {} } },
    sxCastFullNameText: id => carveCtx.sxCastFullNameText(id),
    sxStewardCountSteps: () => 3,
    sxStewardReasonTopics: () => []
};
vm.createContext(stewardCtx);
vm.runInContext(extractFunction(setterSrc, "sxStewardCountSteps"), stewardCtx);
vm.runInContext(extractFunction(setterSrc, "sxSceneStewardPromptData"), stewardCtx);
vm.runInContext(extractFunction(setterSrc, "sxBuildSceneStewardPrompt"), stewardCtx);
// The prompt builder calls the data function; give it the same stubs
// the data function needs in the map-talk branch.
stewardCtx.sxSkinDownloadPrefix = () => "Polis";
stewardCtx.sxTopicResearchText = () => "";
SX.sxMapTalkStart({ topicIds: ["xpo0001", "xpo0002"], archetypeIds: ["pol-democrat", "pol-republican"], operation: "cross" });
carveCtx.window.SX.sxMapTalkReference = SX.sxMapTalkReference;
const mtCtx = SX.sxMapTalkContext;
const mtGuideText = [
    "CHECK-IN EVERY: 5 MIN",
    "[00:00-05:00] Opening — Frame the talk",
    "[05:00-15:00] Climate Change — Democratic vs Republican positions",
    "[15:00-25:00] Electoral Systems — where the voices diverge"
].join("\n");
const mtData = stewardCtx.sxSceneStewardPromptData({
    mapTalk: mtCtx,
    guideText: mtGuideText,
    illustration: "A narrator opens the talk about the map.",
    rev: 1
});
assert.deepEqual(h(mtData.castIds), ["pol-democrat", "pol-republican"]);
assert.deepEqual(h(mtData.names), ["Democratic Party platform", "Republican Party platform"]);
assert.equal(mtData.isModeration, true, "a map talk is always a discussion");
assert.equal(mtData.operation, "cross");
assert.equal(mtData.stepCount, 3);
assert.equal(mtData.safewords, "", "no safewords in a map talk");
assert.deepEqual(h(mtData.sharedNotes), [], "no shared notes in a map talk");
assert.deepEqual(h(mtData.humanNames), ["You"], "the one human is the user");
assert.ok(mtData.disclosure.startsWith("Talk about this map — no profile"), "disclosure names the talk about the map");
assert.equal(mtData.mapTalk, true);

// 12. The prompt: ABOUT THIS MAP section present, wait rule present, no
// reason-weights contract (there is no profile to attach weights to).
const mtPrompt = stewardCtx.sxBuildSceneStewardPrompt({
    mapTalk: mtCtx,
    guideText: mtGuideText,
    illustration: "A narrator opens the talk about the map.",
    rev: 1
});
assert.ok(mtPrompt.includes("ABOUT THIS MAP — NO PROFILE"), "prompt carries the ABOUT THIS MAP section");
assert.ok(mtPrompt.includes("Voices (2): Democratic Party platform, Republican Party platform"), "prompt names the voices, not participants");
assert.ok(mtPrompt.includes("WAIT FOR THE USER TO VOLUNTEER A POSITION"), "prompt carries the wait rule");
assert.ok(!mtPrompt.includes("REASON-WEIGHTS OUTPUT CONTRACT"), "no weights contract in a map talk");
assert.ok(mtPrompt.includes("A narrator opens the talk about the map."), "the illustration is the baseline");
SX.sxMapTalkEnd();

// ------------------------------------------------ Sentinel outline parse (03)
// Gap 5: the outline is guide text — the parser reads it exactly as it
// reads a personal guide (timed steps + CHECK-IN EVERY).
const guideSrc = readFileSync("app/js/scene-sentinel/03-guide.js", "utf8");
const sentinelCtx = { window: { SX: { sxErrLog: () => {} } }, SexcapadesRuntime: { DOM: { byId: () => null } } };
vm.createContext(sentinelCtx);
vm.runInContext(extractFunction(guideSrc, "guideParseClock"), sentinelCtx);
vm.runInContext(extractFunction(guideSrc, "guideFmtClock"), sentinelCtx);
vm.runInContext(extractFunction(guideSrc, "parsePlayGuide"), sentinelCtx);
const outline = [
    "CHECK-IN EVERY: 5 MIN",
    "[00:00-05:00] Opening — Frame the talk: the map's recorded voices",
    "[05:00-15:00] Climate Change — Democratic vs Republican positions",
    "[15:00-25:00] Electoral Systems — where the voices diverge",
    "[25:00-30:00] Closing — meeting points, gaps, open question"
].join("\n");
const parsed = sentinelCtx.parsePlayGuide(outline);
assert.equal(parsed.steps.length, 4, "the outline parses into timed steps");
assert.equal(parsed.pulseMin, 5, "the outline's CHECK-IN EVERY interval is read");
assert.equal(parsed.steps[0].activity, "Opening");
assert.equal(parsed.steps[1].activity, "Climate Change");
assert.equal(parsed.steps[3].end, 1800, "the last step ends at 30:00");

console.log("map-talk: all assertions passed");
