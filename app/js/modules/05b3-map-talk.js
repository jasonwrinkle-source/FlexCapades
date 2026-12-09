// Zero-profile talk — the shared selection + adapter registry
// (2026-12-07, owner order, Jason 2026-12-07; reworked 2026-12-07
// per the owner's correction: this is NOT a separate view or mode.
//
// A zero-profile talk is what the four standard scene views do when
// no profile is loaded: they talk about the map itself. Content comes
// from the map: topics' research text and reasonLists, and the skin's
// archetypes' recorded ratings. There is no "Map Talk" entry, no
// separate context to enter or leave, and no header label — the views
// are the same views, and they read the selection below when no
// profile is in play.
//
// Uniform rule (owner ruling): every scene view is available at every
// profile count (0 / 1 / 2+), with no per-view profile-count gates.
// Availability is uniform; readiness is about inputs, not profiles.
//
// This module is core (data-bootstrap.js) so every bundle — core, the
// lazy Scribe pack, the feature pack, view-nav, the Sentinel — can read
// the state through window.SX without a pack gate. It holds:
//
//   window.SX.sxMapTalkContext   — the zero-profile selection, or
//     null. { skinId, skinName, topicIds, archetypeIds, operation,
//     kind, outline, illustration }. It is the working selection the
//     four views share while no profile is loaded; it is NOT a mode
//     and carries no active-view state. It is cleared only by
//     sxMapTalkEnd or by starting a new selection.
//   window.SX.sxMapTalkReference — the adapter registry (Gap 1):
//     { ratings: { archId: { topicId: ratingObject } },
//       names: { archId: displayName } }. Populated from the skin's
//     bundled samples when a selection is made; cleared when it ends.
//     The match functions do NOT accept archetype IDs (they read the
//     profile registry vt), so the registry plus the guarded,
//     fail-closed carve-outs in sxDecodeTopicStance, sxProfileById,
//     sxPairByIds and sxCastNameText let the existing match/composer
//     code read an archetype's recorded ratings without ever
//     registering the archetype as a profile (which would leak into
//     map paint, pair engine, metrics and the user's personal state).
//     The carve-outs are no-ops while the registry is empty, and a
//     mixed pair (one archetype, one personal profile) fails closed:
//     a profile is never merged into a zero-profile talk's voices.
//
//   sxZeroProfileSelected() — no profile is in play for the scene
//     views (the scoring set and the live multi-select are both
//     empty). The views branch on this, never on a mode flag.
//   sxZeroProfileActive() — a zero-profile talk is in effect: no
//     profiles in play AND a selection exists for the current skin.
//     This is the only condition the views' zero-profile paths key
//     on; a selection for another skin is stale and does not count.

(function () {
    var SX = window.SX || (window.SX = {});

    function samplesMap() {
        return (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
    }

    function skinCatalog() {
        return (typeof window !== "undefined" && window.SX && window.SX.SX_SKINS) || null;
    }

    function activeSkinId() {
        return (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
    }

    // The current skin, from the skin catalog. Fail-closed: without
    // the catalog the type reads "stance" (the discussion plan is the
    // safe default; the play-guide option is offered only when the
    // catalog says the skin is an activity skin).
    function sxMapTalkSkin() {
        var id = activeSkinId();
        var cat = skinCatalog();
        var entry = (cat && id && cat[id]) || null;
        var name = (entry && entry.name) || "";
        if (!name && id) {
            var base = String(id).replace(/capades$/i, "");
            name = base ? base.charAt(0).toUpperCase() + base.slice(1) + "capades" : id;
        }
        var type = (entry && entry.type) || (id === "sexcapades" ? "activity" : "stance");
        return { id: id, name: name || id, type: type };
    }

    // The current skin's topics, in map order, with the display label
    // and branch each picker row needs. Imported (non-skin) topics are
    // excluded: a map talk stays inside the skin's own topics.
    function sxMapTalkTopics() {
        var out = [];
        try {
            if (typeof sxAllTopicIds !== "function") return out;
            var ids = sxAllTopicIds() || [];
            for (var i = 0; i < ids.length; i++) {
                var node = (typeof sxNodeRegistry !== "undefined" && sxNodeRegistry) ? sxNodeRegistry[ids[i]] : null;
                if (!node) continue;
                out.push({ id: ids[i], label: node.label || ids[i], branch: node.branch || "" });
            }
        } catch (e) { if (window.SX.sxErrLog) window.SX.sxErrLog("map-talk-topics", e); }
        return out;
    }

    // The current skin's recorded voices: the bundled samples that
    // carry ratings (kind "archetype" and kind "sample" alike — both
    // are the map's recorded positions). Sorted by name.
    function sxMapTalkArchetypes() {
        var samples = samplesMap();
        var out = [];
        Object.keys(samples).forEach(function (id) {
            var s = samples[id] || {};
            if (!s.payload || !s.payload.ratings || typeof s.payload.ratings !== "object") return;
            if (s.kind !== "archetype" && s.kind !== "sample") return;
            out.push({ id: id, name: s.name || id, count: s.count || 0 });
        });
        out.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
        return out;
    }

    function sxMapTalkSetReference(archetypeIds) {
        var samples = samplesMap();
        var ratings = {}, names = {};
        (archetypeIds || []).forEach(function (id) {
            var s = samples[id] || {};
            if (!s.payload || !s.payload.ratings || typeof s.payload.ratings !== "object") return;
            ratings[id] = s.payload.ratings;
            names[id] = s.name || id;
        });
        SX.sxMapTalkReference = { ratings: ratings, names: names };
        return SX.sxMapTalkReference;
    }

    function sxMapTalkClearReference() {
        SX.sxMapTalkReference = null;
    }

    function sxMapTalkHasContext() {
        return !!SX.sxMapTalkContext;
    }

    // No profile is in play for the scene views: the scoring set is
    // empty AND the live multi-select is empty. Either one holding a
    // profile means a personal talk. Fail-closed: when the selectors
    // are unavailable (a bare vm context), this reads as "profiles
    // present" so no view ever takes the zero-profile path on a
    // guess. The active-profile placeholder
    // ("__empty-profile-preview__") carries no ratings, so the
    // scoring set reads empty at boot — exactly the zero-profile
    // case.
    function sxZeroProfileSelected() {
        try {
            if (typeof sxScoringProfileIds === "function") {
                var scoring = sxScoringProfileIds();
                if (scoring && scoring.length) return false;
            } else if (typeof sxListLiveSelections !== "function") {
                return false;
            }
            if (typeof sxListLiveSelections === "function" && sxListLiveSelections().length) return false;
            return true;
        } catch (e) { return false; }
    }

    // A zero-profile talk is in effect: no profiles in play AND a
    // selection exists for the current skin. A selection for another
    // skin is stale and does not count — the views show the picker
    // instead of working from the wrong map.
    function sxZeroProfileActive() {
        if (!sxZeroProfileSelected()) return false;
        var ctx = SX.sxMapTalkContext;
        if (!ctx || !ctx.archetypeIds || !ctx.archetypeIds.length) return false;
        if (!ctx.topicIds || !ctx.topicIds.length) return false;
        var skin = sxMapTalkSkin();
        if (ctx.skinId && skin && skin.id && ctx.skinId !== skin.id) return false;
        return true;
    }

    // Start (or restart) a zero-profile selection: validate the
    // selection, record the context, populate the adapter registry
    // from the skin's samples. Returns the context, or null when the
    // selection is unusable (no topics, no voices, or no voice with
    // ratings). Re-confirming the same selection keeps the generated
    // outline and illustration — they belong to this selection. A
    // changed selection (different topics, voices, operation or kind)
    // starts fresh: the old outline was generated for the old
    // selection and is stale.
    function sxMapTalkStart(ctx) {
        ctx = ctx || {};
        var skin = sxMapTalkSkin();
        var topicIds = (ctx.topicIds || []).filter(Boolean);
        var archetypeIds = (ctx.archetypeIds || []).filter(Boolean);
        if (!topicIds.length || !archetypeIds.length) return null;
        var ref = sxMapTalkSetReference(archetypeIds);
        if (!Object.keys(ref.ratings).length) { sxMapTalkClearReference(); return null; }
        var prev = SX.sxMapTalkContext;
        var sameSelection = !!prev
            && prev.skinId === (ctx.skinId || skin.id || "")
            && (prev.topicIds || []).join("|") === topicIds.join("|")
            && (prev.archetypeIds || []).join("|") === archetypeIds.filter(function (id) { return !!ref.ratings[id]; }).join("|")
            && prev.operation === (ctx.operation || "cross")
            && prev.kind === (ctx.kind || "discussion");
        var context = {
            skinId: ctx.skinId || skin.id || "",
            skinName: ctx.skinName || skin.name || "",
            topicIds: topicIds,
            archetypeIds: archetypeIds.filter(function (id) { return !!ref.ratings[id]; }),
            operation: ctx.operation || "cross",
            kind: ctx.kind || "discussion",
            outline: ctx.outline || (sameSelection && prev ? prev.outline || "" : ""),
            illustration: ctx.illustration || (sameSelection && prev ? prev.illustration || "" : "")
        };
        SX.sxMapTalkContext = context;
        return context;
    }

    // Start the default zero-profile selection for direct entry
    // (owner ruling 2026-12-09): the whole map — all the skin's
    // topics, all the map's archetype voices, operation cross,
    // discussion plan (play guide on activity skins, owner ruling).
    // No picker: entering a scene view with no profiles opens
    // straight onto the map with this selection already in effect.
    // Returns the context, or null when the map has nothing to
    // talk about (no topics, no voices, or no voice with ratings).
    function sxMapTalkStartDefault() {
        var skin = sxMapTalkSkin();
        var topicIds = sxMapTalkTopics().map(function (t) { return t.id; });
        var archetypeIds = sxMapTalkArchetypes().map(function (a) { return a.id; });
        return sxMapTalkStart({
            skinId: skin.id,
            skinName: skin.name,
            topicIds: topicIds,
            archetypeIds: archetypeIds,
            operation: "cross",
            kind: skin.type === "activity" ? "play" : "discussion"
        });
    }

    // End the zero-profile selection: the context and the registry
    // both go. There is no mode to leave — this just clears the
    // selection (used when the user clears it, and by the tests).
    function sxMapTalkEnd() {
        SX.sxMapTalkContext = null;
        sxMapTalkClearReference();
    }

    SX.sxMapTalkReference = null;
    SX.sxMapTalkContext = null;
    SX.sxMapTalkSkin = sxMapTalkSkin;
    SX.sxMapTalkTopics = sxMapTalkTopics;
    SX.sxMapTalkArchetypes = sxMapTalkArchetypes;
    SX.sxMapTalkSetReference = sxMapTalkSetReference;
    SX.sxMapTalkClearReference = sxMapTalkClearReference;
    SX.sxMapTalkHasContext = sxMapTalkHasContext;
    SX.sxZeroProfileSelected = sxZeroProfileSelected;
    SX.sxZeroProfileActive = sxZeroProfileActive;
    SX.sxMapTalkStart = sxMapTalkStart;
    SX.sxMapTalkStartDefault = sxMapTalkStartDefault;
    SX.sxMapTalkEnd = sxMapTalkEnd;
})();
