// Interview Me (2026-12-12, owner ruling; collection added same
// day, owner correction): an "Interview me" button in the Hot
// List that produces a copyable prompt for an LLM chat — a guided
// tour of the map's questions, in Guided Ladder order — the order
// as displayed in the Hot List, phases in order — one question at
// a time with its poles listed, reasons available for
// clarification. The interview DOES collect ratings: as each
// topic is taken up the AI surfaces that topic's rating widget
// from the server library (one per loaded profile person, seeded
// existing/inferred/0), the person confirms or adjusts it, and
// the confirmed values return in the paste-back receipt for
// On Deck confirmation — the preferred method over rating in the
// Hot List while talking in another tab.
//
// The prompt carries the full map appendix (the one canonical
// builder in 05b0b-prompt-core.js) plus the ordered question list, so
// the interviewer can clarify any question, pole, or reason from
// the research context. State handoff (2026-12-12 inbox defect:
// the interviewer did not know where the person stood and
// improvised): per loaded profile person the prompt carries
// phase labels, rated vs unrated per topic, current phase and
// position, and the next unrated topic as the start point —
// never question 1 unconditionally when earlier topics are
// rated. Settled topics (firm rating or shared note, the
// cartography settled-per-person rule) are listed as already
// settled, confirm-only if revisited, never re-interviewed in
// full; Interview Me starts at the next unrated topic. Rating
// values themselves are not injected, only rated/unrated state,
// Veil-filtered like the settled rule.
//
// Current-position pickup (owner order 2026-12-13): the prompt
// states the topic the person is looking at in the Hot List —
// focused/expanded row, else last touched row, else the row at
// the centre/top of the viewport — with exact name, topic id,
// row number, phase, and rated state, plus earlier rated topics.
// The interviewer starts at that current topic and continues in
// Hot List order skipping rated topics. Only when position truly
// cannot be determined does the prompt say so and have the
// interviewer ask what the person is looking at — never invent
// a position, never begin at question 1 by default.
//
// This module rides the lazy talk pack (data-talk.js,
// 2026-12-22 surface packs); the Hot List button wires
// whenever the pack lands, before or after DOMContentLoaded,
// and core (06d5) catches a click that beats the pack.

(function () {
    var SX = window.SX || (window.SX = {});

    function byId(id) {
        try { return document.getElementById(id); } catch (e) { return null; }
    }

    function clean(x) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim(); }

    // The tour order: every topic on the map in Guided Ladder
    // order — the Hot List's own display order (Phase 1 First
    // archetype projection, then Core, Deeper, Full Map), from
    // the one ladder computation the Hot List view uses
    // (SX.SX_GUIDED_LADDER). NOT popularity order: most-answered
    // first is not the ladder (owner correction 2026-12-12).
    // Any catalog topic the ladder somehow omits rides at the
    // end in catalog order, so the tour always covers the map.
    function sxInterviewMeTourOrder() {
        var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
        if (!Array.isArray(catalog) || !catalog.length) return [];
        var byId = {};
        catalog.forEach(function (t, i) {
            byId[t.id] = {
                id: t.id,
                name: t.name || t.id,
                question: clean(t.question),
                index: i
            };
        });
        var order = [], seen = {};
        try {
            var ladder = (typeof window.SX.SX_GUIDED_LADDER === "function")
                ? window.SX.SX_GUIDED_LADDER() : null;
            var phases = ladder && Array.isArray(ladder.phases) ? ladder.phases : [];
            phases.forEach(function (phase, pi) {
                var label = "Phase " + (phase.index || (pi + 1)) +
                    (phase.title ? " · " + phase.title : "");
                (phase.ids || []).forEach(function (id) {
                    if (byId[id] && !seen[id]) {
                        seen[id] = true;
                        byId[id].phase = label;
                        byId[id].phaseIndex = phase.index || (pi + 1);
                        order.push(byId[id]);
                    }
                });
            });
        } catch (e) { order = []; seen = {}; }
        catalog.forEach(function (t) {
            if (!seen[t.id]) {
                seen[t.id] = true;
                byId[t.id].phase = byId[t.id].phase || "Full map";
                order.push(byId[t.id]);
            }
        });
        return order;
    }

    function sxInterviewMeSkinName() {
        try {
            var id = window.SX.SX_ACTIVE_SKIN || "";
            var skins = window.SX.SX_SKINS;
            if (id && skins && skins[id] && skins[id].name) return skins[id].name;
            return "";
        } catch (e) { return ""; }
    }


    // Rated topic ids for one loaded person, from their own
    // record: a rating record carrying any finite number, or a
    // note on the topic (the Hot List rated rule, any flank).
    // Veil-filtered when the Veil predicate is available, so a
    // withheld topic's rated state does not leak into the prompt.
    function sxInterviewMeRatedTopicIdsFor(profileId) {
        var rated = {};
        try {
            var store = window.FlexcapadesStore;
            var st = (window.SX && window.SX.State) || null;
            var passesVeil = (typeof window !== "undefined") ? window.__sxTopicPassesVeil : null;
            var ratings = {};
            if (st && typeof st.getRatings === "function") ratings = st.getRatings(profileId) || {};
            else if (store && typeof store.getRatings === "function") ratings = store.getRatings(profileId) || {};
            Object.keys(ratings).forEach(function (tid) {
                if (typeof passesVeil === "function" && !passesVeil(tid, profileId)) return;
                var rec = ratings[tid];
                if (!rec || typeof rec !== "object") return;
                var has = false;
                Object.keys(rec).forEach(function (k) {
                    var v = rec[k];
                    if (typeof v === "number" && Number.isFinite(v)) has = true;
                    else if (v && typeof v === "object") Object.keys(v).forEach(function (k2) {
                        if (typeof v[k2] === "number" && Number.isFinite(v[k2])) has = true;
                    });
                });
                if (has) rated[tid] = true;
            });
            var notes = {};
            if (st && typeof st.getNotes === "function") notes = st.getNotes(profileId) || {};
            else if (store && typeof store.getNotes === "function") notes = store.getNotes(profileId) || {};
            Object.keys(notes).forEach(function (tid) {
                if (typeof passesVeil === "function" && !passesVeil(tid, profileId)) return;
                var n = notes[tid];
                if (n && (typeof n !== "object" || Object.keys(n).length)) rated[tid] = true;
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b5-interview-me.js:148", e); }
        return rated;
    }

    // Per-person tour state: rated set, settled set (cartography
    // settled-per-person rule when available), phase progress,
    // current phase, next unrated topic in page order.
    function sxInterviewMePersonState(person, order) {
        var rated = sxInterviewMeRatedTopicIdsFor(person.id);
        var settled = {};
        try {
            if (typeof window.SX.sxCartographySettledTopicIdsFor === "function") {
                window.SX.sxCartographySettledTopicIdsFor(person.id).forEach(function (tid) {
                    settled[tid] = true;
                });
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b5-interview-me.js:164", e); }
        var phases = [], byPhase = {}, nextUnrated = null, ratedCount = 0;
        order.forEach(function (t, i) {
            var label = t.phase || "Full map";
            if (!byPhase[label]) { byPhase[label] = { label: label, done: 0, total: 0 }; phases.push(byPhase[label]); }
            byPhase[label].total++;
            if (rated[t.id]) { byPhase[label].done++; ratedCount++; }
            else if (!nextUnrated) nextUnrated = { topic: t, number: i + 1 };
        });
        var currentPhase = null;
        phases.forEach(function (ph) { if (!currentPhase && ph.done < ph.total) currentPhase = ph; });
        return {
            person: person, rated: rated, settled: settled, phases: phases,
            currentPhase: currentPhase, nextUnrated: nextUnrated,
            ratedCount: ratedCount, total: order.length
        };
    }

    // ---- Current Hot List position --------------------------------
    // Last row the person touched (rating, mark, note, focus),
    // tracked from document events so Interview Me can pick up
    // where they are looking even after focus moves to the button.
    var __sxInterviewLastTouchedId = null;
    // Viewport position snapshot, updated when scrolling settles.
    // Clicking Interview Me can itself scroll the list (focus /
    // scroll-into-view); the settled snapshot preserves where the
    // person was actually looking before that click.
    var __sxInterviewViewportId = null;
    var __sxInterviewScrollTimer = null;
    function sxInterviewMeRowIdOf(el) {
        try {
            var row = el && el.closest ? el.closest(".outline-row[data-outline-id]") : null;
            return row ? row.getAttribute("data-outline-id") : null;
        } catch (e) { return null; }
    }
    function sxInterviewMeTrackTouch(ev) {
        var id = sxInterviewMeRowIdOf(ev && ev.target);
        if (id) __sxInterviewLastTouchedId = id;
    }
    // Detect current position: focused row, expanded row, last
    // touched row, then row at viewport centre (nearest visible
    // row to centre, preferring one containing centre, else the
    // first row below the top of the viewport). Returns
    // {id, how} or null when truly undeterminable.
    function sxInterviewMeViewportRowId() {
        try {
            var rows = Array.prototype.slice.call(
                document.querySelectorAll(".outline-row[data-outline-id]"));
            var vh = (typeof window !== "undefined" && window.innerHeight) || 0;
            if (!rows.length || !vh) return null;
            var centre = vh / 2, best = null, bestDist = Infinity, firstBelowTop = null;
            rows.forEach(function (row) {
                var r = row.getBoundingClientRect();
                if (!r || r.height === 0 || r.bottom < 0 || r.top > vh) return;
                if (r.top <= centre && r.bottom >= centre) { best = row; bestDist = -1; return; }
                var dist = Math.abs((r.top + r.bottom) / 2 - centre);
                if (bestDist !== -1 && dist < bestDist) { bestDist = dist; best = row; }
                if (!firstBelowTop && r.bottom > 0) firstBelowTop = row;
            });
            var pick = best || firstBelowTop;
            return pick ? pick.getAttribute("data-outline-id") : null;
        } catch (e) { return null; }
    }
    function sxInterviewMeSnapshotViewport() {
        var id = sxInterviewMeViewportRowId();
        if (id) __sxInterviewViewportId = id;
    }
    function sxInterviewMeCurrentPositionId() {
        try {
            if (typeof document === "undefined") return null;
            var focused = sxInterviewMeRowIdOf(document.activeElement);
            if (focused) return { id: focused, how: "focused in the Hot List" };
            var expanded = document.querySelector(
                '.outline-topic-label[data-outline-expandable="true"][aria-expanded="true"]');
            var expandedId = sxInterviewMeRowIdOf(expanded);
            if (expandedId) return { id: expandedId, how: "expanded in the Hot List" };
            if (__sxInterviewLastTouchedId &&
                document.querySelector('.outline-row[data-outline-id="' + __sxInterviewLastTouchedId + '"]')) {
                return { id: __sxInterviewLastTouchedId, how: "last touched in the Hot List" };
            }
            if (__sxInterviewViewportId &&
                document.querySelector('.outline-row[data-outline-id="' + __sxInterviewViewportId + '"]')) {
                return { id: __sxInterviewViewportId, how: "at the centre/top of the Hot List viewport" };
            }
            var viewportId = sxInterviewMeViewportRowId();
            if (viewportId) return { id: viewportId, how: "at the centre/top of the Hot List viewport" };
            return null;
        } catch (e) { return null; }
    }

    // The Interview Me prompt: instructions, the ordered question
    // list, then the full map appendix. Returns "" when the skin
    // catalog is unavailable, so the dialog can say so plainly
    // instead of offering a broken prompt.
    function sxInterviewMePromptText(positionOverride) {
        try {
            var order = sxInterviewMeTourOrder();
            if (!order.length) return "";
            var appendix = (typeof window.SX.sxFullMapAppendixText === "function")
                ? window.SX.sxFullMapAppendixText() : "";
            var skinName = sxInterviewMeSkinName();
            var lines = [
                "INTERVIEW ME — A GUIDED TOUR OF " + (skinName ? "THE " + skinName.toUpperCase() + " MAP" : "THIS MAP"),
                "",
                "You are the interviewer. I want a guided tour of this map's questions — walk me through them, one at a time, and help me understand what each question is asking and what its poles mean. This is a tour, not a test: there is no score and no right answer. As we take up each topic, name it exactly as the Hot List names it. I just talk — you direct the tour, take the initiative into neighbouring topics, and do not cut it short or wrap up on your own; I draw it to a close. Rating is your job: infer my positions and reasons from what I say, match my reasoning to the recorded pole reasons where they fit, and at the close offer questions for pondering and return everything in the paste-back receipt below, which applies automatically under a movement log with undo.",
                "",
                "HOW THE TOUR WORKS — CASE-FIRST (this is rating capture; the case comes before the question)",
                "- Take one topic at a time, in the tour order below (Guided Ladder order, the order the Hot List displays them). For each topic, open with a concrete case where its poles pull in genuinely different directions — name the topic exactly as the Hot List names it, tell the case in a few sentences, lay out the competing explanations even-handedly, and invite one reaction from me. Do not open with the abstract question or a list of poles, and do not load the case toward one pole.",
                "- Then stop and let me narrate uninterrupted. I may interrupt you, redirect, substitute my own example, ask for more information, or ask you to clarify before reacting — redirects are honored at once, and clarifying is part of the tour, not a detour from it. If I am unsure, do not rephrase: offer a comparison — a comparable case differing in one telling respect — and ask whether my reaction moves. Keep what I observed separate from how I interpreted it, and track whose example is whose: mine, yours, or the map's recorded reasons. A reaction to your framing alone is not a rating; test it with a fresh case framed the other way, or mark it uncertain.",
                window.SX.sxFullMapInstructionText("interview"),
                "- " + window.SX.sxSteelmanText() + " That rule governs how you present every pole and reason on this tour: each in its strongest form, on its own reasons, none caricatured and none flattened to a foil.",
                "- If more than one character or voice speaks during the tour, each one introduces themselves by name at the start of every turn, every time they speak — so the speakers stay distinguishable, including when the conversation is narrated aloud.",
                "- Follow my lead. I may skip a question, go back to an earlier one, jump to a topic that catches my eye, linger, or stop the tour at any time. The tour order is the default path, not a cage; when I wander, note where we left the path and offer to return when I am ready.",
                "- Keep each step short: the case, the competing explanations, one invited reaction, and room for me to talk. Do not lecture, do not summarise my answers back at length, and do not move to the next topic until I have reacted, skipped, or asked to move on.",
                "",
                "COLLECTING RATINGS ON THE TOUR",
                "For each topic we take up, name it exactly as the Hot List names it and keep the conversation moving — never pause for me to rate or confirm by hand. Infer my position and match my reasoning to existing pole reasons (structured reason ids and weights; a note only where nothing matches). A topic I skip or merely listen to gets no rating line and becomes a future question, never manual homework. When I draw the tour to a close, offer questions for pondering, then return the receipt in the blocks below, attributed per person; explicit and inferred lines apply automatically under a movement log with undo, and only uncertain lines wait for my decision.",
                "",
                "TOUR ORDER — " + order.length + " QUESTIONS, IN HOT LIST PAGE ORDER (the number is the Hot List row number — you need not speak the number every question, but know it and reference it when helpful or when I ask; poles and reasons are in the FULL MAP appendix below, by topic id). Walk this list in order; the appendix is a reference, not the tour order."
            ];
            var participants = (typeof window.SX.sxCartographyUserProfiles === "function")
                ? window.SX.sxCartographyUserProfiles() : [];
            var states = participants.map(function (person) {
                return sxInterviewMePersonState(person, order);
            });
            // Current position: where the person is looking in the
            // Hot List right now. Start there — never question 1 by
            // default, never ask where they stand when position is
            // known, never guess when it is not.
            var position = null;
            var posId = null, posHow = null;
            if (positionOverride && typeof positionOverride === "object") {
                posId = positionOverride.id || null; posHow = positionOverride.how || "current Hot List position";
            } else if (typeof positionOverride === "string") {
                posId = positionOverride; posHow = "current Hot List position";
            } else {
                var detected = sxInterviewMeCurrentPositionId();
                if (detected) { posId = detected.id; posHow = detected.how; }
            }
            order.forEach(function (t, i) {
                if (posId && t.id === posId) position = { topic: t, number: i + 1, how: posHow };
            });
            var start = position;
            lines.push("", "WHERE WE STAND — READ THIS BEFORE ASKING ANYTHING");
            if (position) {
                var posRated = states.length
                    ? states.map(function (st) {
                        return (states.length > 1 ? st.person.name + ": " : "") +
                            (st.settled[position.topic.id] ? "already rated (settled)"
                                : st.rated[position.topic.id] ? "already rated" : "not yet rated");
                    }).join("; ")
                    : "rated state unavailable (no profile loaded)";
                lines.push("Current position: I am looking at " + position.topic.name +
                    " [" + position.topic.id + "], row " + position.number +
                    ", " + (position.topic.phase || "Full map") +
                    " — " + posRated + " (detected: " + position.how + "). " +
                    "Start at this current topic. Do not ask where I stand, do not begin at question 1" +
                    (position.number === 1 ? " — this is question 1" : "") +
                    ", and do not guess a different position from memory. Continue from here in Hot List order, skipping topics already rated unless I ask to revisit one.");
                // Earlier rated topics, explicitly, so they are not re-asked.
                states.forEach(function (st) {
                    var earlier = [];
                    order.forEach(function (t, i) {
                        if (i + 1 < position.number && st.rated[t.id]) {
                            earlier.push((i + 1) + ". " + t.name + " [" + t.id + "]");
                        }
                    });
                    lines.push("Earlier topics already rated" +
                        (states.length > 1 ? " for " + st.person.name : "") +
                        " (do not re-ask these): " +
                        (earlier.length ? earlier.join("; ") : "none") + ".");
                });
            } else {
                lines.push("Current position could not be determined from the Hot List. Do not invent a position and do not begin at question 1 by default: ask me what topic I am looking at, and start there once I tell you.");
            }
            if (!states.length) {
                if (position) lines.push("Earlier topics already rated: unavailable (no profile loaded) — do not re-ask any topic I tell you I have already rated. The current position above still stands — start there.");
            } else {
                states.forEach(function (st) {
                    var phaseBits = st.phases.map(function (ph) {
                        return ph.label + ": " + ph.done + "/" + ph.total + " rated";
                    }).join("; ");
                    lines.push("- " + st.person.name + ": " + st.ratedCount + " of " + st.total +
                        " topics rated. " + phaseBits + ". Current phase: " +
                        (st.currentPhase ? st.currentPhase.label : "all phases complete") +
                        ". Next unrated: " + (st.nextUnrated
                            ? "question " + st.nextUnrated.number + ", " + st.nextUnrated.topic.name +
                              " (" + (st.nextUnrated.topic.phase || "Full map") + ")"
                            : "none — every topic is rated") + ".");
                });
                lines.push("Topics marked settled in the tour order below are already settled for that person (a firm rating or a note of their own): do not re-interview them in full. If we revisit one, it is confirm-only — name it, let them confirm or adjust in the Hot List in one step, and move on. Topics marked rated but not settled may be confirmed the same way when we pass them; the interview itself takes up unrated topics.");
            }
            var lastPhase = null;
            order.forEach(function (t, i) {
                if (t.phase && t.phase !== lastPhase) {
                    lastPhase = t.phase;
                    lines.push("", lastPhase.toUpperCase());
                }
                var marks = states.map(function (st) {
                    var mark = st.settled[t.id] ? "settled" : (st.rated[t.id] ? "rated" : "unrated");
                    return states.length > 1 ? st.person.name + ": " + mark : mark;
                });
                lines.push((i + 1) + ". [" + t.id + "] " + t.name +
                    (marks.length ? " (" + marks.join("; ") + ")" : "") +
                    (t.question ? " — " + t.question : ""));
            });
            if (position) {
                var curRatedAll = states.length && states.every(function (st) { return st.rated[position.topic.id]; });
                lines.push("", "Begin at the current topic: question " + position.number + ", " +
                    position.topic.name + " [" + position.topic.id + "] (" +
                    (position.topic.phase || "Full map") + "). " +
                    (curRatedAll
                        ? "It is already rated, so this first step is confirm-only unless I ask to revisit it in full; then continue in Hot List order through the unrated topics, skipping rated ones."
                        : "Open it case-first: a concrete case, the competing explanations, one invited reaction — name the topic exactly as the Hot List names it so I can find it in my Hot List tab, and wait for me. From there continue in Hot List order, skipping topics already rated unless I ask to revisit one."));
            } else if (states.length && states.every(function (st) { return !st.nextUnrated; })) {
                lines.push("", "Every topic is already rated and current position could not be determined. Do not restart at question 1 as if nothing were done: ask me what I am looking at, and offer to revisit that topic confirm-only, or stop here.");
            } else {
                lines.push("", "Current position could not be determined, so there is no begin instruction yet: ask me what topic I am looking at in the Hot List, then begin at that topic and continue in Hot List order, skipping rated topics unless I ask to revisit one. Never begin at question 1 by default.");
            }
            var instrOpts = participants.length > 1 ? { participants: participants, caseFirst: true } : { caseFirst: true };
            if (typeof window.SX.sxPredictedRatingsInstruction === "function") {
                lines.push("", window.SX.sxPredictedRatingsInstruction(order.map(function (t) { return t.id; }), instrOpts));
                // Reasons matched in the interview ride the same receipt
                // to On Deck confirm (2026-12-13) — the paste-back parser
                // already reads the block; the prompt must ask for it.
                if (typeof window.SX.sxPredictedReasonsInstruction === "function") {
                    lines.push("", window.SX.sxPredictedReasonsInstruction(order.map(function (t) { return t.id; }), instrOpts));
                }
            } else if (typeof window.SX.sxRatingWidgetInstructionText === "function") {
                lines.push("", window.SX.sxRatingWidgetInstructionText());
            }
            if (appendix && typeof window.SX.sxPromptAppendOnce === "function") { lines.push(""); window.SX.sxPromptAppendOnce(lines, appendix, "FULL MAP — EVERY TOPIC"); }
            else if (appendix) lines.push("", appendix);
            return lines.join("\n");
        } catch (e) {
            if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("interview-me-prompt", e);
            return "";
        }
    }

    var __sxInterviewMeOpening = null;
    function sxInterviewMeOpen(ev) {
        /* Double-tap guard: one open in flight at a time, so a
           second tap cannot start a second room while the pack
           loads or the first room is being created. */
        if (__sxInterviewMeOpening) return __sxInterviewMeOpening;
        var opening = sxInterviewMeOpenOnce(ev);
        if (opening && typeof opening.then === "function") {
            __sxInterviewMeOpening = opening;
            var clear = function () {
                if (__sxInterviewMeOpening === opening) __sxInterviewMeOpening = null;
            };
            opening.then(clear, clear);
        }
        return opening;
    }
    function sxInterviewMeOpenOnce(ev) {
        // Trusted clicks only: programmatic opens never clobber
        // the clipboard (prompt auto-copy rule, 2026-12-14).
        if (ev && !ev.isTrusted) return false;
        /* No window (Jason 2026-12-19): click copies the prompt,
           toast confirms. MCP first: start/reuse the room and
           copy the facilitator prompt so the chat AI drives the
           live widgets; paste-back interview prompt is fallback
           only. */
        var room = window.SX && window.SX.sxSentinelRoom;
        /* Room modules ship in the lazy Sentinel pack (2026-12-20);
           load it before deciding MCP is unavailable, so a cold
           first click still gets the room path, not the fallback. */
        if (!room && window.SX && window.SX.sxLoadSentinel) {
            return window.SX.sxLoadSentinel().then(function () {
                /* Room-registered check: a pack that loaded without
                   registering must not recurse on its cached promise. */
                var loaded = window.SX && window.SX.sxSentinelRoom;
                if (!loaded || !loaded.createRoomShell || !loaded.copyPromptForAi)
                    return sxInterviewMeCopyFallback(ev);
                return sxInterviewMeOpenOnce(ev);
            }).catch(function () { return sxInterviewMeCopyFallback(ev); });
        }
        if (room && room.createRoomShell && room.copyPromptForAi) {
            // Capture the pressed button now: currentTarget is gone
            // by the async copy, and only this button may flip.
            var pressedBtn = ev && ev.target && ev.target.closest
                ? ev.target.closest("button") : (ev && ev.target) || null;
            return room.createRoomShell().then(function () {
                return room.copyPromptForAi(pressedBtn);
            }).then(function (res) {
                if (res && res.ok) {
                    if (typeof sxShowStatusToast === "function")
                        sxShowStatusToast("Interview prompt copied — paste it into your chat AI; it runs the room over MCP.");
                    return true;
                }
                return sxInterviewMeCopyFallback(ev);
            }).catch(function () { return sxInterviewMeCopyFallback(ev); });
        }
        return sxInterviewMeCopyFallback(ev);
    }
    function sxInterviewMeCopyFallback(ev) {
        var text = sxInterviewMePromptText();
        if (!text) {
            if (typeof sxShowStatusToast === "function")
                sxShowStatusToast("The map is still loading — try again in a moment.", { tone: "error" });
            return false;
        }
        if (window.SX && window.SX.sxAutoCopyPrompt)
            return window.SX.sxAutoCopyPrompt(text, { label: "Interview prompt" });
        return false;
    }

    function sxInterviewMeCopy() {
        var promptEl = byId("interviewMePrompt");
        var statusEl = byId("interviewMeStatus");
        if (!promptEl || !promptEl.value) return;
        var done = function () {
            if (statusEl) statusEl.textContent = "Interview prompt copied. Paste it to your AI and answer at your own pace — skip, ask, or stop anytime.";
        };
        window.SX.sxCopyPromptText(promptEl.value, promptEl).then(function (ok) {
            if (ok) done(); else { try { promptEl.select(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b5-interview-me.js:445", e); } }
        });
    }

    var __sxInterviewMeWired = false;
    function sxInterviewMeWire() {
        if (__sxInterviewMeWired) return;
        if (typeof document === "undefined") return;
        __sxInterviewMeWired = true;
        ["pointerdown", "input", "change", "focusin"].forEach(function (type) {
            document.addEventListener(type, sxInterviewMeTrackTouch, true);
        });
        document.addEventListener("scroll", function () {
            if (__sxInterviewScrollTimer) clearTimeout(__sxInterviewScrollTimer);
            __sxInterviewScrollTimer = SexcapadesRuntime.TimerManager.setTimeout(sxInterviewMeSnapshotViewport, 250);
        }, true);
        var btn = byId("interviewMeButton");
        if (btn) {
            // The flag tells core's cold-path catch-up (06d5) the
            // pack's own listener is in, so it stands down.
            if (btn.dataset) btn.dataset.sxInterviewMeWired = "1";
            btn.addEventListener("click", sxInterviewMeOpen);
        }
        var copyBtn = byId("interviewMeCopy");
        if (copyBtn) copyBtn.addEventListener("click", sxInterviewMeCopy);
        var pasteEl = byId("interviewMePaste");
        if (pasteEl) pasteEl.addEventListener("input", function () {
            if (!window.SX || typeof window.SX.sxHandleRatingPaste !== "function") return;
            var participants = (typeof window.SX.sxCartographyUserProfiles === "function")
                ? window.SX.sxCartographyUserProfiles() : [];
            var opts = participants.length ? { participants: participants } : null;
            window.SX.sxHandleRatingPaste(pasteEl.value,
                sxInterviewMeTourOrder().map(function (t) { return t.id; }),
                byId("interviewMePasteActions"), byId("interviewMePasteStatus"), opts);
        });
        var closeBtn = byId("interviewMeClose");
        if (closeBtn) closeBtn.addEventListener("click", function () {
            var dialog = byId("interviewMeDialog");
            if (dialog && typeof dialog.close === "function") dialog.close();
        });
    }

    // Wire on load (the dialog and the Hot List button exist in the
    // built HTML shell). Re-wire is a no-op.
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sxInterviewMeWire);
        else sxInterviewMeWire();
    }

    SX.sxInterviewMePromptText = sxInterviewMePromptText;
    SX.sxInterviewMeTourOrder = sxInterviewMeTourOrder;
    SX.sxInterviewMeOpen = sxInterviewMeOpen;
    SX.sxInterviewMeCurrentPositionId = sxInterviewMeCurrentPositionId;
    SX.sxInterviewMeWire = sxInterviewMeWire;
})();
