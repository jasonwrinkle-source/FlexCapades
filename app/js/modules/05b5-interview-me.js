// Interview Me (2026-12-12, owner ruling): an "Interview me" button
// in the Hot List that produces a copyable prompt for an LLM chat —
// purely a guided tour of the map's questions, in Hot List order
// (popularity of answers, most popular first), one question at a
// time with its poles listed, reasons available for clarification.
// No predicted ratings, no paste-back: it separates the person who
// wants to be walked through the questions from the person running
// an indaba between voices or rating through discussion. Anyone who
// wants positions recorded rates by hand in the app.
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

    // The tour order: every topic on the map, most popular first —
    // popularity of answers through the one popularity reader
    // (SX.sxO6.popularity, the Hot List's own computation), topics
    // with no popularity score last, alphabetical tie-break.
    function sxInterviewMeTourOrder() {
        var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
        if (!Array.isArray(catalog) || !catalog.length) return [];
        var pop = (window.SX.sxO6 && typeof window.SX.sxO6.popularity === "function")
            ? window.SX.sxO6.popularity : null;
        return catalog.map(function (t, i) {
            var score = null;
            if (pop) {
                try { score = pop(t.id, t.name); } catch (e) { score = null; }
            }
            return {
                id: t.id,
                name: t.name || t.id,
                question: clean(t.question),
                score: Number.isFinite(score) ? score : null,
                index: i
            };
        }).sort(function (a, b) {
            var ha = a.score !== null, hb = b.score !== null;
            if (ha !== hb) return ha ? -1 : 1;
            if (ha && hb && a.score !== b.score) return b.score - a.score;
            return String(a.name).localeCompare(String(b.name)) || a.index - b.index;
        });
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
                "You are the interviewer. I want a guided tour of this map's questions — walk me through them, one at a time, and help me understand what each question is asking and what its poles mean. This is a tour, not a test: there is no score, no right answer, and nothing I say here is recorded anywhere.",
                "",
                "HOW THE TOUR WORKS",
                "- Ask one question at a time, in the tour order below (most-answered questions first). For each question: ask the question, then list its poles by their labels, so I can see the shape of the answer before I give one.",
                "- Then stop and let me respond. I may answer in my own words, ask for more information, or ask you to clarify the question, a pole, or a reason before answering. Clarifying is part of the tour, not a detour from it.",
                "- The full map appendix at the end of this prompt lists every topic with its question, its poles, and the recorded reasons for each pole. Draw on it to clarify: explain what a pole means, give the reasons people hold it, and answer my questions about the topic. The reasons are research context — ways people see it — not testimony, and never my position unless I say so myself.",
                "- " + sxInterviewMeSteelmanText() + " That rule governs how you present every pole and reason on this tour: each in its strongest form, on its own reasons, none caricatured and none flattened to a foil.",
                "- Follow my lead. I may skip a question, go back to an earlier one, jump to a topic that catches my eye, linger, or stop the tour at any time. The tour order is the default path, not a cage; when I wander, note where we left the path and offer to return when I am ready.",
                "- Keep each step short: the question, its poles, and room for me to talk. Do not lecture, do not summarise my answers back at length, and do not move to the next question until I have answered, skipped, or asked to move on.",
                "",
                "PURELY A TOUR — NO RATINGS",
                "Do not assign me ratings, scores, or numbers, and do not produce any ratings block, summary table, or paste-back format at the end. Nothing from this conversation is imported anywhere. If I want a position recorded, I will rate it by hand in the app myself; you may remind me of that once, plainly, if I ask how to keep something from the tour.",
                "",
                "TOUR ORDER — " + order.length + " QUESTIONS, MOST-ANSWERED FIRST (topic ids only; each question, its poles and its reasons are stated once in the FULL MAP appendix below — look them up there by topic id)"
            ];
            order.forEach(function (t, i) {
                lines.push((i + 1) + ". [" + t.id + "]");
            });
            lines.push("", "Begin with question 1. Ask it, list its poles, and wait for me.");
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
                ? "Copy this prompt into your AI chat. It walks the questions in Hot List order, one at a time — purely a tour, nothing is recorded."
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
