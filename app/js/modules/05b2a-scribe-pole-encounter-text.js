        // Stance-strength word for a pole affinity v in [-100, 100],
        // on the same 80-100 / 56-79 / 36-55 / 0-35 emphasis bands
        // Scribe uses for give/receive. A negative affinity is a stance
        // AGAINST the pole; 0 is a recorded don't-care.
        function sxPoleBand(v) {
            const a = Math.abs(Number(v) || 0);
            if (0 === a) return "don't care";
            const s = a > 79 ? "very strong" : a > 55 ? "strong" : a > 35 ? "moderate" : a > 20 ? "mild" : "slight";
            return (Number(v) || 0) < 0 ? s + ", against" : s;
        }
        // The absolute pole affinities (or the line scalar's absolute
        // value) for a multi-pole / line topic, from a ca() rating.
        // Null for a give/receive or single-slider topic, or when the
        // profile holds no pole/line rating on the topic.
        function sxPoleAffinities(topicId, rating) {
            const w = (rating && rating.shape) || (typeof sxWidgetConfig === "function" ? sxWidgetConfig(topicId) : null);
            if (!w || !Array.isArray(w.keys) || w.single) return null;
            if (1 === w.keys.length && "line" === w.keys[0]) return rating.lineKnown ? [ Math.abs(Number(rating.line) || 0) ] : null;
            const poleKeys = w.keys.filter(k => "give" !== k && "receive" !== k);
            if (!poleKeys.length) return null;
            const vals = poleKeys.filter(k => rating[k + "Known"]).map(k => Math.abs(Number(rating[k]) || 0));
            return vals.length ? vals : null;
        }
        // The strongest stance a profile holds on a multi-pole / line
        // topic: the signed pole affinity with the largest absolute
        // value, or the line scalar. Null when the profile holds no
        // pole/line rating there. Built from ca() + the widget config,
        // so it works wherever a pair record's reduced ratings cannot
        // carry the pole vector.
        function sxStrongestPole(topicId, profileId) {
            const s = sxDecodeTopicStance(topicId, profileId), w = s.shape || (typeof sxWidgetConfig === "function" ? sxWidgetConfig(topicId) : null);
            if (!w || !Array.isArray(w.keys) || w.single) return null;
            if (1 === w.keys.length && "line" === w.keys[0]) return s.lineKnown ? Number(s.line) || 0 : null;
            const poleKeys = w.keys.filter(k => "give" !== k && "receive" !== k);
            if (!poleKeys.length) return null;
            let best = null;
            poleKeys.forEach(k => {
                if (!s[k + "Known"]) return;
                const v = Number(s[k]) || 0;
                if (null == best || Math.abs(v) > Math.abs(best)) best = v;
            });
            return best;
        }
        function sxRatingProseText(e, t = "") {
            const n = sxWidgetConfig(t), i = [];
            // Pole/line topic: the rating is a per-pole affinity vector
            // (or a line scalar), not give/receive. Name each recorded
            // pole with its value and strength; a 0 is a rating (don't
            // care). Flanked give/receive topics carry keys give/receive
            // and fall through to the give/receive branch below.
            if (n && Array.isArray(n.keys) && !n.single) {
                const keys = n.keys;
                if (1 === keys.length && "line" === keys[0] && e.lineKnown) {
                    const v = Number(e.line) || 0;
                    if (n.labels && n.labels.length >= 3) {
                        // 3-pole trilinear line: -100 left, 0 center, +100 right
                        if (v > 20) i.push(`affirms "${n.labels[2]}" (${Math.round(v)}% conviction)`);
                        else if (v < -20) i.push(`affirms "${n.labels[0]}" (${Math.round(Math.abs(v))}% conviction)`);
                        else i.push(`affirms center/moderate position "${n.labels[1]}" (neutral/balanced)`);
                    } else {
                        i.push(`${(n.labels && n.labels[0]) || "Line"} ${Math.round(v)} (${sxPoleBand(v)})`);
                    }
                    return i.join(" · ");
                }
                const poleKeys = keys.filter(k => "give" !== k && "receive" !== k);
                if (poleKeys.length && poleKeys.some(k => e[k + "Known"])) {
                    const affirmed = [], rejected = [];
                    poleKeys.forEach(k => {
                        if (!e[k + "Known"]) return;
                        const v = Number(e[k]) || 0;
                        const label = (n.labels && n.labels[keys.indexOf(k)]) || k;
                        if (v > 20) {
                            affirmed.push(`affirms "${label}" (${Math.round(v)}% conviction)`);
                        } else if (v < -35) {
                            rejected.push(`rejects "${label}"`);
                        }
                    });
                    if (affirmed.length) {
                        let res = affirmed.join(" and ");
                        if (rejected.length) res += ` [explicitly rejects: ${rejected.join(", ")}]`;
                        return res;
                    } else if (rejected.length) {
                        return `rejects: ${rejected.join(", ")}`;
                    } else {
                        // All neutral or low
                        poleKeys.forEach(k => {
                            if (!e[k + "Known"]) return;
                            const v = Number(e[k]) || 0;
                            const label = (n.labels && n.labels[keys.indexOf(k)]) || k;
                            i.push(`${label} ${Math.round(v)} (${sxPoleBand(v)})`);
                        });
                        return i.join(" · ");
                    }
                }
            }
            return e.giveKnown && e.give >= 0 && i.push(`${n.labels[0]} ${Math.round(e.give)} (${sxCuriousWantText(e.give)})`),
            !n.single && e.receiveKnown && e.receive >= 0 && i.push(`${n.labels[1]} ${Math.round(e.receive)} (${sxCuriousWantText(e.receive)})`),
            i.join(" · ");
        }
        function sxCreativeRequestText(e) {
            const t = String(scribeRequestText || "").trim();
            const kind = sxScribeIsDiscussion() ? "DISCUSSION" : e ? "STORY" : "STORY-GUIDE";
            return t ? [ `USER’S ${kind} REQUEST — CREATIVE DIRECTION`, t, "Honor this request — including any requested talk type, framing, or interactive live voice-chat format (for example, conducting a live one-question-at-a-time Socratic voice conversation instead of writing a pre-written transcript) — wherever it fits the selected hypermap data. If any part conflicts with a hard exclusion, recorded role, shared-ground boundary, consent rule, or other binding requirement below, omit the conflicting part and preserve the binding profile data." ].join("\n") : "";
        }
        // Setter guide brief (optional): the Setter's Play
        // Guide / Negotiation Guide (or a moderation skin's
        // scene guide / agreement), handed to Scribe by the
        // "Send to Scribe" action or pasted into the brief field.
        // It enters the prompt as a creative brief - source material
        // to realise, never a script - under the same binding-layer
        // conflict rule as the creative request above. Empty brief
        // returns "", and the finisher adds nothing: Scribe's
        // independent prompt is byte-identical without it.
        function sxGuideBriefText() {
            const t = String(scribeGuideBriefText || "").trim();
            if (!t) return "";
            const origin = String(scribeGuideBriefOrigin || "").trim() || "Scene Guide";
            return [ `SCENE SETTER ${origin.toUpperCase()} — CREATIVE BRIEF`, t, "Elaborate this guide into the finished work: treat it as the brief for what happens, in what order, and to what end. Preserve any talk type, framing, or interactive voice-conversation format carried from Setter or requested in the creative direction. Realise it in your own words - do not reproduce it verbatim, and do not treat it as a script the participants must follow. If any part conflicts with a hard exclusion, recorded role, shared-ground boundary, consent rule, or other binding requirement in the profile data, omit the conflicting part and preserve the binding profile data." ].join("\n");
        }
        function unitWord(e, t) {
            const n = {
                words: [ "word", "words" ],
                paragraphs: [ "paragraph", "paragraphs" ],
                pages: [ "page", "pages" ],
                minutes: [ "minute", "minutes" ],
                chapters: [ "chapter", "chapters" ]
            }[t] || [ "paragraph", "paragraphs" ];
            return "1" === String(e) ? n[0] : n[1];
        }
        // Effective target text: the user's target. A blank length
        // means the 5-paragraph default (value 5, unit paragraphs).
        function sxScribeTargetText() {
            return `${scribeLengthValue} ${unitWord(scribeLengthValue, scribeLengthUnit)}`;
        }
        // Dynamic topic budgeting (refactor 2026-11-21): calculates
        // target-appropriate limits on established and curious topics
        // injected into Scribe prompts. Prevents flooding small prompts
        // (1-2 paragraphs) with dozens of topics, cutting prompt token
        // sizes dramatically. When depth/rigor is set to 5 ("Dissertation
        // defense"), the cap is removed and all stances are included.
        function sxGetScribeTopicBudget() {
            if (5 === scribeRigor) return { established: Infinity, curious: Infinity };
            const num = Number(String(scribeLengthValue).match(/\d+/)?.[0]) || 5;
            const unit = String(scribeLengthUnit || "paragraphs").toLowerCase();
            let paraEq = num;
            if (unit.startsWith("page")) paraEq = num * 3;
            else if (unit.startsWith("word")) paraEq = Math.max(1, Math.round(num / 150));
            else if (unit.startsWith("chapter")) paraEq = num * 5;
            else if (unit.startsWith("minute")) paraEq = num;

            if (paraEq <= 2) {
                return { established: 8, curious: 4 };
            } else if (paraEq <= 5) {
                return "concise" === scribeDetailLevel ? { established: 12, curious: 6 } : { established: 18, curious: 8 };
            } else if (paraEq <= 10) {
                return { established: 30, curious: 12 };
            } else {
                return { established: 50, curious: 20 };
            }
        }
        // Encounter selection is deterministic; the model never re-scores it.
        function sxEncounterMatchData(ids, op, settings) {
            // Exploration is a mode, not a relation: with fewer
            // than two positions it reads the one profile (or none);
            // with more, it borrows the full-arc material pool for
            // breadth without framing the talk relationally.
            return (op === "single" || ids.length < 2 ? sxCastMatchData(ids[0], null, settings)
                : op === "exploration" ? sxFullArcMatchData(ids)
                : op === "minus" ? sxMinusMatchData(ids)
                : op === "straight" ? sxStraightMatchData(ids)
                : op === "full_arc" ? sxFullArcMatchData(ids)
                : ids.length > 2 ? sxMultiMatchData(ids, settings) : sxCastMatchData(ids[0], ids[1], settings));
        }
        function sxEncounterPlan(ids, operation, options = {}) {
            const op = ids.length < 2 ? "exploration" : operation || "cross";
            const settings = options.settings;
            const raw = options.match || sxEncounterMatchData(ids, op, settings);
            const est = (raw.established || []).filter(x => !x.fantasyOnly);
            const cur = (raw.curious || []).filter(x => !x.fantasyOnly);
            const unit = String(options.unit || "paragraphs");
            const amount = Number(String(options.length || "5").match(/\d+(?:\.\d+)?/)?.[0]) || 5;
            const words = amount * ({words:1, paragraphs:150, pages:450, minutes:140, chapters:900}[unit] || 150);
            const capacity = Math.max(1, Math.floor(words / (options.detail === "detailed" ? 240 : 180)));
            // Conversation-history demotion (2026-12-13 rulings):
            // plan-layer score adjustment only — the pair engine
            // never sees history. Hard demotion on repeats with
            // the same person/audience, soft pace only when own
            // fatigue meets a new person (skeleton never
            // suppressed, prior depth never imported), never
            // exclusion, explicit selection below always wins.
            const historyNow = options.historyNow || Date.now();
            const demote = x => ("function" == typeof sxHistoryDemotion ? sxHistoryDemotion(ids, x.id, historyNow) : 1);
            const ranked = est.concat(cur).map(x => ({ x, adjusted: (Number(x.score) || 0) * demote(x) }))
                .sort((a,b) => b.adjusted-a.adjusted).map(r => r.x);
            const chosen = new Set(options.selectedIds || []);
            const selected = new Set(ranked.filter(x => chosen.has(x.id)).map(x => x.id));
            // An opaque customized brief cannot safely be parsed into IDs;
            // retain every eligible topic so its instructions aren't budgeted away.
            if (options.customizedBrief && !options.selectedIds?.length && !options.exactScope) ranked.forEach(x => selected.add(x.id));
            if (op === "full_arc" && !options.customizedBrief && !options.exactScope) {
                for (const kind of ["cross","straight","minus"]) {
                    const first = ranked.find(x => x.primaryOp === kind);
                    if (first && selected.size < capacity) selected.add(first.id);
                }
            }
            if (!options.exactScope) for (const item of ranked) if (selected.size < capacity) selected.add(item.id);
            const filter = xs => (xs || []).filter(x => selected.has(x.id) && !x.fantasyOnly);
            const movements = raw.movements && Object.fromEntries(Object.entries(raw.movements).map(([k,v]) => [k,filter(v)]));
            return {...raw, operation:op, established:filter(est), curious:filter(cur),
                warmup:filter(raw.warmup), escalation:filter(raw.escalation), peak:filter(raw.peak),
                aftercare:filter(raw.aftercare), movements,
                totalEstablished:est.length, totalCurious:cur.length,
                budgeted:selected.size < new Set(ranked.map(x=>x.id)).size,
                recommendLonger:selected.size > capacity, unavailableSelected:[...chosen].filter(id=>!selected.has(id))};
        }
        function sxEncounterTopicText(item, ids) {
            const voices = ids.map(id => {
                let stance;
                try { stance = sxDecodeTopicStance(item.id, id); } catch (_) { return ""; }
                const shape = stance.shape || {};
                const keys = Array.isArray(shape.poleKeys) && shape.poleKeys.length ? shape.poleKeys : shape.keys || [];
                const fields = obj => {
                    if (!obj || typeof obj !== "object") return [];
                    const out = keys.filter(k => typeof obj[k] === "number" && Number.isFinite(obj[k])).map(k => [k, obj[k]]);
                    if (!out.length && typeof obj.line === "number" && Number.isFinite(obj.line)) out.push(["line", obj.line]);
                    return out;
                };
                const rec = fields(stance.receptivity);
                const adv = fields(stance.advocacy);
                return `${sxCastNameText(id)}: advocacy ${adv.length ? JSON.stringify(adv) : "see recorded stance detail"}; receptivity ${rec.length ? JSON.stringify(rec) : "unrecorded"}`;
            }).filter(Boolean);
            const complete = !item.route && !(item.routes && item.routes.length) && voices.length === ids.length && voices.every(v => !v.includes("see recorded stance detail"));
            const fallback = sxAliasProfileOneText(item.detail || "").replace(/Curious about — discuss before deciding, with an easy opt-out\./gi, "Tentative relationship.").replace(/Want to do/gi,"support");
            return [`TOPIC: ${item.label} [${item.id}]`, complete ? "RECORDED VOICES (signed ratings; internal evidence)" : `RECORDED VOICES / ENGINE RELATION: ${fallback}`,
                ...voices, sxTopicResearchText(item.id, ids) || "RESEARCH CONTEXT: unavailable.",
                sxPersonalNoteText(item.id, ids) || "PERSONAL REASONS: none authorized for this prompt."].join("\n");
        }
        // Compact voice positions by reference (2026-12-12, owner
        // ruling: the map is not repeated per voice — reference the
        // appendix instead). The old per-topic blocks repeated topic
        // names, pole labels, research reason text and every voice's
        // name on every topic: the zero-profile Sex prompt reached
        // 5.2M chars with 38 voices. Now the map is stated once, in
        // the FULL MAP appendix, and each voice is named once with
        // one compact line per rated core topic referencing the
        // appendix topic id. Reason selections ride by reason id,
        // personal notes stay quoted verbatim (personal, never
        // compacted away), markers ride as tags. Returns "" when
        // the appendix is unavailable (mixed files), so callers fall
        // back to the old per-topic rendering rather than emitting
        // references that dangle.

        function sxCompactAssignments(topicId, pid) {
            let stance;
            try { stance = sxDecodeTopicStance(topicId, pid); } catch (_) { return []; }
            if (!stance) return [];
            const shape = stance.shape || {};
            const keys = Array.isArray(shape.keys) ? shape.keys : [];
            const poleKeys = (Array.isArray(shape.poleKeys) && shape.poleKeys.length ? shape.poleKeys : keys)
                .filter(k => "give" !== k && "receive" !== k && "line" !== k);
            const adv = stance.advocacy, rec = stance.receptivity;
            const num = (obj, k) => obj && typeof obj[k] === "number" && Number.isFinite(obj[k]);
            const out = [];
            // A trilinear-line topic has one scalar position per
            // flank. Its named poles are spectrum labels/reasons,
            // never assignment keys — even when a legacy record also
            // carries named affinities, the compact line teaches and
            // uses only line@advocacy / line@receptivity, exactly as
            // the predicted-ratings parser accepts.
            if (shape.widget === "trilinear-line") {
                if (num(adv, "line")) out.push(`line@advocacy=${Math.round(adv.line)}`);
                else if (stance.lineKnown && typeof stance.line === "number") out.push(`line@advocacy=${Math.round(stance.line)}`);
                if (num(rec, "line")) out.push(`line@receptivity=${Math.round(rec.line)}`);
                if (out.length) return out;
                const ratedLine = stance.advocacyKnown || stance.receptivityKnown || stance.lineKnown;
                return ratedLine ? null : [];
            }
            poleKeys.forEach(k => {
                if (num(adv, k)) out.push(`${k}@advocacy=${Math.round(adv[k])}`);
                else if (stance[k + "Known"] && typeof stance[k] === "number") out.push(`${k}@advocacy=${Math.round(stance[k])}`);
                if (num(rec, k)) out.push(`${k}@receptivity=${Math.round(rec[k])}`);
            });
            // Intensity is not carried: it is derived (the signed
            // largest-magnitude pole value on that flank), and the
            // instruction line says so.
            if (!out.length) {
                if (num(adv, "line")) out.push(`line@advocacy=${Math.round(adv.line)}`);
                else if (stance.lineKnown && typeof stance.line === "number") out.push(`line@advocacy=${Math.round(stance.line)}`);
                if (num(rec, "line")) out.push(`line@receptivity=${Math.round(rec.line)}`);
            }
            if (!poleKeys.length) {
                if (stance.giveKnown && typeof stance.give === "number") out.push(`give=${Math.round(stance.give)}`);
                else if (num(adv, "give")) out.push(`give=${Math.round(adv.give)}`);
                if (stance.receiveKnown && typeof stance.receive === "number") out.push(`receive=${Math.round(stance.receive)}`);
                else if (num(rec, "receive")) out.push(`receive=${Math.round(rec.receive)}`);
            }
            if (out.length) return out;
            // Rated but nothing compact could be rendered: signal
            // null so the caller preserves the engine detail once.
            // Merely unrated is [] — no line, no detail.
            const rated = stance.advocacyKnown || stance.receptivityKnown || stance.giveKnown
                || stance.receiveKnown || stance.lineKnown || stance.polesKnown
                || keys.some(k => stance[k + "Known"]);
            return rated ? null : [];
        }
        function sxCompactVoicePositionsText(ids, groups) {
            const appendix = (typeof window !== "undefined" && window.SX && typeof window.SX.sxFullMapAppendixText === "function")
                ? window.SX.sxFullMapAppendixText() : "";
            if (!appendix || !ids || !ids.length) return "";
            const clean = x => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
            const seen = new Set(), scope = [];
            const assignmentCache = new Map();
            const assignmentsFor = (topicId, pid) => {
                const key = pid + "\0" + topicId;
                if (!assignmentCache.has(key)) assignmentCache.set(key, sxCompactAssignments(topicId, pid));
                return assignmentCache.get(key);
            };
            const groupLines = [];
            (groups || []).forEach(g => {
                const items = (g.items || []).filter(Boolean);
                if (!items.length) return;
                if (g.label) groupLines.push(g.label);
                items.forEach(item => {
                    if (!seen.has(item.id)) { seen.add(item.id); scope.push(item); }
                    const bits = [`[${item.id}]`];
                    if (typeof item.score === "number" && Number.isFinite(item.score)) bits.push(`score=${Math.round(item.score)}`);
                    if (typeof item.agreement === "number" && Number.isFinite(item.agreement)) bits.push(`agreement=${Math.round(item.agreement * 100)}%`);
                    if (item.kind) bits.push(`kind=${item.kind}`);
                    if (item.fantasyOnly) bits.push("fantasy-only");
                    // Directed routes are derivable from the voice
                    // lines below (endpoints + values) and the
                    // appendix labels; enumerating every pair here
                    // was megabytes with dozens of voices. The count
                    // rides; a single pair route keeps its text.
                    try {
                        if (item.route && typeof sxDirectedPairText === "function") bits.push(`route: ${sxDirectedPairText(item.route, true)}`);
                        else if (item.routes && item.routes.length) bits.push(`routes=${item.routes.length}`);
                    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b2-scribe-prompts.js:338", _); }
                    if (item.matchLabel) bits.push(clean(item.matchLabel));
                    const researchLine = sxTopicResearchText(item.id, ids, true).trim();
                    if (researchLine) bits.push(researchLine);
                    // No silent loss: if some voice's stance cannot
                    // be rendered compactly, the engine detail that
                    // carried it rides once on the core line.
                    const incomplete = ids.some(pid => null === assignmentsFor(item.id, pid));
                    if (incomplete && item.detail) {
                        bits.push("engine detail: " + clean(sxAliasProfileOneText(item.detail || ""))
                            .replace(/Curious about — discuss before deciding, with an easy opt-out\./gi, "Tentative relationship.")
                            .replace(/Want to do/gi, "support"));
                    }
                    groupLines.push(bits.join(" "));
                });
            });
            if (!scope.length) return "";
            const samples = (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
            const getW = (typeof window !== "undefined" && typeof window.__sxGetReasonWeights === "function")
                ? window.__sxGetReasonWeights : null;
            const voiceLines = [window.SX.sxCompactVoiceInstructionText(), "", "ENCOUNTER CORE — topic order and engine relation (names, questions, poles and reasons in the FULL MAP appendix):", ...groupLines, "", "RECORDED VOICES BY VOICE:"];
            ids.forEach(pid => {
                const about = samples[pid] && samples[pid].about ? clean(samples[pid].about) : "";
                voiceLines.push("", `${sxCastNameText(pid)}${about ? " — " + about : ""}`);
                let any = false;
                scope.forEach(item => {
                    const assignments = assignmentsFor(item.id, pid) || [];
                    const tags = [];
                    try { if (typeof sxAnnotationState === "function" && "favorite" === sxAnnotationState(item.id, pid)) tags.push("favorite"); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b2-scribe-prompts.js:366", _); }
                    try { if (typeof sxIsFantasyOnly === "function" && sxIsFantasyOnly(item.id, pid)) tags.push("fantasy-only"); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b2-scribe-prompts.js:367", _); }
                    try { if (typeof sxHasAlreadyTried === "function" && sxHasAlreadyTried(item.id, pid)) tags.push("already-tried"); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b2-scribe-prompts.js:368", _); }
                    const weights = [];
                    if (getW) {
                        try {
                            const wm = getW(pid, item.id) || {};
                            Object.keys(wm).forEach(rid => {
                                const w = wm[rid];
                                if (w && typeof w.weight === "number") weights.push(`${rid} ${w.weight > 0 ? "+" : ""}${Math.round(w.weight)} (${w.source === "steward-stated" ? "stated" : "inferred"})`);
                            });
                        } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b2-scribe-prompts.js:377", _); }
                    }
                    let note = "";
                    try { note = sxNoteStringsFailSafe("sxSharedNoteStrings", pid, item.id).join(" ").trim(); } catch (_) { note = ""; }
                    if (!assignments.length && !tags.length && !weights.length && !note) return;
                    any = true;
                    const parts = [item.id];
                    if (assignments.length) parts.push(assignments.join(", "));
                    if (tags.length) parts.push(`[${tags.join(", ")}]`);
                    if (weights.length) parts.push(`reason weights: ${weights.join("; ")}`);
                    if (note) parts.push(`note in their own words: "${note}"`);
                    voiceLines.push(parts.join(" | "));
                });
                if (!any) voiceLines.push("- no recorded position on the core topics.");
            });
            return voiceLines.join("\n");
        }
        if (typeof window !== "undefined" && window.SX) {
            window.SX.sxCompactVoicePositionsText = sxCompactVoicePositionsText;
            // sxCompactVoiceInstructionText registers from the
            // shared prompt core (05b0b), loaded before this pack.
        }
