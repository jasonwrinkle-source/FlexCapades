/* ================================================================
   10g-cast-builder-evaluate.js — Stager, Evaluate stage
   (2026-12-05, owner-authorized initial technical stage).

   Transient eligible pair/reference recommendations only. This is
   NOT Complete or Build: no search over groups, no automatic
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
     combined Group Score is invented; unsupported metrics are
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
                unavailableMetrics: ["group metrics", "weighted group score", "canonical pair scores (no scoped aggregate)"],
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
    function mountGroupBuilder(host) {
        if (!host || document.getElementById("groupBuilderPanel")) return;
        var panel = document.createElement("section");
        panel.id = "groupBuilderPanel";
        panel.innerHTML =
            '<div class="stager-top"><div class="stager-top-controls">' +
            '<p data-group-recording-as></p>' +
            /* Start/Join live only here (Jason, 2026-12-19):
               Session is the live room only and points
               back here when no room exists. Room options sit
               with Start, where they are chosen. */
            '<div class="safety-row"><button type="button" class="action-btn primary" data-group-create-room data-ui-tooltip="Create the room, show its QR. Plan loads automatically.">Start room</button> ' +
            '<button type="button" class="action-btn" data-group-copy-prompt data-ui-tooltip="Start room, copy prompt, paste into your LLM.">Copy prompt for AI</button> ' +
            '<button type="button" class="action-btn primary" data-group-join-qr-scan data-ui-tooltip="Scan the host QR, then choose your profile.">Join a room</button></div>' +
            /* Reply-mode chip (Jason, 2026-12-20): person-level
               how-to-respond brief for the copied prompt, distinct
               from session framing chips. Group surface: Confidant
               disabled (never rides a room). */
            '<div data-responsa-mode-chip="stager"></div>' +
            '<details class="sentinel-disclosure" data-room-create-box><summary>Room options</summary>' +
            '<div data-group-room-options></div>' +
            '<p class="safety-hint" data-room-agenda-summary></p>' +
            '<label class="safety-pre-item" title="Off: open rooms admit to capacity; roster guests still need host approval either way."><input type="checkbox" data-room-approval> <span>Host approves each joiner first</span></label>' +
            '<label class="safety-pre-item" title="Off: opt-in sharing with host &amp; facilitator only. Ratings are private by default either way — joining never shares them."><input type="checkbox" data-room-everyone> <span>Allow opt-in sharing with whole group</span></label>' +
            '</details>' +
            '<p data-group-room-shell></p>' +
            '<p data-group-room-cap class="safety-hint"></p></div>' +
            '<div data-group-room-qr></div></div>' +
            '<h4 data-ui-tooltip="Host first, checked Co-hosts next. Radio selects Host; check Co-hosts.">Profiles on this device</h4>' +
            '<ul data-group-profiles style="list-style:none;padding-left:0"></ul>' +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn" data-group-add-profile aria-haspopup="true" aria-expanded="false" aria-label="Add a profile">+</button>' +
            '<span data-group-add-menu hidden>' +
            '<button type="button" class="action-btn" data-group-action="newBlankProfile">New profile</button> ' +
            '<button type="button" class="action-btn" data-group-action="importProfileChoice">Scan or Import</button> ' +
            '<button type="button" class="action-btn" data-group-action="loadSavedProfileChoice">Load saved profile\u2026</button> ' +
            '<button type="button" class="action-btn" data-group-action="loadSampleProfileChoice">Samples\u2026</button>' +
            "</span></div>" +
            '<div data-group-breakout-builder></div>' +
            '<details class="sentinel-disclosure"><summary>Your hosting statistics</summary>' +
            '<p class="safety-hint" data-host-stats>No rooms hosted on this device yet.</p></details>' +
            '<p data-group-contributed></p>' +
            '<p data-group-status role="status"></p>';
        host.insertBefore(panel, host.firstChild);
        if (window.SX && typeof window.SX.SX_RESPONSA_RENDER_MODE_CHIP === "function") {
            window.SX.SX_RESPONSA_RENDER_MODE_CHIP(
                panel.querySelector('[data-responsa-mode-chip="stager"]'),
                "stager", { group: true, shared: true });
        }
        try { if (window.SX.sxStats) window.SX.sxStats.renderHostSummary(); } catch (e) { window.SX.sxErrLog("host-stats", e); }
        /* First-open tap queue (YoBiche 2026-12-20): a room tap
           before the Sentinel pack lands is kept, the pack loads,
           and the tap completes — never "try again in a moment".
           One queued tap per button; failure names the retry. */
        function queueRoomTap(btn) {
            if (!btn || btn.dataset.roomTapQueued) return;
            btn.dataset.roomTapQueued = "1";
            btn.disabled = true;
            status("Loading room tools…");
            var load = window.SX && window.SX.sxLoadSentinel
                ? window.SX.sxLoadSentinel() : Promise.reject(new Error("room loader unavailable"));
            load.then(function () {
                delete btn.dataset.roomTapQueued;
                btn.disabled = false;
                if (window.SX && window.SX.sxSentinelRoom) btn.click();
                else status("Room tools could not be loaded — check your connection, then tap again to retry.", true);
            }).catch(function () {
                delete btn.dataset.roomTapQueued;
                btn.disabled = false;
                status("Room tools could not be loaded — check your connection, then tap again to retry.", true);
            });
        }
        function status(msg) {
            var el = panel.querySelector("[data-group-status]");
            if (el) el.textContent = msg;
        }
        function entries() { return preregStore().loadPreregistered(); }
        function save(list) {
            preregStore().savePreregistered(list); render(); renderPlanningSummaries();
            var api = window.SX && window.SX.sxSentinelRoom;
            if (api && api.refreshExpectedGroupToRoom) {
                api.refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:342", e); });
            }
        }
        function roomShell() {
            var api = window.SX && window.SX.sxSentinelRoom;
            var sess = api && api._ui && api._ui.session;
            return sess && sess.role === "host" ? sess : null;
        }
        var qrForCode = null;
        function renderRoomQr(shell) {
            var slot = panel.querySelector("[data-group-room-qr]");
            if (!slot) return;
            if (!shell) { slot.innerHTML = ""; qrForCode = null; return; }
            if (qrForCode === shell.code && slot.querySelector("img")) return;
            qrForCode = shell.code;
            slot.innerHTML = '<p class="stager-qr-label"><strong>Scan to join · ' + escHtml(shell.code) + '</strong></p>' +
                '<div data-group-qr-img aria-label="QR code to join this room"></div>' +
                '<p data-group-join-link style="word-break:break-all"></p>';
            var api = window.SX && window.SX.sxSentinelRoom;
            if (!api || !api.hostJoinLink) return;
            api.hostJoinLink().then(function (link) {
                if (!link || qrForCode !== shell.code) return;
                var linkEl = slot.querySelector("[data-group-join-link]");
                if (linkEl) { linkEl.textContent = link; linkEl.title = "Join link: " + link; }
                var imgSlot = slot.querySelector("[data-group-qr-img]");
                if (imgSlot && window.QRCode && typeof window.QRCode.toDataURL === "function") {
                    window.QRCode.toDataURL(link, { width: 200, margin: 2 }).then(function (url) {
                        if (qrForCode === shell.code)
                            imgSlot.innerHTML = '<img alt="QR code to join this room" width="200" height="200" src="' + url + '">';
                    }).catch(function () { /* link + code still work */ });
                }
            }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:373", e); });
        }
        /* Breakout group builder (Jason, 2026-12-19): assign
           staged profiles into small groups by drag or tap
           (tap a name, tap a group), or balanced auto-split.
           The plan persists on this device and breakout start
           honors it; unassigned people fill the smallest group. */
        var breakoutSelectedKey = null;
        var breakoutDragKey = null;
        var breakoutBuilderSig = "";
        function breakoutApi() {
            return window.SX && window.SX.sxSentinelRoom || null;
        }
        function breakoutPlan() {
            var api = breakoutApi();
            if (api && api.loadStagedGroupPlan) return api.loadStagedGroupPlan();
            try {
                var raw = JSON.parse(SexcapadesRuntime.Storage.local.get("sxBreakoutGroupPlan.v1") || "null");
                return { size: (raw && raw.size) || 5, groups: (raw && raw.groups) || [] };
            } catch (e) { return { size: 5, groups: [] }; }
        }
        function saveBreakoutPlan(plan) {
            var api = breakoutApi();
            if (api && api.saveStagedGroupPlan) return api.saveStagedGroupPlan(plan);
            try { SexcapadesRuntime.Storage.local.set("sxBreakoutGroupPlan.v1", JSON.stringify(plan)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:397", e); }
            return plan;
        }
        function renderBreakoutBuilder(displayProfiles) {
            var slot = panel.querySelector("[data-group-breakout-builder]");
            if (!slot) return;
            var plan = breakoutPlan();
            var keyOf = function (pr) { return pr.uuid || pr.id; };
            var sig = JSON.stringify([displayProfiles.map(function (pr) {
                return [keyOf(pr), pr.name];
            }), plan, breakoutSelectedKey]);
            if (sig === breakoutBuilderSig && slot.firstElementChild) return;
            breakoutBuilderSig = sig;
            if (displayProfiles.length < 2) {
                slot.innerHTML = '<h4 data-ui-tooltip="Drag or tap names into small groups; auto-split balances sizes.">Breakout groups</h4>' +
                    '<p class="safety-hint">Needs two+ profiles.</p>';
                return;
            }
            var size = plan.size || 5;
            var groupCount = Math.max(plan.groups.length,
                Math.ceil(displayProfiles.length / size), 1);
            var assigned = {};
            plan.groups.forEach(function (g, gi) {
                g.forEach(function (k) { assigned[k] = gi; });
            });
            var chip = function (pr) {
                var k = keyOf(pr);
                var sel = breakoutSelectedKey === k;
                return '<button type="button" class="action-btn' + (sel ? " primary" : "") +
                    '" draggable="true" data-breakout-chip="' + escHtml(k) +
                    '" aria-pressed="' + sel + '" title="Drag into a group, or tap to select then tap a group">' +
                    escHtml(pr.name) + "</button>";
            };
            var box = function (index, label, members) {
                return '<div data-breakout-group="' + index + '" ' +
                    'style="border:1px dashed #475569;border-radius:8px;padding:4px 6px;margin:3px 0" ' +
                    'title="Tap here to put the selected profile in ' + escHtml(label) + '">' +
                    "<strong>" + escHtml(label) + "</strong> (" + members.length + ") " +
                    (members.length ? members.map(chip).join(" ")
                        : '<span class="safety-hint">empty — drag or tap a name here</span>') +
                    "</div>";
            };
            var byKey = {};
            displayProfiles.forEach(function (pr) { byKey[keyOf(pr)] = pr; });
            var html = '<h4 data-ui-tooltip="Drag or tap names into small groups; auto-split balances sizes.">Breakout groups</h4>' +
                '<div class="safety-row"><label title="Target small-group size for balanced auto-split">Size ' +
                '<input type="number" min="2" max="20" step="1" value="' + size +
                '" data-breakout-size style="width:4em"></label> ' +
                '<label title="Grouping strategy. Views use group-shared ratings only. Age and material/mental level use only what each person stated themselves in their profile (write e.g. \'material level: 3\' in About) — never inferred; unstated groups last, unguessed.">Strategy ' +
                '<select data-breakout-strategy>' +
                [["balanced","Balanced"],["similar","Similar views"],
                 ["complementary","Complementary views"],["different","Different views"],
                 ["age","Age (self-stated)"],["material","Material level (self-provided)"],
                 ["mental","Mental level (self-provided)"]].map(function (o) {
                    return '<option value="' + o[0] + '"' +
                        ((plan.strategy || "balanced") === o[0] ? " selected" : "") +
                        ">" + o[1] + "</option>";
                }).join("") + "</select></label> " +
                '<button type="button" class="action-btn primary" data-breakout-autosplit title="Split everyone by the chosen strategy — sizes differ by at most one">Auto-split</button> ' +
                '<button type="button" class="action-btn" data-breakout-add-group>Add group</button> ' +
                '<button type="button" class="action-btn" data-breakout-clear>Clear</button></div>';
            var pool = displayProfiles.filter(function (pr) {
                return !(keyOf(pr) in assigned);
            });
            html += box(-1, "Unassigned", pool);
            for (var gi = 0; gi < groupCount; gi++) {
                var members = (plan.groups[gi] || [])
                    .map(function (k) { return byKey[k]; }).filter(Boolean);
                html += box(gi, "Group " + (gi + 1), members);
            }
            slot.innerHTML = html;
        }
        function assignBreakoutKey(key, groupIndex) {
            var api = breakoutApi();
            var plan = breakoutPlan();
            if (api && api.assignStagedGroup) {
                plan = api.assignStagedGroup(plan, key, groupIndex < 0 ? null : groupIndex);
            } else {
                plan.groups = plan.groups.map(function (g) {
                    return g.filter(function (k) { return k !== key; });
                });
                if (groupIndex >= 0) {
                    while (plan.groups.length <= groupIndex) plan.groups.push([]);
                    plan.groups[groupIndex].push(key);
                }
            }
            saveBreakoutPlan(plan);
            breakoutSelectedKey = null;
            breakoutBuilderSig = "";
            render();
        }
        function render() {
            var shell = roomShell();
            renderRoomQr(shell);
            /* No Plan/Open-room buttons here: the numbered view
               selector carries Setter, Scribe, and Session;
               duplicating them in this line is clutter. */
            var sessApi = window.SX && window.SX.sxSentinelRoom;
            var sessState = sessApi && sessApi.roomSessionState ? sessApi.roomSessionState() : null;
            panel.querySelector("[data-group-room-shell]").innerHTML = shell
                ? "Room: <strong>" + escHtml(shell.code) + "</strong>" +
                  (shell.agenda ? " · agenda loaded" : " · lobby (plan loads automatically on entry/start)") +
                  " — guests may already be waiting in its lobby. " +
                  '<button type="button" class="action-btn" data-group-leave-room data-ui-tooltip="Leave only; the room persists.">Leave room</button>'
                : sessState
                ? "Joined room: <strong>" + escHtml(sessState.code) + "</strong> as guest. " +
                  '<button type="button" class="action-btn" data-group-leave-room data-ui-tooltip="Leave only; the room persists.">Leave room</button>'
                : "No room yet — Start room above, or Join a room someone else started. Then arrange the profiles below.";
            var startBtn = panel.querySelector("[data-group-create-room]");
            if (startBtn) {
                startBtn.disabled = !!(shell || sessState);
                startBtn.textContent = shell ? "Room open: " + shell.code
                    : sessState ? "Joined room: " + sessState.code : "Start room";
            }
            var optionsSlot = panel.querySelector("[data-group-room-options]");
            if (optionsSlot && !optionsSlot.firstElementChild) {
                var roomOptionsApi = window.SX && window.SX.sxSentinelRoom;
                if (roomOptionsApi && roomOptionsApi.facilitatorModeHtml) {
                    optionsSlot.innerHTML = roomOptionsApi.facilitatorModeHtml();
                }
            }
            var b = window.__sxCastBuilderHost || null;
            var profiles = b && b.profiles ? b.profiles() : [];
            var store = window.FlexcapadesStore;
            var activeId = store && store.getActiveProfileId ? store.getActiveProfileId() : null;
            var active = profiles.filter(function (p) { return p.id === activeId; })[0];
            panel.querySelector("[data-group-recording-as]").innerHTML = active
                ? "Recording as: <strong" + (active.uuid ? ' title="Profile ' + escHtml(active.uuid) + '"' : "") + ">" + escHtml(active.name) + "</strong>"
                : "Not recording — no own profile is active. Create or load one below.";
            /* Tab order is the group order (Jason, 2026-12-18):
               profiles show in hypermap tab order, each listed
               profile has a hypermap tab, names drag to reorder,
               and the top profile is the host. Order changes by
               DRAG only: this render runs on a one-second timer,
               so it must never move the active profile to the top
               itself — doing that made clicking (or multi-selecting
               then clicking) the second profile zip it into first
               place, and snapped back any drag that took Host away
               from the active profile. A drag that changes the top
               activates the new Host in sxMoveProfileTab, so Host
               and Recording-as agree after a reorder; merely
               viewing another profile leaves the order untouched. */
            var orderedIds = typeof window.sxProfileDisplayOrderIds === "function"
                ? window.sxProfileDisplayOrderIds(profiles.map(function (p) { return p.id; }))
                : profiles.map(function (p) { return p.id; });
            var byId = {};
            profiles.forEach(function (p) { byId[p.id] = p; });
            var orderedProfiles = orderedIds.map(function (id) { return byId[id]; }).filter(Boolean);
            var hostId = orderedProfiles.length ? orderedProfiles[0].id : null;
            /* Contributed topics ride listed profiles directly
               (expected-group panel removed 2026-12-18): per-profile
               sharing scope persists as localOnly entries — never
               sent to guests as expected seats. */
            var prior = entries();
            var priorByLocal = {};
            prior.forEach(function (e) { if (e.profileLocalId) priorByLocal[e.profileLocalId] = e; });
            var capRemoved = shell && preregStore().roomCapRemovedKeys
                ? preregStore().roomCapRemovedKeys(shell.code) : [];
            var list = orderedProfiles.filter(function (p) {
                if (p.id === hostId || p.sourceClass === "derived-group")
                    return false;
                /* A person the host removed to free a cap slot is
                   not re-staged by this render. */
                return capRemoved.indexOf("uuid:" + p.uuid) < 0 &&
                    capRemoved.indexOf("local:" + p.id) < 0;
            }).map(function (p) {
                var old = priorByLocal[p.id] || {};
                return { entryId: old.entryId || ("listed-" + (p.uuid || p.id)),
                    name: p.name, profileUuid: p.uuid || null,
                    profileLocalId: p.id, source: "existing",
                    sharingScope: old.sharingScope === "group" ? "group" : "private",
                    roomCode: shell ? shell.code : (old.roomCode || null),
                    localOnly: true, sourceClass: p.sourceClass || null,
                    rosterKey: p.rosterKey || old.rosterKey || null };
            });
            var keptExpected = prior.filter(function (e) {
                return !e.localOnly && e.source === "placeholder" &&
                    capRemoved.indexOf("entry:" + e.entryId) < 0 &&
                    capRemoved.indexOf("uuid:" + e.profileUuid) < 0;
            });
            var merged = keptExpected.concat(list);
            if (JSON.stringify(merged) !== JSON.stringify(prior)) {
                preregStore().savePreregistered(merged);
                /* Staging/importing after joins counts at once:
                   refresh the live room cap (nobody is kicked if
                   this puts the room over; new joiners wait). */
                var capApi = window.SX && window.SX.sxSentinelRoom;
                if (shell && capApi && capApi.refreshExpectedGroupToRoom) {
                    capApi.refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:585", e); });
                }
            }
            var capSlot = panel.querySelector("[data-group-room-cap]");
            if (capSlot) {
                var capRoomApi = window.SX && window.SX.sxSentinelRoom;
                var capState = shell && capRoomApi && capRoomApi.roomCapState
                    ? capRoomApi.roomCapState(shell) : null;
                capSlot.title = "Archetype/sample source profiles and a console-only host consume no slot. Over cap, the next distinct person waits at the door until the host frees a slot or uses a larger roster window (up to 25).";
                capSlot.textContent = capState
                    ? capRoomApi.roomCapSummaryText(capState) +
                      (capState.roster ? " Guests: "+capState.guestCount+" / "+capState.guestLimit+"." : "")
                    : "Cap: 5 distinct people free; next waits at the door.";
            }
            var scopeByLocal = {};
            list.forEach(function (e) { scopeByLocal[e.profileLocalId] = e.sharingScope; });
            var roomApi = window.SX && window.SX.sxSentinelRoom;
            var preselected = roomApi && roomApi.cohostPreselectIds
                ? roomApi.cohostPreselectIds() : [];
            function isPreselected(p) {
                return preselected.indexOf(p.uuid || p.id) >= 0 ||
                    preselected.indexOf(p.id) >= 0;
            }
            var displayProfiles = orderedProfiles.slice().sort(function (a, b) {
                var ra = a.id === hostId ? 0 : (isPreselected(a) ? 1 : 2);
                var rb = b.id === hostId ? 0 : (isPreselected(b) ? 1 : 2);
                return ra - rb || orderedProfiles.indexOf(a) - orderedProfiles.indexOf(b);
            });
            panel.querySelector("[data-group-profiles]").innerHTML = displayProfiles.length
                ? displayProfiles.map(function (p) {
                    var isHost = p.id === hostId;
                    var checked = !isHost && isPreselected(p);
                    return '<li data-group-profile-id="' + escHtml(p.id) + '" draggable="true" ' +
                        'title="Select Host with the radio, check Co-hosts, or drag to reorder. Double-click to edit">' +
                        '<button type="button" class="action-btn" data-group-close-profile="' + escHtml(p.id) +
                        '" aria-label="Close out ' + escHtml(p.name) + '" title="Close out this profile">\u00d7</button> ' +
                        '<label title="Explicitly select Host · Recording as; selecting moves this profile to the top"><input type="radio" name="sx-group-host" data-group-host-profile="' +
                        escHtml(p.id) + '"' + (isHost ? " checked" : "") + '> Host</label> ' +
                        (isHost ? "" :
                            '<label title="Checked co-host: assigned live when this person joins/admitted; can advance, admit, set facilitator mode, private-word, inherit first; never receives host-only sharing"><input type="checkbox" data-group-cohost-profile="' +
                            escHtml(p.id) + '" data-group-cohost-key="' + escHtml(p.uuid || p.id) + '"' +
                            (checked ? " checked" : "") + '> Co-host</label> ') +
                        '<strong data-group-profile-name' + (p.uuid ? ' title="Profile ' + escHtml(p.uuid) + '"' : "") + '>' + escHtml(p.name) + "</strong> (" + escHtml(p.sourceClass || "profile") + ")" +
                        (isHost ? " · <strong>Host · Recording as</strong>" :
                            (checked ? " · <strong>Co-host ✓</strong>" : "") +
                            ' <label>Topic sharing <select data-group-scope-profile="' + escHtml(p.id) + '">' +
                            '<option value="private"' + (scopeByLocal[p.id] !== "group" ? " selected" : "") + ">private</option>" +
                            '<option value="group"' + (scopeByLocal[p.id] === "group" ? " selected" : "") + ">group-shared opt-in</option>" +
                            "</select></label>") +
                        "</li>";
                }).join("")
                : "<li>No profiles opened yet.</li>";
            renderBreakoutBuilder(displayProfiles);
            var api = preregStore();
            var contributed = api.preregisteredContributedTopics && b
                ? api.preregisteredContributedTopics(list, {
                    veilAllowedTopicIds: function (id) { return b.veilAllowedTopicIds(id); },
                    ratedTopicIds: function (id) { return b.targetRatedTopicIds("opened:" + id); },
                    topicLabel: function (tid) { return tid; }
                }) : [];
            panel.querySelector("[data-group-contributed]").textContent = contributed.length
                ? "Contributed topics: " +
                  contributed.map(function (c) { return c.topicId + " (" + c.from.join(", ") + ")"; }).join("; ")
                : "No contributed topics — group-shared opt-in adds Veil-allowed rated topics.";
        }
        panel.addEventListener("change", function (ev) {
            var t = ev.target;
            if (t && t.matches && t.matches("[data-breakout-strategy]")) {
                var stratPlan = breakoutPlan();
                stratPlan.strategy = t.value;
                saveBreakoutPlan(stratPlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
            if (t && t.matches && t.matches("[data-breakout-size]")) {
                var sizePlan = breakoutPlan();
                sizePlan.size = Math.max(2, Math.min(20, Number(t.value) || 5));
                saveBreakoutPlan(sizePlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
        });
        panel.addEventListener("click", function (ev) {
            var t = ev.target;
            if (!t || !t.getAttribute) return;
            var chipEl = t.closest ? t.closest("[data-breakout-chip]") : null;
            if (chipEl) {
                var ck = chipEl.getAttribute("data-breakout-chip");
                breakoutSelectedKey = breakoutSelectedKey === ck ? null : ck;
                breakoutBuilderSig = "";
                render();
                if (breakoutSelectedKey) status("Selected — now tap a group to put them there, or Unassigned to take them out.");
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-autosplit")) {
                var bApi = breakoutApi();
                var bHost = window.__sxCastBuilderHost || null;
                var profs = bHost && bHost.profiles ? bHost.profiles() : [];
                var sizeEl = panel.querySelector("[data-breakout-size]");
                var splitSize = Math.max(2, Math.min(20, Number(sizeEl && sizeEl.value) || 5));
                var strategyEl = panel.querySelector("[data-breakout-strategy]");
                var strategy = strategyEl ? strategyEl.value : "balanced";
                var listed = profs.filter(function (pr) {
                    return pr.sourceClass !== "derived-group";
                });
                var scopeByLocal = {};
                entries().forEach(function (e) {
                    if (e.profileLocalId) scopeByLocal[e.profileLocalId] = e.sharingScope;
                });
                var sess = bApi && bApi._ui && bApi._ui.session;
                var memberByUuid = {};
                if (sess && sess.members) Object.keys(sess.members).forEach(function (id) {
                    var m = sess.members[id];
                    if (m && m.profileUuid) memberByUuid[m.profileUuid] = m;
                });
                var leafMean = function (ratings) {
                    var vals = [];
                    var walk = function (v) {
                        if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
                        else if (v && typeof v === "object")
                            Object.keys(v).forEach(function (k) { walk(v[k]); });
                    };
                    walk(ratings || {});
                    return vals.length
                        ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length
                        : null;
                };
                var splitEntries = listed.map(function (pr) {
                    var member = pr.uuid ? memberByUuid[pr.uuid] : null;
                    var details = member && member.details || null;
                    var ageText = details && details.ageLocation
                        ? String(details.ageLocation.age || details.ageLocation) : "";
                    var ageMatch = ageText.match(/\b(\d{1,3})\b/);
                    var ratings = null;
                    try {
                        var st = window.SX && window.SX.State;
                        if (st && st.getRatings) ratings = st.getRatings(pr.id);
                    } catch (e) { ratings = null; }
                    return { key: pr.uuid || pr.id,
                        // Views: group-shared opt-in only, as in-room.
                        score: scopeByLocal[pr.id] === "group" ? leafMean(ratings) : null,
                        age: ageMatch ? Number(ageMatch[1]) : null,
                        material: bApi && bApi.selfProvidedLevel
                            ? bApi.selfProvidedLevel(details, "material") : null,
                        mental: bApi && bApi.selfProvidedLevel
                            ? bApi.selfProvidedLevel(details, "mental") : null };
                });
                var split = bApi && bApi.strategySplitEntries
                    ? bApi.strategySplitEntries(splitEntries, splitSize, strategy)
                    : { size: splitSize, strategy: strategy,
                        groups: [splitEntries.map(function (e) { return e.key; })] };
                saveBreakoutPlan(split);
                breakoutSelectedKey = null;
                breakoutBuilderSig = "";
                render();
                status("Auto-split (" + strategy + "): " + split.groups.length +
                    " group" + (split.groups.length === 1 ? "" : "s") +
                    " of " + split.groups.map(function (g) { return g.length; }).join("/") +
                    ". Drag or tap names to adjust.");
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-add-group")) {
                var addPlan = breakoutPlan();
                addPlan.groups.push([]);
                saveBreakoutPlan(addPlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-clear")) {
                var clearPlan = breakoutPlan();
                saveBreakoutPlan({ size: clearPlan.size, groups: [] });
                breakoutSelectedKey = null;
                breakoutBuilderSig = "";
                render();
                status("Breakout groups cleared — everyone is unassigned.");
                return;
            }
            var groupEl = t.closest ? t.closest("[data-breakout-group]") : null;
            if (groupEl && breakoutSelectedKey) {
                assignBreakoutKey(breakoutSelectedKey,
                    Number(groupEl.getAttribute("data-breakout-group")));
                status("Assigned. Breakout start keeps staged groups; unassigned fill the smallest.");
                return;
            }
            /* Carry into prompt (Phase 1, 2026-12-21): the
               buttons render here in Stager (facilitatorModeHtml
               room-options slot), so the click branch lives here
               too — it previously sat only in the Session card
               handler, where the buttons never render, and the
               Stager buttons were dead. */
            if (t.matches && t.matches("[data-room-carry]")) {
                var carryApi = window.SX && window.SX.sxSentinelRoom;
                if (carryApi && carryApi.setCarry) {
                    carryApi.setCarry(t.getAttribute("data-room-carry"));
                }
                return;
            }
            if (t.matches && t.matches("[data-room-facilitator-mode]")) {
                var facilitatorApi = window.SX && window.SX.sxSentinelRoom;
                if (facilitatorApi && facilitatorApi.setFacilitatorMode) {
                    facilitatorApi.setFacilitatorMode(t.getAttribute("data-room-facilitator-mode"));
                }
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-create-room")) {
                var roomApi = window.SX && window.SX.sxSentinelRoom;
                if (!roomApi || !roomApi.createRoomShell) { queueRoomTap(t); return; }
                t.disabled = true; status("Starting room…");
                roomApi.createRoomShell().then(function (sess) {
                    render();
                    status("Room " + (sess && sess.code ? sess.code : "") + " open — opening Session with the join QR shown.");
                    var nav = document.querySelector('[data-view-target="safety"]');
                    if (nav) nav.click();
                }).catch(function (e) {
                    t.disabled = false;
                    status((e && e.error) || "Could not start the room.", true);
                });
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-copy-prompt")) {
                var copyApi = window.SX && window.SX.sxSentinelRoom;
                if (!copyApi || !copyApi.copyPromptForAi) { queueRoomTap(t); return; }
                copyApi.copyPromptForAi(t).then(function (res) {
                    status(res && res.ok ? "Prompt copied — paste it into your chat AI."
                        : ((res && res.error) || "Could not copy the prompt."));
                });
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-leave-room")) {
                var leaveApi = window.SX && window.SX.sxSentinelRoom;
                if (!leaveApi || !leaveApi.leaveRoom) { queueRoomTap(t); return; }
                t.disabled = true;
                Promise.resolve(leaveApi.leaveRoom()).then(function () {
                    render();
                    status("You left the room — it persists for return by code or QR. Start room or Join a room above for a different one.");
                });
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-join-qr-scan")) {
                var joinApi = window.SX && window.SX.sxSentinelRoom;
                if (!joinApi || !joinApi.openJoinScanner) { queueRoomTap(t); return; }
                /* Join while already in a room (Jason, 2026-12-19):
                   leave the current room on this device first (same
                   leave semantics as Leave room — the room persists
                   server-side, host console included, nothing is
                   deleted), then open the join flow. If the leave
                   does not clear the session, say so plainly and do
                   not half-join. */
                var inRoom = joinApi.roomSessionState
                    ? joinApi.roomSessionState() : null;
                if (!inRoom) { joinApi.openJoinScanner(); return; }
                if (!joinApi.leaveRoom) { queueRoomTap(t); return; }
                t.disabled = true;
                status("Leaving room " + inRoom.code + " on this device first — it persists for return by code or QR.");
                Promise.resolve(joinApi.leaveRoom()).then(function () {
                    t.disabled = false;
                    var still = joinApi.roomSessionState
                        ? joinApi.roomSessionState() : null;
                    if (still) {
                        status("Could not leave room " + still.code + " on this device, so joining did not start. Use Leave room, then Join a room again.");
                        render();
                        return;
                    }
                    render();
                    joinApi.openJoinScanner();
                }).catch(function () {
                    t.disabled = false;
                    status("Could not leave the current room on this device, so joining did not start. Use Leave room, then Join a room again.");
                    render();
                });
                return;
            }
            var nameEl = t.closest ? t.closest("[data-group-profile-name]") : null;
            if (nameEl) {
                /* Clicking a name activates that profile (Ctrl/Cmd
                   toggles group multi-select), as the removed
                   Stager chips did; Host/Co-host stay on the
                   radio/checkbox beside it. */
                var liEl = nameEl.closest("[data-group-profile-id]");
                var pid2 = liEl && liEl.getAttribute("data-group-profile-id");
                var tab2 = pid2 && document.querySelector(
                    '#profileTabs button[data-view="' + pid2 + '"]');
                if ((ev.ctrlKey || ev.metaKey) && tab2) {
                    tab2.dispatchEvent(new MouseEvent("click",
                        { bubbles: true, ctrlKey: true, metaKey: !!ev.metaKey }));
                } else if (tab2) tab2.click();
                else if (pid2 && window.FlexcapadesStore)
                    window.FlexcapadesStore.setActiveProfileId(pid2);
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-add-profile")) {
                var menu = panel.querySelector("[data-group-add-menu]");
                if (menu) {
                    menu.hidden = !menu.hidden;
                    t.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
                }
                return;
            }
            var closeProfile = t.getAttribute("data-group-close-profile");
            if (closeProfile) {
                var closeBtn = document.querySelector(
                    '#profileTabs [data-close-profile="' + closeProfile + '"]');
                if (closeBtn) { closeBtn.click(); status("Profile closed out."); }
                else status("That profile has no open tab to close.");
                SexcapadesRuntime.TimerManager.setTimeout(render, 300);
                return;
            }
            var action = t.getAttribute("data-group-action");
            if (action) {
                var target = document.getElementById(action);
                if (target) { target.click(); status("Opened " + t.textContent + " — the profile lands back here in Stager."); }
                else status(t.textContent + " is unavailable in this view; the + button under Profiles on this device adds profiles here.");
                return;
            }
        });
        var dragProfileId = null;
        panel.addEventListener("dragstart", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li || (ev.target.closest && ev.target.closest("button,select,input"))) return;
            dragProfileId = li.getAttribute("data-group-profile-id");
            if (ev.dataTransfer) {
                ev.dataTransfer.setData("text/plain", dragProfileId);
                ev.dataTransfer.effectAllowed = "move";
            }
        });
        panel.addEventListener("dragover", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (li && dragProfileId) ev.preventDefault();
        });
        panel.addEventListener("drop", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li) return;
            ev.preventDefault();
            var id = dragProfileId ||
                (ev.dataTransfer && ev.dataTransfer.getData("text/plain"));
            var targetId = li.getAttribute("data-group-profile-id");
            dragProfileId = null;
            if (!id || id === targetId || typeof window.sxMoveProfileTab !== "function") return;
            var beforeTop = panel.querySelector("[data-group-profile-id]");
            var beforeHostId = beforeTop && beforeTop.getAttribute("data-group-profile-id");
            window.sxMoveProfileTab(id, targetId);
            var optionsSlot = panel.querySelector("[data-group-room-options]");
            if (optionsSlot && !optionsSlot.firstElementChild) {
                var roomOptionsApi = window.SX && window.SX.sxSentinelRoom;
                if (roomOptionsApi && roomOptionsApi.facilitatorModeHtml) {
                    optionsSlot.innerHTML = roomOptionsApi.facilitatorModeHtml();
                }
            }
            var b = window.__sxCastBuilderHost || null;
            var profs = b && b.profiles ? b.profiles() : [];
            var order = typeof window.sxProfileDisplayOrderIds === "function"
                ? window.sxProfileDisplayOrderIds(profs.map(function (x) { return x.id; })) : [];
            var newHost = profs.filter(function (x) { return x.id === order[0]; })[0];
            if (newHost && newHost.id !== beforeHostId) {
                var tab = document.querySelector('#profileTabs button[data-view="' + newHost.id + '"]');
                if (tab) tab.click();
                else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(newHost.id);
                status("Host changed: " + newHost.name + " is now top — Host \u00b7 Recording as " +
                    newHost.name + (roomShell()
                        ? ". The open room announces the host-profile change; ratings already made stay on the profile that made them."
                        : "."));
            } else {
                status("Profile order updated — hypermap tabs follow the same order.");
            }
            render();
        });
        panel.addEventListener("dragend", function () { dragProfileId = null; });
        panel.addEventListener("dragstart", function (ev) {
            var chipEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-chip]") : null;
            if (!chipEl) return;
            breakoutDragKey = chipEl.getAttribute("data-breakout-chip");
            if (ev.dataTransfer) {
                ev.dataTransfer.setData("text/plain", breakoutDragKey);
                ev.dataTransfer.effectAllowed = "move";
            }
        });
        panel.addEventListener("dragover", function (ev) {
            var groupEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-group]") : null;
            if (groupEl && breakoutDragKey) ev.preventDefault();
        });
        panel.addEventListener("drop", function (ev) {
            var groupEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-group]") : null;
            if (!groupEl || !breakoutDragKey) return;
            ev.preventDefault();
            ev.stopPropagation();
            var key = breakoutDragKey;
            breakoutDragKey = null;
            assignBreakoutKey(key, Number(groupEl.getAttribute("data-breakout-group")));
            status("Assigned. Breakout start keeps staged groups; unassigned fill the smallest.");
        });
        panel.addEventListener("dblclick", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li) return;
            var pid = li.getAttribute("data-group-profile-id");
            var tab = document.querySelector('#profileTabs button[data-view="' + pid + '"]');
            if (tab) tab.click();
            else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(pid);
            var edit = document.getElementById("editCenterProfile");
            if (edit) { edit.click(); status("Editing profile — it is now active. Select its Host radio to make it Host · Recording as."); }
            else status("Profile editor is unavailable in this view.");
            render();
        });
        panel.addEventListener("change", function (ev) {
            var t = ev.target;
            if (!t || !t.getAttribute) return;
            var hostProfileId = t.getAttribute("data-group-host-profile");
            if (hostProfileId && t.checked) {
                var b2 = window.__sxCastBuilderHost || null;
                var profs2 = b2 && b2.profiles ? b2.profiles() : [];
                var order2 = typeof window.sxProfileDisplayOrderIds === "function"
                    ? window.sxProfileDisplayOrderIds(profs2.map(function (x) { return x.id; })) : [];
                var chosen = profs2.filter(function (x) { return x.id === hostProfileId; })[0];
                if (chosen && order2[0] !== hostProfileId &&
                    typeof window.sxMoveProfileTab === "function") {
                    window.sxMoveProfileTab(hostProfileId, order2[0]);
                }
                var tab2 = document.querySelector('#profileTabs button[data-view="' + hostProfileId + '"]');
                if (tab2) tab2.click();
                else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(hostProfileId);
                status("Host selected: " + (chosen ? chosen.name : hostProfileId) +
                    " is now top — Host · Recording as " + (chosen ? chosen.name : hostProfileId) +
                    (roomShell() ? ". The open room announces the host-profile change; ratings already made stay on the profile that made them." : "."));
                render();
                return;
            }
            var cohostKey = t.getAttribute("data-group-cohost-key");
            if (cohostKey) {
                var api2 = window.SX && window.SX.sxSentinelRoom;
                if (api2 && api2.setCohostPreselect) api2.setCohostPreselect(cohostKey, !!t.checked);
                var b3 = window.__sxCastBuilderHost || null;
                var prof3 = b3 && b3.profiles ? b3.profiles().filter(function (x) {
                    return (x.uuid || x.id) === cohostKey || x.id === t.getAttribute("data-group-cohost-profile");
                })[0] : null;
                if (api2 && api2.setCohostByProfileUuid && prof3 && prof3.uuid) {
                    api2.setCohostByProfileUuid(prof3.uuid, !!t.checked);
                }
                status(t.checked
                    ? "Co-host checked: " + (prof3 ? prof3.name : "profile") +
                      " will be assigned live when they join/admitted (or now, if already in the room)."
                    : "Co-host unchecked: " + (prof3 ? prof3.name : "profile") + ".");
                render();
                return;
            }
            var profileId = t.getAttribute("data-group-scope-profile");
            if (!profileId) return;
            save(entries().map(function (e) {
                if (e.profileLocalId === profileId) e.sharingScope = t.value === "group" ? "group" : "private";
                return e;
            }));
            status(t.value === "group"
                ? "Group-shared opt-in set: Veil-allowed rated topics from this host-local profile now contribute to planning."
                : "Private: this profile contributes no topics to planning.");
        });
        render();
        panel.__sxRenderGroup = render;
        return panel;
    }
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
                        };
                        if (typeof window.SX.sxSetSetterPurpose === "function") applyPurpose();
                        else if (typeof window.SX.sxLoadScribe === "function")
                            window.SX.sxLoadScribe().then(applyPurpose).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1474", e); });
                        return;
                    }
                    var soff = ev.target.closest && ev.target.closest("[data-setter-onoff]");
                    if (soff) {
                        if (typeof window.SX.sxSetSetterEnabled === "function") window.SX.sxSetSetterEnabled(soff.value !== "off");
                        else window.SX.__sxSetterChoice = soff.value;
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
            })[String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase()] : null;
            var curPurpose = "";
            if (purposeOptions) {
                try { curPurpose = SexcapadesRuntime.Storage.local.get("sx-setter-purpose-" +
                    String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase()) || ""; } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:1565", _); }
                if (!purposeOptions.some(function (o) { return o[0] === curPurpose; }))
                    curPurpose = purposeOptions[1][0];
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
            (anchorId === "negotiationProfiles"
                ? '<select class="sx-operation-pulldown sx-purpose-pulldown" data-setter-onoff aria-label="Setter on or off" title="Setter — On carries the guide and plan. Off drops them; Scribe is independent.">' +
                  [["on","Setter on"],["off","Off"]].map(function (o) {
                      var cur = (window.SX.__sxSetterChoice === "off") ? "off" : "on";
                      return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>";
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
