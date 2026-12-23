        function sxCastMatchData(e, t, sxSettings) {
            // Writers Phase 3 (F4): the retired leniency slot is gone.
            // The writers' list builders filter on sync-engine outcomes
            // alone and no leniency field is stored on the result object;
            // sxWriterLeniency survives only as the brief meta's displayed
            // cast value, never as an input to list building.
            if (!t) {
                const t = sxSingleProfileData(e), n = sxPhaseSplit(t.established, t.curious);
                return Object.assign({
                    mode: "single",
                    limits: t.limits
                }, n);
            }
            const i = gdPairReport(e, t, sxSettings), a = gdStrongMatches(e, t, sxSettings), r = gdCuriousMatches(e, t, new Set(a.map(e => e.id)), sxSettings), o = sxPhaseSplit(a, r);
            return Object.assign({
                mode: "pair",
                report: i,
                limits: i.limits
            }, o);
        }
        function sxMultiMatchData(e, sxSettings) {
            // Writers Phase 3 (F4): the retired leniency slot is gone
            // (see sxCastMatchData); it never affected any outcome and is
            // not stored on the result object.
            if (e.length < 2) return sxCastMatchData(e[0], null);
            if (2 === e.length) return sxCastMatchData(e[0], e[1], sxSettings);
            // Group topics come from the sync engine v1.1 group aggregation:
            // a topic is established when pairs with a MATCH outcome are a
            // strict majority of the relevant pairs, curious when MATCH or
            // CURIOUS FIT pairs are a strict majority.
            // sxSettings (Setter only) carries the session's
            // per-profile Heat/Veil into the group compute; Scribe callers
            // pass nothing and keep the unheated default.
            const grp = sxGroupCompute(e.map(x => sxProfileById(x)), sxSettings ? {
                heat: e.map(x => sxSettings[x] ? sxSettings[x].heat : 0),
                veil: e.map(x => sxSettings[x] ? sxSettings[x].veil : 50)
            } : {}), i = [], a = [], r = (t, n, i) => sxMatchDetail("group", { id: t, routes: n, score: i, ids: e });
            let limits = 0;
            return grp.topics.forEach(rec => {
                if (rec.groupLimited) return void limits++;
                if ("match" !== rec.playOutcome && "curious-fit" !== rec.playOutcome) return;
                const s = sxNodeRegistry[rec.id] || sxNodeById(rec.id) || e.map(x => (at[x] || {})[rec.id]).find(Boolean);
                if (!s) return;
                const l = grp.pairs.map(pr => pr.topicsById[rec.id]).filter(pr => pr && pr.bestFit).map(pr => sxRouteRecord(pr.bestFit, rec.id)),
                    c = rec.strength || 0, d = e.filter(x => "favorite" === sxAnnotationState(rec.id, x)).map(x => sxCastNameText(x)), u = d.length > 0, p = sxFantasyTriedFlags(rec.id, e),
                    curious = "curious-fit" === rec.playOutcome, h = {
                        id: rec.id,
                        label: s.label,
                        branch: s.branch,
                        score: c,
                        kind: curious ? "curious" : u ? "favorite" : "interest",
                        favorite: u,
                        ...p,
                        matchLabel: curious ? null : u ? `favorite for ${d.join(" + ")}` : "coordinated intensity",
                        routes: l,
                        detail: r(rec.id, l, c) + sxMarkerCaveatText(p)
                    };
                curious ? (h.detail = `Curious about, not Want to do: include only after an explicit check-in. ${h.detail}`, 
                a.push(h)) : i.push(h);
            }), i.sort((e, t) => ("favorite" === t.kind) - ("favorite" === e.kind) || t.score - e.score || e.label.localeCompare(t.label)), 
            a.sort((e, t) => Number(t.favorite) - Number(e.favorite) || t.score - e.score || e.label.localeCompare(t.label)), 
            Object.assign({
                mode: "group",
                limits: limits
            }, sxPhaseSplit(i, a));
        }
        function sxHardLimitLines(e) {
            const t = [];
            return h.forEach(n => {
                const i = catId(n.name);
                e.some(e => {
                    const t = sxAnnotationState(i, e);
                    return "limit" === t || "notinterested" === t;
                }) && t.push(`${n.name} — entire branch`);
            }), sxAllTopicIds().forEach(n => {
                if (!e.some(e => sxIsLimitOrUninterested(n, e))) return;
                const i = sxNodeRegistry[n] || sxNodeById(n);
                i && t.push(i.branch && i.label !== i.branch ? `${i.label} — ${i.branch}` : i.label);
            }), [ ...new Set(t) ].sort((e, t) => e.localeCompare(t));
        }
        function sxIndividualProfileTexts(e, t, n = {}) {
            const i = new Set(t.established.concat(t.curious).map(e => e.id)), a = new Set(sxAllTopicIds().filter(t => e.some(e => sxIsLimitOrUninterested(t, e)))), r = new Set(n.excludeFantasy ? sxAllTopicIds().filter(t => e.some(e => sxIsFantasyOnly(t, e))) : []), isDisc = sxScribeIsDiscussion();
            return e.map(e => {
                const t = sxSingleProfileData(e), n = t.established.concat(t.curious).filter(e => !a.has(e.id) && !r.has(e.id)), o = n.filter(e => i.has(e.id)), s = n.filter(e => !i.has(e.id)), l = t => `${t.label} — ${sxMarkerSummaryText(t.id, [ e ])} ${isDisc ? "STANCE DETAIL" : "SLIDER RATINGS AND ROLES"} — ${sxRatingProseText(sxDecodeTopicStance(t.id, e), t.id) || t.kind}`;
                return [ `${sxCastNameText(e)} — INDIVIDUAL PROFILE`, `- Within shared ground: ${o.map(l).join("; ") || "none recorded"}.`, `- Individual desires and differences: ${s.map(l).join("; ") || "none recorded"}.`, isDisc ? "- Use individual-only details for character texture, reactions, and dialogue—not as permission to add a position outside the authoritative shared ground." : "- Use individual-only details for character texture, reactions, dialogue, and negotiation—not as permission to add an activity outside the authoritative shared ground." ].join(" ");
            }).join("  ");
        }
        let sxNovelAiFields = null;
        let scribeMode = "porn";
        let scribeTarget = "grok";
        let scribeCastKey = "";
        let scribeLengthDisplay = "~5";
        let scribeLengthUnit = "minutes";
        let scribeDetailLevel = "balanced";
        let scribeRigor = 4;
        let scribePromptCache = "";
        let scribeIllustrationText = "";
        let scribeIllustrationBoundPrompt = null;
        let scribeLengthValue = "30";
        let scribeRequestText = "";
        let scribeOperation = "exploration";
        let scribeGuideBriefText = "";
        let scribeGuideBriefOrigin = "";
        let scribeEncounterHandoff = null;
        let scribePrivateScope = null;
        // Mode resolution (refactor F5), stated plainly: the target list
        // mixes outside-AI targets (novelai, yobitch, strictai) with
        // tones (suggestive, explicit); anything unrecognized falls back
        // to the general-AI target "grok". The NovelAI target always
        // writes a story, whatever the caller asked for; the YoBitch
        // target always writes a scene guide; every other target follows
        // the caller's mode ("treatment" for a multi-profile cast,
        // "porn" for a single profile).
        function sxResolveScribeMode(target, callerMode) {
            const t = [ "novelai", "yobitch", "strictai", "suggestive", "explicit" ].includes(target) ? target : "grok";
            return {
                target: t,
                mode: "novelai" === t ? "porn" : "treatment" === callerMode ? "treatment" : "porn"
            };
        }
        // One lookup table for every target's dialog wording (refactor
        // F5), replacing the parallel nested-ternary chains that used to
        // live in the prompt builder and the dialog prep: displayName is
        // the Scribe brief's name for the target, shortName the dialog
        // prep's, storyMeta the brief meta's story label, and head /
        // title / intro / help / note produce the prep dialog's heading,
        // brief title, brief intro, prompt help, and the post-generation
        // availability note. Per-target strings are preserved verbatim.
        const sxScribeTargets = {
            novelai: {
                displayName: "NovelAI",
                shortName: "NovelAI",
                storyMeta: "NovelAI story",
                head: () => "NovelAI Create Novel fields.",
                title: () => "NovelAI erotic story",
                intro: () => `Separated into copy-ready NovelAI fields. The Prompt includes slider ratings plus ${sxMarkLabel("favorite").label}, ${sxMarkLabel("limit").label}, ${sxMarkLabel("notinterested").label}, ${sxMarkLabel("fantasyonly").label}, and ${sxMarkLabel("alreadytried").label} markers.`,
                help: () => "Copy each generated field into the matching NovelAI Create Novel field.",
                note: () => "NovelAI story fields generated, including the target length."
            },
            yobitch: {
                displayName: "YoBitch",
                shortName: "YoBitch",
                storyMeta: "AI story",
                head: () => "YoBitch story-guide prompt, ready to download and upload into Muse.",
                title: () => "YoBitch scene guide",
                intro: () => "Includes slider ratings, all five topic markers, overlap results, limits, safeword decisions, and aftercare needs. Download it for the full guide.",
                help: () => "Copy the full prompt below or download it as a text file, then give it to YoBitch in a Muse chat.",
                note: (story, single) => `YoBitch story-guide prompt generated from ${single ? "the loaded profile, including limits, safeword decisions, and aftercare needs" : "the selected profiles, overlap results, limits, safewords, and aftercare needs"}.`
            },
            strictai: {
                displayName: "Strict AI",
                shortName: "Strict AI",
                storyMeta: "Strict-AI story",
                head: () => "Toned-down prompt for Gemini, ChatGPT, or another strict AI, ready to download.",
                title: story => story ? "Suggestive story" : "Toned-down scene guide",
                intro: () => "Uses suggestive, non-graphic language while preserving slider ratings, every topic marker, recorded boundaries, and roles.",
                help: () => "Copy the prompt below or download it, then give it to Gemini, ChatGPT, or another strict AI.",
                note: story => `Strict-AI ${story ? "story" : "story-guide"} prompt generated with suggestive, non-graphic language.`
            },
            suggestive: {
                displayName: "Suggestive",
                shortName: "Suggestive",
                storyMeta: "Suggestive story",
                head: () => "Suggestive prompt for a moderately strict AI, ready to download.",
                title: story => story ? "Suggestive story" : "Suggestive scene guide",
                intro: () => "Uses sensual, non-graphic language while preserving slider ratings, every topic marker, recorded boundaries, and roles.",
                help: () => "Copy the prompt below or download it, then give it to a moderately strict AI such as Gemini, ChatGPT, or Claude.",
                note: story => `Suggestive ${story ? "story" : "story-guide"} prompt generated with sensual, non-graphic language.`
            },
            explicit: {
                displayName: "Explicit",
                shortName: "Explicit",
                storyMeta: "Explicit story",
                head: () => "Explicit prompt with a restrained tone, ready to download.",
                title: story => story ? "Explicit story" : "Explicit scene guide",
                intro: () => "Uses restrained, explicit language while preserving slider ratings, every topic marker, recorded boundaries, and roles.",
                help: () => "Copy the full prompt below or download it as a text file, then give it to Grok, Claude, or another capable AI.",
                note: story => `Explicit ${story ? "story" : "story-guide"} prompt generated with restrained, explicit language.`
            },
            grok: {
                displayName: "General AI",
                shortName: "AI-agnostic",
                storyMeta: "AI story",
                head: story => sxScribeIsDiscussion() ? "AI-agnostic discussion prompt, ready to download and upload into Grok, Gemini, Claude, or another capable AI." : story ? "AI-agnostic story prompt, ready to download and upload into Grok, Gemini, Claude, or another capable AI." : "AI-agnostic story-guide prompt, ready to download.",
                title: story => sxScribeIsDiscussion() && story ? "Informed discussion" : story ? "Literotica-style story" : "Scene guide",
                intro: (story, single) => sxScribeIsDiscussion() ? "Weighted from the recorded pole stances. Positions come only from the recorded stances; the discussion steelmans each side and follows the agreement where the profiles overlap." : story ? "Weighted from slider ratings and all five topic markers. Limits stay out; favorites lead; fantasy-only stays clearly imagined; already-tried becomes past experience." : single ? "Built from this profile’s slider ratings and all five topic markers. Limits and fantasy-only topics stay out of practical play." : "Built from compatible ratings, all five topic markers, and the filled negotiation checklist.",
                help: () => "Copy the full prompt below or download it as a text file, then give it to Grok, Gemini, Claude, or another capable AI.",
                note: (story, single) => sxScribeIsDiscussion() && story ? "AI-agnostic discussion prompt generated from the selected profile data." : story ? "AI-agnostic story prompt generated from the selected profile data." : `AI-agnostic scene guide generated from ${single ? "the loaded profile" : "the current Group and negotiation checklist"}.`
            }
        };
        // One-line expectation for each operation, shown under both
        // operation choosers (Scribe and Setter) so the user
        // knows what a choice will produce before picking it
        // (2026-11-29, Jason's ruling).
        function sxOperationExpectationText(op, castCount) {
            const minusName = "Circle Minus";
            return {
                cross: "Communion (⋈) — built from the connection between the profiles: complementary fits and shared ground, woven together.",
                straight: "Common ground (⊙) — only the overlap: what every profile holds in common, sequenced to discover agreement.",
                minus: `${minusName} (⊖) — built from the sharpest differences: each side in its strongest form, working toward understanding.`,
                full_arc: "Full arc (⋈⊙⊖) — all three movements in sequence: connection, common ground, then the differences.",
                exploration: "Co-explore the map — explore together; recorded ratings influence the route, no operation framing is forced."
            }[op] || "";
        }
        function sxScribeTargetInfo(target) {
            return sxScribeTargets[target] || sxScribeTargets.grok;
        }
        // One match-data computation per generation (refactor F8): the
        // dialog prep (counts) and the prompt build used to run the same
        // gd/md computation back to back with identical inputs; the
        // generate handler now computes it once and hands it to both.
        // Standalone callers (profile-save refresh) pass nothing and the
        // prep computes it itself, exactly as before.
        function sxScribeMatchData(ids, single) {
            if (sxScribeIsDiscussion()) return sxEncounterMatchData(ids, scribeOperation || "exploration", scribeEncounterHandoff?.settings);
            if (single || ids.length < 2) return sxCastMatchData(ids[0], null);
            const op = scribeOperation || "exploration";
            if ("exploration" === op && typeof sxFullArcMatchData === "function") return sxFullArcMatchData(ids);
            if ("minus" === op && typeof sxMinusMatchData === "function") return sxMinusMatchData(ids);
            if ("straight" === op && typeof sxStraightMatchData === "function") return sxStraightMatchData(ids);
            if ("full_arc" === op && typeof sxFullArcMatchData === "function") return sxFullArcMatchData(ids);
            return "novelai" === scribeTarget || ids.length > 2 ? sxMultiMatchData(ids) : sxCastMatchData(ids[0], ids[1]);
        }
        // Established dominant/submissive pairings from recorded
        // direction scores, one entry per profile pair (extracted from
        // the prompt builder, refactor F1).
        function sxRoleDynamics(ids) {
            return sxAllUnorderedPairs(ids).map(([first, second]) => {
                const firstRole = sxBlankRoleText(first), secondRole = sxBlankRoleText(second), preferred = sxCrossGiveKey(firstRole, secondRole);
                if (!preferred) return null;
                const dominantId = "firstGive" === preferred ? first : second, submissiveId = "firstGive" === preferred ? second : first;
                return {
                    firstRole: firstRole,
                    secondRole: secondRole,
                    preferred: preferred,
                    dominantId: dominantId,
                    submissiveId: submissiveId,
                    text: `${sxCastNameText(dominantId)} is the established dominant and ${sxCastNameText(submissiveId)} is the established submissive.`
                };
            }).filter(Boolean);
        }

        // One parameterized phase-section builder (refactor F2): the
        // Scribe and Setter dialogs have identical phase controls
        // apart from the element-ID prefix (scribePhase* / setterPhase*)
        // and one header sentence, both passed in here.
        function sxPhaseSection(prefix, header) {
            const dur = {
                brief: "a short portion of the total length",
                standard: "a medium portion of the total length",
                extended: "a long portion of the total length",
                marathon: "the largest portion of the total length"
            }, val = id => String(e.byId(prefix + id)?.value || "").trim(), on = id => Boolean(e.byId(prefix + id)?.checked), rows = [];
            // Discussion phases (2026-11-16): on a vanilla skin the
            // Scribe dialog's phases are Opening / Development /
            // Closing (from the skin JSON's `scribe.phases` section),
            // not Warm-up / Main phase / Cool-down. The Setter
            // ("setter" prefix) is skinned the same way (2026-11-16):
            // on a moderation skin its phases are Opening / Development
            // / Closing from the skin JSON's `sceneSetter.phases`
            // section; on Sexcapades it keeps the scene phases.
            const isDisc = ("scribe" === prefix && sxScribeIsDiscussion()) || ("setter" === prefix && sxSetterIsModeration()),
                spec = "setter" === prefix ? window.SX.SX_SETTER : window.SX.SX_SCRIBE,
                ph = isDisc && spec && spec.phases ? spec.phases : null,
                wLabel = ph && ph.warmup ? ph.warmup : "Warm-up",
                mLabel = ph && ph.main ? ph.main : "Main phase",
                cLabel = ph && ph.cooldown ? ph.cooldown : "Cool-down / aftercare",
                sectionHead = isDisc ? "DISCUSSION STRUCTURE" : "SCENE STRUCTURE";
            return on("PhaseWarmupOn") && rows.push(`- ${wLabel}: ${val("PhaseWarmupIntensity")} intensity, lasting ${dur[val("PhaseWarmupDuration")] || dur.standard} — ${isDisc ? "open the discussion, set out the positions, and frame the question before the main development." : "ease in, build anticipation, and set the tone before the main phase."}`),
            on("PhaseMainOn") && rows.push(`- ${mLabel}: ${val("PhaseMainIntensity")} intensity, lasting ${dur[val("PhaseMainDuration")] || dur.standard} — ${isDisc ? "the core of the discussion, carrying the strongest recorded stances." : "the core of the scene, carrying the strongest established interests."}`),
            on("PhaseCooldownOn") && rows.push(`- ${cLabel}: ${val("PhaseCooldownStyle")}, lasting ${dur[val("PhaseCooldownDuration")] || dur.standard} — ${isDisc ? "close by drawing the threads together." : "wind down gradually and close with care."}`),
            rows.length ? [ sectionHead, header, ...rows ].join("\n") : "";
        }
        function scribePhaseSection() {
            return sxPhaseSection("scribe", "Organize the output into the following phases, in this order, pacing each phase to its stated duration and transitioning clearly between phases:");
        }
        function setterPhaseSection() {
            return sxPhaseSection("setter", sxSetterIsModeration() ? "Organize the scene guide into the following phases, in this order, pacing each phase to its stated duration and transitioning clearly between phases:" : "Organize the scene guide into the following phases, in this order, pacing each phase to its stated duration and transitioning clearly between phases:");
        }
        // Phase toggle wiring shared by both dialogs (refactor F2):
        // the prefix selects the dialog ("scribe" or "setter"); each
        // phase's dependent selects stay disabled while its checkbox
        // is off.
        function sxWirePhaseToggles(prefix) {
            [ [ "PhaseWarmupOn", "PhaseWarmupIntensity", "PhaseWarmupDuration" ], [ "PhaseMainOn", "PhaseMainIntensity", "PhaseMainDuration" ], [ "PhaseCooldownOn", "PhaseCooldownStyle", "PhaseCooldownDuration" ] ].forEach(([t, ...n]) => {
                const i = e.byId(prefix + t), a = () => n.forEach(t => {
                    const n = e.byId(prefix + t);
                    n && (n.disabled = !i || !i.checked);
                });
                i && (i.addEventListener("change", a), a());
            });
        }
        /* Self-wire on pack load (A2): core's boot-time call reaches
           the bridge no-op before this pack exists. */
        sxWirePhaseToggles("scribe"), sxWirePhaseToggles("setter");
        function setterDetailsSection() {
            const t = String(e.byId("setterDetails")?.value || "").trim();
            if (!t) return "";
            if (sxSetterIsModeration()) return [ "DISCUSSION DETAILS — PROVIDED BY THE PARTICIPANTS", t, "Weave these details into the scene guide wherever they fit the binding agreement above. If any part conflicts with a binding limit, an excluded topic, or another binding requirement, omit the conflicting part." ].join("\n");
            return [ "SCENE DETAILS — PROVIDED BY THE PARTICIPANTS", t, "Weave these details into the scene guide wherever they fit the binding negotiation checklist above. If any part conflicts with a hard limit, a red topic, or another binding requirement, omit the conflicting part." ].join("\n");
        }

        // On-screen brief rendering (writers refactor, Phase 1):
        // the brief meta line, the negotiation title and list, and
        // the four phase lists, split out of the prompt builder.
        // DOM writes only - the prompt text itself is assembled by
        // the composers and the finisher below.
        function sxRenderScribeBrief(ctx) {
            const { castIds: o, isSingle: s, isStory: u, leadName: d, castNames: v, castNameList: w, castSummary: b, establishedKindLabel: y, roleDynamics: p, roleDynamicText: h, fantasyTopics: g, triedTopics: m, promptMatchData: f, targetInfo, targetDisplayName: k } = ctx;
            const isDisc = sxScribeIsDiscussion();
            const estCountText = f && f.budgeted && f.totalEstablished > f.established.length
                ? `Top ${f.established.length} of ${f.totalEstablished} ${y}s`
                : `${f.established.length} ${y}${1 === f.established.length ? "" : "s"}`;
            const curCountText = f && f.budgeted && f.totalCurious > f.curious.length
                ? `Top ${f.curious.length} of ${f.totalCurious} curious`
                : `${f.curious.length} curious`;
            const opLabel = "exploration" === scribeOperation ? "Co-explore the map" : "Explore each other · " + ("full_arc" === scribeOperation ? "Full arc (⋈⊙⊖)" : "minus" === scribeOperation ? "Circle Minus (⊖)" : "straight" === scribeOperation ? "Straight (⊙)" : "Cross (⋈)");
            n(e.byId("sceneBriefMeta"), `<span>${sxEscapeHtmlText(b)}</span>${opLabel ? `<span>${sxEscapeHtmlText(opLabel)}</span>` : ""}<span>${u ? (isDisc ? "Informed discussion" : targetInfo.storyMeta) : `${k} scene guide`}</span><span>Target ${sxEscapeHtmlText(scribeLengthValue)} ${unitWord(scribeLengthValue, scribeLengthUnit)} · ${sxEscapeHtmlText("detailed" === scribeDetailLevel ? "high detail" : "concise" === scribeDetailLevel ? "concise" : "balanced detail")}</span>${s ? "" : `<span>Cast ${sxWriterLeniency}</span>`}<span>${estCountText}</span><span>${curCountText}</span>${g.length ? `<span>${g.length} ${sxMarkLabel("fantasyonly").label.toLowerCase()} ${u ? (isDisc ? "kept as ideas" : "kept fictional") : "excluded"}</span>` : ""}${m.length ? `<span>${m.length} ${sxMarkLabel("alreadytried").label.toLowerCase()}</span>` : ""}<span>${f.limits} ${sxMarkLabel("limit").label.toLowerCase()}${1 === f.limits ? "" : "s"} excluded</span>`);
            const establishedLabels = f.established.map(e => e.label).join(" · ") || "None recorded", curiousLabels = f.curious.map(e => e.label).join(" · ") || "None recorded";
            e.byId("sceneNegotiationTitle").textContent = u ? (isDisc ? ("exploration" === scribeOperation ? "Exploration ingredients" : "minus" === scribeOperation ? "Circle Minus ingredients" : "straight" === scribeOperation ? "Straight ingredients" : "full_arc" === scribeOperation ? "Full arc ingredients (3 movements)" : "Cross ingredients") : ("minus" === scribeOperation ? "Contrasting story ingredients" : "Story ingredients")) : "Negotiation notes";
            const roleDynamicItem = p.length ? `<li><strong>Established role dynamic</strong><span>${sxEscapeHtmlText(h)} Keep these dominant/submissive roles stable; do not suggest switching them.</span></li>` : "";
            if (u) n(e.byId("sceneNegotiation"), `<li><strong>Cast</strong><span>${sxEscapeHtmlText(s ? (isDisc ? d : d + " with an unnamed adult partner") : w)}</span></li>${roleDynamicItem}<li><strong>${isDisc ? "Established stances" : "Want to do"}</strong><span>${sxEscapeHtmlText(establishedLabels)}</span></li><li><strong>${isDisc ? "Curious stances" : "Curious about"}</strong><span>${sxEscapeHtmlText(curiousLabels)}</span></li>${g.length ? `<li><strong>${sxMarkLabel("fantasyonly").label}</strong><span>${sxEscapeHtmlText(g.map(e => e.label).join(" · "))}. ${isDisc ? "Keep these as ideas; they do not signal a real-world position." : "Keep these fictional; they do not signal real-world willingness."}</span></li>` : ""}${m.length ? `<li><strong>${sxMarkLabel("alreadytried").label}</strong><span>${sxEscapeHtmlText(m.map(e => e.label).join(" · "))}. Past experience may shape the story without inventing details.</span></li>` : ""}`); else {
                const t = s ? `<li><strong>Source profile</strong><span>${sxEscapeHtmlText(d)} only. A partner’s preferences are not assumed.</span></li>` : `<li><strong>Group profiles</strong><span>${sxEscapeHtmlText(w)}</span></li>`;
                n(e.byId("sceneNegotiation"), `${t}${roleDynamicItem}<li><strong>Want to do</strong><span>${sxEscapeHtmlText(establishedLabels)}</span></li><li><strong>Curious about</strong><span>${sxEscapeHtmlText(curiousLabels)}</span></li>${g.length ? `<li><strong>${sxMarkLabel("fantasyonly").label} — excluded</strong><span>${sxEscapeHtmlText(g.map(e => e.label).join(" · "))}. ${isDisc ? "Do not treat these as positions anyone holds." : "Do not schedule or suggest these in real-world play."}</span></li>` : ""}${m.length ? `<li><strong>${sxMarkLabel("alreadytried").label}</strong><span>${sxEscapeHtmlText(m.map(e => e.label).join(" · "))}. ${isDisc ? "Prior experience may inform the discussion." : "Prior experience may inform pacing and check-ins."}</span></li>` : ""}<li><strong>Before starting</strong><span>Confirm every named activity, actual intensity, pacing, roles, stop signals, and practical details. Curious about is not Want to do; ask explicitly before including it.</span></li>`);
            }
            const renderPhaseList = (listId, items, emptyText) => {
                const r = e.byId(listId);
                items.length ? n(r, items.map(e => `<li><strong>${sxEscapeHtmlText(function(e) {
                    const t = "curious" === e.kind ? (isDisc ? "Mild stance · " : "Curious about · ") : "favorite" === e.kind ? "Favorite · " : "", n = e.matchLabel ? ` · ${Math.round(e.score)}% ${e.matchLabel}` : "curious" === e.kind ? ` · ${isDisc ? "mild stance" : "curious"} ${Math.round(e.score)}` : ` · ${isDisc ? "stance" : "interest"} ${Math.round(e.score)}`;
                    return t + e.label + n;
                }(e))}</strong><span>${sxEscapeHtmlText(sxAliasProfileOneText(e.detail))}</span></li>`).join("")) : n(r, `<li>${sxEscapeHtmlText(emptyText)}</li>`);
            };
            renderPhaseList("sceneWarmup", f.warmup, u ? (isDisc ? "Open with the positions." : "Open directly into the fantasy.") : "No separate warm-up item is recorded."), 
            renderPhaseList("sceneEscalation", f.escalation, u ? (isDisc ? "Develop the strongest stances." : "Escalate naturally from the listed interests.") : "No additional escalation or exploration item is recorded."), 
            renderPhaseList("scenePeak", f.peak, u ? (isDisc ? "Give the strongest stance the fullest treatment." : "Choose the strongest listed interest for the climax.") : "No established non-aftercare favorite or interest is recorded for a peak. Keep it open until agreed together."), 
            __sxClosestAction(e.one("#sceneAftercare"), "scenePhase").querySelector("h4").textContent = u ? "Closing" : "Aftercare", 
            renderPhaseList("sceneAftercare", u ? [] : f.aftercare, u ? (isDisc ? "Close by drawing the threads together." : "End with a satisfying erotic denouement after the climax.") : "No aftercare preference is recorded. Agree on aftercare before beginning.");
        }

        // Scribe illustration store (2026-12-07, owner-ordered): the talk
        // the Scribe prepared — either generated in-app via BYOK (sent with
        // the "Send to Steward" button) or pasted back from an external AI.
        // It rides to the Steward room as discussion material alongside the
        // original guide. Binding rule (fail-closed): a bound illustration
        // is carried only while it still illustrates the current Scribe
        // prompt; once the prompt changes, the illustration stops riding
        // instead of going stale. An unbound illustration (direct paste
        // into the Steward room, no Scribe prompt to bind to) is always
        // carried while set. The stored text is never destroyed by the
        // binding check — only the getter withholds it.
        function sxGetScribeIllustration() {
            var t = String(scribeIllustrationText || "").trim();
            if (!t) return "";
            if (scribeIllustrationBoundPrompt !== null && scribeIllustrationBoundPrompt !== scribePromptCache) return "";
            return t;
        }
        window.__sxSetScribeIllustration = function(text, bindToCurrentPrompt) {
            scribeIllustrationText = String(text || "").trim();
            scribeIllustrationBoundPrompt = bindToCurrentPrompt ? scribePromptCache : null;
        };
        window.__sxGetScribeIllustration = sxGetScribeIllustration;
        // One-flush pipeline (2026-12-16): the Scribe prompt is built
        // locally, with no LLM call. Expose the current built prompt so
        // Session can carry its details into the single facilitator
        // prompt instead of asking an LLM to generate/illustrate first.
        window.SX.sxCurrentScribePromptText = function() { return String(scribePromptCache || ""); };
        // A Scribe-only Steward room starts from canonical eligible topics,
        // never from generated fiction or imagined participant speech.
        window.SX.sxScribeStewardContext = function() {
            const ids = (scribeCastIds || []).filter(id => vt[id]);
            // Exploration continuity (2026-12-16): a single-rating
            // or blank profile carries into the room exactly as a
            // rich one does — same journey, ratings influencing the
            // route.
            // Pipeline carry (2026-12-17 bug): zero cast used to
            // return null even after a story/discussion prompt was
            // built locally, so the Room step found no Scribe
            // material. A built prompt (or brief) is material:
            // carry form/brief/length with doorway topics from the
            // map-talk selection / guided ladder, capped — the
            // whole map is scope, not an agenda.
            if (!ids.length) {
                var briefText = String(scribeGuideBriefText || "").trim();
                var promptBuilt = !!String(scribePromptCache || "").trim();
                var mtCtx = window.SX && window.SX.sxMapTalkContext;
                if (!promptBuilt && !briefText && !mtCtx) return null;
                var scopeIds = [];
                try {
                    scopeIds = window.SX.sxScribeScopeIds();
                } catch (_) { scopeIds = []; }
                var zeroDoorwayIds = scopeIds.slice();
                if (!zeroDoorwayIds.length || zeroDoorwayIds.length > 24) {
                    var ladderIds = [];
                    try {
                        var ladder = window.SX && typeof window.SX.SX_GUIDED_LADDER === "function"
                            ? window.SX.SX_GUIDED_LADDER() : null;
                        if (ladder && ladder.phases && ladder.phases[0]) ladderIds = ladder.phases[0].ids || [];
                    } catch (_) { ladderIds = []; }
                    var pool = (mtCtx && Array.isArray(mtCtx.topicIds) && mtCtx.topicIds.length)
                        ? mtCtx.topicIds : zeroDoorwayIds;
                    var poolSet = new Set(pool);
                    zeroDoorwayIds = ladderIds.filter(id => poolSet.has(id)).slice(0, 12);
                    if (!zeroDoorwayIds.length) zeroDoorwayIds = pool.slice(0, 12);
                    // Pre-1705 built prompt with no scope/map-talk pool:
                    // ladder doorway topics themselves are the agenda.
                    if (!zeroDoorwayIds.length) zeroDoorwayIds = ladderIds.slice(0, 12);
                }
                if (!zeroDoorwayIds.length) return null;
                return { castIds: [], operation: "exploration", mode: "co_explore",
                    topicIds: zeroDoorwayIds,
                    guideText: "UNTIMED CONVERSATIONAL SCOPE — not a scene guide, not consent to activities.\nMode: Co-explore the map — recorded ratings are doorways that influence the route, never the boundary of the talk.",
                    illustration: sxGetScribeIllustration(),
                    promptText: String(scribePromptCache || ""),
                    form: sxScribeForm(), delivery: sxScribeDelivery(),
                    length: scribeLengthValue, lengthUnit: scribeLengthUnit,
                    detail: scribeDetailLevel, brief: briefText,
                    isModeration: sxScribeIsDiscussion(), rev: 1,
                    includeHardExcluded: false, discussionOnly: true };
            }
            const raw = sxScribeMatchData(ids, ids.length < 2);
            const plan = sxEncounterPlan(ids, scribeOperation, {
                match: raw, length: scribeLengthValue, unit: scribeLengthUnit, detail: scribeDetailLevel,
                customizedBrief: Boolean(String(scribeGuideBriefText || "").trim()),
                selectedIds: scribeEncounterHandoff?.topicIds || window.SX.sxScribeScopeIds(),
                exactScope: Array.isArray(scribeEncounterHandoff?.topicIds)
            });
            if (plan.unavailableSelected?.length && Array.isArray(scribeEncounterHandoff?.topicIds)) return null;
            const topics = [...plan.established, ...plan.curious].filter(x => !x.fantasyOnly && ids.every(id => sxTopicPassesVeil(x.id, id)));
            // Sparse scope is doorways, not a boundary: top the
            // agenda up with ladder exploration topics so one
            // rating never collapses the room to one topic.
            const doorwayIds = [];
            if (plan.operation === "exploration" && topics.length < 8 && typeof window.SX.sxMapTalkTopics === "function") {
                const have = new Set(topics.map(x => x.id));
                for (const t of window.SX.sxMapTalkTopics()) {
                    if (topics.length >= 8) break;
                    if (have.has(t.id)) continue;
                    if (!ids.every(id => sxTopicPassesVeil(t.id, id))) continue;
                    topics.push({id: t.id, label: t.label, explorationDoorway: true});
                    doorwayIds.push(t.id);
                }
            }
            if (!topics.length) return null;
            const mode = plan.operation === "exploration" ? "co_explore" : "explore_each_other";
            const lines = topics.map(x => "- " + sxSceneNodeLabel(x.id, ids) + (x.primaryOp ? " (" + x.primaryOp + ")" : "") + (x.explorationDoorway ? " (exploration doorway — no position recorded yet)" : ""));
            return {castIds: ids, operation: plan.operation, mode: mode, topicIds: topics.map(x => x.id),
                guideText: "UNTIMED CONVERSATIONAL SCOPE — not a scene guide, not consent to activities.\nMode: " + (mode === "co_explore" ? "Co-explore the map — recorded ratings are doorways that influence the route, never the boundary of the talk." : "Explore each other through the selected operation.") + "\n" + lines.join("\n"),
                illustration: sxGetScribeIllustration(),
                promptText: String(scribePromptCache || ""),
                form: sxScribeForm(), delivery: sxScribeDelivery(),
                length: scribeLengthValue, lengthUnit: scribeLengthUnit,
                detail: scribeDetailLevel,
                brief: String(scribeGuideBriefText || "").trim(),
                isModeration: sxScribeIsDiscussion(), rev: 1, includeHardExcluded: false, discussionOnly: true};
        };
        // Personal Scribe paste-back (owner order 2026-12-11): the
        // same predicted-ratings loop Setter and the
        // zero-profile talk already run, for a discussion Scribe
        // with profiles selected. The prompt asks for the talk plus
        // the predicted-ratings (and predicted-reasons) block in
        // the shared format; the paste-back box parses it and the
        // predictions wait on the Hot List — nothing is recorded
        // until each one is confirmed there. The predictions are
        // drafted from what the person said, kept out of the talk
        // itself: capture never turns the talk into an interview,
        // and no question is owed to the listener. Returns the
        // prompt section, or "" when the loop cannot run honestly
        // (no topics, no shared instruction, or two cast members
        // sharing a first name — the block attributes by name, so
        // a collision fails closed rather than guessing).
        function sxScribeRatingPasteSection(castIds, topicIds) {
            window.SX.sxScribeRatingPasteContext = null;
            var ids = (topicIds || []).filter(Boolean);
            var cast = (castIds || []).filter(Boolean);
            if (!ids.length || !cast.length) return "";
            if (!window.SX || typeof window.SX.sxPredictedRatingsInstruction !== "function") return "";
            var participants = cast.map(function (id) {
                return { id: id, name: sxCastNameText(id) };
            });
            var seenNames = {}, duplicate = false;
            participants.forEach(function (person) {
                var key = String(person.name || "").toLowerCase();
                if (!key || seenNames[key]) duplicate = true;
                seenNames[key] = true;
            });
            if (duplicate) return "";
            // Widget instruction already rides the discussion
            // composer — opt out here so it appears once.
            var opts = participants.length > 1 ? { participants: participants, widget: false } : { widget: false };
            var parts = [
                sxScribeIsDiscussion()
                    ? "PREDICTED RATINGS FOR THIS TALK — after the finished talk, look back over everything each person said in the conversation and forecast their likely post-indaba positions in the block below: a genuine prediction, not a reproduction of the ratings they came in with. The block is separate from the talk: never interrupt the talk to ask for a rating, never end a section with a question owed to the listener, and never let the capture turn the talk into an interview."
                    : "STORY RECEIPT — when the story is finished (one-shot: after the complete story; installments: only when the person draws the story to a close), look back over what the session surfaced — positions the person endorsed, redirected toward, or reacted to in character or out of it — and forecast their likely positions in the block below: a genuine prediction, not a reproduction of the ratings they came in with, and never a claim that fiction is testimony. The receipt sits after and outside the story: never interrupt the story to ask for a rating, and never let the capture turn the story into an interview. Include the FUTURE_QUESTIONS block with questions for pondering and the next conversation.",
                window.SX.sxPredictedRatingsInstruction(ids, opts)
            ];
            if (typeof window.SX.sxPredictedReasonsInstruction === "function") {
                parts.push(window.SX.sxPredictedReasonsInstruction(ids, opts));
            }
            window.SX.sxScribeRatingPasteContext = {
                topicIds: ids.slice(),
                participants: participants
            };
            return parts.join("\n\n");
        }
