/* ================================================================
   10h32-sentinel-canonical.js — Session room, Phase 3 seam
   (Canonical candidates, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var pairwiseKey = deps.pairwiseKey;
        var status = deps.status;
        var ui = deps.ui;
        var REASON_FLANKS = deps.REASON_FLANKS;
        var copyTextWithFallback = deps.copyTextWithFallback;

    function canonicalCandidateKey(c) {
        return c.kind === "topic" ? "topic:" + c.id
            : "reason:" + c.classification + ":" + c.topicId + ":" +
              (c.poleKey || "") + ":" + c.wording.toLowerCase();
    }
    function normalizeCanonicalCandidate(raw, groupLabel) {
        if (!raw || typeof raw !== "object") return null;
        var clean = function (v, n) {
            return String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
        };
        var group = clean(groupLabel || raw.groupLabel, 40) || null;
        if (raw.kind === "topic" || raw.question) {
            var id = clean(raw.id, 80);
            var question = clean(raw.question, 240);
            var poles = (Array.isArray(raw.poles) ? raw.poles : []).map(function (p) {
                return { key: clean(p && p.key, 40), label: clean(p && p.label, 80) };
            }).filter(function (p) { return /^[a-z][a-z0-9_]*$/.test(p.key) && p.label; });
            if (!/^local:[A-Za-z0-9-]{8,64}$/.test(id) || !question ||
                poles.length < 2 || poles.length > 5) return null;
            var reasons = [];
            if (raw.research && typeof raw.research === "object") {
                Object.keys(raw.research).forEach(function (poleKey) {
                    ((raw.research[poleKey] || {}).reasonList || []).forEach(function (r) {
                        var text = clean(r && r.text, 200);
                        if (text) reasons.push({ poleKey: clean(poleKey, 40), text: text });
                    });
                });
            }
            (Array.isArray(raw.reasons) ? raw.reasons : []).forEach(function (r) {
                var text = clean(r && (r.text || r.wording), 200);
                if (text) reasons.push({ poleKey: clean(r.poleKey || r.pole_key, 40) || null, text: text });
            });
            var topic = { kind: "topic", id: id, name: clean(raw.name || question, 90),
                question: question, poles: poles, reasons: reasons.slice(0, 40),
                why: clean(raw.why || (raw.provenance && raw.provenance.why), 300),
                groupLabel: group };
            topic.key = canonicalCandidateKey(topic);
            return topic;
        }
        var classification = clean(raw.classification, 40);
        var wording = clean(raw.wording || raw.text, 300);
        var topicId = clean(raw.topicId || raw.topic_id, 80);
        if (["additional_reason", "additional_pole", "additional_topic"]
                .indexOf(classification) < 0 || !wording || !topicId ||
            raw.confirmed === false) return null;
        var reason = { kind: "reason", classification: classification,
            wording: wording, topicId: topicId,
            poleKey: clean(raw.poleKey || raw.pole_key, 40) || null,
            flank: REASON_FLANKS.indexOf(raw.flank) >= 0 ? raw.flank : null,
            groupLabel: group };
        reason.key = canonicalCandidateKey(reason);
        return reason;
    }
    function ownCanonicalCandidates(s) {
        if (!s) return [];
        var own = ownBreakoutGroup(s);
        var label = own ? own.label : null;
        var out = [], seen = {};
        Object.values(s.proposedTopics || {}).forEach(function (rec) {
            var c = normalizeCanonicalCandidate(
                Object.assign({}, rec, { kind: "topic" }), label);
            if (c && !seen[c.key]) { seen[c.key] = 1; out.push(c); }
        });
        (s.breadcrumbs || []).forEach(function (crumb) {
            var c = normalizeCanonicalCandidate(crumb, label);
            if (c && !seen[c.key]) { seen[c.key] = 1; out.push(c); }
        });
        return out;
    }
    function canonicalCandidatePacketText(candidates, skin) {
        var lines = ["CANONICAL CANDIDATES — reconvene filter-up" +
            (skin ? " (" + skin + ")" : ""),
            "Explicitly opted in twice: offered by the holding phone, " +
            "then selected by the host. Review material only — not " +
            "canonical, not a skin edit. Run the appropriateness / " +
            "conglomeration check and batch ruling before any topic " +
            "or reason lands; dedupe against the existing map first. " +
            "No names, ratings, or Veiled material are included."];
        (candidates || []).forEach(function (c, i) {
            lines.push("");
            if (c.kind === "topic") {
                lines.push((i + 1) + ". PROPOSED TOPIC — " + c.name +
                    (c.groupLabel ? " (" + c.groupLabel + ")" : ""));
                lines.push("   Question: " + c.question);
                lines.push("   Poles: " + c.poles.map(function (p) {
                    return p.label + " [" + p.key + "]";
                }).join(" / "));
                if (c.why) lines.push("   Why no existing topic: " + c.why);
                c.reasons.forEach(function (r) {
                    lines.push("   Starter reason" +
                        (r.poleKey ? " (" + r.poleKey + ")" : "") + ": " + r.text);
                });
            } else {
                lines.push((i + 1) + ". " + c.classification.replace(/_/g, " ").toUpperCase() +
                    " — " + c.wording + (c.groupLabel ? " (" + c.groupLabel + ")" : ""));
                lines.push("   On topic " + c.topicId +
                    (c.poleKey ? ", pole " + c.poleKey : "") +
                    (c.flank ? ", " + c.flank : ""));
            }
        });
        return lines.join("\n");
    }
    function canonicalCandidateLabel(c) {
        return c.kind === "topic"
            ? "Proposed topic: " + c.name + " — " + c.question
            : c.classification.replace(/_/g, " ") + ": " + c.wording;
    }
    function canonicalFilterHtml(s) {
        if (!s || !s.breakout || s.breakout.phase !== "reconvene") return "";
        var tip = "Proposed topics and breadcrumb reasons from the subgroups filter toward canonical only by explicit opt-in: tick to offer, host ticks again for the candidate packet. Nothing becomes canonical here.";
        var html = '<section data-room-canonical-filter style="border:1px solid #334155;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0">' +
            '<strong tabindex="0" data-ui-tooltip="' + tip +
            " Nothing filters up unless you tick it. " +
            "Ticking offers it to the host for canonical " +
            "review; it does not make it canonical." +
            '" aria-label="Filter toward canonical: ' +
            "nothing filters up unless you tick it. " +
            "Ticking offers it to the host for canonical " +
            "review; it does not make it " +
            'canonical.">Filter toward canonical</strong></p>';
        var own = ownCanonicalCandidates(s);
        if (s.role !== "host") {
            if (!own.length) {
                return html + '<p class="safety-hint">No proposed topics or ' +
                    "breadcrumb reasons on this device to offer.</p></section>";
            }
            own.forEach(function (c) {
                html += '<label class="safety-hint" style="display:block">' +
                    '<input type="checkbox" data-room-canonical-own="' + esc(c.key) + '"' +
                    (s._canonicalOwnSelected[c.key] ? " checked" : "") + "> " +
                    esc(canonicalCandidateLabel(c)) + "</label>";
            });
            return html + '<div class="safety-row">' +
                '<button type="button" class="action-btn" data-room-canonical-offer ' +
                ' ' +
                'data-ui-tooltip="Only ticked items, sealed to the host.">Offer ticked to host</button>' +
                "</div></section>";
        }
        var pool = {}, order = [];
        own.concat(Object.values(s.canonicalCandidates || {})).forEach(function (c) {
            var k = c.key + "|" + (c.groupLabel || "");
            if (!pool[k]) { pool[k] = c; order.push(k); }
        });
        if (!order.length) {
            return html + '<p class="safety-hint" tabindex="0" ' +
                'data-ui-tooltip="Each subgroup phone ticks ' +
                "what it offers; nothing arrives by " +
                'default." aria-label="No candidates ' +
                "offered yet: each subgroup phone ticks " +
                "what it offers; nothing arrives by " +
                'default.">No candidates offered yet.</p>' +
                "</section>";
        }
        order.forEach(function (k) {
            var c = pool[k];
            html += '<label class="safety-hint" style="display:block">' +
                '<input type="checkbox" data-room-canonical-packet="' + esc(k) + '"' +
                (s._canonicalPacketSelected[k] ? " checked" : "") + "> " +
                esc(canonicalCandidateLabel(c)) +
                (c.groupLabel ? " (" + esc(c.groupLabel) + ")" : "") + "</label>";
        });
        return html + '<div class="safety-row">' +
            '<button type="button" class="action-btn primary" data-room-canonical-copy ' +
            ' ' +
            'data-ui-tooltip="Only ticked items; review material, edits no skin.">Copy canonical candidate packet</button>' +
            '</div><textarea data-room-canonical-fallback hidden readonly rows="8" ' +
            'style="width:100%" aria-label="Canonical candidate packet for manual copy"></textarea></section>';
    }
    function offerCanonicalCandidates() {
        var s = ui.session;
        if (!s || s.role === "host" || !s.breakout ||
            s.breakout.phase !== "reconvene") return Promise.resolve(null);
        var picked = ownCanonicalCandidates(s).filter(function (c) {
            return s._canonicalOwnSelected[c.key];
        });
        if (!picked.length) {
            status("Tick at least one proposed topic or reason first — nothing is offered by default.", true);
            return Promise.resolve(null);
        }
        if (!s.info || !s.info.hostPub || !s.pair) {
            status("Host key unavailable — candidates stay on this device.", true);
            return Promise.resolve(null);
        }
        var own = ownBreakoutGroup(s);
        return pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
            return s.post("breakout", { action: "canonical-candidates",
                groupLabel: own ? own.label : null, candidates: picked }, s.hostId, k);
        }).then(function () {
            status("Offered " + picked.length + " ticked candidate" +
                (picked.length === 1 ? "" : "s") + " sealed to the host for canonical review.");
            return picked;
        }).catch(function (e) {
            status((e && e.error) || "Candidates could not send; they stay on this device.", true);
            return null;
        });
    }
    function copyCanonicalPacket(card) {
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        var pool = {};
        ownCanonicalCandidates(s).concat(Object.values(s.canonicalCandidates || {}))
            .forEach(function (c) { pool[c.key + "|" + (c.groupLabel || "")] = c; });
        var picked = Object.keys(s._canonicalPacketSelected)
            .filter(function (k) { return s._canonicalPacketSelected[k] && pool[k]; })
            .map(function (k) { return pool[k]; });
        if (!picked.length) {
            status("Tick at least one candidate first — nothing enters the packet by default.", true);
            return Promise.resolve(null);
        }
        var text = canonicalCandidatePacketText(picked,
            s.info && s.info.skin);
        return copyTextWithFallback(card, text, "[data-room-canonical-fallback]",
            "Canonical candidate packet copied — " + picked.length +
            " explicitly ticked item(s), review material only.",
            "Clipboard copy blocked — the candidate packet is shown below; copy it manually.");
    }
        return {
            canonicalCandidateKey: canonicalCandidateKey,
            normalizeCanonicalCandidate: normalizeCanonicalCandidate,
            ownCanonicalCandidates: ownCanonicalCandidates,
            canonicalCandidatePacketText: canonicalCandidatePacketText,
            canonicalCandidateLabel: canonicalCandidateLabel,
            canonicalFilterHtml: canonicalFilterHtml,
            offerCanonicalCandidates: offerCanonicalCandidates,
            copyCanonicalPacket: copyCanonicalPacket
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_CANONICAL = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_CANONICAL = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
