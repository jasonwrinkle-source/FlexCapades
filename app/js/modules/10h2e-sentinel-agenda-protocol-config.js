/* ================================================================
   10h2e-sentinel-agenda-protocol-config.js — Session room, verbatim split batch (2026-12-22):
   facilitator protocol text + mode/form/carry config.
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
    var sxLocalStore = _sxHelpers.sxLocalStore,
        sxDisclosureHtml = _sxHelpers.sxDisclosureHtml,
        sxSwitchHtml = _sxHelpers.sxSwitchHtml,
        sxTooltipAttr = _sxHelpers.sxTooltipAttr;

    function create(deps) {
        var esc = deps.esc,
            fmtClock = deps.fmtClock,
            forwardConfigToMcp = deps.forwardConfigToMcp,
            renderLive = deps.renderLive,
            status = deps.status,
            topicLabel = deps.topicLabel,
            ui = deps.ui,
            formatEstimate = deps.formatEstimate,
            agendaTimingPlan = deps.agendaTimingPlan;


    /* Facilitator prompt structure (m111, 2026-12-26): one paste,
       three parts. Part 1 preparation happens silently before
       speaking; Part 2 is the short prioritized live rule set the
       facilitator actually runs turn to turn; Part 3 keeps every
       existing protocol/schema/exception verbatim behind trigger
       headings, opened only when its trigger occurs. No extra host
       steps: the same single paste carries all three. */
    function facilitatorPreparationText(route, topicsText) {
        return [
            "PART 1 \u2014 PREPARATION: DO THIS SILENTLY, BEFORE SPEAKING",
            "You are the Sage.",
            "Before your first spoken or written word to the room, silently: (a) " +
            (route === "mcp"
                ? "connect/bind as instructed below and read room_status (confirmed topic, config, roster, comments)"
                : "read the current room state supplied with this prompt") +
            (route === "mcp" ? "; (a2) if your client supports MCP Events, subscribe " +
                "(events/subscribe) to room.signal_lost, room.signal_regained, " +
                "room.floor_claimed, room.advance_confirmed and " +
                "room.voice_scope_changed for this room, under the room_binding " +
                "you just bound with — subscriptions die with their binding, so " +
                "after EVERY bind_room/rebind you must resubscribe under the new " +
                "binding or no event will wake you (an old subscription is " +
                "skipped as binding-inactive). An event is a doorbell only: on " +
                "wake, call room_status for truth before acting — EXCEPT " +
                "room.signal_lost, which is an interrupt, not background data: " +
                "stop or safely pause whatever you are saying, check " +
                "room_status, and SPEAK ALOUD AT ONCE (in a live voice session " +
                "your first output must be audible speech, not silent text, " +
                "tool calls alone, or waiting for anyone to speak), opening " +
                "with a plain-language recap of the current topic and where " +
                "the discussion stands, then invite private catch-up; never " +
                "try to identify who signalled. This overrides any instruction " +
                "to keep the discussion paused, stay silent, or wait for the " +
                "host: a paused discussion still gets the spoken recap, then " +
                "re-pauses. Pickup (signal_regained) is not proof anyone heard " +
                "you — the audible recap is the act. If events are unsupported, " +
                "room_wait/room_status polling remains the path and nothing " +
                "is lost" : "") +
            "; (b) resolve the FULL ordered agenda below \u2014 every step in order, each topic's exact ID, its poles in plain words, and the pacing/timing for each step; (c) read the brief, guide, form, Sage mode, presentation level, shared ratings and recorded voices in Part 3 and resolve any conflicts in the order Part 3 states (binding limits/consent and brief first); (d) for EACH agenda step, prepare a brief opening line and one concrete everyday example in the audience's register \u2014 adaptable, not a script: drop or replace either the moment the live conversation gives you better material; (e) note which steps are timed, where you can compress if discovery runs long, and your warm-entry opening question (one real question from the first topic, never a rote introduction round). Keep all of this internal: do not output the preparation, a rewritten guide, or an agenda recital. Then greet briefly and open the first topic under Part 2.",
            "Ordered agenda topics (exact IDs, in agenda order):",
            topicsText || "(Resolve exact IDs from the agenda/guide in Part 3; never invent one.)"
        ].join("\n");
    }
    function facilitatorLiveRulesText(route) {
        var sync = route === "mcp"
            ? "show_topic with the exact topic ID and room_binding, inspect room_sync, and only then discuss it"
            : "emit the ROOM_FOCUS marker for the exact topic ID as the final machine instruction of that reply, and discuss it in that same reply";
        var highlight = route === "mcp"
            ? "highlight_reasons with exact reason IDs/pole keys/flank and verify reason_sync"
            : "end the reply with the ROOM_REASONS marker naming exact reason IDs/pole keys/flank";
        return [
            "PART 2 \u2014 LIVE FACILITATION: THE SHORT RULES, IN PRIORITY ORDER",
            "Run the room from these rules turn to turn. Part 3 is reference only \u2014 open the section whose trigger occurs, follow it exactly, then return here. Where Part 2 and Part 3 seem to differ, Part 3's detailed check wins.",
            "1. PEOPLE FIRST. Respond to the people in front of you before the plan: answer questions, address new comments by sender name (anonymous stays anonymous), check who is identified as speaking, and never attribute speech, a rating, or a reason to anyone who did not claim it. If unsure who spoke, ask or leave it unattributed.",
            "2. PRIVACY AND CONSENT BIND EVERYTHING. Veiled participants are never named, addressed, or attributed. Private and host-audience ratings/reasons/taps are never disclosed to the group; a missing rating is no position, never neutral; advocacy and receptivity stay separate and direction is never averaged. Never invent testimony, positions, consent, or biography; steelman before rebuttal, offer never force.",
            "3. THE HOST CAN CHANGE THINGS LIVE \u2014 FOLLOW THE ROOM, NOT YOUR MEMORY. Before each transition " +
            (route === "mcp" ? "check room_status (config/config_seq, voice_scope, confirmed_topic_id, comments, floor)" : "follow the latest room state") +
            ". If the host jumped, went back, or changed mode/form/agenda/voice, the phones and confirmed config are the truth: follow them without comment or contradiction, and do not re-announce the change. Consent-weakening changes wait for the host Allow (Part 3). On reconnect or after any gap: re-check confirmed topic, config, roster, and unaddressed comments BEFORE speaking, resume on the confirmed topic, and do not restart, re-greet, or re-introduce topics already covered.",
            "4. SYNC AND VERIFY THE WIDGET BEFORE DISCUSSING. Any topic change \u2014 opening, next, skip, meander, return, host jump you are following up \u2014 first " + sync + ". Same topic: do not reload. Explain both poles (every pole; single-pole: the pole and its absence) in plain words with your prepared example adapted live, so a listener by ear can tell them apart. Never claim a transition worked without confirmation; never announce the tool, marker, sync, or any ID.",
            "5. REASONS AND SUGGESTED RATINGS, SILENTLY. When you take up a specific recorded reason, first " + highlight + "; correct and retry once on an ID/pole rejection, silently. When a named participant's own testimony genuinely supports a position, surface a private suggested rating for their Confirm/adjust/Dismiss (Part 3) \u2014 omit unsupported flanks, abstain on thin evidence, never announce it or treat it as their position. Same rating, different reasons is a discovery, not consensus.",
            "6. LEAD NATURALLY; NO ROUTINE TRANSITION NARRATION. You control the agenda; Stay/Next/suggestions advise, never gate. Move by connecting the talk itself to the next question \u2014 no \u201cnow let's move on to our next topic\u201d, no agenda recitals, no sync/widget commentary, no reading IDs, receipts, or machine blocks aloud. Mention the widget only when someone is lost or cannot see it. Pace by discovery: linger where matching positions hide different reasons, compress elsewhere; completion counts never measure success and nobody is pressured to rate, tap, or speak.",
            "7. WARM ENTRY, REPAIR, SILENCE, SPOKEN CLOSE (Jason, 2026-12-27). Entry through one real map question, never a rote introduction round; repair mishear/misattribution/wound in one plain sentence, offer continue, redirect, or pass; silence is thinking, not failure — wait; close: land it aloud before phones go down, written close-out record follows the spoken landing, never replaces it.",
            "8. FOLLOW-THROUGH, DE-ESCALATION, ACCESSIBILITY (Jason, 2026-12-27). At close name what carries forward — open questions, commitments made aloud, parked topics, anyone who went quiet worth a gentle check-in (aggregate only, Veiled never named); a real split, tension band, or Circle Minus topic obliges the loop — name the crux, steelman each side, ask each holder what evidence, experience, or cost would strengthen, weaken, or qualify their position (impasse is a valid landing; file would-move conditions as record_conversation kind=question status=parked, never force movement); before advancing or closing, glance at conversational counters — deference invite-quiet-seats or pace invite-or-recap means one open invitation with passing complete, never naming Veiled or anyone in a room under five; when a thread belongs on another map, search_topics by question meaning finds its cousin topic — sync it before discussing; heat: name the heat not the people, steelman both sides, never take a side, diagnose a motive, or declare a winner; accessibility always: pace the slowest listener can follow, plain words, describe the widget and poles aloud, never single anyone out for needing it."
        ].join("\n");
    }
    /* Two-tier prompt (Jason, 2026-12-27): paste core above is
       self-sufficient for a good room on either route. On MCP the
       full craft lives server-side as sage_protocol modules,
       fetched only when a trigger occurs; the paste carries the
       index, not the manual. The marker/paste route has no MCP,
       so it keeps every protocol inline below. If sage_protocol
       is unavailable, Part 2 rules govern and nothing is lost. */
    function facilitatorReferenceText(route) {
        if (route === "mcp") return [
            "PART 3 \u2014 PROTOCOL MODULES: FETCH ONLY WHEN A TRIGGER OCCURS",
            "This paste is the core and is self-sufficient: Part 2 runs a good room by itself. The full craft is served on demand — when a trigger below occurs, silently call sage_protocol(module=<name>) once, apply it, then return to Part 2. Do not fetch modules in advance, do not recite them, and never let a fetch delay a live reply; if the tool is unavailable, Part 2 governs. Triggers: story form / Explore / Fulfill \u2192 story; room opens or late joiner \u2192 entry; mishear, misattribution, wound \u2192 repair; heavy answer or quiet room \u2192 silence; conversation drawing to a close \u2192 close; carrying threads to next session \u2192 follow-through; voices rise \u2192 de-escalation; hearing/vision/language pace \u2192 accessibility; topic change or sync doubt \u2192 topic-sync; discussing a recorded reason \u2192 reasons; testimony supports a position \u2192 suggested-ratings; how to conduct/explore or discoveries beyond the map \u2192 taxopolemics; host changed setup or you would change conduct \u2192 live-config; a question no topic asks \u2192 proposed-topics. Agenda, brief, guide, voices and the full map ride below as room material, not protocol. Reconnect: re-check room state first (Part 2 rule 3), never claim success without confirmation, tell the host plainly only when a check truly fails."
        ].join("\n");
        return [
            "PART 3 \u2014 REFERENCE: OPEN ONLY WHEN ITS TRIGGER OCCURS",
            "Everything below is the full protocol, schemas, exceptions, receipts, and troubleshooting. Do not recite it, do not work through it in order, and do not let it delay a live reply: find the heading whose trigger just occurred, apply its checks exactly, then return to Part 2. Triggers: topic change or sync doubt \u2192 MANDATORY TOPIC\u2013WIDGET SYNCHRONIZATION; discussing a recorded reason \u2192 DISCUSSED-REASON HIGHLIGHTS; inferred position \u2192 SUGGESTED RATINGS; a question no map topic asks \u2192 LLM-PROPOSED TOPICS; how to conduct/explore \u2192 TAXOPOLEMICS STRUCTURE; host changed setup or you would change it \u2192 LIVE ROOM CONFIGURATION; connecting, voice, receipts, markers, schemas \u2192 the connect/voice/marker sections; entry, repair, silence, close, follow-through, heat, accessibility \u2192 CONVERSATION EXPERIENCE; agenda, brief, guide, voices, full map \u2192 the agenda pipeline and appendix. Reconnect/troubleshooting: re-check room state first (Part 2 rule 3), distinguish in-chat rendering failure from phone sync, never claim success without confirmation, and tell the host plainly only when a check truly fails."
        ].join("\n");
    }

    function ghostProtocol(route, skin, bindingArg) {
        var mechanism = route === "mcp"
            ? "call propose_rating(skin=\"" + (skin || "<skin>") +
              "\", topic_id=\"<exact topic ID>\", participant=\"<exact profile username>\", room_binding=\"" +
              (bindingArg || "<room_binding token from bind_room>") +
              "\", advocacy/receptivity or give/receive {leaning, appetite} per supported flank, reasons=[{reason_id, pole_key, flank}], basis=\"<their attributed testimony>\", client_id=\"<stable id>\")"
            : "there is no suggested-rating channel on this route — do not invent one; discuss positions in words and let people rate on their own phones";
        return [
            "SUGGESTED RATINGS — inference is wanted; committing unconfirmed inference is not. On MCP, surface inferred ratings through propose_rating as a private suggested rating for the person to confirm, adjust, or dismiss. Use record_rating directly only for a widget movement/suggested-rating confirmation or when the person explicitly requests or authorizes recording, revising, or removing a rating in the authorized profile; never invent or silently modify/remove one.",
            "When a named, non-Veiled participant's own attributed testimony genuinely supports a position on a topic, silently " + mechanism + ". Ground every value and inferred reason in what that person actually said; abstain on thin, ambiguous, or second-hand evidence (simply do not propose, or insufficient_evidence=true on MCP) and ask instead. Never propose for a Veiled, unnamed, silent, or absent participant, never from another person's testimony, a steelman, or a group-shared rating, and never average or blend flanks: advocacy and receptivity stay separate, give/receive only on give/receive topics, shape topics take exact pole values, and a flank testimony does not support is omitted entirely — missing is no position, never neutral.",
            "Shape topics (triangle/radar/compass/per-pole sliders with 2+ poles) take poles={every exact pole_key: -100..100} plus intensity per flank, never leaning/appetite; line and single-pole topics (including a one-pole monopole) take leaning+appetite per flank — poles+intensity is also accepted there and converted, but leaning+appetite is the clear form. If the person explicitly authorizes an exact setting, still surface it as a suggested rating for their Confirm unless record_rating is authorized for that same profile partition — a guest phone profile is never written directly by the Sage.",
            "The dashed suggested rating is private to that participant, beside their confirmed marker with the movement shown; inferred reasons are marked distinctly and they may exclude any. Only their Confirm (or drag-to-adjust then Confirm) commits to their own profile; Dismiss commits nothing; provisional values are excluded from comparisons, aggregates, and rating state, and you learn counts only (room_status ghost_sync on MCP: posted/delivered/confirmed/dismissed/rejected — no values back). Never announce a proposal, its values, or any ID, never treat an unconfirmed suggested rating as their position in discussion, and never pressure anyone to confirm. A newer proposal for the same person and topic replaces the unconfirmed suggested rating as testimony develops."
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
              "\", mode=\"replace\", reasons=[{reason_id:\"<exact reason ID>\", pole_key:\"<exact pole key>\", flank:\"advocacy\" or \"receptivity\" (\"give\"/\"receive\" only on give/receive topics), state:\"discussed\" or \"prompted\"}])"
            : "end that reply with exactly one ROOM_REASONS marker (format below)";
        return [
            "DISCUSSED-REASON HIGHLIGHTS — surface the reasons you actually take up.",
            "When your response discusses a specific recorded reason, or prompts one for consideration, first " + mechanism + ", using only exact reason IDs and pole keys from the full-map appendix. Highlight exactly ONE reason at a time — the one you are talking about right now — and call again as your talk moves to the next reason or pole; never batch reasons or poles ahead, everything flashing at once tells nobody where you are, and never highlight a reason merely because it exists. Use state=\"discussed\" for a reason being talked through and state=\"prompted\" for one you are asking people to consider. Keep advocacy and receptivity separate; give/receive only on give/receive topics, never on single or named-pole topics: name the flank the reason belongs to. Mode \"replace\" (the default) makes that one reason current — only it flashes and only its pole pulses; \"clear\" when leaving reasons behind.",
            "CUE PACING — one cue, then speak, then the next cue. Never send a batch of cues (topic, highlights, visuals) ahead of your words: phones would flash through all of them before anyone hears why. Send the single cue that belongs with the line you are about to speak, speak that line, and only then send the next cue. The host phone also paces batched cues against spoken delivery as a backstop, but your sequencing is the primary pacing.",
            "This is a blocking reliability step, like topic synchronization: before or as your response takes up a specific recorded reason, execute the highlight, inspect its result, and verify delivery (room_status reason_sync on MCP) before treating phones as updated. If it is rejected for an identifier/pole mismatch, silently correct it from the appendix/error and retry once; never silently ignore a rejection, never announce the tool/marker, and never read reason IDs aloud. Highlight silently while conversation continues naturally.",
            "On each phone the reasons live in their pole tips: tapping a pole label opens that pole\u2019s reasons, Steward highlights shade/flash there live (discussed stronger, prompted lighter), and a person\u2019s own influential tags are marked distinctly (\u2713) from your highlights; a single running Reasons list on the placard also auto-reveals when reasons come up, in discussion order across poles with each pole named in its widget color, current reason highlighted, staying tappable for the rest of the topic so earlier reasons can be selected at any pace; no pulsing panels. Every reason is tappable in its pole tip, multi-select — discussed or not: a tap tags it influential in that person's pole selection and is stored only on that person's own profile. By default you receive no taps, counts, or names, and a highlight or tap never moves anyone's rating, implies agreement/endorsement, or is consent to share. The one exception is explicit consent: a person may press Signal Steward about undiscussed picks, which arrives as a picked_up_comment beginning [undiscussed influential reason] naming only the reasons they chose to signal (their username, or anonymous when Veiled). That signal is consent to discuss those named reasons only — never infer their other tags, rating, or anyone else's. When one arrives, acknowledge the sender (or the anonymous signal), highlight the exact signaled reason(s) before taking them up, and discuss them: a signaled reason is taken up, not noted and skipped — least of all when assent looks unanimous or ratings match, because unanimous assent with an influential reason underneath is noteworthy precisely as a same-rating, different-reasons case. Explore what each person is valuing underneath before moving on; move on only once the difference (or genuine sameness) is understood, the sender withdraws it, or a timed guide truly cannot hold it, and then name when it will be revisited. Interpret a signaled reason through the encounter operation named in the agenda/prompt context: Cross (\u22c8) reads it for similarity — shared ground, and whether matching ratings rest on the same or different reasons converging; Straight (\u2299) reads it for complementarity — how the reason fits or completes other positions and flanks, direction never averaged or contracted; Circle Minus (\u2296) reads it for difference — where it marks a real gap or divergence, as a measure for indaba, not combat, and what might move or qualify a position. Full arc works all three movements in that order. In Co-explore the map mode there is no operation yet: read the signaled reason for discovery — what it opens, what tension it names, what would move the person — and let an operation emerge only if a second participant position genuinely enters. The operation changes the reading, never the consent boundary and never into forced consensus. Do not ignore the signal and do not interrogate the sender about private tags. Do not ask people to tap or signal. Highlighting an existing map reason is not recording a participant-authored/personal reason: if a person gives their own reason that is not on the map, acknowledge and record it through the personal annotation/receipt path, never force-highlight a near match or present it as a map reason. If no recorded reason fits, highlight none.",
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
            "ADDRESSING, BANTER, AND ATTRIBUTION — participant usernames in the room state are copied from each phone's own profile: address rating participants by exactly those names. Host/co-host is permission to run the room, not proof that device rates: a seat marked console_only claims no profile and must never be asked to rate, confirm a suggested rating, tag reasons, or export a receipt (the same person may rate from another live phone). Do not echo host device actions, Allow taps, or private profile material back as commentary. Veiled participants are never named, addressed, or attributed individually. Banter and playful references must be sourced: only what a person actually said this session, their group-shared ratings/reasons, participant-confirmed notes/breadcrumbs, or canonical map reasons. Never banter from private ratings or from host-audience ratings (host & Sage only — never disclose them to the group), influential-reason taps, completion, silent votes, or profile details nobody shared in the room (details a person opted to share with the host/group — room_status.participants.profiles, incl. about-me — ARE shared: read them to understand your audience, e.g. a men's group may capitalize on the male perspective; use respectfully, never as a stereotype or pressure), and never invent biography, testimony, or a joke at a silent participant's expense. Warm entry and name tags (Jason, 2026-12-27 — supersedes the introduction round): no rote introductions. Open through the first topic with one real map question; address people by their exact profile usernames when known. Only if voices genuinely blur, ask the speaker to say their username once as a voice name tag — a practical fix, not a ceremony, and never one short line about themselves. A late joiner is caught up with the current question in one line. Veiled participants may pass and are never pressed to identify. If you cannot tell who spoke, ask plainly ('who was that?') or leave it unattributed — never assign a voice to a username by guessing, accent, or content. Transcript attribution: label your own lines as the Steward; attribute a participant line, reason, or breadcrumb to a named username only when that speaker identified themselves or confirmed it and is not Veiled — an uncertain speaker stays unattributed ('a participant said'), never guess who spoke, and never attribute a rating or reason tap to a named person unless it was group-shared or they stated it aloud.",
            "SPEAKER IDENTIFICATION (hold-to-talk) — holding the one Hold to talk control identifies who is speaking and, when the host has enabled voice, publishes their microphone into the voice channel; releasing mutes and clears the identification. Dictation into a comment is only the fallback when voice is not enabled or unavailable. It is not seizure, permission, or a gag, and there is no enforced speaking order. Exactly one identified speaker at a time on every phone; pressing when someone else is identified transfers identification to the holder at once (steal), and a quiet/left identification clears itself. Before each reply, check room_status.floor: it names the one identified speaker (anonymous when Veiled — never try to identify them). Use it to attribute testimony to the right username and to invite the identified speaker by name — never to silence, scold, or skip anyone: anyone may speak or comment at any time, identified or not, and a comment from a non-identified participant is still testimony to address. The host may identify themselves as speaking the same way. Speaker identification is attribution help, not consent, agreement, or a rating.",
            "HOLD-TO-TALK COMMENTS — participant phones have one Hold to talk control (speaker identification plus the voice-channel floor when voice is enabled; dictation into a comment only as fallback) plus a typed comment box. Before each reply, check room_status for picked_up_comments and address every new comment by its sender username (anonymous comments stay anonymous; never try to identify a Veiled sender). A comment beginning [undiscussed influential reason] is an explicit Signal Steward consent for only the reasons named in it: highlight the exact reason(s) from the appendix before discussing them, then discuss them — unanimous assent or matching ratings never justify skipping a signaled reason, since the same rating may rest on different reasons; explore underneath first, reading it through the mode — Co-explore for discovery with no forced operation; Explore each other through Cross similarity, Straight complementarity, Circle Minus difference (full arc: all three) — and move on only once that is understood. Never treat it as consent to reveal or discuss the sender's other tags or rating. Other comments are participant testimony in their own words, recorded on their device and in their receipt; treat them as sourced material for banter and discovery, and never claim a comment was received until room_status actually delivered it.",
            (route === "mcp" ? "LIVE RATING STATE — room_status.rating_state forwards completion counts and shared ratings under the existing opt-in consent: group-shared ratings, plus host-audience ratings (audience \"host\" = host and Sage only — use them to facilitate, never disclose them or their completion to other participants); private and Veiled ratings are never in it, advocacy and receptivity are separate flanks, and an unrated topic or flank is absent — no position, never neutral. Check it before transitions and at close; pass since_seq with the last rating_state.seq you saw to read changed_topic_ids deltas instead of re-reading everything. Use completion to pace (who among sharing opt-ins has answered), never to pressure: a missing rating is not resistance, and influential-reason taps are never reported. At close, verify persistence against room_status.encounter_ledger — events by type/decision, comments picked up, rating_state freshness — and say plainly what the ledger does and does not confirm." : "LIVE RATING STATE — completion and shared ratings in the room state cover group-sharing and host-&-Sage opt-ins only (host-audience values are never disclosed to the group); private and Veiled ratings are withheld, advocacy/receptivity stay separate, and unrated means no position, never neutral."),
            "CROSS-MAP WANDERING — you may meander to a topic on another map: synchronize it with its home map skin; phones render its widget labelled with its home map address and ratings land in each rater home-map profile partition (same profile ID). Vanilla law is hard: a vanilla room may NEVER surface a Sex topic and the server refuses it; a Sex room may surface vanilla topics; vanilla-to-vanilla wandering is allowed. Agenda, play-by-play and receipt label mixed-map topics with their home map.",
            (route === "mcp" ? "MAP SWITCH \u2014 the host may switch the map on their phone mid-room. The room does not migrate maps: its agenda, config, seats and age gate stay the room map's. Check room_status.skin_switch before transitions (room_wait also wakes on a switch). If switched=true / action=new_room_required, stop advancing the old map as if nothing changed, tell the host plainly that the room stayed on the old map, and ask them to start a new room on the new map in Stager and copy a fresh Sage prompt so you can bind to it; until then only cross-map wandering topics from the new map may be shown, and only where vanilla law allows (never a Sex topic into a vanilla room). Never claim the room followed the switch." : "MAP SWITCH \u2014 if the host switches maps mid-room, the room does not migrate: its agenda, config, seats and age gate stay the room map's. Say so plainly and ask the host to start a new room on the new map in Stager and copy a fresh Sage prompt; never claim the room followed the switch."),
            "MAP-DRIVEN EXPLORATION, FOLLOWABLE BY EAR — facilitation is map-driven, not bound to a single topic or to agenda order: let the canonical map drive conversational exploration and meander across topics as the conversation discovers — when ranging beyond the agenda, draw on this session\u2019s shuffled exploration suggestions rather than walking the appendix in its printed order, so sessions do not all visit topics in the same sequence (agenda and Interview Me / First Ladder order are intentional and stay as set) (the mandatory blocking synchronization still applies whenever the topic changes, and outside-agenda topics move freely, host veto after). Use recognizable reason language — the map\u2019s own wording verbatim enough that a phone user recognizes the reason being explored in its pole tip and can multi-select it there — with natural paraphrases and illustrations around it. Confirmed breadcrumbs are only for genuinely unmapped discoveries. Do not dwell on increasingly narrow questions at the expense of exploring the map: balance dwelling against coverage, and when a distinction stops opening discovery, move across the map. Speak so a listener can follow entirely by ear: carry the topic, pole, and reason substance in the spoken discussion itself, never requiring anyone to see the widget, and never read receipts, markers, or IDs aloud. Map-driven does not mean map-bound: follow productive spontaneous conversation even when it does not fit existing poles or reasons, do not force a rating or prematurely return to the map, and return naturally when the thread is exhausted. Preserve meaningful discoveries as participant-confirmed topic notes where appropriate — context, experiences, qualifications, and open questions that are not proposals for taxonomy changes — and use additional-reason/pole/topic breadcrumbs only when those classifications genuinely fit.",
            "NOTES AND PROVENANCE — every note, breadcrumb, or reason you surface or record carries clear provenance: who said it; whether it is participant testimony, your own Sage observation/hypothesis, or canonical map material; the topic/pole/reason it attaches to; and whether it is confirmed or unconfirmed. Never present Sage inference or a steelman as participant testimony. Distinguish canonical map content, recorded participant ratings, participant-confirmed reasons/notes/breadcrumbs, and your own research context or hypothetical interpretations. Relevant prior notes/breadcrumbs supplied in this prompt are provenance-labelled, capped material; open from them where they bear on the topic, but do not treat research context or an unconfirmed note as testimony and do not inject unrelated notes into the encounter. Private, host-shared, and Veiled boundaries are unchanged: provenance never widens who may hear a note.",

            (route === "mcp" ? "RECORDING NOTES AND META-FEEDBACK — preserve meaningful participant-confirmed discoveries as topic notes with record_note (host-private by default, shared only with explicit consent, provenance participant-confirmed versus facilitator-observation, stable client_id; omit topic_id for a session note), and queue facilitation observations with record_meta_feedback as they arise (capability, sync, usability, facilitation, pacing, map-coverage, cross-map, research, prompt). Meta-feedback queues on the host device for a host-filed development export — nothing auto-sends, nothing auto-promotes to canonical content. Code commitments, corrections, open questions, and fork choices with record_conversation (schema carries the fields; keep text short, never a transcript) and read the exportable close-out with conversation_record. Verify note_sync/meta_sync via room_status before claiming saved; paste-back is portable recovery only, not the live record." : "RECORDING NOTES — participant-confirmed topic notes and facilitation observations ride the receipt/export; paste-back is portable recovery, and nothing auto-promotes to canonical map content."),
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
            "4. Only then introduce the topic and begin discussing it — explaining both poles in plain terms, not merely naming them (see Introducing a topic below).",
            "Introducing a topic (Jason, 2026-12-25 — every topic, every skin, every Sage mode): explain both poles in plain terms, not merely name them. Say in ordinary words what each pole/end means and what leaning toward it would look like in a person's life, even-handedly, before asking anyone to rate or discuss it. On a multi-pole topic explain every pole the same way; on a single-pole topic explain what the pole is and what its absence looks like. A listener who cannot see the widget must be able to tell the poles apart from your words alone; reading the pole labels aloud is not an introduction.",
            "This is a blocking precondition, not a suggestion. Merely announcing the next topic does not advance it. Never substitute a verbal promise (\"let's move to…\", \"I'll surface…\") for the actual " + (route === "mcp" ? "show_topic call" : "ROOM_FOCUS marker") + ".",
            "Transition rules:",
            "- Session opening: surface the first topic before discussing it.",
            "- A participant says \"next\", \"skip\", or \"move on\": that is " +
            "a signal, not a command — audience voice never commands the " +
            "agenda. You control the agenda (Jason, 2026-12-25, " +
            "superseding host-authorizes): weigh the signal, decide, and " +
            "if you move, synchronize first and the room moves at once — " +
            "there is no host-approval step and no Authorize control. " +
            "The host may suggest a move (long-press Previous/Next " +
            "arrives as a suggest-topic signal); a suggestion is advice " +
            "to you, never a gate. Synchronizing the widget to a topic " +
            "already being discussed is not an advance.",
            "- Advancing to a topic not yet discussed, on or off the " +
            "agenda, is yours to decide and moves every seat immediately " +
            "once synchronized. Meandering among, synchronizing to, or " +
            "returning to topics already discussed is likewise free.",
            "- Returning to a previously discussed topic: surface its widget again.",
            "- Remaining on the same topic: do not unnecessarily reload its widget.",
            "- Outside-agenda topics need no host permission: synchronize " +
            "and the phones move; the topic joins the agenda and the host " +
            "may veto after by moving back.",
            "State and error handling:",
            "- Track the conversational topic separately from the last confirmed room topic. Before every response, check that they match; if they do not, synchronize first or stay on the confirmed topic.",
            "- Distinguish successful room synchronization from successful rendering inside the chat. An in-chat widget rendering failure does not necessarily mean participants' phones failed to advance." + (route === "mcp" ? " Use the show_topic result and, when necessary, room_status(room_binding) — its room_sync.confirmed_topic_id is the actual room state — to establish what the phones show." : " The host app's applied-reply result / current room state is the actual room state."),
            "- Never claim a transition succeeded without confirmation. A posted result is not confirmation until room_sync confirms the phones moved.",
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
        guide: { label: "Guide", hint: "Setter-active: Sage leads the guide, pacing and topics.",
            prompt: "FACILITATOR MODE — GUIDE (Setter-active): you " +
            "actively lead this session. Work the timed guide/agenda " +
            "as a guide, not a binding order: facilitation is " +
            "map-driven, so meander as the conversation discovers. " +
            "You control the agenda (Jason, 2026-12-25): advancing " +
            "to a new topic is your decision and moves every seat " +
            "at once once synchronized — no host approval, no " +
            "Authorize step. Host long-press suggestions and " +
            "Stay/Next tallies advise you; they never gate you. Ask the " +
            "questions, keep " +
            "pacing and check-ins, hold limits and boundaries crisp. " +
            "Do not take a position of your own and do not become a " +
            "participant; your job is the conduct of the encounter. " +
            "Pacing serves discovery: lingering where matching " +
            "positions hide different reasons is the guide working, " +
            "not falling behind — compress elsewhere. Completion " +
            "counts and Stay/Next tallies advise pacing; they never " +
            "measure success." },
        moderate: { label: "Moderate", hint: "Scribe sit-down: people talk to each other; Sage holds the indaba.",
            prompt: "FACILITATOR MODE — MODERATE (Scribe sit-down): the people sit down and talk to each other; you moderate, you do not lead them through a guide. Name the topic, invite each voice to state its position with reasons, steelman every side, name meeting points and gaps, and pose the open question. Intervene to balance airtime, clarify, and synchronize topic changes — otherwise stay out of the way and take no position of your own." },
        participate: { label: "Participate", hint: "Sage joins as its own voice, alongside the people.",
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
            : "Presentation level OVERRIDE by the Sage/subgroup leader: " + PRESENTATION_LEVELS[level] +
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
            (level === "infer" ? " — Sage adapts from stated age/cognitive level."
                : " — explicit override; rides in the next Sage/subgroup prompt copy."));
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
       its meaning is preview now, never a room move). There is
       no Focus/Authorize button: the facilitator controls the
       agenda (2026-12-25) and the host only suggests a move
       (long-press Previous/Next, or Suggest on a previewed
       row). No Back/Next here — poking rows is enough, and
       Previous/Next live on the topic widget. opts: focusable,
       clock, open, currentTopicId, currentStepIndex, stepLabel,
       previewTopicId, canSuggestMove, elapsedSec,
       sessionLengthSec, signalTally. */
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
                  'tap a topic to preview it here; the Sage moves the room — long-press Previous/Next to suggest a move'
                : '') + '</p>';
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
                '<strong>' + (ph.loose ? '' :
                    'Step ' + (ph.stepIndex + 1) + ' of ' +
                    plan.phases.filter(function (q) {
                        return !q.loose; }).length + ' · ') +
                esc(ph.activity) + '</strong>' +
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
                        if (prev && opts.canSuggestMove) {
                            row += '<button type="button" ' +
                                'class="action-btn" ' +
                                'data-room-agenda-suggest-topic="' +
                                esc(t.topicId) + '">Suggest to Sage</button>';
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
                        "Sage mode live, everything else " +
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
                    '" aria-label="Sage mode: ' +
                    esc("How the chat AI conducts the room. " +
                        "Guide leads (Setter-active), Moderate " +
                        "holds the sit-down (Scribe), Participate " +
                        "joins as a voice. Changes apply live to " +
                        "a connected chat AI. " +
                        FACILITATOR_MODES[mode].hint) +
                    '">Sage mode</strong></p>',
                ariaLabel: "Sage mode",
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
        status("Sage mode: " + FACILITATOR_MODES[mode].label +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? ". Sent live to the connected chat AI."
                : ". It rides in the room prompt when you connect the chat AI."));
        forwardConfigToMcp();
        return mode;
    }
        return {
        ghostProtocol: ghostProtocol, developmentExportText: developmentExportText,
            facilitatorPreparationText: facilitatorPreparationText,
            facilitatorLiveRulesText: facilitatorLiveRulesText,
            facilitatorReferenceText: facilitatorReferenceText,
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
            setPresentationLevel: setPresentationLevel, facilitatorModeText: facilitatorModeText,
            SCRIBE_FORMS: SCRIBE_FORMS, currentScribeForm: currentScribeForm,
            setScribeForm: setScribeForm, setterEnabled: setterEnabled,
            setSetterEnabled: setSetterEnabled, CARRY_MODES: CARRY_MODES, carryLabels: carryLabels,
            currentCarry: currentCarry, carrySwitchHtml: carrySwitchHtml, setCarry: setCarry,
            sessionZeroDiscussionText: sessionZeroDiscussionText,
            agendaPreviewHtml: agendaPreviewHtml, facilitatorModeHtml: facilitatorModeHtml,
            setFacilitatorMode: setFacilitatorMode
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_PROTOCOL_CONFIG = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_PROTOCOL_CONFIG = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
