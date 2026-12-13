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

            Oo.textContent = (t === Et ? "New profile" : wt[t] || "Profile") + (yt[t] ? " *" : "");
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
                            setTimeout(() => {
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
            Oo.textContent = (t === Et ? "New profile" : wt[t] || "Profile") + (yt[t] ? " *" : ""), Ro.replaceChildren(),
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
                const pendingArg = window.SX.SX_PENDING_OUTLINE_BOOT;
                window.SX.SX_PENDING_OUTLINE_BOOT = null;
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
        let sxOutlineScrollTop = 0, sxOutlineScrollLeft = 0, sxOutlinePausedByViewSwitch = !1, sxOutlineRatedAtOpen = -1;
        function sxOutlineScroller() {
            return Do && Do.querySelector(".outline-shell") || Ro;
        }
        function sxOpenHotList(n = sxActiveProfileId(), forceFresh = !1) {
            sxSendEvent("quickstart_started");
            if (sxIsBootSkinPending()) {
                window.SX.SX_PENDING_OUTLINE_BOOT = n || sxActiveProfileId();
                return;
            }
            const i = n === Et;
            if (!i && !vt[n]) return Vy = e => sxOpenHotList(e, !0), void sxOpenProfileDetails(null);
            const curSkin = String(window.SX.SX_ACTIVE_SKIN || "sexcapades");
            const hasSpecialMode = Boolean(window.SX.sxFetLifeReview instanceof Set && window.SX.sxFetLifeReview.size) || Boolean(window.SX.sxOutlineHits && window.SX.sxOutlineHits.size);
            const canResumeView = !forceFresh && !hasSpecialMode && Go === n && Ro && Ro.children.length > 0 && Ro.dataset.outlineProfile === String(n) && Ro.dataset.outlineSkin === curSkin;
            if (canResumeView) {
                e.byId("doneOutlineButton").textContent = i ? "Create profile from ratings" : "Submit what you’ve got";
                sxResetCelebrationState(!i);
                Oo.textContent = (n === Et ? "New profile" : wt[n] || "Profile") + (yt[n] ? " *" : "");
                sxOutlineRatedAtOpen = sxOutlineRatedCounts(n).rated;
                sxOpenModalDialog(Do);
                if (sxOutlinePausedByViewSwitch) {
                    sxOutlinePausedByViewSwitch = !1;
                    sxSetOutlineTimerPaused(!1);
                } else {
                    sxSyncTimerPauseButton(), sxRefreshHotListStatus();
                }
                sxOutlineScroller().scrollTop = sxOutlineScrollTop;
                sxOutlineScroller().scrollLeft = sxOutlineScrollLeft;
                requestAnimationFrame(() => {
                    sxOutlineScroller().scrollTop = sxOutlineScrollTop;
                    sxOutlineScroller().scrollLeft = sxOutlineScrollLeft;
                });
                return;
            }
            const a = i ? null : sxNormalizeTimers(mt[n]).outline, r = sxOutlineRatedCounts(n);
            Jo = r.total > 0 && r.rated === r.total, t.clear(Xo), Xo = 0, Go = n, Ko = null,
            Yo = 1e3 * (a?.durationSeconds || 0), Zo = Jo, Qo = Boolean(a?.timerRan) || !Zo,
            Vo = Zo ? 0 : Date.now(), !Jo && Zo && (Zo = !1, Vo = Date.now(), Qo = !0), Uo.checked = !1,
            sxOutlinePausedByViewSwitch = !1, sxOutlineRatedAtOpen = r.rated,
            e.byId("doneOutlineButton").textContent = i ? "Create profile from ratings" : "Submit what you’ve got",
            sxResetCelebrationState(!i), sxRenderHotList(), Ro.dataset.outlineProfile = String(n), Ro.dataset.outlineSkin = curSkin,
            sxSyncTimerPauseButton(), sxPaintOutlineLadder(), sxRefreshHotListStatus(), Zo || (Xo = t.setInterval(sxRefreshHotListStatus, 1e3));
            const o = e.byId("outlineQuickstartTip");
            o && (o.hidden = is), sxOpenModalDialog(Do), sxOutlineScrollTop = 0, sxOutlineScrollLeft = 0, sxOutlineScroller().scrollTop = 0, sxOutlineScroller().scrollLeft = 0, requestAnimationFrame(() => (sxOutlineScroller().scrollTop = 0, sxOutlineScroller().scrollLeft = 0, Do.querySelector("summary")?.focus({ preventScroll: true })));
        }
        function sxCloseHotList(n = !0, skipPaint = !1) {
            if (!Do.open) return;
            sxOutlineScrollTop = sxOutlineScroller().scrollTop;
            sxOutlineScrollLeft = sxOutlineScroller().scrollLeft;
            try {
                sxSendSessionStats();
            } catch (e) { window.SX.sxErrLog("ui-refresh", e); }
            sxHideOutlineTooltip(), sxResetCelebrationState(!1);
            const i = Go;
            const a = zo;
            zo = null, sxEndOutlineDrag(a);
            if (!n) {
                // Explicit submit ("Submit what you've got"): finalize session and refit map
                sxOutlineSortMode = "popularity", window.SX.sxFetLifeReview = null;
                window.SX.sxOnDeckClear && window.SX.sxOnDeckClear();
                t.clear(Xo), Xo = 0, sxCloseModalDialog(Do), e.byId("doneOutlineButton").textContent = i === Et ? "Create profile from ratings" : "Submit what you’ve got",
                Go = null, Ko = null, Vo = 0, Yo = 0, Zo = !0, Qs = !1, Qo = !1, Jo = !1, sxOutlinePausedByViewSwitch = !1;
                if (Ro) { Ro.dataset.outlineProfile = ""; Ro.replaceChildren(); }
                const r = i === Et && Object.keys(At).length > 0;
                i && vt[i] || r ? (sxSelectExpandedProfile(i, {
                    forceRated: !sxHasNoRatedCategory(i)
                }), sxRenderProfileTabs(), skipPaint || (sxRequestMapPaint({
                    animate: !1,
                    forceRepaint: !0
                }), sxApplyMapFit())) : skipPaint || sxRequestMapPaint();
            } else {
                // View switch away from Hot List: preserve in-progress DOM, scroll, search, and map camera/selection
                if (!Zo) {
                    sxOutlinePausedByViewSwitch = !0;
                    sxSetOutlineTimerPaused(!0);
                }
                if (i && vt[i] && Qo) {
                    const e = sxOutlineRatedCounts(i);
                    sxRecordTimer(i, "outline", sxOutlineTimerSeconds(), e.rated, e.total, {
                        timerRan: !0
                    });
                }
                sxCloseModalDialog(Do);
                const ratedNow = i ? sxOutlineRatedCounts(i).rated : -1;
                if (!skipPaint && ratedNow !== sxOutlineRatedAtOpen) {
                    sxRenderProfileTabs();
                    sxRequestMapPaint({ animate: !1 });
                }
            }
            let o = String(location.hash || "");
            try {
                o = decodeURIComponent(o);
            } catch (e) { window.SX.sxErrLog("hash-decode", e); }
            /^#\/?(app\/)?(?:list|listview)\/?(?:&.*)?$/i.test(o) && (history.replaceState(null, "", "#app"),
            rS = !1), sxRefreshSyncGlance();
        }
        // Non-route list-close chunk + indicate (2026-10-28): the
        // Is() fix (Option 1) made route-bound closes skip Is()'s
        // paint entirely, but the NON-route closes — Submit, Escape,
        // backdrop, cancel — still paint once via Is(), synchronously
        // and unindicated. This wrapper gives exactly those closes
        // the route render's treatment, modeled on sxRouteRender:
        // arm the "Building your map…" overlay session
        // (window.SX.sxLoadSessionStart — its map-complete gate holds the
        // session through any settle/blit tail after the paint) and
        // the #9 paintbrush pill (window.SX.sxPillSessionStart/Finish), defer
        // the close behind the house double-rAF + setTimeout(0)
        // pattern so the armed state paints before work begins, and
        // set the one-shot window.SX.sxCloseChunkPaint flag immediately
        // before the close runs so Is()'s Mr consumes it and paints
        // chunked. The pill finishes on the overlay session's
        // onDone — the same completion signal sxRouteRender uses —
        // so pill, overlay and tail share exactly one window and
        // clear together. No button is marked: Submit and cancel are
        // dialog buttons that vanish at close, and Escape / backdrop
        // press no button at all, so there is no persistent button
        // for these closes. When either surface cannot arm (a
        // session is already active), or the map sits in its
        // safe-fallback state (jn — Mr would refuse the paint and no
        // checkpoint would ever drive an armed session), the close
        // runs exactly as before: synchronous, unflagged, inside
        // this call. Route-bound closes never pass through here —
        // the hashchange handler's skipPaint path is untouched.
        function sxChunkClose(run) {
            let pillToken = null, armed = !1;
            const pillDone = () => {
                if (!pillToken) return;
                const t = pillToken;
                pillToken = null;
                try {
                    window.SX.sxPillSessionFinish(t);
                } catch (e) { window.SX.sxErrLog("close-paint-pill-finish", e); }
            };
            if (!jn) try {
                if ("function" == typeof window.SX.sxPillSessionStart) pillToken = window.SX.sxPillSessionStart({
                    button: null
                });
                if ("function" == typeof window.SX.sxLoadSessionStart) armed = !!window.SX.sxLoadSessionStart({
                    onDone: pillDone
                });
            } catch (e) { window.SX.sxErrLog("close-paint-arm", e); }
            const doClose = () => {
                if (armed && Do.open) window.SX.sxCloseChunkPaint = 50;
                run();
                if (!armed) pillDone();
            };
            if (armed && window.requestAnimationFrame) requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(doClose, 0))); else doClose();
        }
        function sxCloseOutlinePayoff() {
            as = null, sxCloseModalDialog(e.byId("outlinePayoffDialog"));
        }
        function sxShowOutlinePayoff(t, n) {
            !(t && vt[t] && n) || n.rated < 1 || rs.has(t) || (rs.add(t), as = t, e.byId("outlinePayoffMessage").textContent = `${n.rated} topic${1 === n.rated ? " is" : "s are"} rated. Use them now, even if you want to finish the rest later.`,
            sxOpenModalDialog(e.byId("outlinePayoffDialog")), e.byId("outlinePayoffStory").hidden = sxListLiveSelections().length < 1, requestAnimationFrame(() => (sxListLiveSelections().length < 1 ? e.byId("outlinePayoffCard") : e.byId("outlinePayoffStory")).focus({
                preventScroll: !0
            })));
        }
        function sxPointerPoint(e) {
            return e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY) ? {
                x: e.clientX,
                y: e.clientY,
                pointerType: e.pointerType || "mouse"
            } : null;
        }
        /* Pole mentions in hovertip/about text wear their pole colour
           (owner reports 2026-11-30, 2026-12-12): names come from the
           widget labels themselves -- give/receive topics say "run it /
           play in it" in the question while their pole lines read
           "Give -- run it", so label mentions are the ones that occur.
           Matching is case-insensitive, word-bounded, longest first;
           colour is sxPoleColor, the single source the widget labels
           use, so tip and widget always agree. */
        function sxColorPoleMentionsIn(def, topicId) {
            try {
                if (!def || !topicId || "function" != typeof sxWidgetConfig || "function" != typeof sxPoleColor) return;
                const shape = sxWidgetConfig(topicId);
                const keys = shape?.poleKeys || shape?.keys || [];
                if (!keys.length || !def.textContent) return;
                const mentions = [];
                const seen = new Set();
                const add = (name, col) => {
                    name = String(name || "").trim();
                    if (!name || !col || name.length < 3) return;
                    const id = name.toLowerCase() + "|" + col;
                    if (seen.has(id)) return;
                    seen.add(id);
                    mentions.push({ name, col });
                };
                keys.forEach((k, idx) => {
                    const col = sxPoleColor(topicId, k);
                    if (!col) return;
                    add(shape.labels && shape.labels[idx], col);
                    if ("function" == typeof sxPoleLine) {
                        const line = sxPoleLine(topicId, k);
                        if (line) {
                            const parts = line.split(" — ");
                            add(parts[0], col);
                            // "Give — run it": the verb after the dash is
                            // the label the question actually uses.
                            if (parts.length > 1 && /^(give|receive)$/i.test(parts[0].trim())) add(parts.slice(1).join(" — "), col);
                        }
                    }
                });
                if (!mentions.length) return;
                mentions.sort((a, b) => b.name.length - a.name.length);
                const text = def.textContent;
                const lower = text.toLowerCase();
                const wordChar = (ch) => /[\p{L}\p{N}]/u.test(ch || "");
                const findHit = (from) => {
                    let hit = null, hitAt = -1;
                    mentions.forEach((m) => {
                        const needle = m.name.toLowerCase();
                        let at = lower.indexOf(needle, from);
                        while (at !== -1 && (wordChar(text[at - 1]) || wordChar(text[at + needle.length]))) at = lower.indexOf(needle, at + 1);
                        if (at !== -1 && (hitAt === -1 || at < hitAt || (at === hitAt && m.name.length > hit.name.length))) { hit = m; hitAt = at; }
                    });
                    return hit ? { hit, hitAt } : null;
                };
                if (!findHit(0)) return;
                const frag = document.createDocumentFragment();
                let pos = 0;
                while (pos < text.length) {
                    const found = findHit(pos);
                    if (!found) { frag.appendChild(document.createTextNode(text.slice(pos))); break; }
                    if (found.hitAt > pos) frag.appendChild(document.createTextNode(text.slice(pos, found.hitAt)));
                    const span = document.createElement("span");
                    span.style.color = found.hit.col;
                    span.style.fontWeight = "600";
                    span.textContent = text.slice(found.hitAt, found.hitAt + found.hit.name.length);
                    frag.appendChild(span);
                    pos = found.hitAt + found.hit.name.length;
                }
                def.textContent = "";
                def.appendChild(frag);
            } catch (err) { window.SX.sxErrLog("pole-mentions", err); }
        }
        window.SX.sxColorPoleMentionsIn = sxColorPoleMentionsIn;
        // Pole hovertip reasons multi-select (Jason 2026-12-13): pole
        // hovertips give the reasons people often hold that pole for,
        // and each reason is a toggle persisted with the profile's
        // reason weights. Header names the flank the selection belongs
        // to — give/receive pole labels are their own flank; stance
        // poles take the last-moved puck's flank, fresh topics default
        // advocacy (give on classic skins). Manual clicks override
        // inferred weights; inference never overwrites a manual choice
        // (guarded in sxSetReasonWeight).
        function sxPoleReasonsFor(topicId, poleKey) {
            try {
                const fn = (window.SX && window.SX.SX_RESEARCH_FOR_TOPIC) || window.__SX_RESEARCH_FOR_TOPIC;
                const research = fn ? fn(topicId) : null;
                if (!research || typeof research !== "object") return [];
                const entry = research[poleKey] || research.self || null;
                const list = entry && Array.isArray(entry.reasonList) ? entry.reasonList : [];
                const out = list.filter(r => r && r.id && r.text);
                // Audit 2026-12-13: some topics (all Quest/Dance
                // give-receive) carry ONE topic-level list under
                // research.self, shown under both poles. Label it
                // honestly as topic reasons, not pole reasons.
                out.topicLevel = !research[poleKey] && Boolean(research.self) && poleKey !== "self";
                return out;
            } catch (_) { return []; }
        }
        function sxRenderPoleReasons(tipEl, defEl, anchor, opts) {
            tipEl.classList.remove("ui-tooltip--reasons");
            const topicId = (opts && opts.topicId) || anchor?.dataset?.tooltipTopicId || null;
            const poleKey = (opts && opts.poleKey) || anchor?.dataset?.tooltipPoleKey || null;
            if (!topicId || !poleKey) return;
            const reasons = sxPoleReasonsFor(topicId, poleKey);
            if (!reasons.length) return;
            let flank, flankLabel;
            if (poleKey === "give" || poleKey === "receive") {
                flank = poleKey; flankLabel = poleKey === "give" ? "Give" : "Receive";
            } else {
                const stance = typeof sxDualPlacements === "function" && sxDualPlacements(topicId);
                const last = (window.__sxLastFlank || {})[topicId] || (window.__sxLastFlank || {})["*"];
                const pair = stance ? ["advocacy", "receptivity"] : ["give", "receive"];
                flank = pair.includes(last) ? last : pair[0];
                flankLabel = flank.charAt(0).toUpperCase() + flank.slice(1);
            }
            const pid = typeof sxActiveProfileId === "function" ? sxActiveProfileId() : null;
            const weights = (pid && window.__sxGetReasonWeights) ? window.__sxGetReasonWeights(pid, topicId) : {};
            const wrap = document.createElement("div");
            wrap.className = "ui-tooltip-reasons";
            const head = document.createElement("div");
            head.className = "ui-tooltip-reasons-head";
            head.textContent = (reasons.topicLevel ? "Reasons people give for this topic — " : "Reasons people hold this pole — ") + flankLabel + (pid ? " · click to select yours" : " · load a profile to select yours");
            wrap.appendChild(head);
            const list = document.createElement("div");
            list.className = "ui-tooltip-reasons-list";
            reasons.forEach(r => {
                const w = weights[r.id];
                const selected = Boolean(w && w.weight > 0 && (!w.flank || w.flank === flank));
                const b = document.createElement("button");
                b.type = "button";
                b.className = "ui-tooltip-reason" + (selected ? " selected" : "") + (selected && w.source !== "manual" ? " inferred" : "");
                b.setAttribute("aria-pressed", String(selected));
                b.dataset.reasonId = r.id;
                b.textContent = (selected ? "✓ " : "") + r.text;
                b.disabled = !pid;
                b.addEventListener("click", ev => {
                    ev.preventDefault(); ev.stopPropagation();
                    const now = b.classList.contains("selected");
                    if (window.__sxSetReasonWeight) window.__sxSetReasonWeight(pid, topicId, r.id, now ? 0 : 100, "manual", flank);
                    b.classList.toggle("selected", !now);
                    b.classList.remove("inferred");
                    b.setAttribute("aria-pressed", String(!now));
                    b.textContent = (!now ? "✓ " : "") + r.text;
                });
                list.appendChild(b);
            });
            wrap.appendChild(list);
            defEl.appendChild(wrap);
            defEl.hidden = false;
            tipEl.classList.add("ui-tooltip--reasons");
        }

        const Fs = (() => {
            const n = e.byId("uiTooltip"), i = e.byId("uiTooltipName"), a = e.byId("uiTooltipDefinition"), r = e.byId("uiTooltipValue");
            let o = null, s = null, l = 0;
            function sxHideUiTooltip() {
                t.clear(l), l = 0, o?.isConnected && "uiTooltip" === o.getAttribute("aria-describedby") && o.removeAttribute("aria-describedby"),
                o = null, s = null, n.classList.remove("ui-tooltip--panel", "ui-tooltip--reasons"), n.hidden = !0, i.textContent = "", i.style.color = "", a.textContent = "", r.textContent = "",
                n.parentNode !== document.body && document.body.appendChild(n);
            }
            /* Reasons hovertip placement (Jason 2026-12-13): the
               multi-select tip is large, and cursor-following placement
               dropped it over the row's sliders/pucks/marks. Score
               candidate spots (left of the row's controls, above/below
               the row, beside the anchor/cursor, viewport edges) by
               overlap area with visible widget controls first and
               pointer-travel distance second, so it lands beside or
               above the row with the controls still visible. The
               450ms travel grace in hideSoon is unchanged. */
            function sxPlaceReasonsTooltip(point, anchor) {
                const tipRect = n.getBoundingClientRect();
                const w = tipRect.width, h = tipRect.height, gap = 10, edge = 8;
                if (!w || !h || !anchor || !anchor.isConnected) return false;
                const a = anchor.getBoundingClientRect();
                const row = anchor.closest ? anchor.closest(".outline-row, [data-outline-id]") : null;
                const rowRect = row ? row.getBoundingClientRect() : null;
                const avoid = [];
                document.querySelectorAll('input[type="range"], .outline-mark, .xs-stage, .xs-puck').forEach(el => {
                    if (n.contains(el)) return;
                    const r = el.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) avoid.push(r);
                });
                const px = point && Number.isFinite(point.x) ? point.x : a.left + a.width / 2;
                const py = point && Number.isFinite(point.y) ? point.y : a.top + a.height / 2;
                const candidates = [];
                const add = (left, top, pref) => {
                    if (!Number.isFinite(left) || !Number.isFinite(top)) return;
                    left = Math.max(edge, Math.min(Math.max(edge, innerWidth - w - edge), left));
                    top = Math.max(edge, Math.min(Math.max(edge, innerHeight - h - edge), top));
                    candidates.push({ left, top, pref: pref || 0 });
                };
                if (rowRect) {
                    const rowControls = avoid.filter(r => r.left >= rowRect.left - 2 && r.right <= rowRect.right + 2 && r.top >= rowRect.top - 2 && r.bottom <= rowRect.bottom + 2);
                    if (rowControls.length) {
                        const controlsLeft = Math.min(...rowControls.map(r => r.left));
                        // Beside the widget, over the question column:
                        // no slider, puck, or mark underneath.
                        add(controlsLeft - w - gap, a.top - 6, 0);
                        add(controlsLeft - w - gap, rowRect.top, 10);
                    }
                    add(rowRect.right + gap, a.top - 6, 20);
                    add(a.left, rowRect.top - h - gap, 40);
                    add(rowRect.left + 80, rowRect.top - h - gap, 45);
                    add(a.left, rowRect.bottom + gap, 60);
                    add(rowRect.left + 80, rowRect.bottom + gap, 65);
                }
                add(a.left - w - gap, a.top - 6, 80);
                add(a.right + gap, a.top - 6, 80);
                add(px - w - 16, py - 6, 30);
                add(px + 16, py - 6, 30);
                add(px - w / 2, py - h - 16, 50);
                add(px - w / 2, py + 16, 70);
                add(edge, a.top - 6, 160);
                add(innerWidth - w - edge, a.top - 6, 160);
                add(edge, edge, 220);
                add(innerWidth - w - edge, edge, 220);
                add(edge, innerHeight - h - edge, 220);
                add(innerWidth - w - edge, innerHeight - h - edge, 220);
                let best = null;
                candidates.forEach(c => {
                    let overlap = 0;
                    avoid.forEach(r => {
                        const ox = Math.min(c.left + w, r.right) - Math.max(c.left, r.left);
                        const oy = Math.min(c.top + h, r.bottom) - Math.max(c.top, r.top);
                        if (ox > 0 && oy > 0) overlap += ox * oy;
                    });
                    // Covering the anchor label itself hides what the
                    // tip is about; penalize like a control.
                    const ax = Math.min(c.left + w, a.right) - Math.max(c.left, a.left);
                    const ay = Math.min(c.top + h, a.bottom) - Math.max(c.top, a.top);
                    if (ax > 0 && ay > 0) overlap += ax * ay;
                    const dx = px < c.left ? c.left - px : px > c.left + w ? px - (c.left + w) : 0;
                    const dy = py < c.top ? c.top - py : py > c.top + h ? py - (c.top + h) : 0;
                    const score = overlap * 20 + Math.hypot(dx, dy) + c.pref;
                    if (!best || score < best.score) best = { left: c.left, top: c.top, score };
                });
                if (!best) return false;
                n.style.left = `${best.left}px`, n.style.top = `${best.top}px`;
                n.dataset.sxPlacedFor = (anchor.dataset?.tooltipPoleKey || "") + "|" + (anchor.dataset?.tooltipTopicId || "");
                return true;
            }
            function sxPlaceUiTooltip(e = s, t = o) {
                if (n.classList.contains("ui-tooltip--reasons") && !n.hidden && o && n.dataset.sxPlacedFor === (o.dataset?.tooltipPoleKey || "") + "|" + (o.dataset?.tooltipTopicId || "")) return;
                s = e;
                if (n.classList.contains("ui-tooltip--reasons") && t && t.isConnected && !n.hidden && sxPlaceReasonsTooltip(s, t)) return;
                t && t.isConnected && !n.hidden && function(e, t, n) {
                    if (!e || e.hidden) return;
                    const i = e.getBoundingClientRect(), a = 12, r = Math.max(8, innerWidth - i.width - 8), o = Math.max(8, innerHeight - i.height - 8);
                    let s, l;
                    if (t && Number.isFinite(t.x) && Number.isFinite(t.y)) "touch" === t.pointerType ? (s = t.x - i.width / 2,
                    l = t.y - i.height - a - 10, l < 8 && (l = t.y + a + 10)) : (s = t.x + a, l = t.y + a,
                    s + i.width > innerWidth - 8 && (s = t.x - i.width - a), l + i.height > innerHeight - 8 && (l = t.y - i.height - a)); else {
                        if (!n || !n.isConnected) return;
                        {
                            const e = n.getBoundingClientRect();
                            s = e.left + e.width / 2 - i.width / 2, l = e.bottom + 7, l + i.height > innerHeight - 8 && (l = e.top - i.height - 7);
                        }
                    }
                    e.style.left = `${Math.max(8, Math.min(r, s))}px`, e.style.top = `${Math.max(8, Math.min(o, l))}px`, e.dataset.sxPlacedFor = (n?.dataset?.tooltipPoleKey || "") + "|" + (n?.dataset?.tooltipTopicId || "");
                }(n, s, t);
            }
            return {
                element: n,
                show: function(e, u = {}) {
                    if (!e) return void sxHideUiTooltip();
                    const p = function(e, t = {}) {
                        const n = e?.dataset || {}, i = "string" == typeof t ? {
                            definition: t
                        } : t, a = i.name ?? n.tooltipName ?? function(e) {
                            const t = e?.dataset?.tooltipName;
                            if (t) return t;
                            const n = e?.getAttribute?.("aria-label") || "";
                            return n ? n.replace(/\.(?:\s|$)[\s\S]*$/, "").replace(/\s+(?:concept line|topic symbol|branch symbol)$/i, "").trim() : String(e?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90) || "Details";
                        }(e), r = i.definition ?? n.tooltipDefinition ?? n.uiTooltip ?? "", o = i.value ?? n.tooltipValue ?? "";
                        return {
                            name: String(a || "Details"),
                            definition: String(r || ""),
                            value: null == o ? "" : String(o),
                            nameColor: String(i.nameColor ?? n.tooltipNameColor ?? "")
                        };
                    }(e, u);
                    if (!p.name && !p.definition && !p.value) return void sxHideUiTooltip();
                    t.clear(l), o && o !== e && o.isConnected && "uiTooltip" === o.getAttribute("aria-describedby") && o.removeAttribute("aria-describedby"),
                    o = e, s = u.point ?? null, n.classList.toggle("ui-tooltip--panel", Boolean(e.closest && e.closest(".layout-editor"))), i.textContent = p.name, i.style.color = p.nameColor || "", a.textContent = p.definition, sxColorPoleMentionsIn(a, u.topicId || e.dataset?.tooltipTopicId || e.closest?.("[data-outline-id]")?.dataset.outlineId || e.closest?.("[data-layout-key]")?.dataset.layoutKey || null),
                    a.hidden = !p.definition, r.textContent = p.value, sxRenderPoleReasons(n, a, e, u);
                    const h = (e.closest ? e.closest("dialog") : null) || document.body;
                    n.parentNode !== h && h.appendChild(n), n.hidden = !1, e.setAttribute("aria-describedby", "uiTooltip"),
                    delete n.dataset.sxPlacedFor,
                    sxPlaceUiTooltip(s, e), u.autoHide && (l = t.setTimeout(() => {
                        o === e && sxHideUiTooltip();
                    }, Number(u.duration) || 3200));
                },
                hide: sxHideUiTooltip,
                hideSoon: function () {
                    // Reasons tooltip: grace to travel anchor -> tooltip.
                    if (!n.classList.contains("ui-tooltip--reasons")) return sxHideUiTooltip();
                    t.clear(l); l = t.setTimeout(() => { if (!n.matches(":hover")) sxHideUiTooltip(); }, 450);
                },
                position: sxPlaceUiTooltip,
                visibleFor: function(e) {
                    return !n.hidden && o === e;
                },
                get anchor() {
                    return o;
                },
                get point() {
                    return s;
                }
            };
        })();
        let Ns = null, _s = null, Ds = null, Rs = null, Os = 0, sxOutlineLastEl = null, sxOutlineLastTime = 0, sxOutlineLastX = 0, sxOutlineLastY = 0;
        // Double-click opens the placard (2026-11-25): the single-click
        // toggle below is deferred briefly so a double-click can claim
        // the gesture for the placard instead of flickering the
        // expand/collapse first.
        let sxOutlineClickTimer = 0, sxOutlineClickTarget = null;
        /* Canvas pole-label hover hook (widget approachability): a canvas
           has no DOM node per pole, so the paint module calls this with
           the canvas as anchor, the pole's full label as name, and its
           "Label — text" line as the definition. */
        window.SX.SX_TIP_SHOW = function (anchorEl, name, text, clientX, clientY, nameColor, topicId, poleKey) {
            if (!anchorEl) return;
            let tipName = name || "Details";
            let tipDef = text || "";
            if (tipDef) {
                const sep = tipDef.indexOf(" — ");
                if (sep !== -1) {
                    if (!name || name === "Details" || tipDef.startsWith(name + " — ")) {
                        tipName = tipDef.slice(0, sep).trim();
                        tipDef = tipDef.slice(sep + 3).trim();
                    }
                }
            }
            Fs.show(anchorEl, {
                name: tipName,
                definition: tipDef,
                value: "",
                nameColor: nameColor || "",
                topicId: topicId || null,
                poleKey: poleKey || null,
                point: (Number.isFinite(clientX) && Number.isFinite(clientY)) ? { x: clientX, y: clientY, pointerType: "mouse" } : null
            });
        };
        window.SX.SX_TIP_HIDE = function () { Fs.hide(); };
        // Interactive reasons: pointer may travel anchor -> tooltip and
        // click toggles; leaving the tooltip hides it.
        Fs.element.addEventListener("pointerenter", () => { /* cancel grace hide via show-state */ });
        Fs.element.addEventListener("pointerleave", () => {
            if (Fs.element.classList.contains("ui-tooltip--reasons")) Fs.hide();
        });
        const Bs = window.matchMedia ? window.matchMedia("(hover: hover)") : {
            matches: !0
        };
        function sxHideOutlineTooltip() {
            Ns && Fs.visibleFor(Ns) && Fs.hideSoon(), Ns = null, _s = null;
        }
        function sxShowOutlineTooltip(e, t, n = null) {
            if (!e || !t) return void sxHideOutlineTooltip();
            Ns = e, _s = n;
            const i = getOutlineRow(e), a = i?.dataset.outlineId, r = e.querySelector?.("[data-outline-direction]")?.dataset.outlineDirection, o = a && r ? sxDecodeTopicStance(a, Go) : null, s = o && Boolean(o[r + "Known"]), l = e.dataset.tooltipValue || (r ? s ? sxSignedNumber(o[r]) : "Unrated" : /(?:rating|popularity)\s*([+-]?\d+(?:\.\d+)?(?:\/100|%)?)/i.exec(t)?.[1] || "");
            Fs.show(e, {
                name: e.dataset.tooltipName || sxOutlineTooltipName(e),
                definition: e.dataset.popularityTooltip ? t.split("\n").slice(1).join("\n") : t,
                value: l,
                point: n
            });
            // The topic-about text (hover and long-press both land here)
            // names the topic's poles; paint the names in pole colors.
            if (!e.dataset.popularityTooltip && t && t === (e.dataset.outlineDescription || "")) sxColorAboutPoleMentions(e);
        }
        function sxOutlineTooltipName(e) {
            return e.dataset.popularityTooltip ? "Popularity" : e.dataset.ratingTooltip ? (e.textContent?.trim() || e.querySelector?.(".outline-rating-label")?.textContent?.trim() || "Rating") : getOutlineRow(e)?.querySelector?.(".outline-topic-label")?.textContent?.trim() || e.getAttribute("aria-label") || "Topic details";
        }
        function sxShowOutlineAbout(e, t) {
            sxShowOutlineTooltip(e, e?.dataset.outlineDescription || "", t);
        }
        /* The topic hovertip's text names the topic's poles ("Label —
           text" lines); paint each pole's name in its own color so the
           hovertip matches the widget and the row labels (owner
           report, 2026-11-30). The shared tooltip renders plain text,
           so this post-pass wraps the name occurrences in spans after
           the show. */
        function sxColorAboutPoleMentions(e) {
            if (!e || !Fs.visibleFor(e)) return;
            const row = getOutlineRow(e);
            sxColorPoleMentionsIn(document.getElementById("uiTooltipDefinition"), row?.dataset.outlineId);
        }
        function sxOutlineTooltipHost(e) {
            return e instanceof Element ? __sxClosestAction(e, "outlineTooltipSource") : null;
        }
        function sxOutlineTooltipText(e) {
            return e?.dataset.outlineDisclosureTooltip || e?.dataset.outlineDescription || e?.dataset.popularityTooltip || e?.dataset.ratingTooltip || "";
        }
        function sxClearTooltipDelay() {
            Ds?.timer && t.clear(Ds.timer), Ds = null;
        }
        function sxRememberTooltipAnchor(e) {
            Rs = e, t.clear(Os), Os = t.setTimeout(() => {
                Rs = null;
            }, 900);
        }
        function sxToggleOutlineNest(e) {
            if ("true" !== e.dataset.outlineExpandable) return !1;
            const t = getOutlineRow(e), n = t?.dataset.outlineId;
            if (!n) return !1;
            const i = !("false" !== e.getAttribute("aria-expanded"));
            return e.setAttribute("aria-expanded", String(i)), sxOutlineChildRows(Ro, n).forEach(e => {
                e.hidden = !i;
            }), !0;
        }
        // Single-click on a topic label (2026-11-25): the toggle the row
        // click handler used to do at once — close the open description,
        // or expand/collapse a parent topic. The branch (close vs.
        // expand) is captured at click time, so a state change inside
        // the defer window cannot flip it.
        function sxOutlineDescClickToggle(n, isClose) {
            if (isClose) { Rs = null; window.clearTimeout(Os); }
            else if (__sxClosestAction(n, "summaryAncestor")) { sxHideOutlineTooltip(); }
            else { sxToggleOutlineNest(n); }
        }
        function sxOutlineDescClickWillToggle(n) {
            if (Rs === n) return true;
            if (__sxClosestAction(n, "summaryAncestor")) return false;
            return "true" === n.dataset.outlineExpandable && !!getOutlineRow(n)?.dataset.outlineId;
        }
        // Double-click on a Hot List row opens the topic placard
        // (2026-11-25). Interactive controls keep their own gestures
        // (fader drag, mark and note buttons), so a double-click there
        // does not open the placard.
        function sxOutlineRowDblclick(e) {
            if (!(e.target instanceof Element)) return false;
            if (e.target.closest(".outline-rating-group, input, button, textarea, select")) return false;
            const row = __sxClosestAction(e.target, "outlineRow");
            if (!row || !row.dataset.outlineId) return false;
            if (sxOutlineClickTimer) { window.clearTimeout(sxOutlineClickTimer); sxOutlineClickTimer = 0; sxOutlineClickTarget = null; }
            sxHideOutlineTooltip();
            if (Rs && row.contains(Rs)) { Rs = null; window.clearTimeout(Os); }
            if (typeof sxOpenMarkPlacard !== "function") return false;
            e.preventDefault(), e.stopPropagation();
            const r = row.getBoundingClientRect();
            sxOpenMarkPlacard(row.dataset.outlineId, r.left + r.width / 2, r.bottom + 8);
            return true;
        }
        // Appetite arm for the inline row sliders (2026-11-25): the
        // map-inline fader is a true cross slider in fader dress, so
        // a vertical drag while holding the handle opens the arm and
        // sets the appetite -- the plain slider is supplanted by the
        // cross slider for exactly this. Same mechanism as the 03f3
        // cross slider: the arm is an overlay that reserves no layout
        // space, the same rectangular tab rides it, green top /
        // yellow zero / red bottom rail, ticks -100/-50/0/50/100,
        // Appetite/Aversion labels, and a numeric bubble beside the
        // handle while dragging. The arm is driven by the window
        // pointermove/pointerup/pointercancel listeners (the row's
        // Xs / pointerup / pointercancel), never by pointer capture
        // (capture is attempted on the input as a convenience, in
        // try/catch, exactly as 03f3 does); a lostpointercapture is
        // treated as a release. The arm opens only after the pointer
        // has moved 10px vertically, so a purely horizontal drag
        // never shows it.
        var sxOutlineArmNode = null;
        function sxOutlineArmEl() {
            if (sxOutlineArmNode) return sxOutlineArmNode;
            var arm = document.createElement("div");
            arm.className = "outline-arm";
            arm.setAttribute("aria-hidden", "true");
            arm.hidden = true;
            arm.innerHTML =
                '<div class="outline-arm-rail"></div>' +
                '<div class="outline-arm-labels"><span class="up">Appetite</span><span class="down">Aversion</span></div>' +
                '<div class="outline-arm-handle"></div>' +
                '<div class="outline-arm-bubble"></div>';
            [-100, -50, 0, 50, 100].forEach(function (t) {
                var el = document.createElement("div");
                el.className = "outline-arm-tick" + (t === 0 ? " zero" : "");
                el.dataset.tick = t;
                el.innerHTML = "<span>" + (t > 0 ? "+" + t : t) + "</span>";
                el.style.top = (16 + (1 - (t + 100) / 200) * 160) + "px";
                arm.appendChild(el);
            });
            document.body.append(arm);
            sxOutlineArmNode = arm;
            return arm;
        }
        // Pure appetite mapping (harness-extractable): vertical travel
        // from the drag start maps onto -100..+100 over the rail's
        // usable height, exactly as 03f3's arm does.
        function sxOutlineArmAppetite(startApp, startY, clientY, inner) {
            var h = Math.max(40, Number(inner) || 160);
            return Math.max(-100, Math.min(100, Math.round((Number(startApp) || 0) + (Number(startY) - Number(clientY)) * (200 / h))));
        }
        // Position the arm over the handle (centred on the row) and
        // place the tab + bubble for the given appetite. The arm's
        // left follows the thumb as the leaning changes, the same way
        // 03f3's arm follows its puck.
        function sxOutlineArmShow(t) {
            var arm = sxOutlineArmEl();
            var rect = t.input.getBoundingClientRect();
            var frac = Math.max(0, Math.min(1, (Number(t.input.value) + 100) / 200));
            var x = rect.left + frac * rect.width;
            var h = 192;
            var top = Math.max(8, Math.min(window.innerHeight - h - 8, rect.top + rect.height / 2 - h / 2));
            arm.style.left = Math.max(8, Math.min(window.innerWidth - 86, x - 39)) + "px";
            arm.style.top = top + "px";
            arm.classList.toggle("bubble-left", x > window.innerWidth - 220);
            arm.hidden = false;
            t.armInner = 160;
            sxOutlineArmMove(t, t.app);
        }
        function sxOutlineArmMove(t, app) {
            var arm = sxOutlineArmNode;
            if (!arm || arm.hidden) return;
            var handle = arm.querySelector(".outline-arm-handle");
            var bubble = arm.querySelector(".outline-arm-bubble");
            var rect = t.input.getBoundingClientRect();
            var frac = Math.max(0, Math.min(1, (Number(t.input.value) + 100) / 200));
            var x = rect.left + frac * rect.width;
            arm.style.left = Math.max(8, Math.min(window.innerWidth - 86, x - 39)) + "px";
            arm.classList.toggle("bubble-left", x > window.innerWidth - 220);
            var a = Math.max(-100, Math.min(100, Number(app) || 0));
            var y = 16 + (1 - (a + 100) / 200) * 160;
            handle.style.top = y + "px";
            handle.style.backgroundColor = sxInterestColor(a);
            bubble.style.top = y + "px";
            bubble.textContent = (a > 0 ? "+" : "") + Math.round(a) + " " + (a > 25 ? "appetite" : a < -25 ? "aversion" : a === 0 ? "neutral" : a > 0 ? "appetite" : "aversion");
        }
        function sxOutlineArmHide() {
            if (sxOutlineArmNode) sxOutlineArmNode.hidden = true;
        }
