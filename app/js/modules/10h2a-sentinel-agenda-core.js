/* ================================================================
   10h2a-sentinel-agenda-core.js — Session room, verbatim split batch (2026-12-22):
   agenda core + timing/clock/advance.
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore;

    function create(deps) {
        var status = deps.status,
            topicCatalog = deps.topicCatalog,
            uniq = deps.uniq;

    /* sxLocalStore: shared family adapter in
       10h0-sentinel-helpers.js (Phase 1 slice D). */
    /* ---------- agenda + LLM focus contract ---------- */
    // Agenda is the shared source of truth for the bridge. Topic IDs
    // are identity; labels are display only. Steps may be untimed
    // (Scribe scope) or timed (Setter/Session guide). A topic can
    // appear in a step and in the flat topic list; focus carries
    // both topicId and stepIndex so every device lands together.
    function normalizeAgenda(raw, topicCatalog) {
        raw = raw && typeof raw === "object" ? raw : {};
        var labels = {};
        (topicCatalog || []).forEach(function (t) {
            if (t && t.id) labels[t.id] = t.label || t.name || t.id;
        });
        var topicSkins = {};
        (raw.topics || []).forEach(function (t) {
            if (t && t.id) {
                labels[t.id] = t.label || t.name || labels[t.id] || t.id;
                if (t.skin) topicSkins[t.id] = t.skin;
            }
        });
        var steps = (Array.isArray(raw.steps) ? raw.steps : []).map(function (st, i) {
            st = st && typeof st === "object" ? st : {};
            return {
                start: st.start != null && st.start !== "" && Number.isFinite(Number(st.start)) ? Number(st.start) : null,
                end: st.end != null && st.end !== "" && Number.isFinite(Number(st.end)) ? Number(st.end) : null,
                activity: String(st.activity || st.title || ("Step " + (i + 1))),
                note: String(st.note || ""),
                topicIds: uniq(st.topicIds || st.topics || [])
            };
        });
        var topicIds = uniq([].concat(raw.topicIds || [],
            steps.reduce(function (a, st) { return a.concat(st.topicIds); }, []),
            (raw.topics || []).map(function (t) { return t && t.id; })));
        if (!steps.length && topicIds.length) {
            steps = topicIds.map(function (tid, i) {
                return { start: null, end: null, activity: labels[tid] || tid, note: "", topicIds: [tid] };
            });
        }
        /* Topics the guide did not place in a step stay
           unplaced (Jason, 2026-12-21): phases are the Setter
           plan's timed activities (Session zero / Campaign /
           Debrief and kin) — unrelated to the agenda topics.
           Spreading topics into phases by time share forced a
           nesting that is not real. Coming up lists unplaced
           topics expanded under their own heading; only topics
           the guide itself named in a step nest there. */
        /* Exploration draw baked at agenda CREATION (Jason,
               2026-12-25): the randomized starting suggestions are
               drawn once, when the agenda is created, and stored
               on the agenda. Prompt generation/paste uses the
               stored draw verbatim — re-paste or reconnect never
               reshuffles. An existing draw is preserved as-is;
               only a fresh agenda (no draw yet, catalog in hand)
               draws. No host re-randomize action exists, so none
               is invented here. */
        var explorationDraw = Array.isArray(raw.explorationDraw)
            ? uniq(raw.explorationDraw.filter(function (tid) { return typeof tid === "string" && tid; }))
            : null;
        if (!explorationDraw && Array.isArray(topicCatalog) && topicCatalog.length) {
            var inAgendaDraw = {};
            topicIds.forEach(function (tid) { inAgendaDraw[tid] = true; });
            var pool = topicCatalog.filter(function (t) {
                return t && t.id && !inAgendaDraw[t.id];
            }).map(function (t) { return t.id; });
            for (var di = pool.length - 1; di > 0; di--) {
                var dj = Math.floor(Math.random() * (di + 1));
                var dtmp = pool[di]; pool[di] = pool[dj]; pool[dj] = dtmp;
            }
            explorationDraw = pool.slice(0, 12);
        }
        return {
            version: 1,
            explorationDraw: explorationDraw || [],
            skin: raw.skin || null,
            operation: raw.operation || "exploration",
            mode: raw.mode || ((raw.operation && raw.operation !== "exploration") ? "explore_each_other" : "co_explore"),
            source: raw.source || "Room agenda",
            guideRevision: raw.guideRevision == null ? null : raw.guideRevision,
            steps: steps,
            topicIds: topicIds,
            topics: topicIds.map(function (tid) { return { id: tid, label: labels[tid] || tid, skin: topicSkins[tid] || raw.skin || null }; })
        };
    }
    function agendaQuestions(agenda) {
        if (!agenda) return [];
        var labels = {}; var skins = {};
        (agenda.topics || []).forEach(function (t) { labels[t.id] = t.label || t.id; if (t.skin) skins[t.id] = t.skin; });
        var ordered = [];
        (agenda.steps || []).forEach(function (st) {
            (st.topicIds || []).forEach(function (tid) { if (ordered.indexOf(tid) < 0) ordered.push(tid); });
        });
        (agenda.topicIds || []).forEach(function (tid) { if (ordered.indexOf(tid) < 0) ordered.push(tid); });
        return ordered.map(function (tid) { return { id: tid, label: labels[tid] || tid, skin: skins[tid] || agenda.skin || null }; });
    }
    function agendaStepForTopic(agenda, topicId, preferredStep) {
        if (!agenda || !Array.isArray(agenda.steps)) return -1;
        if (Number.isInteger(preferredStep) && agenda.steps[preferredStep] &&
            (agenda.steps[preferredStep].topicIds || []).indexOf(topicId) >= 0) return preferredStep;
        for (var i = 0; i < agenda.steps.length; i++) {
            if ((agenda.steps[i].topicIds || []).indexOf(topicId) >= 0) return i;
        }
        return -1;
    }
    /* ---------- play-by-play: Coming up, timings, authority ----------
       (Jason, 2026-12-21) Guide Coming up merges phases with the
       ordered agenda topics nested under each phase; estimates are
       "~" approximations from the phase window, or from the session
       length split across phases when steps are untimed. Poking a
       row (host or audience) is local preview only. The
       facilitator controls the agenda (Jason, 2026-12-25,
       superseding the 2026-12-21 host-authorizes rule): its
       advance moves every seat at once, host view included, and
       reallocates the remaining timings. The host only suggests
       a move (long-press Previous/Next); audience voice never
       commands. Pure helpers first so 10h only wires
       gestures/transport. */
    function formatEstimate(sec) {
        if (sec == null || !Number.isFinite(Number(sec)) || sec < 0) return "";
        sec = Number(sec);
        if (sec < 90) return "~" + Math.max(5, Math.round(sec / 5) * 5) + " sec";
        var min = Math.round(sec / 60);
        if (min < 60) return "~" + min + " min";
        var h = Math.floor(min / 60), m = min % 60;
        return "~" + h + " h" + (m ? " " + m + " min" : "");
    }
    function agendaOrderedTopicIds(agenda) {
        var ordered = [];
        ((agenda && agenda.steps) || []).forEach(function (st) {
            (st.topicIds || []).forEach(function (tid) {
                if (ordered.indexOf(tid) < 0) ordered.push(tid);
            });
        });
        ((agenda && agenda.topicIds) || []).forEach(function (tid) {
            if (ordered.indexOf(tid) < 0) ordered.push(tid);
        });
        return ordered;
    }

    /* Topic complexity (Jason, 2026-12-22): estimates weighted
       by how much there is to talk through — poles and the
       recorded reasons under them — not split equally. A
       4-pole topic with 16 reasons gets roughly twice the
       share of a 1-pole topic with 3. Unknown topics weigh
       as a typical 2-pole/6-reason topic so they are neither
       starved nor inflated. Counts come from, in order:
       opts.complexityByTopic, the agenda topic record, then
       the live skin catalog + research registry. */
    function topicComplexity(tid, agendaTopics, opts) {
        var poles = null, reasons = null;
        var explicit = opts && opts.complexityByTopic
            ? opts.complexityByTopic[tid] : null;
        function take(src) {
            if (!src || typeof src !== "object") return;
            if (poles == null) {
                if (src.poleCount != null && Number.isFinite(Number(src.poleCount))) poles = Number(src.poleCount);
                else if (Array.isArray(src.poles)) poles = src.poles.length;
                else if (src.poles != null && Number.isFinite(Number(src.poles))) poles = Number(src.poles);
                else if (src.type === "give_receive") poles = 2;
                else if (src.type === "single") poles = 1;
            }
            if (reasons == null) {
                if (src.reasonCount != null && Number.isFinite(Number(src.reasonCount))) reasons = Number(src.reasonCount);
                else if (Array.isArray(src.reasons)) reasons = src.reasons.length;
                else if (src.reasons != null && Number.isFinite(Number(src.reasons))) reasons = Number(src.reasons);
            }
        }
        if (Number.isFinite(Number(explicit)) && explicit != null) {
            return { poles: null, reasons: null,
                weight: Math.max(0.1, Number(explicit)) };
        }
        take(explicit);
        take((agendaTopics || {})[tid]);
        if (poles == null || reasons == null) {
            try {
                var sx = typeof window !== "undefined" && window.SX;
                var catalog = sx && sx.SX_SKIN_TOPICS;
                if (Array.isArray(catalog)) {
                    take(catalog.filter(function (t) {
                        return t && t.id === tid; })[0]);
                }
                var research = sx && sx.SX_TOPIC_RESEARCH
                    && sx.SX_TOPIC_RESEARCH[tid];
                if (research && reasons == null) {
                    var n = 0, seen = false;
                    Object.keys(research).forEach(function (k) {
                        var r = research[k] || {};
                        if (Array.isArray(r.reasonList)) {
                            n += r.reasonList.length; seen = true;
                        } else if (r.reasons) { n += 1; seen = true; }
                    });
                    if (seen) reasons = n;
                }
            } catch (e) { /* catalog absent: typical weight */ }
        }
        var p = poles == null ? 2 : Math.max(1, poles);
        var r = reasons == null ? 6 : Math.max(0, reasons);
        return { poles: poles, reasons: reasons,
            weight: 10 + 6 * p + 2 * r };
    }
    /* Timing plan for Coming up. opts: sessionLengthSec,
       elapsedSec, currentTopicId, currentStepIndex, reallocate.
       Without reallocate, phase estimates are their windows (or a
       session-length split weighted by window/topic count). With
       reallocate, phases before the current one keep their base
       estimate as done, and the time actually left
       (total - elapsed) is re-split over the current and later
       phases in proportion to their base estimates — jumping
       ahead compresses what remains, lingering expands nothing
       past the session end, going back re-opens earlier phases. */
    function agendaTimingPlan(agenda, opts) {
        opts = opts || {};
        agenda = agenda && typeof agenda === "object" ? agenda : {};
        var steps = Array.isArray(agenda.steps) ? agenda.steps : [];
        var ids = agendaOrderedTopicIds(agenda);
        var labels = {};
        var agendaTopics = {};
        (agenda.topics || []).forEach(function (t) {
            if (t && t.id) {
                labels[t.id] = t.label || t.name || t.id;
                agendaTopics[t.id] = t;
            }
        });
        var complexity = {};
        ids.forEach(function (tid) {
            complexity[tid] = topicComplexity(tid, agendaTopics, opts);
        });
        var placed = {};
        steps.forEach(function (st) {
            (st.topicIds || []).forEach(function (tid) { placed[tid] = true; });
        });
        var loose = ids.filter(function (tid) { return !placed[tid]; });
        var rawPhases = steps.map(function (st, i) {
            return { stepIndex: i, activity: st.activity || ("Step " + (i + 1)),
                note: st.note || "", start: st.start, end: st.end,
                topicIds: (st.topicIds || []).slice(), loose: false };
        });
        if (loose.length) {
            /* One agenda only (Jason, 2026-12-22): unplaced
               topics belong inside Exploring the map, not in a
               second Agenda topics list after Synthesis. */
            var exploring = rawPhases.filter(function (ph) {
                return /exploring/i.test(ph.activity || "");
            })[0];
            if (exploring) {
                loose.forEach(function (tid) {
                    if (exploring.topicIds.indexOf(tid) < 0) {
                        exploring.topicIds.push(tid);
                    }
                });
            } else {
                rawPhases.push({ stepIndex: null, activity: "Agenda topics",
                    note: "", start: null, end: null, topicIds: loose, loose: true });
            }
        }
        var timed = steps.length > 0 && steps.every(function (st) {
            return st.start != null && st.end != null && st.end > st.start;
        });
        var sessionLength = Number(opts.sessionLengthSec) > 0
            ? Number(opts.sessionLengthSec) : null;
        var totalSec = sessionLength != null ? sessionLength
            : timed ? Math.max.apply(null, steps.map(function (st) { return st.end; }))
            : null;
        var weights = rawPhases.map(function (ph) {
            if (ph.start != null && ph.end != null && ph.end > ph.start) {
                return ph.end - ph.start;
            }
            return ph.topicIds.reduce(function (a, tid) {
                return a + complexity[tid].weight;
            }, 0) || 1;
        });
        var weightSum = weights.reduce(function (a, w) { return a + w; }, 0) || 1;
        var base = rawPhases.map(function (ph, i) {
            if (totalSec == null) return null;
            if (timed && sessionLength == null && !ph.loose) return ph.end - ph.start;
            return totalSec * weights[i] / weightSum;
        });
        /* Opening/Closing/Synthesis scale (Jason, 2026-12-22:
           5 min bookends excessive): cap topicless bookend
           phases at ~8% of the session, max 2 min, and give
           the excess to phases that carry topics. */
        if (totalSec != null && base.every(function (b) { return b != null; })) {
            var cap = Math.min(120, Math.max(60, totalSec * 0.08));
            var excess = 0;
            rawPhases.forEach(function (ph, i) {
                if (!ph.topicIds.length &&
                        /^(opening|closing|synthesis)\b/i.test(ph.activity || "") &&
                        base[i] > cap) {
                    excess += base[i] - cap; base[i] = cap;
                }
            });
            var topicIdx = rawPhases.map(function (ph, i) { return i; })
                .filter(function (i) { return rawPhases[i].topicIds.length; });
            var topicBase = topicIdx.reduce(function (a, i) {
                return a + base[i]; }, 0);
            if (excess > 0 && topicIdx.length && topicBase > 0) {
                topicIdx.forEach(function (i) {
                    base[i] += excess * base[i] / topicBase;
                });
            } else if (excess > 0 && topicIdx.length) {
                topicIdx.forEach(function (i) {
                    base[i] += excess / topicIdx.length;
                });
            }
        }
        var currentStep = Number.isInteger(opts.currentStepIndex)
            ? opts.currentStepIndex
            : agendaStepForTopic(agenda, opts.currentTopicId);
        var elapsed = Number.isFinite(Number(opts.elapsedSec))
            && opts.elapsedSec != null ? Math.max(0, Number(opts.elapsedSec)) : null;
        if (currentStep < 0 && elapsed != null && timed) {
            currentStep = steps.findIndex(function (st) {
                return elapsed >= st.start && elapsed < st.end;
            });
            if (currentStep < 0 && elapsed >= totalSec) currentStep = steps.length - 1;
        }
        var estimates = base.slice();
        var remainingSec = null;
        if (totalSec != null) {
            remainingSec = elapsed != null
                ? Math.max(0, totalSec - elapsed) : totalSec;
            if (opts.reallocate && currentStep >= 0 && elapsed != null) {
                var futureIdx = rawPhases.map(function (ph, i) { return i; })
                    .filter(function (i) {
                        return rawPhases[i].stepIndex == null ||
                            rawPhases[i].stepIndex >= currentStep;
                    });
                var futureBase = futureIdx.reduce(function (a, i) {
                    return a + (base[i] || 0);
                }, 0) || 1;
                futureIdx.forEach(function (i) {
                    estimates[i] = remainingSec * (base[i] || 0) / futureBase;
                });
            }
        }
        var currentPos = opts.currentTopicId
            ? ids.indexOf(opts.currentTopicId) : -1;
        var phases = rawPhases.map(function (ph, i) {
            var state = "upcoming";
            if (ph.stepIndex != null && currentStep >= 0) {
                state = ph.stepIndex < currentStep ? "done"
                    : ph.stepIndex === currentStep ? "current" : "upcoming";
            }
            var est = estimates[i];
            var topics = ph.topicIds.map(function (tid) {
                var pos = ids.indexOf(tid);
                var tState = "upcoming";
                if (currentPos >= 0) {
                    tState = pos < currentPos ? "done"
                        : pos === currentPos ? "current" : "upcoming";
                } else if (state === "done") tState = "done";
                var phaseWeight = ph.topicIds.reduce(function (a, id) {
                    return a + complexity[id].weight;
                }, 0) || 1;
                var tEst = est != null && ph.topicIds.length
                    ? est * complexity[tid].weight / phaseWeight : null;
                return { topicId: tid, label: labels[tid] || tid,
                    position: pos + 1, total: ids.length,
                    stepIndex: ph.stepIndex, state: tState,
                    poleCount: complexity[tid].poles,
                    reasonCount: complexity[tid].reasons,
                    complexityWeight: complexity[tid].weight,
                    estimateSec: tEst, estimateLabel: formatEstimate(tEst) };
            });
            return { stepIndex: ph.stepIndex, activity: ph.activity,
                note: ph.note, loose: ph.loose, state: state,
                windowStart: ph.start, windowEnd: ph.end,
                estimateSec: est, estimateLabel: formatEstimate(est),
                remainingSec: state === "done" ? 0 : est,
                topics: topics };
        });
        return { totalSec: totalSec, elapsedSec: elapsed,
            remainingSec: remainingSec,
            remainingLabel: formatEstimate(remainingSec),
            currentStepIndex: currentStep,
            currentTopicId: opts.currentTopicId || null,
            reallocated: !!(opts.reallocate && currentStep >= 0 &&
                elapsed != null && totalSec != null),
            source: sessionLength != null ? "session-length"
                : timed ? "phase-window" : "untimed",
            phases: phases,
            topics: phases.reduce(function (a, ph) {
                return a.concat(ph.topics);
            }, []) };
    }
    function reallocateAgendaTimings(agenda, opts) {
        return agendaTimingPlan(agenda,
            Object.assign({}, opts || {}, { reallocate: true }));
    }
    function agendaSessionElapsedSec(s, nowMs) {
        if (!s) return null;
        if (s.agendaPausedElapsed != null) return s.agendaPausedElapsed;
        if (!s.agendaStartedAt) return null;
        return Math.max(0, ((nowMs || Date.now()) - s.agendaStartedAt) / 1000);
    }

    /* Agenda clock state machine (voice coupling): voice start
       starts/resumes, voice stop pauses; reset is explicit and
       confirmed UI-side, never a voice side effect. Pure: 10h
       mirrors the result to the server clock / local fallback. */
    function createAgendaClockState() {
        return { status: "idle", accumulatedSec: 0, startedAtMs: null, seq: 0 };
    }
    function agendaClockElapsed(state, nowMs) {
        if (!state) return 0;
        var acc = Number(state.accumulatedSec) || 0;
        if (state.status === "running" && state.startedAtMs != null) {
            acc += Math.max(0, ((nowMs || Date.now()) - state.startedAtMs) / 1000);
        }
        return acc;
    }
    function agendaActorKind(actor) {
        var a = String(actor || "").toLowerCase();
        if (a === "host" || a === "cohost" || a === "co-host") return "host";
        if (["ai", "facilitator", "steward", "mcp-chat", "chat-ai",
             "scribe"].indexOf(a) >= 0) return "ai";
        if (a === "timer" || a === "clock") return "timer";
        if (a === "system" || a === "voice") return "system";
        return "audience";
    }
    function agendaClockTransition(state, action, opts) {
        opts = opts || {};
        state = state && typeof state === "object"
            ? state : createAgendaClockState();
        var now = opts.nowMs || Date.now();
        var kind = agendaActorKind(opts.actor || "host");
        function out(ok, next, effect, error) {
            return { ok: ok, state: next, effect: effect,
                elapsedSec: agendaClockElapsed(next, now),
                error: error || null,
                requiresConfirm: error === "reset-needs-confirm" };
        }
        if (kind === "audience" || kind === "ai") {
            return out(false, state, "denied", "clock-" + kind + "-denied");
        }
        if (action === "reset") {
            if (opts.confirmed !== true) {
                return out(false, state, "denied", "reset-needs-confirm");
            }
            return out(true, { status: "idle", accumulatedSec: 0,
                startedAtMs: null, seq: (state.seq || 0) + 1 }, "reset");
        }
        if (action === "start" || action === "resume") {
            if (state.status === "running") return out(true, state, "noop");
            var effect = state.status === "paused" ? "resume" : "start";
            return out(true, { status: "running",
                accumulatedSec: Number(state.accumulatedSec) || 0,
                startedAtMs: now, seq: (state.seq || 0) + 1 }, effect);
        }
        if (action === "pause") {
            if (state.status !== "running") return out(true, state, "noop");
            return out(true, { status: "paused",
                accumulatedSec: agendaClockElapsed(state, now),
                startedAtMs: null, seq: (state.seq || 0) + 1 }, "pause");
        }
        return out(false, state, "denied", "unknown-clock-action");
    }
    function agendaClockVoiceAction(state, voiceEvent, opts) {
        var action = voiceEvent === "voice-start" ? "start"
            : voiceEvent === "voice-stop" ? "pause" : null;
        if (!action) {
            return { ok: false, state: state, effect: "denied",
                error: "unknown-voice-event", requiresConfirm: false,
                elapsedSec: agendaClockElapsed(state, (opts || {}).nowMs) };
        }
        return agendaClockTransition(state, action,
            Object.assign({}, opts || {}, { actor: "system" }));
    }
    /* Session-bound clock: derive from / write back to the fields
       10h already renders (agendaStartedAt/agendaPausedElapsed),
       keeping the explicit state on s.agendaClockState. */
    function agendaClockStateForSession(s, nowMs) {
        if (s && s.agendaClockState) return s.agendaClockState;
        if (!s || (!s.agendaStartedAt && s.agendaPausedElapsed == null)) {
            return createAgendaClockState();
        }
        if (s.agendaPausedElapsed != null) {
            return { status: "paused",
                accumulatedSec: s.agendaPausedElapsed,
                startedAtMs: null, seq: 0 };
        }
        return { status: "running", accumulatedSec: 0,
            startedAtMs: s.agendaStartedAt, seq: 0 };
    }
    function applyAgendaClockToSession(s, transition, nowMs) {
        if (!s || !transition || !transition.ok) return transition;
        var now = nowMs || Date.now();
        s.agendaClockState = transition.state;
        if (transition.state.status === "running") {
            s.agendaStartedAt = now -
                agendaClockElapsed(transition.state, now) * 1000;
            s.agendaPausedElapsed = null;
        } else if (transition.state.status === "paused") {
            s.agendaPausedElapsed =
                agendaClockElapsed(transition.state, now);
        } else {
            s.agendaStartedAt = null;
            s.agendaPausedElapsed = null;
            s.serverClock = null;
        }
        return transition;
    }
    function agendaClockVoice(s, voiceEvent, opts) {
        opts = opts || {};
        var t = agendaClockVoiceAction(
            agendaClockStateForSession(s), voiceEvent, opts);
        return applyAgendaClockToSession(s, t, opts.nowMs);
    }
    function agendaClockControl(s, action, opts) {
        opts = opts || {};
        var t = agendaClockTransition(
            agendaClockStateForSession(s), action, opts);
        return applyAgendaClockToSession(s, t, opts.nowMs);
    }

    /* Advance authority (Jason, 2026-12-25, superseding
       2026-12-21 host-authorizes). Preview is anyone's. The
       facilitator controls the agenda: its advance moves the
       room immediately, no host-approval step. The host only
       suggests a move (long-press Previous/Next sends the
       suggestion to the facilitator, never a gate). The timer
       moves only under a running clock (cued at facilitator
       bind). Audience voice never commands; audience
       long-press is an aggregate signal, never a move. */
    function agendaAdvanceDecision(input) {
        input = input || {};
        var kind = agendaActorKind(input.actor);
        var action = input.action || "advance";
        var gesture = input.gesture || "button";
        function decide(allowed, effect, reason, needsAuth) {
            return { allowed: allowed, effect: effect, actorKind: kind,
                action: action, gesture: gesture, reason: reason,
                needsHostAuthorization: !!needsAuth };
        }
        if (action === "preview") {
            return decide(true, "local-preview", "row poke previews locally");
        }
        if (action === "return-live" && gesture === "tap") {
            return decide(true, "return-local", "tap returns this device to live");
        }
        if (kind === "audience") {
            if (gesture === "voice") {
                return decide(false, "denied",
                    "audience voice never commands the agenda");
            }
            if (gesture === "long-press") {
                return decide(true, "aggregate-signal",
                    "audience long-press is an aggregate signal only");
            }
            return decide(true, "local-preview",
                "audience tap previews locally");
        }
        if (kind === "ai") {
            return decide(true, "move-room",
                "facilitator controls the agenda; advance moves " +
                "every seat at once");
        }
        if (kind === "timer" || kind === "system") {
            if (input.clockRunning) {
                return decide(true, "move-room",
                    "running agenda clock reached its boundary");
            }
            return decide(false, "denied",
                "agenda clock not running; boundary does not move");
        }
        if (action === "bring-all-live") {
            return decide(true, "bring-all-live",
                "host brings every phone back to the live topic");
        }
        return decide(true, "suggest",
            "host suggests the move to the facilitator; " +
            "the facilitator decides");
    }
    /* Three-layer Previous/Next/Return-Live: tap = local review
       for everyone; long-press host = suggest that move to the
       facilitator (relative to the LIVE topic, not the preview;
       suggestion only, never a gate); long-press audience =
       aggregate ready-to-move/stay signal; Return tap = I return,
       long-press host = bring every phone back, audience =
       aggregate. The facilitator moves the room; audience voice
       is denied. */
    var REVIEW_LONG_PRESS_MS = 550;
    function classifyPress(durationMs) {
        return Number(durationMs) >= REVIEW_LONG_PRESS_MS
            ? "long-press" : "tap";
    }
    function reviewNavGesture(input) {
        input = input || {};
        var control = input.control || "next";
        var gesture = input.gesture || "tap";
        var ids = input.orderedIds || [];
        var liveId = input.liveId || null;
        var shownId = input.shownId || liveId;
        var dir = control === "previous" ? -1 : 1;
        function adjacent(fromId) {
            var i = ids.indexOf(fromId);
            if (i < 0) return null;
            var j = i + dir;
            return j < 0 || j >= ids.length ? null : ids[j];
        }
        var action = control === "return-live"
            ? (gesture === "long-press" ? "bring-all-live" : "return-live")
            : gesture === "tap" ? "preview" : "advance";
        var decision = agendaAdvanceDecision({
            actor: input.actor, action: action, gesture: gesture,
            clockRunning: input.clockRunning });
        var out = Object.assign({}, decision, {
            control: control, targetTopicId: null, signal: null });
        if (decision.effect === "local-preview") {
            out.targetTopicId = adjacent(shownId);
            if (!out.targetTopicId) {
                out.allowed = false; out.effect = "none";
                out.reason = dir < 0 ? "at-start" : "at-end";
            } else if (out.targetTopicId === liveId) {
                out.effect = "return-local";
            }
        } else if (decision.effect === "return-local") {
            out.targetTopicId = liveId;
        } else if (decision.effect === "move-room" ||
                decision.effect === "suggest") {
            out.targetTopicId = control === "return-live"
                ? liveId : adjacent(liveId);
            if (!out.targetTopicId) {
                out.allowed = false; out.effect = "none";
                out.reason = dir < 0 ? "at-start" : "at-end";
            }
        } else if (decision.effect === "bring-all-live") {
            out.targetTopicId = liveId;
        } else if (decision.effect === "aggregate-signal") {
            out.signal = control === "return-live" ? "return-live"
                : dir > 0 ? "ready-to-move" : "stay";
            out.direction = control === "return-live" ? 0 : dir;
            out.targetTopicId = control === "return-live"
                ? liveId : adjacent(liveId);
        }
        return out;
    }
    function reviewNavGestureHints(actor) {
        var host = agendaActorKind(actor) === "host";
        var press = host
            ? "long-press suggests to the facilitator"
            : "long-press signals the room";
        return {
            previous: "Tap: review previous locally · " + press,
            next: "Tap: review next locally · " + press,
            returnLive: host
                ? "Tap: return to live · long-press brings every phone back"
                : "Tap: return to live · long-press signals return to live"
        };
    }
    function tallyAgendaSignals(signals) {
        var list = Array.isArray(signals) ? signals
            : Object.keys(signals || {}).map(function (k) {
                return signals[k];
            });
        var tally = { ready: 0, stay: 0, returnLive: 0, total: 0 };
        list.forEach(function (sig) {
            var kind = typeof sig === "string" ? sig : sig && sig.signal;
            if (kind === "ready-to-move") tally.ready++;
            else if (kind === "stay") tally.stay++;
            else if (kind === "return-live") tally.returnLive++;
            else return;
            tally.total++;
        });
        tally.readyShare = tally.total ? tally.ready / tally.total : 0;
        return tally;
    }
        return {
        normalizeAgenda: normalizeAgenda, agendaQuestions: agendaQuestions,
            agendaStepForTopic: agendaStepForTopic, formatEstimate: formatEstimate,
            agendaOrderedTopicIds: agendaOrderedTopicIds, topicComplexity: topicComplexity,
            agendaTimingPlan: agendaTimingPlan, reallocateAgendaTimings: reallocateAgendaTimings,
            agendaSessionElapsedSec: agendaSessionElapsedSec,
            createAgendaClockState: createAgendaClockState, agendaClockElapsed: agendaClockElapsed,
            agendaActorKind: agendaActorKind, agendaClockTransition: agendaClockTransition,
            agendaClockVoiceAction: agendaClockVoiceAction,
            agendaClockStateForSession: agendaClockStateForSession,
            applyAgendaClockToSession: applyAgendaClockToSession,
            agendaClockVoice: agendaClockVoice, agendaClockControl: agendaClockControl,
            agendaAdvanceDecision: agendaAdvanceDecision,
            REVIEW_LONG_PRESS_MS: REVIEW_LONG_PRESS_MS, classifyPress: classifyPress,
            reviewNavGesture: reviewNavGesture, reviewNavGestureHints: reviewNavGestureHints,
            tallyAgendaSignals: tallyAgendaSignals
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_CORE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_CORE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
