/* ================================================================
   10h49-sentinel-focus-advance.js — Session room, Phase 3 seam
   (Focus/advance, member removal, room window, close/leave, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ackMcpEvent = deps.ackMcpEvent;
        var agendaQuestions = deps.agendaQuestions;
        var agendaStepForTopic = deps.agendaStepForTopic;
        var applyHostAssignment = deps.applyHostAssignment;
        var bindAgendaToRoom = deps.bindAgendaToRoom;
        var breakoutActive = deps.breakoutActive;
        var clearActiveRoom = deps.clearActiveRoom;
        var clearMcpBinding = deps.clearMcpBinding;
        var cloneJson = deps.cloneJson;
        var closeMcpBindingServer = deps.closeMcpBindingServer;
        var convLedger = deps.convLedger;
        var convRecord = deps.convRecord;
        var endPrivateSession = deps.endPrivateSession;
        var ensureForeignTopic = deps.ensureForeignTopic;
        var foreignTopicRecord = deps.foreignTopicRecord;
        var forwardConfigToMcp = deps.forwardConfigToMcp;
        var handleFloorIntent = deps.handleFloorIntent;
        var hostAssignmentOf = deps.hostAssignmentOf;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isCohost = deps.isCohost;
        var isMapTopic = deps.isMapTopic;
        var ixReset = deps.ixReset;
        var leftRoomCode = deps.leftRoomCode;
        var loadPreregistered = deps.loadPreregistered;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var markRoomCapRemoved = deps.markRoomCapRemoved;
        var normalizeAgenda = deps.normalizeAgenda;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var proposedTopicRecord = deps.proposedTopicRecord;
        var publicExpectedGroup = deps.publicExpectedGroup;
        var refreshExpectedGroupToRoom = deps.refreshExpectedGroupToRoom;
        var refreshRoomCap = deps.refreshRoomCap;
        var relay = deps.relay;
        var relayClock = deps.relayClock;
        var renderLive = deps.renderLive;
        var roomCapFreemium = deps.roomCapFreemium;
        var roomSkin = deps.roomSkin;
        var savePreregistered = deps.savePreregistered;
        var stagedEntryCapKey = deps.stagedEntryCapKey;
        var status = deps.status;
        var stopMcpPolling = deps.stopMcpPolling;
        var successorCandidate = deps.successorCandidate;
        var syncHostFocusToMcp = deps.syncHostFocusToMcp;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var topicCatalog = deps.topicCatalog;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var uniq = deps.uniq;
        var updateReasonPanel = deps.updateReasonPanel;
        var validateReasonHighlights = deps.validateReasonHighlights;
        var wanderingAllowed = deps.wanderingAllowed;

    function broadcastFocus(focus, extra) {
        var s = ui.session;
        var payload = Object.assign({
            focus: focus,
            agenda: s.agenda,
            questions: s.questions,
            agendaStartedAt: s.agendaStartedAt,
            agendaPausedElapsed: s.agendaPausedElapsed,
            reasonHighlights: s.reasonHighlights[focus.topicId] || null,
            proposedTopics: Object.values(s.proposedTopics || {})
        }, extra || {});
        if (breakoutActive(s) && isBreakoutFacilitator(s)) {
            var group = ownBreakoutGroup(s);
            return s.post("breakout", Object.assign({
                action: "focus", groupId: group.id
            }, payload));
        }
        return s.post("focus", payload);
    }
    function broadcastReasonHighlights(msg) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        if (breakoutActive(s) && isBreakoutFacilitator(s)) {
            return s.post("breakout", { action: "reasons",
                groupId: ownBreakoutGroup(s).id, reasonHighlights: msg });
        }
        return s.post("reasons", { reasonHighlights: msg });
    }
    function applyReasonHighlightsAsHost(raw, opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        var msg = validateReasonHighlights(raw);
        if (!msg) {
            status("Facilitator reason highlight was rejected — identifier/pole mismatch or unknown reason; nothing was highlighted. It must correct and retry silently.", true);
            return Promise.resolve({ ok: false, error: "unknown-reason" });
        }
        if (!s.focus || s.focus.topicId !== msg.topicId) {
            if (s.pendingFocus && s.pendingFocus.topicId === msg.topicId) {
                return Promise.resolve({ ok: false, needsApproval: true, highlights: msg });
            }
            status("Facilitator highlighted reasons for a topic that is not on the phones; nothing was highlighted.", true);
            return Promise.resolve({ ok: false, error: "not-current-topic", highlights: msg });
        }
        msg.source = opts.source || msg.source || "facilitator";
        if (!s.applyReasonHighlights(msg)) {
            return Promise.resolve({ ok: false, error: "stale-reason-highlight", highlights: msg });
        }
        // Discussed-flag linkage (edges 2026-12-20): count only.
        convRecord(function (ledger) {
            var discussed = (msg.reasons || []).filter(function (r) {
                return r && r.state === "discussed";
            }).length;
            if (discussed) ledger.recordReasonsDiscussed({ count: discussed });
        });
        updateReasonPanel();
        return broadcastReasonHighlights(s.reasonHighlights[msg.topicId] || {
            topicId: msg.topicId, mode: "clear", reasons: [], seq: msg.seq, source: msg.source
        }).then(function () {
            status(msg.mode === "clear"
                ? "Discussed-reason highlights cleared on every phone."
                : "Discussed reasons highlighted in the pole tips on every phone — tap a pole label to tag influential.");
            return { ok: true, highlights: s.reasonHighlights[msg.topicId] || msg };
        }).catch(function (e) {
            status((e && e.error) || "Could not broadcast reason highlights.", true);
            return { ok: false, error: (e && e.error) || "broadcast-failed", highlights: msg };
        });
    }
    function focusTopic(topicId, opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            return Promise.resolve({ ok: false, error: "Only the host can move the room focus." });
        }
        var topicSkin = opts.skin || roomSkin(s);
        if (!wanderingAllowed(roomSkin(s), topicSkin)) {
            status("Vanilla law: a vanilla room may never surface a Sex topic; focus did not move.", true);
            return Promise.resolve({ ok: false, error: "vanilla-law", topicId: topicId });
        }
        if (topicSkin !== roomSkin(s) && !foreignTopicRecord(topicId)) {
            return ensureForeignTopic(topicSkin, topicId).then(function (rec) {
                if (!rec) return { ok: false, error: "unknown-topic", topicId: topicId };
                return focusTopic(topicId, opts);
            });
        }
        if (!isMapTopic(topicId)) {
            status((opts.source === "mcp-chat" ? "Chat AI" : "Steward") +
                " named a topic that is not on this map; focus did not move.", true);
            return Promise.resolve({ ok: false, error: "unknown-topic", topicId: topicId });
        }
        var inAgenda = !!(s.agenda && s.agenda.topicIds.indexOf(topicId) >= 0);
        var isProposed = !!proposedTopicRecord(topicId);
        if (isProposed && s.focus && s.focus.topicId !== topicId) {
            s.previousFocus = { topicId: s.focus.topicId, stepIndex: s.focus.stepIndex };
        }
        // Facilitator explores any map topic freely (Jason
        // 2026-12-18): no host Allow tap for outside-agenda topics
        // or agenda adds — the host need not follow closely and
        // vetoes after by moving back or removing. Allow is only
        // for consent-weakening brief/guide/explicitness changes.
        if (!inAgenda) {
            var base = s.agenda || normalizeAgenda({ source: "Room agenda", topicIds: s.questions.map(function (q) { return q.id; }) }, topicCatalog());
            base.topicIds = uniq(base.topicIds.concat([topicId]));
            var skinById = {};
            (base.topics || []).forEach(function (tp) { if (tp.skin) skinById[tp.id] = tp.skin; });
            skinById[topicId] = topicSkin;
            base.topics = base.topicIds.map(function (tid) {
                return { id: tid, label: topicLabel(tid), skin: skinById[tid] || roomSkin(s) };
            });
            base.steps.push({ start: null, end: null, activity: topicLabel(topicId),
                note: "Added by the facilitator during the room.", topicIds: [topicId] });
            s.agenda = normalizeAgenda(base, topicCatalog());
            s.questions = agendaQuestions(s.agenda);
            if (s.info) { s.info.agenda = s.agenda; s.info.questions = s.questions; }
        }
        var stepIndex = agendaStepForTopic(s.agenda, topicId, opts.stepIndex);
        var scopedGroup = breakoutActive(s) && isBreakoutFacilitator(s)
            ? ownBreakoutGroup(s) : null;
        var focus = {
            topicId: topicId, skin: topicSkin,
            stepIndex: stepIndex,
            seq: scopedGroup
                ? (s._breakoutFocusSeq[scopedGroup.id] =
                    (s._breakoutFocusSeq[scopedGroup.id] || 0) + 1)
                : ++s.focusSeq,
            source: opts.source || "host",
            outsideAgenda: !inAgenda,
            breakoutGroupId: scopedGroup ? scopedGroup.id : null,
            at: Date.now()
        };
        s.pendingFocus = null;
        if (scopedGroup) s.applyBreakoutFocus(scopedGroup.id, focus);
        else s.applyFocus(focus);
        convRecord(function (ledger) {
            ledger.snapshotAgenda(s.agenda ? s.agenda.topicIds : []);
            if (isProposed) {
                s._convProposedSeen = s._convProposedSeen || {};
                if (!s._convProposedSeen[topicId]) {
                    s._convProposedSeen[topicId] = true;
                    ledger.recordProposed({ state: "surfaced" });
                }
            }
            ledger.recordFocus({ topicId: topicId, skin: topicSkin,
                source: focus.source, outsideAgenda: !inAgenda,
                hostOverride: !!opts.hostOverride, at: focus.at });
        });
        renderLive(true);
        return broadcastFocus(focus).then(function () {
            status(scopedGroup
                ? scopedGroup.label + " focus: " + topicLabel(topicId) +
                    ". Your subgroup's phones now show its widget."
                : "Room focus: " + topicLabel(topicId) + ". Every admitted phone now shows its widget.");
            // Host-initiated moves (advance/jump/back/timer/Allow)
            // must land in the same MCP room record room_status
            // reads, or the chat facilitator keeps a stale
            // confirmed_topic_id while the phones have moved.
            if (!inAgenda && !scopedGroup) forwardConfigToMcp();
            if (focus.source !== "mcp-chat") {
                return syncHostFocusToMcp(focus).then(function () {
                    return { ok: true, focus: focus };
                });
            }
            return { ok: true, focus: focus };
        }).catch(function (e) {
            status((e && e.error) || "Could not broadcast room focus.", true);
            return { ok: false, error: (e && e.error) || "broadcast-failed", focus: focus };
        });
    }
    function queuePendingReasonHighlights(highlights, mcpSeq, source) {
        if (!highlights) return;
        ui.pendingReasonHighlights = (ui.pendingReasonHighlights || []).filter(function (q) {
            return q.highlights.topicId === highlights.topicId;
        });
        ui.pendingReasonHighlights.push({
            highlights: highlights, mcpSeq: mcpSeq == null ? null : mcpSeq,
            source: source || highlights.source || "facilitator"
        });
    }
    function drainPendingReasonHighlights(topicId, applied) {
        var queued = (ui.pendingReasonHighlights || []).filter(function (q) {
            return q.highlights.topicId === topicId;
        });
        ui.pendingReasonHighlights = (ui.pendingReasonHighlights || []).filter(function (q) {
            return q.highlights.topicId !== topicId;
        });
        var chain = Promise.resolve();
        queued.forEach(function (q) {
            chain = chain.then(function () {
                if (!applied) {
                    if (q.mcpSeq != null) return ackMcpEvent(q.mcpSeq, "rejected-by-host");
                    return null;
                }
                return applyReasonHighlightsAsHost(q.highlights, { source: q.source })
                    .then(function (res) {
                        if (q.mcpSeq != null) {
                            return ackMcpEvent(q.mcpSeq, res && res.ok ? "applied" :
                                (res && res.error === "unknown-reason" ? "rejected-unknown-reason" : "error"));
                        }
                        return res;
                    });
            });
        });
        return chain;
    }
    function allowPendingFocus() {
        var s = ui.session;
        if (!s || !s.pendingFocus) return Promise.resolve(null);
        var p = s.pendingFocus;
        return focusTopic(p.topicId, { source: p.source, stepIndex: p.stepIndex, approvedOutside: true })
            .then(function (res) {
                // A chat-AI topic held for Allow gets its final ack
                // once the host rules, so the chat learns the phones
                // actually moved.
                if (p.source === "mcp-chat" && p.mcpSeq != null) {
                    ackMcpEvent(p.mcpSeq, res && res.ok ? "applied" : "error");
                }
                if (res && res.ok) forwardConfigToMcp();
                return drainPendingReasonHighlights(p.topicId, !!(res && res.ok))
                    .then(function () { return res; });
            });
    }
    function rejectPendingFocus() {
        var s = ui.session;
        if (!s) return;
        var p = s.pendingFocus;
        var label = p && p.label;
        s.pendingFocus = null;
        renderLive(true);
        status("Outside-agenda topic not allowed" + (label ? ": " + label : "") + ". Focus stayed put.");
        if (p && p.source === "mcp-chat" && p.mcpSeq != null) {
            ackMcpEvent(p.mcpSeq, "rejected-by-host");
        }
        if (p) drainPendingReasonHighlights(p.topicId, false);
    }
    function advance(dir) {
        var s = ui.session;
        if (!s || s.role !== "host") return;
        if (!s.questions.length) {
            bindAgendaToRoom({ quiet: true }).then(function (agenda) {
                if (agenda && ui.session === s && s.questions.length) advance(dir);
                else if (!agenda) status("No Setter/Scribe plan yet — plan in Setter/Scribe and it loads automatically here.", true);
            });
            return;
        }
        var next = Math.max(0, Math.min(s.questions.length - 1, s.step + (dir || 1)));
        if (s.step < 0 && (dir || 1) < 0) next = 0;
        var q = s.questions[next];
        if (!q) return;
        var stepIndex = agendaStepForTopic(s.agenda, q.id);
        focusTopic(q.id, { source: "host", stepIndex: stepIndex, hostOverride: true });
        /* Manual host move re-anchors the server clock to that
           step's start (running/paused preserved). Facilitator
           meandering does not re-anchor; the next boundary moves
           the widget and queues a pace event. */
        if (s.clockSource === "server" && stepIndex >= 0) {
            relayClock(s, "goto", { step_index: stepIndex }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:9643", e); });
        }
    }

    function rejectMember(id) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isCohost(s))) {
            status("Only the host or a co-host can remove a seat.", true); return;
        }
        if (!id || id === s.hostId || id === s.me) {
            status("The host seat cannot be removed.", true); return;
        }
        /* Relay confirms authority BEFORE local roster changes
           (2026-12-25: a participant seat locally deleted the
           host). Refusal leaves every roster untouched. */
        s.post("reject", { who: id }, id).then(function () {
            var wasCohost = isCohost(s, id);
            delete s.members[id];
            if (wasCohost && s.role === "host") {
                applyHostAssignment(s, { hostSeatId: s.me,
                    cohostSeatIds: hostAssignmentOf(s).cohostSeatIds.filter(function (x) { return x !== id; }),
                    seq: hostAssignmentOf(s).seq + 1 }, { force: true });
                if (s.info) s.info.hostAssignment = cloneJson(hostAssignmentOf(s));
                forwardConfigToMcp();
            }
            handleFloorIntent("leave", id);
            syncRoomCapInfo(s);
            return (s.role === "host" && s.info ? s.post("info", s.info) : null);
        }).then(function () { return refreshRoomCap(s); })
        .then(function () { return s.broadcastRoster(); })
        .then(function () { renderLive(true); })
        .catch(function (e) {
            status("Removal refused by the room relay — nobody was removed. " +
                ((e && e.error) || ""), true); renderLive(true);
        });
    }
    /* Remove a PERSON (not just a seat) to free a cap slot:
       their admitted seats and staged entry go, the profile tab
       closes so Stager does not re-stage them, and the room
       remembers the removal for this room code. Their own
       profile and ratings on their device are untouched.
       Waiting people are NOT auto-admitted — host admits. */
    function removeRoomPerson(opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s || s.role !== "host") return false;
        var name = opts.name || "that person";
        if (typeof window !== "undefined" && window.confirm &&
            !window.confirm("Remove " + name + " FROM THE ROOM to free a slot? " +
                "This is room removal, not device removal. " +
                "Their own profile and ratings stay untouched on their device. " +
                "Anyone waiting still needs you to admit them."))
            return false;
        var keys = [];
        if (opts.profileUuid) keys.push("uuid:" + opts.profileUuid);
        if (opts.entryId) keys.push("entry:" + opts.entryId);
        var staged = loadPreregisteredForRoom(s.code);
        staged.forEach(function (e) {
            if ((opts.entryId && e.entryId === opts.entryId) ||
                (opts.profileUuid && e.profileUuid === opts.profileUuid)) {
                keys.push(stagedEntryCapKey(e));
                if (e.profileLocalId && typeof document !== "undefined") {
                    var btn = document.querySelector(
                        '[data-group-close-profile="' + e.profileLocalId + '"]');
                    if (btn) {
                        /* Room removal already confirmed above; the
                           local-close confirm (item 16) must not
                           double-ask or block the room path. */
                        if (typeof window !== "undefined")
                            window.__sxRoomRemovalClose = e.profileLocalId;
                        btn.click();
                    }
                }
            }
        });
        markRoomCapRemoved(s.code, keys);
        savePreregistered(loadPreregistered().filter(function (e) {
            return keys.indexOf(stagedEntryCapKey(e)) < 0 &&
                keys.indexOf("entry:" + e.entryId) < 0;
        }));
        Object.keys(s.members).forEach(function (id) {
            var m = s.members[id];
            if (id === s.me) return;
            if ((opts.seatId && id === opts.seatId) ||
                (opts.profileUuid && m.profileUuid === opts.profileUuid)) {
                rejectMember(id);
            }
        });
        if (s.info) {
            s.info.expectedGroup =
                publicExpectedGroup(loadPreregisteredForRoom(s.code));
        }
        refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:9854", e); });
        status(name + " removed — a slot is open. Admit the waiting person when ready.");
        renderLive(true);
        return true;
    }
    function useRoomWindow() {
        var s = ui.session;
        if (!s || s.role !== "host") return false;
        var free = roomCapFreemium();
        if (!free || typeof free.useWindow !== "function") {
            status("No registration window is available on this device yet — buy or verify one first.", true);
            return false;
        }
        if (!free.useWindow("room:" + s.code)) {
            status("That registration window could not be used for this room — it may already be bound to another roster.", true);
            return false;
        }
        refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:9871", e); });
        status("Larger roster window in use — this room now holds up to 25 distinct people. Admit the waiting person when ready.");
        renderLive(true);
        return true;
    }
    function verifyRoomWindow() {
        var free = roomCapFreemium();
        if (free && typeof free.startPurchase === "function") {
            free.startPurchase();
            status("Verify the purchase with Patreon, then come back and tap Use larger roster window.");
            return true;
        }
        status("Purchase verification is not available on this map yet.", true);
        return false;
    }
    /* No Close room (Jason, 2026-12-18): the room persists so
       people can return and pick up the prompt to continue with
       their own LLM. Leave remains; closeRoom is dormant. */
    function closeRoom() {
        clearActiveRoom(); clearMcpBinding();
        ixReset(false);
        var s = ui.session;
        if (!s) return;
        closeMcpBindingServer();
        stopMcpPolling();
        ui.mcp = null;
        s.stopPolling();
        relay({ action: "close", room: s.code, host: s.me }).then(function () {
            endPrivateSession(s);
            ui.session = null; ui.renderSig = ""; ui.joinEntryOpen = false;
            renderLive();
            status("Room closed. Its sealed mail was deleted from the relay.");
        });
    }
    function leaveRoom() {
        try {
            if (window.SX.sxStats && ui.session) {
                window.SX.sxStats.counter("room_stayed");
                if (ui.session.role === "host") {
                    var _m = ui.session.members || {};
                    var _size = Object.keys(_m).filter(function (k) { return _m[k] && _m[k].admitted; }).length;
                    var _ledger = convLedger(ui.session);
                    var _close = _ledger ? _ledger.closeOut(Date.now()) : null;
                    window.SX.sxStats.roomClose({ room_size: _size,
                        facilitator_type: ui.mcp ? "ai" : "human",
                        operation: (ui.session.agenda && ui.session.agenda.operation) || "",
                        completion: "left",
                        duration_seconds: _close ? _close.room_seconds : undefined,
                        conversational: _close,
                        topics_focused: _close ? _close.topics_focused : 0,
                        agenda_steps: (ui.session.agenda && ui.session.agenda.steps) ? ui.session.agenda.steps.length : 0,
                        subgroups: (ui.session.breakout && ui.session.breakout.groups) ? ui.session.breakout.groups.length : 0 });
                }
                window.SX.sxStats.flush();
            }
        } catch (e) { window.SX.sxErrLog("stats-room-close", e); }
        clearActiveRoom(); clearMcpBinding();
        ixReset(true);
        if (ui.session && ui.session.role === "host") closeMcpBindingServer();
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        ui.leftRoomCode = s.code;
        stopMcpPolling();
        ui.mcp = null;
        var successorId = s.role === "host" ? successorCandidate(s, s.me) : null;
        return s.post("bye", { hostLeaving: s.role === "host", successorId: successorId })
            .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:9914", e); }).then(function () {
            s.stopPolling();
            endPrivateSession(s);
            ui.session = null; ui.renderSig = ""; ui.joinEntryOpen = false;
            ui._discordQrPrompt = null;
            renderLive();
            status(successorId
                ? "You left the room. It persists, and the next admitted person inherits the host controls — host-only sharing does not transfer."
                : "You left the room. It persists — return with the code or QR to pick it back up.");
        });
    }

        return {
            broadcastFocus: broadcastFocus, broadcastReasonHighlights: broadcastReasonHighlights, applyReasonHighlightsAsHost: applyReasonHighlightsAsHost,
            focusTopic: focusTopic, queuePendingReasonHighlights: queuePendingReasonHighlights, drainPendingReasonHighlights: drainPendingReasonHighlights,
            allowPendingFocus: allowPendingFocus, rejectPendingFocus: rejectPendingFocus, advance: advance,
            rejectMember: rejectMember, removeRoomPerson: removeRoomPerson, useRoomWindow: useRoomWindow,
            verifyRoomWindow: verifyRoomWindow, closeRoom: closeRoom, leaveRoom: leaveRoom
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FOCUS_ADVANCE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FOCUS_ADVANCE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
