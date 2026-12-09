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

    // ---- Rating driver: First Ladder order, settled questions,
    // predicted ratings, paste-back (owner ruling 2026-12-09) ----
    // A talk about the map makes the person care enough to rate:
    // it walks the First Ladder / Guided Ladder order, infers what
    // their rating probably is, and pre-fills it for a fast confirm.
    // It is NOT a survey: the talk asks the big questions in
    // conversation and the ratings are inferred from the answers.
    // The cycle repeats — a five-minute talk, paste the results
    // back, confirm, and the next talk is deeper, because the
    // confirmed ratings land in the standard rating store and the
    // next prompt reads them as inference material.
    //
    // First Ladder order: the rank map lives in the Hot List cache
    // (window.SX.SX_GUIDED_LADDER — phases first/core/deeper/full),
    // which is why the names blur — but the order is the separator
    // order (greedy orthogonal projection), never the Hot List
    // popularity order. Guarded: without the ladder, callers keep
    // input order.
    function sxMapTalkLadderRankMap() {
        try {
            if (!window.SX || typeof window.SX.SX_GUIDED_LADDER !== "function") return null;
            var guided = window.SX.SX_GUIDED_LADDER();
            if (!guided || !Array.isArray(guided.phases)) return null;
            var rank = new Map(), n = 0;
            guided.phases.forEach(function (ph) {
                (ph.ids || []).forEach(function (tid) {
                    if (!rank.has(tid)) rank.set(tid, n++);
                });
            });
            return rank;
        } catch (e) { return null; }
    }

    // The person's persistent identity for the rating driver: a
    // profile named "You", read by a stored id — NEVER the active
    // profile. The active profile IS a scoring profile (setting one
    // ends the zero-profile state), so the map talk cannot learn who
    // "this person" is from it. "You" is recorded on, and read back
    // from, by id; it is never activated and never added to the
    // scene's selection set, so the talk stays zero-profile while
    // the rounds deepen.
    var SX_RATING_YOU_KEY = "sx_you_profile_id";
    function sxRatingYouProfileId() {
        try {
            if (typeof localStorage === "undefined") return null;
            return localStorage.getItem(SX_RATING_YOU_KEY) || null;
        } catch (e) { return null; }
    }
    function sxRatingYouProfileIdSet(id) {
        try {
            if (typeof localStorage === "undefined") return;
            if (id) localStorage.setItem(SX_RATING_YOU_KEY, id);
            else localStorage.removeItem(SX_RATING_YOU_KEY);
        } catch (e) {}
    }

    // The person's active profile ratings + notes (the standard
    // store). Guarded: no store, no "You" profile, or a "You" id
    // with no record reads as nothing recorded.
    function sxMapTalkPersonRecord() {
        var out = { profileId: null, ratings: {}, notes: {} };
        try {
            var pid = sxRatingYouProfileId();
            if (!pid) return out;
            var store = window.FlexcapadesStore;
            if (!store) return out;
            var has = false;
            if (typeof store.getProfile === "function") has = !!store.getProfile(pid);
            else if (typeof store.getRatings === "function") has = !!store.getRatings(pid);
            if (!has) return out;
            out.profileId = pid;
            var st = (window.SX && window.SX.State) || null;
            if (st && typeof st.getRatings === "function") out.ratings = st.getRatings(pid) || {};
            else if (typeof store.getRatings === "function") out.ratings = store.getRatings(pid) || {};
            else if (typeof store.getRating === "function") {
                sxMapTalkTopics().forEach(function (t) {
                    var r = store.getRating(pid, t.id);
                    if (r) out.ratings[t.id] = r;
                });
            }
            if (typeof store.getNotes === "function") out.notes = store.getNotes(pid) || {};
        } catch (e) {}
        return out;
    }

    // Any numeric leaf value in a rating record, one level deep
    // (advocacy/receptivity pole maps, or give/receive directly).
    function sxMapTalkRatingValues(rec) {
        var vals = [];
        if (!rec || typeof rec !== "object") return vals;
        Object.keys(rec).forEach(function (k) {
            var v = rec[k];
            if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
            else if (v && typeof v === "object") Object.keys(v).forEach(function (k2) {
                if (typeof v[k2] === "number" && Number.isFinite(v[k2])) vals.push(v[k2]);
            });
        });
        return vals;
    }

    // Settled topics for this person: a firm position with no live
    // tension, inferred from what they have already said. The only
    // deterministic signal the app can use is a recorded one — a firm
    // rating (any pole at |value| >= 50) or a note on the topic. The
    // AI refines this from the words in the inference material; the
    // app uses it only to order the talk (settled topics go after
    // live ones — they are pre-filled, not opened with). A missing
    // rating is never settled.
    var SX_MAP_TALK_FIRM = 50;
    function sxMapTalkSettledTopicIds() {
        var settled = new Set();
        try {
            var rec = sxMapTalkPersonRecord();
            if (!rec.profileId) return settled;
            Object.keys(rec.ratings || {}).forEach(function (tid) {
                if (sxMapTalkRatingValues(rec.ratings[tid]).some(function (v) { return Math.abs(v) >= SX_MAP_TALK_FIRM; })) settled.add(tid);
            });
            Object.keys(rec.notes || {}).forEach(function (tid) {
                var note = rec.notes[tid];
                if (typeof note === "string" && note.trim()) settled.add(tid);
                else if (note && typeof note === "object" && String(note.text || "").trim()) settled.add(tid);
            });
        } catch (e) {}
        return settled;
    }

    // Talk order: First Ladder rank, with settled topics moved after
    // the live ones (ladder order inside each group). Unranked topics
    // go after ranked ones. Input order is the stable tie-break.
    function sxMapTalkOrderItems(items) {
        var rank = sxMapTalkLadderRankMap();
        var settled = sxMapTalkSettledTopicIds();
        return (items || []).map(function (it, i) { return { it: it, i: i }; }).sort(function (a, b) {
            var sa = settled.has(a.it.id) ? 1 : 0, sb = settled.has(b.it.id) ? 1 : 0;
            if (sa !== sb) return sa - sb;
            var ra = rank ? (rank.has(a.it.id) ? rank.get(a.it.id) : Infinity) : a.i;
            var rb = rank ? (rank.has(b.it.id) ? rank.get(b.it.id) : Infinity) : b.i;
            if (ra !== rb) return ra - rb;
            return a.i - b.i;
        }).map(function (x) { return x.it; });
    }

    // Pure First Ladder order for the ratings list: every question in
    // ladder order, settled included (pre-filled). No settled move.
    function sxMapTalkLadderRatingOrder(topicIds) {
        var rank = sxMapTalkLadderRankMap();
        return (topicIds || []).map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) {
            var ra = rank ? (rank.has(a.id) ? rank.get(a.id) : Infinity) : a.i;
            var rb = rank ? (rank.has(b.id) ? rank.get(b.id) : Infinity) : b.i;
            if (ra !== rb) return ra - rb;
            return a.i - b.i;
        }).map(function (x) { return x.id; });
    }

    // What this person has already said — the inference material the
    // AI uses to judge which questions are settled and to predict
    // ratings. Ratings and notes from the active profile only, in
    // First Ladder order; nothing invented. Returns "" when there is
    // nothing (a fresh visitor): the AI then predicts from the talk
    // alone and marks its confidence in the reason.
    function sxMapTalkKnownPositionsBlock(topicIds) {
        var rec = sxMapTalkPersonRecord();
        if (!rec.profileId) return "";
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        var lines = [];
        sxMapTalkLadderRatingOrder(topicIds || []).forEach(function (tid) {
            var rating = (rec.ratings || {})[tid];
            var note = (rec.notes || {})[tid];
            var bits = [];
            var vals = sxMapTalkRatingValues(rating);
            if (vals.length) {
                var parts = [];
                Object.keys(rating || {}).forEach(function (k) {
                    var v = rating[k];
                    if (typeof v === "number" && Number.isFinite(v)) parts.push(k + " " + (v > 0 ? "+" : "") + v);
                    else if (v && typeof v === "object") Object.keys(v).forEach(function (k2) {
                        if (typeof v[k2] === "number" && Number.isFinite(v[k2])) parts.push(k2 + " " + (v[k2] > 0 ? "+" : "") + v[k2]);
                    });
                });
                if (parts.length) bits.push("recorded rating: " + parts.join(", "));
            }
            var noteText = typeof note === "string" ? note : (note && typeof note === "object" ? String(note.text || "") : "");
            if (noteText.trim()) bits.push("note: \"" + noteText.trim().slice(0, 300) + "\"");
            // Confirmed reason weights on this topic — the inference
            // material that makes the next round deeper on reasons
            // too (a reason the person holds, with its weight).
            try {
                var getW = (typeof window !== "undefined") ? window.__sxGetReasonWeights : null;
                var lookup = sxMapTalkReasonLookup([tid]);
                if (typeof getW === "function" && rec.profileId) {
                    var wm = getW(rec.profileId, tid) || {};
                    var wbits = [];
                    Object.keys(wm).forEach(function (rid) {
                        var w = wm[rid];
                        if (!w || typeof w.weight !== "number") return;
                        var info = lookup[rid];
                        var wtext = info ? info.text : rid;
                        wbits.push("\"" + String(wtext).replace(/\s+/g, " ").trim().slice(0, 120) + "\" " + (w.weight > 0 ? "+" : "") + w.weight + " (" + (w.source === "steward-stated" ? "stated" : "inferred") + ")");
                    });
                    if (wbits.length) bits.push("reason weights: " + wbits.join("; "));
                }
            } catch (e) {}
            if (bits.length) lines.push("- " + (byId[tid] ? byId[tid].label : tid) + " [" + tid + "]: " + bits.join("; "));
        });
        if (!lines.length) return "";
        return ["WHAT THIS PERSON HAS ALREADY SAID — inference material. Use it to judge which questions are settled for this person (a firm position, no live tension) and to predict their ratings. Never quote it as the talk, and never treat a missing entry as a position: no rating means no position, not neutral."].concat(lines).join("\n");
    }

    // The predicted-ratings instruction, shared by the Setter outline
    // and the Scribe narration so both ask for the same block. The
    // AI's single response carries the talk PLUS this block; the app
    // parses it from the one paste-back. topicIds arrive in First
    // Ladder order (the rating order).
    function sxPredictedRatingsInstruction(topicIds) {
        var ids = sxMapTalkLadderRatingOrder(topicIds || []);
        return [
            "PREDICTED RATINGS — return these with the talk, in one block:",
            "After the talk, add a machine-readable block delimited by <<<PREDICTED_RATINGS_START>>> and <<<PREDICTED_RATINGS_END>>> on their own lines. One line per question, in the order below, exactly:",
            "topic-id | pole=value, pole=value | reason",
            "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
            "- pole is a pole key from that topic's recorded voices. value is an integer from -100 to 100: your prediction of this person's rating on that pole.",
            "- reason is one short line grounded in what this person has already said (quote or paraphrase it), or, for a live question, what the talk drew out.",
            "- A question this person has a firm position on (settled — visible in WHAT THIS PERSON HAS ALREADY SAID) is pre-filled from that position: predict the rating it implies, and do not open the talk with it. Every other question gets its prediction from the talk itself.",
            "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and derive the final settled ratings here: this block is that look-back, not a first guess.",
            "- Every question in the list gets a line. Do not skip any. Do not add topics outside the list. Nothing else goes inside the block.",
            "- These are suggestions only — the person confirms each one before anything is recorded.",
            "Questions, First Ladder order: " + ids.join(", ")
        ].join("\n");
    }

    // Reason topics for the map talk, in the Steward's shape:
    // [{ topicId, label, poles: { poleKey: [{ id, text }] } }].
    // The source is the skin's reasonList per topic
    // (sxTopicReasonList when the Scribe pack is loaded, else the
    // research function directly — the same source 02j reads).
    // Topics without a reasonList are omitted.
    function sxMapTalkReasonTopics(topicIds) {
        var out = [];
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        (topicIds || []).forEach(function (tid) {
            var rl = null;
            try {
                if (window.SX && typeof window.SX.sxTopicReasonList === "function") rl = window.SX.sxTopicReasonList(tid);
                else if (typeof window !== "undefined" && typeof window.__SX_RESEARCH_FOR_TOPIC === "function") {
                    var research = window.__SX_RESEARCH_FOR_TOPIC(tid);
                    if (research && typeof research === "object") {
                        var tmp = {}, any = false;
                        Object.keys(research).forEach(function (pk) {
                            var r = research[pk] || {};
                            if (Array.isArray(r.reasonList) && r.reasonList.length) {
                                var list = r.reasonList.filter(function (x) { return x && typeof x.id === "string" && typeof x.text === "string"; }).map(function (x) { return { id: x.id, text: x.text }; });
                                if (list.length) { tmp[pk] = list; any = true; }
                            }
                        });
                        if (any) rl = tmp;
                    }
                }
            } catch (e) { rl = null; }
            if (!rl) return;
            out.push({ topicId: tid, label: byId[tid] ? byId[tid].label : tid, poles: rl });
        });
        return out;
    }

    // Flat reason lookup: reasonId -> { topicId, label, text }.
    function sxMapTalkReasonLookup(topicIds) {
        var out = {};
        sxMapTalkReasonTopics(topicIds).forEach(function (t) {
            Object.keys(t.poles || {}).forEach(function (pk) {
                (t.poles[pk] || []).forEach(function (r) {
                    if (r && r.id) out[r.id] = { topicId: t.topicId, label: t.label, text: r.text };
                });
            });
        });
        return out;
    }

    // The reason IDs the AI may cite, listed for the prompt so it
    // never has to invent one: one line per recorded reason, text
    // shortened (the id itself names the reason). Every topic in the
    // talk is listed, so the final look-back can cite a reason from
    // any question the discussion reached. Returns "" when the skin
    // carries no reasonLists.
    function sxMapTalkReasonIdsBlock(topicIds) {
        var rts = sxMapTalkReasonTopics(topicIds);
        if (!rts.length) return "";
        var lines = ["REASON IDS YOU CAN CITE — recorded reasons from the map's reason lists, one per line. Cite only these ids, exactly as written; never invent one. The text is shortened; the id names the reason."];
        rts.forEach(function (t) {
            lines.push(t.label + " [" + t.topicId + "]:");
            Object.keys(t.poles || {}).forEach(function (pk) {
                (t.poles[pk] || []).forEach(function (r) {
                    var text = String(r.text || "").replace(/\s+/g, " ").trim();
                    if (text.length > 120) text = text.slice(0, 117) + "…";
                    lines.push("- " + r.id + " — " + text);
                });
            });
        });
        return lines.join("\n");
    }

    // The predicted-reasons instruction, shared by the Setter outline
    // and the Scribe narration so both ask for the same block. The
    // format is the Steward reason-weights block, unchanged:
    // <<<REASON_WEIGHTS_START>>> / <<<REASON_WEIGHTS_END>>>, one
    // line per reason, "You | reason-id | weight | basis". The AI's
    // single response carries the talk PLUS this block and the
    // ratings block; the app parses both from the one paste-back.
    // The name is always You — the one listening. The weight is how
    // strongly this person holds that reason, from what they said.
    function sxPredictedReasonsInstruction(topicIds) {
        var idsBlock = sxMapTalkReasonIdsBlock(topicIds);
        var parts = [
            "PREDICTED REASONS — return these with the talk, in one block:",
            "After the talk, add a machine-readable block delimited by <<<REASON_WEIGHTS_START>>> and <<<REASON_WEIGHTS_END>>> on their own lines. One line per reason the talk drew out, exactly:",
            "You | reason-id | weight | basis",
            "- reason-id is an id from REASON IDS YOU CAN CITE below — a recorded reason from the map's reason list. Use only those ids, exactly as written; never invent one.",
            "- weight is an integer from -100 to 100: how strongly this person holds that reason, from what they said. +100 means they hold it fully, -100 means they reject it, 0 means it leaves them cold.",
            "- basis is stated if the person said the reason in their own words, or inferred if it follows from what they said.",
            "- The name is always You — this person, the one listening. There is no other name in this block.",
            "- Only reasons the talk actually drew out. A reason the person never touched gets no line. Do not pad the block.",
            "- These are suggestions only — the person confirms each one before anything is recorded.",
            "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and derive the final settled reasons here, alongside the final settled ratings."
        ];
        if (idsBlock) parts.push(idsBlock);
        return parts.join("\n");
    }

    // Valid topics for the predicted-ratings parser: the topic label
    // and the pole keys the map actually uses on that topic (the
    // union of the archetypes' recorded stance pole keys). A topic
    // no archetype rated has no valid poles — the parser then rejects
    // any prediction for it, fail-closed.
    function sxMapTalkValidTopics(topicIds) {
        var out = {};
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        (topicIds || []).forEach(function (tid) {
            var t = byId[tid];
            if (!t) return;
            var poleSet = {};
            try {
                var ref = SX.sxMapTalkReference;
                if (ref && ref.ratings) {
                    Object.keys(ref.ratings).forEach(function (aid) {
                        try {
                            if (typeof sxDecodeTopicStance !== "function") return;
                            var stance = sxDecodeTopicStance(tid, aid);
                            var keys = (stance && stance.shape && stance.shape.poleKeys) || (stance && stance.shape && stance.shape.keys) || [];
                            keys.forEach(function (k) { if (k) poleSet[k] = true; });
                        } catch (e) {}
                    });
                }
            } catch (e) {}
            out[tid] = { label: t.label, poles: Object.keys(poleSet) };
        });
        return out;
    }

    // Predicted-ratings parser — strict, fail-closed, mirroring the
    // Steward reason-weights block rule: balanced markers, every
    // topic id known, every pole key valid for that topic, every
    // value an integer in [-100, 100], every reason non-empty. A
    // malformed block or an unknown id rejects the WHOLE block —
    // never a partial write. Returns { delimited, invalid,
    // predictions, error }. predictions: [{ topicId, label, poles,
    // reason }]. A duplicate topic line keeps the last one (same as
    // the Steward rule). A missing topic is not malformed — it just
    // has no suggestion.
    function sxParsePredictedRatings(rawText, validTopics) {
        var src = String(rawText || "");
        var openTag = "<<<PREDICTED_RATINGS_START>>>";
        var closeTag = "<<<PREDICTED_RATINGS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, predictions: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, predictions: [], error: "The predicted-ratings block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, predictions: [], error: "The predicted-ratings block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, predictions: [], error: "The predicted-ratings block is empty." };
        var predictions = [], invalid = null, seen = {};
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 3) { invalid = "Each predicted-rating line must have three parts: topic-id | pole=value, ... | reason."; return; }
            var tid = parts[0], assign = parts[1], reason = parts[2];
            var info = validTopics && validTopics[tid];
            if (!info) { invalid = "Unknown topic in the predicted ratings: " + tid + "."; return; }
            if (!reason) { invalid = "A predicted rating is missing its reason (" + tid + ")."; return; }
            var poles = {};
            var bits = assign.split(",").map(function (p) { return p.trim(); }).filter(Boolean);
            if (!bits.length) { invalid = "A predicted rating has no pole values (" + tid + ")."; return; }
            for (var i = 0; i < bits.length; i++) {
                var kv = bits[i].split("=");
                if (kv.length !== 2) { invalid = "A pole value is not in pole=value form (" + tid + ")."; return; }
                var key = kv[0].trim(), val = kv[1].trim();
                if ((info.poles || []).indexOf(key) < 0) { invalid = "Unknown pole for " + tid + ": " + key + "."; return; }
                if (!/^-?\d+$/.test(val)) { invalid = "A predicted value is not a whole number (" + tid + " " + key + ")."; return; }
                var n = parseInt(val, 10);
                if (n < -100 || n > 100) { invalid = "A predicted value is outside -100..100 (" + tid + " " + key + ")."; return; }
                if (key in poles) { invalid = "A pole is listed twice (" + tid + " " + key + ")."; return; }
                poles[key] = n;
            }
            var entry = { topicId: tid, label: info.label || tid, poles: poles, reason: reason };
            if (seen[tid] !== undefined) predictions[seen[tid]] = entry; else { seen[tid] = predictions.length; predictions.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, predictions: [], error: invalid };
        if (!predictions.length) return { delimited: true, invalid: true, predictions: [], error: "The predicted-ratings block has no usable lines." };
        return { delimited: true, invalid: false, predictions: predictions, error: null };
    }

    // Predicted-reasons parser — the Steward reason-weights block,
    // unchanged in format: <<<REASON_WEIGHTS_START>>> /
    // <<<REASON_WEIGHTS_END>>>, one line per reason, "You |
    // reason-id | weight | basis". Strict, fail-closed, mirroring
    // extractReasonWeightsBlock (10e): balanced markers, every
    // reason id in the lookup, every weight an integer in [-100,
    // 100], every basis stated|inferred, the name always You. A
    // malformed block or an unknown id rejects the WHOLE block —
    // never a partial write. Returns { delimited, invalid, weights,
    // error }. weights: [{ name, topicId, reasonId, text, weight,
    // basis }]. A duplicate reason keeps the last one (same as the
    // Steward rule). A missing reason is not malformed — it just
    // has no suggestion. The two blocks are independent: a bad
    // reasons block never voids a good ratings block, or the reverse.
    function sxParsePredictedReasons(rawText, reasonLookup) {
        var src = String(rawText || "");
        var openTag = "<<<REASON_WEIGHTS_START>>>";
        var closeTag = "<<<REASON_WEIGHTS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, weights: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block is empty." };
        var weights = [], invalid = null, seen = {};
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 4) { invalid = "Each predicted-reason line must have four parts: You | reason-id | weight | basis."; return; }
            var name = parts[0], rid = parts[1], wStr = parts[2], basis = parts[3];
            if (name !== "You") { invalid = "A predicted reason names someone other than You: " + name + "."; return; }
            var info = reasonLookup && reasonLookup[rid];
            if (!info) { invalid = "Unknown reason in the predicted reasons: " + rid + "."; return; }
            if (!/^-?\d+$/.test(wStr)) { invalid = "A predicted reason weight is not a whole number (" + rid + ")."; return; }
            var w = parseInt(wStr, 10);
            if (w < -100 || w > 100) { invalid = "A predicted reason weight is outside -100..100 (" + rid + ")."; return; }
            if (basis !== "stated" && basis !== "inferred") { invalid = "A predicted reason basis must be stated or inferred (" + rid + ")."; return; }
            var entry = { name: "You", topicId: info.topicId, label: info.label, reasonId: rid, text: info.text, weight: w, basis: basis };
            if (seen[rid] !== undefined) weights[seen[rid]] = entry; else { seen[rid] = weights.length; weights.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, weights: [], error: invalid };
        if (!weights.length) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block has no usable lines." };
        return { delimited: true, invalid: false, weights: weights, error: null };
    }

    // The profile confirmed ratings record onto: the persistent
    // "You" profile (by stored id), or a fresh one created on first
    // confirm. Returns { profileId, isNew }. isNew means the profile
    // does not exist yet and is created by the first confirm.
    function sxRatingSuggestionsTarget() {
        try {
            var pid = sxRatingYouProfileId();
            if (pid) {
                var store = window.FlexcapadesStore;
                if (store && typeof store.getProfile === "function" && store.getProfile(pid)) return { profileId: pid, isNew: false };
                if (store && typeof store.getRatings === "function" && store.getRatings(pid)) return { profileId: pid, isNew: false };
            }
        } catch (e) {}
        return { profileId: null, isNew: true };
    }

    function sxEnsureRatingProfile() {
        var target = sxRatingSuggestionsTarget();
        if (target && target.profileId) return target.profileId;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.saveProfile !== "function") return null;
            var id = "you-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
            store.saveProfile(id, { ratings: {}, name: "You" });
            sxRatingYouProfileIdSet(id);
            // Any predictions parked while "You" had no id move onto
            // the new profile, so they still show on deck.
            sxMapTalkPendingAdopt(id);
            // Deliberately NOT activated and NOT added to the scene's
            // selection: activating it would end the zero-profile
            // state the talk runs in.
            return id;
        } catch (e) { return null; }
    }

    // ---- On Deck pending predictions (owner ruling 2026-12-09) ----
    // A paste-back prediction is machine-sourced, awaiting hand
    // confirm — the same kind of thing as a converter seed rating.
    // So the On Deck completion queue (03d4) carries it in two
    // sections: (a) inferred — topics with a pending prediction,
    // shown with their predicted values for one-tap confirm from
    // the Hot List; (b) mentioned — topics the talk covered that
    // have no rating and no prediction, to rate from scratch via
    // the normal control. The pending state is NOT the profile's
    // ratings — nothing is recorded until the person confirms — it
    // is a session map keyed by profile id, holding the talk's
    // scope (the prompt's topic list, the reliable record of what
    // was covered) and the parsed predictions. A hard-limit topic
    // is never queued (owner ruling 2026-10-21), so the On Deck
    // membership excludes it from both new sections. The scope
    // survives the predictions being resolved (confirmed or
    // skipped): a mentioned topic stays on deck until it is rated.
    var __sxMapTalkPending = {};
    var __sxMapTalkPendingNew = "__new__";
    function sxMapTalkPending(profileId) {
        if (!profileId) return null;
        var e = __sxMapTalkPending[profileId];
        return e || null;
    }
    // Store a paste-back's predictions for a profile: the scope is
    // the talk's topic list; the ratings and reasons are the valid
    // parsed blocks only. A paste with no valid block clears the
    // entry (the paste-back is gone). Returns the entry or null.
    function sxMapTalkPendingSet(profileId, topicIds, ratingsRes, reasonsRes) {
        if (!profileId) return null;
        var hasRatings = !!(ratingsRes && ratingsRes.delimited && !ratingsRes.invalid && ratingsRes.predictions && ratingsRes.predictions.length);
        var hasReasons = !!(reasonsRes && reasonsRes.delimited && !reasonsRes.invalid && reasonsRes.weights && reasonsRes.weights.length);
        if (!hasRatings && !hasReasons) { delete __sxMapTalkPending[profileId]; return null; }
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {} };
        entry.scope = (topicIds || []).filter(Boolean).slice();
        entry.ratings = {};
        entry.reasons = {};
        if (hasRatings) ratingsRes.predictions.forEach(function (p) {
            entry.ratings[p.topicId] = { poles: p.poles, label: p.label, reason: p.reason };
        });
        if (hasReasons) reasonsRes.weights.forEach(function (w) {
            entry.reasons[w.reasonId] = { topicId: w.topicId, weight: w.weight, basis: w.basis, text: w.text, label: w.label };
        });
        __sxMapTalkPending[profileId] = entry;
        return entry;
    }
    function sxMapTalkClearPendingRating(profileId, topicId) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.ratings) delete e.ratings[topicId];
    }
    function sxMapTalkClearPendingReason(profileId, reasonId) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.reasons) delete e.reasons[reasonId];
    }
    // Move predictions parked under the "__new__" key onto a real
    // profile id (when the first confirm mints "You"). The scope
    // from the parked entry is the latest talk; predictions merge
    // with any already stored under the id, parked ones winning.
    function sxMapTalkPendingAdopt(profileId) {
        if (!profileId || profileId === __sxMapTalkPendingNew) return;
        var parked = __sxMapTalkPending[__sxMapTalkPendingNew];
        if (!parked) return;
        delete __sxMapTalkPending[__sxMapTalkPendingNew];
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {} };
        if (parked.scope && parked.scope.length) entry.scope = parked.scope.slice();
        Object.keys(parked.ratings || {}).forEach(function (k) { entry.ratings[k] = parked.ratings[k]; });
        Object.keys(parked.reasons || {}).forEach(function (k) { entry.reasons[k] = parked.reasons[k]; });
        __sxMapTalkPending[profileId] = entry;
    }
    // The profile id a paste-back's pending state is stored under:
    // the stored "You" id when there is one, else the "__new__"
    // placeholder until the first confirm mints "You".
    function sxMapTalkPendingKey() {
        var t = sxRatingSuggestionsTarget();
        return (t && t.profileId) ? t.profileId : __sxMapTalkPendingNew;
    }

    // Write one confirmed prediction to the standard rating store
    // (the same store the next prompt reads as inference material —
    // that is what makes the rounds deepen). Stance skins record
    // advocacy (with intensity as the signed largest-|value| pole);
    // activity skins record the pole values directly (give/receive).
    function sxWritePredictedRating(profileId, topicId, poles, skinType) {
        if (!profileId || !topicId || !poles) return false;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.setRating !== "function") return false;
            var valObj, k;
            if (skinType === "activity") {
                valObj = {};
                for (k in poles) if (Object.prototype.hasOwnProperty.call(poles, k)) valObj[k] = poles[k];
            } else {
                var adv = {}, best = null, bestAbs = -1;
                for (k in poles) if (Object.prototype.hasOwnProperty.call(poles, k)) {
                    adv[k] = poles[k];
                    if (Math.abs(poles[k]) > bestAbs) { bestAbs = Math.abs(poles[k]); best = poles[k]; }
                }
                if (best !== null) adv.intensity = best;
                valObj = { advocacy: adv };
            }
            store.setRating(profileId, topicId, valObj);
            // Hand-confirmed: no flank of this topic still carries a
            // seed/test source. A confirmed prediction must leave the
            // On Deck seed/unreviewed queue — the converter's sources
            // are keyed give/receive, the stance hand-rating path
            // uses advocacy, so clear all three (clearing an absent
            // key is a no-op). Without this, a topic imported with a
            // seed rating would stay on deck after the person
            // confirmed a paste-back prediction for it.
            if (typeof sxSetFlankSource === "function") {
                try {
                    sxSetFlankSource(profileId, topicId, "give", "manual");
                    sxSetFlankSource(profileId, topicId, "receive", "manual");
                    sxSetFlankSource(profileId, topicId, "advocacy", "manual");
                } catch (e) {}
            }
            return true;
        } catch (e) { return false; }
    }

    // Combine rule (owner ruling 2026-12-09): a pasted-back
    // prediction never overwrites a rating the person already
    // entered — it is shown beside it, and only an explicit confirm
    // of that specific change records it. These helpers are the
    // comparison, unit-testable without the DOM.
    // Recorded pole values for a topic, flat { pole: value }, or
    // null when the person has no rating there. Stance skins store
    // advocacy (intensity stripped — it is derived, not a pole);
    // activity skins store the poles directly.
    function sxMapTalkRecordedPoles(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var src = (r.advocacy && typeof r.advocacy === "object") ? r.advocacy : r;
            var out = {}, any = false;
            Object.keys(src).forEach(function (k) {
                if (k === "intensity") return;
                if (typeof src[k] === "number" && Number.isFinite(src[k])) { out[k] = src[k]; any = true; }
            });
            return any ? out : null;
        } catch (e) { return null; }
    }

    // Compare a prediction against what the person already has.
    // recorded: flat { pole: value } or null. predicted: flat
    // { pole: value }. Returns { agree, changes }. agree means
    // every predicted pole already holds that value. changes lists
    // the poles that would move, with from null when the person has
    // nothing recorded on that pole yet.
    function sxMapTalkRatingChanges(recorded, predicted) {
        var changes = [];
        Object.keys(predicted || {}).forEach(function (k) {
            var from = (recorded && typeof recorded[k] === "number") ? recorded[k] : null;
            if (from !== predicted[k]) changes.push({ pole: k, from: from, to: predicted[k] });
        });
        return { agree: changes.length === 0, changes: changes };
    }

    // A recorded reason weight, or null when the person has none on
    // that reason. The store is the Steward reason-weight store
    // (02j), read through its window function.
    function sxMapTalkRecordedReasonWeight(profileId, topicId, reasonId) {
        if (!profileId || !topicId || !reasonId) return null;
        try {
            var getFn = (typeof window !== "undefined") ? window.__sxGetReasonWeights : null;
            if (typeof getFn !== "function") return null;
            var m = getFn(profileId, topicId) || {};
            var entry = m[reasonId];
            return (entry && typeof entry.weight === "number") ? entry.weight : null;
        } catch (e) { return null; }
    }

    // Compare a predicted reason weight against the recorded one.
    // Returns { kind: "new" | "keep" | "change", from, to }.
    function sxMapTalkReasonChange(recordedWeight, predictedWeight) {
        if (recordedWeight === null || recordedWeight === undefined) return { kind: "new", from: null, to: predictedWeight };
        if (recordedWeight === predictedWeight) return { kind: "keep", from: recordedWeight, to: predictedWeight };
        return { kind: "change", from: recordedWeight, to: predictedWeight };
    }

    // Write one confirmed reason weight to the Steward reason-weight
    // store (the same store the next prompt reads as inference
    // material — that is what makes the rounds deepen on reasons).
    // The source tag is the Steward one: steward-stated or
    // steward-inferred.
    function sxWritePredictedReason(profileId, entry) {
        if (!profileId || !entry || !entry.topicId || !entry.reasonId) return false;
        try {
            var setFn = (typeof window !== "undefined") ? window.__sxSetReasonWeight : null;
            if (typeof setFn !== "function") return false;
            return !!setFn(profileId, entry.topicId, entry.reasonId, entry.weight, "steward-" + (entry.basis === "stated" ? "stated" : "inferred"));
        } catch (e) { return false; }
    }

    // Signed value for the comparison lines: +90, -80, 0.
    function sxMapTalkSigned(n) {
        return (n > 0 ? "+" : "") + String(n);
    }

    // The confirm list: one row per prediction. Each row shows the
    // topic, the predicted values, and the AI's reason; per-pole
    // number inputs let the person correct a prediction before
    // confirming; Confirm records it (one tap) and Skip drops it.
    // NOTHING is recorded until Confirm — a suggestion is never
    // silently written. Mirrors the Steward read-back pattern
    // (correct, drop, confirm, then apply).
    //
    // Combine rule (owner ruling 2026-12-09): when the person
    // already has a rating on the topic, the row shows it beside
    // the prediction — recorded and predicted, pole by pole — and
    // the Confirm button names the change ("Confirm change" when
    // the values differ, "Keep" when they agree). A paste-back
    // never overwrites a live rating on its own; only an explicit
    // confirm of that specific change records it.
    function sxRenderRatingSuggestions(container, predictions, opts) {
        opts = opts || {};
        if (!container) return 0;
        if (!predictions || !predictions.length) return 0;
        var skinType = "stance";
        try { var sk = sxMapTalkSkin(); if (sk && sk.type) skinType = sk.type; } catch (e) {}
        var target = sxRatingSuggestionsTarget();
        var pid = target.isNew ? null : target.profileId;
        predictions.forEach(function (pred) {
            var row = document.createElement("div");
            row.className = "sx-rating-suggestion";
            row.setAttribute("data-sx-suggestion", pred.topicId);
            row.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid #1e293b;border-radius:6px;margin:6px 0;background:#0b1120;";
            var label = document.createElement("span");
            label.style.cssText = "font-size:13px;color:#e2e8f0;flex:1 1 100%;";
            label.textContent = pred.label + " — " + pred.reason;
            row.appendChild(label);
            var recorded = pid ? sxMapTalkRecordedPoles(pid, pred.topicId) : null;
            var compare = document.createElement("p");
            compare.style.cssText = "font-size:12px;color:#94a3b8;flex:1 1 100%;margin:0;";
            row.appendChild(compare);
            var inputs = {};
            Object.keys(pred.poles).forEach(function (key) {
                var wrap = document.createElement("label");
                wrap.style.cssText = "font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:4px;";
                wrap.appendChild(document.createTextNode(key + " "));
                var num = document.createElement("input");
                num.type = "number"; num.min = "-100"; num.max = "100"; num.step = "5";
                num.value = String(pred.poles[key]);
                num.setAttribute("aria-label", "Predicted value for " + key + " on " + pred.label);
                num.setAttribute("data-sx-pole", key);
                num.style.cssText = "width:70px;padding:4px;background:#0f172a;border:1px solid #1e293b;border-radius:4px;color:#e2e8f0;font-size:13px;";
                wrap.appendChild(num);
                row.appendChild(wrap);
                inputs[key] = num;
            });
            var confirm = document.createElement("button");
            confirm.type = "button";
            confirm.className = "action-btn";
            confirm.setAttribute("data-sx-confirm", pred.topicId);
            var skip = document.createElement("button");
            skip.type = "button";
            skip.className = "action-btn";
            skip.setAttribute("data-sx-skip", pred.topicId);
            skip.textContent = "Skip";
            skip.addEventListener("click", function () {
                row.remove();
                if (typeof opts.onSkipped === "function") { try { opts.onSkipped(pred.topicId); } catch (e) {} }
            });
            var refreshCompare = function () {
                var cur = {}, bad = false;
                Object.keys(inputs).forEach(function (key) {
                    var raw = String(inputs[key].value || "").trim();
                    if (!/^-?\d+$/.test(raw)) { bad = true; return; }
                    var n = parseInt(raw, 10);
                    if (n < -100 || n > 100) { bad = true; return; }
                    cur[key] = n;
                });
                if (bad) { compare.textContent = ""; confirm.textContent = "Confirm"; return; }
                if (!recorded) {
                    compare.textContent = "Predicted: " + Object.keys(cur).map(function (k) { return k + " " + sxMapTalkSigned(cur[k]); }).join(", ") + ".";
                    confirm.textContent = "Confirm";
                    return;
                }
                var cmp = sxMapTalkRatingChanges(recorded, cur);
                var bits = Object.keys(cur).map(function (k) {
                    var from = (typeof recorded[k] === "number") ? recorded[k] : null;
                    if (from === null) return k + ": new " + sxMapTalkSigned(cur[k]);
                    if (from === cur[k]) return k + ": you have " + sxMapTalkSigned(from) + " (same)";
                    return k + ": you have " + sxMapTalkSigned(from) + " → " + sxMapTalkSigned(cur[k]);
                });
                compare.textContent = "You have: " + Object.keys(recorded).map(function (k) { return k + " " + sxMapTalkSigned(recorded[k]); }).join(", ") + ". Predicted: " + bits.join(", ") + ".";
                confirm.textContent = cmp.agree ? "Keep" : "Confirm change";
            };
            Object.keys(inputs).forEach(function (key) {
                inputs[key].addEventListener("input", refreshCompare);
            });
            refreshCompare();
            confirm.addEventListener("click", function () {
                var poles = {}, bad = null;
                Object.keys(inputs).forEach(function (key) {
                    var raw = String(inputs[key].value || "").trim();
                    if (!/^-?\d+$/.test(raw)) { bad = key; return; }
                    var n = parseInt(raw, 10);
                    if (n < -100 || n > 100) { bad = key; return; }
                    poles[key] = n;
                });
                if (bad) { confirm.textContent = "Fix " + bad + " (-100..100)"; return; }
                var pid2 = sxEnsureRatingProfile();
                if (!pid2) { confirm.textContent = "Could not record — no profile store"; return; }
                if (!sxWritePredictedRating(pid2, pred.topicId, poles, skinType)) { confirm.textContent = "Could not record — try again"; return; }
                confirm.disabled = true;
                confirm.textContent = "Recorded";
                Object.keys(inputs).forEach(function (key) { inputs[key].disabled = true; });
                skip.disabled = true;
                row.style.opacity = "0.65";
                if (typeof opts.onRecorded === "function") { try { opts.onRecorded(pred.topicId, poles, pid2); } catch (e) {} }
            });
            row.appendChild(confirm);
            row.appendChild(skip);
            container.appendChild(row);
        });
        return predictions.length;
    }

    // The reason confirm list: one row per predicted reason weight.
    // Each row shows the reason (its recorded text), the topic, and
    // whether the person stated it or it was inferred; a number
    // input (Steward step 25) lets the person correct the weight
    // before confirming; Confirm records it (one tap) and Skip drops
    // it. NOTHING is recorded until Confirm. The combine rule
    // applies exactly as for ratings: a recorded weight is shown
    // beside the prediction, and Confirm names the change ("Keep"
    // when they agree, "Confirm change" when they differ).
    function sxRenderReasonSuggestions(container, weights, opts) {
        opts = opts || {};
        if (!container) return 0;
        if (!weights || !weights.length) return 0;
        var target = sxRatingSuggestionsTarget();
        var pid = target.isNew ? null : target.profileId;
        weights.forEach(function (entry) {
            var row = document.createElement("div");
            row.className = "sx-reason-suggestion";
            row.setAttribute("data-sx-reason", entry.reasonId);
            row.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid #1e293b;border-radius:6px;margin:6px 0;background:#0b1120;";
            var label = document.createElement("span");
            label.style.cssText = "font-size:13px;color:#e2e8f0;flex:1 1 100%;";
            label.textContent = (entry.text || entry.reasonId) + " — " + (entry.label || entry.topicId) + " (" + entry.basis + ")";
            row.appendChild(label);
            var recorded = pid ? sxMapTalkRecordedReasonWeight(pid, entry.topicId, entry.reasonId) : null;
            var compare = document.createElement("p");
            compare.style.cssText = "font-size:12px;color:#94a3b8;flex:1 1 100%;margin:0;";
            row.appendChild(compare);
            var wrap = document.createElement("label");
            wrap.style.cssText = "font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:4px;";
            wrap.appendChild(document.createTextNode("weight "));
            var num = document.createElement("input");
            num.type = "number"; num.min = "-100"; num.max = "100"; num.step = "25";
            num.value = String(entry.weight);
            num.setAttribute("aria-label", "Predicted weight for: " + (entry.text || entry.reasonId));
            num.setAttribute("data-sx-reason-weight", entry.reasonId);
            num.style.cssText = "width:70px;padding:4px;background:#0f172a;border:1px solid #1e293b;border-radius:4px;color:#e2e8f0;font-size:13px;";
            wrap.appendChild(num);
            row.appendChild(wrap);
            var confirm = document.createElement("button");
            confirm.type = "button";
            confirm.className = "action-btn";
            confirm.setAttribute("data-sx-confirm-reason", entry.reasonId);
            var skip = document.createElement("button");
            skip.type = "button";
            skip.className = "action-btn";
            skip.setAttribute("data-sx-skip-reason", entry.reasonId);
            skip.textContent = "Skip";
            skip.addEventListener("click", function () {
                row.remove();
                if (typeof opts.onSkipped === "function") { try { opts.onSkipped(entry.reasonId); } catch (e) {} }
            });
            var refreshCompare = function () {
                var raw = String(num.value || "").trim();
                if (!/^-?\d+$/.test(raw)) { compare.textContent = ""; confirm.textContent = "Confirm"; return; }
                var n = parseInt(raw, 10);
                if (n < -100 || n > 100) { compare.textContent = ""; confirm.textContent = "Confirm"; return; }
                if (recorded === null || recorded === undefined) {
                    compare.textContent = "Predicted weight: " + sxMapTalkSigned(n) + ".";
                    confirm.textContent = "Confirm";
                    return;
                }
                var cmp = sxMapTalkReasonChange(recorded, n);
                compare.textContent = cmp.kind === "keep"
                    ? "You have: " + sxMapTalkSigned(recorded) + ". Predicted: " + sxMapTalkSigned(n) + " (same)."
                    : "You have: " + sxMapTalkSigned(recorded) + ". Predicted: " + sxMapTalkSigned(n) + " — change " + sxMapTalkSigned(recorded) + " → " + sxMapTalkSigned(n) + ".";
                confirm.textContent = cmp.kind === "keep" ? "Keep" : "Confirm change";
            };
            num.addEventListener("input", refreshCompare);
            refreshCompare();
            confirm.addEventListener("click", function () {
                var raw = String(num.value || "").trim();
                if (!/^-?\d+$/.test(raw)) { confirm.textContent = "Fix weight (-100..100)"; return; }
                var n = parseInt(raw, 10);
                if (n < -100 || n > 100) { confirm.textContent = "Fix weight (-100..100)"; return; }
                var pid2 = sxEnsureRatingProfile();
                if (!pid2) { confirm.textContent = "Could not record — no profile store"; return; }
                if (!sxWritePredictedReason(pid2, { topicId: entry.topicId, reasonId: entry.reasonId, weight: n, basis: entry.basis })) { confirm.textContent = "Could not record — try again"; return; }
                confirm.disabled = true;
                confirm.textContent = "Recorded";
                num.disabled = true;
                skip.disabled = true;
                row.style.opacity = "0.65";
                if (typeof opts.onRecorded === "function") { try { opts.onRecorded(entry.reasonId, n, pid2); } catch (e) {} }
            });
            row.appendChild(confirm);
            row.appendChild(skip);
            container.appendChild(row);
        });
        return weights.length;
    }

    // Parse a paste-back and render its suggestions into a dialog's
    // confirm container. Shared by the Setter and Scribe paste
    // fields. topicIds: the talk's topics (the map-talk context).
    // Both blocks are parsed independently and fail-closed per
    // block: a bad ratings block never voids a good reasons block,
    // or the reverse. Returns { ratings, reasons }. A valid block
    // shows suggestions; an invalid block shows the error and
    // records nothing; no block clears the container.
    function sxHandleRatingPaste(rawText, topicIds, container, statusEl) {
        var valid = sxMapTalkValidTopics(topicIds || []);
        var res = sxParsePredictedRatings(rawText, valid);
        var lookup = sxMapTalkReasonLookup(topicIds || []);
        var res2 = sxParsePredictedReasons(rawText, lookup);
        // The paste-back's predictions become the On Deck pending
        // state: the talk's scope (topicIds — the prompt's topic
        // list) plus the valid parsed blocks. Confirming or
        // skipping a row in the dialog clears that row's pending
        // entry, so the Hot List queue follows it.
        var pendingKey = sxMapTalkPendingKey();
        sxMapTalkPendingSet(pendingKey, topicIds || [], res, res2);
        var ratingOpts = {
            onRecorded: function (topicId, poles, pid2) { sxMapTalkClearPendingRating(pid2 || pendingKey, topicId); },
            onSkipped: function (topicId) { sxMapTalkClearPendingRating(sxMapTalkPendingKey(), topicId); }
        };
        var reasonOpts = {
            onRecorded: function (reasonId, weight, pid2) { sxMapTalkClearPendingReason(pid2 || pendingKey, reasonId); },
            onSkipped: function (reasonId) { sxMapTalkClearPendingReason(sxMapTalkPendingKey(), reasonId); }
        };
        if (statusEl) {
            var msgs = [];
            if (res.delimited && res.invalid) msgs.push("Predicted ratings not used: " + (res.error || "the block could not be read."));
            if (res2.delimited && res2.invalid) msgs.push("Predicted reasons not used: " + (res2.error || "the block could not be read."));
            if (msgs.length) statusEl.textContent = msgs.join(" ");
            else if (!res.delimited && !res2.delimited) statusEl.textContent = "";
            else {
                var bits = [];
                if (res.delimited && !res.invalid) bits.push(res.predictions.length + " predicted rating" + (res.predictions.length === 1 ? "" : "s"));
                if (res2.delimited && !res2.invalid) bits.push(res2.weights.length + " predicted reason" + (res2.weights.length === 1 ? "" : "s"));
                statusEl.textContent = bits.join(" and ") + " — confirm each one to record it.";
            }
        }
        if (container) {
            container.replaceChildren();
            var shown = 0;
            if (!res.invalid && res.predictions.length) shown += sxRenderRatingSuggestions(container, res.predictions, ratingOpts);
            if (!res2.invalid && res2.weights.length) shown += sxRenderReasonSuggestions(container, res2.weights, reasonOpts);
            if (!shown) {
                container.hidden = true;
            } else {
                container.hidden = false;
                var target = sxRatingSuggestionsTarget();
                var head = document.createElement("p");
                head.style.cssText = "font-size:12px;color:#e2e8f0;margin:6px 0;";
                head.textContent = "The AI's reply suggests these ratings and reasons. Correct any value, skip any line that is not yours, then confirm — nothing is recorded until you confirm it." + (target.isNew ? " No profile yet — confirming the first one starts your profile, named You." : " They will be recorded on your profile.");
                container.prepend(head);
            }
        }
        return { ratings: res, reasons: res2 };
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
    SX.sxMapTalkLadderRankMap = sxMapTalkLadderRankMap;
    SX.sxMapTalkSettledTopicIds = sxMapTalkSettledTopicIds;
    SX.sxMapTalkOrderItems = sxMapTalkOrderItems;
    SX.sxMapTalkLadderRatingOrder = sxMapTalkLadderRatingOrder;
    SX.sxMapTalkKnownPositionsBlock = sxMapTalkKnownPositionsBlock;
    SX.sxPredictedRatingsInstruction = sxPredictedRatingsInstruction;
    SX.sxMapTalkValidTopics = sxMapTalkValidTopics;
    SX.sxParsePredictedRatings = sxParsePredictedRatings;
    SX.sxMapTalkReasonTopics = sxMapTalkReasonTopics;
    SX.sxMapTalkReasonLookup = sxMapTalkReasonLookup;
    SX.sxMapTalkReasonIdsBlock = sxMapTalkReasonIdsBlock;
    SX.sxPredictedReasonsInstruction = sxPredictedReasonsInstruction;
    SX.sxParsePredictedReasons = sxParsePredictedReasons;
    SX.sxMapTalkRecordedPoles = sxMapTalkRecordedPoles;
    SX.sxMapTalkRatingChanges = sxMapTalkRatingChanges;
    SX.sxMapTalkSigned = sxMapTalkSigned;
    SX.sxMapTalkRecordedReasonWeight = sxMapTalkRecordedReasonWeight;
    SX.sxMapTalkReasonChange = sxMapTalkReasonChange;
    SX.sxWritePredictedReason = sxWritePredictedReason;
    SX.sxRenderReasonSuggestions = sxRenderReasonSuggestions;
    SX.sxRatingYouProfileId = sxRatingYouProfileId;
    SX.sxRatingSuggestionsTarget = sxRatingSuggestionsTarget;
    SX.sxEnsureRatingProfile = sxEnsureRatingProfile;
    SX.sxWritePredictedRating = sxWritePredictedRating;
    SX.sxMapTalkPending = sxMapTalkPending;
    SX.sxMapTalkPendingSet = sxMapTalkPendingSet;
    SX.sxMapTalkPendingKey = sxMapTalkPendingKey;
    SX.sxMapTalkClearPendingRating = sxMapTalkClearPendingRating;
    SX.sxMapTalkClearPendingReason = sxMapTalkClearPendingReason;
    SX.sxMapTalkPendingAdopt = sxMapTalkPendingAdopt;
    SX.sxRenderRatingSuggestions = sxRenderRatingSuggestions;
    SX.sxHandleRatingPaste = sxHandleRatingPaste;
})();
