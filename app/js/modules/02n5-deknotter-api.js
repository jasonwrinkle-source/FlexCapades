        // 02n5-deknotter-api.js - DeKnotter layout-API object (surface pack).
        // Last part of the deknotter cascade pack (data-deknotter.js,
        // loaded on demand via window.SX.sxLoadDeknotter): the real
        // SEXCAPADES_LAYOUT_API.deknotter object, carved verbatim from
        // 06eb-layout-api-deknotter-fit.js + 06ec-deknotter-autofit-boot.js
        // where it used to sit inline in the layout API literal. Core
        // ships a truthful pre-load stub in its place (see 06eb); when
        // this pack executes it replaces the stub wholesale and points
        // the .anneal alias at the same object, so fresh readers of
        // either name get the real driver. Method bodies below are
        // byte-for-byte the pre-carve originals; only the wrapper
        // changed. Runs inside the pack's with(scope) A2 wrapper, so
        // core bindings (dkCtx, dkLog, dkFitRegistry, mn, ...) resolve
        // exactly as they did inline.
        window.SX.SEXCAPADES_LAYOUT_API.deknotter = {
                // DeKnotter driver (E1): the dedicated entry point for
                // DeKnotter runs. begin() opens the one module-scoped run
                // context (dkCtx); applyPhase() validates a phase patch's
                // branch/subcategory/kink length ratios against the baked
                // bases and the context cap (default 200) and, only when
                // every ratio passes, applies the patch ONCE through this
                // API's scoped entry (applyScoped, Stage 3 T6 - target =
                // the run's branch, ring auto, policy "contained"; the
                // patch itself still lands through this API's own apply
                // path, assign + forced solve) - never through editor
                // handlers or the shell's collect()/apply.
                // A rejected patch is logged whole and leaves layout state
                // untouched. Any exception inside applyPhase is logged,
                // clears the context, and is rethrown, so ordinary editor
                // use never resumes under a stale context.
                begin(e) {
                    if (dkCtx) {
                        return dkLog.push({
                            type: "begin-rejected",
                            reason: "a DeKnotter context is already active",
                            active: { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase },
                            requested: {
                                branch: e && e.branch != null ? String(e.branch) : null,
                                cap: e && e.cap != null ? Number(e.cap) : null
                            }
                        }), !1;
                    }
                    const t = e ? Number(e.cap) : NaN;
                    dkCtx = {
                        branch: e && e.branch != null ? String(e.branch) : null,
                        cap: Number.isFinite(t) && t > 0 ? t : 200,
                        phase: null,
                        control: e && e.control ? e.control : null,
                        phaseStartedAt: 0,
                        iterCount: 0,
                        lastBeatAt: 0
                    }, dkLog.length = 0, blitSigActive = !1, dkLog.push({
                        type: "begin",
                        branch: dkCtx.branch,
                        cap: dkCtx.cap
                    });
                    return { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase };
                },
                applyPhase(e, t) {
                    if (!dkCtx) throw new Error("deknotter.applyPhase: no active context — call deknotter.begin() first");
                    try {
                        dkCtx.phase = t == null ? dkCtx.phase : String(t);
                        // Q1: a new phase restarts the budget clock
                        // and the iteration count the budget / cancel
                        // reports cite.
                        dkCtx.phaseStartedAt = Date.now(), dkCtx.iterCount = 0, dkCtx.lastBeatAt = 0;
                        const n = dkValidatePhasePatch(e, dkCtx.cap);
                        if (n.failures.length) return dkLog.push({
                            type: "rejection",
                            branch: dkCtx.branch,
                            phase: dkCtx.phase,
                            cap: dkCtx.cap,
                            failures: n.failures,
                            ratios: n.ratios
                        }), {
                            ok: !1,
                            phase: dkCtx.phase,
                            rejected: n.failures
                        };
                        dkLog.push({
                            type: "phase",
                            branch: dkCtx.branch,
                            phase: dkCtx.phase,
                            cap: dkCtx.cap,
                            ratios: n.ratios
                        });
                        // Cascade containment (Stage 3, T6): the
                        // commit routes through applyScoped with the
                        // run's branch as the sole target and an
                        // explicitly EMPTY ring (ruled 2026-11-01
                        // 01:52, Jason: the freeze applies to every
                        // other branch, nearest neighbours
                        // included - only the target is
                        // recomputed), policy "contained", opClass
                        // "deknotter-<phase>". solveCommit declares
                        // that a phase's payload may be the solve
                        // itself: the fit and growth patches are
                        // value-identical snapshots whose work is
                        // the fit registry, which lives outside the
                        // patch, so applyScoped must not decline
                        // them as no-ops. A declared fallback
                        // (scoped:false) still means the patch WAS
                        // committed - applyScoped's fallback runs
                        // the ordinary full apply - so the phase
                        // succeeds and the run continues, exactly as
                        // a committed phase does today; the scoped
                        // outcome is declared in dkLog's
                        // "scoped-apply" entry (inside the phase's
                        // limiter-hit slice) and in this result.
                        const i = window.SX.SEXCAPADES_LAYOUT_API.applyScoped(e, {
                            target: dkCtx.branch ? [ dkCtx.branch ] : [],
                            ring: [],
                            policy: "contained",
                            opClass: "deknotter-" + dkCtx.phase,
                            solveCommit: !0
                        });
                        return { ok: !0, phase: dkCtx.phase, state: window.SX.SEXCAPADES_LAYOUT_API.get(), scoped: i };
                    } catch (e) {
                        dkLog.push({
                            type: "exception",
                            branch: dkCtx ? dkCtx.branch : null,
                            phase: dkCtx ? dkCtx.phase : null,
                            message: String(e && e.message || e)
                        });
                        throw e;
                    }
                },
                end() {
                    if (!dkCtx) return !1;
                    const e = { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase };
                    return dkLog.push({ type: "end", branch: e.branch, cap: e.cap, phase: e.phase }), dkCtx = null, !0;
                },
                active: () => dkCtx ? { branch: dkCtx.branch, cap: dkCtx.cap, phase: dkCtx.phase } : null,
                log: () => dkLog.slice(),
                // F6: stable blit-session completion signal for the
                // shell's rebuild gate - true while a blit settle is
                // still owed. Reproduces the verdict of the log's
                // last blit-session entry (the scan the gate used to
                // run), maintained by the blit module at every entry
                // push, removal, and clear; a settle's held "end"
                // clears it only when the entry actually lands.
                blitSessionActive: () => blitSigActive,
                // DeKnotter base state (E3): the _radialBase20 capture
                // recorded for one stable item key by the most recent
                // resolver entries, as { base, sig }, or null when the
                // key is unknown. Takes the full stable key (the form
                // 'base-recapture' log entries record); as a convenience
                // a "/" separated form of the same key, or a bare topic
                // ID / subcategory label that matches exactly one
                // registered identity, also resolves.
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
                // DeKnotter fit targets (E4): the driver surface over
                // the fit registry behind dkFitTargetFor. Targets are
                // radii in final rendered units, keyed by the same
                // stable identity as baseState ('topic|<branch>|<id>',
                // 'subcat|<branch>|<label>',
                // 'child|<branch>|<label>|<id>'). Registering or
                // clearing a target bumps the registry revision, which
                // changes the item's resolver signature, so the next
                // solve recaptures its base under the new governing
                // state - and a cleared item returns to legacy behavior.
                // None of these methods solves; the driver drives
                // solves through applyPhase()/apply() as before.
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
                // Kink shrink to label length (ruled 2026-10-28):
                // a ONE-TIME normalization, deliberately NOT a
                // cascade phase and not phase-gated - it does not
                // run inside dkRunCascade and is kept separate from
                // the recurring growth runs. For every kink item of
                // the branch (gen-2 topics and subcategory children)
                // whose delivered radius exceeds its label-fit
                // target - the fit machinery's own measured length
                // for the item's name at the live font - the kink's
                // length override is scaled so the delivered radius
                // lands on that target. An item already at or below
                // its target holds: this never grows a kink. The
                // whole normalization lands as ONE ordinary apply of
                // a snapshot patch carrying only kink overrides, and
                // the returned record measures the effect (per-item
                // before/after lengths and delivered radii, plus
                // the branch's crossing number before/after).
                shrinkKinksToLabel(branch) {
                    const name = null == branch ? "" : String(branch), api = window.SX.SEXCAPADES_LAYOUT_API;
                    return (async () => {
                        const out = { branch: name, ok: !1, applied: 0, items: [], cloudBefore: null, cloudAfter: null, crossingDelta: null };
                        if (dkCtx) return out.reason = "a DeKnotter context is active", out;
                        const tax = dkBranchTaxonomy(name);
                        if (!tax) return out.reason = "unknown branch: " + (name || "(none)"), out;
                        try { out.cloudBefore = await sxCrossingCloudsReadout(name, "shrinkKinksToLabel: crossing readout unavailable"); } catch (e) { out.cloudBefore = null; }
                        const patch = dkDeepCloneLayout(api.get()), changed = [];
                        dkFitBranchItems(name).forEach(w => {
                            const info = dkRadialBaseInfo(w), key = info.key, kind = key.split("|")[0];
                            if ("topic" !== kind && "child" !== kind) return;
                            const id = "child" === kind ? (w.child ? w.child.id : null) : (w.topic ? w.topic.id : null);
                            if (null == id) return;
                            const label = "child" === kind ? (w.child ? w.child.label : w.label) : (w.topic ? w.topic.label : w.label), delivered = dkDeliveredItemRadius(w), target = dkComputeFitTarget(key), cur = (mn.kinkOverrides || {})[id], curLen = cur && Number(cur.length) > 0 ? Number(cur.length) : 1, item = { key: key, id: String(id), label: label || null, beforeLength: curLen, afterLength: curLen, beforeDelivered: Number.isFinite(delivered) ? delivered : null, afterDelivered: null, target: target, held: !0 };
                            if (Number.isFinite(delivered) && delivered > 0 && null != target && target > 0 && delivered > target) {
                                item.afterLength = sxLenConvert(curLen, delivered, target), item.held = !1, patch.kinkOverrides[id] = Object.assign({}, patch.kinkOverrides[id], { length: item.afterLength }), changed.push(item);
                            }
                            out.items.push(item);
                        });
                        if (changed.length) {
                            api.apply(patch), out.applied = changed.length;
                            const afterByKey = {};
                            dkFitBranchItems(name).forEach(w => {
                                afterByKey[dkRadialBaseInfo(w).key] = dkDeliveredItemRadius(w);
                            }), out.items.forEach(it => {
                                const v = afterByKey[it.key];
                                it.afterDelivered = Number.isFinite(v) ? v : null;
                            });
                        } else out.items.forEach(it => {
                            it.afterDelivered = it.beforeDelivered;
                        });
                        try { out.cloudAfter = await sxCrossingCloudsReadout(name, "shrinkKinksToLabel: crossing readout unavailable"); } catch (e) { out.cloudAfter = null; }
                        null != out.cloudBefore && null != out.cloudAfter && (out.crossingDelta = out.cloudAfter - out.cloudBefore), out.ok = !0, dkLog.push({ type: "kink-shrink-to-label", branch: name, applied: out.applied, cloudBefore: out.cloudBefore, cloudAfter: out.cloudAfter });
                        return out;
                    })();
                },
                // AUTOFIT (Group 3d, ruled 2026-10-28): the one-shot
                // fit behind the layout editor's Autofit button. Same
                // driver pattern as shrinkKinksToLabel above - fit
                // targets from dkComputeFitTarget, delivered radii
                // from dkDeliveredItemRadius, lengths scaled by
                // OVERGROWN target / delivered (the multiple is the
                // "% kink leaf overgrowth" percent, ruled 2026-11-03,
                // superseding the hard 3x ruled 2026-11-02 17:09; it
                // lives only in this driver's delivered-length
                // computation below, via sxLeafOvergrowthFactor) -
                // with the three ruled deltas:
                // (1) BOTH directions: a spoke longer than its fit
                // target shrinks and a spoke shorter than its target
                // lengthens, by the same ratio; items within
                // AUTOFIT_EPS (relative) of target hold untouched.
                // (2) SCOPE: any list of branches (one branch, or
                // every branch for a whole-map run) accumulates into
                // ONE kink-overrides map. (3) ONE-SHOT: this method
                // only COMPUTES the patch - it never applies, never
                // writes an armed flag, and leaves no state that
                // re-triggers on
                // later builds. The caller (the editor shell) lands
                // the returned map through its central apply() once.
                // Subcategory hub nodes themselves are not fitted
                // (kind filter topic/child, exactly as the driver);
                // only kink spokes move.
                autofitMeasure(branches) {
                    const names = Array.isArray(branches) ? branches.map(v => String(v)) : [], items = [], seen = {};
                    if (dkCtx) return { ok: !1, reason: "a DeKnotter context is active", items: items, branchesSeen: [] };
                    names.forEach(name => {
                        if (!dkBranchTaxonomy(name)) return;
                        seen[name] = !0;
                        dkFitBranchItems(name).forEach(w => {
                            const info = dkRadialBaseInfo(w), key = info.key, kind = key.split("|")[0];
                            if ("topic" !== kind && "child" !== kind) return;
                            const id = "child" === kind ? (w.child ? w.child.id : null) : (w.topic ? w.topic.id : null);
                            if (null == id) return;
                            const isChild = "child" === kind;
                            const label = isChild ? (w.child ? w.child.label : w.label) : (w.topic ? w.topic.label : w.label), delivered = dkDeliveredItemRadius(w);
                            const target = typeof dkNodeNameTarget === "function" ? dkNodeNameTarget(label, isChild, mn.leafOvergrowth) : (null != dkComputeFitTarget(key) ? dkComputeFitTarget(key) : null);
                            const cur = (mn.kinkOverrides || {})[id], curLen = cur && Number(cur.length) > 0 ? Number(cur.length) : 1;
                            items.push({ branch: name, key: key, id: String(id), label: label || null, delivered: Number.isFinite(delivered) ? delivered : null, target: null != target && Number.isFinite(target) ? target : null, curLen: curLen, isChild: isChild });
                        });
                    });
                    return { ok: !0, reason: null, items: items, branchesSeen: Object.keys(seen) };
                },
                computeAutofitPatch(branches) {
                    const EPS = .01, measured = this.autofitMeasure(branches), out = { ok: !1, reason: null, eps: EPS, kinkOverrides: null, items: [], changed: 0, shortened: 0, lengthened: 0, held: 0, skipped: 0, branchesSeen: measured.branchesSeen || [] };
                    if (!measured.ok) return out.reason = measured.reason, out;
                    if (!measured.items.length) return out.reason = "no rendered kink items to fit", out;
                    const next = {};
                    Object.keys(mn.kinkOverrides || {}).forEach(id => {
                        next[id] = Object.assign({}, mn.kinkOverrides[id]);
                    });
                    measured.items.forEach(m => {
                        // FIT TO NODE NAME LENGTH (ruled 2026-11-14, Jason):
                        // Autofit delivers each kink spoke at the "node length % of
                        // node name" (leafOvergrowth) percentage of its name length,
                        // with 100% framing the name cleanly with hub and icon room.
                        const deliveredTarget = m.target;
                        const item = { branch: m.branch, key: m.key, id: m.id, label: m.label, beforeLength: m.curLen, afterLength: m.curLen, beforeDelivered: m.delivered, target: m.target, deliveredTarget: deliveredTarget, held: !0 };
                        if (null == m.delivered || !(m.delivered > 0) || null == deliveredTarget || !(deliveredTarget > 0)) out.skipped++;
                        else if (Math.abs(m.delivered - deliveredTarget) / deliveredTarget <= EPS) out.held++;
                        else {
                            item.afterLength = m.curLen * deliveredTarget / m.delivered, item.held = !1, next[m.id] = Object.assign({}, next[m.id], { length: item.afterLength }), out.changed++, m.delivered > deliveredTarget ? out.shortened++ : out.lengthened++;
                        }
                        out.items.push(item);
                    });
                    return out.kinkOverrides = next, out.ok = !0, dkLog.push({ type: "autofit-compute", branches: out.branchesSeen.slice(), changed: out.changed, shortened: out.shortened, lengthened: out.lengthened, held: out.held, skipped: out.skipped }), out;
                },
                // DeKnotter gate primitive (E2): snapshot() captures a
                // deep clone of the current layout state (see
                // dkDeepCloneLayout); (F8: the LAYOUT-settings
                // snapshot - not the sharing profile/data snapshot.)
                // restore() installs a snapshot by
                // applying a FRESH deep clone of it through this API's
                // own apply path, so the snapshot object itself is never
                // installed by reference. Both work with or without an
                // active run context. measureCloud() reads one branch's
                // own-cloud CROSSING NUMBER (Q4: the anneal gate's
                // decider metric) straight from the shell metric
                // registry's crossingnumber clouds walk - called
                // directly with its (ctx, done, isCancelled) contract
                // and awaited - never via scheduleMetric(), and it
                // never touches the user's selected display metric.
                // (Before Q4 this readout was the branch's local
                // xAreaCross area; the area observation was removed
                // in M1, 2026-10-29 - see the removal record below.)
                // canonical() is the stable
                // sorted stringify two states are compared with;
                // gate() is the pure improve-or-hold comparison on the
                // exact floats.
                snapshot() {
                    return dkDeepCloneLayout(window.SX.SEXCAPADES_LAYOUT_API.get());
                },
                restore(snap) {
                    if (!snap || "object" != typeof snap) throw new Error("deknotter.restore: snapshot must be a layout state object");
                    if (dkCtx) {
                        dkCtx.isRestoring = true;
                        dkCtx.phaseStartedAt = 0;
                    }
                    try {
                        return window.SX.SEXCAPADES_LAYOUT_API.apply(dkDeepCloneLayout(snap));
                    } finally {
                        if (dkCtx) dkCtx.isRestoring = false;
                    }
                },
                measureCloud(branch, adjacent) {
                    // STAGED SCORING (ruled 2026-11-02, Jason): during
                    // an active cascade run, the run branch's judged
                    // score is the staged score (see
                    // sxCrossingStagedCloud); every other read - any
                    // other branch, and every read outside a run -
                    // keeps the standing readout below, unchanged.
                    if (sxAnnealStageCtx && branch === sxAnnealStageCtx.branch) {
                        const useAdj = adjacent !== undefined ? !!adjacent : sxAnnealStageCtx.adjacent;
                        const stagedVal = sxCrossingStagedCloud(branch, useAdj);
                        if (null != stagedVal && Number.isFinite(stagedVal)) return Promise.resolve(stagedVal);
                    }
                    if (adjacent && typeof window.SX.sxCrossingStagedCloud === "function") {
                        const adjVal = window.SX.sxCrossingStagedCloud(branch, true);
                        if (null != adjVal && Number.isFinite(adjVal)) return Promise.resolve(adjVal);
                    }
                    return sxCrossingCloudsReadout(branch, "deknotter.measureCloud: LayoutMetrics.defs.crossingnumber.clouds is unavailable");
                },
                // Q4: EVERY cloud's crossing number in one walk of
                // the same crossingnumber clouds readout
                // measureCloud() uses - the cascade's neighbor-report
                // source and nothing else: these values are reported,
                // never gated. Missing or non-finite values read as
                // 0, exactly as measureCloud treats them.
                measureCloudsAll() {
                    return sxCrossingCloudsReadout(null, "deknotter.measureCloudsAll: LayoutMetrics.defs.crossingnumber.clouds is unavailable");
                },
                // Single removal record for the retired area
                // observation (2026-10-29, M1; commented-out code
                // deleted 2026-10-30, paragraph-6 solver-metrics
                // edit): the cascade's secondary area readout -
                // measureCloudArea(branch), the shell's xareacross
                // clouds walk, never gating anything - and its
                // callers in dkRunCascade were removed with the area
                // observation. Revival is NOT an uncomment: re-derive
                // a live walk against the current
                // LayoutMetrics.defs.xareacross.clouds and wire it
                // as a new readout. (The xareacross metric itself
                // stays live in the shell; only this cascade
                // observation of it was retired.)
                canonical(state) {
                    return dkStableStringify(void 0 === state ? window.SX.SEXCAPADES_LAYOUT_API.get() : state);
                },
                gate(before, after) {
                    return after <= before;
                },
                // DeKnotter cascade driver (E5): run one full
                // cascade for a branch (see dkRunCascade). Async -
                // resolves to the run report, which is also appended
                // to the DeKnotter log as a 'run-report' entry.
                // opts._testFinalPatch is a test-only hook, documented
                // at its merge site in dkRunCascade. opts.onPhase (E6)
                // is invoked after each phase commits with that phase's
                // summary; the driver yields at each phase boundary
                // before the phase's synchronous apply.
                run(branch, opts) {
                    // ANNEAL REPORT TEST HOOK (see sxPublishAnnealReport
                    // beside dkLog): mark the run pending, then mirror
                    // the settled outcome onto the diagnostic surfaces.
                    // The cascade's own promise is returned untouched -
                    // the hook only observes it, and its writer never
                    // throws, so run behaviour is unchanged.
                    sxPublishAnnealReport(null, true);
                    const runPromise = SX_SOLVER_FACADE.untangle(branch, opts);
                    if (runPromise && "function" == typeof runPromise.then) runPromise.then(report => sxPublishAnnealReport(report, false), () => sxPublishAnnealReport(null, false));
                    return runPromise;
                }
            };
        window.SX.SEXCAPADES_LAYOUT_API.anneal = window.SX.SEXCAPADES_LAYOUT_API.deknotter;
