// Conversational cartography — minimal scope (owner order 2026-12-09;
// design: docs/collaboration/RESEARCH/2026-12-09-yobiche-conversational-cartography-design.md).
//
// A conversation entry ("Talk about this map") that opens a guided
// conversation for a user with no prior ratings. The conversation is
// an alternative to manual rating, not another questionnaire: a
// Fireside-shaped encounter (default) or a guided one-question-at-a-time
// inquiry (interview-first), both walking First Ladder order. Nothing
// is recorded during the conversation. Afterwards, a look-back prompt
// (transcript + First Ladder topics + the design's distinctions) is
// copied to an AI; the AI's reply is pasted back and parsed by the
// existing map-talk parser into the On Deck pending store, where the
// person confirms each suggestion (Keep / correct / drop) before
// anything is recorded.
//
// Reuse, not new architecture:
//  - Guided Socratic engine (window.__sxGuidedSocratic) for the
//    interaction contract: answer/pass/decline, retraction,
//    yield/resume, close, inferred-until-accepted, receipt.
//  - First Ladder order (sxMapTalkLadderRatingOrder) as the interview
//    compass — it picks which question to surface next.
//  - Map-talk paste-back parser (sxParsePredictedRatings /
//    sxParsePredictedReasons) + pending store (__sxMapTalkPending) +
//    On Deck as the single confirm surface (sxHandleRatingPaste).
//  - Profile ingest validation is inherited through the existing
//    On Deck confirm path (confirmed ratings are written by
//    sxWritePredictedRating into the standard store).
//  - Operation is inapplicable inside the conversation (T1
//    assumption): the conversation is not an operation, and the
//    resulting ratings are usable in any operation afterwards.
//  - Solo form (T5): the "other party" is the AI guide as a neutral
//    narrator; no archetype name is ever spoken.
//  - "Considering" is left as unknown (no rating), noted in prose.
//    No schema change.
//  - Voice is optional and not wired in this build; it reuses the
//    Steward room's Dictate/Read-aloud when added (no new audio path).
//
// This module rides the lazy talk pack (data-talk.js,
// 2026-12-22 surface packs); the dialog's buttons wire in
// 05b4b whenever the pack lands, before or after
// DOMContentLoaded.

(function () {
    var SX = window.SX || (window.SX = {});

    function socraticApi() {
        return (typeof window !== "undefined") ? window.__sxGuidedSocratic : null;
    }

    function byId(id) {
        try { return document.getElementById(id); } catch (e) { return null; }
    }

    function escText(s) { return String(s == null ? "" : s); }

    // ---- Topic info (label, question, poles) ----
    // Label/branch come from the map-talk topic list; the question (or
    // hovertip) comes from the skin descriptions registry keyed by
    // topic name; pole keys come from the map-talk valid-topics map
    // (archetype stances) and pole labels from the pole-lines registry.
    function sxCartographyTopicInfo(topicId) {
        var label = topicId, branch = "", question = "";
        try {
            var topics = (SX && typeof SX.sxMapTalkTopics === "function") ? SX.sxMapTalkTopics() : [];
            for (var i = 0; i < topics.length; i++) {
                if (topics[i] && topics[i].id === topicId) { label = topics[i].label || topicId; branch = topics[i].branch || ""; break; }
            }
            var desc = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_DESCRIPTIONS : null;
            if (desc && desc[label]) question = String(desc[label]);
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:68", e); }
        if (!question) question = label;
        var poles = [];
        try {
            if (SX && typeof SX.sxMapTalkValidTopics === "function") {
                var vt = SX.sxMapTalkValidTopics([topicId]);
                var keys = (vt && vt[topicId] && vt[topicId].poles) || [];
                var lines = (typeof window !== "undefined" && window.SX) ? window.SX.SX_POLE_LINES : null;
                keys.forEach(function (k) {
                    var line = (lines && lines[topicId] && lines[topicId][k]) || "";
                    var lbl = line ? String(line).split(" — ")[0] : k;
                    poles.push({ key: k, label: lbl, text: line });
                });
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:82", e); }
        return { id: topicId, label: label, branch: branch, question: question, poles: poles };
    }

    // The conversation scope: First Ladder order, settled topics moved
    // after the live ones (they are pre-filled, not opened with), and
    // only topics that can receive a suggestion (at least one valid
    // pole — the parser rejects any prediction for a topic no
    // archetype rated, fail-closed). A new user has nothing settled,
    // so this is just First Ladder order filtered to suggestible
    // topics. Returns [] when the ladder or the reference is absent.
    function sxCartographyScope(participants) {
        var ids = [];
        try {
            var topics = (SX && typeof SX.sxMapTalkTopics === "function") ? SX.sxMapTalkTopics() : [];
            var allIds = topics.map(function (t) { return t.id; });
            var ordered = (SX && typeof SX.sxMapTalkLadderRatingOrder === "function")
                ? SX.sxMapTalkLadderRatingOrder(allIds) : allIds.slice();
            // Settled topics go after the live ones (same rule as the
            // map talk: pre-filled, not opened with). Settled is
            // per-person from that person's own record. In a
            // multi-person conversation a topic is settled only when
            // it is settled for EVERY participant — a topic live for
            // anyone is live for the conversation.
            var settled = new Set();
            try {
                var multi = !!(participants && participants.length > 1);
                if (multi) {
                    var first = true;
                    participants.forEach(function (p) {
                        var s = sxCartographySettledTopicIdsFor(p.id);
                        if (first) { s.forEach(function (t) { settled.add(t); }); first = false; }
                        else {
                            var keep = new Set();
                            settled.forEach(function (t) { if (s.has(t)) keep.add(t); });
                            settled = keep;
                        }
                    });
                } else if (SX && typeof SX.sxMapTalkSettledTopicIds === "function") settled = SX.sxMapTalkSettledTopicIds();
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:121", e); }
            var live = [], done = [];
            ordered.forEach(function (id) { (settled.has(id) ? done : live).push(id); });
            var ranked = live.concat(done);
            // Only topics with at least one valid pole.
            var vt = (SX && typeof SX.sxMapTalkValidTopics === "function") ? SX.sxMapTalkValidTopics(ranked) : {};
            ranked.forEach(function (id) {
                if (vt && vt[id] && (vt[id].poles || []).length) ids.push(id);
            });
        } catch (e) { ids = []; }
        return ids;
    }

    // ---- Multi-profile participants ----
    // The live speakers for a conversation: the user profiles
    // currently in the store, active profile first. Archetype and
    // sample profiles are conversation MATERIAL (the voices the users
    // converse with), not live speakers — they are filtered out with
    // the same derived-profile checks the Socratic engine uses
    // (bundled samples, sample flags, pseudo profiles, comparison
    // records of kind group / pair / sample / reference /
    // archetype). A profile with no name is not a speaker. Returns
    // [] when there are no user profiles (zero-profile talk) — the
    // conversation then runs single-user, as before.
    function sxCartographyUserProfiles() {
        var out = [];
        try {
            var store = window.FlexcapadesStore;
            var state = (window.SX && window.SX.State) || null;
            if (!store || typeof store.getAllProfiles !== "function") return out;
            var all = store.getAllProfiles() || {};
            var active = null;
            try { active = (store.getActiveProfileId && store.getActiveProfileId()) || null; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:153", e); }
            var samples = (typeof window !== "undefined") ? (window.SEXCAPADES_SAMPLE_PROFILES || {}) : {};
            var sampleFlags = null;
            try { sampleFlags = state && state.raw ? state.raw.sampleFlags : null; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:156", e); }
            Object.keys(all).forEach(function (id) {
                var name = "";
                try { name = store.getProfileName ? String(store.getProfileName(id) || "").trim() : ""; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:159", e); }
                if (!name) return;
                if (samples[id]) return;
                if (sampleFlags && sampleFlags[id]) return;
                if (typeof window.__sxIsPseudoProfile === "function") {
                    try { if (window.__sxIsPseudoProfile(id)) return; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:164", e); }
                }
                var rec = null;
                try { rec = state && typeof state.getComparisons === "function" ? state.getComparisons(id) : null; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:167", e); }
                if (rec) {
                    if (rec.pairOp != null || rec.isPseudoProfile || rec.sample || rec.archetype) return;
                    if (["group", "pair", "sample", "reference", "archetype"].indexOf(rec.kind) >= 0) return;
                    if ((Array.isArray(rec.sourceIds) && rec.sourceIds.length >= 2) || (Array.isArray(rec.sourceProfiles) && rec.sourceProfiles.length >= 2)) return;
                }
                out.push({ id: id, name: name });
            });
            // Active profile first; the rest keep store order (sort
            // is stable, so equal keys preserve insertion order).
            out.sort(function (a, b) {
                if (a.id === active) return -1;
                if (b.id === active) return 1;
                return 0;
            });
        } catch (e) { out = []; }
        return out;
    }

    // Settled topics for one participant, from their own record: a
    // firm rating (any pole at |value| >= 50) or a shared note on the
    // topic. Mirrors the map-talk settled rule
    // (sxMapTalkSettledTopicIds) but for an explicit profile id, so a
    // multi-person scope can intersect across participants. Share-
    // and Veil-filtered like the map-talk record (privacy fix
    // 2026-12-11): settled ordering rides into prompts, so a private
    // note or a Veiled rating must not settle a topic here either.
    // Fail-closed without the Veil predicate / shared-string reader.
    function sxCartographySettledTopicIdsFor(profileId) {
        var settled = new Set();
        try {
            var store = window.FlexcapadesStore;
            if (!store || !profileId) return settled;
            var passesVeil = (typeof window !== "undefined") ? window.__sxTopicPassesVeil : null;
            var sharedStrings = (window.SX && typeof window.SX.sxSharedNoteStrings === "function") ? window.SX.sxSharedNoteStrings : null;
            if (typeof passesVeil !== "function" || !sharedStrings) return settled;
            var ratings = {};
            var st = (window.SX && window.SX.State) || null;
            if (st && typeof st.getRatings === "function") ratings = st.getRatings(profileId) || {};
            else if (typeof store.getRatings === "function") ratings = store.getRatings(profileId) || {};
            Object.keys(ratings).forEach(function (tid) {
                if (!passesVeil(tid, profileId)) return;
                var rec = ratings[tid];
                if (!rec || typeof rec !== "object") return;
                var vals = [];
                Object.keys(rec).forEach(function (k) {
                    var v = rec[k];
                    if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
                    else if (v && typeof v === "object") Object.keys(v).forEach(function (k2) {
                        if (typeof v[k2] === "number" && Number.isFinite(v[k2])) vals.push(v[k2]);
                    });
                });
                if (vals.some(function (v) { return Math.abs(v) >= 50; })) settled.add(tid);
            });
            var notes = {};
            // Notes live on SX.State (st is set above, beside ratings);
            // the Store read never worked. Only explicitly shared
            // strings on Veil-passing topics settle here.
            if (st && typeof st.getNotes === "function") notes = st.getNotes(profileId) || {};
            else if (typeof store.getNotes === "function") notes = store.getNotes(profileId) || {};
            Object.keys(notes).forEach(function (tid) {
                if (!passesVeil(tid, profileId)) return;
                var shared = sharedStrings(profileId, tid);
                if (shared && shared.some(function (n) { return typeof n === "string" && n.trim(); })) settled.add(tid);
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:232", e); }
        return settled;
    }

    // The speaker a turn is attributed to, from what the person
    // typed. Turn order is the primary identification: the expected
    // speaker is whoever's turn it is. An introduction overrides the
    // order when it is usurped — "This is [Name]:" or bare "[Name]:"
    // at the start, an exact match (case-insensitive) to one
    // participant's name, with something after the colon. Anything
    // else is the expected speaker; a name that matches nobody is
    // not an introduction, it is just words. The introduction prefix
    // is stripped from the recorded text (it is meta, not content).
    // Never attribute by guessing from how a turn sounds.
    function sxCartographyParseSpeaker(text, expectedId, participants) {
        var clean = String(text == null ? "" : text).trim();
        var fallback = { speakerId: expectedId, cleanText: clean, usurped: false };
        if (!participants || participants.length < 2) return fallback;
        var m = clean.match(/^(?:This is\s+)?([^:]{1,60})\s*:\s*([\s\S]*)$/i);
        if (!m) return fallback;
        var name = m[1].trim();
        var hit = null;
        participants.forEach(function (p) {
            if (String(p.name).toLowerCase() === name.toLowerCase()) hit = p;
        });
        if (!hit) return fallback;
        var rest = m[2].trim();
        if (!rest) return fallback;
        return { speakerId: hit.id, cleanText: rest, usurped: hit.id !== expectedId };
    }

    function sxCartographySpeakerName(state, speakerId) {
        if (!state || !state.participants) return null;
        var hit = null;
        state.participants.forEach(function (p) { if (p.id === speakerId) hit = p; });
        return hit ? hit.name : null;
    }

    // The lead speaker for the next guide turn: the rotation. The
    // lead advances one participant per presented question, starting
    // with the first participant (the active profile). Turn order is
    // the primary speaker identification.
    function sxCartographyExpectedSpeaker(state) {
        if (!state || !state.multi || !state.participants || !state.participants.length) return null;
        return state.participants[state.askedCount % state.participants.length];
    }

    // The lead named in the guide's current question — the person
    // whose turn it is to answer (or pass). Read off the last guide
    // turn, so it stays right even after a retraction rewinds the
    // rotation.
    function sxCartographyCurrentLeadId(state) {
        if (!state || !state.transcript) return null;
        for (var i = state.transcript.length - 1; i >= 0; i--) {
            if (state.transcript[i].role === "guide" && state.transcript[i].kind === "question") return state.transcript[i].leadId || null;
        }
        return null;
    }

    // ---- Conversation state ----
    var __sxCartography = null;

    function sxCartographyState() { return __sxCartography; }

    // An unnamed archetype position on a topic, in plain words, for
    // the "listen" option (encounter-first): "One way people see
    // this: they lean toward X." The archetype is never named. Uses
    // the first archetype (by name) with a recorded stance on the
    // topic. Returns "" when no archetype has a stance here.
    function sxCartographyListenText(topicId) {
        try {
            var ref = SX.sxMapTalkReference;
            if (!ref || !ref.ratings) return "";
            var names = ref.names || {};
            var ids = Object.keys(ref.ratings).sort(function (a, b) {
                return String(names[a] || a).localeCompare(String(names[b] || b));
            });
            for (var i = 0; i < ids.length; i++) {
                if (typeof sxDecodeTopicStance !== "function") return "";
                var stance = null;
                try { stance = sxDecodeTopicStance(topicId, ids[i]); } catch (e) { stance = null; }
                if (!stance || !stance.shape) continue;
                var info = sxCartographyTopicInfo(topicId);
                var byKey = {};
                info.poles.forEach(function (p) { byKey[p.key] = p; });
                // The stance shape carries the pole values; render the
                // strongest pole(s) in plain words, no name, no numbers.
                var vals = [];
                try {
                    var src = stance.shape.values || stance.shape.advocacy || stance.values || {};
                    Object.keys(src).forEach(function (k) {
                        var v = src[k];
                        if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) >= 30) vals.push({ key: k, value: v });
                    });
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:326", e); }
                if (!vals.length) continue;
                vals.sort(function (a, b) { return Math.abs(b.value) - Math.abs(a.value); });
                var bits = vals.slice(0, 2).map(function (v) {
                    var p = byKey[v.key];
                    var lbl = p ? p.label : v.key;
                    return (v.value > 0 ? "lean toward " : "lean away from ") + lbl;
                });
                return "One way people see this: they " + bits.join(", and ") + ".";
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:336", e); }
        return "";
    }

    // The guide's turn for a topic: the topic's question, plainly.
    // Encounter-first frames it as an invitation (Fireside-shaped,
    // agenda-light) and offers the listen option; interview-first asks
    // it directly. No archetype name is ever spoken.
    // With more than one person (lead != null), the turn names the
    // lead — whose turn it is to speak first — and frames the
    // question around where they agree or disagree, rather than
    // running two separate individual inquiries in parallel.
    function sxCartographyGuideText(topicId, pathway, isFirst, lead) {
        var info = sxCartographyTopicInfo(topicId);
        var q = info.question;
        if (lead) {
            var agree = "Where do you land on this — together, or apart?";
            if (pathway === "encounter") {
                if (isFirst) {
                    var names = "";
                    try {
                        var st0 = __sxCartography;
                        names = (st0 && st0.participants) ? st0.participants.map(function (p) { return p.name; }).join(" and ") : "";
                    } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:359", e); }
                    return "We're just talking about this map together — " + names + ". No test, no score. I'll bring up the big questions, one at a time, and each of you speaks in turn. If someone speaks out of turn, start with \"This is your name:\" so I know who's talking. Here's the first one, for " + lead.name + " first:\n\n" + q + "\n\n" + agree;
                }
                return lead.name + ", you're up first on this one:\n\n" + q + "\n\n" + agree;
            }
            if (isFirst) {
                return "One at a time, in turn — " + lead.name + " first:\n\n" + q + "\n\n" + agree;
            }
            return lead.name + ", first:\n\n" + q + "\n\n" + agree;
        }
        if (pathway === "encounter") {
            if (isFirst) {
                return "We're just talking about this map — no test, no score. I'll bring up the big questions, one at a time, and you can answer, pass, or just listen. Here's the first one:\n\n" + q;
            }
            return q;
        }
        return q;
    }

    // Start a conversation. pathway: "encounter" (default, Fireside)
    // or "interview" (direct questions). Builds the scope, populates
    // the archetype reference (so valid poles and listen text work),
    // creates the Socratic encounter (question-led: a new user has no
    // authorized material), opens the dialog, and presents the first
    // guide turn. Returns the state, or null when there is nothing to
    // talk about (no topics, no reference, or no Socratic engine).
    function sxCartographyStart(pathway) {
        pathway = (pathway === "interview") ? "interview" : "encounter";
        var api = socraticApi();
        if (!api || typeof api.createEncounter !== "function") return null;
        // Populate the archetype reference (all the map's voices) so
        // valid poles and listen text work; the map-talk default
        // selection does the same.
        try {
            var arch = (SX && typeof SX.sxMapTalkArchetypes === "function") ? SX.sxMapTalkArchetypes() : [];
            var archIds = arch.map(function (a) { return a.id; });
            if (SX && typeof SX.sxMapTalkSetReference === "function") SX.sxMapTalkSetReference(archIds);
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:396", e); }
        // The live speakers: the user profiles currently in the
        // store, active profile first. With more than one, the
        // conversation tracks turn order and attributes each turn to
        // its speaker; with one or none it runs single-user, as
        // before. Archetype and sample profiles are material, not
        // speakers.
        var participants = sxCartographyUserProfiles();
        var multi = participants.length > 1;
        var scope = sxCartographyScope(participants);
        if (!scope.length) return null;
        var enc = null;
        try {
            enc = api.createEncounter({ inquirySource: "question-led", participantId: null, questioner: null, material: [] });
            if (!enc || api.start(enc).ok !== true) return null;
        } catch (e) { return null; }
        __sxCartography = {
            pathway: pathway,
            topicIds: scope,
            index: 0,
            covered: {},
            passed: {},
            enc: enc,
            transcript: [],
            status: "active",
            participants: participants,
            multi: multi,
            askedCount: 0
        };
        // Show the conversation; hide the pathway choice and any
        // look-back left over from a previous conversation.
        var choice = byId("cartographyPathwayChoice");
        if (choice) choice.hidden = true;
        var conv = byId("cartographyConversation");
        if (conv) conv.hidden = false;
        var lb = byId("cartographyLookback");
        if (lb) lb.hidden = true;
        var pasteEl = byId("cartographyPaste");
        if (pasteEl) pasteEl.value = "";
        sxCartographyRender();
        sxCartographyOpenDialog();
        sxCartographyAskCurrent(true);
        return __sxCartography;
    }

    // Present the guide's turn for the current topic (the next
    // uncovered First Ladder topic). Records it in the transcript and
    // in the Socratic encounter (as a question turn, so the receipt
    // and retraction rules see it). Returns false when the scope is
    // exhausted (time for the look-back).
    function sxCartographyAskCurrent(isFirst) {
        var st = __sxCartography;
        if (!st || st.status !== "active") return false;
        while (st.index < st.topicIds.length && st.covered[st.topicIds[st.index]]) st.index += 1;
        if (st.index >= st.topicIds.length) return false;
        var tid = st.topicIds[st.index];
        var lead = sxCartographyExpectedSpeaker(st);
        var text = sxCartographyGuideText(tid, st.pathway, !!isFirst, lead);
        st.transcript.push({ role: "guide", kind: "question", text: text, topicId: tid, leadId: lead ? lead.id : null });
        try {
            if (st.enc && st.enc.turns) {
                st.enc.turns.push({ id: "cartography-q-" + tid + "-" + st.transcript.length, kind: "question", text: text, provenance: "cartography" });
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b4-conversational-cartography.js:459", e); }
        st.covered[tid] = true;
        st.askedCount = (st.askedCount || 0) + 1;
        sxCartographyRender();
        return true;
    }

    function sxCartographyCurrentTopicId() {
        var st = __sxCartography;
        if (!st) return null;
        return st.topicIds[st.index] || null;
    }

