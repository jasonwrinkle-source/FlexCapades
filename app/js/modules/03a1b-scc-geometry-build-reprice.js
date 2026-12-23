        // ---- Geometry build: derive SCC v2 segments from the solved tree ----
        // Mirrors Ar's draw path (topicSpokeEstimate + hub adjustments
        // + override multipliers; children ride their subcategory hub,
        // at Ar's label-clearance-extended radius). SCC DESIGN (owner's
        // ruling, 2026-10-23 + 2026-10-27; capsule-inversion correction
        // 2026-11-02; BAND-SHRINK redefinition, ruled 2026-11-02,
        // Jason - "the band shrinks to fit the letters; the 44 shrinks
        // to 22": the capsule definition CHANGES from centre line
        // ± one font size to centre line ± HALF a font size, so the
        // priced band (2 x hw = F) equals the painted midline stroke
        // (22 * font scale) exactly: ONE
        // capsule per spoke - the capsule S is the
        // PADDLE: centre line ± half a font size, from the label's inward
        // radius minus half a font size out PAST the end of the longest
        // slider (the paint's slider-end geometry, plus a little); and
        // a thin LINE back toward the branching point - for centre
        // spokes, back to the centre disc's RIM, never impinging on
        // the centre. The capsule prices what crosses the paddle out
        // where the sliders are; the inner line stretch prices the run
        // back toward the branching point. See finishTopic.
        function sxLabelClearance(radius, label, fontSize, iconR) {
            let r = radius;
            try {
                const fs = null == fontSize ? sxFontSize(3) : fontSize,
                      tabW = 5 * Za.measure(" ", fs, "topic"),
                      textW = Za.measure(label || "", fs) + tabW,
                      icon = null == iconR ? sxIconRadius(3) : iconR,
                      gap = Math.max(18, 6 * Za.measure(" ", fs, "topic"));
                const hub = typeof sxIconRadius === "function" ? sxIconRadius(2) : 88;
                for (let pass = 0; pass < 3; pass++) {
                    const need = hub + textW + icon + gap + 36;
                    if (!(Number.isFinite(need) && need > r)) break;
                    r = need;
                }
            } catch (_) { window.SX.sxErrLog("03a1-midline-energy:698", _); }
            return r;
        }
        function sxSccBuild(d) {
            const inn = sxSccInputs(d.branches), F = inn.F, iconR = inn.iconR[2], tagM = depth => inn.tagScale[depth], prof = inn.prof, geo = {
                F: F,
                Fmax: Math.max(inn.fontSize[1], inn.fontSize[2], inn.fontSize[3]),
                topics: [],
                spokes: [],
                movers: [],
                connSpoke: -1,
                t8: -1
            }, tagCache = new Map;
            const tagW = (id, depth) => {
                const key = id + "@" + depth;
                if (tagCache.has(key)) return tagCache.get(key);
                const g = sxWidgetConfig(id, prof);
                const w = g.single ? Za.controlTagWidth(g.labels[0], "single") * tagM(depth) : Math.max(...g.labels.map(x => Za.controlTagWidth(x, "pair") * tagM(depth)));
                return tagCache.set(key, w), w;
            };
            const pt = (x, y) => ({ x: x, y: y });
            const sxLabelLen = (txt, Fd) => {
                const n = Math.max(0, txt.length - 1), f = null == Fd ? F : Fd;
                return Math.max(0, Za.measure(txt, f, "topic") - (6 + .00948 * f) * n - .175);
            };
            d.branches.forEach((br, bi) => {
                const anchor = inn.branch[bi].anchor, cloud = br.entry.branch.name, fan = {
                    refAng: br.angle,
                    members: []
                };
                // Centre spoke line: from the centre disc's RIM out
                // to the branch anchor - never from the centre point
                // itself (the centre is never impinged; capsule-
                // inversion correction 2026-11-02). The rim is the
                // paint's own gen-1 spoke start (gen1SpokeBaseRadius:
                // the centre ring's outer edge, where Ar starts every
                // gen-1 spoke path), guarded to pr.centerRadius if
                // that helper is ever unavailable.
                const rimR = inn.rim, rimDx = anchor.x - pr.centerX, rimDy = anchor.y - pr.centerY, rimL = Math.hypot(rimDx, rimDy), rimStart = rimL > 1e-9 ? pt(pr.centerX + rimDx / rimL * Math.min(rimR, rimL), pr.centerY + rimDy / rimL * Math.min(rimR, rimL)) : pt(pr.centerX, pr.centerY);
                const catNodeId = (typeof catId === "function" ? (function(){ try { return catId(cloud); } catch(_){ return cloud; } })() : cloud);
                geo.spokes.push({
                    seg: [ rimStart, pt(anchor.x, anchor.y) ],
                    bb: null,
                    cloud: cloud,
                    kind: "center",
                    depth: 1,
                    gen: 1,
                    nodeId: catNodeId,
                    entry: null
                });
                if ("Connection & aftercare" === cloud) geo.connSpoke = geo.spokes.length - 1;
                (br.topics || []).forEach(item => {
                    const rec = item.topic, label = rec.label, isSub = !!rec.isSubcategory;
                    const drawH = w => {
                        const u = Za.topicSpokeEstimate(label, w || br.topicCloudRadius);
                        let h = u.spokeLength;
                        if (isSub) {
                            const hubR1 = typeof sxIconRadius === "function" ? sxIconRadius(1) : pr.categoryIcon / 2;
                            const hubR2 = typeof sxIconRadius === "function" ? sxIconRadius(2) : pr.subcategoryIcon / 2;
                            h = Math.max(h, hubR1 + hubR2 + 96, sxSpokeBase(item.cloudCount, 1)), h = Za.hubSpokeLength(label, u.fontSize, h, hubR1, hubR2);
                            let ov = mn.nodeOverrides && (mn.nodeOverrides[rec.id] || mn.nodeOverrides[label]);
                            if (!ov && mn.subcatOverrides) ov = mn.subcatOverrides[label];
                            if (ov && typeof ov.length === "number" && ov.length > 0) h *= ov.length;
                        } else {
                            let ov = mn.nodeOverrides && (mn.nodeOverrides[rec.id] || mn.nodeOverrides[label]);
                            if (!ov && mn.kinkOverrides) ov = mn.kinkOverrides[rec.id];
                            if (ov && typeof ov.length === "number" && ov.length > 0) h *= ov.length;
                        }
                        return h;
                    };
                    const mulOf = () => {
                        if (mn.nodeOverrides) {
                            const no = isSub ? (mn.nodeOverrides[rec.id] || mn.nodeOverrides[label]) : mn.nodeOverrides[rec.id];
                            if (no && typeof no.length === "number" && no.length > 0) return no.length;
                        }
                        const ov = isSub ? mn.subcatOverrides && mn.subcatOverrides[label] : mn.kinkOverrides && mn.kinkOverrides[rec.id];
                        return ov && typeof ov.length === "number" && ov.length > 0 ? ov.length : 1;
                    };
                    const entry = {
                        kind: isSub ? "sub" : "topic",
                        item: item,
                        rec: rec,
                        cloud: cloud,
                        subcloud: isSub ? label : null,
                        branchEntry: br,
                        anchor: anchor,
                        fan: fan,
                        drawH: drawH,
                        mul: mulOf(),
                        depth: isSub ? 2 : (item.depth || 2),
                        gen: isSub ? 2 : (item.depth || 2),
                        nodeId: rec.id || label,
                        node: null,
                        hubEntry: null,
                        children: [],
                        spokeIx: -1
                    };
                    if (isSub) {
                        const subNodeId = rec.id || (typeof sxResolveSubcategoryId === "function" ? (function(){ try { return sxResolveSubcategoryId(cloud, label); } catch(_){ return label; } })() : label);
                        geo.spokes.push({
                            seg: null,
                            bb: null,
                            cloud: cloud,
                            subcloud: label,
                            kind: "sub",
                            depth: 2,
                            gen: 2,
                            nodeId: subNodeId,
                            entry: entry
                        });
                        entry.spokeIx = geo.spokes.length - 1;
                    } else {
                        entry.topicIx = geo.topics.length;
                        geo.topics.push(entry);
                        if ("t0008" === rec.id) geo.t8 = entry.topicIx;
                    }
                    fan.members.push(entry);
                    if (isSub) (item.children || []).forEach(wrap => {
                        const crec = wrap.child;
                        if (!crec || !crec.isStaticTopic) return;
                        const cmul = (() => {
                            if (mn.nodeOverrides) {
                                const no = mn.nodeOverrides[crec.id];
                                if (no && typeof no.length === "number" && no.length > 0) return no.length;
                            }
                            const ov = mn.kinkOverrides && mn.kinkOverrides[crec.id];
                            return ov && typeof ov.length === "number" && ov.length > 0 ? ov.length : 1;
                        })();
                        const centry = {
                            kind: "topic",
                            item: wrap,
                            rec: crec,
                            cloud: cloud,
                            subcloud: label,
                            branchEntry: br,
                            parentItem: item,
                            hubEntry: entry,
                            fan: null,
                            mul: cmul,
                            depth: wrap.depth || 3,
                            gen: wrap.depth || 3,
                            nodeId: crec.id || crec.label,
                            topicIx: geo.topics.length
                        };
                        geo.topics.push(centry);
                        entry.children.push(centry);
                        if ("t0008" === crec.id) geo.t8 = centry.topicIx;
                    });
                });
            });
            // Second pass: children fans + per-entry geometry closures.
            geo.topics.forEach(e => {
                if (e.hubEntry) {
                    if (!e.hubEntry.childFan) e.hubEntry.childFan = {
                        refAng: e.hubEntry.item.cloudAngle,
                        members: []
                    };
                    e.fan = e.hubEntry.childFan, e.fan.members.push(e);
                }
            });
            const finishTopic = e => {
                const isChild = !!e.hubEntry;
                // PER-DEPTH BAND (font law 2026-11-02 17:24): the
                // capsule band contains the topic's own font, so
                // each topic carries its own F / half-width hw at
                // its own depth (direct kink 2, kink under a
                // subcategory 3) from sxFontSize - the evals price
                // against these, never the global geo.F / geo.hw.
                e.F = sxFontSize(isChild ? 3 : 2), e.hw = e.F / 2;
                e.getW = isChild ? () => e.item.cloudRadius || e.parentItem.childCloudRadius || 270 : () => e.item.cloudRadius || e.branchEntry.topicCloudRadius;
                e.setW = v => { e.item.cloudRadius = v; };
                e.getA = () => e.item.cloudAngle;
                e.setA = v => { e.item.cloudAngle = v; };
                e.compute = () => {
                    const hub = isChild ? e.hubEntry.node : e.anchor, ang = e.getA(), w = e.getW();
                    let h, P;
                    if (isChild) {
                        h = w * e.mul;
                        // PAINT'S DRAWN LENGTH (divergence fix,
                        // 2026-11-02; kept by the capsule-inversion
                        // correction, same day): a static child's
                        // drawn radius in Ar's paint is NOT the solved
                        // radius - Ar extends it by its label-clearance
                        // loop (the loop below, verbatim) until the
                        // label and icon fit the spoke. This extended
                        // length h is the spoke's painted length: it
                        // seats the node (the paint's icon seat) and
                        // it is the reach from which the capsule's
                        // OUTER end (the paddle's end, past the
                        // sliders) is measured below - the extension
                        // belongs to the capsule's outer reach.
                        h = sxLabelClearance(h, e.rec.label, inn.fontSize[3], inn.iconR[3]);
                        P = Za.cloudLabel(h, pr.subcategoryIcon / 2).labelOffset;
                    } else {
                        h = e.drawH(w), P = Za.topicLabelOffset(h, Za.cloudLabel(h, pr.categoryIcon / 2).labelOffset, e.item.cloudIndex);
                    }
                    if (e.C === undefined) e.C = sxLabelLen(isChild ? e.rec.label : "\u00A0" + e.rec.label, e.F);
                    const ux = Math.cos(ang), uy = Math.sin(ang), a2 = pt(hub.x + ux * (P - e.F / 2), hub.y + uy * (P - e.F / 2));
                    // CAPSULE-INVERSION CORRECTION (2026-11-02,
                    // owner's design 2026-10-23 + 2026-10-27): the
                    // capsule S is the PADDLE - its outer end b is
                    // the end of the rating controls when the map
                    // sliders show, and the icon's extreme end when
                    // they do not (map-sliders toggle, ruled
                    // 2026-11-13). The paddle runs from a2 (the
                    // label's inward radius P, minus half a font
                    // size - the capsule half-width, since the
                    // 2026-11-02 band shrink) all the way out to
                    // capEnd. There is NO sEnd label floor: the icon
                    // is set relative to the label end (seat = P +
                    // label length + 1 + icon radius), so the label
                    // can neither run into the icon nor outrun the
                    // sliders, which extend past the icon - there is
                    // no label-dominated regime, and the tag tail
                    // (+6 + half a tag) belongs only to the slider
                    // end, never to a label end. The slider end is
                    // the paint's own end-of-controls geometry -
                    // the icon seated at the spoke's full drawn
                    // length h (for children, h already carries the
                    // paint's label-clearance extension above),
                    // plus the icon radius, 6, and half a control
                    // tag. capEnd is that outer reach; the scored
                    // midline M (the foreign centre line other
                    // capsules are priced against, and the
                    // centreline the interim capsule paint draws)
                    // runs from the hub - the branching point - out
                    // to the same capEnd, so a foreign spoke is
                    // present everywhere its own paddle is; its
                    // inner stretch I (hub -> a2) is the thin line
                    // the inner count prices on the run back toward
                    // the branching point. The node seat stays the
                    // paint's icon seat (hub + u*h), so the interim
                    // paint's dots sit where the full paint seats
                    // the icons. The divergence fix (2026-11-02)
                    // had this exactly reversed - midline stretched
                    // to the icon, capsule stopping short of the
                    // sliders; that arrangement must not be
                    // reintroduced under any other name.
                    const capEnd = (inn.mn && inn.mn.mapSliders ? h + iconR + 6 + tagW(e.rec.id, isChild ? 3 : 2) / 2 : h + iconR), b = pt(hub.x + ux * capEnd, hub.y + uy * capEnd), bM = pt(hub.x + ux * capEnd, hub.y + uy * capEnd);
                    e.hub = hub, e.ang = ang, e.h = h, e.P = P, e.capEnd = capEnd;
                    e.M = [ pt(hub.x, hub.y), bM ], e.S = [ a2, b ], e.I = [ pt(hub.x, hub.y), a2 ];
                    e.bbS = sxBB(e.S[0], e.S[1], 0), e.bbI = sxBB(e.I[0], e.I[1], 0), e.bbM = sxBB(e.M[0], e.M[1], 0);
                    e.node = pt(hub.x + ux * h, hub.y + uy * h);
                    // CAPSULE STAGE 2 (ruled 2026-11-02 14:05): the
                    // topic's icon disc for sxEvalCross - centre at
                    // the paint's icon seat (e.node, just set),
                    // radius sxIconRadius at the topic's depth
                    // (direct kink 2, kink under a subcategory 3).
                    // bbD is the disc bbox; bbU unions it with the
                    // paddle segment's bbox and serves as the
                    // crossing prefilter bbox.
                    e.iconR = inn.iconR[isChild ? 3 : 2];
                    e.bbD = [ e.node.x - e.iconR, e.node.y - e.iconR, e.node.x + e.iconR, e.node.y + e.iconR ];
                    e.bbU = [ Math.min(e.bbS[0], e.bbD[0]), Math.min(e.bbS[1], e.bbD[1]), Math.max(e.bbS[2], e.bbD[2]), Math.max(e.bbS[3], e.bbD[3]) ];
                };
            };
            const subs = [];
            geo.spokes.forEach(sp => { if (sp.entry) subs.push(sp.entry); });
            subs.forEach(e => {
                e.getW = () => e.item.cloudRadius || e.branchEntry.topicCloudRadius;
                e.setW = v => { e.item.cloudRadius = v; };
                e.getA = () => e.item.cloudAngle;
                e.setA = v => { e.item.cloudAngle = v; };
                e.compute = () => {
                    const ang = e.getA(), w = e.getW(), h = e.drawH(w), ux = Math.cos(ang), uy = Math.sin(ang);
                    e.hub = e.anchor, e.ang = ang, e.h = h;
                    e.P = Za.topicLabelOffset(h, Za.cloudLabel(h, pr.categoryIcon / 2).labelOffset, e.item.cloudIndex);
                    e.node = pt(e.anchor.x + ux * h, e.anchor.y + uy * h);
                    const sp = geo.spokes[e.spokeIx];
                    sp.seg = [ pt(e.anchor.x, e.anchor.y), pt(e.node.x, e.node.y) ], sp.bb = sxBB(sp.seg[0], sp.seg[1], 0);
                };
            });
            geo.topics.forEach(finishTopic);
            geo.spokes.forEach(sp => { if (!sp.entry) sp.bb = sxBB(sp.seg[0], sp.seg[1], 0); });
            // Compute in dependency order: subcategories first, then topics.
            subs.forEach(e => e.compute());
            geo.topics.forEach(e => e.compute());
            // Fans: sort members by start angle (wrapped around the fan ref).
            const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
            const sortFan = fan => {
                fan.members.forEach(e => { e.rel0 = wrapA(e.getA() - fan.refAng); });
                fan.members.sort((a, b) => a.rel0 - b.rel0);
                fan.members.forEach((e, i) => { e.fanPos = i; });
            };
            const fansSeen = new Set;
            geo.topics.forEach(e => { if (e.fan && !fansSeen.has(e.fan)) fansSeen.add(e.fan), sortFan(e.fan); });
            subs.forEach(e => { if (e.fan && !fansSeen.has(e.fan)) fansSeen.add(e.fan), sortFan(e.fan); });
            // Movers in tree order: topics + subcategories (447 on the blank map).
            const moverOf = e => {
                const startW = e.getW(), startA = e.getA(), h0 = e.h, P0 = e.P;
                let floorW = Math.max(0, startW - (h0 - P0) / (e.mul > 0 ? e.mul : 1));
                if (Number.isFinite(e.item._radialFit20)) floorW = Math.max(floorW, e.item._radialFit20);
                return {
                    entry: e,
                    name: e.rec.label,
                    kind: e.kind,
                    floorW: floorW,
                    startW: startW,
                    startA: startA,
                    topics: "topic" === e.kind ? [ e.topicIx ] : e.children.map(c => c.topicIx),
                    spokes: "sub" === e.kind ? [ e.spokeIx ] : []
                };
            };
            d.branches.forEach(br => {
                (br.topics || []).forEach(item => {
                    const e = geo.topics.find(t => t.item === item) || subs.find(t => t.item === item);
                    if (!e) return;
                    geo.movers.push(moverOf(e));
                    if ("sub" === e.kind) e.children.forEach(c => geo.movers.push(moverOf(c)));
                });
            });
            geo.wrapA = wrapA;
            return geo;
        }
        // CAPSULE STAGE 2: coarse cell size for the disc grids
        // sxBuildGrid builds alongside the fine grid - large
        // enough that an icon disc's bbox covers only a handful
        // of cells.
        function sxCellKey(x, y) {
            return x + ":" + y;
        }
        function sxLenConvert(curLen, delivered, target) {
            return Number.isFinite(curLen) && curLen > 0 && Number.isFinite(delivered) && delivered > 0 && Number.isFinite(target) && target > 0 ? curLen * target / delivered : NaN;
        }
        const SX_DISC_CELL = 65536;
        // ---- Uniform grid (cell 256), rebuilt per sweep: candidate prefilter ----
        function sxBuildGrid(geo) {
            const grid = new Map, N = geo.topics.length, pad = 2 * (geo.Fmax || geo.F) + SX_GRID_PAD;
            const add = (ix, bb) => {
                const x0 = Math.floor((bb[0] - pad) / SX_CELL), y0 = Math.floor((bb[1] - pad) / SX_CELL), x1 = Math.floor((bb[2] + pad) / SX_CELL), y1 = Math.floor((bb[3] + pad) / SX_CELL);
                for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
                    const k = sxCellKey(x, y);
                    let s = grid.get(k);
                    if (!s) grid.set(k, s = new Set);
                    s.add(ix);
                }
            };
            geo.topics.forEach((e, i) => {
                add(i, e.bbM), add(i, e.bbS), add(i, e.bbI);
            });
            geo.spokes.forEach((sp, j) => add(N + j, sp.bb));
            geo.grid = grid;
            // CAPSULE STAGE 2: coarse disc grids for the icon
            // discs. A disc's diameter (tens of thousands of
            // world units) would flood the fine grid's 256-cell
            // area fill, so discs and line owners are ALSO
            // registered on a coarse grid (cell 65536): discV
            // maps a coarse cell to the topics whose disc bbox
            // covers it, discL to every line owner (topics by
            // midline bbox, spokes by segment bbox) whose bbox
            // covers it. sxReprice consults them only for cross
            // candidates; sxEvalCross's own prefilters still
            // decide every pair.
            const discV = new Map, discL = new Map;
            const addC = (map, ix, bb) => {
                if (!bb) return;
                const x0 = Math.floor(bb[0] / SX_DISC_CELL), y0 = Math.floor(bb[1] / SX_DISC_CELL), x1 = Math.floor(bb[2] / SX_DISC_CELL), y1 = Math.floor(bb[3] / SX_DISC_CELL);
                for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
                    const k = sxCellKey(x, y);
                    let s = map.get(k);
                    if (!s) map.set(k, s = new Set);
                    s.add(ix);
                }
            };
            geo.topics.forEach((e, i) => {
                addC(discV, i, e.bbD), addC(discL, i, e.bbM);
            });
            geo.spokes.forEach((sp, j) => addC(discL, N + j, sp.bb));
            geo.discV = discV, geo.discL = discL;
        }
        function sxGridNearSeg(geo, a, b, targetSet) {
            // Corridor query: walk the segment in <=128 wu steps and union the
            // 3x3 cell neighbourhood of each sample. Any element whose stored
            // (2F + SX_GRID_PAD)-inflated bbox can pair with this segment
            // registers in one of those cells; whole-bbox queries over long
            // diagonal spokes drown in bbox-rejected false candidates.
            const out = targetSet || new Set, len = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(len / 128));
            let prevCx = -999999, prevCy = -999999;
            for (let s = 0; s <= steps; s++) {
                const px = a.x + (b.x - a.x) * s / steps, py = a.y + (b.y - a.y) * s / steps, cx = Math.floor(px / SX_CELL), cy = Math.floor(py / SX_CELL);
                if (cx === prevCx && cy === prevCy) continue;
                prevCx = cx; prevCy = cy;
                for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
                    const set = geo.grid.get(sxCellKey(x, y));
                    if (set) set.forEach(ix => out.add(ix));
                }
            }
            return out;
        }
        function sxGridNear(geo, a, b) {
            const out = new Set, x0 = Math.floor(Math.min(a.x, b.x) / SX_CELL), y0 = Math.floor(Math.min(a.y, b.y) / SX_CELL), x1 = Math.floor(Math.max(a.x, b.x) / SX_CELL), y1 = Math.floor(Math.max(a.y, b.y) / SX_CELL);
            for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
                const s = geo.grid.get(sxCellKey(x, y));
                if (s) s.forEach(ix => out.add(ix));
            }
            return out;
        }
        // ---- Layer 2: Persistent scratch collections for sxReprice ----
        // Pre-allocated Sets reused across all trial steps to eliminate
        // thousands of object allocation and garbage collection cycles per sweep.
        const sxScratchA = new Set, sxScratchL = new Set;
        const sxScratchCandC = new Set, sxScratchCandG = new Set, sxScratchCandI = new Set;
        const sxScratchNear = new Set, sxScratchSeenDisc = new Set;

        // ---- Incremental repricing: delete + recompute every pair touching ----
        // the affected topics (A) or spokes (Bs); returns the tracked-E delta.
        function sxReprice(geo, maps, A, Bs) {
            const N = geo.topics.length, before = maps.tc + maps.tg + maps.ti;
            const affT = sxScratchA; affT.clear();
            const affL = sxScratchL; affL.clear();
            for (let idx = 0; idx < A.length; idx++) { const i = A[idx]; affT.add(i); affL.add(i); }
            for (let idx = 0; idx < Bs.length; idx++) { affL.add(N + Bs[idx]); }

            // Candidate pairs from the grid around the affected segments.
            const candC = sxScratchCandC; candC.clear();
            const candG = sxScratchCandG; candG.clear();
            const candI = sxScratchCandI; candI.clear();

            const near = (a, b, self) => {
                const nearSet = sxScratchNear; nearSet.clear();
                sxGridNearSeg(geo, a, b, nearSet);
                nearSet.forEach(ix => {
                    if (ix === self) return;
                    if (self < N) candC.add(self * SX_PAIR_STRIDE + ix);
                    if (ix < N) candC.add(ix * SX_PAIR_STRIDE + self);
                    if (self < N && ix < N) candG.add(Math.min(self, ix) * SX_PAIR_STRIDE + Math.max(self, ix));
                    candI.add(Math.min(self, ix) * SX_PAIR_STRIDE + Math.max(self, ix));
                });
            };
            // CAPSULE STAGE 2: disc candidates from the coarse
            // disc grids.
            const nearDiscLine = (a, b, self) => {
                if (!geo.discV) return;
                const len = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(len / (SX_DISC_CELL / 2)));
                const seen = sxScratchSeenDisc; seen.clear();
                for (let s = 0; s <= steps; s++) {
                    const k = sxCellKey(Math.floor((a.x + (b.x - a.x) * s / steps) / SX_DISC_CELL), Math.floor((a.y + (b.y - a.y) * s / steps) / SX_DISC_CELL));
                    if (seen.has(k)) continue;
                    seen.add(k);
                    const set = geo.discV.get(k);
                    if (set) set.forEach(ix => { if (ix !== self) candC.add(ix * SX_PAIR_STRIDE + self); });
                }
            };
            const nearDiscVictim = i => {
                if (!geo.discL) return;
                const bb = geo.topics[i].bbD;
                if (!bb) return;
                const x0 = Math.floor(bb[0] / SX_DISC_CELL), y0 = Math.floor(bb[1] / SX_DISC_CELL), x1 = Math.floor(bb[2] / SX_DISC_CELL), y1 = Math.floor(bb[3] / SX_DISC_CELL);
                for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
                    const set = geo.discL.get(sxCellKey(x, y));
                    if (set) set.forEach(jx => { if (jx !== i) candC.add(i * SX_PAIR_STRIDE + jx); });
                }
            };
            for (let idx = 0; idx < A.length; idx++) {
                const i = A[idx], e = geo.topics[i];
                near(e.S[0], e.S[1], i), near(e.M[0], e.M[1], i), near(e.I[0], e.I[1], i);
                nearDiscLine(e.M[0], e.M[1], i), nearDiscVictim(i);
            }
            for (let idx = 0; idx < Bs.length; idx++) {
                const j = Bs[idx], sp = geo.spokes[j];
                near(sp.seg[0], sp.seg[1], N + j);
                nearDiscLine(sp.seg[0], sp.seg[1], N + j);
            }
            // Existing stored pairs touching the affected set must be redone too
            // (per-element adjacency indexes, maintained by sxStorePair).
            const adjScan = (adj, cand) => {
                if (!adj) return;
                affL.forEach(e => {
                    const s = adj.get(e);
                    if (s) s.forEach(k => cand.add(k));
                });
                affT.forEach(e => {
                    const s = adj.get(e);
                    if (s) s.forEach(k => cand.add(k));
                });
            };
            adjScan(maps.adjC, candC), adjScan(maps.adjG, candG), adjScan(maps.adjI, candI);
            candC.forEach(k => {
                const v = Math.floor(k / SX_PAIR_STRIDE), o = k % SX_PAIR_STRIDE;
                const T = geo.topics[v], lb = o < N ? geo.topics[o].bbM : geo.spokes[o - N].bb;
                // Layer 1 fast bounding-box filter: if padded bounding boxes don't intersect, eval is guaranteed 0
                const val = (T && lb && sxBBHitPad(T.bbU || T.bbS, lb, T.hw)) ? sxEvalCross(geo, v, o) : 0;
                sxStorePair(geo, maps, "cross", k, val);
            });
            candG.forEach(k => {
                const i = Math.floor(k / SX_PAIR_STRIDE), j = k % SX_PAIR_STRIDE;
                const A = geo.topics[i], B = geo.topics[j];
                // Layer 1 fast bounding-box filter: if padded bounding boxes don't intersect, eval is guaranteed 0
                const val = (A && B && sxBBHitPad(A.bbS, B.bbS, A.hw + B.hw)) ? sxEvalGraze(geo, maps, i, j) : 0;
                sxStorePair(geo, maps, "graze", k, val);
            });
            candI.forEach(k => {
                const p = Math.floor(k / SX_PAIR_STRIDE), q = k % SX_PAIR_STRIDE;
                const ba = p < N ? geo.topics[p].bbI : geo.spokes[p - N].bb, bb = q < N ? geo.topics[q].bbI : geo.spokes[q - N].bb;
                // Layer 1 fast bounding-box filter: if bounding boxes don't intersect, inner eval is guaranteed 0
                const val = (ba && bb && sxBBHit(ba, bb)) ? sxEvalInner(geo, p, q) : 0;
                sxStorePair(geo, maps, "inner", k, val);
            });
            return maps.tc + maps.tg + maps.ti - before;
        }
