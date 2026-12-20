        /* Wave 2 (Concept B) Card-First Progressive Studio, 2026-12-15.
           Strictly additive, single-switch reversible module: it activates
           only under ?ui=deck, creates its own DOM (no classic markup is
           deleted, gutted, or rewritten -- #outlineDialog and
           .view-nav-menu stay exactly as shipped), and every style rule
           lives in 08-card-deck.css scoped under body.sx-deck-mode /
           #sxDeckRoot. no ui=deck returns before any
           DOM or class is added, so the classic UI is byte-for-byte the
           shipped one. Removing this module + its CSS component + its
           one line in build-bundle.py parts removes the deck entirely.

           Reuse, do not fork:
           - Order: sxComputeGuidedLadder() (the Guided Ladder), flattened
             in phase order -- the same order the Hot List renders.
           - Widget: sxBuildOutlineRow() builds the canonical row (cross
             sliders, trilinear line, polygon/triangle inline widget,
             pole-space canvas, plain give/receive + single sliders,
             marks, note editor). The deck only frames that row as a
             card; it never re-implements a widget.
           - Writes: cross/polygon/pole-space widgets write through their
             own canonical persisters exactly as in the Hot List. Plain
             range sliders, marks, and the note editor are delegated by
             #outlineSections in classic mode, so the deck registers the
             same handlers on its card and calls the same write paths
             (sxOutlineWriteDir / sxStoreFlankRating /
             sxCommitLinePlacement / sxOutlineClearDir /
             sxClearTopicRating, Qe/Je/et marks, tt notes +
             sxSetNoteShared, sxTouchProfile, milestone checks). No
             rating semantics change: a missing rating stays "no
             position", direction is never contracted, Veil/privacy
             handling is untouched, and the Sex 18+ gate is not touched
             (this module runs inside the already-gated app).
           - Reveal/compare: the Wave 1B wiring (profile About +
             #profileArchetypeBtn, window.SX.sxStartCompare).
           - Navigation: More/Map/List click the existing
             .view-nav-menu items, so every classic view stays reachable
             through its own route. */
        !function () {
            "use strict";
            var uiParam = null;
            try {
                uiParam = new URLSearchParams(window.location.search || "").get("ui");
            } catch (err) { uiParam = null; }
            if (uiParam !== "deck") return;

            var REVEAL_AFTER = 6;
            var root = null, cardEl = null, tabsEl = null, sheetEl = null;
            var state = {
                tab: "rate",          // rate | map | compare | more | view
                index: 0,             // position in flattened ladder
                reveal: false,        // showing the Discovery Reveal card
                done: false,          // showing the end-of-ladder card
                sig: "", sigSkin: "", sigPid: "",  // skin/profile watch
                ids: [], phases: [], topicMap: null, total: 0,
                ready: false, interacted: false
            };

            function pid() {
                try { return sxActiveProfileId(); } catch (err) { return null; }
            }
            function skinId() {
                return String((window.SX && window.SX.SX_ACTIVE_SKIN) || "");
            }
            function el(tag, cls, text) {
                var n = document.createElement(tag);
                if (cls) n.className = cls;
                if (text != null) n.textContent = text;
                return n;
            }
            function btn(cls, text, label) {
                var b = el("button", cls, text);
                b.type = "button";
                if (label) b.setAttribute("aria-label", label);
                return b;
            }
            function revealSeenKey() {
                return "sx-deck-reveal:" + skinId() + ":" + String(pid() || "");
            }
            function revealSeen() {
                try { return SexcapadesRuntime.Storage.session.get(revealSeenKey()) === "1"; }
                catch (err) { return false; }
            }
            function markRevealSeen() {
                try { SexcapadesRuntime.Storage.session.set(revealSeenKey(), "1"); }
                catch (err) { /* session flag only; reveal may repeat */ }
            }

            /* ---- ladder data (Guided Ladder, flattened) ---- */
            function loadLadder() {
                var guided = null;
                try { guided = sxComputeGuidedLadder(); } catch (err) { guided = null; }
                if (!guided || !Array.isArray(guided.phases) || !guided.phases.length) return false;
                var ids = [];
                guided.phases.forEach(function (p) {
                    (p.ids || []).forEach(function (id) { ids.push(id); });
                });
                if (!ids.length || !guided.topicMap) return false;
                state.ids = ids;
                state.phases = guided.phases;
                state.topicMap = guided.topicMap;
                state.total = guided.totalTopics || ids.length;
                return true;
            }
            function phaseFor(index) {
                var acc = 0;
                for (var i = 0; i < state.phases.length; i++) {
                    var p = state.phases[i];
                    var len = (p.ids || []).length;
                    if (index < acc + len) {
                        return { phase: p, inPhase: index - acc, phaseLen: len };
                    }
                    acc += len;
                }
                var last = state.phases[state.phases.length - 1];
                return { phase: last, inPhase: 0, phaseLen: (last.ids || []).length };
            }
            function isRated(id) {
                try { return Boolean(sxIsOutlineRated(id, pid())); }
                catch (err) { return false; }
            }
            function ratedCount(ids) {
                var n = 0;
                (ids || state.ids).forEach(function (id) { if (isRated(id)) n++; });
                return n;
            }
            function firstUnrated() {
                for (var i = 0; i < state.ids.length; i++) {
                    if (!isRated(state.ids[i])) return i;
                }
                return Math.max(0, state.ids.length - 1);
            }

            /* ---- classic view routing (reuse .view-nav-menu) ---- */
            function clickViewItem(target) {
                var item = document.querySelector(
                    '#viewNavMenu [data-view-target="' + target + '"]');
                if (item) { item.click(); return true; }
                return false;
            }
            function anyViewOpen() {
                return Boolean(document.body && document.body.hasAttribute("data-sx-view"));
            }
            function goClassicView(target) {
                state.tab = "view";
                closeSheet();
                syncTabs();
                if (!clickViewItem(target)) {
                    if (target === "list") location.hash = "#app/list";
                    else if (target === "map") location.hash = "#app/map";
                }
                syncVisibility();
            }
            function goMap() {
                state.tab = "map";
                closeSheet();
                clickViewItem("map");
                syncTabs();
                syncVisibility();
            }
            function goRate() {
                state.tab = "rate";
                closeSheet();
                if (anyViewOpen()) clickViewItem("map");
                syncTabs();
                syncVisibility();
                renderCard();
            }
            function goCompare() {
                state.tab = "compare";
                closeSheet();
                if (anyViewOpen()) clickViewItem("map");
                syncTabs();
                syncVisibility();
                if (window.SX && typeof window.SX.sxStartCompare === "function") {
                    window.SX.sxStartCompare();
                }
            }

            /* ---- DOM shell ---- */
            function buildShell() {
                root = el("div", "sx-deck-root");
                root.id = "sxDeckRoot";

                var rail = el("aside", "sx-deck-rail");
                rail.setAttribute("aria-label", "Rating deck");
                var head = el("div", "sx-deck-head");
                var title = el("span", "sx-deck-head-title", "Rate");
                var toggle = el("div", "sx-deck-mode-toggle");
                toggle.setAttribute("role", "group");
                toggle.setAttribute("aria-label", "Rating mode");
                var cardBtn = btn("sx-deck-mode-btn is-active", "Card");
                cardBtn.setAttribute("aria-pressed", "true");
                var listBtn = btn("sx-deck-mode-btn", "List");
                listBtn.setAttribute("aria-pressed", "false");
                listBtn.title = "Classic Hot List (Guided Ladder / By Category)";
                listBtn.addEventListener("click", function () {
                    goClassicView("list");
                });
                toggle.append(cardBtn, listBtn);
                head.append(title, toggle);
                cardEl = el("div", "sx-deck-card");
                cardEl.setAttribute("aria-live", "off");
                rail.append(head, cardEl);

                sheetEl = el("div", "sx-deck-sheet");
                sheetEl.hidden = true;
                sheetEl.setAttribute("role", "menu");
                sheetEl.setAttribute("aria-label", "More views");
                buildSheet();

                tabsEl = el("nav", "sx-deck-tabs");
                tabsEl.setAttribute("aria-label", "Deck navigation");
                [["rate", "★", "Rate"], ["map", "◎", "Map"],
                 ["compare", "⇄", "Compare"], ["more", "☰", "More"]
                ].forEach(function (t) {
                    var b = btn("sx-deck-tab", "");
                    b.dataset.deckTab = t[0];
                    var icon = el("span", "sx-deck-tab-icon", t[1]);
                    icon.setAttribute("aria-hidden", "true");
                    b.append(icon, el("span", "sx-deck-tab-label", t[2]));
                    b.addEventListener("click", function () {
                        if (t[0] === "rate") goRate();
                        else if (t[0] === "map") goMap();
                        else if (t[0] === "compare") goCompare();
                        else toggleSheet();
                    });
                    tabsEl.append(b);
                });

                root.append(rail, sheetEl, tabsEl);
                document.body.append(root);
                document.body.classList.add("sx-deck-mode");
            }
            function buildSheet() {
                var items = [
                    ["Hot List", "Rate topic by topic (classic list)", function () { goClassicView("list"); }],
                    ["Stager", "Stager — build a compatible group", function () { goClassicView("scout"); }],
                    ["Setter", "Agreements & scene guides", function () { goClassicView("setter"); }],
                    ["Scribe", "Stories from your profiles", function () { goClassicView("scribe"); }],
                    ["Sentinel", "Plan, room, signals & check-ins", function () { goClassicView("safety"); }],
                    ["Paste back", "Paste a receipt → On Deck", function () {
                        state.tab = "view";
                        closeSheet();
                        syncTabs();
                        var item = document.getElementById("sxUniversalPastebackItem");
                        if (item) item.click();
                        syncVisibility();
                    }],
                    ["Help & guides", "Documentation, glossary, FAQ", function () {
                        closeSheet();
                        var b = document.getElementById("reviewLink");
                        if (b) b.click();
                    }]
                ];
                items.forEach(function (it) {
                    var b = btn("sx-deck-sheet-item", "");
                    b.setAttribute("role", "menuitem");
                    b.append(el("strong", "", it[0]), el("small", "", it[1]));
                    b.addEventListener("click", it[2]);
                    sheetEl.append(b);
                });
                var classic = el("a", "sx-deck-sheet-item sx-deck-sheet-classic", "");
                classic.setAttribute("role", "menuitem");
                try {
                    var u = new URL(window.location.href);
                    u.searchParams.set("ui", "classic");
                    classic.href = u.pathname + u.search + u.hash;
                } catch (err) { classic.href = "?ui=talk"; }
                classic.append(el("strong", "", "Classic UI"),
                    el("small", "", "Leave the deck"));
                sheetEl.append(classic);
            }
            function toggleSheet() {
                var open = sheetEl.hidden;
                sheetEl.hidden = !open;
                state.tab = open ? "more" : (state.tab === "more" ? "rate" : state.tab);
                syncTabs();
            }
            function closeSheet() {
                if (sheetEl) sheetEl.hidden = true;
            }
            function syncTabs() {
                if (!tabsEl) return;
                tabsEl.querySelectorAll("[data-deck-tab]").forEach(function (b) {
                    var active = b.dataset.deckTab === state.tab ||
                        (state.tab === "view" && b.dataset.deckTab === "more");
                    b.classList.toggle("is-active", active);
                    b.setAttribute("aria-current", active ? "page" : "false");
                });
            }
            function syncVisibility() {
                if (!root) return;
                root.dataset.deckTab = state.tab;
                root.classList.toggle("is-card-hidden",
                    state.tab !== "rate" && state.tab !== "map");
            }

            /* ---- card rendering ---- */
            function progressHead(index) {
                var wrap = el("div", "sx-deck-progress");
                var info = phaseFor(index);
                var crumb = el("div", "sx-deck-crumb");
                var rec = state.topicMap.get(state.ids[index]);
                var branch = rec ? (rec.subName
                    ? rec.branch + " › " + rec.subName : rec.branch) : "";
                crumb.append(
                    el("span", "sx-deck-crumb-branch", branch),
                    el("span", "sx-deck-crumb-count",
                        (index + 1) + " of " + state.ids.length));
                var phaseLine = el("div", "sx-deck-phase",
                    "Phase " + info.phase.index + " · " + info.phase.shortLabel +
                    " — " + (info.inPhase + 1) + " of " + info.phaseLen);
                var track = el("div", "sx-deck-track");
                track.setAttribute("role", "progressbar");
                track.setAttribute("aria-label", "Deck progress");
                track.setAttribute("aria-valuemin", "0");
                track.setAttribute("aria-valuemax", String(state.ids.length));
                track.setAttribute("aria-valuenow", String(index + 1));
                var fill = el("span", "sx-deck-track-fill");
                fill.style.width =
                    (100 * (index + 1) / Math.max(1, state.ids.length)) + "%";
                track.append(fill);
                wrap.append(crumb, phaseLine, track);
                if (index < REVEAL_AFTER) {
                    var pips = el("div", "sx-deck-pips");
                    pips.setAttribute("aria-label",
                        "First " + REVEAL_AFTER + " topics");
                    for (var i = 0; i < REVEAL_AFTER; i++) {
                        var pip = el("span", "sx-deck-pip");
                        pip.classList.toggle("is-rated",
                            Boolean(state.ids[i]) && isRated(state.ids[i]));
                        pip.classList.toggle("is-current", i === index);
                        pips.append(pip);
                    }
                    var hint = el("span", "sx-deck-pips-hint",
                        "Reveal after " + REVEAL_AFTER);
                    pips.append(hint);
                    wrap.append(pips);
                }
                return wrap;
            }
            function questionFor(id) {
                var catalog = window.SX && window.SX.SX_SKIN_TOPICS;
                if (Array.isArray(catalog)) {
                    for (var i = 0; i < catalog.length; i++) {
                        if (catalog[i] && catalog[i].id === id &&
                            catalog[i].question) {
                            return String(catalog[i].question)
                                .replace(/\s+/g, " ").trim();
                        }
                    }
                }
                return "";
            }
            function disclosureFor(rec, row) {
                var details = el("details", "sx-deck-disclosure");
                var summary = el("summary", "", "Context, stats & notes");
                details.append(summary);
                var body = el("div", "sx-deck-disclosure-body");
                var about = "";
                try { about = sxPlacardAboutText(rec) || ""; }
                catch (err) { about = ""; }
                if (about) body.append(el("p", "sx-deck-about", about));
                var stats = "";
                try { stats = sxPopularityTooltipText(rec) || ""; }
                catch (err) { stats = ""; }
                if (stats) body.append(el("p", "sx-deck-stats", stats));
                /* Pole lines: the same per-pole text the placard and
                   hovertips use, when the skin carries it. */
                try {
                    var cfg = sxWidgetConfig(rec.id, pid());
                    var keys = (cfg && (cfg.poleKeys || cfg.keys)) || [];
                    var seen = {};
                    keys.forEach(function (k) {
                        if (!k || seen[k]) return;
                        seen[k] = true;
                        var line = (window.SX &&
                            typeof window.SX.SX_POLE_LINE_FOR === "function")
                            ? window.SX.SX_POLE_LINE_FOR(rec.id, k) : null;
                        if (line) body.append(el("p", "sx-deck-pole-line", line));
                    });
                } catch (err) { /* pole lines are context, never fatal */ }
                details.append(body);
                /* The canonical note editor moves (same node) into the
                   disclosure; deck delegation below handles its input. */
                var note = row.querySelector(".outline-note-editor");
                if (note) {
                    note.hidden = false;
                    details.append(note);
                }
                return details;
            }
            var CHIP_LABELS = {
                favorite: "Fav", notinterested: "Not for me", limit: "Limit",
                fantasy: "Fantasy", tried: "Tried"
            };
            function labelChips(row) {
                row.querySelectorAll(".outline-mark").forEach(function (b) {
                    var key = b.dataset.outlineMark || b.dataset.outlineFlag;
                    var label = key ? CHIP_LABELS[key]
                        : (b.dataset.outlineNote != null ? "Note" : "");
                    if (label && !b.querySelector(".sx-deck-chip-label")) {
                        b.append(el("span", "sx-deck-chip-label", label));
                    }
                });
            }
            function navRow(backFn, nextLabel, nextFn, backDisabled) {
                var nav = el("div", "sx-deck-nav");
                var back = btn("sx-deck-nav-btn sx-deck-back", "← Back");
                back.disabled = Boolean(backDisabled);
                back.addEventListener("click", backFn);
                var next = btn("sx-deck-nav-btn sx-deck-next", nextLabel);
                next.addEventListener("click", nextFn);
                nav.append(back, next);
                return { nav: nav, back: back, next: next };
            }
            function renderCard() {
                if (!cardEl || !state.ready) return;
                if (state.reveal) return renderReveal();
                if (state.done) return renderDone();
                var index = Math.max(0,
                    Math.min(state.index, state.ids.length - 1));
                state.index = index;
                var id = state.ids[index];
                var rec = state.topicMap.get(id);
                if (!rec) return;
                /* Row widgets read/write the Hot List profile var (Go);
                   point it at the active profile exactly as opening the
                   Hot List does. */
                Go = pid();
                var row = sxBuildOutlineRow({
                    id: rec.id, label: rec.label, branch: rec.branch,
                    subName: rec.subName, showBreadcrumb: true,
                    kind: "Topic", risk: rec.risk,
                    expandable: false, expanded: false
                }, pid());
                row.dataset.outlineBranch = rec.branch;
                labelChips(row);
                row.append(disclosureFor(rec, row));

                var frag = document.createDocumentFragment();
                frag.append(progressHead(index));
                frag.append(el("h2", "sx-deck-title", rec.label));
                var q = questionFor(id);
                if (q) frag.append(el("p", "sx-deck-question", q));
                var rowWrap = el("div", "sx-deck-row-wrap");
                rowWrap.append(row);
                frag.append(rowWrap);
                var rated = isRated(id);
                var nav = navRow(
                    function () { step(-1); },
                    rated ? "Next →" : "Skip →",
                    function () { step(1); },
                    index === 0);
                frag.append(nav.nav);
                cardEl.replaceChildren(frag);
                cardEl.scrollTop = 0;
            }
            /* Widget gestures write through canonical paths; refresh
               only the deck chrome (Next label) afterwards, never
               rebuild the row mid-gesture. Bound once. */
            function wireCardSync() {
                cardEl.addEventListener("pointerdown", function () {
                    state.interacted = true;
                }, true);
                var refresh = function () {
                    SexcapadesRuntime.TimerManager.setTimeout(function () {
                        if (state.reveal || state.done) return;
                        var nextBtn = cardEl.querySelector(".sx-deck-next");
                        var id = state.ids[state.index];
                        if (nextBtn && id) {
                            nextBtn.textContent =
                                isRated(id) ? "Next \u2192" : "Skip \u2192";
                        }
                    }, 60);
                };
                cardEl.addEventListener("pointerup", refresh);
                cardEl.addEventListener("change", refresh);
                cardEl.addEventListener("click", refresh);
            }
            function step(dir) {
                state.interacted = true;
                if (state.reveal) {
                    state.reveal = false;
                    if (dir < 0) { state.index = REVEAL_AFTER - 1; }
                    else { state.index = REVEAL_AFTER; }
                    renderCard();
                    return;
                }
                var next = state.index + dir;
                if (dir > 0 && state.index === REVEAL_AFTER - 1 &&
                    !revealSeen() && state.ids.length > REVEAL_AFTER) {
                    state.reveal = true;
                    markRevealSeen();
                    renderCard();
                    return;
                }
                if (next >= state.ids.length) {
                    state.done = true;
                    renderCard();
                    return;
                }
                state.index = Math.max(0, next);
                renderCard();
            }
            function revealButtons(keepLabel) {
                var wrap = el("div", "sx-deck-reveal-actions");
                var arch = btn("sx-deck-action-btn", "See my Archetype");
                arch.addEventListener("click", function () {
                    /* Wave 1B wiring, reused verbatim in spirit. */
                    sxOpenProfileDetails(sxActiveProfileId(), { mode: "about" });
                    SexcapadesRuntime.TimerManager.setTimeout(function () {
                        var b = document.getElementById("profileArchetypeBtn");
                        if (b) b.click();
                        var s = document.getElementById("profileArchetypeSection");
                        if (s) s.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 120);
                    if (window.innerWidth <= 760) {
                        state.tab = "view";
                        syncTabs();
                        syncVisibility();
                    }
                });
                var cmp = btn("sx-deck-action-btn", "Compare with a Sample / Partner");
                cmp.addEventListener("click", goCompare);
                var keep = btn("sx-deck-action-btn sx-deck-action-primary", keepLabel);
                keep.addEventListener("click", function () { step(1); });
                var map = btn("sx-deck-action-btn", "Explore the map");
                map.addEventListener("click", goMap);
                wrap.append(arch, cmp, keep, map);
                return wrap;
            }
            function renderReveal() {
                var first = state.ids.slice(0, REVEAL_AFTER);
                var rated = ratedCount(first);
                var frag = document.createDocumentFragment();
                frag.append(el("div", "sx-deck-crumb",
                    "First Spark · " + REVEAL_AFTER + " topics"));
                frag.append(el("h2", "sx-deck-title", "Your first reveal"));
                frag.append(el("p", "sx-deck-question",
                    rated + " of " + first.length + " opening topics rated. " +
                    (rated
                        ? "That is enough for a first archetype projection — " +
                          "or keep rating and it sharpens."
                        : "Rate a few topics first and the projection has " +
                          "something to work with.")));
                var list = el("ul", "sx-deck-reveal-list");
                first.forEach(function (id) {
                    var rec = state.topicMap.get(id);
                    var li = el("li", "sx-deck-reveal-item");
                    li.classList.toggle("is-rated", isRated(id));
                    li.append(
                        el("span", "sx-deck-reveal-mark",
                            isRated(id) ? "✓" : "–"),
                        el("span", "", rec ? rec.label : id));
                    list.append(li);
                });
                frag.append(list);
                frag.append(revealButtons("Keep rating →"));
                var nav = navRow(function () { step(-1); }, "Next →",
                    function () { step(1); }, false);
                frag.append(nav.nav);
                cardEl.replaceChildren(frag);
                cardEl.scrollTop = 0;
            }
            function renderDone() {
                var rated = ratedCount(state.ids);
                var frag = document.createDocumentFragment();
                frag.append(el("div", "sx-deck-crumb", "Guided Ladder complete"));
                frag.append(el("h2", "sx-deck-title", "That is the whole ladder"));
                frag.append(el("p", "sx-deck-question",
                    rated + " of " + state.ids.length + " topics rated. " +
                    "See your archetype, compare, or explore the map."));
                frag.append(revealButtons("Back to the last card"));
                /* revealButtons' keep action steps forward; at the end
                   of the ladder it returns to the final card instead. */
                var keep = frag.querySelector(".sx-deck-action-primary");
                if (keep) {
                    var fresh = keep.cloneNode(true);
                    keep.replaceWith(fresh);
                    fresh.addEventListener("click", function () {
                        state.done = false;
                        state.index = state.ids.length - 1;
                        renderCard();
                    });
                }
                cardEl.replaceChildren(frag);
                cardEl.scrollTop = 0;
            }

            /* ---- card delegation for plain sliders / marks / notes ----
               Mirrors the #outlineSections handlers in 03d-outline.js,
               calling the identical write paths. Cross sliders, polygon
               widgets, and pole-space canvases carry their own
               listeners and need none of this. */
            function deckRowOf(target) {
                return target && target.closest
                    ? target.closest(".outline-row") : null;
            }
            function wireDelegation() {
                cardEl.addEventListener("input", function (e) {
                    var t = e.target;
                    if (!t || !Go) return;
                    if (t.matches("[data-outline-note-shared]")) {
                        var srow = deckRowOf(t);
                        if (!srow) return;
                        sxSetNoteShared(Go, srow.dataset.outlineId, t.checked);
                        sxTouchProfile(Go);
                        return;
                    }
                    if (t.matches("[data-outline-note-input]")) {
                        var nrow = deckRowOf(t);
                        if (!nrow) return;
                        var nid = nrow.dataset.outlineId;
                        var text = t.value.trim();
                        tt[Go] || (tt[Go] = {});
                        var sh = nrow.querySelector("[data-outline-note-shared]");
                        if (text) {
                            tt[Go][nid] = [text];
                            sxSetNoteShared(Go, nid, sh ? sh.checked : false);
                        } else {
                            delete tt[Go][nid];
                            sxSetNoteShared(Go, nid, undefined);
                        }
                        sxTouchProfile(Go);
                        return;
                    }
                    if (!t.matches("[data-outline-direction]")) return;
                    var row = deckRowOf(t);
                    if (!row) return;
                    var id = row.dataset.outlineId;
                    if (!("milestoneStartRated" in t.dataset)) {
                        t.dataset.milestoneStartRated =
                            String(sxOutlineRatedCounts(Go).rated);
                    }
                    var place = t.dataset.placement;
                    if (place === "advocacy" || place === "receptivity") {
                        sxCommitLinePlacement(id, place, Number(t.value), Go, false);
                    } else {
                        sxOutlineWriteDir(id, t.dataset.outlineDirection,
                            Number(t.value), Go) ||
                        sxStoreFlankRating(id, t.dataset.outlineDirection,
                            Number(t.value), false, Go);
                    }
                    os.add(id);
                    sxSyncOutlineRow(row);
                    sxRefreshHotListStatus();
                });
                cardEl.addEventListener("change", function (e) {
                    var t = e.target;
                    if (!t || !Go || !t.matches("[data-outline-direction]")) return;
                    var start = Number(t.dataset.milestoneStartRated);
                    delete t.dataset.milestoneStartRated;
                    var row = deckRowOf(t);
                    if (row) os.add(row.dataset.outlineId);
                    checkMilestoneTransition(Go, start);
                });
                cardEl.addEventListener("keydown", function (e) {
                    var t = e.target;
                    if (!t || !Go || !t.matches("[data-outline-direction]")) return;
                    if (e.key !== "Delete" && e.key !== "Backspace") return;
                    e.preventDefault();
                    var row = deckRowOf(t);
                    if (!row) return;
                    var id = row.dataset.outlineId;
                    var place = t.dataset.placement;
                    if (place === "advocacy" || place === "receptivity") {
                        sxCommitLinePlacement(id, place, NaN, Go, true);
                    } else {
                        sxOutlineClearDir(id, t.dataset.outlineDirection, Go) ||
                        sxClearTopicRating(id, t.dataset.outlineDirection, false, Go);
                    }
                    if (sxIsOutlineRated(id, Go)) os.add(id); else os.delete(id);
                    sxSyncOutlineRow(row);
                    sxRefreshHotListStatus();
                });
                cardEl.addEventListener("click", function (e) {
                    var t = e.target;
                    if (!t || !Go || !t.closest) return;
                    var noteBtn = t.closest("[data-outline-note]");
                    if (noteBtn) {
                        var nrow = deckRowOf(noteBtn);
                        var disc = nrow &&
                            nrow.querySelector(".sx-deck-disclosure");
                        if (disc) {
                            disc.open = true;
                            var input = disc.querySelector(
                                "[data-outline-note-input]");
                            if (input) {
                                requestAnimationFrame(function () {
                                    input.focus({ preventScroll: true });
                                });
                            }
                        }
                        return;
                    }
                    var mark = t.closest("[data-outline-mark],[data-outline-flag]");
                    if (!mark) return;
                    var row = deckRowOf(mark);
                    if (!row) return;
                    var prev = sxOutlineRatedCounts(Go).rated;
                    var id = row.dataset.outlineId;
                    if (mark.dataset.outlineFlag) {
                        var store = mark.dataset.outlineFlag === "fantasy" ? Je : et;
                        store[Go] || (store[Go] = {});
                        if (store[Go][id]) delete store[Go][id];
                        else store[Go][id] = true;
                    } else {
                        var key = mark.dataset.outlineMark;
                        var cur = (Qe[Go] || {})[id] || "";
                        Qe[Go] || (Qe[Go] = {});
                        Qe[Go][id] = cur === key ? "" : key;
                        if (!Qe[Go][id]) delete Qe[Go][id];
                    }
                    sxTouchProfile(Go);
                    os.add(id);
                    sxSyncOutlineRow(row);
                    sxRefreshHotListStatus();
                    sxRefreshSyncGlance();
                    checkMilestoneTransition(Go, prev);
                });
            }

            /* ---- boot / skin+profile watch ---- */
            function signature() {
                return skinId() + "|" + String(pid() || "") + "|" +
                    state.ids.length + "|" + (state.ids[0] || "");
            }
            function tryBoot() {
                if (!document.body) return false;
                var boot = document.getElementById("sxBootDialog");
                if (boot && boot.offsetParent !== null &&
                    getComputedStyle(boot).display !== "none" &&
                    !boot.hidden) {
                    /* still booting; wait for the shell to settle */
                    if (!window.SX || !window.SX.SX_ACTIVE_SKIN) return false;
                }
                if (!loadLadder()) return false;
                if (!pid()) return false;
                if (!root) {
                    buildShell();
                    wireDelegation();
                    wireCardSync();
                    /* Deep links keep their meaning: a list/scene hash
                       opens that view, deck tabs still present. */
                    var hash = String(location.hash || "");
                    if (/#\/?(app\/)?(list|listview)\b/i.test(hash)) {
                        state.tab = "view";
                    }
                    state.index = firstUnrated();
                    state.sig = signature();
                    state.sigSkin = skinId();
                    state.sigPid = String(pid() || "");
                    state.ready = true;
                    syncTabs();
                    syncVisibility();
                    renderCard();
                }
                return true;
            }
            var bootTries = 0;
            var bootTimer = /* raw timer: must survive bfcache/pagehide — boot poll: deck tryBoot */ setInterval(function () {
                bootTries++;
                var done = false;
                try { done = tryBoot(); }
                catch (err) {
                    if (window.SX && window.SX.sxErrLog) {
                        window.SX.sxErrLog("card-deck-boot", err);
                    }
                }
                if (done || bootTries > 240) clearInterval(bootTimer);
            }, 250);
            /* Skin switches and profile switches re-seat the deck on the
               new ladder/profile; classic state is never reset by this. */
            /* raw timer: must survive bfcache/pagehide — poll: deck re-seat signature, no pageshow re-arm */ setInterval(function () {
                if (!state.ready) return;
                if (!loadLadder()) return;
                var now = signature();
                if (now !== state.sig) {
                    var skinChanged = skinId() !== state.sigSkin;
                    var pidNow = String(pid() || "");
                    /* First rating on a fresh boot mints a real profile
                       from the empty template (canonical write paths).
                       That is the same person mid-deck: keep the card,
                       do not re-seat to the first unrated topic. */
                    /* Only after the user has touched the deck: the
                       same Et -> real transition at boot is remembered-
                       profile restore, which must re-seat instead. */
                    var minted = state.interacted && !skinChanged &&
                        (state.sigPid === Et || !state.sigPid) &&
                        pidNow && pidNow !== Et;
                    state.sig = now;
                    state.sigSkin = skinId();
                    state.sigPid = pidNow;
                    if (!minted) {
                        state.reveal = false;
                        state.done = false;
                        state.index = firstUnrated();
                    }
                    if (state.tab === "rate" && !state.reveal && !state.done) {
                        renderCard();
                    }
                }
                syncVisibility();
            }, 900);
            window.SX.sxCardDeck = {
                open: goRate,
                state: function () {
                    return {
                        tab: state.tab, index: state.index,
                        reveal: state.reveal, done: state.done,
                        total: state.ids.length,
                        currentId: state.ids[state.index] || null
                    };
                }
            };
        }();
