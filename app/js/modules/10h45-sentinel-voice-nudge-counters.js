/* ================================================================
   10h45-sentinel-voice-nudge-counters.js — Session room, Phase 3 seam
   (Voice plan, silent nudge, conversational counters, facilitator visual, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var agendaTopicIds = deps.agendaTopicIds;
        var breakoutActive = deps.breakoutActive;
        var defaultShareConsent = deps.defaultShareConsent;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var mcpPost = deps.mcpPost;
        var memberConsoleOnly = deps.memberConsoleOnly;
        var memberLabel = deps.memberLabel;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ratingSurface = deps.ratingSurface;
        var roomCode = deps.roomCode;
        var roomShareCeiling = deps.roomShareCeiling;
        var roomSkin = deps.roomSkin;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;

    function voiceScopeFor(s) {
        if (!s) return "whole";
        if (breakoutActive(s)) {
            var g = ownBreakoutGroup(s);
            return g ? g.id : null;
        }
        return "whole";
    }
    function normalizeVoiceDescriptor(raw) {
        if (!raw || typeof raw !== "object" || raw.enabled !== true) return null;
        return { enabled: true,
            sessionId: String(raw.sessionId || "").slice(0, 64),
            endpoint: String(raw.endpoint || "api/voice-token.php").slice(0, 200),
            maxParticipants: Math.max(2, Math.min(200,
                Math.floor(Number(raw.maxParticipants) || 12))) };
    }
    function voiceRoomName(roomCode, scope) {
        return "capades-" + String(roomCode || "") + "-" + String(scope || "whole");
    }
    function voicePlanFor(s) {
        if (!s) return [];
        var admitted = Object.keys(s.members || {}).filter(function (id) {
            // Audio is independent of profile ownership. Only the room host
            // may listen from a console, and only outside breakouts.
            var member = s.members[id];
            return member && member.admitted && (!member.consoleOnly ||
                (id === s.me && s.role === "host" && !breakoutActive(s)));
        });
        function seat(id) {
            var m = s.members[id];
            return { id: id, kind: "person",
                name: m && m.veil ? "a participant"
                    : String((m && m.name) || "a participant").slice(0, 60) };
        }
        if (!breakoutActive(s)) {
            return [{ scope: "whole", seats: admitted.map(seat)
                .concat([{ id: "facilitator-whole", kind: "agent", name: "Facilitator" }]) }];
        }
        return s.breakout.groups.map(function (g) {
            return { scope: g.id,
                seats: g.memberIds.filter(function (id) {
                    return admitted.indexOf(id) >= 0;
                }).map(seat).concat([{ id: "facilitator-" + g.id,
                    kind: "agent", name: "Facilitator" }]) };
        });
    }


    /* ---------- silent democratic nudge ----------
       One vote per admitted person per focus: stay on the current
       topic, move to the next, or suggest a specific topic. Votes
       travel sealed like ratings — pairwise to the host in
       host-only distribution (other phones never receive the
       envelope), room-sealed broadcast in everyone distribution.
       Only aggregate counts reach the host view and the LLM state;
       names appear only for voters who opted in to group rating
       sharing and are not Veiled. A fresh focus starts a fresh vote:
       tallies count only votes cast at the current focus sequence.
       The nudge advises; it never moves the widget by itself. */
    function normalizeNudge(msg) {
        if (!msg || typeof msg !== "object") return null;
        var choice = msg.choice;
        if (["stay", "next", "wrapup", "topic", "clear"].indexOf(choice) < 0) return null;
        var topicId = choice === "topic" ? String(msg.topicId || "") : null;
        if (choice === "topic" && !/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        var focusSeq = Number(msg.focusSeq);
        return {
            choice: choice,
            topicId: topicId,
            focusSeq: Number.isFinite(focusSeq) ? focusSeq : 0,
            veiled: !!msg.veiled,
            // "I want to talk about this" weight (Jason,
            // 2026-12-21): host > co-host > audience; Veiled
            // stays anonymous regardless of role tag.
            role: ["host", "cohost", "audience"].indexOf(msg.role) >= 0
                ? msg.role : "audience"
        };
    }
    function nudgeTally(s) {
        var tally = { stay: 0, next: 0, wrapup: 0, topics: {}, topicRoles: {},
            topicWeight: {}, voters: 0, admitted: 0,
            namesAllowed: !!(s && s.info && roomShareCeiling(s.info) === "group"),
            names: { stay: [], next: [], wrapup: [], topics: {} } };
        if (!s) return tally;
        Object.keys(s.members || {}).forEach(function (id) {
            if (s.members[id].admitted && !memberConsoleOnly(s, id)) tally.admitted++;
        });
        Object.keys(s.nudges || {}).forEach(function (id) {
            var n = s.nudges[id];
            if (!n || n.focusSeq !== (s.focusSeq || 0)) return; // stale focus: fresh vote
            var m = s.members[id];
            if (memberConsoleOnly(s, id)) return;
            if (id !== s.me && !(m && m.admitted)) return;
            tally.voters++;
            var consent = m && m.share ? normalizeShareConsent(m.share, s.info) : defaultShareConsent();
            var name = tally.namesAllowed && !n.veiled && !(m && m.veil) &&
                    consent.audience === "group" && !consent.veiled
                ? (m && m.name) || null : null;
            if (n.choice === "stay" || n.choice === "next" || n.choice === "wrapup") {
                tally[n.choice]++;
                if (name) tally.names[n.choice].push(name);
            } else if (n.choice === "topic" && n.topicId) {
                tally.topics[n.topicId] = (tally.topics[n.topicId] || 0) + 1;
                var role = ["host", "cohost"].indexOf(n.role) >= 0 ? n.role : "audience";
                tally.topicRoles[n.topicId] = tally.topicRoles[n.topicId] ||
                    { host: 0, cohost: 0, audience: 0 };
                tally.topicRoles[n.topicId][role]++;
                tally.topicWeight[n.topicId] = (tally.topicWeight[n.topicId] || 0) +
                    (role === "host" ? 3 : role === "cohost" ? 2 : 1);
                if (name) {
                    tally.names.topics[n.topicId] = tally.names.topics[n.topicId] || [];
                    tally.names.topics[n.topicId].push(name);
                }
            }
        });
        return tally;
    }
    function nudgeSummaryText(s) {
        var t = nudgeTally(s);
        if (!t.voters) return "Silent nudge: no votes yet on the current topic.";
        var parts = ["stay " + t.stay, "next " + t.next, "wrap up " + (t.wrapup||0)];
        Object.keys(t.topics).sort(function (a, b) {
                return (t.topicWeight[b] || 0) - (t.topicWeight[a] || 0);
            })
            .forEach(function (tid) {
                var r = t.topicRoles[tid] || {};
                parts.push("want to talk about " + tid + " — " + topicLabel(tid) +
                    " ×" + t.topics[tid] + " (host " + (r.host || 0) +
                    ", co-host " + (r.cohost || 0) +
                    ", audience " + (r.audience || 0) + ")");
            });
        var line = "Silent nudge on current topic: " + parts.join(", ") +
            " (" + t.voters + " of " + t.admitted + " admitted voted).";
        if (t.namesAllowed) {
            var named = [];
            ["stay", "next", "wrapup"].forEach(function (c) {
                if (t.names[c].length) named.push(c + ": " + t.names[c].join(", "));
            });
            Object.keys(t.names.topics).forEach(function (tid) {
                named.push(topicLabel(tid) + ": " + t.names.topics[tid].join(", "));
            });
            if (named.length) line += " Named only where the voter opted in to group sharing (private/Veiled voters stay unnamed): " + named.join("; ") + ".";
            else line += " Names withheld — nobody named has opted in to group sharing; counts only.";
        } else {
            line += " Names withheld — host-only sharing ceiling; counts only.";
        }
        return line;
    }


    /* ---------- conversational counters ledger ----------
       Host-phone only (Jason 2026-12-20, Clawdia audit): steering,
       silence clocks, narrowed airtime, aggregate movement,
       explicit repair, unasked close-out, and activity counters
       (the affect proxy redesigned: counters only, no inferred
       emotion, safety signals never read). Counters/timestamps
       only — no content, private, Veiled, or free text. Guests
       build no ledger; the signal is simply absent there. */
    function convLedger(s) {
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return null;
        if (s._convLedger) return s._convLedger;
        var api = typeof window !== "undefined" && window.SX
            ? window.SX.sxConvLedger : null;
        if (!api || typeof api.create !== "function") return null;
        s._convLedger = api.create({
            roomSkin: roomSkin(s),
            agendaTopicIds: s.agenda ? s.agenda.topicIds : [],
            startedAt: Date.now()
        });
        return s._convLedger;
    }
    function convAdmitted(s) {
        return Object.keys(s.members || {}).filter(function (id) {
            var m = s.members[id];
            return m && m.admitted && !memberConsoleOnly(s, id) &&
                ratingSurface(s, id) === id;
        }).map(function (id) {
            var m = s.members[id];
            return { id: id, name: m.veil ? null : memberLabel(s, m),
                anonymous: !!m.veil };
        });
    }
    function convSummary(s) {
        var ledger = convLedger(s);
        return ledger ? ledger.summary(Date.now(), { admitted: convAdmitted(s) }) : null;
    }
    function convText(s) {
        var ledger = convLedger(s);
        return ledger ? ledger.text(Date.now(), { admitted: convAdmitted(s) }) : null;
    }
    function forwardConvCountersToMcp(force) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) ||
            !m || !m.bindingId || m.stopped || m.convInFlight) {
            return Promise.resolve(null);
        }
        var summary = convSummary(s);
        if (!summary) return Promise.resolve(null);
        // Seat IDs stay on the host phone; the facilitator gets
        // names only where already addressable, counts otherwise.
        if (summary.airtime && Array.isArray(summary.airtime.seats)) {
            summary.airtime.seats = summary.airtime.seats.map(function (seat) {
                return { name: seat.anonymous ? null : seat.name,
                    anonymous: !!seat.anonymous,
                    identified_seconds: seat.identified_seconds,
                    turns: seat.turns,
                    seconds_since_last_identified: seat.seconds_since_last_identified,
                    comments: seat.comments };
            });
        }
        var signature = JSON.stringify(summary);
        if (!force && m.convSignature === signature) return Promise.resolve(null);
        m.convSeq = (m.convSeq || 0) + 1;
        summary.seq = m.convSeq;
        m.convInFlight = true;
        return mcpPost({
            action: "host_conversational_counters", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            conversational_counters: summary
        }).then(function (res) {
            m.convInFlight = false;
            if (res && !res.error) m.convSignature = signature;
            return res;
        }).catch(function () { m.convInFlight = false; return null; });
    }
    function convRecord(fn) {
        try {
            var s = ui.session;
            var ledger = s && convLedger(s);
            if (!ledger) return null;
            var out = fn(ledger, s);
            forwardConvCountersToMcp();
            return out;
        } catch (e) {
            if (typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxErrLog === "function") {
                window.SX.sxErrLog("conversational-ledger", e);
            }
            return null;
        }
    }


    /* ---------- facilitator visual (display only) ----------
       A geometry/glyph/aggregate SVG the facilitator shows on
       every phone for the current topic. Display only: no
       input, no links out, no script. Validated on the host
       before broadcast, again on every phone before storing,
       and again at render, so a sealed envelope alone never
       puts unvetted markup on a participant screen. */
    var VISUAL_KINDS = ["geometry", "glyph", "aggregate"];
    var VISUAL_SVG_MAX = 60000;
    function visualSvgSafe(svg) {
        if (typeof svg !== "string") return false;
        if (svg.length > VISUAL_SVG_MAX) return false;
        var text = svg.trim();
        if (!text) return false;
        if (!/^<svg[\s>]/i.test(text)) return false;
        if (!/<\/svg>$/i.test(text)) return false;
        if (/<!\[CDATA\[/i.test(text)) return false;
        var banned = /<\s*(script|foreignObject|iframe|object|embed|link|meta|base|form|style|animate|set|handler|listener|a|audio|video)\b/i;
        if (banned.test(text)) return false;
        if (/\bon[a-z]+\s*=/i.test(text)) return false;
        // Entity-decode a probe so &#106;avascript: cannot slip
        // past the scheme checks the browser would decode.
        var probe = text
            .replace(/&#x([0-9a-f]+);?/gi, function (m, hex) {
                return String.fromCharCode(parseInt(hex, 16));
            })
            .replace(/&#(\d+);?/g, function (m, dec) {
                return String.fromCharCode(parseInt(dec, 10));
            })
            .replace(/[\t\n\r]/g, "");
        if (/javascript\s*:/i.test(probe)) return false;
        if (/vbscript\s*:/i.test(probe)) return false;
        if (/data\s*:\s*text\/html/i.test(probe)) return false;
        // References stay inside the drawing: fragment-only
        // href/src and url(#...) fills. No external fetch,
        // no navigation, no javascript: href in any quoting.
        var refRe = /(?:xlink:)?(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
        var ref;
        while ((ref = refRe.exec(probe)) !== null) {
            var target = String(ref[1] || ref[2] || ref[3] || "").trim();
            if (target && target.charAt(0) !== "#") return false;
        }
        var urlRe = /url\(\s*['"]?([^'")]*)/gi;
        var url;
        while ((url = urlRe.exec(probe)) !== null) {
            var fill = String(url[1] || "").trim();
            if (fill && fill.charAt(0) !== "#") return false;
        }
        if (/expression\s*\(/i.test(probe)) return false;
        // No overlaying the room UI from inside the drawing.
        if (/position\s*:\s*(fixed|absolute)/i.test(probe)) {
            return false;
        }
        return true;
    }
    function validateVisual(raw) {
        if (!raw || typeof raw !== "object") return null;
        var kind = String(raw.kind || "");
        var topicId = String(raw.topicId || raw.topic_id || "");
        var skin = raw.skin ? String(raw.skin) : null;
        if (skin && !/^[a-z]+capades$/.test(skin)) return null;
        if (kind === "clear") {
            if (topicId && !/^[A-Za-z0-9_.:-]{1,80}$/.test(topicId)) {
                return null;
            }
            return { kind: "clear", skin: skin, topicId: topicId,
                alt: "", svg: "" };
        }
        if (VISUAL_KINDS.indexOf(kind) < 0) return null;
        if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(topicId)) return null;
        if (!visualSvgSafe(raw.svg)) return null;
        return { kind: kind, skin: skin, topicId: topicId,
            alt: String(raw.alt || "").trim().slice(0, 500),
            svg: String(raw.svg).trim() };
    }



        return {
            voiceScopeFor: voiceScopeFor, normalizeVoiceDescriptor: normalizeVoiceDescriptor, voiceRoomName: voiceRoomName,
            voicePlanFor: voicePlanFor, normalizeNudge: normalizeNudge, nudgeTally: nudgeTally,
            nudgeSummaryText: nudgeSummaryText, convLedger: convLedger, convAdmitted: convAdmitted,
            convSummary: convSummary, convText: convText, forwardConvCountersToMcp: forwardConvCountersToMcp,
            convRecord: convRecord, VISUAL_KINDS: VISUAL_KINDS, VISUAL_SVG_MAX: VISUAL_SVG_MAX,
            visualSvgSafe: visualSvgSafe, validateVisual: validateVisual
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_VOICE_NUDGE_COUNTERS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_VOICE_NUDGE_COUNTERS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
