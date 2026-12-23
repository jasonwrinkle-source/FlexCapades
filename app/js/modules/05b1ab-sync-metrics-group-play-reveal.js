        // Group role score. Straight is high when every member leans the
        // same pole. Cross is high only when the cast covers every pole,
        // each with a different person. Two bulls and a hotwife cover
        // two poles, so both numbers stay low. Bull, hotwife, and cuckold
        // cover all three, so cross is high.
        function sxGroupRoleScore(members, meta) {
            const rated = (members || []).filter(m => m && m.poles);
            const empty = { straight: 0, cross: 0, enemy: 0, factor: 0, debate: 0, aversion: !1, opposed: !1 };
            if (rated.length < 2) return empty;
            const keys = [ ...new Set(rated.flatMap(m => Object.keys(m.poles))) ];
            if (keys.length < 2) return empty;
            const rows = rated.map(m => sxHeldRow(m.poles, keys));
            let straight = 0;
            keys.forEach((k, j) => {
                let mn = 1;
                rows.forEach(r => { mn = Math.min(mn, r[j]); });
                if (mn > straight) straight = mn;
            });
            const rel = sxRelevanceGroup(rated.map(m => m.intensity));
            const reading = meta && meta.poleReading;
            const cross = !reading || "complement" === reading ? sxBestRoleProduct(rows) : 0;
            // Opposite interest on a same-pole widget is the argument
            // (Jason 2026-11-19). The overlap moves to the feud. A
            // stored far pole is unchanged.
            const enemy = "same" === reading && rel.opposed ? straight : ("antipodal" === reading || "trilemma" === reading ? sxGroupEnemy(rows, keys, meta.poleEnemies) : 0);
            return {
                straight: straight, cross: cross, enemy: enemy,
                factor: rel.factor, debate: sxDebateFactor(rated.map(m => m.intensity)),
                aversion: rel.aversion, opposed: rel.opposed
            };
        }
        function sxSides(td, heat) {
            const T = sxClamp(35 - heat, 0, 85);
            if (td.notInterested) return { give: "against", receive: "against" };
            if (td.single) {
                const s = !td.rated ? "unknown" : td.singleValue < 0 ? "against" : "curious";
                return { give: s, receive: s };
            }
            return { give: sxStance(td.raw.give, td.raw.giveKnown, T), receive: sxStance(td.raw.receive, td.raw.receiveKnown, T) };
        }
        function sxRawVal(td, dir) {
            if (td.single) return td.rated ? td.singleValue : null;
            return td.raw[dir + "Known"] ? td.raw[dir] : null;
        }
        function sxRoute(gS, gV, gSingle, rS, rV, rSingle) {
            if ("unknown" === gS || "unknown" === rS) return null;
            if ("against" === gS && "against" === rS) return { kind: "mutual-no" };
            if ("against" === gS || "against" === rS) return { kind: "clash" };
            let kind = "strong" === gS && "strong" === rS ? "full" : "curious" === gS && "curious" === rS ? "tentative" : "open";
            if ((gSingle || rSingle) && "full" === kind) kind = "open";
            return { kind: kind, strength: Math.min(gV, rV) };
        }
        function sxOneSidedShape(sA, sB, nameA, nameB) {
            const pos = s => "strong" === s || "curious" === s, aGive = pos(sA.give), aRecv = pos(sA.receive), bGive = pos(sB.give), bRecv = pos(sB.receive);
            if (aGive && bGive && !aRecv && !bRecv) return "both want to give";
            if (aRecv && bRecv && !aGive && !bGive) return "both want to receive";
            const who = [];
            (aGive || aRecv) && who.push(nameA), (bGive || bRecv) && who.push(nameB);
            return `one-sided — ${who.join(" and ") || nameA}`;
        }
        // Match-engine R1: the strongest-first ordering (strongest strength
        // first, ties broken by label A-Z) and the plain label ordering are
        // declared ONCE here, above every use - the pair scorer, the group
        // scorer, and both teaser bumps all sort through these two.
        const byStrength = (x, y) => (y.strength || 0) - (x.strength || 0) || x.label.localeCompare(y.label), byLabel = (x, y) => x.label.localeCompare(y.label);
        function sxLowestSet(pairs, profiles) {
            const kfOf = pr => pr.conversation ? pr.conversation.kinkFactor : null,
                scoreOf = m => {
                    const kfs = pairs.filter(pr => pr.i === m || pr.j === m).map(kfOf).filter(v => null !== v);
                    return kfs.length ? kfs.reduce((a, b) => a + b, 0) / kfs.length : null;
                },
                scores = profiles.map((p, m) => scoreOf(m)),
                min = scores.reduce((a, v) => null === v ? a : null === a ? v : Math.min(a, v), null),
                lowest = null === min ? [] : scores.map((v, m) => v === min ? m : -1).filter(m => m >= 0);
            return { scores: scores, min: min, lowest: lowest };
        }
        // Match-engine R5: the "take the top slice" curve - the first
        // ceil(|list| * heat / 100) entries, floored at one - is declared
        // ONCE here, above every use: the teaser selection and both
        // promotion bumps (pair and group) slice through it, each passing
        // its own heat value unchanged.
        const takeTop = (list, heat) => list.slice(0, Math.max(1, Math.ceil(list.length * heat / 100)));
        // Match-engine R4: the score headline sentence - the percent,
        // then "N of M shared topics" across the dash, with the group
        // prefix (e.g. "group match score for NAME") folded in ahead of
        // the dash where a view carries one - is written ONCE here,
        // above every use: the pair scorer and the group scorer each
        // build their Play and Conversation headline text through it,
        // each passing its own percent / count / considered values (and
        // its prefix, where present) unchanged. A null percent yields
        // null, exactly as each site's own null check did before.
        const sxHeadlineText = (percent, clicks, things, prefix) => null === percent ? null : `${percent}%${prefix ? ` ${prefix}` : ""} — ${clicks} of ${things} shared topics`;
        // Kinkiness weighting (ruled 2026-10-29, all four pair numbers,
        // pair and group both): Play KF, Play MS,
        // Parlay MS, and Parlay KF are weighted by
        // kinkiness just like Personal / Charted. Effective weight =
        // hierarchical share x kinkiness (sxTopicWeight; kinkiness =
        // 1 - the single O6 aggregate popularity per topic), applied
        // ONCE in numerator and denominator alike. The counted and
        // considered SETS (and the counts reported beside the percent)
        // stay exactly as defined at each call site; only the percent
        // is weighted. Numerator and denominator are summed
        // independently, preserving each site's existing set relation
        // (e.g. a teased topic can count toward the pair conversation
        // numerator). Solver energy is EXCLUDED from this weighting:
        // no solver / settler code calls this helper or sxTopicWeight.
        function sxKinkWeightedPct(recs, isCounted, isConsidered) {
            let num = 0, den = 0, consideredCount = 0;
            recs.forEach(r => {
                const w = sxTopicWeight(r.id);
                if (isConsidered(r)) { consideredCount++; den += w; }
                if (isCounted(r)) num += w;
            });
            return consideredCount && den > 0 ? Math.round(100 * num / den) : null;
        }
        // Play inclusion table (six-scores provisional build,
        // 2026-10-30): Play KF and Play MS use Play's OWN table for
        // now, copied from Charted (the FINAL inclusion tables are
        // DEFERRED - recommendation 2 unruled; Charted's own table,
        // sxFlagSum / sxTopicTerms, is NOT used by Play and is
        // unchanged). Per topic, per member, counted once per topic,
        // listing only what counts: Favorite 1, Tried +1, Fantasy
        // +0.5 ONLY when combined with a rating or another flag (a
        // Fantasy-ONLY flag counts 0 in Play). Limit is not in the
        // table at all - a limit-blocked topic is excluded by the
        // callers' considered sets, never scored here.
        function sxPlayTableFlags(td) {
            const fav = td.favorite ? 1 : 0, tried = td.triedScope ? 1 : 0,
                fantasy = td.fantasyScope ? (td.rated || fav || tried ? .5 : 0) : 0;
            return fav + tried + fantasy;
        }
        // A member's Play KF total for a topic: the binary
        // "rated or not" base plus the Play table's flag sum.
        function sxPlayMemberTotal(td) {
            return (td.rated ? 1 : 0) + sxPlayTableFlags(td);
        }
        // Parlay inclusion table (six-scores provisional build,
        // 2026-10-30, FOR-NOW - final table DEFERRED; Favorite
        // RESTORED at +1 2026-10-30 - its removal in the group-Parlay
        // fix was wrong; Favorite was ruled +1 in this table, not
        // zero): Parlay KF and Parlay MS
        // use Parlay's OWN table on the straight match. Per topic,
        // per member, counted once per topic, listing only what
        // counts: Favorite 1, Tried 1, Fantasy 1 (FULL 1, whether combined or
        // fantasy-only - unlike Play). Teased does not enter Parlay consideration at all
        // (absent, not zero). Limit is not in the table -
        // limit-blocked topics stay out of Parlay's considered set
        // entirely.
        function sxParlayTableFlags(td) {
            return (td.favorite ? 1 : 0) + (td.triedScope ? 1 : 0) + (td.fantasyScope ? 1 : 0);
        }
        // A member's Parlay KF total for a topic: the binary
        // "rated or not" base plus the Parlay table's flag sum.
        function sxParlayMemberTotal(td) {
            return (td.rated ? 1 : 0) + sxParlayTableFlags(td);
        }
        function sxPlayGeoMean(vals) {
            if (!vals.length) return 0;
            let prod = 1;
            vals.forEach(v => { prod *= v; });
            return Math.pow(prod, 1 / vals.length);
        }
        // Epsilon (six-scores provisional build, 2026-10-30;
        // recommendation 4 ACCEPTED with scale factor): epsilon =
        // e_0 * e^(-heat/100), with e_0 = 1 for now, in profile units
        // throughout, no rescaling (epsilon scale handling beyond
        // e_0 = 1 is NOT ruled). APPLIED as a threshold: for Play and
        // Parlay, a direction counts as binary fit only where the
        // absolute normed match term (scale -100..+100) exceeds
        // epsilon, with heat = the group heat = the arithmetic mean
        // of the members' individual heats at formation (Parlay
        // groups in Conversation mode included). For a SINGLE
        // profile the same epsilon, from that person's OWN heat,
        // thresholds their RATING: a flank counts by rating only if
        // its absolute rating exceeds epsilon (see sxTopicTerms).
        // Positive heat -> smaller epsilon (more counts); negative
        // heat -> larger epsilon (fewer counts).
        const SX_EPSILON_E0 = 1;
        function sxPlayEpsilon(heats) {
            const hs = (heats || []).filter(Number.isFinite);
            const h = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : 0;
            return SX_EPSILON_E0 * Math.exp(-h / 100);
        }
        // Hierarchy-share x kinkiness weighted mean of per-topic
        // entries (entries are fractions: KF entries are maxFit/100 x
        // geometric mean, MS entries are geometric means), the weight
        // applied ONCE, numerator and denominator alike. Returns the
        // rounded percent plus the counted (entry > 0) and considered
        // topic counts the headline text reports.
        function sxPlayWeightedPct(recs, entryOf, isConsidered) {
            let num = 0, den = 0, consideredCount = 0, countedCount = 0;
            recs.forEach(r => {
                if (!isConsidered(r)) return;
                const e = entryOf(r);
                if (null == e || !Number.isFinite(e)) return;
                const w = sxTopicWeight(r.id);
                consideredCount++, den += w, num += w * e;
                if (e > 0) countedCount++;
            });
            return { pct: consideredCount && den > 0 ? Math.round(100 * num / den) : null, counted: countedCount, considered: consideredCount };
        }
        // Match-engine (Edit 8): the display-layer MOVE rule - a teased
        // topic moves from the red bucket to the yellow bucket - is
        // governed by ONE predicate, stated once here: the topic's
        // teased list is non-empty AND its class is exactly "soft-no".
        // The pair-glance MOVE and the pair ring-bucket MOVE call this
        // predicate directly; the group ring-bucket MOVE calls it on
        // the pair-selected record and adds its own conditions
        // (non-fantasy, teased for a lowest-overall-kink-score member)
        // at its call site - those group-only conditions are NOT part
        // of this predicate and are not folded into it.
        const sxIsTeased = rec => (rec.teaserFor || []).length && "soft-no" === rec.countClass;
        // D024: Reveal is a local filter, not cryptographic confidentiality.
        function sxRevealIsStanceSkin() {
            return typeof sxIsStanceSkin === "function" ? sxIsStanceSkin() : (window.SX && window.SX.SX_ACTIVE_SKIN || "sexcapades") !== "sexcapades";
        }
        function sxRevealOperation(explicit, selected) {
            const normalize = op => ({bowtie:"cross", play:"cross", conversation:"straight", converse:"straight", cross:"cross", straight:"straight", minus:"minus", full_arc:"full_arc"}[op] || null);
            if (explicit != null) return normalize(explicit);
            if (selected != null) return normalize(selected);
            return sxRevealIsStanceSkin() ? "straight" : "cross";
        }
        function sxRevealPairEligible(pair, topicId, operation, stanceSkin) {
            const rec = pair?.topicsById?.[topicId], straight = pair?.straight?.byId?.[topicId];
            if (!rec || !straight || straight.status !== "shared" || rec.limiters?.length || rec.flags?.notInterested?.length || rec.sharedAversion || rec.relevanceOpposed) return false;
            const a = rec.ratings?.a, b = rec.ratings?.b;
            if (!a || !b) return false;
            const positive = v => Number.isFinite(v) && v > 0;
            const same = (x,y) => positive(x) && positive(y);
            const cross = () => {
                if (!stanceSkin) return rec.playOutcome === "match" || rec.playOutcome === "curious-fit";
                const lineBridge = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && (
                    Number.isFinite(rec.receptivityB?.line) && positive(rec.receptivityB.intensity) && rec.lineA * rec.receptivityB.line > 0 ||
                    Number.isFinite(rec.receptivityA?.line) && positive(rec.receptivityA.intensity) && rec.lineB * rec.receptivityA.line > 0
                );
                return (positive(rec.roleCross) && positive(rec.poleIntensity)) || positive(rec.deliberative?.AtoB) || positive(rec.deliberative?.BtoA) || lineBridge;
            };
            const common = () => {
                if (rec.poleRole) return positive(rec.roleStraight) && positive(rec.poleIntensity);
                if (stanceSkin && rec.agreement != null) {
                    const alignedLine = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && rec.lineA * rec.lineB > 0;
                    return rec.agreement >= .5 && positive(rec.careA) && positive(rec.careB) && (positive(rec.straightAdvocacy) || alignedLine);
                }
                return same(a.give,b.give) && a.giveKnown && b.giveKnown || same(a.receive,b.receive) && a.receiveKnown && b.receiveKnown;
            };
            const minus = () => {
                // Canonical feud measures actual divergence (agreement is 0..1,
                // never negative). Require explicit receptivity toward the other
                // side, rather than treating missing or zero as engagement.
                if (!(sxDebateFeud(straight) > 0)) return false;
                const ra = rec.receptivityA, rb = rec.receptivityB;
                if (!ra || !rb || !positive(ra.intensity) || !positive(rb.intensity)) return false;
                const line = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && Number.isFinite(ra.line) && Number.isFinite(rb.line);
                if (line) return rec.lineA * rec.lineB < 0 && ra.line * rec.lineB > 0 && rb.line * rec.lineA > 0;
                return positive(rec.deliberative?.AtoB) && positive(rec.deliberative?.BtoA);
            };
            return operation === "cross" ? cross() : operation === "straight" ? common() : operation === "minus" ? minus() : operation === "full_arc" ? cross() || common() || minus() : false;
        }
        function sxRevealEligibleTopic(topicId, ids, operation, pairs, incomingId = null) {
            if (!operation || ids.length < 2 || ids.some(id => !vt[id] || sxHasBlockingMark(sxProfileById(id),topicId))) return false;
            const stanceSkin = sxRevealIsStanceSkin();
            return pairs.some(({a,b,pair}) => (!incomingId || a === incomingId || b === incomingId) && sxTopicPassesVeil(topicId,a) && sxTopicPassesVeil(topicId,b) && sxRevealPairEligible(pair,topicId,operation,stanceSkin));
        }
        function sxRevealPairs(ids) {
            const pairs = [];
            for (let i=0;i<ids.length;i++) for (let j=i+1;j<ids.length;j++) {
                const a=ids[i], b=ids[j];
                // Fresh canonical records: importing a profile must not reuse a
                // stale cached comparison. Veil is separately enforced above.
                const pair=sxPairCompute(sxProfileById(a),sxProfileById(b),{});
                if (!pair) throw new Error("Reveal comparison unavailable.");
                pairs.push({a,b,pair});
            }
            return pairs;
        }
        function sxBlindFilter(incoming, selected, operation) {
            const ids=[...new Set(selected.filter(id=>id!==incoming && vt[id]))].concat(incoming);
            const maps=[vt[incoming],Ze[incoming],Qe[incoming],Je[incoming],et[incoming],tt[incoming],sxNoteShared[incoming],at[incoming]];
            const candidates=new Set(Object.keys(vt[incoming] || {}).filter(id=>!isCatId(id)));
            let allowed=new Set(), failed=false;
            try {
                if (ids.length<2 || !operation) throw new Error("Reveal scope missing.");
                const pairs=sxRevealPairs(ids);
                allowed=new Set([...candidates].filter(id=>sxRevealEligibleTopic(id,ids,operation,pairs,incoming)));
            } catch (_) { failed=true; }
            // No hidden marks, notes, reasons, or imported-topic metadata persist.
            maps.forEach(map=>Object.keys(map || {}).forEach(id=>{if(!allowed.has(id)) delete map[id];}));
            return {kept:allowed.size,discarded:candidates.size-allowed.size,groupSize:ids.length,failed};
        }

        // Stager Evaluate host bridge (2026-12-05; HOLD repairs):
        // window-mediated feature pack cannot see IIFE state, so scoped
        // canonical pair evidence is exposed read-only. Pair evidence is
        // computed ONLY from profile copies filtered to the authorized
        // topic set, with canonical heat/Veil settings (sxPairByIds
        // semantics) and canonical eligibility categories
        // (sxRevealPairEligible). Provenance is verified from profile
        // metadata: derived/group pseudo-profiles are unsupported;
        // sample flag alone never establishes archetype/human class.
        window.__sxCastBuilderHost = (() => {
            const provenance = id => {
                const meta = (typeof ft !== "undefined" && ft[id]) || null;
                if (meta && (meta.kind === "group" || meta.isPseudoProfile || meta.pairOp)) return "derived-group";
                const reg = (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
                // Verified catalog provenance only via the loader's
                // Zy mapping (catalog key -> runtime profile id).
                // The registry is keyed by catalog key, not runtime
                // id, and a name/flag match proves nothing: a
                // restored sample with no live Zy entry stays
                // sample-unverified.
                let loaded = null;
                try { loaded = typeof Zy !== "undefined" ? Zy : null; } catch (_) { loaded = null; }
                const catalogKey = loaded ? Object.keys(loaded).find(k => loaded[k] === id) : null;
                const entry = catalogKey ? reg[catalogKey] : null;
                if (entry && entry.local) return "local-sample";
                if (entry && entry.kind === "archetype") return "archetype-reference";
                if (entry && entry.kind === "sample") return "catalog-sample";
                if (entry) return "catalog-reference";
                const sample = typeof sampleProfileFlags !== "undefined" && Boolean(sampleProfileFlags[id]);
                if (sample) return "sample-unverified";
                return "loaded-profile";
            };
            // A topic label may be shown only for canonical
            // shared-map topics or the subject's own imported
            // topics. Another profile's private imported/custom
            // topic never enters the selector, the subject scope,
            // or pair evidence labels.
            const canonicalMeta = tid => {
                // Taxonomy-only lookup. sxResolveNode consults the
                // shared sxNodeRegistry first, and painting fills
                // that registry with EVERY profile's imported
                // children — a candidate-private imported topic
                // must never pass as canonical merely because the
                // map painted it. Shared custom maps have no
                // authorized identity/revision here, so they are
                // denied unless subject-owned (ownMeta below).
                const m = typeof sxNodeById === "function" ? sxNodeById(tid) : null;
                return m && "Category" !== m.kind && "Subcategory" !== m.kind ? m : null;
            };
            const ownMeta = (tid, id) => (typeof at !== "undefined" && at[id] && at[id][tid]) || null;
            const labelMeta = (tid, subjectId) => canonicalMeta(tid) || ownMeta(tid, subjectId);
            const veilAllowedTopicIds = id => {
                if (!id || !vt[id]) return [];
                const all = typeof sxAllTopicIds === "function" ? sxAllTopicIds() : Object.keys(vt[id] || {});
                return [...new Set(all)].filter(tid => labelMeta(tid, id) && sxTopicPassesVeil(tid, id));
            };
            const scopedProfile = (id, allowed, baseOverride) => {
                const base = baseOverride || sxProfileById(id);
                // Effective inherited boundary: ancestor records
                // for each allowed leaf ride along internally so
                // canonical sxAnnoScope/sxFlagScope still see
                // branch/subcategory/custom-ancestor limit,
                // not-interested, favorite, fantasy-only and
                // already-tried marks (Veil on or off). Ancestor
                // ratings do NOT ride along, and ancestor
                // names/counts are never returned: only allowed
                // leaf records leave scopedPair below.
                const internal = new Set(allowed);
                allowed.forEach(tid => {
                    let ancestors = [];
                    try {
                        ancestors = typeof sxNodeAncestorIds === "function" ? sxNodeAncestorIds(tid, id) : [];
                    } catch (_) { ancestors = []; }
                    (ancestors || []).forEach(ancId => internal.add(ancId));
                });
                const pick = (map, ids) => {
                    const out = {};
                    ids.forEach(tid => { if (map && tid in map) out[tid] = map[tid]; });
                    return out;
                };
                return { ...base, ratings: pick(base.ratings, allowed),
                    annotations: pick(base.annotations, internal),
                    fantasyOnly: pick(base.fantasyOnly, internal),
                    alreadyTried: pick(base.alreadyTried, internal),
                    importedChildren: pick(base.importedChildren, internal) };
            };
            // Scout targets (2026-12-12, owner ruling): evaluation
            // targets are the opened profiles PLUS the skin's
            // archetypes, samples, and roster-pack members — running
            // the subject against all of them is the primary use
            // case, without manually opening each one. Registry
            // entries already opened appear once, under opened
            // profiles. Unopened entries are evaluated as transient
            // material from their payload ratings; they are never
            // registered in vt/wt, never join the group, and never
            // become participants.
            const registry = () => (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
            const loadedSampleIds = () => {
                try { return typeof Zy !== "undefined" && Zy ? Zy : {}; } catch (_) { return {}; }
            };
            const targetEntry = key => {
                const regKey = String(key || "").replace(/^sample:/, "");
                const entry = registry()[regKey];
                return entry && entry.payload && entry.payload.ratings ? { regKey, entry } : null;
            };
            let canonicalCache = { skin: null, ids: null };
            const canonicalTopicIds = () => {
                const skin = (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
                if (canonicalCache.skin === skin && canonicalCache.ids) return canonicalCache.ids;
                const all = typeof sxAllTopicIds === "function" ? sxAllTopicIds() : [];
                canonicalCache = { skin, ids: [...new Set(all)].filter(tid => canonicalMeta(tid)) };
                return canonicalCache.ids;
            };
            const scopedPairCompute = (a, candProfile, candPassesVeil, allowedTopicIds, candHeat, candVeil) => {
                const allowed = [...new Set(Array.isArray(allowedTopicIds) ? allowedTopicIds : [])]
                    .filter(tid => labelMeta(tid, a) && sxTopicPassesVeil(tid, a) && candPassesVeil(tid));
                const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                    : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                // Pair evidence over the allowed topics only, not
                // the whole map per candidate: at Sex scale (38
                // targets x 382 topics) full-map compute blocked
                // for seconds. Per-topic records are computed from
                // the two profiles' data for that topic; the only
                // cross-topic passes (teaser selection, curious
                // bump) do not change eligible categories —
                // curious-fit and match are both cross-eligible,
                // and soft-no is not an eligibility input. Pair
                // aggregates are discarded here regardless.
                const subjScoped = scopedProfile(a, allowed);
                const candScoped = scopedProfile(candProfile.id, allowed, candProfile);
                const metas = [], dataA = [], dataB = [];
                allowed.forEach(tid => {
                    const m = sxMeta(tid, [subjScoped, candScoped]);
                    metas.push(m);
                    dataA.push(m ? sxTopicData(subjScoped, tid, m) : null);
                    dataB.push(m ? sxTopicData(candScoped, tid, m) : null);
                });
                const pair = sxPairFromData(subjScoped, candScoped, allowed, metas, dataA, dataB,
                    { heatA: heat(a), heatB: candHeat, veilA: veil(a), veilB: candVeil });
                if (!pair) return null;
                const stance = sxRevealIsStanceSkin(), cats = {};
                allowed.forEach(tid => {
                    const c = [];
                    if (sxRevealPairEligible(pair, tid, "straight", stance)) c.push("affinity");
                    if (sxRevealPairEligible(pair, tid, "cross", stance)) c.push("complementarity");
                    if (sxRevealPairEligible(pair, tid, "minus", stance)) c.push("tension");
                    if (c.length) cats[tid] = c;
                });
                const topicsById = {}, straightById = {};
                allowed.forEach(tid => {
                    const auth = labelMeta(tid, a);
                    const stamp = rec => auth ? { ...rec, label: auth.label || auth.name || tid, branch: auth.branch || null } : rec;
                    if (pair.topicsById && pair.topicsById[tid]) topicsById[tid] = stamp(pair.topicsById[tid]);
                    if (pair.straight && pair.straight.byId && pair.straight.byId[tid]) straightById[tid] = stamp(pair.straight.byId[tid]);
                });
                return { topicsById, straight: { byId: straightById }, eligibleCategoriesById: cats };
            };
            return {
                profiles: () => Object.keys(vt).map(id => ({
                    id, name: Xe[id] || id,
                    uuid: (typeof profileUuids !== "undefined" && profileUuids[id]) || null,
                    sourceClass: provenance(id)
                })),
                topics: subjectId => veilAllowedTopicIds(subjectId)
                    .map(id => { const m = labelMeta(id, subjectId); return m ? { id, label: m.label || m.name || id } : null; })
                    .filter(Boolean),
                veilAllowedTopicIds,
                scopedPair: (a, b, allowedTopicIds) => {
                    if (!vt[a] || !vt[b] || a === b) return null;
                    if (provenance(a) === "derived-group" || provenance(b) === "derived-group") return null;
                    const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                        : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                    const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                    return scopedPairCompute(a, sxProfileById(b), tid => sxTopicPassesVeil(tid, b),
                        allowedTopicIds, heat(b), veil(b));
                },
                // Every evaluation target, grouped: opened profiles,
                // archetypes, samples, roster-pack members. Full
                // names for archetype/sample targets, always.
                targets: () => {
                    const out = Object.keys(vt).map(id => ({
                        key: "opened:" + id, id, name: Xe[id] || id, group: "opened",
                        uuid: (typeof profileUuids !== "undefined" && profileUuids[id]) || null,
                        sourceClass: provenance(id)
                    }));
                    const loaded = loadedSampleIds(), reg = registry();
                    Object.keys(reg).forEach(regKey => {
                        const entry = reg[regKey] || {};
                        if (!entry.payload || !entry.payload.ratings) return;
                        if (entry.kind !== "archetype" && entry.kind !== "sample") return;
                        const openedId = loaded[regKey];
                        if (openedId && vt[openedId]) return; // already listed under opened
                        const group = entry.rosterKey ? "roster"
                            : entry.kind === "archetype" ? "archetype" : "sample";
                        out.push({
                            key: "sample:" + regKey, id: "sample:" + regKey,
                            name: entry.name || regKey, group,
                            rosterKey: entry.rosterKey || null,
                            rosterName: entry.roster || null,
                            sourceClass: entry.rosterKey ? "roster-member"
                                : entry.local ? "local-sample"
                                : entry.kind === "archetype" ? "archetype-reference" : "catalog-sample"
                        });
                    });
                    return out;
                },
                // Rated topic ids for a target, so evaluation only
                // computes pair evidence where both sides actually
                // hold ratings (Sex: 38 targets x 382 topics would
                // otherwise block for seconds). Evidence semantics
                // unchanged: unrated-by-either topics never carried
                // eligible evidence.
                targetRatedTopicIds: key => {
                    if (String(key || "").indexOf("opened:") === 0) {
                        const id = String(key).slice(7);
                        return vt[id] ? Object.keys(vt[id]) : [];
                    }
                    const found = targetEntry(key);
                    return found ? Object.keys(found.entry.payload.ratings || {}) : [];
                },
                targetVeilTopicIds: key => {
                    if (String(key || "").indexOf("opened:") === 0) return veilAllowedTopicIds(String(key).slice(7));
                    // Archetype/sample/roster material is the map's
                    // recorded positions: canonical topics only. The
                    // subject's Veil scope still bounds the pair.
                    return targetEntry(key) ? canonicalTopicIds() : [];
                },
                scopedPairTarget: (a, key, allowedTopicIds) => {
                    if (!vt[a] || provenance(a) === "derived-group") return null;
                    if (String(key || "").indexOf("opened:") === 0) {
                        const b = String(key).slice(7);
                        if (!vt[b] || a === b || provenance(b) === "derived-group") return null;
                        const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                            : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                        const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                        return scopedPairCompute(a, sxProfileById(b), tid => sxTopicPassesVeil(tid, b),
                            allowedTopicIds, heat(b), veil(b));
                    }
                    const found = targetEntry(key);
                    if (!found) return null;
                    const p = found.entry.payload;
                    const cand = {
                        id: key, name: found.entry.name || found.regKey,
                        ratings: p.ratings || {}, annotations: p.annotations || {},
                        fantasyOnly: p.fantasyOnly || {}, alreadyTried: p.alreadyTried || {},
                        importedChildren: {}, genders: [], orientations: []
                    };
                    // Heat/Veil defaults for recorded material (the
                    // map-talk precedent: 0 / 50).
                    return scopedPairCompute(a, cand, tid => !!canonicalMeta(tid), allowedTopicIds, 0, 50);
                },
                stanceSkin: () => sxRevealIsStanceSkin()
            };
        })();
