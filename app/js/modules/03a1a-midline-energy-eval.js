        // ==== Stage 1 midline solver: SCC v2 hybrid energy + seeded annealer ====
        // Replaces the paint-stage settle search (Ar's inline radial loop)
        // when mn.solverMidline is "settle" (Stage 1 ASSESSMENT §§1.5, 3, 4).
        // Energy predicates port compute_v2.py (Stage 0 instrument) verbatim:
        // E = crossing number (chord of a foreign midline inside a topic's
        // Spoke Crossing Capsule / capsule band width) + graze-band
        // stadium-overlap area / F^2 (pairs 1-2 capsule radii apart, no
        // incursion) + inner-intersection count (strict
        // interior-interior, hub -> capsule-start segments + bare spokes).
        // CAPSULE STAGE 2 (ruled 2026-11-02 14:05, Jason): the crossing
        // term's victim region is the paddle UNION the topic's icon disc
        // (sxIconRadius at the topic's depth) - every stretch of a
        // foreign line is counted ONCE, at the width of the region it
        // is inside; see sxEvalCross.
        const SX_STEP_R = 8, SX_STEP_A = .5 * Math.PI / 180, SX_CUM_R = 32, SX_CUM_A = 2 * Math.PI / 180, SX_T0 = .25, SX_TCOOL = .8, SX_TFLOOR = .005, SX_STEPCOOL = .85, SX_SWEEPS = 24, SX_CELL = 256, SX_SEED = 0x5EED1234, SX_FONT_BASE = 22, SX_FAN_GAP = Math.PI / 45, SX_GRID_PAD = 128;
        // BASIS NOTE (2026-10-30, paragraph-6 solver-metrics edit):
        // these are the shipped tuned anneal constants. Their basis is
        // NOT recorded in code - the values are transcribed tuning
        // that produced the current judged-metric behaviour, not
        // quantities derived from a stated formula. Change any of
        // them only with re-measurement against the crossing-number
        // metric E; do not "tidy" a value toward a rounder one.
        // PAIR-KEY STRIDE: the pair-key packing below (i * stride +
        // j) is injective only while stride exceeds the count M of
        // keyed items (topics + spokes). M is 465 today (403 topics
        // + 62 spokes); the stride stays 1024, more than double M.
        // If the taxonomy ever grows past 1024 items, keys collide
        // silently and pair counts merge - raise the stride first.
        const SX_PAIR_STRIDE = 1024;
        // ============================================================
        // SOLVER-METRICS REFACTOR (F3 + F8): THE SOLVER FACADE - the
        // single front door for the three layout arrangers. The
        // engines themselves are NOT merged in this pass; the facade
        // names them, routes their call sites, and states the one
        // documented answer to "which engine runs when, and what
        // counts as better":
        //
        // 1. BUILD - facade.build() -> fr(), the everyday geometry
        //    builder (with its radial optimizer rr). Runs on every
        //    map build. "Better" inside the builder's collision
        //    passes is judged by segment-crossing counts (rr's
        //    _crossingScore - a swap is kept only when it lowers the
        //    count) and by element clearance in the radial resolver
        //    (center distance against the summed element radii, the
        //    smallest correction that separates the pair). No area
        //    figure is computed or consulted there. (Corrected
        //    2026-10-29, M3: this comment previously claimed AREA
        //    overlap (xAreaCross); the code contains no such
        //    judgment. The area metric has since been removed from
        //    observation entirely, M1.)
        // 2. TIDY - facade.tidy(geo) -> sxAnnealHook(), the
        //    paint-stage tidier (the Stage-1 SCC annealer). Runs
        //    immediately after build in the render flow, unless a
        //    scoped solve is active or the mode switch is off.
        //    (2026-11-01, Jason: this settle step is COMMENTED OUT
        //    at its invocation inside facade.tidy below - see the
        //    ruling note there. The route and the engine stay.)
        //    "Better" is the hybrid CROSSING NUMBER E: only an
        //    exactly-zero E settles a plateau (see sxAnnealRun).
        //    MODE NOTE (F8): sxSolverMode silently demotes "full"
        //    to "settle" and logs the demotion once to the shared
        //    log (dkLog); "shadow" is the real measure-only mode
        //    (zero sweeps, score unchanged).
        // 3. UNTANGLE - facade.untangle(branch, opts) ->
        //    dkRunCascade(), the deep untangler. Runs ONLY from the
        //    layout editor's "Anneal" BUTTON via the driver API
        //    (deknotter.run). F8 MAPPING: the Anneal button fires
        //    THIS engine (the untangler driver), while paint fires
        //    the TIDIER - the button label stays "Anneal" (settled
        //    law; renamed nowhere). "Better" is per-phase
        //    improve-or-hold on the branch's own-cloud crossing
        //    number: the per-phase gate (SX_SCORE.GATE_TOL, flat 2)
        //    is the only per-phase stop. The onset margin and the
        //    fine-tune margin are deleted. The final exact
        //    improve-or-hold gate is unchanged.
        //
        // All three engines read and write the same dials object
        // (mn, single-sourced per F2) and the same delivered-
        // geometry registry (dkLastBranches), and all report to
        // the same shared log (dkLog). Each engine still gates on
        // its own score, so a later engine can undo an earlier
        // one's gains - the facade documents that; this pass does
        // not change it.
        // ============================================================
        const SX_SOLVER_FACADE = {
            build() {
                var baked = null;
                try { baked = sxTryBaked(); } catch (e) { baked = null; }
                if (baked) {
                    try { window.SX.sxLastBuildMode = "baked"; } catch (e2) { window.SX.sxErrLog("03a1-midline-energy:90", e2); }
                    return baked;
                }
                try { window.SX.sxLastBuildMode = "solved"; } catch (e3) { window.SX.sxErrLog("03a1-midline-energy:93", e3); }
                return sxSolveSpokeGeometry();
            },
            tidy(geo) {
                // STEP 4 (SETTLE) COMMENTED OUT (ruled 2026-11-01,
                // Jason): the Anneal's settle step - this
                // paint-stage tidier, sxAnnealHook running the SCC
                // annealer / repulsion run under the hybrid
                // crossing number - is out, because it seems to
                // only cause issues. The invocation below is
                // commented out, NOT deleted, and sxAnnealHook /
                // sxAnnealRun themselves stay in the code exactly
                // as before (as with the commented-out explanation
                // steps three and five in dkRunCascade): no paint
                // runs the settle step until Jason rules it back.
                // return sxAnnealHook(geo);
            },
            untangle(branch, opts) {
                return dkRunCascade(branch, opts);
            }
        };
        // ============================================================
        // BAKED POSITIONS (2026-11-15): the skin files carry solved
        // geometry (defaultLayout.positions). When the live state
        // exactly matches the captured state - same skin, same
        // settings fingerprint, same tree structure, no scoped or
        // DeKnotter context active - the paint uses the baked geometry
        // instead of solving. The solver itself stays for editor
        // operations (Anneal, Autofit, DeKnotter, KinkTest, fit
        // targets): any settings change, profile/detail/search change,
        // or taxonomy change fails the gate and the paint solves, as
        // before. The crossings readout needs no special case: the
        // reconstructed branches become dkLastBranches, so
        // window.SX.sxCrossingMeasure computes from the baked geometry.
        // The baked payload carries only solve-assigned numbers
        // (angles, sectors, cloud radii, spoke adjustments); the tree
        // itself (entries, topics, children) is rebuilt fresh every
        // paint, so the payload can never resurrect a stale taxonomy.
        // ============================================================
        // SOLVER VERSION (2026-11-15): bump whenever the solver's delivered
        // geometry changes, so positions baked under an older solver fail
        // the gate and the paint solves instead of serving stale geometry.
        // The settings fingerprint cannot catch a solver change - it hashes
        // mn only - so without this the minimum-spoke floor (or any future
        // solver change) would slip through the gate undetected. v2 = the
        // minimum primary-spoke floor (SX_MIN_BRANCH_THROW, 03-map-geometry).
        const SX_SOLVER_VERSION = 2;
        function sxNormalizeFingerprintObj(obj) {
            if (!obj || typeof obj !== "object") return null;
            var out = {};
            Object.keys(obj).forEach(function (k) {
                if (k === "nodeOverrides") return;
                var v = obj[k];
                if ((k === "branchOverrides" || k === "subcatOverrides" || k === "kinkOverrides") && v && typeof v === "object") {
                    var nv = {};
                    Object.keys(v).forEach(function (ek) {
                        var ev = v[ek];
                        if (ev && typeof ev === "object") {
                            var clean = {};
                            Object.keys(ev).forEach(function (sk) {
                                if (sk !== "kind" && sk !== "depth" && sk !== "nodeId") clean[sk] = ev[sk];
                            });
                            nv[ek] = clean;
                        } else nv[ek] = ev;
                    });
                    out[k] = nv;
                } else {
                    out[k] = v;
                }
            });
            return out;
        }
        function sxBakedFingerprint() {
            try { return dkStableStringify(sxNormalizeFingerprintObj(mn)); } catch (e) { return null; }
        }
        // The signature is a MEMBERSHIP signature, deliberately
        // order-insensitive: branches sorted by catId, topics and
        // children sorted by id. The tree's order is NOT stable across
        // a skin round-trip - frBuildTree sorts each subcategory's
        // children by popularity score (02g G/U/W), and after a swap
        // the scores read as unrated, so the sort falls back to label
        // order (2026-11-15: switch-back tree reads t0291..t0296 where
        // the fresh boot reads t0294,t0293,t0291,t0296,t0292,t0295 -
        // same members, different order). The baked reconstruction
        // looks every branch/topic/child up BY ID, and the crossings
        // measure sums over pairs, so order carries no geometry; only
        // membership does. Sorting here keeps the gate from failing
        // on a benign reordering while still catching any real
        // taxonomy change (a missing/added topic or child changes
        // the sorted lists).
        function sxBakedTreeSignature(tree) {
            var parts = [];
            (tree || []).forEach(function (b) {
                var topics = (b.topics || []).map(function (t) {
                    var kids = (t.children || []).map(function (c) { return c.id; }).sort().join(",");
                    return t.id + "[" + kids + "]";
                }).sort().join(",");
                parts.push(b.catId + ":" + topics);
            });
            return parts.sort().join("|");
        }
        function sxSerializeBranch(br) {
            return {
                name: br.entry.branch.name,
                catId: br.entry.catId,
                angle: br.angle,
                sector: br.sector,
                topicCloudRadius: br.topicCloudRadius,
                topicCloudRadiusBase: br.topicCloudRadiusBase,
                spokeAdjust20: Number(br.entry.branch._spokeAdjust20) || 0,
                topics: (br.topics || []).map(function (t) {
                    return {
                        id: t.topic.id,
                        angle: t.angle,
                        sector: t.sector,
                        cloudAngle: t.cloudAngle,
                        cloudRadius: t.cloudRadius,
                        cloudCount: t.cloudCount,
                        cloudIndex: t.cloudIndex,
                        childCloudRadius: t.childCloudRadius,
                        curve: !!t.curve,
                        radialFit20: (typeof t._radialFit20 === "number" && isFinite(t._radialFit20)) ? t._radialFit20 : null,
                        children: (t.children || []).map(function (c) {
                            return {
                                id: c.child.id,
                                angle: c.angle,
                                sector: c.sector,
                                cloudAngle: c.cloudAngle,
                                cloudRadius: c.cloudRadius,
                                cloudCount: c.cloudCount,
                                cloudIndex: c.cloudIndex,
                                curve: !!c.curve,
                                radialFit20: (typeof c._radialFit20 === "number" && isFinite(c._radialFit20)) ? c._radialFit20 : null
                            };
                        })
                    };
                })
            };
        }
        function sxSerializeBaked() {
            if (!dkLastBranches) return null;
            var tree = null;
            try { tree = frBuildTree(); } catch (e) { return null; }
            var sig = sxBakedTreeSignature(tree);
            var crossings = null;
            try { var m = (typeof window.SX.sxCrossingMeasure === "function") ? window.SX.sxCrossingMeasure() : null; crossings = m ? m.crossing : null; } catch (e) { crossings = null; }
            var settingsHash = null;
            try { settingsHash = (window.SX.SEXCAPADES_LAYOUT_TEST && typeof window.SX.SEXCAPADES_LAYOUT_TEST.hash === "function") ? window.SX.SEXCAPADES_LAYOUT_TEST.hash() : null; } catch (e) { settingsHash = null; }
            var skin = "sexcapades";
            try { skin = window.SX.SX_ACTIVE_SKIN || "sexcapades"; } catch (e) { window.SX.sxErrLog("03a1-midline-energy:242", e); }
            return {
                skin: skin,
                solverVersion: SX_SOLVER_VERSION,
                capturedAt: new Date().toISOString(),
                settingsHash: settingsHash,
                fingerprint: sxBakedFingerprint(),
                treeSignature: sig,
                crossings: crossings,
                branches: (dkLastBranches || []).map(sxSerializeBranch)
            };
        }
        function sxBuildBaked(pos) {
            if (scCtx) return null;
            var tree = null;
            try { tree = frBuildTree(); } catch (e) { return null; }
            if (sxBakedTreeSignature(tree) !== pos.treeSignature) return null;
            var t = tree.map(function (e) { return { entry: e, label: e.branch.name, weight: e.weight, minDemand: e.minDemand }; });
            t.sort(function (a, b) { return (branchOrderRankMap().get(a.entry.branch.name) ?? 0) - (branchOrderRankMap().get(b.entry.branch.name) ?? 0); });
            var byCat = {};
            (pos.branches || []).forEach(function (b) { byCat[b.catId] = b; });
            var n = t.map(function (w) {
                var entry = w.entry;
                var baked = byCat[entry.catId];
                if (!baked) return null;
                var br = {
                    entry: entry,
                    label: entry.branch.name,
                    weight: entry.weight,
                    minDemand: entry.minDemand,
                    angle: baked.angle,
                    sector: baked.sector,
                    start: baked.angle - baked.sector / 2,
                    end: baked.angle + baked.sector / 2,
                    topicCloudRadius: baked.topicCloudRadius,
                    topicCloudRadiusBase: baked.topicCloudRadiusBase,
                    topics: []
                };
                entry.branch._spokeAdjust20 = baked.spokeAdjust20 || 0;
                var byId = {};
                (baked.topics || []).forEach(function (x) { byId[x.id] = x; });
                br.topics = entry.topics.map(function (tt) {
                    var bt = byId[tt.id];
                    if (!bt) return null;
                    var tw = {
                        topic: tt,
                        label: tt.label,
                        weight: tt.weight,
                        minDemand: tt.minDemand,
                        branchName: entry.branch.name,
                        startAngle: baked.angle,
                        angle: bt.angle,
                        sector: bt.sector,
                        start: bt.angle - bt.sector / 2,
                        end: bt.angle + bt.sector / 2,
                        cloudAngle: bt.cloudAngle,
                        cloudRadius: bt.cloudRadius,
                        cloudCount: bt.cloudCount,
                        cloudIndex: bt.cloudIndex,
                        childCloudRadius: bt.childCloudRadius,
                        curve: !!bt.curve,
                        children: []
                    };
                    if (typeof bt.radialFit20 === "number") tw._radialFit20 = bt.radialFit20;
                    var byKid = {};
                    (bt.children || []).forEach(function (x) { byKid[x.id] = x; });
                    tw.children = (tt.children || []).map(function (cc) {
                        var bc = byKid[cc.id];
                        if (!bc) return null;
                        var cw = {
                            child: cc,
                            label: cc.label,
                            weight: 1,
                            branchName: entry.branch.name,
                            parentTopic: tt,
                            startAngle: bt.angle,
                            angle: bc.angle,
                            sector: bc.sector,
                            start: bc.angle - bc.sector / 2,
                            end: bc.angle + bc.sector / 2,
                            cloudAngle: bc.cloudAngle,
                            cloudRadius: bc.cloudRadius,
                            cloudCount: bc.cloudCount,
                            cloudIndex: bc.cloudIndex,
                            curve: !!bc.curve
                        };
                        if (typeof bc.radialFit20 === "number") cw._radialFit20 = bc.radialFit20;
                        return cw;
                    });
                    if (tw.children.some(function (x) { return !x; })) return null;
                    return tw;
                });
                if (br.topics.some(function (x) { return !x; })) return null;
                return br;
            });
            if (n.some(function (x) { return !x; })) return null;
            dkLastBranches = n;
            n.forEach(function (b) {
                (b.topics || []).forEach(function (t) {
                    dkRecordDelivered(t);
                    if (t.topic && t.topic.isSubcategory) (t.children || []).forEach(function (ch) { dkRecordDelivered(ch); });
                });
            });
            return { tree: tree, branches: n };
        }
        function sxTryBaked() {
            var pos = null;
            try { pos = window.SX.SX_BAKED_POSITIONS || null; } catch (e) { return null; }
            if (!pos || !Array.isArray(pos.branches) || !pos.branches.length) return null;
            var skin = "sexcapades";
            try { skin = window.SX.SX_ACTIVE_SKIN || "sexcapades"; } catch (e) { window.SX.sxErrLog("03a1-midline-energy:352", e); }
            if (pos.skin && pos.skin !== skin) return null;
            if (pos.solverVersion !== SX_SOLVER_VERSION) return null;
            if (scCtx) return null;
            if (dkCtx) return null;
            var fp = null;
            try { fp = sxBakedFingerprint(); } catch (e) { return null; }
            var posFp = pos.fingerprint;
            if (fp && posFp && fp !== posFp) {
                try { posFp = dkStableStringify(sxNormalizeFingerprintObj(JSON.parse(posFp))); } catch (e) { window.SX.sxErrLog("03a1-midline-energy:361", e); }
            }
            if (!fp || fp !== posFp) return null;
            return sxBuildBaked(pos);
        }
        window.SX.sxCaptureBakedGeometry = sxSerializeBaked;
        let sxDemoteLogged = !1, sxSettleDone = !1;
        function sxSolverModeQuiet() {
            const v = mn && mn.solverMidline;
            // Mode vocabulary (one dial, extended by exactly one value
            // for the settle replacement): "repulsion" selects the SCC
            // repulsion relaxation (sxRepulsionRun); "legacy" is the
            // rollback spelling of today's behaviour and resolves to
            // the same path as "settle"; "full" still demotes to
            // "settle"; "shadow" is measure-only; anything else off.
            return "repulsion" === v ? "repulsion" : "settle" === v || "full" === v || "legacy" === v ? "settle" : "shadow" === v ? "shadow" : "off";
        }
        function sxSolverMode() {
            const v = mn && mn.solverMidline;
            if ("full" === v && !sxDemoteLogged) {
                sxDemoteLogged = !0;
                try {
                    dkLog.push({
                        type: "solver-midline",
                        event: "full-demoted-to-settle"
                    });
                } catch (_) { window.SX.sxErrLog("03a1-midline-energy:387", _); }
            }
            return sxSolverModeQuiet();
        }
        // [SX-PREDICATES-BEGIN]
        function sxPtSegDist(p, a, b) {
            const abx = b.x - a.x, aby = b.y - a.y, q = abx * abx + aby * aby;
            let t = 0 === q ? 0 : ((p.x - a.x) * abx + (p.y - a.y) * aby) / q;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const dx = p.x - (a.x + abx * t), dy = p.y - (a.y + aby * t);
            return Math.hypot(dx, dy);
        }
        function sxOrient(a, b, c) {
            return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        }
        function sxSegSegDist(p1, p2, p3, p4) {
            const d1 = sxOrient(p3, p4, p1), d2 = sxOrient(p3, p4, p2), d3 = sxOrient(p1, p2, p3), d4 = sxOrient(p1, p2, p4);
            if ((d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0)) return 0;
            return Math.min(sxPtSegDist(p1, p3, p4), sxPtSegDist(p2, p3, p4), sxPtSegDist(p3, p1, p2), sxPtSegDist(p4, p1, p2));
        }
        // CAPSULE STAGE 2 (ruled 2026-11-02 14:05, Jason): the
        // stadium interval core of sxChordInStadium, exposed as
        // merged parameter intervals on the segment so the
        // crossing evaluator can UNION the paddle's intervals
        // with the icon disc's interval and count every stretch
        // of a foreign line once. sxChordInStadium keeps its
        // exact standing value (the same merge, summed).
        function sxStadiumIntervals(segA, segB, axisA, axisB, r) {
            const dx = segB.x - segA.x, dy = segB.y - segA.y, seglen = Math.hypot(dx, dy);
            if (seglen < 1e-12) return [];
            const ux = axisB.x - axisA.x, uy = axisB.y - axisA.y, ql = Math.hypot(ux, uy), ex = ux / ql, ey = uy / ql, nx = -ey, ny = ex;
            const p0e = (segA.x - axisA.x) * ex + (segA.y - axisA.y) * ey, p0n = (segA.x - axisA.x) * nx + (segA.y - axisA.y) * ny, de = dx * ex + dy * ey, dn = dx * nx + dy * ny, iv = [];
            let t0 = 0, t1 = 1, ok = !0;
            for (const [p, d, lo, hi] of [ [ p0e, de, 0, ql ], [ p0n, dn, -r, r ] ]) {
                if (Math.abs(d) < 1e-12) {
                    if (p < lo || p > hi) ok = !1;
                } else {
                    let ta = (lo - p) / d, tb = (hi - p) / d;
                    if (ta > tb) { const tt = ta; ta = tb; tb = tt; }
                    t0 = Math.max(t0, ta), t1 = Math.min(t1, tb);
                    if (t0 > t1) ok = !1;
                }
            }
            if (ok) iv.push([ t0, t1 ]);
            for (const c of [ axisA, axisB ]) {
                const ox = segA.x - c.x, oy = segA.y - c.y, A = dx * dx + dy * dy, B = 2 * (ox * dx + oy * dy), C = ox * ox + oy * oy - r * r, D = B * B - 4 * A * C;
                if (D >= 0) {
                    const sq = Math.sqrt(D);
                    iv.push([ Math.max(0, (-B - sq) / (2 * A)), Math.min(1, (-B + sq) / (2 * A)) ]);
                }
            }
            iv.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
            const out = [];
            let cs = -1, ce = -1;
            for (const [a, b] of iv) {
                if (a > ce) {
                    if (ce >= 0) out.push([ cs, ce ]);
                    cs = a, ce = b;
                } else ce = Math.max(ce, b);
            }
            if (ce >= 0) out.push([ cs, ce ]);
            return out;
        }
        function sxChordInStadium(segA, segB, axisA, axisB, r) {
            const seglen = Math.hypot(segB.x - segA.x, segB.y - segA.y);
            let tot = 0;
            for (const iv of sxStadiumIntervals(segA, segB, axisA, axisB, r)) tot += iv[1] - iv[0];
            return tot * seglen;
        }
        // The parameter interval of a segment inside a disc
        // (centre c, radius r), or null when the segment misses
        // the disc - the icon-disc half of the Stage 2 union.
        function sxDiscInterval(segA, segB, c, r) {
            const dx = segB.x - segA.x, dy = segB.y - segA.y, A = dx * dx + dy * dy;
            if (A < 1e-24 || !(r > 0)) return null;
            const ox = segA.x - c.x, oy = segA.y - c.y, B = 2 * (ox * dx + oy * dy), C = ox * ox + oy * oy - r * r, D = B * B - 4 * A * C;
            if (D < 0) return null;
            const sq = Math.sqrt(D), t0 = Math.max(0, (-B - sq) / (2 * A)), t1 = Math.min(1, (-B + sq) / (2 * A));
            return t1 > t0 ? [ t0, t1 ] : null;
        }
        function sxStadiumPoly(a, b, r) {
            const ux = b.x - a.x, uy = b.y - a.y, L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L, nx = -ey, ny = ex, pts = [], base = Math.atan2(ny, nx);
            for (let i = 0; i <= 14; i++) {
                const ang = base - Math.PI * i / 14;
                pts.push({ x: b.x + r * Math.cos(ang), y: b.y + r * Math.sin(ang) });
            }
            for (let i = 0; i <= 14; i++) {
                const ang = base + Math.PI - Math.PI * i / 14;
                pts.push({ x: a.x + r * Math.cos(ang), y: a.y + r * Math.sin(ang) });
            }
            let area = 0;
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i], q = pts[(i + 1) % pts.length];
                area += p.x * q.y - q.x * p.y;
            }
            if (area < 0) pts.reverse();
            return pts;
        }
        function sxConvexClipArea(subject, clip) {
            const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
            let out = subject.slice();
            for (let i = 0; i < clip.length; i++) {
                const A = clip[i], B = clip[(i + 1) % clip.length];
                if (!out.length) break;
                const inp = out;
                out = [];
                for (let j = 0; j < inp.length; j++) {
                    const P = inp[j], Q = inp[(j + 1) % inp.length], cp = cross(A, B, P), cq = cross(A, B, Q);
                    if (cq >= -1e-12) {
                        if (cp < -1e-12) {
                            const t = cp / (cp - cq);
                            out.push({ x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t });
                        }
                        out.push(Q);
                    } else if (cp >= -1e-12) {
                        const t = cp / (cp - cq);
                        out.push({ x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t });
                    }
                }
            }
            if (out.length < 3) return 0;
            let area = 0;
            for (let i = 0; i < out.length; i++) {
                const p = out[i], q = out[(i + 1) % out.length];
                area += p.x * q.y - q.x * p.y;
            }
            return Math.abs(area) / 2;
        }
        function sxProperIntersect(p1, p2, p3, p4) {
            const d1 = sxOrient(p3, p4, p1), d2 = sxOrient(p3, p4, p2), d3 = sxOrient(p1, p2, p3), d4 = sxOrient(p1, p2, p4);
            return d1 * d2 < 0 && d3 * d4 < 0;
        }
        // [SX-PREDICATES-END]
        function sxBB(a, b, pad) {
            return [ Math.min(a.x, b.x) - pad, Math.min(a.y, b.y) - pad, Math.max(a.x, b.x) + pad, Math.max(a.y, b.y) + pad ];
        }
        function sxBBHit(p, q) {
            return p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3];
        }
        function sxBBHitPad(p, q, pad) {
            return p[0] <= q[2] + pad && q[0] - pad <= p[2] && p[1] <= q[3] + pad && q[1] - pad <= p[3];
        }
        function sxLineSeg(geo, o) {
            return o < geo.topics.length ? geo.topics[o].M : geo.spokes[o - geo.topics.length].seg;
        }
        function sxInnerSeg(geo, o) {
            return o < geo.topics.length ? geo.topics[o].I : geo.spokes[o - geo.topics.length].seg;
        }
        // [SX-EVAL-BEGIN]
        function sxIdxCloud(geo, idx) {
            return idx < geo.topics.length ? geo.topics[idx].cloud : geo.spokes[idx - geo.topics.length].cloud;
        }
        function sxEvalCross(geo, v, o) {
            if (o === v) return 0;
            // Repulsion v1 only (geo.sxRepExcl, set solely by
            // sxRepulsionRun): same-branch pairs are blind, exactly as
            // the displayed roster treats them. Every other caller
            // leaves the flag unset and sees the standing evaluation.
            if (geo.sxRepExcl && sxIdxCloud(geo, o) === sxIdxCloud(geo, v)) return 0;
            const T = geo.topics[v], line = sxLineSeg(geo, o), lb = o < geo.topics.length ? geo.topics[o].bbM : geo.spokes[o - geo.topics.length].bb;
            // CAPSULE STAGE 2 (ruled 2026-11-02 14:05, Jason):
            // the paddle is priced exactly as before, and the
            // victim's ICON DISC - centre at the paint's icon
            // seat T.node, radius T.iconR = sxIconRadius at the
            // topic's depth, both set in finishTopic - is
            // superimposed on it. The pair is priced on the UNION
            // of the two regions, never their sum: a stretch of
            // the foreign line inside the disc is priced at the
            // disc's width (chord / 2 iconR, so one full disc
            // crossing counts one), a stretch inside the paddle
            // but outside the disc keeps the standing paddle rate
            // (chord / 2 hw), and the overlap of the two regions
            // is counted ONCE, at the disc's rate. The prefilter
            // bbox is the union bbox bbU so a disc-only incursion
            // is not culled before it is measured. Graze and
            // inner are untouched: graze already stands down
            // whenever a cross pair exists, so no pair is priced
            // twice across terms either.
            if (!sxBBHitPad(T.bbU || T.bbS, lb, T.hw)) return 0;
            const rI = T.iconR || 0, nearPaddle = sxSegSegDist(line[0], line[1], T.S[0], T.S[1]) < T.hw, nearDisc = rI > 0 && !!T.node && sxPtSegDist(T.node, line[0], line[1]) < rI;
            if (!nearPaddle && !nearDisc) return 0;
            const seglen = Math.hypot(line[1].x - line[0].x, line[1].y - line[0].y);
            if (seglen < 1e-12) return 0;
            const sIv = sxStadiumIntervals(line[0], line[1], T.S[0], T.S[1], T.hw), dIv = nearDisc ? sxDiscInterval(line[0], line[1], T.node, rI) : null;
            let stad = 0, both = 0;
            for (const iv of sIv) {
                stad += Math.max(0, iv[1] - iv[0]);
                if (dIv) both += Math.max(0, Math.min(iv[1], dIv[1]) - Math.max(iv[0], dIv[0]));
            }
            const disc = dIv ? Math.max(0, dIv[1] - dIv[0]) : 0, val = (disc > 0 ? disc * seglen / (2 * rI) : 0) + (stad - both > 0 ? (stad - both) * seglen / (2 * T.hw) : 0);
            return val > 0 ? val : 0;
        }
        function sxEvalGraze(geo, maps, i, j) {
            if (geo.sxRepExcl && sxIdxCloud(geo, i) === sxIdxCloud(geo, j)) return 0;
            if ((maps.cross.get(i * SX_PAIR_STRIDE + j) || 0) > 0 || (maps.cross.get(j * SX_PAIR_STRIDE + i) || 0) > 0) return 0;
            const A = geo.topics[i], B = geo.topics[j];
            // PER-DIRECTION GRAZE (ruled 2026-11-02 19:30 CST,
            // Jason): each capsule is a stadium at its OWN
            // topic's half-width, the graze band runs from the
            // wider half-width (neither centre line inside the
            // other's band) to the sum of the two half-widths
            // (bands just touching), and the overlap area is
            // priced EACH DIRECTION SEPARATELY - the direction
            // crossing B divides by B's own F squared, the
            // direction crossing A by A's own F squared; the
            // pair carries the sum. With equal depths this
            // reduces to the standing band, priced twice at
            // the shared F squared (once per direction).
            if (!sxBBHitPad(A.bbS, B.bbS, A.hw + B.hw)) return 0;
            const d = sxSegSegDist(A.S[0], A.S[1], B.S[0], B.S[1]);
            if (d < Math.max(A.hw, B.hw) || d >= A.hw + B.hw) return 0;
            const area = sxConvexClipArea(sxStadiumPoly(A.S[0], A.S[1], A.hw), sxStadiumPoly(B.S[0], B.S[1], B.hw));
            return area > 0 ? area / (B.F * B.F) + area / (A.F * A.F) : 0;
        }
        function sxEvalInner(geo, p, q) {
            if (geo.sxRepExcl && sxIdxCloud(geo, p) === sxIdxCloud(geo, q)) return 0;
            const A = sxInnerSeg(geo, p), B = sxInnerSeg(geo, q), ba = p < geo.topics.length ? geo.topics[p].bbI : geo.spokes[p - geo.topics.length].bb, bb = q < geo.topics.length ? geo.topics[q].bbI : geo.spokes[q - geo.topics.length].bb;
            if (!sxBBHit(ba, bb)) return 0;
            return sxProperIntersect(A[0], A[1], B[0], B[1]) ? 1 : 0;
        }
        function sxNewMaps() {
            return { cross: new Map, graze: new Map, inner: new Map, tc: 0, tg: 0, ti: 0, invT: null, invS: null, adjC: new Map, adjG: new Map, adjI: new Map };
        }
        function sxAdjTouch(maps, kind, k, add) {
            const adj = "cross" === kind ? maps.adjC : "graze" === kind ? maps.adjG : maps.adjI;
            if (!adj) return;
            const a = Math.floor(k / SX_PAIR_STRIDE), b = k % SX_PAIR_STRIDE;
            for (const e of [ a, b ]) {
                let s = adj.get(e);
                if (add) {
                    if (!s) adj.set(e, s = new Set);
                    s.add(k);
                } else if (s) {
                    s.delete(k);
                    if (!s.size) adj.delete(e);
                }
            }
        }
        function sxStorePair(geo, maps, kind, k, val) {
            const map = maps[kind];
            const old = map.get(k) || 0;
            if (old === val) return;
            if (old) { map.delete(k); sxInvAdd(geo, maps, kind, k, -old); sxAdjTouch(maps, kind, k, !1); }
            if (val > 0) { map.set(k, val); sxInvAdd(geo, maps, kind, k, val); sxAdjTouch(maps, kind, k, !0); }
            if ("cross" === kind) maps.tc += val - old; else if ("graze" === kind) maps.tg += val - old; else maps.ti += val - old;
        }
        function sxInvAdd(geo, maps, kind, k, delta) {
            if (!maps.invT) return;
            const N = geo.topics.length, a = Math.floor(k / SX_PAIR_STRIDE), b = k % SX_PAIR_STRIDE;
            if ("cross" === kind) {
                maps.invT[a] += delta > 0 ? 1 : -1;
                if (b < N) maps.invT[b] += delta > 0 ? 1 : -1; else maps.invS[b - N] += delta > 0 ? 1 : -1;
            } else if ("graze" === kind) {
                maps.invT[a] += delta > 0 ? 1 : -1, maps.invT[b] += delta > 0 ? 1 : -1;
            } else {
                if (a < N) maps.invT[a] += delta > 0 ? 1 : -1; else maps.invS[a - N] += delta > 0 ? 1 : -1;
                if (b < N) maps.invT[b] += delta > 0 ? 1 : -1; else maps.invS[b - N] += delta > 0 ? 1 : -1;
            }
        }
        function sxFullEval(geo, maps) {
            const N = geo.topics.length, M = N + geo.spokes.length;
            for (let v = 0; v < N; v++) for (let o = 0; o < M; o++) {
                if (o === v) continue;
                const val = sxEvalCross(geo, v, o);
                if (val > 0) sxStorePair(geo, maps, "cross", v * SX_PAIR_STRIDE + o, val);
            }
            for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
                const val = sxEvalGraze(geo, maps, i, j);
                if (val > 0) sxStorePair(geo, maps, "graze", i * SX_PAIR_STRIDE + j, val);
            }
            for (let p = 0; p < M; p++) for (let q = p + 1; q < M; q++) {
                const val = sxEvalInner(geo, p, q);
                if (val > 0) sxStorePair(geo, maps, "inner", p * SX_PAIR_STRIDE + q, val);
            }
            return { crossing: maps.tc, graze: maps.tg, inner: maps.ti, E: maps.tc + maps.tg + maps.ti };
        }
        // [SX-EVAL-END]
