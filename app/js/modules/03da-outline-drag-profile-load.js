        function sxEndOutlineDrag(e = zo) {
            if (e) {
                e.input.classList.remove("is-dragging", "is-clear-preview", "is-arm-open"), e.thumb?.remove(), sxOutlineArmHide();
                try {
                    e.input.hasPointerCapture?.(e.pointerId) && e.input.releasePointerCapture(e.pointerId);
                } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
            }
        }
        function sxDragOutlineSlider(e) {
            const t = zo;
            if (!t || t.pointerId !== e.pointerId) return;
            const n = t.rect, i = e.clientX < n.left - 18 || e.clientX > n.right + 18;
            // The drag thumb is PROJECTED onto the track (2026-11-26):
            // its X is the cursor clamped to the track's X range and
            // its Y is locked to the track's vertical centre, so it
            // marks the lean position ON the track and never follows
            // the cursor's raw 2D position. The appetite arm (below)
            // is a separate overlay and still sets appetite.
            var px = Math.min(Math.max(e.clientX, n.left), n.right), py = n.top + n.height / 2;
            t.clear = i, t.input.classList.toggle("is-clear-preview", i), t.thumb.style.left = px + "px",
            t.thumb.style.top = py + "px", t.thumb.style.background = i ? "var(--red-deep)" : sxInterestColor(t.armShown || t.appKnown ? t.app : Number(t.input.value));
            // Appetite arm: a vertical drag while holding opens the
            // arm (after 10px, so a purely horizontal drag never
            // shows it); the arm then tracks the appetite live and
            // writes it through the persister route. The arm reads
            // only the window pointermove events -- pointer capture
            // is never required for it. While the pointer is in the
            // slide-off clear zone the clear takes precedence and no
            // appetite is written.
            if (!i && t.startY !== undefined && t.startApp !== undefined) {
                var dy = e.clientY - t.startY;
                if (!t.armShown && Math.abs(dy) > 10 && !t.input.dataset.placement && sxOutlineArmWritable(t.topicId, t.dir, Go)) {
                    t.armShown = true;
                    t.input.classList.add("is-arm-open");
                    sxOutlineArmShow(t);
                }
                if (t.armShown) {
                    var app = sxOutlineArmAppetite(t.startApp, t.startY, e.clientY, t.armInner || 160);
                    sxOutlineArmMove(t, app);
                    if (app !== t.app) {
                        t.app = app;
                        sxOutlineWriteAppetite(t.topicId, t.dir, app, Go);
                        t.input.style.setProperty("--outline-thumb", sxInterestColor(app));
                    }
                }
            }
        }
        // End a row drag (pointerup path): commit the leaning, then
        // any appetite the arm set (the pole is rated by the leaning
        // write first, so the appetite's unrated guard passes), then
        // repaint + milestone bookkeeping. The window pointerup and
        // the lostpointercapture fallback both run this; a
        // pointercancel only cleans up (live writes already stand).
        function sxOutlineFinishDrag(e) {
            if (!zo || zo.pointerId !== e.pointerId) return;
            sxDragOutlineSlider(e);
            const t = zo, {input: n, clear: i} = t;
            if (zo = null, sxEndOutlineDrag(t), !Go) return;
            const previousRatedCount = Number(n.dataset.milestoneStartRated), a = getOutlineRow(n);
            delete n.dataset.milestoneStartRated;
            const place = n.dataset.placement;
            if (place === "advocacy" || place === "receptivity") sxCommitLinePlacement(a.dataset.outlineId, place, i ? NaN : Number(n.value), Go, !0);
            else {
                i ? (sxOutlineClearDir(a.dataset.outlineId, n.dataset.outlineDirection, Go) || sxClearTopicRating(a.dataset.outlineId, n.dataset.outlineDirection, !1, Go)) : (sxOutlineWriteDir(a.dataset.outlineId, n.dataset.outlineDirection, Number(n.value), Go) || sxStoreFlankRating(a.dataset.outlineId, n.dataset.outlineDirection, Number(n.value), !0, Go));
                t.armShown && !i && sxOutlineWriteAppetite(t.topicId, t.dir, t.app, Go);
            }
            sxSyncOutlineRow(a), sxRefreshHotListStatus(), sxIsOutlineRated(a.dataset.outlineId, Go) ? os.add(a.dataset.outlineId) : os.delete(a.dataset.outlineId), 
            checkMilestoneTransition(Go, previousRatedCount);
        }
        Ro.addEventListener("pointerover", e => {
            if ("mouse" !== e.pointerType || !Bs.matches) return;
            const t = sxOutlineTooltipHost(e.target);
            t && !t.contains(e.relatedTarget) && sxShowOutlineTooltip(t, sxOutlineTooltipText(t), sxPointerPoint(e));
        }), Ro.addEventListener("pointermove", e => {
            if ("mouse" !== e.pointerType || !Ns || !Fs.visibleFor(Ns)) return;
            const t = sxOutlineTooltipHost(e.target);
            t && Ns === t && (_s = sxPointerPoint(e), Fs.position(_s, Ns));
        }), Ro.addEventListener("pointerout", e => {
            if ("mouse" !== e.pointerType || !Bs.matches) return;
            const t = sxOutlineTooltipHost(e.target);
            if (!t || t.contains(e.relatedTarget)) return;
            if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("#uiTooltip")) return;
            const n = sxOutlineTooltipHost(e.relatedTarget);
            n ? sxShowOutlineTooltip(n, sxOutlineTooltipText(n), sxPointerPoint(e)) : sxHideOutlineTooltip();
        }), Ro.addEventListener("focusin", e => {
            const t = sxOutlineTooltipHost(e.target);
            t && sxShowOutlineTooltip(t, sxOutlineTooltipText(t));
        }), Ro.addEventListener("click", e => {
            const t = e.target instanceof Element ? __sxClosestAction(e.target, "glancePracticeIcon") : null;
            var n, i;
            t && (e.preventDefault(), e.stopPropagation(), n = t, i = sxPointerPoint(e), sxShowOutlineTooltip(n, n?.dataset.popularityTooltip || "", i));
        }, !0), Ro.addEventListener("focusout", e => {
            const t = sxOutlineTooltipHost(e.target);
            t && !t.contains(e.relatedTarget) && sxHideOutlineTooltip();
        }), Ro.addEventListener("selectstart", e => {
            e.target instanceof Element && __sxClosestAction(e.target, "outlineDescTrigger") && e.preventDefault();
        }), Ro.addEventListener("contextmenu", e => {
            e.target instanceof Element && __sxClosestAction(e.target, "outlineDescTrigger") && e.preventDefault();
        }), Ro.addEventListener("pointerdown", e => {
            if (e.target instanceof Element && __sxClosestAction(e.target, "glancePracticeIcon")) return;
            const n = e.target instanceof Element ? __sxClosestAction(e.target, "outlineDescTriggerRich") : null;
            if (!n) return sxClearTooltipDelay(), void sxHideOutlineTooltip();
            if (("mouse" === e.pointerType || "pen" === e.pointerType) && 0 !== e.button) return;
            const sxOutlineNow = performance.now();
            if (sxOutlineLastEl === n && sxOutlineNow - sxOutlineLastTime < 520 && Math.hypot(e.clientX - sxOutlineLastX, e.clientY - sxOutlineLastY) < 60) {
                sxOutlineLastTime = 0, sxOutlineLastEl = null, sxClearTooltipDelay(), sxRememberTooltipAnchor(n), sxShowOutlineAbout(n, {
                    x: e.clientX,
                    y: e.clientY,
                    pointerType: e.pointerType || "touch"
                });
                return;
            }
            sxClearTooltipDelay();
            const i = {
                pointerId: e.pointerId,
                trigger: n,
                startX: e.clientX,
                startY: e.clientY,
                t: sxOutlineNow,
                longPressed: !1,
                timer: 0
            };
            i.timer = t.setTimeout(() => {
                Ds === i && (i.longPressed = !0, sxRememberTooltipAnchor(n), sxShowOutlineAbout(n, {
                    x: i.startX,
                    y: i.startY,
                    pointerType: e.pointerType || "touch"
                }));
            }, 520), Ds = i;
        }), window.addEventListener("pointermove", e => {
            const t = Ds;
            if (t && t.pointerId === e.pointerId) return t.longPressed ? (_s = sxPointerPoint(e), void Fs.position(_s, Ns)) : void (Math.hypot(e.clientX - t.startX, e.clientY - t.startY) > ("touch" === e.pointerType || "pen" === e.pointerType ? 28 : 9) && sxClearTooltipDelay());
        }, !0), window.addEventListener("pointerup", e => {
            const n = Ds;
            n && n.pointerId === e.pointerId && (n.timer && t.clear(n.timer), n.longPressed ? sxRememberTooltipAnchor(n.trigger) : (sxOutlineLastEl = n.trigger, sxOutlineLastTime = performance.now(), sxOutlineLastX = e.clientX, sxOutlineLastY = e.clientY), 
            Ds = null);
        }, !0), window.addEventListener("pointercancel", e => {
            const n = Ds;
            if (n && (!e.pointerId || n.pointerId === e.pointerId) && !n.longPressed && n.t && performance.now() - n.t >= 400 && Math.hypot((e.clientX || n.startX) - n.startX, (e.clientY || n.startY) - n.startY) <= 28) {
                n.timer && t.clear(n.timer), n.longPressed = !0, sxRememberTooltipAnchor(n.trigger), sxShowOutlineAbout(n.trigger, {
                    x: n.startX,
                    y: n.startY,
                    pointerType: "touch"
                }), Ds = null;
                return;
            }
            sxClearTooltipDelay();
        }, !0), Ro.addEventListener("contextmenu", e => {
            const t = __sxClosestAction(e.target, "outlineDescTriggerRich");
            t && Rs === t && (e.preventDefault(), e.stopPropagation());
        }, !0), Ro.addEventListener("click", e => {
            const n = __sxClosestAction(e.target, "outlineDescTriggerRich");
            if (!n) return;
            if (!sxOutlineDescClickWillToggle(n)) { sxOutlineDescClickToggle(n, false); return; }
            e.preventDefault(), e.stopPropagation();
            const isClose = (Rs === n);
            window.clearTimeout(sxOutlineClickTimer), sxOutlineClickTarget = n, sxOutlineClickTimer = SexcapadesRuntime.TimerManager.setTimeout(() => {
                sxOutlineClickTimer = 0, sxOutlineClickTarget = null, sxOutlineDescClickToggle(n, isClose);
            }, 280);
        }), Ro.addEventListener("dblclick", e => {
            sxOutlineRowDblclick(e);
        }), Ro.addEventListener("keydown", e => {
            const t = __sxClosestAction(e.target, "outlineBranchDisclosure");
            if (t && ("Enter" === e.key || " " === e.key)) {
                e.preventDefault(), e.stopPropagation();
                const n = __sxClosestAction(t, "outlineSubcategory");
                if (n) return void n.querySelector(":scope>.outline-subcategory-summary")?.click();
                const i = __sxClosestAction(t, "outlineBranch");
                return void (i && (i._toggleOutlineCategory ? i._toggleOutlineCategory() : i.open = !i.open));
            }
            const n = __sxClosestAction(e.target, "outlineDescTriggerRich");
            if (n && ("Enter" === e.key || " " === e.key)) return e.shiftKey ? (e.preventDefault(), 
            e.stopPropagation(), void (Ns === n && Fs.visibleFor(n) ? sxHideOutlineTooltip() : sxShowOutlineAbout(n))) : void (__sxClosestAction(n, "summaryAncestor") || sxToggleOutlineNest(n) && (e.preventDefault(), 
            e.stopPropagation()));
        }), sxOutlineScroller().addEventListener("scroll", sxHideOutlineTooltip, {
            passive: !0
        });
        // The inline row's sliders write one direction at a time.
        // (Semicolon, not comma: a comma here turned the four
        // helpers below into named function expressions in a comma
        // chain, unreachable from the input/drag handlers --
        // sxOutlineWriteDir was not defined at drag time.)
        // For a 2-pole (pair-topic linear) slider on a stance skin the
        // direction is a pole of the primary (advocacy) placement: a
        // flat To() would be invisible to ca() (it reads the placement
        // object), so the write goes through the placement persister,
        // seeded from the current values so an unrated topic is
        // created whole and a rated one keeps its other pole and
        // stored intensity. The 1-pole slider and the trilinear line
        // keep their flat single-number write, and n-pole topics stay
        // on their N-gon/radar widgets. Returns true when it handled
        // the write; false means the caller uses the flat To()/Fo().
        function sxOutlineWriteDir(topicId, dir, value, profileId) {
            if (!sxDualPlacements(topicId)) return false;
            var shape = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
            if (!shape || !shape.keys || shape.keys.length !== 2 || shape.keys.indexOf(dir) === -1) return false;
            var rec = sxDecodeTopicStance(topicId, profileId);
            if (!rec) return false;
            var vals = {};
            shape.keys.forEach(k => { vals[k] = Math.max(-100, Math.min(100, Number(rec[k]) || 0)); });
            vals[dir] = Math.max(-100, Math.min(100, Number(value) || 0));
            // Only a deliberate stored intensity rides along. The
            // derived advocacyIntensity must not be persisted by a
            // horizontal write, or puck colour freezes at the
            // first small value of the set (2026-12-13).
            var storedInt = rec.advocacy && Number.isFinite(Number(rec.advocacy.intensity)) ? Number(rec.advocacy.intensity) : null;
            sxPersistAdvocacyReceptivity(topicId, "advocacy", vals, storedInt, profileId);
            return true;
        }
        // Clear one pole of a 2-pole stance placement: the persister
        // merges with the stored placement, so the pole is dropped
        // from the stored object first or the merge would resurrect
        // it; if it was the last pole the whole placement is cleared.
        function sxOutlineClearDir(topicId, dir, profileId) {
            if (!sxDualPlacements(topicId)) return false;
            var shape = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
            if (!shape || !shape.keys || shape.keys.length !== 2 || shape.keys.indexOf(dir) === -1) return false;
            var rec = sxDecodeTopicStance(topicId, profileId);
            if (!rec || !rec.advocacy || typeof rec.advocacy !== "object") return false;
            var vals = {};
            shape.keys.forEach(k => { if (k !== dir && rec[k + "Known"] && Number.isFinite(Number(rec[k]))) vals[k] = rec[k]; });
            if (Object.keys(vals).length === 0) {
                sxClearAdvocacyReceptivity(topicId, "advocacy", profileId);
                return true;
            }
            var store = (typeof vt !== "undefined" && vt[profileId]) ? vt[profileId][topicId] : null;
            if (store && store.advocacy) delete store.advocacy[dir];
            var storedInt2 = rec.advocacy && Number.isFinite(Number(rec.advocacy.intensity)) ? Number(rec.advocacy.intensity) : null;
            sxPersistAdvocacyReceptivity(topicId, "advocacy", vals, storedInt2, profileId);
            return true;
        }
        // Appetite for one inline-slider direction (the arm): write
        // the appetite the vertical drag sets, through the same route
        // the placard/popup cross slider uses. Mirrors
        // sxOutlineDirAppetite's read order so the write lands where
        // the read looks: a stored per-flank intensity first, then
        // the advocacy placement for a dual-placement 2-pole topic,
        // then the record's own intensity for a line/monopole, and
        // finally the per-flank key for a classic flank that never
        // stored one. Returns false (no-op) when the flank is
        // unrated -- an appetite with no leaning to attach to would
        // be an orphan intensity. (The pointerup finish writes the
        // leaning first, so a pure vertical drag on an unrated
        // slider still lands its appetite on release.)
        function sxOutlineWriteAppetite(topicId, dir, app, profileId) {
            if (!topicId || !dir) return false;
            var rec = null;
            try { rec = sxDecodeTopicStance(topicId, profileId); } catch (err) { rec = null; }
            if (!rec) return false;
            if (!rec[dir + "Known"]) return false;
            // Give/receive topics: the arm is that direction's own
            // appetite (appetite@give / appetite@receive in the
            // receipt), stored giveIntensity / receiveIntensity --
            // never the shared advocacy placement intensity, which
            // would couple the two independent sides.
            var grShape = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
            if (grShape && grShape.keys && grShape.keys[0] === "give" && grShape.keys[1] === "receive" && (dir === "give" || dir === "receive")) {
                if (typeof sxStoreFlankRating !== "function") return false;
                sxStoreFlankRating(topicId, dir + "Intensity", Math.max(-100, Math.min(100, Math.round(Number(app) || 0))), !1, profileId);
                return true;
            }
            var isSingle = Boolean(rec.isMonopole) || ((typeof sxWidgetConfig === "function") && sxWidgetConfig(topicId) && sxWidgetConfig(topicId).single);
            app = Math.max(-100, Math.min(100, Math.round(Number(app) || 0)));
            if (rec[dir + "IntensityKnown"] && !isSingle) {
                if (typeof sxStoreFlankRating !== "function") return false;
                sxStoreFlankRating(topicId, dir + "Intensity", app, !1, profileId);
                return true;
            }
            if (typeof sxDualPlacements === "function" && sxDualPlacements(topicId)) {
                var shape = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
                if (shape && shape.keys && shape.keys.indexOf(dir) !== -1) {
                    var vals = {};
                    shape.keys.forEach(k => { vals[k] = Math.max(-100, Math.min(100, Number(rec[k]) || 0)); });
                    if (typeof sxPersistAdvocacyReceptivity === "function") {
                        sxPersistAdvocacyReceptivity(topicId, "advocacy", vals, app, profileId);
                        return true;
                    }
                    return false;
                }
            }
            if (dir === "line") {
                if (typeof sxStoreFlankRating !== "function") return false;
                sxStoreFlankRating(topicId, "intensity", app, !1, profileId);
                return true;
            }
            // A single (monopole) topic on the classic skin has no
            // appetite storage: its rating is one bare number, and
            // To() on a single topic overwrites the whole record
            // with the scalar -- writing "intensity" there would
            // destroy the rating. The appetite for a classic single
            // IS the leaning (derived), so there is nothing to store
            // and the arm does not open for it.
            if (isSingle) return false;
            if (typeof sxStoreFlankRating !== "function") return false;
            sxStoreFlankRating(topicId, dir + "Intensity", app, !1, profileId);
            return true;
        }
        // Whether the arm can write an appetite here (the gate the
        // drag uses before opening the arm): the flank must be rated,
        // and the appetite must have a home -- a stored per-flank
        // intensity, a dual placement, or the record's own intensity
        // on a line. A classic single has none (see above), so the
        // arm never opens for it. Re-checked live as the pointer
        // moves, so rating the pole mid-gesture still opens the arm.
        function sxOutlineArmWritable(topicId, dir, profileId) {
            var rec = null;
            try { rec = sxDecodeTopicStance(topicId, profileId); } catch (err) { rec = null; }
            if (!rec || !rec[dir + "Known"]) return false;
            var isSingle = Boolean(rec.isMonopole) || ((typeof sxWidgetConfig === "function") && sxWidgetConfig(topicId) && sxWidgetConfig(topicId).single);
            if (rec[dir + "IntensityKnown"] && !isSingle) return true;
            if (typeof sxDualPlacements === "function" && sxDualPlacements(topicId)) {
                var shape = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
                if (shape && shape.keys && shape.keys.indexOf(dir) !== -1) return true;
            }
            if (dir === "line") return true;
            if (isSingle) return false;
            return true;
        }
        Ro.addEventListener("input", e => {
            // Gap 2 (2026-11-30): the share checkbox fires "input" too.
            // Toggling it records the choice without touching the text.
            const sh = __sxClosestAction(e.target, "outlineNoteShared");
            if (sh && Go) {
                const row = getOutlineRow(sh), nid = row.dataset.outlineId;
                sxSetNoteShared(Go, nid, sh.checked), sxTouchProfile(Go);
                const cell = getOutlineCell(row, "note");
                return void (cell && (cell.dataset.noteShared = String(sh.checked)));
            }
            const t = __sxClosestAction(e.target, "outlineNoteInput");
            if (t && Go) {
                const e = getOutlineRow(t), n = e.dataset.outlineId, i = t.value.trim();
                tt[Go] || (tt[Go] = {});
                // Gap 2: the joined note takes the toggle's current
                // value (unchecked/private unless every string was
                // shared or the person explicitly checks the
                // whole-topic toggle). Clearing the text deletes the
                // notes and their sharing record.
                const sh2 = e.querySelector("[data-outline-note-shared]");
                if (i) {
                    tt[Go][n] = [ i ];
                    sxSetNoteShared(Go, n, sh2 ? sh2.checked : false);
                } else {
                    delete tt[Go][n];
                    sxSetNoteShared(Go, n, undefined);
                }
                sxTouchProfile(Go);
                const a = getOutlineCell(e, "note");
                return void (a && (a.dataset.hasNote = String(Boolean(i))));
            }
            const n = __sxClosestAction(e.target, "outlineDirection");
            if (!n || !Go) return;
            const i = getOutlineRow(n).dataset.outlineId;
            "milestoneStartRated" in n.dataset || (n.dataset.milestoneStartRated = String(sxOutlineRatedCounts(Go).rated));
            const place = n.dataset.placement;
            if (place === "advocacy" || place === "receptivity") sxCommitLinePlacement(i, place, Number(n.value), Go, !1);
            else sxOutlineWriteDir(i, n.dataset.outlineDirection, Number(n.value), Go) || sxStoreFlankRating(i, n.dataset.outlineDirection, Number(n.value), !1, Go);
            os.add(i), sxSyncOutlineRow(getOutlineRow(n)),
            sxRefreshHotListStatus();
        }), Ro.addEventListener("change", e => {
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (!t || !Go) return;
            const n = Number(t.dataset.milestoneStartRated);
            delete t.dataset.milestoneStartRated, os.add(getOutlineRow(t).dataset.outlineId), checkMilestoneTransition(Go, n);
        }), Ro.addEventListener("click", e => {
            const t = __sxClosestAction(e.target, "outlineNote");
            if (t && Go) {
                const e = getOutlineRow(t), n = e.querySelector(".outline-note-editor"), i = n.hidden;
                return n.hidden = !i, t.setAttribute("aria-expanded", String(i)), void (i && requestAnimationFrame(() => getOutlineCell(e, "note-input")?.focus({
                    preventScroll: !0
                })));
            }
            const n = __sxClosestAction(e.target, "outlineMarkFlag");
            if (!n || !Go) return;
            const previousRatedCount = sxOutlineRatedCounts(Go).rated, i = getOutlineRow(n), a = i.dataset.outlineId;
            if (n.dataset.outlineFlag) {
                const e = "fantasy" === n.dataset.outlineFlag ? Je : et;
                e[Go] || (e[Go] = {}), e[Go][a] ? delete e[Go][a] : e[Go][a] = !0;
            } else {
                const e = n.dataset.outlineMark, t = (Qe[Go] || {})[a] || "";
                Qe[Go][a] = t === e ? "" : e, Qe[Go][a] || delete Qe[Go][a];
            }
            sxTouchProfile(Go), os.add(a), sxSyncOutlineRow(i), sxRefreshHotListStatus(), sxRefreshSyncGlance(), checkMilestoneTransition(Go, previousRatedCount);
        }), Ro.addEventListener("keydown", e => {
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (!t || !Go) return;
            if (sxEnsureOutlineAudio(), "Delete" !== e.key && "Backspace" !== e.key) return;
            e.preventDefault();
            const n = getOutlineRow(t);
            const place = t.dataset.placement;
            if (place === "advocacy" || place === "receptivity") sxCommitLinePlacement(n.dataset.outlineId, place, NaN, Go, !0);
            else sxOutlineClearDir(n.dataset.outlineId, t.dataset.outlineDirection, Go) || sxClearTopicRating(n.dataset.outlineId, t.dataset.outlineDirection, !1, Go);
            sxIsOutlineRated(n.dataset.outlineId, Go) ? os.add(n.dataset.outlineId) : os.delete(n.dataset.outlineId),
            sxSyncOutlineRow(n), sxRefreshHotListStatus();
        }), Ro.addEventListener("pointerdown", e => {
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (!t || !Go) return;
            sxEnsureOutlineAudio(), sxEndOutlineDrag();
            const n = document.createElement("span");
            n.className = "outline-drag-thumb", n.setAttribute("aria-hidden", "true"), document.body.append(n);
            const row = getOutlineRow(t), topicId = row ? row.dataset.outlineId : null, dir = t.dataset.outlineDirection;
            var startApp = Number(t.value) || 0, startAppKnown = false;
            try { var rec0 = sxDecodeTopicStance(topicId, Go); startApp = sxOutlineDirAppetite(rec0, dir, Number(t.value)); startAppKnown = Boolean(rec0 && rec0[dir + "IntensityKnown"] && Number.isFinite(Number(rec0[dir + "Intensity"]))); } catch (err) { startApp = Number(t.value) || 0; }
            zo = {
                input: t,
                rect: t.getBoundingClientRect(),
                pointerId: e.pointerId,
                clear: !1,
                thumb: n,
                topicId: topicId,
                dir: dir,
                startY: e.clientY,
                startApp: startApp,
                appKnown: startAppKnown,
                app: startApp,
                armShown: !1,
                armInner: 160
            }, t.classList.add("is-dragging");
            try {
                t.setPointerCapture(e.pointerId);
            } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
            sxDragOutlineSlider(e);
        }), window.addEventListener("pointermove", sxDragOutlineSlider, !0), window.addEventListener("pointerup", sxOutlineFinishDrag, !0), Ro.addEventListener("lostpointercapture", e => {
            // Engine quirk guard (same as 03f3): if capture is lost
            // without an up, treat it as the release at wherever the
            // drag currently sits -- the pointerup path, not a
            // cancel, so the leaning and any arm appetite commit.
            if (!zo || zo.pointerId !== e.pointerId || e.target !== zo.input) return;
            sxOutlineFinishDrag(e);
        }, !0), window.addEventListener("pointercancel", e => {
            if (!zo || zo.pointerId !== e.pointerId) return;
            const t = zo;
            zo = null, sxEndOutlineDrag(t);
        }, !0);
        let Zs = 0, Qs = !1;
        function sxLoadProfileMap(e, t = {}) {
            // Viewport preservation (Jason, 2026-12-19, reversing
            // the 2026-10-30 tab-switch refit): the map backbone is
            // stationary, so profile open/close/change keeps the
            // current zoom and pan — no refit, no whiplash.
            if (!vt[e]) return;
            ft[e] && "group" === ft[e].kind ? (sxHoldExpansion(), sxExpandGroupMap()) : sxReleaseExpansion();
            sxCloseLoadMenu(), sxCloseAddMenu(), sxCloseSampleSubmenus(), sxDeactivateMatchStage(), wf && sxDismissClosePrompt(), It = e, Mt = e, Nt = null, sxRenderProfileTabs();

            // If the Hot List is open for another profile, re-open it
            // for the newly activated one: switching profile tabs
            // while the list is showing must show the new profile's
            // rows — including any On Deck pending predictions from
            // the same paste-back — not keep rendering the old
            // profile's rows. A plain sxRenderHotList would render
            // for the stale Go; sxOpenHotList re-asserts Go for the
            // new profile. No-op when the list is closed or already
            // on this profile.
            if (Do && Do.open && Go && Go !== e && vt[e]) { sxOpenHotList(e); }

            // Layer Vault (Step 1): If this profile was already rendered with
            // identical state, restore its DOM fragment instantly (< 5ms).
            if (sxVaultTryRestore(e)) {
                try { sxRefreshSyncGlance(); } catch (_) { window.SX.sxErrLog("03d-outline:403", _); }
                window.SX.sxLoad && window.SX.sxLoad(100);
                return;
            }

            const name = (wt && wt[e]) || e;
            window.SX.sxRouteChunkPaint = 40;
            if (typeof window.SX.sxLoadSessionStart === "function") {
                window.SX.sxLoadSessionStart({
                    label: "Loading " + name + "…"
                });
            }
            sxRequestMapPaint({ animate: !1, forceRepaint: !0 });
        }
        function sxToggleCompareProfile(e) {
            if (!vt[e]) return;
            const t = an;
            en.has(e) ? sxSel(e, "remove") : (!en.size && Mt && vt[Mt] && (sxSel(Mt), sxProfileColor(Mt)), sxSel(e), 
            sxProfileColor(e)), qd = [], Wd = null, sxRenderProfileTabs();
            if (t) {
                window.SX.sxRouteChunkPaint = 40;
                if (typeof window.SX.sxLoadSessionStart === "function") {
                    window.SX.sxLoadSessionStart({
                        label: "Comparing profiles…"
                    });
                }
                sxRequestMapPaint({ animate: !1, forceRepaint: !0 });
            }
        }
        Ho && Ho.addEventListener("click", () => {
            const e = Date.now();
            e - Zs < 300 || (Zs = e, Qs = !1, sxSetOutlineTimerPaused(!Zo));
        }), document.addEventListener("visibilitychange", () => {
            document.hidden ? Zo || (Qs = !0, ZoAuto = !0, sxSetOutlineTimerPaused(!0)) : Qs && (Qs = !1, ZoAuto = !1, sxSetOutlineTimerPaused(!1));
        }), Wo && Wo.addEventListener("click", function() {
            Do && Do.open && Go && (Qs = !1, Yo = 0, Vo = Date.now(), Qo = !0, Zo = !1, t.clear(Xo),
            Xo = t.setInterval(sxRefreshHotListStatus, 1e3), sxSyncTimerPauseButton(), sxRefreshHotListStatus());
        }), Uo && Uo.addEventListener("change", () => {
            const n = !Zo;
            sxSetOutlineTimerPaused(Uo.checked), Uo.checked && n && function() {
                try {
                    let n = e.byId("outlineTimerPauseNote");
                    n || (n = document.createElement("div"), n.id = "outlineTimerPauseNote", n.setAttribute("role", "status"), 
                    n.style.cssText = "position:fixed;z-index:9999;pointer-events:none;opacity:0;transition:opacity .3s ease;background:var(--panel,#222);color:var(--ink,#fff);border:1px solid var(--line-strong,#666);border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.45);max-width:92vw;overflow:hidden;text-overflow:ellipsis;", 
                    document.body.appendChild(n)), n.textContent = "Timer paused — showing rated topics";
                    const i = e.byId("outlineTimerToggle");
                    if (i) {
                        const e = i.getBoundingClientRect(), t = Math.max(8, Math.min(window.innerWidth - 8, e.left + e.width / 2));
                        n.style.left = t + "px", n.style.transform = "translateX(-50%)", n.style.top = Math.min(window.innerHeight - 60, e.bottom + 8) + "px";
                    }
                    xs && t.clear(xs), requestAnimationFrame(() => {
                        try {
                            n.style.opacity = "1";
                        } catch (e) { window.SX.sxErrLog("label-flash", e); }
                    }), xs = t.setTimeout(() => {
                        try {
                            n.style.opacity = "0";
                        } catch (e) { window.SX.sxErrLog("label-flash", e); }
                        xs = 0;
                    }, 3e3);
                } catch (e) { window.SX.sxErrLog("label-flash", e); }
            }(), Ro && Ro.querySelectorAll(".outline-branch").forEach(e => e._syncOutlineVisibility?.(Number(e.dataset.outlineVisible) || 3));
        }), e.byId("outlineQuickstartDismiss")?.addEventListener("click", () => {
            is = !0, e.byId("outlineQuickstartTip") && (e.byId("outlineQuickstartTip").hidden = !0);
        }), e.byId("doneOutlineButton") && e.byId("doneOutlineButton").addEventListener("click", function() {
            if (!Do || !Do.open || !Go) return;
            const e = Go, t = sxOutlineRatedCounts(e), n = sxOutlineTimerSeconds(), i = Qo;
            if (e === Et) return Vy = e => {
                i && sxRecordTimer(e, "outline", n, t.rated, t.total, {
                    timerRan: !0
                }), requestAnimationFrame(() => sxShowOutlinePayoff(e, t));
            }, sxChunkClose(() => {
                sxCloseHotList(!1), sxOpenProfileDetails(null), sm.textContent = `Create a profile to keep ${t.rated} rated topic${1 === t.rated ? "" : "s"}.`;
            });
            i && sxRecordTimer(e, "outline", n, t.rated, t.total, {
                timerRan: !0
            }), sxSendConsentedSurvey("save", e), sxChunkClose(() => {
                sxCloseHotList(!1), xg.textContent = `Submitted ${t.rated} of over 400 topics${i ? ` after ${sxClockText(n)} total` : ""}. Ratings${i ? " and accumulated time" : ""} saved with ${wt[e]}.`, 
                requestAnimationFrame(() => sxShowOutlinePayoff(e, t));
            });
        }), e.byId("startListRatingButton")?.addEventListener("click", () => {
            sxOpenHotList(sxActiveProfileId());
        });
