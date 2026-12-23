/* ================================================================
   10g-cast-builder-evaluate.js — Stager UI (preregistration,
   Evaluate panel, profile chips; group builder in
   10g0-cast-builder-group-builder.js, loaded before this
   module and consumed through the internal
   window.__sxCastBuilderGroupBuilder bridge).

   The pure pair-evidence evaluation (evaluate/ROLES) lives in
   10g1-cast-builder-evaluate-core.js, extracted verbatim
   2026-12-22 and loaded immediately before this module in the
   feature pack (see app/data/build-bundle.py parts order +
   FEATURE_PARTS). This module consumes it through the internal
   window.__sxCastBuilderEvaluateCore bridge and re-exports it
   unchanged on window.__sxCastBuilder below; evidence/Veil
   scope discipline is documented and enforced in 10g1.
   ================================================================ */
(function () {
    "use strict";
    var evaluateCore = window.__sxCastBuilderEvaluateCore;
    var evaluate = evaluateCore.evaluate;
    var ROLES = evaluateCore.ROLES;
    var isDerived = evaluateCore.isDerived;

    /* ---------- Stager: preregistration + profiles ----------
       (2026-12-17) Stager is the primary group/roster/
       profile selection-management interface. The hypermap keeps
       the active-profile tabs (switch) and a Stager link.
       Expected group persists via the Session preregistration
       store (same localStorage record the room reads). */
    function preregStore() {
        var api = window.SX && window.SX.sxSentinelRoom;
        if (api && api.loadPreregistered) return api;
        return {
            loadPreregistered: function () {
                try {
                    var o = JSON.parse(SexcapadesRuntime.Storage.local.get("sxPreregisteredGroup.v1") || "null");
                    return (o && o.entries) || [];
                } catch (e) { return []; }
            },
            savePreregistered: function (entries) {
                try { SexcapadesRuntime.Storage.local.set("sxPreregisteredGroup.v1",
                    JSON.stringify({ version: 1, entries: entries })); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:285", e); }
                return entries;
            },
            preregisteredContributedTopics: function () { return []; }
        };
    }
    function escHtml(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    /* Group builder extracted verbatim to
       10g0-cast-builder-group-builder.js (2026-12-22), loaded
       before this module in the feature pack; deps passed
       explicitly (renderPlanningSummaries is hoisted below). */
    var mountGroupBuilder = window.__sxCastBuilderGroupBuilder.create({
        preregStore: preregStore,
        escHtml: escHtml,
        renderPlanningSummaries: renderPlanningSummaries
    });
    /* Setter/Scribe planning sees the listed Stager profiles. */
    function renderPlanningSummaries() {
        var list = preregStore().loadPreregistered();
        var b = window.__sxCastBuilderHost || null;
        var api = preregStore();
        var contributed = api.preregisteredContributedTopics && b
            ? api.preregisteredContributedTopics(list, {
                veilAllowedTopicIds: function (id) { return b.veilAllowedTopicIds(id); },
                ratedTopicIds: function (id) { return b.targetRatedTopicIds("opened:" + id); },
                topicLabel: function (tid) { return tid; }
            }) : [];
        var store = window.FlexcapadesStore;
        var activeId = store && store.getActiveProfileId ? store.getActiveProfileId() : null;
        var activeName = activeId && store.getProfileName ? store.getProfileName(activeId) : "";
        var text = "Recording as: " + (activeName || "no own profile active") +
            " · Stager profiles: " +
            (list.length ? list.map(function (e) {
                return e.name + (e.localOnly ? "" : e.boundSeatId ? " [live]" : " [expected]");
            }).join(", ") : "none listed yet") +
            (contributed.length
                ? " · Contributed topics (group-shared, Veil-allowed, host-local): " +
                  contributed.map(function (c) { return c.topicId; }).join(", ")
                : " · No contributed topics (private/Veiled excluded)");
        [["negotiationDialog", "setterPreregSummary"],
         ["scribeChoiceDialog", "scribePreregSummary"]].forEach(function (pair) {
            var dlg = document.getElementById(pair[0]);
            if (!dlg) return;
            var el = document.getElementById(pair[1]);
            if (!el) {
                el = document.createElement("p");
                el.id = pair[1];
                el.className = "safety-hint";
                el.setAttribute("data-prereg-planning-summary", "");
                var head = dlg.querySelector(".dialog-head") || dlg;
                head.appendChild(el);
            }
            if (el.textContent !== text) el.textContent = text;
        });
    }
    // --- Panel (mounts in Scout view when present; falls back to
    // Scribe dialog for legacy/unit-test harnesses without #sceneScoutDialog) ---
    function mountPanel() {
        var view = document.getElementById("sceneScoutDialog") || document.getElementById("scribeChoiceDialog");
        var host = (view && view.querySelector && view.querySelector(".dialog-body")) || view;
        try { mountGroupBuilder(host); renderPlanningSummaries(); }
        catch (e) { /* legacy harness without full DOM: Evaluate still mounts */ }
        if (!host || document.getElementById("castBuilderEvaluatePanel")) return;
        var panel = document.createElement("section");
        panel.id = "castBuilderEvaluatePanel";
        panel.innerHTML = "<h3 title=\"Transient pair/reference recommendations for six roles over the approved objectives. Manual selection always possible; nothing is added automatically. Complete/Build are not ready.\">Evaluate — Pair &amp; Role Fit</h3>" +
            "<label>Role <select id=\"castBuilderRole\"></select></label> " +
            "<label>Subject <select id=\"castBuilderSubject\"></select></label> " +
            "<span class=\"cast-builder-targets\"><button type=\"button\" class=\"action-btn\" id=\"castBuilderTargetsBtn\" aria-haspopup=\"true\" aria-expanded=\"false\">Targets: all included \u25be</button>" +
            "<span id=\"castBuilderTargets\" class=\"cast-builder-targets-menu\" role=\"group\" aria-label=\"Evaluation targets\" hidden></span></span> " +
            "<span class=\"cast-builder-topics\"><button type=\"button\" class=\"action-btn\" id=\"castBuilderTopicsBtn\" aria-haspopup=\"true\" aria-expanded=\"false\">Explicit topics (optional): none selected \u25be</button>" +
            "<span id=\"castBuilderTopics\" class=\"cast-builder-topics-menu\" role=\"group\" aria-label=\"Explicit topics\" hidden></span></span> " +
            "<button type=\"button\" class=\"action-btn primary\" id=\"castBuilderRun\">Evaluate</button>" +
            "<p id=\"castBuilderCriteria\"></p><ul id=\"castBuilderResults\"></ul>";
        var handoff = document.getElementById("sceneScoutHandoffRow");
        if (handoff && handoff.parentNode === host && typeof host.insertBefore === "function") host.insertBefore(panel, handoff);
        else host.appendChild(panel);
        var roleSel = panel.querySelector("#castBuilderRole");
        var subjSel = panel.querySelector("#castBuilderSubject");
        var topicMenu = panel.querySelector("#castBuilderTopics");
        var topicBtn = panel.querySelector("#castBuilderTopicsBtn");
        function selectedTopicIds() {
            return Array.prototype.map.call(
                topicMenu.querySelectorAll("input[type=checkbox]:checked"),
                function (c) { return c.value; });
        }
        function syncTopicBtn() {
            var n = selectedTopicIds().length;
            topicBtn.textContent = "Explicit topics (optional): " +
                (n ? n + " selected" : "none selected") + " \u25be";
        }
        topicBtn.addEventListener("click", function () {
            var open = topicMenu.hidden;
            topicMenu.hidden = !open;
            topicBtn.setAttribute("aria-expanded", String(open));
        });
        document.addEventListener("pointerdown", function (ev) {
            if (!topicMenu.hidden && !panel.querySelector(".cast-builder-topics").contains(ev.target)) {
                topicMenu.hidden = true;
                topicBtn.setAttribute("aria-expanded", "false");
            }
        });
        topicMenu.addEventListener("change", function () { clearResults(); syncTopicBtn(); });
        // Targets pull-down (2026-12-12, owner ruling): opened
        // profiles plus three include groups — archetypes, samples,
        // roster packs — nested in the menu so particular members
        // can be unselected individually. Group headings are
        // tri-state: full check only when every member is selected,
        // indeterminate when some are, empty when none; toggling a
        // heading selects all or clears all. Default: groups
        // included, all members selected (the primary use case is
        // running the subject against everything). The menu is a
        // scrollable nested section, usable at Sex scale.
        var targetMenu = panel.querySelector("#castBuilderTargets");
        var targetBtn = panel.querySelector("#castBuilderTargetsBtn");
        var GROUP_LABELS = { opened: "Opened profiles", archetype: "Include archetypes",
                             sample: "Include samples", roster: "Include roster packs" };
        var targetSelected = {};   // key -> bool; unseen keys default selected
        var currentTargets = [];
        function isTargetSelected(t) { return targetSelected[t.key] !== false; }
        function selectedTargets() { return currentTargets.filter(isTargetSelected); }
        function syncTargetBtn() {
            var n = selectedTargets().length, m = currentTargets.length;
            targetBtn.textContent = "Targets: " + (m && n === m ? "all included" : n + " of " + m + " included") + " \u25be";
        }
        function triState(cb, members) {
            var n = members.filter(isTargetSelected).length;
            cb.checked = members.length > 0 && n === members.length;
            cb.indeterminate = n > 0 && n < members.length;
        }
        function targetRow(t, cls) {
            var lab = document.createElement("label");
            if (cls) lab.className = cls;
            var cb = document.createElement("input");
            cb.type = "checkbox"; cb.value = t.key; cb.checked = isTargetSelected(t);
            cb.setAttribute("data-target-key", t.key);
            cb.addEventListener("change", function () {
                targetSelected[t.key] = cb.checked;
                clearResults(); renderTargets();
            });
            var span = document.createElement("span");
            span.textContent = t.name;
            lab.appendChild(cb); lab.appendChild(span);
            return lab;
        }
        function headingRow(label, members, cls) {
            var lab = document.createElement("label");
            lab.className = cls;
            var cb = document.createElement("input");
            cb.type = "checkbox";
            triState(cb, members);
            cb.setAttribute("data-target-heading", label);
            cb.addEventListener("change", function () {
                members.forEach(function (t) { targetSelected[t.key] = cb.checked; });
                clearResults(); renderTargets();
            });
            var span = document.createElement("span");
            span.textContent = label + " (" + members.filter(isTargetSelected).length + "/" + members.length + ")";
            lab.appendChild(cb); lab.appendChild(span);
            return lab;
        }
        function renderTargets() {
            var scroll = targetMenu.scrollTop || 0;
            targetMenu.innerHTML = "";
            ["opened", "archetype", "sample", "roster"].forEach(function (group) {
                var members = currentTargets.filter(function (t) { return t.group === group; });
                if (!members.length) return;
                targetMenu.appendChild(headingRow(GROUP_LABELS[group], members, "cast-builder-target-group"));
                if (group === "roster") {
                    var packs = {};
                    members.forEach(function (t) {
                        var pk = t.rosterKey || t.rosterName || "roster";
                        (packs[pk] = packs[pk] || { name: t.rosterName || "Roster pack", members: [] }).members.push(t);
                    });
                    Object.keys(packs).sort().forEach(function (pk) {
                        targetMenu.appendChild(headingRow(packs[pk].name, packs[pk].members, "cast-builder-target-pack"));
                        packs[pk].members.forEach(function (t) {
                            targetMenu.appendChild(targetRow(t, "cast-builder-target-pack-members"));
                        });
                    });
                } else {
                    members.forEach(function (t) {
                        targetMenu.appendChild(targetRow(t, "cast-builder-target-members"));
                    });
                }
            });
            if (!currentTargets.length) {
                var empty = document.createElement("span");
                empty.textContent = "No targets available.";
                targetMenu.appendChild(empty);
            }
            targetMenu.scrollTop = scroll;
            syncTargetBtn();
        }
        targetBtn.addEventListener("click", function () {
            var open = targetMenu.hidden;
            targetMenu.hidden = !open;
            targetBtn.setAttribute("aria-expanded", String(open));
        });
        document.addEventListener("pointerdown", function (ev) {
            if (!targetMenu.hidden && !panel.querySelector(".cast-builder-targets").contains(ev.target)) {
                targetMenu.hidden = true;
                targetBtn.setAttribute("aria-expanded", "false");
            }
        });
        var list = panel.querySelector("#castBuilderResults");
        var criteria = panel.querySelector("#castBuilderCriteria");
        Object.keys(ROLES).forEach(function (r) {
            var o = document.createElement("option"); o.value = r; o.textContent = ROLES[r].label; roleSel.appendChild(o);
        });
        function bridge() { return window.__sxCastBuilderHost || null; }
        function clearResults() { list.innerHTML = ""; }
        var lastScopeSig = null;
        function refresh() {
            // Roster/scope are re-read on entry/focus/evaluate and,
            // while results are showing, on a timer: a profile
            // close, Veil change, or scope change changes the
            // signature and clears stale results instead of
            // leaving them standing.
            var b = bridge();
            var prevSubject = subjSel.value;
            var prevTopics = selectedTopicIds();
            var profiles = b && b.profiles ? b.profiles().filter(function (p) { return !isDerived(p); }) : [];
            var subjectId = profiles.some(function (p) { return p.id === prevSubject; })
                ? prevSubject : (profiles[0] && profiles[0].id);
            // Topic labels are requested for the subject only, so
            // private imported/custom labels stay inside the
            // subject-authorized scope.
            var topics = b && b.topics && subjectId ? b.topics(subjectId) : [];
            var veilSig = profiles.map(function (p) {
                var ids = b && b.veilAllowedTopicIds ? (b.veilAllowedTopicIds(p.id) || []) : null;
                return p.id + ":" + (ids ? ids.slice().sort().join(",") : "unavailable");
            }).join("|");
            var targets = b && b.targets ? b.targets().filter(function (t) {
                    return t.sourceClass !== "derived-group";
                })
                : profiles.map(function (p) {
                    return { key: "opened:" + p.id, id: p.id, name: p.name, group: "opened",
                             uuid: p.uuid, sourceClass: p.sourceClass };
                });
            var sig = JSON.stringify([subjectId || null,
                profiles.map(function (p) { return [p.id, p.name, p.sourceClass]; }),
                targets.map(function (t) { return [t.key, t.name, t.group, t.rosterKey || ""]; }),
                topics.map(function (t) { return [t.id, t.label || t.id]; }), veilSig]);
            if (sig === lastScopeSig && subjSel.options && subjSel.options.length === profiles.length) {
                return { bridge: b, profiles: profiles, targets: currentTargets };
            }
            currentTargets = targets;
            if (lastScopeSig !== null) clearResults();
            lastScopeSig = sig;
            subjSel.innerHTML = ""; topicMenu.innerHTML = "";
            profiles.forEach(function (p) {
                var o = document.createElement("option"); o.value = p.id; o.textContent = p.name; subjSel.appendChild(o);
            });
            if (subjectId) subjSel.value = subjectId;
            var scoutProfilesEl = document.getElementById("sceneScoutProfiles");
            if (scoutProfilesEl) {
                scoutProfilesEl.textContent = profiles.length
                    ? (profiles.length <= 4 ? profiles.map(function (p) { return p.name; }).join(" + ") : profiles.length + " profiles loaded")
                    : "";
            }
            // Canonical, subject-authorized choices only: labels come
            // from the host bridge topic list (Veil-scoped, taxonomy
            // labels), never from another profile's private topics.
            if (!topics.length) {
                var empty = document.createElement("span");
                empty.textContent = "No topics in authorized scope.";
                topicMenu.appendChild(empty);
            }
            topics.forEach(function (t) {
                var lab = document.createElement("label");
                var cb = document.createElement("input");
                cb.type = "checkbox"; cb.value = t.id;
                if (prevTopics.indexOf(t.id) >= 0) cb.checked = true;
                lab.appendChild(cb);
                lab.appendChild(document.createTextNode(" " + (t.label || t.id)));
                topicMenu.appendChild(lab);
            });
            syncTopicBtn();
            renderTargets();
            criteria.textContent = "Role criteria: " + ROLES[roleSel.value].categories.join(", ") +
                " evidence in authorized Veil scope. Targets default to opened profiles plus all archetypes, samples, and roster packs. Coverage and canonical scores: canonical pair scores unavailable (no scoped aggregate); group metrics unavailable.";
            return { bridge: b, profiles: profiles, targets: currentTargets };
        }
        roleSel.addEventListener("change", clearResults);
        subjSel.addEventListener("change", function () {
            clearResults(); lastScopeSig = null; refresh();
        });
        // No refresh on pointerdown/focusin: rebuilding the selects
        // between pointerdown and pointerup shifted the panel and
        // swallowed the first Evaluate click. The timer keeps the
        // roster populated as profiles load (it was empty until the
        // user interacted) and clears stale results on scope change;
        // refresh() is a no-op rebuild-wise when the signature holds.
        if (typeof setInterval === "function") {
            /* raw timer: must survive bfcache/pagehide — poll: roster refresh, no pageshow re-arm */ setInterval(function () {
                refresh();
                var gp = document.getElementById("groupBuilderPanel");
                if (gp && gp.__sxRenderGroup &&
                    !(document.activeElement && gp.contains(document.activeElement) &&
                      /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) {
                    gp.__sxRenderGroup();
                }
                renderPlanningSummaries();
                renderProfileChips();
            }, 1000);
        }
        refresh();
        panel.querySelector("#castBuilderRun").addEventListener("click", function () {
            var state = refresh();
            var b = state.bridge, profiles = state.profiles;
            list.innerHTML = "";
            if (!b) { list.innerHTML = "<li>Comparison host unavailable; manual selection remains possible.</li>"; return; }
            var subject = profiles.filter(function (p) { return p.id === subjSel.value; })[0];
            if (!subject) { list.innerHTML = "<li>No subject profile loaded; manual selection remains possible.</li>"; return; }
            var explicit = selectedTopicIds();
            var veilAllowedById = {};
            veilAllowedById[subject.id] = b.veilAllowedTopicIds(subject.id);
            var subjectScope = new Set(veilAllowedById[subject.id] || []);
            var subjRatedSet = b.targetRatedTopicIds
                ? new Set(b.targetRatedTopicIds("opened:" + subject.id)) : null;
            var candidates = selectedTargets()
                .filter(function (t) { return t.key !== "opened:" + subject.id; })
                .map(function (t) {
                    veilAllowedById[t.key] = b.targetVeilTopicIds
                        ? b.targetVeilTopicIds(t.key)
                        : b.veilAllowedTopicIds(t.id);
                    var candScope = new Set(veilAllowedById[t.key] || []);
                    var allowed = Array.from(subjectScope).filter(function (tid) {
                        return candScope.has(tid) && (!explicit.length || explicit.indexOf(tid) >= 0);
                    });
                    if (!explicit.length && b.targetRatedTopicIds && subjRatedSet) {
                        // Pair evidence exists only where both sides
                        // hold ratings; computing the whole map per
                        // target blocks at Sex scale (38 x 382).
                        var candRated = new Set(b.targetRatedTopicIds(t.key));
                        allowed = allowed.filter(function (tid) {
                            return subjRatedSet.has(tid) && candRated.has(tid);
                        });
                    }
                    return { id: t.key, uuid: t.uuid || null, name: t.name,
                             group: t.group, rosterName: t.rosterName || null,
                             sourceClass: t.sourceClass,
                             pair: b.scopedPairTarget ? b.scopedPairTarget(subject.id, t.key, allowed)
                                 : b.scopedPair ? b.scopedPair(subject.id, t.id, allowed) : null };
                });
            var out = evaluate({ role: roleSel.value, subject: subject, candidates: candidates,
                                 explicitTopicIds: explicit.length ? explicit : null,
                                 veilAllowedById: veilAllowedById, stanceSkin: b.stanceSkin() });
            var GROUP_RESULT = { opened: "opened profile", archetype: "archetype",
                                 sample: "sample", roster: "roster pack" };
            out.recommendations.forEach(function (r) {
                var li = document.createElement("li");
                li.textContent = r.name + " (" + (GROUP_RESULT[r.group] || r.sourceClass) +
                    (r.rosterName ? ": " + r.rosterName : "") + ")" +
                    (r.unsupported ? " — unsupported (derived/group)" :
                     !r.scopeAvailable ? " — scope unavailable" :
                     r.qualified ? (r.insufficientEvidence ? " — eligible suggestion, evidence insufficient" : " — qualified") :
                     " — not qualified") +
                    "; role evidence " + r.roleEvidenceCount +
                    (r.coverage ? "; explicit coverage " + r.coverage.covered + "/" + r.coverage.total : "") +
                    "; canonical scores unavailable; group metrics unavailable: " +
                    r.rationale.join("; ");
                list.appendChild(li);
            });
            if (!out.recommendations.length) list.innerHTML = "<li>No targets selected; manual selection remains possible.</li>";
        });
    }

    /* Profile chips in Setter and Scribe (Jason, 2026-12-18;
       Stager chips removed 2026-12-20 as redundant — Stager's
       own Profiles-on-this-device list carries selection, Host
       radio, Co-host checks, drag order, close and add): same
       active-profile chips, same order, draggable to reorder
       (top is Host), closable, + at the right to add. Chips
       mirror #profileTabs live and act through it, so there is
       one order and one active profile everywhere. */
    function renderProfileChips() {
        if (typeof document === "undefined") return;
        var tabs = document.getElementById("profileTabs");
        if (!tabs) return;
        var profiles = Array.prototype.map.call(
            tabs.querySelectorAll(".profile-tab-button[data-view]"), function (b) {
                var label = b.querySelector("[data-profile-label]");
                return { id: b.getAttribute("data-view"),
                    name: label ? label.textContent : b.textContent.trim(),
                    active: b.getAttribute("aria-selected") === "true",
                    selected: b.classList.contains("is-multiselected"),
                    about: b.getAttribute("aria-label") || "" };
            });
        ["negotiationProfiles", "scribeChoiceProfiles"].forEach(function (anchorId) {
            var anchor = document.getElementById(anchorId);
            if (!anchor || !anchor.parentNode) return;
            var strip = anchor.parentNode.querySelector(
                '[data-profile-chips="' + anchorId + '"]');
            if (!strip) {
                strip = document.createElement("div");
                strip.className = "sx-profile-chips";
                strip.setAttribute("data-profile-chips", anchorId);
                strip.setAttribute("aria-label", "Profiles — Host first, checked Co-hosts next; drag to reorder");
                anchor.parentNode.insertBefore(strip, anchor.nextSibling);
                strip.addEventListener("click", function (ev) {
                    var close = ev.target.closest && ev.target.closest("[data-chip-close]");
                    if (close) {
                        var cb = document.querySelector('#profileTabs [data-close-profile="' +
                            close.getAttribute("data-chip-close") + '"]');
                        if (cb) cb.click();
                        SexcapadesRuntime.TimerManager.setTimeout(renderProfileChips, 60);
                        return;
                    }
                    if (ev.target.closest && ev.target.closest("[data-chip-add]")) {
                        var add = document.querySelector("#profileTabs [data-add-profile]");
                        if (add) add.click();
                        return;
                    }
                    var chip = ev.target.closest && ev.target.closest("[data-chip-profile]");
                    if (chip) {
                        var pid = chip.getAttribute("data-chip-profile");
                        var tab = document.querySelector('#profileTabs button[data-view="' + pid + '"]');
                        if ((ev.ctrlKey || ev.metaKey) && tab) {
                            /* Multi-select is one selection everywhere:
                               Ctrl/Cmd+click toggles group comparison,
                               exactly as on the hypermap tab. */
                            tab.dispatchEvent(new MouseEvent("click",
                                { bubbles: true, ctrlKey: true, metaKey: !!ev.metaKey }));
                        } else if (tab) tab.click();
                        SexcapadesRuntime.TimerManager.setTimeout(renderProfileChips, 60);
                    }
                });
                strip.addEventListener("change", function (ev) {
                    var psel = ev.target.closest && ev.target.closest("[data-purpose-pulldown]");
                    if (psel) {
                        var skin = String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase();
                        try { SexcapadesRuntime.Storage.local.set("sx-setter-purpose-" + skin, psel.value); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1467", _); }
                        var applyPurpose = function () {
                            if (typeof window.SX.sxSetSetterPurpose === "function")
                                window.SX.sxSetSetterPurpose(psel.value);
                            /* Purpose Off is the one Setter off switch
                               (Jason 2026-12-22): no separate on/off. */
                            if (typeof window.SX.sxSetSetterEnabled === "function")
                                window.SX.sxSetSetterEnabled(psel.value !== "off");
                            else window.SX.__sxSetterChoice = psel.value === "off" ? "off" : "on";
                        };
                        if (typeof window.SX.sxSetSetterPurpose === "function") applyPurpose();
                        else if (typeof window.SX.sxLoadScribe === "function")
                            window.SX.sxLoadScribe().then(applyPurpose).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1474", e); });
                        return;
                    }
                    var sform = ev.target.closest && ev.target.closest("[data-scribe-form-pulldown]");
                    if (sform) {
                        var radio = document.querySelector('input[name="scribeForm"][value="' + sform.value + '"]');
                        if (radio) { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); }
                        return;
                    }
                    var sel = ev.target.closest && ev.target.closest("[data-operation-pulldown]");
                    if (!sel) return;
                    var ids = Array.prototype.map.call(
                        strip.querySelectorAll("[data-chip-profile]"),
                        function (c) { return c.getAttribute("data-chip-profile"); });
                    var apply = function () {
                        if (typeof window.SX.sxSetOperationFor === "function")
                            window.SX.sxSetOperationFor(ids, sel.value);
                    };
                    // Operation storage rides the lazy Scribe pack;
                    // chips can render (via Stager) before it loads.
                    if (typeof window.SX.sxSetOperationFor === "function") apply();
                    else if (typeof window.SX.sxLoadScribe === "function")
                        window.SX.sxLoadScribe().then(apply).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1490", e); });
                });
                strip.addEventListener("dragstart", function (ev) {
                    var chip = ev.target.closest && ev.target.closest("[data-chip-profile]");
                    if (chip && ev.dataTransfer) {
                        ev.dataTransfer.setData("text/plain",
                            chip.getAttribute("data-chip-profile"));
                        ev.dataTransfer.effectAllowed = "move";
                    }
                });
                strip.addEventListener("dragover", function (ev) {
                    if (ev.target.closest && ev.target.closest("[data-chip-profile]"))
                        ev.preventDefault();
                });
                strip.addEventListener("drop", function (ev) {
                    var chip = ev.target.closest && ev.target.closest("[data-chip-profile]");
                    if (!chip) return;
                    ev.preventDefault();
                    var id = ev.dataTransfer && ev.dataTransfer.getData("text/plain");
                    var target = chip.getAttribute("data-chip-profile");
                    if (id && id !== target && typeof window.sxMoveProfileTab === "function") {
                        window.sxMoveProfileTab(id, target);
                        SexcapadesRuntime.TimerManager.setTimeout(renderProfileChips, 60);
                    }
                });
                strip.addEventListener("dblclick", function (ev) {
                    var chip = ev.target.closest && ev.target.closest("[data-chip-profile]");
                    if (!chip) return;
                    ev.preventDefault();
                    var pid = chip.getAttribute("data-chip-profile");
                    var tab = document.querySelector('#profileTabs button[data-view="' + pid + '"]');
                    if (tab) tab.click();
                    var edit = document.getElementById("editCenterProfile");
                    if (edit) SexcapadesRuntime.TimerManager.setTimeout(function () { edit.click(); }, 60);
                    SexcapadesRuntime.TimerManager.setTimeout(renderProfileChips, 120);
                });
                var pressTimer = null, pressChip = null;
                strip.addEventListener("pointerdown", function (ev) {
                    var chip = ev.target.closest && ev.target.closest("[data-chip-profile]");
                    if (!chip || (ev.target.closest && ev.target.closest("[data-chip-close]"))) return;
                    pressChip = chip;
                    pressTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
                        /* Long-press = about, as double-clicking the
                           hypermap tab/portrait opens about. */
                        var pid = pressChip.getAttribute("data-chip-profile");
                        var tab = document.querySelector('#profileTabs button[data-view="' + pid + '"]');
                        if (tab) tab.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
                        pressTimer = null;
                    }, 550);
                });
                ["pointerup", "pointercancel", "pointermove"].forEach(function (type) {
                    strip.addEventListener(type, function () {
                        if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
                    });
                });
            }
            var opPulldown = anchorId === "negotiationProfiles" || anchorId === "scribeChoiceProfiles";
            if (opPulldown && typeof window.SX.sxSetterOperationFor !== "function" &&
                typeof window.SX.sxLoadScribe === "function" && !window.__sxOpPackLoading) {
                window.__sxOpPackLoading = true;
                window.SX.sxLoadScribe().then(function () { renderProfileChips(); })
                    .catch(function () { window.__sxOpPackLoading = false; });
            }
            var curOp = opPulldown && typeof window.SX.sxSetterOperationFor === "function"
                ? window.SX.sxSetterOperationFor(profiles.map(function (x) { return x.id; }))
                : "exploration";
            var purposeOptions = anchorId === "negotiationProfiles" ? ({
                questcapades: [["off","Off"],["campaign","Campaign guide"],["session_zero","Session zero"]],
                sexcapades: [["off","Off"],["scene","Scene guide"],["negotiation","Negotiation"],["aftercare_debrief","Aftercare & debrief"],["private_reflection","Private Reflection"]],
                forescapades: [["off","Off"],["explore_common","Explore & find common belief"],["propagate","Propagate / Sunday school"]],
                dancecapades: [["off","Off"],["social","Social dance"],["performance","Performance"],["teaching","Teaching a class"]]
            })[String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase()] ||
                [["off","Off"],["guide","Setter guide"]] : null;
            var curPurpose = "";
            if (purposeOptions) {
                try { curPurpose = SexcapadesRuntime.Storage.local.get("sx-setter-purpose-" +
                    String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase()) || ""; } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1565", _); }
                if (!purposeOptions.some(function (o) { return o[0] === curPurpose; }))
                    curPurpose = purposeOptions[1][0];
                if (window.SX.__sxSetterChoice === "off") curPurpose = "off";
            }
            var sig = profiles.map(function (x) {
                return x.id + ":" + x.name + ":" + (x.active ? 1 : 0) + (x.selected ? "s" : "") + ":" + x.about;
            }).join("|") + "#" + curOp + "#" + curPurpose +
                "#" + ((window.SX && window.SX.__sxSetterChoice) || "on") +
                "#" + ((document.querySelector('input[name="scribeForm"]:checked') || {}).value || "");
            if (strip.getAttribute("data-chip-sig") === sig) return;
            strip.setAttribute("data-chip-sig", sig);
            strip.innerHTML = (opPulldown
                ? '<select class="sx-operation-pulldown" data-operation-pulldown ' +
                  'aria-label="Operation for this group" title="Operation — Co-explore the map, or Explore each other through Communion (⋈), Common ground (⊙), Circle Minus (⊖), or the Full arc. Same setting in Setter and Scribe."' +
                  (profiles.length < 2 ? " disabled" : "") + ">" +
                  [["exploration","Co-explore"],["cross","⋈ Communion"],["straight","⊙ Common ground"],["minus","⊖ Circle Minus"],["full_arc","⋈⊙⊖ Full arc"]]
                    .map(function (o) {
                        return '<option value="' + o[0] + '"' +
                            (o[0] === curOp ? " selected" : "") + ">" + o[1] + "</option>";
                    }).join("") + "</select>"
                : "") +
            (purposeOptions
                ? '<select class="sx-operation-pulldown sx-purpose-pulldown" data-purpose-pulldown ' +
                  'aria-label="Purpose for this plan" title="Purpose — what this Setter plan is for. Each purpose carries its own prompt framing.">' +
                  purposeOptions.map(function (o) {
                      return '<option value="' + o[0] + '"' +
                          (o[0] === curPurpose ? " selected" : "") + ">" + o[1] + "</option>";
                  }).join("") + "</select>"
                : "") +
            (anchorId === "scribeChoiceProfiles"
                ? '<select class="sx-operation-pulldown sx-purpose-pulldown" data-scribe-form-pulldown aria-label="Scribe form" title="Scribe — Off keeps the guide, no script. Discussion or Story writes.">' +
                  [["off","Off"],["discussion","Discussion"],["story",(document.getElementById("scribeFormStoryText")||{}).textContent || "Story"]].map(function (o) {
                      var checked = document.querySelector('input[name="scribeForm"]:checked');
                      var cur = checked ? checked.value : "discussion";
                      return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>";
                  }).join("") + "</select>"
                : "") +
profiles.map(function (x, i) {
                return '<span class="sx-profile-chip' + (x.active ? " is-active" : "") +
                    (x.selected ? " is-multiselected" : "") +
                    '" draggable="true" data-chip-profile="' + escHtml(x.id) +
                    '" title="' + escHtml(x.about) + ' — drag to reorder (top is Host), click to make active, double-click to edit, long-press for about, Ctrl+click to multi-select.">' +
                    '<button type="button" class="sx-profile-chip-name" aria-pressed="' +
                    !!x.active + '">' + escHtml(x.name) +
                    (i === 0 ? ' <strong>Host</strong>' : "") +
                    (x.active ? " ✓" : "") + (x.selected ? " ◐" : "") + "</button>" +
                    '<button type="button" class="sx-profile-chip-close" data-chip-close="' +
                    escHtml(x.id) + '" aria-label="Close ' + escHtml(x.name) + ' profile">×</button></span>';
            }).join("") +
            '<button type="button" class="sx-profile-chip-add" data-chip-add ' +
            'aria-label="Add or import a profile" title="Add or import a profile">+</button>';
        });
    }
    window.__sxCastBuilder = { evaluate: evaluate, ROLES: ROLES, version: 2, mountPanel: mountPanel,
        mountGroupBuilder: mountGroupBuilder, renderPlanningSummaries: renderPlanningSummaries,
        renderProfileChips: renderProfileChips };
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountPanel);
        else mountPanel();
    }
})();
