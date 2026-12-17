require("./helpers/ensure-bundles.cjs"); // generated bundles: build once if absent
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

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

const ratingsSrc = readFileSync("app/js/modules/02o-ratings-scales.js", "utf8");
const compatSrc = readFileSync("app/js/modules/05-compatibility.js", "utf8");
const shareSrc = readFileSync("app/js/modules/05c-share-qr.js", "utf8");
const syncCardSrc = readFileSync("app/js/modules/06c0-sync-card.js", "utf8");
const sheetSrc = readFileSync("app/js/modules/06d-profile-sheet.js", "utf8");
const scribeSrc = readFileSync("app/js/modules/05b-scribe.js", "utf8");
const aboutSrc = readFileSync("app/js/modules/06d3-profile-about.js", "utf8");
const renderersSrc = readFileSync("app/js/modules/06a-export-renderers.js", "utf8");

// Extract the compact serializer body directly from 06c0-sync-card.js so we test the real code path.
const compactStart = syncCardSrc.indexOf('if ("compact" === e) return this.validate("compact", function(');
assert.ok(compactStart >= 0, "Could not locate compact serializer in 06c0-sync-card.js");
const compactFnStart = syncCardSrc.indexOf("function(", compactStart);
let ci = syncCardSrc.indexOf("{", compactFnStart), cDepth = 0;
for (; ci < syncCardSrc.length; ci++) {
    if (syncCardSrc[ci] === "{") cDepth++;
    else if (syncCardSrc[ci] === "}") { cDepth--; if (cDepth === 0) break; }
}
const compactFnSrc = "var compactSerialize = " + syncCardSrc.slice(compactFnStart, ci + 1) + ";";

let stanceMode = false;
const pid = "p1";
const h = [
    { name: "Branch One", topics: ["tVisible", "tCanaryHidden", "tNegSex", "tNegStance", "tAdvNeg", "tWeakNeg", "tLimit", "tMapHidden"] }
];
const catId = name => "cat-" + name.toLowerCase().replace(/\s+/g, "-");
const isCatId = id => String(id || "").startsWith("cat-");
const isSubId = id => String(id || "").startsWith("sub-");
const topicLabelById = {
    tVisible: "Visible Topic",
    tCanaryHidden: "CANARY_HIDDEN_TOPIC",
    tNegSex: "Negative Sex Topic",
    tNegStance: "Strong Left Stance",
    tAdvNeg: "Advocacy Left Stance",
    tWeakNeg: "Weak Left Stance",
    tLimit: "CANARY_LIMIT_TOPIC",
    tMapHidden: "Map Collapsed Visible Topic"
};
const sxNodeRegistry = Object.fromEntries(Object.entries(topicLabelById).map(([id, label]) => [id, { id, label, branch: "Branch One", parentId: "cat-branch-one" }]));
const cu = Object.keys(topicLabelById);
const hu = new Map(cu.map((id, idx) => [id, idx]));

const ctx = vm.createContext({
    window: { __SX_ACTIVE_SKIN: "sexcapades" },
    h,
    catId,
    isCatId,
    isSubId,
    Vw: {},
    TAXONOMY_VERSION: "test-1",
    topicLabelById,
    sxNodeRegistry,
    sxNodeById: id => sxNodeRegistry[id] || null,
    sxAllTopicIds: () => cu.slice(),
    sxResolveTopicId: id => id,
    sxNodeAncestorIds: id => sxNodeRegistry[id] ? [sxNodeRegistry[id].parentId] : [],
    sxClampVeilLevel: v => Math.max(-100, Math.min(100, Number(v) || 0)),
    sxIsStanceSkin: () => stanceMode,
    sxWidgetConfig: id => id.includes("Stance") || id.includes("Neg") ? { keys: ["left", "right"] } : { keys: ["give", "receive"] },
    sxHasKnownRating: (id, p) => Boolean(ctx.vt[p] && ctx.vt[p][id] != null),
    sxIsLimitOrUninterested: (id, p) => ctx.Qe[p]?.[id] === "limit" || ctx.Qe[p]?.[id] === "notinterested",
    sxListImportedChildIds: () => [],
    sxHasNoRatedCategory: () => false,
    sxDecodeTopicStance: (id, p) => {
        const r = ctx.vt[p]?.[id];
        if (!r) return { giveKnown: false, receiveKnown: false };
        return {
            give: Number(r.give || 0),
            receive: Number(r.receive || 0),
            giveKnown: Number.isFinite(Number(r.give)),
            receiveKnown: Number.isFinite(Number(r.receive)),
            line: Number.isFinite(Number(r.line)) ? Number(r.line) : null,
            lineKnown: Number.isFinite(Number(r.line))
        };
    },
    sxAverageKnownPoles: () => null,
    sxNormalizeGenders: () => [],
    sxNormalizeOrientations: () => [],
    sxNormalizeRoles: () => [],
    sxNormalizeSelfLabels: () => [],
    sxSelfLabels: {},
    sxNormalizeAgeText: () => "",
    sxNormalizeLocationText: () => "",
    sxClonePhotoRecords: () => [],
    sxProfileColor: () => "#ffffff",
    sxCollectImportAttention: (p, allowed) => ({
        nodes: ["tVisible", "tCanaryHidden"].filter(id => !allowed || allowed.has(id)),
        newest: ["tCanaryHidden"].filter(id => !allowed || allowed.has(id))
    }),
    sxNormalizeTimers: () => ({}),
    sxCountFilledContacts: () => 0,
    sxNormalizeContactRecord: () => ({}),
    sxNormalizePairOp: () => "cross",
    makeProfileUuid: () => "uuid-1",
    sxCastNameText: () => "Tester",
    sxScribeIsDiscussion: () => false,
    sxPoleAffinities: () => [],
    sxFantasyTriedFlags: (id, p) => ({ fantasyOnly: Boolean(ctx.Je[p]?.[id]), alreadyTried: Boolean(ctx.et[p]?.[id]) }),
    sxRatingProseText: () => "rated",
    sxMarkLabel: k => ({ label: k }),
    sxMarkerCaveatText: () => "",
    sxIsFantasyOnly: (id, p) => Boolean(ctx.Je[p]?.[id]),
    sxIsVanillaSkin: () => false,
    sxSanitizeSurveyValue: v => (v && typeof v === "object" ? v : Number.isFinite(Number(v)) ? Number(v) : null),
    migrateNodeKey: k => k,
    cu,
    hu,
    lu: "https://sex.capades.io",
    $n: false,
    vt: {
        [pid]: {
            tVisible: { give: 90, receive: 80 },
            tCanaryHidden: { give: 45, receive: 20 },
            tNegSex: { give: -85, receive: -20 },
            tNegStance: { line: -85 },
            tAdvNeg: { advocacy: { line: -82, intensity: 60 } },
            tWeakNeg: { line: -40 },
            tLimit: { give: -100, receive: -100 },
            tMapHidden: { give: 88, receive: 75 }
        }
    },
    Ze: { [pid]: { tVisible: { give: "import" }, tCanaryHidden: { give: "import" } } },
    Qe: { [pid]: { tLimit: "limit" } },
    Je: { [pid]: { tCanaryHidden: true, tVisible: false } },
    et: { [pid]: { tCanaryHidden: true, tVisible: true } },
    tt: { [pid]: { tVisible: ["PUBLIC_NOTE"], tCanaryHidden: ["CANARY_SECRET_NOTE"] } },
    sxNoteShared: { [pid]: { tVisible: true, tCanaryHidden: true } },
    at: { [pid]: {} },
    ft: {},
    gt: {},
    wt: { [pid]: "Tester" },
    rt: { [pid]: [] },
    pz: { [pid]: "" },
    ot: { [pid]: [] },
    st: { [pid]: [] },
    lt: { [pid]: "" },
    ct: { [pid]: "" },
    dt: { [pid]: [] },
    ut: { [pid]: {} },
    nt: { [pid]: "" },
    it: { [pid]: "" },
    mt: { [pid]: {} },
    vpt: { [pid]: 70 },
    vht: { [pid]: true },
    profileUuids: { [pid]: "uuid-1" },
    sampleProfileFlags: {},
    profileSkins: { [pid]: "sexcapades" },
    droppedKeyRecords: { [pid]: ["CANARY_DROPPED_KEY"] }
});

const stateSrc = readFileSync("app/js/modules/02j-profile-state.js", "utf8");
// Version-mix fail-safe (2026-12-12): 06c0 resolves the note
// helpers through window.SX via the pack-local guard in 06c1.
const ingestSrc = readFileSync("app/js/modules/06c1-profile-ingest.js", "utf8");
vm.runInContext([
    extractFunction(ingestSrc, "sxNoteStringsFailSafe"),
    extractFunction(ingestSrc, "sxWarnMixedAppFiles"),
    extractFunction(stateSrc, "sxNoteStrings"),
    extractFunction(stateSrc, "sxSharedNoteStrings"),
    extractFunction(stateSrc, "sxPrivateNoteStrings"),
    extractFunction(stateSrc, "sxNoteSharedState"),
    extractFunction(stateSrc, "sxIsNoteShared"),
    extractFunction(ratingsSrc, "sxMaxBranchTopicScore"),
    extractFunction(ratingsSrc, "sxClampVeilThreshold"),
    extractFunction(ratingsSrc, "sxScoreTopicForVeil"),
    extractFunction(ratingsSrc, "sxIsStructuralNodeId"),
    extractFunction(ratingsSrc, "sxTopicPassesVeil"),
    extractFunction(ratingsSrc, "sxIsBranchVeilShown"),
    extractFunction(ratingsSrc, "sxIsVeilEnabled"),
    extractFunction(ratingsSrc, "sxVeilFilterAllowedIds"),
    extractFunction(ratingsSrc, "sxComputeVeilDisclosureSummary"),
    extractFunction(compatSrc, "sxRatedNodeSet"),
    extractFunction(shareSrc, "sxShareEnvelope"),
    extractFunction(shareSrc, "sxSerializeProfileOut"),
    extractFunction(shareSrc, "sxShareProfileSubset"),
    extractFunction(sheetSrc, "sxCollectExportTopicIds"),
    extractFunction(sheetSrc, "sxBuildProfileRecord"),
    extractFunction(syncCardSrc, "serializeSyncCard"),
    compactFnSrc,
    extractFunction(scribeSrc, "sxSingleProfileData"),
    extractFunction(aboutSrc, "sxBuildAnonymousSurveyPayload")
].join("\n\n"), ctx);
ctx.window.SX = {
    sxNoteStrings: ctx.sxNoteStrings,
    sxSharedNoteStrings: ctx.sxSharedNoteStrings,
    sxPrivateNoteStrings: ctx.sxPrivateNoteStrings
};

// 1. Sexcapades signed Veil scoring & sxRatedNodeSet
const ratedSet = ctx.sxRatedNodeSet(pid);
assert.equal(ratedSet.has("tVisible"), true, "tVisible (90) must pass Sexcapades Veil 70");
assert.equal(ratedSet.has("tCanaryHidden"), false, "tCanaryHidden (45) must be stripped by Veil 70");
assert.equal(ratedSet.has("tNegSex"), false, "tNegSex (-85/-20) must be stripped on Sexcapades Veil 70");
assert.equal(ratedSet.has("tLimit"), false, "tLimit must be stripped by Veil 70");

// 2. Centralized Veil egress strip across .CapadesIO / subset / sync-card / envelope / compact
const fullSet = new Set(["cat-branch-one", ...cu]);
const sharedOut = ctx.sxSerializeProfileOut(pid, fullSet, "Shared", false);
const sharedBytes = JSON.stringify(sharedOut);
assert.match(sharedBytes, /tVisible/);
assert.match(sharedBytes, /PUBLIC_NOTE/);
assert.doesNotMatch(sharedBytes, /tCanaryHidden|CANARY_SECRET_NOTE|CANARY_HIDDEN_TOPIC|CANARY_DROPPED_KEY|tNegSex|tLimit/);

const subsetBlind = ctx.sxShareProfileSubset(pid, fullSet, false, "", true);
assert.equal(subsetBlind.blind, true, "Existing Blind flag must be preserved intact");
assert.doesNotMatch(JSON.stringify(subsetBlind), /tCanaryHidden|CANARY_SECRET_NOTE|tNegSex|tLimit/);

const syncCardPayload = ctx.serializeSyncCard(pid, fullSet, "Shared", true, true);
assert.equal(syncCardPayload.photos.length, 0, "Sync card never carries photos");
assert.equal(syncCardPayload.blind, true);
assert.doesNotMatch(JSON.stringify(syncCardPayload), /tCanaryHidden|CANARY_SECRET_NOTE|tNegSex|tLimit/);

const bundleEnvelope = ctx.sxShareEnvelope("profile", [ctx.sxBuildProfileRecord(pid)]);
assert.doesNotMatch(JSON.stringify(bundleEnvelope), /tCanaryHidden|CANARY_SECRET_NOTE|tNegSex|tLimit/);

const compactOut = ctx.compactSerialize(pid, fullSet, true, false, false);
const compactBytes = JSON.stringify(compactOut);
const idxVisible = hu.get("tVisible");
const idxHidden = hu.get("tCanaryHidden");
const idxNegSex = hu.get("tNegSex");
const idxLimit = hu.get("tLimit");
assert.ok(compactOut.r.some(row => row[0] === idxVisible), "Compact QR must keep tVisible");
assert.equal(compactOut.r.some(row => row[0] === idxHidden || row[0] === idxNegSex || row[0] === idxLimit), false, "Compact QR must strip Veiled ratings");
assert.doesNotMatch(compactBytes, /CANARY_SECRET_NOTE/, "Compact QR must strip Veiled notes");
assert.equal((compactOut.h || []).includes(idxHidden), false, "Compact QR must strip Veiled fantasyOnly");
assert.equal((compactOut.i || []).includes(idxHidden), false, "Compact QR must strip Veiled alreadyTried");

// 3. Local full save (includePrivate = true) MUST preserve Veiled data & private notes
ctx.sxActualAttach = (payload) => payload; // actual-specific adapter tested separately
const localFull = ctx.sxBuildProfileRecord(pid, true);
assert.ok(localFull.ratings.tCanaryHidden, "Local save must retain Veiled ratings");
assert.ok(localFull.ratings.tNegSex, "Local save must retain negative ratings");
assert.equal(localFull.annotations.tLimit, "limit", "Local save must retain limits");
assert.deepEqual(Array.from(localFull.notes.tCanaryHidden), ["CANARY_SECRET_NOTE"], "Local save must retain private/Veiled notes");
assert.deepEqual(Array.from(localFull.droppedKeys), ["CANARY_DROPPED_KEY"], "Local save must retain droppedKeys");

// 4. Stance-skin Veil uses absolute rating magnitude
stanceMode = true;
assert.equal(ctx.sxTopicPassesVeil("tNegStance", pid), true, "Stance skin: -85 must pass Veil 70 via absolute magnitude");
assert.equal(ctx.sxTopicPassesVeil("tAdvNeg", pid), true, "Stance skin: nested advocacy line -82 must pass Veil 70 via absolute magnitude");
assert.equal(ctx.sxTopicPassesVeil("tWeakNeg", pid), false, "Stance skin: -40 must be concealed by Veil 70");
assert.equal(ctx.sxTopicPassesVeil("tLimit", pid), false, "Stance skin: hard limit must still be concealed");
const stanceOut = ctx.sxSerializeProfileOut(pid, fullSet, "StanceShared", false);
assert.ok(stanceOut.ratings.tNegStance, "Stance share must keep strong negative-side conviction (-85)");
assert.ok(stanceOut.ratings.tAdvNeg, "Stance share must keep strong nested advocacy conviction (-82)");
assert.equal(stanceOut.ratings.tWeakNeg, undefined, "Stance share must strip weak negative-side rating (-40)");
stanceMode = false;

// 5. Single-profile Scribe Veil filtering
const scribeData = ctx.sxSingleProfileData(pid);
const scribeIds = scribeData.established.concat(scribeData.curious).map(x => x.id);
assert.equal(scribeIds.includes("tVisible"), true, "Scribe single-profile must keep Veil-passing topic");
assert.equal(scribeIds.includes("tCanaryHidden"), false, "Scribe single-profile must exclude Veiled topic (45 < 70)");

// 6. Anonymous survey Veil alignment
const surveyVeilOn = ctx.sxBuildAnonymousSurveyPayload(pid);
assert.ok(surveyVeilOn.ratings.tVisible, "Survey must keep Veil-passing topic");
assert.equal(surveyVeilOn.ratings.tCanaryHidden, undefined, "Survey must exclude Veiled rating");
assert.equal(surveyVeilOn.marks.tCanaryHidden, undefined, "Survey must exclude Veiled topic marks");
assert.equal(surveyVeilOn.marks.tLimit, undefined, "Survey must exclude Veiled limit mark");
assert.equal(ctx.vht[pid], true, "Survey generation must not alter interpersonal Veil enabled state");
assert.equal(ctx.vpt[pid], 70, "Survey generation must not alter interpersonal Veil threshold");

ctx.vht[pid] = false;
const surveyVeilOff = ctx.sxBuildAnonymousSurveyPayload(pid);
assert.ok(surveyVeilOff.ratings.tCanaryHidden, "Survey with Veil off keeps all rated topics");
assert.ok(surveyVeilOff.marks.tLimit.includes("limit"), "Survey with Veil off keeps marks");
ctx.vht[pid] = true;

// 7. Compact Disclosure Summary counts & shared-only topic list
const mapVisibleOnly = new Set(["cat-branch-one", "tVisible", "tCanaryHidden", "tLimit"]);
const summary = ctx.sxComputeVeilDisclosureSummary(pid, mapVisibleOnly);
assert.equal(summary.veilActive, true);
assert.equal(summary.veilThreshold, 70);
assert.equal(summary.sharedCount, 1, "Only tVisible is both map-visible and passes Veil");
assert.equal(summary.viewExcludedCount, 1, "tMapHidden passes Veil (88) but is hidden on map");
assert.equal(summary.veilExcludedCount, 6, "6 rated topics fail Sexcapades Veil 70");
assert.deepEqual(JSON.parse(JSON.stringify(summary.sharedTopics)), [{ id: "tVisible", label: "Visible Topic" }]);
assert.doesNotMatch(JSON.stringify(summary), /CANARY_HIDDEN_TOPIC|CANARY_LIMIT_TOPIC/, "Disclosure summary must never expose excluded topic names");

// 8. Static / DOM wiring assertions for Sync Card allowedIds forwarding, compact disclosure, consent reminder & survey copy
assert.match(renderersSrc, /sxExportSyncCardPages[\s\S]*?allowedIds:\s*t\.allowedIds/, "sxExportSyncCardPages must forward allowedIds");
assert.match(renderersSrc, /sxExportCardFrontSheet[\s\S]*?allowedIds:\s*t\.allowedIds/, "sxExportCardFrontSheet must forward allowedIds");
assert.match(renderersSrc, /sxExportCardBackSheet[\s\S]*?allowedIds:\s*t\.allowedIds/, "sxExportCardBackSheet must forward allowedIds");

const builtHtml = readFileSync("app/sexcapades-5.0.html", "utf8");
assert.match(builtHtml, /id="exportDisclosureSummary"/, "Built HTML must include compact disclosure summary");
assert.match(builtHtml, /id="exportDisclosureDetails"/, "Built HTML must include optional shared-topics disclosure details");
assert.match(builtHtml, /id="exportComparisonConsentNote"/, "Built HTML must include comparison consent reminder in export dialog");
assert.match(builtHtml, /Permission to compare maps is not permission to publish or share another person/, "Built HTML must include comparison-sharing consent reminder text");
assert.match(builtHtml, /topics hidden by Veil are excluded/, "Built HTML must reflect Veil exclusion in survey consent copy");
assert.doesNotMatch(shareSrc, /A note with no flag is shared by default/, "Stale note-sharing comment (YoBiche F6) must be updated");

console.log("Package B Phase 1 Veil egress, stance absolute-magnitude, Scribe, survey, compact disclosure, and consent-reminder tests passed.");
