        /* Conversational-ability extensions (Jason ruling
           2026-12-20, following Clawdia's audit of the design
           draft): one host-phone room event ledger, bounded and
           in-memory for the room's life, counters and timestamps
           only. No content, no private words, no Veiled material,
           no free text ever enters this module: callers pass IDs,
           counts, choices from fixed lists, and timestamps.
           Silence is not a position — timing never writes or
           infers a rating. Direction is never contracted —
           movement is counted per flank, never averaged. The
           affect proxy is redesigned per the audit: activity
           counters only (pace votes, comments, floor claims,
           shared-rating changes), labelled as activity, never as
           an emotion; heat and the safety check-in are not read
           here and no code path touches them. Named airtime is
           in-room only (facilitator + host, room life); close-out
           is distribution aggregates with no names or seat IDs. */
        var sxConvLedger = (function () {
            var MAX_EVENTS = 2000;
            function cleanId(v) {
                v = String(v == null ? "" : v);
                return /^[A-Za-z0-9_.:-]{1,80}$/.test(v) ? v : null;
            }
            function cleanSkin(v) {
                v = String(v == null ? "" : v);
                return /^[a-z]+capades$/.test(v) ? v : null;
            }
            function num(v) { v = Number(v); return Number.isFinite(v) ? v : 0; }
            function create(opts) {
                opts = opts || {};
                var roomSkin = cleanSkin(opts.roomSkin) || "flexcapades";
                var startedAt = num(opts.startedAt) || Date.now();
                // Original-agenda snapshot: the agenda mutates as
                // outside topics join it, so coverage and the
                // unasked list are measured against this baseline.
                var originalAgenda = [];
                (Array.isArray(opts.agendaTopicIds) ? opts.agendaTopicIds : [])
                    .forEach(function (tid) {
                        tid = cleanId(tid);
                        if (tid && originalAgenda.indexOf(tid) < 0) originalAgenda.push(tid);
                    });
                var L = {
                    roomSkin: roomSkin, startedAt: startedAt,
                    originalAgenda: originalAgenda,
                    events: 0, truncated: false,
                    focus: null, // {topicId, skin, source, at, firstResponseAt, responses}
                    focusHistory: [], // {topicId, skin, source, at, seconds, firstResponseSec}
                    focusedTopics: {}, revisits: 0,
                    steering: { focusBySource: {}, outsideAgenda: 0,
                        wandering: 0, hostOverrides: 0, vetoes: 0,
                        proposedSurfaced: 0 },
                    floor: { holder: null, since: 0, seats: {},
                        turns: 0, transfersWhileHeld: 0 },
                    comments: { typed: 0, dictated: 0, unknown: 0, bySeat: {} },
                    nudges: { stay: 0, next: 0, topic: 0, clear: 0,
                        byTopic: {}, suggested: {} },
                    movement: { byTopic: {}, totals: {} },
                    repair: { total: 0, byTopic: {} },
                    pause: { paused: false, since: 0, count: 0,
                        totalMs: 0 },
                    activity: { paceVotes: 0, comments: 0, floorClaims: 0,
                        sharedRatingChanges: 0, repairSignals: 0 },
                    lastVisibleResponseAt: 0
                };
                function bump() {
                    L.events += 1;
                    if (L.events > MAX_EVENTS) L.truncated = true;
                    return !L.truncated;
                }
                function vanillaOk(skin) {
                    // Defense in depth: a vanilla room never surfaces
                    // a Sex topic in any counter, even if a caller
                    // hands one in. Focus itself is already blocked.
                    return !(skin === "sexcapades" && roomSkin !== "sexcapades");
                }
                function closeFocus(at) {
                    if (!L.focus) return;
                    var f = L.focus;
                    L.focusHistory.push({ topicId: f.topicId, skin: f.skin,
                        source: f.source, at: f.at,
                        seconds: Math.max(0, Math.round((at - f.at) / 1000)),
                        firstResponseSec: f.firstResponseAt
                            ? Math.max(0, Math.round((f.firstResponseAt - f.at) / 1000))
                            : null,
                        responses: f.responses });
                    if (L.focusHistory.length > 500) L.focusHistory.shift();
                    L.focus = null;
                }
                function recordFocus(ev) {
                    ev = ev || {};
                    var topicId = cleanId(ev.topicId);
                    var skin = cleanSkin(ev.skin) || roomSkin;
                    if (!topicId || !vanillaOk(skin) || !bump()) return false;
                    var at = num(ev.at) || Date.now();
                    var source = ["host", "mcp-chat", "steward", "timer",
                        "cohost", "breakout"].indexOf(ev.source) >= 0
                        ? ev.source : "host";
                    closeFocus(at);
                    if (L.focusedTopics[topicId]) L.revisits += 1;
                    L.focusedTopics[topicId] = (L.focusedTopics[topicId] || 0) + 1;
                    L.steering.focusBySource[source] =
                        (L.steering.focusBySource[source] || 0) + 1;
                    if (ev.outsideAgenda) L.steering.outsideAgenda += 1;
                    if (skin !== roomSkin) L.steering.wandering += 1;
                    if (source === "host" && ev.hostOverride) L.steering.hostOverrides += 1;
                    L.focus = { topicId: topicId, skin: skin, source: source,
                        at: at, firstResponseAt: 0, responses: 0 };
                    return true;
                }
                function recordVisibleResponse(kind, at) {
                    // First *visible* response only: a shared rating,
                    // a comment, a floor claim, a nudge, a repair
                    // signal. Private rating is invisible here by
                    // design, so elapsed time is never read as a
                    // position or as refusal.
                    if (!["rating", "comment", "floor", "nudge", "repair"]
                        .indexOf(kind) < 0) return false;
                    at = num(at) || Date.now();
                    L.lastVisibleResponseAt = at;
                    if (L.focus) {
                        L.focus.responses += 1;
                        if (!L.focus.firstResponseAt) L.focus.firstResponseAt = at;
                    }
                    return true;
                }
                function seatRec(id, name, anonymous) {
                    if (!L.floor.seats[id]) {
                        L.floor.seats[id] = { id: id, name: anonymous ? null : (name || null),
                            anonymous: !!anonymous, identifiedSeconds: 0,
                            turns: 0, lastIdentifiedAt: 0 };
                    }
                    if (anonymous) { L.floor.seats[id].anonymous = true; L.floor.seats[id].name = null; }
                    return L.floor.seats[id];
                }
                function settleFloor(at) {
                    if (!L.floor.holder) return;
                    var rec = seatRec(L.floor.holder.id, L.floor.holder.name,
                        L.floor.holder.anonymous);
                    rec.identifiedSeconds += Math.max(0, (at - L.floor.since) / 1000);
                    L.floor.holder = null; L.floor.since = 0;
                }
                function recordFloorHolder(person, at) {
                    // Narrowed airtime: identification time, not
                    // speaking time. Hold-to-talk identifies; it is
                    // not a floor grant and transfers are not
                    // interruptions.
                    at = num(at) || Date.now();
                    if (!person) { settleFloor(at); return true; }
                    var id = cleanId(person.id);
                    if (!id || !bump()) return false;
                    if (L.floor.holder && L.floor.holder.id === id) return true;
                    if (L.floor.holder) L.floor.transfersWhileHeld += 1;
                    settleFloor(at);
                    var anonymous = !!person.anonymous;
                    var rec = seatRec(id, anonymous ? null
                        : String(person.name || "").slice(0, 80), anonymous);
                    rec.turns += 1; rec.lastIdentifiedAt = at;
                    L.floor.turns += 1;
                    L.activity.floorClaims += 1;
                    L.floor.holder = { id: id, name: rec.name, anonymous: anonymous };
                    L.floor.since = at;
                    recordVisibleResponse("floor", at);
                    return true;
                }
                function recordComment(ev) {
                    ev = ev || {};
                    if (!bump()) return false;
                    var source = ["typed", "dictated"].indexOf(ev.source) >= 0
                        ? ev.source : "unknown";
                    L.comments[source] += 1;
                    L.activity.comments += 1;
                    var id = cleanId(ev.senderId);
                    if (id && !ev.anonymous) {
                        L.comments.bySeat[id] = (L.comments.bySeat[id] || 0) + 1;
                    }
                    recordVisibleResponse("comment", num(ev.at) || Date.now());
                    return true;
                }
                function recordNudge(ev) {
                    ev = ev || {};
                    var choice = ["stay", "next", "topic", "clear"].indexOf(ev.choice) >= 0
                        ? ev.choice : null;
                    if (!choice || !bump()) return false;
                    L.nudges[choice] += 1;
                    if (choice !== "clear") L.activity.paceVotes += 1;
                    var focusTopic = cleanId(ev.focusTopicId) ||
                        (L.focus && L.focus.topicId);
                    if (focusTopic) {
                        var t = L.nudges.byTopic[focusTopic] ||
                            (L.nudges.byTopic[focusTopic] = { stay: 0, next: 0, topic: 0 });
                        if (choice !== "clear") t[choice] += 1;
                    }
                    var suggested = cleanId(ev.topicId);
                    if (choice === "topic" && suggested) {
                        L.nudges.suggested[suggested] =
                            (L.nudges.suggested[suggested] || 0) + 1;
                    }
                    recordVisibleResponse("nudge", num(ev.at) || Date.now());
                    return true;
                }
                function flankValues(rating) {
                    // Per flank, never contracted: a scalar is one
                    // flank; a bag contributes each key separately.
                    // Absent flank = no position, never zero.
                    var out = {};
                    if (typeof rating === "number" && Number.isFinite(rating)) {
                        out.value = rating; return out;
                    }
                    if (!rating || typeof rating !== "object") return out;
                    Object.keys(rating).forEach(function (k) {
                        if (!/^[A-Za-z0-9_.:-]{1,64}$/.test(k)) return;
                        var v = rating[k];
                        if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
                        else if (v && typeof v === "object") {
                            Object.keys(v).forEach(function (k2) {
                                if (/^[A-Za-z0-9_.:-]{1,64}$/.test(k2) &&
                                    typeof v[k2] === "number" && Number.isFinite(v[k2])) {
                                    out[k + "." + k2] = v[k2];
                                }
                            });
                        }
                    });
                    return out;
                }
                function recordMovement(ev) {
                    // Aggregate only: no seat, no speaker, no reason
                    // attribution. Callers pass shared ratings only
                    // (group / host-and-facilitator opt-ins); private
                    // and Veiled never reach here.
                    ev = ev || {};
                    var topicId = cleanId(ev.topicId);
                    var skin = cleanSkin(ev.skin) || roomSkin;
                    if (!topicId || !vanillaOk(skin) || !bump()) return false;
                    var before = flankValues(ev.before);
                    var after = flankValues(ev.after);
                    var flanks = {};
                    Object.keys(before).concat(Object.keys(after))
                        .forEach(function (k) { flanks[k] = true; });
                    var topic = L.movement.byTopic[topicId] ||
                        (L.movement.byTopic[topicId] = { skin: skin, flanks: {} });
                    var changed = false;
                    Object.keys(flanks).forEach(function (flank) {
                        var b = before[flank], a = after[flank];
                        var bucket = b == null && a != null ? "new"
                            : b != null && a == null ? "unrated"
                            : a > b ? "up" : a < b ? "down" : "unchanged";
                        if (bucket === "unchanged") return;
                        changed = true;
                        var tf = topic.flanks[flank] ||
                            (topic.flanks[flank] = { up: 0, down: 0, new: 0, unrated: 0 });
                        tf[bucket] += 1;
                        var tot = L.movement.totals[flank] ||
                            (L.movement.totals[flank] = { up: 0, down: 0, new: 0, unrated: 0 });
                        tot[bucket] += 1;
                    });
                    if (changed) {
                        L.activity.sharedRatingChanges += 1;
                        recordVisibleResponse("rating", num(ev.at) || Date.now());
                    }
                    return changed;
                }
                function pausedMs(now) {
                    return L.pause.totalMs + (L.pause.paused
                        ? Math.max(0, now - L.pause.since) : 0);
                }
                function effectiveMs(from, now) {
                    // Elapsed excluding paused time: room and
                    // silence clocks hold while paused, so thinking
                    // time is never read as silence.
                    var paused = pausedMs(now);
                    if (L.pause.paused && L.pause.since < from)
                        paused -= Math.max(0, from - L.pause.since);
                    // Pauses wholly before `from` are already in
                    // totalMs; approximate by capping at span.
                    return Math.max(0, (now - from) -
                        Math.min(paused, Math.max(0, now - from)));
                }
                function recordPause(ev) {
                    ev = ev || {};
                    if (L.pause.paused || !bump()) return false;
                    L.pause.paused = true;
                    L.pause.since = num(ev.at) || Date.now();
                    L.pause.count += 1;
                    return true;
                }
                function recordResume(ev) {
                    ev = ev || {};
                    if (!L.pause.paused || !bump()) return false;
                    var at = num(ev.at) || Date.now();
                    L.pause.totalMs += Math.max(0, at - L.pause.since);
                    L.pause.paused = false; L.pause.since = 0;
                    return true;
                }
                function recordRepair(ev) {
                    // Explicit control only. No inferred confusion,
                    // no content, sender never stored.
                    ev = ev || {};
                    if (!bump()) return false;
                    var topicId = cleanId(ev.topicId) || (L.focus && L.focus.topicId);
                    L.repair.total += 1;
                    L.activity.repairSignals += 1;
                    if (topicId) L.repair.byTopic[topicId] =
                        (L.repair.byTopic[topicId] || 0) + 1;
                    recordVisibleResponse("repair", num(ev.at) || Date.now());
                    return true;
                }
                function recordProposed(ev) {
                    ev = ev || {};
                    if (!bump()) return false;
                    if (ev.state === "vetoed") L.steering.vetoes += 1;
                    else if (ev.state === "surfaced") L.steering.proposedSurfaced += 1;
                    else return false;
                    return true;
                }
                function snapshotAgenda(ids) {
                    // Late agenda bind: snapshot only while nothing
                    // has focused yet, so the baseline stays honest.
                    if (L.focusHistory.length || L.focus || originalAgenda.length) return false;
                    (Array.isArray(ids) ? ids : []).forEach(function (tid) {
                        tid = cleanId(tid);
                        if (tid && originalAgenda.indexOf(tid) < 0) originalAgenda.push(tid);
                    });
                    return originalAgenda.length > 0;
                }
                function summary(now, ctx) {
                    now = num(now) || Date.now();
                    ctx = ctx || {};
                    var admitted = (Array.isArray(ctx.admitted) ? ctx.admitted : [])
                        .filter(function (a) { return a && cleanId(a.id); });
                    // Airtime live view: settle the current holder
                    // into a copy, never mutate on read.
                    var seats = {};
                    Object.keys(L.floor.seats).forEach(function (id) {
                        var r = L.floor.seats[id];
                        seats[id] = { id: id, name: r.name, anonymous: r.anonymous,
                            identified_seconds: Math.round(r.identifiedSeconds),
                            turns: r.turns,
                            seconds_since_last_identified: r.lastIdentifiedAt
                                ? Math.max(0, Math.round((now - r.lastIdentifiedAt) / 1000))
                                : null,
                            comments: L.comments.bySeat[id] || 0 };
                    });
                    if (L.floor.holder && seats[L.floor.holder.id]) {
                        seats[L.floor.holder.id].identified_seconds +=
                            Math.max(0, Math.round((now - L.floor.since) / 1000));
                    }
                    var neverIdentified = admitted.filter(function (a) {
                        return !seats[a.id] || !seats[a.id].turns;
                    });
                    var namedNever = admitted.length >= 5
                        ? neverIdentified.filter(function (a) { return !a.anonymous && a.name; })
                            .map(function (a) { return String(a.name).slice(0, 80); })
                        : [];
                    var totalIdentified = Object.keys(seats).reduce(function (acc, id) {
                        return acc + seats[id].identified_seconds;
                    }, 0);
                    var maxShare = totalIdentified
                        ? Math.max.apply(null, Object.keys(seats).map(function (id) {
                            return seats[id].identified_seconds / totalIdentified;
                        })) : 0;
                    var covered = originalAgenda.filter(function (tid) {
                        return L.focusedTopics[tid];
                    });
                    var neverFocused = originalAgenda.filter(function (tid) {
                        return !L.focusedTopics[tid];
                    });
                    var suggestedNever = Object.keys(L.nudges.suggested)
                        .filter(function (tid) { return !L.focusedTopics[tid]; });
                    var firstResponses = L.focusHistory
                        .map(function (f) { return f.firstResponseSec; })
                        .filter(function (v) { return v != null; });
                    return {
                        kind: "conversational_counters",
                        room_skin: roomSkin,
                        room_seconds: Math.max(0, Math.round(effectiveMs(startedAt, now) / 1000)),
                        truncated: L.truncated,
                        steering: {
                            focus_by_source: Object.assign({}, L.steering.focusBySource),
                            outside_agenda_focuses: L.steering.outsideAgenda,
                            wandering_focuses: L.steering.wandering,
                            host_overrides: L.steering.hostOverrides,
                            proposed_surfaced: L.steering.proposedSurfaced,
                            vetoed_count: L.steering.vetoes,
                            agenda_topics_original: originalAgenda.length,
                            agenda_topics_covered: covered.length,
                            topics_focused: Object.keys(L.focusedTopics).length,
                            revisits: L.revisits,
                            time_per_topic: L.focusHistory.slice(-50).map(function (f) {
                                return { topic_id: f.topicId, skin: f.skin,
                                    source: f.source, seconds: f.seconds };
                            }),
                            note: "Deviation from the agenda is reported neutrally; meandering is the design, not steering by itself."
                        },
                        silence: {
                            current_topic_id: L.focus ? L.focus.topicId : null,
                            seconds_since_focus: L.focus
                                ? Math.max(0, Math.round(effectiveMs(L.focus.at, now) / 1000)) : null,
                            seconds_since_last_visible_response: L.lastVisibleResponseAt
                                ? Math.max(0, Math.round(effectiveMs(L.lastVisibleResponseAt, now) / 1000))
                                : null,
                            first_visible_response_seconds: firstResponses,
                            note: "Timing only. Silence is not a position; a private response is invisible here, so elapsed time never means refusal."
                        },
                        airtime: {
                            identified_seconds_total: totalIdentified,
                            turns: L.floor.turns,
                            transfers_while_held: L.floor.transfersWhileHeld,
                            max_share: Math.round(maxShare * 100) / 100,
                            seats_never_identified: neverIdentified.length,
                            never_identified_names: namedNever,
                            seats: Object.keys(seats).map(function (id) { return seats[id]; })
                                .sort(function (a, b) {
                                    return b.identified_seconds - a.identified_seconds;
                                }),
                            comments: { typed: L.comments.typed,
                                dictated: L.comments.dictated,
                                unknown: L.comments.unknown },
                            note: "Identification time, not speaking time. Invite the quiet seat in; never treat quiet as a deficit or an obligation."
                        },
                        movement: {
                            by_topic: JSON.parse(JSON.stringify(L.movement.byTopic)),
                            totals_by_flank: JSON.parse(JSON.stringify(L.movement.totals)),
                            note: "Aggregate counts of shared-rating changes per flank, never averaged, no seat/speaker/reason attribution. Sharers only — no movement may mean nobody shared. Correlation is not causation."
                        },
                        repair: {
                            explicit_signals: L.repair.total,
                            by_topic: Object.assign({}, L.repair.byTopic),
                            revisits: L.revisits,
                            note: "Explicit say-that-again signals only; nothing inferred from content."
                        },
                        pause: {
                            paused: L.pause.paused,
                            count: L.pause.count,
                            total_seconds: Math.round(pausedMs(now) / 1000),
                            current_seconds: L.pause.paused
                                ? Math.round((now - L.pause.since) / 1000) : 0,
                            note: "Anyone may pause the facilitator to think; the pauser or the host resumes with a one-line recap. Room and silence clocks hold while paused. Count and duration only — never who paused or why."
                        },
                        unasked: {
                            agenda_never_focused: neverFocused,
                            suggested_never_focused: suggestedNever,
                            vetoed_count: L.steering.vetoes,
                            note: "Vetoed topics are counted only and must never be resurfaced. Skipped is not the same as avoided."
                        },
                        activity_counters: Object.assign({}, L.activity, {
                            pace_by_topic: JSON.parse(JSON.stringify(L.nudges.byTopic)),
                            note: "Activity counters only — pace votes, comments, floor claims, shared-rating changes, repair signals. Not an emotion measure; never name an emotion for a participant from these."
                        })
                    };
                }
                function closeOut(now) {
                    // Aggregate-only persistence shape: no names, no
                    // seat IDs, no topic IDs. Small-room detail
                    // stays in the room and dies with it.
                    var s = summary(now, {});
                    var first = s.silence.first_visible_response_seconds;
                    return {
                        room_seconds: s.room_seconds,
                        topics_focused: s.steering.topics_focused,
                        agenda_topics_original: s.steering.agenda_topics_original,
                        agenda_topics_covered: s.steering.agenda_topics_covered,
                        outside_agenda_focuses: s.steering.outside_agenda_focuses,
                        wandering_focuses: s.steering.wandering_focuses,
                        host_overrides: s.steering.host_overrides,
                        vetoed_count: s.steering.vetoed_count,
                        revisits: s.steering.revisits,
                        identified_seconds_total: s.airtime.identified_seconds_total,
                        floor_turns: s.airtime.turns,
                        transfers_while_held: s.airtime.transfers_while_held,
                        max_identified_share: s.airtime.max_share,
                        comments_typed: s.airtime.comments.typed,
                        comments_dictated: s.airtime.comments.dictated,
                        pace_votes: s.activity_counters.paceVotes,
                        shared_rating_changes: s.activity_counters.sharedRatingChanges,
                        repair_signals: s.repair.explicit_signals,
                        pause_count: s.pause.count,
                        pause_seconds: s.pause.total_seconds,
                        agenda_never_focused_count: s.unasked.agenda_never_focused.length,
                        suggested_never_focused_count: s.unasked.suggested_never_focused.length,
                        first_response_count: first.length,
                        first_response_avg_seconds: first.length
                            ? Math.round(first.reduce(function (a, b) { return a + b; }, 0) / first.length)
                            : null,
                        movement_totals_by_flank: s.movement.totals_by_flank
                    };
                }
                function text(now, ctx) {
                    var s = summary(now, ctx);
                    var lines = [];
                    lines.push("Conversational counters (counters/timestamps only; no content, private, or Veiled material): steering focuses by source " +
                        (Object.keys(s.steering.focus_by_source).map(function (k) {
                            return k + " " + s.steering.focus_by_source[k];
                        }).join(", ") || "none yet") +
                        "; agenda covered " + s.steering.agenda_topics_covered + " of " +
                        s.steering.agenda_topics_original + " original topics; outside-agenda " +
                        s.steering.outside_agenda_focuses + ", wandering " +
                        s.steering.wandering_focuses + ", host overrides " +
                        s.steering.host_overrides + ", vetoed " + s.steering.vetoed_count +
                        ". " + s.steering.note);
                    lines.push("Silence clocks: " + (s.silence.seconds_since_focus == null
                        ? "no topic focused yet"
                        : s.silence.seconds_since_focus + "s since focus, " +
                            (s.silence.seconds_since_last_visible_response == null
                                ? "no visible response yet on this focus"
                                : s.silence.seconds_since_last_visible_response +
                                    "s since last visible response")) +
                        ". " + s.silence.note);
                    lines.push("Airtime (identification): " + s.airtime.turns +
                        " turns, " + s.airtime.identified_seconds_total +
                        " identified seconds, largest share " +
                        Math.round(s.airtime.max_share * 100) + "%, transfers while held " +
                        s.airtime.transfers_while_held + ", seats never identified " +
                        s.airtime.seats_never_identified +
                        (s.airtime.never_identified_names.length
                            ? " (" + s.airtime.never_identified_names.join(", ") + ")"
                            : " (names withheld in small rooms and for Veiled seats)") +
                        "; comments typed " + s.airtime.comments.typed +
                        ", dictated " + s.airtime.comments.dictated + ". " + s.airtime.note);
                    var flankText = Object.keys(s.movement.totals_by_flank).map(function (f) {
                        var t = s.movement.totals_by_flank[f];
                        return f + " up " + t.up + "/down " + t.down +
                            "/new " + t.new + "/unrated " + t.unrated;
                    }).join("; ");
                    lines.push("Movement (aggregate, per flank): " +
                        (flankText || "no shared-rating changes counted yet") +
                        ". " + s.movement.note);
                    lines.push("Repair: " + s.repair.explicit_signals +
                        " explicit say-that-again signals; revisits " + s.repair.revisits +
                        ". Unasked: agenda never focused " +
                        (s.unasked.agenda_never_focused.join(", ") || "none") +
                        "; suggested never focused " +
                        (s.unasked.suggested_never_focused.join(", ") || "none") +
                        "; vetoed count " + s.unasked.vetoed_count +
                        " (never resurface a vetoed topic).");
                    lines.push("Pause: " + (s.pause.paused
                        ? "PAUSED for " + s.pause.current_seconds +
                            "s — hold your place, say nothing new until resumed; on resume give a one-line recap of your last point, then continue."
                        : "not paused") + "; pauses " + s.pause.count +
                        ", total paused " + s.pause.total_seconds + "s. " +
                        s.pause.note);
                    lines.push("Activity counters (not emotion): pace votes " +
                        s.activity_counters.paceVotes + ", comments " +
                        s.activity_counters.comments + ", floor claims " +
                        s.activity_counters.floorClaims + ", shared-rating changes " +
                        s.activity_counters.sharedRatingChanges + ". " +
                        s.activity_counters.note);
                    return lines.join("\n");
                }
                return {
                    recordFocus: recordFocus,
                    recordFloorHolder: recordFloorHolder,
                    recordComment: recordComment,
                    recordNudge: recordNudge,
                    recordMovement: recordMovement,
                    recordRepair: recordRepair,
                    recordPause: recordPause,
                    recordResume: recordResume,
                    recordProposed: recordProposed,
                    recordVisibleResponse: recordVisibleResponse,
                    snapshotAgenda: snapshotAgenda,
                    summary: summary, closeOut: closeOut, text: text,
                    _state: L
                };
            }
            return { create: create };
        })();
        if (typeof window !== "undefined") {
            window.SX = window.SX || {};
            window.SX.sxConvLedger = sxConvLedger;
        }
        if (typeof module !== "undefined" && module.exports) {
            module.exports = sxConvLedger;
        }
