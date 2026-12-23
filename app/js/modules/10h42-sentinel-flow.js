/* ================================================================
   10h42-sentinel-flow.js — Session room, Phase 3 seam
   (Flow ledger + markers + commitments + help, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var LOST_CUE_COOLDOWN_MS = deps.LOST_CUE_COOLDOWN_MS;
        var admittedCount = deps.admittedCount;
        var breakoutActive = deps.breakoutActive;
        var bringAgentHtml = deps.bringAgentHtml;
        var directPeer = deps.directPeer;
        var flowLedgerHtml = deps.flowLedgerHtml;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isPersonRecipient = deps.isPersonRecipient;
        var lostThreshold = deps.lostThreshold;
        var mcpPost = deps.mcpPost;
        var messageHtml = deps.messageHtml;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var pairwiseKey = deps.pairwiseKey;
        var queueTypedAsk = deps.queueTypedAsk;
        var randId = deps.randId;
        var renderLive = deps.renderLive;
        var respondPrivacyText = deps.respondPrivacyText;
        var sendRoomComment = deps.sendRoomComment;
        var status = deps.status;
        var ui = deps.ui;

    /* Flow ledger (Jason, 2026-12-21): question queue (group or
       private; facilitator recognizes answered -> proposed, ASKER
       confirms clears / not-yet reopens), agreement/tension
       moment markers (aggregate bands only, like lost-signal),
       commitment capture (opt-in confirmed only; facilitator may
       propose, seat confirms/declines — never auto-extracted,
       nobody volunteered). One sealed kind "flow" to the
       facilitator phone (arbiter, like counters); group queue +
       confirmed commitments broadcast as "flow-ledger"; private
       questions never broadcast, host sees count only. Snapshot
       relays to MCP room_status.flow_ledger; facilitator tool
       flow_ledger returns flow_update events. Text is data. */
    var MARKER_WINDOW_MS = 5 * 60 * 1000;
    var MARKER_CUE_TTL_MS = 10 * 60 * 1000;
    /* Live marker bands only: a cue carries its own stamp
       and expires client-side at the server TTL, so a
       snapshot relay can never re-stamp/re-broadcast a
       stale band indefinitely. Missing stamp = expired. */
    function liveFlowMarkers(s) {
        if (!s || !s.flowMarkers) return null;
        var now = Date.now(), live = null;
        ["agreement", "tension"].forEach(function (k) {
            var m = s.flowMarkers[k];
            if (!m || typeof m.at !== "number" ||
                    now - m.at > MARKER_CUE_TTL_MS ||
                    m.at > now + 60 * 1000) {
                delete s.flowMarkers[k];
                return;
            }
            live = live || {};
            live[k] = { band: m.band,
                topic_id: m.topic_id || null, at: m.at };
        });
        if (!live) s.flowMarkers = null;
        return live;
    }
    function flowSnapshot(s) {
        return {
            seq: (s._flowSeq = (s._flowSeq || 0) + 1),
            questions: (s.flowQuestions || []).map(function (q) {
                return { id: q.id, seat_id: q.seatId,
                    audience: q.audience, status: q.status,
                    text: q.text, name: q.name,
                    for_seat_id: q.forSeatId || null,
                    for_name: q.forName || null,
                    anonymous: !!q.anonymous, topic_id: q.topicId,
                    asker_confirmed: !!q.askerConfirmed, at: q.at };
            }),
            commitments: (s.flowCommitments || []).map(function (c) {
                return { id: c.id, text: c.text, confirmed: true,
                    source: c.source, name: c.name,
                    anonymous: !!c.anonymous, topic_id: c.topicId,
                    at: c.at };
            }),
            markers: liveFlowMarkers(s)
        };
    }
    function relayFlowLedger() {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) ||
            !m || !m.bindingId || m.stopped) {
            return Promise.resolve(null);
        }
        return mcpPost({ action: "host_flow_ledger",
            binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret,
            flow_ledger: flowSnapshot(s)
        }).catch(function () { return null; });
    }
    function broadcastFlowLedger() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return;
        var group = (s.flowQuestions || [])
            .filter(function (q) {
                return q.audience === "group" &&
                    q.status !== "answered";
            })
            .map(function (q) {
                return { id: q.id, audience: "group",
                    status: q.status, text: q.text, name: q.name,
                    forSeatId: q.forSeatId || null,
                    forName: q.forName || null,
                    anonymous: !!q.anonymous, topicId: q.topicId,
                    at: q.at };
            });
        s.flowGroupQuestions = group;
        /* Markers deliberately NOT broadcast: the cue is
           sealed to this arbiter phone + MCP facilitator. */
        s.post("flow-ledger", { questions: group,
            commitments: s.flowCommitments || [] })
            .catch(function (e) {
                if (typeof window !== "undefined" && window.SX &&
                        typeof window.SX.sxErrLog === "function") {
                    window.SX.sxErrLog("flow-ledger-broadcast", e);
                }
            });
    }
    function flowChanged() {
        broadcastFlowLedger();
        relayFlowLedger();
        renderLive(true);
    }
    function noteMarker(seatId, kind, topicId) {
        var s = ui.session;
        if (!s || (kind !== "agreement" && kind !== "tension")) return;
        var now = Date.now();
        s._markerSeats = s._markerSeats || {};
        var seats = s._markerSeats[kind] =
            s._markerSeats[kind] || {};
        Object.keys(seats).forEach(function (id) {
            if (now - seats[id] > MARKER_WINDOW_MS) delete seats[id];
        });
        seats[seatId] = now;
        var count = Object.keys(seats).length;
        var admitted = admittedCount(s);
        if (count < lostThreshold(admitted)) return;
        s._markerCueAt = s._markerCueAt || {};
        if (now - (s._markerCueAt[kind] || 0) <
                LOST_CUE_COOLDOWN_MS) return;
        s._markerCueAt[kind] = now;
        s.flowMarkers = s.flowMarkers || {};
        s.flowMarkers[kind] = {
            band: count >= lostThreshold(admitted) * 2
                ? "many" : "several",
            topic_id: topicId || null, at: now };
        status("Moment marker: " + s.flowMarkers[kind].band +
            " signalled " + kind +
            " (aggregate only, no names).");
        flowChanged();
    }
    function applyFlowAsFacilitator(seatId, msg) {
        var s = ui.session;
        if (!s || !msg || !seatId) return;
        var member = s.members[seatId] || {};
        var anon = !!member.veil;
        var name = anon ? "a participant"
            : (member.name || "Guest");
        if (msg.kind === "marker") {
            noteMarker(seatId, msg.marker, msg.topicId);
            return;
        }
        if (msg.kind === "question") {
            var text = String(msg.text || "").trim().slice(0, 500);
            var id = String(msg.id || "").slice(0, 80);
            if (!text || !id) return;
            s.flowQuestions = s.flowQuestions || [];
            if (s.flowQuestions.some(function (q) {
                return q.id === id; })) return;
            var openMine = s.flowQuestions.filter(function (q) {
                return q.seatId === seatId &&
                    q.status !== "answered";
            }).length;
            if (openMine >= 5) return;
            var forMember = msg.forSeatId
                ? s.members[String(msg.forSeatId).slice(0, 80)]
                : null;
            var forSeatId = forMember && forMember.admitted &&
                    !forMember.veil && msg.forSeatId !== seatId
                ? String(msg.forSeatId).slice(0, 80) : null;
            s.flowQuestions.push({ id: id, seatId: seatId,
                audience: msg.audience === "private"
                    ? "private" : "group",
                status: msg.status === "parked"
                    ? "parked" : "open",
                forSeatId: forSeatId,
                forName: forSeatId
                    ? (forMember.name || "Guest") : null,
                text: text, name: name,
                anonymous: anon,
                topicId: msg.topicId
                    ? String(msg.topicId).slice(0, 64) : null,
                askerConfirmed: false,
                at: new Date().toISOString() });
            flowChanged();
            return;
        }
        if (msg.kind === "asker_confirm") {
            var q = (s.flowQuestions || []).find(function (x) {
                return x.id === msg.questionId &&
                    x.seatId === seatId;
            });
            if (!q) return;
            if (msg.confirmed) {
                q.status = "answered";
                q.askerConfirmed = true;
            } else {
                q.status = "open";
            }
            flowChanged();
            return;
        }
        if (msg.kind === "commitment" ||
                msg.kind === "commitment_response") {
            if (!msg.confirmed) return; // declined: nothing recorded
            var ctext = String(msg.text || "").trim().slice(0, 500);
            var cid = String(msg.id || "").slice(0, 80);
            if (!ctext || !cid) return;
            s.flowCommitments = s.flowCommitments || [];
            if (s.flowCommitments.some(function (c) {
                return c.id === cid; })) return;
            s.flowCommitments.push({ id: cid, text: ctext,
                confirmed: true,
                source: msg.kind === "commitment_response"
                    ? "facilitator_proposed_confirmed" : "self",
                name: name, anonymous: anon,
                topicId: msg.topicId
                    ? String(msg.topicId).slice(0, 64) : null,
                at: new Date().toISOString() });
            flowChanged();
        }
    }
    function sendFlow(payload) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !s.admitted)) {
            status("Wait for host approval first.", true);
            return Promise.resolve({ ok: false });
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            applyFlowAsFacilitator(s.me, payload);
            return Promise.resolve({ ok: true });
        }
        var fGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var fTargetId = fGroup ? fGroup.facilitatorId : s.hostId;
        var fPub;
        try { fPub = directPeer(s, fTargetId); } catch (_) { fPub = null; }
        if (!fPub) {
            status("Facilitator phone not reachable yet.", true);
            return Promise.resolve({ ok: false });
        }
        return pairwiseKey(s.pair.privateKey, fPub).then(function (k) {
            return s.post("flow", payload, fTargetId, k);
        }).then(function () { return { ok: true }; })
          .catch(function () {
            status("Could not send.", true);
            return { ok: false };
        });
    }
    /* Park is first-class here (Jason, 2026-12-21): the
       unified Respond surface parks into this same flow
       queue with status "parked" (optionally addressed to
       one admitted non-Veiled person), so parked text
       accumulates visibly in Respond, rides the group
       broadcast, and surfaces in close-out / wrap-up.
       No comment-channel park path remains. */
    function queueFlowQuestion(text, audience, opts) {
        opts = opts || {};
        var s = ui.session;
        text = String(text || "").trim().slice(0, 500);
        if (!text) {
            status("Write your question first.", true);
            return Promise.resolve({ ok: false });
        }
        var forMember = opts.forSeatId && s
            ? s.members[opts.forSeatId] : null;
        var forSeatId = forMember && forMember.admitted &&
                !forMember.veil && opts.forSeatId !== s.me
            ? opts.forSeatId : null;
        var q = { id: randId("fq"), text: text,
            audience: audience === "private" ? "private" : "group",
            status: opts.parked ? "parked" : "open",
            forSeatId: forSeatId,
            forName: forSeatId
                ? (forMember.name || "Guest") : null,
            topicId: s && s.focus ? s.focus.topicId : null,
            at: new Date().toISOString() };
        if (s) {
            s.myFlowQuestions = s.myFlowQuestions || [];
            s.myFlowQuestions.push(q);
        }
        return sendFlow({ kind: "question", id: q.id, text: text,
            audience: q.audience, status: q.status,
            forSeatId: q.forSeatId, topicId: q.topicId })
        .then(function (res) {
            if (res.ok) {
                status(q.status === "parked"
                    ? "Parked for wrap-up" +
                      (q.forName ? ", for " + q.forName : "") +
                      ". It stays visible in Respond and " +
                      "close-out until addressed."
                    : q.audience === "private"
                    ? "Question queued privately — only you and " +
                      "the facilitator see it. If discussion " +
                      "answers it, you will be asked to confirm."
                    : "Question queued for the group. If " +
                      "discussion answers it, you will be " +
                      "asked to confirm before it clears.");
                renderLive(true);
            }
            return res;
        });
    }
    function sendMarker(kind) {
        var s = ui.session;
        return sendFlow({ kind: "marker", marker: kind,
            topicId: s && s.focus ? s.focus.topicId : null })
        .then(function (res) {
            if (res.ok) {
                status("Counted anonymously. The facilitator " +
                    "sees only an aggregate band if enough " +
                    "people signal; nobody is named.");
                renderLive(true);
            }
            return res;
        });
    }
    function recordCommitment(text, confirmed) {
        var s = ui.session;
        text = String(text || "").trim().slice(0, 500);
        if (!text) {
            status("Write the commitment first.", true);
            return Promise.resolve({ ok: false });
        }
        if (!confirmed) {
            status("Commitments are recorded only by the " +
                "person who made them.", true);
            return Promise.resolve({ ok: false });
        }
        return sendFlow({ kind: "commitment",
            id: randId("fc"), text: text, confirmed: true,
            topicId: s && s.focus ? s.focus.topicId : null })
        .then(function (res) {
            if (res.ok) {
                status("Commitment recorded as yours, " +
                    "confirmed by you.");
                renderLive(true);
            }
            return res;
        });
    }
    function applyFlowConfirm(msg) {
        var s = ui.session;
        if (!s || !msg) return;
        if (msg.type === "answered_proposed") {
            var q = (s.myFlowQuestions || []).find(function (x) {
                return x.id === msg.questionId;
            });
            if (q) q.status = "answered_proposed";
            status("The facilitator thinks discussion answered " +
                "your queued question — confirm in Help & pulse.");
        } else if (msg.type === "commitment_proposal") {
            s.myCommitmentProposals =
                s.myCommitmentProposals || [];
            if (!s.myCommitmentProposals.some(function (x) {
                return x.id === msg.proposalId; })) {
                s.myCommitmentProposals.push({
                    id: String(msg.proposalId || "").slice(0, 80),
                    text: String(msg.text || "").slice(0, 500) });
            }
            status("The facilitator proposed a commitment for " +
                "you — confirm or decline in Help & pulse. " +
                "Nothing is recorded unless you confirm.");
        }
        renderLive(true);
    }
    function dispatchFlowConfirmAsHost(seatId, payload) {
        var s = ui.session;
        if (!s || !seatId) {
            return Promise.resolve({ ok: false });
        }
        if (seatId === s.me) {
            applyFlowConfirm(payload);
            return Promise.resolve({ ok: true });
        }
        var pub;
        try { pub = directPeer(s, seatId); } catch (_) { pub = null; }
        if (!pub) return Promise.resolve({ ok: false });
        return pairwiseKey(s.pair.privateKey, pub).then(function (k) {
            return s.post("flow-confirm", payload, seatId, k);
        }).then(function () { return { ok: true }; })
          .catch(function () { return { ok: false }; });
    }
    /* Facilitator tool event: mark answered-proposed / park /
       reopen a queued question, or propose a commitment to one
       seat. Asker/seat confirmation still decides. */
    function applyFlowUpdateAsHost(fu) {
        var s = ui.session;
        if (!s || !fu) return Promise.resolve({ ok: false });
        if (fu.action === "propose_commitment") {
            return dispatchFlowConfirmAsHost(fu.seat_id, {
                type: "commitment_proposal",
                proposalId: fu.proposal_id || fu.client_id,
                text: fu.text });
        }
        var q = (s.flowQuestions || []).find(function (x) {
            return x.id === fu.question_id;
        });
        if (!q) return Promise.resolve({ ok: false });
        q.status = fu.action === "park" ? "parked"
            : fu.action === "reopen" ? "open"
            : "answered_proposed";
        flowChanged();
        if (fu.action === "mark_answered_proposed") {
            return dispatchFlowConfirmAsHost(q.seatId, {
                type: "answered_proposed", questionId: q.id,
                text: q.text });
        }
        return Promise.resolve({ ok: true });
    }
    /* Respond panel rendering (flowLedgerHtml .. bringAgentHtml,
       isPersonRecipient / respondPrivacyText / messageHtml):
       Phase 3 Respond render seam,
       10h18-sentinel-respond-render.js (wired below, after the
       LiveKit + Transcript seams, before renderLive).
       sendWholeRoomMessage stays here: it sends, not renders. */
    function sendWholeRoomMessage(text) {
        var s = ui.session;
        text = String(text || "").trim().slice(0, 1000);
        if (!s || !text) return;
        var at = Date.now();
        var clientId = "rm-" + at.toString(36) + "-" +
            Math.random().toString(36).slice(2, 8);
        s.roomMessages = s.roomMessages || [];
        /* Own-device lines carry their send time (Jason,
           2026-12-22): without at, Respond showed
           "time unknown" for exactly his own messages. */
        s.roomMessages.push({ clientId: clientId, name: "You",
            text: text, mine: true, at: at });
        /* Discord voice (2026-12-22 live root): whole-room
           text never queued a typed ask, so the Discord
           Steward claimed the room and sat silent — claimed,
           updated, no join/speak. In Discord mode the host's
           whole-room line IS a group ask for the Steward
           (no hearing/STT there; typed is the only ear).
           Guests' whole-room lines queue host-side in the
           session room-message handler, same client id. */
        if (s.role === "host" &&
                ui._voiceTransport === "discord" &&
                typeof queueTypedAsk === "function")
            queueTypedAsk({ id: clientId, seat_id: s.me,
                audience: "group", anonymous: !!s.veil,
                name: (s.members && s.members[s.me] &&
                    s.members[s.me].name) || "Host",
                topic_id: s.focus ? s.focus.topicId : null,
                text: text });
        s.post("room-message", { text: text, clientId: clientId,
                at: at })
            .then(function () { status("Sent to the whole room."); })
            .catch(function (e) {
                status("Whole-room message could not send: " +
                    "room relay rejected it (" +
                    ((e && e._status) || "error") + ": " +
                    ((e && e.error) || "unknown") + ").", true); });
        renderLive(true);
    }

    /* LLM as context-sensitive help (Jason, 2026-12-19): a
       click-to-help pick forwards the clicked context to the
       connected facilitator as a HELP REQUEST comment on the
       existing host+facilitator channel (sealed pairwise for
       guests, host_comment to MCP for the host). Individual
       scope: it rides the comment channel, which reaches host
       and facilitator only; rating sharing is untouched. No
       room / no facilitator bound = returns not-connected and
       the manual path stands alone. */
    function sxHelpRequestToFacilitator(ctx) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        var connected = !!(ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped);
        if (s.role === "host" && !connected) {
            return Promise.resolve({ ok: false, error: "no-facilitator" });
        }
        var text = "[HELP REQUEST] " + (s.name || "A participant") +
            " clicked for help on " + (ctx.label || "this screen") +
            " in " + (ctx.viewName || ctx.view || "the app") +
            ". Center on the Capades Companion section #" +
            (ctx.anchor || "manual-summary") +
            " and start talking about that section in context, " +
            "for this person. The manual is open at that section " +
            "on their screen.";
        return sendRoomComment(text);
    }
    if (typeof window !== "undefined") {
    window.SX = window.SX || {};
    window.SX.sxHelpRequestToFacilitator = sxHelpRequestToFacilitator;
    window.SX.sxHelpFacilitatorConnected = function () {
        return !!(ui.session && ui.mcp && ui.mcp.bindingId &&
            !ui.mcp.stopped);
    };
    }
        return {
            MARKER_WINDOW_MS: MARKER_WINDOW_MS, MARKER_CUE_TTL_MS: MARKER_CUE_TTL_MS,
            liveFlowMarkers: liveFlowMarkers, flowSnapshot: flowSnapshot,
            relayFlowLedger: relayFlowLedger, broadcastFlowLedger: broadcastFlowLedger,
            flowChanged: flowChanged, noteMarker: noteMarker,
            applyFlowAsFacilitator: applyFlowAsFacilitator, sendFlow: sendFlow,
            queueFlowQuestion: queueFlowQuestion, sendMarker: sendMarker,
            recordCommitment: recordCommitment, applyFlowConfirm: applyFlowConfirm,
            dispatchFlowConfirmAsHost: dispatchFlowConfirmAsHost,
            applyFlowUpdateAsHost: applyFlowUpdateAsHost,
            sendWholeRoomMessage: sendWholeRoomMessage,
            sxHelpRequestToFacilitator: sxHelpRequestToFacilitator
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FLOW = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FLOW = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
