        /* People/Talk/Room/Map regroup — THE layout (Jason,
           2026-12-18: Talk layout only, classic retired).
           - Every entry lands here: no ui param, ?ui=talk, and old
             ?ui=classic links alike. No layout toggle remains.
           - Same menu items, same data-view-target routes, same
             dialogs, no capability removed; Scene Stager (People)
             first, view button names the group.
           - ?ui=deck keeps its own surface and exits back here. */
        !function () {
            "use strict";
            var uiParam = null;
            try {
                uiParam = new URLSearchParams(window.location.search || "").get("ui");
            } catch (err) { uiParam = null; }
            var talkMode = uiParam !== "deck"; /* classic retired; old ?ui=classic links land in Talk */

            /* Group membership by existing view target. Order inside a
               group is the order items appear in the regrouped menu. */
            /* Scene Stager first (Jason, 2026-12-18): staging the
               room is the first thing a host does. */
            var GROUPS = [
                { name: "People", hint: "Profiles & groups", targets: ["scout"] },
                { name: "Talk", hint: "Prepare & facilitate", targets: ["setter", "scribe", "pasteback"] },
                { name: "Room", hint: "Live together", targets: ["safety"] },
                { name: "Map", hint: "See & review", targets: ["map", "list"] }
            ];
            /* Descriptor (small line) per target in Talk mode. The
               strong name stays the classic view name so nothing a
               person already knows disappears. */
            var DESCRIPTORS = {
                setter: "Prepare — agreements & guides",
                scribe: "Prepare — discussion & story",
                pasteback: "Utility — paste a receipt",
                safety: "Live room, widget & check-ins",
                map: "The visual map, branch by branch",
                list: "Review / edit ratings",
                scout: "Room opens, QR to join · casting & profiles"
            };
            /* View-button label in Talk mode, keyed by the classic
               label view-nav computes. */
            var BUTTON_LABELS = {
                "Hypermap": "Map",
                "Hot List": "Map · Review",
                "On Deck": "Map · Review",
                "Scene Sentinel": "Room",
                "Scene Setter": "Talk · Prepare",
                "Scene Scribe": "Talk · Prepare",
                "Scene Stager": "People",
                "Scene Scout": "People",
                "Compare": "People · Compare"
            };
            function buttonLabel(classicLabel) {
                return BUTTON_LABELS[classicLabel] || classicLabel;
            }
            function switchUrl(targetUi) {
                try {
                    var u = new URL(window.location.href);
                    u.searchParams.set("ui", targetUi);
                    return u.pathname + u.search + u.hash;
                } catch (err) {
                    return "?ui=" + targetUi;
                }
            }
            /* Setter -> Scribe -> Room pipeline (2026-12-16).
               The one-flush prompt already accumulates locally; this
               bar makes the next step and the carry state obvious in
               BOTH classic and Talk layouts. Navigation reuses the
               existing view-menu routes, so lazy loading, gates, and
               view closing stay with view-nav. */
            var PIPELINE = [
                { target: "setter", label: "Scene Setter" },
                { target: "scribe", label: "Scene Scribe" },
                { target: "safety", label: "Room" }
            ];
            function pipelineNext(current) {
                if (current === "setter") return "scribe";
                if (current === "scribe") return "safety";
                return null;
            }
            function promptCarryText(state) {
                state = state || {};
                var setter = state.setterTopics > 0
                    ? "Setter ✓ " + state.setterTopics + " topic" + (state.setterTopics === 1 ? "" : "s") +
                        (state.setterGuide ? " + guide" : "")
                    : state.setterGuide ? "Setter ✓ guide"
                    : "Setter — nothing carried yet";
                var modeText = state.scribeMode === "explore_each_other" ? "explore each other"
                    : state.scribeMode === "co_explore" ? "co-explore the map" : "";
                var scribe = state.scribeTopics > 0
                    ? "Scribe ✓ " + (state.scribeForm || "discussion") + (modeText ? " · " + modeText : "") + ", " +
                        state.scribeTopics + " topic" + (state.scribeTopics === 1 ? "" : "s")
                    : state.scribePrompt ? "Scribe ✓ " + (state.scribeForm || "discussion") + " prompt built locally"
                    : state.scribeBrief ? "Scribe ✓ Setter brief carried"
                    : "Scribe — not added yet";
                var room = state.roomLive ? "Room ✓ live"
                    : state.roomAgenda ? "Room ✓ agenda ready"
                    : "Room — not opened yet";
                var shell = state.roomShell
                    ? "Room shell ✓ " + state.roomShell + " (lobby open)"
: "Room shell — optional (Scene Stager or Room)";
                var group = state.groupCount > 0
                    ? "Group ✓ " + state.groupCount + " profiles listed"
                    : "Group — profiles optional";
                return "Prompt carry: " + shell + " · " + group + " · " + setter + " · " + scribe + " · " + room +
                    ". No AI submission between steps; material accumulates on this device into one room prompt.";
            }
            function byId(id) {
                return document.getElementById ? document.getElementById(id) : null;
            }
            function fieldText(id) {
                var el = byId(id);
                return el ? String(el.value || "").trim() : "";
            }
            function gatherPromptCarry() {
                var state = {
                    setterTopics: 0, setterGuide: false,
                    scribeTopics: 0, scribeForm: "", scribeMode: "", scribePrompt: false,
                    scribeBrief: false, roomAgenda: false, roomLive: false
                };
                try {
                    var encounter = window.SX && typeof window.SX.sxSetterEncounterPlan === "function"
                        ? window.SX.sxSetterEncounterPlan() : null;
                    if (encounter && Array.isArray(encounter.topicIds)) {
                        state.setterTopics = encounter.topicIds.length;
                    }
                } catch (err) { /* status only; never block navigation */ }
                state.setterGuide = !!fieldText("setterPlayGuideText") ||
                    !!(byId("negotiationPanel") && byId("negotiationPanel").dataset &&
                        (byId("negotiationPanel").dataset.copy || byId("negotiationPanel").dataset.encounterPlan));
                var form = document.querySelector
                    ? document.querySelector('input[name="scribeForm"]:checked') : null;
                state.scribeForm = form ? String(form.value || "") : "";
                state.scribeBrief = !!fieldText("scribeGuideBrief");
                try {
                    state.scribePrompt = !!fieldText("scenePromptText") ||
                        !!(window.SX && typeof window.SX.sxCurrentScribePromptText === "function" &&
                            String(window.SX.sxCurrentScribePromptText() || "").trim());
                } catch (err) { state.scribePrompt = !!fieldText("scenePromptText"); }
                try {
                    var scribe = window.SX && typeof window.SX.sxScribeStewardContext === "function"
                        ? window.SX.sxScribeStewardContext() : null;
                    if (scribe && Array.isArray(scribe.topicIds)) {
                        state.scribeTopics = scribe.topicIds.length;
                        if (scribe.form) state.scribeForm = scribe.form;
                        if (scribe.mode) state.scribeMode = scribe.mode;
                        if (scribe.promptText) state.scribePrompt = true;
                    }
                } catch (err) { /* Scribe pack may not be loaded yet */ }
                var summary = document.querySelector
                    ? document.querySelector("[data-room-agenda-summary]") : null;
                state.roomAgenda = !!(summary && String(summary.textContent || "").trim() &&
                    !/No Setter\/Scribe agenda found/.test(summary.textContent));
                try {
                    var roomUi = window.SX && window.SX.sxSentinelRoom && window.SX.sxSentinelRoom._ui;
                    if (roomUi) {
                        state.roomAgenda = state.roomAgenda || !!roomUi.pendingAgenda || !!roomUi.promptContext;
                        state.roomLive = !!roomUi.session;
                        if (roomUi.session && roomUi.session.role === "host" && !roomUi.session.agenda) {
                            state.roomShell = roomUi.session.code;
                        }
                    }
                } catch (err) { /* room pack may not be loaded yet */ }
                try {
                    var prereg = JSON.parse(window.localStorage.getItem("sxPreregisteredGroup.v1") || "null");
                    state.groupCount = prereg && Array.isArray(prereg.entries) ? prereg.entries.filter(function (e) { return e && e.localOnly; }).length : 0;
                } catch (err) { state.groupCount = 0; }
                return state;
            }
            function refreshPipelineStatus() {
                if (!document.querySelectorAll) return;
                var nodes = document.querySelectorAll("[data-pipeline-status]");
                if (!nodes.length) return;
                var text = promptCarryText(gatherPromptCarry());
                for (var i = 0; i < nodes.length; i++) {
                    if (nodes[i].textContent !== text) nodes[i].textContent = text;
                }
            }
            function goPipeline(target) {
                var menu = menuEl();
                var item = menu && itemFor(menu, target);
                if (item && typeof item.click === "function") {
                    item.click();
                    setTimeout(refreshPipelineStatus, 350);
                    return true;
                }
                if (target === "scout" && window.SX &&
                    typeof window.SX.sxOpenScout === "function") {
                    window.SX.sxOpenScout();
                    setTimeout(refreshPipelineStatus, 350);
                    return true;
                }
                if (target === "safety" && window.SX &&
                    typeof window.SX.sxOpenSentinel === "function") {
                    window.SX.sxOpenSentinel();
                    setTimeout(refreshPipelineStatus, 350);
                    return true;
                }
                return false;
            }
            var pipelineWired = false;
            function wirePipeline() {
                if (pipelineWired || !document.querySelectorAll) return;
                pipelineWired = true;
                document.addEventListener("click", function (ev) {
                    var t = ev.target;
                    if (!t || !t.closest) return;
                    var nav = t.closest("[data-pipeline-target]");
                    if (nav) {
                        var target = nav.getAttribute("data-pipeline-target");
                        var bar = nav.closest("[data-pipeline-current]");
                        if (bar && bar.getAttribute("data-pipeline-current") ===
                            (target === "safety" ? "room" : target)) {
                            refreshPipelineStatus();
                            return;
                        }
                        goPipeline(target);
                        return;
                    }
                    setTimeout(refreshPipelineStatus, 250);
                });
                document.addEventListener("input", function () {
                    setTimeout(refreshPipelineStatus, 250);
                });
                document.addEventListener("change", function () {
                    setTimeout(refreshPipelineStatus, 250);
                });
                refreshPipelineStatus();
                /* Lazy packs and generated prompts land after this
                   module; a light refresh keeps carry status honest
                   without invoking agenda capture. */
                var timer = setInterval(refreshPipelineStatus, 2500);
                if (timer && typeof timer.unref === "function") timer.unref();
            }

            /* Phase presets: one preset drives the exact phase rows
               in Advanced options. (The compact Scribe length preset
               was removed 2026-12-18 — the one nuanced length control
               lives under Story options.) */
            var PHASE_PRESETS = {
                standard: { warmup: [true, "moderate", "standard"], main: [true, "moderate", "standard"], cooldown: [true, "tender aftercare", "standard"] },
                gentle: { warmup: [true, "gentle", "extended"], main: [true, "gentle", "standard"], cooldown: [true, "tender aftercare", "extended"] },
                intense: { warmup: [true, "moderate", "brief"], main: [true, "intense", "extended"], cooldown: [true, "tender aftercare", "standard"] },
                none: { warmup: [false, "moderate", "standard"], main: [false, "moderate", "standard"], cooldown: [false, "tender aftercare", "standard"] }
            };
            function fireChange(el) {
                if (!el || typeof Event !== "function") return;
                try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (err) {}
                try { el.dispatchEvent(new Event("change", { bubbles: true })); } catch (err) {}
            }
            function wirePresets() {
                if (!document.getElementById) return;
                var applyingPreset = false;
                ["scribe", "setter"].forEach(function (prefix) {
                    var sel = document.getElementById(prefix + "PhasePreset");
                    if (!sel) return;
                    var rows = {
                        warmup: [prefix + "PhaseWarmupOn", prefix + "PhaseWarmupIntensity", prefix + "PhaseWarmupDuration"],
                        main: [prefix + "PhaseMainOn", prefix + "PhaseMainIntensity", prefix + "PhaseMainDuration"],
                        cooldown: [prefix + "PhaseCooldownOn", prefix + "PhaseCooldownStyle", prefix + "PhaseCooldownDuration"]
                    };
                    sel.addEventListener("change", function () {
                        var v = PHASE_PRESETS[sel.value];
                        if (!v) return;
                        applyingPreset = true;
                        Object.keys(rows).forEach(function (phase) {
                            rows[phase].forEach(function (id, i) {
                                var el = document.getElementById(id);
                                if (!el) return;
                                if (i === 0) el.checked = !!v[phase][0];
                                else el.value = v[phase][i];
                                fireChange(el);
                            });
                        });
                        applyingPreset = false;
                    });
                    Object.keys(rows).forEach(function (phase) {
                        rows[phase].forEach(function (id) {
                            var el = document.getElementById(id);
                            if (el) el.addEventListener("change", function () {
                                if (!applyingPreset) sel.value = "custom";
                            });
                        });
                    });
                });
            }

            window.SX = window.SX || {};
            window.SX.sxTalkUi = {
                talkMode: talkMode,
                groups: GROUPS,
                buttonLabel: buttonLabel,
                switchUrl: switchUrl,
                pipeline: PIPELINE,
                pipelineNext: pipelineNext,
                promptCarryText: promptCarryText,
                refreshPipelineStatus: refreshPipelineStatus,
                goPipeline: goPipeline,
                phasePresets: PHASE_PRESETS
            };

            function menuEl() { return document.getElementById("viewNavMenu"); }
            function itemFor(menu, target) {
                if (target === "pasteback") return menu.querySelector("#sxUniversalPastebackItem");
                return menu.querySelector('[data-view-target="' + target + '"]');
            }
            var applying = false;
            function regroup() {
                var menu = menuEl();
                if (!menu || applying) return false;
                applying = true;
                try {
                    var old = menu.querySelector(".sx-ui-switch-item");
                    if (old) old.remove(); /* retired layout toggle */
                    if (!talkMode) return true; /* deck surface */
                    document.body.classList.add("sx-talk-mode");
                    /* Collect items first; anything unlisted keeps its
                       place at the end rather than vanishing. */
                    var placed = [];
                    var frag = document.createDocumentFragment();
                    GROUPS.forEach(function (g) {
                        var head = document.createElement("div");
                        head.className = "view-nav-group sx-talk-group";
                        head.setAttribute("role", "presentation");
                        head.textContent = g.name;
                        var hint = document.createElement("small");
                        hint.className = "sx-talk-group-hint";
                        hint.textContent = g.hint;
                        head.appendChild(hint);
                        frag.appendChild(head);
                        g.targets.forEach(function (target) {
                            var item = itemFor(menu, target);
                            if (!item) return;
                            placed.push(item);
                            var small = item.querySelector(".view-nav-text small");
                            if (small && DESCRIPTORS[target]) small.textContent = DESCRIPTORS[target];
                            frag.appendChild(item);
                        });
                    });
                    Array.prototype.slice.call(menu.children).forEach(function (child) {
                        if (placed.indexOf(child) !== -1) return;
                        if (child.classList && child.classList.contains("view-nav-group")) return; // classic headers replaced
                        frag.appendChild(child);
                    });
                    menu.textContent = "";
                    menu.appendChild(frag);
                    return true;
                } finally {
                    applying = false;
                }
            }

            /* View button: wrap view-nav's sync once it exists so the
               button names the Talk group. */
            function wrapButtonSync(tries) {
                if (!talkMode) return;
                var sync = window.SX.sxSyncViewButton;
                if (typeof sync !== "function" || sync.__sxTalkWrapped) {
                    if (tries > 0) setTimeout(function () { wrapButtonSync(tries - 1); }, 250);
                    return;
                }
                var wrapped = function () {
                    sync();
                    var btns = document.querySelectorAll(".view-nav-btn");
                    for (var i = 0; i < btns.length; i++) {
                        var label = String(btns[i].textContent || "").replace(/\s*▾\s*$/, "");
                        btns[i].textContent = buttonLabel(label) + " ▾";
                    }
                };
                wrapped.__sxTalkWrapped = true;
                window.SX.sxSyncViewButton = wrapped;
                wrapped();
                /* view-nav's own dialog observers call its internal
                   sync directly, bypassing the wrapper; watch the
                   button text and re-map any classic label. */
                if (window.MutationObserver && document.body) {
                    var relabeling = false;
                    new window.MutationObserver(function () {
                        if (relabeling) return;
                        var btns = document.querySelectorAll(".view-nav-btn");
                        for (var i = 0; i < btns.length; i++) {
                            var label = String(btns[i].textContent || "").replace(/\s*▾\s*$/, "");
                            var mapped = buttonLabel(label);
                            if (mapped !== label) {
                                relabeling = true;
                                btns[i].textContent = mapped + " ▾";
                                relabeling = false;
                            }
                        }
                    }).observe(document.body, { characterData: true, childList: true, subtree: true });
                }
            }

            function boot() {
                wirePipeline();
                wirePresets();
                if (!regroup()) {
                    var tries = 20;
                    var timer = setInterval(function () {
                        if (regroup() || --tries <= 0) clearInterval(timer);
                    }, 250);
                }
                wrapButtonSync(20);
                /* A later menu refresh must not silently undo the
                   regroup; re-apply if the group headers vanish. */
                if (window.MutationObserver) {
                    var menu = menuEl();
                    if (menu) {
                        var queued = false;
                        new window.MutationObserver(function () {
                            if (applying || queued) return;
                            var intact = !talkMode || !!menu.querySelector(".sx-talk-group");
                            if (intact) return;
                            queued = true;
                            setTimeout(function () { queued = false; regroup(); }, 50);
                        }).observe(menu, { childList: true });
                    }
                }
            }
            if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded", boot);
            } else {
                boot();
            }
        }();
