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
// This module rides the lazy talk pack (data-talk.js,
// 2026-12-22 surface packs); every bundle reads the state
// through window.SX, guarded until the pack lands, and the
// surfaces that need it co-load the pack. It holds:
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

    // DEPRECATED 2026-12-12 (owner ruling): library-frame widget
    // surfacing is commented out below, not deleted. No AI LLM
    // proved able to surface the library frame the prompt pointed
    // to, and ratings set in inline widgets never pasted back.
    // Inline questioning is deprecated. Replacement: the dual-tab
    // method — one tab the LLM conversation, the other tab the
    // Hot List, where the person rates each topic as it is named.
    // Widget library pages stay hosted for direct use; no prompt
    // surfaces them. Function name kept so every composer that
    // carried the old instruction now carries the dual-tab one.
    // Companion surface varies by flow (2026-12-12 refinement):
    // Interview Me / map talk / Scribe discussion -> Hot List tab
    // (rate there); paste-back confirmation -> On Deck; Setter /
    // Session sessions -> the Setter/Session question list.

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

    // Universal paste-back door (owner addition 2026-12-13): one
    // destination regardless of which prompt generated the receipt.
    // View-nav button opens a dialog; any receipt pasted there goes
    // through sxHandleRatingPaste (whole map) to On Deck confirm.
    // Additive: the pasted text stays in the box, nothing is
    // recorded before On Deck confirmation, contextual doors remain.
    function sxOpenUniversalPasteback() {
        /* No window (Jason 2026-12-19): universal paste-back
           reads the clipboard directly; failure is a floating
           toast, no screen real estate. */
        return sxClipboardPasteReceipt(null, null, null);
        var dlg = document.getElementById("sxUniversalPastebackDialog");
        if (!dlg) {
            dlg = document.createElement("dialog");
            dlg.id = "sxUniversalPastebackDialog";
            dlg.innerHTML = '<div class="dialog-head"><div><h2>Paste back a receipt</h2></div>' +
                '<button aria-label="Close paste-back" class="close-btn" type="button">×</button></div>' +
                '<div class="dialog-body"><p class="dialog-lead">Paste any Flexcapades receipt here — from Setter, Scribe, Session, Interview Me, cartography, or map talk. "Explicit and inferred ratings apply at once with a movement log and undo On Deck; only uncertain lines wait for your decision. Your pasted text stays here untouched.</p>' +
                '<button class="action-btn primary" id="sxUniversalPastebackClipboard" type="button">Paste receipt from clipboard</button>' +
                '<details class="sx-pasteback-fallback" id="sxUniversalPastebackFallback"><summary>Paste by hand</summary>' +
                '<textarea id="sxUniversalPastebackText" rows="12" style="width:100%" placeholder="Paste the whole reply, receipt blocks included"></textarea></details>' +
                '<p id="sxUniversalPastebackStatus" role="status"></p><div id="sxUniversalPastebackGo"></div></div>';
            document.body.appendChild(dlg);
            dlg.querySelector(".close-btn").addEventListener("click", function () { dlg.close(); });
            dlg.querySelector("#sxUniversalPastebackClipboard").addEventListener("click", function () {
                sxClipboardPasteReceipt(dlg.querySelector("#sxUniversalPastebackStatus"),
                    dlg.querySelector("#sxUniversalPastebackGo"),
                    dlg.querySelector("#sxUniversalPastebackFallback"));
            });
            dlg.querySelector("#sxUniversalPastebackText").addEventListener("input", function () {
                // Name resolution lives in sxHandleRatingPaste
                // (2026-12-13): a receipt PROFILE name matching no
                // loaded profile becomes a new profile at the Hot
                // List door instead of silently filing under "You".
                sxHandleRatingPaste(this.value, [], dlg.querySelector("#sxUniversalPastebackGo"),
                    dlg.querySelector("#sxUniversalPastebackStatus"), null);
            });
        }
        if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
    }
    // Clipboard-first paste-back (owner ruling 2026-12-14): the
    // main button reads the clipboard; incompatible surfaces
    // (no readText, permission denied, empty) error plainly and
    // open the text-field fallback behind its disclosure triangle.
    function sxClipboardPasteReceipt(statusEl, goEl, fallbackEl) {
        function fail() {
            var msg = "No receipt found on the clipboard.";
            if (typeof sxShowStatusToast === "function")
                sxShowStatusToast(msg, { duration: 3500 });
            else if (statusEl) statusEl.textContent = msg;
            return false;
        }
        if (typeof navigator === "undefined" || !navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
            return Promise.resolve(fail());
        }
        return navigator.clipboard.readText().then(function (text) {
            if (!text || !String(text).trim()) return fail();
            var res = sxHandleRatingPaste(String(text), [], goEl, statusEl, null);
            if (res && !res.applied && !(res.profiles && Object.keys(res.profiles).length)) {
                return fail();
            }
            return true;
        }, function () {
            return fail();
        });
    }
    // Copy/paste fields app-wide live behind disclosure triangles
    // (owner ruling 2026-12-14): the main clipboard buttons stay
    // present; the big text fields take no real estate until
    // opened. Runtime wrap so every surface gets it uniformly.
    var __sxCopyPasteFieldIds = [
        "cartographyLookbackPrompt", "cartographyPaste",
        "interviewMePrompt", "interviewMePaste",
        "scenePromptText", "scribeIllustrationPaste",
        "setterResponsePaste", "stewardImportInput",
        "negGuideOutputText", "gwGuideInput",
        "layoutPasteText", "converterInput"
    ];
    function sxWrapCopyPasteFields() {
        if (typeof document === "undefined") return;
        __sxCopyPasteFieldIds.forEach(function (id) {
            var el = document.getElementById(id);
            if (!el || el.dataset.sxDisclosureWrapped) return;
            if (el.closest && el.closest("details.sx-copypaste-disclosure")) { el.dataset.sxDisclosureWrapped = "1"; return; }
            if (!el.parentNode) return;
            // Late-load safety (2026-12-22 surface packs): this
            // used to run at boot, before anyone touched the
            // fields. Now the talk pack can land mid-session, so
            // wrapping must not hide a field already holding text
            // or drop the focus/selection of the field in use —
            // the disclosure starts open in both cases and focus
            // is restored after the move.
            var wasFocused = document.activeElement === el;
            var selStart = null, selEnd = null;
            if (wasFocused) {
                try { selStart = el.selectionStart; selEnd = el.selectionEnd; } catch (e) { selStart = selEnd = null; }
            }
            var details = document.createElement("details");
            details.className = "sx-copypaste-disclosure";
            if (wasFocused || (el.value && String(el.value).trim())) details.open = true;
            var summary = document.createElement("summary");
            summary.textContent = el.readOnly ? "Show prompt text" : "Paste / edit text by hand";
            el.parentNode.insertBefore(details, el);
            details.appendChild(summary);
            details.appendChild(el);
            el.dataset.sxDisclosureWrapped = "1";
            if (wasFocused && typeof el.focus === "function") {
                try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
                if (selStart !== null && typeof el.setSelectionRange === "function") {
                    try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* selection is best-effort */ }
                }
            }
        });
    }
    function sxInstallUniversalPastebackDoor() {
        // View-picker door (owner, 2026-12-14): no full Paste back
        // button takes header or Hot List screen space. "Paste back"
        // is listed plainly in the view picker under Map & Rate
        // (static item in 09-tail.html); this wires that item, and
        // recreates it in the same spot only if a shell lacks it.
        var menu = document.getElementById("viewNavMenu");
        if (!menu) return;
        var btn = document.getElementById("sxUniversalPastebackItem");
        if (!btn) {
            btn = document.createElement("button");
            btn.type = "button"; btn.id = "sxUniversalPastebackItem"; btn.className = "view-nav-item";
            btn.setAttribute("role", "menuitem");
            btn.innerHTML = '<span class="view-nav-text"><strong>Paste back</strong><small>Paste a receipt → On Deck</small></span>';
            var hypermapItem = menu.querySelector('[data-view-target="map"]');
            if (hypermapItem) menu.insertBefore(btn, hypermapItem);
            else menu.appendChild(btn);
        }
        if (!btn.dataset.sxPastebackWired) {
            btn.dataset.sxPastebackWired = "1";
            btn.addEventListener("click", function () { menu.hidden = true; sxOpenUniversalPasteback(); });
        }
        // Hot List clipboard button (2026-12-14, supersedes
        // view-picker-only placement): main button present on the
        // live Hot List; fallback field behind disclosure.
        var hotBtn = document.getElementById("sxHotListPastebackBtn");
        if (hotBtn && !hotBtn.dataset.sxPastebackWired) {
            hotBtn.dataset.sxPastebackWired = "1";
            var status = document.getElementById("sxHotListPastebackStatus");
            var go = document.getElementById("sxHotListPastebackGo");
            var fallback = document.getElementById("sxHotListPastebackFallback");
            var text = document.getElementById("sxHotListPastebackText");
            hotBtn.addEventListener("click", function () { sxClipboardPasteReceipt(status, go, fallback); });
            if (text) text.addEventListener("input", function () {
                sxHandleRatingPaste(text.value, [], go, status, null);
            });
        }
        sxWrapCopyPasteFields();
    }
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sxInstallUniversalPastebackDoor);
        else sxInstallUniversalPastebackDoor();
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
            && prev.operation === (ctx.operation || "exploration")
            && prev.kind === (ctx.kind || "discussion");
        var context = {
            skinId: ctx.skinId || skin.id || "",
            skinName: ctx.skinName || skin.name || "",
            topicIds: topicIds,
            archetypeIds: archetypeIds.filter(function (id) { return !!ref.ratings[id]; }),
            operation: ctx.operation || "exploration",
            mode: (ctx.operation && ctx.operation !== "exploration") ? "explore_each_other" : "co_explore",
            kind: ctx.kind || "discussion",
            outline: ctx.outline || (sameSelection && prev ? prev.outline || "" : ""),
            illustration: ctx.illustration || (sameSelection && prev ? prev.illustration || "" : "")
        };
        SX.sxMapTalkContext = context;
        return context;
    }

    // Start the default zero-profile selection for direct entry
    // (owner ruling 2026-12-09): the whole map — all the skin's
    // topics, all the map's archetype voices, Co-explore mode,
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
            operation: "exploration",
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
            return SexcapadesRuntime.Storage.local.get(SX_RATING_YOU_KEY) || null;
        } catch (e) { return null; }
    }
    function sxRatingYouProfileIdSet(id) {
        try {
            if (typeof localStorage === "undefined") return;
            if (id) SexcapadesRuntime.Storage.local.set(SX_RATING_YOU_KEY, id);
            else SexcapadesRuntime.Storage.local.remove(SX_RATING_YOU_KEY);
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:482", e); }
    }

    // The person's profile ratings + notes, as a SHARE- AND
    // VEIL-FILTERED view (privacy fix 2026-12-11). This record feeds
    // prompt assembly (the known-position block) and talk ordering
    // (settled topics), both of which leave the device in a prompt,
    // so it must never carry raw profile data: ratings only for
    // topics that pass the person's Veil, notes only the explicitly
    // shared strings on Veil-passing topics. A private string, a
    // Veiled rating, and a Veiled topic's label/id therefore never
    // reach a prompt, and private/Veiled existence cannot leak
    // through settled ordering either. Fail-closed: without the
    // Veil predicate or the shared-string reader, nothing is
    // carried. Guarded: no store, no "You" profile, or a "You" id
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
            var passesVeil = (typeof window !== "undefined") ? window.__sxTopicPassesVeil : null;
            var sharedStrings = (window.SX && typeof window.SX.sxSharedNoteStrings === "function") ? window.SX.sxSharedNoteStrings : null;
            if (typeof passesVeil !== "function" || !sharedStrings) return out;
            var st = (window.SX && window.SX.State) || null;
            var rawRatings = {};
            if (st && typeof st.getRatings === "function") rawRatings = st.getRatings(pid) || {};
            else if (typeof store.getRatings === "function") rawRatings = store.getRatings(pid) || {};
            else if (typeof store.getRating === "function") {
                sxMapTalkTopics().forEach(function (t) {
                    var r = store.getRating(pid, t.id);
                    if (r) rawRatings[t.id] = r;
                });
            }
            Object.keys(rawRatings || {}).forEach(function (tid) {
                if (passesVeil(tid, pid)) out.ratings[tid] = rawRatings[tid];
            });
            // Notes live on SX.State; the Store read never worked.
            // Only the shared strings travel, and only on topics
            // that pass the Veil.
            var rawNotes = {};
            if (st && typeof st.getNotes === "function") rawNotes = st.getNotes(pid) || {};
            else if (typeof store.getNotes === "function") rawNotes = store.getNotes(pid) || {};
            Object.keys(rawNotes || {}).forEach(function (tid) {
                if (!passesVeil(tid, pid)) return;
                var shared = sharedStrings(pid, tid);
                if (shared && shared.length) out.notes[tid] = shared;
            });
        } catch (e) { out.ratings = {}; out.notes = {}; }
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
                // Notes are arrays of strings: any non-empty element
                // settles the topic (an array's .text is undefined, so
                // the object branch below never fired for them).
                else if (Array.isArray(note) && note.some(function (n) { return typeof n === "string" && n.trim(); })) settled.add(tid);
                else if (note && typeof note === "object" && String(note.text || "").trim()) settled.add(tid);
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:582", e); }
        return settled;
    }

    // Talk order: First Ladder rank, with settled topics moved after
    // the live ones (ladder order inside each group). Unranked topics
    // go after ranked ones. Input order is the stable tie-break.
    // Topics already discussed with this person (per-person
    // conversation history, 2026-12-13): ordering only, Veil-
    // filtered fail-closed, never prompt content and never a
    // rating — a discussed topic with no rating is still no
    // position. A new person has no entries, so their skeleton
    // order is untouched.
    function sxMapTalkDiscussedTopicIds() {
        var discussed = new Set();
        try {
            var rec = sxMapTalkPersonRecord();
            if (!rec.profileId) return discussed;
            var passesVeil = (typeof window !== "undefined") ? window.__sxTopicPassesVeil : null;
            if (typeof passesVeil !== "function") return discussed;
            var store = (typeof window !== "undefined") ? window.__sxConversationHistory : null;
            var hist = store && store[rec.profileId];
            (hist && Array.isArray(hist.entries) ? hist.entries : []).forEach(function (en) {
                if (en && en.topic && passesVeil(en.topic, rec.profileId)) discussed.add(en.topic);
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:607", e); }
        return discussed;
    }
    function sxMapTalkOrderItems(items) {
        var rank = sxMapTalkLadderRankMap();
        var settled = sxMapTalkSettledTopicIds();
        var discussed = sxMapTalkDiscussedTopicIds();
        return (items || []).map(function (it, i) { return { it: it, i: i }; }).sort(function (a, b) {
            var sa = settled.has(a.it.id) ? 1 : 0, sb = settled.has(b.it.id) ? 1 : 0;
            if (sa !== sb) return sa - sb;
            var da = discussed.has(a.it.id) ? 1 : 0, db = discussed.has(b.it.id) ? 1 : 0;
            if (da !== db) return da - db;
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
    // ratings. Built only from the share- and Veil-filtered person
    // record (sxMapTalkPersonRecord), in First Ladder order; nothing
    // invented. A Veiled topic gets no line at all — no rating, no
    // note text, no reason weights, and no label/id preview. Returns
    // "" when there is nothing (a fresh visitor): the AI then
    // predicts from the talk alone and marks its confidence in the
    // reason.
    function sxMapTalkKnownPositionsBlock(topicIds) {
        var rec = sxMapTalkPersonRecord();
        if (!rec.profileId) return "";
        var passesVeil = (typeof window !== "undefined") ? window.__sxTopicPassesVeil : null;
        if (typeof passesVeil !== "function") return "";
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        var lines = [];
        sxMapTalkLadderRatingOrder(topicIds || []).forEach(function (tid) {
            if (!passesVeil(tid, rec.profileId)) return;
            var rating = (rec.ratings || {})[tid];
            var note = (rec.notes || {})[tid];
            var bits = [];
            var vals = sxMapTalkRatingValues(rating);
            if (vals.length) {
                var parts = [];
                // Flank objects are labelled (advocacy / receptivity,
                // give / receive) so the forecast starts from
                // distinguishable flanks; flat keys mirror advocacy
                // (give), so they are skipped when that object is
                // present rather than repeated unlabelled.
                var hasAdvObj = rating && ((rating.advocacy && typeof rating.advocacy === "object") || (rating.give && typeof rating.give === "object"));
                Object.keys(rating || {}).forEach(function (k) {
                    var v = rating[k];
                    if (typeof v === "number" && Number.isFinite(v)) { if (!hasAdvObj) parts.push(k + " " + (v > 0 ? "+" : "") + v); }
                    else if (v && typeof v === "object") {
                        var sub = [];
                        Object.keys(v).forEach(function (k2) {
                            if (typeof v[k2] === "number" && Number.isFinite(v[k2])) sub.push(k2 + " " + (v[k2] > 0 ? "+" : "") + v[k2]);
                        });
                        if (sub.length) parts.push(k + ": " + sub.join(", "));
                    }
                });
                if (parts.length) bits.push("recorded rating: " + parts.join(", "));
            }
            var noteText = typeof note === "string" ? note : (Array.isArray(note) ? note.filter(function (n) { return typeof n === "string" && n.trim(); }).join("; ") : (note && typeof note === "object" ? String(note.text || "") : ""));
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
                        // By reference (2026-12-12): the reason text
                        // lives once in the FULL MAP appendix under
                        // this id; repeating it here per weight is
                        // the map repeated. Unknown ids (no appendix
                        // entry) keep their text so nothing is lost.
                        var info = lookup[rid];
                        var label = info ? rid : "\"" + String(rid).replace(/\s+/g, " ").trim().slice(0, 120) + "\"";
                        wbits.push(label + " " + (w.weight > 0 ? "+" : "") + w.weight + " (" + (w.source === "steward-stated" ? "stated" : "inferred") + ")");
                    });
                    if (wbits.length) bits.push("reason weights: " + wbits.join("; "));
                }
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:708", e); }
            if (bits.length) lines.push("- [" + tid + "]: " + bits.join("; "));
        });
        // Future questions from earlier conversations (2026-12-14):
        // the portable seeds the last conversation left. Surface
        // them so this AI opens from them instead of starting cold.
        try {
            var hist = (typeof window !== "undefined" && window.__sxConversationHistory) ? window.__sxConversationHistory[rec.profileId] : null;
            var fqs = hist && Array.isArray(hist.futureQuestions) ? hist.futureQuestions : [];
            var beats = hist && Array.isArray(hist.storyBeats) ? hist.storyBeats.slice(-8) : [];
            beats.forEach(function (b) {
                if (!passesVeil(b.topic, rec.profileId)) return;
                lines.push("- story beat [" + b.topic + "] " + b.at.slice(0,10) + ": " + b.beat + (b.choice ? " — chose: " + b.choice : "") + (b.correction ? " — corrected: " + b.correction : ""));
            });
            fqs.forEach(function (q) {
                if (!q || !passesVeil(q.topic, rec.profileId)) return;
                lines.push("- future question [" + q.topic + "]: " + q.question);
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:721", e); }
        if (!lines.length) return "";
        return ["WHAT THIS PERSON HAS ALREADY SAID — inference material. Use it to judge which questions are settled for this person (a firm position, no live tension) and as the starting point for predicting their post-indaba positions — a starting point, never a predetermined outcome. Future questions listed here are where earlier conversations deliberately left off: take them up when the talk reaches their ground, or open from one. Never quote it as the talk, and never treat a missing entry as a position: no rating means no position, not neutral. Notes here are to be used, not merely carried: open from them, test whether they still hold, and encode what the talk establishes about them as structured reason ids/weights where a recorded reason matches."].concat(lines).join("\n");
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
        // By reference (2026-12-12 ruling: the map is not repeated):
        // when the FULL MAP appendix rides in the prompt, every
        // reason already appears there once, under its stable id.
        // Listing id + shortened text again here repeated the map
        // (213K chars on Sex). Cite the appendix instead. Without
        // an appendix (catalog unavailable), the full list below is
        // the only copy and stays.
        var appendix = "";
        try { appendix = (typeof SX.sxFullMapAppendixText === "function" ? SX.sxFullMapAppendixText() : "") || ""; } catch (e) { appendix = ""; }
        if (appendix) {
            return (typeof SX.sxReasonIdsCiteText === "function") ? SX.sxReasonIdsCiteText() : "";
        }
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

