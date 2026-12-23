            (function() {
                const e = In.querySelector(".common-overlap-layer");
                if (!e) return;
                const t = document.createElementNS("http://www.w3.org/2000/svg", "g");
                t.setAttribute("class", "common-overlap-layer branch-relation-layer"), t.setAttribute("aria-hidden", "true"), 
                e.querySelectorAll(":scope > .common-overlap-link").forEach(e => t.appendChild(e)), 
                t.childNodes.length ? (In.appendChild(t), e.childNodes.length || e.remove()) : e.childNodes.length || e.remove();
            })();
            (function() {
                // Segment paint (P1) splice: re-insert each retained
                // frozen segment whose branch the string build just
                // skipped. The segment's extracted pieces are moved
                // back into the captured group as direct children
                // (stems, then controls, then label, then badge;
                // pieces already inside the group stay where they
                // are), then a deep clone of the assembled group is
                // spliced into the layer at its capture-order
                // position. The clone is what gets spliced - never
                // the long-lived captured original - so the wiring
                // passes below attach exactly one set of listeners,
                // exactly as for a fresh-built group. From here on
                // the spliced group is indistinguishable from a fresh
                // one for the settle pass, extraction and overlay.
                // Blit session (P3): while a session is live and
                // this paint continues it (same frozen set), the
                // frozen segments are NOT spliced into the visible
                // flow at all - the raster image stands in for them
                // and the end-of-paint step (blitPaintEnd) vaults the
                // captured segments instead. Boundary events logged
                // by this paint's solve do not break the session:
                // under a contained scope they are suppressed
                // coupling candidates that do not change frozen
                // geometry.
                if (blitSess && blitSess.swapped && scCtx && blitSameFrozen(scCtx.frozenBranches, blitSess.frozen)) return;
                if (!scSeg || !scSeg.size) return;
                const scTSp0 = performance.now();
                try {
                    const present = new Map;
                    In.querySelectorAll(".node-group[data-layout-key]:not(.layout-exit-clone)").forEach(el => {
                        el.parentNode === In && present.set(el.dataset.layoutKey, el);
                    });
                    // Ordered-walk insertion (P1 perf): the splice
                    // candidates are resolved up front, under the same
                    // skip conditions the per-clone loop applied, then
                    // sorted by their scSegOrder position (stable; a
                    // key missing from scSegOrder sorts as -1, exactly
                    // where the old indexOf scan started) and each
                    // clone's anchor is found by one cursor walk over
                    // the initially-present keys in scSegOrder order,
                    // instead of a per-clone indexOf + forward rescan.
                    // Insertions only ever add candidates at their own
                    // positions, so the first initially-present key
                    // after a candidate's position is exactly the
                    // anchor the rescan found.
                    const scOrderIx = new Map;
                    scSegOrder && scSegOrder.forEach((k, ix) => { scOrderIx.has(k) || scOrderIx.set(k, ix); });
                    const scCands = [];
                    scSeg.forEach((seg, key) => {
                        if (!seg.branch || !scSkipped.has(seg.branch) || present.has(key)) return;
                        const el = scKeep.get(key);
                        el && scCands.push({ seg: seg, key: key, el: el, ix: scOrderIx.has(key) ? scOrderIx.get(key) : -1 });
                    }), scCands.sort((a, b) => a.ix - b.ix);
                    const scPresentSeq = [], scPresentIx = [];
                    scSegOrder && scSegOrder.forEach(k => { present.has(k) && (scPresentSeq.push(k), scPresentIx.push(scOrderIx.get(k))); });
                    let scCur = 0;
                    scCands.forEach(cand => {
                        const seg = cand.seg, key = cand.key, el = cand.el;
                        const scTA0 = performance.now();
                        seg.stems.forEach(p => {
                            p && p.parentNode !== el && el.appendChild(p);
                        }), seg.controls.forEach(p => {
                            p && p.parentNode !== el && el.appendChild(p);
                        }), seg.label && seg.label.parentNode !== el && el.appendChild(seg.label), seg.badge && seg.badge.parentNode !== el && el.appendChild(seg.badge);
                        let incomplete = !1;
                        (seg.labelStack && (!seg.label || seg.label.parentNode !== el)) && (incomplete = !0), (seg.badgeStack && (!seg.badge || seg.badge.parentNode !== el)) && (incomplete = !0), 
                        (seg.controlsStack && seg.controls.some(p => !p || p.parentNode !== el)) && (incomplete = !0), (seg.stemsStack && seg.stems.some(p => !p || p.parentNode !== el)) && (incomplete = !0), 
                        incomplete && scSegDiverged++;
                        const clone = el.cloneNode(!0);
                        scTAsm += performance.now() - scTA0;
                        const scTI0 = performance.now();
                        while (scCur < scPresentSeq.length && scPresentIx[scCur] <= cand.ix) scCur++;
                        const anchor = scCur < scPresentSeq.length ? present.get(scPresentSeq[scCur]) : null;
                        anchor ? In.insertBefore(clone, anchor) : In.appendChild(clone), present.set(key, clone), scSegDone.add(key), scTIns += performance.now() - scTI0;
                    });
                } catch (_) { window.SX.sxErrLog("layout-scoped-paint-splice", _); }
                scTSplice = performance.now() - scTSp0;
            })();
            sxWireMapListeners();
            if (vn) {
                const e = In.querySelector(`.hidden-count-badge[data-id="${CSS.escape(vn)}"]`), t = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                e && Bt && !t && "function" == typeof e.animate && e.animate([ {
                    opacity: .55,
                    filter: "brightness(1)"
                }, {
                    opacity: 1,
                    filter: "brightness(1.35)"
                }, {
                    opacity: 1,
                    filter: "brightness(1)"
                } ], {
                    duration: 300,
                    easing: "cubic-bezier(.2,.8,.2,1)"
                }), vn = null;
            }
            yield;
            // Settle Engine (Build 2026-11-21): Delegated to 03e2-settle-engine.js.
            // Two-pass settle: Pass 1 seats every icon, widget, and label;
            // Pass 2 (sxFinaliseStems) re-emits tapered stems from settled endpoints.
            try {
                yield* sxRunNodeSettle(scCtx, blitSess);
            } catch (e) {
                console.warn("Direction controls kept at their fallback positions.", e);
            }
            try {
                if (!In.querySelector(":scope > .spoke-underlay")) {
                    const e = document.createElementNS("http://www.w3.org/2000/svg", "g");
                    e.setAttribute("class", "spoke-underlay"), e.setAttribute("aria-hidden", "true");
                    const sxUnderGroups = Array.from(In.querySelectorAll(".node-group[data-layout-key]"));
                    for (let sxUi = 0; sxUi < sxUnderGroups.length; sxUi++) {
                        const t = sxUnderGroups[sxUi];
                        if (performance.now() - sxBootSlice >= 40) { yield; sxBootSlice = performance.now(); }
                        const n = [];
                        t.querySelectorAll(vr).forEach(el => {
                            __sxClosestAction(el, "directionControl") || __sxClosestAction(el, "secondGenRatingControls") || el.classList.contains("visual-rail") && el.classList.contains("rating-rail") || n.push(el);
                        });
                        if (!n.length) continue;
                        const i = document.createElementNS("http://www.w3.org/2000/svg", "g");
                        i.setAttribute("class", `${t.getAttribute("class") || ""} spoke-underlay-item`);
                        const a = t.getAttribute("style");
                        a && i.setAttribute("style", a), i.dataset.spokeFor = t.dataset.layoutKey, n.forEach(el => i.appendChild(el)),
                        e.appendChild(i);
                    }
                    e.childNodes.length && In.insertBefore(e, In.firstChild);
                }
            } catch (e) {
                console.warn("Spoke underlay kept in groups.", e);
            }
            window.SX.sxLoad && window.SX.sxLoad(93 /* F5 checkpoint: spoke underlays and geometry settled */);
            yield "paint";
            const S = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, $ = new Set, E = [], A = [], C = [], M = "lite" === Kp ? 18 : 48;
            In.querySelectorAll("[data-layout-key]").forEach(e => {
                const t = e.dataset.layoutKey, n = {
                    x: Number(e.dataset.layoutX),
                    y: Number(e.dataset.layoutY)
                }, i = r.has(t), o = r.get(t);
                if ($.add(t), fn.set(t, n), a && !S && i && o && Number.isFinite(o.x) && Number.isFinite(o.y)) {
                    const t = o.x - n.x, i = o.y - n.y, a = Math.hypot(t, i);
                    a > .5 && E.push({
                        group: e,
                        dx: t,
                        dy: i,
                        distance: a
                    });
                } else a && !S && r.size && !i && !e.classList.contains("is-hidden") && C.length < M && C.push(e);
            }), a && !S && (o.forEach((e, t) => {
                $.has(t) || (e.style.pointerEvents = "none", e.setAttribute("aria-hidden", "true"), 
                e.classList.add("layout-exit-clone"), e.querySelectorAll("[tabindex]").forEach(e => e.removeAttribute("tabindex")), 
                In.appendChild(e), A.push(e));
            }), function(e, n, i) {
                const a = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, r = void 0 !== Kp && "lite" === Kp, o = Boolean(window.CSS && CSS.supports && CSS.supports("transform", "translate3d(0px,0px,0px)"));
                if (a) return void n.forEach(e => e.remove());
                const s = Boolean(Bt && !r && o), l = o ? e : [];
                if (!l.length && !n.length && !i.length) return;
                // LAYOUT-GLIDE SIGNAL (tweening Job B): fire only when
                // moved nodes actually glide (l non-empty) - never on
                // a paint with no moves. Enter/exit fades alone do
                // not count as a glide.
                l.length && sxLayoutGlideSignal(l.length);
                const c = e => {
                    if (!s) return;
                    e.classList.add("rich-layout"), ((e, t) => {
                        if (!s) return;
                        const i = e.dataset.layoutKey, a = sxNodeRegistry[i] || {}, r = a.parentId || (a.branch ? catId(a.branch) : ""), o = Number(e.dataset.layoutX), l = Number(e.dataset.layoutY), c = r && (In.querySelector(`[data-layout-key="${CSS.escape(r)}"]`) || n.find(e => e.dataset.layoutKey === r)), d = c ? {
                            x: Number(c.dataset.layoutX),
                            y: Number(c.dataset.layoutY)
                        } : null;
                        d && Number.isFinite(o) && Number.isFinite(l) && Number.isFinite(d.x) && Number.isFinite(d.y) && (e.style.setProperty(`--layout-${t}-dx`, .16 * (d.x - o) + "px"), 
                        e.style.setProperty(`--layout-${t}-dy`, .16 * (d.y - l) + "px"));
                    })(e, e.classList.contains("layout-exit-clone") ? "exit" : "enter"), e.querySelectorAll(".topic-stem,.visual-rail,.selected-spoke,.group-heat").forEach(e => {
                        e.classList.add("rich-line-draw"), e.setAttribute("pathLength", "1");
                    });
                    const t = e.dataset && e.dataset.layoutKey ? In.querySelector(`.spoke-underlay-item[data-spoke-for="${CSS.escape(e.dataset.layoutKey)}"]`) : null;
                    t && (t.classList.add("rich-layout"), t.querySelectorAll(".topic-stem,.visual-rail,.selected-spoke,.group-heat,.tapered-stem,.hanky-midline").forEach(e => {
                        e.classList.add("rich-line-draw"), e.setAttribute("pathLength", "1");
                    }));
                };
                Cn.classList.add("is-layout-moving");
                const d = e => e.dataset && e.dataset.layoutKey ? In.querySelector(`.spoke-underlay-item[data-spoke-for="${CSS.escape(e.dataset.layoutKey)}"]`) : null;
                l.forEach(e => {
                    e.group.style.setProperty("--layout-dx", `${e.dx}px`), e.group.style.setProperty("--layout-dy", `${e.dy}px`), 
                    e.group.classList.add("layout-transition", "layout-move-start"), s && e.group.classList.add("rich-layout");
                    const t = d(e.group);
                    t && (t.style.setProperty("--layout-dx", `${e.dx}px`), t.style.setProperty("--layout-dy", `${e.dy}px`), 
                    t.classList.add("layout-transition", "layout-move-start"), s && t.classList.add("rich-layout"));
                }), i.forEach(e => {
                    e.classList.add("layout-transition", "layout-enter-start"), c(e);
                    const t = d(e);
                    t && t.classList.add("layout-transition", "layout-enter-start");
                }), n.forEach(e => {
                    e.classList.add("layout-transition"), c(e);
                }), Cn.getBoundingClientRect(), Qp = requestAnimationFrame(() => {
                    Qp = 0, l.forEach(e => {
                        e.group.classList.remove("layout-move-start");
                        const t = d(e.group);
                        t && t.classList.remove("layout-move-start");
                    }), i.forEach(e => {
                        e.classList.remove("layout-enter-start");
                        const t = d(e);
                        t && t.classList.remove("layout-enter-start");
                    }), n.forEach(e => e.classList.add("layout-exit-active"));
                }), Zp = t.setTimeout(sxClearLayoutMotion, s ? 650 : l.length || i.length ? 560 : 430);
            }(E, A, C));
            // The walks below move every visible name and rating control.
            // They used to be one generator step. WebKit stayed inside
            // that step long enough that the boot dial, the 12s failsafe,
            // and a waiting page.evaluate never ran. A bare yield returns
            // the step to Mr, whose chunk budget gives the event loop a
            // frame. The synchronous render path calls next() straight
            // through, so those yields do not paint a gap.
            let sxStackSlice = performance.now();
            const sxOldOverlay = In.querySelector(".node-interaction-overlay");
            sxOldOverlay && sxOldOverlay.remove();
            const sxOverlay = document.createElementNS("http://www.w3.org/2000/svg", "g");
            sxOverlay.setAttribute("class", "node-interaction-overlay");
            const sxStackGroups = Array.from(In.querySelectorAll(".node-group:not(.is-hidden)"));
            for (let sxGi = 0; sxGi < sxStackGroups.length; sxGi++) {
                const e = sxStackGroups[sxGi];
                const n = e.querySelector(":scope > .hidden-count-badge");
                if (n && sxOverlay.appendChild(n), isSubId(e.dataset.layoutKey)) {
                    const a = Number(e.dataset.layoutX), r = Number(e.dataset.layoutY);
                    if (Number.isFinite(a) && Number.isFinite(r)) {
                        const hit = document.createElementNS("http://www.w3.org/2000/svg", "circle"), topicHit = e.querySelector(":scope > .concept-hit"), topicIcon = e.querySelector(":scope > .topic-icon"), d = Number(topicIcon && topicIcon.dataset.diameter);
                        hit.setAttribute("class", "category-toggle-hit category-icon-hit"), hit.setAttribute("data-id", e.dataset.layoutKey), 
                        hit.setAttribute("cx", a.toFixed(2)), hit.setAttribute("cy", r.toFixed(2)), hit.setAttribute("r", String(Number.isFinite(d) && d > 0 ? d / 2 : sxIconRadius(2))), 
                        hit.setAttribute("aria-hidden", "true");
                        const o = topicHit && topicHit.dataset.uiTooltip;
                        o && (hit.dataset.uiTooltip = o, hit.setAttribute("data-tooltip-hover-only", ""), sxBindMapTooltip(hit)), 
                        hit.addEventListener("click", sxOnSpokeClick), sxOverlay.appendChild(hit);
                    }
                } else if (isCatId(e.dataset.layoutKey)) {
                    const label = e.querySelector(":scope > .category-label");
                    if (label) {
                        const clone = label.cloneNode(!0);
                        clone.setAttribute("class", "category-toggle-hit"), clone.setAttribute("data-id", e.dataset.layoutKey), 
                        clone.removeAttribute("tabindex"), clone.removeAttribute("role"), clone.removeAttribute("aria-label"), 
                        clone.removeAttribute("aria-expanded"), clone.setAttribute("aria-hidden", "true"), clone.addEventListener("click", sxOnSpokeClick), 
                        sxOverlay.appendChild(clone);
                        // Branch-label zoom (2026-11-15): the real label
                        // paints above its overlay clone and swallows
                        // the click, so bind the same handler to the
                        // label itself. Marker-guarded: the overlay
                        // pass re-runs per render.
                        if (!label.dataset.sxLabelZoom) {
                            label.addEventListener("click", sxOnSpokeClick), label.dataset.sxLabelZoom = "1";
                        }
                    }
                    const a = Number(e.dataset.layoutX), r = Number(e.dataset.layoutY);
                    if (Number.isFinite(a) && Number.isFinite(r)) {
                        const hit = document.createElementNS("http://www.w3.org/2000/svg", "circle"), topicHit = e.querySelector(":scope > .concept-hit"), branchIcon = e.querySelector(":scope > .branch-icon"), d = Number(branchIcon && branchIcon.dataset.diameter);
                        hit.setAttribute("class", "category-toggle-hit category-icon-hit"), hit.setAttribute("data-id", e.dataset.layoutKey), 
                        hit.setAttribute("cx", a.toFixed(2)), hit.setAttribute("cy", r.toFixed(2)), hit.setAttribute("r", String(Number.isFinite(d) && d > 0 ? d / 2 : sxIconRadius(1))), 
                        hit.setAttribute("aria-hidden", "true");
                        const o = topicHit && topicHit.dataset.uiTooltip;
                        o && (hit.dataset.uiTooltip = o, hit.setAttribute("data-tooltip-hover-only", ""), sxBindMapTooltip(hit)), 
                        hit.addEventListener("click", sxOnSpokeClick), sxOverlay.appendChild(hit);
                    }
                }
                if (performance.now() - sxStackSlice >= 40) {
                    yield;
                    sxStackSlice = performance.now();
                }
            }
            sxOverlay.childNodes.length && In.appendChild(sxOverlay);
            const sxCenterToggle = In.querySelector("[data-center-branch-toggle-wrap]");
            sxCenterToggle && In.appendChild(sxCenterToggle);
            const sxLabelExisting = In.querySelector(":scope > .map-label-stack");
            if (sxLabelExisting) In.appendChild(sxLabelExisting);
            else {
                const sxLabels = document.createElementNS("http://www.w3.org/2000/svg", "g");
                sxLabels.setAttribute("class", "map-label-stack");
                for (let sxGi = 0; sxGi < sxStackGroups.length; sxGi++) {
                    const e = sxStackGroups[sxGi];
                    const labelNode = e.querySelector(":scope > .category-label, :scope > .map-label");
                    if (labelNode) {
                        const stackItem = document.createElementNS("http://www.w3.org/2000/svg", "g");
                        stackItem.setAttribute("class", "map-label-stack-item" + (e.classList.contains("is-unrated") ? " is-unrated" : ""));
                        const stackStyle = e.getAttribute("style");
                        stackStyle && stackItem.setAttribute("style", stackStyle);
                        if ((e.classList.contains("is-dim") || e.classList.contains("is-unrated")) && !e.classList.contains("is-preview")) {
                            stackItem.setAttribute("opacity", ".18");
                        }
                        stackItem.appendChild(labelNode), sxLabels.appendChild(stackItem);
                    }
                    if (performance.now() - sxStackSlice >= 40) {
                        yield;
                        sxStackSlice = performance.now();
                    }
                }
                sxLabels.childNodes.length && In.appendChild(sxLabels);
            }
            const sxOldControls = In.querySelector(":scope > .direction-control-stack");
            sxOldControls && sxOldControls.remove();
            const sxControls = document.createElementNS("http://www.w3.org/2000/svg", "g");
            sxControls.setAttribute("class", "direction-control-stack");
            const sxControlGroups = Array.from(In.querySelectorAll(".node-group:not(.is-hidden):not(.rating-control-stack-item)"));
            for (let sxGi = 0; sxGi < sxControlGroups.length; sxGi++) {
                const e = sxControlGroups[sxGi];
                const controls = Array.from(e.querySelectorAll(":scope > .direction-control"));
                if (controls.length) {
                    const stackItem = document.createElementNS("http://www.w3.org/2000/svg", "g");
                    stackItem.setAttribute("class", "node-group rating-control-stack-item" + (e.classList.contains("is-unrated") ? " is-unrated" : ""));
                    const stackStyle = e.getAttribute("style");
                    stackStyle && stackItem.setAttribute("style", stackStyle);
                    if ((e.classList.contains("is-dim") || e.classList.contains("is-unrated")) && !e.classList.contains("is-preview")) {
                        stackItem.setAttribute("opacity", ".18");
                    }
                    controls.forEach(el => stackItem.appendChild(el)), sxControls.appendChild(stackItem);
                }
                if (performance.now() - sxStackSlice >= 40) {
                    yield;
                    sxStackSlice = performance.now();
                }
            }
            sxControls.childNodes.length && In.appendChild(sxControls);
            // Q3 hub-icon hit raise: the label stack and the
            // direction-control (rating) stack are appended after
            // the interaction overlay in this pass, so at fit view
            // a neighbour's detached rating hit paths paint over a
            // branch hub icon's own centre and swallow its taps.
            // Move ONLY the icon hit circles into a fresh layer
            // appended last in this pass, so the icon's hit area
            // resolves to its own branch group; the label clones
            // and hidden-count badges stay in the overlay, in
            // their existing paint order.
            const sxStaleIconLayer = In.querySelector(":scope > .category-icon-hit-layer");
            sxStaleIconLayer && sxStaleIconLayer.remove();
            const sxIconHits = In.querySelectorAll(".node-interaction-overlay > circle.category-icon-hit");
            if (sxIconHits.length) {
                const sxIconLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
                sxIconLayer.setAttribute("class", "category-icon-hit-layer"), sxIconHits.forEach(el => sxIconLayer.appendChild(el)), 
                In.appendChild(sxIconLayer);
            }
            // Q3 selection sync: mirror every RENDERED selection
            // change into the Layout Editor, including the paths
            // that mutate the selection without notifying -
            // label/icon toggle taps (Si/$i), rating-target
            // clears, and profile resets all assign Lt and land
            // here through Mr(). A change to null is a map-side
            // clear, mirrored as an editor clear. Editor-
            // initiated selection (API selectNode) does not
            // render, so it never echoes back through here.
            if (Lt !== sxSelEditorMirrored) {
                sxSelEditorMirrored = Lt;
                try {
                    const ui = window.SX.SEXCAPADES_LAYOUT_UI;
                    if (ui) {
                        if (Lt) ui.selectNode && ui.selectNode(Lt); else ui.clearSelection && ui.clearSelection();
                    }
                } catch (err) { window.SX.sxErrLog("layout-select-sync", err); }
            }
            window.SX.sxLoad && window.SX.sxLoad(96 /* F5 checkpoint: DOM stacks, interaction overlays, and controls installed */);
            yield "paint";
            Nt && function(e, t) {
                const n = Array.from(In.querySelectorAll(".direction-control")).find(n => n.dataset.id === e && n.dataset.direction === t), i = n && __sxClosestAction(n, "nodeGroup");
                i && (i.appendChild(n), In.appendChild(i));
            }(Nt.id, Nt.direction), sxRefreshSyncGlance(), Jt(), (i.forceRepaint || innerWidth > 620 && Object.keys(wt).length) && sxReflowMapViewBox();
            window.SX.sxLoad && window.SX.sxLoad(98 /* F5 checkpoint: Scribe summary and framing ready */);
            yield "paint";
            window.SX.sxLoad && window.SX.sxLoad(100 /* F5 checkpoint contract: pipeline complete */);
            // Scoped paint (T3), restore half: swap each retained
            // frozen .node-group element back in place of the fresh
            // element this paint built for the same key. The frozen
            // node's delivered state is by construction its pre-op
            // state (freeze replay + the settle guard above), so the
            // retained element - same object, byte-identical markup
            // - IS the correct post-op rendering; the post-processing
            // segment above ran on the fresh twin, whose geometry
            // inputs are identical, and its whole-viewport steps
            // (relations layer, label/control stacks, spoke
            // underlay, interaction overlay) hold fresh elements
            // whose frozen-incident content is likewise identical.
            // Any fresh/retained markup divergence is counted, not
            // hidden. Recompute-set groups keep their fresh
            // elements and listeners untouched.
            if (scKeep && scKeep.size) try {
                let kept = scSegDone.size, diverged = scSegDiverged;
                scKeep.forEach((el, key) => {
                    // Segment paint (P1): keys spliced from captured
                    // segments have no fresh twin - the lookup below
                    // would find the spliced clone, which must never
                    // be replaced by the captured original or counted
                    // here; spliced keys are already accounted in
                    // kept/diverged from the segment mechanism.
                    if (scSegDone.has(key)) return;
                    const fresh = In.querySelector(`.node-group[data-layout-key="${CSS.escape(key)}"]:not(.layout-exit-clone)`);
                    if (!fresh || fresh === el) return;
                    fresh.outerHTML !== el.outerHTML && diverged++, fresh.replaceWith(el), kept++;
                }), dkLog.push({
                    type: "scoped-paint",
                    retained: kept,
                    captured: scSeg ? scSeg.size : scKeep.size,
                    diverged: diverged
                });
            } catch (_) { window.SX.sxErrLog("layout-scoped-paint", _); }
            try {
                yield* sxFinaliseStems();
            } catch (_) { window.SX.sxErrLog("layout-stem-finalise-restore", _); }
            // Segment paint (P1) phase timings for this scoped paint,
            // recorded only in dkLog (no console output): capture =
            // segment capture, assemblyClone = per-group assembly +
            // deep clone inside the splice, spliceInsert = anchor
            // search + insertion inside the splice, spliceTotal = the
            // whole splice IIFE, rest = everything else in Ar.
            if (scSeg && scSeg.size) {
                const scTTot = performance.now() - scT0, scR1 = e => Math.round(10 * e) / 10;
                dkLog.push({
                    type: "segment-timing",
                    capture: scR1(scTCap),
                    assemblyClone: scR1(scTAsm),
                    spliceInsert: scR1(scTIns),
                    spliceTotal: scR1(scTSplice),
                    rest: scR1(scTTot - scTCap - scTSplice),
                    total: scR1(scTTot)
                });
            }
            // Blit session (P3), end-of-paint step - where the T3
            // restore block sits: start a session after a burst's
            // first scoped paint, or run a continuing session
            // paint's vault/image step (see blitPaintEnd at the
            // scCtx declarations).
            try {
                const sxGlanceRings = In && In.querySelector(".center-glance-rings");
                sxGlanceRings && In.appendChild(sxGlanceRings);
            } catch (_) { window.SX.sxErrLog("03e4-paint-generator:906", _); }
            try {
                blitPaintEnd(scKeep, scSeg);
            } catch (_) {
                window.SX.sxErrLog("layout-blit-end", _);
            try {
                yield* sxFinaliseStems();
            } catch (_) { window.SX.sxErrLog("layout-stem-finalise-blit", _); }
            }
            try {
                const activeId = Mt && vt[Mt] ? Mt : "__default__";
                const isDirty = Boolean(typeof yt !== "undefined" && yt[activeId]);
                if (!isDirty && In && In.childNodes.length > 0) {
                    sxActiveVaultKey = sxGetMapVaultKey(activeId);
                    sxActiveVaultProfileId = activeId;
                    sxSaveWarmBootCache(activeId);
                }
            } catch (_) { window.SX.sxErrLog("03e4-paint-generator:923", _); }
        }
