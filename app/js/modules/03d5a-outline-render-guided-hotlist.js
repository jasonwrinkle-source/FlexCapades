        function sxSyncOutlineModeButtons() {
            const isCat = window.SX.sxOutlineViewMode === "category";
            const onDeck = Boolean(window.SX.sxOnDeck);
            const btnLadder = e.byId("outlineModeLadder"), btnCat = e.byId("outlineModeCategory");
            if (btnLadder) {
                btnLadder.classList.toggle("is-active", !isCat && !onDeck);
                btnLadder.setAttribute("aria-pressed", String(!isCat && !onDeck));
            }
            if (btnCat) {
                btnCat.classList.toggle("is-active", isCat && !onDeck);
                btnCat.setAttribute("aria-pressed", String(isCat && !onDeck));
            }
        }
        window.SX.sxSyncOutlineModeButtons = sxSyncOutlineModeButtons;

        function sxRenderGuidedLadder(t, opts = {}) {
            const preserve = Boolean(opts.preserveDisclosure);
            const prevOpen = preserve ? new Set(Array.from(Ro.querySelectorAll(".outline-phase-branch[open]")).map(el => el.dataset.outlinePhaseKey)) : null;
            const prevLimits = preserve ? new Map(Array.from(Ro.querySelectorAll(".outline-phase-branch")).map(el => [ el.dataset.outlinePhaseKey, Number(el.dataset.outlineVisible) || 0 ])) : new Map;
            const guided = sxComputeGuidedLadder();
            const prog = sxComputePhaseProgress(t);
            const statsByKey = new Map(prog.phases.map(p => [ p.key, p ]));
            const activeKey = prog.currentPhase ? prog.currentPhase.key : (guided.phases[0]?.key || "");
            const BATCH_THRESHOLD = 36, BATCH_STEP = 24;

            sxRenderOutlineProfileTabs(t);
            Ro.replaceChildren();

            const phaseEls = [];
            guided.phases.forEach((phase, idx) => {
                const st = statsByKey.get(phase.key) || { done: 0, total: phase.ids.length, complete: false };
                const details = document.createElement("details");
                details.className = "outline-branch outline-phase-branch" + (st.complete ? " is-phase-complete" : "");
                details.dataset.outlineBranch = `phase:${phase.key}`;
                details.dataset.outlinePhaseKey = phase.key;
                details.open = preserve ? prevOpen.has(phase.key) : (phase.key === activeKey);

                const summary = document.createElement("summary");
                const disc = document.createElement("span");
                disc.className = "outline-branch-disclosure";
                disc.textContent = "›";
                disc.tabIndex = 0;
                disc.setAttribute("aria-expanded", String(details.open));

                const titleWrap = document.createElement("span");
                titleWrap.className = "outline-branch-title outline-phase-title";
                titleWrap.setAttribute("role", "heading");
                titleWrap.setAttribute("aria-level", "2");
                const titleMain = document.createElement("span");
                titleMain.textContent = `Phase ${phase.index} · ${phase.title}`;
                const tag = document.createElement("span");
                tag.className = "outline-phase-tag";
                tag.textContent = `${phase.tag} · ~${phase.estMinutes}m`;
                titleWrap.append(titleMain, tag);

                const countEl = document.createElement("span");
                countEl.className = "outline-branch-count";
                countEl.textContent = st.complete ? `✓ ${st.total}/${st.total}` : `${st.done}/${st.total} rated`;

                summary.append(disc, titleWrap, countEl);
                details.append(summary);

                const rowsWrap = document.createElement("div");
                rowsWrap.className = "outline-rows";

                const descP = document.createElement("p");
                descP.className = "outline-phase-desc";
                descP.textContent = phase.desc;
                rowsWrap.append(descP);

                // Inline phase unlock banner (shown when phase completes)
                if (phase.key === "first" || phase.key === "core") {
                    const banner = document.createElement("div");
                    banner.className = "outline-phase-banner";
                    banner.hidden = !st.complete;
                    const msg = document.createElement("span");
                    msg.textContent = phase.key === "first"
                        ? "✓ First Ladder complete — your profile is ready for its first archetype projection."
                        : "✓ Core Map complete — accurate archetype projection & partner-ready map unlocked.";
                    banner.append(msg);
                    if (idx + 1 < guided.phases.length) {
                        const nextPhase = guided.phases[idx + 1];
                        const nextBtn = document.createElement("button");
                        nextBtn.type = "button";
                        nextBtn.className = "action-btn outline-phase-next-btn";
                        nextBtn.textContent = `Continue to Phase ${nextPhase.index} →`;
                        nextBtn.addEventListener("click", ev => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            const targetEl = Ro.querySelector(`.outline-phase-branch[data-outline-phase-key="${nextPhase.key}"]`);
                            if (targetEl) {
                                details.open = false;
                                targetEl.open = true;
                                targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
                            }
                        });
                        banner.append(nextBtn);
                    }
                    if (phase.key === "first") {
                        // W1B-2 (usability Wave 1B): wire the First
                        // Ladder's promised payoff — archetype projection
                        // and one-tap compare, not just Phase 2.
                        const archBtn = document.createElement("button");
                        archBtn.type = "button";
                        archBtn.className = "action-btn outline-phase-next-btn";
                        archBtn.textContent = "See my Archetype";
                        archBtn.addEventListener("click", ev => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            sxOpenProfileDetails(sxActiveProfileId(), { mode: "about" });
                            SexcapadesRuntime.TimerManager.setTimeout(() => {
                                document.getElementById("profileArchetypeBtn")?.click();
                                document.getElementById("profileArchetypeSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }, 120);
                        });
                        banner.append(archBtn);
                        const cmpBtn = document.createElement("button");
                        cmpBtn.type = "button";
                        cmpBtn.className = "action-btn outline-phase-next-btn";
                        cmpBtn.textContent = "Compare with a Sample / Partner";
                        cmpBtn.addEventListener("click", ev => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            if (window.SX && typeof window.SX.sxStartCompare === "function") window.SX.sxStartCompare();
                        });
                        banner.append(cmpBtn);
                    }
                    rowsWrap.append(banner);
                }

                // Build rows in exact phase sequence with subtle category breadcrumb
                phase.ids.forEach((tid, rankIdx) => {
                    const rec = guided.topicMap.get(tid);
                    if (!rec) return;
                    const importedIds = sxListImportedChildIds(tid, t).filter(cid => (at[t] || {})[cid]);
                    const row = sxBuildOutlineRow({
                        id: tid,
                        label: rec.label,
                        branch: rec.branch,
                        subName: rec.subName,
                        showBreadcrumb: true,
                        kind: "Topic",
                        risk: rec.risk,
                        expandable: importedIds.length > 0,
                        expanded: false
                    }, t);
                    row.dataset.outlineBranch = rec.branch;
                    row.dataset.outlineTopicRank = String(rankIdx);
                    rowsWrap.append(row);
                    importedIds.forEach(cid => {
                        const childRec = (at[t] || {})[cid];
                        const childRow = sxBuildOutlineRow({
                            id: cid,
                            label: childRec.label || cid,
                            branch: rec.branch,
                            kind: "Imported",
                            risk: rec.risk,
                            parentId: tid
                        }, t);
                        childRow.hidden = true;
                        rowsWrap.append(childRow);
                    });
                });

                // Only large phases (e.g., Full Map on Sexcapades) use global batch reveal
                const useBatch = phase.ids.length > BATCH_THRESHOLD;
                let visibleLimit = useBatch ? Math.max(BATCH_STEP, prevLimits.get(phase.key) || BATCH_STEP) : phase.ids.length;
                const moreBtn = document.createElement("button");
                moreBtn.type = "button";
                moreBtn.className = "outline-more";
                n(moreBtn, '<span class="outline-more-label"></span>');
                rowsWrap.append(moreBtn);
                details.append(rowsWrap);
                Ro.append(details);
                phaseEls.push(details);

                const syncPhaseVisibility = (limitOverride) => {
                    if (useBatch && Number.isFinite(limitOverride) && limitOverride > 0) {
                        visibleLimit = Math.max(BATCH_STEP, limitOverride);
                    }
                    details.dataset.outlineVisible = String(visibleLimit);
                    const topicRows = Array.from(rowsWrap.querySelectorAll(":scope > .outline-row[data-outline-topic-rank]"));
                    const eligible = topicRows.filter(r => !sxIsOutlineRated(r.dataset.outlineId, t) || os.has(r.dataset.outlineId));
                    const priorRated = Uo.checked ? topicRows.filter(r => sxIsOutlineRated(r.dataset.outlineId, t) && !os.has(r.dataset.outlineId)) : [];
                    const shownSet = new Set(eligible.slice(0, useBatch ? visibleLimit : eligible.length).map(r => r.dataset.outlineId));
                    priorRated.forEach(r => shownSet.add(r.dataset.outlineId));

                    topicRows.forEach(r => {
                        const shown = shownSet.has(r.dataset.outlineId);
                        const isPrior = Uo.checked && priorRated.includes(r);
                        r.hidden = !shown;
                        r.style.order = isPrior ? "2" : "";
                        const lbl = r.querySelector('.outline-topic-label[data-outline-expandable="true"]');
                        const expanded = lbl && lbl.getAttribute("aria-expanded") !== "false";
                        sxOutlineChildRows(rowsWrap, r.dataset.outlineId).forEach(cr => {
                            cr.hidden = !shown || !expanded;
                            cr.style.order = isPrior ? "2" : "";
                        });
                    });

                    const remaining = eligible.filter(r => !shownSet.has(r.dataset.outlineId)).length;
                    moreBtn.hidden = !useBatch || remaining <= 0;
                    if (!moreBtn.hidden) {
                        const stepN = Math.min(BATCH_STEP, remaining);
                        const lblTxt = `Show next ${stepN} (${remaining} remaining)`;
                        moreBtn.querySelector(".outline-more-label").textContent = lblTxt;
                        moreBtn.setAttribute("aria-label", `${lblTxt} in Phase ${phase.index}`);
                    }
                    details.classList.toggle("is-expanded", details.open);
                    disc.setAttribute("aria-expanded", String(details.open));
                };

                details._syncOutlineVisibility = syncPhaseVisibility;
                details.addEventListener("toggle", () => {
                    if (details.open) {
                        getOutlineRows(details).forEach(r => os.delete(r.dataset.outlineId));
                    }
                    syncPhaseVisibility();
                });
                moreBtn.addEventListener("click", ev => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const prevHidden = new Set(Array.from(rowsWrap.querySelectorAll(":scope > .outline-row[data-outline-topic-rank]")).filter(r => r.hidden));
                    syncPhaseVisibility(visibleLimit + BATCH_STEP);
                    const firstNew = Array.from(rowsWrap.querySelectorAll(":scope > .outline-row[data-outline-topic-rank]")).find(r => prevHidden.has(r) && !r.hidden)?.querySelector(".outline-topic-label");
                    firstNew?.focus({ preventScroll: true });
                });
                syncPhaseVisibility();
            });

            sxApplyOutlineSearch();
            sxRefreshHotListStatus();
        }

        function sxRenderHotList(e = {}) {
            const t = Go;
            if (!t || t !== Et && !vt[t]) return;
            os.clear();
            sxSyncOutlineModeButtons();
            if (window.SX.sxOnDeck) return __sxRenderOnDeck(t), void sxRefreshHotListStatus();
            // Build 2026-10-18_1549 — FetLife review mode (armed by the
            // post-import summary's “Rate the categories your kinks map
            // to” button): render only the mapped branches, collapsed.
            const sxReview = window.SX.sxFetLifeReview instanceof Set && window.SX.sxFetLifeReview.size ? window.SX.sxFetLifeReview : null;
            const sxHits = window.SX.sxOutlineHits && window.SX.sxOutlineHits.size ? window.SX.sxOutlineHits : null;
            if (!sxReview && !sxHits && window.SX.sxOutlineViewMode !== "category") {
                return sxRenderGuidedLadder(t, e);
            }
            const i = Boolean(e.preserveDisclosure), a = i ? new Set(Array.from(Ro.querySelectorAll(".outline-branch[open]")).map(e => e.dataset.outlineBranch)) : null, o = i ? new Set(Array.from(Ro.querySelectorAll('.outline-subcategory[data-subcategory-expanded="true"]')).map(e => e.dataset.outlineSubcategory)) : null, s = i ? new Set(Array.from(Ro.querySelectorAll('.outline-topic-label[data-outline-expandable="true"][aria-expanded="true"]')).map(e => __sxClosestAction(e, "outlineRow")?.dataset.outlineId).filter(Boolean)) : null;
            sxRenderOutlineProfileTabs(t), Ro.replaceChildren(),
            sxSortedOutlineTree(t).forEach((e, branchIdx) => {
                const d = e.name, sxCatHit = Boolean(sxReview && sxReview.has(catId(d))), sxSubHit = Boolean(sxReview && (e.subcategories || []).some(s => sxReview.has(sxResolveSubcategoryId(d, s.name))));
                if (sxReview && !sxCatHit && !sxSubHit) return;
                const u = Boolean(e.risk), p = document.createElement("details");
                p.className = "outline-branch", p.dataset.outlineBranch = d, p.open = sxReview && !i ? !1 : (i ? a.has(d) : branchIdx === 0);
                const h = document.createElement("summary"), g = document.createElement("span"), m = document.createElement("span"), f = document.createElement("span"), y = "Collapse or expand this category.";
                if (g.className = "outline-branch-disclosure", g.textContent = "›", g.tabIndex = 0,
                g.dataset.tooltipTapFirst = "", g.dataset.outlineDisclosureTooltip = y, g.setAttribute("aria-label", y),
                g.setAttribute("aria-expanded", String(p.open)), m.className = "outline-branch-title outline-description-trigger", m.setAttribute("role", "heading"), m.setAttribute("aria-level", "2"),
                m.textContent = d, m.dataset.outlineDescription = sxPlacardAboutText({
                    id: catId(d),
                    label: d,
                    branch: d,
                    kind: "Category"
                }), u) {
                    const e = document.createElement("span");
                    e.className = "outline-risk", e.textContent = "*", e.setAttribute("aria-label", "Higher-risk practice requiring specialized knowledge and explicit negotiation"),
                    m.append(e);
                }
                f.className = "outline-branch-count", h.append(g, m, f), p.append(h);
                const b = sxMakePopularityIcon(ge[d], {
                    id: catId(d),
                    label: d,
                    branch: d,
                    kind: "Category"
                }, !0);
                b && (h.classList.add("has-popularity-icon"), g.after(b));
                const v = document.createElement("div");
                v.className = "outline-rows";
                const w = new Map, k = new Map;
                const expandedSubs = new Set(o || []);
                e.topics.forEach((n, a) => {
                    const r = sxFindTopicSubcategory(e, sxName(n));
                    let o = v, l = null;
                    if (r) {
                        const subId = sxResolveSubcategoryId(d, r.name);
                        if (l = subId, !w.has(subId)) {
                            const grp = document.createElement("div"), sum = document.createElement("div"), disc = document.createElement("span"), ttl = document.createElement("span"), cnt = document.createElement("span"), subRows = document.createElement("div"), tip = "Collapse or expand this subcategory.";
                            const subOpen = !i || expandedSubs.has(subId);
                            if (subOpen) expandedSubs.add(subId);
                            grp.className = "outline-subcategory" + (subOpen ? " is-expanded" : ""), grp.dataset.outlineSubcategory = subId, grp.dataset.subcategoryExpanded = String(subOpen),
                            disc.className = "outline-branch-disclosure outline-subcategory-disclosure",
                            disc.textContent = "›", disc.tabIndex = 0, disc.dataset.tooltipTapFirst = "", disc.dataset.outlineDisclosureTooltip = tip,
                            disc.setAttribute("aria-label", tip), disc.setAttribute("role", "button"), disc.setAttribute("aria-expanded", String(subOpen)),
                            ttl.className = "outline-subcategory-title outline-description-trigger", ttl.textContent = r.name,
                            ttl.dataset.outlineDescription = sxPlacardAboutText({
                                id: subId,
                                label: r.name,
                                branch: d,
                                kind: "Subcategory"
                            }), cnt.className = "outline-subcategory-count", cnt.textContent = `0 / ${r.topics.length} rated`,
                            sum.className = "outline-subcategory-summary", sum.setAttribute("role", "button"), sum.tabIndex = 0,
                            sum.setAttribute("aria-expanded", String(subOpen)),
                            subRows.className = "outline-subcategory-rows", sum.append(disc, ttl, cnt), grp.append(sum, subRows), v.append(grp),
                            w.set(subId, {
                                group: grp,
                                summary: sum,
                                rows: subRows,
                                count: cnt,
                                name: r.name
                            });
                            const icon = sxMakePopularityIcon(sxHubIcon(r.name, d), {
                                id: subId,
                                label: r.name,
                                branch: d,
                                kind: "Subcategory",
                                topics: r.topics
                            });
                            icon && (sum.classList.add("has-popularity-icon"), disc.after(icon));
                        }
                        o = w.get(subId).rows;
                    }
                    const c = sxResolveTopicId(n), pList = function(e, t = e => e) {
                        return sxSortByScore(e, e => sxTopicPopularity(e, t(e)?.label), e => {
                            const n = t(e) || e;
                            return n?.label || e;
                        });
                    }(sxListImportedChildIds(c, t).filter(e => (at[t] || {})[e]), e => (at[t] || {})[e]), hExp = i ? s.has(c) : (sxReview ? !1 : function(e, t) {
                        if (!e.length) return !1;
                        let n = !1, i = !0;
                        return e.forEach(e => {
                            const a = sxDecodeTopicStance(e, t), keys = (a.keys && Array.isArray(a.keys)) ? a.keys : [ "give", "receive" ], r = keys.map(k => Boolean(a[k + "Known"]));
                            r.some(Boolean) && (n = !0), r.every(Boolean) || (i = !1);
                        }), n && !i;
                    }(pList, t)), gRow = sxBuildOutlineRow({
                        id: c,
                        label: n,
                        branch: d,
                        kind: "Topic",
                        risk: Boolean(((e.topics || []).find(topic => sxName(topic) === sxName(n)) || {}).risk),
                        expandable: pList.length > 0,
                        expanded: hExp
                    }, t);
                    if (gRow.dataset.outlineBranch = d, gRow.dataset.outlineTopicRank = String(e.outlineTopicRanks?.get(c) ?? a),
                    l) {
                        const e = k.get(l) || 0;
                        gRow.dataset.outlineSubcategoryRank = String(e), k.set(l, e + 1);
                    }
                    o.append(gRow), pList.forEach(cid => {
                        const nRow = sxBuildOutlineRow({
                            id: cid,
                            label: (at[t] || {})[cid].label || cid,
                            branch: d,
                            kind: "Imported",
                            risk: Boolean(((e.topics || []).find(topic => sxName(topic) === sxName(n)) || {}).risk),
                            parentId: c
                        }, t);
                        nRow.hidden = !hExp, o.append(nRow);
                    });
                });
                p.append(v), Ro.append(p);
                const syncCatVisibility = () => {
                    const allRows = Array.from(v.querySelectorAll(".outline-row[data-outline-topic-rank]"));
                    const priorRated = Uo.checked ? allRows.filter(r => sxIsOutlineRated(r.dataset.outlineId, t) && !os.has(r.dataset.outlineId)) : [];
                    const ratedTotal = allRows.filter(r => sxIsOutlineRated(r.dataset.outlineId, t)).length;
                    allRows.forEach(r => {
                        const isRated = sxIsOutlineRated(r.dataset.outlineId, t);
                        const isPrior = Uo.checked && isRated && !os.has(r.dataset.outlineId);
                        const subGrp = r.closest(".outline-subcategory");
                        const subCollapsed = subGrp && !expandedSubs.has(subGrp.dataset.outlineSubcategory);
                        const visible = !subCollapsed && (!isRated || os.has(r.dataset.outlineId) || Uo.checked);
                        r.hidden = !visible;
                        r.style.order = isPrior ? "2" : "";
                        const lbl = r.querySelector('.outline-topic-label[data-outline-expandable="true"]');
                        const expanded = lbl && lbl.getAttribute("aria-expanded") !== "false";
                        sxOutlineChildRows(v, r.dataset.outlineId).forEach(cr => {
                            cr.hidden = !visible || !expanded;
                            cr.style.order = isPrior ? "2" : "";
                        });
                    });
                    f.textContent = `${ratedTotal}/${allRows.length} rated`;
                    p.classList.toggle("is-expanded", p.open);
                    g.setAttribute("aria-expanded", String(p.open));
                    w.forEach((grp, subId) => {
                        const subTopicRows = Array.from(grp.rows.querySelectorAll(":scope > .outline-row[data-outline-topic-rank]"));
                        const subRated = subTopicRows.filter(r => sxIsOutlineRated(r.dataset.outlineId, t)).length;
                        const isSubOpen = expandedSubs.has(subId);
                        grp.count.textContent = `${subRated}/${subTopicRows.length} rated`;
                        grp.group.dataset.subcategoryExpanded = String(isSubOpen);
                        grp.group.classList.toggle("is-expanded", isSubOpen);
                        grp.summary.setAttribute("aria-expanded", String(isSubOpen));
                        grp.summary.querySelector(".outline-subcategory-disclosure")?.setAttribute("aria-expanded", String(isSubOpen));
                    });
                };
                w.forEach((grp, subId) => {
                    const toggleSub = () => {
                        if (expandedSubs.has(subId)) expandedSubs.delete(subId);
                        else {
                            expandedSubs.add(subId);
                            getOutlineRows(grp.rows).forEach(r => os.delete(r.dataset.outlineId));
                        }
                        syncCatVisibility();
                    };
                    grp.summary.addEventListener("click", ev => { ev.preventDefault(); toggleSub(); });
                    grp.summary.addEventListener("keydown", ev => {
                        ("Enter" !== ev.key && " " !== ev.key) || __sxClosestAction(ev.target, "outlineSubcategoryDisclosure") || (ev.preventDefault(), toggleSub());
                    });
                });
                p._syncOutlineVisibility = syncCatVisibility;
                p.addEventListener("toggle", () => {
                    if (p.open) getOutlineRows(p).forEach(r => os.delete(r.dataset.outlineId));
                    syncCatVisibility();
                });
                if (sxHits && !sxReview) {
                    if (sxHits.has(catId(d))) p.open = !0;
                    w.forEach((grp, subId) => {
                        if (sxHits.has(subId)) { p.open = !0; expandedSubs.add(subId); }
                    });
                }
                if (sxReview) {
                    if (!sxCatHit) {
                        w.forEach((grp, subId) => { sxReview.has(subId) || (grp.group.style.display = "none"); });
                        Array.from(v.querySelectorAll(":scope > .outline-row")).forEach(r => r.style.display = "none");
                    }
                }
                syncCatVisibility();
            }), sxApplyOutlineSearch(), sxRefreshHotListStatus();
        }
        /* Hot List skin rebuild (2026-11-18, gate → Hot List defect):
           the bundle boots the #app/list route (Ms → Cs below) from the
           Sexcapades taxonomy BEFORE the skin loader swaps in the boot
           skin — and the loader's rerender() repaints only the map, so
           a Hot List opened straight from the gate kept Sexcapades
           topics even after the skin loaded (live-verified: Dharma boot
           showed 18 Sexcapades branches / 381 rows with the skin active
           and the header already reading "0 of 28"). The loader calls
           this hook after every skin load and switch-back: if the Hot
           List dialog is open it rebuilds it from the CURRENT taxonomy
           (Cs reads the live categories array), with fresh-open
           semantics — no preserveDisclosure, so it lands exactly as a
           list opened after the skin loaded does. A no-op when the
           dialog is closed (later opens build fresh via Ms). Ratings
           live in profile state, not in the rows, so a rebuild keeps
           them; timer and dialog state are untouched (this is Cs, not
           Ms). */
        function sxIsBootSkinPending() {
            try {
                const active = window.SX.SX_ACTIVE_SKIN || null;
                let target = "sexcapades";
                if (typeof window.SX.SX_TARGET_SKIN === "function") {
                    target = window.SX.SX_TARGET_SKIN(location.hostname) || "sexcapades";
                } else if (typeof window.SX.SX_SKIN_FROM_URL === "function") {
                    const u = window.SX.SX_SKIN_FROM_URL();
                    if (u) target = u;
                    else if (typeof window.SX.SX_SKIN_FOR_HOSTNAME === "function") {
                        target = window.SX.SX_SKIN_FOR_HOSTNAME(location.hostname);
                    }
                }
                return active !== target;
            } catch (e) {
                return false;
            }
        }
        window.SX.SX_IS_BOOT_SKIN_PENDING = sxIsBootSkinPending;
        window.SX.SX_REBUILD_OUTLINE = function () {
            if (window.SX.SX_PENDING_OUTLINE_BOOT) {
                let pendingArg = window.SX.SX_PENDING_OUTLINE_BOOT;
                window.SX.SX_PENDING_OUTLINE_BOOT = null;
                /* Refresh ordering (2026-12-13): the pending arg was
                   captured at boot, before remembered profiles were
                   restored, so a #app/list refresh captured the empty
                   preview and "started someone over" even though their
                   profile was back and active by rebuild time. A
                   pending empty preview yields to the now-active real
                   profile; an explicit pending profile stands. */
                if ((!pendingArg || pendingArg === Et) && Mt && vt[Mt]) pendingArg = Mt;
                sxOpenHotList(pendingArg, !0);
                document.documentElement.classList.remove("route-listview-pending");
                return true;
            }
            Ro.dataset.outlineProfile = "";
            Ro.dataset.outlineSkin = "";
            if (!Do || !Do.open) return false;
            sxRenderHotList();
            Ro.dataset.outlineProfile = Go || "";
            Ro.dataset.outlineSkin = String(window.SX.SX_ACTIVE_SKIN || "sexcapades");
            if (typeof window.SX.SX_SYNC_OUTLINE_LADDER === "function") window.SX.SX_SYNC_OUTLINE_LADDER();
            return true;
        };
