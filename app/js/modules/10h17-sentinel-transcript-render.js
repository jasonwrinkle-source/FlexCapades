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
                    "host or facilitator" +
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
                    return e.who === "Facilitator" &&
                        e.text === m.text; })) return;
            entries.push({
                at: m.at || null, thread: "__whole_room__",
                who: m.name || "Guest",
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
        entries.forEach(function (e) {
            var t = e.at;
            e.atMs = typeof t === "number"
                ? (t < 1e12 ? t * 1000 : t)
                : (t ? Date.parse(t) : NaN);
            if (!isFinite(e.atMs)) e.atMs = null;
        });
        return entries.sort(function (x, y) {
            if (x.atMs == null && y.atMs == null) return 0;
            if (x.atMs == null) return -1;
            if (y.atMs == null) return 1;
            return x.atMs - y.atMs;
        }).slice(-30);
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
                'Steward-received transcripts and facilitator ' +
                'lines appear here in time order.</p>';
        }
        return '<ul class="gw-link-log" ' +
            'data-room-transcript-feed>' +
            entries.map(function (e) {
                var when = e.atMs == null ? "time unknown" :
                    new Date(e.atMs).toLocaleTimeString([], {
                        hour12: false });
                return "<li><time>" + esc(when) +
                    "</time> [" + esc(e.source) +
                    "] <strong>" +
                    esc(e.who) + "</strong>: " + esc(e.text) +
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
