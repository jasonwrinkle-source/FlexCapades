        // ===== Map layout geometry ==============================================
        // One pipeline owns spoke radii, collision relief, crossing assignment,
        // and angular nudging. Keep this order stable: each later pass consumes the
        // coordinates established by the pass before it.
        const er = Object.freeze({
            fullTurn: 2 * Math.PI,
            inwardExclusion: Math.PI / 6,
            halfExclusion: Math.PI / 12,
            spread: 11 * Math.PI / 6,
            pitch: 150,
            minimumRadius: 170
        });
        function sxWrapAngle(e) {
            return Math.atan2(Math.sin(e), Math.cos(e));
        }
        const nr = Object.freeze({
            spread: 11 * Math.PI / 6,
            halfSpread: 11 * Math.PI / 12,
            inwardExclusion: Math.PI / 6,
            referenceSpread: 2 * Math.PI / 3,
            pitch: er.pitch,
            minimumRadius: er.minimumRadius
        });
        function sxFanAngle(e, t, n) {
            const i = Math.max(0, Number(t) || 0);
            if (!i) return sxWrapAngle(e);
            const a = Math.ceil(i / 2), r = i % 2 == 1 ? 1 : -1;
            return sxWrapAngle(e + Math.max(-nr.halfSpread, Math.min(nr.halfSpread, r * a * (Number(n) || 0))));
        }
        function sxFanAngles(e, t, n) {
            const i = Math.max(0, Number(t) || 0);
            if (!i) return [];
            const a = Math.ceil((i - 1) / 2), r = a > 0 ? nr.spread / (2 * a + 1) : 0, o = Math.max(Math.abs(Number(n) || 0), r);
            return !o || a * o <= nr.halfSpread ? Array.from({
                length: i
            }, (t, n) => sxFanAngle(e, n, o)) : Array.from({
                length: i
            }, (e, t) => -nr.halfSpread + nr.spread * (t + .5) / i).slice().sort((e, t) => Math.abs(e) - Math.abs(t) || e - t).map(t => sxWrapAngle(e + t));
        }
        const rr = Object.freeze({
            // --- Spoke length calculations (uniform sibling radii) ---------------
            slotAngle: sxFanAngle,
            fanAngles: sxFanAngles,
            childFanAngles: (e, t, n) => sxFanAngles(e, t, n),
            stepForRadius: e => nr.pitch / Math.max(1, e),
            cloudRadiusFor(e) {
                const t = Math.max(nr.minimumRadius, e * nr.pitch / nr.referenceSpread / .82), n = Math.ceil(Math.max(0, (Number(e) || 0) - 1) / 2), i = n > 0 ? n * nr.pitch / nr.halfSpread : 0;
                return Math.max(t, i);
            },
            branchDepth: e => Math.max(0, ...(e.topics || []).map(e => rr.renderedSpokeLength(e) + (e.topic.isSubcategory && e.children && e.children.length ? 1.18 * (e.childCloudRadius || 0) + pr.topicIcon + rr.CONTROL_STATION + rr.LABEL_ALLOWANCE : 0))),
            renderedSpokeLength(e) {
                const t = e.cloudRadius || 0, n = e.topic && e.topic.label || "";
                let i = t;
                try {
                    i = Za.topicSpokeEstimate(n, t).spokeLength;
                } catch (e) { window.SX.sxErrLog("layout-measure", e); }
                if (e.topic && e.topic.isSubcategory) {
                    const hubR1 = typeof sxIconRadius === "function" ? sxIconRadius(1) : pr.categoryIcon / 2;
                    const hubR2 = typeof sxIconRadius === "function" ? sxIconRadius(2) : pr.subcategoryIcon / 2;
                    i = Math.max(i, hubR1 + hubR2 + 96, sxSpokeBase(e.cloudCount, 1));
                    try {
                        const est = Za.topicSpokeEstimate(n, t);
                        i = Za.hubSpokeLength(n, est.fontSize, i, hubR1, hubR2);
                    } catch (e) { window.SX.sxErrLog("layout-measure", e); }
                }
                var subMul = 1, cloudMul = 1, kinkMul = 1;
                if (e.topic && e.topic.isSubcategory) {
                    var so = (mn.nodeOverrides && (mn.nodeOverrides[e.topic.id] || mn.nodeOverrides[e.topic.label])) || (mn.subcatOverrides && mn.subcatOverrides[e.topic.label]);
                    if (so) {
                        if (typeof so.length === "number" && so.length > 0) subMul = so.length;
                        if (typeof so.cloud === "number" && so.cloud > 0) cloudMul = so.cloud;
                    }
                }
                if (e.topic && !e.topic.isSubcategory) {
                    var ko = (mn.nodeOverrides && (mn.nodeOverrides[e.topic.id] || mn.nodeOverrides[e.topic.label])) || (mn.kinkOverrides && mn.kinkOverrides[e.topic.id]);
                    if (ko && typeof ko.length === "number" && ko.length > 0) kinkMul = ko.length;
                }
                return i * (e.topic && e.topic.isSubcategory ? mn.subLen * subMul : mn.spokeLen * kinkMul) * ("grow" === mn.collision ? 1.22 : "shrink" === mn.collision ? .72 : "off" === mn.collision ? .56 : 1);
            },
            CONTROL_STATION: 54,
            LABEL_ALLOWANCE: 44,
            branchExpanded: e => (e.topics || []).some(e => e.topic.isSubcategory && e.children && e.children.length),
            MAX_CASCADE_PASSES: 8,
            MAX_TOPIC_GROWTH: 1100,
            ELEMENT_CLEARANCE: 30,
            topicElementRadius(e) {
                const t = e.topic || e.child || {}, n = t.isSubcategory ? pr.subcategoryIcon : pr.topicIcon;
                let i = 0;
                try {
                    i = Za.measure(t.label || "", t.isSubcategory || !e.child ? sxFontCoef(2) : sxFontCoef(3));
                } catch (e) { window.SX.sxErrLog("layout-measure", e); }
                return Math.max(n / 2 + rr.ELEMENT_CLEARANCE * mn.pad * mn.repulsion * (mn.repulsionEnabled === !1 ? 0 : 1), n / 2 + rr.CONTROL_STATION, Math.min(260, i / 2 + 34 * mn.pad * mn.repulsion * (mn.repulsionEnabled === !1 ? 0 : 1)));
            },
            _lineEndpoint(e, t) {
                const n = e.child ? e.cloudRadius || 0 : rr.renderedSpokeLength(e);
                return {
                    x: t.x + Math.cos(e.cloudAngle) * n,
                    y: t.y + Math.sin(e.cloudAngle) * n
                };
            },
            _rotateSibling(e, t) {
                const n = Math.atan2(Math.sin(t - e.cloudAngle), Math.cos(t - e.cloudAngle));
                e.cloudAngle = sxWrapAngle(t), (e.children || []).forEach(e => {
                    e.cloudAngle = sxWrapAngle(e.cloudAngle + n);
                });
            },
            // --- Angular nudge -------------------------------------------------
            // Gently separates adjacent siblings without changing their radius.
            applyAngularNudge(e, t) {
                if (!mn.nudge || !Array.isArray(e) || e.length < 2) return;
                const n = e.map(e => ({
                    item: e,
                    rel: Math.atan2(Math.sin(e.cloudAngle - t), Math.cos(e.cloudAngle - t))
                })).sort((e, t) => e.rel - t.rel), i = Math.max(Math.PI / 45, Math.min(Math.PI / 7, Math.atan2(8 * rr.SPOKE_HALF_WIDTH + 32 * mn.pad * mn.repulsion * (mn.repulsionEnabled === !1 ? 0 : 1), 190)));
                for (let e = 1; e < n.length; e++) {
                    const t = n[e].rel - n[e - 1].rel;
                    if (t >= i) continue;
                    const a = Math.min(Math.PI / 24, (i - t) / 2);
                    n[e - 1].rel -= a, n[e].rel += a;
                }
                n.forEach(e => rr._rotateSibling(e.item, t + e.rel));
            },
            // --- Crossing minimizer (sibling angular assignment) -----------------
            _segmentsCross(e, t) {
                const n = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x);
                if ([ e.a, e.b ].some(e => [ t.a, t.b ].some(t => Math.hypot(e.x - t.x, e.y - t.y) < .5))) return !1;
                const i = n(e.a, e.b, t.a), a = n(e.a, e.b, t.b), r = n(t.a, t.b, e.a), o = n(t.a, t.b, e.b);
                return i * a < -.01 && r * o < -.01;
            },
            _siblingSegments(e, t) {
                const n = [];
                return e.forEach(e => {
                    const i = rr._lineEndpoint(e, t);
                    n.push({
                        a: t,
                        b: i
                    }), (e.children || []).forEach(e => {
                        n.push({
                            a: i,
                            b: rr._lineEndpoint(e, i)
                        });
                    });
                }), n;
            },
            _crossingScore(e, t) {
                let n = 0;
                for (let i = 0; i < e.length; i++) {
                    for (let t = i + 1; t < e.length; t++) rr._segmentsCross(e[i], e[t]) && n++;
                    for (const a of t) rr._segmentsCross(e[i], a) && n++;
                }
                return n;
            },
            minimizeSiblingCrossings(e, t, n) {
                if (!mn.crossmin || !Array.isArray(e) || e.length < 2) return rr._siblingSegments(e || [], t);
                for (let i = 0; i < 2; i++) {
                    let i = !1;
                    for (let a = 0; a < e.length - 1; a++) {
                        const r = e[a], o = e[a + 1], s = r.cloudAngle, l = o.cloudAngle, c = rr._crossingScore(rr._siblingSegments(e, t), n);
                        rr._rotateSibling(r, l), rr._rotateSibling(o, s), rr._crossingScore(rr._siblingSegments(e, t), n) < c ? i = !0 : (rr._rotateSibling(r, s), 
                        rr._rotateSibling(o, l));
                    }
                    if (!i) break;
                }
                return rr._siblingSegments(e, t);
            },
            minimizeCrossings(e) {
                if (!mn.crossmin || !Array.isArray(e)) return;
                const t = {
                    x: pr.centerX,
                    y: pr.centerY
                }, n = e.map(e => ({
                    a: t,
                    b: rr.branchAnchor(e)
                }));
                e.forEach(e => {
                    const t = rr.branchAnchor(e), i = rr.minimizeSiblingCrossings(e.topics || [], t, n);
                    n.push(...i), (e.topics || []).filter(e => e.children && e.children.length).forEach(e => {
                        const i = rr._lineEndpoint(e, t), a = rr.minimizeSiblingCrossings(e.children, i, n);
                        n.push(...a);
                    });
                });
            },
            // --- Collision avoidance: local grow/shrink ---------------------------
            resolveRadialSiblings(e, allowShrink = !0, itemGate = null, itemArm = null) {
                if ("off" === mn.collision || !Array.isArray(e) || e.length < 2) return;
                e.forEach(item => {
                    // _radialBase20 signature invalidation (E3): the
                    // captured base is recaptured whenever it is not
                    // finite OR the item's governing signature
                    // (_radialBase20Sig, see dkRadialBaseInfo) differs
                    // from the current key - from the item's fit target
                    // when fit-armed, else from its current cloudRadius,
                    // with the legacy max(1, ...) capture floor. With an
                    // unchanged signature there is NO recapture: the base
                    // captured in the first resolver round of a solve
                    // survives unchanged into the second round. A
                    // recapture driven by a signature mismatch - against
                    // the wrapper's own stored signature, or, for the
                    // fresh wrappers each fr() run allocates, against the
                    // same stable identity's entry in the driver's
                    // base-state registry - is recorded in the DeKnotter
                    // run log as 'base-recapture' with the item's stable
                    // key; a first-ever capture is not a recapture and is
                    // not logged. The registry is refreshed either way.
                    const info = dkRadialBaseInfo(item), prev = dkBaseStates.get(info.key), prevSig = "string" == typeof item._radialBase20Sig ? item._radialBase20Sig : prev ? prev.sig : null;
                    item._radialFit20 = info.fit, item._radialKey20 = info.key;
                    if (!Number.isFinite(item._radialBase20) || item._radialBase20Sig !== info.sig) {
                        const mismatch = null !== prevSig && prevSig !== info.sig;
                        item._radialBase20 = Math.max(1, null != info.fit ? info.fit : Number(item.cloudRadius) || 1), item._radialBase20Sig = info.sig, mismatch && dkLog.push({
                            type: "base-recapture",
                            key: info.key,
                            branch: dkCtx ? dkCtx.branch : null,
                            phase: dkCtx ? dkCtx.phase : null,
                            base: item._radialBase20,
                            sig: info.sig
                        });
                    }
                    dkBaseStates.set(info.key, {
                        base: item._radialBase20,
                        sig: item._radialBase20Sig
                    });
                });
                // Fit floor (E3, wired in E4): for a fit-armed item the
                // resolver floor IS its fit target, not max(82, 0.58 ×
                // base). _radialFit20 carries the item's registered
                // target whenever one exists; non-fit items keep the
                // legacy floor and cap exactly.
                const t = e => Number.isFinite(e._radialFit20) ? e._radialFit20 : Math.max(82, .58 * e._radialBase20), n = e => e._radialBase20 + rr.MAX_TOPIC_GROWTH, i = (e, t, n, i, a, r) => {
                    const o = e.cloudRadius, s = t.cloudRadius, l = Math.cos(e.cloudAngle) * o - Math.cos(t.cloudAngle) * s, c = Math.sin(e.cloudAngle) * o - Math.sin(t.cloudAngle) * s, d = Math.hypot(l, c), u = rr.topicElementRadius(e) + rr.topicElementRadius(t);
                    if (d + .5 >= u) return null;
                    const p = [], h = (e, t, n, i) => {
                        const a = e.cloudRadius, r = t.cloudRadius, o = Math.cos(e.cloudAngle - t.cloudAngle) * r, s = Math.max(0, r * r - o * o);
                        if (s >= u * u) return;
                        const l = Math.sqrt(Math.max(0, u * u - s)), c = o - l - 2, d = o + l + 2;
                        c < a && c >= n && p.push({
                            item: e,
                            radius: c,
                            delta: c - a,
                            shrink: 1
                        }), d > a && d <= i && p.push({
                            item: e,
                            radius: d,
                            delta: d - a,
                            shrink: 0
                        });
                    };
                    return h(e, t, n, i), h(t, e, a, r), p.filter(e => (!1 !== allowShrink || 1 !== e.shrink) && (!itemGate || 1 !== e.shrink || itemGate(e.item))).filter(e => "grow" === mn.collision ? e.delta > 0 || (1 === e.shrink && itemArm && itemArm(e.item)) : "shrink" !== mn.collision || e.delta < 0).filter(e => !(itemArm && e.delta > 0 && itemArm(e.item))).sort((e, t) => Math.abs(e.delta) - Math.abs(t.delta) || t.shrink - e.shrink)[0] || null;
                    // Group 3d fix (symptom #1, toggles move nothing): the
                    // last filter above is new. An item whose auto-shrink
                    // is armed enters this resolver already carrying the
                    // armed compaction factor (clouds 0.74x / spokes
                    // 0.76x, applied in frCloudLayout / frCollisionPasses)
                    // - but sibling separation then grew it back out
                    // toward the un-shrunk radius (the pair separation
                    // floor for dense child clouds lands within a few
                    // units of the un-shrunk radius), so the delivered
                    // layout showed no movement at all (Fleet 3: 0 of 466
                    // nodes). Armed items may still shrink or hold here;
                    // they may not grow. Separation for an armed pair is
                    // achieved by the unarmed partner growing, or not at
                    // all - the overlap trade the armed shrink commands.
                    // Unarmed items are untouched (itemArm null or false
                    // passes every candidate exactly as before).
                };
                for (let a = 0; a < 16; a++) {
                    let a = !1;
                    for (let r = 0; r < e.length; r++) for (let o = r + 1; o < e.length; o++) {
                        const s = e[r], l = e[o], c = i(s, l, t(s), n(s), t(l), n(l));
                        // Fit deviation (E4): an outward push that sibling
                        // separation forces on a fit item is allowed (its
                        // floor is the target, so it can never be pushed
                        // below it), but never silent - each push is
                        // recorded with the item's stable key, its
                        // target, and the radius it was pushed to.
                        c && (Number.isFinite(c.item._radialFit20) && c.radius > c.item._radialFit20 + 1e-9 && dkLog.push({
                            type: "fit-deviation",
                            key: c.item._radialKey20 || null,
                            target: c.item._radialFit20,
                            delivered: c.radius
                        }), c.item.cloudRadius = c.radius, a = !0);
                    }
                    if (!a) break;
                }
            },
            topicPosition(e, t, n) {
                const i = rr.renderedSpokeLength(t);
                return {
                    x: n.x + Math.cos(t.cloudAngle) * i,
                    y: n.y + Math.sin(t.cloudAngle) * i
                };
            },
            branchAnchor(e) {
                const t = sxBranchSpokeLength(e.entry.branch);
                return {
                    x: pr.centerX + Math.cos(e.angle) * t,
                    y: pr.centerY + Math.sin(e.angle) * t
                };
            },
            // --- Expansion relief ------------------------------------------------
            // Expanded subtrees yield space through bounded branch/topic growth.
            applyBranchReliefPass(e, t, n) {
                const i = new Map;
                if (scCtx && scCtx.r6Abort) return !1;
                e.forEach((t, n) => {
                    const a = e[(n + 1) % e.length];
                    if (a === t) return;
                    const r = rr.branchAnchor(t), o = rr.branchAnchor(a), s = Math.hypot(r.x - o.x, r.y - o.y), l = rr.branchDepth(t) + rr.branchDepth(a) - s;
                    if (l <= 0) return;
                    const c = rr.branchExpanded(t), d = rr.branchExpanded(a), adds = c && !d ? [ [ a, t, l ] ] : d && !c ? [ [ t, a, l ] ] : c && d ? [ [ t, a, l / 2 ], [ a, t, l / 2 ] ] : [];
                    // Scoped solve (T3, L5): a relief candidate
                    // whose source or target branch is frozen is
                    // suppressed, counted, and logged as a boundary
                    // event (pass 0 = the branch relief pass);
                    // candidates between two recompute-set branches
                    // accumulate exactly as before.
                    adds.forEach(([tgt, src, amt]) => {
                        if (scCtx && (scSectorFrozen(tgt) || scSectorFrozen(src))) return void scReliefBoundary(scCtx, scSectorName(src), scSectorName(tgt), 0);
                        i.set(tgt, (i.get(tgt) || 0) + amt);
                    });
                });
                let a = !1;
                return i.forEach((e, i) => {
                    const r = t.get(i) || 0, o = Math.min(e, rr.MAX_TOPIC_GROWTH - r);
                    if (o <= 0) return;
                    t.set(i, r + o);
                    const s = Math.max(1, i.topicCloudRadius), l = (s + o) / s;
                    i.topicCloudRadius = s + o, (i.topics || []).forEach(e => {
                        // Fit guard (E4): branch relief never scales a
                        // fit item's cloudRadius - nor a fit
                        // subcategory's childCloudRadius - and every
                        // would-be touch of a fit item is logged.
                        const fv = dkFitTargetValueFor(e);
                        if (null != fv) dkLog.push({
                            type: "fit-relief-skip",
                            key: dkRadialBaseInfo(e).key,
                            target: fv,
                            delivered: Number.isFinite(e.cloudRadius) ? e.cloudRadius : null,
                            via: "branch-relief"
                        }); else e.cloudRadius = (e.cloudRadius || 0) * l, e.childCloudRadius && (e.childCloudRadius *= l);
                        n.add(e);
                    }), a = !0;
                }), a;
            },
            cascadeReliefPass(e, t, n) {
                if (scCtx && scCtx.r6Abort) return !1;
                // Scoped solve (T3, L5): rSrc records, per growth
                // demand, the sector whose obstacles exert the
                // pressure (the demand's source branch), and itemSec
                // maps each topic item to its owning sector (the
                // target branch) - the application loop below
                // suppresses any demand whose source or target
                // branch is frozen. Both maps are inert bookkeeping
                // when no scope is active.
                const i = e.length, a = new Map(e.map(e => [ e, rr.branchAnchor(e) ])), r = new Map, rSrc = new Map, itemSec = new Map, o = (e, t, n) => {
                    if (!e.length) return;
                    const i = rr.topicPosition(t, n, a.get(t)), o = rr.topicElementRadius(n), srcSec = t;
                    e.forEach(e => {
                        const t = i.x - e.x, a = i.y - e.y, s = Math.hypot(t, a), l = e.r + o - s;
                        if (l <= 1 || s < .001) return;
                        const c = Math.cos(n.cloudAngle) * (t / s) + Math.sin(n.cloudAngle) * (a / s);
                        var d, u;
                        c <= .1 || (d = n, (u = l / c) > 0 && (!r.has(d) || u > r.get(d)) && (r.set(d, u), rSrc.set(d, srcSec)));
                    });
                };
                scCtx && e.forEach(sec => (sec.topics || []).forEach(tp => itemSec.set(tp, sec)));
                e.forEach((n, r) => {
                    const s = a.get(n), l = [ n, e[(r + 1) % i], e[(r - 1 + i) % i] ].filter((e, t, n) => n.indexOf(e) === t);
                    (n.topics || []).forEach(e => {
                        const i = Boolean(e.topic.isSubcategory && e.children && e.children.length);
                        if (!i && !t.has(e)) return;
                        const a = rr.topicPosition(n, e, s), r = [];
                        i ? e.children.forEach(e => {
                            r.push({
                                x: a.x + Math.cos(e.cloudAngle) * (e.cloudRadius || 0),
                                y: a.y + Math.sin(e.cloudAngle) * (e.cloudRadius || 0),
                                r: pr.topicIcon / 2 + rr.ELEMENT_CLEARANCE
                            });
                        }) : r.push({
                            x: a.x,
                            y: a.y,
                            r: rr.topicElementRadius(e)
                        }), l.forEach(t => {
                            (t.topics || []).forEach(n => {
                                n !== e && o(r, t, n);
                            });
                        });
                    });
                });
                let s = !1;
                return r.forEach((e, i) => {
                    const a = n.get(i) || 0, r = Math.min(e, rr.MAX_TOPIC_GROWTH - a);
                    if (r <= .5) return;
                    // Scoped solve (T3, L5): a growth demand whose
                    // source branch (pressure) or target branch (the
                    // item's owner) is frozen is suppressed, counted,
                    // and logged as a boundary event at the current
                    // cascade pass. The pass's return value still
                    // reflects only applied growth, so the cascade
                    // terminates by its own rules.
                    if (scCtx) {
                        const scTgt = itemSec.get(i), scSrc = rSrc.get(i);
                        if (scSectorFrozen(scTgt) || scSectorFrozen(scSrc)) return void scReliefBoundary(scCtx, scSectorName(scSrc), scSectorName(scTgt), scCtx.reliefPass || 0);
                    }
                    // Fit guard (E4): cascade relief never grows a fit
                    // item away from its target - the skip is logged.
                    const fv = dkFitTargetValueFor(i);
                    if (null != fv) return void dkLog.push({
                        type: "fit-relief-skip",
                        key: dkRadialBaseInfo(i).key,
                        target: fv,
                        delivered: Number.isFinite(i.cloudRadius) ? i.cloudRadius : null,
                        via: "cascade-relief"
                    });
                    i.cloudRadius = (i.cloudRadius || 0) + r, n.set(i, a + r), t.add(i), s = !0;
                }), s;
            },
            applyExpansionRelief(e) {
                if (e.length <= 1 || "off" === mn.collision || "shrink" === mn.collision) return;
                const t = new Set, n = new Map, i = new Map;
                rr.applyBranchReliefPass(e, i, t);
                // Scoped solve (T3, L5): the context carries the
                // 1-based cascade pass number so boundaryLog entries
                // name the pass that produced them (the branch
                // relief pass above is pass 0); under the R6 abort
                // flag the cascade stops at once - pass accounting
                // is otherwise unchanged.
                for (let i = 0; i < rr.MAX_CASCADE_PASSES; i++) {
                    if (scCtx) {
                        if (scCtx.r6Abort) break;
                        scCtx.reliefPass = i + 1;
                    }
                    if (!rr.cascadeReliefPass(e, t, n)) break;
                }
            },
