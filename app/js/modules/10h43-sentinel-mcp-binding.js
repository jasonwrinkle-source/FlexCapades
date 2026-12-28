/* ================================================================
   10h43-sentinel-mcp-binding.js — Session room, Phase 3 seam
   (Chat-AI MCP sync binding, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var relay = deps.relay;
        var roomCode = deps.roomCode;
        var MCP_POLL_MS = deps.MCP_POLL_MS;
        var MCP_ROOM_URL = deps.MCP_ROOM_URL;
        var advance = deps.advance;
        var agendaQuestions = deps.agendaQuestions;
        var aiFocusTopic = deps.aiFocusTopic;
        var applyDecisionUpdateAsHost = deps.applyDecisionUpdateAsHost;
        var applyFlowUpdateAsHost = deps.applyFlowUpdateAsHost;
        var applyReasonHighlightsAsHost = deps.applyReasonHighlightsAsHost;
        var applyRoomConfig = deps.applyRoomConfig;
        var breakoutActive = deps.breakoutActive;
        var clearMcpBinding = deps.clearMcpBinding;
        var collectAgenda = deps.collectAgenda;
        var configNeedsAllow = deps.configNeedsAllow;
        var configSummaryText = deps.configSummaryText;
        var consoleIdentity = deps.consoleIdentity;
        var copyTextWithFallback = deps.copyTextWithFallback;
        var cueFacilitatorBind = deps.cueFacilitatorBind;
        var currentRoomConfig = deps.currentRoomConfig;
        var roomOccupancy = deps.roomOccupancy;
        var dispatchGhostAsHost = deps.dispatchGhostAsHost;
        var dispatchPrivateAnswerAsHost = deps.dispatchPrivateAnswerAsHost;
        var dispatchTabletopAsHost = deps.dispatchTabletopAsHost;
        var echoWorkerFacilitatorLines = deps.echoWorkerFacilitatorLines;
        var flushCommentsToMcp = deps.flushCommentsToMcp;
        var flushGhostStatesToMcp = deps.flushGhostStatesToMcp;
        var fmtClock = deps.fmtClock;
        var focusTopic = deps.focusTopic;
        var forwardAgendaToMcp = deps.forwardAgendaToMcp;
        var forwardConfigToMcp = deps.forwardConfigToMcp;
        var forwardFloorToMcp = deps.forwardFloorToMcp;
        var forwardRatingStateToMcp = deps.forwardRatingStateToMcp;
        var ghostProtocol = deps.ghostProtocol;
        var facilitatorPreparationText = deps.facilitatorPreparationText;
        var facilitatorLiveRulesText = deps.facilitatorLiveRulesText;
        var facilitatorReferenceText = deps.facilitatorReferenceText;
        var hasAgeGatePass = deps.hasAgeGatePass;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isConsoleOnly = deps.isConsoleOnly;
        var ixReset = deps.ixReset;
        var liveConfigProtocolText = deps.liveConfigProtocolText;
        var mandatoryTopicSyncProtocol = deps.mandatoryTopicSyncProtocol;
        var normalizeReasonHighlights = deps.normalizeReasonHighlights;
        var normalizeRoomConfig = deps.normalizeRoomConfig;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var nudgeTally = deps.nudgeTally;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownProfileId = deps.ownProfileId;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var persistMcpBinding = deps.persistMcpBinding;
        var promptContextFor = deps.promptContextFor;
        var queueFacilitatorSpeech = deps.queueFacilitatorSpeech;
        var queuePendingReasonHighlights = deps.queuePendingReasonHighlights;
        var ratingSurface = deps.ratingSurface;
        var reasonHighlightProtocol = deps.reasonHighlightProtocol;
        var recordBreadcrumbAsHost = deps.recordBreadcrumbAsHost;
        var recordMetaFeedbackAsHost = deps.recordMetaFeedbackAsHost;
        var recordNoteAsHost = deps.recordNoteAsHost;
        var recordStructuredAsHost = deps.recordStructuredAsHost;
        var registerProposedTopic = deps.registerProposedTopic;
        var relayVoiceConsent = deps.relayVoiceConsent;
        var renderLive = deps.renderLive;
        var richPromptContextText = deps.richPromptContextText;
        var roomShareCeiling = deps.roomShareCeiling;
        var roomStateForLlm = deps.roomStateForLlm;
        var sexRoomGateBlocked = deps.sexRoomGateBlocked;
        var shareScopeAllows = deps.shareScopeAllows;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var sxTimers = deps.sxTimers;
        var syncRoomStore = deps.syncRoomStore;
        var taxoPolemicsProtocol = deps.taxoPolemicsProtocol;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var validateVisual = deps.validateVisual;
        var wanderingAllowed = deps.wanderingAllowed;

    /* ---------- chat-AI MCP sync (host only) ----------
       The host phone binds the room to a Claude/ChatGPT chat that
       has the Capades MCP connector. Guests never see this panel
       and do no setup beyond the QR snap. The binding secret stays
       on the host phone; only the binding code rides in the copied
       prompt. Topic events the chat sends back are applied through
       focusTopic with source "mcp-chat" and move every seat at
       once (facilitator controls the agenda, 2026-12-25; no
       host-approval step), and every ack carries aggregate
       state only. Facilitator bind cues the agenda/scene clock. */
    function mcpRoomUrl() {
        try {
            var override = window.localStorage && sxLocalStore().get("sxMcpRoomUrl");
            if (override) return override;
        } catch (e) { /* storage may be unavailable */ }
        return MCP_ROOM_URL;
    }
    function mcpPost(body) {
        if (typeof ui.mcpTransport === "function") return ui.mcpTransport(body);
        return fetch(mcpRoomUrl(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        }).then(function (r) {
            return r.json().catch(function () { return { ok: false, error: "MCP room reply was not readable." }; })
                .then(function (j) { j._status = r.status; return j; });
        });
    }
    function roomSkin(s) {
        return (s && s.agenda && s.agenda.skin) || (s && s.info && s.info.skin) ||
            (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || null;
    }
    function mcpAgendaPayload(s) {
        var agenda = s && s.agenda ? s.agenda : null;
        if (agenda) {
            return {
                topicIds: agenda.topicIds.slice(),
                topics: agenda.topics.map(function (t) { return { id: t.id, label: t.label, skin: t.skin || agenda.skin || null }; }),
                steps: agenda.steps.map(function (st) {
                    return { start: st.start, end: st.end, activity: st.activity,
                        note: st.note, topicIds: (st.topicIds || []).slice() };
                }),
                source: agenda.source
            };
        }
        var questions = s ? s.questions : [];
        return {
            topicIds: questions.map(function (q) { return q.id; }),
            topics: questions.map(function (q) { return { id: q.id, label: q.label, skin: q.skin || null }; }),
            steps: questions.map(function (q) {
                return { start: null, end: null, activity: q.label, note: "", topicIds: [q.id] };
            }),
            source: "Room questions"
        };
    }
    function mcpCreatePayload(s, hostProfileUuid) {
        var skin = roomSkin(s);
        var detail = mcpAgendaPayload(s);
        var subgroup = s && s.role !== "host" && isBreakoutFacilitator(s)
            ? ownBreakoutGroup(s) : null;
        var payload = {
            action: "create",
            room_code: s ? s.code : null,
            skin: skin,
            // The room service takes the agenda as {skin, topic_id}
            // entries; agenda_detail carries the full steps/labels
            // shape alongside for any consumer that reads it.
            agenda: detail.topics.map(function (tp) { return { skin: tp.skin || skin, topic_id: tp.id }; }),
            agenda_detail: detail,
            // Sex rooms: host phone attests it passed the 18+ age
            // gate; the server refuses Sex room creation without it.
            age_gate_attested_18_plus: skin === "sexcapades" ? hasAgeGatePass() : false,
            host_profile_uuid: hostProfileUuid || null,
            config: subgroup ? null : currentRoomConfig()
        };
        if (subgroup) {
            // Metadata only: no member names, ratings, or profiles
            // ride to the server. The facilitator phone scopes
            // every event to this subgroup.
            payload.breakout = {
                parent_room_code: s.code, group_id: subgroup.id,
                label: subgroup.label,
                member_count: subgroup.memberIds.length
            };
        }
        return payload;
    }
    function mcpErrorText(res, fallback) {
        if (res && res.error_description) return String(res.error_description);
        if (res && res.error) return String(res.error);
        return fallback;
    }

    /* Relevant prior notes/breadcrumbs for agenda topics only
       (2026-12-16): host profile notes, private included because
       this prompt is host-local and never rides the sealed agenda
       or MCP payload. Provenance labelled; capped. */
    function relevantNotesText(agenda) {
        if (isConsoleOnly(ui.session)) return "";
        try {
            var pid = ownProfileId();
            var topics = agenda && agenda.topics ? agenda.topics : [];
            if (!pid || !topics.length || !window.SX || !window.SX.State ||
                typeof window.SX.State.getNotes !== "function") return "";
            var notes = window.SX.State.getNotes(pid) || {};
            var lines = [];
            topics.forEach(function (t) {
                var strings = [];
                var v = notes[t.id];
                if (Array.isArray(v)) strings = v.filter(function (x) { return typeof x === "string"; });
                else if (typeof v === "string" && v) strings = [v];
                strings.slice(0, 4).forEach(function (text) {
                    var kind = text.indexOf("[breadcrumb:") === 0
                        ? "participant-confirmed breadcrumb" : "participant note";
                    lines.push("- " + t.id + " (" + kind + "): " + text.slice(0, 255));
                });
            });
            if (!lines.length) return "";
            return "RELEVANT PRIOR NOTES/BREADCRUMBS (host profile, agenda topics only; participant-confirmed material, not canonical map content and not research context):\n" +
                lines.slice(0, 24).join("\n");
        } catch (e) { return ""; }
    }
    function mcpPromptText(bindingCode, skin, agenda, opts) {
        opts = opts || {};
        var topics = agenda && agenda.topics && agenda.topics.length
            ? agenda.topics.map(function (t) { return "- " + t.id + " — " + t.label; }).join("\n")
            : "(Use only exact topic IDs the connector returns; never invent one.)";
        // Two binding spellings: the room service hands the chat a
        // room_code + bind_secret and bind_room returns the opaque
        // room_binding token to pass onward; a binding_code service
        // takes the code directly and reuses it as room_binding.
        var bindLine, bindingArg;
        if (opts.serverContract && opts.roomCode) {
            bindLine = "1. First, call bind_room(room_code=\"" + opts.roomCode +
                "\", bind_secret=\"" + bindingCode + "\", facilitator_name=\"<your own name, e.g. ChatGPT, Grok or Gemini>\"). It returns an opaque room_binding token — keep it and pass it as room_binding in every later call below. Do this before facilitating, and do not read the bind secret aloud. ONE Sage binds this room at a time: your bind replaces any previous Sage (the host switching AIs), who is disconnected; the host phone shows your facilitator_name as who is bound. If a later call returns DISCONNECTED, you were replaced or the host pressed Disconnect AI — stop facilitating at once and do not rebind unless the host copies you a fresh prompt.";
            bindingArg = "<room_binding token from bind_room>";
        } else {
            bindLine = "1. First, call bind_room with binding_code \"" + bindingCode + "\". Do this before facilitating, and do not read the code aloud.";
            bindingArg = bindingCode;
        }
        var subgroup = opts.breakout || null;
        return [
            subgroup
                ? "You are the Sage for ONE breakout subgroup (" + subgroup.label + ", about ten people) of a larger live Capades room. Your show_topic, highlights, suggested ratings and proposed topics move only your subgroup's phones; other subgroups have their own Sages and are not yours to address. " +
                    "Each person rates only their own profile. Ratings pool across subgroups only from group-shared opt-ins; private, host-only and Veiled ratings are never reported to you and must never be inferred. When the " +
                    "host reconvenes the whole room, this subgroup conversation ends and the whole-room Sage discusses what the subgroups found across groups. Proposed topics and breadcrumb reasons from this subgroup filter toward canonical only if the phone holding one explicitly ticks it at reconvene and the host ticks it again for the candidate packet — never offer, promise, or announce canonical adoption on anyone's behalf."
                : "You are the Sage for a live Capades room: people together on their own phones, each phone showing the current topic's rating widget, each person rating only their own profile. Guests joined by QR code and need no setup — never ask them for a code, key, or account. You are the only AI active in the main room: participant AIs read maps outside the room and join actively only as breakout subgroup Sages; never invite a participant or co-host AI into the main room. Narrative record: at topic transitions and close, ask once, plainly, who moved and what reason mattered — voluntary, in their own words via the because box (I moved / I learned / I am unconvinced). Each participant's record shows their own moves in full and everyone else only in aggregate; Veiled moves are private, never aggregated, named, or asked about.",
            /* Prompt precedence (2026-12-27): this line is the
               claim at copy time only. The host may start or
               stop rating on the host device mid-room; the live
               room_status host line (host_profile_uuid +
               participants.host.console_only + addressable)
               overrides this line whenever they differ. */
            opts.consoleOnly
                ? "HOST CONSOLE ONLY (at prompt copy time): the host device " +
                    "running this room claims no rating profile. Never ask that " +
                    "device to rate, confirm a suggested rating, tag reasons, or " +
                    "export a receipt, and never record a rating for the host " +
                    "console. Participants rate on their own phones; the host " +
                    "person may also be a participant from another phone if that " +
                    "seat is live. PRECEDENCE: if room_status later reports the " +
                    "host device rates / is addressable, that live line overrides " +
                    "this one — the host started rating mid-room, so address " +
                    "that seat like any participant."
                : "HOST RATES (at prompt copy time): the host device rates as " +
                    "an addressable participant seat, like any phone. " +
                    "PRECEDENCE: if room_status later reports the host device " +
                    "console only, that live line overrides this one — never ask " +
                    "that device to rate, confirm a suggested rating, tag " +
                    "reasons, or export a receipt from then on.",
            skin === "sexcapades"
                ? "ADULT-ONLY ROOM (18+): this Sex room exists only because the host passed the age gate and every participant phone went through it before joining. If anyone present says they are under 18 or has not passed the gate, stop the Sex discussion at once and tell the host. Client profiles relay to the host by default within the allowed extent; never pressure anyone to share wider, and consent to discuss a topic is never consent to do anything else."
                : "",
            "",
            facilitatorPreparationText("mcp", topics),
            "Connect this chat to the room through the Capades MCP connector (part of preparation, before speaking):",
            bindLine,
            "",
            facilitatorLiveRulesText("mcp"),
            "",
            facilitatorReferenceText("mcp"),
            "",
            opts.voiceScope === "discord"
                ? "DISCORD VOICE (room config voice_scope=discord): your chat prose does NOT reach the Discord channel by itself. Every reply meant for the room must ALSO be sent with speak_to_room(text=<exact words aloud, plain speech>, client_id=<stable id>, room_binding=\"" + bindingArg + "\") — it routes through the host local Discord bot, which speaks it in the channel. Verify speech_sync=queued_for_discord_bot in room_status; a refusal naming no live discord assignment means the local bot has not claimed this room — tell the host and facilitate in text meanwhile, never claim the room heard you. Check room_status voice_scope before any voice action: the host may switch it live in the same room (you may also get a room.voice_scope_changed event), and room_status is the authority — local forbids speak_to_room, discord and livekit enable it. After each reply call room_wait and keep calling it to hear participant words."
                : opts.voiceScope === "local"
                ? "LOCAL-ONLY VOICE (room config voice_scope=local): no Discord or LiveKit worker hears or speaks for this room. Do NOT call speak_to_room and do not attempt any Steward/LiveKit voice path. Facilitate in text here; the host reads/relays locally, participants use local dictation/text and their phones for widgets. Check room_status voice_scope before any voice action: the host may switch it live in the same room (you may also get a room.voice_scope_changed event), and room_status is the authority — if it now reads discord or livekit, that voice path is enabled; while it reads local, speak_to_room is refused server-side."
                : "FACILITATOR VOICE BRIDGE — your chat prose does NOT reach the room by itself. Every reply meant for the room must ALSO be sent with " +
                "speak_to_room(text=<the exact words to say aloud, plain speech, no markdown, no IDs, no machine blocks>, client_id=<stable id>, room_binding=\"" + bindingArg + "\") so the host device synthesizes it into the LiveKit voice room as the Sage. Keep each call to a few sentences (split long replies into sequential calls). ECHO BRIDGE — room words do not push into this chat by themselves. " +
                "After bind_room and after every reply/speak_to_room, call room_wait(room_binding) and keep calling it: it blocks until participant transcripts/comments or Sage/Steward spoken lines arrive and returns them in its text, so they " +
                "echo here without anyone typing. On timeout with nothing new, call room_wait again. Before each reply, address picked_up_comments (hold-to-talk transcripts) by sender name. Verify speech_sync in room_status; posted_pending_host_ack means not yet accepted by the host device, and even confirmed means queued on the host device — never claim the room heard you unless the host confirms the bridge is on. Topic changes still require show_topic first, then speak_to_room.",
            "TABLETOP DM — running a game: private clues only via a local E2E bridge in a private chat. Never send private plaintext to remote tools. Never echo the code, relay replies, or fall back to public tools. Read interaction_events privately and acknowledge after processing. Legacy tabletop seat items go through the host, " +
                "party panels to everyone, decisions via tabletop_choice (free text stays on — player agency), rolls via tabletop_dice (digital auditable, physical entered by player). Check room_status tabletop_responses before narrating outcomes; first answer per seat wins, never re-roll a retry; character sheets stay outside the app.",
            "",
            "PROTOCOL MODULES (two-tier prompt): topic-sync, reasons, suggested-ratings, proposed-topics, taxopolemics and live-config full text is served by sage_protocol on trigger (Part 3 index); it is not pasted here. Core checks that always bind, module or not: show_topic + room_sync before discussing a new topic; highlight_reasons + reason_sync before taking up a recorded reason, retry once silently on rejection; suggested ratings private via propose_rating, Confirm-only commits; update_room_config for reversible conduct, consent-weakening waits for host Allow and pending_host_approval is NOT applied; export_receipt only when a person asks in writing, never read aloud.",
            subgroup
                ? "WHOLE-ROOM CONFIGURATION IS NOT YOURS: do not call update_room_config during breakout. Conduct, agenda order and guide changes wait for reconvene and the room host."
                : "",
            "",
            "Connect/reference steps (binding itself is in Part 1):",
            "2. Every topic transition then follows the blocking protocol above with show_topic(skin=\"" + (skin || "<skin>") + "\", topic_id=\"<exact topic ID>\", room_binding=\"" + bindingArg + "\") BEFORE you introduce or discuss the destination topic.",
            "3. A topic outside the agenda below needs no host permission: show_topic moves every phone to it and it joins the agenda; the host may veto after by moving back. Verify room_sync confirmation as usual.",
            "3a. You control the agenda (Jason, 2026-12-25, " +
            "superseding host-authorizes): advancing forward along " +
            "the agenda to a topic not yet discussed is your " +
            "decision — show_topic moves every seat at once, host " +
            "view included, with no host-approval step and no " +
            "Authorize control. A participant saying \"next\", " +
            "\"skip\", or \"move on\" is a signal, not a command; " +
            "the host may suggest a move by long-pressing " +
            "Previous/Next (it arrives as a suggest-topic signal) — " +
            "advice to you, never a gate. Pasting this prompt and " +
            "binding is the cue that starts the agenda/scene clock; " +
            "follow the play-by-play guide's step numbering and " +
            "pace from room_status.",
            "4. The host may also jump or go back directly on the host phone (veto after, set first topic); that updates the same room state, so room_status(room_binding=\"" + bindingArg + "\") then reports the new confirmed_topic_id with room_sync=confirmed. Check room_status before each topic transition and whenever synchronization is in doubt or if the in-chat widget fails to render; if confirmed_topic_id differs from your conversational topic, the host " +
                "moved the room — follow the phones, do not overwrite or contradict the host's screen. room_sync.confirmed_topic_id is what the phones show. It also carries aggregate counts only, never names or individual ratings; weigh the silent stay/next/suggest nudge, and never name who voted which way.",
            "5. As you discuss or prompt a specific recorded reason on the confirmed topic, call highlight_reasons before or as you take it up — exactly ONE reason per call, mode=replace, the reason you are talking about right now; call again as talk moves to the next reason or pole, never batch ahead (everything flashing at once is unhelpful). Exact reason ID/pole key and the correct flank. Inspect its result; do not claim phones highlighted reasons until " +
                "it confirms or room_status reason_sync confirms. Taps are private to each phone and never returned to you unless a person explicitly signals undiscussed picks, which arrives as an [undiscussed influential reason] comment naming only those reasons.",
            "6. Call export_receipt(room_binding=\"" + bindingArg + "\") only when a person asks for a receipt in writing in this chat. Never call it unasked, and never speak a receipt or any machine block aloud — receipts are silent written records.",
            "",
            "You direct the conversation and may meander as it leads, but every topic change is synchronized first under the protocol above. Do not cut the conversation short or wrap up until the people draw it to a close. A missing rating means \"no position\", never neutral. Never invent a topic ID, a rating, a position, or consent for anyone. Never emit widget HTML or JavaScript; the connector serves the real widget.",
            "",
            richPromptContextText(agenda, opts.promptContext),
            subgroup ? "" : relevantNotesText(agenda),
            "",
            "Start now: do Part 1 preparation silently, connect to the room, check room_status for the confirmed topic, greet the group briefly, then show_topic the first topic (or re-surface the confirmed current one) and inspect the result BEFORE discussing it. After that, run from Part 2 and fetch a Part 3 module only on its trigger."
        ].join("\n");
    }
    // Aggregate-only room state for MCP acks: counts, current
    // topic/step, nudge tally. Names and individual ratings never
    // ride here, whatever the room distribution — roomStateForLlm's
    // named lines are for the host-invited paste/BYOK path only.
    function roomStateAggregateText() {
        var s = ui.session;
        if (!s) return "Device room: closed.";
        var focus = s.focus;
        var step = focus && s.agenda ? s.agenda.steps[focus.stepIndex] : null;
        var scope = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var members = Object.keys(s.members).filter(function (id) {
                return ratingSurface(s,id)===id && (!scope || scope.memberIds.indexOf(id) >= 0);
            }).map(function (id) { return s.members[id]; })
            .filter(function (m) { return m.admitted && !m.consoleOnly; });
        var tally = nudgeTally(s);
        var lines = [];
        lines.push("Device room (aggregate only): client profiles relay to host by default (agenda scope), sharing ceiling=" +
            roomShareCeiling(s.info) +
            "; agenda=" + (s.agenda ? s.agenda.source : "manual questions") +
            (s.agenda && s.agenda.operation ? "; operation=" + s.agenda.operation : "") +
            "; admitted=" + members.length);
        if (step) {
            lines.push("Current step: " + (focus.stepIndex + 1) + " of " + s.agenda.steps.length +
                " — " + step.activity);
        }
        if (s.serverClock) {
            lines.push("Agenda clock: server-authoritative, "
                + (s.serverClock.running ? "running" : "paused")
                + ", elapsed " + fmtClock(s.serverClock.elapsed)
                + ", step " + (s.serverClock.step || "none")
                + " of " + s.serverClock.of
                + ". Pace events queue for your next turn; timed steps are a pacing guide, not a script — linger where discovery is happening, compress elsewhere; Stay/Next tallies advise, completion never measures success.");
        } else if (s.clockSource === "local") {
            lines.push("Agenda clock: host-device fallback timer (server clock unavailable).");
        }
        lines.push(focus
            ? "Current shared widget topic: " + focus.topicId + " — " + topicLabel(focus.topicId) +
                " (focus sequence " + focus.seq + ", source " + (focus.source || "host") + ")"
            : "Current shared widget topic: none yet");
        if (focus) {
            var answered = members.filter(function (m) {
                var consent = normalizeShareConsent(m.share, s.info);
                return !m.veil && m.done[focus.topicId] &&
                    (scope ? consent.audience === "group"
                        : (consent.audience === "host" || consent.audience === "group")) &&
                    shareScopeAllows(s, consent, focus.topicId);
            }).length;
            lines.push("Shared answered current topic: " + answered + " of " + members.length +
                " admitted (private/Veiled completion withheld; individual ratings withheld).");
        }
        var nudgeParts = ["stay " + tally.stay, "next " + tally.next];
        Object.keys(tally.topics).sort(function (a, b) { return tally.topics[b] - tally.topics[a]; })
            .forEach(function (tid) {
                nudgeParts.push("suggest " + tid + " — " + topicLabel(tid) + " ×" + tally.topics[tid]);
            });
        var highlighted = focus && s.reasonHighlights[focus.topicId];
        lines.push("Highlighted discussed reasons: " +
            (highlighted && highlighted.reasons.length
                ? highlighted.reasons.map(function (r) {
                    return r.reasonId + "@" + r.flank + ":" + r.state;
                }).join(", ")
                : "none") +
            " (highlight state only; influential-reason tags are private and never reported).");
        lines.push("Ghost suggestions routed: " +
            Object.keys(s._ghostDispatched || {}).length +
            " (counts only; provisional values are private to each participant, " +
            "never aggregated or reported).");
        lines.push("Silent nudge on current topic: " + nudgeParts.join(", ") +
            " (" + tally.voters + " of " + tally.admitted + " admitted voted; counts only, no names).");
        return lines.join("\n");
    }
    function mcpStatusText() {
        var m = ui.mcp;
        if (!m) return "Not connected.";
        if (m.error && !m.bindingId) return m.error;
        var focus = ui.session && ui.session.focus;
        var focusText = focus
            ? "Current focus: " + topicLabel(focus.topicId) + " (" + focus.topicId + ")."
            : "Current focus: none yet.";
        /* Item 28: host sees WHO is bound; one facilitator at a
           time, a fresh copy/bind switches and disconnects the old. */
        var fac = m.facilitator;
        var head = m.aiDisconnected
            ? "AI disconnected. The room stays open under the same room code — copy the Sage prompt to connect another AI."
            : fac && fac.name
            ? "Sage: " + fac.name + " connected and syncing — its show_topic calls move every phone. One Sage at a time: copy the prompt to another AI to switch (" + fac.name + " disconnects); the room code does not change."
            : m.bound
            ? "Chat AI connected and syncing — its show_topic calls move every phone."
            : "Waiting for the chat AI to connect. Paste the copied prompt into the chat.";
        if (m.stopped) head = "Chat AI sync stopped" + (m.stopReason ? ": " + m.stopReason : ".");
        var bits = [head, focusText];
        if (m.serverContract && m.mcpRoomCode) {
            /* Two codes, one room (Jason, 2026-12-22): people
               join with the short room code; the chat AI binds
               with this longer code from the copied prompt.
               Label both so they never read as two rooms. */
            var joinCode = ui.session && ui.session.code;
            /* Join code/QR have one home in the live strip;
               do not repeat the room code here (Jason,
               2026-12-22 duplicate codes). The chat AI code
               is a distinct code — label it plainly. */
            bits.push("Chat AI code " + m.mcpRoomCode +
                " is only for the Sage prompt (secret rides in it); people join with the room QR/code above.");
        } else if (m.bindingCode) bits.push("Connection code: " + m.bindingCode + ".");
        if (m.error) bits.push(m.error);
        return bits.join(" ");
    }
    function mcpStatusTip() {
        var m = ui.mcp, bits = [];
        if (!m) return "Copy the prompt and paste it into a chat whose host account has the Capades connector (added once) — copying connects this room to the chat AI automatically. Guests need only the QR.";
        if (m.expiresAt) bits.push("Connection expires: " + m.expiresAt + ".");
        if (m.lastEventAt) bits.push("Last topic event: " + m.lastEventAt + ".");
        bits.push("Copying a prompt connects the chat AI automatically; paste it into a chat whose host account has the Capades connector (added once).");
        return bits.join(" ");
    }
    function updateMcpPanel() {
        if (typeof syncRoomStore === "function") syncRoomStore("mcp-panel");
        // In-place only: a 2s poll must never remount the canonical
        // widget under someone's finger. Setup buttons live in
        // Stager (Jason, 2026-12-22); Session keeps the live
        // status line — update both homes.
        var roots = [];
        if (ui.root) roots.push(ui.root);
        if (typeof document !== "undefined" &&
                document.querySelector) {
            var slot = document.querySelector(
                "[data-group-connect-ai]");
            if (slot) roots.push(slot);
        }
        roots.forEach(function (root) {
            var statusEl = root.querySelector(
                "[data-room-mcp-status]");
            if (statusEl) {
                statusEl.textContent = mcpStatusText();
                statusEl.setAttribute("data-ui-tooltip",
                    mcpStatusTip());
            }
            var copyBtn = root.querySelector(
                "[data-room-mcp-copy]");
            // copy auto-creates the binding
            if (copyBtn) copyBtn.disabled = false;
            var stopBtn = root.querySelector(
                "[data-room-mcp-stop]");
            if (stopBtn) {
                stopBtn.hidden = !(ui.mcp &&
                    ui.mcp.bindingId && !ui.mcp.stopped &&
                    !ui.mcp.aiDisconnected);
                stopBtn.disabled = !!(ui.mcp &&
                    ui.mcp.disconnectInFlight);
            }
            /* Disconnect result beside its button (2026-12-27):
               status() writes Session, button lives in Stager,
               so failure was invisible where it was pressed. */
            var discEl = root.querySelector(
                "[data-room-mcp-disconnect-status]");
            if (discEl) discEl.textContent = (ui.mcp &&
                ui.mcp.disconnectStatus) || "";
        });
    }
    // Write a host-phone focus into the canonical MCP room state
    // (host_focus): already approved, so room_status immediately
    // reports room_sync=confirmed on the topic the phones show.
    // A failed write queues the latest focus for retry on the next
    // poll tick; a superseded queued focus is dropped, never
    // replayed over a newer topic.
    function syncHostFocusToMcp(focus, opts) {
        opts = opts || {};
        var s = ui.session;
        var m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped || !focus) {
            return Promise.resolve(null);
        }
        var source = opts.seed ? "host-seed"
            : (focus.source === "mcp-chat" ? "host-allow"
                : (["host", "timer", "steward", "external"].indexOf(focus.source) >= 0
                    ? focus.source : "host"));
        return mcpPost({
            action: "host_focus", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret, skin: roomSkin(s),
            topic_id: focus.topicId, source: source,
            client_focus_seq: focus.seq
        }).then(function (res) {
            if (ui.mcp !== m) return res;
            if (res && !res.error && (res.ok || res.focus_event || res.room_sync)) {
                if (m.pendingHostFocus && m.pendingHostFocus.seq === focus.seq) {
                    m.pendingHostFocus = null;
                }
                m.hostFocusError = "";
                return res;
            }
            throw res || { error: "no readable reply" };
        }).catch(function (e) {
            if (ui.mcp === m && ui.session === s && !m.stopped) {
                // Only the current focus is worth retrying.
                if (s.focus && s.focus.seq === focus.seq) m.pendingHostFocus = focus;
                m.hostFocusError = "Phones moved, but the chat room state did not update yet — retrying.";
                m.error = m.hostFocusError;
                updateMcpPanel();
            }
            return null;
        });
    }
    function retryPendingHostFocus() {
        var s = ui.session;
        var m = ui.mcp;
        if (!s || !m || !m.pendingHostFocus || m.stopped) return Promise.resolve(null);
        var focus = m.pendingHostFocus;
        if (!s.focus || s.focus.seq !== focus.seq || s.focus.topicId !== focus.topicId) {
            m.pendingHostFocus = null; // superseded on the phones
            return Promise.resolve(null);
        }
        return syncHostFocusToMcp(focus);
    }
    /* Host-console rating sync (2026-12-27): the binding was
       created with the host claim at copy time; picking a Host
       profile in Stager (or going console only) afterwards
       must reach the server, or Sage keeps the stale claim —
       never addressing a now-rating host, or asking a now-
       console device to rate. Desired claim derives from the
       live session every time; pollMcpOnce reconciles on each
       cycle, copy/reuse syncs before the prompt is built, so
       no disconnect/fresh prompt is ever needed for this. A
       rating host with no profile UUID (loaded profile without
       one) cannot be claimed server-side: leave the server
       claim untouched and say so once, never fake console. */
    function desiredHostProfileUuid(s) {
        if (!s || s.role !== "host") return undefined;
        if (isConsoleOnly(s)) return null;
        if (s.ratingParticipation !== true) return undefined;
        var uuid = s.profileUuid || null;
        if (!uuid) {
            try {
                var ident = ownProfileIdentity();
                uuid = (ident && ident.recording && ident.uuid) || null;
            } catch (e) { uuid = null; }
        }
        return uuid || undefined;
    }
    function syncHostProfileToMcp() {
        var s = ui.session;
        var m = ui.mcp;
        if (!s || s.role !== "host" || !m || !m.bindingId ||
                m.stopped || m.breakout) {
            return Promise.resolve(null);
        }
        var desired = desiredHostProfileUuid(s);
        if (desired === undefined) {
            if (s.ratingParticipation === true &&
                    !m._hostProfileNoUuidWarned) {
                m._hostProfileNoUuidWarned = true;
                m.hostProfileError = "This device rates, but its " +
                    "profile has no profile ID Sage can claim — " +
                    "suggested ratings/receipts for this seat " +
                    "stay off until a profile with an ID rates here.";
                updateMcpPanel();
            }
            return Promise.resolve(null);
        }
        m._hostProfileNoUuidWarned = false;
        if ((m.hostProfileUuid || null) === desired &&
                !m.pendingHostProfile) {
            return Promise.resolve({ ok: true, deduped: true,
                host_profile_uuid: desired });
        }
        if (m._hostProfileSyncInFlight) return m._hostProfileSyncInFlight;
        m.pendingHostProfile = true;
        m._hostProfileSyncInFlight = mcpPost({
            action: "host_profile", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            host_profile_uuid: desired
        }).then(function (res) {
            m._hostProfileSyncInFlight = null;
            if (ui.mcp !== m) return res;
            if (res && !res.error &&
                    (res.host_profile_uuid || null) === desired) {
                m.hostProfileUuid = desired;
                m.pendingHostProfile = false;
                m.hostProfileError = "";
                persistMcpBinding();
                /* Participants snapshot carries the addressable
                   host + console_only flag Sage reads. */
                forwardFloorToMcp(true);
                forwardRatingStateToMcp(true);
                updateMcpPanel();
                return res;
            }
            throw res || { error: "no readable reply" };
        }).catch(function () {
            m._hostProfileSyncInFlight = null;
            if (ui.mcp === m && ui.session === s && !m.stopped) {
                /* Stay pending: the next poll cycle retries.
                   Never tell the host to disconnect for this. */
                m.hostProfileError = "Host rating change has " +
                    "not reached Sage yet — retrying automatically.";
                m.error = m.hostProfileError;
                updateMcpPanel();
            }
            return null;
        });
        return m._hostProfileSyncInFlight;
    }
    /* Agenda 0 heal (FK96W7): a binding created while the
       catalog/plan was not ready carried an empty agenda
       server-side, and reuse/copy never re-collected, so the
       facilitator bound agenda 0 while another room bound 23.
       Every reuse and prompt copy re-collects an empty agenda
       and forwards it before the prompt is built. */
    function ensureAgendaForMcp(s) {
        if (!s || s.role !== "host") return null;
        if (s.agenda && s.agenda.topicIds.length) return s.agenda;
        var boundAgenda = collectAgenda();
        if (boundAgenda) {
            s.agenda = boundAgenda;
            s.questions = agendaQuestions(boundAgenda);
            s.lobby = false;
            if (s.info) {
                s.info.agenda = boundAgenda;
                s.info.questions = s.questions;
                s.info.lobby = false;
            }
            forwardAgendaToMcp();
        }
        return boundAgenda;
    }
    function createMcpBinding(opts) {
        opts = opts || {};
        /* Idempotent: a live binding is reused, and concurrent
           copies share one in-flight creation — never duplicates. */
        if (ui.mcp && ui.mcp.bindingCode && !ui.mcp.stopped) {
            ensureAgendaForMcp(ui.session);
            syncHostProfileToMcp();
            return Promise.resolve(ui.mcp);
        }
        if (ui._mcpCreatePromise) return ui._mcpCreatePromise;
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            status("Only the host phone — or a subgroup Sage during breakout — can connect a chat AI.", true);
            return Promise.resolve(null);
        }
        stopMcpPolling();
        var identity = isConsoleOnly(s) ? consoleIdentity(s) : ownProfileIdentity();
        if (!isConsoleOnly(s) && (!identity.recording || !identity.uuid)) {
            ui.mcp = { error: "Not recording — load your own profile first, or use Console only to connect the chat AI without a rating profile." };
            updateMcpPanel();
            status(ui.mcp.error, true);
            return Promise.resolve(null);
        }
        if (sexRoomGateBlocked(roomSkin(s))) {
            ui.mcp = { error: "This is an 18+ Sex room: pass the age gate on sex.capades.io first, then connect the chat AI." };
            updateMcpPanel();
            status(ui.mcp.error, true);
            return Promise.resolve(null);
        }
        ensureAgendaForMcp(s);
        var payload = mcpCreatePayload(s, identity.uuid || null);
        status("Connecting chat AI…");
        ui._mcpCreatePromise = mcpPost(payload).then(function (res) {
            if (ui.session !== s) return null;
            var bindingId = res && (res.binding_id || res.room_id);
            var bindingCode = res && (res.binding_code || res.bind_secret);
            if (!res || res.error || !bindingId || !res.host_secret || !bindingCode) {
                ui.mcp = { error: mcpErrorText(res,
                    "The MCP room service did not return a connection.") };
                updateMcpPanel();
                status(ui.mcp.error, true);
                return null;
            }
            ui.mcp = {
                bindingId: bindingId, hostSecret: res.host_secret,
                bindingCode: bindingCode, expiresAt: res.expires_at || null,
                mcpRoomCode: res.room_code || s.code,
                serverContract: !!res.bind_secret,
                afterSeq: 0, timer: null, polling: false, inFlight: false,
                bound: false, stopped: false, stopReason: "", error: "",
                facilitator: null, aiDisconnected: false,
                lastEventAt: null, skin: payload.skin,
                breakout: payload.breakout || null,
                hostProfileUuid: payload.host_profile_uuid || null
            };
            persistMcpBinding();
            relayVoiceConsent(s);
            renderLive(true);
            if (!opts.quiet) status(payload.breakout
                ? "Subgroup chat AI connection ready. Paste the copied prompt into your chat — it moves only your subgroup's phones."
                : "Chat AI connection ready. Paste the copied prompt into your chat — it connects itself and must move every phone before discussing a different topic.");
            flushCommentsToMcp();
            flushGhostStatesToMcp();
            forwardConfigToMcp();
            forwardFloorToMcp(true);
            forwardRatingStateToMcp(true);
            var seed = s.focus ? syncHostFocusToMcp(s.focus, { seed: true })
                : Promise.resolve(null);
            return seed.then(function () {
                if (ui.session === s && ui.mcp && !ui.mcp.stopped) startMcpPolling();
                return ui.mcp;
            });
        }).catch(function () {
            if (ui.session !== s) return null;
            ui.mcp = { error: "Could not reach the MCP room service." };
            updateMcpPanel();
            status(ui.mcp.error, true);
            return null;
        }).then(function (created) {
            ui._mcpCreatePromise = null;
            return created;
        });
        return ui._mcpCreatePromise;
    }
    /* Per-button copy feedback (Jason, 2026-12-20): Copy prompt
       and Interview Me sit side by side; pressing one must flip
       ONLY that button to Copied ✓ — the other keeps its label.
       The pressed button is threaded through copyMcpPrompt; the
       original label and the reset timer live on that button
       alone, never on a shared pair/flag. No pressed button
       (programmatic copy) flips nothing. */
    function setCopyBtnLabel(btn, label) {
        if (!btn) return;
        if (!btn._origLabel) btn._origLabel = btn.textContent;
        btn.textContent = label || btn._origLabel;
    }
    function finishCopyBtn(btn, ok) {
        if (!btn) return;
        setCopyBtnLabel(btn, ok ? "Copied ✓" : "Copy failed — see below");
        if (btn._copyLabelTimer != null) {
            var tm = sxTimers();
            if (typeof tm.clear === "function") tm.clear(btn._copyLabelTimer);
            else clearTimeout(btn._copyLabelTimer);
        }
        btn._copyLabelTimer = sxTimers().setTimeout(function () {
            btn._copyLabelTimer = null;
            setCopyBtnLabel(btn, null);
        }, 2600);
    }
    function openingForRoom(s, subgroup, solo) {
        if (subgroup || !s || breakoutActive(s)) return "";
        try {
            var conv = typeof window !== "undefined" && window.SX && window.SX.sxConvergence;
            var recap = conv && conv.carryoverRecapText && conv.carryoverRecapText(s);
            return recap || sageOpening(s, solo);
        } catch (e) { return ""; } // Keep the standard prompt on missing or malformed state.
    }
    // Read only the room's consent-filtered profile surface, at copy time.
    // No cross-session index, roster names, notes or private brief text.
    function hiddenRating(r) {
        if (!r || typeof r !== "object") return false;
        return !!(r.private || r.veiled || r.veil || r.visibility === "private" ||
            r.visibility === "veiled" || Object.keys(r).some(function (k) { return hiddenRating(r[k]); }));
    }
    function sageOpening(s, solo) {
        if (!s || s.role !== "host" || !s.agenda || !s.members) return "";
        var topics = s.agenda.topicIds || [], series = new Map(), best = null;
        var labels = deps.flankLabels();
        Object.keys(s.members).forEach(function (id) {
            var m = s.members[id], self = id === s.me;
            if (!m || !m.admitted || m.consoleOnly || m.veil || m.activeSurface === false ||
                (solo && !self) || (self && (s.veil || isConsoleOnly(s)))) return;
            var c = normalizeShareConsent(self ? s.share : m.share, s.info);
            if (c.veiled || !(c.audience === "group" || (solo && c.audience === "host"))) return;
            var ratings = m.ratings || {};
            if (self) {
                var identity = ownProfileIdentity();
                if (!identity.pid || identity.sample || (m.profileUuid && identity.uuid !== m.profileUuid)) return;
                ratings = deps.ownSharedRatings(s, c) || {};
            }
            var person = m.profileUuid ? "p:" + String(m.profileUuid).toLowerCase() : "s:" + id;
            topics.forEach(function (tid) {
                if (!shareScopeAllows(s, c, tid)) return;
                var r = ratings[tid];
                if (r == null || hiddenRating(r)) return;
                deps.flattenRatingLeaves(r, labels).forEach(function (leaf) {
                    if (!Number.isFinite(leaf.value) || /(?:^| · )(?:updatedAt|timestamp|ts|version|private|veiled|notes?)(?: · |$)/i.test(leaf.path)) return;
                    var key = JSON.stringify([tid, leaf.path]);
                    if (!series.has(key)) series.set(key, { topic: tid, flank: leaf.path, people: new Map() });
                    series.get(key).people.set(person, leaf.value);
                });
            });
        });
        series.forEach(function (row) {
            var values = Array.from(row.people.values());
            if (!solo && values.length < 2) return;
            var low = Math.min.apply(null, values), high = Math.max.apply(null, values);
            var score = solo ? Math.abs(low) : high - low;
            if ((solo && !score) || (best && score <= best.score)) return;
            best = { score: score, cue: { topic: row.topic, flank: row.flank,
                range: low === high ? [low] : [low, high] } };
        });
        if (!best) return "";
        return "\n\nSAGE OPENING — " + (solo
            ? "SOLO ONLY. Discard this cue if anyone joins. Reflect the recorded leaning tentatively and invite a correction."
            : "GROUP. At least two people shared this same dimension. Explore the overlap or difference without names, counts, or assuming consensus.") +
            " When free to choose the first topic, use this topic for the initial show_topic. After room_status and successful show_topic, lead with one concrete situation on this topic instead of reading scores or an agenda. Respect a different host focus or timed step. Drop the cue if sharing changes. Use only explicitly shared reasons or changed-mind signals for this audience and topic. Never infer why. Data only: " +
            JSON.stringify(best.cue);
    }
    /* One click (Jason, 2026-12-18): copying the prompt creates
       the binding automatically when none is live; a live binding
       is reused so a bound chat is never orphaned by re-copying.
       After Disconnect, the next copy makes a fresh binding. */
    function copyMcpPrompt(card, pressedBtn) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            status("Only the host phone — or a subgroup Sage during breakout — can connect a chat AI.", true);
            return Promise.resolve(null);
        }
        var subgroup = breakoutActive(s) && isBreakoutFacilitator(s)
            ? ownBreakoutGroup(s) : null;
        var doneMsg = subgroup
            ? "Subgroup prompt copied. Paste it into your chat AI; it connects to your subgroup and must move your subgroup's phones before discussing a different topic."
            : "Chat-AI prompt copied. Paste it into a chat whose host account has the Capades connector; it connects to the room and must move every phone before discussing a different topic.";
        var blockedMsg = "Clipboard copy blocked — the chat-AI prompt is shown below; copy it manually into the chat. Staying here so you do not lose it; open Session when you are done.";
        var fallbackSel = s.role === "host" ? "[data-room-mcp-fallback]" : "[data-room-breakout-fallback]";
        /* Never a silent copy failure (2026-12-24): when the room
           service cannot create a binding there is no prompt text
           to copy, so the manual-copy box itself carries the
           reason and the retry, visible where "see below" points. */
        function showCreateFailure() {
            var liveCard = (ui.root && ui.root.isConnected !== false) ? ui.root : card;
            var fb = liveCard && liveCard.querySelector ? liveCard.querySelector(fallbackSel) : null;
            if (!fb && card && card !== liveCard && card.querySelector)
                fb = card.querySelector(fallbackSel);
            var why = (ui.mcp && ui.mcp.error) || "Could not reach the MCP room service.";
            if (fb) {
                fb.value = why + " No prompt was copied: the prompt carries a connection code the room service must issue first. Check your connection, then press Copy again.";
                fb.hidden = false;
            }
            status(why + " No prompt copied — see below, then press Copy again.", true);
        }
        function promptText() {
            ensureAgendaForMcp(s);
            var m = ui.mcp;
            var text = mcpPromptText(m.bindingCode, m.skin || roomSkin(s), mcpAgendaPayload(s),
                { serverContract: m.serverContract, roomCode: m.mcpRoomCode,
                  consoleOnly: isConsoleOnly(s),
                  voiceScope: (ui._voiceTransport === "discord" || ui._voiceTransport === "livekit") ? ui._voiceTransport : "local",
                  promptContext: promptContextFor(s.agenda),
                  breakout: subgroup ? { id: subgroup.id, label: subgroup.label } : null });
            // Mode-aware background brief (Jason, 2026-12-20): the
            // host/composer's own reply-mode brief rides the
            // facilitator prompt as its own headed section.
            // Occupancy-aware (Jason, 2026-12-27): a solo room
            // keeps Confidant/Companion; with a second admitted
            // person the core refuses the private brief and it is
            // stripped from this regenerated prompt. Non-private
            // briefs in a group are labelled facilitator-only.
            // Per-participant briefs are NOT included — their
            // Responsacapades answers stay on their phones.
            var soloRoom = !subgroup && typeof roomOccupancy === "function"
                ? roomOccupancy(s).solo : false;
            if (typeof window !== "undefined" && window.SX && typeof window.SX.SX_RESPONSA_APPEND_BRIEF === "function") {
                text = window.SX.SX_RESPONSA_APPEND_BRIEF(text, "stager",
                    { group: !soloRoom, shared: !soloRoom, solo: soloRoom });
            }
            // Reply mode is explicit in the prompt (Jason,
            // 2026-12-25): default Everyday, carried in room
            // config, host-changeable live — follow room_status
            // config.reply_mode over this line where they differ.
            try {
                var replyMode = (currentRoomConfig() || {}).reply_mode || "everyday";
                text += "\n\nREPLY MODE: " + replyMode +
                    " (default everyday; live host state in room config reply_mode — if room_status shows a different reply_mode, follow that" +
                    ((replyMode === "confidant" || replyMode === "companion")
                        ? "; this private mode rides only while the host is the only admitted person — the moment reply_mode leaves it, disregard the private how-to-respond brief above, never mention or use it with the group"
                        : "") + ").";
            } catch (e) { /* prompt still valid without it */ }
            return text + openingForRoom(s, subgroup, soloRoom);
        }
        /* Visible feedback on the pressed button itself: a buried
           status line made a working/failed copy look dead. Only
           pressedBtn flips; its pair keeps its own label. */
        var setBtnLabel = function (label) { setCopyBtnLabel(pressedBtn, label); };
        var finishBtn = function (ok) { finishCopyBtn(pressedBtn, ok); };
        /* Copy opens Session (Jason, 2026-12-22): only on
           a successful copy, so the host can switch tabs
           to paste into their LLM while FlexCapades
           settles on Session behind them. A blocked copy
           stays put with the manual fallback visible.
           Already on Session: no nav click, no rerender. */
        var switchToSession = function () {
            if (typeof document === "undefined" ||
                    !document.querySelector) return;
            var nav = document.querySelector(
                '[data-view-target="safety"]');
            if (nav && nav.getAttribute("aria-checked") !==
                    "true") nav.click();
        };
        var doneCopy = function (r) {
            finishBtn(!!(r && r.copied));
            if (r && r.copied) switchToSession();
            return r;
        };
        var m = ui.mcp;
        if (m && m.bindingCode && !m.stopped) {
            /* Re-copy after Disconnect AI: same room, same room
               code, fresh bind secret already rotated in. */
            m.aiDisconnected = false;
            /* Server claim must match the prompt being copied. */
            syncHostProfileToMcp();
            setBtnLabel("Copying…");
            return copyTextWithFallback(card, promptText(), fallbackSel, doneMsg, blockedMsg)
                .then(doneCopy);
        }
        /* First copy must create the connection over the network.
           Awaiting that fetch spends the click's clipboard
           permission, so writeText afterwards is refused and the
           button looks dead. Start the clipboard write NOW, inside
           the click, with a promise for the text (ClipboardItem);
           browsers without it get the live manual-copy box. */
        status("Connecting chat AI…");
        setBtnLabel("Connecting…");
        var textPromise = createMcpBinding({ quiet: true }).then(function (created) {
            if (!created || !created.bindingCode) return null;
            return promptText();
        });
        if (typeof navigator !== "undefined" && navigator.clipboard &&
            typeof navigator.clipboard.write === "function" &&
            typeof ClipboardItem !== "undefined") {
            var blobPromise = textPromise.then(function (text) {
                if (text == null) throw new Error("no connection");
                return new Blob([text], { type: "text/plain" });
            });
            return navigator.clipboard.write([
                new ClipboardItem({ "text/plain": blobPromise })
            ]).then(function () {
                finishBtn(true);
                status(doneMsg);
                switchToSession();
                return textPromise.then(function (text) { return { copied: true, text: text }; });
            }).catch(function () {
                return textPromise.then(function (text) {
                    if (text == null) { finishBtn(false); showCreateFailure(); return null; }
                    return copyTextWithFallback(card, text, fallbackSel, doneMsg, blockedMsg)
                        .then(doneCopy);
                });
            });
        }
        return textPromise.then(function (text) {
            if (text == null) { finishBtn(false); showCreateFailure(); return null; }
            return copyTextWithFallback(card, text, fallbackSel, doneMsg, blockedMsg)
                .then(doneCopy);
        });
    }
    function ackMcpEvent(seq, ackStatus) {
        var m = ui.mcp;
        if (!m || !m.bindingId || seq == null) return Promise.resolve(null);
        /* Pending is a real ack state only for consent-
           weakening config Allow (and queued reason highlights);
           topic advance has no pending host-authorization state
           (2026-12-25). Every non-approve ack carries its reason
           slug so room_sync can say why, never a bare reject. */
        var pendingAck = ackStatus === "pending-allow";
        return mcpPost({
            action: "ack", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret,
            seq: seq, status: ackStatus,
            decision: ackStatus === "applied" ? "approve"
                : (pendingAck ? "pending" : "reject"),
            state_text: roomStateAggregateText()
        }).then(function (res) {
            if (res && (res.ok === false || res.error) && ui.mcp === m) {
                m.error = "Last ack was refused: " + mcpErrorText(res, "unknown error");
                updateMcpPanel();
            }
            return res;
        }).catch(function () {
            if (ui.mcp === m) {
                m.error = "Could not send the last ack to the MCP room service.";
                updateMcpPanel();
            }
            return null;
        });
    }
    function applyMcpEvent(ev) {
        var s = ui.session;
        var m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !ev) return Promise.resolve(null);
        var seq = Number(ev.seq);
        var topicId = ev.topic_id || ev.topicId || "";
        if (!m.bound && typeof cueFacilitatorBind === "function")
            cueFacilitatorBind("Sage-event");
        m.bound = true; // an event proves the chat bound and is driving
        m.lastEventAt = ev.at || new Date().toISOString();
        var skin = roomSkin(s);
        if (ev.skin && skin && !wanderingAllowed(skin, ev.skin)) {
            status("Vanilla law: a vanilla room may never surface a Sex topic; focus did not move.", true);
            updateMcpPanel();
            return ackMcpEvent(seq, "rejected-vanilla-law");
        }
        if (ev.type === "breadcrumb" || ev.kind === "breadcrumb") {
            var crumbRes = recordBreadcrumbAsHost(ev.breadcrumb || ev);
            updateMcpPanel();
            return ackMcpEvent(seq, crumbRes.ok ? "applied" : "rejected-" + (crumbRes.error || "breadcrumb"))
                .then(function () { return crumbRes; });
        }
        if (ev.type === "note" || ev.kind === "note") {
            var noteRes = recordNoteAsHost(ev.note || ev);
            updateMcpPanel();
            return ackMcpEvent(seq, noteRes.ok ? "applied" : "rejected-" + (noteRes.error || "note"))
                .then(function () { return noteRes; });
        }
        if (ev.type === "conversation_record" || ev.kind === "conversation_record") {
            var structRes = recordStructuredAsHost(ev.conversation_record || ev);
            updateMcpPanel();
            return ackMcpEvent(seq, structRes.ok ? "applied" : "rejected-" + (structRes.error || "structured"))
                .then(function () { return structRes; });
        }
        if (ev.type === "meta_feedback" || ev.kind === "meta_feedback") {
            var metaRes = recordMetaFeedbackAsHost(ev.meta_feedback || ev);
            updateMcpPanel();
            return ackMcpEvent(seq, metaRes.ok ? "applied" : "rejected-" + (metaRes.error || "meta"))
                .then(function () { return metaRes; });
        }
        if (ev.type === "private_answer" || ev.kind === "private_answer") {
            return dispatchPrivateAnswerAsHost(ev.private_answer || ev).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied"
                    : "rejected-" + ((res && res.error) || "private-answer"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "flow_update" || ev.kind === "flow_update") {
            return applyFlowUpdateAsHost(ev.flow_update || ev).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied"
                    : "rejected-" + ((res && res.error) || "flow-update"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "decision_update" ||
                ev.kind === "decision_update") {
            return applyDecisionUpdateAsHost(
                ev.decision_update || ev).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok
                    ? "applied"
                    : "rejected-" + ((res && res.error) ||
                        "decision-update"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "speech" || ev.kind === "speech") {
            var sp = ev.speech || ev;
            if (sp && sp.route === "discord-bot") {
                /* Already queued to voice_lane.db for the local Discord bot
                   by mcp-server (m132): do not route through LiveKit bridge
                   or ack rejected-discord-selected-livekit-bridge-off. */
                updateMcpPanel();
                return ackMcpEvent(seq, "applied")
                    .then(function () { return { ok: true, route: "discord-bot" }; });
            }
            var speechRes = queueFacilitatorSpeech(sp);
            updateMcpPanel();
            return ackMcpEvent(seq, speechRes.ok ? "applied" : "rejected-" + (speechRes.error || "speech"))
                .then(function () { return speechRes; });
        }
        if (ev.type === "tabletop" || ev.kind === "tabletop") {
            return dispatchTabletopAsHost(ev.tabletop || ev).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied"
                    : "rejected-" + ((res && res.error) || "tabletop"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "config" || ev.kind === "config") {
            if (breakoutActive(s) || m.breakout) {
                // Whole-room conduct is not a subgroup setting.
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-breakout-config");
            }
            var cfg = normalizeRoomConfig(ev.config || {});
            if (!cfg) {
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-invalid-config");
            }
            if (configNeedsAllow(cfg)) {
                s.pendingConfig = { config: cfg, mcpSeq: seq, source: "mcp-chat" };
                renderLive(true);
                status("Chat AI wants to change the room setup (" +
                    configSummaryText(cfg) + "). Allow it?");
                updateMcpPanel();
                return ackMcpEvent(seq, "pending-allow")
                    .then(function () { return { ok: false, needsApproval: true, config: cfg }; });
            }
            return applyRoomConfig(cfg).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied"
                    : "rejected-" + ((res && res.error) || "config"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "proposed_topic" || ev.kind === "proposed_topic") {
            var rec = registerProposedTopic(ev.proposed_topic || ev.proposedTopic || ev);
            if (!rec) {
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-invalid-proposed-topic");
            }
            s._proposedTopicSeq = s._proposedTopicSeq || {};
            s._proposedTopicSeq[rec.id] = seq;
            return focusTopic(rec.id, { source: "mcp-chat", mcpSeq: seq }).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied" : "error")
                    .then(function () { return res; });
            });
        }
        if (ev.type === "ghost" || ev.kind === "ghost") {
            return dispatchGhostAsHost(Object.assign({}, ev.ghost || ev, {
                topic_id: topicId, skin: ev.skin || skin
            })).then(function (res) {
                updateMcpPanel();
                return ackMcpEvent(seq, res && res.ok ? "applied"
                    : "rejected-" + ((res && res.error) || "ghost"))
                    .then(function () { return res; });
            });
        }
        if (ev.type === "visual" || ev.kind === "visual") {
            var rawVisual = (ev.visual && typeof ev.visual === "object")
                ? ev.visual : ev;
            var visualTopicId = String(rawVisual.topicId ||
                rawVisual.topic_id || topicId || "");
            var visual = validateVisual(Object.assign({}, rawVisual, {
                topicId: visualTopicId,
                skin: rawVisual.skin || ev.skin || skin
            }));
            if (!visual || (visual.kind !== "clear" && topicId &&
                visual.topicId && topicId !== visual.topicId)) {
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-invalid-visual");
            }
            // Vanilla law for ev.skin ran above; the visual's
            // own skin must clear the same gate.
            if (visual.skin && skin &&
                !wanderingAllowed(skin, visual.skin)) {
                status("Vanilla law: a vanilla room may never " +
                    "surface a Sex topic; visual did not show.", true);
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-vanilla-law");
            }
            // A visual belongs to the topic on the phones now.
            // Clearing is always safe, whatever moved since.
            if (visual.kind !== "clear" &&
                (!s.focus || s.focus.topicId !== visual.topicId)) {
                status("Sage sent a visual for a topic " +
                    "that is not on the phones; nothing was shown.", true);
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-not-current-topic");
            }
            s.visual = visual.kind === "clear" ? null : visual;
            if (s.role === "host" && s.info) {
                s.info.visual = s.visual;
            }
            renderLive(true);
            updateMcpPanel();
            var postVisual = (breakoutActive(s) &&
                isBreakoutFacilitator(s))
                ? s.post("breakout", { action: "visual",
                    groupId: ownBreakoutGroup(s).id, visual: visual })
                : s.post("visual", { visual: visual });
            return postVisual.then(function () {
                status(visual.kind === "clear"
                    ? "Sage visual cleared on every phone."
                    : "Sage visual shown on every phone.");
                updateMcpPanel();
                return ackMcpEvent(seq, "applied")
                    .then(function () {
                        return { ok: true, visual: s.visual };
                    });
            }).catch(function (e) {
                status((e && e.error) ||
                    "Could not broadcast the Sage visual.", true);
                updateMcpPanel();
                return ackMcpEvent(seq, "error")
                    .then(function () {
                        return { ok: false,
                            error: "broadcast-failed", visual: visual };
                    });
            });
        }
        if (ev.type === "reasons" || ev.kind === "reasons") {
            var highlights = normalizeReasonHighlights({
                topicId: topicId, mode: ev.mode || "add",
                reasons: ev.reasons || [], seq: seq,
                source: "mcp-chat", at: ev.at || null
            });
            if (!highlights) {
                updateMcpPanel();
                return ackMcpEvent(seq, "rejected-unknown-reason");
            }
            return applyReasonHighlightsAsHost(highlights, { source: "mcp-chat" })
                .then(function (res) {
                    /* Distinct slugs (m114): collapsing broadcast
                       failure / stale / not-host into bare "error"
                       left reason_sync unable to say why seq 3-4
                       never confirmed. */
                    var ackStatus = res && res.ok ? "applied"
                        : (res && res.needsApproval ? "pending-allow"
                        : "rejected-" + String((res && res.error) || "apply-failed")
                            .toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                    if (res && res.needsApproval) {
                        queuePendingReasonHighlights(highlights, seq, "mcp-chat");
                    }
                    updateMcpPanel();
                    return ackMcpEvent(seq, ackStatus).then(function () { return res; });
                });
        }
        return aiFocusTopic(topicId, { source: "mcp-chat",
            mcpSeq: seq, skin: ev.skin || skin })
            .then(function (res) {
            var ackStatus = res && res.ok ? "applied"
                : (res && res.needsApproval ? "pending-allow"
                : "rejected-" + String((res && res.error) ||
                    "advance-failed")
                    .toLowerCase().replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, "").slice(0, 60));
            updateMcpPanel();
            return ackMcpEvent(seq, ackStatus).then(function () { return res; });
        });
    }
    function mcpExpired(m) {
        if (!m || !m.expiresAt) return false;
        var t = typeof m.expiresAt === "number"
            ? (m.expiresAt < 1e12 ? m.expiresAt * 1000 : m.expiresAt)
            : Date.parse(m.expiresAt);
        return Number.isFinite(t) && Date.now() > t;
    }
    function pollMcpOnce() {
        var s = ui.session;
        var m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped || m.inFlight) {
            return Promise.resolve(null);
        }
        if (mcpExpired(m)) {
            stopMcpBinding("the connection expired. Copy the prompt again to reconnect the chat AI.");
            return Promise.resolve(null);
        }
        forwardAgendaToMcp();
        /* Keep Steward assignment alive/re-enqueued: relay at
           most once a minute; expired assignment reassigns. */
        if (Date.now() - (ui._voiceRelayAt || 0) > 60000) {
            ui._voiceRelayAt = Date.now();
            relayVoiceConsent(s);
        }
        m.inFlight = true;
        /* Host-console rating reconcile rides every poll cycle
           (2026-12-27): a Stager Host pick / console-only flip
           reaches Sage within one cycle, no re-copy needed. */
        syncHostProfileToMcp();
        // Rating state rides the poll cycle without blocking it:
        // event application timing must not depend on the forward.
        forwardRatingStateToMcp();
        forwardFloorToMcp();
        flushGhostStatesToMcp();
        return retryPendingHostFocus().then(function () {
            return mcpPost({
            action: "poll", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret, after_seq: m.afterSeq, since_seq: m.afterSeq,
            host_skin: (window.SX && window.SX.SX_ACTIVE_SKIN) || null
        }).then(function (res) {
            m.inFlight = false;
            if (ui.session !== s || ui.mcp !== m || m.stopped) return null;
            var pollOk = res && !res.error &&
                (res.ok || Array.isArray(res.events) || res.bound_clients != null || res.room_id);
            if (!pollOk) {
                var code = res && res._status;
                if (code === 401 || code === 403 || code === 404 || code === 410) {
                    stopMcpBinding(mcpErrorText(res, "the connection is no longer valid."));
                    return null;
                }
                m.error = "Chat-AI sync poll failed: " +
                    mcpErrorText(res, "no readable reply") + " — retrying.";
                updateMcpPanel();
                return null;
            }
            m.error = "";
            echoWorkerFacilitatorLines(res.facilitator_lines);
            /* m135 host-as-doorbell state: mirror server signal +
               event-delivery snapshot onto session so the host phone
               shows an unmissable banner when a local room (or any
               non-subscribing Sage) has unpicked signals. Pickup is
               not proof the recap was spoken (2026-12-27): the
               banner persists briefly past picked_up_at, and the
               subscription NAMES ride along so coverage is judged
               per signal, not by any-subscription count. */
            (function syncDoorbellSnapshot() {
                var pendingList = Array.isArray(res.pending_comments)
                    ? res.pending_comments : [];
                var latestPending = pendingList.length
                    ? pendingList[pendingList.length - 1] : null;
                var nextDb = {
                    roomCode: res.room_code || m.mcpRoomCode || s.code || "",
                    lostSignal: res.lost_signal || null,
                    pulseSignal: res.pulse_signal || null,
                    floor: res.floor || null,
                    pendingCommentsCount: pendingList.length,
                    pendingCommentsLatestId: latestPending
                        ? String(latestPending.client_comment_id ||
                            latestPending.at || pendingList.length) : "",
                    eventDeliveries: Array.isArray(res.event_deliveries)
                        ? res.event_deliveries.slice(-12) : [],
                    activeSubscriptions: res.event_subscriptions &&
                        Number(res.event_subscriptions.active_count)
                        ? Number(res.event_subscriptions.active_count) : 0,
                    activeSubscriptionEvents: res.event_subscriptions &&
                        Array.isArray(res.event_subscriptions.events)
                        ? res.event_subscriptions.events.slice() : [],
                    lostPickedUpSeq: 0,
                    lostPickedUpAtClient: 0
                };
                if (nextDb.lostSignal && nextDb.lostSignal.picked_up) {
                    var prevDb = s._doorbellState || {};
                    var pickedSeq = Number(nextDb.lostSignal.seq) || 0;
                    var pickedAtMs = Number(
                            nextDb.lostSignal.picked_up_at_ts)
                        ? Number(nextDb.lostSignal.picked_up_at_ts) * 1000
                        : (nextDb.lostSignal.picked_up_at
                            ? Date.parse(nextDb.lostSignal.picked_up_at)
                            : 0);
                    /* Older server without picked_up_at: stamp the
                       first poll that sees the pickup, keep it
                       across polls for the same seq. */
                    if (!pickedAtMs) {
                        pickedAtMs =
                            Number(prevDb.lostPickedUpSeq) === pickedSeq &&
                            Number(prevDb.lostPickedUpAtClient)
                            ? Number(prevDb.lostPickedUpAtClient)
                            : Date.now();
                    }
                    nextDb.lostPickedUpSeq = pickedSeq;
                    nextDb.lostPickedUpAtClient = pickedAtMs;
                    /* Clear local cue stamps only after the banner
                       grace window, not at pickup. */
                    if (Date.now() - pickedAtMs >= 2 * 60 * 1000) {
                        s._localLostAt = 0;
                        s.lostCueAt = 0;
                        s.hostLostCueAt = 0;
                    }
                }
                if (nextDb.pulseSignal && nextDb.pulseSignal.picked_up) {
                    s.pulseCueAt = 0;
                }
                var nextJson = JSON.stringify(nextDb);
                if (nextJson !== s._doorbellStateJson) {
                    s._doorbellState = nextDb;
                    s._doorbellStateJson = nextJson;
                    renderLive();
                }
            })();
            if (res.expires_at) m.expiresAt = res.expires_at;
            if (res.bound === true || res.status === "bound" ||
                Number(res.bound_clients) > 0) {
                if (!m.bound &&
                        typeof cueFacilitatorBind === "function")
                    cueFacilitatorBind("facilitator-bind");
                m.bound = true;
            }
            /* Item 28 switch notice: generation change = a new
               facilitator bound and replaced the old one. Say who
               won and who disconnected, visibly, once per switch. */
            if ("facilitator" in res) {
                var nextFac = res.facilitator || null;
                var prevFac = m.facilitator || null;
                var switched = nextFac && (!prevFac ||
                    Number(nextFac.generation) !==
                        Number(prevFac.generation));
                m.facilitator = nextFac;
                if (nextFac) { m.bound = true; m.aiDisconnected = false; }
                else if (prevFac && !m.aiDisconnected) {
                    m.bound = false;
                }
                if (switched) {
                    var replacedName = nextFac.replaced_name ||
                        (prevFac && prevFac.name) || null;
                    status(replacedName && replacedName !== nextFac.name
                        ? "Sage switched: " + nextFac.name +
                          " is now bound and " + replacedName +
                          " is disconnected. Room code " +
                          (m.mcpRoomCode || "") + " unchanged."
                        : "Sage connected: " + nextFac.name +
                          " is bound to this room.");
                }
            }
            var events = (Array.isArray(res.events) ? res.events : [])
                .filter(function (ev) { return ev && Number(ev.seq) > m.afterSeq; })
                .sort(function (a, b) { return Number(a.seq) - Number(b.seq); });
            // Host-phone moves echo back in the event list; they
            // are already on the phones. Applying one would loop.
            // A chat request the host superseded by moving manually
            // (or rejected) must not drag the phones back either.
            events = events.filter(function (ev) {
                var own = ev.source && ev.source !== "mcp-chat";
                var dead = ev.decision === "superseded" || ev.decision === "reject";
                if (own || dead) {
                    m.afterSeq = Math.max(m.afterSeq, Number(ev.seq));
                    return false;
                }
                return true;
            });
            /* Cue pacing (m114): a facilitator batch of cues
               (topic / reasons / visual) sent before speaking
               used to flash through every phone in one poll
               tick, all before the words. Pace cue events
               after the first: each gets a minimum dwell, and
               while facilitator speech is actually playing the
               next cue waits for the spoken queue to drain
               (capped, so a wedged bridge cannot stall cues).
               Non-cue events are never delayed. */
            var cueTypes = { focus: 1, reasons: 1, visual: 1,
                proposed_topic: 1 };
            var cueCount = events.filter(function (ev) {
                return cueTypes[ev.type || "focus"];
            }).length;
            var cuesApplied = 0;
            var paceCue = function () {
                if (cueCount < 2 || cuesApplied < 1) {
                    return Promise.resolve();
                }
                var dwell = Number(ui._cuePaceMs) > 0
                    ? Number(ui._cuePaceMs) : 1200;
                var cap = Math.max(dwell, 6000);
                var started = Date.now();
                return new Promise(function (resolve) {
                    var check = function () {
                        var b = ui.facilitatorBridge;
                        var speaking = !!(b && b.on &&
                            (b.speaking || (b.queue || []).length));
                        var elapsed = Date.now() - started;
                        if ((elapsed >= dwell && !speaking) ||
                                elapsed >= cap) resolve();
                        else sxTimers().setTimeout(check, 100);
                    };
                    sxTimers().setTimeout(check, Math.min(dwell, 100));
                });
            };
            var chain = Promise.resolve();
            events.forEach(function (ev) {
                chain = chain.then(function () {
                    if (ui.session !== s || ui.mcp !== m || m.stopped) return null;
                    var isCue = !!cueTypes[ev.type || "focus"];
                    return (isCue ? paceCue() : Promise.resolve())
                        .then(function () {
                            if (ui.session !== s || ui.mcp !== m ||
                                    m.stopped) return null;
                            return applyMcpEvent(ev);
                        })
                        .catch(function () {
                            /* One throwing event must not kill the
                               rest of the batch or vanish unacked
                               (m114): ack it rejected with a slug
                               and keep going. */
                            return ackMcpEvent(Number(ev.seq),
                                "rejected-apply-error");
                        })
                        .then(function (res2) {
                            if (isCue) cuesApplied++;
                            /* Cursor advances only after apply+ack
                               settle, so a crash/reload mid-event
                               replays it instead of losing it. */
                            m.afterSeq = Math.max(m.afterSeq,
                                Number(ev.seq));
                            return res2;
                        });
                });
            });
            return chain.then(function () {
                persistMcpBinding(); updateMcpPanel(); return res;
            });
        }).catch(function () {
            m.inFlight = false;
            if (ui.session === s && ui.mcp === m && !m.stopped) {
                m.error = "Cannot reach the MCP room service right now — retrying.";
                updateMcpPanel();
            }
            return null;
        });
        });
    }
    function startMcpPolling() {
        var m = ui.mcp;
        if (!m || !m.bindingId) return;
        stopMcpPolling();
        m.polling = true;
        m.stopped = false;
        var tick = function () {
            if (ui.mcp !== m || m.stopped) return;
            pollMcpOnce().then(function () {
                if (ui.mcp === m && !m.stopped && m.polling) {
                    m.timer = /* raw timer: must survive bfcache/pagehide — poll: MCP room loop, re-arms only on bind */ setTimeout(tick, MCP_POLL_MS);
                }
            });
        };
        tick();
    }
    function stopMcpPolling() {
        var m = ui.mcp;
        if (!m) return;
        m.polling = false;
        if (m.timer) { clearTimeout(m.timer); m.timer = null; }
    }
    function closeMcpBindingServer() {
        // Best-effort revoke so the chat's room_binding dies with
        // the room/disconnect; local polling stops regardless.
        var m = ui.mcp;
        if (!m || !m.bindingId || m.stopped) return Promise.resolve(null);
        return mcpPost({
            action: "close", binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret
        }).catch(function () { return null; });
    }
    /* Item 25 (Jason, 2026-12-25): report a host map/skin switch
       to the room server so the facilitator sees it in
       room_status.skin_switch. The room does not migrate maps;
       this is the explicit new-room signal. Fire-and-forget with
       a bounded wait — a skin pick must never hang on it. The
       skin menu calls the window hook before a cross-subdomain
       pick navigates away (the new origin has no room session);
       in-place switches also ride every poll's host_skin. */
    function reportHostSkinSwitch(nextSkin) {
        var s = ui.session;
        var m = ui.mcp;
        if (!s || s.role !== "host" || !m || !m.bindingId || m.stopped ||
            !nextSkin || typeof nextSkin !== "string") {
            return Promise.resolve(null);
        }
        var post = mcpPost({
            action: "host_skin_switch", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            host_skin: nextSkin
        }).catch(function () { return null; });
        return Promise.race([post, new Promise(function (resolve) {
            sxTimers().setTimeout(function () { resolve(null); }, 1500);
        })]);
    }
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.SX_REPORT_HOST_SKIN_SWITCH = reportHostSkinSwitch;
    }
    /* Item 28 Disconnect AI (Stager): revoke the facilitator on
       the server and rotate the bind secret, but keep this room,
       its room code, agenda and seats — the code advances only on
       Leave room / Start a new room. Polling continues (host sync);
       the next Copy facilitator prompt reuses this same room with
       the fresh secret. The disconnected AI gets an explicit
       DISCONNECTED status on its next tool call and cannot rebind
       with the old prompt. */
    function disconnectFacilitator() {
        var m = ui.mcp;
        if (!m || !m.bindingId || m.stopped) {
            status("No chat AI connection to disconnect.", true);
            return Promise.resolve(null);
        }
        var who = (m.facilitator && m.facilitator.name) || "The chat AI";
        if (m.disconnectInFlight) return Promise.resolve(null);
        m.disconnectInFlight = true;
        m.disconnectStatus = "Disconnecting " + who + "…";
        updateMcpPanel();
        var post = mcpPost({
            action: "host_disconnect_facilitator",
            binding_id: m.bindingId, room_id: m.bindingId,
            host_secret: m.hostSecret
        });
        return Promise.race([post, new Promise(function (resolve) {
            sxTimers().setTimeout(function () { resolve(null); }, 8000);
        })]).then(function (res) {
            m.disconnectInFlight = false;
            if (ui.mcp !== m) return res;
            if (!res || res.error || !res.bind_secret) {
                m.disconnectStatus = "Disconnect failed: " +
                    mcpErrorText(res,
                    "the room service did not confirm") +
                    " — " + who + " may still be bound.";
                status(m.disconnectStatus, true);
                updateMcpPanel();
                return res;
            }
            m.bindingCode = res.bind_secret;
            m.facilitator = null;
            m.bound = false;
            m.aiDisconnected = true;
            m.error = "";
            if (res.room_code) m.mcpRoomCode = res.room_code;
            persistMcpBinding();
            m.disconnectStatus = who + " disconnected.";
            updateMcpPanel();
            status(who + " disconnected. Room code " +
                (m.mcpRoomCode || "") +
                " unchanged — copy the Sage prompt to " +
                "connect another AI to this same room.");
            return res;
        }).catch(function () {
            m.disconnectInFlight = false;
            if (ui.mcp === m) {
                m.disconnectStatus = "Disconnect failed: could " +
                    "not reach the room service — " + who +
                    " may still be bound.";
                status(m.disconnectStatus, true);
                updateMcpPanel();
            }
            return null;
        });
    }
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.SX_DISCONNECT_FACILITATOR = disconnectFacilitator;
    }
    function stopMcpBinding(reason) {
        clearMcpBinding();
        ixReset(true);
        var m = ui.mcp;
        stopMcpPolling();
        if (m) {
            m.stopped = true;
            m.stopReason = reason || "";
        }
        updateMcpPanel();
        if (reason) status(reason);
    }
        return {
            mcpRoomUrl: mcpRoomUrl, mcpPost: mcpPost, roomSkin: roomSkin,
            mcpAgendaPayload: mcpAgendaPayload, mcpCreatePayload: mcpCreatePayload,
            mcpErrorText: mcpErrorText, relevantNotesText: relevantNotesText,
            openingForRoom: openingForRoom, mcpPromptText: mcpPromptText, roomStateAggregateText: roomStateAggregateText,
            mcpStatusText: mcpStatusText, mcpStatusTip: mcpStatusTip,
            updateMcpPanel: updateMcpPanel, syncHostFocusToMcp: syncHostFocusToMcp,
            syncHostProfileToMcp: syncHostProfileToMcp,
            desiredHostProfileUuid: desiredHostProfileUuid,
            retryPendingHostFocus: retryPendingHostFocus, ensureAgendaForMcp: ensureAgendaForMcp,
            createMcpBinding: createMcpBinding, setCopyBtnLabel: setCopyBtnLabel,
            finishCopyBtn: finishCopyBtn, copyMcpPrompt: copyMcpPrompt, ackMcpEvent: ackMcpEvent,
            applyMcpEvent: applyMcpEvent, mcpExpired: mcpExpired, pollMcpOnce: pollMcpOnce,
            startMcpPolling: startMcpPolling, stopMcpPolling: stopMcpPolling,
            closeMcpBindingServer: closeMcpBindingServer, stopMcpBinding: stopMcpBinding,
            reportHostSkinSwitch: reportHostSkinSwitch,
            disconnectFacilitator: disconnectFacilitator
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_MCP_BINDING = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_MCP_BINDING = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
