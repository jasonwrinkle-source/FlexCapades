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
vm.runInContext(readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8"), coreCtx);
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
// the whole map — all topics, all archetype voices, Co-explore
// the map (2026-12-16: no operation inherited from archetypes),
// discussion plan (play guide on activity skins). No picker.
const def = SX.sxMapTalkStartDefault();
assert.ok(def, "the default selection starts on a map with voices");
assert.deepEqual(h(def.topicIds), TOPIC_IDS, "all the skin's topics");
assert.deepEqual(h(def.archetypeIds), ["pol-democrat", "masochist", "pol-republican", "sadist"], "all the map's archetype voices");
assert.equal(def.operation, "exploration");
assert.equal(def.mode, "co_explore");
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
    sampleProfileFlags: {},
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
    [scribeSrc, "sxIsArchetypeOrSampleVoice"],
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

// 11b. Personal talk, archetype added as a voice (2026-12-11 fix):
// with the registry cleared, an archetype voice is named by its FULL
// recorded name — first-word truncation would collapse it to "The".
// A user profile still gets its first name.
carveCtx.sampleProfileFlags["quest-forever-gm"] = true;
carveCtx.wt["quest-forever-gm"] = "The Forever GM";
assert.equal(carveCtx.sxCastNameText("quest-forever-gm"), "The Forever GM", "imported archetype voice keeps its full name in a personal talk (flag path)");
carveCtx.wt["quest-rules-lawyer"] = "The Rules Lawyer";
carveCtx.window.SEXCAPADES_SAMPLE_PROFILES = { "quest-rules-lawyer": { kind: "archetype", name: "The Rules Lawyer" } };
assert.equal(carveCtx.sxCastNameText("quest-rules-lawyer"), "The Rules Lawyer", "archetype voice keeps its full name in a personal talk (registry path)");
carveCtx.wt["jason-user"] = "Jason Mark Wrinkle";
assert.equal(carveCtx.sxCastNameText("jason-user"), "Jason", "a user profile still renders its first name only");
assert.equal(carveCtx.sxCastNameText("adam"), "Adam", "single-word user name unchanged");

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

// 13. Rating driver (owner ruling 2026-12-09): First Ladder order,
// settled questions, predicted-ratings parse (fail-closed), and the
// confirm write to the standard store.
const ladderStub = {
    phases: [
        { key: "first", ids: ["xpo0002", "xpo0001"] },
        { key: "core", ids: ["t0001"] },
        { key: "deeper", ids: [] },
        { key: "full", ids: ["t0002"] }
    ],
    totalTopics: 4, catCount: 2, topicMap: new Map()
};
coreCtx.window.SX.SX_GUIDED_LADDER = () => ladderStub;
const rankMap = SX.sxMapTalkLadderRankMap();
assert.equal(rankMap.get("xpo0002"), 0, "First Ladder rank 0 is the first separator");
assert.equal(rankMap.get("xpo0001"), 1);
assert.equal(rankMap.get("t0001"), 2, "Core Balance follows the First Ladder");
assert.equal(rankMap.get("t0002"), 3, "Full Map is last");
assert.deepEqual(h(SX.sxMapTalkLadderRatingOrder(["t0002", "xpo0001", "xpo0002", "t0001"])),
    ["xpo0002", "xpo0001", "t0001", "t0002"], "pure First Ladder order for the ratings list");

// Settled: a firm recorded rating, or a note, on the topic. A missing
// rating is never settled; no "You" profile settles nothing. "You" is
// read by a stored id, never the active profile (activating a profile
// ends the zero-profile state).
const recordedRatings = {
    xpo0002: { advocacy: { support: 80, oppose: -70, intensity: 80 } },
    xpo0001: { advocacy: { support: 20, intensity: 20 } }
};
const recordedNotes = { t0001: "We tried this once; I want it slower next time." };
let capturedWrites = [];
const lsStore = new Map();
coreCtx.localStorage = {
    getItem: (k) => (lsStore.has(k) ? lsStore.get(k) : null),
    setItem: (k, v) => { lsStore.set(k, String(v)); },
    removeItem: (k) => { lsStore.delete(k); }
};
lsStore.set("sx_you_profile_id", "you-test");
coreCtx.SexcapadesRuntime = { Storage: { local: {
    get: (k) => coreCtx.localStorage.getItem(k),
    set: (k, v) => coreCtx.localStorage.setItem(k, v),
    remove: (k) => coreCtx.localStorage.removeItem(k)
} } };
coreCtx.window.FlexcapadesStore = {
    getProfile: (id) => (id === "you-test" ? { ratings: recordedRatings } : null),
    getActiveProfileId: () => "you-test",
    getRatings: (id) => (id === "you-test" ? recordedRatings : {}),
    getRating: (pid, tid) => (pid === "you-test" ? (recordedRatings[tid] || null) : null),
    getNotes: (id) => (id === "you-test" ? recordedNotes : {}),
    setRating: (pid, tid, valObj) => { capturedWrites.push({ pid, tid, valObj: h(valObj) }); },
    saveProfile: (id, data) => { capturedWrites.push({ saveProfile: id, data: h(data) }); },
    setActiveProfileId: (id) => { capturedWrites.push({ setActive: id }); }
};
// Privacy fix 2026-12-11: the person record is share- and
// Veil-filtered, so the fixture note is explicitly shared and the
// Veil predicate passes; a private/Veiled note would settle nothing.
coreCtx.tt = { "you-test": { t0001: [recordedNotes.t0001] } };
coreCtx.sxNoteShared = { "you-test": { t0001: true } };
const stateSrc = readFileSync("app/js/modules/02j-profile-state.js", "utf8");
["sxNoteStrings", "sxSharedNoteStrings"].forEach(fn => vm.runInContext(extractFunction(stateSrc, fn), coreCtx));
coreCtx.window.SX.sxSharedNoteStrings = coreCtx.sxSharedNoteStrings;
coreCtx.window.__sxTopicPassesVeil = () => true;
const settled = SX.sxMapTalkSettledTopicIds();
assert.equal(settled.has("xpo0002"), true, "a firm rating (|80|) settles the question");
assert.equal(settled.has("xpo0001"), false, "a mild rating (|20|) does not settle it");
assert.equal(settled.has("t0001"), true, "a note on the topic settles it");
assert.equal(settled.has("t0002"), false, "no rating and no note is not settled");
// Talk order: live questions first in ladder order, settled after.
assert.deepEqual(h(SX.sxMapTalkOrderItems([{ id: "xpo0002" }, { id: "xpo0001" }, { id: "t0001" }, { id: "t0002" }]).map(x => x.id)),
    ["xpo0001", "t0002", "xpo0002", "t0001"], "live first (ladder order), settled last (ladder order)");
// Known positions: the inference material, in ladder order.
const known = SX.sxMapTalkKnownPositionsBlock(["t0002", "xpo0001", "xpo0002", "t0001"]);
assert.ok(known.includes("WHAT THIS PERSON HAS ALREADY SAID"), "the block names itself as inference material");
assert.ok(known.indexOf("[xpo0002]") < known.indexOf("[t0001]"), "known positions run in ladder order, by topic-id reference");
assert.ok(!known.includes("Electoral Systems"), "known positions do not repeat topic names (appendix carries them)");
assert.ok(known.includes("support +80"), "the firm rating is carried");
assert.ok(known.includes("We tried this once"), "the note is carried");
assert.ok(!known.includes("Bondage"), "a topic with nothing recorded is not listed");
// No profile: nothing known, nothing settled. "You" is read by a
// stored id; with no id stored there is nothing to read.
lsStore.delete("sx_you_profile_id");
assert.equal(SX.sxMapTalkKnownPositionsBlock(["xpo0001"]), "", "no stored id carries no positions");
assert.equal(SX.sxMapTalkSettledTopicIds().size, 0, "no stored id settles nothing");
lsStore.set("sx_you_profile_id", "you-test");

// Predicted-ratings instruction: names the block, the format, the
// First Ladder order, and that suggestions are never silently recorded.
const instr = SX.sxPredictedRatingsInstruction(["t0002", "xpo0001", "xpo0002"]);
assert.ok(instr.includes("<<<PREDICTED_RATINGS_START>>>"), "the instruction names the block delimiters");
assert.ok(instr.includes("topic-id | pole@advocacy=value, pole@receptivity=value | reason"), "the instruction states the explicit symmetric line format");
assert.ok(!instr.includes("pole=value"), "the instruction carries no plain advocacy shorthand");
assert.ok(instr.includes("xtr1111 | line@advocacy=-60, line@receptivity=5"), "the instruction examples the line-topic form");
assert.ok(instr.includes("never a named spectrum pole"), "the instruction forbids named spectrum poles as line assignment keys");
assert.ok(instr.includes("Questions, First Ladder order (the talk opens here; the FULL MAP appendix carries every other topic the discussion may range over): xpo0002, xpo0001, t0002"), "the instruction lists the questions in ladder order");
assert.ok(instr.includes("including any topic from the FULL MAP appendix the discussion actually reached"), "predicted ratings may cover any discussed full-map topic");
assert.ok(!instr.includes("Do not add topics outside the list"), "no list-only restriction remains");
assert.ok(instr.includes("apply automatically on paste-back"), "explicit/inferred auto-apply under movement log"); assert.ok(instr.includes("Take the initiative") && instr.includes("Do not cut it short"), "AI directs, person closes");
assert.ok(instr.includes("Predict, do not reproduce"), "the instruction forecasts post-indaba positions, not copies of existing ratings");
assert.ok(instr.includes("Advocacy moves only on explicit endorsement"), "advocacy is endorsement-gated");
assert.ok(instr.includes("merely listened to") && instr.includes("future question"), "silence gets no prediction; future question, never manual homework");
assert.ok(!instr.includes("is pre-filled from that position"), "settled positions are a starting point, not a predetermined outcome");

// Parser: strict, fail-closed, mirroring the Steward weights rule.
const VALID = {
    xpo0001: { label: "Climate Change", poles: ["support", "oppose"] },
    xpo0002: { label: "Electoral Systems", poles: ["support", "oppose"] },
    t0001: { label: "Impact Play", poles: ["give", "receive"] }
};
const goodPaste = [
    "Here is the talk about the map. The voices part sharply on the question of how we choose.",
    "<<<PREDICTED_RATINGS_START>>>",
    "xpo0002 | support@advocacy=75, oppose@advocacy=-60 | You said the current system entrenches the loudest voices.",
    "xpo0001 | support@advocacy=80, oppose@advocacy=-70 | You talked about the subject as if the science is settled.",
    "<<<PREDICTED_RATINGS_END>>>",
    "That is the talk."
].join("\n");
const good = SX.sxParsePredictedRatings(goodPaste, VALID);
assert.equal(good.delimited, true);
assert.equal(good.invalid, false);
assert.equal(good.predictions.length, 2, "two lines parse");
assert.deepEqual(h(good.predictions[0].poles), { support: 75, oppose: -60 });
assert.equal(good.predictions[1].topicId, "xpo0001");
assert.ok(good.predictions[1].reason.includes("science is settled"), "the reason is carried");
assert.equal(SX.sxParsePredictedRatings("just a talk, no block", VALID).delimited, false, "no block is not an error");
const badTopic = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo9999 | support@advocacy=50 | No such topic.\n<<<PREDICTED_RATINGS_END>>>", VALID);
assert.equal(badTopic.invalid, true, "an unknown topic rejects the whole block");
assert.equal(badTopic.predictions.length, 0, "nothing survives a rejected block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=150 | Too big.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a value outside -100..100 rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | cheer@advocacy=50 | No such pole.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an unknown pole rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=50\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a line without a reason rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=50 | Fine.\n", VALID).invalid, true, "an unclosed block rejects");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an empty block rejects");
const dup = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=10 | First.\nxpo0001 | support@advocacy=90 | Second wins.\n<<<PREDICTED_RATINGS_END>>>", VALID);
assert.equal(dup.invalid, false);
assert.equal(dup.predictions.length, 1, "a duplicate topic keeps one line");
assert.equal(dup.predictions[0].poles.support, 90, "the last line wins, as in the Steward rule");

// Numeric receptivity channel (owner ruling 2026-12-12): receptivity
// is the flank a prediction can most legitimately write after
// listening. pole@receptivity=value rides beside pole@advocacy=value.
assert.deepEqual(h(good.predictions[0].receptivity), {}, "an advocacy-only line carries empty receptivity");
const recPaste = [
    "<<<PREDICTED_RATINGS_START>>>",
    "xpo0001 | support@advocacy=80, support@receptivity=65, oppose@receptivity=-10 | Endorsed support; openness to the other side grew.",
    "xpo0002 | support@receptivity=40 | No endorsement; receptivity alone forecast.",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n");
const recParsed = SX.sxParsePredictedRatings(recPaste, VALID);
assert.equal(recParsed.invalid, false, "receptivity values parse");
assert.deepEqual(h(recParsed.predictions[0].poles), { support: 80 });
assert.deepEqual(h(recParsed.predictions[0].receptivity), { support: 65, oppose: -10 }, "receptivity lands in its own flank map");
assert.deepEqual(h(recParsed.predictions[1].poles), {}, "a receptivity-only line carries no advocacy values");
assert.deepEqual(h(recParsed.predictions[1].receptivity), { support: 40 });
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@receptivity=150 | Too big.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a receptivity value outside -100..100 rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | cheer@receptivity=50 | No such pole.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an unknown receptivity pole rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@receptivity=50, support@receptivity=60 | Twice.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a duplicated receptivity pole rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nt0001 | give=50, give@receptivity=60 | Both flanks already.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "@receptivity on a give/receive pole rejects — plain values already carry both flanks");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@openness=50 | Wrong flank name.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an unknown @flank rejects the block");
// Explicit forms only (owner rulings 2026-12-12): advocacy is
// pole@advocacy=value, receptivity is pole@receptivity=value, and a
// bare pole=value on an advocacy/receptivity topic is malformed.
// Give/receive poles keep give=value / receive=value.
const advPaste = [
    "<<<PREDICTED_RATINGS_START>>>",
    "xpo0001 | support@advocacy=80, oppose@advocacy=-70, support@receptivity=65 | Explicit advocacy beside receptivity.",
    "xpo0002 | support@advocacy=40 | Explicit advocacy alone.",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n");
const advParsed = SX.sxParsePredictedRatings(advPaste, VALID);
assert.equal(advParsed.invalid, false, "@advocacy values parse");
assert.deepEqual(h(advParsed.predictions[0].poles), { support: 80, oppose: -70 }, "@advocacy lands in the advocacy map");
assert.deepEqual(h(advParsed.predictions[0].receptivity), { support: 65 }, "explicit advocacy and receptivity keep their flanks");
assert.deepEqual(h(advParsed.predictions[1].poles), { support: 40 }, "an @advocacy-only line carries advocacy values");
assert.deepEqual(h(advParsed.predictions[1].receptivity), {}, "an @advocacy-only line carries no receptivity values");
const bareAdvocacy = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support=80 | Bare advocacy.\n<<<PREDICTED_RATINGS_END>>>", VALID);
assert.equal(bareAdvocacy.invalid, true, "bare pole=value on an advocacy/receptivity topic rejects the block");
assert.equal(bareAdvocacy.predictions.length, 0, "nothing survives a bare-shorthand rejection");
assert.ok(bareAdvocacy.error.includes("pole@advocacy=value"), "the rejection names the explicit advocacy form");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=10, support=20 | Explicit beside bare.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a bare assignment anywhere rejects the whole block");
const giveReceive = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nt0001 | give=50, receive=-20 | Give and receive are the pole keys.\n<<<PREDICTED_RATINGS_END>>>", VALID);
assert.equal(giveReceive.invalid, false, "give=value / receive=value still parse");
assert.deepEqual(h(giveReceive.predictions[0].poles), { give: 50, receive: -20 }, "give/receive plain values land as the pole values");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=10, support@advocacy=20 | Twice.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "a duplicated @advocacy pole rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | support@advocacy=150 | Too big.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an @advocacy value outside -100..100 rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | cheer@advocacy=50 | No such pole.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "an unknown @advocacy pole rejects the block");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nt0001 | give@advocacy=50 | Both flanks already.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true, "@advocacy on a give/receive pole rejects — plain values already carry both flanks");

// Regression (Jason screenshot, 2026-12-12): compact voice lines
// taught line@advocacy / line@receptivity for trilinear topics, but
// valid-topic construction supplied only named spectrum poles, so a
// correctly instructed reply was rejected whole. Line is the sole
// assignment key on a line topic; named spectrum poles reject there,
// and line rejects on a named-pole topic.
const QUEST_VALID = {
    xqu0001: { label: "Your seat", widget: "triangle", poles: ["game-master", "player", "rotating"] },
    xqu0076: { label: "Character Mortality", widget: "trilinear-line", poles: ["line"] },
    xqu0028: { label: "Dice honesty", widget: "trilinear-line", poles: ["line"] }
};
const jasonPaste = [
    "<<<PREDICTED_RATINGS_START>>>",
    "xqu0001 | player@advocacy=100, player@receptivity=57 | You described the player seat as wanting effective participation, which fits your existing lean; no new endorsement, so no change forecast",
    "xqu0076 | line@advocacy=-60, line@receptivity=5 | You said plot armour is about not stranding other players' threads, not shielding your own character, and you accepted a costly revival as a middle path; prediction of slightly greater openness to telegraphed or fair lethality",
    "xqu0028 | line@advocacy=29, line@receptivity=-40 | You said the dice and the story pull against each other and settled on handling it afterwards with a costly revive rather than fudging; prediction that the settled handling holds",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n");
const jasonParsed = SX.sxParsePredictedRatings(jasonPaste, QUEST_VALID);
assert.equal(jasonParsed.invalid, false, "Jason's three lines parse: " + (jasonParsed.error || ""));
assert.deepEqual(h(jasonParsed.predictions.map(x => [x.topicId, x.poles, x.receptivity])), [
    ["xqu0001", { player: 100 }, { player: 57 }],
    ["xqu0076", { line: -60 }, { line: 5 }],
    ["xqu0028", { line: 29 }, { line: -40 }]
], "named-pole and line assignments keep their flanks");
const jasonPending = SX.sxMapTalkPendingSet("you-test", ["xqu0001", "xqu0076", "xqu0028"], jasonParsed, { delimited: false });
assert.deepEqual(h(Object.keys(jasonPending.ratings)), ["xqu0001", "xqu0076", "xqu0028"], "Jason's lines land pending on deck");
assert.deepEqual(h(jasonPending.ratings.xqu0076), {
    poles: { line: -60 }, receptivity: { line: 5 }, appetites: {}, label: "Character Mortality", basis: null,
    reason: "You said plot armour is about not stranding other players' threads, not shielding your own character, and you accepted a costly revival as a middle path; prediction of slightly greater openness to telegraphed or fair lethality"
}, "the pending trilinear prediction carries line advocacy and receptivity");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0076 | plot-armored-arcs@advocacy=60 | Named spectrum pole.\n<<<PREDICTED_RATINGS_END>>>", QUEST_VALID).invalid, true,
    "a named spectrum pole rejects on a line topic");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0001 | line@advocacy=60 | Line on named poles.\n<<<PREDICTED_RATINGS_END>>>", QUEST_VALID).invalid, true,
    "line rejects on a named-pole topic");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0076 | line=-60 | Bare line.\n<<<PREDICTED_RATINGS_END>>>", QUEST_VALID).invalid, true,
    "bare line=value is still shorthand and rejects");
// Appendix marks the shape where the LLM reads the named rows.
coreCtx.window.SX.SX_SKIN_TOPICS = [{
    id: "xqu0076", name: "Character Mortality", question: "How easily can a beloved character die?",
    branch: "Dice & death", type: "", widget: "trilinear-line",
    poles: [{ key: "plot-armored-arcs", label: "Plot-Armored Arcs" }, { key: "telegraphed-fair-lethality", label: "Telegraphed Fair Lethality" }, { key: "osr-meat-grinder-danger", label: "OSR Meat-Grinder Danger" }]
}];
coreCtx.window.SX.SX_TOPIC_RESEARCH = { xqu0076: { "plot-armored-arcs": { reasonList: [{ id: "R:xqu0076:plot-armored-arcs#LT3", text: "A reason." }] } } };
const lineAppendix = SX.sxFullMapAppendixText();
assert.ok(lineAppendix.includes("Character Mortality [xqu0076] (line topic"), "appendix marks trilinear topics as line topics");
assert.ok(lineAppendix.includes("line@advocacy=value and/or line@receptivity=value, never the named spectrum poles below"), "appendix states the line assignment grammar");
delete coreCtx.window.SX.SX_SKIN_TOPICS;
delete coreCtx.window.SX.SX_TOPIC_RESEARCH;
SX.sxMapTalkPendingSet("you-test", [], { delimited: false }, { delimited: false });

// Confirm write: stance records advocacy with intensity (the signed
// largest-|value| pole); activity records the poles directly. Both go
// through the standard store, so the next prompt reads them.
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xpo0001", { support: 80, oppose: -70 }, "stance"), true);
assert.deepEqual(h(capturedWrites[0].valObj), { advocacy: { support: 80, oppose: -70, intensity: 80 }, support: 80, oppose: -70, intensity: 80 }, "stance: advocacy flank plus flat mirror, derived intensity");
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "t0001", { give: 90, receive: -20 }, "activity"), true);
assert.deepEqual(h(capturedWrites[0].valObj), { give: 90, receive: -20 }, "activity: poles recorded directly");
// Receptivity confirm write: flank object seeded from what is
// recorded, derived intensity; advocacy untouched when the
// prediction is receptivity-only, and vice versa.
recordedRatings.xpo0001 = { advocacy: { support: 20, oppose: -30, intensity: -30 }, support: 20, oppose: -30, intensity: -30, receptivity: { support: 10, intensity: 10 } };
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xpo0001", {}, "stance", { support: 65, oppose: -10 }), true);
assert.deepEqual(h(capturedWrites[0].valObj), { receptivity: { support: 65, oppose: -10, intensity: 65 } }, "receptivity-only confirm writes only the receptivity flank — advocacy untouched");
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xpo0001", { support: 80 }, "stance", {}), true);
assert.deepEqual(h(capturedWrites[0].valObj.advocacy), { support: 80, oppose: -30, intensity: 80 }, "advocacy write seeds from the recorded flank so unlisted poles do not drop");
assert.equal(capturedWrites[0].valObj.receptivity, undefined, "advocacy-only confirm leaves recorded receptivity untouched");
assert.deepEqual(h(SX.sxMapTalkRecordedReceptivity("you-test", "xpo0001")), { support: 10 }, "recorded receptivity reads back flat, intensity stripped");
// Trilinear confirm: line is the whole flank position on both
// flanks; intensity is preserved/seeded as the placard line commit
// does, and recorded comparison reads line alone.
recordedRatings.xqu0076 = {
    advocacy: { "plot-armored-arcs": 80, line: -20, intensity: 55 },
    "plot-armored-arcs": 80, line: -20, intensity: 55,
    receptivity: { "plot-armored-arcs": 30, line: -5, intensity: 30 }
};
assert.deepEqual(h(SX.sxMapTalkRecordedPoles("you-test", "xqu0076")), { line: -20 }, "recorded line advocacy compares as line alone");
assert.deepEqual(h(SX.sxMapTalkRecordedReceptivity("you-test", "xqu0076")), { line: -5 }, "recorded line receptivity compares as line alone");
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xqu0076", { line: -60 }, "questcapades", { line: 5 }), true);
assert.deepEqual(h(capturedWrites[0].valObj), {
    advocacy: { line: -60, intensity: 55 }, line: -60, intensity: 55,
    receptivity: { line: 5, intensity: 30 }
}, "confirm writes line advocacy/receptivity with placard intensity semantics");
recordedRatings.xqu0028 = {};
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xqu0028", { line: 29 }, "questcapades", { line: -40 }), true);
assert.deepEqual(h(capturedWrites[0].valObj), {
    advocacy: { line: 29, intensity: 40 }, line: 29, intensity: 40,
    receptivity: { line: -40, intensity: 40 }
}, "line intensity seeds at max(40, |line|) when none is recorded");
// Target: the stored "You" profile when there is one; a fresh "You"
// profile is created on first confirm when there is not, and it is
// NOT activated — activating it would end the zero-profile state.
assert.deepEqual(h(SX.sxRatingSuggestionsTarget()), { profileId: "you-test", isNew: false });
lsStore.delete("sx_you_profile_id");
assert.deepEqual(h(SX.sxRatingSuggestionsTarget()), { profileId: null, isNew: true });
capturedWrites = [];
const freshId = SX.sxEnsureRatingProfile();
assert.ok(freshId, "a fresh profile id is minted (2026-12-13: through the shared blank-profile creator)");
assert.equal(capturedWrites[0].saveProfile, freshId, "the fresh profile is saved");
assert.equal(capturedWrites[0].data.name, "You", "the fresh profile is named You");
assert.equal(lsStore.get("sx_you_profile_id"), freshId, "the created id is stored for the next round");
assert.ok(!capturedWrites.some((w) => w.setActive), "the fresh profile is not activated");
lsStore.set("sx_you_profile_id", "you-test");

// ---------------------------------------------------------------- section 14
// Predicted reasons (owner refinement 2026-12-09): the inference is
// NOT ratings-only — the AI returns a Steward-format predicted-
// reasons block alongside the ratings block, and the confirm list
// covers both. The combine rule applies to both: a prediction never
// overwrites what the person already entered; it is shown beside
// it, and only an explicit confirm of that specific change records
// it.
const RESEARCH_STUB = {
    xpo0001: {
        support: { reasonList: [
            { id: "R:xpo0001:climate-urgent#1", text: "The climate is warming fast and the window to act is closing." },
            { id: "R:xpo0001:climate-urgent#2", text: "Clean energy is now cheaper than fossil fuels." }
        ] },
        oppose: { reasonList: [
            { id: "R:xpo0001:climate-slow#1", text: "The models have overstated warming before." }
        ] }
    },
    xpo0002: {
        support: { reasonList: [
            { id: "R:xpo0002:electoral-fair#1", text: "Every vote should count the same." }
        ] }
    }
};
coreCtx.window.__SX_RESEARCH_FOR_TOPIC = (tid) => RESEARCH_STUB[tid] || null;
const reasonWeightStore = {};
coreCtx.window.__sxGetReasonWeights = (pid, tid) => {
    const m = (reasonWeightStore[pid] && reasonWeightStore[pid][tid]) || {};
    return JSON.parse(JSON.stringify(m));
};
coreCtx.window.__sxSetReasonWeight = (pid, tid, rid, weight, source) => {
    if (!pid || !tid || !rid) return false;
    reasonWeightStore[pid] || (reasonWeightStore[pid] = {});
    reasonWeightStore[pid][tid] || (reasonWeightStore[pid][tid] = {});
    reasonWeightStore[pid][tid][rid] = { weight, source };
    capturedWrites.push({ reasonWeight: { pid, tid, rid, weight, source } });
    return true;
};
coreCtx.window.__sxClearReasonWeight = (pid, tid, rid) => {
    if (reasonWeightStore[pid] && reasonWeightStore[pid][tid]) delete reasonWeightStore[pid][tid][rid];
    return true;
};

// Reason lookup: Steward shape, from the skin's reasonLists.
const rts = SX.sxMapTalkReasonTopics(["xpo0001", "xpo0002", "t0001"]);
assert.equal(rts.length, 2, "only topics with a reasonList are listed");
assert.equal(rts[0].topicId, "xpo0001");
assert.deepEqual(h(Object.keys(rts[0].poles)), ["support", "oppose"]);
const rlookup = SX.sxMapTalkReasonLookup(["xpo0001", "xpo0002"]);
assert.equal(rlookup["R:xpo0001:climate-urgent#1"].topicId, "xpo0001");
assert.equal(rlookup["R:xpo0002:electoral-fair#1"].text, "Every vote should count the same.");
assert.equal(rlookup["R:nope#1"], undefined, "unknown reason is not in the lookup");
// Reason-ids block: every reason, id + shortened text, grouped by topic.
const idsBlock = SX.sxMapTalkReasonIdsBlock(["xpo0001"]);
assert.ok(idsBlock.includes("REASON IDS YOU CAN CITE"), "the block names itself");
assert.ok(idsBlock.includes("R:xpo0001:climate-urgent#1"), "the ids are listed exactly");
assert.ok(idsBlock.includes("warming fast"), "the reason text is carried");
assert.equal(SX.sxMapTalkReasonIdsBlock(["t0001"]), "", "a topic without a reasonList contributes nothing");

// Reasons instruction: the Steward block, unchanged in format —
// same delimiters, same four-part line, the name always You — plus
// the look-back.
const rInstr = SX.sxPredictedReasonsInstruction(["xpo0001", "xpo0002"]);
assert.ok(rInstr.includes("<<<REASON_WEIGHTS_START>>>"), "the instruction names the block delimiters");
assert.ok(rInstr.includes("You | reason-id | weight | basis"), "the instruction states the line format");
assert.ok(rInstr.includes("You | R:xtr0000:pole-a#1 | 75 | stated"), "the instruction examples a complete reason line");
assert.ok(rInstr.includes("basis is the fourth and final field and must be exactly the one word stated or exactly the one word inferred"), "the instruction makes the basis marker unmistakable");
assert.ok(rInstr.includes("The name is always You"), "the name is fixed to You");
assert.ok(rInstr.includes("look back over everything the person said"), "the look-back is in the instruction");
assert.ok(rInstr.includes("R:xpo0001:climate-urgent#1"), "the reason ids ride with the instruction");
// The ratings instruction carries the look-back too.
assert.ok(SX.sxPredictedRatingsInstruction(["xpo0001"]).includes("look back over everything the person said"), "the ratings instruction carries the look-back");

// Reasons parser: strict, fail-closed, mirroring the Steward rule.
const RLOOKUP = SX.sxMapTalkReasonLookup(["xpo0001", "xpo0002"]);
const goodReasons = [
    "Here is the talk. The voices part sharply on the question of how we choose.",
    "<<<REASON_WEIGHTS_START>>>",
    "You | R:xpo0001:climate-urgent#1 | 75 | stated",
    "You | R:xpo0002:electoral-fair#1 | -40 | inferred",
    "<<<REASON_WEIGHTS_END>>>",
    "That is the talk."
].join("\n");
const goodR = SX.sxParsePredictedReasons(goodReasons, RLOOKUP);
assert.equal(goodR.delimited, true);
assert.equal(goodR.invalid, false);
assert.equal(goodR.weights.length, 2, "two lines parse");
assert.equal(goodR.weights[0].reasonId, "R:xpo0001:climate-urgent#1");
assert.equal(goodR.weights[0].topicId, "xpo0001");
assert.equal(goodR.weights[0].weight, 75);
assert.equal(goodR.weights[0].basis, "stated");
assert.equal(goodR.weights[1].weight, -40);
assert.equal(goodR.weights[1].basis, "inferred");
assert.equal(SX.sxParsePredictedReasons("just a talk, no block", RLOOKUP).delimited, false, "no block is not an error");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:nope#1 | 50 | stated\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "an unknown reason rejects the whole block");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:xpo0001:climate-urgent#1 | 150 | stated\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "a weight outside -100..100 rejects the block");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:xpo0001:climate-urgent#1 | 50 | guessed\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "a basis other than stated|inferred rejects the block");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nAdam | R:xpo0001:climate-urgent#1 | 50 | stated\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "a name other than You rejects the block");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:xpo0001:climate-urgent#1 | 50\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "a line without all four parts rejects the block");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:xpo0001:climate-urgent#1 | 50 | stated\n", RLOOKUP).invalid, true, "an unclosed block rejects");
assert.equal(SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\n<<<REASON_WEIGHTS_END>>>", RLOOKUP).invalid, true, "an empty block rejects");
const dupR = SX.sxParsePredictedReasons("<<<REASON_WEIGHTS_START>>>\nYou | R:xpo0001:climate-urgent#1 | 10 | stated\nYou | R:xpo0001:climate-urgent#1 | 90 | inferred\n<<<REASON_WEIGHTS_END>>>", RLOOKUP);
assert.equal(dupR.invalid, false);
assert.equal(dupR.weights.length, 1, "a duplicate reason keeps one line");
assert.equal(dupR.weights[0].weight, 90, "the last line wins, as in the Steward rule");

// Combine rule — ratings: a prediction is compared against what the
// person already has, never silently overwritten.
assert.deepEqual(h(SX.sxMapTalkRecordedPoles("you-test", "xpo0002")), { support: 80, oppose: -70 }, "recorded poles read flat, intensity stripped");
assert.equal(SX.sxMapTalkRecordedPoles("you-test", "t0002"), null, "no rating reads as nothing recorded");
assert.deepEqual(h(SX.sxMapTalkRatingChanges({ support: 80, oppose: -70 }, { support: 80, oppose: -70 })), { agree: true, changes: [] }, "identical values agree");
assert.deepEqual(h(SX.sxMapTalkRatingChanges({ support: 80, oppose: -70 }, { support: 60, oppose: -70 })), { agree: false, changes: [{ pole: "support", from: 80, to: 60 }] }, "a differing pole is named with from and to");
assert.deepEqual(h(SX.sxMapTalkRatingChanges(null, { support: 60 })), { agree: false, changes: [{ pole: "support", from: null, to: 60 }] }, "a new pole has no recorded value");
// Combine rule — reasons: new, keep, change.
assert.deepEqual(h(SX.sxMapTalkReasonChange(null, 75)), { kind: "new", from: null, to: 75 });
assert.deepEqual(h(SX.sxMapTalkReasonChange(75, 75)), { kind: "keep", from: 75, to: 75 });
assert.deepEqual(h(SX.sxMapTalkReasonChange(40, 75)), { kind: "change", from: 40, to: 75 });
assert.equal(SX.sxMapTalkRecordedReasonWeight("you-test", "xpo0001", "R:xpo0001:climate-urgent#1"), null, "no recorded weight reads as null");

// Reason weight write: through the Steward store, steward-tagged.
capturedWrites = [];
assert.equal(SX.sxWritePredictedReason("you-test", { topicId: "xpo0001", reasonId: "R:xpo0001:climate-urgent#1", weight: 75, basis: "stated" }), true);
assert.deepEqual(h(capturedWrites[0].reasonWeight), { pid: "you-test", tid: "xpo0001", rid: "R:xpo0001:climate-urgent#1", weight: 75, source: "steward-stated" }, "the write carries the Steward source tag");
assert.equal(SX.sxMapTalkRecordedReasonWeight("you-test", "xpo0001", "R:xpo0001:climate-urgent#1"), 75, "the weight reads back from the store");
// Known positions now carry confirmed reason weights, so the next
// round's prompt deepens on reasons too.
const knownR = SX.sxMapTalkKnownPositionsBlock(["xpo0001"]);
assert.ok(knownR.includes("reason weights:"), "the known-positions block lists reason weights");
assert.ok(knownR.includes("R:xpo0001:climate-urgent#1"), "the reason is carried by id reference, text lives in the appendix");
assert.ok(!knownR.includes("warming fast"), "reason text is not repeated in known positions");
assert.ok(knownR.includes("+75"), "the weight is carried");


// ---------------------------------------------------------------- section 15
// On Deck pending predictions (owner ruling 2026-12-09): a paste-back
// prediction is machine-sourced, awaiting hand confirm — the same kind
// of thing as a converter seed rating — so the On Deck queue carries
// it in two sections (inferred: pending predictions with their values;
// mentioned: talk scope with no rating and no prediction). The pending
// state is NOT the profile's ratings: nothing is recorded until the
// person confirms. The scope is the prompt's topic list.
const pendRatings = { delimited: true, invalid: false, predictions: [
    { topicId: "xpo0001", poles: { support: 80, oppose: -70 }, label: "Climate Change", reason: "You talked as if the science is settled." },
    { topicId: "xpo0002", poles: { support: 75, oppose: -60 }, label: "Electoral Systems", reason: "You said the system entrenches the loudest voices." }
] };
const pendReasons = { delimited: true, invalid: false, weights: [
    { reasonId: "R:xpo0001:climate-urgent#1", topicId: "xpo0001", weight: 75, basis: "stated", text: "warming fast", label: "Climate Change" }
] };
assert.equal(SX.sxMapTalkPending("you-test"), null, "no pending state before any paste-back");
assert.equal(SX.sxMapTalkPendingKey(), "you-test", "the pending key is the stored You id when there is one");
const pend = SX.sxMapTalkPendingSet("you-test", ["xpo0001", "xpo0002", "t0001"], pendRatings, pendReasons);
assert.deepEqual(h(pend.scope), ["xpo0001", "xpo0002", "t0001"], "the scope is the talk's topic list");
// Mentioned-but-unrated accuracy (owner report 2026-12-12): scope
// (the prompt's topic list, effectively the full map) never implies
// mentioned. Only the explicit MENTIONED block does.
assert.deepEqual(h(pend.mentioned), [], "no MENTIONED block means nothing was merely mentioned, whatever the scope");
const mentionedParsed = SX.sxParseMentionedTopics([
    "<<<MENTIONED_START>>>",
    "t0001",
    "xpo0002",
    "t0001",
    "xunknown9",
    "<<<MENTIONED_END>>>"
].join("\n"), { t0001: { label: "Topic One" }, xpo0002: { label: "Electoral Systems" } });
assert.deepEqual(h(mentionedParsed.mentioned.map(m => m.topicId)), ["t0001", "xpo0002"], "mentioned parses explicit topic ids, deduped");
assert.equal(mentionedParsed.rejections.length, 1, "an unknown mentioned id rejects that line only");
assert.deepEqual(h(SX.sxParseMentionedTopics("<<<MENTIONED_START>>>\n<<<MENTIONED_END>>>", {}).mentioned), [], "an empty MENTIONED block is valid and mentions nothing");
assert.equal(SX.sxParseMentionedTopics("no block here", {}).delimited, false, "no MENTIONED block is not delimited");
const pendMentioned = SX.sxMapTalkPendingSet("you-mentioned", ["xpo0001", "xpo0002", "t0001", "xpo9999"], pendRatings, { delimited: false }, { delimited: false }, mentionedParsed);
assert.deepEqual(h(pendMentioned.mentioned), ["t0001", "xpo0002"], "pending mentioned is the explicit list, not the scope");
const mentionedOnly = SX.sxMapTalkPendingSet("you-mentioned", ["xpo0001"], { delimited: false }, { delimited: false }, { delimited: false }, mentionedParsed);
assert.ok(mentionedOnly && mentionedOnly.mentioned.length === 2, "a mentioned-only paste-back still lands on deck");
assert.ok(SX.sxPredictedRatingsInstruction(["xpo0001"]).includes("<<<MENTIONED_START>>>"), "the prompt asks for the explicit MENTIONED block");
assert.deepEqual(h(pend.ratings["xpo0001"].poles), { support: 80, oppose: -70 }, "the pending rating carries the predicted poles");
assert.equal(pend.reasons["R:xpo0001:climate-urgent#1"].weight, 75, "the pending reason carries its weight");
assert.deepEqual(h(Object.keys(SX.sxMapTalkPending("you-test").ratings)), ["xpo0001", "xpo0002"], "both predicted topics are pending");
// Clearing one prediction leaves the other and the scope (the scope
// survives the predictions being resolved — a mentioned topic stays
// on deck until it is rated).
SX.sxMapTalkClearPendingRating("you-test", "xpo0001");
assert.equal(SX.sxMapTalkPending("you-test").ratings["xpo0001"], undefined, "clearing a pending rating drops that topic");
assert.ok(SX.sxMapTalkPending("you-test").ratings["xpo0002"], "the sibling prediction survives");
assert.deepEqual(h(SX.sxMapTalkPending("you-test").scope), ["xpo0001", "xpo0002", "t0001"], "the scope survives a clear");
SX.sxMapTalkClearPendingReason("you-test", "R:xpo0001:climate-urgent#1");
assert.equal(SX.sxMapTalkPending("you-test").reasons["R:xpo0001:climate-urgent#1"], undefined, "clearing a pending reason drops it");
// A paste with no valid block clears the entry.
assert.equal(SX.sxMapTalkPendingSet("you-test", ["xpo0001"], { delimited: false }, { delimited: false }), null, "no valid block clears the pending entry");
assert.equal(SX.sxMapTalkPending("you-test"), null, "the entry is gone");
// Predictions parked while "You" has no stored id move onto the
// profile the first confirm mints.
lsStore.delete("sx_you_profile_id");
assert.equal(SX.sxMapTalkPendingKey(), "__new__", "with no stored id the pending key is the placeholder");
SX.sxMapTalkPendingSet("__new__", ["xpo0001", "xpo0002"], pendRatings, { delimited: false });
capturedWrites = [];
const minted = SX.sxEnsureRatingProfile();
assert.ok(minted, "a fresh profile id is minted");
assert.equal(SX.sxMapTalkPending("__new__"), null, "the placeholder entry is gone after minting");
assert.ok(SX.sxMapTalkPending(minted), "the parked predictions moved onto the minted profile");
assert.deepEqual(h(SX.sxMapTalkPending(minted).ratings["xpo0002"].poles), { support: 75, oppose: -60 }, "the parked prediction survives the move");
lsStore.set("sx_you_profile_id", "you-test");

// Confirm write clears the flank sources (hand-confirmed): a topic
// imported with a seed rating must leave the On Deck seed/unreviewed
// queue once the person confirms a paste-back prediction for it.
const flankCalls = [];
coreCtx.sxSetFlankSource = (pid, tid, flank, src) => { flankCalls.push({ pid, tid, flank, src }); };
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xpo0001", { support: 80, oppose: -70 }, "stance"), true);
assert.deepEqual(h(flankCalls.map(c => c.flank).sort()), ["advocacy", "give", "receive", "receptivity"], "a stance confirm clears advocacy and the give/receive sources the queue reads");
assert.ok(flankCalls.every(c => c.src === "manual" && c.pid === "you-test" && c.tid === "xpo0001"), "every cleared source is manual for the written topic");
flankCalls.length = 0;
assert.equal(SX.sxWritePredictedRating("you-test", "t0001", { give: 90, receive: -20 }, "activity"), true);
assert.deepEqual(h(flankCalls.map(c => c.flank).sort()), ["advocacy", "give", "receive", "receptivity"], "an activity confirm clears the same flanks");

// ---------------------------------------------------------------- section 16
// Regression (Jason screenshot, 2026-12-12 19:21 CST): hand-confirmed
// widget lines for single topics were rejected whole —
// "Unknown pole for xqu0060: self" — and their appetites, written
// in the reason field, would have been lost. Single topics have
// one pole, receipt key this-appeals (labelled "this appeals"),
// never give/receive; self@ is unknown like any other pole;
// appetites ride in the grammar (appetite@advocacy /
// appetite@receptivity, appetite@give / appetite@receive) and
// reason-field appetites from older receipts still parse. One bad
// line rejects that line only, named; valid lines land on deck.
const QUEST_SINGLE_VALID = {
    xqu0060: { label: "Miniatures & terrain", widget: "monopole-slider", single: true, poles: ["self"] },
    xqu0069: { label: "Campaign journals & wikis", widget: "monopole-slider", single: true, poles: ["self"] },
    xqu0018: { label: "Horror", poles: ["give", "receive"] }
};
const jasonFixture = [
    "<<<PREDICTED_RATINGS_START>>>",
    "xqu0060 | this-appeals@advocacy=38, this-appeals@receptivity=77 | confirmed on widget by hand; appetites adv +42 rec +8",
    "xqu0069 | this-appeals@advocacy=70, this-appeals@receptivity=92 | confirmed on widget by hand; appetites adv +16 rec +8",
    "xqu0018 | give=75, receive=90 | confirmed on widget by hand; appetites adv -19 rec +9",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n");
const fixtureParsed = SX.sxParsePredictedRatings(jasonFixture, QUEST_SINGLE_VALID);
assert.equal(fixtureParsed.invalid, false, "Jason's three exact lines parse: " + (fixtureParsed.error || ""));
assert.deepEqual(h(fixtureParsed.rejections), [], "no line is rejected");
assert.deepEqual(h(fixtureParsed.predictions.map(x => [x.topicId, x.poles, x.receptivity, x.appetites])), [
    ["xqu0060", { self: 38 }, { self: 77 }, { advocacy: 42, receptivity: 8 }],
    ["xqu0069", { self: 70 }, { self: 92 }, { advocacy: 16, receptivity: 8 }],
    ["xqu0018", { give: 75, receive: 90 }, {}, { give: -19, receive: 9 }]
], "this-appeals flanks and appetites intact; give/receive appetites map adv->give, rec->receive");
const fixturePending = SX.sxMapTalkPendingSet("you-test", ["xqu0060", "xqu0069", "xqu0018"], fixtureParsed, { delimited: false });
assert.deepEqual(h(Object.keys(fixturePending.ratings)), ["xqu0060", "xqu0069", "xqu0018"], "all three land pending on deck");
assert.deepEqual(h(fixturePending.ratings.xqu0060.appetites), { advocacy: 42, receptivity: 8 }, "pending carries the appetites");
assert.deepEqual(h(fixturePending.ratings.xqu0018.appetites), { give: -19, receive: 9 }, "pending carries give/receive appetites");
// Confirm writes: appetite is the flank intensity, not derived.
recordedRatings.xqu0060 = {};
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xqu0060", { self: 38 }, "questcapades", { self: 77 }, { advocacy: 42, receptivity: 8 }), true);
assert.deepEqual(h(capturedWrites[0].valObj), {
    advocacy: { self: 38, intensity: 42 }, self: 38, intensity: 42,
    receptivity: { self: 77, intensity: 8 }
}, "single confirm stores self per flank with appetite intensities");
recordedRatings.xqu0018 = {};
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "xqu0018", { give: 75, receive: 90 }, "questcapades", {}, { give: -19, receive: 9 }), true);
assert.equal(capturedWrites[0].valObj.giveIntensity, -19, "adv appetite lands as give intensity");
assert.equal(capturedWrites[0].valObj.receiveIntensity, 9, "rec appetite lands as receive intensity");
assert.equal(capturedWrites[0].valObj.advocacy.intensity, -19, "advocacy flank intensity is the give appetite");
capturedWrites = [];
assert.equal(SX.sxWritePredictedRating("you-test", "t0001", { give: 75, receive: 90 }, "activity", {}, { give: -19, receive: 9 }), true);
assert.deepEqual(h(capturedWrites[0].valObj), { give: 75, receive: 90, giveIntensity: -19, receiveIntensity: 9 },
    "classic give/receive confirm stores poles plus per-direction intensities");
// Grammar appetites (canonical) parse the same as reason-field ones.
const grammarApp = SX.sxParsePredictedRatings([
    "<<<PREDICTED_RATINGS_START>>>",
    "xqu0060 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | confirmed on widget by hand",
    "xqu0018 | give=75, receive=90, appetite@give=-19, appetite@receive=9 | confirmed on widget by hand",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n"), QUEST_SINGLE_VALID);
assert.equal(grammarApp.invalid, false, "grammar appetites parse");
assert.deepEqual(h(grammarApp.predictions.map(x => x.appetites)), [{ advocacy: 42, receptivity: 8 }, { give: -19, receive: 9 }]);
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0060 | this-appeals@advocacy=38, appetite@advocacy=42 | confirmed on widget by hand; appetites adv +40 rec +8\n<<<PREDICTED_RATINGS_END>>>", QUEST_SINGLE_VALID).invalid, true,
    "grammar/reason appetite conflict rejects by name, nothing silently dropped");
// Give/receive is never a single topic's grammar; this-appeals is
// never a named-pole topic's; self is unknown everywhere.
const grOnSingle = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0060 | give=38, receive=77 | Wrong shape.\n<<<PREDICTED_RATINGS_END>>>", QUEST_SINGLE_VALID);
assert.equal(grOnSingle.invalid, true, "give/receive on a single topic rejects");
assert.ok(grOnSingle.error.includes("Unknown pole for xqu0060: give"), "the rejection names the wrong pole");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxpo0001 | this-appeals@advocacy=38 | Not single.\n<<<PREDICTED_RATINGS_END>>>", VALID).invalid, true,
    "this-appeals on a named-pole topic rejects");
assert.equal(SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxqu0060 | self@advocacy=38 | Old key.\n<<<PREDICTED_RATINGS_END>>>", QUEST_SINGLE_VALID).invalid, true,
    "self@ is unknown like any other pole — no legacy acceptance");
// A named sole pole: taught key parses, this-appeals maps onto its stored key.
const NAMED_MONO = { xae0001: { label: "Keto", widget: "monopole-slider", single: true, poles: ["keto"] } };
const namedMono = SX.sxParsePredictedRatings("<<<PREDICTED_RATINGS_START>>>\nxae0001 | keto@advocacy=55, this-appeals@receptivity=60 | Named sole pole.\n<<<PREDICTED_RATINGS_END>>>", NAMED_MONO);
assert.equal(namedMono.invalid, false, "named sole pole and this-appeals alias parse");
assert.deepEqual(h([namedMono.predictions[0].poles, namedMono.predictions[0].receptivity]), [{ keto: 55 }, { keto: 60 }],
    "this-appeals maps onto the named sole pole's stored key");
// Partial acceptance: one unknown pole rejects that line only.
const partial = SX.sxParsePredictedRatings([
    "<<<PREDICTED_RATINGS_START>>>",
    "xqu0060 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | confirmed on widget by hand",
    "xqu0069 | cheer@advocacy=70 | No such pole.",
    "xqu0018 | give=75, receive=90, appetite@give=-19, appetite@receive=9 | confirmed on widget by hand",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n"), QUEST_SINGLE_VALID);
assert.equal(partial.invalid, false, "one bad line does not void the receipt");
assert.deepEqual(h(partial.predictions.map(x => x.topicId)), ["xqu0060", "xqu0018"], "valid lines survive");
assert.equal(partial.rejections.length, 1, "one named rejection");
assert.ok(partial.rejections[0].error.includes("Unknown pole for xqu0069: cheer"), "the rejection names topic and pole");
const partialPending = SX.sxMapTalkPendingSet("you-test", ["xqu0060", "xqu0069", "xqu0018"], partial, { delimited: false });
assert.deepEqual(h(Object.keys(partialPending.ratings)), ["xqu0060", "xqu0018"], "valid lines land on deck despite the bad line");
SX.sxMapTalkPendingSet("you-test", [], { delimited: false }, { delimited: false });
// Prompt grammar teaches every shape, appetites in the grammar.
const grammarInstr = SX.sxPredictedRatingsInstruction(["xqu0060"]);
for (const form of ["this-appeals@advocacy=value", "this-appeals@receptivity=value", "appetite@advocacy=value", "appetite@receptivity=value",
    "appetite@give=value", "appetite@receive=value", "line@advocacy=value", "give=value", "this appeals",
    "never give/receive on a single topic", "never in the reason text"]) {
    assert.ok(grammarInstr.includes(form), "instruction teaches " + form);
}
const widgetInstr = SX.sxRatingWidgetInstructionText();
assert.ok(widgetInstr.includes("appetite@advocacy=value"), "widget instruction carries appetite grammar");
assert.ok(widgetInstr.includes("this-appeals@advocacy=value"), "widget instruction carries the this-appeals form");
assert.ok(!widgetInstr.includes("self@") && !grammarInstr.includes("self@"), "no self@ in taught text");
assert.ok(widgetInstr.includes("Momentum is yours to keep"), "widget instruction: momentum, no confirm pause");
assert.ok(widgetInstr.includes("apparent agreement"), "momentum waits for reasons underneath apparent agreement");
assert.ok(widgetInstr.includes("next topic and question ready"), "widget instruction: next question ready");
assert.ok(widgetInstr.includes("no dead air"), "widget instruction: no dead air");
// Appendix marks single topics with the this-appeals grammar and label.
coreCtx.window.SX.SX_SKIN_TOPICS = [{
    id: "xqu0060", name: "Miniatures & terrain", question: "The painted horde.",
    branch: "Table", type: "single", widget: "", poles: []
}, {
    id: "xqu0018", name: "Horror", question: "Dread at the table.",
    branch: "Table", type: "give_receive", widget: "", poles: [], giveLabel: "run it", receiveLabel: "play in it"
}];
coreCtx.window.SX.SX_TOPIC_RESEARCH = { xqu0060: { self: { reasonList: [{ id: "R:xqu0060:self#1", text: "A reason." }] } } };
const singleAppendix = SX.sxFullMapAppendixText();
assert.ok(singleAppendix.includes("Miniatures & terrain [xqu0060] (single topic"), "appendix marks single topics");
assert.ok(singleAppendix.includes("this-appeals@advocacy=value"), "appendix states the this-appeals grammar");
assert.ok(singleAppendix.includes("this appeals"), "appendix labels the pole this appeals");
assert.ok(singleAppendix.includes("never give/receive on a single topic"), "appendix forbids give/receive on singles");
delete coreCtx.window.SX.SX_SKIN_TOPICS;
delete coreCtx.window.SX.SX_TOPIC_RESEARCH;


console.log("map-talk: all assertions passed");
