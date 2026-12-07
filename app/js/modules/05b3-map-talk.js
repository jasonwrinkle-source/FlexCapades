// Map Talk (zero-profile) — core state and adapter registry
// (2026-12-07, owner order, Jason 2026-12-07).
//
// A map talk is a talk about a skin's topics, staged as an encounter
// between the map's own voices, with no user-selected profile anywhere
// in it. Content comes from the map: topics' research text and
// reasonLists, and the skin's archetypes' recorded ratings.
//
// Uniform rule (owner ruling): every scene view is available at every
// profile count (0 / 1 / 2+), with no per-view profile-count gates.
// Availability is uniform; readiness is about inputs, not profiles.
//
// This module is core (data-bootstrap.js) so every bundle — core, the
// lazy Scribe pack, the feature pack, view-nav, the Sentinel — can read
// the state through window.SX without a pack gate. It holds:
//
//   window.SX.sxMapTalkContext   — the active map-talk selection, or
//     null. { skinId, skinName, topicIds, archetypeIds, operation,
//     kind, outline, illustration }. It PERSISTS while the talk is
//     paused (the user is on a personal view); it is cleared only by
//     sxMapTalkEnd or by starting a new map talk.
//   window.SX.sxMapTalkActiveView — the map-talk view currently open
//     ("setter" | "scribe" | "steward" | "safety"), or null. The
//     header reads "Map Talk" only while this is set.
//   window.SX.sxMapTalkReference — the adapter registry (Gap 1):
//     { ratings: { archId: { topicId: ratingObject } },
//       names: { archId: displayName } }. Populated from the skin's
//     bundled samples when a map talk starts; cleared when it ends.
//     The match functions do NOT accept archetype IDs (they read the
//     profile registry vt), so the registry plus the guarded,
//     fail-closed carve-outs in sxDecodeTopicStance, sxProfileById,
//     sxPairByIds and sxCastNameText let the existing match/composer
//     code read an archetype's recorded ratings without ever
//     registering the archetype as a profile (which would leak into
//     map paint, pair engine, metrics and the user's personal state).
//     The carve-outs are no-ops while the registry is empty, and a
//     mixed pair (one archetype, one personal profile) fails closed:
//     a profile is never merged into a map talk's voices.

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

    function sxMapTalkIsActive() {
        return !!(SX.sxMapTalkContext && SX.sxMapTalkActiveView);
    }

    function sxMapTalkGetActiveView() {
        return SX.sxMapTalkActiveView || null;
    }

    function sxMapTalkSetActiveView(view) {
        SX.sxMapTalkActiveView = view || null;
        // Remember the last view for the picker's Resume button: the
        // active view clears when a view closes (the talk pauses),
        // but the resume target survives on the context.
        if (view && SX.sxMapTalkContext) SX.sxMapTalkContext.lastView = view;
    }

    function sxMapTalkClearActiveView() {
        SX.sxMapTalkActiveView = null;
    }

    // Start (or restart) a map talk: validate the selection, record
    // the context, populate the adapter registry from the skin's
    // samples. Returns the context, or null when the selection is
    // unusable (no topics, no voices, or no voice with ratings).
    // Re-confirming the same selection (the picker's Change flow)
    // keeps the generated outline and illustration — they belong to
    // this talk. A changed selection (different topics, voices,
    // operation or kind) starts fresh: the old outline was generated
    // for the old selection and is stale.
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

    // End the map talk: the context, the registry and the active view
    // all go. A paused talk (context kept, no view open) is ended
    // only here, never by navigating away from a view.
    function sxMapTalkEnd() {
        SX.sxMapTalkContext = null;
        SX.sxMapTalkActiveView = null;
        sxMapTalkClearReference();
    }

    SX.sxMapTalkReference = null;
    SX.sxMapTalkContext = null;
    SX.sxMapTalkActiveView = null;
    SX.sxMapTalkSkin = sxMapTalkSkin;
    SX.sxMapTalkTopics = sxMapTalkTopics;
    SX.sxMapTalkArchetypes = sxMapTalkArchetypes;
    SX.sxMapTalkSetReference = sxMapTalkSetReference;
    SX.sxMapTalkClearReference = sxMapTalkClearReference;
    SX.sxMapTalkHasContext = sxMapTalkHasContext;
    SX.sxMapTalkIsActive = sxMapTalkIsActive;
    SX.sxMapTalkGetActiveView = sxMapTalkGetActiveView;
    SX.sxMapTalkSetActiveView = sxMapTalkSetActiveView;
    SX.sxMapTalkClearActiveView = sxMapTalkClearActiveView;
    SX.sxMapTalkStart = sxMapTalkStart;
    SX.sxMapTalkEnd = sxMapTalkEnd;
})();
