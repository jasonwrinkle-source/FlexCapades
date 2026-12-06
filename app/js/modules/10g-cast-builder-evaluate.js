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
   - Scope is enforced BEFORE any evidence is read: explicit topics
     (when given) bound the set, excluded topics are removed, and
     Veil-allowed topic sets for BOTH profiles must contain a topic
     before its pair record is consulted. Changing a hidden rating
     therefore cannot change a recommendation, a count, or a
     rationale.
   - Categories reuse the canonical pair evidence fields produced
     by sxPairCompute (the same fields sxRevealPairEligible reads):
     affinity (common ground), complementarity (cross),
     productive tension (Circle Minus, mutual receptivity required;
     zero/missing receptivity never qualifies), coverage of the
     explicit topic set. No weighted score, no group metric, no
     combined Cast Score is invented; unsupported metrics are
     reported unavailable. Canonical pair scores pass through
     unchanged and are never mutated.
   - Missing evidence is unavailable/unknown, never zero or
     negative. Sparse evidence is labelled insufficient, not
     ranked as poor fit.
   - Ranking is deterministic and lexicographic over disclosed
     counts (qualified, evidence topics, explicit coverage), then
     name, then uuid. Same-name identities stay distinct by uuid;
     duplicates dedupe by uuid only, never by name.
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

    function evaluate(input) {
        input = input || {};
        var role = ROLES[input.role] ? input.role : "indaba-enriching";
        var roleDef = ROLES[role];
        var subject = input.subject || {};
        var explicit = Array.isArray(input.explicitTopicIds) ? input.explicitTopicIds.slice() : null;
        var excluded = new Set(input.excludedTopicIds || []);
        var veilById = input.veilAllowedById || {};
        var minEvidence = Number.isFinite(input.minEvidence) ? input.minEvidence : 2;
        var stanceSkin = input.stanceSkin !== false;
        var subjectKey = subject.uuid || subject.id || null;

        var seen = new Set(), duplicatesDropped = 0, results = [];
        (input.candidates || []).forEach(function (cand) {
            if (!cand) return;
            var key = cand.uuid || cand.id;
            if (!key || key === subjectKey) return;
            if (seen.has(key)) { duplicatesDropped++; return; }
            seen.add(key);

            var pair = cand.pair || {};
            var topicsById = pair.topicsById || {};
            var straightById = (pair.straight && pair.straight.byId) || {};
            // Scope first: explicit set bounds, exclusions remove, Veil
            // sets for both profiles gate — all before evidence reads.
            var scope = (explicit || Object.keys(topicsById)).filter(function (tid) {
                if (excluded.has(tid)) return false;
                var sv = veilById[subject.id], cv = veilById[cand.id];
                if (sv && sv.indexOf(tid) < 0) return false;
                if (cv && cv.indexOf(tid) < 0) return false;
                return true;
            });
            var evidence = [], counts = { affinity: 0, complementarity: 0, tension: 0 }, unknown = [];
            scope.forEach(function (tid) {
                var rec = topicsById[tid];
                if (!rec) { unknown.push(tid); return; }
                var cats = topicCategories(rec, straightById[tid], stanceSkin);
                if (!cats.length) return;
                cats.forEach(function (c) { counts[c]++; });
                evidence.push({ topicId: tid, label: rec.label || tid, categories: cats });
            });
            evidence.sort(function (x, y) { return x.label.localeCompare(y.label) || x.topicId.localeCompare(y.topicId); });
            var roleEvidence = evidence.filter(function (e) {
                return e.categories.some(function (c) { return roleDef.categories.indexOf(c) >= 0; });
            });
            // Counterpoint is tier-gated, never maximal opposition:
            // tension qualifies only alongside shared ground or on an
            // explicitly selected topic (I1 / PR #241).
            var qualified = roleEvidence.length > 0;
            if (role === "internal-counterpoint") {
                qualified = counts.tension > 0 && (counts.affinity > 0 || !!explicit);
            }
            if (role === "story-embodiment" && !explicit) qualified = false;
            var coveredExplicit = explicit
                ? explicit.filter(function (tid) { return evidence.some(function (e) { return e.topicId === tid; }); })
                : [];
            var rationale = [];
            if (counts.affinity) rationale.push(counts.affinity + " shared-ground topic(s): " +
                evidence.filter(function (e) { return e.categories.indexOf("affinity") >= 0; }).map(function (e) { return e.label; }).join(", "));
            if (counts.complementarity) rationale.push(counts.complementarity + " complementary topic(s): " +
                evidence.filter(function (e) { return e.categories.indexOf("complementarity") >= 0; }).map(function (e) { return e.label; }).join(", "));
            if (counts.tension) rationale.push(counts.tension + " receptive-difference topic(s): " +
                evidence.filter(function (e) { return e.categories.indexOf("tension") >= 0; }).map(function (e) { return e.label; }).join(", "));
            if (!rationale.length) rationale.push("No eligible evidence in scope; evidence unavailable, not negative.");
            results.push({
                id: cand.id, uuid: cand.uuid || null, name: cand.name || cand.id,
                sourceClass: cand.sourceClass || "unclassified",
                selectable: true, qualified: qualified,
                insufficientEvidence: roleEvidence.length < minEvidence,
                evidence: evidence, counts: counts,
                coverage: explicit ? { covered: coveredExplicit.length, total: explicit.length,
                    uncoveredTopicIds: explicit.filter(function (t) { return coveredExplicit.indexOf(t) < 0; }) } : null,
                unknownTopicIds: unknown,
                canonicalScores: pair.canonicalScores ? JSON.parse(JSON.stringify(pair.canonicalScores)) : null,
                unavailableMetrics: ["group metrics", "weighted cast score"],
                rationale: rationale
            });
        });
        results.sort(function (x, y) {
            return (y.qualified - x.qualified) ||
                   (y.evidence.length - x.evidence.length) ||
                   (((y.coverage || {}).covered || 0) - ((x.coverage || {}).covered || 0)) ||
                   x.name.localeCompare(y.name) ||
                   String(x.uuid || x.id).localeCompare(String(y.uuid || y.id));
        });
        return {
            version: 1, stage: "evaluate", role: role, roleLabel: roleDef.label,
            subject: { id: subject.id || null, uuid: subject.uuid || null, name: subject.name || null },
            explicitTopicIds: explicit, duplicatesDropped: duplicatesDropped,
            recommendations: results,
            note: "Transient recommendations only; manual selection always possible; no automatic additions or inferred consent."
        };
    }

    // --- Panel (mounts in the Scribe choice dialog when present) ---
    function mountPanel() {
        var host = document.getElementById("scribeChoiceDialog");
        if (!host || document.getElementById("castBuilderEvaluatePanel")) return;
        var panel = document.createElement("section");
        panel.id = "castBuilderEvaluatePanel";
        panel.innerHTML = "<h3>Cast Builder — Evaluate</h3>" +
            "<p>Transient pair/reference recommendations. Manual selection always possible; nothing is added automatically.</p>" +
            "<label>Role <select id=\"castBuilderRole\"></select></label> " +
            "<label>Subject <select id=\"castBuilderSubject\"></select></label> " +
            "<button type=\"button\" id=\"castBuilderRun\">Evaluate</button>" +
            "<ul id=\"castBuilderResults\"></ul>";
        host.appendChild(panel);
        var roleSel = panel.querySelector("#castBuilderRole");
        Object.keys(ROLES).forEach(function (r) {
            var o = document.createElement("option"); o.value = r; o.textContent = ROLES[r].label; roleSel.appendChild(o);
        });
        var subjSel = panel.querySelector("#castBuilderSubject");
        var bridge = window.__sxCastBuilderHost;
        var profiles = bridge && bridge.profiles ? bridge.profiles() : [];
        profiles.forEach(function (p) {
            var o = document.createElement("option"); o.value = p.id; o.textContent = p.name; subjSel.appendChild(o);
        });
        panel.querySelector("#castBuilderRun").addEventListener("click", function () {
            var list = panel.querySelector("#castBuilderResults");
            list.innerHTML = "";
            if (!bridge) { list.innerHTML = "<li>Comparison host unavailable; manual selection remains possible.</li>"; return; }
            var subject = profiles.filter(function (p) { return p.id === subjSel.value; })[0];
            if (!subject) return;
            var veilAllowedById = {};
            veilAllowedById[subject.id] = bridge.veilAllowedTopicIds(subject.id);
            var candidates = profiles.filter(function (p) { return p.id !== subject.id; }).map(function (p) {
                veilAllowedById[p.id] = bridge.veilAllowedTopicIds(p.id);
                return { id: p.id, uuid: p.uuid, name: p.name, sourceClass: p.sourceClass,
                         pair: bridge.pair(subject.id, p.id) };
            });
            var out = evaluate({ role: roleSel.value, subject: subject, candidates: candidates,
                                 veilAllowedById: veilAllowedById, stanceSkin: bridge.stanceSkin() });
            out.recommendations.forEach(function (r) {
                var li = document.createElement("li");
                li.textContent = r.name + " (" + r.sourceClass + ")" +
                    (r.qualified ? " — qualified" : " — not qualified") +
                    (r.insufficientEvidence ? ", insufficient evidence" : "") +
                    ": " + r.rationale.join("; ");
                list.appendChild(li);
            });
            if (!out.recommendations.length) list.innerHTML = "<li>No candidates loaded; manual selection remains possible.</li>";
        });
    }

    window.__sxCastBuilder = { evaluate: evaluate, ROLES: ROLES, version: 1, mountPanel: mountPanel };
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountPanel);
        else mountPanel();
    }
})();
