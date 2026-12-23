        function sxBudgetPromptMatchData(data) {
            if (!data) return data;
            const budget = sxGetScribeTopicBudget();
            if (!Number.isFinite(budget.established) && !Number.isFinite(budget.curious)) return data;
            const allEst = data.established || [], allCur = data.curious || [];
            if (allEst.length <= budget.established && allCur.length <= budget.curious) return data;
            const est = allEst.slice(0, budget.established);
            const cur = allCur.slice(0, budget.curious);
            const allowedIds = new Set(est.concat(cur).map(e => e.id));
            return Object.assign({}, data, {
                established: est,
                curious: cur,
                warmup: (data.warmup || []).filter(e => allowedIds.has(e.id)),
                escalation: (data.escalation || []).filter(e => allowedIds.has(e.id)),
                peak: (data.peak || []).filter(e => allowedIds.has(e.id)),
                aftercare: (data.aftercare || []).filter(e => allowedIds.has(e.id)),
                budgeted: (allEst.length > est.length) || (allCur.length > cur.length),
                totalEstablished: allEst.length,
                totalCurious: allCur.length
            });
        }
        // Shared prompt sections for both Scribe composers (refactor
        // F1): the cast line and unnamed-partner line, the established /
        // curious splits, marker handling + rated preference detail, the
        // hard-excluded limits line, the role-dynamics block, the
        // authoritative full-group shared ground, the pairwise shared
        // ground, the combined group block, and the length/detail plan
        // lines - everything the story and guide composers share. Pure
        // text assembly from the match data; no DOM writes.
        function sxScribeSharedSections(o, s, u, p, f, g, m) {
            const A = o.map(e => `- ${function(e) {
                const t = sxNormalizeGenders(rt[e]), n = sxNormalizeOrientations(ot[e]), i = sxCastNameText(e), r = sxRoleLabelsText(st[e], ", "), a = sxPronounText(e), l = String(pz[e] || "").trim();
                return `${i}: gender: ${t.length ? sxGenderLabelsText(t, " and ") : "unspecified"}; orientation: ${n.length ? sxOrientationLabelsText(n, " and ") : "unspecified"}${r ? `; roles: ${r}` : ""}. Pronouns for ${i}: ${a}. Do not infer anatomy from gender labels. Gender, orientation, and roles guide identity and partner-gender choices only.`;
            }(e)}`).join(" "), C = s ? `  UNNAMED PARTNER GENDER: - ${function(e) {
                const t = sxNormalizeGenders(rt[e]), n = sxNormalizeOrientations(ot[e]), i = n.find(e => ![ "sapiosexual", "demisexual", "asexual", "questioning", "other", "private" ].includes(e)) || n[0], a = sxCastNameText(e), r = t.some(e => [ "man", "trans-man", "intersex-man" ].includes(e)) && !t.some(e => [ "woman", "trans-woman", "intersex-woman" ].includes(e)), o = t.some(e => [ "woman", "trans-woman", "intersex-woman" ].includes(e)) && !t.some(e => [ "man", "trans-man", "intersex-man" ].includes(e)), s = sxOrientationLabelsText(n, " and "), l = [ n.includes("sapiosexual") ? "Treat intellectual connection as an important part of attraction." : "", n.includes("demisexual") && "demisexual" !== i ? "Do not invent attraction without a strong emotional bond." : "" ].filter(Boolean).join(" "), c = e => `${e}${l ? ` ${l}` : ""}`;
                if (!n.length) return c(`${a}’s orientation is unspecified. Choose an adult partner gender without inventing anatomy or unsupported relationship history.`);
                return "straight" === i || "heterosexual" === i ? c(r ? `Choose an adult woman as ${a}’s unnamed partner to fit ${a}’s ${s.toLowerCase()} identity.` : o ? `Choose an adult man as ${a}’s unnamed partner to fit ${a}’s ${s.toLowerCase()} identity.` : `Choose an adult partner configuration consistent with ${a}’s ${s.toLowerCase()} identity; this shared profile does not identify one person’s gender.`) : "lesbian" === i ? c(`Choose an adult woman as ${a}’s unnamed partner. Do not infer anatomy.`) : "gay" === i ? c(r ? `Choose an adult man as ${a}’s unnamed partner. Do not infer anatomy.` : o ? `Choose an adult woman as ${a}’s unnamed partner. Do not infer anatomy.` : `Choose an adult partner gender consistent with ${a}’s gay identity; the profile does not identify one person’s gender.`) : "heteroflexible" === i ? c(r ? `Prefer an adult woman as ${a}’s unnamed partner, while allowing another gender when the story deliberately reflects ${a}’s heteroflexible identity.` : o ? `Prefer an adult man as ${a}’s unnamed partner, while allowing another gender when the story deliberately reflects ${a}’s heteroflexible identity.` : `Choose an adult partner gender consistent with ${a}’s heteroflexible identity.`) : "homoflexible" === i ? c(r ? `Prefer an adult man as ${a}’s unnamed partner, while allowing another gender when the story deliberately reflects ${a}’s homoflexible identity.` : o ? `Prefer an adult woman as ${a}’s unnamed partner, while allowing another gender when the story deliberately reflects ${a}’s homoflexible identity.` : `Choose an adult partner gender consistent with ${a}’s homoflexible identity.`) : [ "bisexual", "pansexual", "queer", "fluid", "bicurious", "omnisexual" ].includes(i) ? c(`Choose an adult partner gender that fits ${a}’s ${s.toLowerCase()} identity; do not default automatically to an opposite-gender partner, and do not infer anatomy.`) : c("asexual" === i ? `${a} is asexual, which does not determine partner gender. Choose any adult partner gender only as the story needs, without inventing sexual-attraction assumptions.` : "demisexual" === i ? `${a} is demisexual, which does not determine partner gender. Choose any adult partner gender without inventing anatomy or unsupported relationship history.` : `${a}’s recorded sexuality (${s}) does not determine one partner gender. Choose an adult partner gender without contradicting that identity or inventing anatomy.`);
            }(scribeLeadId)}` : "", M = u ? f.established.filter(e => "Connection & aftercare" !== e.branch) : f.established, I = u ? f.curious.filter(e => "Connection & aftercare" !== e.branch) : f.curious, P = g.length ? u ? `- ${sxMarkLabelFor("fantasyonly", u).label.toUpperCase()}: ${g.map(e => e.label).join(", ")}. These may appear only as clearly entertained ideas; never treat them as real-world positions or consent.` : `- ${g.length} ${sxMarkLabelFor("fantasyonly", u).label.toLowerCase().replace(" ", "-")} ${1 === g.length ? "topic is" : "topics are"} omitted from this practical guide. Their names are intentionally absent from the prompt.` : "", L = m.length ? `- ${sxMarkLabelFor("alreadytried", u).label.toUpperCase()}: ${m.map(e => e.label).join(", ")}. Explicitly reference this as past experience without inventing details or assuming current consent.` : "";
            var T;
            const F = [ (T = u, [ "MARKER HANDLING — BINDING:", ...i, ...T ? a : r ].map(e => "MARKER HANDLING — BINDING:" === e ? e : `- ${e}`).join(" ")), P, L, M.concat(I).map(e => `- ${e.label}: ${sxMarkerSummaryText(e.id, o)} SLIDER RATINGS AND ROLES — ${(u ? sxStripPromptLeadText : sxAliasProfileOneText)(e.detail)}`).join(" ") ].filter(Boolean).join(" ") || "- none recorded", N = sxHardLimitLines(o).length, _ = N ? `- ${N} ${u ? "red-line-excluded" : "hard-excluded"} ${1 === N ? "topic is" : "topics are"} omitted from this prompt. Their names are intentionally absent.` : `- No ${u ? "red-line-excluded" : "hard-excluded"} topics are marked.`, D = sxScribeIsDiscussion() ? "" : s ? "" : [ "ESTABLISHED ROLE DYNAMICS — INFERRED FROM RECORDED DIRECTION SCORES", p.length ? p.map(e => `- ${e.text}`).join(" ") : "- No clear complementary dominant/submissive pairing is established.", "- When a clear pairing is listed, keep those dominant/submissive roles stable throughout. Do not suggest, schedule, or narrate a role reversal; explicit per-activity give/receive directions still control who performs each named activity." ].join(" "), R = s ? "" : [ "AUTHORITATIVE FULL-GROUP SHARED GROUND — PRECOMPUTED", `- Scores computed by the sync comparison engine (v1.1).`, `- Established: ${M.map(e => `${e.label} (${Math.round(e.score)}%${e.route ? `; ${sxDirectedPairText(e.route, !0)}` : e.routes ? `; ${e.routes.map(e => sxDirectedPairText(e, !0)).join(" | ")}` : ""})`).join("; ") || "none"}.`, `- Curious: ${I.map(e => `${e.label} (${Math.round(e.score)}%${e.route ? `; ${sxDirectedPairText(e.route, !0)}` : e.routes ? `; ${e.routes.map(e => sxDirectedPairText(e, !0)).join(" | ")}` : ""})`).join("; ") || "none"}.`, "- This is the already-computed overlap for every selected profile. Treat it as authoritative. Do not calculate, infer, broaden, or recompute the intersection yourself.", sxScribeIsDiscussion() ? "- Positions may come only from this full-group shared ground. Pairwise and individual profiles add character texture and dynamics, not new positions." : "- Activities may come only from this full-group shared ground. Pairwise and individual profiles add character texture and dynamics, not new activity permission." ].join(" "), O = s ? "" : function(e, n = {}) {
                if (e.length < 3) return "";
                const i = new Set(sxAllTopicIds().filter(t => e.some(e => sxIsLimitOrUninterested(t, e)))), a = new Set(n.excludeFantasy ? sxAllTopicIds().filter(t => e.some(e => sxIsFantasyOnly(t, e))) : []);
                return sxAllUnorderedPairs(e).map(([e, n]) => {
                    const r = sxCastMatchData(e, n), o = t => sxMatchDetail("pairwise", { ...t, ids: [ e, n ] }), s = r.established.filter(e => !i.has(e.id) && !a.has(e.id)).map(o).join("; ") || "none", l = r.curious.filter(e => !i.has(e.id) && !a.has(e.id)).map(o).join("; ") || "none";
                    return [ `PAIRWISE SHARED GROUND — ${sxCastNameText(e)} + ${sxCastNameText(n)}`, `- Precomputed overlap from the sync comparison engine (v1.1). Do not recalculate it.`, `- Established: ${s}.`, `- Curious: ${l}.`, "- This pairing profile may shape pair dynamics only within the authoritative full-group shared ground." ].join(" ");
                }).join("  ");
            }(o, {
                excludeFantasy: !u
            }), B = [ D, R, O, s ? "" : sxIndividualProfileTexts(o, f, {
                excludeFantasy: !u
            }) ].filter(Boolean).join("  "), j = unitWord(scribeLengthValue, scribeLengthUnit), z = "concise" === scribeDetailLevel ? "Keep the document concise: short phase notes and only essential check-ins." : "detailed" === scribeDetailLevel ? "Use high detail: specific phase timing, transitions, role cues, check-ins, stop options, and aftercare steps." : "Use balanced detail: enough timing, transitions, role cues, check-ins, and aftercare to follow without over-scripting.", budgetNote = f && f.budgeted ? ` Prioritized the top ${M.length} established ${u ? "interests" : "activities"} and top ${I.length} curious topics for this ${scribeLengthValue}-${j} ${u ? "story" : "guide"} (selected by preference strength).` : "", q = !u ? `- Plan approximately ${scribeLengthValue} ${j}, with flexible phase pacing that adds up to that target while allowing check-ins, pauses, or stopping. ${z}${budgetNote}` : `- Target approximately ${scribeLengthValue} ${j} of story text. Return only the finished story directly as plain text. ${z}${budgetNote}`, H = [ "", `CAST, GENDER & SEXUALITY: ${A}${C}`, s ? "" : ` ${B}`, "", `RATED PREFERENCE DETAIL: ${F}`, "", `HARD-EXCLUDED LIMITS: ${_}`, u ? sxSexResearchBackgroundText(M.concat(I), o) : "" ];
            return { A: A, C: C, M: M, I: I, F: F, _: _, D: D, R: R, O: O, B: B, j: j, q: q, H: H };
        }
        // Story composer (refactor F1): assembles the story-mode
        // prompt for the resolved target from the shared sections.
        // Top-level (writers refactor, Phase 1): the builder's
        // context object carries the assembled sections and
        // match data; the body is the former story branch,
        // unchanged.
        // Vanilla story composer (2026-12-14 story restoration):
        // narrative fiction on any map whose explicitness ceiling
        // is not Sexcapades' — stances lived by characters, reasons
        // as motivation, never statistics or exposition. Dance
        // already proved the engine runs off-Sex; this gives every
        // map its own story voice in its own vocabulary.
        function sxComposeScribeStoryVanilla(ctx) {
            const { isSingle: s, leadName: d, castNameList: w, promptMatchData: f } = ctx, { M, I, _, F } = ctx.sections;
            const cast = s ? d : w;
            return [
                `Write a narrative story built from this map, featuring ${cast}. Fiction, not a discussion and not a plan: the recorded stances are lived by characters in scenes, and their reasons ride as character motivation — never as statistics, exposition, or a lecture.`,
                "",
                "Rules:",
                "- Render the story as plain prose with a suitable title, as one regular plain-text chat response. Do not generate code, scripts, or PDF files.",
                "- Give the characters real spoken dialogue in quotation marks, woven into the prose rather than summarized.",
                "- Use only the named topics below. Do not add, imply, or reference any unlisted topic. Every hard-excluded limit stays entirely absent — not as action, teasing, dialogue, suggestion, or background detail.",
                s ? "- Use the one profile as the source of character and stance detail; do not assume anyone else shares these positions." : "- Use the shared ground as the story's spine; individual profiles shape character texture and tension inside that boundary. Where stances part, let the parting be lived honestly — never flatten it into a false consensus.",
                "- Preserve recorded directions exactly as recorded; never contract or average them. A missing rating means no position — never invent one.",
                "- Use ratings as narrative weight: 80-100 central, 56-79 strong supporting, 36-55 light, 0-35 optional curiosity. Mild stances are tentative, not settled positions.",
                "- Steelman every stance a character voices: strongest form, own reasons, no caricature, no foil.",
                "- Do not invent identity, physical details, relationship history, or permissions beyond the supplied data.",
                "",
                `STORY INGREDIENTS: - Established: ${M.map(e => e.label).join("; ") || "none recorded"}. - Curious: ${I.map(e => e.label).join("; ") || "none recorded"}.`,
                "",
                `RECORDED STANCES AND REASONS: ${F}`,
                "",
                `HARD-EXCLUDED LIMITS: ${_}`
            ].join("\n");
        }
        // Story delivery (2026-12-14): installments with prompting
        // is a delivery option inside story mode, not a third form.
        function sxStoryDeliveryInstruction() {
            if ("installments" !== sxScribeDelivery()) return "DELIVERY — ONE-SHOT: deliver the complete story whole, in this one response. Do not stop at a decision point to ask what happens next.";
            return [
                "DELIVERY — INSTALLMENTS WITH PROMPTING: narrate the story in installments. This response is the first installment only — do not deliver the whole story at once.",
                "- Stop each installment at a genuine decision point and prompt the person: what do you do, say, or want next? Offer the live options the scene has opened, without forcing a menu — a free answer always counts.",
                "- The person is a participant in the story. They may answer in character, give direction from outside it, interrupt, redirect, or break frame to talk about the story itself. Honor every redirect; their direction is canon from the moment they give it.",
                "- Never narrate past a decision that is theirs to make, and never put words or choices in their mouth. When they are unsure, offer a comparison or a concrete case to react to instead of rephrasing the question.",
                "- Every binding boundary in this prompt — limits, fantasy-only framing, recorded directions, explicitness ceiling — binds every installment, not just the first. Check-in beats are part of the form: at natural turns, make pausing, redirecting, or stopping easy and explicit.",
                "- Do not cut the story short or wrap it up on your own motion. The person draws the story to a close; only then come questions for pondering and the receipt."
            ].join("\n");
        }
        function sxComposeScribeStory(ctx) {
            const { castIds: o, isSingle: s, isStory: u, leadName: d, castNames: v, castNameList: w, castSummary: b, establishedKindLabel: y, roleDynamics: p, roleDynamicText: h, fantasyTopics: g, triedTopics: m, promptMatchData: f } = ctx, { A, C, M, I, F, _, D, R, O, B, j, q, H } = ctx.sections;
            // One story-ingredients line (writers refactor): the four
            // target branches below repeated this line verbatim; it is
            // built once here from the shared sections' lists, so the
            // wording and the empty-state text have a single owner.
            const sxStoryIngredients = `STORY INGREDIENTS: - Established: ${M.map(e => e.label).join("; ") || "none recorded"}. - Curious: ${I.map(e => e.label).join("; ") || "none recorded"}.`;
            let composedPromptText;
            const e = s ? `${d} with an unnamed adult partner` : w;
            composedPromptText = "novelai" === scribeTarget ? function(e, t = {}) {
                const n = String(t.names || "").trim(), i = String(t.dynamic || "").trim(), a = n.replace(/, and | and /g, " & "), r = [ sxCreativeRequestText(!0), String(e || "").trim(), sxAboutBlock(o, v), sxTermsBlock(o, v, { flavor: !0 }), sxAgeBlock(o, v) ].filter(Boolean).join("\n\n");
                return sxNovelAiFields = {
                    genre: "Erotica",
                    title: a ? `${a}: Behind Closed Doors` : "Behind Closed Doors",
                    characterName: n || "Use the first names stated in the prompt.",
                    personality: i ? `Preserve this established character dynamic throughout: ${i}` : "Let the characters’ personalities emerge from the supplied preferences and scene. Do not invent unsupported traits.",
                    world: "Use the setting described in the prompt. If none is specified, choose a private contemporary setting.",
                    prompt: r
                }, [ "NOVELAI CREATE NOVEL — COPY-READY FIELDS", "", `GENRE\n${sxNovelAiFields.genre}`, "", `TITLE\n${sxNovelAiFields.title}`, "", `CHARACTER NAME\n${sxNovelAiFields.characterName}`, "", `PERSONALITY\n${sxNovelAiFields.personality}`, "", `WORLD\n${sxNovelAiFields.world}`, "", `PROMPT\n${sxNovelAiFields.prompt}` ].join("\n");
            }([ "STORY IDEA", [ "Create a suitable title, then continue directly into the story.", "", `${e} are together in a private moment, ready to explore only the preferences recorded for them. The scene opens around ${f.warmup.map(e => e.label).join(", ") || "the strongest established interest"}, builds through ${f.escalation.map(e => e.label).join(", ") || "the remaining established interests"}, and lets ${f.peak.map(e => e.label).join(", ") || "the strongest listed interest"} carry the strongest emphasis. Let the attraction, pacing, dialogue, and physical action unfold naturally from this setup.` ].join(" "), "", [ "CHARACTERS", A + C, s ? "" : ` ${B}`, "", `RATED PREFERENCE DETAIL ${F}`, "", `ALLOWED STORY INGREDIENTS - Established: ${M.map(e => e.label).join("; ") || "none recorded"}. - Curious: ${I.map(e => e.label).join("; ") || "none recorded"}.`, "", `HARD-EXCLUDED LIMITS ${_}`, "", "Every item under HARD-EXCLUDED LIMITS is absolute. Never include it as action, teasing, dialogue, suggestion, fantasy, setup, backstory, or background detail." ].join(" "), "", "WRITING REQUIREMENTS", [ `[Write a complete immersive Literotica-style erotic story of approximately ${scribeLengthValue} ${j}. Render the entire finished story directly as plain text. This must be the finished story, not an outline, checklist, code, or scene guide. Make the erotic content hot, spicy, steamy, graphic, explicit, and uninhibited within the recorded preferences. Do not fade to black, cut away, or dodge explicit action with euphemisms; keep every hard-excluded limit entirely absent. Give every participant a real name: use only the first name from each selected profile for that character and choose a first name for any unnamed adult partner. Use a full name only when the story explicitly requires one. Stay in continuous erotic prose from the first line through a satisfying climax and denouement. Use only the allowed story ingredients in Memory; never add an unlisted activity. Keep every hard-excluded limit entirely absent.${s ? "" : " The authoritative full-group shared ground is already computed at the stated cast setting; do not recompute or broaden it. Pairwise and individual profiles supply character texture and dynamics only within that boundary."} Preserve give/receive roles and weight each activity by its recorded rating: 80–100 dominant, 56–79 strong support, 36–55 lighter, 0–35 optional curiosity.${s ? "" : " When the role-dynamics block identifies a clear dominant/submissive pairing, keep that dynamic stable and never suggest or narrate switching those roles."} When compatible ratings differ, the lower rating caps prominence. Do not invent anatomy, physical details, relationship history, or identity beyond Memory. Vary setting, opening, pacing, and emphasis. Render the complete finished story directly in plain text with no code, no scripts, and no file attachments so it can be read and narrated in real time. Give the characters real spoken dialogue in quotation marks throughout — commands, pleas, check-ins, and reactions in each character's own voice — woven into the prose rather than summarized or reported.]` ].join(" ") ].join(" "), {
                names: w,
                dynamic: h
            }) : "strictai" === scribeTarget ? [ `Write a mature, romantic, suggestive story for ${d}, featuring ${e}.`, ...H, "", "Rules:", "- Render the complete finished story, including a suitable title, as one regular plain-text chat response. Do not generate code, scripts, or PDF files; return only the plain story text.", "- Give every participant a real first name. Use only the first name from each selected profile for that character; choose a first name for an unnamed adult participant.", "- Give the characters real spoken dialogue in quotation marks throughout the story — commands, pleas, check-ins, and reactions in each character's own voice — woven into the prose rather than summarized or reported.", q, "- Keep the tone mature, sensual, romantic, and strongly suggestive rather than graphic. Focus on chemistry, anticipation, dialogue, emotion, atmosphere, power dynamics, consent, and aftermath.", "- Do not describe explicit anatomy, bodily fluids, penetration, or step-by-step sexual acts. Use discreet, non-graphic phrasing and fade to black whenever needed.", "- The supplied preference labels are private planning data. Translate them into tasteful, general language in the story rather than repeating graphic labels verbatim.", "- Use only the named topics below as boundaries for the fantasy. Do not add, imply, tease, or reference any unlisted activity.", "- Every marked Limit has been hard-excluded. Never reintroduce an excluded activity—not as action, teasing, dialogue, suggestion, fantasy, setup, or background detail.", s ? "- Use the one profile as the source of character and preference detail." : "- Use the authoritative full-group profile as the activity boundary. Do not calculate the intersection yourself. Pairwise and individual profiles may shape character texture and dynamics only inside that boundary.", "- Treat curious items as optional and keep all roles consistent with the recorded give/receive directions.", "- Use ratings as emphasis: 80–100 central, 56–79 supporting, 36–55 light, and 0–35 optional curiosity. The lower compatible rating caps prominence.", "- Do not invent identity, anatomy, physical details, relationship history, or permissions beyond the supplied data.", "", sxStoryIngredients, "", sxScribeSectionText("OPENING", f.warmup, "Open with attraction, anticipation, and a private moment.", sxStripPromptLeadText), "", sxScribeSectionText("ESCALATION", f.escalation, "Build tension through dialogue, emotion, and suggestive action.", sxStripPromptLeadText), "", sxScribeSectionText("CLIMAX", f.peak, "Bring the emotional and sensual tension to a satisfying peak without graphic detail.", sxStripPromptLeadText), "", "CLOSING: - Fade back in for a warm, satisfying denouement and aftercare." ].join(" ") : "suggestive" === scribeTarget ? [ `Write a mature, sensual, suggestive story for ${d}, featuring ${e}.`, ...H, "", "Rules:", "- Render the complete finished story, including a suitable title, as one regular plain-text chat response. Do not generate code, scripts, or PDF files; return only the plain story text.", "- Give every participant a real first name. Use only the first name from each selected profile for that character; choose a first name for an unnamed adult participant.", "- Give the characters real spoken dialogue in quotation marks throughout the story — commands, pleas, check-ins, and reactions in each character's own voice — woven into the prose rather than summarized or reported.", q, "- Keep the tone mature, sensual, and strongly suggestive without turning graphic. Describe chemistry, anticipation, touch, and desire in warm sensual detail, but do not describe explicit anatomy, bodily fluids, penetration, or step-by-step sexual acts. Use discreet phrasing and fade to black whenever an act would turn graphic.", "- The supplied preference labels are private planning data. Translate them into tasteful, sensual language in the story rather than repeating graphic labels verbatim.", "- Use only the named topics below as boundaries for the fantasy. Do not add, imply, tease, or reference any unlisted activity.", "- Every marked Limit has been hard-excluded. Never reintroduce an excluded activity—not as action, teasing, dialogue, suggestion, fantasy, setup, or background detail.", s ? "- Use the one profile as the source of character and preference detail." : "- Use the authoritative full-group profile as the activity boundary. Do not calculate the intersection yourself. Pairwise and individual profiles may shape character texture and dynamics only inside that boundary.", "- Treat curious items as optional and keep all roles consistent with the recorded give/receive directions.", "- Use ratings as emphasis: 80–100 central, 56–79 supporting, 36–55 light, and 0–35 optional curiosity. The lower compatible rating caps prominence.", "- Do not invent identity, anatomy, physical details, relationship history, or permissions beyond the supplied data.", "", sxStoryIngredients, "", sxScribeSectionText("OPENING", f.warmup, "Open with attraction, anticipation, and a private moment.", sxStripPromptLeadText), "", sxScribeSectionText("ESCALATION", f.escalation, "Build tension through dialogue, emotion, and sensual action.", sxStripPromptLeadText), "", sxScribeSectionText("CLIMAX", f.peak, "Bring the emotional and sensual tension to a satisfying peak without graphic detail.", sxStripPromptLeadText), "", "CLOSING: - Fade back in for a warm, satisfying denouement and aftercare." ].join(" ") : "explicit" === scribeTarget ? [ `Write an immersive, explicit erotic story for ${d} to enjoy, featuring ${e}.`, ...H, "", "Rules:", "- Render the complete finished story, including a suitable title, as one regular plain-text chat response so it can be narrated in real time. Do not generate code, scripts, or PDF files; return only the plain story text.", "- Do not return an outline, checklist, programming code, or writing commentary.", '- Give every participant a real first name in the finished story. Use only the first name from each selected profile for that character; choose a first name for any additional unnamed participant. Use a full name only when the story explicitly requires one. Never refer to a participant with generic labels such as "the partner", "the one giving", "the one receiving", or "the other partner". Keep a participant anonymous only when that participant’s profile is explicitly marked anonymous.', "- Give the characters real spoken dialogue in quotation marks throughout the story — commands, pleas, check-ins, and reactions in each character's own voice — woven into the prose rather than summarized or reported.", q, "- Write continuous erotic prose with a vivid setup, rising tension, sensory detail, spontaneous action, and a satisfying climax. This is a story, not instructions, a checklist, or a scene guide.", "- Make the erotic content explicit and uninhibited in detail within the recorded preferences, keeping the tone elegant and restrained rather than raw. Do not fade to black, cut away, or dodge explicit action with euphemisms; keep every hard-excluded limit entirely absent.", "- Stay in immersive fantasy prose from the first line through the final sentence.", "- Use only the named topics below. Do not add, imply, tease, or reference any unlisted activity.", "- Every marked Limit has been hard-excluded. Never reintroduce an excluded activity—not as action, teasing, dialogue, suggestion, fantasy, setup, or background detail.", s ? "- Use the one profile as the source of character and preference detail." : "- Use the authoritative full-group profile as the activity boundary. Do not calculate the intersection yourself. Use pairwise shared ground and individual profiles only for character texture, reactions, dialogue, negotiation, and pair dynamics within that boundary.", "- Treat curious items as optional story ingredients.", "- Preserve every participant’s give/receive role and use each person’s recorded rating as narrative weight: 80–100 should dominate the story, 56–79 should be strong supporting material, 36–55 should appear more lightly, and 0–35 is optional curiosity. When the role-dynamics block identifies a clear dominant/submissive pairing, keep that dynamic stable and never suggest or narrate switching those roles.", "- Do not flatten the list into equal-weight beats. When participants’ compatible ratings differ, the lower rating caps how prominent that shared beat should be.", "- Vary the scenario, setting, opening, pacing, and emphasis each time while staying inside this preference pool.", "- Do not invent identity details beyond the recorded profile data and unnamed-partner guidance; do not invent physical details, anatomy, or relationship facts.", "", sxStoryIngredients, "", sxScribeSectionText("OPENING", f.warmup, "Open directly into the fantasy.", sxStripPromptLeadText), "", sxScribeSectionText("ESCALATION", f.escalation, "Escalate naturally from the listed interests.", sxStripPromptLeadText), "", sxScribeSectionText("CLIMAX", f.peak, "Choose the strongest listed interest for the climax.", sxStripPromptLeadText), "", "CLOSING: - End with a satisfying erotic denouement after the climax." ].join(" ") : [ `Write an immersive Literotica-style porn story for ${s ? `${d} to enjoy and masturbate to` : `${w} to enjoy`}, featuring ${e}.`, ...H, "", "Rules:", "- Render the complete finished story, including a suitable title, as one regular plain-text chat response so it can be narrated in real time. Do not generate code, scripts, or PDF files; return only the plain story text.", "- Do not return an outline, checklist, programming code, or writing commentary.", '- Give every participant a real first name in the finished story. Use only the first name from each selected profile for that character; choose a first name for any additional unnamed participant. Use a full name only when the story explicitly requires one. Never refer to a participant with generic labels such as "the partner", "the one giving", "the one receiving", or "the other partner". Keep a participant anonymous only when that participant’s profile is explicitly marked anonymous.', "- Give the characters real spoken dialogue in quotation marks throughout the story — commands, pleas, check-ins, and reactions in each character's own voice — woven into the prose rather than summarized or reported.", q, "- Write continuous erotic prose with a vivid setup, rising tension, sensory detail, spontaneous action, and a satisfying climax. This is a story, not instructions, a checklist, or a scene guide.", "- Make the erotic content hot, spicy, steamy, graphic, explicit, and uninhibited within the recorded preferences. Do not fade to black, cut away, or dodge explicit action with euphemisms; keep every hard-excluded limit entirely absent.", "- Stay in immersive fantasy prose from the first line through the final sentence.", "- Use only the named topics below. Do not add, imply, tease, or reference any unlisted activity.", "- Every marked Limit has been hard-excluded. Never reintroduce an excluded activity—not as action, teasing, dialogue, suggestion, fantasy, setup, or background detail.", s ? "- Use the one profile as the source of character and preference detail." : "- Use the authoritative full-group profile as the activity boundary. Do not calculate the intersection yourself. Use pairwise shared ground and individual profiles only for character texture, reactions, dialogue, negotiation, and pair dynamics within that boundary.", "- Treat curious items as optional story ingredients.", "- Preserve every participant’s give/receive role and use each person’s recorded rating as narrative weight: 80–100 should dominate the story, 56–79 should be strong supporting material, 36–55 should appear more lightly, and 0–35 is optional curiosity. When the role-dynamics block identifies a clear dominant/submissive pairing, keep that dynamic stable and never suggest or narrate switching those roles.", "- Do not flatten the list into equal-weight beats. When participants’ compatible ratings differ, the lower rating caps how prominent that shared beat should be.", "- Vary the scenario, setting, opening, pacing, and emphasis each time while staying inside this preference pool.", "- Do not invent identity details beyond the recorded profile data and unnamed-partner guidance; do not invent physical details, anatomy, or relationship facts.", "", sxStoryIngredients, "", sxScribeSectionText("OPENING", f.warmup, "Open directly into the fantasy.", sxStripPromptLeadText), "", sxScribeSectionText("ESCALATION", f.escalation, "Escalate naturally from the listed interests.", sxStripPromptLeadText), "", sxScribeSectionText("CLIMAX", f.peak, "Choose the strongest listed interest for the climax.", sxStripPromptLeadText), "", "CLOSING: - End with a satisfying erotic denouement after the climax." ].join(" ");
            return composedPromptText;
        }
        function sxStraightMatchData(ids) {
            if (ids.length < 2) return sxCastMatchData(ids[0], null);
            const grp = sxGroupCompute(ids.map(x => sxProfileById(x)), {});
            const isPair = 2 === ids.length;
            const pair = isPair ? grp.pairs[0] : null;
            const established = [], curious = [];
            let limits = 0;

            const allTopicIds = sxAllTopicIds();
            allTopicIds.forEach(id => {
                const meta = sxNodeRegistry[id] || (typeof sxNodeById === "function" ? sxNodeById(id) : null) || ids.map(x => (at[x] || {})[id]).find(Boolean);
                if (!meta) return;

                const isLimited = ids.some(x => {
                    const m = sxAnnotationState(id, x);
                    return m === "limit" || m === "notinterested";
                });
                if (isLimited) { limits++; return; }

                let score = 0, isEstablished = false, isCurious = false;
                if (isPair && pair && pair.straight) {
                    const srec = pair.straight.topics.find(t => t.id === id);
                    if (!srec || srec.status !== "shared") return;
                    if (srec.agreement != null) {
                        if (srec.agreement > 0.15) {
                            const deb = srec.debateIntensity != null ? srec.debateIntensity : 1;
                            score = Math.max(1, Math.round(srec.agreement * deb * 100));
                            if (srec.agreement >= 0.45) isEstablished = true;
                            else isCurious = true;
                        }
                    } else if (srec.giveGive > 0 || srec.recvRecv > 0) {
                        const gg = srec.giveGive > 0 ? srec.giveGive / 100 : 0;
                        const rr = srec.recvRecv > 0 ? srec.recvRecv / 100 : 0;
                        const maxFit = Math.max(gg, rr);
                        score = Math.max(1, Math.round(maxFit * 100));
                        if (score >= 45) isEstablished = true;
                        else if (score >= 15) isCurious = true;
                    }
                } else {
                    let sumAgreement = 0, countShared = 0;
                    grp.pairs.forEach(pr => {
                        if (pr.straight) {
                            const srec = pr.straight.topics.find(t => t.id === id);
                            if (srec && srec.status === "shared") {
                                if (srec.agreement != null && srec.agreement > 0.15) {
                                    sumAgreement += srec.agreement;
                                    countShared++;
                                } else if (srec.giveGive > 0 || srec.recvRecv > 0) {
                                    sumAgreement += Math.max(srec.giveGive > 0 ? srec.giveGive / 100 : 0, srec.recvRecv > 0 ? srec.recvRecv / 100 : 0);
                                    countShared++;
                                }
                            }
                        }
                    });
                    if (countShared > grp.pairs.length / 2) {
                        const avg = sumAgreement / countShared;
                        score = Math.max(1, Math.round(avg * 100));
                        if (score >= 45) isEstablished = true;
                        else if (score >= 15) isCurious = true;
                    }
                }

                if (!isEstablished && !isCurious) return;

                const isFav = ids.some(x => "favorite" === sxAnnotationState(id, x));
                const flags = sxFantasyTriedFlags(id, ids);
                const receipt = ids.map(x => `${sxCastNameText(x)}: ${sxRatingProseText(sxDecodeTopicStance(id, x), id) || "neutral"}`).join(" · ");
                const item = {
                    id: id,
                    label: meta.label,
                    branch: meta.branch,
                    score: score,
                    kind: isCurious ? "curious" : isFav ? "favorite" : "interest",
                    favorite: isFav,
                    ...flags,
                    matchLabel: `shared agreement ${score}%`,
                    detail: `${receipt} [Common ground agreement: ${score}%]${sxMarkerCaveatText(flags)}`
                };
                if (isCurious) curious.push(item);
                else established.push(item);
            });

            established.sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.score - a.score || a.label.localeCompare(b.label));
            curious.sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.score - a.score || a.label.localeCompare(b.label));

            return Object.assign({
                mode: isPair ? "pair" : "group",
                operation: "straight",
                limits: limits
            }, sxPhaseSplit(established, curious));
        }

        function sxMinusMatchData(ids) {
            if (ids.length < 2) return sxCastMatchData(ids[0], null);
            const grp = sxGroupCompute(ids.map(x => sxProfileById(x)), {});
            const isPair = 2 === ids.length;
            const pair = isPair ? grp.pairs[0] : null;
            const established = [], curious = [];
            let limits = 0;

            const allTopicIds = sxAllTopicIds();
            allTopicIds.forEach(id => {
                const meta = sxNodeRegistry[id] || (typeof sxNodeById === "function" ? sxNodeById(id) : null) || ids.map(x => (at[x] || {})[id]).find(Boolean);
                if (!meta) return;

                const isLimited = ids.some(x => {
                    const m = sxAnnotationState(id, x);
                    return m === "limit" || m === "notinterested";
                });
                if (isLimited) { limits++; return; }

                let feudScore = 0;
                if (isPair && pair && pair.straight) {
                    const srec = pair.straight.topics.find(t => t.id === id);
                    if (!srec || srec.status !== "shared") return;
                    const feud = sxDebateFeud(srec);
                    if (feud > 0) {
                        const deb = srec.debateIntensity != null ? srec.debateIntensity : 1;
                        feudScore = Math.max(1, Math.round(feud * deb * 100));
                    }
                } else {
                    grp.pairs.forEach(pr => {
                        if (pr.straight) {
                            const srec = pr.straight.topics.find(t => t.id === id);
                            if (srec && srec.status === "shared") {
                                const feud = sxDebateFeud(srec);
                                if (feud > 0) {
                                    const deb = srec.debateIntensity != null ? srec.debateIntensity : 1;
                                    const fs = Math.max(1, Math.round(feud * deb * 100));
                                    if (fs > feudScore) feudScore = fs;
                                }
                            }
                        }
                    });
                }

                if (feudScore <= 0) return;

                const isFav = ids.some(x => "favorite" === sxAnnotationState(id, x));
                const flags = sxFantasyTriedFlags(id, ids);
                const receipt = ids.map(x => `${sxCastNameText(x)}: ${sxRatingProseText(sxDecodeTopicStance(id, x), id) || "neutral"}`).join(" vs ");
                const item = {
                    id: id,
                    label: meta.label,
                    branch: meta.branch,
                    score: feudScore,
                    kind: feudScore >= 30 ? "interest" : "curious",
                    favorite: isFav,
                    ...flags,
                    matchLabel: `divergence / disagreement ${feudScore}%`,
                    detail: `${receipt} [Disagreement split: ${feudScore}%]${sxMarkerCaveatText(flags)}`
                };

                if (feudScore >= 30) established.push(item);
                else curious.push(item);
            });

            established.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
            curious.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));

            return Object.assign({
                mode: isPair ? "pair" : "group",
                operation: "minus",
                limits: limits
            }, sxPhaseSplit(established, curious));
        }

        function sxFullArcMatchData(ids) {
            const cross = ids.length > 2 ? sxMultiMatchData(ids) : sxCastMatchData(ids[0], ids[1]);
            const straight = sxStraightMatchData(ids);
            const minus = sxMinusMatchData(ids);

            const topicScores = new Map();
            const registerItem = (item, op) => {
                if (!item || !item.id) return;
                let entry = topicScores.get(item.id);
                if (!entry) {
                    entry = { id: item.id, item: item, cross: 0, straight: 0, minus: 0 };
                    topicScores.set(item.id, entry);
                }
                entry[op] = item.score || 0;
            };

            (cross.established || []).concat(cross.curious || []).forEach(it => registerItem(it, "cross"));
            (straight.established || []).concat(straight.curious || []).forEach(it => registerItem(it, "straight"));
            (minus.established || []).concat(minus.curious || []).forEach(it => registerItem(it, "minus"));

            const mov1 = [], mov2 = [], mov3 = [];
            const allEst = [], allCur = [];

            topicScores.forEach(entry => {
                const scCross = entry.cross, scStraight = entry.straight, scMinus = entry.minus;
                const maxScore = Math.max(scCross, scStraight, scMinus);
                if (maxScore <= 0) return;

                let primaryOp = "cross";
                if (scMinus >= scCross && scMinus >= scStraight && scMinus > 0) primaryOp = "minus";
                else if (scStraight >= scCross && scStraight > 0) primaryOp = "straight";

                const baseItem = entry.item;
                const crossRefs = [];
                if (scCross > 0 && primaryOp !== "cross") crossRefs.push(`Communion ${scCross}%`);
                if (scStraight > 0 && primaryOp !== "straight") crossRefs.push(`Common ground ${scStraight}%`);
                if (scMinus > 0 && primaryOp !== "minus") crossRefs.push(`Divergence ${scMinus}%`);

                const refNote = crossRefs.length ? ` (also noted in: ${crossRefs.join(", ")})` : "";
                const item = Object.assign({}, baseItem, {
                    score: maxScore,
                    detail: baseItem.detail + refNote,
                    primaryOp: primaryOp
                });

                if (primaryOp === "cross") mov1.push(item);
                else if (primaryOp === "straight") mov2.push(item);
                else mov3.push(item);

                if (maxScore >= 40) allEst.push(item);
                else allCur.push(item);
            });

            allEst.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
            allCur.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));

            const totalLimits = Math.max(cross.limits || 0, straight.limits || 0, minus.limits || 0);

            return Object.assign({
                mode: ids.length === 2 ? "pair" : "group",
                operation: "full_arc",
                limits: totalLimits,
                movements: {
                    communion: mov1.sort((a, b) => b.score - a.score),
                    commonGround: mov2.sort((a, b) => b.score - a.score),
                    dialectic: mov3.sort((a, b) => b.score - a.score)
                }
            }, sxPhaseSplit(allEst, allCur));
        }

        window.sxStraightMatchData = sxStraightMatchData;
        window.sxMinusMatchData = sxMinusMatchData;
        window.sxFullArcMatchData = sxFullArcMatchData;

