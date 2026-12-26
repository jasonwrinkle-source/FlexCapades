/* ================================================================
   10h14-sentinel-agenda-play.js — Session room, Phase 3 seam 6
   (2026-12-22): play-by-play integration — preview, agenda
   clock relay/reset, facilitator advance, host suggestion,
   agenda signals, review nav gestures, server clock apply,
   agenda timer tick — extracted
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
        var breakoutActive = deps.breakoutActive;
        var clearAgendaPreview = deps.clearAgendaPreview;
        var directPeer = deps.directPeer;
        var displayedTopicId = deps.displayedTopicId;
        var focusTopic = deps.focusTopic;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isCohost = deps.isCohost;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var pairwiseKey = deps.pairwiseKey;
        var previewAgendaTopic = deps.previewAgendaTopic;
        var sendNudge = deps.sendNudge;
        var recordAgendaSignal = deps.recordAgendaSignal;
        var reviewDeck = deps.reviewDeck;
        var reviewNavGesture = deps.reviewNavGesture;
        var sendCohostIntent = deps.sendCohostIntent;
        var tallyAgendaSignals = deps.tallyAgendaSignals;
        var topicLabel = deps.topicLabel;
        var relay = deps.relay;

    /* ---------- play-by-play integration (Jason, 2026-12-21;
       authority superseded 2026-12-25) ----------
       Row poke previews locally for everyone. The facilitator
       controls the agenda: its advance moves every seat at
       once, host view included, with no host-approval step.
       The host only suggests a move (long-press Previous/Next
       sends the suggestion to the facilitator). Audience
       long-press is an aggregate signal sealed to the host,
       never a move. Playback/agenda clock are cued: pasting
       the facilitator prompt / facilitator bind starts them,
       no extra Start press; Stop pauses. */
    function agendaIsHostActor(s) {
        return agendaActorKind(agendaActorForSession(s)) === "host";
    }
    /* Consistent step numbering (items 21-22, 2026-12-25):
       every live focus carries its agenda step number, even
       when the topic sits outside the agenda topic list, so
       host and phones never drift into an unnumbered view. */
    function agendaStepLabel(s) {
        if (!s || !s.focus || !s.agenda) return "";
        var steps = s.agenda.steps || [];
        var topicIds = s.agenda.topicIds || [];
        var stepIndex = Number.isInteger(s.focus.stepIndex)
            ? s.focus.stepIndex
            : agendaStepForTopic(s.agenda, s.focus.topicId);
        var parts = [];
        if (stepIndex >= 0 && steps.length) {
            parts.push("step " + (stepIndex + 1) + " of " +
                steps.length);
        }
        var at = topicIds.indexOf(s.focus.topicId);
        if (at >= 0) {
            parts.push("topic " + (at + 1) + " of " +
                topicIds.length);
        } else if (parts.length) {
            parts.push("outside the agenda topics");
        }
        return parts.join(", ");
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
            canFocusRoom: false,
            canSuggestMove: agendaIsHostActor(s),
            elapsedSec: elapsed,
            sessionLengthSec: s.agendaSessionLengthSec || total,
            signalTally: (s.role === "host" ||
                isBreakoutFacilitator(s))
                ? tallyAgendaSignals(s.agendaSignals || {}) : null,
            stepLabel: agendaStepLabel(s)
        };
    }
    function agendaClockResetHtml(s) {
        if (!s || !s.agenda ||
                (s.role !== "host" && !isCohost(s))) return "";
        var clock = agendaClockStateForSession(s);
        var toggleLabel = clock.status === "running"
            ? "Stop clock" : clock.status === "paused"
            ? "Resume clock" : "Start clock";
        return '<div class="safety-row" data-room-agenda-clock-row>' +
            '<span class="safety-hint" data-room-agenda-clock-state>' +
            "Agenda clock: " + esc(clock.status) +
            (clock.status === "idle"
                ? " — starts when the facilitator prompt is " +
                  "pasted and the facilitator binds" : "") +
            "</span>" +
            '<button type="button" class="action-btn" ' +
            'data-room-agenda-clock-toggle ' +
            'data-ui-tooltip="Stop pauses the agenda clock and ' +
            'guide playback; Resume continues where it stopped. ' +
            'The clock starts on its own when the facilitator ' +
            'binds — no extra Start press.">' +
            toggleLabel + "</button>" +
            '<button type="button" class="action-btn" ' +
            'data-room-agenda-clock-reset ' +
            'data-ui-tooltip="Reset the agenda clock to zero. ' +
            'Reset asks first and never moves the topic.">' +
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
    /* Facilitator-bind cue (item 24, Jason 2026-12-25):
       pasting the facilitator prompt is the cue to go. The
       host phone detects the bind (poll bound_clients / first
       facilitator event) and starts the agenda/scene clock
       and any queued guide playback then — no extra button.
       Starts only from idle, so a deliberate Stop is never
       undone by a later poll. */
    function cueFacilitatorBind(source) {
      try {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.agenda) return null;
        var clock = agendaClockStateForSession(s);
        if (clock.status !== "idle") return null;
        var t = agendaClockControl(s, "start", { actor: "host" });
        if (!t || !t.ok) return t;
        s._agendaClockHostStarted = true;
        s._facilitatorBindCuedAt = Date.now();
        relayAgendaClock(s, t.effect);
        try {
            if (typeof window !== "undefined" && window.SX &&
                    typeof window.SX.sxStartGuidePlayback === "function")
                window.SX.sxStartGuidePlayback(source || "facilitator-bind");
        } catch (e) { /* guide playback is best-effort beside the clock */ }
        status("Facilitator bound — agenda clock running. " +
            "Stop pauses it.");
        renderLive(true);
        return t;
      } catch (e) {
        /* The cue must never block the facilitator event
           that proved the bind. */
        return null;
      }
    }
    function toggleAgendaClock() {
        var s = ui.session;
        if (!s || !agendaIsHostActor(s)) return Promise.resolve(null);
        if (s.role !== "host" && !isBreakoutFacilitator(s)) {
            return sendCohostIntent("agenda_clock_toggle", {});
        }
        var clock = agendaClockStateForSession(s);
        var action = clock.status === "running" ? "pause" : "start";
        var t = agendaClockControl(s, action, { actor: "host" });
        if (!t || !t.ok) return Promise.resolve(t);
        if (action === "pause") {
            try {
                if (typeof window !== "undefined" && window.SX &&
                        typeof window.SX.sxPauseGuideIfRunning === "function")
                    window.SX.sxPauseGuideIfRunning();
            } catch (e) { /* clock pause stands alone */ }
            status("Agenda clock stopped — paused where it was. " +
                "Resume continues it.");
        } else {
            s._agendaClockHostStarted = true;
            try {
                if (typeof window !== "undefined" && window.SX &&
                        typeof window.SX.sxStartGuidePlayback === "function")
                    window.SX.sxStartGuidePlayback("clock-resume");
            } catch (e) { /* clock resume stands alone */ }
            status("Agenda clock running.");
        }
        return relayAgendaClock(s, t.effect).then(function () {
            renderLive(true);
            return t;
        });
    }
    function pauseAgendaClock() {
        var s = ui.session;
        if (!s || agendaClockStateForSession(s).status !== "running")
            return Promise.resolve(null);
        return toggleAgendaClock();
    }
    function resetAgendaClock() {
        var s = ui.session;
        if (!s || !agendaIsHostActor(s)) return Promise.resolve(null);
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
        s._facilitatorBindCuedAt = null;
        return relayAgendaClock(s, "reset").then(function () {
            status("Agenda clock reset to zero. It starts again " +
                "when the facilitator binds, or with Start clock.");
            renderLive(true);
            return t;
        });
    }
    /* Host suggestion (item 23): long-press Previous/Next (or
       a previewed row's Suggest) sends the suggested topic to
       the facilitator through the existing suggest-topic
       nudge channel. Nothing moves here; the facilitator
       decides and its show_topic moves every seat. */
    function suggestTopicToFacilitator(topicId) {
        var s = ui.session;
        if (!s || !topicId) return Promise.resolve(null);
        if (!agendaIsHostActor(s)) {
            previewAgendaTopic(s, topicId);
            renderLive(true);
            return Promise.resolve({ ok: false, suggested: false,
                error: "host-suggestion-only" });
        }
        var label = topicLabel(topicId);
        var done = function (res) {
            status("Suggested to the facilitator: " + label +
                ". Nothing has moved — the facilitator decides.");
            renderLive(true);
            return { ok: !!(res && res.ok), suggested: true,
                topicId: topicId };
        };
        if (typeof sendNudge === "function") {
            return Promise.resolve(sendNudge("topic", topicId,
                { hostSuggestion: true })).then(done);
        }
        recordAgendaSignal(s, s.me, { signal: "suggest-topic",
            direction: 0, targetTopicId: topicId });
        return Promise.resolve(done({ ok: true }));
    }
    /* Facilitator advance (item 23): immediate, every seat.
       focusTopic applies on the host device and broadcasts
       sealed to every admitted phone, so host and phones land
       on the same numbered step together. */
    function aiFocusTopic(topicId, opts) {
        opts = opts || {};
        return Promise.resolve(focusTopic(topicId, opts))
            .then(function (res) {
                if (res && res.ok) renderLive(true);
                return res;
            });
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
        /* Long-press suggestion targets the agenda-adjacent
           topic (next/previous step), tap review walks the
           local review deck. */
        var agendaIds = agendaOrderedTopicIds(s.agenda);
        var g = reviewNavGesture({
            control: control, gesture: gesture,
            actor: agendaActorForSession(s),
            orderedIds: gesture === "long-press" && agendaIds.length
                ? agendaIds : reviewDeck(s),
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
        if (g.effect === "suggest" && g.targetTopicId) {
            return suggestTopicToFacilitator(g.targetTopicId)
                .then(function () { return g; });
        }
        if (g.effect === "move-room" && g.targetTopicId) {
            return aiFocusTopic(g.targetTopicId,
                { source: "facilitator" })
                .then(function () { return g; });
        }
        return Promise.resolve(g);
    }
    function handleAgendaControlClick(t) {
        var s = ui.session;
        if (!t || !t.matches || !s) return false;
        if (t.matches("[data-room-agenda-suggest-topic]")) {
            suggestTopicToFacilitator(
                t.getAttribute("data-room-agenda-suggest-topic"));
            return true;
        }
        if (t.matches("[data-room-agenda-clock-toggle]")) {
            toggleAgendaClock();
            return true;
        }
        if (t.matches("[data-room-agenda-clock-reset]")) {
            resetAgendaClock();
            return true;
        }
        if (t.matches("[data-room-agenda-focus]")) {
            /* Row poke: local preview only, host and guest
               alike. The facilitator moves the room; the host
               suggests by long-pressing Previous/Next. */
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
        /* Timer advance only under the running agenda clock
           (cued at facilitator bind); a stopped clock's
           boundary does not move the room. */
        var clockDecision = agendaAdvanceDecision({
            actor: "timer", action: "advance",
            clockRunning: agendaClockStateForSession(s)
                .status === "running" });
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
            agendaIsHostActor: agendaIsHostActor,
            agendaStepLabel: agendaStepLabel,
            agendaPreviewOpts: agendaPreviewOpts,
            agendaClockResetHtml: agendaClockResetHtml,
            relayAgendaClock: relayAgendaClock,
            agendaClockFromVoice: agendaClockFromVoice,
            cueFacilitatorBind: cueFacilitatorBind,
            toggleAgendaClock: toggleAgendaClock,
            pauseAgendaClock: pauseAgendaClock,
            resetAgendaClock: resetAgendaClock,
            suggestTopicToFacilitator: suggestTopicToFacilitator,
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
