/* ================================================================
   10h5-group-consent-charter.js — group session consent charter
   (Jason group fold-in, 2026-12-21, Slice B).

   One explicit, renegotiable charter for a group session:
   recording, quoting, contact, topic boundaries, pause/stop,
   and what may be carried out of the room. Pure state machine,
   no DOM, no transport, no storage: the room layer renders it
   and relays confirmations; this module only decides what is
   permitted, fail-closed at every gate.

   Consent semantics:
   - Defaults are the most restrictive value of every field.
     Joining a session confirms nothing.
   - A charter (or a loosening change) takes effect only when
     EVERY participant has confirmed that exact version. A stale
     confirmation never counts.
   - Tightening takes effect immediately, unilaterally, with no
     confirmation and no reason owed: anyone may narrow a
     boundary, pause, or stop at any time. Resume after a pause
     is a loosening and needs everyone's fresh confirmation.
     Stop is terminal for this charter; a new session needs a
     new charter.
   - Live renegotiation: proposing a change bumps the version
     and suspends every permission the change would loosen until
     all participants confirm the new version. Permissions the
     change does not touch keep working under the old terms.

   Privacy gates (never overridable by charter terms):
   - Veiled: a Veiled seat's material is never recorded, quoted,
     contact-shared, or carried out. While a Veiled seat is in
     the session, group recording and quoting are blocked
     outright, because a group capture cannot be separated.
   - Confidant: Confidant context is solo. A group charter in
     Confidant context cannot activate, and Confidant material
     never enters a group charter or its carry-out.
   - Sex: a Sex-context session needs a separate explicit
     opt-in from every participant, on top of charter
     confirmation. Without it the charter cannot activate.
   - No emotion inference: this module records explicit choices
     only. It accepts no emotion, affect, mood, sentiment, or
     inferred-state field, and pause/stop carry no reason.

   Disjoint by design (converge note): new file only. Wiring
   into the room/dispatcher is deferred to the converge step so
   this slice never contends with the MCP/private restack.
   Required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));

    var RECORDING = ["off", "transcript", "audio"];
    var QUOTING = ["none", "paraphrase", "verbatim-anonymous",
        "verbatim-attributed"];
    var CONTACT = ["none", "in-room-only", "share-opt-in"];
    var CARRY_OUT = ["none", "own-notes-only", "agreed-summary",
        "quotes"];
    // Rank = permissiveness. Higher loosens; lower tightens.
    var RANK = { recording: RECORDING, quoting: QUOTING,
        contact: CONTACT, carryOut: CARRY_OUT };
    var FIELDS = ["recording", "quoting", "contact", "carryOut",
        "allowedTopicIds", "offLimitsTopicIds"];
    var FORBIDDEN = /emotion|affect|mood|sentiment|infer/i;

    /* cleanId: trimmed variant, shared verbatim from 10h0
       (Phase 1 slice D); see variant table there. */
    var cleanId = _sxHelpers.cleanIdTrimmed;
    function cleanIds(list) {
        var out = [], seen = {};
        (Array.isArray(list) ? list : []).forEach(function (v) {
            var id = cleanId(v);
            if (id && !seen[id]) { seen[id] = 1; out.push(id); }
        });
        return out;
    }
    function pick(list, v, fallback) {
        return list.indexOf(v) >= 0 ? v : fallback;
    }
    function rejectForbidden(obj, where) {
        Object.keys(obj || {}).forEach(function (k) {
            if (FORBIDDEN.test(k)) {
                throw new Error(where + ": field '" + k +
                    "' refused — explicit choices only, " +
                    "no emotion inference");
            }
        });
    }
    function cloneTerms(t) {
        return {
            recording: t.recording, quoting: t.quoting,
            contact: t.contact, carryOut: t.carryOut,
            allowedTopicIds: t.allowedTopicIds.slice(),
            offLimitsTopicIds: t.offLimitsTopicIds.slice()
        };
    }
    function termsFrom(input, base) {
        input = input || {};
        rejectForbidden(input, "charter terms");
        var t = base ? cloneTerms(base) : {
            recording: "off", quoting: "none", contact: "none",
            carryOut: "none", allowedTopicIds: [],
            offLimitsTopicIds: []
        };
        if ("recording" in input) {
            t.recording = pick(RECORDING, input.recording, "off");
        }
        if ("quoting" in input) {
            t.quoting = pick(QUOTING, input.quoting, "none");
        }
        if ("contact" in input) {
            t.contact = pick(CONTACT, input.contact, "none");
        }
        if ("carryOut" in input) {
            t.carryOut = pick(CARRY_OUT, input.carryOut, "none");
        }
        if ("allowedTopicIds" in input) {
            t.allowedTopicIds = cleanIds(input.allowedTopicIds);
        }
        if ("offLimitsTopicIds" in input) {
            t.offLimitsTopicIds = cleanIds(input.offLimitsTopicIds);
        }
        // Off-limits always wins over allowed.
        t.allowedTopicIds = t.allowedTopicIds.filter(function (id) {
            return t.offLimitsTopicIds.indexOf(id) < 0;
        });
        return t;
    }
    // Fields whose new value is MORE permissive than the old.
    function loosenedFields(oldT, newT) {
        var out = [];
        Object.keys(RANK).forEach(function (f) {
            if (RANK[f].indexOf(newT[f]) >
                RANK[f].indexOf(oldT[f])) out.push(f);
        });
        var addedTopics = newT.allowedTopicIds.some(function (id) {
            return oldT.allowedTopicIds.indexOf(id) < 0;
        });
        var droppedOffLimits = oldT.offLimitsTopicIds.some(
            function (id) {
                return newT.offLimitsTopicIds.indexOf(id) < 0;
            });
        if (addedTopics || droppedOffLimits) out.push("topics");
        return out;
    }
    function changedFields(oldT, newT) {
        return FIELDS.filter(function (f) {
            return JSON.stringify(oldT[f]) !==
                JSON.stringify(newT[f]);
        });
    }

    function createCharter(opts) {
        opts = opts || {};
        rejectForbidden(opts, "charter");
        var participants = (Array.isArray(opts.participants)
            ? opts.participants : []).map(function (p) {
            p = p || {};
            rejectForbidden(p, "participant");
            return {
                id: cleanId(p.id),
                veiled: p.veiled === true,
                confidant: p.confidant === true,
                sexOptIn: p.sexOptIn === true,
                contactOptIn: p.contactOptIn === true
            };
        }).filter(function (p) { return p.id; });
        var seen = {};
        participants = participants.filter(function (p) {
            if (seen[p.id]) return false;
            seen[p.id] = 1; return true;
        });

        var state = {
            sessionId: cleanId(opts.sessionId) || "session",
            context: cleanId(opts.context) || "group",
            participants: participants,
            version: 1,
            status: "proposed", // proposed|active|paused|stopped
            terms: termsFrom(opts.terms, null),
            // Terms in force for permissions not under renegotiation.
            effectiveTerms: null,
            confirmations: {}, // participantId -> version confirmed
            everActivated: false,
            suspendedAll: false,
            history: []
        };
        state.effectiveTerms = cloneTerms(state.terms);
        // Nothing is in force until everyone confirms v1: start
        // from the restrictive floor, not the proposed terms.
        state.effectiveTerms = termsFrom(null, null);
        state.effectiveTerms.offLimitsTopicIds =
            state.terms.offLimitsTopicIds.slice();

        function now(at) {
            return typeof at === "number" && isFinite(at)
                ? at : Date.now();
        }
        function log(type, actorId, at, extra) {
            var e = { type: type, version: state.version,
                at: now(at) };
            if (actorId) e.actorId = actorId;
            Object.keys(extra || {}).forEach(function (k) {
                e[k] = extra[k];
            });
            state.history.push(e);
            return e;
        }
        function participant(id) {
            var found = null;
            state.participants.forEach(function (p) {
                if (p.id === id) found = p;
            });
            return found;
        }
        function hasVeiled() {
            return state.participants.some(function (p) {
                return p.veiled;
            });
        }
        function isSexContext() {
            return /sex/i.test(state.context);
        }
        function isConfidantContext() {
            return /confidant/i.test(state.context) ||
                state.participants.some(function (p) {
                    return p.confidant;
                });
        }
        // Hard gates that no confirmation can override.
        function gateBlockers() {
            var out = [];
            if (!state.participants.length) {
                out.push("no-participants");
            }
            if (isConfidantContext()) {
                out.push("confidant-is-solo-never-group");
            }
            if (isSexContext() && state.participants.some(
                function (p) { return !p.sexOptIn; })) {
                out.push("sex-context-needs-every-opt-in");
            }
            return out;
        }
        function allConfirmed() {
            return state.participants.length > 0 &&
                state.participants.every(function (p) {
                    return state.confirmations[p.id] ===
                        state.version;
                });
        }
        function maybeActivate(at) {
            if (state.status === "stopped" ||
                state.status === "paused") return false;
            if (gateBlockers().length || !allConfirmed()) {
                return false;
            }
            state.effectiveTerms = cloneTerms(state.terms);
            state.status = "active";
            state.everActivated = true;
            state.suspendedAll = false;
            log("activated", null, at);
            return true;
        }

        var api = {
            // Participant confirms the exact current version.
            confirm: function (participantId, version, at) {
                if (state.status === "stopped") {
                    return { ok: false, reason: "stopped" };
                }
                if (!participant(participantId)) {
                    return { ok: false,
                        reason: "unknown-participant" };
                }
                if (version !== state.version) {
                    return { ok: false,
                        reason: "stale-version",
                        currentVersion: state.version };
                }
                state.confirmations[participantId] = version;
                log("confirmed", participantId, at);
                maybeActivate(at);
                return { ok: true, status: state.status,
                    allConfirmed: allConfirmed() };
            },
            // Live renegotiation. Tightening lands at once;
            // loosening suspends only the loosened permissions
            // until everyone confirms the new version.
            proposeChange: function (participantId, patch, at) {
                if (state.status === "stopped") {
                    return { ok: false, reason: "stopped" };
                }
                if (!participant(participantId)) {
                    return { ok: false,
                        reason: "unknown-participant" };
                }
                var next = termsFrom(patch, state.terms);
                var changed = changedFields(state.terms, next);
                if (!changed.length) {
                    return { ok: true, changed: [],
                        version: state.version,
                        status: state.status };
                }
                var loosened = loosenedFields(
                    state.effectiveTerms, next);
                state.terms = next;
                state.version += 1;
                state.confirmations = {};
                // Tightened fields bind immediately; loosened
                // fields fall back to the restrictive floor
                // until re-confirmed. Untouched fields keep
                // their effective value.
                var floor = termsFrom(null, null);
                FIELDS.forEach(function (f) {
                    var key = (f === "allowedTopicIds" ||
                        f === "offLimitsTopicIds")
                        ? "topics" : f;
                    if (loosened.indexOf(key) >= 0) {
                        if (f === "allowedTopicIds") {
                            state.effectiveTerms[f] =
                                state.effectiveTerms[f].filter(
                                function (id) {
                                    return next.allowedTopicIds
                                        .indexOf(id) >= 0;
                                });
                        } else if (f === "offLimitsTopicIds") {
                            // Dropping an off-limits topic is a
                            // loosening: keep it off-limits
                            // until confirmed.
                            state.effectiveTerms[f] = cleanIds(
                                state.effectiveTerms[f].concat(
                                    next.offLimitsTopicIds));
                        } else {
                            state.effectiveTerms[f] = floor[f];
                        }
                    } else if (changed.indexOf(f) >= 0) {
                        state.effectiveTerms[f] =
                            Array.isArray(next[f])
                                ? next[f].slice() : next[f];
                    }
                });
                if (state.status === "active" &&
                    loosened.length) {
                    state.status = "proposed";
                }
                log("change-proposed", participantId, at,
                    { changed: changed, loosened: loosened });
                // A pure tightening needs no confirmation to
                // bind, and does not deactivate the charter.
                if (!loosened.length && state.everActivated &&
                    state.status !== "paused") {
                    state.status = "active";
                    state.effectiveTerms = cloneTerms(state.terms);
                    state.participants.forEach(function (p) {
                        state.confirmations[p.id] =
                            state.version;
                    });
                }
                return { ok: true, changed: changed,
                    loosened: loosened,
                    version: state.version,
                    status: state.status };
            },
            // Anyone may pause or stop, immediately, no reason.
            pause: function (participantId, at) {
                if (!participant(participantId)) {
                    return { ok: false,
                        reason: "unknown-participant" };
                }
                if (state.status === "stopped") {
                    return { ok: false, reason: "stopped" };
                }
                state.status = "paused";
                log("paused", participantId, at);
                return { ok: true, status: state.status };
            },
            // Resume is a loosening: fresh version, everyone
            // confirms, then permissions return.
            resume: function (participantId, at) {
                if (!participant(participantId)) {
                    return { ok: false,
                        reason: "unknown-participant" };
                }
                if (state.status !== "paused") {
                    return { ok: false, reason: "not-paused" };
                }
                state.status = "proposed";
                state.suspendedAll = true;
                state.version += 1;
                state.confirmations = {};
                log("resume-proposed", participantId, at);
                return { ok: true, version: state.version,
                    status: state.status };
            },
            stop: function (participantId, at) {
                if (!participant(participantId)) {
                    return { ok: false,
                        reason: "unknown-participant" };
                }
                state.status = "stopped";
                state.effectiveTerms = termsFrom(null, null);
                log("stopped", participantId, at);
                return { ok: true, status: state.status };
            },
            // Separate explicit opt-ins, never implied by
            // confirming the charter.
            setSexOptIn: function (participantId, value, at) {
                var p = participant(participantId);
                if (!p) return { ok: false,
                    reason: "unknown-participant" };
                p.sexOptIn = value === true;
                log(value ? "sex-opt-in" : "sex-opt-out",
                    participantId, at);
                if (!p.sexOptIn && isSexContext() &&
                    state.status === "active") {
                    // Withdrawing the gate opt-in suspends the
                    // session permissions at once.
                    state.status = "paused";
                    log("paused", participantId, at,
                        { cause: "sex-opt-in-withdrawn" });
                }
                maybeActivate(at);
                return { ok: true, status: state.status,
                    blockers: gateBlockers() };
            },
            setContactOptIn: function (participantId, value, at) {
                var p = participant(participantId);
                if (!p) return { ok: false,
                    reason: "unknown-participant" };
                p.contactOptIn = value === true;
                log(value ? "contact-opt-in" : "contact-opt-out",
                    participantId, at);
                return { ok: true };
            },
            // Fail-closed permission check. action is one of
            // record|quote|contact|carryOut|topic; opts may
            // carry participantId (whose material/contact) and
            // topicId. Returns {allowed, reason}.
            can: function (action, opts) {
                opts = opts || {};
                rejectForbidden(opts, "permission check");
                function deny(reason) {
                    return { allowed: false, reason: reason };
                }
                if (state.status === "stopped") {
                    return deny("stopped");
                }
                if (state.status === "paused") {
                    return deny("paused");
                }
                var blockers = gateBlockers();
                if (blockers.length) return deny(blockers[0]);
                if (!state.everActivated) {
                    return deny("charter-not-confirmed");
                }
                if (state.suspendedAll) {
                    return deny("resume-not-confirmed");
                }
                var subject = opts.participantId
                    ? participant(opts.participantId) : null;
                if (opts.participantId && !subject) {
                    return deny("unknown-participant");
                }
                if (subject && subject.veiled) {
                    return deny("veiled-material-never-leaves");
                }
                if (subject && subject.confidant) {
                    return deny("confidant-material-never-group");
                }
                var t = state.effectiveTerms;
                if (action === "record") {
                    if (hasVeiled()) {
                        return deny("veiled-seat-present");
                    }
                    return t.recording !== "off"
                        ? { allowed: true, mode: t.recording }
                        : deny("recording-off");
                }
                if (action === "quote") {
                    if (hasVeiled()) {
                        return deny("veiled-seat-present");
                    }
                    return t.quoting !== "none"
                        ? { allowed: true, mode: t.quoting }
                        : deny("quoting-none");
                }
                if (action === "contact") {
                    if (t.contact === "none") {
                        return deny("contact-none");
                    }
                    if (t.contact === "share-opt-in" &&
                        !(subject && subject.contactOptIn)) {
                        return deny(
                            "contact-needs-own-opt-in");
                    }
                    return { allowed: true, mode: t.contact };
                }
                if (action === "carryOut") {
                    if (t.carryOut === "none") {
                        return deny("carry-out-none");
                    }
                    if (t.carryOut === "quotes" &&
                        (hasVeiled() || t.quoting === "none")) {
                        return deny(
                            "carry-out-quotes-needs-quoting" +
                            "-and-no-veiled-seat");
                    }
                    if (t.carryOut === "agreed-summary" &&
                        state.status !== "active") {
                        return deny(
                            "summary-needs-active-charter");
                    }
                    return { allowed: true, mode: t.carryOut };
                }
                if (action === "topic") {
                    var topicId = cleanId(opts.topicId);
                    if (!topicId) return deny("no-topic");
                    if (t.offLimitsTopicIds.indexOf(topicId) >= 0) {
                        return deny("topic-off-limits");
                    }
                    if (t.allowedTopicIds.length &&
                        t.allowedTopicIds.indexOf(topicId) < 0) {
                        return deny("topic-not-in-boundary");
                    }
                    return { allowed: true };
                }
                return deny("unknown-action");
            },
            // What the room may show everyone: terms, status,
            // confirmation counts. Veiled seats are counted,
            // never named; no contact details, no reasons, no
            // inferred state of any kind.
            publicView: function () {
                var confirmed = state.participants.filter(
                    function (p) {
                        return state.confirmations[p.id] ===
                            state.version;
                    }).length;
                return {
                    sessionId: state.sessionId,
                    context: state.context,
                    version: state.version,
                    status: state.status,
                    terms: cloneTerms(state.terms),
                    effectiveTerms:
                        cloneTerms(state.effectiveTerms),
                    participantCount: state.participants.length,
                    veiledSeatPresent: hasVeiled(),
                    confirmedCount: confirmed,
                    awaitingConfirmation:
                        state.participants.length - confirmed,
                    blockers: gateBlockers(),
                    history: state.history.map(function (e) {
                        var copy = { type: e.type,
                            version: e.version, at: e.at };
                        var actor = e.actorId
                            ? participant(e.actorId) : null;
                        if (actor && !actor.veiled &&
                            !actor.confidant) {
                            copy.actorId = e.actorId;
                        }
                        if (e.changed) copy.changed = e.changed;
                        if (e.loosened) {
                            copy.loosened = e.loosened;
                        }
                        return copy;
                    })
                };
            },
            snapshot: function () {
                return {
                    version: state.version,
                    status: state.status,
                    terms: cloneTerms(state.terms),
                    effectiveTerms:
                        cloneTerms(state.effectiveTerms),
                    blockers: gateBlockers(),
                    allConfirmed: allConfirmed()
                };
            }
        };
        log("proposed", null, opts.at);
        return api;
    }

    var api = { createCharter: createCharter,
        RECORDING: RECORDING, QUOTING: QUOTING,
        CONTACT: CONTACT, CARRY_OUT: CARRY_OUT };
    if (typeof window !== "undefined") {
        window.__SX_GROUP_CONSENT_CHARTER = api;
    }
    if (typeof globalThis !== "undefined") {
        globalThis.__SX_GROUP_CONSENT_CHARTER = api;
    }
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
})();
