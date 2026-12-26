/* ================================================================
   10h16-sentinel-guide-render.js — Session room, Phase 3 UI
   render seam (Guide panel, 2026-12-22): Guide drawer
   play-by-play assembly — agenda preview, clock reset, flow
   signals (nudge tally, moved verbatim), empty state, agenda
   disclosure open-state read and slot write — extracted from
   10h-sentinel-room.js renderLive. Loaded before 10h in the
   bundle; required directly under Node. Bodies/strings moved
   verbatim; deps passed in, api destructured back under the
   same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var agendaPreviewHtml = deps.agendaPreviewHtml;
        var agendaPreviewOpts = deps.agendaPreviewOpts;
        var agendaClockResetHtml = deps.agendaClockResetHtml;
        var canControlRoom = deps.canControlRoom;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var nudgeTally = deps.nudgeTally;
        var esc = deps.esc;
        var topicLabel = deps.topicLabel;
        var isCohost = deps.isCohost;

    function nudgeTallyHtml(s) {
        var t = nudgeTally(s);
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        var html = "";
        if (mine) {
            html += '<p class="safety-hint">Your nudge: <strong>' +
                (mine.choice === "topic" ? "suggest " + esc(topicLabel(mine.topicId)) : mine.choice) +
                "</strong> — tap another choice to change it.</p>";
        }
        if (s.role !== "host" && !isCohost(s) && !(s.info && s.info.distribution === "everyone")) {
            return html; /* counts-to-host explanation rides the Silent nudge heading tip */
        }
        if (!t.voters) return html + '<p class="safety-hint">No nudges yet on this topic.</p>';
        var parts = ["stay " + t.stay, "next " + t.next, "wrap up " + (t.wrapup||0)];
        Object.keys(t.topics).sort(function (a, b) {
                return (t.topicWeight[b] || 0) - (t.topicWeight[a] || 0);
            })
            .forEach(function (tid) {
                var r = t.topicRoles[tid] || {};
                parts.push("talk about " + esc(topicLabel(tid)) + " ×" + t.topics[tid] +
                    " (host " + (r.host || 0) + " · co-host " + (r.cohost || 0) +
                    " · audience " + (r.audience || 0) + ")");
            });
        html += '<p class="safety-hint" data-room-nudge-counts><strong>Nudge:</strong> ' +
            parts.join(" · ") + " (" + t.voters + " of " + t.admitted + " voted)" +
            (t.namesAllowed ? "" : " — names withheld") + "</p>";
        if (t.namesAllowed) {
            var named = [];
            ["stay", "next"].forEach(function (c) {
                if (t.names[c].length) named.push(c + ": " + t.names[c].map(esc).join(", "));
            });
            Object.keys(t.names.topics).forEach(function (tid) {
                named.push(esc(topicLabel(tid)) + ": " + t.names.topics[tid].map(esc).join(", "));
            });
            if (named.length) html += '<p class="safety-hint">' + named.join("; ") + "</p>";
        }
        return html;
    }
    /* Guide play-by-play (one agenda only): host/co-host get
       agenda + clock reset + flow signals; admitted guests and
       subgroup facilitators preview locally (poking a row
       never moves the room; facilitator controls the agenda,
       host only suggests);
       everyone else gets the plain empty state. */
    function guidePlayByPlayHtml(s, agendaWasOpen) {
        if (canControlRoom(s)) {
            return agendaPreviewHtml(s.agenda,
                agendaPreviewOpts(s, agendaWasOpen)) +
                agendaClockResetHtml(s) +
                '<div data-room-flow-signals>' +
                nudgeTallyHtml(s) + "</div>";
        }
        if (s.agenda && (s.admitted || isBreakoutFacilitator(s))) {
            return agendaPreviewHtml(s.agenda,
                agendaPreviewOpts(s, agendaWasOpen)) +
                agendaClockResetHtml(s);
        }
        return '<p class="safety-hint" data-room-agenda-empty>' +
            'No session agenda yet — it loads automatically ' +
            'from your Setter/Scribe plan or picked topics, ' +
            'or a default session set. Queue a timed scene ' +
            'guide above for play-by-play.</p>';
    }
    /* Agenda preview lives in the Guide drawer slot, not the
       live panel — reading open state from live always found
       nothing, so every re-render (Guide click included)
       closed the disclosure (Jason, 2026-12-22). Read the
       slot's own DOM. */
    function guideAgendaWasOpen(doc) {
        doc = doc || (typeof document !== "undefined" ? document : null);
        if (!doc) return false;
        var slot = doc.getElementById("gwRoomAgendaSlot");
        var preview = slot && slot.querySelector(
            "[data-room-agenda-preview]");
        return !!(preview && preview.open);
    }
    function writeGuideSlot(html, doc) {
        doc = doc || (typeof document !== "undefined" ? document : null);
        if (!doc) return false;
        var slot = doc.getElementById("gwRoomAgendaSlot");
        if (!slot) return false;
        slot.innerHTML = html;
        return true;
    }
        return {
            nudgeTallyHtml: nudgeTallyHtml,
            guidePlayByPlayHtml: guidePlayByPlayHtml,
            guideAgendaWasOpen: guideAgendaWasOpen,
            writeGuideSlot: writeGuideSlot
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_GUIDE_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_GUIDE_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
