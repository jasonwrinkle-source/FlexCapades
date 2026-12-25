/* ================================================================
   10h14-sentinel-agenda-play.js — Session room, Phase 3 seam 6
   (2026-12-22): play-by-play integration — preview/Focus, agenda
   clock relay/reset, AI advance proposal, agenda signals, review
   nav gestures, server clock apply, agenda timer tick — extracted
   verbatim from 10h-sentinel-room.js. Loaded before 10h in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var status = deps.status;
        var renderLive = deps.renderLive;
        var agendaActorForSession = deps.agendaActorForSession;
        var agendaActorKind = deps.agendaActorKind;
        var agendaAdvanceDecision = deps.agendaAdvanceDecision;
        var agendaClockControl = deps.agendaClockControl;
        var agendaClockStateForSession = deps.agendaClockStateForSession;
        var agendaClockVoice = deps.agendaClockVoice;
        var agendaOrderedTopicIds = deps.agendaOrderedTopicIds;
        var agendaPreviewState = deps.agendaPreviewState;
        var agendaSessionElapsedSec = deps.agendaSessionElapsedSec;
        var agendaStepForTopic = deps.agendaStepForTopic;
        var authorizeAgendaAdvance = deps.authorizeAgendaAdvance;
        var breakoutActive = deps.breakoutActive;
        var clearAgendaPreview = deps.clearAgendaPreview;
        var directPeer = deps.directPeer;
        var dismissAgendaAdvance = deps.dismissAgendaAdvance;
        var displayedTopicId = deps.displayedTopicId;
        var focusPreviewedTopic = deps.focusPreviewedTopic;
        var focusTopic = deps.focusTopic;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isCohost = deps.isCohost;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var pairwiseKey = deps.pairwiseKey;
        var previewAgendaTopic = deps.previewAgendaTopic;
        var proposeAgendaAdvance = deps.proposeAgendaAdvance;
        var recordAgendaSignal = deps.recordAgendaSignal;
        var refreshAgendaTimingPlan = deps.refreshAgendaTimingPlan;
        var reviewDeck = deps.reviewDeck;
        var reviewNavGesture = deps.reviewNavGesture;
        var sendCohostIntent = deps.sendCohostIntent;
        var tallyAgendaSignals = deps.tallyAgendaSignals;
        var topicLabel = deps.topicLabel;
        var relay = deps.relay;

    /* ---------- play-by-play integration (Jason, 2026-12-21) ----------
       Row poke previews locally for everyone; only the deliberate
       Focus action (host/co-host) moves the room and re-anchors
       the server clock. The AI proposes an agenda advance; the
       host authorizes. Sync/meander to a discussed or
       outside-agenda topic stays free. Audience long-press is an
       aggregate signal sealed to the host, never a move. */
    function agendaCanFocusRoom(s) {
        return agendaActorKind(agendaActorForSession(s)) === "host";
    }
    function agendaPreviewOpts(s, open) {
        var preview = agendaPreviewState(s);
        var elapsed = agendaSessionElapsedSec(s);
        var total = null;
        if (s && s.agenda) {
            var ends = (s.agenda.steps || [])
                .map(function (st) { return st.end; })
                .filter(function (v) { return v != null; });
            if (ends.length) total = Math.max.apply(null, ends);
        }
        return {
            focusable: true, clock: true, open: !!open,
            currentTopicId: s.focus ? s.focus.topicId : null,
            currentStepIndex: s.focus ? s.focus.stepIndex : -1,
            previewTopicId: preview.topicId,
            canFocusRoom: agendaCanFocusRoom(s),
            elapsedSec: elapsed,
            sessionLengthSec: s.agendaSessionLengthSec || total,
            pendingAdvance: s.pendingAgendaAdvance
                ? Object.assign({}, s.pendingAgendaAdvance, {
                    label: topicLabel(s.pendingAgendaAdvance.topicId) })
                : null,
            signalTally: (s.role === "host" ||
                isBreakoutFacilitator(s))
                ? tallyAgendaSignals(s.agendaSignals || {}) : null,
            stepLabel: s.focus && s.agenda &&
                s.agenda.topicIds.indexOf(s.focus.topicId) >= 0
                ? "topic " +
                  (s.agenda.topicIds.indexOf(s.focus.topicId) + 1) +
                  " of " + s.agenda.topicIds.length +
                  (s.focus.stepIndex >= 0 &&
                   s.agenda.steps.length !== s.agenda.topicIds.length
                    ? ", step " + (s.focus.stepIndex + 1) +
                      " of " + s.agenda.steps.length : "")
                : ""
        };
    }
    function agendaClockResetHtml(s) {
        if (!s || !s.agenda ||
                (s.role !== "host" && !isCohost(s))) return "";
        var clock = agendaClockStateForSession(s);
        return '<div class="safety-row" data-room-agenda-clock-row>' +
            '<span class="safety-hint" data-room-agenda-clock-state>' +
            "Agenda clock: " + esc(clock.status) + "</span>" +
            '<button type="button" class="action-btn" ' +
            'data-room-agenda-clock-reset ' +
            'data-ui-tooltip="Reset the agenda clock to zero. ' +
            'Voice start starts/resumes it; voice stop pauses ' +
            'it. Reset asks first and never moves the topic.">' +
            "Reset agenda clock</button></div>";
    }
    function relayAgendaClock(s, effect) {
        /* Mirror a local clock transition to the server clock.
           Untimed agendas have no server steps: local state only,
           plainly. Server failure keeps the local clock and says
           so; it never blocks voice. */
        if (!s || s.role !== "host" || !s.agenda) {
            return Promise.resolve(null);
        }
        var timed = s.agenda.steps.some(function (st) {
            return st.start != null && st.end != null;
        });
        if (!timed) return Promise.resolve(null);
        var op = effect === "reset" ? "reset"
            : effect === "pause" ? "pause"
            : s.serverClock ? "resume" : "start";
        var extra = op === "start" ? {
            steps: clockStepsMetadata(s),
            start_elapsed: agendaSessionElapsedSec(s) || 0
        } : {};
        return relayClock(s, op, extra).then(function (clock) {
            if (op === "reset") {
                s.serverClock = null;
                s.agendaStartedAt = null;
                s.agendaPausedElapsed = null;
            }
            return clock;
        }).catch(function () {
            s.clockSource = "local";
            status("Server agenda clock unreachable — " +
                "host-device clock kept. It pauses if this " +
                "tab sleeps.", true);
            return null;
        });
    }
    function agendaClockFromVoice(voiceEvent) {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.agenda) return null;
        var t = agendaClockVoice(s, voiceEvent);
        if (!t || !t.ok || t.effect === "noop") return t;
        if (t.effect === "start" || t.effect === "resume") {
            s._agendaClockHostStarted = true;
        }
        relayAgendaClock(s, t.effect);
        renderLive(true);
        return t;
    }
    function resetAgendaClock() {
        var s = ui.session;
        if (!s || !agendaCanFocusRoom(s)) return Promise.resolve(null);
        if (s.role !== "host") {
            return sendCohostIntent("agenda_clock_reset", {});
        }
        if (typeof window !== "undefined" && window.confirm &&
            !window.confirm("Reset the agenda clock to zero? " +
                "The current topic does not move."))
            return Promise.resolve(null);
        var t = agendaClockControl(s, "reset",
            { actor: "host", confirmed: true });
        if (!t.ok) {
            status("Agenda clock reset needs confirmation.", true);
            return Promise.resolve(t);
        }
        s._agendaClockHostStarted = false;
        return relayAgendaClock(s, "reset").then(function () {
            status("Agenda clock reset to zero. Start " +
                "facilitator voice to start it again.");
            renderLive(true);
            return t;
        });
    }
    function focusPreviewedRoomTopic(topicId) {
        var s = ui.session;
        if (!s || !topicId) return Promise.resolve(null);
        if (s.role !== "host" && !isBreakoutFacilitator(s)) {
            if (isCohost(s)) {
                return sendCohostIntent("focus_topic",
                    { topicId: topicId });
            }
            previewAgendaTopic(s, topicId);
            renderLive(true);
            return Promise.resolve(null);
        }
        previewAgendaTopic(s, topicId);
        return focusPreviewedTopic(s, { topicId: topicId })
            .then(function (res) {
                if (res && res.ok) {
                    var stepIndex = agendaStepForTopic(
                        s.agenda, topicId);
                    refreshAgendaTimingPlan(s,
                        { topicId: topicId, stepIndex: stepIndex });
                    if (s.clockSource === "server" &&
                        stepIndex >= 0) {
                        relayClock(s, "goto",
                            { step_index: stepIndex })
                            .catch(function () { return null; });
                    }
                }
                renderLive(true);
                return res;
            });
    }
    /* AI advance gate: forward along the agenda to a topic not
       yet discussed is a proposal, never a move. Same-topic
       sync, returning/meandering to a discussed topic, an
       outside-agenda meander, and the opening surface stay
       free (existing facilitator freedom). */
    function aiAgendaAdvanceProposal(s, topicId, opts) {
        opts = opts || {};
        if (!s || !topicId || opts.hostAuthorized ||
            opts.approvedOutside) return null;
        if (!s.focus || s.focus.topicId === topicId) return null;
        var ids = agendaOrderedTopicIds(s.agenda);
        var from = ids.indexOf(s.focus.topicId);
        var to = ids.indexOf(topicId);
        if (from < 0 || to <= from) return null;
        if ((s.focusHistory || []).indexOf(topicId) >= 0) return null;
        return proposeAgendaAdvance(s, {
            topicId: topicId,
            by: opts.source || "ai",
            reason: opts.reason || "",
            mcpSeq: opts.mcpSeq == null ? null : opts.mcpSeq
        });
    }
    function aiFocusTopic(topicId, opts) {
        opts = opts || {};
        var s = ui.session;
        var proposal = aiAgendaAdvanceProposal(s, topicId, opts);
        if (!proposal) return focusTopic(topicId, opts);
        status("Facilitator proposes moving to " +
            topicLabel(topicId) +
            " — authorize it in Guide → Coming up. " +
            "Nothing has moved.");
        renderLive(true);
        return Promise.resolve({ ok: false, proposed: true,
            needsApproval: true, pending: proposal.pending,
            topicId: topicId });
    }
    function sendAgendaSignal(signal) {
        var s = ui.session;
        if (!s || !signal || !signal.signal) {
            return Promise.resolve(null);
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            recordAgendaSignal(s, s.me, signal);
            renderLive(true);
            return Promise.resolve({ ok: true });
        }
        var group = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var targetId = group ? group.facilitatorId : s.hostId;
        var pub;
        try { pub = directPeer(s, targetId); } catch (_) { pub = null; }
        if (!pub) {
            status("Host phone not reachable for that signal yet.",
                true);
            return Promise.resolve(null);
        }
        return pairwiseKey(s.pair.privateKey, pub).then(function (k) {
            return s.post("agenda-signal", {
                signal: signal.signal,
                direction: signal.direction || 0,
                targetTopicId: signal.targetTopicId || null
            }, targetId, k);
        }).then(function () {
            status("Signalled the host in aggregate — " +
                "no name attached, nothing moved.");
            return { ok: true };
        }).catch(function () {
            status("That signal could not send.", true);
            return null;
        });
    }
    function bringAllLive() {
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        clearAgendaPreview(s);
        if (s.role !== "host" && !isBreakoutFacilitator(s)) {
            if (isCohost(s)) {
                return sendCohostIntent("bring_all_live", {});
            }
            renderLive(true);
            return Promise.resolve(null);
        }
        renderLive(true);
        return s.post("review-live", {
            topicId: s.focus ? s.focus.topicId : null,
            at: Date.now()
        }).then(function () {
            status("Every phone brought back to the live topic.");
            return { ok: true };
        }).catch(function () {
            status("Could not broadcast return-to-live.", true);
            return null;
        });
    }
    function applyReviewNavGesture(control, gesture) {
        var s = ui.session;
        if (!s || !s.focus) return Promise.resolve(null);
        var g = reviewNavGesture({
            control: control, gesture: gesture,
            actor: agendaActorForSession(s),
            orderedIds: reviewDeck(s),
            liveId: s.focus.topicId,
            shownId: displayedTopicId(s),
            clockRunning: agendaClockStateForSession(s)
                .status === "running"
        });
        if (!g.allowed || g.effect === "none") {
            if (g.reason === "at-start") {
                status("Already at the first topic.");
            } else if (g.reason === "at-end") {
                status("Already at the last topic.");
            }
            return Promise.resolve(g);
        }
        if (g.effect === "local-preview") {
            previewAgendaTopic(s, g.targetTopicId);
            renderLive(true);
            return Promise.resolve(g);
        }
        if (g.effect === "return-local") {
            clearAgendaPreview(s);
            renderLive(true);
            return Promise.resolve(g);
        }
        if (g.effect === "aggregate-signal") {
            return sendAgendaSignal(g).then(function () { return g; });
        }
        if (g.effect === "bring-all-live") {
            return bringAllLive().then(function () { return g; });
        }
        if (g.effect === "move-room" && g.targetTopicId) {
            return focusPreviewedRoomTopic(g.targetTopicId)
                .then(function () { return g; });
        }
        return Promise.resolve(g);
    }
    function handleAgendaControlClick(t) {
        var s = ui.session;
        if (!t || !t.matches || !s) return false;
        if (t.matches("[data-room-agenda-focus-room]")) {
            focusPreviewedRoomTopic(
                t.getAttribute("data-room-agenda-focus-room"));
            return true;
        }
        if (t.matches("[data-room-agenda-advance-allow]")) {
            if (s.role === "host" || isBreakoutFacilitator(s)) {
                authorizeAgendaAdvance(s).then(function (res) {
                    if (res && res.ok) {
                        var stepIndex = agendaStepForTopic(
                            s.agenda, res.focus
                                ? res.focus.topicId : null);
                        if (s.clockSource === "server" &&
                            stepIndex >= 0) {
                            relayClock(s, "goto",
                                { step_index: stepIndex })
                                .catch(function () {
                                    return null;
                                });
                        }
                    }
                    renderLive(true);
                });
            } else if (isCohost(s)) {
                sendCohostIntent("agenda_advance_allow", {});
            }
            return true;
        }
        if (t.matches("[data-room-agenda-advance-dismiss]")) {
            if (s.role === "host" || isBreakoutFacilitator(s)) {
                dismissAgendaAdvance(s);
                status("Advance proposal set aside — " +
                    "the room stays on this topic.");
                renderLive(true);
            } else if (isCohost(s)) {
                sendCohostIntent("agenda_advance_dismiss", {});
            }
            return true;
        }
        if (t.matches("[data-room-agenda-clock-reset]")) {
            resetAgendaClock();
            return true;
        }
        if (t.matches("[data-room-agenda-focus]")) {
            /* Row poke: local preview only, host and guest
               alike. Focus room here is the deliberate move. */
            var tid = t.getAttribute("data-room-agenda-focus");
            if (tid) {
                previewAgendaTopic(s, tid);
                status(tid === (s.focus && s.focus.topicId)
                    ? "Back on the live topic here."
                    : "Previewing " + topicLabel(tid) +
                      " on this device only — the room " +
                      "has not moved.");
                renderLive(true);
            }
            return true;
        }
        return false;
    }
    function agendaElapsedSec(s, now) {
        if (!s) return null;
        if (s.agendaPausedElapsed != null) return s.agendaPausedElapsed;
        if (!s.agendaStartedAt) return null;
        return Math.max(0, ((now || Date.now()) - s.agendaStartedAt) / 1000);
    }
    /* Server agenda clock (Jason, 2026-12-19): the relay owns
       timing and step transitions so pacing survives host tab
       sleep/death/leaving. Only step windows + first topic id/label
       per step are registered with the server; everything else
       stays sealed. Host-local timer remains fallback when the
       server clock is unavailable, and the UI names which clock
       is running. Transition sequence dedupes: a phone applies
       each server transition once, so fallback recovery never
       double-moves the room. */
    function serverClockStepAt(steps, elapsed) {
        var idx = -1;
        (steps || []).forEach(function (st, i) {
            if (elapsed >= st.start && elapsed < st.end) idx = i;
            else if (elapsed >= st.end && idx < i) idx = i;
        });
        return idx;
    }
    function clockStepsMetadata(s) {
        return (s.agenda.steps || []).filter(function (st) {
            return st.start != null && st.end != null;
        }).map(function (st) {
            var tid = (st.topicIds || [])[0] || null;
            return { start: st.start, end: st.end, topic_id: tid,
                label: st.activity || (tid ? topicLabel(tid) : "") };
        });
    }
    function relayClock(s, op, extra) {
        return relay(Object.assign({ action: "clock", room: s.code,
            me: s.me, op: op }, extra || {})).then(function (res) {
            if (!res.ok) throw res;
            if (res.clock) applyServerClock(s, res.clock);
            return res.clock;
        });
    }
    function applyServerClock(s, clock) {
        if (!s || !clock) return false;
        s.serverClock = clock;
        s.clockSource = "server";
        if (clock.running) {
            s.agendaStartedAt = Date.now() - clock.elapsed * 1000;
            s.agendaPausedElapsed = null;
        } else {
            s.agendaPausedElapsed = clock.elapsed;
        }
        var seq = Number(clock.transition_seq) || 0;
        if (seq <= (s._clockTransitionApplied || 0)) return true;
        /* Whole-room clock never moves a subgroup's focus; the
           transition stays unapplied until reconvene. */
        if (breakoutActive(s)) return true;
        s._clockTransitionApplied = seq;
        if (clock.topic_id && clock.step_index >= 0 && clock.running
            && (!s.focus || s.focus.stepIndex !== clock.step_index
                || s.focus.topicId !== clock.topic_id)) {
            if (s.role === "host") {
                focusTopic(clock.topic_id,
                    { source: "timer", stepIndex: clock.step_index });
            } else if (s.admitted !== false) {
                /* Every admitted phone converges on the server step
                   even with the host asleep/gone. */
                s.applyFocus({ topicId: clock.topic_id,
                    stepIndex: clock.step_index, seq: s.focusSeq,
                    source: "timer" });
                if (ui.session === s) renderLive(true);
            }
        }
        return true;
    }
    function tickAgendaTimer() {
        var s = ui.session;
        /* Server clock transitions arrive via poll; the local tick
           is fallback only, so recovery never double-moves. */
        if (!s || s.clockSource === "server") return;
        if (s.role !== "host" || !s.agenda || !s.agendaStartedAt || s.agendaPausedElapsed != null) return;
        /* Timer advance only under a clock the host started
           (voice start or explicit start); a boundary under
           any other clock state only proposes. */
        var clockDecision = agendaAdvanceDecision({
            actor: "timer", action: "advance",
            clockRunning: agendaClockStateForSession(s)
                .status === "running" &&
                s._agendaClockHostStarted !== false });
        if (!clockDecision.allowed) return;
        var elapsed = agendaElapsedSec(s);
        var idx = s.agenda.steps.findIndex(function (st) {
            return st.start != null && st.end != null && elapsed >= st.start && elapsed < st.end;
        });
        if (idx < 0) return;
        if (!s.focus || s.focus.stepIndex !== idx) {
            var tid = (s.agenda.steps[idx].topicIds || [])[0];
            if (tid) focusTopic(tid, { source: "timer", stepIndex: idx });
        }
    }

        return {
            agendaCanFocusRoom: agendaCanFocusRoom,
            agendaPreviewOpts: agendaPreviewOpts,
            agendaClockResetHtml: agendaClockResetHtml,
            relayAgendaClock: relayAgendaClock,
            agendaClockFromVoice: agendaClockFromVoice,
            resetAgendaClock: resetAgendaClock,
            focusPreviewedRoomTopic: focusPreviewedRoomTopic,
            aiAgendaAdvanceProposal: aiAgendaAdvanceProposal,
            aiFocusTopic: aiFocusTopic,
            sendAgendaSignal: sendAgendaSignal,
            bringAllLive: bringAllLive,
            applyReviewNavGesture: applyReviewNavGesture,
            handleAgendaControlClick: handleAgendaControlClick,
            agendaElapsedSec: agendaElapsedSec,
            serverClockStepAt: serverClockStepAt,
            clockStepsMetadata: clockStepsMetadata,
            relayClock: relayClock,
            applyServerClock: applyServerClock,
            tickAgendaTimer: tickAgendaTimer
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_PLAY = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_PLAY = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
