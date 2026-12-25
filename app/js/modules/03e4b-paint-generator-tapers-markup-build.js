            // SX-PAIR-TAPER-PAINT (2026-11-24, Jason's ruling): on any
            // two-profile match tab -- Cross ⋈, Straight ⊙, Circle Minus ⊖
            // -- a topic's line wears the pair's SHARED APPETITE per flank:
            // the lower of the two profiles' appetites on that flank. One
            // consistent meaning on all three tabs; the tapers never show
            // fit, and the tab kind never enters the computation. (The fit
            // products the tapers used to show -- crossed for ⋈, straight
            // for ⊙ -- live on in the scores and rings, not the lines.
            // The 672a4c1 exclusion that kept tapers off ⊖, and the
            // 9d0c3b9 refactor that deleted the fit computation itself,
            // are both superseded by this ruling.) The appetite is the
            // stored flank intensity first, the leaning itself as the
            // derivation when unstored. Every topic has exactly two flank
            // intensities -- advocacy / receptivity on stance skins, give
            // / receive placement intensities on classic n-pole topics,
            // give / receive intensities on classic pair topics -- so an
            // octad wears two shared appetites, not eight: its eight
            // poles are positions, not appetites. Any other view -- a
            // profile tab, a cast of 3 or more, blind mode -- resolves to
            // null and the paint below is exactly the profile paint.
            function sxPairFlankAppetite(rec, dir) {
                if (!rec) return null;
                if (typeof sxIsStanceSkin === "function" && sxIsStanceSkin()) {
                    const intKey = dir === "give" ? "advocacyIntensity" : "receptivityIntensity";
                    const valKey = dir === "give" ? "advocacy" : "receptivity";
                    if (rec[intKey + "Known"]) return rec[intKey];
                    if (rec[valKey + "Known"] && typeof rec[valKey] === "number") return rec[valKey];
                    return null;
                }
                const placeKey = dir === "give" ? "givePlacementIntensity" : "receivePlacementIntensity";
                const flankKey = dir === "give" ? "giveIntensity" : "receiveIntensity";
                if (rec[placeKey + "Known"]) return rec[placeKey];
                if (rec[flankKey + "Known"]) return rec[flankKey];
                if (rec[dir + "Known"]) return rec[dir];
                return null;
            }
            function sxRawFlankAppetite(rec, dir) {
                // Same appetite rule as sxPairFlankAppetite, for a LIVE
                // stored record (no Known flags: a stored number is the
                // test). Used for 3+ source groups, where there is no
                // pair record to read parsed records from.
                if (!rec) return null;
                if (typeof sxIsStanceSkin === "function" && sxIsStanceSkin()) {
                    const intKey = dir === "give" ? "advocacyIntensity" : "receptivityIntensity";
                    const valKey = dir === "give" ? "advocacy" : "receptivity";
                    if (typeof rec[intKey] === "number") return rec[intKey];
                    if (typeof rec[valKey] === "number") return rec[valKey];
                    return null;
                }
                const placeKey = dir === "give" ? "givePlacementIntensity" : "receivePlacementIntensity";
                const flankKey = dir === "give" ? "giveIntensity" : "receiveIntensity";
                if (typeof rec[placeKey] === "number") return rec[placeKey];
                if (typeof rec[flankKey] === "number") return rec[flankKey];
                if (typeof rec[dir] === "number") return rec[dir];
                return null;
            }
            function sxGroupSharedAppetite(sourceIds, topicId) {
                // Shared appetite across a whole group: the lower of ALL
                // the sources' appetites per flank (Jason, 2026-11-24:
                // a group of three or more still shows intensities).
                // Returns null only when no source rated the topic at
                // all; a flank any source lacks an appetite for comes
                // back null (paints neutral), never an operation score.
                if (!Array.isArray(sourceIds) || sourceIds.length < 2 || typeof vt === "undefined") return null;
                let giveMin = null, recvMin = null, giveAll = true, recvAll = true, rated = false;
                for (const id of sourceIds) {
                    const r = vt[id] ? vt[id][topicId] : null;
                    if (!r) { giveAll = false; recvAll = false; continue; }
                    rated = true;
                    const g = sxRawFlankAppetite(r, "give"), v = sxRawFlankAppetite(r, "receive");
                    if (null === g) giveAll = false; else giveMin = null === giveMin ? g : Math.min(giveMin, g);
                    if (null === v) recvAll = false; else recvMin = null === recvMin ? v : Math.min(recvMin, v);
                }
                if (!rated) return null;
                return { give: giveAll ? giveMin : null, receive: recvAll ? recvMin : null };
            }
            const sxPairTapers = function() {
                if (Rt) return null;
                const tab = sxCurrentTab();
                if (!tab) return null;
                const ctx = sxTabContext(tab), ids = ctx ? ctx.ids : tab.ids;
                if (!ids || 2 !== ids.length) return null;
                const pair = sxPairByIds(ids[0], ids[1]);
                if (!pair || !pair.topicsById) return null;
                return id => {
                    const rec = pair.topicsById[id];
                    if (!rec) return null;
                    const a = rec.ratings.a, b = rec.ratings.b;
                    if (!a || !b) return null;
                    const gA = sxPairFlankAppetite(a, "give"), gB = sxPairFlankAppetite(b, "give");
                    const rA = sxPairFlankAppetite(a, "receive"), rB = sxPairFlankAppetite(b, "receive");
                    const give = null == gA || null == gB ? null : Math.min(gA, gB);
                    const receive = null == rA || null == rB ? null : Math.min(rA, rB);
                    return {
                        give: null === give ? null : sxInterestColor(give),
                        receive: null === receive ? null : sxInterestColor(receive)
                    };
                };
            }();

            // SpokeRenderer, HubRenderer, and LabelRenderer are hoisted above Ar().
            const sxDiscFor = sxInterestDiscFor;

            // Boot slices only. A bare yield is swallowed by an ordinary
            // paint, and the boot driver keeps stepping until its 50ms
            // budget is used, so these checks do not add a frame per topic.
            let sxBootSlice = performance.now();
            const sxActiveProfile = sxActiveProfileId();
            if (typeof sxEnsurePseudoProfileCurrent === "function") {
                sxEnsurePseudoProfileCurrent(sxActiveProfile);
            }
            const isPseudo = typeof sxIsPseudoProfile === "function" && sxIsPseudoProfile(sxActiveProfile);
            const pseudoMeta = isPseudo && typeof ft !== "undefined" ? ft[sxActiveProfile] : null;
            const pseudoOp = pseudoMeta ? (pseudoMeta.operation || pseudoMeta.pairOp) : null;
            const pseudoSources = isPseudo && Array.isArray(pseudoMeta.sourceProfiles) && pseudoMeta.sourceProfiles.length >= 2 ? pseudoMeta.sourceProfiles : null;
            // Pair-group tapers (Jason, 2026-11-24): a pair group profile's
            // map paints the pair's SHARED APPETITE per flank -- the lower
            // of the two sources' appetites -- the same meaning as every
            // other map. The pair record is resolved once per paint from
            // the live sources; the operation's own values stay in the
            // stored record, the rings and the lists. Pair-only: a 3+
            // source group has no pair record to share across, so it
            // keeps its operation rendering below.
            const pseudoPair = isPseudo && pseudoMeta && Array.isArray(pseudoMeta.sourceIds) && 2 === pseudoMeta.sourceIds.length && typeof sxPairByIds === "function" ? sxPairByIds(pseudoMeta.sourceIds[0], pseudoMeta.sourceIds[1]) : null;
            const getPartyHoldings = (topicId) => {
                if (!pseudoSources) return null;
                return pseudoSources.map(sp => {
                    const sRatings = sp.ratings || {};
                    const sVal = sRatings[topicId];
                    let num = null;
                    if (typeof sVal === "number") num = sVal;
                    else if (sVal && typeof sVal === "object") {
                        const g = typeof sVal.give === "number" ? sVal.give : null;
                        const r = typeof sVal.receive === "number" ? sVal.receive : null;
                        if (null !== g && null !== r) num = (g + r) / 2;
                        else if (null !== g) num = g;
                        else if (null !== r) num = r;
                        else if (typeof sVal.intensity === "number") num = sVal.intensity;
                    }
                    const col = (null === num || isNaN(num)) ? "rgba(128,128,128,0.25)" : sxInterestColor(num);
                    return { name: sp.name, rating: num, color: col };
                });
            };
            const sxGetPseudoSpokeColors = (topicId, lineColor) => {
                if (!isPseudo || !vt[sxActiveProfile]) return null;
                const rec = vt[sxActiveProfile][topicId];
                if (!rec) return null;
                if (pseudoPair) {
                    // Tapers show the pair's shared appetite (Jason,
                    // 2026-11-24): the lower of the two sources'
                    // appetites per flank -- min, the bottleneck, the
                    // same meaning as every other map. The operation's
                    // own values stay in the stored record, the rings
                    // and the lists; the lines are the appetite layer.
                    // Appetite reads stored-first, leaning as
                    // derivation (the same rule as the pair-tab
                    // tapers). A flank with no appetite on either
                    // side paints neutral -- never the operation's
                    // score, which is not an appetite.
                    const prec = pseudoPair.topicsById ? pseudoPair.topicsById[topicId] : null;
                    const pa = prec && prec.ratings ? prec.ratings.a : null, pb = prec && prec.ratings ? prec.ratings.b : null;
                    const gA = sxPairFlankAppetite(pa, "give"), gB = sxPairFlankAppetite(pb, "give");
                    const rA = sxPairFlankAppetite(pa, "receive"), rB = sxPairFlankAppetite(pb, "receive");
                    const give = null == gA || null == gB ? null : Math.min(gA, gB);
                    const receive = null == rA || null == rB ? null : Math.min(rA, rB);
                    const neutral = sxReadableHex(lineColor || "var(--neutral-line)");
                    const mid = null !== give && null !== receive ? sxInterestColor((give + receive) / 2) : null !== give ? sxInterestColor(give) : null !== receive ? sxInterestColor(receive) : neutral;
                    return {
                        give: null === give ? neutral : sxInterestColor(give),
                        receive: null === receive ? neutral : sxInterestColor(receive),
                        mid: mid,
                        isRated: !0
                    };
                }
                const groupIds = pseudoMeta && Array.isArray(pseudoMeta.sourceIds) ? pseudoMeta.sourceIds : null;
                if (!pseudoPair && groupIds && groupIds.length > 2) {
                    // 3+ sources (Jason, 2026-11-24): the lines still show
                    // intensities -- the shared appetite is the lower of
                    // ALL the sources' appetites per flank, read from
                    // their live records. Same rule, same neutral
                    // fallback; the operation's values never paint as
                    // appetite.
                    const shared = sxGroupSharedAppetite(groupIds, topicId);
                    if (shared) {
                        const neutral = sxReadableHex(lineColor || "var(--neutral-line)");
                        const mid = null !== shared.give && null !== shared.receive ? sxInterestColor((shared.give + shared.receive) / 2) : null !== shared.give ? sxInterestColor(shared.give) : null !== shared.receive ? sxInterestColor(shared.receive) : neutral;
                        return {
                            give: null === shared.give ? neutral : sxInterestColor(shared.give),
                            receive: null === shared.receive ? neutral : sxInterestColor(shared.receive),
                            mid: mid,
                            isRated: !0
                        };
                    }
                }
                if (pseudoOp === "minus") {
                    const gv = typeof rec.give === "number" ? rec.give : (typeof rec.singleValue === "number" ? rec.singleValue : 0);
                    const rv = typeof rec.receive === "number" ? rec.receive : (typeof rec.singleValue === "number" ? rec.singleValue : 0);
                    if (gv <= 0 && rv <= 0) return null;
                    return {
                        give: gv > 0 ? sxInterestColor(-gv) : sxReadableHex(lineColor || "var(--neutral-line)"),
                        receive: rv > 0 ? sxInterestColor(-rv) : sxReadableHex(lineColor || "var(--neutral-line)"),
                        mid: sxInterestColor(-Math.max(gv, rv)),
                        isRated: !0
                    };
                } else {
                    const gv = typeof rec.give === "number" ? rec.give : null;
                    const rv = typeof rec.receive === "number" ? rec.receive : null;
                    if (null == gv && null == rv) return null;
                    const mid = (null != gv && null != rv) ? (gv + rv) / 2 : (null != gv ? gv : rv);
                    return {
                        give: null != gv ? sxInterestColor(gv) : null,
                        receive: null != rv ? sxInterestColor(rv) : null,
                        mid: sxInterestColor(mid),
                        isRated: !0
                    };
                }
            };
            const sxHasSomeRatings = Boolean(!Rt && typeof sxOutlineRatedCounts === "function" && sxOutlineRatedCounts(sxActiveProfile)?.rated > 0);
            for (let t = 0; t < d.branches.length; t++) {
                const e = d.branches[t];
                yield;
                if (scSeg && scCtx.frozenBranches.has(e.entry.branch.name) && scSeg.has(e.entry.catId)) { scSkipped.add(e.entry.branch.name); continue; }
                window.SX.sxNodeTick && window.SX.sxNodeTick();
                const n = e.entry, i = n.branch, a = e.angle, r = n.selected;
                if ($n && !$n.has(n.catId) && !n.topics.some(e => $n.has(e.id))) continue;
                Math.cos(a);
                const o = sxPolarPoint(a, ea.lineStartRadius), o2 = sxPolarPoint(a, ea.spokeStartRadius);
                /* Spoke length carries the category label (Jason
                   2026-12-25): normal font, longer spoke — never
                   enlarged glyphs crowding the nodes. */
                const catFsEst = sxFontSize(1);
                const catNeed = ea.spokeStartRadius + (sxIconRadius(1) || 48) +
                    Za.measure(i.name, catFsEst, "category") + 36;
                const s = Math.max(sxBranchSpokeLength(i), catNeed), l = sxPolarPoint(a, s), c = sxPolarPoint(a, s - (sxIconRadius(1) - 1.5)), dCat = n.catId, h = n.filter, g = sxSpokeSegment(0, o.x, o.y, l.x, l.y, 0), m = sxSpokeSegment(0, o2.x, o2.y, c.x, c.y, 0).d, y = g.labelD, b = sxFilterBucket(dCat), w = [ "node-group" ], x = ln[sxActiveProfileId()];
                ("rated" === Sn ? !sxHasRatedBranchTopic(i, sxActiveProfileId()) : "unrated" === Sn && !sxHasUnratedBranchTopic(i, sxActiveProfileId())) && !r && w.push("is-hidden"), 
                x && x.has(i.name) && !sxIsManualSource(sxActiveProfileId(), dCat) && w.push("import-added");
                const S = i.topics.some(e => {
                    const t = sxResolveTopicId(e);
                    return sxFilterBucket(t) === Pt || u.some(e => e.parentId === t && sxFilterBucket(e.id) === Pt);
                });
                "all" === Pt || b === Pt || S || w.push("is-hidden"), !Tt || String(i.name || "").toLowerCase().includes(Tt) || i.topics.some(e => sxName(e).toLowerCase().includes(Tt)) || w.push("is-dim");
                const $ = null !== Dt && (dCat === Dt || e.topics.some(e => e.topic.id === Dt || e.children.some(e => e.child.id === Dt)));
                Dt && !$ && w.push("is-dim"), Dt && dCat === Dt && w.push("is-preview");
                let E = Math.max(140, .48 * (s - ea.lineStartRadius)) + (t % 2 ? 55 : -35);
                const A = Za.categoryFontSize(i.name, g.labelWidth, E, r);
                /* W1B-5 (M4) enlarged branch labels x2.5 because they read
                   at ~2px on the Sex fit zoom at the spoke-fitted size, and
                   seated them horizontally. Jason ruled 2026-12-12 that
                   branch names follow the midline of their spoke, so the
                   horizontal seat is superseded (rotation restored below);
                   the enlarged size stays for fit-zoom legibility, capped
                   so the measured text fits the spoke segment (ring to the
                   icon's inner edge) and never runs over the icon or back
                   into the centre avatar. Leaf fonts are untouched. */
                let catFs = sxFontSize(1) * A / 23;
                let catTextW = Za.measure(i.name, catFs, "category");
                const catSegLen = Math.max(48, (s - (sxIconRadius(1) || 48)) - ea.spokeStartRadius);
                if (catTextW > catSegLen) {
                    catFs *= catSegLen / catTextW;
                    catTextW = Za.measure(i.name, catFs, "category");
                }
                const catGap = Math.max(22, 6 * Za.measure(" ", catFs, "category"));
                const availSpoke = s - ea.lineStartRadius - (sxIconRadius(1) || 48);
                const maxE = Math.max(20, availSpoke - catTextW - catGap);
                if (E > maxE) E = maxE;
                const catUnderlineW = catTextW;
                const C = sxActiveProfileId(), M = Rt ? null : Qe[C]?.[dCat], I = Rt ? null : null !== sxRollupCategoryFlank(i, C, "give") || null !== sxRollupCategoryFlank(i, C, "receive") || null !== sxRollupCategoryFlank(i, C, "advocacyIntensity") || null !== sxRollupCategoryFlank(i, C, "receptivityIntensity") || null !== sxRollupCategoryFlank(i, C, "givePlacementIntensity") || null !== sxRollupCategoryFlank(i, C, "receivePlacementIntensity") || null !== sxRollupCategoryFlank(i, C, "intensity") ? 1 : null, P = Ne.get(i.name) || sxBranchHanky(i), L = (O = I,
                B = P, Rt ? "var(--green)" : "noCode" === B.key ? Ga.NO_CODE_COLOR : sxReadableHex(B.lineColor || B.color) || Ga.FALLBACK_COLOR), T = Rt ? null : sxRollupCategoryFlank(i, C, "give"), F = Rt ? null : sxRollupCategoryFlank(i, C, "receive"), N = Rt ? "var(--green)" : null === T ? "noCode" === P.key ? Ga.NO_CODE_COLOR : sxReadableHex(P.lineColor || P.color) : sxInterestColor(T), _ = Rt ? "var(--green)" : null === F ? "noCode" === P.key ? Ga.NO_CODE_COLOR : sxReadableHex(P.lineColor || P.color) : sxInterestColor(F), D = Rt || null !== I ? "" : "noCode" === P.key ? "gen1-hanky-line gen1-no-hanky-line no-hanky-code-line" : "gen1-hanky-line" + (P.mixed ? " mixed-hanky-code-line" : ""), R = Rt || null !== I || "noCode" !== P.key && !P.mixed ? "none" : "noCode" === P.key ? "5 7" : "18 12";
                var O, B;
                const sxCatHeatVals = Rt ? [] : [ T, F ].filter(v => null != v && Number.isFinite(+v));
                const sxCatHeat = sxCatHeatVals.length ? sxInterestColor(sxCatHeatVals.reduce((s, v) => s + +v, 0) / sxCatHeatVals.length) : null;
                const sxCatDisc = Rt ? null : sxCategoryInterestDisc(i, C);
                const sxCatAdv = Rt ? null : sxRollupCategoryFlank(i, C, "advocacyIntensity"), sxCatRec = Rt ? null : sxRollupCategoryFlank(i, C, "receptivityIntensity");
                const sxCatGv = Rt ? null : sxRollupCategoryFlank(i, C, "givePlacementIntensity"), sxCatRc = Rt ? null : sxRollupCategoryFlank(i, C, "receivePlacementIntensity");
                // Classic pair topics have no placement intensities: the
                // branch spoke's appetite aggregate is the stored
                // per-flank intensity (cross slider, 2026-11-24), read
                // here so the spoke colours by appetite instead of the
                // leaning aggregate. Unstored falls through to the
                // leaning aggregate, which is the appetite derivation.
                const sxCatGI = Rt ? null : sxRollupCategoryFlank(i, C, "giveIntensity"), sxCatRI = Rt ? null : sxRollupCategoryFlank(i, C, "receiveIntensity");
                // Category name sits on the spoke midline: the glyph
                // centre is halfway from the ring (where the taper
                // starts) to the icon's inner edge, on the ray through
                // the icon. The anchor is the hub-side end of the
                // glyphs on both halves, so it lies half a text-width
                // inward of that centre. Settle reseats this after the
                // icon moves.
                const iconR1 = sxIconRadius(1) || 48, spokeInner = ea.spokeStartRadius, spokeOuter = Math.max(spokeInner + 48, s - iconR1), spokeMid = (spokeInner + spokeOuter) / 2, halfText = catTextW / 2, anchorR = Math.max(spokeInner, Math.min(spokeOuter - Math.min(catTextW, Math.max(8, spokeOuter - spokeInner)), spokeMid - halfText));
                const j = pr.centerX + Math.cos(a) * anchorR, q = pr.centerY + Math.sin(a) * anchorR, H = Math.atan2(l.y - o.y, l.x - o.x), W = Math.cos(H) < 0, U = W ? -g.ux : g.ux, G = j, K = q, rawZ = 180 * H / Math.PI, z = rawZ > 90 ? rawZ - 180 : rawZ < -90 ? rawZ + 180 : rawZ, /* Branch names follow the spoke midline (Jason, 2026-12-12; supersedes the W1B-5 horizontal seat): rotate by the spoke angle, flipped 180 on the left half so text never reads upside-down. The anchor is the hub-side end of the glyphs on both halves (start on the right, end on the left), so glyphs run outward along the spoke from the anchor. The settle engine preserves this rotate and re-pivots it when it reseats the label. */ V = W ? ' text-anchor="end"' : "", Y = sxIconDiameter(1), X = Y / 2, Z = Y / 24, Q = ge[i.name], J = sxPolarPoint(a, s), ee = Q ? HubRenderer.renderIcon(dCat, Y, Q, sxTopicTooltipAttrs(dCat, sxNodeRegistry[dCat], C, { tapFirst: !0 }), sxCatDisc ? sxCatDisc.ring : sxCatHeat || Q.color, J.x, J.y, true, false, null, sxCatDisc) : "", te = k(dCat, M, !Rt && sxHasActiveProfileFlag(dCat, Je), !Rt && sxHasActiveProfileFlag(dCat, et), !Rt && Boolean(tt[C]?.[dCat]?.length), J, g.ux, g.uy), ne = j - 11 * g.ux, ie = q - 11 * g.uy, ae = i.risk ? `<text class="risk-mark" x="${ne.toFixed(2)}" y="${ie.toFixed(2)}" dy="-8" text-anchor="middle" transform="rotate(${z.toFixed(2)} ${ne.toFixed(2)} ${ie.toFixed(2)})" aria-hidden="true">*</text>` : "", re = r ? h.hidden : n.topics.length, oe = X + 20, se = HubRenderer.renderBadges(J.x, J.y, re, dCat, -g.ux, -g.uy, oe, true), le = r ? function(e, t, n, i, a, r) {
                    if (!n) return "";
                    const o = `+${n} more`, s = Math.max(58, 7 * o.length + 16), l = i + s / 2 * Math.abs(a) + 12 * Math.abs(r), c = t + r * l;
                    return `<g class="hidden-count-badge density-count-badge" data-width="${s}" transform="translate(${(e + a * l - s / 2).toFixed(2)} ${(c - 12).toFixed(2)})" role="note" aria-label="${n} more ${1 === n ? "topic" : "topics"} hidden by hypermap density"><rect width="${s}" height="24" rx="7"/><text x="${(s / 2).toFixed(2)}" y="12" text-anchor="middle" dominant-baseline="middle">${o}</text></g>`;
                }(l.x, l.y, n.densityHidden, X, g.ux, g.uy) : "";
                const branchSpokeSvg = SpokeRenderer.renderBranchSpoke(dCat, m, i.name, g.nx, g.ny, o2.x, o2.y, c.x, c.y, sxCatHeat, L, D, null != sxCatAdv ? sxInterestColor(sxCatAdv) : null != sxCatGv ? sxInterestColor(sxCatGv) : null != sxCatGI ? sxInterestColor(sxCatGI) : null === I ? L : N, null != sxCatRec ? sxInterestColor(sxCatRec) : null != sxCatRc ? sxInterestColor(sxCatRc) : null != sxCatRI ? sxInterestColor(sxCatRI) : null === I ? L : _, ("noCode" === P.key ? Ga.FALLBACK_COLOR : P.lineColor || P.color || Ga.FALLBACK_COLOR), "noCode" === P.key, null !== I || null != sxCatAdv || null != sxCatRec || null != sxCatGv || null != sxCatRc || null != sxCatGI || null != sxCatRI, p, SpokeGeometry.buildBaseCircle(pr.centerX, pr.centerY, gen1SpokeBaseRadius()), sxIconDiameter(1));
                v += `<g class="${w.join(" ")} gen1-line-group" data-layout-key="${dCat}" data-layout-x="${J.x.toFixed(2)}" data-layout-y="${J.y.toFixed(2)}" data-icon-distance-override="${g.labelWidth.toFixed(2)}" data-rated="${null === I ? "false" : "true"}" style="--profile-color:${f};--family-color:${sxCatHeat || (Q && Q.color) || Ga.FALLBACK_COLOR};--gen1-line-color:${sxCatHeat || L};--gen1-line-dash:${R}">${branchSpokeSvg}${sxCatHeat ? `<path class="branch-heat" d="${m}" fill="none" stroke="${sxCatHeat}" stroke-width="4" vector-effect="non-scaling-stroke" stroke-linecap="round" pointer-events="none"/>` : ""}${ee}${te}${ae}${se}${le}<path id="p-${dCat}" d="${y}" fill="none" stroke="transparent"/><line class="node-label-underline" style="stroke:${f}" data-offset="0" x1="${j.toFixed(2)}" y1="${q.toFixed(2)}" x2="${(j + g.ux * catUnderlineW).toFixed(2)}" y2="${(q + g.uy * catUnderlineW).toFixed(2)}"/><text class="category-label" data-id="${dCat}" data-path-id="p-${dCat}" data-label-offset="${E}" ${sxTopicTooltipAttrs(dCat, sxNodeRegistry[dCat], C)} tabindex="0" role="button" aria-expanded="${r}" aria-label="${sxEscapeHtmlText(i.name)}${i.risk ? ", higher-risk practice requiring specialized knowledge and explicit negotiation" : ""}${x && x.has(i.name) ? ", contains newly imported additions" : ""}. ${r ? `${h.mode} children shown; press Enter to collapse` : `Children hidden; press Enter to expand with ${h.mode} children`}; press Shift Enter for description and markers." style="font-size:${catFs.toFixed(2)}px" x="${G.toFixed(2)}" y="${K.toFixed(2)}" dominant-baseline="middle"${V} transform="rotate(${z.toFixed(2)} ${G.toFixed(2)} ${K.toFixed(2)})">${sxEscapeHtmlText(i.name)}</text></g>`;
                for (let sxTi = 0; sxTi < e.topics.length; sxTi++) {
                    const t = e.topics[sxTi];
                    if (performance.now() - sxBootSlice >= 40) { yield; sxBootSlice = performance.now(); }
                    window.SX.sxNodeTick && window.SX.sxNodeTick();
                    const n = t.topic, a = n.label, r = n.id, o = Boolean(n.isSubcategory);
                    if ($n && !$n.has(r)) continue;
                    t.angle;
                    const s = t.cloudAngle, c = t.cloudRadius || e.topicCloudRadius, u = Za.topicSpokeEstimate(a, c), p = u.fontSize;
                    let h = u.spokeLength;
                    const hubRadius1 = sxIconRadius(1);
                    const leafRadius2 = sxIconRadius(2);
                    if (o) {
                        const e = hubRadius1 + leafRadius2 + 96;
                        h = Math.max(h, e, sxSpokeBase(t.cloudCount, 1)), h = Za.hubSpokeLength(a, p, h, hubRadius1, leafRadius2);
                    }
                    // Per-subcategory length override (Build
                    // 2026-10-20_0023): the multiplier is applied to the
                    // drawn length here, where the spoke endpoint is
                    // finalized; subcatOverrides is keyed by topic label.
                    // The shipped defaults carry the tuned lengths, so
                    // the stock layout draws the same lengths the
                    // collision estimate already assumed.
                    if (o) h = applyLengthOverride(h, a, mn.subcatOverrides);
                    // Per-kink length override (Build 2026-10-19_0255):
                    // applied here, where the spoke endpoint is
                    // finalized; kinkOverrides is keyed by topic id and
                    // defaults to {} so the stock layout is unchanged.
                    if (!o) h = applyLengthOverride(h, r, mn.kinkOverrides);
                    const fsEst = sxFontSize(2) * 14 / 17;
                    const textWEst = Za.measure(a, fsEst, "topic");
                    const gapEst = Math.max(18, 6 * Za.measure(" ", fsEst, "topic"));
                    const minReqSpoke = hubRadius1 + leafRadius2 + textWEst + gapEst + 28;
                    if (h < minReqSpoke) h = minReqSpoke;
                    const g = l.x + Math.cos(s) * h, m = l.y + Math.sin(s) * h, y = sxStraightSpoke(l.x, l.y, g, m, hubRadius1), b = Math.max(12, Math.min(17, Za.fittedSize(a, y.labelWidth, void 0))), w = y.labelD, x = o ? "all" : sxFilterBucket(r);
                    const E = [ "node-group" ];
                    o && E.push("subcategory-node");
                    const D = sxActiveProfileId();
                    const R = Rt ? null : o ? function(e, t) {
                        return sxClampWeightedAverage((e?.topics || []).map(sxResolveTopicId), t, e => sxAverageKnownPoles(e, t));
                    }(n.group, D) : sxAverageKnownPoles(r, D);
                    const A = cn[D], C = dn[D];
                    o || Rt || !sxComparisonActive() && !sxActiveGroupRecord() || !sxHasActiveProfileFlag(r, Je) || E.push("is-fantasy-only"), o || Rt || !sxComparisonActive() && !sxActiveGroupRecord() || !sxHasActiveProfileFlag(r, et) || E.push("is-already-tried"), 
                    !o && A && A.has(r) && !sxIsManualSource(D, r) && E.push("import-updated"), !o && C && C.has(r) && !sxIsManualSource(D, r) && E.push("import-newest");
                    const M = n.allImported.some(e => sxFilterBucket(e.id) === Pt);
                    "all" === Pt || o || x === Pt || M || E.push("is-hidden"), !Tt || String(a || "").toLowerCase().includes(Tt) || String(i.name || "").toLowerCase().includes(Tt) || n.allImported.some(e => String(e.label || "").toLowerCase().includes(Tt)) || E.push("is-dim");
                    if (sxIsBranchLimited(r, D)) E.push("is-hidden");
                    o && n.unratedHub && E.push("is-unrated"); /* DIMFIX F2 (was HUB-BACKBONE W4): the dim reads the F1 rating-presence flag, not the Net-filtered allImported list; the dedicated class (never is-dim) keeps selection/focus precedence clean */
                    !o && !Rt && (sxActiveGroupRecord() ? !sxTopicKnownInOpenGroup(r) : (sxHasSomeRatings && null === R)) && E.push("is-unrated");
                    const I = null !== Dt && (r === Dt || dCat === Dt || t.children.some(e => e.child.id === Dt));
                    Dt && !I && E.push("is-dim"), Dt && r === Dt && E.push("is-preview");
                    const P = Za.topicLabelOffset(y.routedLength, y.labelOffset, t.cloudIndex), L = y.ux < 0, T = L ? `pr-${r}` : `p-${r}`;
                    const hubR2 = sxIconRadius(1);
                    const iconR2 = sxIconRadius(2);
                    let fs2 = (sxFontSize(2) * b / 17);
                    let textW2 = Za.measure(a, fs2, "topic");
                    let renderedW2 = textW2 - 6 * Math.max(0, a.length - 1);
                    const maxSpan2 = Math.max(10, y.routedLength - hubR2 - iconR2 - 28);
                    if (renderedW2 > maxSpan2) {
                        const fitScale2 = Math.min(1, maxSpan2 / Math.max(1, renderedW2));
                        fs2 = Math.max(9, fs2 * fitScale2);
                        textW2 = Za.measure(a, fs2, "topic");
                        renderedW2 = textW2 - 6 * Math.max(0, a.length - 1);
                    }
                    let F, N;
                    // CENTRED LABEL (2026-11-25): the label's centre
                    // sits at the spoke's midpoint (half the routed
                    // length from the hub to the icon) — its position
                    // along the spoke, not its orientation, is what
                    // changed. Rendered width = measured width minus
                    // the halo (6 per character gap) the render does
                    // not draw.
                    const centred2 = LabelRenderer.computeCenteredOffset(y.routedLength, renderedW2, hubR2, iconR2, L);
                    F = centred2.offset;
                    N = centred2.anchor;
                    const sxRevPath = L ? `<path id="pr-${r}" class="concept-path" d="${y.reverseD}" fill="none" stroke="transparent"/>` : "", O = o || Rt ? null : Qe[D]?.[r], B = o ? sxHubIcon(a, i.name) : sxTopicIcon(a, i.name), j = o || Rt ? null : sxDecodeTopicStance(r, D), q = o && !Rt ? sxRollupSubcategory(n.group, D, "give", r) : null, H = o && !Rt ? sxRollupSubcategory(n.group, D, "receive", r) : null;
                    const shape2 = sxWidgetConfig(r, D);
                    const isTriple2 = Boolean(shape2 && shape2.keys && shape2.keys.length === 3);
                    let W, U, midVal2 = null, midKnown2 = !1;
                    if (isTriple2 && j) {
                        const k0 = shape2.keys[0], k1 = shape2.keys[1], k2 = shape2.keys[2];
                        W = j[k0 + "Known"] ? j[k0] : null;
                        midKnown2 = Boolean(j[k1 + "Known"]);
                        midVal2 = midKnown2 ? j[k1] : null;
                        U = j[k2 + "Known"] ? j[k2] : null;
                    } else {
                        W = j && j.giveKnown ? j.give : q;
                        U = j && j.receiveKnown ? j.receive : H;
                    }
                    const G = o ? Q.color : Rt ? "var(--green)" : null === R ? sxReadableHex(B.lineColor) : sxInterestColor(R), K = Rt ? "var(--green)" : null === W ? sxReadableHex(B.lineColor) : sxInterestColor(W), z = Rt ? "var(--green)" : null === U ? sxReadableHex(B.lineColor) : sxInterestColor(U);
                    const midColor2 = isTriple2 && midKnown2 ? sxInterestColor(midVal2) : (K || z || B.lineColor);
                    const sxIconInterest = !Rt && !isPseudo && !sxPairTapers && !getPartyHoldings(r) ? (o ? sxSubInterestDisc(n.group, D, r) : sxDiscFor(j, shape2)) : null;
                    const V = y.icon.x, Y = y.icon.y, X = n.allImported, Z = n.topicFilter, J = on.has(r), ee = o ? sxTopicTooltipAttrs(r, sxNodeRegistry[r], D, { tapFirst: !0 }) : sxTooltipAttrs(a, sxIconHoverText(sxNodeRegistry[r], B, R, {
                        key: B.hankyKey
                    }, O), sxTrimRatingPrefixText(r, D), { tapFirst: !0 }), te = sxIconDiameter(2), ne = te / 2, ie = te / 6, ae = te / 24, re = HubRenderer.renderIcon(r, te, B, ee, sxIconInterest ? sxIconInterest.ring : B.color, V, Y, false, o, getPartyHoldings(r), sxIconInterest), oe = o ? "" : k(r, O, !Rt && sxHasActiveProfileFlag(r, Je), !Rt && sxHasActiveProfileFlag(r, et), !Rt && Boolean(tt[D]?.[r]?.length), y.icon, y.ux, y.uy), se = J ? Z.hidden : X.length || (o ? n.group.topics.length : 0), /* HUB-BACKBONE badge: a wholly-unrated collapsed hub wears +N with N = its TOTAL topic count (owner ruling 2026-10-23); expanded and partially-rated hubs keep today's counts; plain topics unchanged */ le = HubRenderer.renderBadges(y.icon.x, y.icon.y, se, r, y.ux, y.uy, ne + 20), ce = X.length ? ` aria-expanded="${J}"` : "", de = X.length ? `${J ? "Topics shown" : "Topics hidden"}; press Enter to ${J ? "collapse" : "expand"}. ` : "", sxFl = isPseudo ? sxGetPseudoSpokeColors(r, B ? B.lineColor : null) : (sxPairTapers ? sxPairTapers(r) : null), sxPlC2 = sxFl ? null : sxPlacementFlankColors(j), sxPlS2 = sxFl ? null : sxSubPlacementFlankColors(o ? n.group : null, D, r), peTr = Ga.trimToIcons(l.x, l.y, V, Y, sxIconRadius(1), sxIconRadius(2)), peT = `M ${peTr.sx0.toFixed(2)} ${peTr.sy0.toFixed(2)} L ${peTr.sx1.toFixed(2)} ${peTr.sy1.toFixed(2)}`, ue = o ? renderKinkLine(l.x, l.y, V, Y, B.hankyKey, Rt ? "var(--green)" : null != R ? sxInterestColor(R) : sxReadableHex(B.lineColor), sxFl ? sxFl.give : sxPlS2 ? sxPlS2.give : Rt || null !== q ? K : null, sxFl ? sxFl.receive : sxPlS2 ? sxPlS2.receive : Rt || null !== H ? z : null, sxFl ? !0 : null !== R, t.cloudCount, r, a, D, pr.categoryIcon, pr.subcategoryIcon, sxIconDiameter(1), sxIconDiameter(2), 2) : renderKinkLine(l.x, l.y, V, Y, B.hankyKey, Rt ? "var(--green)" : (sxFl && sxFl.mid ? sxFl.mid : midColor2), sxFl ? sxFl.give : sxPlC2 ? sxPlC2.give : Rt || (isTriple2 ? j && j[shape2.keys[0] + "Known"] : j && j.giveKnown) ? K : null, sxFl ? sxFl.receive : sxPlC2 ? sxPlC2.receive : Rt || (isTriple2 ? j && j[shape2.keys[2] + "Known"] : j && j.receiveKnown) ? z : null, sxFl ? !0 : null !== R, t.cloudCount, r, a, D, pr.categoryIcon, 48, sxIconDiameter(1), sxIconDiameter(2), 2), pe = o ? "" : `<g class="second-gen-rating-controls-only">${SpokeRenderer.renderTopicSpoke(r, peT, a, y.nx, y.ny, l.x, l.y, V, Y, true, pr.topicIcon, G, true, "", null, null, null, false, true, h.length, null, sxIconDiameter(2), 2)}</g>`, he = o ? "map-label concept-path-label subcategory-label" : "map-label concept-path-label hanky-topic-label", ge = o ? `${sxEscapeHtmlText(a)} subcategory. ${de}` : `${sxEscapeHtmlText(a)}. ${de}Press Shift Enter for description and markers.`;
                    v += `<g class="${E.join(" ")}" data-layout-key="${r}" data-layout-x="${V.toFixed(2)}" data-layout-y="${Y.toFixed(2)}" data-has-visible-children="${t.children.length ? "true" : "false"}" data-hanky-color="${B.hankyKey}" data-rated="${null === R && !(o && !Rt && (null !== sxRollupSubcategory(n.group, D, "advocacyIntensity", r) || null !== sxRollupSubcategory(n.group, D, "receptivityIntensity", r) || null !== sxRollupSubcategory(n.group, D, "givePlacementIntensity", r) || null !== sxRollupSubcategory(n.group, D, "receivePlacementIntensity", r) || null !== sxRollupSubcategory(n.group, D, "intensity", r))) ? "false" : "true"}" style="--profile-color:${f};--family-color:${o ? Q.color : B.color};--hanky-color:${B.labelColor};--hanky-label-stroke:${B.labelStroke}">${ue}${pe}${re}${oe}${le}<path id="p-${r}" class="concept-path" d="${w}" fill="none" stroke="transparent"/>${sxRevPath}<text class="${he}" data-topic-id="${r}" data-id="${r}" data-path-id="p-${r}" data-label-offset="${F.toFixed(2)}" ${sxTopicTooltipAttrs(r, sxNodeRegistry[r], D)} tabindex="0" role="button"${ce} aria-label="${ge}" style="font-size:${fs2.toFixed(2)}px" dominant-baseline="middle" xml:space="preserve"><textPath href="#${T}" xlink:href="#${T}" startOffset="${F.toFixed(2)}"${N}${centred2.textLengthAttr}>${sxEscapeHtmlText(a)}</textPath></text></g>`,
                    t.children.forEach(e => {
                        window.SX.sxNodeTick && window.SX.sxNodeTick();
                        // Per-kink length override for subcategory
                        // children (Build 2026-10-19_0255, same fix as
                        // the gen-2 draw above): the child's drawn
                        // radius scales by this multiplier.
                        var _childKinkMul = applyLengthOverride(1, e.child && e.child.id, mn.kinkOverrides);
                        const n = e.child, o = Boolean(n.isStaticTopic), s = o ? e.cloudAngle : e.angle, l = o ? (function() {
                            let r = (e.cloudRadius || t.childCloudRadius || 270) * _childKinkMul;
                            // LABEL CLEARANCE AT PAINT (repair,
                            // 2026-11-01): a static child's label is
                            // measured at the standard unit U (22 x fontScale) from
                            // cloudLabel's offset along this spoke,
                            // with no fitted-size shrink, so a child
                            // spoke shorter than hub clearance +
                            // label + icon seats the label under
                            // the hub icon or under the child's own
                            // icon (the impinging labels of the
                            // 2026-11-01 inspection). When the
                            // spoke is too short for its label,
                            // extend THIS child's drawn radius to
                            // the clearance length; longer spokes
                            // are untouched and no other node's
                            // geometry moves.
                            r = sxLabelClearance(r, n.label);
                            return {
                                x: V + Math.cos(s) * r,
                                y: Y + Math.sin(s) * r
                            };
                        })() : sxPolarPoint(s, sxDepthRadius(3) + 1700), c = function(e, t, n = 0) {
                            return Za.adaptivePlacement(e, t, n);
                        }(e, 3, Math.hypot(V - pr.centerX, Y - pr.centerY)), u = !o && Number.isFinite(Number(bt[n.id])) ? Number(bt[n.id]) : 0, p = o ? sxStraightSpoke(V, Y, l.x, l.y, pr.subcategoryIcon / 2) : function(e, t, n, i, a, r, o, s = 35, l = !1, c = null, d = null, u = 0, p = .32) {
                            const h = sxPolarPoint(r, Math.hypot(n - pr.centerX, i - pr.centerY)), g = Math.max(1, Math.hypot(h.x - e, h.y - t)), m = (h.x - e) / g, f = (h.y - t) / g, y = -f, b = m, v = `M ${e.toFixed(2)} ${t.toFixed(2)} L ${h.x.toFixed(2)} ${h.y.toFixed(2)}`, w = `M ${h.x.toFixed(2)} ${h.y.toFixed(2)} L ${e.toFixed(2)} ${t.toFixed(2)}`, k = g, x = sxPointAtDistance(e, t, m, f, k), S = Number.isFinite(c) ? c : Math.max(38, s + 12), $ = Math.min(.42 * k, S), E = Za.curveLabel(k, d, p), A = x($), C = E.labelOffset, M = x(.28 * k), I = x(.72 * k);
                            return {
                                d: v,
                                labelD: v,
                                reverseD: w,
                                routedLength: k,
                                labelWidth: E.labelWidth,
                                labelOffset: C,
                                icon: A,
                                ux: m,
                                uy: f,
                                nx: y,
                                ny: b,
                                c1: M,
                                c2: I,
                                bend: 0,
                                pointAtDistance: x
                            };
                        }(V, Y, l.x, l.y, 0, s, sxDepthRadius(3), pr.importedIcon / 2 + 10, e.curve, 270, c.offset, u, c.limit), h = p.ux < 0, g = h ? `pr-${n.id}` : `p-${n.id}`;
                        let fs3 = sxFontSize(3);
                        let textW3 = Za.measure(n.label, fs3, "topic");
                        let renderedW3 = textW3 - 6 * Math.max(0, n.label.length - 1);
                        const hubR3 = sxIconRadius(2);
                        const iconR3 = sxIconRadius(3);
                        const maxSpan3 = Math.max(10, p.routedLength - hubR3 - iconR3 - 28);
                        if (renderedW3 > maxSpan3) {
                            const fitScale3 = Math.min(1, maxSpan3 / Math.max(1, renderedW3));
                            fs3 = Math.max(9, fs3 * fitScale3);
                            textW3 = Za.measure(n.label, fs3, "topic");
                            renderedW3 = textW3 - 6 * Math.max(0, n.label.length - 1);
                        }
                        let m, y;
                        // CENTRED LABEL (2026-11-25): same as the
                        // cloud-topics loop above — the label's centre
                        // sits at the spoke's midpoint.
                        const centred3 = LabelRenderer.computeCenteredOffset(p.routedLength, renderedW3, hubR3, iconR3, h);
                        m = centred3.offset;
                        y = centred3.anchor;
                        const b = h ? `<path id="pr-${n.id}" class="concept-path" d="${p.reverseD}" fill="none" stroke="transparent"/>` : "", w = Rt ? null : sxAverageKnownPoles(n.id, D), x = Rt ? null : Qe[D]?.[n.id], S = Rt ? null : sxDecodeTopicStance(n.id, D), $ = sxHankyStyle(n.label, i.name);
                        const shape3 = sxWidgetConfig(n.id, D);
                        const isTriple3 = Boolean(shape3 && shape3.keys && shape3.keys.length === 3);
                        let E, A, midVal3 = null, midKnown3 = !1;
                        if (isTriple3 && S) {
                            const k0 = shape3.keys[0], k1 = shape3.keys[1], k2 = shape3.keys[2];
                            E = S[k0 + "Known"] ? S[k0] : null;
                            midKnown3 = Boolean(S[k1 + "Known"]);
                            midVal3 = midKnown3 ? S[k1] : null;
                            A = S[k2 + "Known"] ? S[k2] : null;
                        } else {
                            E = S && S.giveKnown ? S.give : null;
                            A = S && S.receiveKnown ? S.receive : null;
                        }
                        const M = Rt ? "var(--green)" : null === E ? sxReadableHex($.lineColor) : sxInterestColor(E), I = Rt ? "var(--green)" : null === A ? sxReadableHex($.lineColor) : sxInterestColor(A), P = Rt ? "var(--green)" : null === w ? sxReadableHex($.lineColor) : sxInterestColor(w), L = sxTopicIcon(n.label, i.name), T = sxIconDiameter(3), F = T / 2, N = p.icon.x, _ = p.icon.y, R = Boolean(Tt && (String(n.label || "").toLowerCase().includes(Tt) || String(a || "").toLowerCase().includes(Tt) || String(i.name || "").toLowerCase().includes(Tt))), O = [ "node-group", o ? "subcategory-topic" : "imported-child" ];
                        !Rt && (sxComparisonActive() || sxActiveGroupRecord()) && sxHasActiveProfileFlag(n.id, Je) && O.push("is-fantasy-only"), !Rt && (sxComparisonActive() || sxActiveGroupRecord()) && sxHasActiveProfileFlag(n.id, et) && O.push("is-already-tried"), 
                        C && C.has(n.id) && !sxIsManualSource(sxActiveProfileId(), n.id) && O.push("import-newest"), "all" !== Pt && sxFilterBucket(n.id) !== Pt && O.push("is-hidden"), 
                        sxIsBranchLimited(n.id, D) && O.push("is-hidden"),
                        Tt && !R && O.push("is-dim"), !Rt && (sxActiveGroupRecord() ? !sxTopicKnownInOpenGroup(n.id) : (sxHasSomeRatings && null === w)) && O.push("is-unrated");
                        const B = null !== Dt && (n.id === Dt || r === Dt || dCat === Dt);
                        Dt && !B && O.push("is-dim"), Dt && n.id === Dt && O.push("is-preview");
                        const midColor3 = isTriple3 && midKnown3 ? sxInterestColor(midVal3) : $.lineColor;
                        const j = !o && Boolean(sxFindPeerImportNode(n.id)) ? ` Tap to adopt it into ${wt[sxActiveProfileId()] || "the active profile"} unrated, then use the normal give and receive controls.` : "";
                        const sxIconInterest3 = !Rt && !isPseudo && !sxPairTapers && !getPartyHoldings(n.id) ? sxDiscFor(S, shape3) : null;
                        const q = HubRenderer.renderIcon(n.id, T, L, sxTooltipAttrs(n.label, sxIconHoverText(n, L, w, $, x), sxTrimRatingPrefixText(n.id, D), { tapFirst: !0 }), sxIconInterest3 ? sxIconInterest3.ring : L.color, N, _, false, false, getPartyHoldings(n.id), sxIconInterest3);
                        const H = k(n.id, x, !Rt && sxHasActiveProfileFlag(n.id, Je), !Rt && sxHasActiveProfileFlag(n.id, et), !Rt && Boolean(tt[D]?.[n.id]?.length), p.icon, p.ux, p.uy), sxFl = isPseudo ? sxGetPseudoSpokeColors(n.id, $.lineColor) : (sxPairTapers ? sxPairTapers(n.id) : null), sxPlC3 = sxFl ? null : sxPlacementFlankColors(S), pTr = Ga.trimToIcons(V, Y, o ? N : l.x, o ? _ : l.y, sxIconRadius(2), sxIconRadius(3)), pT = `M ${pTr.sx0.toFixed(2)} ${pTr.sy0.toFixed(2)} L ${pTr.sx1.toFixed(2)} ${pTr.sy1.toFixed(2)}`, W = o ? renderKinkLine(V, Y, N, _, $.key, sxFl && sxFl.mid ? sxFl.mid : midColor3, sxFl ? sxFl.give : sxPlC3 ? sxPlC3.give : Rt || (isTriple3 ? S && S[shape3.keys[0] + "Known"] : S && S.giveKnown) ? M : null, sxFl ? sxFl.receive : sxPlC3 ? sxPlC3.receive : Rt || (isTriple3 ? S && S[shape3.keys[2] + "Known"] : S && S.receiveKnown) ? I : null, sxFl ? !0 : null !== w, e.cloudCount, n.id, n.label, D, pr.subcategoryIcon, 48, sxIconDiameter(2), sxIconDiameter(3), 3) : "", U = o ? `<g class="second-gen-rating-controls-only">${SpokeRenderer.renderTopicSpoke(n.id, pT, n.label, p.nx, p.ny, V, Y, N, _, true, pr.topicIcon, P, true, "", null, null, null, false, true, h.length, null, sxIconDiameter(3), 3)}</g>` : SpokeRenderer.renderTopicSpoke(n.id, pT, n.label, p.nx, p.ny, V, Y, l.x, l.y, false, pr.importedIcon, P, true, null === w && "noCode" === $.key ? "no-hanky-code-line" : "", null, null, $.lineColor, "noCode" === $.key, null !== w, h.length, SpokeGeometry.buildBaseCircle(V, Y, sxIconRadius(2)), sxIconDiameter(3), 3), G = o ? `${sxEscapeHtmlText(n.label)} in ${sxEscapeHtmlText(a)}. Press Shift Enter for description and markers.` : `${sxEscapeHtmlText(n.label)}, imported under ${sxEscapeHtmlText(a)}.${sxEscapeHtmlText(j)} Press Shift Enter for description and markers.`;
                        v += `<g class="${O.join(" ")}" data-layout-key="${n.id}" data-layout-x="${N.toFixed(2)}" data-layout-y="${_.toFixed(2)}" data-rated="${null === w && !(S && (S.advocacyIntensityKnown || S.receptivityIntensityKnown || S.givePlacementIntensityKnown || S.receivePlacementIntensityKnown || S.intensityKnown || S.polesKnown || S.lineKnown)) ? "false" : "true"}" style="--profile-color:${f};--family-color:${Q.color}">${W}${U}${q}${H}<path id="p-${n.id}" class="concept-path" d="${p.labelD}" fill="none" stroke="transparent"/>${b}<text class="map-label concept-path-label${o ? " hanky-topic-label" : ""}" data-topic-id="${n.id}" data-id="${n.id}" data-path-id="p-${n.id}" data-label-offset="${m.toFixed(2)}" ${sxTopicTooltipAttrs(n.id, n, D)} tabindex="0" role="button" aria-label="${G}" style="font-size:${fs3.toFixed(2)}px" dominant-baseline="middle" xml:space="preserve"><textPath href="#${g}" xlink:href="#${g}" startOffset="${m.toFixed(2)}"${y}${centred3.textLengthAttr}>${sxEscapeHtmlText(n.label)}</textPath></text></g>`;
                    });
                }
            }
            n(In, v);
            window.SX.sxLoad && window.SX.sxLoad(90 /* F5 checkpoint contract (at __sxProgressWidget in index.html): displayed band value — markup injected */);
