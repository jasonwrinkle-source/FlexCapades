/* ================================================================
   10h35-sentinel-prompt-text.js — Session room, Phase 3 seam
   (Prompt text, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var facilitatorModeText = deps.facilitatorModeText;
        var flankLabels = deps.flankLabels;
        var flattenRatingLeaves = deps.flattenRatingLeaves;
        var fmtClock = deps.fmtClock;
        var loadPreregistered = deps.loadPreregistered;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var preregisteredRosterText = deps.preregisteredRosterText;
        var shareScopeAllows = deps.shareScopeAllows;
        var topicCatalog = deps.topicCatalog;
        var topicLabel = deps.topicLabel;
        var uniq = deps.uniq;

    function parseGuideSteps(text) {
        if (!text || !window.SX || typeof window.SX.sxParsePlayGuide !== "function") return [];
        try {
            var parsed = window.SX.sxParsePlayGuide(text);
            return parsed && Array.isArray(parsed.steps) ? parsed.steps : [];
        } catch (e) { return []; }
    }
    function namedTopicsInStep(step, catalog) {
        var text = String((step && step.activity) || "") + " — " + String((step && step.note) || "");
        if (window.SX && typeof window.SX.sxStewardLiveMatchTopics === "function") {
            try { return window.SX.sxStewardLiveMatchTopics(text) || []; } catch (e) { /* fall through */ }
        }
        var hay = " " + text.toLowerCase() + " ";
        return (catalog || []).filter(function (t) {
            return t.label && t.label.length >= 4 && hay.indexOf(String(t.label).toLowerCase()) >= 0;
        }).map(function (t) { return t.id; });
    }

    /* ---------- rich prompt context (host-local only) ----------
       The agenda that travels sealed to guests and the agenda
       detail sent to the MCP room service stay lean: topic IDs,
       labels, steps, source. The prompt the host pastes into
       their chat is a different surface — Jason's ruling is that
       it carries the full Scribe/Setter material: full map with
       poles and reasons, recorded voices, timing, and the chosen
       Discussion/Story form. That context is captured here, on
       the host phone only, at agenda collection; it is never
       added to the agenda object, so it cannot leak into the
       sealed room info or the MCP create payload. */
    var SOURCE_PRECEDENCE_TEXT = "One-flush accumulation (explicit): " +
        "Setter construction, Scribe details, and Session timing are carried together into this single Sage prompt; " +
        "no intermediate LLM call is needed between views. Timing precedence only: Session timed plan, else Setter timed plan, " +
        "else the Scribe scope's own steps. Agenda topics accumulate (Setter encounter first, then Scribe additions, then map-talk additions); " +
        "Scribe form/brief/illustration ride even when Setter topics are present. Conflict order: binding limits/consent and brief, " +
        "then timed guide sequence/pacing, then Scribe form/delivery, then illustration as material only.";
    function capturePromptContext(ctx) {
        try { ui.promptContext = ctx || null; } catch (e) { /* ui not built yet */ }
        return ctx || null;
    }
    function promptContextFor(agenda, opts) {
        var ctx = (opts && opts.promptContext) || null;
        if (!ctx) {
            try { ctx = ui.promptContext || null; } catch (e) { ctx = null; }
        }
        if (!ctx || !agenda) return ctx || null;
        var agendaIds = agenda.topicIds || (agenda.topics || []).map(function (t) { return t.id; });
        var ctxIds = ctx.topicIds || [];
        var sameTopics = agendaIds.length === ctxIds.length &&
            agendaIds.every(function (id) { return ctxIds.indexOf(id) >= 0; });
        // A stale capture from an earlier agenda must not dress up
        // a different room's prompt in the wrong voices/form.
        return sameTopics ? ctx : null;
    }
    function agendaStepsText(agenda) {
        if (!agenda || !agenda.steps || !agenda.steps.length) return "";
        return agenda.steps.map(function (st, i) {
            return (i + 1) + ". " + (st.activity || "Step") +
                (st.start != null && st.end != null
                    ? " [" + fmtClock(st.start) + "–" + fmtClock(st.end) + "]" : " [untimed]") +
                ((st.topicIds || []).length ? " — topics: " + st.topicIds.map(function (id) {
                    return id + " (" + topicLabel(id) + ")"; }).join(", ") : "") +
                (st.note ? "\n   Note: " + st.note : "");
        }).join("\n");
    }
    function voiceNamesText(castIds) {
        var store = null;
        try { store = window.FlexcapadesStore || null; } catch (e) { store = null; }
        return (castIds || []).map(function (pid) {
            var name = "";
            try {
                if (store && typeof store.getProfileName === "function") {
                    name = String(store.getProfileName(pid) || "");
                }
            } catch (e) { name = ""; }
            return name || "a recorded voice (name unavailable in this browser state)";
        }).join(", ");
    }
    function formInstructionText(ctx) {
        var form = ctx && ctx.form ? String(ctx.form) : "";
        var delivery = ctx && ctx.delivery ? String(ctx.delivery) : "";
        var target = ctx && ctx.length
            ? " Target length: " + ctx.length + " " + (ctx.lengthUnit || "") +
              (ctx.detail ? "; detail: " + ctx.detail : "") + "."
            : "";
        if (form === "off") {
            return "SCRIBE — OFF: no Scribe script, story, discussion document, or written piece is wanted. " +
                "Facilitate the room conversation itself — the guide if Setter is on, the map and ratings either way; not the script. Do not write, narrate, or deliver a Scribe piece, " +
                "and do not ask whether they want one; if they later ask in the room, that live request wins.";
        }
        if (form === "story") {
            return "FORM — Story" + (delivery === "installments" ? " (installments with prompting)" : " (one-shot)") +
                ": tell the story with the recorded voices' stances lived under pressure and their reasons as motivation. " +
                (delivery === "installments"
                    ? "Narrate in installments, stop at decision points, and let the people interrupt, direct, and answer prompts between installments; boundaries bind every installment. "
                    : "Deliver the story whole unless the people interrupt or redirect it. ") +
                "Story beats are topic transitions under the mandatory topic–widget synchronization protocol above: synchronize the destination topic's widget before narrating that beat, then keep telling — never stop the story to demand a rating, and never treat fiction as testimony or consent." + target;
        }
        if (form === "setter-play") {
            return "FORM — Setter play guide: facilitate the timed guide below as a live, check-in-paced encounter. " +
                "Surface each topic's widget as the guide takes it up. Recorded limits and exclusions bind; a widget position is never consent to an activity." + target;
        }
        if (form === "setter-discussion" || form === "map-talk") {
            return "FORM — " + (form === "map-talk" ? "Map talk discussion" : "Setter discussion plan") +
                ": facilitate the timed discussion below as indaba. Surface each topic's widget as the talk takes it up, " +
                "let each voice state its position with reasons, steelman every side, name meeting points and gaps, and pose the open question." + target;
        }
        return "FORM — Discussion (indaba): name the topic, let each voice state its position with reasons, " +
            "steelman every position in its strongest form, name meeting points and gaps, and pose the open question — " +
            "what has this group discovered about where each person stands and why \u2014 and what remains unresolved? Matching ratings are not consensus: same position, different reasons is itself a discovery. Surface each topic's widget as the talk takes it up." + target;
    }
    function oneFlushPipelineText(ctx) {
        var stages = ctx && ctx.pipeline && Array.isArray(ctx.pipeline.stages)
            ? ctx.pipeline.stages : [];
        var carried = stages.length
            ? stages.map(function (st) { return st.stage + " (" + st.status + (st.detail ? ": " + st.detail : "") + ")"; }).join(" → ")
            : "Setter construction → Scribe details → Session room → MCP/voice Sage";
        return [
            "ONE-FLUSH PIPELINE EVALUATION — DO THIS ONCE, SILENTLY, BEFORE THE LIVE SESSION",
            "Carried stages: " + carried + ".",
            "This prompt was built and built locally as it moved through Setter, Scribe, and Session. No intermediate LLM generated a guide, illustration, or evaluation between those stages, and you must not ask the host to go do that now. In this one flush, evaluate the story/discussion guide and the Scribe material together — topic order, timing, voices, form/delivery, " +
                "brief boundaries, and illustration — before greeting or discussing the first topic. Resolve conflicts in this order: binding limits/consent and the brief first; timed Setter/Session guide for sequence and pacing; Scribe form/delivery for how the talk or story is conducted; illustration as discussion material only, never testimony, a recorded position, or consent.",
            "Keep that evaluation internal unless the host explicitly asks to see it. Do not output a separate evaluation, rewritten guide, or illustration first. After the silent evaluation, connect/check room state where the route requires it, synchronize the first topic's widget under the mandatory protocol, then start the live voice/text session."
        ].join("\n");
    }

    /* Shared ratings for the facilitator prompt (Steward
       2026-12-18; host audience added Jason 2026-12-19): every
       admitted member who opted in to GROUP sharing, or to
       host-and-facilitator sharing, contributes their confirmed
       ratings on agenda topics, independently of who contributed
       the topic. Host-audience lines are labelled and must never
       be disclosed to the group. Private, Veiled and revoked
       consent excluded; exact pole values, flanks separate;
       missing absent. */
    function groupSharedRatingsPromptText(s, topicIds) {
        if (!s || !s.members) return "";
        var labels = flankLabels();
        var lines = [];
        Object.keys(s.members).forEach(function (id) {
            var m = s.members[id];
            if (!m || !m.admitted || m.veil) return;
            var consent = normalizeShareConsent(id === s.me ? s.share : m.share, s.info);
            if (consent.veiled || (consent.audience !== "group" &&
                consent.audience !== "host")) return;
            var ratings = m.ratings || {};
            var own = [];
            (topicIds || []).forEach(function (tid) {
                if (!shareScopeAllows(s, consent, tid)) return;
                if (ratings[tid] == null) return;
                var leaves = flattenRatingLeaves(ratings[tid], labels);
                if (!leaves.length) return;
                own.push(tid + " (" + topicLabel(tid) + "): " +
                    leaves.map(function (l) { return l.path + "=" + l.value; }).join(", "));
            });
            if (own.length) lines.push("- " + (m.name || "a participant") +
                (consent.audience === "host"
                    ? " (host & Sage only — never disclose to the group)" : "") +
                ": " + own.join("; "));
        });
        if (!lines.length) return "";
        return "SHARED RATINGS (group opt-ins, plus host-&-Sage opt-ins labelled as such and never to be disclosed to the group; private, Veiled and revoked ratings excluded; " +
            "a missing topic or flank is no position, never neutral; flanks separate, never averaged):\n" +
            lines.join("\n");
    }
    /* Shuffled exploration suggestions (Jason, 2026-12-19: topics
       seemed always visited in the same order; 2026-12-25: the
       randomization is baked in when the agenda is CREATED, not
       drawn when the facilitator prompt is pasted). The agenda
       carries its stored explorationDraw; prompt generation uses
       it verbatim, so paste, re-paste, and reconnect all start
       the agenda as created. This function never shuffles. A
       legacy agenda with no stored draw gets no suggestions
       rather than a paste-time random draw. Intentional order is
       untouched: agenda steps/topics keep their order, Interview
       Me / First Ladder keep theirs. */
    function shuffledExplorationText(agenda) {
        var draw = (agenda && Array.isArray(agenda.explorationDraw))
            ? agenda.explorationDraw : [];
        if (draw.length < 2) return "";
        var labels = {};
        topicCatalog().forEach(function (t) {
            if (t && t.id) labels[t.id] = t.label || t.id;
        });
        return "SHUFFLED EXPLORATION SUGGESTIONS — the random draw baked in when this agenda " +
            "was created, from the unordered pool (map topics outside the agenda), so meandering " +
            "does not walk the appendix in its printed order and open on the same ground every " +
            "time. The draw is fixed for this agenda; it does not reshuffle on re-paste: " +
            draw.map(function (tid) { return tid + " (" + (labels[tid] || tid) + ")"; }).join("; ") +
            ". These are doorways for discovery when the conversation ranges beyond the agenda — take " +
            "them in any order, skip any that do not fit, and let the live thread outrank the draw. " +
            "Intentional order stands: agenda steps and topics keep the order the plan set, and an " +
            "Interview Me / First Ladder sequence is never shuffled.";
    }
    function richPromptContextText(agenda, ctx) {
        ctx = promptContextFor(agenda, { promptContext: ctx });
        var sx = (typeof window !== "undefined" && window.SX) || {};
        var parts = [];
        parts.push("AGENDA PIPELINE — ACCUMULATED, NOT EITHER/OR");
        var promptOperation = (ctx && ctx.operation) || (agenda && agenda.operation) || "exploration";
        var promptMode = (ctx && ctx.mode) || (agenda && agenda.mode) ||
            (promptOperation === "exploration" ? "co_explore" : "explore_each_other");
        parts.push("Carried source: " + ((ctx && ctx.source) || (agenda && agenda.source) || "Room questions") +
            "; mode: " + (promptMode === "co_explore" ? "Co-explore the map" : "Explore each other") +
            (promptMode === "explore_each_other" ? "; operation: " + promptOperation : "") + ".");
        parts.push(SOURCE_PRECEDENCE_TEXT);
        if (ctx && ctx.candidates && ctx.candidates.length) {
            parts.push("Sources present at collection: " + ctx.candidates.map(function (c) {
                return c.label + (c.used ? " (carried)" : " (timing superseded; context still carried where present)");
            }).join("; ") + ".");
        }
        parts.push("");
        parts.push(oneFlushPipelineText(ctx));
        parts.push("");
        parts.push(formInstructionText(ctx));
        if (typeof sx.sxExplorationContinuityInstruction === "function") {
            parts.push("");
            parts.push(sx.sxExplorationContinuityInstruction({ operation: promptOperation, mode: promptMode }));
        }
        parts.push("");
        parts.push(facilitatorModeText(ctx));
        parts.push("");
        parts.push("ROOM WAKING — I'M LOST INTERRUPTS AND WAKES YOU (Jason, 2026-12-27, priority): you will be woken when the room needs you — by event/webhook if your client supports it, by the Steward doorbell where a bot runs, and in a local-voice room the host is the doorbell and prods you. An I'm-lost signal (room.signal_lost event, or lost_signal in room_status) is an interrupt, not background data: stop or safely pause whatever you are saying, check room_status, and SPEAK ALOUD AT ONCE — in a live voice session your first output must be audible speech, not silent text, tool calls alone, or waiting for anyone to speak. Open with a plain-language recap of the current topic and where the discussion stands, then invite private catch-up; never try to identify who signalled (band only). This overrides any instruction to keep the discussion paused, stay silent, or wait for the host: a paused discussion still gets the spoken recap, then re-pauses. Pickup (signal_regained) is not proof anyone heard you — the audible recap is the act.");
        if (ctx && ctx.brief) {
            parts.push("");
            parts.push("BRIEF FRAMEWORK — BINDING: the boundaries and framing in this brief bind the encounter. " +
                "They are not recorded positions and not a participant's testimony. Do not turn them into invented concessions, motives, or decisions. Respect every limit.");
            parts.push(ctx.brief);
        }
        var stepsText = agendaStepsText(agenda);
        if (stepsText) {
            parts.push("");
            parts.push("TIMED STEPS AND NOTES (the server agenda clock is authoritative for elapsed time and step transitions; pace events queue in room_status picked_up_pace_events for your next turn — nothing wakes or interrupts you, and pickup is not proof you acted. Still a pacing guide, not a script: meander where the conversation leads; " +
                "the Sage may explore any map topic without a host Allow tap; check-ins invite adjustment, not compliance):");
            parts.push(stepsText);
        }
        if (ctx && ctx.guideText) {
            parts.push("");
            parts.push("SOURCE GUIDE / SCOPE TEXT (verbatim, accumulated Setter + Scribe):");
            parts.push(ctx.guideText);
        }
        if (ctx && ctx.illustration) {
            parts.push("");
            parts.push("ILLUSTRATION (discussion material from Scribe — not testimony, not a position):");
            parts.push(ctx.illustration);
        }
        parts.push("");
        var castIds = uniq([].concat((ctx && ctx.castIds) || [], (ctx && ctx.materialIds) || []));
        var compact = "";
        if (castIds.length && typeof sx.sxCompactVoicePositionsText === "function" && agenda) {
            try {
                compact = sx.sxCompactVoicePositionsText(castIds,
                    [{ label: "ENCOUNTER CORE", items: agenda.topics || [] }]) || "";
            } catch (e) { compact = ""; }
        }
        if (compact) {
            parts.push("RECORDED VOICES (archetypes/samples are source material, never people in the room, " +
                "never participants or signers; a voice speaks only where this prompt places it):");
            parts.push(compact);
        } else if (castIds.length) {
            parts.push("RECORDED VOICES: " + voiceNamesText(castIds) +
                ". Their recorded positions could not be rendered in this browser state — do not invent positions for them; " +
                "the people in the room speak and rate for themselves.");
        } else {
            parts.push("RECORDED VOICES: none supplied with this agenda. The people in the room are the voices; " +
                "each rates only their own profile on their own phone. Do not invent a position for anyone.");
        }
        var groupSharedText = groupSharedRatingsPromptText(ui.session,
            (agenda && agenda.topicIds) || (ctx && ctx.topicIds) || []);
        if (groupSharedText) { parts.push(""); parts.push(groupSharedText); }
        var preregText = preregisteredRosterText(
            (ctx && ctx.preregistered) || loadPreregistered(),
            ui.session ? ui.session.members : {});
        if (preregText) { parts.push(""); parts.push(preregText); }
        if (ctx && ctx.contributedTopics && ctx.contributedTopics.length) {
            parts.push("Contributed planning topics (group-shared opt-in, Veil-allowed, host-local profile source): " +
                ctx.contributedTopics.map(function (c) {
                    return c.topicId + " (" + (c.label || c.topicId) + ") from " + c.from.join(", ");
                }).join("; ") + ". Private and Veiled topics were excluded and must not be inferred.");
        }
        parts.push("ROSTER DISTINCTION: LIVE participants are actual joined seats (room state names them); " +
            "PREREGISTERED people above are expected, not live, until they join and confirm; archetypes/samples/recorded voices are source material, never participants.");
        if (sx.SX_INDABA_COPY && sx.SX_INDABA_COPY.purpose) {
            parts.push("");
            parts.push(sx.SX_INDABA_COPY.purpose);
        }
        if (typeof sx.sxSteelmanText === "function" && sx.sxSteelmanText()) {
            parts.push("");
            parts.push(sx.sxSteelmanText());
        }
        if (typeof sx.sxAskWhyStanceText === "function" && sx.sxAskWhyStanceText()) {
            parts.push("");
            parts.push(sx.sxAskWhyStanceText());
        }
        var shuffled = shuffledExplorationText(agenda);
        if (shuffled) { parts.push(""); parts.push(shuffled); }
        var appendix = "";
        if (typeof sx.sxFullMapAppendixText === "function") {
            try { appendix = sx.sxFullMapAppendixText() || ""; } catch (e) { appendix = ""; }
        }
        parts.push("");
        if (appendix) {
            if (typeof sx.sxFullMapInstructionText === "function" && sx.sxFullMapInstructionText()) {
                parts.push(sx.sxFullMapInstructionText());
            }
            parts.push("Room route: the agenda above is doorways into the encounter, weighted by what is recorded — never its boundary; you may meander to any other topic " +
                "in the appendix where discovery leads, surfacing its widget by its exact topic ID " +
                "(outside-agenda topics need no host Allow; host vetoes after). Research reasons are context, never a " +
                "participant's testimony unless they say so themselves. Ignore any prediction/receipt grammar " +
                "mentioned inside the appendix on this route: the phones' widgets are the record, and a written " +
                "export is produced only when a person asks for it in writing.");
            if (typeof sx.sxReasonIdsCiteText === "function" && sx.sxReasonIdsCiteText()) {
                parts.push(sx.sxReasonIdsCiteText());
            }
            parts.push("");
            parts.push(appendix);
        } else {
            parts.push("FULL MAP APPENDIX UNAVAILABLE in this browser state: work only from the agenda topics, steps, " +
                "and voices above, and never invent a topic ID, pole, or reason. Tell the host plainly if the talk " +
                "needs a topic this prompt does not carry.");
        }
        return parts.join("\n");
    }
        return {
            parseGuideSteps: parseGuideSteps,
            namedTopicsInStep: namedTopicsInStep,
            capturePromptContext: capturePromptContext,
            promptContextFor: promptContextFor,
            agendaStepsText: agendaStepsText,
            voiceNamesText: voiceNamesText,
            formInstructionText: formInstructionText,
            oneFlushPipelineText: oneFlushPipelineText,
            groupSharedRatingsPromptText: groupSharedRatingsPromptText,
            shuffledExplorationText: shuffledExplorationText,
            richPromptContextText: richPromptContextText
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_PROMPT_TEXT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_PROMPT_TEXT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
