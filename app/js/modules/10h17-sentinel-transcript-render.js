/* ================================================================
   10h17-sentinel-transcript-render.js — Session room, Phase 3 UI
   render seam (Transcript panel, 2026-12-22): interspersed transcript feed entries + scoped feed html —
   extracted from 10h-sentinel-room.js. Loaded before 10h in the
   bundle; required directly under Node. Bodies/strings moved
   verbatim; deps passed in, api destructured back under the
   same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var facilitatorBridgeState = deps.facilitatorBridgeState;

    /* Interspersed transcript debug feed (Jason, 2026-12-21):
       Steward-received turns and facilitator-spoken lines in
       one time-ordered host feed, source-labelled. Client-side
       data only: browser-dictation/typed comments carry their
       consent verdict (named vs Veiled-anonymous) and
       host_comment ack; facilitator lines carry TTS/chunk
       state. Steward-alone words appear ONLY from
       this device's own myPrivateAsks (the asker's own
       exchange, labelled only-you); nobody else's ever
       enter this feed, and the host/group transcript on
       any other device cannot contain them. */

    /* Fuzzy near-duplicate (live 2026-12-23 12:36:
       facilitator transcript echoed "more or less" —
       streamed partial vs final whole reply differ by a
       word/punctuation, exact dedupe missed). Same rule
       as the bot: normalized equal, word-prefix, or
       strong token overlap; short lines exact only. */
    function normWords(t) {
        return String(t || "").toLowerCase()
            .replace(/[^a-z0-9']+/g, " ").trim()
            .split(/\s+/).filter(Boolean);
    }
    function nearDuplicate(a, b) {
        var wa = normWords(a), wb = normWords(b);
        if (!wa.length || !wb.length) return false;
        if (wa.join(" ") === wb.join(" ")) return true;
        var short = wa.length <= wb.length ? wa : wb;
        var long = wa.length <= wb.length ? wb : wa;
        if (short.length < 3) return false;
        var prefix = short.every(function (w, i) {
            return long[i] === w || (i === short.length - 1 &&
                long[i] && (long[i].indexOf(w) === 0 ||
                    w.indexOf(long[i]) === 0));
        });
        if (prefix) return true;
        var counts = {}, hit = 0;
        wb.forEach(function (w) {
            counts[w] = (counts[w] || 0) + 1; });
        wa.forEach(function (w) {
            if (counts[w] > 0) { hit++; counts[w]--; } });
        /* Containment: a streamed fragment is often the
           SUFFIX of the final ("being a better player?"
           inside the typed whole, live 15:52), so prefix
           and overlap-of-long both miss it. A >=3-word
           line almost wholly inside the other is the
           same line, not a second one. */
        return hit / Math.max(wa.length, wb.length) >= 0.7 ||
            (short.length >= 3 && hit / short.length >= 0.9);
    }
    function transcriptFeedEntries(s) {
        var b = facilitatorBridgeState();
        var entries = [];
        (s && s.comments || []).forEach(function (c) {
            entries.push({
                at: c.at || null, thread: "__host_facilitator__",
                who: c.name || "a participant",
                source: c.source === "dictated"
                    ? "browser dictation"
                    : c.source === "typed" ? "typed"
                    : "Steward-received",
                text: c.text || "",
                detail: "consent: " + (c.anonymous
                    ? "Veiled/anonymous" : "named") +
                    (c.topicId ? " · topic " + c.topicId : "") +
                    " · host_comment " + (c.forwarded
                        ? "acked by MCP room record"
                        : "not yet acked")
            });
        });
        b.log.forEach(function (e) {
            var last = (e.history || []).slice(-1)[0] || {};
            entries.push({
                at: e.at || null, thread: "__whole_room__",
                who: "Facilitator",
                source: "facilitator",
                text: e.text || "",
                detail: "state " + (e.state || "queued") +
                    " · chunks " + (e.playedChunks || 0) +
                    "/" + (e.chunks || 0) +
                    (last.detail ? " · TTS: " + last.detail : "")
            });
        });
        (s && s._workerFacilitatorLines || []).forEach(
            function (a) {
            /* Typed group answers already feed via their own
               entry below (same words, typed-<id>). */
            if (String(a.id).indexOf("typed-") === 0 &&
                    (s._typedGroupAnswers || []).some(
                        function (t) {
                            return "typed-" + t.id === a.id;
                        })) return;
            entries.push({
                at: a.at || null, thread: "__whole_room__",
                who: "Facilitator",
                source: "worker facilitator",
                text: a.text || "",
                detail: "spoken by the voice worker; " +
                    "echoed in chat"
            });
        });
        (s && s.myPrivateAsks || []).forEach(function (a) {
            entries.push({
                at: a.at || null, thread: "__steward__",
                who: "You",
                source: "Steward alone (only you)",
                text: a.text || "",
                detail: "your words were never relayed to " +
                    "host or Sage" +
                    (a.answer ? "" : " · waiting for Steward")
            });
            if (a.answer) entries.push({
                at: a.answerAt || a.at || null,
                thread: "__steward__", who: "Steward",
                source: "Steward alone (only you)",
                text: a.answer,
                detail: "answered to you only; never " +
                    "broadcast or relayed"
            });
        });
        (s && s._typedGroupAnswers || []).forEach(function (a) {
            entries.push({
                at: a.at || null, thread: "__whole_room__",
                who: "Facilitator",
                source: "typed group answer",
                text: a.text || "",
                detail: "spoken to the group; text echoed " +
                    "in chat"
            });
        });
        /* Whole-room chat joins the same feed (Jason,
           2026-12-21): one interspersed source in Respond,
           not facilitator words left and transcript right.
           Facilitator echoes already represented by a worker
           or typed entry are not duplicated. */
        var represented = {};
        (s && s._workerFacilitatorLines || []).forEach(
            function (a) { represented[a.id] = true; });
        (s && s._typedGroupAnswers || []).forEach(
            function (a) { represented["typed-" + a.id] = true; });
        (s && s.roomMessages || []).forEach(function (m) {
            if (m.clientId && represented[m.clientId]) return;
            if (m.facilitator && entries.some(function (e) {
                    /* Windowed: an unwindowed match ate a
                       genuine later repeat and, with the
                       longer-text transplant below, moved
                       words across the feed (live 15:27). */
                    var eat = typeof e.at === "number"
                        ? (e.at < 1e12 ? e.at * 1000 : e.at)
                        : Date.parse(e.at || "");
                    var mat = typeof m.at === "number"
                        ? (m.at < 1e12 ? m.at * 1000 : m.at)
                        : Date.parse(m.at || "");
                    return e.who === "Facilitator" &&
                        String(m.text || "").length <=
                            String(e.text || "").length &&
                        (!isFinite(eat) || !isFinite(mat) ||
                            Math.abs(mat - eat) <= 120000) &&
                        nearDuplicate(e.text, m.text);
                })) return;
            entries.push({
                at: m.at || null, thread: "__whole_room__",
                who: m.facilitator ? "Facilitator" : (m.name || "Guest"),
                source: m.facilitator ? "facilitator"
                    : m.voice ? "Discord voice" : "room chat",
                text: m.text || "",
                detail: m.facilitator
                    ? "echoed in chat"
                    : m.voice ? "spoken in Discord, transcribed"
                    : "whole-room text"
            });
        });
        /* Threads keyed by the Conversation selection
           (Jason, 2026-12-22): private words thread per
           person, queued/parked questions per queue. */
        (s && s.whispers || []).forEach(function (w) {
            entries.push({
                at: w.at || null, thread: w.from,
                who: w.mine ? "You" : (w.name || "a participant"),
                source: "private word",
                text: w.text || "",
                detail: "sealed to one phone; never broadcast"
            });
        });
        var seenQ = {};
        ((s && s.myFlowQuestions || []).concat(
            s && s.flowGroupQuestions || [])).forEach(
            function (q) {
            if (!q || seenQ[q.id]) return;
            seenQ[q.id] = true;
            entries.push({
                at: q.at || null,
                thread: q.status === "parked" ? "__park__"
                    : q.audience === "private"
                    ? "__question_queue_private__"
                    : "__question_queue__",
                who: q.name || "a participant",
                source: "question queue",
                text: q.text || "",
                detail: "[" + (q.status || "open") + "]" +
                    (q.forName ? " for " + q.forName : "")
            });
        });
        entries.forEach(function (e, i) {
            var t = e.at;
            e.seq = i;
            e.atMs = typeof t === "number"
                ? (t < 1e12 ? t * 1000 : t)
                : (t ? Date.parse(t) : NaN);
            if (!isFinite(e.atMs)) e.atMs = null;
        });
        /* Stable order (live 15:27 "jumps around"): equal
           stamps keep arrival order; unknown stamps go
           last in arrival order, never first — a missing
           facilitator at used to teleport that line to
           the top of the feed on every render. */
        entries.sort(function (x, y) {
            if (x.atMs == null && y.atMs == null)
                return x.seq - y.seq;
            if (x.atMs == null) return 1;
            if (y.atMs == null) return -1;
            return (x.atMs - y.atMs) || (x.seq - y.seq);
        });
        /* Loop-back guard (live 2026-12-23): the same
           words from the same speaker back-to-back from
           any source/id is one line in the feed. A repeat
           separated by other speech still shows. */
        var deduped = [];
        entries.forEach(function (e) {
            /* Near-duplicate of a recent same-speaker line
               (partial vs final, mirror vs typed echo) is
               one line; keep the longest text. ALL matched
               fragments go: a final containing three worker
               partials must collapse all three, not just
               the nearest (live 15:52). Window: last 8
               entries / 2 minutes when timestamps exist, so
               a genuine repeat later still shows. */
            var matched = [];
            for (var i = deduped.length - 1;
                    i >= 0 && i >= deduped.length - 8; i--) {
                var prev = deduped[i];
                /* Echo attributed to a human: a Discord-
                   voice line near-duplicating a recent
                   Facilitator line is the bot hearing
                   herself, not the person speaking (15:27). */
                if (e.source === "Discord voice" &&
                        prev.who === "Facilitator" &&
                        (prev.atMs == null || e.atMs == null ||
                            Math.abs(e.atMs - prev.atMs) <=
                                120000) &&
                        nearDuplicate(prev.text, e.text))
                    return;
                if (prev.who !== e.who) continue;
                /* Humans: exact consecutive only — a person
                   repeating themselves after other speech
                   is testimony, not echo. */
                if (i !== deduped.length - 1 &&
                        prev.who !== "Facilitator" &&
                        prev.who !== "Steward") continue;
                if (prev.atMs != null && e.atMs != null &&
                        Math.abs(e.atMs - prev.atMs) > 120000)
                    continue;
                if (nearDuplicate(prev.text, e.text))
                    matched.push(i);
            }
            if (!matched.length) { deduped.push(e); return; }
            var longest = e;
            matched.forEach(function (i) {
                if (String(deduped[i].text || "").length >
                        String(longest.text || "").length)
                    longest = deduped[i];
            });
            /* Keep the longest IN ITS OWN time slot:
               transplanting final words into a partial's
               slot made the reply appear before the
               question (15:27). */
            matched.sort(function (a, b) { return b - a; })
                .forEach(function (i) {
                    if (deduped[i] !== longest)
                        deduped.splice(i, 1);
                });
            if (longest === e) deduped.push(e);
        });
        return deduped.slice(-30);
    }
    /* Transcript scope follows the Respond tab (Jason,
       2026-12-22), privacy scoped per surface: Message =
       this device's full view incl. own Steward-alone;
       Moment/Commitment = conversation without Steward-
       alone words; Carryback/Decision = group-visible
       lines only (facilitator, whole-room, typed group),
       no host+facilitator comments, no Steward-alone;
       Carryback also unattributed, matching its surface. */
    function transcriptFeedHtml(s, scope, thread) {
        var entries = transcriptFeedEntries(s).filter(
            function (e) {
                if (thread) return e.thread === thread;
                if (!scope || scope === "message") return true;
                if (e.source === "Steward alone (only you)" ||
                        e.source === "private word")
                    return false;
                if (scope === "moment" ||
                        scope === "commitment") return true;
                return e.source === "facilitator" ||
                    e.source === "worker facilitator" ||
                    e.source === "typed group answer" ||
                    e.source === "room chat";
            }).map(function (e) {
                if (scope !== "carryback" ||
                        e.who === "Facilitator") return e;
                return Object.assign({}, e,
                    { who: "a participant" });
            });
        if (!entries.length) {
            return '<p class="safety-hint">Nothing yet — ' +
                'Steward-received transcripts and Sage ' +
                'lines appear here in time order.</p>';
        }
        return '<ul class="gw-link-log" ' +
            'data-room-transcript-feed>' +
            entries.map(function (e) {
                var when = e.atMs == null ? "time unknown" :
                    new Date(e.atMs).toLocaleTimeString([], {
                        hour12: false });
                return "<li><time>" + esc(when) +
                    "</time> [" + esc(e.source === "facilitator" ? "Sage" : e.source === "worker facilitator" ? "worker Sage" : e.source) +
                    "] <strong>" +
                    esc(e.who === "Facilitator" ? "Sage" : e.who) + "</strong>: " + esc(e.text) +
                    '<br><span class="safety-hint">' +
                    esc(e.detail) + "</span></li>";
            }).join("") + "</ul>";
    }
        return {
            transcriptFeedEntries: transcriptFeedEntries,
            transcriptFeedHtml: transcriptFeedHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_TRANSCRIPT_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_TRANSCRIPT_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
