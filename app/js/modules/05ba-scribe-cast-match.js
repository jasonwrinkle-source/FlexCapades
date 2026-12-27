        const Oc = e.byId("scribeDialog");
        const Bc = e.byId("scribeChoiceDialog");
        const jc = e.byId("novelAiDialog");
        let scribeLeadId = null;
        let scribePartnerId = null;
        let scribeCastIds = [];
        function sxKnownRatingText(e, t) {
            return t ? String(Math.round(e)) : "unrated";
        }
        function sxDominanceRoleText(e) {
            const t = e && e.giveKnown ? Number(e.give) : null, n = e && e.receiveKnown ? Number(e.receive) : null;
            if (null === t && null === n) return "";
            const i = null === t ? 0 : t, a = null === n ? 0 : n, r = Math.max(i, a), o = Math.abs(i - a);
            return r < 56 || o < 30 ? "" : i > a ? "dominant" : "submissive";
        }
        function sxBlankRoleText(e) {
            return "";
        }
        function sxBlankStringText(e) {
            return "";
        }
        function sxCrossGiveKey(e, t) {
            return "dominant" === e && "submissive" === t ? "firstGive" : "submissive" === e && "dominant" === t ? "secondGive" : "";
        }
        function sxTopicGiveKey(e, t, n) {
            const i = sxCrossGiveKey(t, n);
            if (!i) return "";
            const r = legacyTopicIdByOpaque[e] || e, a = r.startsWith("topic-bondage-restriction-") || r.startsWith("topic-impact-pain-body-modification-") || r.startsWith("topic-psychological-dynamics-") || r.startsWith("topic-primal-pursuit-") || [ "t0004", "t0005", "t0127", "topic-caregiver-roles-adults", "t0131", "topic-teacher-student-roleplay", "topic-captivity-kidnapping", "topic-consensual-non-consent-fantasy", "t0326", "t0327", "t0328" ].includes(e) ? "give" : [ "t0006", "t0375" ].includes(e) ? "receive" : "";
            return a ? "give" === a ? i : "firstGive" === i ? "secondGive" : "firstGive" : "";
        }
        function sxCrossFlankText(e, t, n, i, a, r) {
            const o = sxWidgetConfig(r), s = o.labels[0], l = o.labels[1] || o.labels[0];
            return "firstGive" === e.key ? `${i}: ${s} ${sxKnownRatingText(t.give, t.giveKnown)} · ${a}: ${l} ${sxKnownRatingText(n.receive, n.receiveKnown)}` : `${a}: ${s} ${sxKnownRatingText(n.give, n.giveKnown)} · ${i}: ${l} ${sxKnownRatingText(t.receive, t.receiveKnown)}`;
        }
        function sxIsCuriousBand(e, t) {
            return t && e >= 0 && e <= 35;
        }
        function sxAliasProfileOneText(e) {
            return String(e || "").replace(/\bProfile 1\b/gi, "Jason");
        }
        function sxStripPromptLeadText(e) {
            return sxAliasProfileOneText(e).replace(/^(?:Explore and try only after a check-in|Curious about — discuss before deciding):\s*/i, "").replace(/\.\s*Confirm the other participant’s interest and make opting out easy\.?$/i, ".").replace(/^(?:Explore and try with an explicit check-in and easy opt-out\.|Curious about — discuss before deciding, with an easy opt-out\.)\s*/i, "").replace(/confirm give\/receive roles before starting/gi, "favorite without a recorded role");
        }
        function sxScribeSectionText(e, t, n, i = sxAliasProfileOneText) {
            return `${e}: ${(t.length ? t.map(e => `- ${"curious" === e.kind ? "[CURIOUS ABOUT] " : ""}${e.label}${e.matchLabel ? ` (${Math.round(e.score)}% ${e.matchLabel})` : ` (${"curious" === e.kind ? "Curious about" : "Want to do"} ${Math.round(e.score)})`}: ${i(e.detail)}`) : [ `- ${n}` ]).join(" ")}`;
        }
        function sxCuriousWantText(e) {
            const t = Math.max(0, Math.min(100, Number(e) || 0));
            return t <= 20 ? "tentatively Curious about" : t <= 35 ? "strongly Curious about" : t <= 55 ? "moderately Want to do" : t <= 79 ? "strongly Want to do" : "very strongly Want to do";
        }
        // Scribe form (owner ruling 2026-12-14, story restoration):
        // two forms on every map — Discussion (indaba) and Story —
        // chosen by the person. The skin's `scribe.genre` only sets
        // the default (Sex/Dance Story, others Discussion) and the
        // explicitness ceiling; it no longer forces the form.
        // Choice state lives on window.SX so the bootstrap dialog
        // can set it before the lazy Scribe pack loads.
        const sxScribeFormChoiceGet = () => window.SX.__sxScribeFormChoice || null;
        const sxScribeFormChoiceSet = v => { window.SX.__sxScribeFormChoice = v; };
        function sxScribeSkinDefaultForm() {
            return window.SX.SX_SCRIBE && "story" === window.SX.SX_SCRIBE.genre ? "story" : "discussion";
        }
        function sxScribeForm() {
            // Default ON (Jason, 2026-12-19): Setter and Scribe are
            // independent switches, both on by default. Skipping a
            // view changes nothing; only the explicit Off segment
            // turns Scribe off. The skin genre preselects the form.
            const c = sxScribeFormChoiceGet();
            if ("off" === c || "discussion" === c || "story" === c) return c;
            // Default path, not door (Jason correction 2026-12-26
            // 23:10): Stager still opens first; with one profile
            // loaded, first Scribe interaction defaults Story.
            if (typeof window.SX.sxLandingProfileCount === "function" && window.SX.sxLandingProfileCount() === 1) return "story";
            return sxScribeSkinDefaultForm();
        }
        function sxEnableScribeOnVisit() {
            // Visiting Scribe no longer flips the switch either way.
            return sxScribeForm();
        }
        function sxScribeIsOff() {
            return "off" === sxScribeForm();
        }
        function sxScribeIsDiscussion() {
            return "discussion" === sxScribeForm();
        }
        function sxScribeIsStoryForm() {
            return "story" === sxScribeForm();
        }
        function sxScribeDelivery() {
            return "installments" === window.SX.__sxScribeDeliveryChoice ? "installments" : "oneshot";
        }
        // The explicitness ceiling is the skin's: only a skin whose
        // slider is literally Explicitness (Sexcapades) may carry
        // erotic story targets; every other map's story stays in
        // that map's own vocabulary (vanilla law).
        function sxScribeExplicitCeiling() {
            return !!(window.SX.SX_SCRIBE && window.SX.SX_SCRIBE.explicitness && "Explicitness" === window.SX.SX_SCRIBE.explicitness.label);
        }
        window.SX.sxScribeForm = sxScribeForm;
        window.SX.sxScribeIsDiscussion = sxScribeIsDiscussion;
        window.SX.sxScribeIsOff = sxScribeIsOff;
        window.SX.sxEnableScribeOnVisit = sxEnableScribeOnVisit;
        window.SX.sxScribeDelivery = sxScribeDelivery;
        window.SX.sxScribeExplicitCeiling = sxScribeExplicitCeiling;
        window.SX.sxSetScribeForm = function(form, delivery) {
            sxScribeFormChoiceSet("off" === form || "discussion" === form || "story" === form ? form : null);
            if ("discussion" === form || "story" === form) window.SX.__sxScribeLastForm = form;
            if ("installments" === delivery || "oneshot" === delivery) window.SX.__sxScribeDeliveryChoice = delivery;
            return sxScribeForm();
        };
        // The active skin's Setter genre: "moderation" on the
        // vanilla stance/belief maps, "play" on Sexcapades. The loader
        // sets window.SX.SX_SETTER from the skin JSON's `sceneSetter`
        // section. A missing section reads as play (Sexcapades copy
        // stays in place) - honest, not stale.
        function sxSetterIsModeration() {
            return !!(window.SX.SX_SETTER && "moderation" === window.SX.SX_SETTER.genre);
        }
        // An archetype or sample voice (2026-12-11 fix): a profile
        // imported from the skin's samples catalog, or a catalog key
        // itself. Detected the way the codebase already detects
        // samples — the loaded-sample flag (set on import when the
        // payload carries sampleProfile/archetype), a direct hit in
        // the samples registry, or the loader's Zy catalog-key ->
        // runtime-id mapping (guarded: Zy is not a pack-scope
        // local, so it only fires where it happens to be visible).
        // User profiles match none of these.
        function sxIsArchetypeOrSampleVoice(e) {
            try {
                if (!e) return false;
                if (typeof sampleProfileFlags !== "undefined" && sampleProfileFlags && sampleProfileFlags[e]) return true;
                var reg = (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || null;
                if (reg) {
                    var direct = reg[e];
                    if (direct && (direct.kind === "archetype" || direct.kind === "sample")) return true;
                    var zy = null;
                    try { zy = (typeof Zy !== "undefined") ? Zy : null; } catch (_) { zy = null; }
                    if (zy) {
                        var keys = Object.keys(zy);
                        for (var i = 0; i < keys.length; i++) {
                            if (zy[keys[i]] === e) {
                                var entry = reg[keys[i]];
                                if (entry && (entry.kind === "archetype" || entry.kind === "sample")) return true;
                                break;
                            }
                        }
                    }
                }
            } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b-scribe.js:144", _); }
            return false;
        }
        function sxCastNameText(e) {
            // Map Talk adapter (Gap 1, 2026-12-07): an archetype voice
            // is named by its full recorded name — first-word
            // truncation would collapse distinct archetypes that
            // share a first word ("The ..."), so the registry name is
            // returned whole. No-op outside a map talk.
            var ref = window.SX && window.SX.sxMapTalkReference;
            if (ref && ref.names && ref.names[e]) return ref.names[e];
            const t = wt[e] || "Participant";
            const name = /^profile\s*1$/i.test(t) ? "Jason" : t;
            // Archetype/sample voices (2026-12-11 fix): the same
            // full-name rule as a map talk, in a personal talk too —
            // an archetype added as a voice was truncated to its
            // first word ("The Forever GM" -> "The"). User profiles
            // keep first-word: their first word is their first name.
            if (sxIsArchetypeOrSampleVoice(e)) return name || "Participant";
            return sxFirstWordText(name) || "Participant";
        }
        // Full-name twin of sxCastNameText for the Steward room only:
        // same lookup and the same "profile 1" -> "Jason" special case,
        // but WITHOUT the first-word truncation, so two participants whose
        // names share a first word (e.g. two "The ..." archetypes) stay
        // distinct and the room's distinct-names guard can pass.
        function sxCastFullNameText(e) {
            // Map Talk adapter (Gap 1, 2026-12-07): same registry
            // name as sxCastNameText, for the Steward room's
            // distinct-names guard.
            var ref = window.SX && window.SX.sxMapTalkReference;
            if (ref && ref.names && ref.names[e]) return ref.names[e];
            const t = wt[e] || "Participant";
            return (/^profile\s*1$/i.test(t) ? "Jason" : t) || "Participant";
        }
        // Read-only cast bridge for the narration module (10d): the display
        // names of the current Scribe cast, used for speaker attribution.
        window.SX.sxScribeCastNames = function() {
            try {
                const ids = (scribeCastIds && scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(e => vt[e]);
                return ids.map(e => sxCastNameText(e)).filter(Boolean);
            } catch (_) {
                return [];
            }
        };
        function sxPronounText(e) {
            const t = String(pz[e] || "").trim();
            if (t) return t;
            const n = sxNormalizeGenders(rt[e]);
            return n.length && n.every(e => [ "man", "trans-man", "intersex-man" ].includes(e)) ? "he/him" : n.length && n.every(e => [ "woman", "trans-woman", "intersex-woman" ].includes(e)) ? "she/her" : "they/them";
        }
        // Anonymous center avatar for a profile with no stored photo: matched to the
        // profile's gender as best as possible, through the same accessor (bb on rt)
        // the pronouns resolver (hp) above already uses. Genderfluid, mixed-side,
        // unknown, or absent gender takes the neutral default.
        // TODO: no feminine anonymous avatar asset exists yet, so the woman-side key
        // set maps to the neutral anonymous avatar too until one is made. The sample
        // profiles' menu portraits are those profiles' own icons, not generic
        // avatars - never substitute them here.
        function sxMissingDetailsText(e) {
            return e.filter(e => sxMissingDetailKeys(e).length).map(e => `${sxMissingDetailKeys(e).join(" and ")} for ${sxCastNameText(e)}`).join("; ");
        }
        function sxPairDirectionText(e, t, n) {
            const i = sxDecodeTopicStance(e, t), a = sxDecodeTopicStance(e, n);
            return `${sxCastNameText(t)} — ${sxRatingProseText(i, e) || "no positive direction recorded"}; ${sxCastNameText(n)} — ${sxRatingProseText(a, e) || "no positive direction recorded"}.`;
        }
        function sxFantasyTriedFlags(e, t) {
            const n = Array.isArray(t) ? t : [ t ];
            return {
                fantasyOnly: n.some(t => sxIsFantasyOnly(e, t)),
                alreadyTried: n.some(t => sxHasAlreadyTried(e, t))
            };
        }
        function sxMarkerCaveatText(e) {
            const v = sxIsVanillaSkin();
            const fo = e.fantasyOnly ? sxMarkLabelFor("fantasyonly", v) : null, at = e.alreadyTried ? sxMarkLabelFor("alreadytried", v) : null;
            return `${fo ? ` ${fo.label}: keep this ${v ? "as an idea and do not treat it as a real-world position" : "fictional and do not treat it as real-world willingness"}.` : ""}${at ? ` ${at.label}: past experience may be referenced without inventing details.` : ""}`;
        }
        function sxMarkerSummaryText(e, t) {
            const n = Array.isArray(t) ? t : [ t ], i = e => n.filter(t => e(t)).map(e => sxCastNameText(e)).join(", ") || "none";
            const fav = sxMarkLabel("favorite"), lim = sxMarkLabel("limit"), ni = sxMarkLabel("notinterested"), fo = sxMarkLabel("fantasyonly"), at = sxMarkLabel("alreadytried");
            return `MARKERS — ${fav.label} (${fav.symbol}): ${i(t => "favorite" === sxAnnotationState(e, t))}; ${lim.label} (${lim.symbol}): ${i(t => sxHasAppliedMarker(e, t, "limit"))}; ${ni.label} (${ni.symbol}): ${i(t => sxHasAppliedMarker(e, t, "notinterested"))}; ${fo.label} (${fo.symbol}): ${i(t => sxIsFantasyOnly(e, t))}; ${at.label} (${at.symbol}): ${i(t => sxHasAlreadyTried(e, t))}.`;
        }
        // Established-rule note (writers, do not unify without a ruling):
        // the single-profile builder sxSingleProfileData() below establishes a topic by
        // Favorite OR by any single direction rating over 35
        // (s.give > 35 or s.receive > 35; score = the max qualifying
        // rating, or 100 for a Favorite). The pair builder
        // gdStrongMatches() establishes by sync-engine MATCH outcome
        // only, with NO score filter. These are two different intended
        // rules. The single-profile 35 is also a different 35 from the Heat teaser
        // threshold T = sxClamp(35 - heat, 0, 85) in the sync engine;
        // the shared numeral is coincidence, not a shared constant.
        // Established rule - INTENDED, do not "unify" (writers
        // refactor F10, documentation only): the single-profile rule
        // here is THRESHOLD-BASED - a topic is established when it is
        // marked Favorite OR when either direction rating is over 35
        // (give > 35 or receive > 35, each direction judged on its
        // own, never averaged); the established score is the max of
        // the over-35 direction ratings, or 100 for a Favorite with
        // none. The pair rule (gdStrongMatches, and the group rule in
        // sxMultiMatchData built on pair outcomes) is OUTCOME-BASED
        // instead: established means a sync-engine MATCH outcome,
        // with no score filter at all. The two rules differ
        // structurally on purpose; unifying them would change output
        // and needs the user's ruling, not a refactor. Note also:
        // the 35 above is a rating threshold and is a DIFFERENT 35
        // from Heat's T = clamp(35 − heat, 0, 85) in sxSides -
        // same number, unrelated meanings.
        function sxSingleProfileData(e) {
            const t = sxCastNameText(e), n = [], i = [];
            let a = 0;
            const isDisc = sxScribeIsDiscussion();
            const veilOn = "function" == typeof sxIsVeilEnabled && sxIsVeilEnabled(e);
            return sxAllTopicIds().forEach(r => {
                if (sxIsLimitOrUninterested(r, e)) return void a++;
                if (veilOn && "function" == typeof sxTopicPassesVeil && !sxTopicPassesVeil(r, e)) return;
                const o = sxNodeRegistry[r];
                if (!o) return;
                // Multi-pole / line topic: the strongest pole
                // affinity (or the line scalar) joins the give/receive
                // ratings in the same 35 threshold - established when
                // |strongest| > 35, curious when 15 < |strongest| <= 35,
                // score = the strongest affinity. Low-signal / near-zero
                // (|affinity| <= 15) are neutral noise and omitted unless
                // marked Favorite or Fantasy-only.
                const s = sxDecodeTopicStance(r, e), l = "favorite" === Qe[e]?.[r], pa = sxPoleAffinities(r, s), c = [ s.giveKnown && s.give > 35 ? s.give : null, s.receiveKnown && s.receive > 35 ? s.receive : null ].concat(pa ? pa.filter(v => v > 35) : []).filter(e => null !== e), d = [ s.giveKnown && s.give > 15 && s.give <= 35 ? s.give : null, s.receiveKnown && s.receive > 15 && s.receive <= 35 ? s.receive : null ].concat(pa ? pa.filter(v => v > 15 && v <= 35) : []).filter(e => null !== e);
                if (l || c.length) {
                    const i = c.length ? Math.max(...c) : 100, a = sxFantasyTriedFlags(r, e), stance = sxRatingProseText(s, r);
                    n.push({
                        id: r,
                        label: o.label,
                        branch: o.branch,
                        score: i,
                        kind: l ? "favorite" : "interest",
                        ...a,
                        detail: isDisc ? (l ? `${t} marked this ${sxMarkLabel("favorite").label}${stance ? " · holds " + stance : ""}.` : `${t} holds ${stance || "no recorded stance"}.`) + sxMarkerCaveatText(a) : `${t}${l ? " marked this " + sxMarkLabel("favorite").label : ""}${l && stance ? " · " : l ? "" : " wants to do · "}${stance || "confirm the roles before starting"}.${sxMarkerCaveatText(a)}`
                    });
                } else if (d.length || sxIsFantasyOnly(r, e)) {
                    const n = sxFantasyTriedFlags(r, e), a = d.length ? Math.max(...d) : 1;
                    i.push({
                        id: r,
                        label: o.label,
                        branch: o.branch,
                        score: a,
                        kind: "curious",
                        ...n,
                        detail: isDisc ? `${t} recorded a mild stance: ${sxRatingProseText(s, r) || "no strong stance"}. A mild stance is not a settled position.${sxMarkerCaveatText(n)}` : `${n.fantasyOnly ? (sxIsVanillaSkin() ? "In principle only:" : "Fictional fantasy only:") : "Curious about — discuss before deciding:"} ${t} recorded ${sxRatingProseText(s, r) || "no real-world willingness"}. ${n.fantasyOnly ? (sxIsVanillaSkin() ? "Do not treat this as a real-world position." : "Do not treat this as a practical activity.") : "Curious about is not Want to do; ask explicitly and make opting out easy."}${sxMarkerCaveatText(n)}`
                    });
                }
            }), n.sort((e, t) => ("favorite" === t.kind) - ("favorite" === e.kind) || t.score - e.score || e.label.localeCompare(t.label)), 
            i.sort((e, t) => t.score - e.score || e.label.localeCompare(t.label)), {
                name: t,
                established: n,
                curious: i,
                limits: a
            };
        }
        function sxPhaseSplit(e, t) {
            const n = e.concat(t).filter(e => "Connection & aftercare" === e.branch), i = e.filter(e => "Connection & aftercare" !== e.branch), a = t.filter(e => "Connection & aftercare" !== e.branch), r = i.slice(0, 1), o = i.slice(1).sort((e, t) => e.score - t.score || e.label.localeCompare(t.label)), s = o.slice(0, Math.ceil(o.length / 2)), l = o.slice(Math.ceil(o.length / 2)), c = Math.ceil(a.length / 2);
            return {
                established: e,
                curious: t,
                warmup: s.concat(a.slice(0, c)),
                escalation: l.concat(a.slice(c)),
                peak: r,
                aftercare: n
            };
        }
        // P1 refactor (Build 2026-10-18_2227): gd (Scribe/compatibility data
        // assembly) split by responsibility - gdPairReport computes the pair
        // report, gdStrongMatches the strong-match list, gdCuriousMatches
        // the curious-match list; gd itself is now a thin orchestrator.
        // One combined-match detail builder for every writer list
        // (refactor F7). The kind parameter selects the per-kind wording;
        // each branch reproduces its original string verbatim - a score,
        // a route via _d(), and the ld()/dd() fragments for the pair
        // kinds; the group kind lists every member's direction line; the
        // pairwise kind is the shared-ground line used by the Scribe
        // prompt's pairwise block.
        // Comparison Why line (2026-12-11, owner order): the
        // subordinate line under a comparison detail line, drawn
        // from each compared profile's confirmed reason weights —
        // one strongest held reason per profile. The stance is the
        // comparison; the reason rides along under it. Returns ""
        // when no profile holds a reason on the topic, when the
        // weights or the reason list are unavailable, or when the
        // topic carries no reasonList — the detail is then
        // byte-identical to today.
        function sxMatchWhyLine(x) {
            try {
                if (!x || !x.id || !Array.isArray(x.ids) || !x.ids.length) return "";
                var getW = (typeof window !== "undefined" && typeof window.__sxGetReasonWeights === "function") ? window.__sxGetReasonWeights : null;
                if (!getW) return "";
                var rlFn = (typeof window !== "undefined" && window.SX && typeof window.SX.sxTopicReasonList === "function") ? window.SX.sxTopicReasonList : null;
                var byId = {};
                if (rlFn) {
                    var rl = null;
                    try { rl = rlFn(x.id); } catch (_) { rl = null; }
                    if (rl) Object.keys(rl).forEach(function (pk) {
                        (rl[pk] || []).forEach(function (r) { if (r && r.id && r.text) byId[r.id] = r.text; });
                    });
                }
                if (!Object.keys(byId).length) return "";
                var bits = [];
                x.ids.forEach(function (pid) {
                    var w = {};
                    try { w = getW(pid, x.id) || {}; } catch (_) { w = {}; }
                    var bestId = null, best = 0;
                    Object.keys(w).forEach(function (rid) {
                        var v = w[rid] && Number(w[rid].weight);
                        if (!isFinite(v)) return;
                        if (v > best && byId[rid]) { best = v; bestId = rid; }
                    });
                    if (!bestId) return;
                    bits.push(sxCastNameText(pid) + " — \"" + byId[bestId] + "\" (+" + Math.round(best) + ")");
                });
                return bits.length ? "Why: " + bits.join("; ") : "";
            } catch (_) { return ""; }
        }
        function sxMatchDetail(kind, x) {
            var base;
            if ("strong" === kind) base = `Combined match ${Math.round(x.score)}%. Matched direction: ${x.route ? sxDirectedPairText(x.route, !0) : "recorded both ways"}. ${sxPairDirectionText(x.id, x.ids[0], x.ids[1])}${sxMarkerCaveatText(x.markers)}`;
            else if ("curious" === kind) base = `Combined match ${Math.round(x.score)}%. Curious about — discuss before deciding, with an easy opt-out. ${sxPairDirectionText(x.id, x.ids[0], x.ids[1])} Preferred possible route: ${x.route ? sxDirectedPairText(x.route, !0) : "recorded both ways"}.${sxMarkerCaveatText(x.markers)}`;
            // Multi-pole pair detail (2026-11-16): the agreement is the
            // ruled per-pole comparison and the score is the Depth Factor
            // intensity (geometric mean of each member's strongest
            // stance). ld() names each member's pole stances through
            // the pole-aware ad(). The agreement is reported, never a
            // gate - what counts as a "match" for the matches/curious
            // lists is still an open ruling (see the multi-pole
            // follow-up); Scribe lists the shared stance either way.
            else if ("pole-strong" === kind) base = `Shared stance — agreement ${Math.round((x.agreement || 0) * 100)}%, Depth Factor intensity ${Math.round(x.score)}%. ${sxPairDirectionText(x.id, x.ids[0], x.ids[1])}${sxMarkerCaveatText(x.markers)}`;
            else if ("pole-curious" === kind) base = `Mild shared stance — agreement ${Math.round((x.agreement || 0) * 100)}%, Depth Factor intensity ${Math.round(x.score)}%. ${sxPairDirectionText(x.id, x.ids[0], x.ids[1])} A mild stance is not a settled position.${sxMarkerCaveatText(x.markers)}`;
            else if ("group" === kind) base = `Combined group match ${Math.round(x.score)}%. Matched directions: ${x.routes.map(e => sxDirectedPairText(e, !0)).join("; ")}. ` + x.ids.map(id => `${sxCastNameText(id)} — ${sxRatingProseText(sxDecodeTopicStance(x.id, id), x.id) || "no positive direction recorded"}`).join("; ") + ".";
            else base = `${x.label} (${Math.round(x.score)}%${x.route ? `; ${sxDirectedPairText(x.route, !0)}` : ""}) — ${sxMarkerSummaryText(x.id, x.ids)}`;
            var why = sxMatchWhyLine(x);
            return why ? base + "\n" + why : base;
        }
        function gdPairReport(e, t, sxSettings) {
                // Scribe's pair percentage comes from the sync engine v1.1:
                // the Play headline for scene guides, the Conversation Kink
                // Factor for stories. No second formula survives here.
                const pair = sxPairByIds(e, t, sxSettings), story = "porn" === scribeMode, u = [], p = [];
                if (pair) pair.topics.forEach(rec => {
                    if ("invisible" === rec.outcome || "limit-blocked" === rec.outcome) return;
                    const x = sxNodeRegistry[rec.id];
                    if (!x) return;
                    const route = rec.bestFit ? sxRouteRecord(rec.bestFit, rec.id) : null,
                        detail = route ? sxCrossFlankText(route, { give: rec.ratings.a.give, giveKnown: rec.ratings.a.giveKnown, receive: rec.ratings.a.receive, receiveKnown: rec.ratings.a.receiveKnown }, { give: rec.ratings.b.give, giveKnown: rec.ratings.b.giveKnown, receive: rec.ratings.b.receive, receiveKnown: rec.ratings.b.receiveKnown }, sxCastNameText(e), sxCastNameText(t), rec.id) : "";
                    2 === rec.flags.favoriteBy.length && ("match" === rec.outcome || "curious-fit" === rec.outcome) ? u.push({
                        id: rec.id,
                        label: x.label,
                        branch: x.branch,
                        score: rec.strength || 0,
                        detail: detail
                    }) : "curious-fit" === rec.outcome && p.push({
                        label: x.label,
                        score: rec.strength || 0,
                        detail: detail
                    });
                }), u.sort((e, t) => t.score - e.score || e.label.localeCompare(t.label)), p.sort((e, t) => t.score - e.score || e.label.localeCompare(t.label));
                return {
                    percent: pair ? (story ? pair.conversation.kinkFactor : pair.play.headline) || 0 : 0,
                    things: pair ? story ? pair.conversation.considered : pair.play.considered : 0,
                    clicks: pair ? pair.play.matches : 0,
                    limits: pair ? pair.coverage.limitBlocked : 0,
                    favorites: u,
                    conversation: p
                };
            }
        function gdStrongMatches(e, t, sxSettings) {
                // Established topics = sync engine v1.1 MATCH outcomes for
                // the pair (Conversation basis, so fantasy-marked topics
                // stay available to story mode; guides filter them later).
                // This is the OUTCOME-BASED pair established rule of
                // refactor F10: MATCH outcome only, no score filter -
                // deliberately unlike the threshold-based single-profile
                // rule documented at sxSingleProfileData.
                const i = [], pair = sxPairByIds(e, t, sxSettings);
                if (!pair) return i;
                pair.topics.forEach(rec => {
                    if ("match" !== rec.outcome || rec.poleRole) return;
                    const s = sxNodeRegistry[rec.id];
                    if (!s) return;
                    const d = [ e, t ].filter(x => "favorite" === sxAnnotationState(rec.id, x)).map(x => sxCastNameText(x)), u = d.length > 0, p = sxFantasyTriedFlags(rec.id, [ e, t ]), l = rec.bestFit ? sxRouteRecord(rec.bestFit, rec.id) : null, c = rec.strength || 0;
                    i.push({
                        id: rec.id,
                        label: s.label,
                        branch: s.branch,
                        score: c,
                        kind: u ? "favorite" : "interest",
                        favorite: u,
                        ...p,
                        matchLabel: u ? `favorite for ${d.join(" + ")}` : "compatible intensity",
                        route: l,
                        detail: sxMatchDetail("strong", { id: rec.id, score: c, route: l, ids: [ e, t ], markers: p })
                    });
                });
                // Multi-pole topics (2026-11-16): the pair engine always
                // gives them outcome "not-topics" (no give/receive
                // flanks to route), so they never enter the MATCH branch
                // above. Established here means BOTH profiles hold a
                // strong stance (|strongest pole affinity| > 35, the
                // same 35 as the single-profile rule); the score is the
                // Depth Factor intensity (rec.poleIntensity × 100, the
                // ruled combined intensity). The agreement is reported
                // in the detail and does NOT gate inclusion - this does
                // not define a "match" threshold.
                pair.topics.forEach(rec => {
                    // Role topics stay in this detail list. A shared
                    // aversion, an opposed pair, or a don't-care is not
                    // enthusiasm, so those stay out. Strength is the
                    // stored relevance, not a pole magnitude. A line
                    // topic keeps the older strongest-stance test.
                    if (rec.poleRole) {
                        if (rec.sharedAversion || rec.relevanceOpposed || !(rec.poleIntensity > 0)) return;
                        if (!(rec.intensityA > 35) || !(rec.intensityB > 35)) return;
                    } else {
                        if (null == rec.agreement || "not-topics" !== rec.outcome) return;
                        const aStrong = sxStrongestPole(rec.id, e), bStrong = sxStrongestPole(rec.id, t);
                        if (null == aStrong || null == bStrong) return;
                        if (Math.abs(aStrong) <= 35 || Math.abs(bStrong) <= 35) return;
                    }
                    const s = sxNodeRegistry[rec.id];
                    if (!s) return;
                    const c = (rec.poleIntensity || 0) * 100, p = sxFantasyTriedFlags(rec.id, [ e, t ]), fav = [ e, t ].filter(x => "favorite" === sxAnnotationState(rec.id, x)).map(x => sxCastNameText(x)), u = fav.length > 0;
                    i.push({
                        id: rec.id,
                        label: s.label,
                        branch: s.branch,
                        score: c,
                        kind: u ? "favorite" : "interest",
                        favorite: u,
                        ...p,
                        matchLabel: `shared stance, ${Math.round((rec.agreement || 0) * 100)}% agreement`,
                        agreement: rec.agreement,
                        poleIntensity: rec.poleIntensity,
                        detail: sxMatchDetail("pole-strong", { id: rec.id, score: c, agreement: rec.agreement, ids: [ e, t ], markers: p })
                    });
                });
                return i.sort((e, t) => ("favorite" === t.kind) - ("favorite" === e.kind) || t.score - e.score || e.label.localeCompare(t.label)), i;
            }
        function gdCuriousMatches(e, t, n, sxSettings) {
                // Curious topics = sync engine v1.1 CURIOUS FIT outcomes.
                const o = [], pair = sxPairByIds(e, t, sxSettings);
                if (!pair) return o;
                pair.topics.forEach(rec => {
                    if (n.has(rec.id) || rec.poleRole || "curious-fit" !== rec.outcome) return;
                    const d = sxNodeRegistry[rec.id];
                    if (!d) return;
                    const y = [ e, t ].some(x => "favorite" === sxAnnotationState(rec.id, x)), b = sxFantasyTriedFlags(rec.id, [ e, t ]), l = rec.bestFit ? sxRouteRecord(rec.bestFit, rec.id) : null, g = rec.strength || 0;
                    // Token efficiency: omit near-zero/low-signal curious matches unless favorite or fantasy-only
                    if (g <= 15 && !y && !b.fantasyOnly) return;
                    o.push({
                        id: rec.id,
                        label: d.label,
                        branch: d.branch,
                        score: g,
                        kind: "curious",
                        favorite: y,
                        ...b,
                        detail: sxMatchDetail("curious", { id: rec.id, score: g, route: l, ids: [ e, t ], markers: b })
                    });
                });
                // Multi-pole topics (2026-11-16): both rated but NOT
                // both strong (|strongest| > 35 for both) land here as
                // a mild shared stance, mirroring the single-profile
                // 16-35 curious band. The strong list above already
                // holds the both-strong ones (excluded via n), and the
                // both-strong guard below is belt-and-braces. Score is
                // the same Depth Factor intensity as the strong list.
                pair.topics.forEach(rec => {
                    if (n.has(rec.id)) return;
                    const y = [ e, t ].some(x => "favorite" === sxAnnotationState(rec.id, x)), b = sxFantasyTriedFlags(rec.id, [ e, t ]);
                    if (rec.poleRole) {
                        if (rec.sharedAversion || rec.relevanceOpposed || !(rec.poleIntensity > 0)) return;
                        if (rec.intensityA > 35 && rec.intensityB > 35) return;
                        // Token efficiency: if both are near-zero (<= 15), omit unless favorite or fantasy-only
                        if (rec.intensityA <= 15 && rec.intensityB <= 15 && !y && !b.fantasyOnly) return;
                    } else {
                        if (null == rec.agreement || "not-topics" !== rec.outcome) return;
                        const aStrong = sxStrongestPole(rec.id, e), bStrong = sxStrongestPole(rec.id, t);
                        if (null == aStrong || null == bStrong) return;
                        if (Math.abs(aStrong) > 35 && Math.abs(bStrong) > 35) return;
                        // Token efficiency: if both are near-zero (<= 15), omit unless favorite or fantasy-only
                        if (Math.abs(aStrong) <= 15 && Math.abs(bStrong) <= 15 && !y && !b.fantasyOnly) return;
                    }
                    const d = sxNodeRegistry[rec.id];
                    if (!d) return;
                    const g = (rec.poleIntensity || 0) * 100;
                    o.push({
                        id: rec.id,
                        label: d.label,
                        branch: d.branch,
                        score: g,
                        kind: "curious",
                        favorite: y,
                        ...b,
                        matchLabel: `mild shared stance, ${Math.round((rec.agreement || 0) * 100)}% agreement`,
                        agreement: rec.agreement,
                        poleIntensity: rec.poleIntensity,
                        detail: sxMatchDetail("pole-curious", { id: rec.id, score: g, agreement: rec.agreement, ids: [ e, t ], markers: b })
                    });
                });
                return o.sort((e, t) => Number(t.favorite) - Number(e.favorite) || t.score - e.score || e.label.localeCompare(t.label)), o;
            }
