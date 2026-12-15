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

    // Full map in the discussion prompt (2026-12-12, owner ruling):
    // every topic on the map rides in the prompt every time — name,
    // question, poles, reasons — not only the rated or selected
    // parts. With more than one profile the indaba seeks agreement
    // across the whole map; with one profile, listening can deepen
    // the reasons for their own poles or grow receptivity to other
    // poles; rating through discussion needs the unrated territory
    // present. Compact lines only: no layout geometry, no sample
    // ratings, no sources or statistics bulk. One canonical builder,
    // shared by the Scribe discussion composer and the cartography
    // look-back. Returns "" when the skin catalog is unavailable, so
    // a prompt without it is unchanged rather than broken. Cached
    // per skin: the appendix is the largest block in the prompt and
    // rebuilding it per compose is waste.
    var sxFullMapCache = { key: "", text: "" };
    function sxFullMapAppendixText() {
        try {
            var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
            if (!Array.isArray(catalog) || !catalog.length) return "";
            var research = (typeof window !== "undefined" && window.SX) ? window.SX.SX_TOPIC_RESEARCH : null;
            var skinId = activeSkinId();
            var cacheKey = skinId + "|" + catalog.length + "|" + (research ? Object.keys(research).length : 0);
            if (sxFullMapCache.key === cacheKey && sxFullMapCache.text) return sxFullMapCache.text;
            var clean = function (x) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim(); };
            var lines = ["FULL MAP — EVERY TOPIC ON THIS MAP (name, question, poles, and the recorded reasons for each pole, each reason carrying its stable reason id in brackets; research context, not any participant's testimony. The map is stated once here — voice positions elsewhere in this prompt reference these topic and reason ids instead of repeating the map):"];
            var lastBranch = null;
            catalog.forEach(function (t) {
                if (t.branch && t.branch !== lastBranch) { lines.push("## " + t.branch); lastBranch = t.branch; }
                var q = clean(t.question);
                var lineMark = t.widget === "trilinear-line"
                    ? " (line topic — one spectrum position; predict with line@advocacy=value and/or line@receptivity=value, never the named spectrum poles below)"
                    : (t.type === "single" || t.widget === "monopole-slider")
                    ? " (single topic — one pole, labelled \"this appeals\" at the end of its line; predict with " + (((t.poles && t.poles[0] && t.poles[0].key && t.poles[0].key !== "self") ? t.poles[0].key : "this-appeals")) + "@advocacy=value and/or " + (((t.poles && t.poles[0] && t.poles[0].key && t.poles[0].key !== "self") ? t.poles[0].key : "this-appeals")) + "@receptivity=value — leaning toward the pole means this appeals more; never give/receive on a single topic)"
                    : "";
                lines.push("- " + t.name + " [" + t.id + "]" + lineMark + (q ? ": " + q : ""));
                var res = (research && research[t.id]) || {};
                var poleRows = [];
                if (Array.isArray(t.poles) && t.poles.length) {
                    t.poles.forEach(function (pl) { poleRows.push({ key: pl.key, label: pl.label || pl.key }); });
                } else if (t.type === "give_receive" || res.give || res.receive) {
                    poleRows.push({ key: "give", label: t.giveLabel || "give" });
                    poleRows.push({ key: "receive", label: t.receiveLabel || "receive" });
                } else if (res.self) {
                    poleRows.push({ key: "self", label: "this appeals" });
                }
                // Any research pole the catalog did not name still
                // carries reasons the discussion may need.
                Object.keys(res).forEach(function (k) {
                    if (!poleRows.some(function (r) { return r.key === k; })) poleRows.push({ key: k, label: k });
                });
                poleRows.forEach(function (row) {
                    var r = res[row.key] || {};
                    var reasons = [];
                    if (Array.isArray(r.reasonList)) {
                        r.reasonList.forEach(function (x) {
                            if (x && x.text) reasons.push((x.id ? "[" + x.id + "] " : "") + clean(x.text));
                        });
                    }
                    if (!reasons.length && r.reasons) reasons.push(clean(r.reasons));
                    // Statistic / movement condition are NOT here:
                    // they ride once per encounter-core topic in the
                    // compact voice block's research line, at the
                    // scope they had before (held/rejected poles of
                    // core topics), so the appendix stays the lean
                    // map stated once.
                    var body = reasons.join("; ");
                    lines.push("  - " + (row.key === "self" ? "this-appeals" : row.key) + " (" + row.label + ")" + (body ? ": " + body : ""));
                });
            });
            var text = lines.join("\n");
            sxFullMapCache = { key: cacheKey, text: text };
            return text;
        } catch (e) {
            if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("full-map-appendix", e);
            return "";
        }
    }

    // The standing instruction that travels with the appendix, one
    // wording for every surface that carries the full map.
    function sxFullMapInstructionText() {
        return "FULL MAP PROVIDED: the appendix at the end of this prompt lists every topic on this map — its question, its poles, and the recorded reasons for each pole with their reason ids — not only the topics already rated or selected. The map is stated once, in the appendix; positions elsewhere in this prompt reference its topic and reason ids rather than repeating it. The discussion may range over any topic on the map: with more than one profile, agreement is sought across the whole map; with one profile, listening may deepen the reasons for their own poles or grow receptivity to other poles. Predicted ratings may cover any topic actually discussed, including topics nobody has rated yet. A topic merely present in the appendix but not discussed gets no predicted line — presence is not a position, and silence is not a position either.";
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
    // Sentinel sessions -> the Setter/Sentinel question list.
    function sxRatingWidgetInstructionText(surface) {
        var place = surface === "ondeck" ? "On Deck"
            : surface === "sentinel" ? "the Scene Setter / Scene Sentinel question list"
            : "the Hot List";
        var open = surface === "ondeck"
            ? "- The person pastes your receipt back into the app when the conversation closes. Explicit and inferred ratings then apply automatically, with a visible before-to-after movement log and one-tap undo per topic or for the whole batch; only lines you mark uncertain wait On Deck for their decision. They do not rate by hand to make this work — rating is your job, from what they say."
            : surface === "sentinel"
            ? "- Scene Sentinel may be open in a second browser tab beside this conversation, its question list naming every topic for this session in order. It is a companion surface, not homework: do not send anyone there to rate by hand. You infer the ratings from the conversation and return them in the receipt."
            : "- The Hot List may be open in a second browser tab beside this conversation, but it is a companion surface, not homework: do not send the person there to rate by hand, topic by topic. You infer the ratings from what they say and return them in the receipt; they just talk.";
        return [
            "CONVERSATION FIRST — this conversation is the instrument; " + place + " is only where the receipt lands:",
            open,
            "- When the discussion takes up a topic, name it exactly as " + place + " names it, so the receipt and the map agree on what was discussed. Then keep talking: never pause the conversation to have a rating set or confirmed by hand, and never make the person do the rating work. Archetype and sample voices are not profile people and rate nothing.",
            "- Infer positions as you go and keep your own running account of them. You may reflect an inference back in plain words when it helps the talk (\"it sounds like...\"), and their correction in conversation is the confirmation — but do not stop for a numeric sign-off on each topic, and do not move on with an inference their own words contradicted.",
            "- At the end, return the predicted/inferred ratings in the paste-back receipt block, in the same grammar as predicted ratings, attributed to each person under their own PROFILE line where the receipt carries one section per person. Mark values the person set by hand as set by hand in the reason field, distinct from pure inference; a hand-set value replaces your inference for that person on that topic. Appetites ride in the grammar itself, never in the reason text: appetite@advocacy=value and appetite@receptivity=value beside the leaning assignments (appetite@give=value and appetite@receive=value on a give/receive topic). On a single topic there is one pole, labelled \"this appeals\" — this-appeals@advocacy=value and this-appeals@receptivity=value — never give/receive.",
            "- Momentum is yours to keep: have the next topic and question ready, and the moment one thread settles, carry the conversation into the next aspect of the map in the same breath — no dead air, no recap standing between the person and the next real question, and no wrapping up on your own initiative."
        ].join("\n");
    }

    // ---- Deprecated library-frame surfacing, kept for reference ----
    // // Live rating-widget surfacing (2026-12-12, owner order): while
    // // a topic is being discussed, the AI surfaces that topic's
    // // rating widget from the server-side widget library — one copy
    // // of every widget at widgets/all.html, served by reference:
    // // the AI supplies only the topic identity (skin + topic id in
    // // the anchor) and the seeded values, and the page itself
    // // populates the form (poles, question, hovertips) from the
    // // skin data in the app's exact wording. One widget per loaded
    // // profile person per topic (2026-12-12, owner order — made
    // // explicit): each seeded from that person's recorded rating,
    // // labeled with their name, confirmed or adjusted by that
    // // person before the conversation moves on. An inferred or
    // // revised position for a person is re-surfaced on their
    // // widget updated live, with the confirmation asked, before
    // // the next topic. Archetype/sample voices are not profile
    // // people and get no widget. Zero profiles: one widget.
    // // Widget-confirmed values ride the existing paste-back
    // // receipt, marked confirmed by hand in the reason field — no
    // // grammar change. One wording for Scribe discussion, map
    // // talk, cartography and the Setter discussion plans; play
    // // guide and readable version never carry it.
    // function sxRatingWidgetInstructionText() {
    //     var skin = activeSkinId() || "questcapades";
    //     return [
    //         "LIVE RATING WIDGET — surface one widget per loaded profile person for the topic under discussion, and collect each person's rating before moving on:",
    //         "- When the discussion takes up a topic, surface that topic's rating widget before leaving the topic — one widget for EACH loaded profile person, each labeled with that person's name so the widgets are distinguishable, served from the widget library by reference: render a frame (iframe or your surface's artifact equivalent) pointing at https://capades.io/widgets/all.html?adv=<advocacy leaning>&rec=<receptivity leaning>&advApp=<advocacy appetite>&recApp=<receptivity appetite>#" + skin + "/<topic-id> — for example <iframe src=\"https://capades.io/widgets/all.html?adv=-60&rec=5&advApp=-60&recApp=5#" + skin + "/xqu0076\" style=\"width:100%;height:760px;border:0\" title=\"Rating widget\"></iframe>. You supply only the topic identity and the seeded values; the form fills itself — poles, question and hovertips populate from the map data, so never transcribe them. Seed each person's widget with THAT person's existing rating on that topic where one is recorded; where none is recorded for them, seed the position you infer for them, or 0 where you infer none. With no profile loaded, surface a single widget seeded from your inferred position, or 0. Archetype and sample voices are not profile people: surface no widget for them and collect no widget rating for them.",
    //         "- If you infer or revise a position for a person during the discussion, re-surface THAT person's widget updated live with the inferred values BEFORE the conversation moves to the next topic, and ask that person to confirm or adjust it on their widget. Each person confirms or adjusts only their own widget. Their confirmation — or the values they set by hand — is the rating you collect for them on that topic; do not move on with an unconfirmed inference where the person is present to confirm it.",
    //         "- Collect every person's widget-confirmed rating and submit it at the end in the paste-back receipt block, in the same grammar as predicted ratings, attributed to that person — under their own PROFILE line where the receipt carries one section per person. Mark widget-confirmed lines in the reason field as set by hand, so they are distinct from pure inference; a value a person adjusted on their widget replaces your inference for that person on that topic. The widget's appetites ride in the grammar itself, never in the reason text: appetite@advocacy=value and appetite@receptivity=value beside the leaning assignments (appetite@give=value and appetite@receive=value on a give/receive topic). On a single topic there is one pole, labelled \"this appeals\" — this-appeals@advocacy=value and this-appeals@receptivity=value — never give/receive. The form hides its receipt block and numbers row: each person presses Copy receipt on their widget and pastes the receipt in the chat (or confirms the values there) — collect exactly what the receipt carries.",
    //         "- Confirmation picks up immediately: have the next topic and question pre-queued before you surface each widget, and the moment the person confirms, proceed straight to that next topic or question in the same breath — no dead air, no re-asking what they just confirmed, no recap standing between the confirmation and the next question.",
    //         "- If this chat surface cannot render frames, do not block the conversation on rendering: state each person's values in text under their name, ask each person to confirm or correct their own, and collect the confirmed values the same way."
    //     ].join("\n");
    // }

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
        var dlg = document.getElementById("sxUniversalPastebackDialog");
        if (!dlg) {
            dlg = document.createElement("dialog");
            dlg.id = "sxUniversalPastebackDialog";
            dlg.innerHTML = '<div class="dialog-head"><div><h2>Paste back a receipt</h2></div>' +
                '<button aria-label="Close paste-back" class="close-btn" type="button">×</button></div>' +
                '<div class="dialog-body"><p class="dialog-lead">Paste any Flexcapades receipt here — from Scene Setter, Scene Scribe, Scene Sentinel, Interview Me, cartography, or map talk. "Explicit and inferred ratings apply at once with a movement log and undo On Deck; only uncertain lines wait for your decision. Your pasted text stays here untouched.</p>' +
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
        function fail(msg) {
            if (statusEl) statusEl.textContent = msg + " Paste by hand below instead.";
            if (fallbackEl) fallbackEl.open = true;
            var ta = fallbackEl ? fallbackEl.querySelector("textarea") : null;
            if (ta) ta.focus();
            return false;
        }
        if (typeof navigator === "undefined" || !navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
            return Promise.resolve(fail("This browser surface cannot read the clipboard."));
        }
        return navigator.clipboard.readText().then(function (text) {
            if (!text || !String(text).trim()) return fail("The clipboard is empty — copy the receipt first.");
            var res = sxHandleRatingPaste(String(text), [], goEl, statusEl, null);
            if (res && !res.applied && !(res.profiles && Object.keys(res.profiles).length)) {
                return fail("No receipt found on the clipboard.");
            }
            return true;
        }, function () {
            return fail("Clipboard reading was blocked or is not supported here.");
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
            var details = document.createElement("details");
            details.className = "sx-copypaste-disclosure";
            var summary = document.createElement("summary");
            summary.textContent = el.readOnly ? "Show prompt text" : "Paste / edit text by hand";
            el.parentNode.insertBefore(details, el);
            details.appendChild(summary);
            details.appendChild(el);
            el.dataset.sxDisclosureWrapped = "1";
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
        } catch (e) {}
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
        } catch (e) {}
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
            } catch (e) {}
            if (bits.length) lines.push("- [" + tid + "]: " + bits.join("; "));
        });
        // Future questions from earlier conversations (2026-12-14):
        // the portable seeds the last conversation left. Surface
        // them so this AI opens from them instead of starting cold.
        try {
            var hist = (typeof window !== "undefined" && window.__sxConversationHistory) ? window.__sxConversationHistory[rec.profileId] : null;
            var fqs = hist && Array.isArray(hist.futureQuestions) ? hist.futureQuestions : [];
            fqs.forEach(function (q) {
                if (!q || !passesVeil(q.topic, rec.profileId)) return;
                lines.push("- future question [" + q.topic + "]: " + q.question);
            });
        } catch (e) {}
        if (!lines.length) return "";
        return ["WHAT THIS PERSON HAS ALREADY SAID — inference material. Use it to judge which questions are settled for this person (a firm position, no live tension) and as the starting point for predicting their post-indaba positions — a starting point, never a predetermined outcome. Future questions listed here are where earlier conversations deliberately left off: take them up when the talk reaches their ground, or open from one. Never quote it as the talk, and never treat a missing entry as a position: no rating means no position, not neutral. Notes here are to be used, not merely carried: open from them, test whether they still hold, and encode what the talk establishes about them as structured reason ids/weights where a recorded reason matches."].concat(lines).join("\n");
    }

    // The predicted-ratings instruction, shared by the Setter outline
    // and the Scribe narration so both ask for the same block. The
    // AI's single response carries the talk PLUS this block; the app
    // parses it from the one paste-back. topicIds arrive in First
    // Ladder order (the rating order).
    // The prediction principle (owner feedback 2026-12-12): a
    // prediction forecasts the person's likely post-indaba
    // position; it does not reproduce the ratings they came in
    // with. Advocacy is endorsement-gated; receptivity,
    // appreciation, uncertainty and reason weights are forecast
    // genuinely from what the person expressed. Silence gets no
    // prediction at all — the topic waits to be rated manually.
    // Shared verbatim by the single- and multi-person forms.
    function sxPredictionPrincipleLines() {
        return [
            "- Predict, do not reproduce: forecast this person's likely position after the indaba, not a copy of the ratings they came in with. Their existing ratings are the starting point for the prediction, never a predetermined outcome.",
            "- Weigh five things: advocacy — the strength and direction of their existing convictions; receptivity — their openness to alternative perspectives, which by itself never means acceptance; discovery — the significance of the insights, connections, tensions and reframings the indaba developed; compatibility — whether a new perspective can enrich an existing conviction without displacing it; and persuasiveness — the substance and relevance of the reasoning presented, never merely which positions were advocated or received airtime.",
            "- A position does not become more persuasive merely because it was advocated, and a strongly held position is not immune to reconsideration. Predicted movement may be a strengthened conviction, weakened opposition, greater appreciation of a complementary perspective, greater uncertainty, or no change whatsoever. An indaba that changes nothing can be as valuable as one that transforms understanding: predict the potential effect of shared discovery, never manufacture agreement or reward persuasion.",
            "- Advocacy moves only on explicit endorsement: predict a changed advocacy value only where the person explicitly endorsed that position during the discussion. Without explicit endorsement, predicted advocacy stays at their existing rating — discovery, appreciation and uncertainty do not move it. Advocacy values are written explicitly as pole@advocacy=value, so openness alone never moves them; forecast receptivity numerically as pole@receptivity=value, and name appreciation and uncertainty in the reason line.",
            "- Never manufacture a change of mind: do not report movement as fact that did not happen. A legitimate prediction is different — a provisional forecast of possible movement, grounded in the discussion, which the person confirms or rejects. Mark predicted movement as prediction in the reason, never as something they said.",
            "- Silence is not a position: a topic the person merely listened to — no opinion expressed, no pushback — gets no predicted line and no receptivity nudge; leave it for them to rate manually. The same holds for a topic never reached. Prediction applies where they expressed an opinion during the discussion; where that opinion is an explicit endorsement, advocacy may move in the prediction, and where it falls short of endorsement, forecast receptivity, appreciation, uncertainty and reason weights from what they said while advocacy stays put."
        ];
    }

    // Mentioned-but-unrated (owner report 2026-12-12): the talk's
    // scope (the prompt's topic list — with the full map in the
    // prompt, effectively every topic) must never imply a topic was
    // mentioned. Only topics the paste-back explicitly lists as
    // discussed-but-no-opinion count as mentioned; everything else
    // was simply never reached.
    function sxMentionedInstructionLines(multi) {
        return [
            "MENTIONED BUT NOT RATED — after the predicted-ratings block, add a second block delimited by <<<MENTIONED_START>>> and <<<MENTIONED_END>>> on their own lines, listing ONLY topics the discussion actually covered where " + (multi ? "that person" : "this person") + " expressed no opinion (merely listened, or the topic came up without a position): one topic-id per line" + (multi ? ", under a PROFILE: <name> line for the person who heard it without a position" : "") + ".",
            "- A topic that was never reached, or only sat in the prompt's topic list or the FULL MAP appendix, is NOT mentioned — do not list it. A topic with a predicted-ratings line is not listed here either. If nothing qualifies, write the two delimiter lines with nothing between them."
        ];
    }

    // Canonical pasteback contract (owner maintenance request
    // 2026-12-13): ONE text, generated here beside the parsers that
    // are its authoritative schema, prepended to every encounter
    // prompt that carries the ratings instruction (Setter, Scribe,
    // Sentinel/Steward, cartography, Interview Me, map talk).
    // Delimiters and grammar below are exactly what
    // sxParsePredictedRatings / sxParsePredictedReasons /
    // sxParsePredictedAnnotations / sxParseMentionedTopics accept.

    // Conversation direction (owner ruling 2026-12-14): AIs kept
    // cutting the conversation short and leaving the rating work
    // to the person by hand. The AI directs a natural, open-ended
    // conversation that flushes out the map; the person draws it
    // to a close; only then come questions for pondering and the
    // portable receipt. One canonical text, prepended wherever
    // the pasteback contract rides.
    function sxConversationDirectionInstruction() {
        return [
            "HOW TO RUN THIS CONVERSATION — you direct it; the person just talks:",
            "- Take the initiative. This is a natural, open-ended conversation whose work is to flush out this map and this person — not a quiz to finish, not a form to fill, and not a summary to deliver. You choose where to go next, follow the live thread into other aspects of the map, and open new ground on your own motion when a thread settles. Do not wait to be goaded into the next topic.",
            "- Do not cut it short. Never wrap up, summarise-and-close, offer a final verdict, or ask whether to continue merely because a topic settled, several topics are covered, or your reply is getting long. A settled topic is a doorway to the neighbouring ones — tensions, poles not yet heard, reasons not yet tested, topics their answers imply. Keep going until the person draws the conversation to a close; the ending is theirs, not yours.",
            "- Depth over coverage-count: pursue reasons, edge cases, what would move them, and where their positions pull against each other. Steelman every pole you voice. When they answer briefly, draw them out; when they range widely, follow and connect it back to the map. One real question at a time, and let their answer change your next question.",
            "- Reasons are matched, not paraphrased into notes. When the person explains a position, first search the FULL MAP appendix's recorded reasons for that topic and pole: if an existing reason says what they mean — even in different words — encode it as that structured reason id with a weight in REASON_WEIGHTS, so reasons compare across people and conversations. A free-text personal-reason annotation is only for what genuinely matches no existing reason; never file a self-written sentence where a recorded reason fits, and never force a match that distorts what they said.",
            "- Notes in this prompt are working material, not decoration. Where WHAT THIS PERSON HAS ALREADY SAID carries a note, use it: open from it, test whether it still holds, connect it to neighbouring topics, and let it shape your questions. If the conversation confirms, sharpens or supersedes a note, encode the outcome structurally where it matches a recorded reason (reason id + weight) and annotate only the unmatched remainder.",
            "- Rating is your job, never theirs. Do not ask the person to rate topics by hand, set numbers, open another tab to confirm each topic, or score themselves. Infer advocacy, receptivity, appetite and reason weights from what they actually say, keep a running account as you go, and reflect inferences back in plain words when the talk benefits. Their correction in conversation outranks your inference.",
            "- When the person draws the conversation to a close — and only then — do two things. First, offer questions for pondering: the live tensions, untested poles and would-move-if conditions this conversation surfaced, framed as questions they can sit with and as seeds for a future conversation, with any questions they add themselves. Second, produce the pasteback receipt below, including the FUTURE_QUESTIONS block carrying those pondering questions, so the next conversation — with you or a different AI — can pick up exactly where this one left off.",
            "- The receipt and the profile are the portable record between AIs: write them so a different AI, given only the updated profile and this receipt, knows what was established, what moved, what is still uncertain, and what to ask next. Nothing important may live only in this chat's memory."
        ].join("\n");
    }

    function sxPastebackContractInstruction(opts) {
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var names = people ? people.map(function (p) { return p.name; }) : [];
        var skinId = "";
        try { skinId = activeSkinId() || ""; } catch (e) {}
        return [
            "PASTEBACK CONTRACT — how discoveries return to Flexcapades (read before the encounter; produce this whenever a participant asks for a pasteback receipt, and at the end):",
            "- Map identification: the first line inside the ratings block is MAP: " + (skinId || "<skin-id from this prompt>") + " — exactly that skin id. A receipt naming a different map is rejected, never applied to the wrong map.",
            "- Profile identification: " + (names.length > 1 ? "each participant gets their own PROFILE: <name> section (" + names.join(", ") + ") in every block, so each person can review and import only their own discoveries; lines before the first PROFILE line belong to no one." : "one person here; ratings lines carry no name, reason-weight lines carry the name You, annotation lines carry no name.") + " Never attribute one person's discovery to another.",
            "- Blocks, each exactly once, delimiters on their own lines: <<<PREDICTED_RATINGS_START>>>...<<<PREDICTED_RATINGS_END>>> (ratings), <<<REASON_WEIGHTS_START>>>...<<<REASON_WEIGHTS_END>>> (existing reason weights), <<<ANNOTATIONS_START>>>...<<<ANNOTATIONS_END>>> (new personal reasons, notes, movement conditions), <<<MENTIONED_START>>>...<<<MENTIONED_END>>> (discussed, no opinion), <<<FUTURE_QUESTIONS_START>>>...<<<FUTURE_QUESTIONS_END>>> (questions for pondering / the next conversation). Nothing else goes inside a block. The blocks coexist with any scene guide in the same reply: keep them outside the guide's own structure, after it, so Scene Sentinel parses the guide and the receipt independently.",
            "- Ratings line: topic-id | assignments | basis: reason. Basis is exactly one of explicit: (the person stated the value or position in their own words), inferred: (your reasonable inference from their testimony — permitted, they need not set numbers by hand), set by hand (they set it on the widget/Hot List), or uncertain: (evidence is thin — say what is missing; an uncertain line is a question for confirmation, not a rating to apply blindly).",
            "- Assignments, integers -100..100, advocacy and receptivity independent — never infer receptivity merely from advocacy: named poles pole@advocacy=value and/or pole@receptivity=value; line topics only line@advocacy=value and/or line@receptivity=value; single topics this-appeals@advocacy=value and/or this-appeals@receptivity=value (or the named sole pole key); give/receive topics give=value and/or receive=value with no @advocacy/@receptivity. Appetite rides in the grammar: appetite@advocacy=value, appetite@receptivity=value, or appetite@give=value / appetite@receive=value — only where actually set or clearly testified.",
            "- Omitted means unchanged, never zero: leave out any value, topic, or flank the encounter did not establish; missing values must not become zeroes, and existing profile data is preserved unless your line proposes a supported update. Unchanged ratings need no line. A topic discussed with no opinion goes in MENTIONED, not ratings.",
            "- Existing reasons — match first, annotate last: name | R:<topic-id>:<pole-key>#<n> | weight | stated-or-inferred, weight integer -100..100 (+100 holds fully, -100 rejects, 0 leaves cold). When an explained position matches an existing pole reason in the appendix, encode that structured reason id and weight — that is what makes reasons comparable across people and AIs. Cite only reason ids from this prompt; never invent one, never force a distorting match, and never attribute a research reason without supporting testimony from that person.",
            "- New personal reasons (only where no existing pole reason matches what they explained — check the appendix first; a matched reason belongs in REASON_WEIGHTS, not here): an annotation line scoped to the pole it belongs to — topic-id | pole:<pole-key> | stated | personal reason: <their reason> — or topic scope topic-id | stated | personal reason: <their reason> where it belongs to the topic itself. Personal notes use the same forms without the prefix; movement conditions write would move if: <condition> as the annotation text. 255 characters or fewer per annotation.",
            "- Topics outside the encounter core: any topic in the FULL MAP appendix the discussion actually reached may carry lines in any block, same grammar; topics never reached get no lines.",
            "- Future questions: one line per question in the FUTURE_QUESTIONS block, topic-id | the question, under that person's PROFILE line where the receipt carries sections. These are the pondering questions from the close of the conversation — live tensions, untested poles, would-move-if conditions, and any the person added — recorded with the profile so the next conversation, with any AI, opens from them. A question with no single home topic uses the nearest topic it grew from.",
            "- How the receipt lands: explicit, inferred and set-by-hand lines apply automatically when the person pastes the receipt back — no manual rating, no per-topic confirmation drudgery. The app shows a before-to-after movement log with one-tap undo per topic or for the whole batch, so a wrong inference is reversed, not argued with. Only uncertain: lines wait On Deck for the person's decision, which is why uncertain must mean genuinely thin evidence, not caution. Write inferred lines as your best honest reading of their testimony; do not hedge a well-supported inference into uncertain, and do not dress a guess as inferred.",
            "- Privacy and Veil: values a participant has veiled or not shared are not yours to disclose to other participants or in a shared receipt — a person's section contains only what they said or confirmed in this encounter; when in doubt, put it only in that person's own section and mark it uncertain:.",
            "- Worked example (EXAMPLE ONLY — real ids/values from the encounter replace these):",
            "<<<PREDICTED_RATINGS_START>>>",
            "MAP: " + (skinId || "questcapades"),
            (names.length > 1 ? "PROFILE: " + names[0] : null),
            "xqu0016 | give=75, receive=90, appetite@give=60, appetite@receive=85 | explicit: wants to run and play high fantasy",
            "xpo0001 | support@advocacy=50, support@receptivity=65 | inferred: endorsed support, listened openly to critics",
            "xqu0076 | line@advocacy=-60, line@receptivity=5 | explicit: death should be costly but reversible",
            "xqu0030 | this-appeals@advocacy=38 | uncertain: liked the idea, no strength given",
            "<<<PREDICTED_RATINGS_END>>>",
            "<<<REASON_WEIGHTS_START>>>",
            (names.length > 1 ? names[0] : "You") + " | R:xqu0016:give#1 | 75 | stated",
            "<<<REASON_WEIGHTS_END>>>",
            "<<<ANNOTATIONS_START>>>",
            "xqu0016 | pole:give | stated | personal reason: building the world is the game for me",
            "xqu0076 | stated | would move if: resurrection had a real cost",
"<<<ANNOTATIONS_END>>>",
            "<<<FUTURE_QUESTIONS_START>>>",
            (names.length > 1 ? "PROFILE: " + names[0] : null),
            "xqu0076 | If resurrection cost a memory each time, would death feel costly enough?",
            "<<<FUTURE_QUESTIONS_END>>>"
        ].filter(Boolean).join("\n");
    }

    function sxPredictedRatingsInstruction(topicIds, opts) {
        var ids = sxMapTalkLadderRatingOrder(topicIds || []);
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var widgetLine = (opts && opts.widget === false) || typeof sxRatingWidgetInstructionText !== "function" ? "" : sxRatingWidgetInstructionText("ondeck");
        if (!multi) {
            return [
                (typeof sxConversationDirectionInstruction === "function" ? sxConversationDirectionInstruction() : ""),
                (typeof sxPastebackContractInstruction === "function" ? sxPastebackContractInstruction(opts) : ""),
                "PREDICTED RATINGS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<PREDICTED_RATINGS_START>>> and <<<PREDICTED_RATINGS_END>>> on their own lines. One line per question, in the order below, exactly:",
                "topic-id | pole@advocacy=value, pole@receptivity=value | reason",
                "Ratings ONLY count if they are inside that block, in that exact form. A rating written any other way — a list, bullets, a table, a paragraph — is lost: the app cannot read it and nothing is recorded.",
                "Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):",
                "<<<PREDICTED_RATINGS_START>>>",
                "xtr0000 | pole-a@advocacy=50, pole-b@advocacy=-20, pole-a@receptivity=65 | short reason grounded in what the person said",
                "xtr9999 | pole-a@advocacy=80 | short reason grounded in what the person said",
                "xtr1111 | line@advocacy=-60, line@receptivity=5, appetite@advocacy=-60, appetite@receptivity=5 | short reason grounded in what the person said",
                "xtr2222 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | set by hand",
                "xtr3333 | give=75, receive=90, appetite@give=-19, appetite@receive=9 | set by hand",
                "<<<PREDICTED_RATINGS_END>>>",
                "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
                "- pole is an assignment key for that topic's shape. On a named-pole topic, use each pole key exactly as shown in the appendix and recorded voices: pole@advocacy=value is your prediction of this person's advocacy rating on that pole after the indaba, and pole@receptivity=value is your prediction of their receptivity rating on that pole. On a topic the appendix marks as a line topic, the named rows are spectrum positions and reasons, not assignment keys: write only line@advocacy=value and/or line@receptivity=value for the one spectrum position on each flank, never a named spectrum pole. Every value is an integer from -100 to 100. A line may carry advocacy values, receptivity values, or both — receptivity is the flank a prediction can most legitimately write after listening, so forecast it numerically wherever the discussion bears on openness, even when advocacy stays put. On an activity map whose poles are give and receive, write give=value and receive=value; do not add @advocacy or @receptivity there. On a single topic there is one pole only, labelled \"this appeals\" in the appendix: write this-appeals@advocacy=value and/or this-appeals@receptivity=value — leaning toward the pole means this appeals more — and never give/receive on a single topic; where the appendix names that one pole differently, use its exact key in the same form, pole@advocacy=value.\n- appetite is each flank's intensity, carried in the grammar itself, never in the reason text: appetite@advocacy=value beside the advocacy assignments and appetite@receptivity=value beside the receptivity assignments, each an integer from -100 to 100; on a give/receive topic write appetite@give=value and appetite@receive=value. Write an appetite only where the widget or the discussion actually set one — an omitted appetite is derived, an invented one is a false rating.",
                "- reason is one short line naming the basis of the forecast: what this person said (quote or paraphrase it), whether they explicitly endorsed the position, and any predicted appreciation or uncertainty.",
                ...sxPredictionPrincipleLines(),
                "- A question this person has a firm position on (settled — visible in WHAT THIS PERSON HAS ALREADY SAID) is not opened with in the talk; that is about the questioning, not the prediction. For the prediction, the firm position is the starting point: advocacy stays there unless they explicitly endorse a move during the discussion, while receptivity, appreciation and uncertainty are forecast from what the indaba actually developed.",
                "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba positions here: this block is that look-back, not a first guess and not a copy of where they started.",
                "- Every question the person expressed an opinion on gets a line, including any topic from the FULL MAP appendix the discussion actually reached. A question they merely listened to, or never reached, gets no rating line — it waits as a future question for another conversation, never as manual homework. Do not add topics that were not discussed. Nothing else goes inside the block.",
                "- Explicit and inferred lines apply automatically on paste-back, under a movement log with undo; mark genuinely thin evidence uncertain: and only that waits for the person's decision. Do not ask the person to rate anything by hand to make this receipt work.",
                widgetLine,
                ...sxMentionedInstructionLines(false),
                "Questions, First Ladder order (the talk opens here; the FULL MAP appendix carries every other topic the discussion may range over): " + ids.join(", ")
            ].filter(Boolean).join("\n");
        }
        // More than one person in the conversation: the block carries
        // one PROFILE section per person, so the paste-back
        // attributes each prediction to the person who said it.
        var names = people.map(function (p) { return p.name; });
        return [
            (typeof sxConversationDirectionInstruction === "function" ? sxConversationDirectionInstruction() : ""),
            (typeof sxPastebackContractInstruction === "function" ? sxPastebackContractInstruction(opts) : ""),
            "PREDICTED RATINGS — return these with the talk, in one block:",
            "After the talk, add a machine-readable block delimited by <<<PREDICTED_RATINGS_START>>> and <<<PREDICTED_RATINGS_END>>> on their own lines. There is more than one person in this conversation: " + names.join(", ") + ". Give each person's predictions under their own PROFILE line, in this form:",
            "PROFILE: <name>",
            "topic-id | pole@advocacy=value, pole@receptivity=value | reason",
            "Ratings ONLY count if they are inside that block, in that exact form. A rating written any other way — a list, bullets, a table, a paragraph — is lost: the app cannot read it and nothing is recorded.",
            "Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):",
            "<<<PREDICTED_RATINGS_START>>>",
            "PROFILE: " + names[0],
            "xtr0000 | pole-a@advocacy=50, pole-b@advocacy=-20, pole-a@receptivity=65 | short reason grounded in what " + names[0] + " said",
            "PROFILE: " + names[1],
            "xtr9999 | pole-a@advocacy=80 | short reason grounded in what " + names[1] + " said",
            "xtr1111 | line@advocacy=-60, line@receptivity=5, appetite@advocacy=-60, appetite@receptivity=5 | short reason grounded in what " + names[1] + " said",
            "xtr2222 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | set by hand",
            "<<<PREDICTED_RATINGS_END>>>",
            "- PROFILE: <name> starts that person's predictions. Use the exact names above (" + names.join(", ") + "). Every person gets their own PROFILE section. Lines before the first PROFILE line belong to no one — do not write any.",
            "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
            "- pole is an assignment key for that topic's shape. On a named-pole topic, use each pole key exactly as shown in the appendix and recorded voices: pole@advocacy=value is your prediction of that person's advocacy rating on that pole after the indaba, and pole@receptivity=value is your prediction of their receptivity rating on that pole. On a topic the appendix marks as a line topic, the named rows are spectrum positions and reasons, not assignment keys: write only line@advocacy=value and/or line@receptivity=value for the one spectrum position on each flank, never a named spectrum pole. Every value is an integer from -100 to 100. A line may carry advocacy values, receptivity values, or both — receptivity is the flank a prediction can most legitimately write after listening, so forecast it numerically wherever the discussion bears on openness, even when advocacy stays put. On an activity map whose poles are give and receive, write give=value and receive=value; do not add @advocacy or @receptivity there. On a single topic there is one pole only, labelled \"this appeals\" in the appendix: write this-appeals@advocacy=value and/or this-appeals@receptivity=value — leaning toward the pole means this appeals more — and never give/receive on a single topic; where the appendix names that one pole differently, use its exact key in the same form, pole@advocacy=value.\n- appetite is each flank's intensity, carried in the grammar itself, never in the reason text: appetite@advocacy=value beside the advocacy assignments and appetite@receptivity=value beside the receptivity assignments, each an integer from -100 to 100; on a give/receive topic write appetite@give=value and appetite@receive=value. Write an appetite only where the widget or the discussion actually set one — an omitted appetite is derived, an invented one is a false rating.",
            "- reason is one short line naming the basis of the forecast: what the person named in the PROFILE line said (quote or paraphrase them), whether they explicitly endorsed the position, and any predicted appreciation or uncertainty. Attribute every reason to the person who said it — never to the other person.",
            ...sxPredictionPrincipleLines(),
            "- A question a person has a firm position on is not opened with in the talk; that is about the questioning, not the prediction. For the prediction, the firm position is the starting point: advocacy stays there unless that person explicitly endorses a move during the discussion, while receptivity, appreciation and uncertainty are forecast from what the indaba actually developed.",
            "- At the end of the discussion, look back over everything each person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba positions here: this block is that look-back, not a first guess and not a copy of where they started.",
            "- Every question a person expressed an opinion on gets a line under their PROFILE section, including any topic from the FULL MAP appendix the discussion actually reached. A question they merely listened to, or never reached, gets no rating line — it waits as a future question for another conversation, never as manual homework. Do not add topics that were not discussed. Nothing else goes inside the block.",
            "- Explicit and inferred lines apply automatically on paste-back, under a movement log with undo; mark genuinely thin evidence uncertain: and only that waits for that person's decision. Do not ask anyone to rate anything by hand to make this receipt work.",
            widgetLine,
            ...sxMentionedInstructionLines(true),
            "Questions, First Ladder order (the talk opens here; the FULL MAP appendix carries every other topic the discussion may range over): " + ids.join(", ")
        ].filter(Boolean).join("\n");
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
        try { appendix = sxFullMapAppendixText() || ""; } catch (e) { appendix = ""; }
        if (appendix) {
            return "REASON IDS YOU CAN CITE — every recorded reason appears once in the FULL MAP appendix in this prompt, under its stable reason id in brackets (for example [R:xtr0000:pole-a#1]). Cite only those ids, exactly as written there; never invent one. Look the reason text up in the appendix by its id.";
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

    // The predicted-reasons instruction, shared by the Setter outline
    // and the Scribe narration so both ask for the same block. The
    // format is the Steward reason-weights block, unchanged:
    // <<<REASON_WEIGHTS_START>>> / <<<REASON_WEIGHTS_END>>>, one
    // line per reason, "name | reason-id | weight | basis". The AI's
    // single response carries the talk PLUS this block and the
    // ratings block; the app parses both from the one paste-back.
    // The name is always You in a one-person talk — the one
    // listening. The weight is how strongly this person holds that
    // reason, from what they said. In a multi-person talk the name
    // is the person whose reason it is, exactly as listed in the
    // conversation; there is no "You" in that block.
    function sxPredictedReasonsInstruction(topicIds, opts) {
        var idsBlock = sxMapTalkReasonIdsBlock(topicIds);
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var parts;
        if (!multi) {
            parts = [
                "PREDICTED REASONS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<REASON_WEIGHTS_START>>> and <<<REASON_WEIGHTS_END>>> on their own lines. One line per reason the talk drew out, exactly:",
                "You | reason-id | weight | basis",
                "Example of the shape (EXAMPLE ONLY — do not copy this line; use a real reason id from REASON IDS YOU CAN CITE below):",
                "<<<REASON_WEIGHTS_START>>>",
                "You | R:xtr0000:pole-a#1 | 75 | stated",
                "<<<REASON_WEIGHTS_END>>>",
                "- reason-id is an id from REASON IDS YOU CAN CITE below — a recorded reason from the map's reason list. Use only those ids, exactly as written; never invent one.",
                "- Match reasons to what this person actually said in the conversation: search the appendix reasons for the topic and pole, and where an existing reason says what they explained, encode that id with its weight — structured reasons are preferred over any free-text note, because they compare. A reason earns a line only where their own words point to it, never merely because it appears in the appendix or beside a pole they lean toward; a note/annotation is only for the unmatched remainder.",
                "- weight is an integer from -100 to 100: your prediction of how strongly this person will hold that reason after the indaba. +100 means they hold it fully, -100 means they reject it, 0 means it leaves them cold. Forecast it genuinely where the evidence supports it: a reason can gain or lose weight through the discovery, connections and reframings the indaba developed, and a complementary reason can gain appreciation without displacing the conviction it sits beside. Do not simply reproduce the weight they came in with, and do not reward a reason merely for being advocated or receiving airtime.",
                "- basis is the fourth and final field and must be exactly the one word stated or exactly the one word inferred — nothing before it, after it, or instead of it. Write stated if the person said the reason in their own words, or inferred if the predicted weight follows from what they said and what the indaba developed. An inferred weight is a provisional forecast of possible movement, never a report that they changed their mind.",
                "- The name is always You — this person, the one listening. There is no other name in this block.",
                "- Only reasons with sufficient evidence: reasons the person expressed an opinion on, or that the discovery of the indaba genuinely bears on. A reason on a topic they merely listened to, expressing no opinion, gets no line — that topic waits as a future question. Do not pad the block.",
                "- Stated and inferred weights apply automatically on paste-back under the movement log with undo; encode your best honest match rather than leaving the reasoning in a note.",
                "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba reason weights here, alongside the predicted ratings."
            ];
        } else {
            var names = people.map(function (p) { return p.name; });
            parts = [
                "PREDICTED REASONS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<REASON_WEIGHTS_START>>> and <<<REASON_WEIGHTS_END>>> on their own lines. One line per reason the talk drew out, exactly:",
                "name | reason-id | weight | basis",
                "Example of the shape (EXAMPLE ONLY — do not copy this line; use a real reason id from REASON IDS YOU CAN CITE below):",
                "<<<REASON_WEIGHTS_START>>>",
                names[0] + " | R:xtr0000:pole-a#1 | 75 | inferred",
                "<<<REASON_WEIGHTS_END>>>",
                "- reason-id is an id from REASON IDS YOU CAN CITE below — a recorded reason from the map's reason list. Use only those ids, exactly as written; never invent one.",
                "- Match reasons to what that person actually said in the conversation: search the appendix reasons for the topic and pole, and where an existing reason says what they explained, encode that id with its weight — structured reasons are preferred over any free-text note, because they compare. A reason earns a line only where their own words point to it, never merely because it appears in the appendix or beside a pole they lean toward; a note/annotation is only for the unmatched remainder.",
                "- weight is an integer from -100 to 100: your prediction of how strongly that person will hold that reason after the indaba. +100 means they hold it fully, -100 means they reject it, 0 means it leaves them cold. Forecast it genuinely where the evidence supports it: a reason can gain or lose weight through the discovery, connections and reframings the indaba developed, and a complementary reason can gain appreciation without displacing the conviction it sits beside. Do not simply reproduce the weight they came in with, and do not reward a reason merely for being advocated or receiving airtime.",
                "- basis is the fourth and final field and must be exactly the one word stated or exactly the one word inferred — nothing before it, after it, or instead of it. Write stated if the person said the reason in their own words, or inferred if the predicted weight follows from what they said and what the indaba developed. An inferred weight is a provisional forecast of possible movement, never a report that they changed their mind.",
                "- The name is the person whose reason it is — exactly " + names.join(" or ") + ", as listed in the conversation above. Each person's reasons carry their own name. There is no 'You' in this block.",
                "- Only reasons with sufficient evidence: reasons that person expressed an opinion on, or that the discovery of the indaba genuinely bears on. A reason on a topic they merely listened to, expressing no opinion, gets no line — that topic waits as a future question. Do not pad the block.",
                "- Stated and inferred weights apply automatically on paste-back under the movement log with undo; encode your best honest match rather than leaving the reasoning in a note.",
                "- At the end of the discussion, look back over everything each person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba reason weights here, alongside the predicted ratings."
            ];
        }
        if (idsBlock) parts.push(idsBlock);
        return parts.join("\n");
    }

    // The predicted-annotations instruction, shared by the Setter
    // outline, the Scribe narration and the cartography look-back so
    // all three ask for the same block. The AI's single response
    // carries the talk PLUS this block; the app parses it from the
    // one paste-back. An annotation is a free-text personal note —
    // what this person wants remembered about a topic, a pole, or a
    // reason — independent of predicted ratings and reason weights.
    // Three scopes, one line each:
    //   topic-id | stated | text
    //   topic-id | pole:<pole-key> | stated | text
    //   topic-id | reason:<reason-id> | stated | text
    // The block is optional: only annotations the talk actually drew
    // out. Each annotation is 255 characters or fewer, scope tag
    // included — an overlong one is rejected whole, never truncated.
    // Basis is stated if the person said it in their own words, or
    // inferred if it follows from what they said.
    function sxPredictedAnnotationsInstruction(topicIds, opts) {
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var head = [
            "PERSONAL ANNOTATIONS — return these with the talk, in one block, only if the talk drew any out:",
            "After the talk, add a machine-readable block delimited by <<<ANNOTATIONS_START>>> and <<<ANNOTATIONS_END>>> on their own lines. One line per annotation, in one of these three forms:",
            "topic-id | stated | annotation text",
            "topic-id | pole:<pole-key> | stated | annotation text",
            "topic-id | reason:<reason-id> | stated | annotation text",
            "An annotation is a free-text personal note — what this person wants remembered — attached to a whole topic, to one pole of a topic, or to one recorded reason. It is the last resort, not the default: if what they explained matches an existing pole reason, encode that structured reason id and weight in REASON_WEIGHTS instead, and annotate only what no recorded reason covers. It extends or qualifies the topic, pole or reason; it never changes the map itself.",
            "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
            "- pole:<pole-key> names one pole of that topic — use only the pole keys shown for the topic in this prompt; on a topic the appendix marks as a line topic, the pole scope is pole:line, never a named spectrum pole. reason:<reason-id> names one recorded reason — use only ids from REASON IDS YOU CAN CITE below, exactly as written; never invent one.",
            "- stated means the person said the annotation in their own words; inferred means it follows from what they said. Say which, on every line.",
            "- Keep each annotation to 255 characters or fewer, scope tag included. A longer annotation is rejected whole — the app cannot store it, and it will not be shortened for you.",
            "- Only annotations the talk actually drew out. An annotation for a topic, pole or reason the person never touched gets no line. Do not pad the block. An empty block means no annotations — that is fine, and the block may be left out entirely.",
            "- Annotations apply automatically on paste-back as private notes under the movement log with undo — which is exactly why a matched recorded reason must go in REASON_WEIGHTS instead of here."
        ];
        if (!multi) {
            head.push("Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):");
            head.push("<<<ANNOTATIONS_START>>>");
            head.push("xtr0000 | stated | remember this for me in my own words");
            head.push("xtr0000 | pole:pole-a | inferred | only when the room is quiet");
            head.push("xtr9999 | reason:R:xtr9999:pole-a#LT1 | stated | this reason is why I stay");
            head.push("<<<ANNOTATIONS_END>>>");
            head.push("- No name is written in this block in a one-person talk — each line belongs to this person, the one listening.");
            return head.join("\n");
        }
        var names = people.map(function (p) { return p.name; });
        head.push("There is more than one person in this conversation: " + names.join(", ") + ". Give each person's annotations under their own PROFILE line, in this form:");
        head.push("PROFILE: <name>");
        head.push("topic-id | stated | annotation text");
        head.push("Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):");
        head.push("<<<ANNOTATIONS_START>>>");
        head.push("PROFILE: " + names[0]);
        head.push("xtr0000 | stated | remember this for me in my own words");
        head.push("PROFILE: " + names[1]);
        head.push("xtr9999 | pole:pole-a | inferred | only when the room is quiet");
        head.push("<<<ANNOTATIONS_END>>>");
        head.push("- PROFILE: <name> starts that person's annotations. Use the exact names above (" + names.join(", ") + "). Every person gets their own PROFILE section. Lines before the first PROFILE line belong to no one — do not write any.");
        return head.join("\n");
    }

    // Predicted-annotations parser — the <<<ANNOTATIONS_START>>> /
    // <<<ANNOTATIONS_END>>> block. One line per annotation, in one of
    // three scopes:
    //   topic-id | stated | text                 (topic-level)
    //   topic-id | pole:<key> | stated | text    (pole-level)
    //   topic-id | reason:<id> | stated | text   (reason-level)
    // Strict, fail-closed, mirroring the ratings/reasons parsers: a
    // malformed block or an unknown id rejects the WHOLE block — never
    // a partial write. Returns { delimited, invalid, annotations,
    // error }. annotations: [{ topicId, label, scope, target, basis,
    // text, stored, profileName }]. scope is "topic" | "pole" |
    // "reason"; target is the pole key or reason id (null for topic).
    // stored is the note text as it will be written (scope tag +
    // text for pole/reason, plain text for topic). The stored note is
    // capped at 255 characters (owner ruling 2026-12-11): an
    // overlength annotation is rejected with an actionable error
    // naming the topic and the length — never silently truncated. A
    // duplicate scope keeps the last one, per person. A missing
    // annotation is not malformed — it just has no suggestion. The
    // block is independent: a bad annotations block never voids a
    // good ratings or reasons block, or the reverse. validProfiles
    // (optional): PROFILE sections, as in the ratings block.
    // reasonLookup (optional): reason id -> { topicId } for
    // validating reason-level annotations.
    function sxParsePredictedAnnotations(rawText, validTopics, reasonLookup, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<ANNOTATIONS_START>>>";
        var closeTag = "<<<ANNOTATIONS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, annotations: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, annotations: [], error: "The annotations block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, annotations: [], error: "The annotations block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, annotations: [], error: "The annotations block is empty." };
        // Named form (2026-12-13): one named person may carry a
        // PROFILE section too (a receipt naming someone with no
        // loaded profile) — the section must name that person.
        // Unnamed lines still belong to the sole named person.
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var annotations = [], invalid = null, seen = {};
        var currentProfile = null;
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { invalid = "A PROFILE line appears in a one-person talk — there is only one person here."; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { invalid = "Unknown person in the annotations: " + pname + "."; return; }
                currentProfile = hits[0];
                return;
            }
            if (multi && !currentProfile) { invalid = "An annotation appears before any PROFILE line — each annotation must sit under the person who said it."; return; }
            var parts = line.split("|").map(function (p) { return p.trim(); });
            var tid, scope, target, basis, text;
            if (parts.length === 3) {
                tid = parts[0]; basis = parts[1]; text = parts[2];
                scope = "topic"; target = null;
            } else if (parts.length === 4) {
                tid = parts[0]; basis = parts[2]; text = parts[3];
                var scopePart = parts[1];
                var poleM = scopePart.match(/^pole\s*:\s*(.+)$/i);
                var reasonM = scopePart.match(/^reason\s*:\s*(.+)$/i);
                if (poleM) { scope = "pole"; target = poleM[1].trim(); }
                else if (reasonM) { scope = "reason"; target = reasonM[1].trim(); }
                else { invalid = "An annotation scope must be pole:<key> or reason:<id> (" + tid + ")."; return; }
            } else {
                invalid = "Each annotation line must have three or four parts: topic-id | stated | text, or topic-id | pole:<key> | stated | text, or topic-id | reason:<id> | stated | text.";
                return;
            }
            if (basis !== "stated" && basis !== "inferred") { invalid = "An annotation basis must be stated or inferred (" + tid + ")."; return; }
            var info = validTopics && validTopics[tid];
            if (!info) { invalid = "Unknown topic in the annotations: " + tid + "."; return; }
            if (scope === "pole" && (info.poles || []).indexOf(target) < 0) { invalid = "Unknown pole for " + tid + ": " + target + "."; return; }
            if (scope === "reason") {
                var rinfo = reasonLookup && reasonLookup[target];
                if (!rinfo || rinfo.topicId !== tid) { invalid = "Unknown reason for " + tid + ": " + target + "."; return; }
            }
            if (!text) { invalid = "An annotation is missing its text (" + tid + ")."; return; }
            var stored = (scope === "topic") ? text : ("[" + scope + ":" + target + "] " + text);
            if (stored.length > 255) { invalid = "An annotation for " + tid + " is " + stored.length + " characters — the limit is 255. Shorten it and paste again."; return; }
            var entry = { topicId: tid, label: info.label || tid, scope: scope, target: target, basis: basis, text: text, stored: stored, profileName: currentProfile || (named && !multi ? validProfiles[0] : null) };
            var dupKey = (entry.profileName || "") + "\0" + tid + "\0" + scope + "\0" + (target || "");
            if (seen[dupKey] !== undefined) annotations[seen[dupKey]] = entry; else { seen[dupKey] = annotations.length; annotations.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, annotations: [], error: invalid };
        if (!annotations.length) return { delimited: true, invalid: true, annotations: [], error: "The annotations block has no usable lines." };
        return { delimited: true, invalid: false, annotations: annotations, error: null };
    }


    // Future-questions parser (owner ruling 2026-12-14) — the
    // <<<FUTURE_QUESTIONS_START>>> / <<<FUTURE_QUESTIONS_END>>>
    // block: questions for pondering from the close of the
    // conversation, recorded with the profile so the next
    // conversation (any AI) opens from them. One line per
    // question: topic-id | the question, under PROFILE sections
    // where the receipt carries them. Partial acceptance like
    // ratings: a bad line is rejected by name, good lines land.
    function sxParseFutureQuestions(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<FUTURE_QUESTIONS_START>>>";
        var closeTag = "<<<FUTURE_QUESTIONS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, questions: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, questions: [], rejections: [], error: "The future-questions block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, questions: [], rejections: [], error: "The future-questions block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var questions = [], rejections = [], currentProfile = null;
        body.split(/\r?\n/).forEach(function (line) {
            line = line.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { rejections.push({ error: "A PROFILE line appears in a one-person future-questions block." }); return; }
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pm[1].trim().toLowerCase(); });
                if (hits.length !== 1) { rejections.push({ error: "Unknown person in the future questions: " + pm[1].trim() + "." }); return; }
                currentProfile = hits[0];
                return;
            }
            if (multi && !currentProfile) { rejections.push({ error: "A future question appears before any PROFILE line." }); return; }
            var bar = line.indexOf("|");
            if (bar < 0) { rejections.push({ error: "Each future question must be topic-id | the question (" + line.slice(0, 60) + ")." }); return; }
            var tid = line.slice(0, bar).trim();
            var q = line.slice(bar + 1).trim().slice(0, 500);
            var info = validTopics && validTopics[tid];
            if (!info) { rejections.push({ error: "Unknown topic in the future questions: " + tid + "." }); return; }
            if (!q) { rejections.push({ error: "A future question for " + tid + " is empty." }); return; }
            questions.push({ topicId: tid, label: info.label || tid, question: q, profileName: currentProfile || (named && !multi ? validProfiles[0] : null) });
        });
        if (!questions.length) return { delimited: true, invalid: true, questions: [], rejections: rejections, error: rejections.length ? rejections[0].error : "The future-questions block is empty." };
        return { delimited: true, invalid: false, questions: questions, rejections: rejections, error: null };
    }

    // The scope key for a pending annotation: topic + scope + target.
    // A topic may carry several pending annotations at once (one per
    // scope), so the pending map is keyed by this, not by topic id.
    function sxAnnotationScopeKey(topicId, scope, target) {
        return String(topicId || "") + "|" + String(scope || "topic") + "|" + String(target || "");
    }

    // The note text as it will be written for a pending annotation:
    // scope tag + text for pole/reason, plain text for topic. The tag
    // is what keeps the scope in the plain-string notes store.
    function sxAnnotationStoredText(scope, target, text) {
        var t = String(text == null ? "" : text).trim();
        if (scope === "pole" || scope === "reason") return "[" + scope + ":" + String(target || "") + "] " + t;
        return t;
    }

    // Valid topics for the predicted-ratings parser: the topic label
    // and the assignment keys its shape actually uses. Named-pole,
    // monopole, switchbox, slider and multi-pole topics use their
    // named pole keys; give/receive topics use give and receive; a
    // trilinear-line topic uses only "line" — its named appendix rows
    // are spectrum positions and reasons, not independent assignment
    // keys. Shape is authoritative over any stale recorded keys, so
    // the appendix, compact voice lines, instruction and parser all
    // teach and accept exactly the same grammar.
    function sxMapTalkValidTopics(topicIds, extraProfileIds) {
        var out = {};
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
        var catalogById = {};
        if (Array.isArray(catalog)) catalog.forEach(function (x) { if (x && x.id) catalogById[x.id] = x; });
        (topicIds || []).forEach(function (tid) {
            var t = byId[tid];
            if (!t) return;
            var entry = catalogById[tid] || null;
            var cfg = null;
            try { if (typeof sxWidgetConfig === "function") cfg = sxWidgetConfig(tid); } catch (e) {}
            var widget = (cfg && cfg.widget) || (entry && entry.widget) || "";
            var poleSet = {};
            // Single topics (2026-12-12): one pole only — "self"
            // where the catalog names no pole (Quest/Dance/Sex
            // singles, research pole self, labelled "this
            // appeals"), else that one named pole. The shape is
            // authoritative: the give/receive fallback a bare
            // widget config supplies for these topics is wrong
            // and must never reach the grammar or the parser.
            var isSingle = widget !== "trilinear-line" &&
                (widget === "monopole-slider" || (!!entry && (entry.type === "single" || entry.widget === "monopole-slider")));
            if (widget === "trilinear-line") {
                poleSet.line = true;
            } else if (isSingle) {
                widget = "monopole-slider";
                var soleKey = (entry && entry.poles && entry.poles[0] && entry.poles[0].key) ||
                    (cfg && cfg.poleKeys && cfg.poleKeys[0]) || "self";
                poleSet[soleKey] = true;
            } else {
                var collectFrom = function (pid) {
                    try {
                        if (typeof sxDecodeTopicStance !== "function") return;
                        var stance = sxDecodeTopicStance(tid, pid);
                        if (stance && stance.shape && stance.shape.widget === "trilinear-line") {
                            widget = "trilinear-line";
                            poleSet = { line: true };
                            return;
                        }
                        if (widget === "trilinear-line") return;
                        var keys = (stance && stance.shape && stance.shape.poleKeys && stance.shape.poleKeys.length)
                            ? stance.shape.poleKeys
                            : ((stance && stance.shape && stance.shape.keys) || []);
                        keys.forEach(function (k) { if (k && k !== "line") poleSet[k] = true; });
                    } catch (e) {}
                };
                try {
                    var ref = SX.sxMapTalkReference;
                    if (ref && ref.ratings) Object.keys(ref.ratings).forEach(collectFrom);
                } catch (e) {}
                // Personal Scribe (owner order 2026-12-11): the cast are
                // real profiles, not archetype voices, so their recorded
                // stance shapes supply the valid pole keys too. The
                // widget config is the fallback for a topic a cast member
                // has not rated yet — its pole keys are the topic's own.
                (extraProfileIds || []).forEach(function (pid) { collectFrom(pid); });
                if (widget !== "trilinear-line") {
                    // Full map (2026-12-12): a topic nobody has rated still
                    // has its own assignment keys in the widget config —
                    // that is what makes a discussed-but-unrated topic
                    // predictable. Monopole config keys are ["give"], so
                    // its one named pole comes from poleKeys; every other
                    // named shape's keys are its assignment keys.
                    var cfgKeys = [];
                    if (cfg) cfgKeys = (cfg.widget === "monopole-slider" && cfg.poleKeys && cfg.poleKeys.length)
                        ? cfg.poleKeys : (cfg.keys || cfg.poleKeys || []);
                    cfgKeys.forEach(function (k) { if (k && k !== "line") poleSet[k] = true; });
                }
                // Activity topics carry no widget config; give/receive
                // are their pole keys (the catalog says so).
                if (!Object.keys(poleSet).length && entry) {
                    if (entry.type === "give_receive") { poleSet.give = true; poleSet.receive = true; }
                    else if (Array.isArray(entry.poles)) entry.poles.forEach(function (pl) { if (pl.key) poleSet[pl.key] = true; });
                }
            }
            out[tid] = { label: t.label, poles: Object.keys(poleSet), widget: widget, single: !!isSingle };
        });
        return out;
    }

    // Predicted-ratings parser — the <<<PREDICTED_RATINGS_START>>> /
    // <<<PREDICTED_RATINGS_END>>> block, one line per topic,
    // "topic-id | pole@advocacy=value, pole@receptivity=value,
    // appetite@advocacy=value, appetite@receptivity=value | reason"
    // (line@advocacy=value / line@receptivity=value on line topics;
    // this-appeals@advocacy=value / this-appeals@receptivity=value
    // on single topics,
    // whose one pole is self, labelled "this appeals" — never
    // give/receive; give=value, receive=value,
    // appetite@give=value, appetite@receive=value on give/receive
    // topics). Appetite is each flank's intensity, in the grammar;
    // reason-field "appetites adv +42 rec +8" from older receipts
    // is still parsed into the same appetites. Partial acceptance
    // (2026-12-12): a bad line rejects that line only, named in
    // rejections; valid lines still land on deck. invalid means
    // nothing usable survived. Returns { delimited, invalid,
    // predictions, rejections, error }. predictions: [{ topicId,
    // label, poles, receptivity, appetites, reason, profileName }].
    // A duplicate topic keeps the last one.
    // validProfiles (optional): when more than one user is in the
    // conversation, the block may carry PROFILE: <name> section
    // lines; each prediction is filed under that name
    // (entry.profileName, canonical case). Lines before any PROFILE
    // line are malformed, and an unknown PROFILE name is malformed,
    // fail-closed. Without validProfiles the form is exactly as
    // before (profileName null on every entry).
    function sxParsePredictedRatings(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<PREDICTED_RATINGS_START>>>";
        var closeTag = "<<<PREDICTED_RATINGS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, predictions: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block is empty." };
        // Partial acceptance (2026-12-12): one bad line rejects
        // that line only, named in rejections — the valid lines
        // still land on deck. invalid means nothing usable
        // survived (or the block structure itself is broken).
        var predictions = [], rejections = [], seen = {};
        // Named form (2026-12-13): validProfiles with one name is a
        // receipt that names its one person (matched, or new — a
        // profile is created for them at the Hot List door). Their
        // PROFILE section is accepted; unnamed lines are theirs.
        // Lines under an unknown/archetype PROFILE section reject
        // by name, never file under someone else.
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var currentProfile = null, profileBroken = false;
        body.split(/\r?\n/).forEach(function (rawLine) {
            var line = rawLine.trim();
            if (!line) return;
            function reject(msg) { rejections.push({ line: line, error: msg }); }
            var mm = line.match(/^MAP\s*:\s*(\S+)\s*$/i);
            if (mm) {
                var expected = "";
                try { expected = activeSkinId() || ""; } catch (e) {}
                if (expected && mm[1].toLowerCase() !== String(expected).toLowerCase()) reject("Receipt names map " + mm[1] + " but this is " + expected + " — not applied to the wrong map.");
                return;
            }
            // PROFILE: <name> — starts that person's predictions.
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { reject("A PROFILE line appears in a one-person talk — there is only one person here."); profileBroken = true; currentProfile = null; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { reject("Unknown person in the predicted ratings: " + pname + "."); profileBroken = true; currentProfile = null; return; }
                currentProfile = hits[0]; profileBroken = false;
                return;
            }
            if ((multi || profileBroken) && !currentProfile) { reject(profileBroken
                ? "A predicted rating sits under an unknown PROFILE line — it belongs to no one here."
                : "A predicted rating appears before any PROFILE line — each rating must sit under the person who said it."); return; }
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 3) { reject("Each predicted-rating line must have three parts: topic-id | assignments | reason."); return; }
            var tid = parts[0], assign = parts[1], reason = parts[2];
            var info = validTopics && validTopics[tid];
            if (!info) { reject("Unknown topic in the predicted ratings: " + tid + "."); return; }
            if (!reason) { reject("A predicted rating is missing its reason (" + tid + ")."); return; }
            var poles = {}, receptivity = {}, appetites = {}, bad = null;
            var infoPoles = info.poles || [];
            var isGiveReceive = infoPoles.indexOf("give") >= 0 && infoPoles.indexOf("receive") >= 0 && !info.single;
            var isSingleTopic = !!info.single || info.widget === "monopole-slider" ||
                (infoPoles.length === 1 && infoPoles[0] === "self");
            function appetiteKey(name) {
                // Canonical: appetite@advocacy / appetite@receptivity
                // on flank topics, appetite@give / appetite@receive
                // on give/receive topics. The flank names on a
                // give/receive topic map adv->give, rec->receive
                // (the widget's two sliders), never dropped.
                if (isGiveReceive) {
                    if (name === "give" || name === "advocacy") return "give";
                    if (name === "receive" || name === "receptivity") return "receive";
                    return null;
                }
                if (name === "advocacy" || name === "receptivity") return name;
                return null;
            }
            var bits = assign.split(",").map(function (p) { return p.trim(); }).filter(Boolean);
            if (!bits.length) { reject("A predicted rating has no pole values (" + tid + ")."); return; }
            for (var i = 0; i < bits.length && !bad; i++) {
                var kv = bits[i].split("=");
                if (kv.length !== 2) { bad = "A pole assignment is not in pole@advocacy=value or pole@receptivity=value form (" + tid + " " + bits[i] + ")."; break; }
                var rawKey = kv[0].trim(), val = kv[1].trim();
                if (!/^[+-]?\d+$/.test(val)) { bad = "A predicted value is not a whole number (" + tid + " " + rawKey + ")."; break; }
                var n = parseInt(val, 10);
                if (n < -100 || n > 100) { bad = "A predicted value is outside -100..100 (" + tid + " " + rawKey + ")."; break; }
                var appMatch = rawKey.match(/^appetite@(advocacy|receptivity|give|receive)$/);
                if (appMatch) {
                    var aKey = appetiteKey(appMatch[1]);
                    if (!aKey) { bad = "An appetite does not belong on this topic's shape (" + tid + " " + rawKey + ") — use appetite@advocacy/appetite@receptivity, or appetite@give/appetite@receive on a give/receive topic."; break; }
                    if (aKey in appetites) { bad = "An appetite is listed twice (" + tid + " " + rawKey + ")."; break; }
                    appetites[aKey] = n;
                    continue;
                }
                if (/^appetite@/.test(rawKey)) { bad = "Unknown appetite in a predicted rating (" + tid + " " + rawKey + ") — only appetite@advocacy, appetite@receptivity, appetite@give and appetite@receive are allowed."; break; }
                // Explicit flank forms only (owner rulings
                // 2026-12-12): pole@advocacy=value and
                // pole@receptivity=value. Give/receive poles are
                // the exception: give=value / receive=value.
                var flankMatch = rawKey.match(/@(advocacy|receptivity)$/);
                var flank = flankMatch ? flankMatch[1] : null;
                var isRec = flank === "receptivity";
                var key = flank ? rawKey.slice(0, -("@" + flank).length).trim() : rawKey;
                if (!flank && rawKey.indexOf("@") >= 0) { bad = "Unknown flank in a predicted rating (" + tid + " " + rawKey + ") — only @advocacy and @receptivity are allowed."; break; }
                // Single topics: the taught receipt key is
                // "this-appeals" (the pole labelled "this
                // appeals"), mapping onto the stored sole-pole
                // key. Give and
                // receive are never a single topic's poles.
                if (key === "self") { bad = "Unknown pole for " + tid + ": self."; break; }
                if (isSingleTopic && key === "this-appeals" && infoPoles.length === 1) key = infoPoles[0];
                if (infoPoles.indexOf(key) < 0 || (info.widget === "trilinear-line" && key !== "line") || (info.widget && info.widget !== "trilinear-line" && key === "line")) { bad = "Unknown pole for " + tid + ": " + key + "."; break; }
                if (flank && (key === "give" || key === "receive")) { bad = "A give/receive pole already carries both flanks; @" + flank + " does not belong on it (" + tid + " " + key + ")."; break; }
                if (!flank && key !== "give" && key !== "receive") { bad = "A pole assignment is not in pole@advocacy=value or pole@receptivity=value form (" + tid + " " + rawKey + ")."; break; }
                var bag = isRec ? receptivity : poles;
                if (key in bag) { bad = "A pole is listed twice (" + tid + " " + rawKey + ")."; break; }
                bag[key] = n;
            }
            if (bad) { reject(bad); return; }
            // Reason-field appetites (receipts already in the
            // wild, e.g. "set by hand; appetites
            // adv +42 rec +8"): parsed into the same appetites,
            // never silently lost. Grammar appetites are the
            // canonical home; a conflict rejects the line by
            // name rather than dropping either value.
            var reasonApp = reason.match(/appetites?\s+adv(?:ocacy)?\s*[:=]?\s*([+-]?\d+)\s+rec(?:eptivity)?\s*[:=]?\s*([+-]?\d+)/i);
            if (reasonApp) {
                var advK = appetiteKey("advocacy"), recK = appetiteKey("receptivity");
                var advV = parseInt(reasonApp[1], 10), recV = parseInt(reasonApp[2], 10);
                if (advV < -100 || advV > 100 || recV < -100 || recV > 100) { reject("An appetite in the reason is outside -100..100 (" + tid + ")."); return; }
                if ((advK in appetites && appetites[advK] !== advV) || (recK in appetites && appetites[recK] !== recV)) {
                    reject("Appetites disagree between the assignments and the reason (" + tid + ") — write them once, in the grammar."); return;
                }
                appetites[advK] = advV; appetites[recK] = recV;
            }
            if (!Object.keys(poles).length && !Object.keys(receptivity).length && !Object.keys(appetites).length) {
                reject("A predicted rating has no pole values (" + tid + ")."); return;
            }
            var basisM = reason.match(/^(explicit|inferred|uncertain)\s*:/i);
            var entry = { topicId: tid, label: info.label || tid, poles: poles, receptivity: receptivity, appetites: appetites, reason: reason, basis: basisM ? basisM[1].toLowerCase() : (/set by hand/i.test(reason) ? "set-by-hand" : null), profileName: currentProfile || (named && !multi ? validProfiles[0] : null) };
            // A repeated topic keeps the last line, per person.
            var dupKey = (entry.profileName || "") + "\0" + tid;
            if (seen[dupKey] !== undefined) predictions[seen[dupKey]] = entry; else { seen[dupKey] = predictions.length; predictions.push(entry); }
        });
        if (!predictions.length) {
            return { delimited: true, invalid: true, predictions: [], rejections: rejections,
                error: rejections.length ? rejections[0].error : "The predicted-ratings block has no usable lines." };
        }
        return { delimited: true, invalid: false, predictions: predictions, rejections: rejections, error: null };
    }

    // Predicted-reasons parser — the Steward reason-weights block,
    // unchanged in format: <<<REASON_WEIGHTS_START>>> /
    // <<<REASON_WEIGHTS_END>>>, one line per reason, "name |
    // reason-id | weight | basis". Strict, fail-closed, mirroring
    // extractReasonWeightsBlock (10e): balanced markers, every
    // reason id in the lookup, every weight an integer in [-100,
    // 100], every basis stated|inferred. A malformed block or an
    // unknown id rejects the WHOLE block — never a partial write.
    // Returns { delimited, invalid, weights, error }. weights:
    // [{ name, topicId, reasonId, text, weight, basis }]. A
    // duplicate reason keeps the last one (same as the Steward
    // rule), per person. A missing reason is not malformed — it
    // just has no suggestion. The two blocks are independent: a
    // bad reasons block never voids a good ratings block, or the
    // reverse. The name is always "You" in a one-person talk.
    // validProfiles (optional): when more than one user is in the
    // conversation, the name must be exactly one of those people
    // (case-insensitive match, canonical case kept); any other name
    // is malformed, fail-closed. There is no "You" in a multi-person
    // reasons block.
    function sxParsePredictedReasons(rawText, reasonLookup, validProfiles) {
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
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var weights = [], invalid = null, seen = {};
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 4) { invalid = "Each predicted-reason line must have four parts: name | reason-id | weight | basis."; return; }
            var name = parts[0], rid = parts[1], wStr = parts[2], basis = parts[3];
            if (named) {
                // One named person: their name, or the one-person
                // form's "You", both file under them. Anyone else
                // (an archetype voice included) rejects the block
                // by name — never silently reattributed.
                if (!multi && name === "You") name = validProfiles[0];
                else {
                    var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === name.toLowerCase(); });
                    if (hits.length !== 1) { invalid = "A predicted reason names someone who is not in this conversation: " + name + "."; return; }
                    name = hits[0];
                }
            } else if (name !== "You") { invalid = "A predicted reason names someone other than You: " + name + "."; return; }
            var info = reasonLookup && reasonLookup[rid];
            if (!info) { invalid = "Unknown reason in the predicted reasons: " + rid + "."; return; }
            if (!/^-?\d+$/.test(wStr)) { invalid = "A predicted reason weight is not a whole number (" + rid + ")."; return; }
            var w = parseInt(wStr, 10);
            if (w < -100 || w > 100) { invalid = "A predicted reason weight is outside -100..100 (" + rid + ")."; return; }
            if (basis !== "stated" && basis !== "inferred") { invalid = "A predicted reason basis must be stated or inferred (" + rid + ")."; return; }
            var entry = { name: name, topicId: info.topicId, label: info.label, reasonId: rid, text: info.text, weight: w, basis: basis };
            // A duplicate reason keeps the last one, per person.
            var dupKey = name + "\0" + rid;
            if (seen[dupKey] !== undefined) weights[seen[dupKey]] = entry; else { seen[dupKey] = weights.length; weights.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, weights: [], error: invalid };
        if (!weights.length) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block has no usable lines." };
        return { delimited: true, invalid: false, weights: weights, error: null };
    }

    // Mentioned-topics parser — the <<<MENTIONED_START>>> /
    // <<<MENTIONED_END>>> block: one topic-id per line, the topics
    // the discussion actually covered where the person expressed
    // no opinion. This explicit list is the ONLY source of
    // "mentioned" — the prompt's topic list never implies it
    // (owner report 2026-12-12: with the full map in the prompt,
    // scope-as-mentioned claimed nearly every unrated topic was
    // discussed). Partial acceptance like the ratings block: a
    // bad line rejects that line only, named in rejections; an
    // empty block is valid and means nothing was merely mentioned.
    // Multi-person form carries PROFILE: <name> sections.
    // Returns { delimited, invalid, mentioned, rejections, error };
    // mentioned: [{ topicId, label, profileName }], deduped.
    function sxParseMentionedTopics(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<MENTIONED_START>>>";
        var closeTag = "<<<MENTIONED_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, mentioned: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, mentioned: [], rejections: [], error: "The mentioned-topics block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, mentioned: [], rejections: [], error: "The mentioned-topics block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var mentioned = [], rejections = [], seen = {};
        var currentProfile = null, profileBroken = false;
        if (body) body.split(/\r?\n/).forEach(function (rawLine) {
            var line = rawLine.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { rejections.push({ line: line, error: "A PROFILE line appears in a one-person talk — there is only one person here." }); profileBroken = true; currentProfile = null; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { rejections.push({ line: line, error: "Unknown person in the mentioned topics: " + pname + "." }); profileBroken = true; currentProfile = null; return; }
                currentProfile = hits[0]; profileBroken = false;
                return;
            }
            if ((multi || profileBroken) && !currentProfile) { rejections.push({ line: line, error: profileBroken ? "Mentioned topic under an unknown PROFILE section: " + line + "." : "Mentioned topic before any PROFILE line: " + line + "." }); return; }
            var tid = line.split("|")[0].trim();
            var info = validTopics && validTopics[tid];
            if (!info) { rejections.push({ line: line, error: "Unknown topic in the mentioned topics: " + tid + "." }); return; }
            var who = currentProfile || (named && !multi ? validProfiles[0] : null);
            var key = (who || "") + "\0" + tid;
            if (seen[key]) return;
            seen[key] = true;
            mentioned.push({ topicId: tid, label: info.label || tid, profileName: who });
        });
        return { delimited: true, invalid: false, mentioned: mentioned, rejections: rejections, error: null };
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

    // Create a real, persisted profile with this name — the same
    // registration as the profile-details dialog (record lists,
    // uuid, dirty for remember-autosave, tab rendered), editable
    // later like any profile. Falls back to the store's
    // saveProfile where the dialog module is absent (bare tests).
    function sxCreateNamedProfile(name) {
        var clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 80) || "New profile";
        try {
            if (typeof SX.sxCreateBlankProfile === "function") return SX.sxCreateBlankProfile(clean);
            var store = window.FlexcapadesStore;
            if (!store || typeof store.saveProfile !== "function") return null;
            var id = "profile-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
            store.saveProfile(id, { ratings: {}, name: clean });
            return id;
        } catch (e) { return null; }
    }

    function sxEnsureRatingProfile() {
        var target = sxRatingSuggestionsTarget();
        if (target && target.profileId) {
            // "You" is one cross-map identity (its stored id is
            // global), so it must never carry a skin tag: tagged to
            // another map, its tab is filtered out here and
            // confirmed ratings land with no tab to show them
            // (owner report 2026-12-13). Untagging shows it
            // everywhere, like a dialog-created profile.
            try { if (typeof SX.sxClearProfileSkinTag === "function") SX.sxClearProfileSkinTag(target.profileId); } catch (e) {}
            return target.profileId;
        }
        try {
            var id = sxCreateNamedProfile("You");
            if (!id) return null;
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

    // ---- Receipt PROFILE resolution (owner order 2026-12-13) ----
    // A receipt may name its person ("PROFILE: YoBiche") when no
    // loaded profile carries that name — a straight-to-Scribe talk
    // about the map, one question, paste back. Before this, the
    // PROFILE line was rejected as one-person malformed and the
    // ratings filed under "You" (or an invisible other-map
    // profile): confirmed on deck, then gone, no tab created.
    // Now every name a receipt carries resolves explicitly:
    //   - a loaded profile with that name whose tab shows on this
    //     map (untagged or tagged to this skin) receives it;
    //   - an archetype/sample voice name receives nothing and
    //     becomes no one — its lines reject by name with a warning
    //     (voices are source material, never people);
    //   - any other name is a new person: predictions park under a
    //     placeholder key, and the Go to Hot List door creates a
    //     real profile with that name (editable later), adopts the
    //     parked predictions onto it, and opens On Deck for it.
    //     Nothing is created or recorded at paste time; not
    //     clicking through loses nothing — the predictions stay
    //     parked and the pasted text stays in its box.
    function sxReceiptProfileNames(rawText) {
        var names = [], seen = {};
        var add = function (n) {
            var clean = String(n || "").trim().replace(/\s+/g, " ");
            if (!clean) return;
            var key = clean.toLowerCase();
            if (seen[key]) return;
            seen[key] = true;
            names.push(clean);
        };
        String(rawText || "").replace(/^PROFILE\s*:\s*(.+)$/gim, function (m, n) { add(n); return m; });
        // Reason-weight lines carry the name first; "You" is the
        // one-person form, not a named person.
        var src = String(rawText || "");
        var sIdx = src.indexOf("<<<REASON_WEIGHTS_START>>>"), eIdx = src.indexOf("<<<REASON_WEIGHTS_END>>>");
        if (sIdx >= 0 && eIdx > sIdx) {
            src.slice(sIdx, eIdx).split(/\r?\n/).forEach(function (line) {
                var parts = line.split("|");
                if (parts.length === 4 && /^R:/.test(parts[1].trim())) {
                    var n = parts[0].trim();
                    if (n && n !== "You") add(n);
                }
            });
        }
        return names;
    }
    function sxVoiceNames() {
        var out = {};
        try {
            sxMapTalkArchetypes().forEach(function (a) { out[String(a.name).toLowerCase()] = a.name; });
            var samples = samplesMap();
            Object.keys(samples).forEach(function (id) {
                var s = samples[id] || {};
                if (s.name) out[String(s.name).toLowerCase()] = s.name;
            });
        } catch (e) {}
        return out;
    }
    function sxNewProfilePendingKey(name) {
        return "__new__:" + String(name || "").trim().toLowerCase();
    }
    // basePeople: participants the caller already knows (a personal
    // cast) — they stay, and receipt names beyond them resolve the
    // same way instead of rejecting or filing under the cast.
    // Returns { people, voices, otherMap } — people entries
    // { id, name, isNew? }; a new person's id is its placeholder
    // pending key until the door creates the profile.
    function sxResolveReceiptPeople(names, basePeople) {
        var people = (basePeople || []).slice();
        var voices = [], otherMap = [];
        var have = {};
        people.forEach(function (p) { have[String(p.name).toLowerCase()] = true; });
        var voiceNames = sxVoiceNames();
        var store = null, all = {};
        try {
            store = window.FlexcapadesStore;
            all = (store && typeof store.getAllProfiles === "function" && store.getAllProfiles()) || {};
        } catch (e) { all = {}; }
        var curSkin = null;
        try { curSkin = SX.SX_ACTIVE_SKIN || null; } catch (e) {}
        (names || []).forEach(function (name) {
            var key = String(name).toLowerCase();
            if (have[key]) return;
            if (key === "you") {
                people.push({ id: sxMapTalkPendingKey(), name: "You", isYou: true });
                have[key] = true;
                return;
            }
            var hits = Object.keys(all).filter(function (id) {
                return store && typeof store.getProfileName === "function"
                    && String(store.getProfileName(id) || "").toLowerCase() === key;
            });
            var isSample = function (id) {
                try { return typeof SX.sxProfileIsSample === "function" && SX.sxProfileIsSample(id); } catch (e) { return false; }
            };
            var visible = hits.filter(function (id) {
                if (isSample(id)) return false;
                var tag = null;
                try { tag = typeof SX.sxProfileSkinTag === "function" ? SX.sxProfileSkinTag(id) : null; } catch (e) {}
                return !tag || !curSkin || tag === curSkin;
            });
            if (visible.length === 1) {
                people.push({ id: visible[0], name: store.getProfileName(visible[0]) });
                have[key] = true;
                return;
            }
            if (hits.length && hits.every(isSample)) { voices.push(name); return; }
            if (voiceNames[key]) { voices.push(name); return; }
            // No profile here with that name (or only one tagged to
            // another map, whose tab would never show here): a new
            // profile for this person, created at the door.
            if (hits.length) otherMap.push(name);
            people.push({ id: sxNewProfilePendingKey(name), name: name, isNew: true });
            have[key] = true;
        });
        return { people: people, voices: voices, otherMap: otherMap };
    }
    // Create the profile a new receipt person waits for, adopt
    // their parked predictions onto it, and join it to the
    // selection/scoring order. Returns the real id or null (the
    // predictions stay parked — nothing is lost on failure).
    function sxCreateReceiptProfile(person) {
        if (!person) return null;
        if (person.isYou) return sxEnsureRatingProfile();
        if (!person.isNew) return person.id || null;
        var id = sxCreateNamedProfile(person.name);
        if (!id) return null;
        sxMapTalkPendingAdoptFrom(person.id, id);
        try { if (typeof SX.sxJoinSelection === "function") SX.sxJoinSelection(id); } catch (e) {}
        person.id = id;
        person.isNew = false;
        return id;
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
    function sxMapTalkPendingSet(profileId, topicIds, ratingsRes, reasonsRes, annotationsRes, mentionedRes, futureRes) {
        if (!profileId) return null;
        var hasRatings = !!(ratingsRes && ratingsRes.delimited && !ratingsRes.invalid && ratingsRes.predictions && ratingsRes.predictions.length);
        var hasReasons = !!(reasonsRes && reasonsRes.delimited && !reasonsRes.invalid && reasonsRes.weights && reasonsRes.weights.length);
        var hasAnnotations = !!(annotationsRes && annotationsRes.delimited && !annotationsRes.invalid && annotationsRes.annotations && annotationsRes.annotations.length);
        var hasMentioned = !!(mentionedRes && mentionedRes.delimited && !mentionedRes.invalid && mentionedRes.mentioned && mentionedRes.mentioned.length);
        var hasFuture = !!(futureRes && futureRes.delimited && !futureRes.invalid && futureRes.questions && futureRes.questions.length);
        if (!hasRatings && !hasReasons && !hasAnnotations && !hasMentioned && !hasFuture) { delete __sxMapTalkPending[profileId]; return null; }
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {}, annotations: {}, mentioned: [], futureQuestions: [] };
        // scope is the prompt's topic list, kept as a record of the
        // talk's range only — it never implies a topic was
        // mentioned (2026-12-12). entry.mentioned, from the
        // explicit MENTIONED block, is the only mentioned source.
        entry.scope = (topicIds || []).filter(Boolean).slice();
        entry.mentioned = hasMentioned ? mentionedRes.mentioned.map(function (m) { return m.topicId; }) : [];
        entry.ratings = {};
        entry.reasons = {};
        entry.annotations = {};
        entry.futureQuestions = hasFuture ? futureRes.questions.map(function (q) { return { topicId: q.topicId, label: q.label, question: q.question }; }) : [];
        if (hasRatings) ratingsRes.predictions.forEach(function (p) {
            entry.ratings[p.topicId] = { poles: p.poles, receptivity: p.receptivity || {}, appetites: p.appetites || {}, label: p.label, reason: p.reason, basis: p.basis || null };
        });
        if (hasReasons) reasonsRes.weights.forEach(function (w) {
            entry.reasons[w.reasonId] = { topicId: w.topicId, weight: w.weight, basis: w.basis, text: w.text, label: w.label };
        });
        if (hasAnnotations) annotationsRes.annotations.forEach(function (a) {
            entry.annotations[sxAnnotationScopeKey(a.topicId, a.scope, a.target)] = { topicId: a.topicId, label: a.label, scope: a.scope, target: a.target, basis: a.basis, text: a.text, stored: a.stored };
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
    function sxMapTalkClearPendingAnnotation(profileId, scopeKey) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.annotations) delete e.annotations[scopeKey];
    }
    // Move predictions parked under a placeholder key onto a real
    // profile id (when the Hot List door creates the profile a
    // receipt named, or the first confirm mints "You"). The scope
    // from the parked entry is the latest talk; predictions merge
    // with any already stored under the id, parked ones winning.
    function sxMapTalkPendingAdoptFrom(fromKey, profileId) {
        if (!profileId || !fromKey || profileId === fromKey) return;
        var parked = __sxMapTalkPending[fromKey];
        if (!parked) return;
        delete __sxMapTalkPending[fromKey];
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {}, annotations: {}, mentioned: [], futureQuestions: [] };
        if (parked.scope && parked.scope.length) entry.scope = parked.scope.slice();
        if (parked.mentioned && parked.mentioned.length) entry.mentioned = parked.mentioned.slice();
        Object.keys(parked.ratings || {}).forEach(function (k) { entry.ratings[k] = parked.ratings[k]; });
        Object.keys(parked.reasons || {}).forEach(function (k) { entry.reasons[k] = parked.reasons[k]; });
        Object.keys(parked.annotations || {}).forEach(function (k) { entry.annotations[k] = parked.annotations[k]; });
        if (parked.futureQuestions && parked.futureQuestions.length) entry.futureQuestions = parked.futureQuestions.slice();
        __sxMapTalkPending[profileId] = entry;
    }
    function sxMapTalkPendingAdopt(profileId) {
        sxMapTalkPendingAdoptFrom(__sxMapTalkPendingNew, profileId);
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
    // advocacy and receptivity as flank objects (each seeded from
    // what is already recorded — flat keys seed advocacy — so
    // nothing drops, with intensity the signed largest-|value|
    // pole, the shape the placard/Steward sliders write); activity
    // skins record give/receive poles directly, and a receptivity
    // prediction on an n-pole activity topic records the receive
    // placement beside the give placement. A receptivity-only
    // prediction leaves advocacy exactly as recorded; an
    // advocacy-only prediction leaves receptivity exactly as
    // recorded. Nothing here runs before the person confirms.
    function sxWritePredictedRating(profileId, topicId, poles, skinType, receptivity, appetites) {
        if (!profileId || !topicId || (!poles && !receptivity)) return false;
        poles = poles || {}; receptivity = receptivity || {}; appetites = appetites || {};
        // Appetite is the flank's stored intensity. On a
        // give/receive topic the advocacy appetite is the give
        // intensity and the receptivity appetite the receive
        // intensity (giveIntensity / receiveIntensity, where the
        // cross slider writes them); on flank topics each
        // appetite is its flank object's intensity.
        var advApp = (typeof appetites.advocacy === "number") ? appetites.advocacy
            : (typeof appetites.give === "number" ? appetites.give : null);
        var recApp = (typeof appetites.receptivity === "number") ? appetites.receptivity
            : (typeof appetites.receive === "number" ? appetites.receive : null);
        var hasPoles = Object.keys(poles).length > 0 || advApp !== null;
        var hasRec = Object.keys(receptivity).length > 0 || recApp !== null;
        if (!hasPoles && !hasRec) return false;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.setRating !== "function") return false;
            var existing = (typeof store.getRating === "function" && store.getRating(profileId, topicId)) || {};
            if (!existing || typeof existing !== "object") existing = {};
            function seedFlank(obj) {
                var out = {};
                if (obj && typeof obj === "object") Object.keys(obj).forEach(function (k) {
                    if (k !== "known" && typeof obj[k] === "number" && Number.isFinite(obj[k])) out[k] = obj[k];
                });
                return out;
            }
            function seedFlat(exclude) {
                var out = {};
                Object.keys(existing).forEach(function (k) {
                    if (exclude.indexOf(k) >= 0) return;
                    if (typeof existing[k] === "number" && Number.isFinite(existing[k])) out[k] = existing[k];
                });
                return out;
            }
            function finishFlank(flank, predicted, appetite) {
                // A line topic's scalar is the whole flank position:
                // named spectrum affinities are not a second authority
                // beside it. A stated appetite is the intensity;
                // otherwise preserve a recorded intensity, or seed
                // it exactly as the placard line commit does.
                if (typeof predicted.line === "number" && Number.isFinite(predicted.line)) {
                    var lineIntensity = (typeof appetite === "number" && Number.isFinite(appetite)) ? appetite
                        : (typeof flank.intensity === "number" && Number.isFinite(flank.intensity))
                        ? flank.intensity : Math.max(40, Math.abs(predicted.line));
                    return { line: predicted.line, intensity: lineIntensity };
                }
                Object.keys(predicted).forEach(function (k) { flank[k] = predicted[k]; });
                if (typeof appetite === "number" && Number.isFinite(appetite)) { flank.intensity = appetite; return flank; }
                var best = null, bestAbs = -1;
                Object.keys(flank).forEach(function (k) {
                    if (k === "intensity" || k === "line") return;
                    if (Math.abs(flank[k]) > bestAbs) { bestAbs = Math.abs(flank[k]); best = flank[k]; }
                });
                if (best !== null) flank.intensity = best;
                return flank;
            }
            var valObj = {};
            // Classic activity (Sex) stores give/receive; the other
            // activity maps (Quest, Dance) are dual-placement skins
            // whose flanks are advocacy/receptivity objects, exactly
            // as the placard writes them. Callers pass the skin id
            // when they have it; legacy "activity" means classic.
            var classic = (skinType === "activity" || skinType === "sexcapades");
            if (classic && !Object.keys(receptivity).length && typeof poles.give === "number") {
                // Exactly as before: give/receive poles directly,
                // appetites as the per-direction intensities.
                Object.keys(poles).forEach(function (k) { valObj[k] = poles[k]; });
                if (advApp !== null) valObj.giveIntensity = advApp;
                if (recApp !== null) valObj.receiveIntensity = recApp;
            } else if (classic && typeof poles.give === "number") {
                // N-pole activity topic: give placement (seeded from
                // the recorded give object or the flat mirror) and
                // receive placement, flat keys mirroring give.
                var give = finishFlank(Object.keys(seedFlank(existing.give)).length ? seedFlank(existing.give) : seedFlat(["give", "receive", "advocacy", "receptivity", "giveIntensity", "receiveIntensity", "intensity"]), poles, advApp);
                var receive = finishFlank(seedFlank(existing.receive), receptivity, recApp);
                if (Object.keys(give).length) {
                    valObj.give = give;
                    Object.keys(give).forEach(function (k) { valObj[k] = give[k]; });
                }
                valObj.receive = receive;
            } else {
                if (hasPoles) {
                    var advSeed = seedFlank(existing.advocacy);
                    if (!Object.keys(advSeed).length) advSeed = seedFlat(["advocacy", "receptivity", "give", "receive", "giveIntensity", "receiveIntensity", "intensity"]);
                    var adv = finishFlank(advSeed, poles, advApp);
                    valObj.advocacy = adv;
                    Object.keys(adv).forEach(function (k) { valObj[k] = adv[k]; });
                }
                if (hasRec && Object.keys(receptivity).length) valObj.receptivity = finishFlank(seedFlank(existing.receptivity), receptivity, recApp);
                // Give/receive topic on a dual-placement skin: the
                // appetites also land as giveIntensity /
                // receiveIntensity, the per-direction homes the
                // cross slider reads — the receptivity appetite
                // has no receptivity flank to ride on here.
                if (typeof poles.give === "number" || typeof poles.receive === "number") {
                    if (advApp !== null) valObj.giveIntensity = advApp;
                    if (recApp !== null) valObj.receiveIntensity = recApp;
                }
            }
            store.setRating(profileId, topicId, valObj);
            // Confirmed paste-back = explored (2026-12-13): record
            // per-person history only now, on confirm — never on
            // generation or parse. Poles discussed ride the entry.
            try { if (window.SX && typeof window.SX.sxRecordConversationHistory === "function") window.SX.sxRecordConversationHistory(profileId, { topic: topicId, poles: Object.keys(poles).concat(Object.keys(receptivity)), source: "paste-back" }); } catch (e) {}
            // Hand-confirmed: no flank of this topic still carries a
            // seed/test source. A confirmed prediction must leave the
            // On Deck seed/unreviewed queue — the converter's sources
            // are keyed give/receive, the stance hand-rating path
            // uses advocacy, so clear all of them (clearing an absent
            // key is a no-op). Without this, a topic imported with a
            // seed rating would stay on deck after the person
            // confirmed a paste-back prediction for it.
            if (typeof sxSetFlankSource === "function") {
                try {
                    sxSetFlankSource(profileId, topicId, "give", "manual");
                    sxSetFlankSource(profileId, topicId, "receive", "manual");
                    sxSetFlankSource(profileId, topicId, "advocacy", "manual");
                    sxSetFlankSource(profileId, topicId, "receptivity", "manual");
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
            if (typeof src.line === "number" && Number.isFinite(src.line)) return { line: src.line };
            var out = {}, any = false;
            Object.keys(src).forEach(function (k) {
                if (k === "intensity" || k === "line" || k === "known") return;
                if (typeof src[k] === "number" && Number.isFinite(src[k])) { out[k] = src[k]; any = true; }
            });
            return any ? out : null;
        } catch (e) { return null; }
    }

    // Recorded receptivity pole values for a topic, flat
    // { pole: value }, or null when none recorded. Stance skins
    // store the receptivity flank object; n-pole activity topics
    // store the receive placement. Intensity is derived; a line
    // scalar is the whole receptivity position on a line topic.
    function sxMapTalkRecordedReceptivity(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var src = (r.receptivity && typeof r.receptivity === "object") ? r.receptivity
                : (r.receive && typeof r.receive === "object") ? r.receive : null;
            if (!src) return null;
            if (typeof src.line === "number" && Number.isFinite(src.line)) return { line: src.line };
            var out = {}, any = false;
            Object.keys(src).forEach(function (k) {
                if (k === "intensity" || k === "line" || k === "known") return;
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
    // Recorded appetites for a topic, flat { advocacy, receptivity,
    // give, receive } with only the homes actually stored, or null.
    // Mirrors sxWritePredictedRating's homes: flank intensity,
    // giveIntensity / receiveIntensity, flat intensity.
    function sxMapTalkRecordedAppetites(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var out = {}, any = false;
            function put(k, v) { if (typeof v === "number" && Number.isFinite(v)) { out[k] = v; any = true; } }
            if (r.advocacy && typeof r.advocacy === "object") put("advocacy", r.advocacy.intensity);
            if (r.receptivity && typeof r.receptivity === "object") put("receptivity", r.receptivity.intensity);
            if (r.give && typeof r.give === "object") put("give", r.give.intensity);
            if (r.receive && typeof r.receive === "object") put("receive", r.receive.intensity);
            put("give", r.giveIntensity); put("receive", r.receiveIntensity);
            if (!any) put("advocacy", r.intensity);
            return any ? out : null;
        } catch (e) { return null; }
    }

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
            var ok = !!setFn(profileId, entry.topicId, entry.reasonId, entry.weight, "steward-" + (entry.basis === "stated" ? "stated" : "inferred"), entry.flank || null, { confirmed: true });
            if (ok) { try { if (window.SX && typeof window.SX.sxRecordConversationHistory === "function") window.SX.sxRecordConversationHistory(profileId, { topic: entry.topicId, reasons: [ entry.reasonId ], source: "paste-back" }); } catch (e) {} }
            return ok;
        } catch (e) { return false; }
    }

    // Write one confirmed annotation to the profile notes store (the
    // same store the next prompt reads as inference material — that is
    // what makes the rounds deepen on annotations too). The stored
    // text carries the scope tag for pole/reason annotations, so the
    // scope survives in the plain-string notes. Appends — never
    // replaces — so notes already on the topic are preserved; an
    // exact duplicate is not duplicated. The Share choice applies to
    // THIS string only and travels with the write (privacy fix
    // 2026-12-11): private unless the person ticks Share at confirm
    // time, and ticking it never exposes the topic's other strings.
    // The note store caps new notes at 255 characters (owner ruling
    // 2026-12-11); the parser already enforces it, and this is the
    // second gate — an overlength write is refused, never truncated.
    function sxWritePendingAnnotation(profileId, topicId, storedText, shared) {
        if (!profileId || !topicId) return false;
        try {
            // Notes live on SX.State (SexcapadesEngine.State), not on
            // FlexcapadesStore (a small 16-method object without
            // getNotes/appendNote) — the Store path never worked, so a
            // confirmed annotation silently failed to record.
            var st = (window.SX && window.SX.State) || null;
            if (st && typeof st.appendNote === "function") return !!st.appendNote(profileId, topicId, storedText, shared === true);
            var store = window.FlexcapadesStore;
            if (!store || typeof store.appendNote !== "function") return false;
            return !!store.appendNote(profileId, topicId, storedText, shared === true);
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
    // "Go to Hot List" (owner ruling 2026-12-09): the dialog confirm
    // list is gone — On Deck (the Hot List queue) is the single
    // confirm surface. After a successful paste-back parse the dialog
    // shows this button instead; one tap makes sure the "You" profile
    // exists and is the active profile (so the queue has a home),
    // turns on the On Deck queue, and opens the Hot List. The tap
    // itself records nothing — the predictions stay pending until the
    // person confirms them on deck. The Hot List can resume its
    // previous render instead of re-rendering (or bounce the hash
    // first), so the On Deck queue is re-asserted after the view
    // settles. targetProfileId (optional): when the paste-back
    // belongs to a multi-person conversation, open the Hot List for
    // that participant directly — a real profile, already in the
    // store — instead of creating a "You" profile. The other
    // participants are reached by switching profile tabs; the same
    // paste-back's predictions wait under each profile's id.
    function sxGoToHotListOnDeck(targetProfileId, receiptPeople) {
        // Receipt-named new people (2026-12-13): this door is the
        // explicit act that creates their profiles — real tabs,
        // parked predictions adopted, joined to the selection —
        // before On Deck opens, so confirming there always has a
        // profile to record into. Creation failure leaves the
        // predictions parked under their placeholder keys.
        if (Array.isArray(receiptPeople)) {
            receiptPeople.forEach(function (person) {
                if (person && (person.isNew || person.isYou)) {
                    var wasTarget = targetProfileId && person.id === targetProfileId;
                    var created = sxCreateReceiptProfile(person);
                    if (wasTarget && created) targetProfileId = created;
                    // Auto-apply the parked receipt onto the profile
                    // just created (2026-12-14): creation was the
                    // only gate; uncertain lines stay pending.
                    var realId = created || (person.id && String(person.id).indexOf("__new__") !== 0 ? person.id : null);
                    if (realId) {
                        var pend = sxMapTalkPending(realId);
                        if (pend) {
                            var applied = sxAutoApplyReceipt(realId, {
                                ratings: Object.keys(pend.ratings || {}).map(function (tid) {
                                    var r = pend.ratings[tid];
                                    return { topicId: tid, label: r.label, poles: r.poles, receptivity: r.receptivity, appetites: r.appetites, reason: r.reason, basis: r.basis };
                                }),
                                weights: Object.keys(pend.reasons || {}).map(function (rid) {
                                    var w = pend.reasons[rid];
                                    return { topicId: w.topicId, label: w.label, reasonId: rid, text: w.text, weight: w.weight, basis: w.basis };
                                }),
                                annotations: Object.keys(pend.annotations || {}).map(function (k) { return pend.annotations[k]; }),
                                futureQuestions: pend.futureQuestions || []
                            });
                            applied.waiting.forEach(function () {});
                            Object.keys(pend.ratings || {}).forEach(function (tid) {
                                if (!applied.waiting.some(function (w) { return w.topicId === tid; })) delete pend.ratings[tid];
                            });
                            pend.reasons = {};
                            pend.annotations = {};
                            pend.futureQuestions = [];
                        }
                    }
                }
            });
        }
        var targetOk = false;
        try {
            if (targetProfileId) {
                var store0 = window.FlexcapadesStore;
                if (store0 && typeof store0.getProfile === "function" && store0.getProfile(targetProfileId)) targetOk = true;
            }
        } catch (e) {}
        try {
            if (targetOk) {
                var storeT = window.FlexcapadesStore;
                if (storeT && typeof storeT.setActiveProfileId === "function") storeT.setActiveProfileId(targetProfileId);
            } else {
                var pid = sxEnsureRatingProfile();
                if (pid) {
                    var store = window.FlexcapadesStore;
                    if (store && typeof store.setActiveProfileId === "function") store.setActiveProfileId(pid);
                }
            }
        } catch (e) {}
        // The paste-back may have come from a dialog that sits on top
        // of the Hot List (the cartography dialog is a modal) — close
        // it, or the Hot List opens behind it and its rows are never
        // reachable. And the Hot List may already be open for a
        // different profile (the cartography entry lives on the Hot
        // List, opened for the empty-profile preview): goList()
        // early-returns when the list dialog is open, so the outline
        // would keep rendering for that profile and never see the
        // pending predictions, which live under the "You" id. Closing
        // it first makes goList() take the hash path and re-open the
        // list for the active ("You") profile — the hash router opens
        // for Mt, which setActiveProfileId just set. Both closes are
        // no-ops when the dialog in question is not open (the
        // Setter/Scribe flows), so this changes nothing for them.
        try {
            var closeDlg = (window.SX && window.SX.sxDialog && typeof window.SX.sxDialog.closeById === "function")
                ? function (id) { window.SX.sxDialog.closeById(id); }
                : function (id) { var d = document.getElementById(id); if (d && d.open && typeof d.close === "function") d.close(); };
            closeDlg("cartographyDialog");
            closeDlg("sxUniversalPastebackDialog");
            closeDlg("outlineDialog");
        } catch (e) {}
        try {
            var cb = document.getElementById("outlineShowOnDeck");
            if (cb) cb.checked = true;
            if (window.SX) window.SX.sxOnDeck = true;
        } catch (e) {}
        try {
            if (window.SX && typeof window.SX.sxOpenList === "function") window.SX.sxOpenList();
            else {
                var item = document.querySelector('#viewNavMenu [data-view-target="list"]');
                if (item) item.click();
                else location.hash = "#app/list";
            }
        } catch (e) {
            try { location.hash = "#app/list"; } catch (e2) {}
        }
        setTimeout(function () {
            try {
                var cb2 = document.getElementById("outlineShowOnDeck");
                if (cb2) { cb2.checked = true; cb2.dispatchEvent(new Event("change", { bubbles: true })); }
                if (window.SX) window.SX.sxOnDeck = true;
            } catch (e) {}
        }, 300);
    }


    // Auto-apply (owner ruling 2026-12-14): explicit, inferred
    // and set-by-hand receipt lines apply on paste-back — the
    // person just talked; manual rating and per-topic
    // confirmation are gone. Review-after replaces gate-before:
    // every applied batch lands in a movement log (before ->
    // after, basis, reason) with one-tap undo per topic or for
    // the whole batch, restoring the exact prior rating object /
    // reason weight / note absence. Only uncertain: lines stay
    // pending On Deck. The log is session state; the ratings,
    // reasons, notes and future questions it records are profile
    // data and persist/export with the profile.
    var __sxMovementLog = {};
    var __sxMovementSeq = 0;
    function sxMovementLog(profileId) {
        return (profileId && __sxMovementLog[profileId]) || [];
    }
    function sxClonePlain(v) {
        if (v === null || v === undefined) return null;
        try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
    }
    // Apply one person's parsed receipt bucket to a real loaded
    // profile. bucket: { ratings, weights, annotations,
    // futureQuestions }. Returns { applied, waiting, batch } —
    // waiting holds the uncertain lines left pending.
    function sxAutoApplyReceipt(profileId, bucket) {
        var out = { applied: 0, waiting: [], batch: null };
        if (!profileId || !bucket) return out;
        var store = null;
        try { store = window.FlexcapadesStore; } catch (e) {}
        if (!store || typeof store.getProfile !== "function" || !store.getProfile(profileId)) return out;
        var skinType = "stance";
        try { var sk = sxMapTalkSkin(); if (sk && (sk.id || sk.type)) skinType = sk.id || sk.type; } catch (e) {}
        var items = [];
        (bucket.ratings || []).forEach(function (pred) {
            var basis = pred.basis || "inferred";
            if (basis === "uncertain") { out.waiting.push(pred); return; }
            var beforeRaw = sxClonePlain(store.getRating(profileId, pred.topicId));
            var before = {
                poles: sxMapTalkRecordedPoles(profileId, pred.topicId),
                receptivity: sxMapTalkRecordedReceptivity(profileId, pred.topicId),
                appetites: sxMapTalkRecordedAppetites(profileId, pred.topicId)
            };
            if (!sxWritePredictedRating(profileId, pred.topicId, pred.poles || {}, skinType, pred.receptivity || {}, pred.appetites || {})) { out.waiting.push(pred); return; }
            items.push({
                kind: "rating", topicId: pred.topicId, label: pred.label || pred.topicId,
                basis: basis, reason: pred.reason || "", before: before, beforeRaw: beforeRaw,
                after: { poles: pred.poles || {}, receptivity: pred.receptivity || {}, appetites: pred.appetites || {} },
                undone: false
            });
            out.applied += 1;
        });
        (bucket.weights || []).forEach(function (w) {
            var beforeW = sxMapTalkRecordedReasonWeight(profileId, w.topicId, w.reasonId);
            if (!sxWritePredictedReason(profileId, { topicId: w.topicId, reasonId: w.reasonId, weight: w.weight, basis: w.basis })) return;
            items.push({
                kind: "reason", topicId: w.topicId, label: w.label || w.topicId, reasonId: w.reasonId,
                text: w.text || w.reasonId, basis: w.basis || "inferred",
                before: beforeW, after: w.weight, undone: false
            });
            out.applied += 1;
        });
        (bucket.annotations || []).forEach(function (a) {
            var existing = [];
            try {
                var st = (window.SX && window.SX.State) || null;
                var all = st && typeof st.getNotes === "function" ? st.getNotes(profileId) || {} : {};
                if (Array.isArray(all[a.topicId])) existing = all[a.topicId].slice();
            } catch (e) {}
            var wasThere = existing.indexOf(a.stored) >= 0;
            if (!sxWritePendingAnnotation(profileId, a.topicId, a.stored, false)) return;
            items.push({
                kind: "annotation", topicId: a.topicId, label: a.label || a.topicId,
                basis: a.basis || "inferred", text: a.text || "", stored: a.stored,
                wasThere: wasThere, undone: false
            });
            out.applied += 1;
        });
        (bucket.futureQuestions || []).forEach(function (q) {
            var recorded = false;
            try {
                if (window.SX && typeof window.SX.sxRecordFutureQuestion === "function") {
                    recorded = !!window.SX.sxRecordFutureQuestion(profileId, { topic: q.topicId, question: q.question, source: "paste-back" });
                }
            } catch (e) {}
            if (!recorded) return;
            items.push({
                kind: "future-question", topicId: q.topicId, label: q.label || q.topicId,
                basis: "inferred", text: q.question, undone: false
            });
            out.applied += 1;
        });
        if (items.length) {
            __sxMovementSeq += 1;
            var batch = { id: "batch-" + __sxMovementSeq, at: new Date().toISOString(), profileId: profileId, items: items };
            (__sxMovementLog[profileId] || (__sxMovementLog[profileId] = [])).unshift(batch);
            if (__sxMovementLog[profileId].length > 20) __sxMovementLog[profileId] = __sxMovementLog[profileId].slice(0, 20);
            out.batch = batch;
        }
        return out;
    }
    // Undo one movement-log item: restore the exact prior state.
    function sxUndoMovementItem(profileId, batchId, itemIndex) {
        var batches = __sxMovementLog[profileId] || [];
        var batch = null;
        batches.forEach(function (b) { if (b.id === batchId) batch = b; });
        if (!batch) return false;
        var item = batch.items[itemIndex];
        if (!item || item.undone) return false;
        var store = null;
        try { store = window.FlexcapadesStore; } catch (e) {}
        try {
            if (item.kind === "rating") {
                if (!store || typeof store.getProfile !== "function") return false;
                var ratings = store.getProfile(profileId);
                if (!ratings) return false;
                if (item.beforeRaw === null) delete ratings[item.topicId];
                else ratings[item.topicId] = sxClonePlain(item.beforeRaw);
                if (typeof store.markDirty === "function") store.markDirty(profileId);
            } else if (item.kind === "reason") {
                if (item.before === null || item.before === undefined) {
                    if (typeof window.__sxClearReasonWeight !== "function") return false;
                    window.__sxClearReasonWeight(profileId, item.topicId, item.reasonId);
                } else {
                    if (typeof window.__sxSetReasonWeight !== "function") return false;
                    window.__sxSetReasonWeight(profileId, item.topicId, item.reasonId, item.before, "steward-inferred", null, { confirmed: true });
                }
            } else if (item.kind === "annotation") {
                if (!item.wasThere) {
                    var st = (window.SX && window.SX.State) || null;
                    var notes = st && st.raw && st.raw.notes ? st.raw.notes[profileId] : null;
                    if (notes && Array.isArray(notes[item.topicId])) {
                        notes[item.topicId] = notes[item.topicId].filter(function (n) { return n !== item.stored; });
                    }
                    if (store && typeof store.markDirty === "function") store.markDirty(profileId);
                }
            } else if (item.kind === "future-question") {
                if (window.SX && typeof window.SX.sxClearFutureQuestion === "function") {
                    window.SX.sxClearFutureQuestion(profileId, item.topicId, item.text);
                }
            } else return false;
        } catch (e) { return false; }
        item.undone = true;
        return true;
    }
    function sxUndoMovementBatch(profileId, batchId) {
        var batches = __sxMovementLog[profileId] || [];
        var batch = null;
        batches.forEach(function (b) { if (b.id === batchId) batch = b; });
        if (!batch) return 0;
        var n = 0;
        for (var i = batch.items.length - 1; i >= 0; i--) {
            if (sxUndoMovementItem(profileId, batchId, i)) n += 1;
        }
        return n;
    }

    // Parse a paste-back, auto-apply what it establishes, and show the "Go to Hot List" button when
    // it yields anything to confirm. Shared by the Setter and Scribe
    // paste fields. topicIds: the talk's topics (the map-talk
    // context). Both blocks are parsed independently and fail-closed
    // per block: a bad ratings block never voids a good reasons
    // block, or the reverse. Returns { ratings, reasons, profiles }.
    // A valid block stores its predictions in the On Deck pending
    // state and shows the button; an invalid block shows the error
    // and records nothing; no valid block shows no button. There is
    // no confirm list in the dialog — confirming happens on deck.
    // opts.participants (optional): [{ id, name }] for a personal
    // conversation's cast. Each person's predictions file under
    // their own profile id in the pending store — one paste-back
    // covers everyone; switching profile tabs shows that person's
    // pending predictions. Names the receipt carries beyond the
    // cast resolve the same way (loaded profile, new profile at
    // the door, or a warned-off archetype voice); a receipt naming
    // no one files under the "You" key, as before.
    function sxHandleRatingPaste(rawText, topicIds, container, statusEl, opts) {
        var basePeople = (opts && Array.isArray(opts.participants)) ? opts.participants : [];
        // Receipt PROFILE resolution (2026-12-13): names the receipt
        // itself carries resolve against loaded profiles here, in
        // the one shared handler, so every door (Scribe, Setter,
        // universal paste-back, cartography, Interview Me) behaves
        // the same. A name with no visible loaded profile becomes a
        // new person whose profile the Hot List door creates; an
        // archetype/sample voice name becomes no one, with a warning.
        var receiptNames = sxReceiptProfileNames(rawText);
        var resolution = sxResolveReceiptPeople(receiptNames, basePeople);
        var people = resolution.people;
        var validNames = people.length ? people.map(function (p) { return p.name; }) : null;
        // Full map (2026-12-12): the discussion may range over any
        // topic on the map, so a predicted line for a discussed
        // topic outside the talk's opening list is valid — the
        // valid set is the whole map, not only the listed topics.
        var allTopicIds = sxMapTalkTopics().map(function (t) { return t.id; });
        var validIds = (topicIds || []).concat(allTopicIds.filter(function (id) { return (topicIds || []).indexOf(id) < 0; }));
        var realIds = people.filter(function (p) { return p.id && String(p.id).indexOf("__new__") !== 0; }).map(function (p) { return p.id; });
        var valid = sxMapTalkValidTopics(validIds, realIds.length ? realIds : null);
        var res = sxParsePredictedRatings(rawText, valid, validNames);
        var lookup = sxMapTalkReasonLookup(validIds);
        var res2 = sxParsePredictedReasons(rawText, lookup, validNames);
        var res3 = sxParsePredictedAnnotations(rawText, valid, lookup, validNames);
        var res4 = sxParseMentionedTopics(rawText, valid, validNames);
        var res5 = sxParseFutureQuestions(rawText, valid, validNames);
        // The paste-back's predictions become the On Deck pending
        // state, filed per person: a loaded profile's id, a new
        // person's placeholder key (adopted onto the created
        // profile at the door), or the "You" key when the receipt
        // names no one. Confirming or skipping a row on deck clears
        // that row's pending entry; nothing records before confirm.
        var pendingKey = sxMapTalkPendingKey();
        var byProfile = {};
        var bucketFor = function (profileName) {
            if (!profileName) return null;
            var hit = null;
            people.forEach(function (p) { if (String(p.name).toLowerCase() === String(profileName).toLowerCase()) hit = p; });
            return hit;
        };
        var bucket = function (person) {
            var id = person ? person.id : pendingKey;
            return byProfile[id] || (byProfile[id] = {
                id: id, name: person ? person.name : "You",
                isNew: !!(person && person.isNew), isYou: !!(person && person.isYou),
                ratings: [], weights: [], annotations: [], mentioned: [], futureQuestions: []
            });
        };
        (res.predictions || []).forEach(function (p) { bucket(bucketFor(p.profileName)).ratings.push(p); });
        (res2.weights || []).forEach(function (w) { bucket(bucketFor(w.name)).weights.push(w); });
        (res3.annotations || []).forEach(function (a) { bucket(bucketFor(a.profileName)).annotations.push(a); });
        (res4.mentioned || []).forEach(function (m) { bucket(bucketFor(m.profileName)).mentioned.push(m); });
        (res5.questions || []).forEach(function (q) { bucket(bucketFor(q.profileName)).futureQuestions.push(q); });
        var bucketIds = Object.keys(byProfile);
        // Auto-apply (2026-12-14): a bucket filed under a real
        // loaded profile applies now — explicit/inferred ratings,
        // reason weights, annotations, future questions — under
        // the movement log. Only uncertain lines stay pending.
        // A bucket parked under a placeholder (new person, or no
        // profile yet) stays pending whole and auto-applies when
        // the Hot List door creates the profile.
        var appliedCount = 0;
        bucketIds.forEach(function (pid) {
            var bk = byProfile[pid];
            bk.applied = 0;
            if (String(pid).indexOf("__new__") === 0) return;
            var store0 = null;
            try { store0 = window.FlexcapadesStore; } catch (e) {}
            if (!store0 || typeof store0.getProfile !== "function" || !store0.getProfile(pid)) return;
            var applied = sxAutoApplyReceipt(pid, bk);
            bk.applied = applied.applied;
            appliedCount += applied.applied;
            bk.ratings = applied.waiting;
            bk.weights = [];
            bk.annotations = [];
            bk.futureQuestions = [];
        });
        if (!bucketIds.length) {
            sxMapTalkPendingSet(pendingKey, topicIds || [], res, res2, res3, res4, res5);
            if (people.length === 1) sxMapTalkPendingSet(people[0].id, topicIds || [], res, res2, res3, res4, res5);
        } else {
            bucketIds.forEach(function (pid) {
                var bk = byProfile[pid];
                sxMapTalkPendingSet(pid, topicIds || [],
                    { delimited: true, invalid: false, predictions: bk.ratings },
                    { delimited: true, invalid: false, weights: bk.weights },
                    { delimited: true, invalid: false, annotations: bk.annotations },
                    { delimited: true, invalid: false, mentioned: bk.mentioned || [] },
                    { delimited: true, invalid: false, questions: bk.futureQuestions || [] });
            });
        }
        var waitingCount = bucketIds.reduce(function (n, pid) {
            var bk = byProfile[pid];
            return n + bk.ratings.length + bk.weights.length + bk.annotations.length + bk.mentioned.length + (bk.futureQuestions || []).length;
        }, 0);
        var newPeople = people.filter(function (p) { return p.isNew && byProfile[p.id]; });
        if (statusEl) {
            var msgs = [];
            resolution.voices.forEach(function (name) {
                msgs.push(name + " is an archetype/sample voice, not a person — nothing was filed under that name and no profile was created for it.");
            });
            if (res.delimited && res.invalid) msgs.push("Predicted ratings not used: " + (res.error || "the block could not be read."));
            else if (res.delimited && res.rejections && res.rejections.length) msgs.push("Some predicted-rating lines were not used: " + res.rejections.map(function (r) { return r.error; }).join(" "));
            if (res2.delimited && res2.invalid) msgs.push("Predicted reasons not used: " + (res2.error || "the block could not be read."));
            if (res3.delimited && res3.invalid) msgs.push("Annotations not used: " + (res3.error || "the block could not be read."));
            if (res5.delimited && res5.invalid) msgs.push("Future questions not used: " + (res5.error || "the block could not be read."));
            else if (res5.delimited && res5.rejections && res5.rejections.length) msgs.push("Some future-question lines were not used: " + res5.rejections.map(function (r) { return r.error; }).join(" "));
            if (!waitingCount && !appliedCount) {
                statusEl.textContent = msgs.join(" ");
            } else if (!waitingCount) {
                statusEl.textContent = (msgs.length ? msgs.join(" ") + " " : "")
                    + appliedCount + " item" + (appliedCount === 1 ? "" : "s") + " applied from the receipt — see the movement log On Deck to review or undo.";
            } else {
                var bits = [];
                bucketIds.forEach(function (pid) {
                    var bk = byProfile[pid];
                    var who = people.length ? " for " + bk.name : "";
                    if (bk.ratings.length) bits.push(bk.ratings.length + " predicted rating" + (bk.ratings.length === 1 ? "" : "s") + who);
                    if (bk.weights.length) bits.push(bk.weights.length + " predicted reason" + (bk.weights.length === 1 ? "" : "s") + who);
                    if (bk.annotations.length) bits.push(bk.annotations.length + " annotation" + (bk.annotations.length === 1 ? "" : "s") + who);
                    if ((bk.futureQuestions || []).length) bits.push(bk.futureQuestions.length + " future question" + (bk.futureQuestions.length === 1 ? "" : "s") + who);
                });
                var notice = "";
                if (newPeople.length) {
                    notice = " No profile named " + newPeople.map(function (p) { return p.name; }).join(" or ")
                        + " is loaded on this map yet — going to the Hot List creates "
                        + (newPeople.length === 1 ? "one with that name" : "profiles with those names")
                        + " (rename or fill in details anytime) and the receipt applies then, under the movement log. Until then nothing is lost: it waits here.";
                }
                statusEl.textContent = (msgs.length ? msgs.join(" ") + " " : "")
                    + (appliedCount ? appliedCount + " item" + (appliedCount === 1 ? "" : "s") + " applied from the receipt (movement log On Deck, undo there). " : "")
                    + bits.join(" and ") + " are waiting on the Hot List" + (newPeople.length ? " for the new profile" : " — only uncertain lines wait for your decision") + "." + notice;
            }
        }
        if (container) {
            container.replaceChildren();
            if (!waitingCount && !appliedCount) {
                container.hidden = true;
            } else {
                container.hidden = false;
                var btn = document.createElement("button");
                btn.type = "button";
                btn.className = "action-btn";
                btn.setAttribute("data-sx-goto-hotlist", "1");
                btn.textContent = newPeople.length === 1
                    ? "Create profile " + newPeople[0].name + " and go to Hot List"
                    : newPeople.length > 1 ? "Create profiles and go to Hot List" : "Go to Hot List";
                // Open the Hot List for the first person (in receipt
                // order) who has anything to confirm. The others are
                // reached by switching profile tabs — the same
                // paste-back's predictions wait under each profile.
                var targetId = null;
                for (var i = 0; i < people.length; i++) {
                    var bk3 = byProfile[people[i].id];
                    if (bk3 && ((bk3.ratings.length + bk3.weights.length + bk3.annotations.length + bk3.mentioned.length + (bk3.futureQuestions || []).length + (bk3.applied || 0)) > 0)) { targetId = people[i].id; break; }
                }
                btn.addEventListener("click", function () { sxGoToHotListOnDeck(targetId, people); });
                container.appendChild(btn);
            }
        }
        return { ratings: res, reasons: res2, annotations: res3, mentioned: res4, futureQuestions: res5, applied: appliedCount, profiles: byProfile, people: people, voices: resolution.voices };
    }

    SX.sxMapTalkReference = null;
    SX.sxMapTalkContext = null;
    SX.sxMapTalkSkin = sxMapTalkSkin;
    SX.sxMapTalkTopics = sxMapTalkTopics;
    SX.sxFullMapAppendixText = sxFullMapAppendixText;
    SX.sxFullMapInstructionText = sxFullMapInstructionText;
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
    if (typeof sxPastebackContractInstruction === "function") SX.sxPastebackContractInstruction = sxPastebackContractInstruction;
    SX.sxRatingWidgetInstructionText = sxRatingWidgetInstructionText;
    SX.sxMapTalkValidTopics = sxMapTalkValidTopics;
    SX.sxParsePredictedRatings = sxParsePredictedRatings;
    SX.sxMapTalkReasonTopics = sxMapTalkReasonTopics;
    SX.sxMapTalkReasonLookup = sxMapTalkReasonLookup;
    SX.sxMapTalkReasonIdsBlock = sxMapTalkReasonIdsBlock;
    SX.sxPredictedReasonsInstruction = sxPredictedReasonsInstruction;
    SX.sxPredictedAnnotationsInstruction = sxPredictedAnnotationsInstruction;
    SX.sxParsePredictedAnnotations = sxParsePredictedAnnotations;
    SX.sxAnnotationScopeKey = sxAnnotationScopeKey;
    SX.sxAnnotationStoredText = sxAnnotationStoredText;
    SX.sxWritePendingAnnotation = sxWritePendingAnnotation;
    SX.sxParsePredictedReasons = sxParsePredictedReasons;
    SX.sxParseMentionedTopics = sxParseMentionedTopics;
    SX.sxParseFutureQuestions = sxParseFutureQuestions;
    SX.sxConversationDirectionInstruction = sxConversationDirectionInstruction;
    SX.sxAutoApplyReceipt = sxAutoApplyReceipt;
    SX.sxClipboardPasteReceipt = sxClipboardPasteReceipt;
    SX.sxWrapCopyPasteFields = sxWrapCopyPasteFields;
    SX.sxMovementLog = sxMovementLog;
    SX.sxUndoMovementItem = sxUndoMovementItem;
    SX.sxUndoMovementBatch = sxUndoMovementBatch;
    SX.sxMapTalkRecordedPoles = sxMapTalkRecordedPoles;
    SX.sxMapTalkRecordedReceptivity = sxMapTalkRecordedReceptivity;
    SX.sxMapTalkRecordedAppetites = sxMapTalkRecordedAppetites;
    SX.sxMapTalkRatingChanges = sxMapTalkRatingChanges;
    SX.sxMapTalkSigned = sxMapTalkSigned;
    SX.sxMapTalkRecordedReasonWeight = sxMapTalkRecordedReasonWeight;
    SX.sxMapTalkReasonChange = sxMapTalkReasonChange;
    SX.sxWritePredictedReason = sxWritePredictedReason;
    SX.sxRatingYouProfileId = sxRatingYouProfileId;
    SX.sxRatingSuggestionsTarget = sxRatingSuggestionsTarget;
    SX.sxEnsureRatingProfile = sxEnsureRatingProfile;
    SX.sxWritePredictedRating = sxWritePredictedRating;
    SX.sxMapTalkPending = sxMapTalkPending;
    SX.sxMapTalkPendingSet = sxMapTalkPendingSet;
    SX.sxMapTalkPendingKey = sxMapTalkPendingKey;
    SX.sxMapTalkClearPendingRating = sxMapTalkClearPendingRating;
    SX.sxMapTalkClearPendingReason = sxMapTalkClearPendingReason;
    SX.sxMapTalkClearPendingAnnotation = sxMapTalkClearPendingAnnotation;
    SX.sxMapTalkPendingAdopt = sxMapTalkPendingAdopt;
    SX.sxMapTalkPendingAdoptFrom = sxMapTalkPendingAdoptFrom;
    SX.sxReceiptProfileNames = sxReceiptProfileNames;
    SX.sxResolveReceiptPeople = sxResolveReceiptPeople;
    SX.sxCreateReceiptProfile = sxCreateReceiptProfile;
    SX.sxHandleRatingPaste = sxHandleRatingPaste;
    if (typeof sxOpenUniversalPasteback === "function") SX.sxOpenUniversalPasteback = sxOpenUniversalPasteback;
    SX.sxGoToHotListOnDeck = sxGoToHotListOnDeck;
})();
