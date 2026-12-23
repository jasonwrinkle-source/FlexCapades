            get: () => ({
                spacing: mn.spacing,
                branchOrder: mn.branchOrder || "landscape-antipodal",
                propFan: Boolean(mn.propFan),
                subcatOrder: Boolean(mn.subcatOrder),
                staggerDensity: mn.staggerDensity !== !1,
                stagger: Boolean(mn.stagger),
                expandAll: Boolean(mn.expandAll),
                collision: mn.collision,
                crossmin: Boolean(mn.crossmin),
                nudge: Boolean(mn.nudge),
                showRelations: Boolean(mn.showRelations),
                spokeLen: Number(mn.spokeLen),
                subLen: Number(mn.subLen),
                pad: Number(mn.pad),
                repulsion: Number(mn.repulsion),
                repulsionEnabled: mn.repulsionEnabled !== !1,
                staticMap: Boolean(mn.staticMap),
                 fontScale: Number(mn.fontScale) || 1,
                 centerRingScale: Number(mn.centerRingScale) || 1,
                 leafOvergrowth: Number(mn.leafOvergrowth) || 100,
                branchOverrides: Object.assign({}, mn.branchOverrides || {}),
                subcatOverrides: Object.assign({}, mn.subcatOverrides || {}),
                kinkOverrides: Object.assign({}, mn.kinkOverrides || {}),
                subcatAngleOffsets: Object.assign({}, mn.subcatAngleOffsets || {}),
                kinkAngleOffsets: Object.assign({}, mn.kinkAngleOffsets || {}),
                branchSpokeAutoShrink: Object.assign({}, mn.branchSpokeAutoShrink || {}),
                subcatSpokeAutoShrink: Object.assign({}, mn.subcatSpokeAutoShrink || {}),
                solverMidline: mn.solverMidline,
                mapSliders: Boolean(mn.mapSliders),
                animations: mn.animations !== false
            }),
            branches: () => h.map(e => e.name),
            topics: () => Object.keys(topicLabelById).map(id => ({ id: id, label: topicLabelById[id] })).sort((a, b) => a.label.localeCompare(b.label)),
            subcategories: () => { const s = new Set(); try { h.forEach(b => (b.subcategories || []).forEach(sc => s.add(sc.name))); } catch (_) { window.SX.sxErrLog("taxonomy-scan", _); } return [...s].sort((a, b) => a.localeCompare(b)); },
            selectNode(e) {
                // Layout Editor → map selection (Build 2026-10-18_1401),
                // the reverse of the map → editor sync in Qsel: picking a
                // branch, subcategory, or kink in the editor's Advanced
                // selects selects that same branch on the map. Accepts a
                // node id (kinks pass theirs directly), a branch display
                // name, or a subcategory display name; reveals the node
                // the way the topic finder's preview does (branch into
                // rn, parent into on) so the selected spoke is visible,
                // then applies the shared selection path's bookkeeping
                // without echoing a notification back to the editor that
                // initiated it - but updates the selection marking in
                // the existing DOM instead of re-rendering (see below).
                if (!e) return !1;
                let id = String(e), t = sxResolveNode(id);
                if (!t) {
                    const c = (h.find(cat => cat.name === id) || {}).id || "";
                    if (sxNodeRegistry[c]) id = c, t = sxNodeRegistry[c]; else {
                        const s = Object.keys(sxNodeRegistry).find(k => {
                            const o = sxNodeRegistry[k];
                            return o && "Subcategory" === o.kind && (o.label === id || o.name === id);
                        });
                        if (s) id = s, t = sxNodeRegistry[s];
                    }
                }
                if (!t) return !1;
                if (t.branch) rn.add(t.branch);
                if (t.parentId) on.add(t.parentId);
                // Selection-state bookkeeping identical to the shared
                // path (selectSpokeNode with notify off): record the
                // selected node, clear any pending rating target. The
                // shared path is selection-only - no re-render: Mr()
                // re-solves and re-renders the whole map from
                // canonical layout state, silently discarding delivered
                // geometry (scoped editor commits, DeKnotter runs) that
                // exists only in the rendered DOM. Selection is
                // geometry-neutral, so the marking the render would
                // produce is applied to the existing DOM instead, via
                // the shared applySelectionMarking (see its comment
                // for the exact end-state contract: the node's own
                // spoke in its node group, the branch's spoke in the
                // branch's line-group underlay, nothing for a
                // subcategory or a topic's parent subcategory).
                Lt = id, Nt = null, sxSelEditorMirrored = id;
                applySelectionMarking(id, t);
                return !0;
            },
            clearSelection() {
                // Deselect/back (Build 2026-10-19_0543): the one clear
                // path behind the Layout Editor's Clear selection button,
                // the Advanced selects' empty option, and Escape-as-back.
                // Mirrors selectSpokeNode's bookkeeping in reverse: clear
                // the selected node and any pending rating target.
                // Geometry-neutral like selectNode: no re-render (a full
                // solve would discard delivered geometry) - the marking
                // is removed from the existing DOM instead, and the
                // map-selection-dim observer clears sel-keep /
                // has-selection in response. Returns whether anything
                // was selected so callers can chain (Escape closes only
                // when clear).
                return clearSpokeSelection();
            },
            deknotter: (() => {
                // Pre-load stub for the deknotter cascade pack
                // (data-deknotter.js via window.SX.sxLoadDeknotter;
                // the real object is 02n5-deknotter-api.js, which
                // replaces this stub and the .anneal alias on load).
                // Truthful where core state alone answers: active/
                // log/blitSessionActive/end read dkCtx/dkLog/
                // blitSigActive (02l1, core); baseState reads
                // dkBaseStates (02l, core); the fit-target surface
                // (set/clear/clearAll/fitTargets/computeFitTarget/
                // armFitForBranch/fitReport) runs on the core fit
                // registry and helpers (02m) the solver itself
                // consults, so registering a target pre-load behaves
                // exactly as before the carve; snapshot/canonical/
                // gate are pure over core helpers. Those bodies are
                // verbatim. Async driver entries (run, measureCloud,
                // measureCloudsAll, shrinkKinksToLabel) load the
                // pack and re-invoke on the real object. The sync
                // driver entries that need pack code or must not
                // start half-loaded (begin, applyPhase,
                // autofitMeasure, computeAutofitPatch, restore) kick
                // the load and throw a retryable error; the layout
                // editor gates on the load before calling them.
                const sxDkGateThrow = () => {
                    try {
                        const p = window.SX && typeof window.SX.sxLoadDeknotter === "function" ? window.SX.sxLoadDeknotter() : null;
                        if (p && typeof p.catch === "function") p.catch(() => { /* load failure surfaces on the retryable throw below */ });
                    } catch (_) { /* loader absent: the throw below is the report */ }
                    throw new Error("Deknotter pack is still loading \u2014 try again in a moment.");
                };
                const sxDkReinvoke = (name, args) => {
                    if (!window.SX || typeof window.SX.sxLoadDeknotter !== "function") return Promise.reject(new Error("Deknotter pack is still loading \u2014 try again in a moment."));
                    return window.SX.sxLoadDeknotter().then(() => {
                        const real = window.SX.SEXCAPADES_LAYOUT_API.deknotter;
                        if (!real || real === stub || real.__sxPackStub) throw new Error("Deknotter pack failed to load \u2014 try again in a moment.");
                        return real[name](...args);
                    });
                };
                const stub = {
                begin() { sxDkGateThrow(); },
                applyPhase() { sxDkGateThrow(); },
                end() {
                    if (!dkCtx) return !1;
                    const e = { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase };
                    return dkLog.push({ type: "end", branch: e.branch, cap: e.cap, phase: e.phase }), dkCtx = null, !0;
                },
                active: () => dkCtx ? { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase } : null,
                log: () => dkLog.slice(),
                blitSessionActive: () => blitSigActive,
                baseState(key) {
                    if (null == key) return null;
                    const wanted = String(key), exact = dkBaseStates.get(wanted) || dkBaseStates.get(wanted.replace(/\//g, "|"));
                    if (exact) return { base: exact.base, sig: exact.sig };
                    let found = null, count = 0;
                    return dkBaseStates.forEach((value, k) => {
                        const seg = k.split("|");
                        (seg[seg.length - 1] === wanted || k.endsWith("|" + wanted)) && (found = value, count++);
                    }), 1 === count && found ? { base: found.base, sig: found.sig } : null;
                },
                setFitTarget(key, target) {
                    const k = null == key ? "" : String(key), v = Number(target);
                    if (!k || !Number.isFinite(v) || v <= 0) return dkLog.push({
                        type: "fit-set-rejected",
                        key: k || null,
                        target: null == target ? null : String(target)
                    }), !1;
                    return dkFitRegistry.set(k, v), dkFitRevision++, dkLog.push({
                        type: "fit-set",
                        key: k,
                        target: v,
                        revision: dkFitRevision
                    }), !0;
                },
                clearFitTarget(key) {
                    const k = null == key ? "" : String(key);
                    if (!k || !dkFitRegistry.has(k)) return !1;
                    return dkFitRegistry.delete(k), dkFitRevision++, dkLog.push({
                        type: "fit-clear",
                        key: k,
                        revision: dkFitRevision
                    }), !0;
                },
                clearAllFitTargets() {
                    const n = dkFitRegistry.size;
                    return n && (dkFitRegistry.clear(), dkFitRevision++, dkLog.push({
                        type: "fit-clear-all",
                        cleared: n,
                        revision: dkFitRevision
                    })), n;
                },
                fitTargets() {
                    const out = {};
                    return dkFitRegistry.forEach((v, k) => {
                        out[k] = v;
                    }), out.revision = dkFitRevision, out;
                },
                computeFitTarget(key) {
                    const target = dkComputeFitTarget(null == key ? "" : String(key));
                    return null == target && dkLog.push({
                        type: "fit-compute-miss",
                        key: null == key ? null : String(key)
                    }), target;
                },
                armFitForBranch(branch) {
                    const name = null == branch ? "" : String(branch), items = dkFitBranchItems(name);
                    if (!items.length) return dkLog.push({
                        type: "fit-arm-miss",
                        branch: name || null
                    }), 0;
                    let count = 0;
                    items.forEach(w => {
                        const key = dkRadialBaseInfo(w).key, computed = dkComputeFitTarget(key), target = null != computed ? computed : dkNameFitTargetForKey(key);
                        if (null == target) return;
                        dkFitRegistry.set(key, target), dkFitRevision++, count++;
                    });
                    return dkLog.push({
                        type: "fit-arm",
                        branch: name,
                        count: count,
                        revision: dkFitRevision
                    }), count;
                },
                fitReport(branch) {
                    const name = null == branch ? "" : String(branch);
                    return dkFitBranchItems(name).map(w => {
                        const key = dkRadialBaseInfo(w).key, target = dkFitRegistry.has(key) ? dkFitRegistry.get(key) : null, stored = dkBaseStates.get(key), delivered = stored && Number.isFinite(stored.delivered) ? stored.delivered : Number.isFinite(w.cloudRadius) ? w.cloudRadius : null, deviation = null != target && null != delivered ? delivered - target : null;
                        return {
                            key: key,
                            target: target,
                            delivered: delivered,
                            deviation: deviation,
                            deviationPct: null != deviation && target ? deviation / target * 100 : null
                        };
                    });
                },
                shrinkKinksToLabel(...args) { return sxDkReinvoke("shrinkKinksToLabel", args); },
                autofitMeasure() { sxDkGateThrow(); },
                computeAutofitPatch() { sxDkGateThrow(); },
                snapshot() {
                    return dkDeepCloneLayout(window.SX.SEXCAPADES_LAYOUT_API.get());
                },
                restore() { sxDkGateThrow(); },
                measureCloud(...args) { return sxDkReinvoke("measureCloud", args); },
                measureCloudsAll(...args) { return sxDkReinvoke("measureCloudsAll", args); },
                canonical(state) {
                    return dkStableStringify(void 0 === state ? window.SX.SEXCAPADES_LAYOUT_API.get() : state);
                },
                gate(before, after) {
                    return after <= before;
                },
                run(...args) { return sxDkReinvoke("run", args); },
                };
                Object.defineProperty(stub, "__sxPackStub", { value: true });
                return stub;
            })()
