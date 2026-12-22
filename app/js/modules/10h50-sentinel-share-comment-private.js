/* ================================================================
   10h50-sentinel-share-comment-private.js — Session room, Phase 3 seam
   (Share snapshot, room comment, private ask, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var breakoutActive = deps.breakoutActive;
        var cloneJson = deps.cloneJson;
        var convRecord = deps.convRecord;
        var directPeer = deps.directPeer;
        var handleFloorIntent = deps.handleFloorIntent;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isConsoleOnly = deps.isConsoleOnly;
        var mcpPost = deps.mcpPost;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownJoinAvatar = deps.ownJoinAvatar;
        var ownProfileDetails = deps.ownProfileDetails;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var ownSharedRatings = deps.ownSharedRatings;
        var pairwiseKey = deps.pairwiseKey;
        var queueTypedAsk = deps.queueTypedAsk;
        var randId = deps.randId;
        var renderLive = deps.renderLive;
        var sendPackUpdate = deps.sendPackUpdate;
        var sendPulse = deps.sendPulse;
        var shareConsentLabel = deps.shareConsentLabel;
        var status = deps.status;
        var sxTimers = deps.sxTimers;
        var syncOwnIdentity = deps.syncOwnIdentity;
        var ui = deps.ui;
        var voiceConsentOwnVeilRevoke = deps.voiceConsentOwnVeilRevoke;

    function postSharePayload(s, kind, payload) {
        var consent = normalizeShareConsent(payload.share || s.share, s.info);
        if (consent.audience === "group") return s.post(kind, payload);
        if (consent.audience === "host" && s.role !== "host") {
            return pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
                return s.post(kind, payload, s.hostId, k);
            });
        }
        return Promise.resolve({ ok: true, local: true });
    }
    function sendShareSnapshot(s) {
        if (!s || isConsoleOnly(s) || !s.share || s.veil) return Promise.resolve({ ok: true, shared: false });
        var consent = normalizeShareConsent(s.share, s.info);
        if (consent.audience === "private" || consent.veiled) {
            return Promise.resolve({ ok: true, shared: false });
        }
        if (s.role !== "host" && !s.admitted) {
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        var ratings = ownSharedRatings(s, consent);
        var ids = Object.keys(ratings).sort();
        // Chunk large all-map snapshots under the relay envelope
        // cap. Chunk 0 replaces the recipient's room copy; later
        // chunks merge. Consent metadata rides every chunk.
        var chunks = [], current = {}, currentSize = 0;
        ids.forEach(function (tid) {
            var size = JSON.stringify(ratings[tid]).length + tid.length + 8;
            if (currentSize && currentSize + size > 90000) {
                chunks.push(current); current = {}; currentSize = 0;
            }
            current[tid] = ratings[tid]; currentSize += size;
        });
        chunks.push(current);
        var chain = Promise.resolve();
        chunks.forEach(function (part, i) {
            chain = chain.then(function () {
                return postSharePayload(s, "profile", {
                    name: s.name,
                    profile: { name: s.name,
                        fullName: (ownProfileIdentity() || {}).name || s.name,
                        uuid: s.profileUuid || null,
                        ratings: part, details: i === 0 ? ownProfileDetails(consent) : {}, avatar: i === 0 ? ownJoinAvatar(s, consent) : null },
                    share: cloneJson(consent),
                    chunk: { index: i, count: chunks.length }
                });
            });
        });
        return chain.then(function () {
            return sendPackUpdate(s,consent,ratings);
        }).then(function () {
            return { ok: true, shared: true, topics: ids.length, chunks: chunks.length };
        });
    }
    function setSharing(choice) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before changing rating sharing.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        if (isConsoleOnly(s) && choice && choice.audience && choice.audience !== "private") {
            status("Console only — this device has no rating profile to share. Choose Rate on this device first.", true);
            return Promise.resolve({ ok: false, error: "console-only" });
        }
        var previous = normalizeShareConsent(s.share, s.info);
        var next = normalizeShareConsent(Object.assign({}, choice || {}, {
            seq: (s.shareSeq || 0) + 1
        }), s.info);
        // The host sharing "with the host" is just private; group
        // is the only outward audience on the host phone.
        if (s.role === "host" && next.audience === "host") next.audience = "private";
        if (next.audience === "host") next.hostId = s.hostId;
        else delete next.hostId;
        s.shareSeq = next.seq;
        s.share = next;
        s.veil = next.veiled;
        if (next.veiled) {
            voiceConsentOwnVeilRevoke(s);
            /* Veiling retracts profile Heat at once: clear the
               opt-in and overwrite the facilitator aggregate
               with heat:null, so the last value stops
               contributing now, not at the 10-minute TTL, and
               unveiling never silently resumes sharing. */
            if (s.shareHeat) { s.shareHeat = false; sendPulse(); }
        }
        var self = s.member(s.me);
        self.share = cloneJson(next);
        self.veil = next.veiled;
        if (next.veiled) self.done = {};
        var consentPayload = { share: cloneJson(next) };
        var sendConsent;
        if (previous.audience === "group" || next.audience === "private" || next.veiled) {
            // Broadcast metadata-only consent/revoke so every prior
            // recipient clears. No rating values ride this envelope.
            sendConsent = s.post("share", consentPayload);
        } else if (next.audience === "host") {
            sendConsent = postSharePayload(s, "share", consentPayload);
        } else {
            sendConsent = s.post("share", consentPayload);
        }
        return sendConsent.then(function () {
            return sendShareSnapshot(s);
        }).then(function (res) {
            status(next.veiled
                ? "Veil on — your ratings, profile details and completion are private; any shared room copy was revoked."
                : next.audience === "private"
                    ? "Rating sharing revoked — your ratings are private in this room."
                    : "Sharing set: " + shareConsentLabel(next) +
                        ". You can revoke any time.");
            renderLive(true);
            return Object.assign({ ok: true, share: cloneJson(next) }, res || {});
        }).catch(function (e) {
            status((e && e.error) || "Sharing choice saved on this device, but the room copy could not update.", true);
            renderLive(true);
            return { ok: false, error: (e && e.error) || "share-send-failed", share: cloneJson(next) };
        });
    }

    /* Push-to-talk / comment (2026-12-16): a phone sends an
       addressed comment sealed pairwise to the host (guests) or
       records it locally (host). The host forwards it to the MCP
       room record; the facilitator picks it up via room_status
       and addresses the sender by their copied profile username.
       Veiled senders are anonymous. Every comment is recorded on
       the sender's own device (profile note + own receipt). */
    function normalizeRoomComment(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var text = String(raw.text || "").trim().replace(/\s+/g, " ").slice(0, 500);
        if (!text) return null;
        return {
            clientId: String(raw.clientId || randId("comment")).slice(0, 80),
            text: text,
            topicId: raw.topicId ? String(raw.topicId).slice(0, 64) : null,
            anonymous: !!raw.anonymous,
            source: ["typed", "dictated"].indexOf(raw.source) >= 0 ? raw.source : "unknown",
            at: raw.at || new Date().toISOString()
        };
    }
    function forwardCommentToMcp(comment) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped) {
            return Promise.resolve(null); // queued in s.comments; flushed on binding
        }
        return mcpPost({
            action: "host_comment", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret, name: comment.name,
            anonymous: !!comment.anonymous, topic_id: comment.topicId,
            text: comment.text, client_comment_id: comment.clientId
        }).then(function (res) {
            if (res && !res.error) comment.forwarded = true;
            return res;
        }).catch(function () { return null; });
    }
    function flushCommentsToMcp() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return Promise.resolve(null);
        var chain = Promise.resolve(null);
        (s.comments || []).filter(function (c) { return !c.forwarded; })
            .forEach(function (c) {
                chain = chain.then(function () { return forwardCommentToMcp(c); });
            });
        return chain;
    }
    function acceptRoomComment(comment) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !comment) return false;
        s.comments = s.comments || [];
        if (s.comments.some(function (c) { return c.clientId === comment.clientId; })) return false;
        s.comments.push(comment);
        /* Group typed question: the voice worker answers
           aloud when no flagship chat is bound to answer via
           speak_to_room (both answering would double-speak).
           Stable id = comment client id. */
        if (comment.source === "typed" &&
                !(ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped &&
                  ui.mcp.bound)) {
            queueTypedAsk({ id: comment.clientId,
                seat_id: comment.senderId || s.me,
                audience: "group",
                anonymous: !!comment.anonymous,
                topic_id: comment.topicId, text: comment.text });
        }
        convRecord(function (ledger) {
            ledger.recordComment({ senderId: comment.senderId,
                anonymous: !!comment.anonymous, source: comment.source });
        });
        forwardCommentToMcp(comment);
        if (comment.senderId) handleFloorIntent("extend", comment.senderId);
        return true;
    }
    function sendRoomComment(text, opts) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        syncOwnIdentity(s); // comment name == recording profile, always
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before commenting.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        var comment = normalizeRoomComment({
            text: text, topicId: s.focus ? s.focus.topicId : null,
            anonymous: !!s.veil,
            source: opts && opts.source
        });
        if (!comment) {
            status("Write or speak a comment first.", true);
            return Promise.resolve({ ok: false, error: "empty-comment" });
        }
        comment.name = comment.anonymous ? "a participant" : (s.name || "Guest");
        comment.senderId = s.me;
        // Record on own device: profile note + own receipt lines.
        s.myComments = s.myComments || [];
        s.myComments.push(comment);
        try {
            var identity = ownProfileIdentity();
            if (identity.pid && comment.topicId && window.SX && window.SX.State &&
                typeof window.SX.State.appendNote === "function") {
                window.SX.State.appendNote(identity.pid, comment.topicId,
                    ("[room comment] " + comment.text).slice(0, 255), false);
            }
        } catch (e) { /* receipt copy below still records it */ }
        var send;
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            acceptRoomComment(comment);
            send = Promise.resolve();
        } else {
            var cGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
            var cTargetId = cGroup ? cGroup.facilitatorId : s.hostId;
            var cTarget = s.members[cTargetId];
            var cPub = cGroup && cTarget ? cTarget.pub : s.info.hostPub;
            send = cPub ? pairwiseKey(s.pair.privateKey, cPub).then(function (k) {
                return s.post("comment", comment, cTargetId, k);
            }) : Promise.reject({ error: "facilitator phone not reachable yet" });
        }
        return send.then(function () {
            status(comment.anonymous
                ? "Comment sent anonymously to the host and facilitator; recorded on your device."
                : "Comment sent as " + comment.name + " to the host and facilitator; recorded on your device.");
            renderLive(true);
            return { ok: true, comment: comment };
        }).catch(function (e) {
            status((e && e.error) || "Comment could not send; it is still recorded on your device.", true);
            return { ok: false, error: (e && e.error) || "send-failed", comment: comment };
        });
    }



    /* Private ask (Jason, 2026-12-21; sealed 23:54):
       participant asks Steward AI alone. Words go only to
       the Steward voice worker (typed-ask channel) and the
       answer routes sealed back to this seat only. MCP gets
       an aggregate signal with NO text and NO name, so
       room_status can never show the facilitator the words,
       the asker, or an exact count — band only past
       threshold. Never broadcast, never spoken to the group,
       never record_note. Veiled askers anonymous. */
    function relayPrivateAsk(ask) {
        var s = ui.session, m = ui.mcp;
        if (!s || !ask.clientId || !ask.text) return Promise.resolve(null);
        s._privateAskRelayed = s._privateAskRelayed || {};
        if (s._privateAskRelayed[ask.clientId]) return Promise.resolve(null);
        s._privateAskRelayed[ask.clientId] = true;
        /* Typed Steward-alone ask for the voice worker,
           stable id = client ask id (dedupe end to end).
           This is the ONLY path the words take. */
        queueTypedAsk({ id: ask.clientId,
            seat_id: ask.senderId, audience: "steward_only",
            anonymous: !!ask.anonymous,
            topic_id: ask.topicId, text: ask.text });
        if (!m || !m.bindingId || m.stopped) {
            return Promise.resolve(null);
        }
        /* Aggregate signal only: no text, no name. Seat id
           rides solely for server-side hashing/dedupe and is
           never output; facilitator sees band/topic only. */
        return mcpPost({
            action: "host_private_ask", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            seat_id: ask.senderId, kind: ask.kind || "question",
            anonymous: !!ask.anonymous, topic_id: ask.topicId,
            audience: "steward_only",
            client_ask_id: ask.clientId
        }).catch(function () { return null; });
    }
    function sendPrivateAsk(text, opts) {
        opts = opts || {};
        var s = ui.session;
        text = String(text || "").trim().slice(0, 1000);
        if (!s || !text) { status("Write your private question first.", true); return Promise.resolve({ ok: false }); }
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before asking.", true);
            return Promise.resolve({ ok: false });
        }
        var pending = (s.myPrivateAsks || []).filter(function (a) { return !a.answer; }).length;
        if (pending >= 3) {
            status("Three private questions are already waiting for an answer.", true);
            return Promise.resolve({ ok: false, error: "rate-limited" });
        }
        var ask = { clientId: randId("pask"), text: text,
            kind: opts.kind === "catch_up" ? "catch_up" : "question",
            topicId: s.focus ? s.focus.topicId : null,
            anonymous: !!s.veil, answer: null,
            at: new Date().toISOString() };
        s.myPrivateAsks = s.myPrivateAsks || [];
        s.myPrivateAsks.push(ask);
        /* No dead air (Jason, 2026-12-21 23:54): if Steward
           has not answered in 45s the asker gets a plain
           unavailable answer on their own device instead of
           waiting forever. A late real answer replaces it. */
        var askTimer = sxTimers().setTimeout(function () {
            if (ui.session !== s || ask.answer) return;
            ask.answer = "Steward did not answer just now — " +
                "it may still be waking up. Ask again in a " +
                "moment; your words were not relayed to the " +
                "host or facilitator.";
            ask.timedOut = true;
            ask.answerAt = new Date().toISOString();
            status("Steward did not answer just now — ask again in a moment.", true);
            renderLive(true);
        }, 45000);
        if (askTimer && typeof askTimer.unref === "function") {
            askTimer.unref();
        }
        var send;
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            send = relayPrivateAsk(Object.assign({}, ask, {
                name: ask.anonymous ? "a participant" : (s.name || "Guest"),
                senderId: s.me }));
        } else {
            var paGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
            var paTargetId = paGroup ? paGroup.facilitatorId : s.hostId;
            var paPub;
            try { paPub = directPeer(s, paTargetId); } catch (_) { paPub = null; }
            send = paPub ? pairwiseKey(s.pair.privateKey, paPub).then(function (k) {
                return s.post("private-ask", ask, paTargetId, k);
            }) : Promise.reject({ error: "facilitator phone not reachable yet" });
        }
        return send.then(function () {
            status("Sent to Steward AI — your words are never relayed.");
            renderLive(true);
            return { ok: true, ask: ask };
        }).catch(function (e) {
            status((e && e.error) || "Private question could not send.", true);
            return { ok: false };
        });
    }
    /* Lost participant (Jason, 2026-12-21): BOTH a button and
       a voice expression, same action. The button is primary:
       discoverable, no mic consent, works Veiled/text-only.
       In private voice, "I'm lost / catch me up / re-explain"
       triggers the same private catch-up in-session (worker
       prompt contract in docs/collaboration/LOST-SIGNAL.md).
       Catch-up rides private ask kind=catch_up: answer goes
       to that seat only, never broadcast or mentioned. */
    function sendPrivateCatchup() {
        return sendPrivateAsk(
            "Please privately re-explain the current topic in " +
            "plain words and catch me up on what I may have " +
            "missed: where the discussion is, what changed, " +
            "and what the current question is. Answer only me; " +
            "do not mention this to the group.",
            { kind: "catch_up" });
    }
        return {
            postSharePayload: postSharePayload, sendShareSnapshot: sendShareSnapshot, setSharing: setSharing,
            normalizeRoomComment: normalizeRoomComment, forwardCommentToMcp: forwardCommentToMcp, flushCommentsToMcp: flushCommentsToMcp,
            acceptRoomComment: acceptRoomComment, sendRoomComment: sendRoomComment, relayPrivateAsk: relayPrivateAsk,
            sendPrivateAsk: sendPrivateAsk, sendPrivateCatchup: sendPrivateCatchup
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_SHARE_COMMENT_PRIVATE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_SHARE_COMMENT_PRIVATE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
