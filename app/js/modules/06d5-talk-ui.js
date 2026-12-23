        /* Full-name view selector — THE layout (Jason,
           2026-12-18: Talk layout only, classic retired;
           2026-12-19: no People/Talk/Room/Map renaming layer;
           later that day the flowbar was retired; still later
           the selector numbers were retired too, because they
           implied a mandatory sequence and Setter/Scribe are
           optional. The header button still shows the actual
           view name, never a section name).
           - Every entry lands here: no ui param, ?ui=talk, and old
             ?ui=classic links alike. No layout toggle remains.
           - Same menu items, same data-view-target routes, same
             dialogs, no capability removed. The header button shows
             the view's full name (Stager, Setter, Scene
             Scribe, Session, Hypermap, Hot List), and the
             selector items carry those same full Scene names.
           - ?ui=deck keeps its own surface and exits back here. */
        !function () {
            "use strict";
            var uiParam = null;
            try {
                uiParam = new URLSearchParams(window.location.search || "").get("ui");
            } catch (err) { uiParam = null; }
            var talkMode = uiParam !== "deck"; /* classic retired; old ?ui=classic links land in Talk */

            /* Sectioned selector (Jason, 2026-12-19): no numbers —
               they implied a mandatory sequence, and Setter/Scribe
               are optional. The two everyday doors come first,
               Stager then Session; one small
               "Optional preparation" label covers Setter and
               Scribe together rather than spending "optional"
               beside each. Section names organize the menu only —
               the header button always displays the actual view
               name. */
            var VIEW_ORDER = ["scout", "safety", "setter", "scribe", "map", "list", "pasteback"];
            /* Scene hierarchy (Jason, 2026-12-19): "Scene" is
               the menu header; entries are short names (Stager,
               Session, Setter, Scribe). "Optional preparation"
               is shifted right, flush with the Setter entry. */
            var VIEW_SECTIONS = [
                { label: "Scene", targets: ["scout", "safety"] },
                { label: "Optional preparation", optional: true,
                  targets: ["setter", "scribe"] },
                { label: "Map & Rate", targets: ["map", "list"] },
                { label: "Utility", targets: ["pasteback"] }
            ];
            var VIEW_NAMES = {
                scout: "Stager", setter: "Setter",
                scribe: "Scribe", safety: "Session",
                map: "Hypermap", list: "Hot List", pasteback: "Paste back"
            };
            /* Menu item names are the full Scene names from
               VIEW_NAMES (Jason, 2026-12-19), same as the header
               button. */
            /* Descriptor (small line) per target in Talk mode. The
               strong name stays the classic view name so nothing a
               person already knows disappears. */
            var DESCRIPTORS = {
                setter: "Agreements & guides",
                scribe: "Discussion & story",
                pasteback: "Utility — paste a receipt",
                safety: "Live room only — start or join in Stager",
                map: "The visual map, branch by branch",
                list: "Review / edit ratings",
                scout: "Start or join a room · profiles & group"
            };
            /* View-button label: the view's own full name. Only the
               retired Scout alias is translated. */
            /* Legacy full names map to short names (Jason,
               2026-12-19: Scene survives only as the menu
               hierarchy header and in the view selector). */
            var BUTTON_LABELS = {
                "Scene Scout": "Stager", "Scene Stager": "Stager",
                "Scene Setter": "Setter", "Scene Scribe": "Scribe",
                "Scene Sentinel": "Session", "Sentinel": "Session"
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
                try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (err) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d5-talk-ui.js:100", err); }
                try { el.dispatchEvent(new Event("change", { bubbles: true })); } catch (err) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d5-talk-ui.js:101", err); }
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
                viewOrder: VIEW_ORDER,
                viewSections: VIEW_SECTIONS,
                buttonLabel: buttonLabel,
                switchUrl: switchUrl,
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
                    VIEW_SECTIONS.forEach(function (section) {
                        if (section.label) {
                            var header = document.createElement("div");
                            header.className = "view-nav-group sx-talk-group" +
                                (section.optional
                                    ? " sx-talk-group-optional" : "");
                            header.setAttribute("role", "presentation");
                            header.textContent = section.label;
                            frag.appendChild(header);
                        }
                        section.targets.forEach(function (target) {
                            var item = itemFor(menu, target);
                            if (!item) return;
                            placed.push(item);
                            if (item.classList && item.classList.toggle) {
                                item.classList.toggle(
                                    "sx-talk-item-optional",
                                    !!section.optional);
                            }
                            var strong = item.querySelector(".view-nav-text strong");
                            if (strong && VIEW_NAMES[target]) {
                                strong.textContent = VIEW_NAMES[target];
                            }
                            var small = item.querySelector(".view-nav-text small");
                            if (small && DESCRIPTORS[target]) small.textContent = DESCRIPTORS[target];
                            frag.appendChild(item);
                        });
                    });
                    Array.prototype.slice.call(menu.children).forEach(function (child) {
                        if (placed.indexOf(child) !== -1) return;
                        if (child.classList && (child.classList.contains("view-nav-group") ||
                            child.classList.contains("sx-talk-group"))) return; // headers rebuilt above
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
               button always names the current view in full. */
            function wrapButtonSync(tries) {
                if (!talkMode) return;
                var sync = window.SX.sxSyncViewButton;
                if (typeof sync !== "function" || sync.__sxTalkWrapped) {
                    if (tries > 0) /* raw timer: must survive bfcache/pagehide — wiring retry: wrap view-button sync */ setTimeout(function () { wrapButtonSync(tries - 1); }, 250);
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
                    new window.MutationObserver(function (records) {
                        if (relabeling) return;
                        /* Freeze guard (Jason, 2026-12-20: entering
                           Setter froze the tab): this observer watches
                           the whole body, so it must ignore the flood
                           of mutations from panel renders and only
                           react when a view button itself changed. */
                        var relevant = false;
                        for (var r = 0; r < records.length; r++) {
                            var t = records[r].target;
                            var el = t && t.nodeType === 1 ? t : (t && t.parentElement);
                            if (el && el.closest && el.closest(".view-nav-btn")) { relevant = true; break; }
                        }
                        if (!relevant) return;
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

            /* Talk-pack doors (2026-12-22 surface packs): Paste
               back and Interview Me wire themselves when the lazy
               talk pack lands (05b3a/05b5, readyState-safe), and
               the loader starts that load on pointerdown intent.
               A click that beats the pack — first load on a slow
               network, or keyboard activation with no pointerdown
               — would otherwise land on an unwired button and
               silently do nothing. This core catch-up loads the
               pack and replays that one click through the pack's
               own opener (original event, so Interview Me's
               trusted-click gate still sees the person's click);
               repeat clicks during the load coalesce. Once the
               pack wires the button it sets its dataset flag and
               this handler stands down, so the opener never runs
               twice for one click. */
            function wireTalkDoors() {
                if (!document.getElementById) return;
                var doors = [
                    {
                        id: "sxUniversalPastebackItem",
                        wiredFlag: "sxPastebackWired",
                        ready: function () {
                            return typeof window.SX.sxOpenUniversalPasteback === "function";
                        },
                        open: function () {
                            var menu = menuEl();
                            if (menu) menu.hidden = true;
                            return window.SX.sxOpenUniversalPasteback();
                        },
                        fail: "Paste back couldn't load — try again in a moment."
                    },
                    {
                        id: "interviewMeButton",
                        wiredFlag: "sxInterviewMeWired",
                        ready: function () {
                            return typeof window.SX.sxInterviewMeOpen === "function";
                        },
                        open: function (ev) {
                            return window.SX.sxInterviewMeOpen(ev);
                        },
                        fail: "Interview Me couldn't load — try again in a moment."
                    }
                ];
                doors.forEach(function (door) {
                    var btn = document.getElementById(door.id);
                    if (!btn || !btn.addEventListener || btn.__sxTalkDoorCatchUp) return;
                    btn.__sxTalkDoorCatchUp = true;
                    var loading = false;
                    var fail = function (err) {
                        loading = false;
                        if (window.SX && typeof window.SX.sxErrLog === "function")
                            window.SX.sxErrLog("talk-door-load", err);
                        if (typeof sxShowStatusToast === "function")
                            sxShowStatusToast(door.fail, { tone: "error" });
                    };
                    btn.addEventListener("click", function (ev) {
                        if (btn.dataset && btn.dataset[door.wiredFlag]) return;
                        if (loading) return;
                        if (door.ready()) { door.open(ev); return; }
                        if (!window.SX || typeof window.SX.sxLoadTalk !== "function") return;
                        loading = true;
                        var load;
                        try { load = window.SX.sxLoadTalk(); }
                        catch (err) { load = Promise.reject(err); }
                        load.then(function () {
                            loading = false;
                            if (door.ready()) door.open(ev);
                            else fail(new Error("talk pack loaded without " + door.id + " opener"));
                        }, fail);
                    });
                });
            }

            function boot() {
                wirePresets();
                wireTalkDoors();
                if (!regroup()) {
                    var tries = 20;
                    var timer = /* raw timer: must survive bfcache/pagehide — boot poll: talk regroup */ setInterval(function () {
                        if (regroup() || --tries <= 0) clearInterval(timer);
                    }, 250);
                }
                wrapButtonSync(20);
                /* A later menu refresh must not silently undo the
                   ordering; re-apply if Stager leaves first
                   place. */
                if (window.MutationObserver) {
                    var menu = menuEl();
                    if (menu) {
                        var queued = false;
                        new window.MutationObserver(function () {
                            if (applying || queued) return;
                            var firstItem = menu.querySelector ? menu.querySelector("[data-view-target]") : null;
                            var intact = !talkMode || (firstItem &&
                                firstItem.getAttribute("data-view-target") === "scout" &&
                                menu.firstElementChild &&
                                menu.firstElementChild.textContent === "Scene");
                            if (intact) return;
                            queued = true;
                            SexcapadesRuntime.TimerManager.setTimeout(function () { queued = false; regroup(); }, 50);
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
