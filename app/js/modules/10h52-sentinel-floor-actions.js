/* ================================================================
   10h52-sentinel-floor-actions.js — Session room, Phase 3 seam
   (Floor actions, rating-state forwarding, nudge/repair/steelman send, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var acceptRoomComment = deps.acceptRoomComment;
        var agendaTopicIds = deps.agendaTopicIds;
        var breakoutActive = deps.breakoutActive;
        var breakoutGroupFor = deps.breakoutGroupFor;
        var cloneJson = deps.cloneJson;
        var convRecord = deps.convRecord;
        var hostAssignmentOf = deps.hostAssignmentOf;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isCohost = deps.isCohost;
        var isConsoleOnly = deps.isConsoleOnly;
        var mcpPost = deps.mcpPost;
        var memberConsoleOnly = deps.memberConsoleOnly;
        var memberLabel = deps.memberLabel;
        var normalizeNudge = deps.normalizeNudge;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var noteLostSignal = deps.noteLostSignal;
        var orderedMemberIds = deps.orderedMemberIds;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownProfileDetails = deps.ownProfileDetails;
        var pairwiseKey = deps.pairwiseKey;
        var ratingSurface = deps.ratingSurface;
        var renderLive = deps.renderLive;
        var sanitizeProfileDetails = deps.sanitizeProfileDetails;
        var shareScopeAllows = deps.shareScopeAllows;
        var status = deps.status;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var updateNudgePanel = deps.updateNudgePanel;

    /* Tap-to-identify speaker (2026-12-16; Dance ruling
       2026-12-17: speaker identification, not seizure): tap to
       identify yourself as speaking; if someone else is identified
       the tap queues your identification next, and clearing passes
       identification automatically. No enforced order and no gag —
       anyone may speak or comment at any time. The host
       phone is the single arbiter: guests send sealed tap intents
       pairwise to the host, the host broadcasts floor state to the
       room and forwards it to the MCP room record, so the
       facilitator's room_status always names the current speaker
       and queue. Veiled participants hold/queue anonymously. A
       holder who goes quiet for FLOOR_IDLE_MS, leaves, or is
       removed releases automatically to the next in queue. The
       host may identify themselves as speaking (the previously
       identified speaker queues first to re-identify). Internal
       action names (request/release/seize) are kept for wire
       compatibility; every label and prompt says identification. */
    var FLOOR_IDLE_MS = 120000;
    function normalizeFloorPerson(raw) {
        if (!raw || typeof raw !== "object" || !raw.id) return null;
        var anonymous = !!raw.anonymous;
        return { id: String(raw.id).slice(0, 80),
            seat_id: String(raw.seat_id || raw.id).slice(0, 80),
            name: anonymous ? "a participant" : String(raw.name || "Guest (unnamed seat)").slice(0, 80),
            guest: !!raw.guest, anonymous: anonymous,
            since: raw.since || null, expiresAt: raw.expiresAt || null,
            at: raw.at || null };
    }
    function normalizeFloorState(raw) {
        if (!raw || typeof raw !== "object") return null;
        var queue = (Array.isArray(raw.queue) ? raw.queue : [])
            .map(normalizeFloorPerson).filter(Boolean).slice(0, 20);
        return { holder: normalizeFloorPerson(raw.holder), queue: queue,
            lastSpeaker: normalizeFloorPerson(raw.lastSpeaker),
            seq: Math.max(0, Math.floor(Number(raw.seq) || 0)) };
    }
    function floorGrant(state, person, now) {
        state.holder = { id: person.id, seat_id: person.seat_id || person.id,
            name: person.name, guest: !!person.guest,
            anonymous: !!person.anonymous, since: now,
            expiresAt: now + FLOOR_IDLE_MS, at: null };
        state.queue = state.queue.filter(function (q) { return q.id !== person.id; });
    }
    // Pure arbitration: returns the next state (seq bumped only on
    // an actual change), so the protocol is testable without a room.
    function applyFloorAction(rawState, action, person, opts) {
        opts = opts || {};
        var now = opts.now || Date.now();
        var state = normalizeFloorState(rawState) || { holder: null, queue: [], lastSpeaker: null, seq: 0 };
        var prevHolder = state.holder;
        var before = JSON.stringify([state.holder && state.holder.id,
            state.queue.map(function (q) { return q.id; })]);
        /* Hold toggle (Jason, 2026-12-18): one speaker at a time,
           synced host->all phones. Pressing Hold to talk claims
           identification at once (steals, no queue); releasing
           clears it. Legacy request/seize keep toggle semantics
           for older clients. Wire names kept. */
        if (action === "claim" && person && person.id) {
            floorGrant(state, person, now);
            state.queue = [];
        } else if ((action === "request" || action === "seize") && person && person.id) {
            if (state.holder && state.holder.id === person.id) {
                state.holder = null; state.queue = [];
            } else floorGrant(state, person, now);
            state.queue = [];
        } else if ((action === "release" || action === "cancel") && person) {
            if (state.holder && (state.holder.id === person.id || opts.hostOverride)) {
                state.holder = null;
            }
            state.queue = [];
        } else if (action === "leave" && person) {
            state.queue = [];
            if (state.holder && state.holder.id === person.id) state.holder = null;
        } else if (action === "timeout") {
            if (state.holder && state.holder.expiresAt && now >= state.holder.expiresAt) {
                state.holder = null; state.queue = [];
            }
        } else if (action === "extend" && person) {
            if (state.holder && state.holder.id === person.id) {
                state.holder.expiresAt = now + FLOOR_IDLE_MS;
            }
        }
        var after = JSON.stringify([state.holder && state.holder.id,
            state.queue.map(function (q) { return q.id; })]);
        if (prevHolder && (!state.holder || state.holder.id !== prevHolder.id)) {
            state.lastSpeaker = { id: prevHolder.id, seat_id: prevHolder.seat_id || prevHolder.id,
                name: prevHolder.name, guest: !!prevHolder.guest,
                anonymous: !!prevHolder.anonymous, releasedAt: now };
        }
        if (after !== before) state.seq += 1;
        return state;
    }
    function floorPersonFor(s, memberId) {
        if (memberId === s.me) {
            return { id: s.me, seat_id: s.me, name: s.veil ? "a participant" : (s.name || "Guest (unnamed seat)"),
                guest: !s.name, anonymous: !!s.veil };
        }
        var m = s.members[memberId] || {};
        var label = memberLabel(s, m);
        return { id: memberId, seat_id: memberId,
            name: m.veil ? "a participant" : (label && label !== "Guest" ? label : "Guest (unnamed seat)"),
            guest: !m.name, anonymous: !!m.veil };
    }
    function buildParticipantsSnapshot(s) {
        var admitted = [], pending = 0;
        var selfM = s.members && s.members[s.me];
        if (selfM) selfM.details = isConsoleOnly(s) ? {}
            : ownProfileDetails(normalizeShareConsent(s.share, s.info));
        var scope = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        Object.keys(s.members || {}).forEach(function (id) {
            var m = s.members[id];
            if (!m) return;
            if (scope && scope.memberIds.indexOf(id) < 0) return;
            if (m.admitted && ratingSurface(s,id)!==id) return;
            if (m.admitted) admitted.push({ id: id, member: m });
            else pending += 1;
        });
        var assignment = hostAssignmentOf(s);
        return {
            host: { name: s.veil ? "a participant" : String(s.name || "Host").slice(0, 80),
                anonymous: !!s.veil, seat_id: assignment.hostSeatId,
                console_only: memberConsoleOnly(s, assignment.hostSeatId) },
            cohosts: assignment.cohostSeatIds.filter(function (id) {
                return admitted.some(function (x) { return x.id === id; });
            }).map(function (id) {
                var m = s.members[id] || {};
                return { seat_id: id,
                    name: m.veil ? "a participant" : memberLabel(s, m).slice(0, 80),
                    anonymous: !!m.veil, console_only: memberConsoleOnly(s, id) };
            }),
            seats: orderedMemberIds(s).filter(function (id) {
                return admitted.some(function (x) { return x.id === id; });
            }).map(function (id) {
                var m = s.members[id] || {};
                return { seat_id: id,
                    name: m.veil ? "a participant" : memberLabel(s, m).slice(0, 80),
                    anonymous: !!m.veil,
                    console_only: memberConsoleOnly(s, id),
                    role: id === assignment.hostSeatId ? "host"
                        : (assignment.cohostSeatIds.indexOf(id) >= 0 ? "cohost" : "participant") };
            }),
            /* Addressable host (2026-12-27): a host device that
               rates is an addressable participant like any
               phone — excluding s.me unconditionally left Sage
               never asking the rating host. Console-only (or
               not-yet-claimed) host seat stays unaddressable;
               ratingSurface dedupe above keeps one seat per
               profile when the same person also has a phone. */
            addressable: admitted.filter(function (x) {
                return (x.id !== s.me || s.ratingParticipation === true) &&
                    !memberConsoleOnly(s, x.id) && !x.member.veil && x.member.name;
            }).map(function (x) { return memberLabel(s, x.member).slice(0, 80); }),
            distinct_profile_count: Object.keys(admitted.reduce(function (acc, x) {
                if (x.member.profileUuid) acc[x.member.profileUuid] = true;
                return acc;
            }, {})).length,
            duplicate_profile_seats: 0, // one logical participant per profile
            veiled_count: admitted.filter(function (x) {
                return !!x.member.veil; }).length,
            admitted_count: admitted.length,
            pending_count: pending,
            profiles: admitted.filter(function (x) {
                if (memberConsoleOnly(s, x.id)) return false;
                var c = normalizeShareConsent(x.member.share, s.info);
                return !x.member.veil && c.audience !== "private" && c.detailFields.length &&
                    x.member.details && Object.keys(x.member.details).length;
            }).map(function (x) {
                var c = normalizeShareConsent(x.member.share, s.info);
                return { name: memberLabel(s, x.member).slice(0, 80),
                    audience: c.audience,
                    details: sanitizeProfileDetails(x.member.details, c.detailFields) };
            }).slice(0, 50)
        };
    }
    function forwardFloorToMcp(force) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped) {
            return Promise.resolve(null);
        }
        var f = s.floor || { holder: null, queue: [], seq: 0 };
        var payload = {
            action: "host_floor", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret, seq: f.seq, seq: f.seq || 0,
            seq: f.seq || 0,
            holder: f.holder ? { seat_id: f.holder.seat_id || f.holder.id,
                name: f.holder.name, guest: !!f.holder.guest,
                anonymous: !!f.holder.anonymous,
                since: f.holder.since || null } : null,
            last_speaker: f.lastSpeaker ? { seat_id: f.lastSpeaker.seat_id || f.lastSpeaker.id,
                name: f.lastSpeaker.name, guest: !!f.lastSpeaker.guest,
                anonymous: !!f.lastSpeaker.anonymous,
                released_at: f.lastSpeaker.releasedAt || null } : null,
            queue: (f.queue || []).map(function (q) {
                return { seat_id: q.seat_id || q.id, name: q.name,
                    guest: !!q.guest, anonymous: !!q.anonymous }; }),
            participants: buildParticipantsSnapshot(s)
        };
        var signature = JSON.stringify([payload.seq, payload.holder,
            payload.queue, payload.participants]);
        if (!force && m.floorSignature === signature) {
            return Promise.resolve(null);
        }
        return mcpPost(payload).then(function (res) {
            if (res && !res.error) m.floorSignature = signature;
            return res;
        }).catch(function () { return null; });
    }
    /* Live rating state forwarding (Steward meta-feedback Phase A,
       Jason ruling 2026-12-17): the host phone is the privacy
       enforcement point. GROUP-sharing opt-ins and host-audience
       opt-ins are named or valued for the facilitator (Jason,
       2026-12-19: host-only means host and facilitator only —
       each shared entry carries its audience so host-audience
       values are never disclosed to the group); private and
       Veiled ratings never leave this device toward the
       facilitator. Breakout subgroup snapshots stay group-only:
       host-audience consent was given to the room host, not a
       subgroup facilitator. Completion counts cover those
       opt-ins only, so a private rating cannot be inferred
       from a count moving. Advocacy/receptivity stay separate;
       unrated is absent, never neutral. No new consent surface:
       this reuses the existing opt-in exactly. */
    function sanitizeRatingForSteward(rating, depth) {
        depth = depth || 0;
        if (typeof rating === "number" && Number.isFinite(rating)) {
            return Math.max(-100, Math.min(100, Math.round(rating)));
        }
        if (!rating || typeof rating !== "object" || depth > 1) return null;
        var out = {};
        Object.keys(rating).forEach(function (k) {
            if (!/^[A-Za-z0-9_.:-]{1,64}$/.test(k)) return;
            var v = sanitizeRatingForSteward(rating[k], depth + 1);
            if (v != null) out[k] = v;
        });
        return Object.keys(out).length ? out : null;
    }
    function buildRatingStateSnapshot(s) {
        if (!s) return null;
        var scope = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var members = Object.keys(s.members || {}).filter(function (id) {
            return ratingSurface(s,id)===id && (!scope || scope.memberIds.indexOf(id) >= 0);
        }).map(function (id) {
            return s.members[id];
        }).filter(function (m) { return m && m.admitted && !m.consoleOnly; });
        // Console-only seats run the room; they are not rating participants.
        var groupMembers = members.filter(function (m) {
            var consent = normalizeShareConsent(m.share, s.info);
            return !m.veil && consent.audience === "group";
        });
        var hostMembers = scope ? [] : members.filter(function (m) {
            var consent = normalizeShareConsent(m.share, s.info);
            return !m.veil && consent.audience === "host";
        });
        var facilitatorMembers = groupMembers.concat(hostMembers);
        var topicIds = agendaTopicIds(s);
        if (s.focus && s.focus.topicId && topicIds.indexOf(s.focus.topicId) < 0) {
            topicIds.push(s.focus.topicId);
        }
        // Item 10 (Jason 2026-12-25): a phone puck placement on
        // the live topic must surface even when agenda/focus ids
        // lag the rating key — include every topic an eligible
        // sharer actually rated (scope still enforced below).
        facilitatorMembers.forEach(function (m) {
            [m.ratings, m.profile && m.profile.ratings].forEach(function (bag) {
                Object.keys(bag || {}).forEach(function (tid) {
                    if (topicIds.indexOf(tid) < 0) topicIds.push(tid);
                });
            });
        });
        var topics = {};
        topicIds.forEach(function (tid) {
            var eligible = facilitatorMembers.filter(function (m) {
                return shareScopeAllows(s, normalizeShareConsent(m.share, s.info), tid);
            });
            var shared = [];
            var completed = 0;
            eligible.forEach(function (m) {
                if ((m.done && m.done[tid]) || (m.ratings && m.ratings[tid] != null)
                    || (m.profile && m.profile.ratings && m.profile.ratings[tid] != null)) completed += 1;
                var rawRating = m.ratings && m.ratings[tid] != null ? m.ratings[tid]
                    : (m.profile && m.profile.ratings ? m.profile.ratings[tid] : null);
                var rating = rawRating != null
                    ? sanitizeRatingForSteward(rawRating) : null;
                if (rating != null) {
                    shared.push({ name: String(m.name || "Guest (unnamed seat)").slice(0, 80),
                        audience: normalizeShareConsent(m.share, s.info).audience,
                        rating: rating });
                }
            });
            topics[tid] = {
                eligible_count: eligible.length,
                completed_count: completed,
                shared: shared
            };
        });
        return {
            admitted_count: members.length,
            eligible_count: facilitatorMembers.length,
            group_shared_count: groupMembers.length,
            host_shared_count: hostMembers.length,
            current_topic_id: s.focus ? s.focus.topicId : null,
            topics: topics
        };
    }
    function forwardRatingStateToMcp(force) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped ||
            m.ratingStateInFlight) {
            return Promise.resolve(null);
        }
        var snapshot = buildRatingStateSnapshot(s);
        if (!snapshot) return Promise.resolve(null);
        var signature = JSON.stringify(snapshot);
        if (!force && m.ratingStateSignature === signature) {
            return Promise.resolve(null); // unchanged; deltas stay honest
        }
        m.ratingStateSeq = (m.ratingStateSeq || 0) + 1;
        snapshot.seq = m.ratingStateSeq;
        m.ratingStateInFlight = true;
        return mcpPost({
            action: "host_rating_state", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            rating_state: snapshot
        }).then(function (res) {
            m.ratingStateInFlight = false;
            if (res && !res.error) m.ratingStateSignature = signature;
            return res;
        }).catch(function () { m.ratingStateInFlight = false; return null; });
    }
    function broadcastFloor() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return Promise.resolve(null);
        forwardFloorToMcp();
        if (breakoutActive(s) && isBreakoutFacilitator(s)) {
            return s.post("breakout", { action: "floor",
                groupId: ownBreakoutGroup(s).id,
                floor: cloneJson(s.floor) }).catch(function () { return null; });
        }
        if (s.info) s.info.floor = cloneJson(s.floor);
        return s.post("floor", { floor: cloneJson(s.floor) }).catch(function () { return null; });
    }
    function handleFloorIntent(action, memberId) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return null;
        if (breakoutActive(s) && memberId &&
            !breakoutGroupFor(s, memberId)) return null;
        if (breakoutActive(s) && memberId &&
            breakoutGroupFor(s, memberId).id !== ownBreakoutGroup(s).id) return null;
        if (["claim", "request", "release", "cancel", "seize", "leave", "timeout", "extend"]
            .indexOf(action) < 0) return null;
        var person = memberId ? floorPersonFor(s, memberId) : null;
        var prevSeq = (s.floor && s.floor.seq) || 0;
        s.floor = applyFloorAction(s.floor, action, person,
            { hostOverride: memberId === s.me });
        if (s.floor.seq !== prevSeq) {
            var holder = s.floor.holder;
            convRecord(function (ledger) {
                ledger.recordFloorHolder(holder ? {
                    id: holder.id, name: holder.name,
                    anonymous: !!holder.anonymous } : null);
            });
            status(holder
                ? "Speaker identified: " + holder.name + " is speaking" +
                    "."
                : "No speaker identified — hold Hold to talk to identify yourself as speaking.");
            broadcastFloor();
            renderLive(true);
        }
        return s.floor;
    }
    function checkFloorTimeout() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !s.floor || !s.floor.holder) return;
        if (s.floor.holder.expiresAt && Date.now() >= s.floor.holder.expiresAt) {
            handleFloorIntent("timeout", null);
        }
    }
    function tapFloor(action) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before identifying yourself as speaking.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            handleFloorIntent(action, s.me);
            return Promise.resolve({ ok: true, floor: cloneJson(s.floor) });
        }
        var fGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var fTargetId = fGroup ? fGroup.facilitatorId : s.hostId;
        var fTarget = s.members[fTargetId];
        var fPub = fGroup && fTarget ? fTarget.pub : s.info.hostPub;
        if (!fPub) return Promise.resolve({ ok: false, error: "Sage-not-reachable" });
        return pairwiseKey(s.pair.privateKey, fPub).then(function (k) {
            return s.post("floor", { action: action, seat_id: s.me,
                name: s.veil ? "a participant" : (s.name || "Guest (unnamed seat)"),
                guest: !s.name, anonymous: !!s.veil }, fTargetId, k);
        }).then(function () {
            status(action === "release" ? "Speaker identification cleared." : "You are identified as speaking — every phone shows it.");
            return { ok: true };
        }).catch(function (e) {
            status((e && e.error) || "Speaker identification could not send.", true);
            return { ok: false, error: (e && e.error) || "send-failed" };
        });
    }
    function forwardNudgeToMcp(topicId, voterId, role, veiled) {
        var s = ui.session;
        if (!s || s.role !== "host" || !topicId) return;
        acceptRoomComment({
            clientId: "nudge-" + voterId + "-" + topicId + "-" + (s.focusSeq || 0),
            text: "[suggest topic] " + (veiled ? "A participant" : "Someone") +
                " wants to talk about: " + topicLabel(topicId) + " (" + topicId + ")" +
                (role ? " [" + role + " signal]" : ""),
            topicId: topicId, anonymous: !!veiled, source: "typed",
            name: veiled ? "a participant" : "Room signal", senderId: voterId
        });
    }
    function sendNudge(choice, topicId, opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        /* Host suggestion (2026-12-25): long-press Previous/Next
           on the host console suggests a topic to the
           facilitator. That is host conduct, not a rating vote,
           so a console-only host seat may send it. */
        if (isConsoleOnly(s) &&
                !(opts.hostSuggestion && choice === "topic" &&
                  s.role === "host")) {
            status("Console only — this device does not vote or rate. Nudge from your participant phone.", true);
            return Promise.resolve({ ok: false, error: "console-only" });
        }
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before nudging.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        var nudge = normalizeNudge({ choice: choice, topicId: topicId,
            focusSeq: s.focusSeq || 0, veiled: !!s.veil,
            role: s.role === "host" ? "host"
                : isCohost(s) ? "cohost" : "audience" });
        if (!nudge) {
            status("That nudge could not be read; nothing was sent.", true);
            return Promise.resolve({ ok: false, error: "invalid-nudge" });
        }
        if (nudge.choice === "clear") { delete s.nudges[s.me]; s.myNudge = null; }
        else { s.nudges[s.me] = nudge; s.myNudge = nudge; }
        if (choice === "topic" && s.role === "host")
            forwardNudgeToMcp(topicId, s.me, nudge.role, nudge.veiled);
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            convRecord(function (ledger) {
                ledger.recordNudge({ choice: nudge.choice,
                    topicId: nudge.topicId,
                    focusTopicId: s.focus ? s.focus.topicId : null });
            });
        }
        var send;
        if (s.info && s.info.distribution === "everyone") {
            send = s.post("nudge", nudge);
        } else if (s.role === "host") {
            // Host-only distribution: the host's own vote stays on
            // the host phone; only the aggregate ever shows.
            send = Promise.resolve();
        } else {
            // Host-only: seal the vote pairwise to the host, exactly
            // like a host-only rating. Other phones never receive it.
            send = pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
                return s.post("nudge", nudge, s.hostId, k);
            });
        }
        return send.then(function () {
            if (!opts.hostSuggestion) status(nudge.choice === "clear" ? "Nudge cleared."
                : "Nudge sent sealed — " + (s.info && s.info.distribution === "everyone"
                    ? "the room sees the count." : "only the count reaches the host; no name attached."));
            updateNudgePanel();
            return { ok: true, nudge: nudge };
        }).catch(function (e) {
            status((e && e.error) || "Nudge could not send.", true);
            return { ok: false, error: (e && e.error) || "send-failed" };
        });
    }
    function sendRepairSignal() {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before signalling.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            convRecord(function (ledger) {
                ledger.recordRepair({ topicId: s.focus ? s.focus.topicId : null });
            });
            var forwarded = typeof noteLostSignal === "function"
                ? !!noteLostSignal(s.me, { hostDirect: true }) : false;
            status(forwarded
                ? "Signalled the Sage: say that again / I'm lost."
                : "Counted: say that again / I'm lost. Only the count reaches the Sage.");
            return Promise.resolve({ ok: true, forwarded: forwarded });
        }
        var rGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var rTargetId = rGroup ? rGroup.facilitatorId : s.hostId;
        var rTarget = s.members[rTargetId];
        var rPub = rGroup && rTarget ? rTarget.pub : s.info.hostPub;
        if (!rPub) return Promise.resolve({ ok: false, error: "Sage-not-reachable" });
        return pairwiseKey(s.pair.privateKey, rPub).then(function (k) {
            return s.post("repair", { at: Date.now() }, rTargetId, k);
        }).then(function () {
            status("Counted: say that again / I'm lost. Only the count reaches the Sage; no name is stored with it.");
            return { ok: true };
        }).catch(function (e) {
            status((e && e.error) || "Signal could not send.", true);
            return { ok: false, error: (e && e.error) || "send-failed" };
        });
    }
    /* Conversation edges (Jason 2026-12-20): steelman marking is
       host/Sage only and counters only — the restatement
       words are never stored, nobody is scored, declining is
       complete and uncounted. Follow-up check-ins are opt-in,
       host-scheduled, and live only on this host device: no
       server push, no message to anyone; they surface when the
       host next opens the app or a room, and cancel deletes. */
    function markSteelman(state) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            status("Only the host marks steelman offers/restatements.", true);
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        var discussed = 0;
        var hl = s.focus && s.reasonHighlights[s.focus.topicId];
        if (hl && Array.isArray(hl.reasons)) {
            discussed = hl.reasons.filter(function (r) {
                return r && r.state === "discussed";
            }).length;
        }
        convRecord(function (ledger) {
            ledger.recordSteelman({ state: state,
                topicId: s.focus ? s.focus.topicId : null,
                discussedReasonCount: state === "completed" ? discussed : 0 });
        });
        status(state === "offered"
            ? "Steelman offer counted. Invite the restatement in their own words, checked with its holder, before any rebuttal."
            : "Restatement counted — only the count; the words are not stored.");
        renderLive(true);
        return Promise.resolve({ ok: true });
    }
        return {
            FLOOR_IDLE_MS: FLOOR_IDLE_MS, normalizeFloorPerson: normalizeFloorPerson, normalizeFloorState: normalizeFloorState,
            floorGrant: floorGrant, applyFloorAction: applyFloorAction, floorPersonFor: floorPersonFor,
            buildParticipantsSnapshot: buildParticipantsSnapshot, forwardFloorToMcp: forwardFloorToMcp, sanitizeRatingForSteward: sanitizeRatingForSteward,
            buildRatingStateSnapshot: buildRatingStateSnapshot, forwardRatingStateToMcp: forwardRatingStateToMcp, broadcastFloor: broadcastFloor,
            handleFloorIntent: handleFloorIntent, checkFloorTimeout: checkFloorTimeout, tapFloor: tapFloor,
            forwardNudgeToMcp: forwardNudgeToMcp, sendNudge: sendNudge, sendRepairSignal: sendRepairSignal,
            markSteelman: markSteelman
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FLOOR_ACTIONS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FLOOR_ACTIONS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
