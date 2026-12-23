    // The user answers the current question. Records it in the
    // Socratic encounter (the contract) and in the transcript, then
    // advances. Empty text is refused (use Pass or "I don't know").
    // With more than one person, the turn is attributed by turn
    // order — the lead named in the guide's question — unless the
    // person introduced themselves ("This is [Name]:"), in which
    // case the introduction wins and the turn belongs to the
    // introducer, not to whoever's turn it was.
    function sxCartographyAnswer(text) {
        var st = __sxCartography;
        if (!st || st.status !== "active") return { ok: false, reason: "not-active" };
        var clean = String(text == null ? "" : text).trim();
        if (!clean) return { ok: false, reason: "empty" };
        var tid = sxCartographyCurrentTopicId();
        var speakerId = null;
        if (st.multi && st.participants && st.participants.length > 1) {
            var expectedId = null;
            for (var i = st.transcript.length - 1; i >= 0; i--) {
                if (st.transcript[i].role === "guide" && st.transcript[i].kind === "question") { expectedId = st.transcript[i].leadId || null; break; }
            }
            var parsed = sxCartographyParseSpeaker(clean, expectedId, st.participants);
            speakerId = parsed.speakerId;
            clean = parsed.cleanText;
            if (!clean) return { ok: false, reason: "empty" };
        }
        var api = socraticApi();
        try { if (api && st.enc) api.answer(st.enc, clean); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:498", e); }
        st.transcript.push({ role: "user", kind: "answer", text: clean, topicId: tid, speakerId: speakerId, speakerName: sxCartographySpeakerName(st, speakerId) });
        st.index += 1;
        if (!sxCartographyAskCurrent(false)) sxCartographyShowLookback();
        else sxCartographyRender();
        return { ok: true };
    }

    // Pass / decline: records only that it happened — never a
    // position (S1/S6). The topic stays unknown and can be re-asked
    // in a later round; this conversation moves on.
    function sxCartographyPass(kind) {
        var st = __sxCartography;
        if (!st || st.status !== "active") return { ok: false, reason: "not-active" };
        var tid = sxCartographyCurrentTopicId();
        var api = socraticApi();
        try { if (api && st.enc) api.pass(st.enc, kind === "decline" ? "decline" : "pass"); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:514", e); }
        // A pass is by the person whose turn it was (the lead).
        var speakerId = (st.multi) ? sxCartographyCurrentLeadId(st) : null;
        st.transcript.push({ role: "user", kind: kind === "decline" ? "decline" : "pass", text: "", topicId: tid, speakerId: speakerId, speakerName: sxCartographySpeakerName(st, speakerId) });
        if (tid) st.passed[tid] = true;
        st.index += 1;
        if (!sxCartographyAskCurrent(false)) sxCartographyShowLookback();
        else sxCartographyRender();
        return { ok: true };
    }

    // "I don't know": recorded as unknown, never as neutral. It is a
    // pass in the Socratic contract (not an answer with content) and
    // an explicit "unknown" turn in the transcript, so the look-back
    // leaves that topic unset.
    function sxCartographyUnknown() {
        var st = __sxCartography;
        if (!st || st.status !== "active") return { ok: false, reason: "not-active" };
        var tid = sxCartographyCurrentTopicId();
        var api = socraticApi();
        try { if (api && st.enc) api.pass(st.enc, "pass"); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:534", e); }
        // "I don't know" is by the person whose turn it was.
        var speakerId = (st.multi) ? sxCartographyCurrentLeadId(st) : null;
        st.transcript.push({ role: "user", kind: "unknown", text: "I don't know.", topicId: tid, speakerId: speakerId, speakerName: sxCartographySpeakerName(st, speakerId) });
        if (tid) st.passed[tid] = true;
        st.index += 1;
        if (!sxCartographyAskCurrent(false)) sxCartographyShowLookback();
        else sxCartographyRender();
        return { ok: true };
    }

    // Retract the last answer: removes it from the transcript (and
    // the Socratic encounter prunes dependent questions). The
    // conversation re-asks that topic.
    function sxCartographyRetract() {
        var st = __sxCartography;
        if (!st || st.status !== "active") return { ok: false, reason: "not-active" };
        var last = null;
        for (var i = st.transcript.length - 1; i >= 0; i--) {
            if (st.transcript[i].role === "user" && st.transcript[i].kind === "answer") { last = st.transcript[i]; break; }
        }
        if (!last) return { ok: false, reason: "not-found" };
        var api = socraticApi();
        try {
            if (api && st.enc) {
                var encAns = null;
                for (var j = st.enc.turns.length - 1; j >= 0; j--) {
                    if (st.enc.turns[j].kind === "answer") { encAns = st.enc.turns[j]; break; }
                }
                if (encAns) api.retract(st.enc, encAns.id);
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:565", e); }
        // Remove the answer and the guide question that prompted it
        // (it will be re-asked), and rewind the index to that topic.
        // The rotation rewinds with it, so the re-asked question
        // gets the same lead as before.
        var idx = st.transcript.indexOf(last);
        st.transcript.splice(idx, 1);
        for (var k = st.transcript.length - 1; k >= 0; k--) {
            if (st.transcript[k].role === "guide" && st.transcript[k].topicId === last.topicId) { st.transcript.splice(k, 1); break; }
        }
        if (st.askedCount > 0) st.askedCount -= 1;
        delete st.covered[last.topicId];
        st.index = st.topicIds.indexOf(last.topicId);
        if (st.index < 0) st.index = 0;
        sxCartographyAskCurrent(false);
        sxCartographyRender();
        return { ok: true };
    }

    // Yield / resume: pause the conversation (participant-owned).
    function sxCartographyYield() {
        var st = __sxCartography;
        if (!st) return { ok: false, reason: "not-active" };
        var api = socraticApi();
        try { if (api && st.enc) api.yieldEncounter(st.enc); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:589", e); }
        st.status = "yielded";
        sxCartographyRender();
        return { ok: true };
    }
    function sxCartographyResume() {
        var st = __sxCartography;
        if (!st || st.status !== "yielded") return { ok: false, reason: "not-yielded" };
        var api = socraticApi();
        try { if (api && st.enc) { api.acknowledgeReview(st.enc); api.resume(st.enc); } } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:598", e); }
        st.status = "active";
        sxCartographyRender();
        return { ok: true };
    }

    // Stop: close the encounter and show the look-back. Stopping
    // loses nothing already confirmed and invents nothing for what
    // was not discussed — the look-back runs on whatever was said.
    function sxCartographyStop(ev) {
        var st = __sxCartography;
        if (!st) return { ok: false, reason: "not-active" };
        var api = socraticApi();
        try { if (api && st.enc) api.close(st.enc); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:611", e); }
        st.status = "closed";
        sxCartographyShowLookback(ev);
        return { ok: true };
    }

    // ---- Look-back prompt template ----
    // The one new prompt: transcript + First Ladder topics + the
    // design's distinctions as instructions + the existing
    // predicted-ratings / predicted-reasons instructions + what the
    // person has already said. It produces the existing
    // predicted-ratings block format — no new parser, no new block
    // format.
    //
    // Pure core (transcript + topicIds in, prompt out) so the
    // validation harness can call it directly with synthetic data;
    // sxCartographyLookbackPrompt wraps it with the live state.
    function sxCartographyBuildLookbackPrompt(transcript, topicIds, opts) {
        transcript = transcript || [];
        topicIds = topicIds || [];
        var people = (opts && Array.isArray(opts.participants)) ? opts.participants : null;
        var multi = !!(people && people.length > 1);
        var skinName = "";
        try {
            var skin = (SX && typeof SX.sxMapTalkSkin === "function") ? SX.sxMapTalkSkin() : null;
            skinName = skin ? (skin.name || skin.id || "") : "";
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:637", e); }
        var parts = [];
        parts.push("CONVERSATIONAL CARTOGRAPHY — LOOK-BACK");
        if (multi) {
            var names = people.map(function (p) { return p.name; });
            parts.push("You are looking back over a conversation about the " + (skinName || "map") + " map. " + names.join(" and ") + " talked with a guide about the map's big questions. Your job is to predict each person's likely post-indaba positions: a genuine, reasoned forecast grounded in what THEY actually said and in what the indaba developed — never a copy of the ratings they came in with, and never movement manufactured for them. Attribute every statement to the person who said it (the speaker label on each turn below).");
            parts.push("The guide steered the talk toward where they agree and where they disagree — that agreement and disagreement is the point of the conversation. Give each person their own predictions, under their own PROFILE section in the ratings block.");
        } else {
            parts.push("You are looking back over a conversation about the " + (skinName || "map") + " map. The person talked with a guide about the map's big questions. Your job is to predict their likely post-indaba positions: a genuine, reasoned forecast grounded in what they actually said and in what the indaba developed — never a copy of the ratings they came in with, and never movement manufactured for them.");
        }
        parts.push("");
        parts.push("THE CONVERSATION (in order — the guide's questions and the people's replies):");
        if (!transcript.length) parts.push("(No conversation yet.)");
        transcript.forEach(function (t) {
            // In a multi-person talk every turn carries its speaker's
            // name; in a one-person talk the person is just "Person".
            var who = (multi && t.speakerName) ? t.speakerName : "Person";
            if (t.role === "guide") parts.push("Guide: " + t.text);
            else if (t.kind === "answer") parts.push(who + ": " + t.text);
            else if (t.kind === "unknown") parts.push(who + ": I don't know. (Uncertain — recorded as unknown, never as neutral.)");
            else if (t.kind === "decline") parts.push(who + ": declined to answer. (A decline is not a position.)");
            else parts.push(who + ": passed on that question. (A pass is not a position.)");
        });
        parts.push("");
        parts.push("THE DISTINCTIONS — these are rules, not suggestions. A suggestion that violates one is rejected, not softened:");
        parts.push("- Discovery vs prediction: the conversation and this rating proposal are separate passes. Forecast from what was said above and from the discovery the indaba developed — the insights, connections, tensions and reframings — weighing advocacy, receptivity, compatibility with existing conviction, and the substance of the reasoning, never mere advocacy or airtime. Explicit and inferred lines apply automatically on paste-back under a movement log with undo; only genuinely uncertain lines wait for the person's decision.");
        parts.push("- Explicit vs inferred: mark each suggestion by its basis. Explicit means the person stated it in their own words; inferred means it is a forecast that follows from what they said and what the indaba developed. Inferred is the weaker claim and is always labelled as such (the reason must say so). Never manufacture a change of mind: reporting movement as fact that did not happen is forbidden, while a legitimate prediction — a provisional forecast of possible movement — is the job.");
        // Say the reason why (2026-12-11, owner order): the
        // look-back states the person's reason in plain words in
        // its output — it does not merely point at the transcript
        // and leave the meaning to be inferred from it.
        parts.push("- Match the reason structurally: when an explained position matches an existing pole reason in the appendix, encode that reason id with a weight in REASON_WEIGHTS — structured reasons compare across people and AIs. A free-text note/annotation is only for reasoning no recorded reason covers; never file a self-written sentence where a recorded reason fits, and use any notes carried in this prompt as working material to open from and test, not decoration.");
        parts.push("- State the reason why: for every topic you infer a rating for, say the person's reason in plain words — the reason they gave during the talk, as they said it. Do not merely point at the transcript and infer a rating from it; the reason itself is part of the output. Prefer a reason the person stated over a reason merely listed in the prompt. If the person never gave a reason for a topic, say so plainly rather than borrowing one from the list.");
        parts.push("- Considering vs endorsed: curiosity is not willingness, and willingness is not endorsement. Advocacy moves in a prediction only on explicit endorsement: without it, predicted advocacy stays at the person's existing rating. A person who says something sounds interesting but they have never tried it is considering — forecast receptivity, appreciation or uncertainty from that if the evidence supports it, but never move their advocacy for it.");
        parts.push("- Unknown vs neutral: a missing rating means no position, never neutral (0). A pass, an \"I don't know\", a decline, a topic never reached, and a topic the person merely listened to without expressing an opinion are all unknown — leave them unset, with no predicted line and no receptivity nudge; they wait as future questions, never manual homework. Prediction applies where an opinion was expressed during the discussion.");
        parts.push("- Experience vs desire: what the person has done is experience; what they want is desire. Competence is not enjoyment; fantasy is not intention. A person who has done something for years but is tired of it does not get a high desire rating from their experience, and a person who has never tried something but wants to does not get an experience rating.");
        parts.push("- Advocacy vs receptivity: a statement of support (\"I love this\") is advocacy; a statement of openness (\"I'd try it\") is receptivity. They are separate flanks — never blend them into one number, and never assume openness means acceptance. Advocacy values in the ratings block — written explicitly as pole@advocacy=value, or line@advocacy=value on a line topic — move only on explicit endorsement; forecast receptivity numerically as pole@receptivity=value, or line@receptivity=value on a line topic — receptivity is the flank a prediction can most legitimately write after listening — and name appreciation and uncertainty in the reason line.");
        parts.push("- Never infer sensitive traits: do not infer a sensitive trait (health, sexuality, belief, politics, or anything in that class) from the conversation, even if it seems to point that way. If a topic touches one, leave it unrated.");
        parts.push("- Never invent a preference: a topic the person expressed no opinion on gets no suggestion — it waits as a future question. Where the evidence is thin, say so in the reason rather than guessing; predicted movement may equally be a strengthened conviction, weakened opposition, greater appreciation, greater uncertainty, or no change whatsoever.");
        parts.push("- Starting point, not outcome: if WHAT THIS PERSON HAS ALREADY SAID (below) already records a rating on a topic, that rating is where the prediction starts, not where it must end. A predicted advocacy value may differ from it only where the person explicitly endorsed the new position during the discussion; receptivity, appreciation, uncertainty and reason weights are forecast genuinely from the indaba's discovery. Movement is never silent — the movement log names every change before-to-after with undo.");
        if (multi) {
            parts.push("- Agreement vs disagreement: the talk steered toward where they agree and where they disagree. A topic they agree on gets the same direction from both; a topic they disagree on gets different directions — never average them into one middle position, and never copy one person's rating onto the other. Each person's rating comes only from what THAT person said.");
            parts.push("- Never attribute by guessing: a turn belongs to the person its speaker label names, or to the person whose turn it was. If a turn's speaker is unclear, leave that topic unrated for both people rather than guessing who said it.");
        }
        parts.push("");
        // What the person has already said (settled positions) — the
        // inference material the map-talk prompt already builds.
        try {
            if (SX && typeof SX.sxMapTalkKnownPositionsBlock === "function") {
                var known = SX.sxMapTalkKnownPositionsBlock(topicIds);
                if (known) parts.push(known);
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:689", e); }
        if (parts[parts.length - 1] !== "") parts.push("");
        // The topics, in First Ladder order, with pole keys and labels
        // so the AI knows what each pole means.
        parts.push("THE TOPICS (First Ladder order — the questions that most rapidly separate the map's voices come first):");
        topicIds.forEach(function (tid) {
            var info = sxCartographyTopicInfo(tid);
            var poleBits = info.poles.map(function (p) { return p.key + " (" + p.label + ")"; });
            parts.push("- " + info.label + " [" + tid + "]: " + info.question + (poleBits.length ? " Poles: " + poleBits.join(", ") + "." : ""));
        });
        parts.push("");
        // Full map every time (2026-12-12, owner ruling): the
        // look-back may predict any topic the conversation actually
        // reached, including unrated territory — so the whole map
        // (topics, poles, reasons) rides in the prompt, not only
        // the First Ladder questions above.
        try {
            if (SX && typeof SX.sxFullMapInstructionText === "function") parts.push(SX.sxFullMapInstructionText());
            if (SX && typeof SX.sxFullMapAppendixText === "function") {
                var appendix = SX.sxFullMapAppendixText();
                if (appendix && typeof SX.sxPromptAppendOnce === "function") SX.sxPromptAppendOnce(parts, appendix, "FULL MAP — EVERY TOPIC");
                else if (appendix) parts.push(appendix);
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:712", e); }
        parts.push("");
        var instrOpts = multi ? { participants: people } : null;
        try {
            if (SX && typeof SX.sxPredictedRatingsInstruction === "function") parts.push(SX.sxPredictedRatingsInstruction(topicIds, instrOpts));
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:717", e); }
        parts.push("");
        try {
            if (SX && typeof SX.sxPredictedReasonsInstruction === "function") parts.push(SX.sxPredictedReasonsInstruction(topicIds, instrOpts));
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:721", e); }
        parts.push("");
        try {
            if (SX && typeof SX.sxPredictedAnnotationsInstruction === "function") parts.push(SX.sxPredictedAnnotationsInstruction(topicIds, instrOpts));
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:725", e); }
        return parts.join("\n");
    }

    // Live wrapper: build the look-back prompt from the current
    // conversation state.
    function sxCartographyLookbackPrompt() {
        var st = __sxCartography;
        if (!st) return "";
        var opts = (st.multi && st.participants && st.participants.length > 1) ? { participants: st.participants } : null;
        return sxCartographyBuildLookbackPrompt(st.transcript, st.topicIds, opts);
    }

    // ---- Dialog ----
    function sxCartographyOpenDialog() {
        try {
            var dlg = byId("cartographyDialog");
            if (!dlg) return;
            if (typeof window.SX.sxDialog !== "undefined" && window.SX.sxDialog.openById) { window.SX.sxDialog.openById("cartographyDialog"); return; }
            if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); }
            else dlg.setAttribute("open", "");
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:746", e); }
    }
    function sxCartographyCloseDialog() {
        try {
            var dlg = byId("cartographyDialog");
            if (!dlg) return;
            if (typeof dlg.close === "function" && dlg.open) dlg.close();
            else dlg.removeAttribute("open");
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:754", e); }
    }

    // Render the dialog from the state: transcript, current guide
    // turn, listen affordance, and the look-back section (hidden
    // until the conversation ends or the person asks for it).
    function sxCartographyRender() {
        var st = __sxCartography;
        var transcriptEl = byId("cartographyTranscript");
        if (transcriptEl) {
            transcriptEl.replaceChildren();
            if (st) {
                st.transcript.forEach(function (t) {
                    var div = document.createElement("div");
                    div.className = "cartography-turn cartography-turn-" + t.role + " cartography-kind-" + t.kind;
                    // In a multi-person talk every user turn is
                    // labeled with its speaker's name; in a
                    // one-person talk the person is just "You".
                    var who = (st.multi && t.speakerName) ? t.speakerName : "You";
                    if (t.role === "guide") div.textContent = "Guide: " + t.text;
                    else if (t.kind === "answer") div.textContent = who + ": " + t.text;
                    else if (t.kind === "unknown") div.textContent = who + ": I don't know.";
                    else if (t.kind === "decline") div.textContent = "(" + who + " declined to answer.)";
                    else div.textContent = "(" + who + " passed.)";
                    transcriptEl.appendChild(div);
                });
                transcriptEl.scrollTop = transcriptEl.scrollHeight;
            }
        }
        var listenEl = byId("cartographyListen");
        var listenBtn = byId("cartographyListenBtn");
        var listenText = byId("cartographyListenText");
        if (st && st.status === "active") {
            var tid = sxCartographyCurrentTopicId();
            var lt = tid ? sxCartographyListenText(tid) : "";
            if (listenEl) listenEl.hidden = !lt;
            if (listenBtn) listenBtn.disabled = !lt;
            if (listenText && lt) listenText.textContent = lt;
            if (listenText && !lt) listenText.textContent = "";
        } else {
            if (listenEl) listenEl.hidden = true;
        }
        var statusEl = byId("cartographyStatus");
        if (statusEl) {
            if (!st) statusEl.textContent = "";
            else if (st.status === "yielded") statusEl.textContent = "Paused. Resume when you're ready — nothing is lost.";
            else if (st.status === "closed") statusEl.textContent = "Conversation ended. See what it drew out below.";
            else if (st.multi && st.participants && st.participants.length > 1) {
                var names = st.participants.map(function (p) { return p.name; }).join(" and ");
                statusEl.textContent = "A conversation about this map — " + names + ", speaking in turn. Explicit and inferred ratings apply from the receipt, with a movement log and undo.";
            }
            else statusEl.textContent = (st.pathway === "encounter" ? "A conversation about this map." : "Answering questions about this map, one at a time.") + " Explicit and inferred ratings apply from the receipt, with a movement log and undo.";
        }
        var answerEl = byId("cartographyAnswer");
        var sendBtn = byId("cartographySend");
        var passBtn = byId("cartographyPass");
        var unknownBtn = byId("cartographyUnknown");
        var active = !!(st && st.status === "active");
        if (answerEl) answerEl.disabled = !active;
        if (sendBtn) sendBtn.disabled = !active;
        if (passBtn) passBtn.disabled = !active;
        if (unknownBtn) unknownBtn.disabled = !active;
        var yieldBtn = byId("cartographyYield");
        var resumeBtn = byId("cartographyResume");
        if (yieldBtn) yieldBtn.disabled = !(st && st.status === "active");
        if (resumeBtn) resumeBtn.disabled = !(st && st.status === "yielded");
    }

    // Show the look-back section: the prompt (copyable) and the
    // paste-back field (the map-talk one-shot pattern). Nothing is
    // recorded by showing it.
    function sxCartographyShowLookback(ev) {
        var st = __sxCartography;
        if (!st) return;
        var lb = byId("cartographyLookback");
        if (lb) lb.hidden = false;
        var promptEl = byId("cartographyLookbackPrompt");
        if (promptEl) promptEl.value = sxCartographyLookbackPrompt();
        var pasteEl = byId("cartographyPaste");
        if (pasteEl) pasteEl.value = "";
        var statusEl = byId("cartographyPasteStatus");
        if (statusEl) statusEl.textContent = "";
        var container = byId("cartographyPasteActions");
        if (container) { container.replaceChildren(); container.hidden = true; }
        sxCartographyRender();
        // Prompt auto-copy (2026-12-14, Jason): showing/refreshing
        // the look-back generates its prompt, so copy it too.
        if (ev && ev.isTrusted && promptEl && promptEl.value && window.SX && window.SX.sxAutoCopyPrompt) {
            window.SX.sxAutoCopyPrompt(promptEl.value, { label: "Look-back prompt", statusEl: statusEl, textarea: promptEl, copyBtn: byId("cartographyCopyLookback") });
        }
    }

    // Paste-back for the conversation: the existing map-talk handler
    // (fail-closed per block, pending store, "Go to Hot List" button).
    // The scope is this conversation's First Ladder topic list.
    function sxCartographyHandlePaste() {
        var st = __sxCartography;
        if (!st) return { ratings: null, reasons: null };
        var pasteEl = byId("cartographyPaste");
        var container = byId("cartographyPasteActions");
        var statusEl = byId("cartographyPasteStatus");
        if (!pasteEl || !SX.sxHandleRatingPaste) return { ratings: null, reasons: null };
        // Multi-person: pass the participants so the parser
        // attributes each prediction to the person who said it and
        // files it under that person's profile id — one paste-back
        // covers everyone; switching profile tabs shows each
        // person's pending predictions from the same paste-back.
        var opts = (st.multi && st.participants && st.participants.length > 1) ? { participants: st.participants } : null;
        return SX.sxHandleRatingPaste(pasteEl.value, st.topicIds, container, statusEl, opts);
    }

    // Start a pathway, waiting for the lazy features pack when it
    // has not loaded yet. The pack loads on first pointer interaction,
    // so the very click that starts the conversation kicks the load —
    // but the load is asynchronous, and a bare sxCartographyStart
    // would find no engine and silently do nothing. Wait for the
    // load (one retry), and say so in the status instead of leaving
    // the person on the pathway choice with no feedback.
    function sxCartographyStartPathway(pathway) {
        var st = sxCartographyStart(pathway);
        if (st) return st;
        var statusEl = byId("cartographyStatus");
        var done = function () {
            var st2 = sxCartographyStart(pathway);
            if (!st2) {
                var msg = socraticApi()
                    ? "There's nothing to talk about on this map yet."
                    : "The conversation couldn't start — try again in a moment.";
                if (statusEl) statusEl.textContent = msg;
            }
        };
        if (statusEl) statusEl.textContent = "Loading the conversation — one moment…";
        var loader = (SX && typeof SX.sxLoadFeatures === "function") ? SX.sxLoadFeatures() : null;
        if (loader && typeof loader.then === "function") loader.then(done, done);
        else /* raw timer: must survive bfcache/pagehide — fallback: loader completion guarantee */ setTimeout(done, 500);
        return null;
    }

    // ---- Wiring ----
    var __sxCartographyWired = false;
    function sxCartographyWire() {
        if (__sxCartographyWired) return;
        if (typeof document === "undefined") return;
        __sxCartographyWired = true;
        // "Talk about this map" Hot List entry removed
        // (2026-12-12, owner order): Interview Me covers the
        // answer-questions path and Setter/Scribe zero-profile
        // cover the conversation path. The cartography dialog
        // and composers remain for those flows.
        var encBtn = byId("cartographyPathEncounter");
        if (encBtn) encBtn.addEventListener("click", function () { sxCartographyStartPathway("encounter"); });
        var intBtn = byId("cartographyPathInterview");
        if (intBtn) intBtn.addEventListener("click", function () { sxCartographyStartPathway("interview"); });
        var sendBtn = byId("cartographySend");
        if (sendBtn) sendBtn.addEventListener("click", function () {
            var a = byId("cartographyAnswer");
            var r = sxCartographyAnswer(a ? a.value : "");
            if (r.ok && a) a.value = "";
            else if (r.reason === "empty") { var s = byId("cartographyStatus"); if (s) s.textContent = "Write something, or Pass, or say you don't know."; }
        });
        var answerEl = byId("cartographyAnswer");
        if (answerEl) answerEl.addEventListener("keydown", function (ev) {
            if (ev && ev.key === "Enter" && !ev.shiftKey) {
                ev.preventDefault();
                if (sendBtn) sendBtn.click();
            }
        });
        var passBtn = byId("cartographyPass");
        if (passBtn) passBtn.addEventListener("click", function () { sxCartographyPass("pass"); });
        var unknownBtn = byId("cartographyUnknown");
        if (unknownBtn) unknownBtn.addEventListener("click", function () { sxCartographyUnknown(); });
        var retractBtn = byId("cartographyRetract");
        if (retractBtn) retractBtn.addEventListener("click", function () { sxCartographyRetract(); });
        var yieldBtn = byId("cartographyYield");
        if (yieldBtn) yieldBtn.addEventListener("click", function () { sxCartographyYield(); });
        var resumeBtn = byId("cartographyResume");
        if (resumeBtn) resumeBtn.addEventListener("click", function () { sxCartographyResume(); });
        var stopBtn = byId("cartographyStop");
        if (stopBtn) stopBtn.addEventListener("click", function (ev) { sxCartographyStop(ev); });
        var listenBtn = byId("cartographyListenBtn");
        if (listenBtn) listenBtn.addEventListener("click", function () {
            var lt = byId("cartographyListenText");
            if (lt) lt.hidden = !lt.hidden;
        });
        var lookbackBtn = byId("cartographyLookbackBtn");
        if (lookbackBtn) lookbackBtn.addEventListener("click", function (ev) { sxCartographyShowLookback(ev); });
        var copyBtn = byId("cartographyCopyLookback");
        if (copyBtn) copyBtn.addEventListener("click", function () {
            var p = byId("cartographyLookbackPrompt");
            if (!p) return;
            var done = function () { var s = byId("cartographyPasteStatus"); if (s) s.textContent = "Look-back prompt copied. Paste it to your AI, then paste the reply back below."; };
            window.SX.sxCopyPromptText(p.value, p).then(function (ok) {
                if (ok) done(); else { try { p.select(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:946", e); } }
            });
        });
        var pasteEl = byId("cartographyPaste");
        if (pasteEl) pasteEl.addEventListener("input", function () { sxCartographyHandlePaste(); });
        var closeBtn = byId("cartographyClose");
        if (closeBtn) closeBtn.addEventListener("click", function () { sxCartographyCloseDialog(); });
    }

    // Open the dialog at the pathway choice (encounter-first is the
    // default entry for a new user; interview-first is the deliberate
    // path). The choice is presented once, in plain words.
    function sxCartographyChoosePathway() {
        sxCartographyOpenDialog();
        var choice = byId("cartographyPathwayChoice");
        if (choice) choice.hidden = false;
        var conv = byId("cartographyConversation");
        if (conv) conv.hidden = true;
        var lb = byId("cartographyLookback");
        if (lb) lb.hidden = true;
        var st = __sxCartography;
        if (st && st.status === "active") {
            if (choice) choice.hidden = true;
            if (conv) conv.hidden = false;
            sxCartographyRender();
        }
    }

    // Wire on load (the dialog and the Hot List button exist in the
    // built HTML shell). Re-wire is a no-op.
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sxCartographyWire);
        else sxCartographyWire();
    }

    SX.sxCartographyState = sxCartographyState;
    SX.sxCartographyStart = sxCartographyStart;
    SX.sxCartographyStartPathway = sxCartographyStartPathway;
    SX.sxCartographyAnswer = sxCartographyAnswer;
    SX.sxCartographyPass = sxCartographyPass;
    SX.sxCartographyUnknown = sxCartographyUnknown;
    SX.sxCartographyRetract = sxCartographyRetract;
    SX.sxCartographyYield = sxCartographyYield;
    SX.sxCartographyResume = sxCartographyResume;
    SX.sxCartographyStop = sxCartographyStop;
    SX.sxCartographyLookbackPrompt = sxCartographyLookbackPrompt;
    SX.sxCartographyBuildLookbackPrompt = sxCartographyBuildLookbackPrompt;
    SX.sxCartographyShowLookback = sxCartographyShowLookback;
    SX.sxCartographyHandlePaste = sxCartographyHandlePaste;
    SX.sxCartographyTopicInfo = sxCartographyTopicInfo;
    SX.sxCartographyScope = sxCartographyScope;
    SX.sxCartographyListenText = sxCartographyListenText;
    SX.sxCartographyGuideText = sxCartographyGuideText;
    SX.sxCartographyChoosePathway = sxCartographyChoosePathway;
    SX.sxCartographyWire = sxCartographyWire;
    SX.sxCartographyUserProfiles = sxCartographyUserProfiles;
    SX.sxCartographySettledTopicIdsFor = sxCartographySettledTopicIdsFor;
    SX.sxCartographyParseSpeaker = sxCartographyParseSpeaker;
    SX.sxCartographyExpectedSpeaker = sxCartographyExpectedSpeaker;
})();
