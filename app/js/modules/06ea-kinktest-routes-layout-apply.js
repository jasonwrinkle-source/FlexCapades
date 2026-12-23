        function ktRender() {
            const per = 10, total = ix.length, pages = Math.ceil(total / per);
            ktPage = Math.max(0, Math.min(ktPage, pages - 1));
            const start = ktPage * per, end = Math.min(start + per, total);
            let h = "";
            for (let k = start; k < end; k++) {
                const e = ix[k];
                h += `<article class="test-question"><div class="test-question-text"><b>${e.number}.</b> ${sxEscapeHtmlText(e.question)}</div><div class="test-answer-groups"><div class="test-choice-group" role="group" aria-label="Rating for question ${e.number}">${sxChoiceButtonMarkup("1 \u00b7 Never", "1", "answer", k)}${sxChoiceButtonMarkup("2 \u00b7 Not my thing", "2", "answer", k)}${sxChoiceButtonMarkup("3 \u00b7 Enjoy", "3", "answer", k)}${sxChoiceButtonMarkup("4 \u00b7 Really enjoy", "4", "answer", k)}</div></div></article>`;
            }
            h += `<div class="test-pager" role="navigation" aria-label="Test pages"><button type="button" class="action-btn" data-kt-nav="prev"${ktPage === 0 ? " disabled" : ""}>\u2190 Previous</button><span class="test-pager-info"></span>`;
            h += ktPage < pages - 1 ? `<button type="button" class="action-btn primary" data-kt-nav="next" disabled>Next \u2192</button>` : `<span class="test-pager-done">Last page \u2014 use \u201cPreview answers\u201d above when finished.</span>`;
            h += `<button type="button" class="action-btn" data-kt-nav="fill1" title="Testing shortcut: answer 1 (Never) for every question on this page">Fill page with 1s</button></div>`;
            n(Ok, h);
            for (let k = start; k < end; k++) {
                const a = Xk[k];
                if (a && a.answer) {
                    const b = Ok.querySelector(`[data-test-index="${k}"][data-test-value="${a.answer}"]`);
                    b && b.setAttribute("aria-pressed", "true");
                }
            }
            ktPagerState();
        }
        function ktPagerState() {
            if ("kinktest" !== Gk) return;
            const per = 10, total = ix.length, pages = Math.ceil(total / per);
            const start = ktPage * per, end = Math.min(start + per, total);
            let n2 = 0, done = true;
            for (let k = start; k < end; k++) {
                if (Xk[k] && Xk[k].answer) n2++; else done = false;
            }
            const info = Ok.querySelector(".test-pager-info");
            info && (info.textContent = `Page ${ktPage + 1} of ${pages} \u00b7 ${n2} of ${end - start} answered`);
            const next = Ok.querySelector('[data-kt-nav="next"]');
            next && (next.disabled = !done);
        }
        function ktNavGo(a) {
            const per = 10, pages = Math.ceil(ix.length / per);
            if ("prev" === a) {
                if (ktPage > 0) { ktPage--; ktRender(); Ok.scrollIntoView({ block: "start" }); }
            } else if ("next" === a) {
                if (ktPage < pages - 1) {
                    const start = ktPage * per, end = Math.min(start + per, ix.length);
                    for (let k = start; k < end; k++) { if (!(Xk[k] && Xk[k].answer)) return; }
                    ktPage++; ktRender(); Ok.scrollIntoView({ block: "start" });
                }
            } else if ("fill1" === a) {
                const start = ktPage * per, end = Math.min(start + per, ix.length);
                for (let k = start; k < end; k++) { Xk[k] || (Xk[k] = {}); Xk[k].answer = "1"; }
                ktRender(); sxWriteTestProgress();
            }
        }
        let rS = !1, oS = !1, sS = !1, lS = !1;
        function sxDecodedRouteText() {
            let e = String(window.SX.SEXCAPADES_START_ROUTE || (window.SX.SEXCAPADES_LAYOUT_ROUTE ? window.SX.SEXCAPADES_LAYOUT_ROUTE(location.hash) : location.hash) || "");
            try {
                e = decodeURIComponent(e);
            } catch (e) { window.SX.sxErrLog("hash-decode", e); }
            // The layout editor upserts &-separated layout-* state tokens
            // into the hash (writeSolverModeHash, layout-solverMidline=...)
            // and can win the race against boot-route evaluation on slow
            // boots; every route matcher below anchors on the bare route,
            // so a suffixed hash silently dropped the route (fleet S4-01).
            // Strip layout state tokens so matchers see the route alone.
            return e.replace(/&layout-[^&]*/g, "");
        }
        function sxListRouteHash() {
            const e = sxDecodedRouteText();
            return !e || /^#\/?app\/?$/i.test(e) ? "" : /^#\/?(app\/)?(?:list|listview)\/?$/i.test(e) ? e : "";
        }
        function sxMapRouteHash() {
            const e = sxDecodedRouteText();
            return /^#\/?app\/(?:map|mapview)\/?$/i.test(e) ? e : "";
        }
        function sxImportRouteHash() {
            const e = sxDecodedRouteText();
            return /^#\/?(?:app\/)?(?:import(?:\/scan)?|scan)\/?$/i.test(e) ? e : "";
        }
        // Popularity list → hypermap fix (2026-10-28, scopes A+B+C):
        // the map-route render is a full rebuild; entered from the
        // Popularity list it ran as one synchronous block - seconds
        // of frozen screen with no indicator, because nothing on
        // this path ever armed one. This entry arms the two existing
        // progress surfaces before the render and defers the render
        // behind the house double-rAF + setTimeout(0) pattern (the
        // layout editor apply() deferral), so the armed state paints
        // before work begins:
        //   - the "Building your map…" overlay session
        //     (window.SX.sxLoadSessionStart): the render's own window.SX.sxLoad
        //     checkpoints drive it, and its map-complete gate holds
        //     it through any settle/blit tail after the paint;
        //   - the #9 paintbrush pill (window.SX.sxPillSessionStart/Finish),
        //     button-marked on the PERSISTENT title-bar view button
        //     (#mapListViewButton) - never the view-menu item
        //     (closeMenu() removes it) and never the list dialog's
        //     own view button (it closes with the dialog). The pill
        //     finishes on the overlay session's onDone - the same
        //     completion signal apply() uses - so pill, overlay and
        //     tail share exactly one window.
        // The render runs chunked via the one-shot
        // window.SX.sxRouteChunkPaint flag consumed in Mr (same 25-50 ms
        // clamp as the boot flag), set immediately before Mr so no
        // other render can take it. When either surface cannot arm
        // (a session is already active), or the map sits in its
        // safe-fallback state (jn - Mr would refuse the paint and
        // no checkpoint would ever drive an armed session), the
        // render runs exactly as before: synchronous, unflagged,
        // inside this call. No dirty check is added (scope D is
        // excluded): the full render still runs on every entry.
        function sxRouteRender() {
            let pillToken = null, armed = !1;
            const pillDone = () => {
                if (!pillToken) return;
                const t = pillToken;
                pillToken = null;
                try {
                    window.SX.sxPillSessionFinish(t);
                } catch (e) { window.SX.sxErrLog("route-render-pill-finish", e); }
            };
            if (!jn) try {
                if ("function" == typeof window.SX.sxPillSessionStart) pillToken = window.SX.sxPillSessionStart({
                    button: document.getElementById("mapListViewButton")
                });
                if ("function" == typeof window.SX.sxLoadSessionStart) armed = !!window.SX.sxLoadSessionStart({
                    onDone: pillDone
                });
            } catch (e) { window.SX.sxErrLog("route-render-arm", e); }
            const render = () => {
                if (armed) window.SX.sxRouteChunkPaint = 50;
                sxRequestMapPaint({
                    animate: !1
                }), sxApplyMapFit();
                if (!armed) pillDone();
            };
            if (armed && window.requestAnimationFrame) requestAnimationFrame(() => requestAnimationFrame(() => SexcapadesRuntime.TimerManager.setTimeout(render, 0))); else render();
        }
        function sxFollowMapRoute() {
            const e = sxMapRouteHash();
            return window.SX.SEXCAPADES_START_ROUTE = "", e ? !oS && (oS = !0, Do.open ? sxCloseHotList() : (In && In.children.length > 0 || sxRouteRender(), !0)) : (oS = !1, !1);
        }
        function sxIsCompareRoute() {
            return /^#\/?(?:app\/)?compare\/?$/i.test(sxDecodedRouteText());
        }
        // #app/compare is the pair glance on the map. Multi-select wins
        // when two or more profiles are already chosen; otherwise every
        // open profile joins the comparison. The view button reads the
        // hash itself.
        function sxShowCompareRoute() {
            if (!sxIsCompareRoute()) {
                if ("compare" === document.documentElement.dataset.sxRoute) delete document.documentElement.dataset.sxRoute;
                return !1;
            }
            document.documentElement.dataset.sxRoute = "compare";
            const all = Object.keys(vt || {}).filter(id => id && id !== Et && vt[id]);
            const picked = (typeof sxListLiveSelections === "function" ? sxListLiveSelections() : []).filter(id => vt[id]);
            const ids = picked.length >= 2 ? picked : all;
            if (ids.length >= 2 && typeof sxSel === "function") {
                sxSel(ids, "set");
                try {
                    sxRefreshSyncGlance();
                } catch (err) {
                    window.SX.sxErrLog("compare-route", err);
                }
            }
            if (typeof window.SX.sxSyncViewButton === "function") window.SX.sxSyncViewButton();
            return !0;
        }
        function sxFollowImportRoute() {
            const e = sxImportRouteHash(), t = Boolean(function() {
                const e = sxDecodedRouteText();
                return /^#\/?(?:app\/)?(?:scan|import\/scan)\/?$/i.test(e) ? e : "";
            }());
            return window.SX.SEXCAPADES_START_ROUTE = "", e ? !sS && (sS = !0, sxOpenProfileImport(), t && ("function" == typeof sxOpenQrCamera ? sxOpenQrCamera() : window.SX.sxLoadImporters && window.SX.sxLoadImporters().then(function() {
                "function" == typeof sxOpenQrCamera && sxOpenQrCamera();
            }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06e-kinktest-routes.js:174", e); })),
            !0) : (sS = !1, !1);
        }
        // Scribe deep-link door REMOVED (owner ruling, 2026-10-27):
        // Scribe's only doorway is the Scribe button - a deep link
        // carries no multi-select context, so the #scribe / #app/scribe
        // hash route (the former fS handler and its hS matcher) is
        // gone, and that hash now boots and navigates exactly like the
        // plain app route. The handler's old no-profile fallback (open
        // the import dialog with a "load a profile first" message) was
        // part of the deep-link door itself, not a separate behavior:
        // the import dialog keeps its own doors (the import route and
        // the add-profile menu), unchanged.
        window.addEventListener("hashchange", () => {
            if (sxIsCompareRoute()) return window.SX.SEXCAPADES_START_ROUTE = "", sxShowCompareRoute(), void sxImportShareHash();
            window.SX.SEXCAPADES_START_ROUTE = "", function() {
                let e = String(location.hash || "");
                try {
                    e = decodeURIComponent(e);
                } catch (e) { window.SX.sxErrLog("hash-decode", e); }
                const t = /^#\/?(app\/)?(?:list|listview)\/?$/i.test(e);
                return t ? (rS = !0, Do.open || sxOpenHotList(Mt && vt[Mt] ? Mt : Et)) : (rS = !1, Do.open && sxCloseHotList(!0, !t && !!sxMapRouteHash() && !oS)), 
                t;
            }() || sxFollowMapRoute(), sxFollowImportRoute(), sxImportShareHash();
        });
        const yS = Boolean(sxListRouteHash()), bS = Boolean(sxMapRouteHash()), vS = Boolean(sxImportRouteHash());
        !function() {
            const t = e.byId("legendRatingDemo");
            if (!t) return;
            const n = Array.from(t.querySelectorAll(".legend-live-control")), i = () => n.forEach(e => {
                e.classList.remove("is-active"), e.querySelector(".legend-direction-pill").setAttribute("aria-expanded", "false");
            }), a = (e, t = !0) => {
                const n = e.querySelector("input"), i = Number(n.value) || 0, a = e.querySelector(".legend-direction-pill");
                n.style.setProperty("--legend-thumb", t ? sxInterestColor(i) : "var(--curious)"), a.style.background = t ? sxInterestColor(i) : "#646d66", 
                a.dataset.tooltipValue = t ? sxSignedNumber(i) : "Unrated", Fs.visibleFor(a) && Fs.show(a, {
                    name: a.dataset.tooltipName,
                    definition: a.dataset.tooltipDefinition,
                    value: a.dataset.tooltipValue
                });
            };
            n.forEach(e => {
                const t = e.querySelector(".legend-direction-pill"), n = e.querySelector("input"), r = e.querySelector(".legend-live-clear");
                t.addEventListener("click", n => {
                    n.preventDefault(), n.stopPropagation();
                    const a = !e.classList.contains("is-active");
                    i(), a && (e.classList.add("is-active"), t.setAttribute("aria-expanded", "true"));
                }), e.addEventListener("mouseenter", () => {
                    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches && (i(), 
                    e.classList.add("is-active"), t.setAttribute("aria-expanded", "true"));
                }), e.addEventListener("mouseleave", () => {
                    e.contains(document.activeElement) || i();
                }), e.addEventListener("focusout", () => requestAnimationFrame(() => {
                    e.contains(document.activeElement) || i();
                })), n.addEventListener("input", () => a(e, !0)), r.addEventListener("click", r => {
                    r.preventDefault(), r.stopPropagation(), n.value = "0", a(e, !1), i(), t.focus({
                        preventScroll: !0
                    });
                }), a(e, !1);
            }), window.SX.sxOnPtr( e => {
                t.contains(e.target) || i();
            }, !0), Jt = () => {
                n.forEach(e => {
                    e.querySelector("input").value = "0", a(e, !1);
                }), i();
            };
        }(), window.SX.SEXCAPADES_LAYOUT_API = {
            apply(e) {
                e = migrateLayoutKeys(e);
                const t = Boolean(e && Object.prototype.hasOwnProperty.call(e, "expandAll"));
                if (Object.assign(mn, e || {}), t) rn.clear(), on.clear(), h.forEach(e => {
                    rn.add(e.name), mn.expandAll && ((e.subcategories || []).forEach(t => on.add(sxResolveSubcategoryId(e.name, t.name))), e.topics.forEach(e => on.add(sxResolveTopicId(e))));
                });
                if (window.SX.SEXCAPADES_LAYOUT) Object.assign(window.SX.SEXCAPADES_LAYOUT, e || {});
                return Cn.classList.toggle("is-static", Boolean(mn.staticMap)), sxRequestMapPaint({
                    animate: !1,
                    forceRepaint: !0
                }), this.get();
            },
            // Q6 chunked apply: the layout editor's armed
            // task-session apply routes here so its paint is stepped
            // one phase per frame (see sxChunkPaint at Ar) and the
            // pipeline's own progress checkpoints paint between
            // phases. Routes exactly like the editor's own dispatch
            // (scoped when a scope is given and applyScoped exists,
            // full otherwise) and resolves only after the stepped
            // paint - including a scoped paint's deferred
            // bookkeeping - has fully settled. The chunk flag is on
            // only for the synchronous dispatch below, so no other
            // render can accidentally go chunked.
            async applyChunked(patch, scope) {
                // Editor paints keep their assessed 12 ms budget; the
                // larger boot slice never leaks into this path (Mr
                // also captures the budget per paint at its start).
                sxChunkPaint = !0, sxChunkBudget = 12;
                let scopedP = null;
                try {
                    if (scope && this.applyScoped) scopedP = this.applyScoped(patch, scope); else this.apply(patch);
                } finally {
                    sxChunkPaint = !1;
                }
                if (scopedP && "function" == typeof scopedP.then) await scopedP; else if (sxPaintPromise) await sxPaintPromise;
                return this.get();
            },
            applyScoped(patch, scope) {
                // Scoped solve (Stage 3, T2): apply a layout patch
                // while every branch outside scope.target ∪
                // scope.ring is FROZEN - its delivered geometry is
                // captured before the patch lands and replayed
                // verbatim at solve completion (see scCtx,
                // scCaptureFrozen, scRestoreFrozen). The patch itself
                // goes through this API's own apply() untouched, so
                // state-write, scheduling, and sync semantics are
                // exactly apply()'s. Any validation failure, an
                // empty/no-op patch, an already-active scope, or the
                // absence of delivered geometry to freeze falls back
                // to the ordinary full apply path with the reason
                // declared in the returned result and in dkLog -
                // never silent. The summary is also recorded in dkLog
                // (type "scoped-apply"), the same place the DeKnotter
                // records its run summaries. Ring-auto (T5): when
                // scope.ring is omitted, the ring is computed by
                // scComputeAutoRing from pre-op delivered geometry
                // (see the declaration below) and written into both
                // the result and the log entry.
                const api = this, names = h.map(b => b.name), valid = new Set(names), target = scope && Array.isArray(scope.target) ? scope.target.map(v => String(v)) : [], dropped0 = () => ({
                    optimiser: 0,
                    relief: 0,
                    clamp: 0
                }), fallback = reason => (api.apply(patch || {}), dkLog.push({
                    type: "scoped-apply",
                    scoped: !1,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozen: [],
                    frozenCount: 0,
                    fallback: reason
                }), {
                    scoped: !1,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozenCount: 0,
                    boundaryLog: [],
                    dropped: dropped0(),
                    fallback: reason
                });
                // Ring-auto (Stage 3, T5): an explicit scope.ring
                // is used verbatim, exactly as before (T4's harness
                // passes one). When the caller omits it, the ring
                // is declared HERE - computed by scComputeAutoRing
                // from pre-op delivered geometry, before the patch
                // applies, never reconstructed after the fact -
                // and the computed ring is what the result object
                // and the dkLog "scoped-apply" entry carry. With
                // no delivered geometry to declare from, the ring
                // stays empty and the scoped path falls back below
                // ("no-delivered-geometry"), as it does today.
                // RING REMOVED (ruled 2026-11-01 01:52, Jason -
                // supersedes ring-auto, Stage 3 T5): the freeze
                // applies to EVERY branch except the target -
                // angular neighbours, the target's nearest
                // neighbour, and branches whose nearest centre is
                // the target are frozen and restored verbatim like
                // every other branch; only the target branch is
                // recomputed. The ring lines are COMMENTED OUT,
                // not deleted ("throw out" = comment out, as
                // throughout this project): an explicit scope.ring
                // is likewise no longer honoured, so every scoped
                // result declares ring: [] and a frozenCount
                // covering every non-target branch.
                let ring = [];
                // let ring = scope && Array.isArray(scope.ring) ? scope.ring.map(v => String(v)) : null;
                // if (null === ring) ring = dkLastBranches && target.length ? scComputeAutoRing(new Set(target), names) : [];
                if (!target.length) return fallback("empty-target");
                const unknown = target.concat(ring).filter(n => !valid.has(n));
                if (unknown.length) return fallback("unknown-branch:" + unknown.join(","));
                // Crossmin rule (T3, L6): minimizeCrossings builds a
                // cross-branch obstacle list in processing order, so
                // while crossmin is on applyScoped declines to scope
                // and runs the ordinary full apply, declared.
                if (mn.crossmin) return fallback("crossmin-on");
                if (scCtx) return fallback("scope-already-active");
                if (!patch || "object" != typeof patch || !Object.keys(patch).length) return fallback("empty-patch");
                const before = api.get();
                // Solve-commit opt-out (Stage 3, T6): a caller
                // whose commit's payload is the solve itself -
                // solver-side state outside the patch changed
                // under a value-identical patch (the DeKnotter's
                // fit and growth phases: the fit registry lives
                // outside API.get()) - declares scope.solveCommit
                // and skips ONLY this no-op decline. Every other
                // validation and decline stands, and no editor
                // caller passes the flag, so editor behaviour is
                // unchanged.
                if (!(scope && scope.solveCommit) && Object.keys(patch).every(k => Object.prototype.hasOwnProperty.call(before, k) && dkStableStringify(before[k]) === dkStableStringify(patch[k]))) return fallback("no-op-patch");
                if (!dkLastBranches) return fallback("no-delivered-geometry");
                const recompute = new Set(target.concat(ring)), frozen = new Set(names.filter(n => !recompute.has(n))), ctx = {
                    targetBranches: new Set(target),
                    ringBranches: new Set(ring),
                    recomputeBranches: recompute,
                    frozenBranches: frozen,
                    boundaryLog: [],
                    dropped: dropped0(),
                    fallback: null,
                    policy: scope && "fallback" === scope.policy ? "fallback" : "contained",
                    opClass: scope && null != scope.opClass ? String(scope.opClass) : scope && null != scope.op ? String(scope.op) : null,
                    reliefPass: 0,
                    r6Abort: !1,
                    capture: scCaptureFrozen(frozen),
                    centers: scCaptureDeliveredCenters(frozen)
                };
                scCtx = ctx;
                // Q6 chunked paints: when the editor's armed apply
                // steps this paint a frame at a time (applyChunked),
                // api.apply returns with the paint still in flight
                // (sxPaintPromise replaced). scCtx must stay in
                // place for the whole paint - Ar consults it in
                // every phase - and the bookkeeping below (which
                // reads solve results such as ctx.r6Abort) must wait
                // until the paint settles, so it lives in
                // finishScoped: unchunked callers run it
                // synchronously right here, exactly as before; a
                // chunked caller gets a promise for the same result,
                // with scCtx cleared first so the R6 fallback paint
                // inside runs unscoped, exactly as it does today.
                let sxPaintP = null;
                const sxPaintBefore = sxPaintPromise;
                try {
                    api.apply(patch);
                    if (sxPaintPromise !== sxPaintBefore) sxPaintP = sxPaintPromise;
                } catch (e) {
                    throw dkLog.push({
                        type: "scoped-apply-exception",
                        target: target.slice(),
                        ring: ring.slice(),
                        message: String(e && e.message || e)
                    }), e;
                } finally {
                    if (!sxPaintP) scCtx = null;
                }
                const finishScoped = () => {
                // R6 trigger (T3, L5): under policy "fallback" the
                // first relief boundary event raised ctx.r6Abort
                // mid-solve; the scoped result is discarded and the
                // ordinary full apply runs instead, with the outcome
                // declared - never silent. The boundaryLog and the
                // dropped counters from the aborted scoped attempt
                // are carried into the result so the pressure that
                // forced the fallback stays visible.
                if (ctx.r6Abort) return api.apply(patch || {}), dkLog.push({
                    type: "scoped-apply",
                    scoped: !1,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozen: [],
                    frozenCount: 0,
                    boundaryLog: ctx.boundaryLog.slice(),
                    dropped: ctx.dropped,
                    fallback: "R6: boundary pressure"
                }), {
                    scoped: !1,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozenCount: 0,
                    boundaryLog: ctx.boundaryLog.slice(),
                    dropped: ctx.dropped,
                    fallback: "R6: boundary pressure"
                };
                return dkLog.push({
                    type: "scoped-apply",
                    scoped: !0,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozen: Array.from(frozen),
                    frozenCount: frozen.size,
                    boundaryLog: ctx.boundaryLog.slice(),
                    dropped: ctx.dropped,
                    fallback: null
                }), {
                    scoped: !0,
                    target: target.slice(),
                    ring: ring.slice(),
                    frozenCount: frozen.size,
                    boundaryLog: ctx.boundaryLog.slice(),
                    dropped: ctx.dropped,
                    fallback: null
                };
                };
                if (sxPaintP) {
                    const settleScoped = () => (scCtx = null, finishScoped());
                    return sxPaintP.then(settleScoped, settleScoped);
                }
                return finishScoped();
            },
