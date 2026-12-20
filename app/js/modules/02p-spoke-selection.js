        /* ================= SpokeSelection module — BEGIN ================= */
        /* ================================================================
           SpokeSelection — spoke hit-testing, selection halos & outline rendering.
           (Refactor Step 3, Build 2026-10-18: extracted selection & interaction
           methods; SpokeGeometry, Za, and Ka live in 02f-spoke-geometry.js).
           ================================================================ */
        // Ctrl/Cmd without Shift or Alt toggles the node's branch in
        // the Anneal checklist. The pointerup path in 06-1-map-widget-gesture
        // is the live tap (it sets `to` and swallows the click that
        // follows). This click path runs only when that tap did not.
        function sxMapAnnealChord(e) {
            return !!(e && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey);
        }
        function sxToggleAnnealFromMap(id) {
            if (!id || !window.SX.SEXCAPADES_LAYOUT_UI || "function" != typeof window.SX.SEXCAPADES_LAYOUT_UI.toggleAnnealFromNode) return;
            try { window.SX.SEXCAPADES_LAYOUT_UI.toggleAnnealFromNode(id); }
            catch (err) { window.SX.sxErrLog("layout-anneal-ctrl", err); }
        }
        // Map selection mode (Jason, 2026-12-20): pick Scribe's
        // specific topics on the hypermap itself. Off, the map is
        // exactly as before. On, a tap toggles a topic, a branch tap
        // toggles its whole subtree; drag still pans (the gesture
        // layer only routes taps here). The chosen set is shared
        // with Scribe's hierarchical picker both ways.
        let sxMapSelectMode = !1;
        const sxScopeSelectedIds = new Set();
        window.SX.sxScopeSelectedIds = sxScopeSelectedIds;
        function sxScopeNormId(id) {
            let s = String(id || "");
            if (s.startsWith("cat-")) s = s.slice(4);
            if (s.startsWith("subcategory-")) s = s.slice(12);
            return s;
        }
        function sxScopeTopicIdsUnder(id) {
            const root = sxScopeNormId(id), out = [], seen = new Set();
            const walk = cur => {
                if (!cur || seen.has(cur)) return;
                seen.add(cur);
                const rec = sxNodeRegistry[cur] || sxNodeById(cur);
                if (!rec) return;
                if ("Topic" === rec.kind) { out.push(cur); return; }
                (typeof sxNodeChildrenIds === "function" ? sxNodeChildrenIds(cur) : [])
                    .forEach(walk);
            };
            walk(root);
            return out;
        }
        function sxApplyScopeMarking() {
            if (In) In.querySelectorAll(".node-group.sx-scope-selected")
                .forEach(g => g.classList.remove("sx-scope-selected"));
            if (In) sxScopeSelectedIds.forEach(id => {
                const g = In.querySelector(
                    `.node-group[data-layout-key="${CSS.escape(id)}"]`);
                g && g.classList.add("sx-scope-selected");
            });
            const chip = e.byId("mapSelectChip"),
                count = e.byId("mapSelectCount"),
                btn = e.byId("mapSelectTopics"),
                done = e.byId("mapSelectDone");
            // Count + Clear stay obvious on the map whenever a
            // selection exists, select mode or not; Done only
            // means something while selecting.
            if (chip) chip.hidden =
                !sxMapSelectMode && !sxScopeSelectedIds.size;
            if (done) done.hidden = !sxMapSelectMode;
            if (count) count.textContent =
                sxScopeSelectedIds.size + " selected";
            if (btn) {
                btn.setAttribute("aria-pressed", String(sxMapSelectMode));
                btn.textContent = sxMapSelectMode
                    ? "Selecting topics…" : "Select topics";
            }
            // Outline agrees: any built picker checkboxes follow,
            // and every count on the Scribe surface is recounted
            // live (group headers were build-time only, so a map
            // pick left them stale).
            document.querySelectorAll(
                '#scribeEncounterScope input[type="checkbox"]')
                .forEach(cb => { cb.checked = sxScopeSelectedIds.has(cb.value); });
            document.querySelectorAll(
                "#scribeEncounterScope .scribe-scope-group")
                .forEach(g => {
                    const s = g.querySelector("summary");
                    if (!s) return;
                    const base = s.dataset.sxScopeName ||
                        s.textContent.replace(/ \(\d+ selected\)$/, "");
                    const n = g.querySelectorAll("input:checked").length;
                    s.textContent = n
                        ? base + " (" + n + " selected)" : base;
                });
            const scope = e.byId("scribeEncounterScope"),
                scopeSummary = scope && scope.querySelector("summary");
            if (scopeSummary) scopeSummary.textContent =
                "Choose specific topics (optional)" +
                (sxScopeSelectedIds.size
                    ? " (" + sxScopeSelectedIds.size + " selected)" : "");
        }
        window.SX.sxApplyScopeMarking = sxApplyScopeMarking;
        // One selection, eligibility included: a branch tap can
        // sweep in topics Scribe cannot use for this cast
        // (Veiled, fantasy-only, excluded, unrated). The outline
        // refresh knows the eligible set; prune the shared set
        // to it so marking, counts, outline, and Generate all
        // describe the same selection. Returns removals.
        window.SX.sxPruneScopeToEligible = function (eligibleIds) {
            const keep = new Set(eligibleIds || []);
            let removed = 0;
            sxScopeSelectedIds.forEach(id => {
                if (!keep.has(id)) {
                    sxScopeSelectedIds.delete(id); removed++;
                }
            });
            if (removed) sxApplyScopeMarking();
            return removed;
        };
        window.SX.sxScribeScopeIds = function () {
            const ids = new Set(sxScopeSelectedIds);
            document.querySelectorAll(
                '#scribeEncounterScope input:checked')
                .forEach(cb => ids.add(cb.value));
            return Array.from(ids);
        };
        function sxToggleScopeNode(id) {
            const topics = sxScopeTopicIdsUnder(id);
            if (!topics.length) return !1;
            const all = topics.every(t => sxScopeSelectedIds.has(t));
            topics.forEach(t => all
                ? sxScopeSelectedIds.delete(t)
                : sxScopeSelectedIds.add(t));
            sxApplyScopeMarking();
            return !0;
        }
        window.SX.sxToggleScopeNode = sxToggleScopeNode;
        window.SX.sxMapSelectActive = () => sxMapSelectMode;
        function sxSetMapSelectMode(on) {
            sxMapSelectMode = Boolean(on);
            if (Cn) Cn.classList.toggle("sx-select-mode", sxMapSelectMode);
            sxApplyScopeMarking();
        }
        window.SX.sxSetMapSelectMode = sxSetMapSelectMode;
        function sxWireMapSelect() {
            const btn = e.byId("mapSelectTopics");
            if (!btn || btn.dataset.sxWired) { sxApplyScopeMarking(); return; }
            btn.dataset.sxWired = "1";
            btn.addEventListener("click", () =>
                sxSetMapSelectMode(!sxMapSelectMode));
            const done = e.byId("mapSelectDone"),
                clear = e.byId("mapSelectClear");
            done && done.addEventListener("click", () =>
                sxSetMapSelectMode(!1));
            clear && clear.addEventListener("click", () => {
                sxScopeSelectedIds.clear(); sxApplyScopeMarking();
            });
            sxApplyScopeMarking();
        }
        window.SX.sxWireMapSelect = sxWireMapSelect;
        function sxOnSpokeClick(e) {
            if (mn.staticMap) return;
            if (e.preventDefault(), e.stopPropagation(), to) return void (to = !1);
            const t = e.currentTarget, n = t.dataset.id || t.dataset.topicId || __sxClosestAction(t, "nodeGroup")?.dataset.layoutKey;
            if (!n) return;
            if (sxMapSelectMode) return void sxToggleScopeNode(n);
            if (sxMapAnnealChord(e)) return void sxToggleAnnealFromMap(n);
            selectSpokeNode(n, !0);
            const rec = sxNodeRegistry[n] || sxNodeById(n);
            const branch = rec ? rec.branch : (typeof sxLookupNodeBranch === "function" ? sxLookupNodeBranch(n) : "") || "";
            if (typeof sxFrameNodeInCamera === "function") sxFrameNodeInCamera(n, branch);
            else if (typeof window.SX.sxFocusNode === "function") window.SX.sxFocusNode(n, branch);
        }
        function clearSelectionMarking() {
            if (Cn) Cn.querySelectorAll(".selected-spoke").forEach(el => el.remove());
        }
        function clearSpokeSelection() {
            // The one clear path (Build 2026-10-19_0543): clear the
            // selected node and any pending rating target, and remove
            // the selection marking from the existing DOM.
            // Geometry-neutral: no re-render - a full solve (Mr())
            // would discard delivered geometry (scoped editor commits,
            // DeKnotter runs) that exists only in the rendered DOM. The
            // map-selection-dim observer clears sel-keep /
            // has-selection in response to the marking removal.
            // A search focus and a relation-line focus dim the map
            // without a selected spoke, so those are cleared here too.
            // Returns whether anything was selected.
            if (typeof window.SX.sxStopFocusZoom === "function") window.SX.sxStopFocusZoom();
            const search = e.byId("searchInput"), picker = e.byId("topicPicker");
            const searchDim = Boolean(Dt || Tt || (search && search.value) || (Cn && (Cn.classList.contains("relation-focused") || Cn.querySelector(".is-dim, .is-preview"))));
            const had = Boolean(Lt || Nt || searchDim || (picker && picker.value) || (Cn && (Cn.classList.contains("has-selection") || Cn.classList.contains("relation-focused") || Cn.querySelector(".selected-spoke, .rel-active"))));
            Lt = null, Nt = null, Dt = null, Tt = "", sxSelEditorMirrored = null;
            search && (search.value = "");
            if (picker && picker.value) picker.value = "", picker.dispatchEvent(new Event("change", { bubbles: true }));
            clearSelectionMarking();
            if (Cn) {
                Cn.classList.remove("has-selection", "relation-focused");
                Cn.querySelectorAll(".sel-keep, .is-dim, .is-preview, .relation-focus-keep, .rel-endpoint, .rel-active").forEach(el => el.classList.remove("sel-keep", "is-dim", "is-preview", "relation-focus-keep", "rel-endpoint", "rel-active"));
                Cn.querySelectorAll(".map-label-stack-item[opacity], .rating-control-stack-item[opacity]").forEach(el => el.removeAttribute("opacity"));
            }
            const menu = e.byId("searchDropdown");
            menu && (menu.hidden = true);
            return had;
        }
        function stampSelectedSpoke(d, host) {
            if (!host) return;
            const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
            p.setAttribute("class", "selected-spoke");
            p.setAttribute("d", d || "");
            p.setAttribute("vector-effect", "non-scaling-stroke");
            p.setAttribute("stroke-width", "14");
            p.setAttribute("aria-hidden", "true");
            let ref = host.firstChild;
            while (ref && 1 === ref.nodeType && ref.classList.contains("group-heat")) ref = ref.nextSibling;
            host.insertBefore(p, ref);
        }
        function applySelectionMarking(id, t) {
            // Stamp the .selected-spoke highlight(s) for a selection
            // onto the existing DOM, reproducing the render's end
            // state exactly (no re-render: Mr() re-solves and
            // re-renders the whole map from canonical layout state,
            // silently discarding delivered geometry). The render
            // builds each spoke through Ka, whose predicate marks the
            // spoke whose id is the selected node, its parent, or its
            // branch (cat-<slug of branch>) - but only spokes Ka
            // actually builds can carry the mark, and the render's
            // spoke-underlay pass then moves the branch spoke's
            // visuals out of the hub group. The end state is:
            // a topic's own mark stays in its node group (its Ka
            // output is wrapped in .second-gen-rating-controls-only,
            // which the underlay pass skips); the branch's mark lives
            // in the branch's line-group underlay element
            // (.spoke-underlay-item[data-spoke-for="cat-<slug>"]),
            // never in the hub node group; and a subcategory carries
            // no mark of its own (its line is drawn by
            // renderKinkLine, which stamps no highlight, and no mark
            // is stamped for a topic's parent subcategory either) -
            // selecting a subcategory marks only its branch's line.
            // Which spokes carry a mark, and where, is decided by
            // selectionMarkKind (the single selection-marking
            // authority, defined above Ka) - the same function Ka
            // consults during render, so the end state reproduced
            // here cannot drift from the render's.
            // Each stamp copies its d from the spoke's .concept-hit -
            // the same path data the render stamps. Element
            // add/remove is a childList mutation, so the
            // map-selection-dim observer mirrors the result into
            // sel-keep / has-selection unchanged. No canonical layout
            // state and no delivered-geometry registry entry is
            // written here.
            if (!Cn) return;
            clearSelectionMarking();
            const hits = new Map();
            Cn.querySelectorAll(".concept-hit").forEach(hit => {
                const hid = hit.getAttribute("data-id");
                if (hid && !hits.has(hid) && !hit.closest(".layout-exit-clone")) hits.set(hid, hit);
            });
            const branchCatId = t && t.branch ? catId(t.branch) : null;
            if ("own" === selectionMarkKind(id, id, t)) {
                const hit = hits.get(id);
                if (hit && hit.parentNode) stampSelectedSpoke(hit.getAttribute("d"), hit.parentNode);
            }
            if ("branch" === selectionMarkKind(branchCatId, id, t)) {
                const hit = hits.get(branchCatId), underlay = Cn.querySelector(`.spoke-underlay-item[data-spoke-for="${CSS.escape(branchCatId)}"]`);
                if (underlay) stampSelectedSpoke(hit ? hit.getAttribute("d") : "", underlay);
                else if (hit && hit.parentNode) stampSelectedSpoke(hit.getAttribute("d"), hit.parentNode);
            }
        }
        function selectSpokeNode(n, notify) {
            // The one selection path for a spoke's node (Build
            // 2026-10-18_1401): spoke taps (click and gesture paths),
            // spoke keyboard activation, and the Layout Editor's selects
            // (via window.SX.SEXCAPADES_LAYOUT_API.selectNode) all land here, so
            // selecting a branch means the same thing everywhere - set
            // the selected node, clear any pending rating target, apply
            // the .selected-spoke marking to the existing DOM, and
            // (unless the Layout Editor initiated it) notify the editor
            // so its Advanced selects follow. Selection-only: no
            // re-render and no solve - Mr() would re-deliver every
            // node position from canonical layout state, discarding
            // delivered geometry (scoped editor commits, DeKnotter
            // runs) that exists only in the rendered DOM.
            if (!n) return;
            Lt = n, Nt = null, sxSelEditorMirrored = n;
            applySelectionMarking(n, sxNodeRegistry[n] || sxNodeById(n) || (at[sxActiveProfileId()] || {})[n] || null);
            if (notify === !1) return;
            try {
                window.SX.SEXCAPADES_LAYOUT_UI && window.SX.SEXCAPADES_LAYOUT_UI.selectNode && window.SX.SEXCAPADES_LAYOUT_UI.selectNode(n);
            } catch (err) { window.SX.sxErrLog("layout-select-node", err); }
        }
        // Live-topic branch selection (Jason, 2026-12-19): when the
        // facilitator/MCP shows a topic, select its branch on the
        // hypermap so parents and adjacent branches show in context.
        // Camera is NOT moved (zoom/pan preserved, no whiplash);
        // a collapsed branch is expanded and repainted first.
        window.SX.sxSelectMapTopic = function (topicId) {
            try {
                if (!topicId) return !1;
                const rec = sxNodeRegistry[topicId] || sxNodeById(topicId);
                if (!rec) return !1;
                const mark = () => {
                    selectSpokeNode(topicId, !1);
                    if (Cn) {
                        Cn.querySelectorAll(".sel-context").forEach(el => el.classList.remove("sel-context"));
                        Object.keys(sxNodeRegistry).forEach(id => {
                            const r = sxNodeRegistry[id];
                            if (!r || id === topicId) return;
                            const kin = id === rec.parentId || (rec.parentId && r.parentId === rec.parentId) || r.branch === rec.branch && "Category" === r.kind;
                            if (!kin) return;
                            const g = Cn.querySelector(`.node-group[data-layout-key="${CSS.escape(id)}"]`);
                            g && g.classList.add("sel-context");
                        });
                    }
                };
                const present = Cn && Cn.querySelector(`.node-group[data-layout-key="${CSS.escape(topicId)}"]`);
                if (present) { mark(); return !0; }
                if (rec.branch) rn.add(rec.branch);
                if (rec.parentId) on.add(rec.parentId);
                on.add(topicId);
                const painted = sxRequestMapPaint({ animate: !1, forceRepaint: !0 });
                if (painted && "function" == typeof painted.then) painted.then(mark);
                else mark();
                return !0;
            } catch (err) { window.SX.sxErrLog("select-map-topic", err); return !1; }
        };
        function Qsel(e) {
            // Spoke tap = select and focus/fit viewport
            if (mn.staticMap) return;
            if (e.preventDefault(), e.stopPropagation(), to) return void (to = !1);
            const t = e.currentTarget, n = t.dataset.id || t.dataset.topicId || __sxClosestAction(t, "nodeGroup")?.dataset.layoutKey;
            if (!n) return;
            if (sxMapSelectMode) return void sxToggleScopeNode(n);
            if (sxMapAnnealChord(e)) return void sxToggleAnnealFromMap(n);
            selectSpokeNode(n, !0);
            const rec = sxNodeRegistry[n] || sxNodeById(n);
            const branch = rec ? rec.branch : (typeof sxLookupNodeBranch === "function" ? sxLookupNodeBranch(n) : "") || "";
            if (typeof sxFrameNodeInCamera === "function") sxFrameNodeInCamera(n, branch);
            else if (typeof window.SX.sxFocusNode === "function") window.SX.sxFocusNode(n, branch);
        }
        function sxRefreshMapChrome() {
            // A rating-details pass can clear the expanded-branch set
            // while the map is still in its expanded state (kn). Re-seed
            // that set before deciding which topic names stay visible, so
            // fit zoom does not lose every label.
            kn && !rn.size && h.forEach(e => e && e.name && rn.add(e.name));
            In.querySelectorAll(".map-label").forEach(e => {
                const t = sxNodeRegistry[e.dataset.topicId];
                if (!t) return;
                const n = Tt && String(t.label || "").toLowerCase().includes(Tt);
                e.classList.toggle("revealed", Boolean(n || rn.has(t.branch)));
            }), function() {
                if ("number" != typeof $p || "number" != typeof Ep || "number" != typeof Ap || void 0 === nh) return;
                const vb = (Cn && Cn.viewBox && Cn.viewBox.baseVal && Cn.viewBox.baseVal.width > 0) ? Cn.viewBox.baseVal : nh;
                const pad = 160 * Math.max(1, $p);
                In.querySelectorAll(".node-group[data-layout-key]").forEach(t => {
                    const lx = Number(t.dataset.layoutX), ly = Number(t.dataset.layoutY);
                    if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
                    const n = Ep + lx * $p, i = Ap + ly * $p;
                    const a = n < vb.x - pad || n > vb.x + vb.width + pad || i < vb.y - pad || i > vb.y + vb.height + pad;
                    if (a !== Boolean(t.dataset.cameraOffscreen)) {
                        t.dataset.cameraOffscreen = a ? "true" : "";
                        t.querySelectorAll("[role],[tabindex]").forEach(e => {
                            if (a) {
                                e.hasAttribute("role") && (e.dataset.cameraRole = e.getAttribute("role"));
                                e.hasAttribute("tabindex") && (e.dataset.cameraTabindex = e.getAttribute("tabindex"));
                                e.removeAttribute("role");
                                e.setAttribute("tabindex", "-1");
                                e.setAttribute("aria-hidden", "true");
                            } else {
                                void 0 !== e.dataset.cameraRole && (e.setAttribute("role", e.dataset.cameraRole), delete e.dataset.cameraRole);
                                void 0 !== e.dataset.cameraTabindex ? (e.setAttribute("tabindex", e.dataset.cameraTabindex), delete e.dataset.cameraTabindex) : e.removeAttribute("tabindex");
                                e.removeAttribute("aria-hidden");
                            }
                            e.style.removeProperty("pointer-events");
                        });
                    } else {
                        t.querySelectorAll("[role],[tabindex]").forEach(e => e.style.removeProperty("pointer-events"));
                    }
                });
            }();
        }
        function focusRelationLink(link, event) {
            event?.preventDefault(), event?.stopPropagation();
            const branchNames = [link.dataset.branchA, link.dataset.branchB].filter(Boolean), topicIds = [link.dataset.topicA, link.dataset.topicB].filter(Boolean);
            topicIds.forEach(id => {
                const topic = sxResolveNode(id);
                topic?.branch && branchNames.push(topic.branch);
            });
            branchNames.forEach(name => rn.add(name));
            if (branchNames.length) sxRequestMapPaint();
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const endpointIds = topicIds.length ? topicIds : branchNames.map(name => catId(name));
                const points = endpointIds.map(id => In.querySelector(`[data-layout-key="${CSS.escape(id)}"]`)).filter(Boolean).map(node => {
                    node.classList.remove("is-hidden");
                    return {x:Number(node.dataset.labelX || node.dataset.layoutX), y:Number(node.dataset.labelY || node.dataset.layoutY)};
                }).filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
                if (points.length < 2) return;
                const [a,b] = points, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, pad = innerWidth <= 620 ? 70 : 110, spanX = Math.abs(b.x-a.x) + 170, spanY = Math.abs(b.y-a.y) + 170, scale = Math.max(.28, Math.min(innerWidth <= 620 ? 2.2 : 2.6, (nh.width-2*pad)/Math.max(spanX,1), (nh.height-2*pad)/Math.max(spanY,1)));
                const prevBt = Bt; Bt = !0; sxEaseViewportCamera(scale, nh.x + nh.width/2 - cx*scale, nh.y + nh.height/2 - cy*scale); Bt = prevBt;
            }));
        }
        document.addEventListener("click", function(event) {
            const link = __sxClosestAction(event.target, "relationHit");
            link && focusRelationLink(link, event);
        }, !0);
        window.SX.sxOnKey( function(event) {
            const link = event.target.closest?.(".common-overlap-link.relation-hit");
            link && (event.key === "Enter" || event.key === " ") && focusRelationLink(link, event);
        }, !0);
