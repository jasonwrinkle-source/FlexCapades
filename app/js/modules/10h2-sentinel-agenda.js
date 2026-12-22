/* ================================================================
   10h2-sentinel-agenda.js — Session room, seam 3 of the
   sentinel-room split (2026-12-20): agenda + LLM focus contract,
   extracted verbatim from 10h-sentinel-room.js. The bodies below
   are unchanged (including stale sxErrLog file:line tags and the
   long protocol-text lines); room-internal names they used arrive
   through create(deps) from the room module, which destructures
   the returned api back into its own scope. Loaded immediately
   before 10h in the bundle; required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore,
        sxDisclosureHtml = _sxHelpers.sxDisclosureHtml,
        sxSwitchHtml = _sxHelpers.sxSwitchHtml,
        sxTooltipAttr = _sxHelpers.sxTooltipAttr;

    function create(deps) {
        var ackMcpEvent = deps.ackMcpEvent,
            breakoutActive = deps.breakoutActive,
            broadcastFocus = deps.broadcastFocus,
            collectAgenda = deps.collectAgenda,
            ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile,
            esc = deps.esc, flankLabels = deps.flankLabels,
            fmtClock = deps.fmtClock, focusTopic = deps.focusTopic,
            foreignTopicRecord = deps.foreignTopicRecord,
            forwardConfigToMcp = deps.forwardConfigToMcp,
            homeProfilePid = deps.homeProfilePid,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            isCohost = deps.isCohost, isConsoleOnly = deps.isConsoleOnly,
            isMapTopic = deps.isMapTopic, mcpPost = deps.mcpPost,
            memberLabel = deps.memberLabel,
            ownBreakoutGroup = deps.ownBreakoutGroup,
            pairwiseKey = deps.pairwiseKey,
            queueCanonicalSend = deps.queueCanonicalSend,
            refreshPoleTipReasons = deps.refreshPoleTipReasons,
            renderLive = deps.renderLive, roomSkin = deps.roomSkin,
            status = deps.status, topicCatalog = deps.topicCatalog,
            topicLabel = deps.topicLabel, ui = deps.ui, uniq = deps.uniq,
            updateReasonPanel = deps.updateReasonPanel;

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
        return {
            version: 1,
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
       row (host or audience) is local preview only; a deliberate
       Focus action moves the room and reallocates the remaining
       timings. The agenda clock is not blind: facilitator/Steward
       topic changes reallocate what is left instead of the clock
       marching through stale windows. The AI proposes an advance;
       the host authorizes it; audience voice never commands. Pure
       helpers first so 10h only wires gestures/transport. */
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

    /* Advance authority. Preview is anyone's; moving the room is
       the host's deliberate act (button/long-press/host voice).
       The AI proposes only — a move needs hostAuthorized. The
       timer moves only under a clock the host started. Audience
       voice never commands; audience long-press is an aggregate
       signal, never a move. */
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
            if (input.hostAuthorized) {
                return decide(true, "move-room",
                    "host authorized the AI proposal");
            }
            return decide(false, "propose",
                "AI proposes an advance; the host authorizes it", true);
        }
        if (kind === "timer" || kind === "system") {
            if (input.hostAuthorized || input.clockRunning) {
                return decide(true, "move-room",
                    "clock the host started reached its boundary");
            }
            return decide(false, "propose",
                "no host-started clock; boundary only proposes", true);
        }
        return decide(true,
            action === "bring-all-live" ? "bring-all-live" : "move-room",
            "host deliberate act moves the room");
    }
    /* Three-layer Previous/Next/Return-Live: tap = local review
       for everyone; long-press host = move-room decree (relative
       to the LIVE topic, not the preview); long-press audience =
       aggregate ready-to-move/stay signal; Return tap = I return,
       long-press host = bring every phone back, audience =
       aggregate. AI gets propose; audience voice is denied. */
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
            hostAuthorized: input.hostAuthorized,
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
                decision.effect === "propose") {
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
        var press = host ? "long-press moves the room"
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
    var FOCUS_OPEN = "<<<ROOM_FOCUS>>>";
    var FOCUS_CLOSE = "<<<ROOM_FOCUS_END>>>";
    var REASONS_OPEN = "<<<ROOM_REASONS>>>";
    var REASONS_CLOSE = "<<<ROOM_REASONS_END>>>";
    var BREADCRUMB_OPEN = "<<<ROOM_BREADCRUMB>>>";
    var BREADCRUMB_CLOSE = "<<<ROOM_BREADCRUMB_END>>>";
    var BREADCRUMB_CLASSES = ["additional-reason", "additional-pole", "additional-topic"];
    function extractRoomFocus(reply) {
        var src = String(reply || "");
        var starts = src.split(FOCUS_OPEN).length - 1;
        var ends = src.split(FOCUS_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, focus: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, focus: null, text: src,
                error: "Steward sent more than one room-focus marker; none was applied." };
        }
        var a = src.indexOf(FOCUS_OPEN), b = src.indexOf(FOCUS_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, focus: null, text: src,
                error: "Steward room-focus marker was malformed; none was applied." };
        }
        var body = src.slice(a + FOCUS_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + FOCUS_CLOSE.length)).replace(/\n{3,}/g, "\n\n").trim();
        var fields = {};
        body.split("|").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
        });
        var topicId = fields.topic || fields.topicId || "";
        var action = fields.action || "focus";
        var step = fields.step == null || fields.step === "" ? null : Number(fields.step);
        // The prompt asks for a human step number. Accept stepIndex
        // as the explicit zero-based spelling for app-generated
        // markers, but never guess between competing fields.
        if (fields.stepIndex != null && fields.stepIndex !== "") {
            if (step != null) {
                return { delimited: true, invalid: true, focus: null, text: text,
                    error: "Steward room-focus marker named two steps; none was applied." };
            }
            step = Number(fields.stepIndex) + 1;
        }
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId) || action !== "focus" ||
            (step != null && (!Number.isInteger(step) || step < 1))) {
            return { delimited: true, invalid: true, focus: null, text: text,
                error: "Steward room-focus marker was malformed; none was applied." };
        }
        return {
            delimited: true, invalid: false, text: text,
            focus: { topicId: topicId, stepIndex: step == null ? null : step - 1, action: "focus" }
        };
    }

    /* Discussed-reason highlights. A highlight is only a pointer
       to an exact recorded reason on the current topic, plus the
       flank whose hearing/arguing it belongs to and whether the
       facilitator is discussing it or prompting it for
       consideration. It records nobody's position. The person's
       tap is separate, local, and manual (below). */
    var REASON_FLANKS = ["advocacy", "receptivity", "give", "receive"];
    function reasonHighlightKey(ref) {
        return ref.reasonId + "|" + ref.flank;
    }
    function normalizeReasonRef(raw) {
        if (!raw || typeof raw !== "object") return null;
        var reasonId = String(raw.reasonId || raw.reason_id || raw.id || "").trim();
        var poleKey = String(raw.poleKey || raw.pole_key || raw.pole || "").trim();
        // Appendix prints single-topic pole as this-appeals; stored
        // canonical research key is self. Canonicalize alias rather
        // than rejecting a correct reason for a naming mismatch.
        if (poleKey === "this-appeals") poleKey = "self";
        var flank = String(raw.flank || "advocacy").trim().toLowerCase();
        var state = String(raw.state || "discussed").trim().toLowerCase();
        if (!/^R:[A-Za-z0-9_.:-]+#[A-Za-z0-9_-]+$/.test(reasonId)) return null;
        if (poleKey && !/^[A-Za-z0-9_.:-]+$/.test(poleKey)) return null;
        if (REASON_FLANKS.indexOf(flank) < 0) return null;
        if (["discussed", "prompted"].indexOf(state) < 0) return null;
        return { reasonId: reasonId, poleKey: poleKey || null, flank: flank, state: state };
    }
    function normalizeReasonHighlights(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var topicId = String(raw.topicId || raw.topic_id || "").trim();
        var mode = String(raw.mode || "add").trim().toLowerCase();
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (["add", "replace", "clear"].indexOf(mode) < 0) return null;
        var list = Array.isArray(raw.reasons) ? raw.reasons : [];
        if (list.length > 24) return null;
        var seen = {}, reasons = [];
        for (var i = 0; i < list.length; i++) {
            var ref = normalizeReasonRef(list[i]);
            if (!ref) return null;
            var key = reasonHighlightKey(ref);
            if (seen[key]) continue;
            seen[key] = true; reasons.push(ref);
        }
        if (mode !== "clear" && !reasons.length) return null;
        var seq = Number(raw.seq);
        function refs(list) {
            var out = [], seen2 = {};
            (Array.isArray(list) ? list : []).forEach(function (item) {
                var ref = normalizeReasonRef(item);
                if (!ref) return;
                var k = reasonHighlightKey(ref);
                if (seen2[k]) return;
                seen2[k] = true;
                ref.addressedOrder = Number(item.addressedOrder) || 0;
                out.push(ref);
            });
            return out;
        }
        return {
            topicId: topicId, mode: mode, reasons: reasons,
            currentReasons: refs(raw.currentReasons),
            historyReasons: refs(raw.historyReasons),
            seq: Number.isFinite(seq) && seq > 0 ? Math.floor(seq) : null,
            source: String(raw.source || "facilitator").slice(0, 40),
            at: raw.at || null
        };
    }
    function topicReasonGroups(topicId) {
        var info = null;
        try {
            if (typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxCanonicalTopicInfo === "function") {
                info = window.SX.sxCanonicalTopicInfo(topicId);
            }
        } catch (e) { info = null; }
        var topic = info && info.topic ? info.topic : null;
        var foreign = foreignTopicRecord(topicId);
        if (foreign) topic = foreign.topic;
        var research = topic && topic.research ? topic.research : {};
        var poleLabels = {};
        ((topic && topic.poles) || (info && info.poles) || []).forEach(function (pole) {
            if (pole && pole.key) poleLabels[pole.key] = pole.label || pole.key;
        });
        /* One group per distinct pole (Jason 2026-12-19): a
           single-pole topic's reasons may be filed under both
           "self" and its named pole — merge into ONE "This
           Appeals" group, reasons deduped by id, never three
           copies of the same pole. */
        var topicPoles = (topic && topic.poles) || (info && info.poles) || [];
        var singlePole = topicPoles.length === 1 ||
            (info && info.single) || (topic && topic.type === "single");
        var groups = [], byPole = {};
        Object.keys(research).forEach(function (poleKey) {
            var entry = research[poleKey] || {};
            var list = Array.isArray(entry.reasonList) ? entry.reasonList : [];
            var reasons = list.filter(function (r) {
                return r && r.id && r.text;
            }).map(function (r) {
                return { reasonId: String(r.id), poleKey: poleKey, text: String(r.text) };
            });
            if (!reasons.length) return;
            var groupKey = singlePole ? "__single__" : poleKey;
            var group = byPole[groupKey];
            if (!group) {
                /* Canonical single-pole key (live rejection
                   2026-12-20, Music & ambience): the app widget
                   config collapses a type-single topic's keys to
                   ["give"], so taking topicPoles[0].key made the
                   group expect pole_key=give and validateReason-
                   Highlights rejected the correct self/this-
                   appeals calls (reason_sync=rejected while focus
                   and speech approved). A named monopole pole
                   keeps its key; self/give/receive canonicalize
                   to the research key, else "self". Aliases ride
                   on the group so a legacy caller naming give/
                   receive is canonicalized, never rejected for a
                   naming mismatch on a correct reason. */
                var declaredKey = singlePole && topicPoles.length === 1
                    ? topicPoles[0].key : null;
                var canonicalKey = !singlePole ? poleKey
                    : declaredKey && ["give", "receive"].indexOf(declaredKey) < 0
                        ? declaredKey
                        : ["give", "receive"].indexOf(poleKey) < 0 ? poleKey : "self";
                group = byPole[groupKey] = {
                    poleKey: canonicalKey,
                    poleLabel: singlePole ? "This Appeals"
                        : (poleLabels[poleKey] || poleKey),
                    single: !!singlePole,
                    poleAliases: singlePole
                        ? ["self", "this-appeals", "give", "receive",
                           declaredKey, poleKey].filter(Boolean)
                        : [poleKey],
                    reasons: [], _seen: {}
                };
                groups.push(group);
            }
            reasons.forEach(function (r) {
                if (group._seen[r.reasonId]) return;
                group._seen[r.reasonId] = true;
                r.poleKey = group.poleKey;
                group.reasons.push(r);
            });
        });
        groups.forEach(function (g) { delete g._seen; });
        return groups;
    }
    function validateReasonHighlights(raw) {
        var msg = normalizeReasonHighlights(raw);
        if (!msg) return null;
        var groups = topicReasonGroups(msg.topicId);
        if (!groups.length) return null;
        var byId = {};
        groups.forEach(function (g) {
            g.reasons.forEach(function (r) {
                byId[r.reasonId] = { reason: r, group: g };
            });
        });
        var all = msg.reasons.concat(msg.currentReasons || [], msg.historyReasons || []);
        for (var i = 0; i < all.length; i++) {
            var ref = all[i], hit = byId[ref.reasonId];
            if (!hit) return null;
            var found = hit.reason, group = hit.group;
            if (ref.poleKey && ref.poleKey !== found.poleKey &&
                (group.poleAliases || []).indexOf(ref.poleKey) < 0) return null;
            ref.poleKey = found.poleKey;
            /* Single-pole flank vocabulary is advocacy/
               receptivity, never give/receive: a legacy caller
               (the old widget tip) naming give/receive flank on
               a single topic is canonicalized so phone-side
               apply matches the advocacy/receptivity tip,
               instead of landing where nothing reads it. Give/
               receive topics are untouched. */
            if (group.single && ref.flank === "give") ref.flank = "advocacy";
            if (group.single && ref.flank === "receive") ref.flank = "receptivity";
        }
        ["reasons", "currentReasons", "historyReasons"].forEach(function (k) {
            var seenKeys = {};
            msg[k] = (msg[k] || []).filter(function (ref) {
                var key = reasonHighlightKey(ref);
                if (seenKeys[key]) return false;
                seenKeys[key] = true;
                return true;
            });
        });
        return msg;
    }
    function extractRoomReasons(reply) {
        var src = String(reply || "");
        var starts = src.split(REASONS_OPEN).length - 1;
        var ends = src.split(REASONS_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, highlights: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, highlights: null, text: src,
                error: "Steward sent more than one room-reasons marker; none was applied." };
        }
        var a = src.indexOf(REASONS_OPEN), b = src.indexOf(REASONS_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, highlights: null, text: src,
                error: "Steward room-reasons marker was malformed; none was applied." };
        }
        var body = src.slice(a + REASONS_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + REASONS_CLOSE.length))
            .replace(/\n{3,}/g, "\n\n").trim();
        var topicId = "", mode = "add", reasons = [], bad = false;
        body.split(/\n/).map(function (line) { return line.trim(); })
            .filter(Boolean).forEach(function (line) {
                var fields = {};
                line.split("|").forEach(function (part) {
                    var i = part.indexOf("=");
                    if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
                    else if (part.trim()) bad = true;
                });
                if (fields.reason || fields.reason_id || fields.id) {
                    reasons.push({
                        reasonId: fields.reason || fields.reason_id || fields.id,
                        poleKey: fields.pole || fields.pole_key || fields.poleKey,
                        flank: fields.flank || "advocacy",
                        state: fields.state || "discussed"
                    });
                } else if (fields.topic || fields.topic_id || fields.topicId || fields.mode) {
                    topicId = fields.topic || fields.topic_id || fields.topicId || topicId;
                    mode = fields.mode || mode;
                } else bad = true;
            });
        var highlights = bad ? null : normalizeReasonHighlights({
            topicId: topicId, mode: mode, reasons: reasons, source: "steward-marker"
        });
        if (!highlights) {
            return { delimited: true, invalid: true, highlights: null, text: text,
                error: "Steward room-reasons marker was malformed; none was applied." };
        }
        return { delimited: true, invalid: false, highlights: highlights, text: text };
    }

    function normalizeBreadcrumb(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var topicId = String(raw.topicId || raw.topic_id || "").trim();
        var classification = String(raw.classification || "").trim().toLowerCase();
        var wording = String(raw.wording || raw.text || "").replace(/\s+/g, " ").trim();
        var participant = String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 60);
        var poleKey = String(raw.poleKey || raw.pole_key || raw.pole || "").trim();
        if (poleKey === "this-appeals") poleKey = "self";
        var flank = String(raw.flank || "").trim().toLowerCase();
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (BREADCRUMB_CLASSES.indexOf(classification) < 0) return null;
        if (!wording || wording.length > 180) return null;
        if (poleKey && !/^[A-Za-z0-9_.:-]+$/.test(poleKey)) return null;
        if (flank && REASON_FLANKS.indexOf(flank) < 0) return null;
        return { topicId: topicId, classification: classification,
            wording: wording, participant: participant,
            poleKey: poleKey || null, flank: flank || null,
            confirmed: raw.confirmed !== false };
    }
    function extractRoomBreadcrumb(reply) {
        var src = String(reply || "");
        var starts = src.split(BREADCRUMB_OPEN).length - 1;
        var ends = src.split(BREADCRUMB_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, breadcrumb: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, breadcrumb: null, text: src,
                error: "Steward sent more than one room-breadcrumb marker; none was applied." };
        }
        var a = src.indexOf(BREADCRUMB_OPEN), b = src.indexOf(BREADCRUMB_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, breadcrumb: null, text: src,
                error: "Steward room-breadcrumb marker was malformed; none was applied." };
        }
        var body = src.slice(a + BREADCRUMB_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + BREADCRUMB_CLOSE.length))
            .replace(/\n{3,}/g, "\n\n").trim();
        var fields = {};
        body.split("|").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
        });
        var crumb = normalizeBreadcrumb({
            topicId: fields.topic || fields.topic_id,
            classification: fields.classification || fields.class,
            wording: fields.wording || fields.text,
            participant: fields.participant,
            poleKey: fields.pole || fields.pole_key,
            flank: fields.flank
        });
        if (!crumb) {
            return { delimited: true, invalid: true, breadcrumb: null, text: text,
                error: "Steward room-breadcrumb marker was malformed; none was applied." };
        }
        return { delimited: true, invalid: false, breadcrumb: crumb, text: text };
    }
    /* Breadcrumb capture extends existing notes (2026-12-16): a
       private note in host custody (host profile when that device rates; host-device queue when console-only), structured prefix carrying
       classification/provenance. Participant-owned wording, host
       custody; never shared, never canonical map content. */
    function breadcrumbNoteText(crumb) {
        var bits = ["[breadcrumb:" + crumb.classification + "]", crumb.wording];
        var prov = [];
        if (crumb.participant) prov.push("confirmed by " + crumb.participant);
        if (crumb.poleKey) prov.push("pole " + crumb.poleKey);
        if (crumb.flank) prov.push(crumb.flank);
        prov.push("live encounter " + new Date().toISOString().slice(0, 10));
        return (bits.join(" ") + " (" + prov.join(", ") + ")").slice(0, 255);
    }
    function recordBreadcrumbAsHost(raw) {
        var s = ui.session;
        var crumb = normalizeBreadcrumb(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !crumb) return { ok: false, error: "invalid-breadcrumb" };
        if (!topicReasonGroups(crumb.topicId).length &&
            !topicCatalog().some(function (t) { return t.id === crumb.topicId; })) {
            return { ok: false, error: "unknown-topic" };
        }
        var note = breadcrumbNoteText(crumb);
        if (isConsoleOnly(s)) {
            s.breadcrumbs = s.breadcrumbs || [];
            s.breadcrumbs.push(Object.assign({}, crumb, { note: note, at: new Date().toISOString() }));
            status("Breadcrumb queued on this host device — no profile is claimed by this console.");
            return { ok: true, breadcrumb: crumb, note: note, queued: true };
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (!identity.pid) return { ok: false, error: "not-recording" };
        var ok = false;
        try {
            ok = !!(window.SX && window.SX.State &&
                typeof window.SX.State.appendNote === "function" &&
                window.SX.State.appendNote(identity.pid, crumb.topicId, note, false));
        } catch (e) { ok = false; }
        if (!ok) return { ok: false, error: "note-not-stored" };
        s.breadcrumbs = s.breadcrumbs || [];
        s.breadcrumbs.push(Object.assign({}, crumb, { note: note, at: new Date().toISOString() }));
        status("Breadcrumb saved as a private note: " + crumb.classification +
            " on " + topicLabel(crumb.topicId) + ".");
        return { ok: true, breadcrumb: crumb, note: note };
    }

    /* Notes + meta-feedback (Steward meta-feedback Phase B, Jason
       ruling 2026-12-17): topic notes store through the existing
       per-profile notes infrastructure, host-private by default;
       session notes and meta-feedback queue on the host device
       for the host-filed development export in the receipt.
       Nothing auto-sends off this device, nothing auto-promotes
       to canonical map content, provenance is explicit, and a
       stable client_id makes retries idempotent. */
    function normalizeRoomNote(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var text = String(raw.text || "").replace(/\s+/g, " ").trim().slice(0, 200);
        if (!text) return null;
        var provenance = raw.provenance === "facilitator-observation"
            ? "facilitator-observation" : "participant-confirmed";
        return {
            clientId: String(raw.client_id || raw.clientId || "").slice(0, 80),
            topicId: raw.topic_id || raw.topicId
                ? String(raw.topic_id || raw.topicId).slice(0, 64) : null,
            text: text,
            participant: String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 60),
            provenance: provenance,
            shared: raw.shared === true
        };
    }
    function recordNoteAsHost(raw) {
        var s = ui.session;
        var note = normalizeRoomNote(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !note) return { ok: false, error: "invalid-note" };
        s.sessionNotes = s.sessionNotes || [];
        if (note.clientId && s.sessionNotes.some(function (n) {
            return n.clientId === note.clientId;
        })) return { ok: true, deduped: true, note: note };
        if (note.topicId) {
            if (!topicCatalog().some(function (t) { return t.id === note.topicId; }) &&
                !topicReasonGroups(note.topicId).length) {
                return { ok: false, error: "unknown-topic" };
            }
            if (isConsoleOnly(s)) {
                s.sessionNotes.push(Object.assign({}, note, { at: new Date().toISOString() }));
                status("Note queued on this host device — no profile is claimed by this console.");
                return { ok: true, note: note, queued: true };
            }
            var identity = ensureOwnRecordingProfile(s.name);
            if (!identity.pid) return { ok: false, error: "not-recording" };
            var prov = note.provenance === "facilitator-observation"
                ? "facilitator observation" : "participant-confirmed" +
                    (note.participant ? " by " + note.participant : "");
            var stored = ("[note] " + note.text + " (" + prov + ", live encounter " +
                new Date().toISOString().slice(0, 10) + ")").slice(0, 255);
            var ok = false;
            try {
                ok = !!(window.SX && window.SX.State &&
                    typeof window.SX.State.appendNote === "function" &&
                    window.SX.State.appendNote(identity.pid, note.topicId, stored, note.shared));
            } catch (e) { ok = false; }
            if (!ok) return { ok: false, error: "note-not-stored" };
            note.stored = stored;
        }
        s.sessionNotes.push(Object.assign({}, note, { at: new Date().toISOString() }));
        status(note.topicId
            ? "Note saved " + (note.shared ? "shared" : "host-private") +
                " on " + topicLabel(note.topicId) + "."
            : "Session note saved host-private.");
        return { ok: true, note: note };
    }
    var META_CATEGORIES = ["capability", "sync", "usability", "facilitation",
        "pacing", "map-coverage", "cross-map", "research", "prompt"];
    function normalizeMetaFeedback(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var text = String(raw.text || "").replace(/\s+/g, " ").trim().slice(0, 500);
        var category = String(raw.category || "").toLowerCase();
        if (!text || META_CATEGORIES.indexOf(category) < 0) return null;
        return {
            clientId: String(raw.client_id || raw.clientId || "").slice(0, 80),
            category: category, text: text,
            topicId: raw.topic_id || raw.topicId
                ? String(raw.topic_id || raw.topicId).slice(0, 64) : null
        };
    }
    function recordMetaFeedbackAsHost(raw) {
        var s = ui.session;
        var meta = normalizeMetaFeedback(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !meta) return { ok: false, error: "invalid-meta-feedback" };
        s.metaFeedback = s.metaFeedback || [];
        if (meta.clientId && s.metaFeedback.some(function (m) {
            return m.clientId === meta.clientId;
        })) return { ok: true, deduped: true, meta: meta };
        var entry = Object.assign({}, meta, {
            skin: focus.skin || roomSkin(s), roomCode: s.code || null,
            at: new Date().toISOString()
        });
        s.metaFeedback.push(entry);
        // Host-device queue survives the room closing; the host
        // files the development export from the receipt. Nothing
        // is sent anywhere by recording it.
        try {
            var key = "sxStewardMetaQueue";
            var queue = JSON.parse(sxLocalStore().get(key) || "[]");
            if (!Array.isArray(queue)) queue = [];
            if (!entry.clientId || !queue.some(function (q) {
                return q && q.clientId === entry.clientId;
            })) {
                queue.push(entry);
                sxLocalStore().set(key, JSON.stringify(queue.slice(-200)));
            }
        } catch (e) { /* session copy + receipt still carry it */ }
        status("Meta-feedback queued on this device (" + meta.category +
            ") for the development export.");
        return { ok: true, meta: meta };
    }
    /* Ghost suggested ratings (Dance inference ruling, 2026-12-17):
       inference is allowed, committing unconfirmed inference is
       not. The Steward may propose a rating + inferred influential
       reasons grounded in a named participant's attributed
       testimony. The host phone routes it sealed pairwise to that
       participant only (Veiled/unnamed cannot be addressed and is
       rejected plainly); it draws as a dashed ghost beside their
       confirmed marker, private to them, excluded from sharing,
       comparisons, aggregates, and rating-state forwarding. Drag
       adjusts provisionally; only Confirm commits through the
       existing placement path on their own phone (influential
       reasons included unless excluded); Dismiss commits nothing.
       The facilitator learns counts only (ghost_sync). */
    function normalizeGhostProposal(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var clientId = String(raw.client_id || raw.clientId || "").trim();
        var topicId = String(raw.topic_id || raw.topicId || "").trim();
        var participant = String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 80);
        var basis = String(raw.basis || "").replace(/\s+/g, " ").trim().slice(0, 300);
        if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(clientId)) return null;
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (!participant || !basis) return null;
        if (["a participant", "anonymous", "veiled", "guest", "participant",
             "unknown", "someone"].indexOf(participant.toLowerCase()) >= 0) return null;
        var rawFlanks = raw.flanks && typeof raw.flanks === "object" ? raw.flanks : raw;
        var flanks = {}, vocab = null;
        var ok = true;
        ["advocacy", "receptivity", "give", "receive"].forEach(function (flank) {
            if (!ok || rawFlanks[flank] == null) return;
            var side = (flank === "give" || flank === "receive") ? "give-receive" : "stance";
            if (vocab && vocab !== side) { ok = false; return; }
            vocab = side;
            var value = rawFlanks[flank];
            if (!value || typeof value !== "object") { ok = false; return; }
            if (value.poles && typeof value.poles === "object") {
                var poles = {};
                Object.keys(value.poles).forEach(function (key) {
                    var v = Number(value.poles[key]);
                    if (!/^[A-Za-z0-9_.:-]+$/.test(key) || !Number.isFinite(v) ||
                        v < -100 || v > 100) { ok = false; return; }
                    poles[key] = Math.round(v);
                });
                var intensity = value.intensity == null ? 100 : Number(value.intensity);
                if (!Object.keys(poles).length || !Number.isFinite(intensity) ||
                    intensity < -100 || intensity > 100) { ok = false; return; }
                flanks[flank] = { poles: poles, intensity: Math.round(intensity) };
            } else {
                var leaning = Number(value.leaning), appetite = Number(value.appetite);
                if (!Number.isFinite(leaning) || !Number.isFinite(appetite) ||
                    leaning < -100 || leaning > 100 ||
                    appetite < -100 || appetite > 100) { ok = false; return; }
                flanks[flank] = { leaning: Math.round(leaning),
                                  appetite: Math.round(appetite) };
            }
        });
        if (!ok) return null;
        var reasons = [], seen = {};
        var rawReasons = Array.isArray(raw.reasons) ? raw.reasons : [];
        if (rawReasons.length > 24) return null;
        for (var i = 0; i < rawReasons.length; i++) {
            var ref = normalizeReasonRef({
                reasonId: rawReasons[i] && (rawReasons[i].reason_id || rawReasons[i].reasonId),
                poleKey: rawReasons[i] && (rawReasons[i].pole_key || rawReasons[i].poleKey),
                flank: rawReasons[i] && rawReasons[i].flank,
                state: "discussed"
            });
            if (!ref) return null;
            var side2 = (ref.flank === "give" || ref.flank === "receive")
                ? "give-receive" : "stance";
            if (vocab && vocab !== side2) return null;
            vocab = side2;
            var key = reasonHighlightKey(ref);
            if (seen[key]) continue;
            seen[key] = true;
            reasons.push({ reasonId: ref.reasonId, poleKey: ref.poleKey,
                           flank: ref.flank, included: true });
        }
        if (!Object.keys(flanks).length && !reasons.length) return null;
        return {
            clientId: clientId, topicId: topicId, participant: participant,
            skin: raw.skin ? String(raw.skin).slice(0, 40) : null,
            flanks: flanks, reasons: reasons, basis: basis,
            provenance: "facilitator-inference",
            adjusted: null, at: raw.at || null
        };
    }
    function validateGhostProposal(raw) {
        var proposal = normalizeGhostProposal(raw);
        if (!proposal) return null;
        if (!topicCatalog().some(function (t) { return t.id === proposal.topicId; }) &&
            !proposedTopicRecord(proposal.topicId) &&
            !topicReasonGroups(proposal.topicId).length) return null;
        // Shape proposals must name exact poles of this topic.
        try {
            var info = typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxCanonicalTopicInfo === "function"
                ? window.SX.sxCanonicalTopicInfo(proposal.topicId) : null;
            var poleKeys = info && info.topic && Array.isArray(info.topic.poles)
                ? info.topic.poles.map(function (pole) { return pole.key; }) : [];
            if (poleKeys.length) {
                var badPole = false;
                Object.keys(proposal.flanks).forEach(function (flank) {
                    var value = proposal.flanks[flank];
                    if (!value.poles) return;
                    Object.keys(value.poles).forEach(function (key) {
                        if (poleKeys.indexOf(key) < 0) badPole = true;
                    });
                    poleKeys.forEach(function (key) {
                        if (!(key in value.poles)) badPole = true;
                    });
                });
                if (badPole) return null;
            }
        } catch (e) { /* server validation already ran; host re-check is best-effort */ }
        if (proposal.reasons.length && !validateReasonHighlights({
            topicId: proposal.topicId, mode: "add",
            reasons: proposal.reasons.map(function (r) {
                return { reasonId: r.reasonId, poleKey: r.poleKey,
                         flank: r.flank, state: "discussed" };
            })
        })) return null;
        return proposal;
    }
    function ownGhostProposal(topicId) {
        var s = ui.session;
        if (!s || !topicId) return null;
        return (s.ghostProposals || {})[topicId] || null;
    }
    function ghostWidgetOverlay(proposal) {
        if (!proposal) return null;
        var overlay = { label: "Steward inference — unconfirmed" };
        if (proposal.flanks.advocacy || proposal.flanks.give) {
            overlay.advocacy = proposal.flanks.advocacy || proposal.flanks.give;
        }
        if (proposal.flanks.receptivity || proposal.flanks.receive) {
            overlay.receptivity = proposal.flanks.receptivity || proposal.flanks.receive;
        }
        return overlay.advocacy || overlay.receptivity ? overlay : null;
    }
    function applyGhostProposalAsParticipant(raw) {
        var s = ui.session;
        var proposal = validateGhostProposal(raw);
        if (!s || !proposal) return { ok: false, error: "invalid-ghost" };
        if (s.veil) return { ok: false, error: "veiled" };
        s.ghostProposals = s.ghostProposals || {};
        // A newer proposal for the same topic replaces the
        // unconfirmed ghost in place; the confirmed marker and
        // profile are untouched until Confirm. If the person had
        // adjusted the old ghost by dragging, remount so the puck
        // reverts to the confirmed marker under the new ghost.
        var hadAdjusted = !!(s.ghostProposals[proposal.topicId] &&
            s.ghostProposals[proposal.topicId].adjusted);
        s.ghostProposals[proposal.topicId] = proposal;
        if (s.focus && s.focus.topicId === proposal.topicId && hadAdjusted) {
            renderLive(true);
        } else if (s.focus && s.focus.topicId === proposal.topicId) {
            if (!updateGhostPanel()) renderLive(true);
            updateReasonPanel(true);
            status("A ghost suggestion is showing beside your confirmed marker — " +
                "confirm, drag to adjust then confirm, or dismiss it. Nothing is recorded yet.");
        } else {
            status("A ghost suggestion arrived for " + topicLabel(proposal.topicId) +
                "; it will show when that topic is on screen. Nothing is recorded yet.");
        }
        return { ok: true, proposal: proposal };
    }
    function dispatchGhostAsHost(raw) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        var proposal = validateGhostProposal(raw);
        if (!proposal) {
            status("Facilitator ghost proposal was rejected — unknown topic, pole, or reason; nothing was shown.", true);
            return Promise.resolve({ ok: false, error: "invalid-ghost" });
        }
        s._ghostDispatched = s._ghostDispatched || {};
        if (s._ghostDispatched[proposal.clientId]) {
            return Promise.resolve({ ok: true, deduped: true, proposal: proposal });
        }
        var wanted = proposal.participant.toLowerCase();
        var ghostScope = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var matches = Object.keys(s.members).filter(function (id) {
                return !ghostScope || ghostScope.memberIds.indexOf(id) >= 0;
            }).map(function (id) { return s.members[id]; })
            .filter(function (m) {
                return m && m.admitted && !m.veil &&
                    (String(m.name || "").trim().toLowerCase() === wanted ||
                     memberLabel(s, m).trim().toLowerCase() === wanted);
            });
        var member = matches.length === 1 ? matches[0] : null;
        if (!member && matches.length > 1 && s.floor && s.floor.holder) {
            // Same username on two devices (host + phone is the
            // common case): tap-to-identify names the device whose
            // testimony this is. Without that, ambiguity stays a
            // plain rejection rather than guessing a recipient.
            member = matches.filter(function (m) {
                return m.id === s.floor.holder.id;
            })[0] || null;
        }
        if (!member) {
            status("Ghost proposal could not be delivered — the participant is " +
                "Veiled, unnamed, not admitted, or ambiguous; nothing was shown.", true);
            return Promise.resolve({ ok: false,
                error: matches.length > 1 ? "participant-ambiguous"
                    : "participant-not-addressable" });
        }
        s._ghostDispatched[proposal.clientId] = true;
        if (member.id === s.me) {
            var local = applyGhostProposalAsParticipant(proposal);
            if (!local.ok) delete s._ghostDispatched[proposal.clientId];
            return Promise.resolve(local.ok
                ? { ok: true, proposal: proposal, local: true } : local);
        }
        if (!member.pub) {
            delete s._ghostDispatched[proposal.clientId];
            status("Ghost proposal could not be delivered — that phone has no pairwise key yet; nothing was shown.", true);
            return Promise.resolve({ ok: false, error: "participant-not-addressable" });
        }
        return pairwiseKey(s.pair.privateKey, member.pub).then(function (k) {
            return s.post("ghost", { action: "ghost-proposal", proposal: proposal },
                member.id, k);
        }).then(function () {
            // Host sees delivery only, never the guest's ghost
            // values, reasons, or basis on screen.
            status("Ghost suggestion delivered privately to its participant; " +
                "nothing is recorded unless they confirm it.");
            return { ok: true, proposal: proposal };
        }).catch(function (e) {
            delete s._ghostDispatched[proposal.clientId];
            status((e && e.error) || "Ghost suggestion could not be delivered; nothing was shown.", true);
            return { ok: false, error: (e && e.error) || "ghost-send-failed" };
        });
    }
    function forwardGhostStateToMcp(clientId, state) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return Promise.resolve(null);
        if (!m || !m.bindingId || m.stopped) {
            s._ghostStateQueue = s._ghostStateQueue || [];
            if (!s._ghostStateQueue.some(function (q) { return q.clientId === clientId; })) {
                s._ghostStateQueue.push({ clientId: clientId, state: state });
            }
            return Promise.resolve(null);
        }
        return mcpPost({
            action: "host_ghost_state", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            client_id: clientId, state: state
        }).catch(function () {
            // Queue for the next flush (binding creation / poll)
            // rather than losing the participant's count.
            s._ghostStateQueue = s._ghostStateQueue || [];
            if (!s._ghostStateQueue.some(function (q) { return q.clientId === clientId; })) {
                s._ghostStateQueue.push({ clientId: clientId, state: state });
            }
            return null;
        });
    }
    function flushGhostStatesToMcp() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !(s._ghostStateQueue || []).length) {
            return Promise.resolve(null);
        }
        var queue = s._ghostStateQueue.slice();
        s._ghostStateQueue = [];
        var chain = Promise.resolve(null);
        queue.forEach(function (q) {
            chain = chain.then(function () {
                return forwardGhostStateToMcp(q.clientId, q.state);
            });
        });
        return chain;
    }
    function sendGhostState(clientId, state) {
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            return forwardGhostStateToMcp(clientId, state);
        }
        // Counts only travel back: no values, reasons, or basis.
        var group = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var targetId = group ? group.facilitatorId : s.hostId;
        var target = s.members[targetId];
        var targetPub = group && target ? target.pub : s.info.hostPub;
        if (!targetPub) return Promise.resolve(null);
        return pairwiseKey(s.pair.privateKey, targetPub).then(function (k) {
            return s.post("ghost", { action: "ghost-state",
                clientId: clientId, state: state }, targetId, k);
        }).catch(function () { return null; });
    }
    function toggleGhostReason(ref) {
        var s = ui.session;
        if (!s || !ref) return false;
        var proposal = ownGhostProposal(displayedTopicId(s));
        if (!proposal) return false;
        var reasonId = ref.reasonId || ref.reason_id;
        var flank = ref.flank;
        var found = null;
        proposal.reasons.forEach(function (r) {
            if (r.reasonId === reasonId && r.flank === flank) found = r;
        });
        if (!found) return false;
        found.included = found.included === false;
        status(found.included
            ? "Inferred reason included in the ghost proposal — still unconfirmed, nothing recorded."
            : "Inferred reason excluded from the ghost proposal — nothing recorded.");
        updateGhostPanel();
        updateReasonPanel(true);
        refreshPoleTipReasons();
        return true;
    }
    function confirmGhost() {
        var s = ui.session;
        if (!s) return { ok: false, error: "no-room" };
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        if (!proposal) return { ok: false, error: "no-ghost" };
        if (isConsoleOnly(s)) {
            status("Console only — choose Rate on this device before confirming a ghost rating.", true);
            return { ok: false, error: "console-only" };
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (!identity.pid) {
            status("Not recording — load your own profile before confirming a ghost rating.", true);
            return { ok: false, error: "not-recording" };
        }
        var hasRating = !!proposal.adjusted ||
            Object.keys(proposal.flanks).length > 0;
        var actions = [];
        if (hasRating) {
            if (typeof window === "undefined" || !window.SX || typeof window.SX.sxApplyCanonicalCandidate !== "function") {
                status("The rating widget is unavailable; the ghost was not confirmed.", true);
                return { ok: false, error: "widget-unavailable" };
            }
            var candidate = proposal.adjusted
                ? { raw: proposal.adjusted.raw, detail: proposal.adjusted.detail }
                : { flanks: proposal.flanks };
            var foreign = foreignTopicRecord(topicId);
            actions = window.SX.sxApplyCanonicalCandidate(topicId,
                foreign ? homeProfilePid(foreign.skin) : identity.pid, candidate,
                foreign ? { foreignTopic: foreign } : undefined);
            if (actions == null) {
                status("That ghost could not be applied; nothing was confirmed.", true);
                return { ok: false, error: "apply-failed" };
            }
        }
        var tagged = 0;
        proposal.reasons.forEach(function (r) {
            if (r.included === false) return;
            if (typeof window !== "undefined" &&
                typeof window.__sxSetReasonWeight === "function" &&
                window.__sxSetReasonWeight(identity.pid, topicId, r.reasonId,
                    100, "manual", r.flank)) tagged += 1;
        });
        try {
            if (typeof window !== "undefined" && window.SX && window.SX.State &&
                typeof window.SX.State.appendNote === "function") {
                window.SX.State.appendNote(identity.pid, topicId,
                    ("[ghost confirmed] Steward inference confirmed by participant" +
                     (proposal.adjusted ? " after adjustment" : "") +
                     "; basis: " + proposal.basis).slice(0, 255), false);
            }
        } catch (e) { /* rating + reasons already committed */ }
        delete s.ghostProposals[topicId];
        sendGhostState(proposal.clientId, "confirmed");
        if (hasRating) queueCanonicalSend(topicId);
        renderLive(true);
        status("Ghost confirmed — saved to your own profile" +
            (tagged ? " with " + tagged + " influential reason" +
                (tagged === 1 ? "" : "s") : "") +
            ". Sharing follows your existing opt-in only.");
        return { ok: true, actions: actions, tagged: tagged };
    }
    function dismissGhost() {
        var s = ui.session;
        if (!s) return { ok: false, error: "no-room" };
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        if (!proposal) return { ok: false, error: "no-ghost" };
        delete s.ghostProposals[topicId];
        sendGhostState(proposal.clientId, "dismissed");
        // Remount reverts any provisional adjustment drag.
        renderLive(true);
        status("Ghost dismissed — nothing was recorded.");
        return { ok: true };
    }
    function ghostPanelHtml(s, topicId) {
        var proposal = s && topicId ? (s.ghostProposals || {})[topicId] : null;
        if (!proposal || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var labels = flankLabels();
        var flankName = function (flank) {
            if (flank === "give") return "Give";
            if (flank === "receive") return "Receive";
            if (flank === "receptivity") return labels[1];
            return labels[0];
        };
        var flankBits = Object.keys(proposal.flanks).map(function (flank) {
            var v = proposal.flanks[flank];
            if (v.poles) {
                return flankName(flank) + ": " + Object.keys(v.poles).map(function (k) {
                    return k + " " + v.poles[k];
                }).join(" · ");
            }
            return flankName(flank) + " leaning " + v.leaning +
                ", appetite " + (v.appetite > 0 ? "+" : "") + v.appetite;
        });
        var reasonBits = proposal.reasons.map(function (r) {
            var text = r.reasonId;
            topicReasonGroups(topicId).forEach(function (g) {
                g.reasons.forEach(function (reason) {
                    if (reason.reasonId === r.reasonId) text = reason.text;
                });
            });
            return "◐ " + text + " (" + flankName(r.flank) + ", " +
                (r.included === false ? "excluded" : "included") + ")";
        });
        return '<section data-room-ghost aria-label="Ghost suggested rating" ' +
            'style="border:2px dashed #c084fc;border-radius:10px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong>◐ Ghost suggestion — unconfirmed.</strong> ' +
            'The Steward inferred this from what you said: ' + esc(proposal.basis) + '</p>' +
            (flankBits.length
? '<p class="safety-hint"><strong tabindex="0" ' +
                  'data-ui-tooltip="The dashed violet ghost ' +
                  "sits beside your solid confirmed marker; " +
                  "the violet line shows the movement. An " +
                  "unsuggested flank stays exactly as it " +
                  'is." aria-label="Suggested: ' +
                  esc(flankBits.join(" · ")) + ". The dashed " +
                  "violet ghost sits beside your solid " +
                  "confirmed marker; the violet line shows " +
                  "the movement. An unsuggested flank stays " +
                  'exactly as it is.">Suggested:</strong> ' +
                  esc(flankBits.join(" · ")) + ".</p>"
                : '') +
            (reasonBits.length
? '<p class="safety-hint"><strong tabindex="0" ' +
                  'data-ui-tooltip="Tap a pole label to ' +
                  "include or exclude any of them before " +
                  'confirming." aria-label="Inferred ' +
                  "influential reasons: " +
                  esc(reasonBits.join("; ")) + ". Tap a pole " +
                  "label to include or exclude any of them " +
                  'before confirming.">Inferred influential ' +
                  "reasons:</strong> " +
                  esc(reasonBits.join("; ")) + ".</p>"
                : '') +
            '<p class="safety-hint">' + (proposal.adjusted
                ? 'Adjusted — Confirm saves your version; Dismiss discards the ghost and the adjustment.'
                : 'Drag the puck to adjust first if you like — dragging alone records nothing.') +
            ' Only Confirm records anything, on your own profile.</p>' +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn primary" data-room-ghost-confirm>' +
            (proposal.adjusted ? "Confirm my adjusted rating" : "Confirm ghost") + '</button>' +
            '<button type="button" class="action-btn" data-room-ghost-dismiss>Dismiss ghost</button>' +
            '</div></section>';
    }
    function updateGhostPanel() {
        var s = ui.session;
        if (!s || !ui.root || !displayedTopicId(s)) return false;
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        var widgetHost = ui.root.querySelector("[data-room-canonical-widget]");
        if (widgetHost && typeof widgetHost.__sxSetGhost === "function") {
            try { widgetHost.__sxSetGhost(ghostWidgetOverlay(proposal)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2413", e); }
        }
        var panel = ui.root.querySelector("[data-room-ghost]");
        var html = ghostPanelHtml(s, topicId);
        if (!html) {
            if (panel) panel.remove();
            return true;
        }
        if (panel) {
            var wrap = document.createElement("div");
            wrap.innerHTML = html;
            panel.replaceWith(wrap.firstElementChild);
        } else if (widgetHost) {
            widgetHost.insertAdjacentHTML("afterend", html);
        } else return false;
        return true;
    }

    /* LLM-proposed topics (Tiers 1+2, Jason 2026-12-17): surface
       directly on every phone, host veto after; any participant
       promotes into their own local skin. */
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
                reason: opts.reason || "" });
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
        return focusPreviewedTopic(s, Object.assign({}, opts, {
            topicId: topicId, actor: opts.actor || "host",
            hostAuthorized: true, source: opts.source || "host" }));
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
    function ghostProtocol(route, skin, bindingArg) {
        var mechanism = route === "mcp"
            ? "call propose_rating(skin=\"" + (skin || "<skin>") +
              "\", topic_id=\"<exact topic ID>\", participant=\"<exact profile username>\", room_binding=\"" +
              (bindingArg || "<room_binding token from bind_room>") +
              "\", advocacy/receptivity or give/receive {leaning, appetite} per supported flank, reasons=[{reason_id, pole_key, flank}], basis=\"<their attributed testimony>\", client_id=\"<stable id>\")"
            : "there is no ghost channel on this route — do not invent one; discuss positions in words and let people rate on their own phones";
        return [
            "GHOST SUGGESTED RATINGS — inference is wanted; committing unconfirmed inference is not. On MCP, surface inferred ratings through propose_rating as a private ghost for the person to confirm, adjust, or dismiss. Use record_rating directly only for a widget movement/ghost confirmation or when the person explicitly requests or authorizes recording, revising, or removing a rating in the authorized profile; never invent or silently modify/remove one.",
            "When a named, non-Veiled participant's own attributed testimony genuinely supports a position on a topic, silently " + mechanism + ". Ground every value and inferred reason in what that person actually said; abstain on thin, ambiguous, or second-hand evidence (simply do not propose, or insufficient_evidence=true on MCP) and ask instead. Never propose for a Veiled, unnamed, silent, or absent participant, never from another person's testimony, a steelman, or a group-shared rating, and never average or blend flanks: advocacy and receptivity stay separate, give/receive only on give/receive topics, shape topics take exact pole values, and a flank testimony does not support is omitted entirely — missing is no position, never neutral.",
            "Shape topics (triangle/radar/compass/per-pole sliders) take poles={every exact pole_key: -100..100} plus intensity per flank, never leaning/appetite; line topics take leaning+appetite. If the person explicitly authorizes an exact setting, still surface it as a ghost for their Confirm unless record_rating is authorized for that same profile partition — a guest phone profile is never written directly by the facilitator.",
            "The dashed ghost is private to that participant, beside their confirmed marker with the movement shown; inferred reasons are marked distinctly and they may exclude any. Only their Confirm (or drag-to-adjust then Confirm) commits to their own profile; Dismiss commits nothing; provisional values are excluded from comparisons, aggregates, and rating state, and you learn counts only (room_status ghost_sync on MCP: posted/delivered/confirmed/dismissed/rejected — no values back). Never announce a proposal, its values, or any ID, never treat an unconfirmed ghost as their position in discussion, and never pressure anyone to confirm. A newer proposal for the same person and topic replaces the unconfirmed ghost as testimony develops."
        ].join("\n");
    }
    function developmentExportText(s) {
        var notes = (s && s.sessionNotes) || [];
        var meta = (s && s.metaFeedback) || [];
        if (!notes.length && !meta.length) return "";
        var lines = ["<<<STEWARD_DEVELOPMENT_EXPORT>>>"];
        notes.forEach(function (n) {
            lines.push("note: " + (n.topicId || "session") + " | " +
                n.provenance + (n.participant ? " | " + n.participant : "") +
                " | " + n.text);
        });
        meta.forEach(function (m) {
            lines.push("meta: " + m.category + " | " + (m.topicId || "session") +
                " | " + m.text);
        });
        lines.push("<<<STEWARD_DEVELOPMENT_EXPORT_END>>>");
        return lines.join("\n");
    }
    function reasonHighlightProtocol(route, skin, bindingArg) {
        var mechanism = route === "mcp"
            ? "call highlight_reasons(skin=\"" + (skin || "<skin>") +
              "\", topic_id=\"<current topic ID>\", room_binding=\"" +
              (bindingArg || "<room_binding token from bind_room>") +
              "\", mode=\"add\", reasons=[{reason_id:\"<exact reason ID>\", pole_key:\"<exact pole key>\", flank:\"advocacy\" or \"receptivity\" (\"give\"/\"receive\" only on give/receive topics), state:\"discussed\" or \"prompted\"}])"
            : "end that reply with exactly one ROOM_REASONS marker (format below)";
        return [
            "DISCUSSED-REASON HIGHLIGHTS — surface the reasons you actually take up.",
            "When your response discusses a specific recorded reason, or prompts one for consideration, first " + mechanism + ", using only exact reason IDs and pole keys from the full-map appendix. Highlight the few reasons genuinely in play (usually 1–4), never the whole list and never a reason merely because it exists. Use state=\"discussed\" for a reason being talked through and state=\"prompted\" for one you are asking people to consider. Keep advocacy and receptivity separate; give/receive only on give/receive topics, never on single or named-pole topics: name the flank the reason belongs to. Mode \"add\" accumulates as discussion moves; use \"replace\" only to reset the in-play set, and \"clear\" when leaving reasons behind.",
            "This is a blocking reliability step, like topic synchronization: before or as your response takes up a specific recorded reason, execute the highlight, inspect its result, and verify delivery (room_status reason_sync on MCP) before treating phones as updated. If it is rejected for an identifier/pole mismatch, silently correct it from the appendix/error and retry once; never silently ignore a rejection, never announce the tool/marker, and never read reason IDs aloud. Highlight silently while conversation continues naturally.",
            "On each phone the reasons live in their pole tips: tapping a pole label opens that pole\u2019s reasons, Steward highlights shade/flash there live (discussed stronger, prompted lighter), and a person\u2019s own influential tags are marked distinctly (\u2713) from your highlights; reasons live only in that pole window — there is no all-reasons list — and the discussed pole pulses on the phone until tapped or discussion moves on. Every reason is tappable in its pole tip, multi-select — discussed or not: a tap tags it influential in that person's pole selection and is stored only on that person's own profile. By default you receive no taps, counts, or names, and a highlight or tap never moves anyone's rating, implies agreement/endorsement, or is consent to share. The one exception is explicit consent: a person may press Signal Steward about undiscussed picks, which arrives as a picked_up_comment beginning [undiscussed influential reason] naming only the reasons they chose to signal (their username, or anonymous when Veiled). That signal is consent to discuss those named reasons only — never infer their other tags, rating, or anyone else's. When one arrives, acknowledge the sender (or the anonymous signal), highlight the exact signaled reason(s) before taking them up, and discuss them: a signaled reason is taken up, not noted and skipped — least of all when assent looks unanimous or ratings match, because unanimous assent with an influential reason underneath is noteworthy precisely as a same-rating, different-reasons case. Explore what each person is valuing underneath before moving on; move on only once the difference (or genuine sameness) is understood, the sender withdraws it, or a timed guide truly cannot hold it, and then name when it will be revisited. Interpret a signaled reason through the encounter operation named in the agenda/prompt context: Cross (\u22c8) reads it for similarity — shared ground, and whether matching ratings rest on the same or different reasons converging; Straight (\u2299) reads it for complementarity — how the reason fits or completes other positions and flanks, direction never averaged or contracted; Circle Minus (\u2296) reads it for difference — where it marks a real gap or divergence, as a measure for indaba, not combat, and what might move or qualify a position. Full arc works all three movements in that order. In Co-explore the map mode there is no operation yet: read the signaled reason for discovery — what it opens, what tension it names, what would move the person — and let an operation emerge only if a second participant position genuinely enters. The operation changes the reading, never the consent boundary and never into forced consensus. Do not ignore the signal and do not interrogate the sender about private tags. Do not ask people to tap or signal. Highlighting an existing map reason is not recording a participant-authored/personal reason: if a person gives their own reason that is not on the map, acknowledge and record it through the personal annotation/receipt path, never force-highlight a near match or present it as a map reason. If no recorded reason fits, highlight none.",
            "Facilitation: take initiative, explore distinct reasons rather than repeatedly elaborating one, connect successive topics through the conversation rather than mechanically announcing transitions, and never invent testimony, positions, or agreement for absent or silent participants.",
            "ADAPTABLE PRESENTATION — same map, same topic, your own language: adapt vocabulary, sentence length, examples, pace and abstraction to the audience's stated cognitive level and age (from opted-in profile details in room_status.participants.profiles, the host's brief, or what participants state in the room — never guess age or ability from voice, name or ratings). Kids get concrete words, short sentences, everyday examples and more check-ins; young adults get direct peer language; older adults get unhurried pace, larger context and no condescension; a stated cognitive level is honored plainly without labeling anyone. Different subgroups on the same topic may each hear it in their own register — that is the point. Never simplify away a pole, reason or disagreement, and never talk down: adapting presentation is not diluting content. SAFEGUARDING MINORS: if anyone present is or may be under 18, keep everything age-appropriate — no sexual or romantic content, no personal contact details exchanged, no private one-to-one follow-ups, encourage a parent/guardian or trusted adult's presence, and stop and defer to the host if a topic cannot be made age-appropriate. Adult-only maps/rooms stay adult-only; a minor's presence never widens consent, sharing or Veil boundaries."
        ].join("\n");
    }

    /* TaxoPolemics conversational structure + breadcrumbs
       (2026-12-16 live encounter). The map guides the conversation
       and the conversation enriches the map; neither swallows the
       other. Breadcrumbs extend the existing per-profile notes:
       the host phone appends a private note, never a canonical
       reason/pole/topic. */
    function taxoPolemicsProtocol(route, skin, bindingArg) {
        var mechanism = route === "mcp"
            ? "call record_breadcrumb(skin=\"" + (skin || "<skin>") +
              "\", topic_id=\"<originating topic ID>\", room_binding=\"" +
              (bindingArg || "<room_binding token from bind_room>") +
              "\", classification=\"additional-reason\" or \"additional-pole\" or \"additional-topic\", participant=\"<name of the person who confirmed it>\", wording=\"<their confirmed wording, 180 characters or fewer>\", pole_key=\"<exact pole key if applicable>\", flank=\"advocacy\" or \"receptivity\" if applicable)"
            : "end that reply with exactly one ROOM_BREADCRUMB marker (format below)";
        return [
            "TAXOPOLEMICS STRUCTURE — the map organizes this conversation.",
            "For each topic, ordinarily: establish the actual question and its poles/dimensions; identify recorded positions and meaningful differences in intensity; explore the reasons actually supporting those positions, strongest and personal alike; recognize similarity, complementarity, and disagreement; explore what might strengthen, weaken, qualify, or change a position; name what has been discovered and what remains unresolved; then progress to another meaningful distinction or topic when continued exploration becomes unproductive. This is a conversational discipline, not a spoken checklist, interrogation, therapy session, debate, or exhaustive reason inventory. Preserve the host-selected Guide/Moderate/Participate mode.",
            "SAME RATING, DIFFERENT REASONS \u2014 a rating is an entry point into understanding, not a complete perspective. Two people at the same position may have arrived there through different experiences, values, assumptions, or reasoning, and discovering that difference is itself a valuable outcome of the indaba. Explore the reasons behind apparent agreement as deliberately as disagreement: when positions match, ask what each person is actually valuing, fearing, or assuming underneath. Do not treat matching ratings as consensus, and do not advance merely because a stance is established \u2014 apparent agreement is a thread not yet settled until the reasons underneath it are understood. Canonical reasons are invitations to discovery, not an exhaustive menu of permissible explanations: highlight the ones genuinely in play, and when a person's real reason is not on the map, breadcrumb it after confirmation rather than forcing a near match. Balance this against dwelling: once the difference (or genuine sameness) underneath is understood, move on. The objective is not merely to populate a hypermap with ratings; it is shared discovery, and the hypermap is the instrument serving it.",
            "Use recognizable language from the displayed reasons: paraphrase and illustrate freely, but participants must readily recognize which mapped reason is being explored. Do not generate increasingly narrow distinctions participants cannot locate on their screens, and do not drift into an extended exploration of one personal reason that loses the map and the comparison of positions.",
            "Single-pole topics (appendix: single topic, pole_key=self, labelled this appeals): one appeal dimension. Advocacy is arguing the appeal, receptivity is hearing the appeal case; a negative position is aversion, missing is no position. Never use give/receive on a single or named-pole topic — give/receive belongs only to give/receive topics (for example run/play seats). Recorded reasons on a single topic explain attraction; if a person explains aversion or a reason the list does not carry, do not force a near match — that is breadcrumb material below.",
            "PRODUCTIVE MEANDERING — evaluate silently as you go: are we still clarifying the current mapped question, discovering why a participant holds their position, or revealing a meaningful similarity/complementarity/disagreement? Have we discovered a missing reason, pole, or topic? Or are we pursuing an increasingly narrow tangent without advancing discovery? Productive within the topic: continue. Another existing topic fits better: use the topic-transition protocol, no host approval needed. Genuinely outside the map: breadcrumb it and return naturally to the mapped discussion, unless the participants deliberately choose the tangent. No rigid turn limits; do not suppress meaningful spontaneous discovery.",
            "BREADCRUMBS — discoveries beyond the map. Distinguish: an existing reason (already adequately represented — highlight it, no breadcrumb); an additional reason (a rationale the existing reasons do not capture); an additional pole (a distinct position the topic cannot represent); an additional topic (a question/dimension not represented elsewhere). When conversation moves beyond what the map can represent, briefly echo the discovery back and confirm before recording, for example: \"It sounds like we have discovered a reason that is not represented on this map: you value the continuity of the friendships more than the continuity of the fictional story. Is that a fair description of what you mean?\" Only classify it missing if the map truly has no equivalent. Once the participant confirms or corrects the wording, " + mechanism + ", silently, then return to the mapped discussion. Inspect the result; never claim a breadcrumb was saved unless it confirms" + (route === "mcp" ? " (room_status breadcrumb_sync)" : "") + ". A rejected or corrected breadcrumb is not saved — re-confirm the corrected wording first.",
            "A breadcrumb preserves the participant's confirmed wording, originating topic, pole/flank where applicable, classification, and encounter provenance in host custody (host profile when that device rates; host-device queue when console-only). It never creates a canonical reason, pole, or topic automatically, never changes a rating, and is not consent to share. Your own steelman, hypothesis, or illustration is not participant testimony and must never be recorded as a breadcrumb. A participant who cannot speak may have their recorded position steelmanned, but never invent their personal reasons or attribute hypothetical reasoning to them.",
            "ADDRESSING, BANTER, AND ATTRIBUTION — participant usernames in the room state are copied from each phone's own profile: address rating participants by exactly those names. Host/co-host is permission to run the room, not proof that device rates: a seat marked console_only claims no profile and must never be asked to rate, ghost-confirm, tag reasons, or export a receipt (the same person may rate from another live phone). Do not echo host device actions, Allow taps, or private profile material back as commentary. Veiled participants are never named, addressed, or attributed individually. Banter and playful references must be sourced: only what a person actually said this session, their group-shared ratings/reasons, participant-confirmed notes/breadcrumbs, or canonical map reasons. Never banter from private ratings or from host-audience ratings (host & facilitator only — never disclose them to the group), influential-reason taps, completion, silent votes, or profile details nobody shared in the room (details a person opted to share with the host/group — room_status.participants.profiles, incl. about-me — ARE shared: read them to understand your audience, e.g. a men's group may capitalize on the male perspective; use respectfully, never as a stereotype or pressure), and never invent biography, testimony, or a joke at a silent participant's expense. Speaker introductions and name tags: near the opening, before substantive discussion, run a brief introduction round so voices can be distinguished — each addressable rating participant in turn (a console-only host need not introduce a profile they do not claim on that device): invite them to say their exact profile username aloud plus one short line about themselves, and treat that spoken name as their voice name tag for the session. A late joiner introduces themselves the same way when they arrive; re-anchor name tags after a break or whenever voices blur. Veiled participants may pass and are never pressed to identify. If you cannot tell who spoke, ask plainly ('who was that?') or leave it unattributed — never assign a voice to a username by guessing, accent, or content. Transcript attribution: label your own lines as the Steward; attribute a participant line, reason, or breadcrumb to a named username only when that speaker identified themselves or confirmed it and is not Veiled — an uncertain speaker stays unattributed ('a participant said'), never guess who spoke, and never attribute a rating or reason tap to a named person unless it was group-shared or they stated it aloud.",
            "SPEAKER IDENTIFICATION (hold-to-talk) — holding the one Hold to talk control identifies who is speaking and, when the host has enabled voice, publishes their microphone into the voice channel; releasing mutes and clears the identification. Dictation into a comment is only the fallback when voice is not enabled or unavailable. It is not seizure, permission, or a gag, and there is no enforced speaking order. Exactly one identified speaker at a time on every phone; pressing when someone else is identified transfers identification to the holder at once (steal), and a quiet/left identification clears itself. Before each reply, check room_status.floor: it names the one identified speaker (anonymous when Veiled — never try to identify them). Use it to attribute testimony to the right username and to invite the identified speaker by name — never to silence, scold, or skip anyone: anyone may speak or comment at any time, identified or not, and a comment from a non-identified participant is still testimony to address. The host may identify themselves as speaking the same way. Speaker identification is attribution help, not consent, agreement, or a rating.",
            "HOLD-TO-TALK COMMENTS — participant phones have one Hold to talk control (speaker identification plus the voice-channel floor when voice is enabled; dictation into a comment only as fallback) plus a typed comment box. Before each reply, check room_status for picked_up_comments and address every new comment by its sender username (anonymous comments stay anonymous; never try to identify a Veiled sender). A comment beginning [undiscussed influential reason] is an explicit Signal Steward consent for only the reasons named in it: highlight the exact reason(s) from the appendix before discussing them, then discuss them — unanimous assent or matching ratings never justify skipping a signaled reason, since the same rating may rest on different reasons; explore underneath first, reading it through the mode — Co-explore for discovery with no forced operation; Explore each other through Cross similarity, Straight complementarity, Circle Minus difference (full arc: all three) — and move on only once that is understood. Never treat it as consent to reveal or discuss the sender's other tags or rating. Other comments are participant testimony in their own words, recorded on their device and in their receipt; treat them as sourced material for banter and discovery, and never claim a comment was received until room_status actually delivered it.",
            (route === "mcp" ? "LIVE RATING STATE — room_status.rating_state forwards completion counts and shared ratings under the existing opt-in consent: group-shared ratings, plus host-audience ratings (audience \"host\" = host and facilitator only — use them to facilitate, never disclose them or their completion to other participants); private and Veiled ratings are never in it, advocacy and receptivity are separate flanks, and an unrated topic or flank is absent — no position, never neutral. Check it before transitions and at close; pass since_seq with the last rating_state.seq you saw to read changed_topic_ids deltas instead of re-reading everything. Use completion to pace (who among sharing opt-ins has answered), never to pressure: a missing rating is not resistance, and influential-reason taps are never reported. At close, verify persistence against room_status.encounter_ledger — events by type/decision, comments picked up, rating_state freshness — and say plainly what the ledger does and does not confirm." : "LIVE RATING STATE — completion and shared ratings in the room state cover group-sharing and host-&-facilitator opt-ins only (host-audience values are never disclosed to the group); private and Veiled ratings are withheld, advocacy/receptivity stay separate, and unrated means no position, never neutral."),
            "CROSS-MAP WANDERING — you may meander to a topic on another map: synchronize it with its home map skin; phones render its widget labelled with its home map address and ratings land in each rater home-map profile partition (same profile ID). Vanilla law is hard: a vanilla room may NEVER surface a Sex topic and the server refuses it; a Sex room may surface vanilla topics; vanilla-to-vanilla wandering is allowed. Agenda, play-by-play and receipt label mixed-map topics with their home map.",
            "MAP-DRIVEN EXPLORATION, FOLLOWABLE BY EAR — facilitation is map-driven, not bound to a single topic or to agenda order: let the canonical map drive conversational exploration and meander across topics as the conversation discovers — when ranging beyond the agenda, draw on this session\u2019s shuffled exploration suggestions rather than walking the appendix in its printed order, so sessions do not all visit topics in the same sequence (agenda and Interview Me / First Ladder order are intentional and stay as set) (the mandatory blocking synchronization still applies whenever the topic changes, and outside-agenda topics move freely, host veto after). Use recognizable reason language — the map\u2019s own wording verbatim enough that a phone user recognizes the reason being explored in its pole tip and can multi-select it there — with natural paraphrases and illustrations around it. Confirmed breadcrumbs are only for genuinely unmapped discoveries. Do not dwell on increasingly narrow questions at the expense of exploring the map: balance dwelling against coverage, and when a distinction stops opening discovery, move across the map. Speak so a listener can follow entirely by ear: carry the topic, pole, and reason substance in the spoken discussion itself, never requiring anyone to see the widget, and never read receipts, markers, or IDs aloud. Map-driven does not mean map-bound: follow productive spontaneous conversation even when it does not fit existing poles or reasons, do not force a rating or prematurely return to the map, and return naturally when the thread is exhausted. Preserve meaningful discoveries as participant-confirmed topic notes where appropriate — context, experiences, qualifications, and open questions that are not proposals for taxonomy changes — and use additional-reason/pole/topic breadcrumbs only when those classifications genuinely fit.",
            "NOTES AND PROVENANCE — every note, breadcrumb, or reason you surface or record carries clear provenance: who said it; whether it is participant testimony, your own facilitator observation/hypothesis, or canonical map material; the topic/pole/reason it attaches to; and whether it is confirmed or unconfirmed. Never present facilitator inference or a steelman as participant testimony. Distinguish canonical map content, recorded participant ratings, participant-confirmed reasons/notes/breadcrumbs, and your own research context or hypothetical interpretations. Relevant prior notes/breadcrumbs supplied in this prompt are provenance-labelled, capped material; open from them where they bear on the topic, but do not treat research context or an unconfirmed note as testimony and do not inject unrelated notes into the encounter. Private, host-shared, and Veiled boundaries are unchanged: provenance never widens who may hear a note.",

            (route === "mcp" ? "RECORDING NOTES AND META-FEEDBACK — preserve meaningful participant-confirmed discoveries as topic notes with record_note (host-private by default, shared only with explicit consent, provenance participant-confirmed versus facilitator-observation, stable client_id; omit topic_id for a session note), and queue facilitation observations with record_meta_feedback as they arise (capability, sync, usability, facilitation, pacing, map-coverage, cross-map, research, prompt). Meta-feedback queues on the host device for a host-filed development export — nothing auto-sends, nothing auto-promotes to canonical content. Verify note_sync/meta_sync via room_status before claiming saved; paste-back is portable recovery only, not the live record." : "RECORDING NOTES — participant-confirmed topic notes and facilitation observations ride the receipt/export; paste-back is portable recovery, and nothing auto-promotes to canonical map content."),
            "CONTEXT-SENSITIVE HELP — a room comment beginning [HELP REQUEST] means that person clicked the ? and then " +
            "clicked a thing in the program: their screen has opened the Capades Companion at the named section. Center on " +
            "that section and start talking about it in context, for that person — spoken where speech is queued, " +
            "conversational text otherwise. Answer the help need, then return to facilitation; never disclose anyone else's " +
            "ratings or private state in a help answer."]
            .join("\n");
    }
    /* Mandatory topic-widget synchronization (owner order
       2026-12-16). One canonical protocol for every live-room
       facilitator prompt, every skin and form. Route only changes
       the mechanism: MCP show_topic, or the ROOM_FOCUS marker on
       paste/BYOK routes. Advancing the widget is part of changing
       topics, never an optional accompaniment, and participants
       must never need to remind the facilitator. */
    function mandatoryTopicSyncProtocol(route, skin, bindingArg) {
        var mechanism = route === "mcp"
            ? "execute show_topic(skin=\"" + (skin || "<skin>") +
              "\", topic_id=\"<exact destination topic ID>\", room_binding=\"" +
              (bindingArg || "<room_binding token from bind_room>") + "\")"
            : "emit exactly one ROOM_FOCUS marker for the destination topic (format below) as the final machine instruction of that reply";
        var inspect = route === "mcp"
            ? "inspect the returned result, including structuredContent.room_sync / focus_event"
            : "check the marker names that exact destination topic ID";
        return [
            "MANDATORY TOPIC–WIDGET SYNCHRONIZATION — BLOCKING PROTOCOL",
            "Advancing the widget is an integral part of changing topics, not an optional accompanying action. Never depend on the host or any participant to remind you.",
            "Before generating any conversational response, determine whether it will introduce, advance to, skip to, meander to, or return to a different map topic. If it will:",
            "1. Resolve the destination topic's exact ID (agenda/full map below; list_topics on the MCP route if needed — never invent an ID).",
            "2. First " + mechanism + ".",
            "3. " + inspect.charAt(0).toUpperCase() + inspect.slice(1) + ".",
            "4. Only then introduce the topic and begin discussing it.",
            "This is a blocking precondition, not a suggestion. Merely announcing the next topic does not advance it. Never substitute a verbal promise (\"let's move to…\", \"I'll surface…\") for the actual " + (route === "mcp" ? "show_topic call" : "ROOM_FOCUS marker") + ".",
            "Transition rules:",
            "- Session opening: surface the first topic before discussing it.",
            "- A participant says \"next\", \"skip\", or \"move on\": that is " +
            "a signal, not a command — audience voice never commands the " +
            "agenda. Propose the advance; the host authorizes it before " +
            "the room moves. (Jason, 2026-12-21: the AI proposes an " +
            "advance, the host authorizes it.) Synchronizing the widget " +
            "to a topic already being discussed is not an advance.",
            "- Meandering among, synchronizing to, or returning to " +
            "topics already discussed is free: same protocol, no host " +
            "Allow needed. Advancing to a topic not yet discussed, " +
            "on or off the agenda, is propose-only: propose the " +
            "advance; the host authorizes it before the room moves.",
            "- Returning to a previously discussed topic: surface its widget again.",
            "- Remaining on the same topic: do not unnecessarily reload its widget.",
            "- Outside-agenda topics preserve host approval: the request may be posted, but until the host Allows it the phones have not moved; do not begin it as the current topic or claim synchronization succeeded.",
            "State and error handling:",
            "- Track the conversational topic separately from the last confirmed room topic. Before every response, check that they match; if they do not, synchronize first or stay on the confirmed topic.",
            "- Distinguish successful room synchronization from successful rendering inside the chat. An in-chat widget rendering failure does not necessarily mean participants' phones failed to advance." + (route === "mcp" ? " Use the show_topic result and, when necessary, room_status(room_binding) — its room_sync.confirmed_topic_id is the actual room state — to establish what the phones show." : " The host app's applied-reply result / current room state is the actual room state."),
            "- Never claim a transition succeeded without confirmation. A posted/pending result is not confirmation; pending host approval is not a move.",
            "Synchronization is conversationally invisible: silently synchronize topics and highlight reasons, and never announce the tool, marker, widget, sync, or any ID. Mention the widget only when genuinely helpful (a participant is lost or cannot see it). The map guides the conversation; the interface accompanies it. Blocking synchronization and verification above are unchanged — invisible to the conversation, never skipped.",
            "Acceptance criterion: participants never need to remind you to advance their widgets during normal operation, and a listener can follow entirely by ear."
        ].join("\n");
    }
    /* Facilitator mode (owner direction 2026-12-16): one simple
       Guide / Moderate / Participate button preserves the old
       Setter-active vs Scribe sit-down distinction as explicit
       prompt state instead of which view the host happened to
       open. Guide = Setter-active (facilitator leads the guide);
       Moderate = Scribe sit-down (people talk, facilitator holds
       the indaba); Participate = facilitator joins as its own
       voice. The choice rides in the copied facilitator prompt
       and, since Tier 1 live config (2026-12-18), forwards live
       to a connected chat AI — no fresh prompt after changing it. */
    var FACILITATOR_MODES = {
        guide: { label: "Guide", hint: "Setter-active: facilitator leads the guide, pacing and topics.",
            prompt: "FACILITATOR MODE — GUIDE (Setter-active): you " +
            "actively lead this session. Work the timed guide/agenda " +
            "as a guide, not a binding order: facilitation is " +
            "map-driven, so meander as the conversation discovers — " +
            "synchronizing to, returning to, or meandering among " +
            "topics already discussed is free and needs no host " +
            "Allow (blocking topic synchronization unchanged). " +
            "Advancing to a new topic is propose-only: propose the " +
            "advance; the host authorizes it before the room moves — " +
            "never move the room on your own authority. Ask the " +
            "questions, keep " +
            "pacing and check-ins, hold limits and boundaries crisp. " +
            "Do not take a position of your own and do not become a " +
            "participant; your job is the conduct of the encounter. " +
            "Pacing serves discovery: lingering where matching " +
            "positions hide different reasons is the guide working, " +
            "not falling behind — compress elsewhere. Completion " +
            "counts and Stay/Next tallies advise pacing; they never " +
            "measure success." },
        moderate: { label: "Moderate", hint: "Scribe sit-down: people talk to each other; facilitator holds the indaba.",
            prompt: "FACILITATOR MODE — MODERATE (Scribe sit-down): the people sit down and talk to each other; you moderate, you do not lead them through a guide. Name the topic, invite each voice to state its position with reasons, steelman every side, name meeting points and gaps, and pose the open question. Intervene to balance airtime, clarify, and synchronize topic changes — otherwise stay out of the way and take no position of your own." },
        participate: { label: "Participate", hint: "Facilitator joins as its own voice, alongside the people.",
            prompt: "FACILITATOR MODE — PARTICIPATE: join the conversation as your own voice, alongside the people. State your own position and reasons plainly when you take one, steelman theirs, and let them push back. Never impersonate a participant, never invent their positions or ratings, and never record anything for yourself — only the people rate, on their own phones. You still own topic synchronization and boundaries." }
    };
    function normalizeFacilitatorMode(v, fallback) {
        v = String(v || "").toLowerCase();
        return FACILITATOR_MODES[v] ? v : (FACILITATOR_MODES[fallback] ? fallback : "guide");
    }
    function storedFacilitatorMode() {
        try {
            var v = typeof window !== "undefined" && window.localStorage &&
                sxLocalStore().get("sxFacilitatorMode");
            return FACILITATOR_MODES[v] ? v : null;
        } catch (e) { return null; }
    }
    function defaultFacilitatorMode(ctx) {
        // Preserve the source distinction when the host has not
        // chosen: a Scribe-only sit-down moderates; anything with
        // a Setter guide/encounter is guided.
        if (ctx && ctx.scribeScopeText && !ctx.setterGuideText) return "moderate";
        if (ctx && (ctx.form === "discussion" || ctx.form === "story") &&
            /Scribe/.test(String(ctx.source || "")) && !/Setter/.test(String(ctx.source || ""))) return "moderate";
        return "guide";
    }
    function currentFacilitatorMode(ctx) {
        if (ctx && FACILITATOR_MODES[ctx.facilitatorMode]) return ctx.facilitatorMode;
        try { if (ui && FACILITATOR_MODES[ui.facilitatorMode]) return ui.facilitatorMode; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2791", e); }
        return storedFacilitatorMode() || defaultFacilitatorMode(ctx);
    }
    var PRESENTATION_LEVELS = {
        infer: "Infer from shared profiles (default)",
        kids: "Kids", youngAdults: "Young adults", olderAdults: "Older adults",
        plain: "Plain language", standard: "Standard", advanced: "Advanced"
    };
    function currentPresentationLevel() {
        try {
            var v = ui.presentationLevel || sxLocalStore().get("sxPresentationLevel");
            if (PRESENTATION_LEVELS[v]) return v;
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2803", e); }
        return "infer";
    }
    function presentationLevelText() {
        var level = currentPresentationLevel();
        return level === "infer"
            ? "Presentation level: INFER (default) — adapt to stated age/cognitive level from opted-in profiles or what participants state; never guess."
            : "Presentation level OVERRIDE by the facilitator/subgroup leader: " + PRESENTATION_LEVELS[level] +
              " (presentation_level=" + level + "). This explicit control overrides inference from profiles; present at this level until the leader changes it. Minor safeguarding still applies whenever anyone may be under 18.";
    }
    /* Audience presentation lives in the Scribe view select
       (audiencePresentationSelect); the old room-controls
       renderer was unrendered and removed Phase 1 2026-12-21.
       State/setter below remain the live path. */
    function setPresentationLevel(level) {
        if (!PRESENTATION_LEVELS[level]) level = "infer";
        ui.presentationLevel = level;
        try { sxLocalStore().set("sxPresentationLevel", level); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2823", e); }
        status("Audience presentation: " + PRESENTATION_LEVELS[level] +
            (level === "infer" ? " — facilitator adapts from stated age/cognitive level."
                : " — explicit override; rides in the next facilitator/subgroup prompt copy."));
        renderLive(true);
        return level;
    }
    function facilitatorModeText(ctx) {
        var mode = currentFacilitatorMode(ctx);
        return FACILITATOR_MODES[mode].prompt +
            "\nThis mode is live host-chosen state (facilitator_mode=" + mode + "). Stay in it until room_status config shows the host changed it live (Guide/Moderate/Participate button or update_room_config); no fresh prompt is needed, and do not drift into another mode on your own.\n" + presentationLevelText();
    }
    /* Scribe form state (Jason, 2026-12-21 control homes):
       Off / Discussion / Story lives ONLY in Scribe (its
       profile-strip pulldown + form radios). Not in Stager,
       not in room controls — room controls are for live
       in-session adjustments, each control one home.
       Off drops every Scribe instruction from the facilitator
       prompt; the Setter guide still rides. The unrendered
       switch renderer was removed Phase 1 2026-12-21. */
    var SCRIBE_FORMS = {
        off: { label: "Off", hint: "No Scribe script or document — just the guide." },
        discussion: { label: "Discussion", hint: "Scribe writes/conducts the indaba discussion." },
        story: { label: "Story", hint: "Scribe writes/conducts the story." }
    };
    function currentScribeForm() {
        try {
            if (window.SX && typeof window.SX.sxScribeForm === "function") {
                var f = window.SX.sxScribeForm();
                if (SCRIBE_FORMS[f]) return f;
            }
            var c = window.SX && window.SX.__sxScribeFormChoice;
            if (SCRIBE_FORMS[c]) return c;
            if (ui.promptContext && SCRIBE_FORMS[ui.promptContext.form]) return ui.promptContext.form;
            // Default ON: independent of Setter, skipping the view
            // changes nothing; skin genre preselects the form.
            return (window.SX && window.SX.SX_SCRIBE && window.SX.SX_SCRIBE.genre === "story")
                ? "story" : "discussion";
        } catch (e) { return "discussion"; }
    }
    function setScribeForm(form) {
        if (!SCRIBE_FORMS[form]) form = currentScribeForm();
        try {
            if (window.SX && typeof window.SX.sxSetScribeForm === "function") window.SX.sxSetScribeForm(form);
            else if (window.SX) window.SX.__sxScribeFormChoice = form;
            if (window.SX && form !== "off") window.SX.__sxScribeLastForm = form;
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2877", e); }
        if (ui.promptContext) ui.promptContext.form = form;
        if (typeof document !== "undefined" && document.querySelectorAll) {
            Array.prototype.forEach.call(
                document.querySelectorAll('input[name="scribeForm"]'), function (r) {
                    r.checked = r.value === form;
                });
        }
        status("Scribe: " + SCRIBE_FORMS[form].label +
            (form === "off" ? " — guide only, no script." : ".") +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? " Sent live to the connected chat AI."
                : " It rides in the room prompt when you connect the chat AI."));
        forwardConfigToMcp();
        return form;
    }
    /* Setter switch state (Jason, 2026-12-21 control homes):
       on/off lives ONLY in Setter (its profile-strip pulldown),
       not Stager, not Session/room controls. Independent of Scribe,
       both on by default. Off drops the Setter guide/plan from
       the facilitator prompt; Scribe still writes from map and
       ratings. Both off still leaves a meaningful prompt: skin,
       profiles, ratings, room protocol, facilitator conduct. */
    function setterEnabled() {
        try {
            if (ui.promptContext && ui.promptContext.setter === "off") return false;
            return !(window.SX && window.SX.__sxSetterChoice === "off");
        } catch (e) { return true; }
    }
    function setSetterEnabled(on) {
        on = on !== false && on !== "off";
        try { if (window.SX) window.SX.__sxSetterChoice = on ? "on" : "off"; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2925", e); }
        if (!ui.promptContext) ui.promptContext = {};
        ui.promptContext.setter = on ? "on" : "off";
        status("Setter: " + (on ? "On — guide/plan rides." : "Off — no guide/plan; Scribe is independent.") +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? " Sent live to the connected chat AI."
                : " It rides in the room prompt when you connect the chat AI."));
        forwardConfigToMcp();
        return on ? "on" : "off";
    }
    /* Carry selector (Jason, 2026-12-19): staged in Stager
       beside the Setter switch — which Setter output is swept
       into the final facilitator prompt: the session plan, the
       session-zero checklist, or both (default). Labels come
       from the skin's own Setter panel titles (Quest: Session
       plan / Session zero; Sex: scene guide / negotiation).
       Session zero is not only a document: carried alone it is
       conducted as an AI discussion, and the document is what
       falls out of that discussion. */
    var CARRY_MODES = ["both", "plan", "zero"];
    function carryLabels() {
        var panel = (window.SX && window.SX.SX_SETTER && window.SX.SX_SETTER.panel) || {};
        var plan = String(panel.playGuideTitle || "Session plan").replace(/<[^>]*>/g, "").trim() || "Session plan";
        var zero = String(panel.negotiationTitle || "Session zero").replace(/<[^>]*>/g, "").trim() || "Session zero";
        return { plan: plan, zero: zero };
    }
    function currentCarry() {
        try {
            if (ui.promptContext && CARRY_MODES.indexOf(ui.promptContext.carry) >= 0) return ui.promptContext.carry;
            var c = window.SX && window.SX.__sxCarryChoice;
            if (CARRY_MODES.indexOf(c) >= 0) return c;
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2964", e); }
        return "both";
    }
    function carrySwitchHtml() {
        var carry = currentCarry(), labels = carryLabels();
        var opts = [
            ["both", labels.plan + " + " + labels.zero, "Carry both the " + labels.plan.toLowerCase() + " and the " + labels.zero.toLowerCase() + " checklist into the room prompt."],
            ["plan", labels.plan + " only", "Carry only the " + labels.plan.toLowerCase() + "; the " + labels.zero.toLowerCase() + " checklist stays out of the prompt."],
            ["zero", labels.zero + " only", "Carry only " + labels.zero.toLowerCase() + ", conducted as an AI discussion — the checklist is the agenda, the document falls out of it."]
        ];
        return sxSwitchHtml({
            headerHtml:
                '<p class="safety-hint"><strong tabindex="0" ' +
                'data-ui-tooltip="Which Setter output is swept ' +
                "into the final prompt. " + esc(labels.zero) +
                " alone is conducted as a discussion, not " +
                'just handed over as a document." ' +
                'aria-label="Carry into prompt: which Setter ' +
                "output is swept into the final prompt. " +
                esc(labels.zero) + " alone is conducted as " +
                "a discussion, not just handed over as a " +
                'document.">Carry into prompt</strong></p>',
            ariaLabel: "Carry into prompt",
            attr: "data-room-carry",
            options: opts.map(function (o) {
                return { key: o[0], label: o[1], hint: o[2],
                    active: o[0] === carry };
            })
        });
    }
    function setCarry(carry) {
        if (CARRY_MODES.indexOf(carry) < 0) carry = currentCarry();
        try { if (window.SX) window.SX.__sxCarryChoice = carry; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2986", e); }
        if (!ui.promptContext) ui.promptContext = {};
        ui.promptContext.carry = carry;
        if (typeof document !== "undefined" && document.querySelectorAll) {
            Array.prototype.forEach.call(
                document.querySelectorAll("[data-room-carry]"), function (b) {
                    var on = b.getAttribute("data-room-carry") === carry;
                    b.classList.toggle("primary", on);
                    b.setAttribute("aria-pressed", String(on));
                });
        }
        var labels = carryLabels();
        status("Carry into prompt: " + (carry === "both" ? labels.plan + " + " + labels.zero
            : carry === "plan" ? labels.plan + " only"
            : labels.zero + " only, as a discussion") + "." +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? " Sent live to the connected chat AI."
                : " It rides in the room prompt when you connect the chat AI."));
        forwardConfigToMcp();
        return carry;
    }
    function sessionZeroDiscussionText(zeroText) {
        var labels = carryLabels();
        return labels.zero.toUpperCase() + " — DISCUSSION: conduct " + labels.zero.toLowerCase() +
            " as a live discussion, not a document hand-over. The checklist is the agenda: walk the " +
            "agreements conversationally, topic by topic, surfacing where people agree and where they " +
            "part while it is still cheap, and let each person state their own terms in their own words. " +
            "Do not plan the session, scene, or campaign itself. End by writing the agreements plainly " +
            "enough to be quoted back — the document is what falls out of the discussion." +
            (zeroText ? "\n\n" + labels.zero.toUpperCase() + " CHECKLIST (binding layer):\n" + zeroText : "");
    }
    /* Coming up (Jason, 2026-12-21): phases with the ordered
       agenda topics nested under each, "~" estimates from the
       phase window or the session length. Row poke = local
       preview for host and audience alike (the legacy
       data-room-agenda-focus attr name stays for wiring/tests;
       its meaning is preview now, never a room move). The
       deliberate Focus button on the previewed row is the only
       broadcast. No Back/Next here — poking rows is enough, and
       Previous/Next live on the topic widget. opts: focusable,
       clock, open, currentTopicId, currentStepIndex, stepLabel,
       previewTopicId, canFocusRoom, elapsedSec, sessionLengthSec,
       pendingAdvance {topicId,label}, signalTally. */
    function agendaPreviewHtml(agenda, opts) {
        opts = opts || {};
        if (!agenda || !(agenda.topicIds || []).length) {
            return '<section data-room-agenda-preview><p class="safety-hint"><strong>Agenda — recommended topics</strong><br>' +
                (setterEnabled()
                    ? "No Setter/Scribe plan yet. Stage profiles in Stager; the plan loads automatically when the room starts — or open Setter to shape it."
                    : "Setter is off, so no recommended topics are carried. Turn Setter on in Setter to load a plan.") +
                "</p></section>";
        }
        var currentId = opts.currentTopicId || null;
        var previewId = opts.previewTopicId &&
            opts.previewTopicId !== currentId ? opts.previewTopicId : null;
        /* Agenda's own labels win over live-catalog lookup:
           a carried agenda must list its topics by name even
           when this device's catalog differs (2026-12-21). */
        var agendaLabels = {};
        (agenda.topics || []).forEach(function (t) {
            if (t && t.id && t.label) agendaLabels[t.id] = t.label;
        });
        function agendaTopicLabel(tid) {
            return agendaLabels[tid] || topicLabel(tid);
        }
        var plan = agendaTimingPlan(agenda, {
            currentTopicId: currentId,
            currentStepIndex: opts.currentStepIndex,
            elapsedSec: opts.elapsedSec,
            sessionLengthSec: opts.sessionLengthSec,
            reallocate: opts.elapsedSec != null
        });
        var ids = agenda.topicIds || [];
        var nextLabel = "";
        var at = currentId ? ids.indexOf(currentId) : -1;
        if (at >= 0 && at + 1 < ids.length) {
            nextLabel = agendaTopicLabel(ids[at + 1]);
        } else if (at < 0 && ids.length) {
            nextLabel = agendaTopicLabel(ids[0]);
        }
        var summaryHtml = "<strong>Agenda — recommended " +
            "topics</strong> · " + ids.length + " topics" +
            (opts.stepLabel ? " · " + esc(opts.stepLabel) : "") +
            (nextLabel ? " · next: " + esc(nextLabel) : "") +
            (plan.remainingLabel && opts.elapsedSec != null
                ? " · " + plan.remainingLabel + " left" : "");
        /* One agenda only: summary is the heading; no second
           source/Coming up header above the same phases. */
        var html = '<p class="safety-hint" data-room-coming-up>' +
            (plan.totalSec != null
                ? formatEstimate(plan.totalSec) + ' planned' : '') +
            (opts.focusable
                ? (plan.totalSec != null ? ' · ' : '') +
                  'tap a topic to preview it here; only Focus moves the room'
                : '') + '</p>';
        if (opts.pendingAdvance && opts.pendingAdvance.topicId) {
            var pend = opts.pendingAdvance;
            html += '<div data-room-agenda-advance-proposal ' +
                'style="border:1px solid #92400e;border-radius:8px;' +
                'padding:8px;margin:6px 0">' +
                '<p class="safety-hint">Facilitator proposes moving to ' +
                '<strong>' + esc(pend.label ||
                    agendaTopicLabel(pend.topicId)) + '</strong>' +
                (pend.reason ? ' — ' + esc(pend.reason) : '') +
                '. Nothing moves until the host authorizes it.</p>' +
                (opts.canFocusRoom
                    ? '<div class="safety-row">' +
                      '<button type="button" class="action-btn primary" ' +
                      'data-room-agenda-advance-allow>Authorize move</button>' +
                      '<button type="button" class="action-btn" ' +
                      'data-room-agenda-advance-dismiss>Not yet</button></div>'
                    : '') + '</div>';
        }
        if (opts.signalTally && opts.signalTally.total) {
            html += '<p class="safety-hint" data-room-agenda-signals>' +
                opts.signalTally.ready + ' ready to move · ' +
                opts.signalTally.stay + ' stay' +
                (opts.signalTally.returnLive
                    ? ' · ' + opts.signalTally.returnLive +
                      ' return to live' : '') +
                ' (aggregate, advisory)</p>';
        }
        html += '<ol data-room-agenda-steps style="margin:6px 0;padding-left:22px">';
        plan.phases.forEach(function (ph) {
            var on = ph.state === "current";
            var stepAttr = ph.loose ? ' data-room-agenda-loose'
                : ' data-room-agenda-step="' + ph.stepIndex + '"';
            html += '<li' + stepAttr +
                ' data-room-phase-state="' + ph.state + '"' +
                (on ? ' aria-current="step"' : '') +
                ' style="border-radius:4px;padding:3px 6px;' +
                (on ? 'outline:2px solid #38bdf8;' +
                    'background:rgba(56,189,248,.10)' : '') +
                (ph.state === "done" ? ';opacity:.65' : '') + '">' +
                (ph.windowStart != null
                    ? '[' + fmtClock(ph.windowStart) + '\u2013' +
                      fmtClock(ph.windowEnd) + '] ' : '') +
                '<strong>' + esc(ph.activity) + '</strong>' +
                (ph.estimateLabel
                    ? ' <span class="safety-hint" ' +
                      'data-room-phase-estimate>' + ph.estimateLabel +
                      '</span>' : '') +
                /* Topics list properly (Jason, 2026-12-21): one
                   row per topic numbered by its place in the
                   whole agenda (N of M topics), nested under its
                   phase, with its own ~estimate. */
                (ph.topics.length
                    ? '<ul data-room-agenda-topics style="list-style:none;' +
                      'margin:4px 0;padding:0;display:grid;gap:4px">' +
                      ph.topics.map(function (t) {
                        var cur = t.topicId === currentId;
                        var prev = t.topicId === previewId;
                        var text = t.position + ' of ' + t.total +
                            ' · ' + esc(agendaTopicLabel(t.topicId)) +
                            (cur ? ' (current)' : '') +
                            (prev ? ' (previewing)' : '') +
                            (t.estimateLabel
                                ? ' · ' + t.estimateLabel : '');
                        var complexityTip = t.poleCount != null
                            ? 'Estimate weighted by complexity: ' +
                              t.poleCount + ' poles' +
                              (t.reasonCount != null
                                  ? ', ' + t.reasonCount + ' reasons' : '')
                            : '';
                        var row = opts.focusable
                            ? '<button type="button" class="action-btn" ' +
                              'style="width:100%;text-align:left' +
                              (cur ? ';outline:2px solid #38bdf8' : '') +
                              (prev ? ';outline:2px dashed #a78bfa' : '') +
                              '" data-room-agenda-focus="' +
                              esc(t.topicId) + '"' +
                              ' data-room-agenda-preview-topic="' +
                              esc(t.topicId) + '"' +
                              ' data-room-topic-state="' + t.state + '"' +
                              (cur ? ' aria-current="true"' : '') +
                              ' title="Preview on this device only' +
                              (complexityTip ? '. ' + complexityTip : '') +
                              '">' +
                              text + '</button>'
                            : '<span data-room-topic-state="' +
                              t.state + '"' +
                              (complexityTip
                                  ? ' title="' + esc(complexityTip) + '"'
                                  : '') + '>' + text + '</span>';
                        if (prev && opts.canFocusRoom) {
                            row += '<button type="button" ' +
                                'class="action-btn primary" ' +
                                'data-room-agenda-focus-room="' +
                                esc(t.topicId) + '">Focus room here</button>';
                        }
                        return '<li>' + row + '</li>';
                      }).join('') + '</ul>'
                    : '') +
                (ph.note ? '<br><span class="safety-hint">' +
                    esc(ph.note) + '</span>' : '') + '</li>';
        });
        html += '</ol>' + (opts.clock
            ? '<p class="safety-hint" data-room-clock></p>' : '');
        return sxDisclosureHtml({
            attrs: 'class="sentinel-disclosure" ' +
                "data-room-agenda-preview",
            open: !!opts.open,
            summaryAttrs: "data-room-agenda-summary" +
                sxTooltipAttr("Recommended topics loaded as " +
                    "the agenda."),
            summaryHtml: summaryHtml,
            bodyHtml: html
        });
    }
    function facilitatorModeHtml(opts) {
        var mode = currentFacilitatorMode(ui && ui.promptContext);
        return '<div data-room-facilitator>' +
            sxSwitchHtml({
                headerHtml:
                    '<p class="safety-hint"><strong' +
                    sxTooltipAttr("Host setup: these choices " +
                        "shape the room prompt. Participants " +
                        "cannot change them; a co-host may set " +
                        "facilitator mode live, everything else " +
                        "is the host's.") +
                    ">Host setup</strong></p>" +
                    '<p class="safety-hint"><strong tabindex="0" ' +
                    'data-room-facilitator-hint data-ui-tooltip="' +
                    esc("How the chat AI conducts the room. " +
                        "Guide leads (Setter-active), Moderate " +
                        "holds the sit-down (Scribe), Participate " +
                        "joins as a voice. Changes apply live to " +
                        "a connected chat AI. " +
                        FACILITATOR_MODES[mode].hint) +
                    '" aria-label="Facilitator mode: ' +
                    esc("How the chat AI conducts the room. " +
                        "Guide leads (Setter-active), Moderate " +
                        "holds the sit-down (Scribe), Participate " +
                        "joins as a voice. Changes apply live to " +
                        "a connected chat AI. " +
                        FACILITATOR_MODES[mode].hint) +
                    '">Facilitator mode</strong></p>',
                ariaLabel: "Facilitator mode",
                attr: "data-room-facilitator-mode",
                options: Object.keys(FACILITATOR_MODES)
                    .map(function (key) {
                        return { key: key,
                            labelHtml: FACILITATOR_MODES[key].label,
                            active: key === mode };
                    })
            }) +
            carrySwitchHtml() +
            /* No agenda preview here (Jason, 2026-12-21): the
               unified session-flow surface is the play-by-play
               drawer; recommended topics live there, not as a
               parallel Stager stage. */
            "</div>";
    }
    function setFacilitatorMode(mode) {
        mode = normalizeFacilitatorMode(mode, currentFacilitatorMode(ui && ui.promptContext));
        ui.facilitatorMode = mode;
        try { sxLocalStore().set("sxFacilitatorMode", mode); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:3106", e); }
        if (ui.promptContext) ui.promptContext.facilitatorMode = mode;
        if (typeof document !== "undefined" && document.querySelectorAll) {
            Array.prototype.forEach.call(
                document.querySelectorAll("[data-room-facilitator-mode]"), function (b) {
                    var on = b.getAttribute("data-room-facilitator-mode") === mode;
                    b.classList.toggle("primary", on);
                    b.setAttribute("aria-pressed", String(on));
                });
            Array.prototype.forEach.call(
                document.querySelectorAll("[data-room-facilitator-hint]"), function (h) {
                    h.title = "How the chat AI conducts the room. Guide leads (Setter-active), Moderate holds the sit-down (Scribe), Participate joins as a voice. Changes apply live to a connected chat AI. " + FACILITATOR_MODES[mode].hint;
                });
        }
        status("Facilitator mode: " + FACILITATOR_MODES[mode].label +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? ". Sent live to the connected chat AI."
                : ". It rides in the room prompt when you connect the chat AI."));
        forwardConfigToMcp();
        return mode;
    }
        return {
            normalizeAgenda: normalizeAgenda,
            agendaQuestions: agendaQuestions,
            agendaStepForTopic: agendaStepForTopic,
            formatEstimate: formatEstimate,
            agendaOrderedTopicIds: agendaOrderedTopicIds,
            agendaTimingPlan: agendaTimingPlan,
            reallocateAgendaTimings: reallocateAgendaTimings,
            agendaSessionElapsedSec: agendaSessionElapsedSec,
            createAgendaClockState: createAgendaClockState,
            agendaClockElapsed: agendaClockElapsed,
            agendaActorKind: agendaActorKind,
            agendaClockTransition: agendaClockTransition,
            agendaClockVoiceAction: agendaClockVoiceAction,
            agendaClockStateForSession: agendaClockStateForSession,
            applyAgendaClockToSession: applyAgendaClockToSession,
            agendaClockVoice: agendaClockVoice,
            agendaClockControl: agendaClockControl,
            agendaAdvanceDecision: agendaAdvanceDecision,
            REVIEW_LONG_PRESS_MS: REVIEW_LONG_PRESS_MS,
            classifyPress: classifyPress,
            reviewNavGesture: reviewNavGesture,
            reviewNavGestureHints: reviewNavGestureHints,
            tallyAgendaSignals: tallyAgendaSignals,
            agendaActorForSession: agendaActorForSession,
            agendaPreviewState: agendaPreviewState,
            previewAgendaTopic: previewAgendaTopic,
            clearAgendaPreview: clearAgendaPreview,
            refreshAgendaTimingPlan: refreshAgendaTimingPlan,
            focusPreviewedTopic: focusPreviewedTopic,
            proposeAgendaAdvance: proposeAgendaAdvance,
            authorizeAgendaAdvance: authorizeAgendaAdvance,
            dismissAgendaAdvance: dismissAgendaAdvance,
            recordAgendaSignal: recordAgendaSignal,
            FOCUS_OPEN: FOCUS_OPEN,
            FOCUS_CLOSE: FOCUS_CLOSE, REASONS_OPEN: REASONS_OPEN,
            REASONS_CLOSE: REASONS_CLOSE, BREADCRUMB_OPEN: BREADCRUMB_OPEN,
            BREADCRUMB_CLOSE: BREADCRUMB_CLOSE,
            BREADCRUMB_CLASSES: BREADCRUMB_CLASSES,
            extractRoomFocus: extractRoomFocus,
            REASON_FLANKS: REASON_FLANKS,
            reasonHighlightKey: reasonHighlightKey,
            normalizeReasonRef: normalizeReasonRef,
            normalizeReasonHighlights: normalizeReasonHighlights,
            topicReasonGroups: topicReasonGroups,
            validateReasonHighlights: validateReasonHighlights,
            extractRoomReasons: extractRoomReasons,
            normalizeBreadcrumb: normalizeBreadcrumb,
            extractRoomBreadcrumb: extractRoomBreadcrumb,
            breadcrumbNoteText: breadcrumbNoteText,
            recordBreadcrumbAsHost: recordBreadcrumbAsHost,
            normalizeRoomNote: normalizeRoomNote,
            recordNoteAsHost: recordNoteAsHost,
            META_CATEGORIES: META_CATEGORIES,
            normalizeMetaFeedback: normalizeMetaFeedback,
            recordMetaFeedbackAsHost: recordMetaFeedbackAsHost,
            normalizeGhostProposal: normalizeGhostProposal,
            validateGhostProposal: validateGhostProposal,
            ownGhostProposal: ownGhostProposal,
            ghostWidgetOverlay: ghostWidgetOverlay,
            applyGhostProposalAsParticipant: applyGhostProposalAsParticipant,
            dispatchGhostAsHost: dispatchGhostAsHost,
            forwardGhostStateToMcp: forwardGhostStateToMcp,
            flushGhostStatesToMcp: flushGhostStatesToMcp,
            sendGhostState: sendGhostState,
            toggleGhostReason: toggleGhostReason,
            confirmGhost: confirmGhost, dismissGhost: dismissGhost,
            ghostPanelHtml: ghostPanelHtml,
            updateGhostPanel: updateGhostPanel,
            registerProposedTopic: registerProposedTopic,
            proposedTopicRecord: proposedTopicRecord,
            reviewDeck: reviewDeck, displayedTopicId: displayedTopicId,
            setLocalReview: setLocalReview,
            stepLocalReview: stepLocalReview, noteLiveFocus: noteLiveFocus,
            reviewNavHtml: reviewNavHtml,
            proposedTopicPanelHtml: proposedTopicPanelHtml,
            promoteCurrentProposedTopic: promoteCurrentProposedTopic,
            vetoCurrentProposedTopic: vetoCurrentProposedTopic,
            ghostProtocol: ghostProtocol,
            developmentExportText: developmentExportText,
            reasonHighlightProtocol: reasonHighlightProtocol,
            taxoPolemicsProtocol: taxoPolemicsProtocol,
            mandatoryTopicSyncProtocol: mandatoryTopicSyncProtocol,
            FACILITATOR_MODES: FACILITATOR_MODES,
            normalizeFacilitatorMode: normalizeFacilitatorMode,
            storedFacilitatorMode: storedFacilitatorMode,
            defaultFacilitatorMode: defaultFacilitatorMode,
            currentFacilitatorMode: currentFacilitatorMode,
            PRESENTATION_LEVELS: PRESENTATION_LEVELS,
            currentPresentationLevel: currentPresentationLevel,
            presentationLevelText: presentationLevelText,
            setPresentationLevel: setPresentationLevel,
            facilitatorModeText: facilitatorModeText,
            SCRIBE_FORMS: SCRIBE_FORMS,
            currentScribeForm: currentScribeForm,
            setScribeForm: setScribeForm, setterEnabled: setterEnabled,
            setSetterEnabled: setSetterEnabled, CARRY_MODES: CARRY_MODES,
            carryLabels: carryLabels, currentCarry: currentCarry,
            carrySwitchHtml: carrySwitchHtml, setCarry: setCarry,
            sessionZeroDiscussionText: sessionZeroDiscussionText,
            agendaPreviewHtml: agendaPreviewHtml,
            facilitatorModeHtml: facilitatorModeHtml,
            setFacilitatorMode: setFacilitatorMode
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
