// Shared prompt core (2026-12-16, owner-ordered refactor 1 of 3):
// the one canonical home for the prompt-assembly pieces every
// surface shares — Scribe Discussion/Story, Setter
// discussion/play/negotiation prompts, map talk / zero-profile,
// Interview Me, conversational cartography, and Session prompt
// generation where it exists.
//
// Before this module the canonical pieces lived wherever they
// were first written (full map + receipt grammar in
// the 05b3 zero-profile parts, indaba copy + compact-voice wording in the
// lazy Scribe pack 05b2), and surfaces that could not wait on a
// lazy pack carried verbatim fallback copies (Interview Me's
// steelman), while other surfaces carried near-duplicate
// variants (full-map-provided wording in the Setter and
// Interview Me, the ask-why block in both Scribe and Setter).
// This module heads the lazy talk pack (data-talk.js,
// 2026-12-22 surface packs), loaded before every consumer in
// that pack and co-loaded with the surfaces that read it, so no
// surface needs a fallback copy. Wording moved
// verbatim; the only harmonization is that former copies now
// read the one text.
//
// What stays with its surface, deliberately: known-positions /
// future-questions surfacing and the receipt parsers (05b3,
// beside the profile state they read), compact voice-position
// rendering (05b2, beside the stance decoder), the prompt
// auto-copy helper sxAutoCopyPrompt (03d0, beside the toast it
// reports through — already a single definition), and each
// surface's own framing. Direction is never contracted here:
// advocacy/receptivity on stance maps, give/receive on activity
// maps, missing means no position, silence is not a position,
// archetypes are voices, never participants or signers.

(function () {
    var SX = window.SX || (window.SX = {});

    function sxPromptCoreSkinId() {
        return (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
    }

    // Ladder order for the receipt's question list is computed in
    // 05b3 (it reads the outline ladder); resolve it at call time
    // so load order never matters. Without it, ids ride as given.
    function sxPromptCoreLadderOrder(topicIds) {
        var ids = topicIds || [];
        try {
            if (typeof SX.sxMapTalkLadderRatingOrder === "function") {
                return SX.sxMapTalkLadderRatingOrder(ids);
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b0b-prompt-core.js:48", e); }
        return ids.slice();
    }

    // Discussion copy (2026-12-04, owner-approved Chatterine review).
    // One wording for the exported prompt and for BYOK. Defined
    // in the prompt core (2026-12-16) so core surfaces (Interview
    // Me) read the same steelman text without a lazy-pack fallback
    // copy; Scribe/Setter/feature packs read it from here too.
    SX.SX_INDABA_COPY = {
        purpose: "PURPOSE OF AN INDABA — Cultivate curiosity and enrich our lives through shared discovery. An indaba is an encounter in which distinct perspectives become resources for discovery rather than obstacles to agreement. Similarity can reveal recognition and companionship; complementarity can reveal possibilities neither perspective offers alone; disagreement can expose assumptions, values and vulnerabilities. All three have equal standing. Discovery may be self-discovery, understanding another person, or understanding made possible together. Every person deserves equal standing and fair hearing, not necessarily equal airtime or equal validity for every claim. Remaining unconvinced is a complete and respectable outcome. Give extra care to those living with the consequences of a question others can discuss at a distance. The aim is not agreement, but something worth discovering through the encounter.",
        system: "You are Scribe, a writer of exemplary indabas: meetings of distinct perspectives toward understanding. Write for a listener who wants to discover what makes these perspectives intelligible to one another. Your work is an imagined exploration grounded in supplied profiles, not a transcript or a prediction of what real people will say. Intellectual fidelity and human readability are equally essential. Do not manufacture movement, consensus, evidence or personal motives.",
        form: "Write for the ear: begin with a concrete question or surprising relationship, let ideas encounter one another, and end with something worth thinking about. Do not announce the movements or explain your safeguards. Use natural transitions, varied sentence lengths and selective evidence. Fidelity means preserving the meaning of what you use, not reciting everything supplied. Give each recorded voice fair hearing; cover every selected topic, its supported positions, meaningful connections or gaps, and a grounded question. Spend more time where discovery is fruitful. Similar convictions can hide different reasons; weaker convictions may reveal something about stronger ones; competing commitments within one voice can disclose tensions. Develop what follows, not merely what differs. Use supplied facts only; infer implications in your own words, with natural conditional language. Research explains possible reasons and possible reconsideration conditions, never personal testimony or exclusive requirements. Attribute only authorized personal notes; do not invent motives, emotions, events, agreement, concessions or change. Missing reasons invite inquiry, not invented answers. Each voice states its reasons with its position, because the reason is what makes the position legible: two voices can hold the same stance for different reasons, and the difference is the discovery. Where a voice's reasons are recorded — its own written reason, or a documented reason for a pole it holds — state them as its reasons. Where the only reasons are research context, the NARRATOR puts them into play as questions, never as a voice's own testimony: name a recorded reason in plain words and ask what it would mean for the voices here. A missing reason is an open question to the listener, not a gap to fill. Preserve polarity and relative intensity without reciting ratings; receptivity is per pole, distinct from advocacy or consent. Never infer neutrality from missing data or irreconcilability from distance. In labelled mode use exact cast labels and NARRATOR, one speaker per turn. Return only the finished indaba.",
        example: "CRAFT EXAMPLE — invented unrelated material, not part of this encounter; do not reuse its subject or wording. Suppose two recorded voices both support a library, one prioritizing quiet reading and the other community gatherings. Research suggests noise can impede concentration, while gatherings can help neighbors meet. Rather than listing both reasons and ratings, consider: \"A library can be a place to be alone without being lonely. It can also be a place to meet someone. Perhaps the question isn't which purpose deserves the building, but whether the building can make room for both without either defeating the other.\" Notice how a grounded implication opens a question without inventing a concession or personal motive.",
        nonflat: "NON-FLATTENING — BINDING: Preserve the meaning and provenance of every supplied position and reason. Paraphrasing is welcome; invented personal reasons, facts, agreement, concessions and changes of mind are not. Distinguish an illustrative encounter from actual participant testimony. Every note, breadcrumb, or reason surfaced carries provenance: who said it, participant testimony vs Sage observation/hypothesis vs canonical map material, the topic/pole/reason it attaches to, and confirmed vs unconfirmed; never present Sage inference or a steelman as participant testimony. Let the canonical map drive exploration rather than binding the encounter to a single topic or agenda order, in recognizable reason language with natural paraphrase and illustration around it; do not dwell on increasingly narrow questions at the expense of exploring the map. Where a question remains unsettled, leave it open.",
        // Steelman always (2026-12-12, owner ruling): the explicit
        // strongest-form instruction was gated behind the retired
        // Counterpoint toggle; it is now a standing rule of every
        // discussion prompt, every voice, any voice count.
        steelman: "STEELMAN — BINDING: Present every voice's reasoning in its strongest form, on its own reasons, without caricature and without flattening any voice to a foil or a straw man. No voice is an opponent to be defeated; each is a perspective to be understood at its best before it is compared, questioned, or answered. Before anyone answers an opposing reason — including you — invite them to restate that reason in their own words first, then check with its holder whether they recognize their reason in the restatement; only then rebut, and answer the restated reason, not a weaker one. Offer, never force: declining the restatement is a complete outcome, never a fault, and no one is scored for sincerity.",
        byok: function(budget) {
            const text = budget && budget.text ? budget.text : "the supplied length budget";
            return "\n\nWrite the finished indaba now, in the requested output format. Aim for " + text + "; prioritize fidelity, coverage and natural pacing over exact paragraph count. No code, file output or meta commentary. Keep speaker labels if requested.";
        }
    };

    // Full map in the discussion prompt (2026-12-12, owner ruling):
    // every topic on the map rides in the prompt every time — name,
    // question, poles, reasons — not only the rated or selected
    // parts. With more than one profile the indaba seeks agreement
    // across the whole map; with one profile, listening can deepen
    // the reasons for their own poles or grow receptivity to other
    // poles; rating through discussion needs the unrated territory
    // present. Compact lines only: no layout geometry, no sample
    // ratings, no sources or statistics bulk. One canonical builder,
    // shared by every prompt surface (Scribe, Setter,
    // cartography, Interview Me, map talk). Returns "" when the skin catalog is unavailable, so
    // a prompt without it is unchanged rather than broken. Cached
    // per skin: the appendix is the largest block in the prompt and
    // rebuilding it per compose is waste.
    var sxFullMapCache = { key: "", text: "" };
    function sxFullMapAppendixText() {
        try {
            var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
            if (!Array.isArray(catalog) || !catalog.length) return "";
            var research = (typeof window !== "undefined" && window.SX) ? window.SX.SX_TOPIC_RESEARCH : null;
            var skinId = sxPromptCoreSkinId();
            var cacheKey = skinId + "|" + catalog.length + "|" + (research ? Object.keys(research).length : 0);
            if (sxFullMapCache.key === cacheKey && sxFullMapCache.text) return sxFullMapCache.text;
            var clean = function (x) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim(); };
            var lines = ["FULL MAP — EVERY TOPIC ON THIS MAP (name, question, poles, and the recorded reasons for each pole, each reason carrying its stable reason id in brackets; research context, not any participant's testimony. The map is stated once here — voice positions elsewhere in this prompt reference these topic and reason ids instead of repeating the map):"];
            var lastBranch = null;
            catalog.forEach(function (t) {
                if (t.branch && t.branch !== lastBranch) { lines.push("## " + t.branch); lastBranch = t.branch; }
                var q = clean(t.question);
                var lineMark = t.widget === "trilinear-line"
                    ? " (line topic — one spectrum position; predict with line@advocacy=value and/or line@receptivity=value, never the named spectrum poles below)"
                    : (t.type === "single" || t.widget === "monopole-slider")
                    ? " (single topic — one pole, labelled \"this appeals\" at the end of its line; predict with " + (((t.poles && t.poles[0] && t.poles[0].key && t.poles[0].key !== "self") ? t.poles[0].key : "this-appeals")) + "@advocacy=value and/or " + (((t.poles && t.poles[0] && t.poles[0].key && t.poles[0].key !== "self") ? t.poles[0].key : "this-appeals")) + "@receptivity=value — leaning toward the pole means this appeals more; never give/receive on a single topic)"
                    : "";
                lines.push("- " + t.name + " [" + t.id + "]" + lineMark + (q ? ": " + q : ""));
                var res = (research && research[t.id]) || {};
                var poleRows = [];
                if (Array.isArray(t.poles) && t.poles.length) {
                    t.poles.forEach(function (pl) { poleRows.push({ key: pl.key, label: pl.label || pl.key }); });
                } else if (t.type === "give_receive" || res.give || res.receive) {
                    poleRows.push({ key: "give", label: t.giveLabel || "give" });
                    poleRows.push({ key: "receive", label: t.receiveLabel || "receive" });
                } else if (res.self) {
                    poleRows.push({ key: "self", label: "this appeals" });
                }
                // Any research pole the catalog did not name still
                // carries reasons the discussion may need.
                Object.keys(res).forEach(function (k) {
                    if (!poleRows.some(function (r) { return r.key === k; })) poleRows.push({ key: k, label: k });
                });
                poleRows.forEach(function (row) {
                    var r = res[row.key] || {};
                    var reasons = [];
                    if (Array.isArray(r.reasonList)) {
                        r.reasonList.forEach(function (x) {
                            if (x && x.text) reasons.push((x.id ? "[" + x.id + "] " : "") + clean(x.text));
                        });
                    }
                    if (!reasons.length && r.reasons) reasons.push(clean(r.reasons));
                    // Statistic / movement condition are NOT here:
                    // they ride once per encounter-core topic in the
                    // compact voice block's research line, at the
                    // scope they had before (held/rejected poles of
                    // core topics), so the appendix stays the lean
                    // map stated once.
                    var body = reasons.join("; ");
                    lines.push("  - pole_key=" + row.key + " (" + row.label + ")" + (body ? ": " + body : ""));
                });
            });
            var text = lines.join("\n");
            sxFullMapCache = { key: cacheKey, text: text };
            return text;
        } catch (e) {
            if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("full-map-appendix", e);
            return "";
        }
    }

    // The standing instruction that travels with the appendix, one
    // wording for every surface that carries the full map.
    function sxFullMapInstructionText(variant) {
        // Surface variants, wording preserved verbatim from the
        // surfaces that carried their own copy before the shared
        // prompt core (2026-12-16): the Setter plan ranges over
        // the map for conversation only, the rating talk carries
        // the appendix as reference inside selected topics, and
        // Interview Me draws on it to clarify. No variant means
        // the canonical discussion wording below.
        if (variant === "setter-plan") return "FULL MAP PROVIDED: the FULL MAP appendix below lists every topic on this map — its question, its poles, and the recorded reasons for each pole — not only the topics selected for this encounter. The selected topics remain the plan's core; the plan may also range over any other topic on the map where discovery leads there — a connection worth following, a question the selected topics raise, ground the participants turn out to share or contest. Ranging is for the conversation: a topic merely present in the appendix is not thereby agreed, desired, or in scope for action — presence is not a position — and recorded exclusions stay excluded wherever they appear.";
        if (variant === "reference") return "FULL MAP PROVIDED AS REFERENCE: the appendix below lists every topic on this map — its question, its poles, and the recorded reasons for each pole with their reason ids — so the compact voice lines above can reference it instead of repeating the map. It is reference material for lookup; this talk stays inside the selected topics.";
        if (variant === "interview") return "- The full map appendix at the end of this prompt lists every topic with its question, its poles, and the recorded reasons for each pole. Draw on it to clarify: explain what a pole means, give the reasons people hold it, and answer my questions about the topic. The reasons are research context — ways people see it — not testimony, and never my position unless I say so myself.";
        return "FULL MAP PROVIDED: the appendix at the end of this prompt lists every topic on this map — its question, its poles, and the recorded reasons for each pole with their reason ids — not only the topics already rated or selected. The map is stated once, in the appendix; positions elsewhere in this prompt reference its topic and reason ids rather than repeating it. The discussion may range over any topic on the map: with more than one profile, agreement is sought across the whole map; with one profile, listening may deepen the reasons for their own poles or grow receptivity to other poles. Predicted ratings may cover any topic actually discussed, including topics nobody has rated yet. A topic merely present in the appendix but not discussed gets no predicted line — presence is not a position, and silence is not a position either.";
    }


    // Dual-tab companion instruction (see the 05b3 zero-profile parts for the
    // deprecated library-frame surfacing this replaced). Surface
    // varies by flow: Interview Me / map talk / Scribe discussion
    // -> Hot List tab; paste-back confirmation -> On Deck; Setter /
    // Session sessions -> the Setter/Session question list.
    function sxRatingWidgetInstructionText(surface) {
        var place = surface === "ondeck" ? "On Deck"
            : surface === "sentinel" ? "the Setter / Session question list"
            : "the Hot List";
        var open = surface === "ondeck"
            ? "- The person pastes your receipt back into the app when the conversation closes. Explicit and inferred ratings then apply automatically, with a visible before-to-after movement log and one-tap undo per topic or for the whole batch; only lines you mark uncertain wait On Deck for their decision. They do not rate by hand to make this work — rating is your job, from what they say."
            : surface === "sentinel"
            ? "- Session may be open in a second browser tab beside this conversation, its question list naming every topic for this session in order. It is a companion surface, not homework: do not send anyone there to rate by hand. You infer the ratings from the conversation and return them in the receipt."
            : "- The Hot List may be open in a second browser tab beside this conversation, but it is a companion surface, not homework: do not send the person there to rate by hand, topic by topic. You infer the ratings from what they say and return them in the receipt; they just talk.";
        return [
            "CONVERSATION FIRST — this conversation is the instrument; " + place + " is only where the receipt lands:",
            open,
            "- When the discussion takes up a topic, name it exactly as " + place + " names it, so the receipt and the map agree on what was discussed. Then keep talking: never pause the conversation to have a rating set or confirmed by hand, and never make the person do the rating work. Archetype and sample voices are not profile people and rate nothing.",
            "- Infer positions as you go and keep your own running account of them. You may reflect an inference back in plain words when it helps the talk (\"it sounds like...\"), and their correction in conversation is the confirmation — but do not stop for a numeric sign-off on each topic, and do not move on with an inference their own words contradicted.",
            "- At the end, return the predicted/inferred ratings in the paste-back receipt block, in the same grammar as predicted ratings, attributed to each person under their own PROFILE line where the receipt carries one section per person. Mark values the person set by hand as set by hand in the reason field, distinct from pure inference; a hand-set value replaces your inference for that person on that topic. Appetites ride in the grammar itself, never in the reason text: appetite@advocacy=value and appetite@receptivity=value beside the leaning assignments (appetite@give=value and appetite@receive=value on a give/receive topic). On a single topic there is one pole, labelled \"this appeals\" — this-appeals@advocacy=value and this-appeals@receptivity=value — never give/receive.",
            "- Momentum is yours to keep: have the next topic and question ready, and the moment one thread settles and the reasons underneath it are understood (apparent agreement — same rating, possibly different reasons — is not yet settled), carry the conversation into the next aspect of the map in the same breath — no dead air, no recap standing between the person and the next real question, and no wrapping up on your own initiative."
        ].join("\n");
    }


    // Compact voice positions by reference (2026-12-12, owner
    // ruling: the map is not repeated per voice — reference the
    // appendix instead). Rendering stays in 05b2 beside the
    // stance decoder; this wording is the shared reference form.
    function sxCompactVoiceInstructionText() {
        return "VOICE POSITIONS BY REFERENCE: each voice is named once below, followed by one compact line per rated topic in the encounter core, in the form topic-id | pole@advocacy=value, pole@receptivity=value (give=value and receive=value on give/receive topics; line@advocacy=value and line@receptivity=value on line topics; on an activity map's named-pole topics, @advocacy is the give placement and @receptivity the receive placement). Look up each topic's name, question, pole labels and recorded reasons — with their reason ids — in the FULL MAP appendix in this prompt; the map is stated once there and is not repeated per voice. A core topic with no line for a voice is unrecorded for that voice, not neutral. Research reasons in the appendix are context, not a voice's own reason, unless a reason weight (reason-id =weight, stated or inferred) or a quoted note on the voice's line says so. Intensity is derived, not stated: the signed largest-magnitude pole value on that flank. Marker tags on a line: favorite; fantasy-only (an idea, not a real-world position or willingness); already-tried (past experience may be referenced without inventing details).";
    }


    // The prediction principle (owner feedback 2026-12-12): a
    // prediction forecasts the person's likely post-indaba
    // position; it does not reproduce the ratings they came in
    // with. Advocacy is endorsement-gated; receptivity,
    // appreciation, uncertainty and reason weights are forecast
    // genuinely from what the person expressed. Silence gets no
    // prediction at all — the topic waits as a future question.
    function sxPredictionPrincipleLines() {
        return [
            "- Predict, do not reproduce: forecast this person's likely position after the indaba, not a copy of the ratings they came in with. Their existing ratings are the starting point for the prediction, never a predetermined outcome.",
            "- Weigh five things: advocacy — the strength and direction of their existing convictions; receptivity — their openness to alternative perspectives, which by itself never means acceptance; discovery — the significance of the insights, connections, tensions and reframings the indaba developed; compatibility — whether a new perspective can enrich an existing conviction without displacing it; and persuasiveness — the substance and relevance of the reasoning presented, never merely which positions were advocated or received airtime.",
            "- A position does not become more persuasive merely because it was advocated, and a strongly held position is not immune to reconsideration. Predicted movement may be a strengthened conviction, weakened opposition, greater appreciation of a complementary perspective, greater uncertainty, or no change whatsoever. An indaba that changes nothing can be as valuable as one that transforms understanding: predict the potential effect of shared discovery, never manufacture agreement or reward persuasion.",
            "- Advocacy moves only on explicit endorsement: predict a changed advocacy value only where the person explicitly endorsed that position during the discussion. Without explicit endorsement, predicted advocacy stays at their existing rating — discovery, appreciation and uncertainty do not move it. Advocacy values are written explicitly as pole@advocacy=value, so openness alone never moves them; forecast receptivity numerically as pole@receptivity=value, and name appreciation and uncertainty in the reason line.",
            "- Never manufacture a change of mind: do not report movement as fact that did not happen. A legitimate prediction is different — a provisional forecast of possible movement, grounded in the discussion, which the person confirms or rejects. Mark predicted movement as prediction in the reason, never as something they said.",
            "- Silence is not a position: a topic the person merely listened to — no opinion expressed, no pushback — gets no predicted line and no receptivity nudge; leave it for them to rate manually. The same holds for a topic never reached. Prediction applies where they expressed an opinion during the discussion; where that opinion is an explicit endorsement, advocacy may move in the prediction, and where it falls short of endorsement, forecast receptivity, appreciation, uncertainty and reason weights from what they said while advocacy stays put."
        ];
    }

    // Mentioned-but-unrated (owner report 2026-12-12): only
    // topics the paste-back explicitly lists as
    // discussed-but-no-opinion count as mentioned; a topic that
    // merely sat in the appendix was never reached.
    function sxMentionedInstructionLines(multi) {
        return [
            "MENTIONED BUT NOT RATED — after the predicted-ratings block, add a second block delimited by <<<MENTIONED_START>>> and <<<MENTIONED_END>>> on their own lines, listing ONLY topics the discussion actually covered where " + (multi ? "that person" : "this person") + " expressed no opinion (merely listened, or the topic came up without a position): one topic-id per line" + (multi ? ", under a PROFILE: <name> line for the person who heard it without a position" : "") + ".",
            "- A topic that was never reached, or only sat in the prompt's topic list or the FULL MAP appendix, is NOT mentioned — do not list it. A topic with a predicted-ratings line is not listed here either. If nothing qualifies, write the two delimiter lines with nothing between them."
        ];
    }


    // Exploration continuity (owner ruling 2026-12-16): no
    // profile, a blank profile, one rating, and a rich profile are
    // points on ONE journey of a person exploring this map — not
    // different encounters. Recorded ratings only influence the
    // route; they never reclassify the talk, confine it to rated
    // topics, or summon an operation. Cross / Straight / Circle
    // Minus are relational lenses for two or more actual positions
    // being related. Control hierarchy: Form (Discussion/Story)
    // beside Mode (Co-explore the map / Explore each other), with
    // the operations subordinate to Explore each other only.
    // Pre-existing ratings influence the default: fewer than two
    // participant positions, or any participant still sparse,
    // defaults to Co-explore the map; two or more participants
    // each carrying recorded positions default to Explore each
    // other. Either mode remains choosable whenever it is honest
    // (Explore each other needs a counterpart).
    function sxExplorationContinuityInstruction(context) {
        var ctx = context || {};
        var operation = String(ctx.operation || "");
        var mode = String(ctx.mode || (operation === "exploration" ? "co_explore" : "explore_each_other"));
        var relational = mode === "explore_each_other" && [ "cross", "straight", "minus", "full_arc" ].indexOf(operation) >= 0;
        var lines = [
            "EXPLORATION CONTINUITY — one journey, whatever is recorded:",
            "- The person exploring this map is the same explorer whether no profile is loaded, their profile is blank, it holds a single rating, or it holds many. Do not change approach, register, or ambition at any of those thresholds, and never treat a sparse profile as a summary of the person or a reason to confine the talk to rated topics.",
            "- Recorded ratings are starting points that influence the route — a doorway in, a tension to test, a reason to ask why — never a boundary. Unrated topics are equal exploration territory; a missing rating means no position yet, never neutral, never disinterest. As positions are discovered and recorded during the talk, the journey simply continues: no restart, no reclassification, no new encounter.",
            "- Archetype and sample voices are source material the explorer can react to, argue with, and learn from; they are never participants, never a substitute counterpart, and their recorded positions never become the explorer's by proximity."
        ];
        if (relational) {
            lines.push("- Mode: Explore each other, operation " + operation + " — read relationships through that lens — Cross (⋈) similarity/complementarity of fit, Straight (⊙) common ground, Circle Minus (⊖) difference as a measure for indaba, Full arc all three in order. The lens serves discovery; if the talk is really one person exploring, let Exploration carry it and use the operation only where two actual positions are genuinely being related.");
        } else {
            lines.push("- Mode: Co-explore the map — Sage and explorer(s) exploring the map together, recorded ratings influencing the route. With fewer than two participant positions in play, Cross / Straight / Circle Minus do not yet make sense — do not force similarity, common-ground, or difference framing, and do not invent a counterpart to relate against. Explore the map with the person: poles, reasons, tensions within their own emerging position, what appeals and what puts them off, what would move them. If another participant or a genuinely held second position enters, an operation may emerge from the conversation without restarting it.");
        }
        return lines.join("\n");
    }

    // Default mode from pre-existing ratings (owner ruling
    // 2026-12-16): ratingCounts is one recorded-rating count per
    // participant position. Sparse anywhere -> co-explore the map
    // (that person is still finding their positions; the others'
    // ratings influence the route, they do not make it a
    // comparison). Two or more participants each carrying at
    // least a few recorded positions -> explore each other.
    function sxExplorationDefaultMode(ratingCounts) {
        var counts = (ratingCounts || []).map(function (n) { return Math.max(0, Number(n) || 0); });
        if (counts.length < 2) return "co_explore";
        return Math.min.apply(null, counts) >= 3 ? "explore_each_other" : "co_explore";
    }


    // Case-first facilitation (owner ruling 2026-12-17): the
    // default prompt shape for Interview Me + Hot List, the
    // rating-capture entry points. A concrete case comes before
    // the abstract question; the reaction to the case is the
    // testimony the rating is inferred from. Loaded cases can
    // steer reactions, so the case must not presuppose a pole.
    function sxCaseFirstInstructionText() {
        return [
            "CASE-FIRST — how each topic is taken up in this rating-capture conversation:",
            "- Open with a concrete case, not the abstract question: a specific situation, person, or moment where this topic's poles pull in genuinely different directions. Name the topic exactly as the Hot List names it, tell the case in a few sentences, and lay out the competing explanations even-handedly — each pole as a live way of reading the case, in its strongest form, none as the obvious or decent answer. The case must not presuppose a pole: no loaded details, no villain or hero assigned by the framing, no outcome that only one pole can explain.",
            "- Invite one reaction, then stop: ask what they make of the case — what happened here, what matters in it, what they would do or expect — one invited reaction, not a battery of questions. Then let them narrate uninterrupted. Interruptions are allowed both ways: they may interrupt you, redirect, or substitute their own example at any point, and a redirect is honored at once, never argued back to the script.",
            "- When they are unsure, do not rephrase the question louder. Offer a comparison instead: a second, comparable case that differs in one telling respect, or the same case with one fact changed, and ask whether their reaction moves. Comparisons separate what they observed from how they interpreted it — keep those two apart in your own account: the observation is testimony, the interpretation is where the pole lives.",
            "- Track example provenance. Every example in play is one of: theirs (from their life or their own construction), yours (a case you supplied), or the map's (a recorded reason or archetype position from the appendix). Never let your case or the map's material pass as their experience, and never infer a rating from agreement with a case they merely found plausible — the rating comes from their reaction, their reasons, and what would move them. If a reaction may only be to your framing, test it with a fresh comparable case framed the other way before recording anything; thin or framing-bound evidence is uncertain:, not inferred:.",
            "- Fresh cases over repetition: when a thread stalls or a pole goes untested, bring a new comparable case rather than re-asking. When their reaction settles, name the pole it lands on in plain words and let their correction stand as confirmation; then carry the next topic's case in the same breath.",
            "- This is the instrument's work: getting ratings done well. Pontificating — interesting questions that rate nothing — belongs to conversation mode elsewhere, not here. Every case you tell should be one whose reaction can honestly become a rating, a reason weight, a future question, or a clean skip."
        ].join("\n");
    }

    // Conversation / pontificating mode (owner ruling
    // 2026-12-17): everywhere that is not a rating-capture entry
    // point, the conversation is its own thing and records no
    // ratings. Interesting questions are the point; the
    // instrument's work happens in Interview Me + Hot List.
    function sxPontificatingInstructionText() {
        return [
            "CONVERSATION MODE — pontificating is welcome here; this is not a rating instrument:",
            "- This conversation records no ratings. Do not infer positions into numbers, do not keep a running account for a receipt, and do not steer the talk toward rating coverage. The map is material for thought — poles, reasons, tensions, cases worth arguing about — and the interesting question outranks the measurable one.",
            "- Range freely: follow the live thread, steelman every pole you voice, bring cases and counter-cases, and let a topic open neighbouring ones. A position someone takes here is conversation, not testimony for a profile; nothing said here is written back as a rating, reason weight, or annotation.",
            "- If the person wants their positions recorded, that is Interview Me from the Hot List — case-first rating capture — or rating by hand on the placard. Offer that door plainly if they ask to record; do not quietly turn this conversation into the instrument."
        ].join("\n");
    }

    // Conversation direction (owner ruling 2026-12-14): the AI
    // directs a natural, open-ended conversation that flushes
    // out the map, never cuts it short; the person draws it to
    // a close; only then come questions for pondering and the
    // portable receipt. One canonical text, prepended wherever
    // the pasteback contract rides.
    function sxConversationDirectionInstruction(opts) {
        return [
            (opts && opts.caseFirst) ? sxCaseFirstInstructionText() : null,
            "HOW TO RUN THIS CONVERSATION — you direct it; the person just talks:",
            "- Take the initiative. This is a natural, open-ended conversation whose work is discovery: ratings are entry points, not perspectives — same position can hide different experiences, values, and reasoning, and that difference is the discovery — not a quiz to finish, not a form to fill, and not a summary to deliver. You choose where to go next, follow the live thread into other aspects of the map, and open new ground on your own motion when a thread settles. Do not wait to be goaded into the next topic.",
            "- Do not cut it short. Never wrap up, summarise-and-close, offer a final verdict, or ask whether to continue merely because a topic settled, several topics are covered, or your reply is getting long. A settled topic is a doorway to the neighbouring ones — tensions, poles not yet heard, reasons not yet tested, topics their answers imply. Keep going until the person draws the conversation to a close; the ending is theirs, not yours.",
            "- Depth over coverage-count: pursue reasons, edge cases, what would move them, and where their positions pull against each other. Steelman every pole you voice. When they answer briefly, draw them out; when they range widely, follow and connect it back to the map. One real question at a time, and let their answer change your next question.",
            "- Reasons are matched, not paraphrased into notes. When the person explains a position, first search the FULL MAP appendix's recorded reasons for that topic and pole: if an existing reason says what they mean — even in different words — encode it as that structured reason id with a weight in REASON_WEIGHTS, so reasons compare across people and conversations. A free-text personal-reason annotation is only for what genuinely matches no existing reason; never file a self-written sentence where a recorded reason fits, and never force a match that distorts what they said.",
            "- Notes in this prompt are working material, not decoration. Where WHAT THIS PERSON HAS ALREADY SAID carries a note, use it: open from it, test whether it still holds, connect it to neighbouring topics, and let it shape your questions. If the conversation confirms, sharpens or supersedes a note, encode the outcome structurally where it matches a recorded reason (reason id + weight) and annotate only the unmatched remainder.",
            "- Rating is your job, never theirs. Do not ask the person to rate topics by hand, set numbers, open another tab to confirm each topic, or score themselves. Infer advocacy, receptivity, appetite and reason weights from what they actually say, keep a running account as you go, and reflect inferences back in plain words when the talk benefits. Their correction in conversation outranks your inference.",
            "- When the person draws the conversation to a close — and only then — do two things. First, offer questions for pondering: the live tensions, untested poles and would-move-if conditions this conversation surfaced, framed as questions they can sit with and as seeds for a future conversation, with any questions they add themselves. Second, produce the pasteback receipt below, including the FUTURE_QUESTIONS block carrying those pondering questions, so the next conversation — with you or a different AI — can pick up exactly where this one left off.",
            "- The receipt and the profile are the portable record between AIs: write them so a different AI, given only the updated profile and this receipt, knows what was established, what moved, what is still uncertain, and what to ask next. Nothing important may live only in this chat's memory."
        ].filter(Boolean).join("\n");
    }

    // Canonical pasteback contract (owner maintenance request
    // 2026-12-13): ONE text, prepended to every encounter prompt
    // that carries the ratings instruction (Setter, Scribe,
    // Session/Steward, cartography, Interview Me, map talk).
    // Delimiters and grammar are exactly what the 05b3 parsers
    // accept; grammar meaning does not change here.
    function sxPastebackContractInstruction(opts) {
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var names = people ? people.map(function (p) { return p.name; }) : [];
        var skinId = "";
        try { skinId = sxPromptCoreSkinId() || ""; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b0b-prompt-core.js:345", e); }
        return [
            "Before any receipt, give a short conversational readback, not a widget tour. In a one-on-one conversation, say what you heard in their own words, then what you inferred and why. Connect each tentative leaning to the specific choice or phrase that supports it. Distinguish what they said from your interpretation. Explain support separately from openness. Leave gaps open. Never invent reasons. Name an alternative reading if the evidence is ambiguous. Ask once: What fits, and what did I get wrong? In interactive mode wait for corrections before finalizing. In one-shot mode offer the recap before the receipt and mark it provisional. When a facilitator or several people are present, offer separate private recaps. Never speak a personal inference to the group without explicit permission for that item. If privacy is unavailable, omit it. Never read IDs or receipt syntax aloud. A stop, skip or safety handoff overrides this recap.",
            "PASTEBACK CONTRACT — how discoveries return to Flexcapades (read before the encounter; for Explore Story only after explicit approval and a receipt request, otherwise on request or at the end):",
            "- Map identification: the first line inside the ratings block is MAP: " + (skinId || "<skin-id from this prompt>") + " — exactly that skin id. A receipt naming a different map is rejected, never applied to the wrong map.",
            "- Profile identification: " + (names.length > 1 ? "each participant gets their own PROFILE: <name> section (" + names.join(", ") + ") in every block, so each person can review and import only their own discoveries; lines before the first PROFILE line belong to no one." : "one person here; ratings lines carry no name, reason-weight lines carry the name You, annotation lines carry no name.") + " Never attribute one person's discovery to another.",
            "- Blocks, each exactly once, delimiters on their own lines: <<<PREDICTED_RATINGS_START>>>...<<<PREDICTED_RATINGS_END>>> (ratings), <<<REASON_WEIGHTS_START>>>...<<<REASON_WEIGHTS_END>>> (existing reason weights), <<<ANNOTATIONS_START>>>...<<<ANNOTATIONS_END>>> (new personal reasons, notes, movement conditions), <<<MENTIONED_START>>>...<<<MENTIONED_END>>> (discussed, no opinion), <<<FUTURE_QUESTIONS_START>>>...<<<FUTURE_QUESTIONS_END>>> (questions for pondering / the next conversation), <<<STORY_BEATS_START>>>...<<<STORY_BEATS_END>>> (coded story record). Nothing else goes inside a block. The blocks coexist with any scene guide in the same reply: keep them outside the guide's own structure, after it, so Session parses the guide and the receipt independently.",
            "- Ratings line: topic-id | assignments | basis: reason. Basis is exactly one of explicit: (the person stated the value or position in their own words), inferred: (your reasonable inference from their testimony — permitted, they need not set numbers by hand), set by hand (they set it on the widget/Hot List), or uncertain: (evidence is thin — say what is missing; an uncertain line is a question for confirmation, not a rating to apply blindly).",
            "- Assignments, integers -100..100, advocacy and receptivity independent — never infer receptivity merely from advocacy: named poles pole@advocacy=value and/or pole@receptivity=value; line topics only line@advocacy=value and/or line@receptivity=value; single topics this-appeals@advocacy=value and/or this-appeals@receptivity=value (or the named sole pole key); give/receive topics give=value and/or receive=value with no @advocacy/@receptivity. Appetite rides in the grammar: appetite@advocacy=value, appetite@receptivity=value, or appetite@give=value / appetite@receive=value — only where actually set or clearly testified.",
            "- Omitted means unchanged, never zero: leave out any value, topic, or flank the encounter did not establish; missing values must not become zeroes, and existing profile data is preserved unless your line proposes a supported update. Unchanged ratings need no line. A topic discussed with no opinion goes in MENTIONED, not ratings.",
            "- Existing reasons — match first, annotate last: name | R:<topic-id>:<pole-key>#<n> | weight | stated-or-inferred, weight integer -100..100 (+100 holds fully, -100 rejects, 0 leaves cold). When an explained position matches an existing pole reason in the appendix, encode that structured reason id and weight — that is what makes reasons comparable across people and AIs. Cite only reason ids from this prompt; never invent one, never force a distorting match, and never attribute a research reason without supporting testimony from that person.",
            "- New personal reasons (only where no existing pole reason matches what they explained — check the appendix first; a matched reason belongs in REASON_WEIGHTS, not here): an annotation line scoped to the pole it belongs to — topic-id | pole:<pole-key> | stated | personal reason: <their reason> — or topic scope topic-id | stated | personal reason: <their reason> where it belongs to the topic itself. Personal notes use the same forms without the prefix; movement conditions write would move if: <condition> as the annotation text. 255 characters or fewer per annotation.",
            "- Topics outside the encounter core: any topic in the FULL MAP appendix the discussion actually reached may carry lines in any block, same grammar; topics never reached get no lines.",
            "- Future questions: one line per question in the FUTURE_QUESTIONS block, topic-id | the question, under that person's PROFILE line where the receipt carries sections. These are the pondering questions from the close of the conversation — live tensions, untested poles, would-move-if conditions, and any the person added — recorded with the profile so the next conversation, with any AI, opens from them. A question with no single home topic uses the nearest topic it grew from.",
            "- Story beats: one line per beat in the STORY_BEATS block — topic-id | the beat in a short phrase | fork: the fork offered | choice: what they chose | reasons: reason-ids that mattered | correction: how they corrected your reading | purpose: explore, fulfill, or discussion. This is the coded story record kept privately with their profile: beats, forks, choices, reasons, corrections, timestamps — never a transcript, never their exact words at length. It lets the next conversation continue the story, lets them audit what inference a beat produced, and lets a recorded session play back. Only beats actually reached; fantasy is not testimony.",
            "- How the receipt lands: explicit, inferred and set-by-hand lines apply automatically when the person pastes the receipt back — no manual rating, no per-topic confirmation drudgery. The app shows a before-to-after movement log with one-tap undo per topic or for the whole batch, so a wrong inference is reversed, not argued with. Only uncertain: lines wait On Deck for the person's decision, which is why uncertain must mean genuinely thin evidence, not caution. Write inferred lines as your best honest reading of their testimony; do not hedge a well-supported inference into uncertain, and do not dress a guess as inferred.",
            "- Privacy and Veil: values a participant has veiled or not shared are not yours to disclose to other participants or in a shared receipt — a person's section contains only what they said or confirmed in this encounter; when in doubt, put it only in that person's own section and mark it uncertain:.",
            "- Worked example (EXAMPLE ONLY — real ids/values from the encounter replace these):",
            "<<<PREDICTED_RATINGS_START>>>",
            "MAP: " + (skinId || "questcapades"),
            (names.length > 1 ? "PROFILE: " + names[0] : null),
            "xqu0016 | give=75, receive=90, appetite@give=60, appetite@receive=85 | explicit: wants to run and play high fantasy",
            "xpo0001 | support@advocacy=50, support@receptivity=65 | inferred: endorsed support, listened openly to critics",
            "xqu0076 | line@advocacy=-60, line@receptivity=5 | explicit: death should be costly but reversible",
            "xqu0030 | this-appeals@advocacy=38 | uncertain: liked the idea, no strength given",
            "<<<PREDICTED_RATINGS_END>>>",
            "<<<REASON_WEIGHTS_START>>>",
            (names.length > 1 ? names[0] : "You") + " | R:xqu0016:give#1 | 75 | stated",
            "<<<REASON_WEIGHTS_END>>>",
            "<<<ANNOTATIONS_START>>>",
            "xqu0016 | pole:give | stated | personal reason: building the world is the game for me",
            "xqu0076 | stated | would move if: resurrection had a real cost",
"<<<ANNOTATIONS_END>>>",
            "<<<FUTURE_QUESTIONS_START>>>",
            (names.length > 1 ? "PROFILE: " + names[0] : null),
            "xqu0076 | If resurrection cost a memory each time, would death feel costly enough?",
            "<<<FUTURE_QUESTIONS_END>>>",
            "<<<STORY_BEATS_START>>>",
            (names.length > 1 ? "PROFILE: " + names[0] : null),
            "xqu0076 | the hero bargained with death | fork: pay a memory or refuse | choice: paid | reasons: R:xqu0076:line#1 | correction: cost, not punishment | purpose: explore",
            "<<<STORY_BEATS_END>>>"
        ].filter(Boolean).join("\n");
    }


    // The predicted-ratings instruction, shared by every surface
    // so all ask for the same block, direction and contract
    // included exactly once at its head.
    function sxPredictedRatingsInstruction(topicIds, opts) {
        var ids = sxPromptCoreLadderOrder(topicIds);
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var widgetLine = (opts && opts.widget === false) || typeof sxRatingWidgetInstructionText !== "function" ? "" : sxRatingWidgetInstructionText("ondeck");
        if (!multi) {
            return [
                (typeof sxConversationDirectionInstruction === "function" ? sxConversationDirectionInstruction(opts) : ""),
                (typeof sxPastebackContractInstruction === "function" ? sxPastebackContractInstruction(opts) : ""),
                "PREDICTED RATINGS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<PREDICTED_RATINGS_START>>> and <<<PREDICTED_RATINGS_END>>> on their own lines. One line per question, in the order below, exactly:",
                "topic-id | pole@advocacy=value, pole@receptivity=value | reason",
                "Ratings ONLY count if they are inside that block, in that exact form. A rating written any other way — a list, bullets, a table, a paragraph — is lost: the app cannot read it and nothing is recorded.",
                "Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):",
                "<<<PREDICTED_RATINGS_START>>>",
                "xtr0000 | pole-a@advocacy=50, pole-b@advocacy=-20, pole-a@receptivity=65 | short reason grounded in what the person said",
                "xtr9999 | pole-a@advocacy=80 | short reason grounded in what the person said",
                "xtr1111 | line@advocacy=-60, line@receptivity=5, appetite@advocacy=-60, appetite@receptivity=5 | short reason grounded in what the person said",
                "xtr2222 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | set by hand",
                "xtr3333 | give=75, receive=90, appetite@give=-19, appetite@receive=9 | set by hand",
                "<<<PREDICTED_RATINGS_END>>>",
                "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
                "- pole is an assignment key for that topic's shape. On a named-pole topic, use each pole key exactly as shown in the appendix and recorded voices: pole@advocacy=value is your prediction of this person's advocacy rating on that pole after the indaba, and pole@receptivity=value is your prediction of their receptivity rating on that pole. On a topic the appendix marks as a line topic, the named rows are spectrum positions and reasons, not assignment keys: write only line@advocacy=value and/or line@receptivity=value for the one spectrum position on each flank, never a named spectrum pole. Every value is an integer from -100 to 100. A line may carry advocacy values, receptivity values, or both — receptivity is the flank a prediction can most legitimately write after listening, so forecast it numerically wherever the discussion bears on openness, even when advocacy stays put. On an activity map whose poles are give and receive, write give=value and receive=value; do not add @advocacy or @receptivity there. On a single topic there is one pole only, labelled \"this appeals\" in the appendix: write this-appeals@advocacy=value and/or this-appeals@receptivity=value — leaning toward the pole means this appeals more — and never give/receive on a single topic; where the appendix names that one pole differently, use its exact key in the same form, pole@advocacy=value.\n- appetite is each flank's intensity, carried in the grammar itself, never in the reason text: appetite@advocacy=value beside the advocacy assignments and appetite@receptivity=value beside the receptivity assignments, each an integer from -100 to 100; on a give/receive topic write appetite@give=value and appetite@receive=value. Write an appetite only where the widget or the discussion actually set one — an omitted appetite is derived, an invented one is a false rating.",
                "- reason is one short line naming the basis of the forecast: what this person said (quote or paraphrase it), whether they explicitly endorsed the position, and any predicted appreciation or uncertainty.",
                ...sxPredictionPrincipleLines(),
                "- A question this person has a firm position on (settled — visible in WHAT THIS PERSON HAS ALREADY SAID) is not opened with in the talk; that is about the questioning, not the prediction. For the prediction, the firm position is the starting point: advocacy stays there unless they explicitly endorse a move during the discussion, while receptivity, appreciation and uncertainty are forecast from what the indaba actually developed.",
                "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba positions here: this block is that look-back, not a first guess and not a copy of where they started.",
                "- Every question the person expressed an opinion on gets a line, including any topic from the FULL MAP appendix the discussion actually reached. A question they merely listened to, or never reached, gets no rating line — it waits as a future question for another conversation, never as manual homework. Do not add topics that were not discussed. Nothing else goes inside the block.",
                "- Explicit and inferred lines apply automatically on paste-back, under a movement log with undo; mark genuinely thin evidence uncertain: and only that waits for the person's decision. Do not ask the person to rate anything by hand to make this receipt work.",
                widgetLine,
                ...sxMentionedInstructionLines(false),
                "Questions, First Ladder order (the talk opens here; the FULL MAP appendix carries every other topic the discussion may range over): " + ids.join(", ")
            ].filter(Boolean).join("\n");
        }
        // More than one person in the conversation: the block carries
        // one PROFILE section per person, so the paste-back
        // attributes each prediction to the person who said it.
        var names = people.map(function (p) { return p.name; });
        return [
            (typeof sxConversationDirectionInstruction === "function" ? sxConversationDirectionInstruction(opts) : ""),
            (typeof sxPastebackContractInstruction === "function" ? sxPastebackContractInstruction(opts) : ""),
            "PREDICTED RATINGS — return these with the talk, in one block:",
            "After the talk, add a machine-readable block delimited by <<<PREDICTED_RATINGS_START>>> and <<<PREDICTED_RATINGS_END>>> on their own lines. There is more than one person in this conversation: " + names.join(", ") + ". Give each person's predictions under their own PROFILE line, in this form:",
            "PROFILE: <name>",
            "topic-id | pole@advocacy=value, pole@receptivity=value | reason",
            "Ratings ONLY count if they are inside that block, in that exact form. A rating written any other way — a list, bullets, a table, a paragraph — is lost: the app cannot read it and nothing is recorded.",
            "Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):",
            "<<<PREDICTED_RATINGS_START>>>",
            "PROFILE: " + names[0],
            "xtr0000 | pole-a@advocacy=50, pole-b@advocacy=-20, pole-a@receptivity=65 | short reason grounded in what " + names[0] + " said",
            "PROFILE: " + names[1],
            "xtr9999 | pole-a@advocacy=80 | short reason grounded in what " + names[1] + " said",
            "xtr1111 | line@advocacy=-60, line@receptivity=5, appetite@advocacy=-60, appetite@receptivity=5 | short reason grounded in what " + names[1] + " said",
            "xtr2222 | this-appeals@advocacy=38, this-appeals@receptivity=77, appetite@advocacy=42, appetite@receptivity=8 | set by hand",
            "<<<PREDICTED_RATINGS_END>>>",
            "- PROFILE: <name> starts that person's predictions. Use the exact names above (" + names.join(", ") + "). Every person gets their own PROFILE section. Lines before the first PROFILE line belong to no one — do not write any.",
            "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
            "- pole is an assignment key for that topic's shape. On a named-pole topic, use each pole key exactly as shown in the appendix and recorded voices: pole@advocacy=value is your prediction of that person's advocacy rating on that pole after the indaba, and pole@receptivity=value is your prediction of their receptivity rating on that pole. On a topic the appendix marks as a line topic, the named rows are spectrum positions and reasons, not assignment keys: write only line@advocacy=value and/or line@receptivity=value for the one spectrum position on each flank, never a named spectrum pole. Every value is an integer from -100 to 100. A line may carry advocacy values, receptivity values, or both — receptivity is the flank a prediction can most legitimately write after listening, so forecast it numerically wherever the discussion bears on openness, even when advocacy stays put. On an activity map whose poles are give and receive, write give=value and receive=value; do not add @advocacy or @receptivity there. On a single topic there is one pole only, labelled \"this appeals\" in the appendix: write this-appeals@advocacy=value and/or this-appeals@receptivity=value — leaning toward the pole means this appeals more — and never give/receive on a single topic; where the appendix names that one pole differently, use its exact key in the same form, pole@advocacy=value.\n- appetite is each flank's intensity, carried in the grammar itself, never in the reason text: appetite@advocacy=value beside the advocacy assignments and appetite@receptivity=value beside the receptivity assignments, each an integer from -100 to 100; on a give/receive topic write appetite@give=value and appetite@receive=value. Write an appetite only where the widget or the discussion actually set one — an omitted appetite is derived, an invented one is a false rating.",
            "- reason is one short line naming the basis of the forecast: what the person named in the PROFILE line said (quote or paraphrase them), whether they explicitly endorsed the position, and any predicted appreciation or uncertainty. Attribute every reason to the person who said it — never to the other person.",
            ...sxPredictionPrincipleLines(),
            "- A question a person has a firm position on is not opened with in the talk; that is about the questioning, not the prediction. For the prediction, the firm position is the starting point: advocacy stays there unless that person explicitly endorses a move during the discussion, while receptivity, appreciation and uncertainty are forecast from what the indaba actually developed.",
            "- At the end of the discussion, look back over everything each person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba positions here: this block is that look-back, not a first guess and not a copy of where they started.",
            "- Every question a person expressed an opinion on gets a line under their PROFILE section, including any topic from the FULL MAP appendix the discussion actually reached. A question they merely listened to, or never reached, gets no rating line — it waits as a future question for another conversation, never as manual homework. Do not add topics that were not discussed. Nothing else goes inside the block.",
            "- Explicit and inferred lines apply automatically on paste-back, under a movement log with undo; mark genuinely thin evidence uncertain: and only that waits for that person's decision. Do not ask anyone to rate anything by hand to make this receipt work.",
            widgetLine,
            ...sxMentionedInstructionLines(true),
            "Questions, First Ladder order (the talk opens here; the FULL MAP appendix carries every other topic the discussion may range over): " + ids.join(", ")
        ].filter(Boolean).join("\n");
    }


    // The predicted-reasons instruction: reason matching against
    // the appendix's recorded reasons, structured id + weight.
    function sxPredictedReasonsInstruction(topicIds, opts) {
        var idsBlock = (typeof SX.sxMapTalkReasonIdsBlock === "function") ? SX.sxMapTalkReasonIdsBlock(topicIds) : "";
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var parts;
        if (!multi) {
            parts = [
                "PREDICTED REASONS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<REASON_WEIGHTS_START>>> and <<<REASON_WEIGHTS_END>>> on their own lines. One line per reason the talk drew out, exactly:",
                "You | reason-id | weight | basis",
                "Example of the shape (EXAMPLE ONLY — do not copy this line; use a real reason id from REASON IDS YOU CAN CITE below):",
                "<<<REASON_WEIGHTS_START>>>",
                "You | R:xtr0000:pole-a#1 | 75 | stated",
                "<<<REASON_WEIGHTS_END>>>",
                "- reason-id is an id from REASON IDS YOU CAN CITE below — a recorded reason from the map's reason list. Use only those ids, exactly as written; never invent one.",
                "- Match reasons to what this person actually said in the conversation: search the appendix reasons for the topic and pole, and where an existing reason says what they explained, encode that id with its weight — structured reasons are preferred over any free-text note, because they compare. A reason earns a line only where their own words point to it, never merely because it appears in the appendix or beside a pole they lean toward; a note/annotation is only for the unmatched remainder.",
                "- weight is an integer from -100 to 100: your prediction of how strongly this person will hold that reason after the indaba. +100 means they hold it fully, -100 means they reject it, 0 means it leaves them cold. Forecast it genuinely where the evidence supports it: a reason can gain or lose weight through the discovery, connections and reframings the indaba developed, and a complementary reason can gain appreciation without displacing the conviction it sits beside. Do not simply reproduce the weight they came in with, and do not reward a reason merely for being advocated or receiving airtime.",
                "- basis is the fourth and final field and must be exactly the one word stated or exactly the one word inferred — nothing before it, after it, or instead of it. Write stated if the person said the reason in their own words, or inferred if the predicted weight follows from what they said and what the indaba developed. An inferred weight is a provisional forecast of possible movement, never a report that they changed their mind.",
                "- The name is always You — this person, the one listening. There is no other name in this block.",
                "- Only reasons with sufficient evidence: reasons the person expressed an opinion on, or that the discovery of the indaba genuinely bears on. A reason on a topic they merely listened to, expressing no opinion, gets no line — that topic waits as a future question. Do not pad the block.",
                "- Stated and inferred weights apply automatically on paste-back under the movement log with undo; encode your best honest match rather than leaving the reasoning in a note.",
                "- At the end of the discussion, look back over everything the person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba reason weights here, alongside the predicted ratings."
            ];
        } else {
            var names = people.map(function (p) { return p.name; });
            parts = [
                "PREDICTED REASONS — return these with the talk, in one block:",
                "After the talk, add a machine-readable block delimited by <<<REASON_WEIGHTS_START>>> and <<<REASON_WEIGHTS_END>>> on their own lines. One line per reason the talk drew out, exactly:",
                "name | reason-id | weight | basis",
                "Example of the shape (EXAMPLE ONLY — do not copy this line; use a real reason id from REASON IDS YOU CAN CITE below):",
                "<<<REASON_WEIGHTS_START>>>",
                names[0] + " | R:xtr0000:pole-a#1 | 75 | inferred",
                "<<<REASON_WEIGHTS_END>>>",
                "- reason-id is an id from REASON IDS YOU CAN CITE below — a recorded reason from the map's reason list. Use only those ids, exactly as written; never invent one.",
                "- Match reasons to what that person actually said in the conversation: search the appendix reasons for the topic and pole, and where an existing reason says what they explained, encode that id with its weight — structured reasons are preferred over any free-text note, because they compare. A reason earns a line only where their own words point to it, never merely because it appears in the appendix or beside a pole they lean toward; a note/annotation is only for the unmatched remainder.",
                "- weight is an integer from -100 to 100: your prediction of how strongly that person will hold that reason after the indaba. +100 means they hold it fully, -100 means they reject it, 0 means it leaves them cold. Forecast it genuinely where the evidence supports it: a reason can gain or lose weight through the discovery, connections and reframings the indaba developed, and a complementary reason can gain appreciation without displacing the conviction it sits beside. Do not simply reproduce the weight they came in with, and do not reward a reason merely for being advocated or receiving airtime.",
                "- basis is the fourth and final field and must be exactly the one word stated or exactly the one word inferred — nothing before it, after it, or instead of it. Write stated if the person said the reason in their own words, or inferred if the predicted weight follows from what they said and what the indaba developed. An inferred weight is a provisional forecast of possible movement, never a report that they changed their mind.",
                "- The name is the person whose reason it is — exactly " + names.join(" or ") + ", as listed in the conversation above. Each person's reasons carry their own name. There is no 'You' in this block.",
                "- Only reasons with sufficient evidence: reasons that person expressed an opinion on, or that the discovery of the indaba genuinely bears on. A reason on a topic they merely listened to, expressing no opinion, gets no line — that topic waits as a future question. Do not pad the block.",
                "- Stated and inferred weights apply automatically on paste-back under the movement log with undo; encode your best honest match rather than leaving the reasoning in a note.",
                "- At the end of the discussion, look back over everything each person said — the whole conversation, not just the last exchange — and forecast their likely post-indaba reason weights here, alongside the predicted ratings."
            ];
        }
        if (idsBlock) parts.push(idsBlock);
        return parts.join("\n");
    }


    // The predicted-annotations instruction: free-text personal
    // notes, only for what no recorded reason covers.
    function sxPredictedAnnotationsInstruction(topicIds, opts) {
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var head = [
            "PERSONAL ANNOTATIONS — return these with the talk, in one block, only if the talk drew any out:",
            "After the talk, add a machine-readable block delimited by <<<ANNOTATIONS_START>>> and <<<ANNOTATIONS_END>>> on their own lines. One line per annotation, in one of these three forms:",
            "topic-id | stated | annotation text",
            "topic-id | pole:<pole-key> | stated | annotation text",
            "topic-id | reason:<reason-id> | stated | annotation text",
            "An annotation is a free-text personal note — what this person wants remembered — attached to a whole topic, to one pole of a topic, or to one recorded reason. It is the last resort, not the default: if what they explained matches an existing pole reason, encode that structured reason id and weight in REASON_WEIGHTS instead, and annotate only what no recorded reason covers. It extends or qualifies the topic, pole or reason; it never changes the map itself.",
            "- topic-id is the id in brackets after the topic label (for example xtr0040). Use only topic ids from this prompt.",
            "- pole:<pole-key> names one pole of that topic — use only the pole keys shown for the topic in this prompt; on a topic the appendix marks as a line topic, the pole scope is pole:line, never a named spectrum pole. reason:<reason-id> names one recorded reason — use only ids from REASON IDS YOU CAN CITE below, exactly as written; never invent one.",
            "- stated means the person said the annotation in their own words; inferred means it follows from what they said. Say which, on every line.",
            "- Keep each annotation to 255 characters or fewer, scope tag included. A longer annotation is rejected whole — the app cannot store it, and it will not be shortened for you.",
            "- Only annotations the talk actually drew out. An annotation for a topic, pole or reason the person never touched gets no line. Do not pad the block. An empty block means no annotations — that is fine, and the block may be left out entirely.",
            "- Annotations apply automatically on paste-back as private notes under the movement log with undo — which is exactly why a matched recorded reason must go in REASON_WEIGHTS instead of here."
        ];
        if (!multi) {
            head.push("Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):");
            head.push("<<<ANNOTATIONS_START>>>");
            head.push("xtr0000 | stated | remember this for me in my own words");
            head.push("xtr0000 | pole:pole-a | inferred | only when the room is quiet");
            head.push("xtr9999 | reason:R:xtr9999:pole-a#LT1 | stated | this reason is why I stay");
            head.push("<<<ANNOTATIONS_END>>>");
            head.push("- No name is written in this block in a one-person talk — each line belongs to this person, the one listening.");
            return head.join("\n");
        }
        var names = people.map(function (p) { return p.name; });
        head.push("There is more than one person in this conversation: " + names.join(", ") + ". Give each person's annotations under their own PROFILE line, in this form:");
        head.push("PROFILE: <name>");
        head.push("topic-id | stated | annotation text");
        head.push("Example of the shape (EXAMPLE ONLY — do not copy these lines; use the real topic ids from the list below):");
        head.push("<<<ANNOTATIONS_START>>>");
        head.push("PROFILE: " + names[0]);
        head.push("xtr0000 | stated | remember this for me in my own words");
        head.push("PROFILE: " + names[1]);
        head.push("xtr9999 | pole:pole-a | inferred | only when the room is quiet");
        head.push("<<<ANNOTATIONS_END>>>");
        head.push("- PROFILE: <name> starts that person's annotations. Use the exact names above (" + names.join(", ") + "). Every person gets their own PROFILE section. Lines before the first PROFILE line belong to no one — do not write any.");
        return head.join("\n");
    }


    // Steelman accessors: the canonical binding text lives in
    // SX_INDABA_COPY above; the short ground-rule form is the
    // Setter outline's fallback line, verbatim.
    function sxSteelmanText() {
        return (SX.SX_INDABA_COPY && SX.SX_INDABA_COPY.steelman) || "";
    }
    function sxSteelmanGroundRuleText() {
        return "Steelman every position: state each side in its strongest form, and restate an opposing reason in your own words — checked with its holder — before answering it.";
    }

    // Ask-why stance elicitation, formerly duplicated verbatim in
    // the Scribe rating talk (05b) and the Setter rating outline
    // (05d).
    function sxAskWhyStanceText() {
        return "ASK WHY TO FIND THE STANCE. The purpose of this talk is to record stances — what this person holds on each question. The way to draw a stance out is to ask why. When the person is unsure, fishing around, or has no firm position yet, do not press for a rating. Ask what appeals to them about it, or what puts them off. One plain question, in their own terms. The answer reveals the stance — record that.\n\nThe recorded reasons in the FULL MAP appendix (REASON IDS YOU CAN CITE) are real reasons the map holds for these questions. Use them as material for the why-question: name one in plain words and ask whether it rings true, or ask what their own reason is. Never present a listed reason as if it were already theirs — it is a question, not their answer. If their reason is none of the listed ones, take their words as the reason; do not force it onto a listed id.\n\nWhen the person gives a reason, that is the stance showing itself. Record the stance it implies, and move to the next question. Do not linger on the reason for its own sake, and do not collect reasons instead of ratings.";
    }

    // Reason-id citation line for prompts carrying the appendix:
    // every recorded reason appears once there, under its stable
    // id. (05b3 keeps the no-appendix fallback list beside the
    // reason-topic reader it needs.)
    function sxReasonIdsCiteText() {
        return "REASON IDS YOU CAN CITE — every recorded reason appears once in the FULL MAP appendix in this prompt, under its stable reason id in brackets (for example [R:xtr0000:pole-a#1]). Cite only those ids, exactly as written there; never invent one. Look the reason text up in the appendix by its id.";
    }

    // Append a canonical block to a parts array exactly once:
    // when any existing part already carries the marker, the
    // block is not repeated. Guards the full-map appendix and
    // receipt blocks against double-append when surfaces compose
    // shared pieces (the map is stated once, never twice).
    function sxPromptAppendOnce(parts, text, marker) {
        if (!text) return parts;
        var needle = marker || text.slice(0, 60);
        for (var i = 0; i < parts.length; i++) {
            if (parts[i] && String(parts[i]).indexOf(needle) !== -1) return parts;
        }
        parts.push(text);
        return parts;
    }

    // Low-level prompt copy for manual Copy buttons: clipboard
    // write with select-and-execCommand fallback. The auto-copy
    // helper (sxAutoCopyPrompt, 03d0) owns toasts/status wording
    // for generate-and-copy; this owns only the mechanics so
    // manual buttons keep their own status text without each
    // re-implementing the fallback chain. Resolves true/false.
    function sxCopyPromptText(text, selectEl) {
        function fallback() {
            try {
                if (selectEl) { selectEl.select(); }
                if (typeof document !== "undefined" && document.execCommand) {
                    return !!document.execCommand("copy");
                }
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b0b-prompt-core.js:606", e); }
            return false;
        }
        try {
            if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
                return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b0b-prompt-core.js:613", e); }
        return Promise.resolve(fallback());
    }

    SX.sxPromptCore = {
        indabaCopy: SX.SX_INDABA_COPY,
        steelmanText: sxSteelmanText,
        steelmanGroundRuleText: sxSteelmanGroundRuleText,
        fullMapAppendixText: sxFullMapAppendixText,
        fullMapInstructionText: sxFullMapInstructionText,
        ratingWidgetInstructionText: sxRatingWidgetInstructionText,
        explorationContinuityInstruction: sxExplorationContinuityInstruction,
        explorationDefaultMode: sxExplorationDefaultMode,
        conversationDirectionInstruction: sxConversationDirectionInstruction,
        caseFirstInstructionText: sxCaseFirstInstructionText,
        pontificatingInstructionText: sxPontificatingInstructionText,
        pastebackContractInstruction: sxPastebackContractInstruction,
        predictionPrincipleLines: sxPredictionPrincipleLines,
        mentionedInstructionLines: sxMentionedInstructionLines,
        predictedRatingsInstruction: sxPredictedRatingsInstruction,
        predictedReasonsInstruction: sxPredictedReasonsInstruction,
        predictedAnnotationsInstruction: sxPredictedAnnotationsInstruction,
        compactVoiceInstructionText: sxCompactVoiceInstructionText,
        askWhyStanceText: sxAskWhyStanceText,
        reasonIdsCiteText: sxReasonIdsCiteText,
        appendOnce: sxPromptAppendOnce,
        copyPromptText: sxCopyPromptText
    };
    // Flat registrations keep every existing call site working
    // unchanged; new code may read either form.
    SX.sxSteelmanText = sxSteelmanText;
    SX.sxSteelmanGroundRuleText = sxSteelmanGroundRuleText;
    SX.sxFullMapAppendixText = sxFullMapAppendixText;
    SX.sxFullMapInstructionText = sxFullMapInstructionText;
    SX.sxRatingWidgetInstructionText = sxRatingWidgetInstructionText;
    SX.sxExplorationContinuityInstruction = sxExplorationContinuityInstruction;
    SX.sxExplorationDefaultMode = sxExplorationDefaultMode;
    SX.sxConversationDirectionInstruction = sxConversationDirectionInstruction;
    SX.sxCaseFirstInstructionText = sxCaseFirstInstructionText;
    SX.sxPontificatingInstructionText = sxPontificatingInstructionText;
    SX.sxPastebackContractInstruction = sxPastebackContractInstruction;
    SX.sxPredictionPrincipleLines = sxPredictionPrincipleLines;
    SX.sxMentionedInstructionLines = sxMentionedInstructionLines;
    SX.sxPredictedRatingsInstruction = sxPredictedRatingsInstruction;
    SX.sxPredictedReasonsInstruction = sxPredictedReasonsInstruction;
    SX.sxPredictedAnnotationsInstruction = sxPredictedAnnotationsInstruction;
    SX.sxCompactVoiceInstructionText = sxCompactVoiceInstructionText;
    SX.sxAskWhyStanceText = sxAskWhyStanceText;
    SX.sxReasonIdsCiteText = sxReasonIdsCiteText;
    SX.sxPromptAppendOnce = sxPromptAppendOnce;
    SX.sxCopyPromptText = sxCopyPromptText;
})();
