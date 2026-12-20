        /* Context-sensitive help (Jason, 2026-12-19): clicking the
           "?" opens the documentation menu AND arms click-to-help
           at the same time. Either pick a menu item (the current
           view's Companion section first, then the manual summary)
           or click over into the program: the click does not
           activate the control, it opens the Capades Companion at
           the section for the thing clicked, and — when a room is
           connected to an LLM facilitator — forwards a help
           request for that section through the room channel so
           the facilitator can talk about it (individual scope;
           rating-sharing rules unchanged). Esc or "?" again
           cancels both. Every view is covered; unmapped regions
           fall back to that view's section + table of contents. */
        !function () {
            "use strict";
            var VIEWS = {
                scout: { name: "Stager", anchor: "view-stager" },
                safety: { name: "Sentinel", anchor: "view-sentinel" },
                setter: { name: "Setter", anchor: "view-setter" },
                scribe: { name: "Scribe", anchor: "view-scribe" },
                map: { name: "Hypermap", anchor: "view-hypermap" },
                list: { name: "Hot List", anchor: "view-hot-list" },
                pasteback: { name: "Paste back", anchor: "view-paste-back" }
            };
            /* Major regions per view -> Companion subsection anchor.
               First match wins, most specific first. */
            var REGIONS = [
                ["[data-room-join-qr-top]", "view-sentinel-qr"],
                ["#gwGuideDrawerHandle, #gwGuideDrawerPanel", "view-sentinel-guide-drawer"],
                ["#safetyCheckinDrawerHandle, #safetyCheckinDrawerPanel", "view-sentinel-checkin-drawer"],
                ["#gwDrawerHandle, #gwDrawerPanel", "view-sentinel-gibberwear"],
                ["[data-room-mcp], [data-room-mcp-copy], [data-room-mcp-stop]",
                    "view-sentinel-connect-ai"],
                [".sx-pole-reasons, [data-pole-reasons]", "view-sentinel-pole-reasons"],
                ["#sxSentinelRoom .sx-widget, #sxSentinelRoom [data-widget]",
                    "view-sentinel-widget"],
                ["#stewardRoom", "view-sentinel-room-controls"],
                ["#sxSentinelRoom", "view-sentinel-room"],
                ["#safetyDialog", "view-sentinel"],
                ["#sceneScoutDialog [data-cast], #sceneScoutDialog .cast-builder",
                    "view-stager-casting"],
                ["#sceneScoutDialog", "view-stager"],
                ["#negotiationDialog #operationStanceSetsDetails",
                    "view-setter-operation-stance-sets"],
                ["#negotiationDialog #setterDocumentsDetails",
                    "view-setter-documents"],
                ["#negotiationDialog #setterSetupDetails",
                    "view-setter-length"],
                ["#negotiationDialog .setter-agenda, #negotiationDialog [data-agenda]",
                    "view-setter-agenda"],
                ["#negotiationDialog", "view-setter"],
                ["#scribeDialog, #scribeChoiceDialog", "view-scribe"],
                ["#outlineDialog .outline-row, #outlineDialog .hot-list-row",
                    "view-hot-list-rating"],
                ["#outlineDialog", "view-hot-list"],
                ["#profileTabs", "view-hypermap-profiles"],
                ["#mapContainer, .map-stage", "view-hypermap-map"],
                [".header-search-row, #searchInput, #topicPickerButton",
                    "view-hypermap-find-topic"],
                [".toolbar", "view-hypermap-toolbar"],
                ["#viewNavMenu, .view-nav-btn", "view-selector"],
                ["#guideCluster, #reviewLink", "view-help"]
            ];
            var armed = false;
            var highlighted = null;

            function currentView() {
                function open(id) {
                    var d = document.getElementById(id);
                    return !!(d && d.open);
                }
                if (open("sceneScoutDialog")) return "scout";
                if (open("negotiationDialog")) return "setter";
                if (open("scribeDialog") || open("scribeChoiceDialog")) {
                    return "scribe";
                }
                if (open("safetyDialog")) return "safety";
                if (open("outlineDialog")) return "list";
                return "map";
            }
            function companionUrl(anchor) {
                var skin = null;
                try {
                    skin = new URLSearchParams(
                        window.location.search || "").get("skin");
                } catch (err) { skin = null; }
                return "/hosted/companion.html" +
                    (skin ? "?skin=" + encodeURIComponent(skin) : "") +
                    "#" + anchor;
            }
            function resolveAnchor(target) {
                if (target && target.closest) {
                    var tagged = target.closest("[data-help]");
                    if (tagged) return tagged.getAttribute("data-help");
                    for (var i = 0; i < REGIONS.length; i++) {
                        if (target.closest(REGIONS[i][0])) {
                            return REGIONS[i][1];
                        }
                    }
                }
                return VIEWS[currentView()].anchor;
            }
            function hintEl() {
                var el = document.getElementById("sxHelpHint");
                if (!el) {
                    el = document.createElement("div");
                    el.id = "sxHelpHint";
                    el.className = "sx-help-hint";
                    el.setAttribute("role", "status");
                    el.textContent = "Click something to get help on it" +
                        " — or pick from the menu. Esc to cancel.";
                    document.body.appendChild(el);
                }
                return el;
            }
            function clearHighlight() {
                if (highlighted) {
                    highlighted.classList.remove("sx-help-highlight");
                    highlighted = null;
                }
            }
            function disarm() {
                armed = false;
                document.body.classList.remove("sx-help-mode");
                clearHighlight();
                var hint = document.getElementById("sxHelpHint");
                if (hint) hint.hidden = true;
            }
            function arm() {
                armed = true;
                document.body.classList.add("sx-help-mode");
                hintEl().hidden = false;
                refreshMenuItems();
            }
            function closeDocsMenu() {
                var menu = document.getElementById("appDocsMenu");
                var trigger = document.getElementById("reviewLink");
                if (menu) menu.hidden = true;
                if (trigger) trigger.setAttribute("aria-expanded", "false");
            }
            /* The menu's first items are context-sensitive: this
               screen's section, then the manual summary. */
            function refreshMenuItems() {
                var menu = document.getElementById("appDocsMenu");
                if (!menu) return;
                var view = VIEWS[currentView()];
                var ctx = menu.querySelector("#sxHelpContextItem");
                if (!ctx) {
                    ctx = document.createElement("a");
                    ctx.id = "sxHelpContextItem";
                    ctx.className = "view-nav-item sx-help-context-item";
                    ctx.setAttribute("role", "menuitem");
                    ctx.target = "_blank";
                    ctx.rel = "noopener";
                    menu.insertBefore(ctx, menu.firstChild);
                    var sum = document.createElement("a");
                    sum.id = "sxHelpSummaryItem";
                    sum.className = "view-nav-item";
                    sum.setAttribute("role", "menuitem");
                    sum.target = "_blank";
                    sum.rel = "noopener";
                    sum.href = companionUrl("manual-summary");
                    sum.innerHTML = "<span class=\"view-nav-text\">" +
                        "<strong>Manual summary</strong><small>" +
                        "The whole manual on one screen, hyperlinked." +
                        "</small></span>";
                    menu.insertBefore(sum, ctx.nextSibling);
                    var tip = document.createElement("div");
                    tip.className = "view-nav-group sx-help-tip";
                    tip.setAttribute("role", "presentation");
                    tip.textContent = "…or click anything in the " +
                        "program to get help on it";
                    menu.insertBefore(tip, sum.nextSibling);
                }
                ctx.href = companionUrl(view.anchor);
                ctx.innerHTML = "<span class=\"view-nav-text\">" +
                    "<strong>Help on this screen — " + view.name +
                    "</strong><small>Opens the Capades Companion at " +
                    "the " + view.name + " section.</small></span>";
            }
            function openHelp(anchor, target) {
                var view = currentView();
                window.open(companionUrl(anchor), "_blank", "noopener");
                /* LLM facilitator as context-sensitive help: when a
                   room is connected, forward the clicked context so
                   the facilitator centers on that manual section
                   and talks about it. Wired in the room module;
                   absent room = manual only. */
                try {
                    if (window.SX &&
                        typeof window.SX.sxHelpRequestToFacilitator ===
                            "function") {
                        window.SX.sxHelpRequestToFacilitator({
                            view: view,
                            viewName: VIEWS[view].name,
                            anchor: anchor,
                            label: target && target.closest
                                ? String((target.closest(
                                    "[aria-label], button, a, h2, h3, h4") ||
                                    target).textContent || "")
                                    .trim().slice(0, 80)
                                : ""
                        });
                    }
                } catch (err) { /* manual path already opened */ }
            }

            document.addEventListener("click", function (ev) {
                var trigger = ev.target && ev.target.closest
                    ? ev.target.closest("#reviewLink") : null;
                if (trigger) {
                    /* The docs-dropdown handler toggles the menu;
                       arm/disarm in step with it. Capture phase
                       runs first, so menu.hidden is pre-toggle. */
                    var menu = document.getElementById("appDocsMenu");
                    if (menu && menu.hidden) arm();
                    else disarm();
                    return;
                }
                if (!armed) return;
                var inMenu = ev.target && ev.target.closest
                    ? ev.target.closest(
                        "#appDocsMenu, #appDocsGlossaryFlyout, " +
                        "#appDocsFaqFlyout") : null;
                if (inMenu) {
                    /* Menu path chosen: let it navigate, exit mode. */
                    disarm();
                    return;
                }
                ev.preventDefault();
                ev.stopPropagation();
                var anchor = resolveAnchor(ev.target);
                disarm();
                closeDocsMenu();
                openHelp(anchor, ev.target);
            }, true);
            document.addEventListener("pointerover", function (ev) {
                if (!armed || !ev.target || !ev.target.closest) return;
                if (ev.target.closest("#appDocsMenu, #reviewLink")) {
                    clearHighlight();
                    return;
                }
                var el = ev.target.closest(
                    "[data-help], button, a, input, select, textarea, " +
                    "[role='button'], section, dialog, .safety-card");
                if (el === highlighted) return;
                clearHighlight();
                if (el) {
                    highlighted = el;
                    el.classList.add("sx-help-highlight");
                }
            }, true);
            document.addEventListener("keydown", function (ev) {
                if (armed && ev.key === "Escape") {
                    disarm();
                    closeDocsMenu();
                }
            }, true);

            window.SX = window.SX || {};
            window.SX.sxContextHelp = {
                currentView: currentView,
                resolveAnchor: resolveAnchor,
                companionUrl: companionUrl,
                views: VIEWS,
                regions: REGIONS,
                isArmed: function () { return armed; }
            };
            if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded",
                    refreshMenuItems);
            } else {
                refreshMenuItems();
            }
        }();
