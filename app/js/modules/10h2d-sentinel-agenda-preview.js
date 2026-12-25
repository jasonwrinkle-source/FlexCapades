/* ================================================================
   10h2d-sentinel-agenda-preview.js — Session room, verbatim split batch (2026-12-22):
   proposed topics + local preview + advance proposals.
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ackMcpEvent = deps.ackMcpEvent,
            breakoutActive = deps.breakoutActive,
            broadcastFocus = deps.broadcastFocus,
            esc = deps.esc,
            focusTopic = deps.focusTopic,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            isCohost = deps.isCohost,
            isMapTopic = deps.isMapTopic,
            ownBreakoutGroup = deps.ownBreakoutGroup,
            renderLive = deps.renderLive,
            status = deps.status,
            ui = deps.ui,
            agendaStepForTopic = deps.agendaStepForTopic,
            agendaTimingPlan = deps.agendaTimingPlan,
            reallocateAgendaTimings = deps.reallocateAgendaTimings,
            agendaSessionElapsedSec = deps.agendaSessionElapsedSec,
            agendaActorKind = deps.agendaActorKind,
            agendaClockStateForSession = deps.agendaClockStateForSession,
            agendaAdvanceDecision = deps.agendaAdvanceDecision,
            reviewNavGestureHints = deps.reviewNavGestureHints,
            tallyAgendaSignals = deps.tallyAgendaSignals;

    function registerProposedTopic(raw) {
        var rec = null;
        try {
            if (window.SX && typeof window.SX.sxRegisterRoomTopic === "function") {
                rec = window.SX.sxRegisterRoomTopic(raw);
            }
        } catch (e) { rec = null; }
        var s = ui.session;
        if (rec && s) s.proposedTopics[rec.id] = rec;
        return rec;
    }
    function proposedTopicRecord(topicId) {
        var s = ui.session;
        if (s && s.proposedTopics && s.proposedTopics[topicId]) return s.proposedTopics[topicId];
        try {
            return window.SX && typeof window.SX.sxLocalTopicRecord === "function"
                ? window.SX.sxLocalTopicRecord(topicId) : null;
        } catch (e) { return null; }
    }
    /* Local placard review (Jason 2026-12-19): swipe through
       historical/proposed placards on THIS device only. Review
       never changes room focus and never broadcasts. Every live
       transition returns everyone to the new live topic;
       unfinished edits (ratings already write on drag) and
       pending ghosts (per-topic, untouched by navigation) are
       preserved, so a ghost can be reviewed at leisure. */
    function reviewDeck(s) {
        if (!s) return [];
        var seen = {}, deck = [];
        function add(tid) {
            if (tid && !seen[tid]) { seen[tid] = true; deck.push(tid); }
        }
        (s.focusHistory || []).forEach(add);
        if (s.focus) add(s.focus.topicId);
        (s.questions || []).forEach(function (q) { add(q && q.id); });
        Object.keys(s.proposedTopics || {}).forEach(add);
        return deck;
    }
    function isAgendaTopic(s, topicId) {
        return !!(s && s.agenda &&
            (s.agenda.topicIds || []).indexOf(topicId) >= 0);
    }
    function displayedTopicId(s) {
        if (!s) return null;
        /* Coming up preview (2026-12-21): an agenda topic nobody
           has visited yet still previews locally. */
        if (s.agendaPreview && s.agendaPreview.topicId &&
            (!s.focus || s.agendaPreview.topicId !== s.focus.topicId) &&
            (isAgendaTopic(s, s.agendaPreview.topicId) ||
             reviewDeck(s).indexOf(s.agendaPreview.topicId) >= 0 ||
             isMapTopic(s.agendaPreview.topicId)))
            return s.agendaPreview.topicId;
        if (s.localReviewTopicId && (reviewDeck(s).indexOf(s.localReviewTopicId) >= 0 ||
            isAgendaTopic(s, s.localReviewTopicId) ||
            isMapTopic(s.localReviewTopicId)))
            return s.localReviewTopicId;
        return s.focus ? s.focus.topicId : null;
    }
    function setLocalReview(s, topicId) {
        if (!s) return null;
        if (!topicId || (s.focus && topicId === s.focus.topicId)) {
            s.localReviewTopicId = null;
            s.agendaPreview = null;
        } else if (reviewDeck(s).indexOf(topicId) >= 0 ||
            isAgendaTopic(s, topicId) || isMapTopic(topicId)) {
            s.localReviewTopicId = topicId;
        }
        return displayedTopicId(s);
    }
    function stepLocalReview(s, dir) {
        var deck = reviewDeck(s);
        if (!deck.length) return null;
        var cur = displayedTopicId(s);
        var idx = deck.indexOf(cur);
        if (idx < 0) idx = s.focus ? deck.indexOf(s.focus.topicId) : 0;
        var next = Math.max(0, Math.min(deck.length - 1, idx + (dir || 1)));
        return setLocalReview(s, deck[next]);
    }
    /* Play-by-play preview vs Focus (Jason, 2026-12-21): poking a
       Coming up row — host or audience — previews on this device
       only and never spoils/moves the room. The deliberate Focus
       action on the previewed topic broadcasts and reallocates
       the remaining timings. */
    function agendaActorForSession(s) {
        if (!s) return "audience";
        if (s.role === "host") return "host";
        if (typeof isCohost === "function" && isCohost(s)) return "cohost";
        if (typeof isBreakoutFacilitator === "function" &&
            isBreakoutFacilitator(s)) return "host";
        return "audience";
    }
    function agendaPreviewState(s) {
        var liveId = s && s.focus ? s.focus.topicId : null;
        var previewId = s && s.agendaPreview
            ? s.agendaPreview.topicId : null;
        if (!previewId || previewId === liveId) previewId = null;
        return { previewing: !!previewId, topicId: previewId,
            liveTopicId: liveId,
            stepIndex: previewId
                ? agendaStepForTopic(s.agenda, previewId) : -1,
            canFocusRoom: !!previewId &&
                agendaActorKind(agendaActorForSession(s)) === "host" };
    }
    function previewAgendaTopic(s, topicId) {
        if (!s || !topicId) return agendaPreviewState(s);
        if (s.focus && topicId === s.focus.topicId) {
            s.agendaPreview = null;
            setLocalReview(s, null);
            return agendaPreviewState(s);
        }
        s.agendaPreview = { topicId: topicId,
            stepIndex: agendaStepForTopic(s.agenda, topicId),
            at: Date.now() };
        /* Local review deck may not carry an agenda topic nobody
           has visited yet; displayedTopicId also accepts map
           topics, and the preview record itself is the state 10h
           renders from either way. */
        setLocalReview(s, topicId);
        if (displayedTopicId(s) !== topicId) {
            s.localReviewTopicId = topicId;
        }
        return agendaPreviewState(s);
    }
    function clearAgendaPreview(s) {
        if (!s) return agendaPreviewState(s);
        s.agendaPreview = null;
        setLocalReview(s, null);
        return agendaPreviewState(s);
    }
    function refreshAgendaTimingPlan(s, focus, opts) {
        if (!s || !s.agenda) return null;
        opts = opts || {};
        var plan = reallocateAgendaTimings(s.agenda, {
            currentTopicId: focus ? focus.topicId
                : s.focus ? s.focus.topicId : null,
            currentStepIndex: focus && Number.isInteger(focus.stepIndex)
                ? focus.stepIndex : undefined,
            elapsedSec: opts.elapsedSec != null ? opts.elapsedSec
                : agendaSessionElapsedSec(s),
            sessionLengthSec: opts.sessionLengthSec != null
                ? opts.sessionLengthSec : s.agendaSessionLengthSec
        });
        s.agendaTimingPlan = plan;
        return plan;
    }
    function focusPreviewedTopic(s, opts) {
        opts = opts || {};
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        var topicId = opts.topicId ||
            (s.agendaPreview && s.agendaPreview.topicId) || null;
        if (!topicId) {
            return Promise.resolve({ ok: false, error: "no-preview" });
        }
        var decision = agendaAdvanceDecision({
            actor: opts.actor || agendaActorForSession(s),
            action: "focus", gesture: opts.gesture || "button",
            hostAuthorized: opts.hostAuthorized,
            clockRunning: agendaClockStateForSession(s).status === "running"
        });
        if (decision.effect === "propose") {
            var pending = proposeAgendaAdvance(s, {
                topicId: topicId, by: opts.actor || "ai",
                reason: opts.reason || "",
                mcpSeq: opts.mcpSeq == null ? null : opts.mcpSeq });
            return Promise.resolve({ ok: false, proposed: true,
                decision: decision, pending: pending.pending });
        }
        if (!decision.allowed || decision.effect !== "move-room") {
            return Promise.resolve({ ok: false, decision: decision,
                error: decision.reason });
        }
        var stepIndex = agendaStepForTopic(s.agenda, topicId);
        var plan = refreshAgendaTimingPlan(s,
            { topicId: topicId, stepIndex: stepIndex }, opts);
        if (typeof focusTopic !== "function") {
            return Promise.resolve({ ok: false, decision: decision,
                plan: plan, error: "focus-unavailable" });
        }
        return Promise.resolve(focusTopic(topicId, {
            source: opts.source || "host", stepIndex: stepIndex,
            hostOverride: true
        })).then(function (res) {
            var ok = !res || res.ok !== false;
            if (ok) {
                s.agendaPreview = null;
                if (s.pendingAgendaAdvance &&
                    s.pendingAgendaAdvance.topicId === topicId) {
                    s.pendingAgendaAdvance = null;
                }
            }
            return { ok: ok, decision: decision, plan: plan, focus: res };
        });
    }
    /* AI advance proposal: stored, never applied, until the host
       authorizes (or dismisses). One pending proposal at a time;
       a newer one replaces it and says so. */
    function proposeAgendaAdvance(s, proposal) {
        proposal = proposal || {};
        if (!s || !proposal.topicId) {
            return { ok: false, error: "no-topic" };
        }
        var replaced = !!(s.pendingAgendaAdvance &&
            s.pendingAgendaAdvance.topicId !== proposal.topicId);
        s.pendingAgendaAdvance = {
            topicId: proposal.topicId,
            stepIndex: agendaStepForTopic(s.agenda, proposal.topicId),
            by: proposal.by || "ai",
            reason: String(proposal.reason || "").slice(0, 200),
            /* Bug 13 (2026-12-25): the MCP seq rides the proposal
               so authorize/dismiss can ack the ORIGINAL show_topic
               event; without it that event stayed undecided (or,
               before this fix, was acked as a bare reject). */
            mcpSeq: proposal.mcpSeq == null ? null : proposal.mcpSeq,
            at: Date.now() };
        return { ok: true, proposed: true, replaced: replaced,
            pending: s.pendingAgendaAdvance,
            decision: agendaAdvanceDecision({
                actor: proposal.by || "ai", action: "advance",
                gesture: proposal.gesture || "button" }) };
    }
    function authorizeAgendaAdvance(s, opts) {
        opts = opts || {};
        if (!s || !s.pendingAgendaAdvance) {
            return Promise.resolve({ ok: false, error: "no-proposal" });
        }
        if (agendaActorKind(opts.actor ||
                agendaActorForSession(s)) !== "host") {
            return Promise.resolve({ ok: false,
                error: "host-authorization-required" });
        }
        var topicId = s.pendingAgendaAdvance.topicId;
        var mcpSeq = s.pendingAgendaAdvance.mcpSeq;
        return focusPreviewedTopic(s, Object.assign({}, opts, {
            topicId: topicId, actor: opts.actor || "host",
            hostAuthorized: true, source: opts.source || "host" }))
            .then(function (res) {
                /* Final ack for the original show_topic seq, so
                   room_sync flips pending_host_authorization to
                   confirmed (or rejected with the reason). */
                if (mcpSeq != null && typeof ackMcpEvent === "function") {
                    ackMcpEvent(mcpSeq, res && res.ok ? "applied"
                        : "rejected-" + ((res && res.error) ||
                            "advance-failed"));
                }
                return res;
            });
    }
    function dismissAgendaAdvance(s, opts) {
        opts = opts || {};
        if (!s || !s.pendingAgendaAdvance) return { ok: false };
        if (agendaActorKind(opts.actor ||
                agendaActorForSession(s)) !== "host") {
            return { ok: false, error: "host-authorization-required" };
        }
        var dismissed = s.pendingAgendaAdvance;
        s.pendingAgendaAdvance = null;
        if (dismissed.mcpSeq != null &&
                typeof ackMcpEvent === "function") {
            ackMcpEvent(dismissed.mcpSeq,
                "rejected-host-dismissed-advance");
        }
        return { ok: true, dismissed: dismissed };
    }
    function recordAgendaSignal(s, seatId, signal) {
        if (!s || !seatId || !signal) return tallyAgendaSignals({});
        s.agendaSignals = s.agendaSignals || {};
        s.agendaSignals[seatId] = {
            signal: signal.signal || signal,
            direction: signal.direction || 0,
            targetTopicId: signal.targetTopicId || null,
            at: Date.now() };
        return tallyAgendaSignals(s.agendaSignals);
    }
    function noteLiveFocus(s, focus) {
        if (!s || !focus || !focus.topicId) return;
        var prev = s.focus;
        var transition = !prev || prev.topicId !== focus.topicId ||
            (Number.isFinite(Number(focus.seq)) && Number(focus.seq) > Number(prev.seq || 0));
        s.focusHistory = s.focusHistory || [];
        if (s.focusHistory[s.focusHistory.length - 1] !== focus.topicId)
            s.focusHistory.push(focus.topicId);
        /* Live transition returns everyone to the new live topic.
           Ghost proposals and adjusted ghosts are per-topic and
           deliberately NOT cleared here. */
        if (transition) {
            s.localReviewTopicId = null;
            s.agendaPreview = null;
            if (s.pendingAgendaAdvance &&
                s.pendingAgendaAdvance.topicId === focus.topicId) {
                s.pendingAgendaAdvance = null;
            }
            /* Clock not blind (2026-12-21): whoever moved the
               room — host Focus, facilitator/Steward meander,
               timer — remaining phase/topic estimates reallocate
               around where the room actually is now. */
            refreshAgendaTimingPlan(s, focus);
            // Hypermap follows the talked-about topic (Jason,
            // 2026-12-19): select its branch on every participant's
            // map, camera untouched. Best-effort; widget sync is
            // unaffected if the map is not painted.
            try {
                if (window.SX && typeof window.SX.sxSelectMapTopic === "function")
                    window.SX.sxSelectMapTopic(focus.topicId);
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2517", e); }
        }
    }
    function reviewNavHtml(s, shownId, opts) {
        var deck = reviewDeck(s);
        if (!s || !s.focus || deck.length < 2 || !shownId) return "";
        var idx = deck.indexOf(shownId);
        var reviewing = shownId !== s.focus.topicId;
        /* Three-layer gestures (2026-12-21): same buttons, tap =
           local review, long-press = host decree / audience
           aggregate. Tooltip names the layer; the press-fill span
           is what 10h animates while a long-press charges. */
        var hints = reviewNavGestureHints(
            (opts && opts.actor) || agendaActorForSession(s));
        var fill = '<span data-room-press-fill aria-hidden="true"></span>';
        /* A button disables only when neither layer can act:
           tap steps from the shown placard, long-press decrees/
           signals from the live one. */
        var liveIdx = deck.indexOf(s.focus.topicId);
        var prevOff = idx <= 0 && liveIdx <= 0;
        var nextOff = idx >= deck.length - 1 &&
            liveIdx >= deck.length - 1;
        return '<div data-room-review-nav class="safety-row" style="flex-wrap:nowrap;align-items:center" aria-label="Local placard review">' +
            /* Order Previous, Next, Return to Live (Jason,
               2026-12-21): Return used to appear between Prev
               and Next only while reviewing, so Next jumped
               sideways at the first step away from live.
               Return now sits last and stays rendered
               (disabled at live) so nothing moves. */
            '<button type="button" class="action-btn" data-room-review-prev' +
            (prevOff ? " disabled" : "") +
            ' title="' + esc(hints.previous) + '"' +
            ' aria-label="Previous placard (local review)">' +
            fill + '‹ Previous</button>' +
            '<button type="button" class="action-btn" data-room-review-next' +
            (nextOff ? " disabled" : "") +
            ' title="' + esc(hints.next) + '"' +
            ' aria-label="Next placard (local review)">' +
            fill + 'Next ›</button>' +
            /* Morphs to the Live state when live (Jason,
               2026-12-21): same slot, label says where you
               are; reviewing turns it into the way back. */
            '<button type="button" class="action-btn' +
            (reviewing ? " primary" : "") +
            /* Fixed small width, Return then Live (Jason,
               2026-12-21): the morph must not resize the nav. */
            '" style="width:76px;flex:0 0 76px;text-align:center" ' +
            'data-room-review-live data-room-review-state-btn="' +
            (reviewing ? "return" : "live") + '"' +
            (reviewing
                ? ' aria-label="Return to Live"'
                : " disabled aria-current=\"true\"") +
            ' title="' + esc(hints.returnLive) + '">' + fill +
            (reviewing ? "Return" : "\u25cf Live") +
            '</button>' +
            '<span class="safety-hint" data-room-review-state>' +
            (reviewing ? "Reviewing locally · " : "") +
            "(" + (idx + 1) + " of " + deck.length + ")</span></div>";
    }
    function proposedTopicPanelHtml(s, topicId) {
        var rec = proposedTopicRecord(topicId);
        if (!rec) return "";
        var promoted = false;
        try { promoted = !!(window.SX && window.SX.sxIsPromotedLocalTopic(topicId)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2545", e); }
        return '<section data-room-proposed-topic style="border:1px solid #7c3aed;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint"><strong>' + (promoted ? "Your topic (yours)" : "Proposed in this room") +
            '</strong> — ' + esc(rec.question) + '</p>' +
            (rec.provenance && rec.provenance.why
                ? '<p class="safety-hint">Why it is new: ' + esc(rec.provenance.why) + '</p>' : "") +
            '<div class="safety-row">' +
            (promoted ? '<span class="safety-hint">Kept in your local skin, marked yours.</span>'
                : '<button type="button" class="action-btn" data-room-promote-topic>Keep in my map</button>') +
            (((s.role === "host" || isBreakoutFacilitator(s)) && s.focus && s.focus.topicId === topicId)
                ? '<button type="button" class="action-btn" data-room-veto-topic>Veto topic</button>' : "") +
            '</div></section>';
    }
    function promoteCurrentProposedTopic() {
        var s = ui.session;
        if (!s || !s.focus) return;
        var rec = proposedTopicRecord(s.focus.topicId);
        if (!rec || !window.SX || typeof window.SX.sxPromoteLocalTopic !== "function") return;
        var candidates = [];
        try { candidates = window.SX.sxLocalDedupCandidates(rec) || []; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2564", e); }
        if (candidates.length && typeof window.confirm === "function") {
            var top = candidates[0];
            var keep = window.confirm("This looks like “" + top.name + "”" +
                (top.local ? " (already in your local skin)" : " on this map") +
                ". Keep the proposed topic as its own topic in your map anyway? " +
                "Cancel to merge into “" + top.name + "” instead — merging never moves or reinterprets your rating; you re-rate there yourself.");
            if (!keep) {
                var merged = window.SX.sxPromoteLocalTopic(rec.id, { mergeInto: top.id });
                status(merged && merged.ok
                    ? "Merged into “" + top.name + "”. Your rating was not moved; rate there yourself."
                    : "Merge failed; the proposed topic is still in the room.", !(merged && merged.ok));
                renderLive(true);
                return;
            }
        }
        var res = window.SX.sxPromoteLocalTopic(rec.id, {});
        status(res && res.ok
            ? "Kept in your local skin, marked yours. Your rating on it carries with it."
            : "Could not keep that topic on this device.", !(res && res.ok));
        renderLive(true);
    }
    function vetoCurrentProposedTopic() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !s.focus) return Promise.resolve(null);
        var rec = proposedTopicRecord(s.focus.topicId);
        if (!rec) return Promise.resolve(null);
        var vetoedId = rec.id;
        var mcpSeq = s._proposedTopicSeq && s._proposedTopicSeq[vetoedId];
        var prev = s.previousFocus;
        delete s.proposedTopics[vetoedId];
        s.questions = (s.questions || []).filter(function (q) { return q.id !== vetoedId; });
        if (s.agenda && s.agenda.topicIds) {
            s.agenda.topicIds = s.agenda.topicIds.filter(function (t) { return t !== vetoedId; });
        }
        if (s.ghostProposals) delete s.ghostProposals[vetoedId];
        status("Proposed topic vetoed: " + rec.name + ". Phones return to the previous topic.");
        var done = function () {
            if (mcpSeq != null) ackMcpEvent(mcpSeq, "rejected-by-host-veto");
            renderLive(true);
        };
        if (prev && prev.topicId && prev.topicId !== vetoedId && isMapTopic(prev.topicId)) {
            return focusTopic(prev.topicId, { source: "host", stepIndex: prev.stepIndex })
                .then(function (res) {
                    // Tell guests the veto explicitly too, so a
                    // phone that missed the focus still drops it.
                    return broadcastFocus(s.focus, { vetoedTopicId: vetoedId })
                        .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2611", e); }).then(function () { done(); return res; });
                });
        }
        s.focus = null;
        return (breakoutActive(s) && isBreakoutFacilitator(s)
            ? s.post("breakout", { action: "focus",
                groupId: ownBreakoutGroup(s).id, focus: null,
                agenda: s.agenda, questions: s.questions,
                vetoedTopicId: vetoedId,
                proposedTopics: Object.values(s.proposedTopics) })
            : s.post("focus", { focus: null, agenda: s.agenda, questions: s.questions,
                vetoedTopicId: vetoedId, proposedTopics: Object.values(s.proposedTopics) }))
            .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2623", e); }).then(function () { done(); return { ok: true }; });
    }
        return {
        registerProposedTopic: registerProposedTopic, proposedTopicRecord: proposedTopicRecord,
            reviewDeck: reviewDeck, isAgendaTopic: isAgendaTopic,
            displayedTopicId: displayedTopicId, setLocalReview: setLocalReview,
            stepLocalReview: stepLocalReview, agendaActorForSession: agendaActorForSession,
            agendaPreviewState: agendaPreviewState, previewAgendaTopic: previewAgendaTopic,
            clearAgendaPreview: clearAgendaPreview,
            refreshAgendaTimingPlan: refreshAgendaTimingPlan,
            focusPreviewedTopic: focusPreviewedTopic, proposeAgendaAdvance: proposeAgendaAdvance,
            authorizeAgendaAdvance: authorizeAgendaAdvance,
            dismissAgendaAdvance: dismissAgendaAdvance, recordAgendaSignal: recordAgendaSignal,
            noteLiveFocus: noteLiveFocus, reviewNavHtml: reviewNavHtml,
            proposedTopicPanelHtml: proposedTopicPanelHtml,
            promoteCurrentProposedTopic: promoteCurrentProposedTopic,
            vetoCurrentProposedTopic: vetoCurrentProposedTopic
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_PREVIEW = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_PREVIEW = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
