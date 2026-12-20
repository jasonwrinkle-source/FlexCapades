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
            return "off" === c || "discussion" === c || "story" === c ? c : sxScribeSkinDefaultForm();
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
        // Sentinel can carry its details into the single facilitator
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
            const composedPrompt = isStory ? (sxScribeIsDiscussion() ? sxComposeScribeDiscussion(promptCtx) : sxScribeExplicitCeiling() ? sxComposeScribeStory(promptCtx) : sxComposeScribeStoryVanilla(promptCtx)) : sxComposeScribeGuide(promptCtx);
            let finalPrompt = sxFinishScribePrompt(composedPrompt, promptCtx);
            // Paste-back loop (owner order 2026-12-11): discussion
            // Scribe only — a story or scene guide records no
            // ratings. A new prompt voids suggestions pasted for
            // the old one, same freshness rule as the zero-profile
            // builder.
            // Story receipt (2026-12-14): a story session returns
            // discoveries through the same paste-back grammar as a
            // discussion — ratings/reasons surfaced, future
            // questions — after the story, never inside it.
            const ratingSection = isStory
                ? sxScribeRatingPasteSection(castIds, promptMatchData.established.concat(promptMatchData.curious).map(x => x.id))
                : (window.SX.sxScribeRatingPasteContext = null, "");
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

