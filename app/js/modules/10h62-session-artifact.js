/* Shareable session artifact, client half (Jason,
   2026-12-27): builds the publish payload for a hosted page
   under the map's subdirectory —
   https://capades.io/<map>/sessions/<hash>.html — with
   playback beats, common ground, and the open question.

   Pure logic, no DOM, no network (mirrors 10h7 carryover):
   the convergence close-out panel renders the consent
   checkboxes and sends host_session_publish /
   host_session_revoke through the host phone's MCP room
   rail; the server (session-artifact.php) re-validates
   every rule fail-closed. This module is the first gate,
   never the only one.

   Privacy law, same as the server (hardened 2026-12-27):
   - Explicit host opt-in, and every NAMED non-host
     participant taps consent on their own device for the
     exact preview (server ledger bound to the preview
     hash). The host cannot tick consent for anyone. Anyone
     who has not tapped, or declined, stays unnamed in the
     aggregate. The host is always named.
   - Veiled and console-only seats are never candidates for
     naming; veiled people are never counted anywhere.
   - Confidant/companion — current or EVER — breakouts
     (current or ever), and the adult map never publish.
   - Pages live at most 30 days. Each consenting
     participant's device keeps a withdraw secret that
     takes the page down without the host.
   - Content is the close-out allowlist only: common ground,
     open question, agreements, commitments, parked
     questions, playback beats. No transcript, no ratings,
     no profile details, no changed-mind words (those stay
     in the narrative record; others there are aggregate
     bands, and a public page is not the place to widen
     that). */
(function (root, factory) {
    var api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.SX = root.SX || {};
        root.SX.sxSessionArtifact = api;
    }
})(typeof window !== "undefined" ? window
    : (typeof globalThis !== "undefined" ? globalThis : null),
function () {
    "use strict";

    var MAX_ITEMS = 20;
    var MAX_BEATS = 40;
    var MAX_TEXT = 500;
    var MAX_BEAT_TEXT = 2000;

    function cleanList(list, maxItems, maxText) {
        var out = [];
        (Array.isArray(list) ? list : []).forEach(function (v) {
            var t = String(v == null ? "" : v).trim()
                .slice(0, maxText);
            if (t && out.length < maxItems) out.push(t);
        });
        return out;
    }

    /* Seats that may be named, if they consent: admitted,
       not Veiled, not console-only, with a real name.
       Host first. */
    function namedCandidates(s) {
        var out = [];
        Object.keys((s && s.members) || {}).forEach(
            function (id) {
                var m = s.members[id];
                if (!m || !m.admitted || m.veil
                        || m.consoleOnly) return;
                var name = String(m.name || "").trim();
                if (!name || name === "a participant"
                        || name === "(joining…)") return;
                out.push({ seatId: id, name: name.slice(0, 80),
                    isHost: id === s.me
                        || id === s.hostId });
            });
        out.sort(function (a, b) {
            return (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0);
        });
        return out;
    }

    function publishBlocker(s, skin) {
        if (!s || s.role !== "host") {
            return "Only the host can publish a session page.";
        }
        if (s.veil) {
            return "A Veiled host cannot publish: the host "
                + "publishes under their own name.";
        }
        if (skin === "sexcapades") {
            return "The adult map never publishes a public "
                + "page: a shareable link is not age-gated.";
        }
        var mode = s.replyMode || s.reply_mode || null;
        if (mode === "confidant" || mode === "companion") {
            return "Confidant/companion sessions are private "
                + "and never publish.";
        }
        if (s.everPrivateMode || s.ever_private_mode) {
            return "This room ran confidant/companion "
                + "earlier; a session shaped in a private "
                + "mode never publishes, even after "
                + "switching to everyday.";
        }
        if (s.everBreakout || s.ever_breakout
                || s.breakout) {
            return "This room ran a breakout; subgroup talk "
                + "was not whole-room talk, so it never "
                + "publishes, even after reconvening.";
        }
        return null;
    }

    /* Playback beats from the structured record (forks,
       questions, commitments, corrections the facilitator
       recorded), falling back to close-out items so a
       session with no structured record still plays back
       how it moved. Unattributed by construction. */
    function defaultBeats(s, closeout) {
        var beats = [];
        (s && s.structuredRecord || []).forEach(function (r) {
            if (!r || !r.text || beats.length >= MAX_BEATS) {
                return;
            }
            var label = { fork: "A fork in the road",
                question: "A question opened",
                commitment: "A commitment",
                correction: "A correction" }[r.kind]
                || "A moment";
            beats.push({ title: label,
                text: String(r.text).slice(0, MAX_BEAT_TEXT),
                topic: r.topicId
                    ? String(r.topicId).slice(0, 120) : null });
        });
        if (beats.length) return beats;
        var co = closeout || {};
        [["agreements", "Where we agreed"],
         ["commitments", "What we committed to"],
         ["parked", "Left parked"]].forEach(function (pair) {
            (co[pair[0]] || []).forEach(function (t) {
                if (beats.length < MAX_BEATS) {
                    beats.push({ title: pair[1],
                        text: String(t)
                            .slice(0, MAX_BEAT_TEXT),
                        topic: null });
                }
            });
        });
        return beats;
    }

    /* Every publishable item, for the exact-preview UI:
       the host toggles items off before opening the consent
       request, and participants consent to what remains —
       nothing else can ride along. */
    function previewItems(s, opts) {
        opts = opts || {};
        var co = opts.closeout || {};
        var items = [];
        function add(section, label, list) {
            cleanList(list, MAX_ITEMS, MAX_TEXT)
                .forEach(function (t, i) {
                    items.push({ id: section + ":" + i,
                        section: section, label: label,
                        text: t });
                });
        }
        add("common_ground", "⊙ Common ground",
            opts.commonGround || co.agreements);
        add("agreements", "Agreements", co.agreements);
        add("commitments", "Commitments", co.commitments);
        add("parked", "Parked questions", co.parked);
        var parked = cleanList(co.parked, MAX_ITEMS,
            MAX_TEXT);
        var oq = opts.openQuestion != null
            ? String(opts.openQuestion).trim()
                .slice(0, MAX_TEXT)
            : (parked.length ? parked[0] : "");
        if (oq) {
            items.push({ id: "open_question:0",
                section: "open_question",
                label: "The open question", text: oq });
        }
        (Array.isArray(opts.beats) ? opts.beats
            : defaultBeats(s, co)).slice(0, MAX_BEATS)
            .forEach(function (b, i) {
                var title = String(b.title || "").trim()
                    .slice(0, 120);
                var text = String(b.text || "").trim()
                    .slice(0, MAX_BEAT_TEXT);
                if (title && text) {
                    items.push({ id: "beats:" + i,
                        section: "beats",
                        label: "Playback — " + title,
                        text: text, beat: { title: title,
                            text: text,
                            topic: b.topic
                                ? String(b.topic).trim()
                                    .slice(0, 120) : null } });
                }
            });
        return items;
    }

    /* Build the publish payload, or refuse with a plain-words
       reason. opts: {skin, mapTitle, title, hostOptIn,
       namedIds: [seatId] (default: every candidate — who to
       ASK; consent itself is each person's own tap, recorded
       server-side), include: {itemId: false} per-item
       preview toggles, closeout, beats, commonGround,
       openQuestion, ttlDays (capped at 30)}. */
    function buildPayload(s, opts) {
        opts = opts || {};
        var blocker = publishBlocker(s, opts.skin);
        if (blocker) return { ok: false, error: blocker };
        if (opts.hostOptIn !== true) {
            return { ok: false, error: "Publishing is "
                + "explicit opt-in: tick the box knowing "
                + "anyone with the link can read the page." };
        }
        var candidates = namedCandidates(s);
        var byId = {};
        candidates.forEach(function (c) { byId[c.seatId] = c; });
        var host = candidates.filter(function (c) {
            return c.isHost;
        })[0];
        if (!host) {
            return { ok: false, error: "The host seat is "
                + "not nameable (Veiled or console-only), so "
                + "this session cannot publish." };
        }
        var namedIds = Array.isArray(opts.namedIds)
            ? opts.namedIds.slice()
            : candidates.map(function (c) { return c.seatId; });
        if (namedIds.indexOf(host.seatId) < 0) {
            namedIds.unshift(host.seatId);
        }
        var named = [];
        for (var i = 0; i < namedIds.length; i++) {
            var id = namedIds[i];
            if (!byId[id]) {
                return { ok: false, error: "A named seat is "
                    + "not an admitted, nameable participant; "
                    + "publish fails closed." };
            }
            /* No consent flag: naming here only says who is
               asked. Consent is each person's own tap on
               the exact preview, checked server-side. */
            named.push({ seat_id: id });
        }
        var include = opts.include || {};
        var kept = previewItems(s, opts).filter(
            function (item) {
                return include[item.id] !== false;
            });
        function section(name) {
            return kept.filter(function (item) {
                return item.section === name;
            }).map(function (item) { return item.text; });
        }
        var commonGround = section("common_ground");
        var parked = section("parked");
        var oqItems = section("open_question");
        var openQuestion = oqItems.length ? oqItems[0] : "";
        var beats = kept.filter(function (item) {
            return item.section === "beats";
        }).map(function (item) { return item.beat; });
        var payload = {
            host_opt_in: true,
            named: named,
            common_ground: commonGround,
            open_question: openQuestion || null,
            agreements: section("agreements"),
            commitments: section("commitments"),
            parked: parked,
            beats: beats,
            ttl_days: Math.max(1, Math.min(30,
                Number.isInteger(opts.ttlDays)
                    ? opts.ttlDays : 30))
        };
        if (s.everPrivateMode || s.ever_private_mode
                || s.everBreakout || s.ever_breakout
                || s.breakout) {
            payload.ever_private_or_breakout = true;
        }
        if (opts.title) {
            payload.title = String(opts.title).trim()
                .slice(0, 120);
        }
        if (opts.mapTitle) {
            payload.map_title = String(opts.mapTitle).trim()
                .slice(0, 80);
        }
        if (!payload.common_ground.length
                && !payload.open_question && !beats.length
                && !payload.agreements.length
                && !payload.commitments.length
                && !parked.length) {
            return { ok: false, error: "Nothing to publish "
                + "yet: the close-out is empty." };
        }
        return { ok: true, payload: payload,
            previewItems: kept,
            namedNames: named.map(function (n) {
                return byId[n.seat_id].name;
            }) };
    }

    return {
        namedCandidates: namedCandidates,
        publishBlocker: publishBlocker,
        defaultBeats: defaultBeats,
        previewItems: previewItems,
        buildPayload: buildPayload,
        TTL_DAYS: 30
    };
});
