/* ================================================================
   10g-cast-builder-evaluate.js — Cast Builder, Evaluate stage
   (2026-12-05, owner-authorized initial technical stage).

   Transient eligible pair/reference recommendations only. This is
   NOT Complete or Build: no search over casts, no automatic
   additions, no saved cast, no inferred consent. Manual selection
   is always possible — every candidate is returned selectable,
   qualified or not.

   Evidence discipline (CAST-BUILDER-ARCHITECTURE-2026-12-02 v1.3,
   discovery-role research PR #241, review I1-I7):
   - Scope is enforced BEFORE any evidence is read and fails closed:
     explicit topics (deduped) bound the set, excluded topics are
     removed, and verified Veil-allowed topic sets for BOTH profiles
     must be supplied and contain a topic before its pair record is
     consulted. Missing scope is unavailable, never implicitly all.
     Only scope-authorized explicit IDs are returned. Changing a
     hidden rating therefore cannot change a recommendation, a
     count, an aggregate, or a rationale. The host computes pair
     evidence from scoped profile copies with canonical heat/Veil
     settings and canonical eligibility categories.
   - Categories reuse the canonical pair evidence fields produced
     by sxPairCompute (the same fields sxRevealPairEligible reads):
     affinity (common ground), complementarity (cross),
     productive tension (Circle Minus, mutual receptivity required;
     zero/missing receptivity never qualifies), coverage of the
     explicit topic set. No weighted score, no group metric, no
     combined Cast Score is invented; unsupported metrics are
     reported unavailable. Unscoped canonical pair aggregates are
     never passed through; canonical scores show unavailable here
     rather than leaking hidden-topic influence.
   - Evidence intention is "recorded-preference" only: absence of
     a fantasy flag never asserts actual-life intention (D028).
   - Missing evidence is unavailable/unknown, never zero or
     negative. Sparse evidence is labelled insufficient, not
     ranked as poor fit.
   - Ranking is deterministic and lexicographic over disclosed
     role-specific evidence (qualified tier, evidence sufficiency,
     role evidence topics, explicit coverage), then name, then uuid.
     Same-name identities stay distinct by uuid; duplicates dedupe
     by uuid only, never by name. Derived/group profiles are
     unsupported for pair roles and their pair evidence is not read.
   ================================================================ */
(function () {
    "use strict";
    var ROLES = {
        "fireside-companion": { label: "Fireside companion/reference", categories: ["affinity", "complementarity"] },
        "socratic-questioner": { label: "Socratic questioner", categories: ["affinity", "tension"] },
        "indaba-enriching": { label: "Indaba enriching perspective", categories: ["affinity", "complementarity", "tension"] },
        "internal-counterpoint": { label: "Internal Indaba counterpoint", categories: ["tension"] },
        "story-companion": { label: "Story companion", categories: ["affinity", "complementarity"] },
        "story-embodiment": { label: "Story embodiment", categories: ["affinity"] }
    };
    var pos = function (v) { return Number.isFinite(v) && v > 0; };
    function feudOf(s) {
        if (!s) return 0;
        var feud = 0, split = function (v) { return Number.isFinite(v) && v < 0 ? -v / 100 : null; };
        if (s.roleEnemy != null) feud = Math.max(feud, s.roleEnemy);
        [split(s.giveGive), split(s.recvRecv)].forEach(function (f) { if (f != null) feud = Math.max(feud, f / 100); });
        if (s.lineA != null && s.lineB != null) { var lf = split(s.lineA * s.lineB); if (lf != null) feud = Math.max(feud, lf / 100); }
        if (s.polesA && s.polesB) Object.keys(s.polesA).concat(Object.keys(s.polesB)).forEach(function (k) {
            var f = split((Number(s.polesA[k]) || 0) * (Number(s.polesB[k]) || 0));
            if (f != null) feud = Math.max(feud, f / 100);
        });
        return feud;
    }

    // Category evidence for one topic record, mirroring the canonical
    // eligibility fields (sxRevealPairEligible in 05b1a). Returns a
    // list drawn from affinity/complementarity/tension; empty means
    // no eligible evidence on this topic (unknown, not negative).
    function topicCategories(rec, straight, stanceSkin) {
        var cats = [];
        if (!rec || !straight || straight.status !== "shared") return cats;
        if ((rec.limiters || []).length || (rec.flags && (rec.flags.notInterested || []).length)) return cats;
        if (rec.sharedAversion || rec.relevanceOpposed) return cats;
        if (rec.countClass === "fantasy" || (rec.flags && (rec.flags.fantasyBy || []).length)) return cats;
        var a = rec.ratings && rec.ratings.a, b = rec.ratings && rec.ratings.b;
        if (!a || !b) return cats;
        // Affinity / common ground.
        var affinity = false;
        if (rec.poleRole) affinity = pos(rec.roleStraight) && pos(rec.poleIntensity);
        else if (stanceSkin && rec.agreement != null) {
            var alignedLine = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && rec.lineA * rec.lineB > 0;
            affinity = rec.agreement >= 0.5 && pos(rec.careA) && pos(rec.careB) && (pos(rec.straightAdvocacy) || alignedLine);
        } else {
            affinity = (pos(a.give) && pos(b.give) && a.giveKnown && b.giveKnown) ||
                       (pos(a.receive) && pos(b.receive) && a.receiveKnown && b.receiveKnown);
        }
        if (affinity) cats.push("affinity");
        // Complementarity / cross.
        var cross = false;
        if (!stanceSkin) cross = rec.playOutcome === "match" || rec.playOutcome === "curious-fit";
        else {
            var lineBridge = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && (
                (Number.isFinite(rec.receptivityB && rec.receptivityB.line) && pos(rec.receptivityB.intensity) && rec.lineA * rec.receptivityB.line > 0) ||
                (Number.isFinite(rec.receptivityA && rec.receptivityA.line) && pos(rec.receptivityA.intensity) && rec.lineB * rec.receptivityA.line > 0));
            cross = (pos(rec.roleCross) && pos(rec.poleIntensity)) ||
                    pos(rec.deliberative && rec.deliberative.AtoB) ||
                    pos(rec.deliberative && rec.deliberative.BtoA) || lineBridge;
        }
        if (cross) cats.push("complementarity");
        // Productive tension / Circle Minus: divergence plus explicit
        // mutual receptivity. Zero, missing, or one-sided receptivity
        // never qualifies (PR #241 fixture 1).
        var ra = rec.receptivityA, rb = rec.receptivityB;
        if (ra && rb && pos(ra.intensity) && pos(rb.intensity)) {
            var line = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) &&
                       Number.isFinite(ra.line) && Number.isFinite(rb.line);
            var tension = line
                ? (rec.lineA * rec.lineB < 0 && ra.line * rec.lineB > 0 && rb.line * rec.lineA > 0)
                : (pos(rec.deliberative && rec.deliberative.AtoB) && pos(rec.deliberative && rec.deliberative.BtoA));
            // Divergence must be real: canonical feud over the straight
            // record (sxDebateFeud fields) must be positive.
            if (tension && !(feudOf(straight) > 0)) tension = false;
            if (tension) cats.push("tension");
        }
        return cats;
    }

    function isDerived(p) {
        if (!p) return false;
        var sc = String(p.sourceClass || p.provenance || "");
        return p.derived === true || p.isPseudoProfile === true ||
            sc === "derived-group" || sc === "derived" || sc === "group" || sc === "pseudo-profile";
    }
    function dedupeIds(list) {
        var seen = new Set(), out = [];
        (Array.isArray(list) ? list : []).forEach(function (id) {
            if (typeof id !== "string" || !id || seen.has(id)) return;
            seen.add(id); out.push(id);
        });
        return out;
    }
    function scopeSet(veilById, profile) {
        if (!profile) return null;
        var v = veilById[profile.id];
        if (!Array.isArray(v)) v = veilById[profile.uuid];
        return Array.isArray(v) ? new Set(dedupeIds(v)) : null;
    }

    function evaluate(input) {
        input = input || {};
        var role = ROLES[input.role] ? input.role : "indaba-enriching";
        var roleDef = ROLES[role];
        var subject = input.subject || {};
        var explicit = Array.isArray(input.explicitTopicIds) ? dedupeIds(input.explicitTopicIds) : null;
        var excluded = new Set(dedupeIds(input.excludedTopicIds));
        var veilById = input.veilAllowedById || {};
        var subjectScope = scopeSet(veilById, subject);
        var minEvidence = Number.isFinite(input.minEvidence) ? input.minEvidence : 2;
        var stanceSkin = input.stanceSkin !== false;
        var subjectKey = subject.uuid || subject.id || null;
        var subjectDerived = isDerived(subject);
        // Top-level explicit IDs: only those authorized for output
        // (in subject scope, not excluded). Unauthorized IDs are
        // never echoed, counted, or used as a denominator.
        var authorizedExplicitTop = explicit && subjectScope
            ? explicit.filter(function (tid) { return subjectScope.has(tid) && !excluded.has(tid); })
            : (explicit ? [] : null);

        var seen = new Set(), duplicatesDropped = 0, results = [];
        (input.candidates || []).forEach(function (cand) {
            if (!cand) return;
            var key = cand.uuid || cand.id;
            if (!key || key === subjectKey) return;
            if (seen.has(key)) { duplicatesDropped++; return; }
            seen.add(key);

            var candScope = scopeSet(veilById, cand);
            var scopeAvailable = !!(subjectScope && candScope);
            var unsupported = subjectDerived || isDerived(cand);
            var authorizedExplicit = explicit && scopeAvailable && !unsupported
                ? explicit.filter(function (tid) {
                    return subjectScope.has(tid) && candScope.has(tid) && !excluded.has(tid);
                  })
                : [];
            var evidence = [], counts = { affinity: 0, complementarity: 0, tension: 0 }, unknown = [];
            if (scopeAvailable && !unsupported) {
                var pair = cand.pair || {};
                var topicsById = pair.topicsById || {};
                var straightById = (pair.straight && pair.straight.byId) || {};
                var canonicalCats = pair.eligibleCategoriesById || null;
                var scope = (explicit ? authorizedExplicit : Object.keys(topicsById)).filter(function (tid) {
                    return !excluded.has(tid) && subjectScope.has(tid) && candScope.has(tid);
                });
                scope.forEach(function (tid) {
                    var rec = topicsById[tid];
                    if (!rec) { unknown.push(tid); return; }
                    var cats;
                    if (canonicalCats && typeof canonicalCats === "object") {
                        cats = (Array.isArray(canonicalCats[tid]) ? canonicalCats[tid] : []).filter(function (c) {
                            return ["affinity", "complementarity", "tension"].indexOf(c) >= 0;
                        });
                        if (rec.countClass === "fantasy" || (rec.flags && (rec.flags.fantasyBy || []).length)) cats = [];
                    } else {
                        cats = topicCategories(rec, straightById[tid], stanceSkin);
                    }
                    if (!cats.length) return;
                    cats.forEach(function (c) { counts[c]++; });
                    evidence.push({ topicId: tid, label: rec.label || tid, categories: cats, intention: "recorded-preference" });
                });
            }
            evidence.sort(function (x, y) { return x.label.localeCompare(y.label) || x.topicId.localeCompare(y.topicId); });
            var roleEvidence = evidence.filter(function (e) {
                return e.categories.some(function (c) { return roleDef.categories.indexOf(c) >= 0; });
            });
            var qualified = scopeAvailable && !unsupported && roleEvidence.length > 0;
            if (role === "internal-counterpoint") {
                qualified = qualified && counts.tension > 0 &&
                    (counts.affinity > 0 || authorizedExplicit.length > 0);
            }
            if (role === "story-embodiment" && !authorizedExplicit.length) qualified = false;
            var coveredExplicit = authorizedExplicit.filter(function (tid) {
                return evidence.some(function (e) { return e.topicId === tid; });
            });
            var rationale = [];
            if (unsupported) rationale.push("Derived/group profile: unsupported for pair-role evaluation; evidence not read.");
            else if (!scopeAvailable) rationale.push("Veil scope unavailable for subject or candidate; evaluation unavailable (fail-closed), not negative.");
            else {
                if (counts.affinity) rationale.push(counts.affinity + " shared-ground topic(s): " +
                    evidence.filter(function (e) { return e.categories.indexOf("affinity") >= 0; }).map(function (e) { return e.label; }).join(", "));
                if (counts.complementarity) rationale.push(counts.complementarity + " complementary topic(s): " +
                    evidence.filter(function (e) { return e.categories.indexOf("complementarity") >= 0; }).map(function (e) { return e.label; }).join(", "));
                if (counts.tension) rationale.push(counts.tension + " receptive-difference topic(s): " +
                    evidence.filter(function (e) { return e.categories.indexOf("tension") >= 0; }).map(function (e) { return e.label; }).join(", "));
                if (!rationale.length) rationale.push("No eligible evidence in authorized scope; evidence unavailable, not negative.");
            }
            var sufficient = roleEvidence.length >= minEvidence;
            results.push({
                id: cand.id, uuid: cand.uuid || null, name: cand.name || cand.id,
                group: cand.group || "opened", rosterName: cand.rosterName || null,
                sourceClass: cand.sourceClass || cand.provenance || "unclassified",
                selectable: true, qualified: qualified, unsupported: unsupported,
                scopeAvailable: scopeAvailable,
                insufficientEvidence: !sufficient,
                evidenceSufficiency: !scopeAvailable || unsupported ? "unavailable" : (sufficient ? "sufficient" : "insufficient"),
                roleEvidenceCount: roleEvidence.length,
                evidence: evidence, counts: counts,
                coverage: explicit ? { covered: coveredExplicit.length, total: authorizedExplicit.length,
                    uncoveredTopicIds: authorizedExplicit.filter(function (t) { return coveredExplicit.indexOf(t) < 0; }) } : null,
                unknownTopicIds: unknown,
                canonicalScores: null,
                unavailableMetrics: ["group metrics", "weighted cast score", "canonical pair scores (no scoped aggregate)"],
                rationale: rationale
            });
        });
        results.sort(function (x, y) {
            var tier = function (r) { return r.qualified ? (r.insufficientEvidence ? 1 : 2) : 0; };
            return (tier(y) - tier(x)) ||
                   (y.roleEvidenceCount - x.roleEvidenceCount) ||
                   (((y.coverage || {}).covered || 0) - ((x.coverage || {}).covered || 0)) ||
                   x.name.localeCompare(y.name) ||
                   String(x.uuid || x.id).localeCompare(String(y.uuid || y.id));
        });
        return {
            version: 2, stage: "evaluate", role: role, roleLabel: roleDef.label,
            roleCategories: roleDef.categories.slice(),
            subject: { id: subject.id || null, uuid: subject.uuid || null, name: subject.name || null },
            explicitTopicIds: authorizedExplicitTop, duplicatesDropped: duplicatesDropped,
            recommendations: results,
            note: "Transient recommendations only; manual selection always possible; no automatic additions or inferred consent. Six role adapters over four approved objectives; Complete/Build not ready."
        };
    }

    // --- Panel (mounts in Scene Scout view when present; falls back to
    // Scribe dialog for legacy/unit-test harnesses without #sceneScoutDialog) ---
    function mountPanel() {
        var view = document.getElementById("sceneScoutDialog") || document.getElementById("scribeChoiceDialog");
        var host = (view && view.querySelector && view.querySelector(".dialog-body")) || view;
        if (!host || document.getElementById("castBuilderEvaluatePanel")) return;
        var panel = document.createElement("section");
        panel.id = "castBuilderEvaluatePanel";
        panel.innerHTML = "<h3>Evaluate — Pair &amp; Role Fit</h3>" +
            "<p>Transient pair/reference recommendations for six roles over the approved objectives. Manual selection always possible; nothing is added automatically. Complete/Build are not ready.</p>" +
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
            setInterval(function () { refresh(); }, 1000);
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

    window.__sxCastBuilder = { evaluate: evaluate, ROLES: ROLES, version: 2, mountPanel: mountPanel };
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountPanel);
        else mountPanel();
    }
})();
