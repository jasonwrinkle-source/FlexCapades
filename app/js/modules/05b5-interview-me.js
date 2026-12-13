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
// builder in 05b3-map-talk.js) plus the ordered question list, so
// the interviewer can clarify any question, pole, or reason from
// the research context. The tour is about the map, not a profile:
// no profile is required and no profile's ratings are injected.
//
// This module is core (data-bootstrap.js) so the Hot List button
// and dialog work from any view, like conversational cartography.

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
            phases.forEach(function (phase) {
                (phase.ids || []).forEach(function (id) {
                    if (byId[id] && !seen[id]) {
                        seen[id] = true;
                        order.push(byId[id]);
                    }
                });
            });
        } catch (e) { order = []; seen = {}; }
        catalog.forEach(function (t) {
            if (!seen[t.id]) {
                seen[t.id] = true;
                order.push(byId[t.id]);
            }
        });
        return order;
    }

    // The steelman rule, canonical wording: read it from the indaba
    // copy when the Scribe pack has loaded, else the same words
    // verbatim (the pack is lazy; the tour must not wait on it).
    function sxInterviewMeSteelmanText() {
        var copy = (typeof window !== "undefined" && window.SX) ? window.SX.SX_INDABA_COPY : null;
        if (copy && copy.steelman) return copy.steelman;
        return "STEELMAN — BINDING: Present every voice's reasoning in its strongest form, on its own reasons, without caricature and without flattening any voice to a foil or a straw man. No voice is an opponent to be defeated; each is a perspective to be understood at its best before it is compared, questioned, or answered.";
    }

    function sxInterviewMeSkinName() {
        try {
            var id = window.SX.SX_ACTIVE_SKIN || "";
            var skins = window.SX.SX_SKINS;
            if (id && skins && skins[id] && skins[id].name) return skins[id].name;
            return "";
        } catch (e) { return ""; }
    }

    // The Interview Me prompt: instructions, the ordered question
    // list, then the full map appendix. Returns "" when the skin
    // catalog is unavailable, so the dialog can say so plainly
    // instead of offering a broken prompt.
    function sxInterviewMePromptText() {
        try {
            var order = sxInterviewMeTourOrder();
            if (!order.length) return "";
            var appendix = (typeof window.SX.sxFullMapAppendixText === "function")
                ? window.SX.sxFullMapAppendixText() : "";
            var skinName = sxInterviewMeSkinName();
            var lines = [
                "INTERVIEW ME — A GUIDED TOUR OF " + (skinName ? "THE " + skinName.toUpperCase() + " MAP" : "THIS MAP"),
                "",
                "You are the interviewer. I want a guided tour of this map's questions — walk me through them, one at a time, and help me understand what each question is asking and what its poles mean. This is a tour, not a test: there is no score and no right answer. As we take up each topic, name it exactly as the Hot List names it: I keep the Hot List open in a second tab and set or confirm my rating there (it saves itself as I move it; there is no Save button), and at the end you will return the collected ratings in the paste-back block below — nothing is recorded until I confirm them in the app.",
                "",
                "HOW THE TOUR WORKS",
                "- Ask one question at a time, in the tour order below (Guided Ladder order, the order the Hot List displays them). For each question: ask the question, then list its poles by their labels, so I can see the shape of the answer before I give one.",
                "- Then stop and let me respond. I may answer in my own words, ask for more information, or ask you to clarify the question, a pole, or a reason before answering. Clarifying is part of the tour, not a detour from it.",
                "- The full map appendix at the end of this prompt lists every topic with its question, its poles, and the recorded reasons for each pole. Draw on it to clarify: explain what a pole means, give the reasons people hold it, and answer my questions about the topic. The reasons are research context — ways people see it — not testimony, and never my position unless I say so myself.",
                "- " + sxInterviewMeSteelmanText() + " That rule governs how you present every pole and reason on this tour: each in its strongest form, on its own reasons, none caricatured and none flattened to a foil.",
                "- If more than one character or voice speaks during the tour, each one introduces themselves by name at the start of every turn, every time they speak — so the speakers stay distinguishable, including when the conversation is narrated aloud.",
                "- Follow my lead. I may skip a question, go back to an earlier one, jump to a topic that catches my eye, linger, or stop the tour at any time. The tour order is the default path, not a cage; when I wander, note where we left the path and offer to return when I am ready.",
                "- Keep each step short: the question, its poles, and room for me to talk. Do not lecture, do not summarise my answers back at length, and do not move to the next question until I have answered, skipped, or asked to move on.",
                "",
                "COLLECTING RATINGS ON THE TOUR",
                "For each topic we take up, follow the DUAL TAB instruction below: name the topic exactly as the Hot List names it, state any position you infer from what I said in plain text, and wait for me to set or confirm my rating in the Hot List tab before we move to the next question. A topic I skip or merely listen to gets no rating line and waits for me to rate it manually. At the end, return every collected rating in the paste-back block in the PREDICTED RATINGS instruction below, values I set by hand marked as set by hand in the Hot List, attributed per person. Nothing is recorded until I confirm it in the app.",
                "",
                "TOUR ORDER — " + order.length + " QUESTIONS, IN HOT LIST PAGE ORDER (the number is the Hot List row number — you need not speak the number every question, but know it and reference it when helpful or when I ask; poles and reasons are in the FULL MAP appendix below, by topic id). Walk this list in order; the appendix is a reference, not the tour order."
            ];
            order.forEach(function (t, i) {
                lines.push((i + 1) + ". [" + t.id + "] " + t.name + (t.question ? " — " + t.question : ""));
            });
            lines.push("", "Begin with question 1. Ask it, list its poles, name the topic exactly as the Hot List names it so I can find it in my Hot List tab, and wait for me.");
            var participants = (typeof window.SX.sxCartographyUserProfiles === "function")
                ? window.SX.sxCartographyUserProfiles() : [];
            var instrOpts = participants.length > 1 ? { participants: participants } : null;
            if (typeof window.SX.sxPredictedRatingsInstruction === "function") {
                lines.push("", window.SX.sxPredictedRatingsInstruction(order.map(function (t) { return t.id; }), instrOpts));
            } else if (typeof window.SX.sxRatingWidgetInstructionText === "function") {
                lines.push("", window.SX.sxRatingWidgetInstructionText());
            }
            if (appendix) lines.push("", appendix);
            return lines.join("\n");
        } catch (e) {
            if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("interview-me-prompt", e);
            return "";
        }
    }

    function sxInterviewMeOpen() {
        var dialog = byId("interviewMeDialog");
        var promptEl = byId("interviewMePrompt");
        var statusEl = byId("interviewMeStatus");
        var text = sxInterviewMePromptText();
        if (promptEl) promptEl.value = text;
        if (statusEl) {
            statusEl.textContent = text
                ? "Copy this prompt into your AI chat. It walks the questions in Guided Ladder order, one at a time, naming each topic for you to rate in this Hot List tab — keep both tabs open; paste the reply back below and confirm the collected ratings On Deck."
                : "The map is still loading — try again in a moment.";
        }
        if (dialog && typeof dialog.showModal === "function" && !dialog.open) {
            try { dialog.showModal(); } catch (e) { dialog.setAttribute("open", ""); }
        }
    }

    function sxInterviewMeCopy() {
        var promptEl = byId("interviewMePrompt");
        var statusEl = byId("interviewMeStatus");
        if (!promptEl || !promptEl.value) return;
        var done = function () {
            if (statusEl) statusEl.textContent = "Interview prompt copied. Paste it to your AI and answer at your own pace — skip, ask, or stop anytime.";
        };
        try {
            if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(promptEl.value).then(done, function () { promptEl.select(); });
            } else {
                promptEl.select();
                if (document.execCommand) document.execCommand("copy");
                done();
            }
        } catch (e) { try { promptEl.select(); } catch (e2) {} }
    }

    var __sxInterviewMeWired = false;
    function sxInterviewMeWire() {
        if (__sxInterviewMeWired) return;
        if (typeof document === "undefined") return;
        __sxInterviewMeWired = true;
        var btn = byId("interviewMeButton");
        if (btn) btn.addEventListener("click", sxInterviewMeOpen);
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
    SX.sxInterviewMeWire = sxInterviewMeWire;
})();
