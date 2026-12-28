        function sxStoryEntry() {
            const box = e.byId("storyPurposeField");
            if (!box || !sxScribeIsStoryForm()) return null;
            const skin = window.SX.sxMapTalkSkin?.()?.id || window.SX.SX_TARGET_SKIN || "";
            const sex = skin === "sexcapades" && sxScribeExplicitCeiling();
            return {
                explore: box.querySelector('input[name="storyPurpose"]:checked')?.value === "explore",
                tell: e.byId("storyDoor").value === "tell",
                sex, skin
            };
        }
        function sxStoryFrame({explore,tell,sex,skin}) {
            const genre = sex ? "an adult fantasy" : ({
                quest:"an adventure at a crossroads", polis:"a life shaped by a public decision",
                respons:"a difficult conversation", responsa:"a difficult conversation",
                teleo:"a project someone stuck with or walked away from",
                fores:"a turning point in a faith journey", fore:"a turning point in a faith journey"
            })[skin.replace(/capades$/, "")] || "a scene native to this map";
            const thana = skin === "thanacapades";
            const lines = [explore ? "EXPLORE — from story to map." : "FULFILL — from wish or map to story.",
                "Sage, begin with " + genre + ". Keep all boundaries, exclusions, safety rules and current instructions binding.",
                thana ? "Adults only. Before starting require a named human safety handler. Pause if absent. Fictional material only. Never invite lived disclosures or infer ratings from them. Stop and skip take priority over all story and receipt instructions." : "",
                thana && tell ? "TELL YOUR STORY. Invite only a fictional moment. Wait for the storyteller." : tell ? "TELL YOUR STORY. Invite one freely chosen moment in the person's words. If already supplied, start there. Otherwise wait. Do not invent what happened or press for private details."
                     : "GUIDE A STORY. Put the person inside a concrete scene. Give each path an honest cost and attraction, no favored answer. Always allow another path, skip or stop."];
            if (!explore) return lines.concat(
                "Use the stated wish or known preferences. Ask for a premise if both are absent. Let the person steer for pleasure alone.",
                "No measurement, profiling, inferred ratings, notes, tracking or receipt. Only discuss recording if explicitly asked. Never treat fiction as consent."
            ).join("\n");
            return lines.concat(
                "Tell them first that choices shape a draft map they can correct. Work one beat at a time. Wait for their response. Do not write their choices for them.",
                tell && !thana ? "Listen for what they actually chose and why. Treat lived choices as stronger evidence, never proof of a lasting view."
                     : "At a fork, explore an unknown rather than retest a settled view. Invented choices show preferences in this story only. Keep ideal and real separate.",
                "Use only what each person chose, volunteered or actively leaned into. Suggested details merely tolerated, omissions and skips are no position, never neutral. No inference by extension or from a fictional character to a person.",
                "If uncertainty matters, use one character question, brief aside or widget for a consequential independent issue. At most once per three beats, never at every fork. Let silence stand.",
                "Keep advocacy and receptivity independent, each pole and flank separate.",
                sex ? "Keep give and receive independent. Distinguish do, watch and imagine-only per thread. Never transfer fantasy to real intent." : "",
                "At the end, read back the person’s position in ordinary language before showing any numbers. Tie each inference to a specific choice and explain what remains uncertain. Keep personal interpretations private unless permission is explicit. Stop or skip always takes priority.",
                "At a requested pause or ending show each tentative reading with its evidence and invite corrections or removal. No machine-readable blocks until the person explicitly accepts the corrected draft and asks for a receipt. Only then use the contract below. Omit unsupported fields and unapproved guesses."
            ).filter(Boolean).join("\n");
        }
        function sxStoryReturn(entry, cast, known) {
            const SX = window.SX;
            SX.sxScribeRatingPasteContext = null;
            SX.storyReceiptMode = entry.explore ? "explore" : "fulfill";
            if (!entry.explore) return "";
            const scope = scribeEncounterHandoff?.topicIds || [];
            const visible = typeof sxTopicPassesVeil === "function" ? sxTopicPassesVeil : window.__sxTopicPassesVeil;
            const topics = (SX.SX_SKIN_TOPICS || []).filter(t =>
                (!scope.length || scope.includes(t.id)) &&
                cast.every(id => typeof visible === "function" && visible(t.id,id)));
            const ids = topics.map(t => t.id);
            const participants = cast.map(id => ({id, name:sxCastNameText(id)}));
            if (!ids.length || !SX.sxPastebackContractInstruction ||
                new Set(participants.map(p=>p.name.toLowerCase())).size !== cast.length)
                return "No safe receipt target. Keep the review conversational only.";
            SX.sxScribeRatingPasteContext = {topicIds:ids, participants};
            const catalog = topics.map(t => [t.id,t.label || t.name,t.question,t.widget,
                (t.poles || []).map(p => p.key).join(",")].filter(Boolean).join(" | "));
            return ["Only after approval. Use only these map keys. Already covered: " +
                known.filter(id=>ids.includes(id)).join(", "), catalog.join("\n"),
                SX.sxPastebackContractInstruction({participants,widget:false})].join("\n\n");
        }
        function sxBuildScribePrompt(precomputed) {
            scribePrivateScope = null;
            if (typeof window.SX.sxSyncPrivateIndabaButton === "function") window.SX.sxSyncPrivateIndabaButton();
            if (!vt[scribeLeadId]) {
                // Zero profiles (owner ruling 2026-12-09): Scribe
                // talks about the map itself, driven by the standard
                // dialog controls. Route to the dialog's own builder
                // (defense in depth — the Generate handler routes
                // there first).
                sxBuildMapDiscussionFromDialog();
                return;
            }
            const requestedCastIds = scribeCastIds.filter(e => vt[e]), castIds = requestedCastIds.length ? requestedCastIds : [ scribeLeadId ], isSingle = 1 === castIds.length;
            // Missing gender/orientation is handled neutrally downstream
            // (unspecified wording, neutral pronouns): it no longer
            // blocks Scribe.
            const rawMatchData = precomputed || sxScribeMatchData(castIds, isSingle), leadName = sxCastNameText(castIds[0]), isStory = "porn" === scribeMode, roleDynamics = isSingle ? [] : sxRoleDynamics(castIds), roleDynamicText = roleDynamics.map(e => e.text).join(" "), filteredMatchData = isStory ? rawMatchData : Object.assign({}, rawMatchData, {
                established: rawMatchData.established.filter(e => !e.fantasyOnly),
                curious: rawMatchData.curious.filter(e => !e.fantasyOnly),
                warmup: rawMatchData.warmup.filter(e => !e.fantasyOnly),
                escalation: rawMatchData.escalation.filter(e => !e.fantasyOnly),
                peak: rawMatchData.peak.filter(e => !e.fantasyOnly),
                aftercare: rawMatchData.aftercare.filter(e => !e.fantasyOnly)
            });
            const promptMatchData = isStory && sxScribeIsDiscussion() ? sxEncounterPlan(castIds, scribeOperation, {match:filteredMatchData, length:scribeLengthValue, unit:scribeLengthUnit, detail:scribeDetailLevel, customizedBrief: Boolean(String(scribeGuideBriefText || "").trim()), selectedIds: scribeEncounterHandoff?.topicIds || window.SX.sxScribeScopeIds(), exactScope: Array.isArray(scribeEncounterHandoff?.topicIds)}) : sxBudgetPromptMatchData(filteredMatchData);
            // Only an exact Setter handoff blocks on ineligible
            // topics. A user's own map/outline picks that are
            // ineligible for this cast (Veiled, fantasy-only,
            // excluded, unrated — a branch tap sweeps them in)
            // are dropped by the plan, never leaked and never
            // a Generate dead-end.
            if (promptMatchData.unavailableSelected?.length && scribeEncounterHandoff) {
                e.byId("sceneAvailability").textContent = scribeEncounterHandoff ? "The customized encounter contains topics no longer eligible. Return to Setter and revise the plan before generating." : "One or more selected topics are no longer eligible. Refresh your topic selection before generating.";
                e.byId("scenePromptText").value = ""; scribePromptCache = ""; scribePrivateScope = null;
                if (typeof window.SX.sxSyncPrivateIndabaButton === "function") window.SX.sxSyncPrivateIndabaButton();
                e.byId("sceneBrief").hidden = true; return;
            }
            const allowedPromptIds = new Set([ ...promptMatchData.established.map(e => e.id), ...promptMatchData.curious.map(e => e.id) ]);
            const fantasyTopics = [ ...rawMatchData.established, ...rawMatchData.curious ].filter(e => e.fantasyOnly && allowedPromptIds.has(e.id)), triedTopics = [ ...rawMatchData.established, ...rawMatchData.curious ].filter(e => e.alreadyTried && (isStory || !e.fantasyOnly) && allowedPromptIds.has(e.id));
            if (!(promptMatchData.established.length + promptMatchData.curious.length)) {
                // No recorded stances for this cast. A selected cast is
                // still a personal talk (2026-12-11 fix): a profile with
                // no ratings yet gets a prompt that elicits positions,
                // not an empty field. The zero-profile (map talk) case
                // never reaches here — it is routed to the map-talk
                // builder above. Only the fantasy-only case keeps the
                // old empty-prompt behavior: those topics are
                // deliberately excluded from a practical guide.
                if (!isStory && fantasyTopics.length) return e.byId("sceneAvailability").textContent = "Only fantasy-only topics are available. Add a real-world interest before creating a practical scene guide.",
                e.byId("scenePromptText").value = "", scribePromptCache = "", scribePrivateScope = null,
                (typeof window.SX.sxSyncPrivateIndabaButton === "function" && window.SX.sxSyncPrivateIndabaButton()),
                void (e.byId("sceneBrief").hidden = !0);
                e.byId("sceneAvailability").textContent = sxScribeIsDiscussion() ? "No strong or mild stances are recorded yet." : "No favorites, positive interests, or curious ratings are available yet.";
                // Fall through: compose with the empty match data. The
                // composers render "None recorded." sections and the
                // SCOPE line frames the talk as eliciting positions.
            }
            scribePrivateScope = isSingle && isStory && sxScribeIsDiscussion() ? {profileId:castIds[0], topicIds:promptMatchData.established.concat(promptMatchData.curious).map(x=>x.id)} : null;
            if (typeof window.SX.sxSyncPrivateIndabaButton === "function") window.SX.sxSyncPrivateIndabaButton();
            const establishedKindLabel = isSingle ? "favorite / interest" : "compatible interest", castSummary = castIds.map(e => `${sxCastNameText(e)} · ${sxGenderLabelsText(rt[e]) || "gender unspecified"} · ${sxOrientationLabelsText(ot[e]) || "orientation unspecified"}`).join(" + "), castNames = castIds.map(e => sxCastNameText(e)), castNameList = castNames.length < 2 ? castNames[0] : 2 === castNames.length ? castNames.join(" and ") : `${castNames.slice(0, -1).join(", ")}, and ${castNames[castNames.length - 1]}`, targetInfo = sxScribeTargetInfo(scribeTarget), targetDisplayName = targetInfo.displayName;
            const promptCtx = { castIds, isSingle, isStory, leadName, castNames, castNameList, castSummary, establishedKindLabel, targetInfo, targetDisplayName, roleDynamics, roleDynamicText, fantasyTopics, triedTopics, promptMatchData, sections: null };
            sxRenderScribeBrief(promptCtx);
            promptCtx.sections = sxScribeSharedSections(castIds, isSingle, isStory, roleDynamics, promptMatchData, fantasyTopics, triedTopics);
            const entry = isStory && !sxScribeIsDiscussion() && typeof sxStoryEntry === "function" ? sxStoryEntry() : null;
            const composedPrompt = entry?.explore ? [
                "Use these profiles only as background. Never assign a character's choices to the storyteller.",
                promptCtx.sections.F, "Hard limits: " + promptCtx.sections._,
                "Use the map index only as reference. Skip limits and uninvited sensitive material.",
                scribeRequestText
            ].filter(Boolean).join("\n\n") : isStory ? (sxScribeIsDiscussion() ? sxComposeScribeDiscussion(promptCtx) : sxScribeExplicitCeiling() ? sxComposeScribeStory(promptCtx) : sxComposeScribeStoryVanilla(promptCtx)) : sxComposeScribeGuide(promptCtx);
            let finalPrompt = sxFinishScribePrompt(composedPrompt, promptCtx);
            window.SX.storyReceiptMode = null;
            const covered = promptMatchData.established.concat(promptMatchData.curious).map(x=>x.id);
            const ratingSection = isStory
                ? (entry ? sxStoryReturn(entry, castIds, covered) : sxScribeRatingPasteSection(castIds, covered))
                : (window.SX.sxScribeRatingPasteContext = null, "");
            if (entry) finalPrompt = [sxStoryFrame(entry), ...(entry.skin === "thanacapades" ? window.SX.SX_SCRIBE?.prompt?.rules || [] : []), finalPrompt,
                "Story purpose above governs delivery and inference. Never override a safety boundary."].join("\n\n");
            if (ratingSection) finalPrompt = [finalPrompt, ratingSection].join("\n\n");
            const scribeSugg = e.byId("scribeRatingSuggestions");
            if (scribeSugg) { scribeSugg.replaceChildren(); scribeSugg.hidden = true; }
            const scribeRStatus = e.byId("scribeRatingStatus");
            if (scribeRStatus) scribeRStatus.textContent = "";
            scribePromptCache = finalPrompt, e.byId("scenePromptText").value = scribePromptCache, e.byId("sceneAvailability").textContent = targetInfo.note(isStory, isSingle) + (promptMatchData.recommendLonger ? " Your customized encounter exceeds this length target; consider a longer output." : ""), 
            e.byId("sceneDownloadStatus").textContent = "", e.byId("copyScenePrompt").textContent = "Copy prompt", 
            e.byId("sceneBrief").hidden = !1;
            // Show the prompt itself (2026-12-11): the textarea sat
            // inside a closed "No AI key?" disclosure, so a
            // generated prompt was invisible and its Copy button
            // read as a bare "Copy" at the panel's edge. Open the
            // disclosure on generation so where the prompt went is
            // plain.
            if (e.byId("scribeManualPath")) e.byId("scribeManualPath").open = true;
        }
        // Scribe dialog prep counts (refactor F8): the count
        // computation, split out of the dialog prep below. It reads
        // the generation's shared match data when the generate
        // handler supplies it, or computes the match data itself on
        // the standalone counts-only path (profile-save refresh while
        // the dialog is open). Pure computation: it returns the counts
        // and the availability line; it writes no dialog state.
        function sxScribeCounts(precomputed, ids, isSingle) {
            const l = precomputed || sxScribeMatchData(ids, isSingle), c = l.established.length, d = l.curious.length, u = ids.filter(e => sxMissingDetailKeys(e).length), p = c + d;
            const op = scribeOperation || "exploration";
            const opName = op === "exploration" ? "co-explore the map" : op === "minus" ? "explore each other · circle minus" : op === "straight" ? "explore each other · straight" : op === "full_arc" ? "explore each other · full arc" : "explore each other · cross";
            return {
                data: l,
                established: c,
                curious: d,
                missing: u,
                total: p,
                availability: p ? `${c} established ${1 === c ? "item" : "items"} and ${d} curious ${1 === d ? "topic" : "topics"} ready (${opName}) — recorded ratings influence the route; the whole map stays open.` : "Nothing recorded yet — co-exploring the map from a blank start is the same journey; positions get discovered as you talk."
            };
        }
        // Scribe dialog prep (refactor F8): the heading, brief title,
        // brief intro, and prompt help come from the shared target table
        // (refactor F5) and are this function's dialog updates; the
        // counts come from sxScribeCounts() above, split out of the
        // dialog updates. The prompt-state reset happens only when
        // resetDraft is passed (the generate handler, which rebuilds
        // the prompt immediately after) - that ordering is
        // contractual; other callers refresh chrome/counts only.
        function sxPrepScribeDialog(precomputed, resetDraft) {
            if (!vt[scribeLeadId]) return;
            const t = scribeCastIds.filter(e => vt[e]), n = t.length ? t : [ scribeLeadId ], i = 1 === n.length, story = "porn" === scribeMode, info = sxScribeTargetInfo(scribeTarget);
            const headP = e.one("#scribeChoiceDialog .dialog-head p, #scribeDialog .dialog-head p");
            if (headP) headP.textContent = info.head(story);
            scribeCastKey = `${scribeLeadId || ""}|${i ? "single" : scribePartnerId || ""}`;
            if (e.byId("sceneBriefTitle")) e.byId("sceneBriefTitle").textContent = info.title(story);
            if (e.byId("sceneBriefIntro")) e.byId("sceneBriefIntro").textContent = info.intro(story, i);
            if (e.byId("scenePromptHelp")) e.byId("scenePromptHelp").textContent = info.help();

            // Mode hierarchy (2026-12-16): Form beside Mode, with
            // operations under Explore each other. The field stays
            // visible at every cast size — Co-explore is a real
            // choice, not an absence — and the sync in
            // 05-compatibility owns defaulting from pre-ratings.
            if (typeof sxSyncScribeOperationField === "function") sxSyncScribeOperationField();

            const counts = sxScribeCounts(precomputed, n, i);
            if (typeof window.SX.sxSyncScribePresentation === "function") window.SX.sxSyncScribePresentation(!1);
            if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = counts.availability;
            if (e.byId("sceneBrief")) e.byId("sceneBrief").hidden = !0;
            // Draft ownership (writers refactor): the generated prompt
            // is cleared ONLY when the caller rebuilds it immediately
            // after (the generate handler, resetDraft). The
            // profile-save refresh path calls this prep to refresh
            // chrome and counts and must not wipe a draft it does
            // not rebuild.
            resetDraft && (scribePromptCache = "", e.byId("scenePromptText") && (e.byId("scenePromptText").value = ""));
            e.byId("sceneDownloadStatus").textContent = "";
        }

        // ---- Zero-profile — Scribe side (2026-12-07, reworked) ----
        // Scribe with no profile loaded is a discussion (indaba)
        // about the map itself, carried by a generic
        // narrator/moderator; the archetype voices' RECORDED
        // positions are the material. The composer
        // sxComposeScribeDiscussion is reused unchanged; only the
        // match data and the dialog prep are zero-profile-specific.
        // The Generate path here AWAITS the lazy Scribe pack load
        // before composing — it never inherits the personal Generate
        // handler's race. (That handler, in 05-compatibility.js,
        // branches on zero profiles and calls the builder here, so
        // the dialog's single Generate button serves both paths.)
        function sxMapTalkMatchData(skinId, topicIds, archetypeIds, operation) {
            var ref = window.SX && window.SX.sxMapTalkReference;
            var empty = { established: [], curious: [], warmup: [], escalation: [], peak: [], aftercare: [], movements: {}, budgeted: false, recommendLonger: false };
            if (!ref || !ref.ratings) return empty;
            var ids = (archetypeIds || []).filter(function (id) { return !!ref.ratings[id]; });
            if (!ids.length) return empty;
            // A map talk is always a discussion, even on a story-genre
            // skin (Sex): the match builders choose their per-item
            // detail wording from sxScribeIsDiscussion(), so the
            // skin's scribe genre is held at "discussion" for the
            // duration of this synchronous computation and restored
            // before returning. No await inside: no interleaving.
            var prevForm = sxScribeFormChoiceGet();
            var raw;
            try {
                sxScribeFormChoiceSet("discussion");
                var op = operation || "exploration";
                raw = sxEncounterMatchData(ids, op);
            } finally {
                sxScribeFormChoiceSet(prevForm);
            }
            if (!raw) return empty;
            // Scope to the picked topics: the talk stays inside the
            // selected topics on the current skin.
            var picked = new Set(topicIds || []);
            var filter = function (xs) { return (xs || []).filter(function (x) { return picked.has(x.id); }); };
            var movements = {};
            if (raw.movements) Object.keys(raw.movements).forEach(function (k) { movements[k] = filter(raw.movements[k]); });
            var est = filter(raw.established), cur = filter(raw.curious);
            // First Ladder order (owner ruling 2026-12-09): the talk
            // walks the Guided Ladder — most revealing questions
            // first — with settled questions moved after the live
            // ones (they are pre-filled, not opened with). The
            // helper is in core (05b3); without it, keep the
            // engine's order.
            if (window.SX && typeof window.SX.sxMapTalkOrderItems === "function") {
                try {
                    est = window.SX.sxMapTalkOrderItems(est);
                    cur = window.SX.sxMapTalkOrderItems(cur);
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1252", e); }
            }
            var rawCount = (raw.established || []).length + (raw.curious || []).length;
            return {
                mode: raw.mode || (ids.length < 2 ? "single" : ids.length === 2 ? "pair" : "group"),
                operation: operation || "exploration",
                limits: raw.limits || 0,
                established: est,
                curious: cur,
                warmup: filter(raw.warmup),
                escalation: filter(raw.escalation),
                peak: filter(raw.peak),
                aftercare: filter(raw.aftercare),
                movements: movements,
                budgeted: (est.length + cur.length) < rawCount,
                recommendLonger: false,
                totalEstablished: est.length,
                totalCurious: cur.length
            };
        }
        function sxMapTalkOpName(op) {
            return op === "exploration" ? "Co-explore the map" : op === "minus" ? "Circle Minus (⊖)" : op === "straight" ? "Straight (⊙)" : op === "full_arc" ? "Full arc (⋈⊙⊖)" : "Cross (⋈)";
        }
        // A talk about the map, from Scribe's own dialog (owner
        // ruling 2026-12-09): when no profile is selected, Generate
        // builds a discussion about the map itself - its archetypes'
        // recorded positions and the questions they raise - driven
        // by the standard Scribe controls. No picker, no extra
        // buttons, no special header. The operation comes from the
        // dialog's radios (active when the map has two or more
        // archetype voices); the topics from the dialog's scope, or
        // all the skin's topics when none are checked; the voices
        // are all the map's archetypes; the brief below is the
        // user's guidance. The existing zero-profile builder does
        // the composing; this wrapper only supplies its inputs
        // from the dialog instead of from the picker.
        async function sxBuildMapDiscussionFromDialog() {
            if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1289", e); });
            var avail = e.byId("sceneAvailability");
            // Sync the brief from the dialog field first, so this
            // builder works whichever path called it (the Generate
            // handler sets the variable first; a direct call does
            // not).
            try {
                var briefField = e.byId("scribeGuideBrief");
                if (briefField && typeof scribeGuideBriefText !== "undefined") scribeGuideBriefText = String(briefField.value || "").trim();
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1298", _); }
            // Mode: no participant position is loaded, so this is
            // Co-explore the map — the same exploration journey a
            // blank or single-rating profile is on. Archetype
            // voices are material, never a counterpart, so no
            // Cross / Straight / Circle Minus operation is
            // inherited from them.
            if (typeof sxSyncScribeOperationField === "function") sxSyncScribeOperationField();
            var operation = "exploration";
            // Topics: the dialog's checked scope, else all the skin's
            // topics.
            var topicIds = [];
            try {
                topicIds = window.SX.sxScribeScopeIds();
            } catch (_) { topicIds = []; }
            if (!topicIds.length) {
                try {
                    if (window.SX && typeof window.SX.sxMapTalkTopics === "function") topicIds = (window.SX.sxMapTalkTopics() || []).map(function (t) { return t.id; });
                } catch (_) { topicIds = []; }
            }
            const entry = typeof sxStoryEntry === "function" ? sxStoryEntry() : null;
            window.SX.storyReceiptMode = null;
            if (entry) {
                const receipt = sxStoryReturn(entry, [], []);
                const rules = entry.skin === "thanacapades" ? window.SX.SX_SCRIBE?.prompt?.rules || [] : [];
                const frame = sxStoryFrame(entry) + "\nMap: " + entry.skin + "\n" +
                    (entry.sex ? "Respect the selected boundaries and adult scope." : "Keep the story suitable for general audiences.");
                scribePromptCache = [frame, ...rules, scribeGuideBriefText, scribeRequestText,
                    entry.explore ? "" : sxStoryDeliveryInstruction(), receipt].filter(Boolean).join("\n\n");
                e.byId("scenePromptText").value = scribePromptCache;
                e.byId("sceneBrief").hidden = false;
                if (e.byId("scribeManualPath")) e.byId("scribeManualPath").open = true;
                if (avail) avail.textContent = entry.explore ? "Explore — review before paste-back." : "Fulfill — story only.";
                return true;
            }
            // Voices: all the map's archetypes with ratings.
            var archetypeIds = [];
            try {
                if (window.SX && typeof window.SX.sxMapTalkArchetypes === "function") archetypeIds = (window.SX.sxMapTalkArchetypes() || []).map(function (a) { return a.id; });
            } catch (_) { archetypeIds = []; }
            if (!archetypeIds.length) {
                if (avail) avail.textContent = "This map has no recorded archetype positions to talk about.";
                return false;
            }
            if (!topicIds.length) {
                if (avail) avail.textContent = "This map has no topics to talk about.";
                return false;
            }
            var skin = null;
            try { if (window.SX && typeof window.SX.sxMapTalkSkin === "function") skin = window.SX.sxMapTalkSkin(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1332", _); }
            var ctx = window.SX.sxMapTalkStart({ skinId: skin && skin.id, skinName: skin && skin.name, topicIds: topicIds, archetypeIds: archetypeIds, operation: operation, kind: "discussion" });
            if (!ctx) {
                if (avail) avail.textContent = "No strong or mild stances are recorded for these voices on the selected topics.";
                return false;
            }
            return sxBuildZeroProfileScribePrompt();
        }
        // The zero-profile Generate path: awaits the lazy Scribe pack
        // load, builds the discussion prompt from the zero-profile match
        // data, and writes it into the Scribe dialog exactly the way
        // the personal builder does (same elements, same cache).
        async function sxBuildZeroProfileScribePrompt() {
            if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1345", e); });
            var ctx = window.SX && window.SX.sxMapTalkContext;
            var avail = e.byId("sceneAvailability");
            if (!ctx || !ctx.archetypeIds || !ctx.archetypeIds.length) {
                if (avail) avail.textContent = "This map has no recorded archetype positions to talk about.";
                return false;
            }
            var matchData = sxMapTalkMatchData(ctx.skinId, ctx.topicIds, ctx.archetypeIds, ctx.operation);
            var count = matchData.established.length + matchData.curious.length;
            if (!count) {
                if (avail) avail.textContent = "No strong or mild stances are recorded for these voices on the selected topics. Pick different topics or voices.";
                e.byId("scenePromptText") && (e.byId("scenePromptText").value = "");
                scribePromptCache = "";
                e.byId("sceneBrief") && (e.byId("sceneBrief").hidden = true);
                return false;
            }
            var ids = ctx.archetypeIds;
            var castNames = ids.map(function (id) { return sxCastNameText(id); });
            var castNameList = castNames.length < 2 ? castNames[0] : 2 === castNames.length ? castNames.join(" and ") : castNames.slice(0, -1).join(", ") + ", and " + castNames[castNames.length - 1];
            var promptCtx = {
                castIds: ids,
                isSingle: false,
                isMapTalk: true,
                leadName: "About this map",
                castNames: castNames,
                castNameList: castNameList,
                castSummary: castNames.join(" + "),
                promptMatchData: matchData,
                sections: {
                    M: matchData.established,
                    I: matchData.curious,
                    _: "None — no topics are excluded from this talk about the map.",
                    j: (typeof scribeLengthUnit !== "undefined" && scribeLengthUnit) || "paragraphs"
                }
            };
            // The operation comes from the zero-profile picker, not the
            // dialog's radios: hold it for the compose, then restore
            // the dialog's own operation so a later personal Scribe
            // is unaffected.
            var prevOp = (typeof scribeOperation !== "undefined") ? scribeOperation : "exploration";
            var composed;
            try {
                scribeOperation = ctx.operation || "exploration";
                composed = sxComposeScribeDiscussion(promptCtx);
            } finally {
                scribeOperation = prevOp;
            }
            var header = [
                "CO-EXPLORE THE MAP — no profile loaded yet.",
                "This is the same exploration journey as a blank or single-rating profile: the explorer has recorded nothing here yet, so the " + (ctx.skinName || "current") + " map itself and its archetype voices' RECORDED positions, with reasons, are the material to react to. A generic narrator/moderator carries the talk. Do not invent positions, and do not treat an archetype as a person in the room or as a counterpart to relate against.",
                (window.SX && typeof window.SX.sxExplorationContinuityInstruction === "function") ? window.SX.sxExplorationContinuityInstruction({ operation: "exploration", mode: "co_explore" }) : ""
            ].filter(Boolean).join("\n\n");
            var parts = [header, composed];
            // The brief field is the user's guidance for this talk
            // (owner ruling 2026-12-09: "about someone's input
            // about guiding it"). When it is set it enters the
            // prompt as a creative-direction block, in the same
            // spirit as the personal builder's brief: source
            // material to realise, never a script, and never
            // overriding a recorded position.
            try {
                var briefText = String((typeof scribeGuideBriefText !== "undefined" && scribeGuideBriefText) || "").trim();
                if (briefText) parts.push([ "YOUR GUIDANCE — CREATIVE DIRECTION", briefText, "Honor this guidance — the topics and questions to raise, the framing, the talk type — wherever it fits the map data above. If any part conflicts with a recorded position or a binding requirement, omit the conflicting part and preserve the recorded positions." ].join("\n"));
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1408", _); }
            try {
                var phase = (typeof scribePhaseSection === "function") ? scribePhaseSection() : "";
                if (phase) parts.push(phase);
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1412", _); }
            // Presentation: the dialog's narrated/dramatized choice
            // applies here too — the narrator carries the talk either
            // way, labelled turns or continuous prose.
            try {
                if (typeof sxIndabaPresentationRule === "function") {
                    var pres = document.querySelector('input[name="scribePresentation"]:checked');
                    parts.push(sxIndabaPresentationRule(pres && pres.value === "dramatized", castNames));
                }
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1421", _); }
            // Closing (owner ruling 2026-12-09): the narration ends
            // with an open question and an explicit invitation — the
            // listener writes their own topics, in their own words,
            // for the map to explore next. The talk succeeds when
            // the listener wants to add to the map, not just listen
            // to it.
            parts.push([
                "CLOSING — END WITH AN OPEN QUESTION",
                "Close the narration with a question worth carrying away — one of the big questions this map raises that no recorded position settles. Then invite the listener plainly: write down the topics this talk opened up, in their own words, as new topics for the map to explore next. The talk succeeds when the listener wants to add to the map."
            ].join("\n"));
            // Rating driver (owner ruling 2026-12-09): the talk walks
            // First Ladder order (the topics below are already in it,
            // live questions first; settled ones are pre-filled, not
            // opened with) and the AI returns the talk plus predicted
            // ratings in one block. The known positions are what this
            // person has already said — the inference material. The
            // next round is deeper because confirmed ratings land in
            // the same store this block reads.
            //
            // The instruction lists cover the WHOLE selection, not
            // just the topics the match surfaces as established or
            // curious: legality is the owner's example — rank 0 in
            // the ladder, yet in neither list (the match only
            // surfaces topics where the voices hold a strong or mild
            // stance). The topics the match does not surface are
            // listed below as further questions, so the AI sees every
            // question it is asked to rate.
            try {
                var allIds = (ctx.topicIds || []).slice();
                var knownBlock = (window.SX && typeof window.SX.sxMapTalkKnownPositionsBlock === "function") ? window.SX.sxMapTalkKnownPositionsBlock(allIds) : "";
                if (knownBlock) parts.push(knownBlock);
                if (window.SX && typeof window.SX.sxPredictedRatingsInstruction === "function") parts.push(window.SX.sxPredictedRatingsInstruction(allIds, { widget: false }));
                if (window.SX && typeof window.SX.sxPredictedReasonsInstruction === "function") parts.push(window.SX.sxPredictedReasonsInstruction(allIds));
                if (window.SX && typeof window.SX.sxPredictedAnnotationsInstruction === "function") parts.push(window.SX.sxPredictedAnnotationsInstruction(allIds));
                var coveredIds = {};
                matchData.established.concat(matchData.curious).forEach(function (x) { if (x && x.id) coveredIds[x.id] = true; });
                var restIds = allIds.filter(function (id) { return !coveredIds[id]; });
                if (restIds.length && window.SX && typeof window.SX.sxMapTalkTopics === "function" && typeof sxEncounterTopicText === "function") {
                    var restTopics = window.SX.sxMapTalkTopics().filter(function (t) { return t && restIds.indexOf(t.id) >= 0; });
                    if (window.SX && typeof window.SX.sxMapTalkOrderItems === "function") {
                        try { restTopics = window.SX.sxMapTalkOrderItems(restTopics); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1462", e); }
                    }
                    if (restTopics.length) {
                        var restCompact = (window.SX && typeof window.SX.sxCompactVoicePositionsText === "function")
                            ? window.SX.sxCompactVoicePositionsText(ids, [{ label: "FURTHER QUESTIONS", items: restTopics }]) : "";
                        parts.push(["FURTHER QUESTIONS — the rest of this map, in First Ladder order. The voices hold no strong or mild stance on these, so there is no recorded position to discuss — but they are questions the map raises, and the listener is asked to rate them.",
                            restCompact || restTopics.map(function (t) { return sxEncounterTopicText(t, ids); }).join("\n\n")].join("\n\n"));
                    }
                }
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1471", _); }
            parts.push("The topics below are in First Ladder order — the questions that most rapidly separate the map's voices, live ones first. Walk them in that order; a settled question (visible in WHAT THIS PERSON HAS ALREADY SAID) is never opened with — that governs the questioning. In the predicted ratings its recorded position is the starting point for the forecast, never a predetermined outcome.");
            // Ask why to find the stance (2026-12-11, owner order):
            // the talk records stances; asking why is how a stance
            // is drawn out of someone fishing around. The recorded
            // reasons are already in this prompt in the FULL MAP
            // appendix, under their reason ids — this
            // tells the guide to use them as material, never as if
            // they were already the person's own.
            parts.push(window.SX.sxAskWhyStanceText());
            if (window.SX.SX_INDABA_COPY && window.SX.SX_INDABA_COPY.nonflat) parts.push(window.SX.SX_INDABA_COPY.nonflat);
            var finalPrompt = parts.filter(Boolean).join("\n\n");
            scribePromptCache = finalPrompt;
            e.byId("scenePromptText") && (e.byId("scenePromptText").value = scribePromptCache);
            // A new prompt voids any suggestions pasted for the old
            // one: clear them (the person pastes again for this
            // prompt). Same freshness rule as the illustration.
            window.SX.sxScribeRatingPasteContext = null;
            var scribeSugg = e.byId("scribeRatingSuggestions");
            if (scribeSugg) { scribeSugg.replaceChildren(); scribeSugg.hidden = true; }
            var scribeRStatus = e.byId("scribeRatingStatus");
            if (scribeRStatus) scribeRStatus.textContent = "";
            if (avail) avail.textContent = matchData.established.length + " established items and " + matchData.curious.length + " curious topics ready (" + sxMapTalkOpName(ctx.operation || "exploration").toLowerCase() + "), from the map's archetypes.";
            e.byId("sceneDownloadStatus") && (e.byId("sceneDownloadStatus").textContent = "");
            e.byId("copyScenePrompt") && (e.byId("copyScenePrompt").textContent = "Copy prompt");
            e.byId("sceneBrief") && (e.byId("sceneBrief").hidden = false);
            if (e.byId("scribeManualPath")) e.byId("scribeManualPath").open = true;
            return true;
        }
        // Zero-profile dialog prep: the heading and the availability
        // line say this is a talk about the map, not a personal
        // Scribe. The operation control belongs to the personal
        // dialog — the operation comes from the dialog's own radios
        // at Generate time — so it is hidden here and restored when
        // the dialog closes. The dialog's single
        // Generate button serves both paths (its handler branches
        // on zero profiles).
        function sxPrepZeroProfileScribeDialog() {
            var ctx = window.SX && window.SX.sxMapTalkContext;
            if (!ctx) return false;
            var headP = e.one("#scribeChoiceDialog .dialog-head p, #scribeDialog .dialog-head p");
            if (headP) headP.textContent = "About this map — " + (ctx.skinName || "this map") + ": an informed discussion between the map's recorded voices, carried by a narrator.";
            if (e.byId("sceneBriefTitle")) e.byId("sceneBriefTitle").textContent = "Map prompt";
            if (e.byId("sceneBriefIntro")) e.byId("sceneBriefIntro").textContent = "Generated from the map's archetypes on the selected topics — no profiles, no personal positions.";
            if (e.byId("scenePromptHelp")) e.byId("scenePromptHelp").textContent = "Copy the prompt below or download it as a text file, then give it to your chosen AI — or send the illustration to the Steward room.";
            var matchData = sxMapTalkMatchData(ctx.skinId, ctx.topicIds, ctx.archetypeIds, ctx.operation);
            var count = matchData.established.length + matchData.curious.length;
            if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = count
                ? matchData.established.length + " established items and " + matchData.curious.length + " curious topics ready (" + sxMapTalkOpName(ctx.operation || "exploration").toLowerCase() + "), from " + ctx.archetypeIds.length + " voice" + (ctx.archetypeIds.length === 1 ? "" : "s") + " on " + ctx.topicIds.length + " selected topic" + (ctx.topicIds.length === 1 ? "" : "s") + "."
                : "No strong or mild stances are recorded for these voices on the selected topics.";
            if (e.byId("sceneBrief")) e.byId("sceneBrief").hidden = true;
            if (e.byId("scenePromptText")) e.byId("scenePromptText").value = "";
            scribePromptCache = "";
            if (typeof sxSyncScribeOperationField === "function") sxSyncScribeOperationField();
            // No "Change topics & voices" button (2026-12-09, owner
            // ruling): the picker it opened is gone. The dialog's
            // own scope controls the topics from here on.
            var staleChangeBtn = e.byId("zeroProfileChangeBtn");
            if (staleChangeBtn && staleChangeBtn.parentNode) staleChangeBtn.parentNode.removeChild(staleChangeBtn);
            e.byId("sceneDownloadStatus") && (e.byId("sceneDownloadStatus").textContent = "");
            return true;
        }
        // Restore the Scribe dialog chrome when a zero-profile
        // Scribe closes, by any path (the dialog's close event fires
        // for Escape, backdrop and programmatic closes alike). This
        // is the only place the personal fields are touched, and only
        // to restore them — the personal prep itself is never
        // modified.
        function sxRestoreScribeChrome() {
            // Mode & operation live in Setter; nothing to restore.
        }
        // Open the standard Scribe dialog with no profile loaded.
        // Awaits the pack (the Option B gate pattern) so the prep is
        // never met half-loaded. The personal dialog-open path is
        // untouched — this is the same dialog, prepped for the
        // zero-profile case. Returns false when no selection is in
        // effect (the caller opens the picker first).
        async function sxOpenZeroProfileScribe() {
            if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:1549", e); });
            if (typeof window.SX.sxZeroProfileActive !== "function" || !window.SX.sxZeroProfileActive()) return false;
            var dlg = e.byId("scribeChoiceDialog") || e.byId("scribeDialog");
            if (!dlg) return false;
            if (!dlg.__sxZeroProfileCloseWired) {
                dlg.__sxZeroProfileCloseWired = true;
                dlg.addEventListener("close", function () {
                    sxRestoreScribeChrome();
                });
            }
            if (typeof window.SX.sxDialog !== "undefined" && window.SX.sxDialog.open) window.SX.sxDialog.open(dlg);
            else if (typeof dlg.showModal === "function") dlg.showModal();
            sxPrepZeroProfileScribeDialog();
            return true;
        }
        window.SX.sxMapTalkMatchData = sxMapTalkMatchData;
        window.SX.sxBuildZeroProfileScribePrompt = sxBuildZeroProfileScribePrompt;
        window.SX.sxBuildMapDiscussionFromDialog = sxBuildMapDiscussionFromDialog;
        window.SX.sxPrepZeroProfileScribeDialog = sxPrepZeroProfileScribeDialog;
        window.SX.sxOpenZeroProfileScribe = sxOpenZeroProfileScribe;
        window.SX.sxMapTalkOpName = sxMapTalkOpName;

