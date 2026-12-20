        let sxLastNodeTapTime = 0, sxLastNodeTapId = null, sxLastNodeTapX = 0, sxLastNodeTapY = 0, sxPendingNodeTapTimer = null, sxSingleTapTimeout = 0, sxLastDoubleTime = 0;
        function sxReleaseMapGesture(e) {
            sxNoteHoldRelease(e);
            eh.delete(e.pointerId), Cp = !1, qp = null, sxClearPlacardTimer(), Gp && sxStopViewportCamera();
            if (Pp && Pp.pointerId === e.pointerId) {
                const t = Pp;
                return Pp = null, void ("pointerup" === e.type && sxClearTopicRating(t.id, t.direction));
            }
            if (Sq && Sq.pointerId === e.pointerId) {
                // Empty-space tap = deselect (Build 2026-10-19_0543): the
                // pointerdown fallback armed Sq only when the press hit no
                // node, control, or label, so a release within 10px is a
                // tap on empty map - clear the spoke selection through
                // the shared clear path (clearSpokeSelection: Lt/Nt,
                // a search dim, relation emphasis, marking removal,
                // no re-render) and
                // tell the Layout Editor so its selects follow. A drag
                // (pan) or a second finger disarms Sq without deselecting.
                const t = Sq;
                if (Sq = null, "pointerup" === e.type && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 10 && clearSpokeSelection()) (() => {
                    try {
                        window.SX.SEXCAPADES_LAYOUT_UI && window.SX.SEXCAPADES_LAYOUT_UI.clearSelection && window.SX.SEXCAPADES_LAYOUT_UI.clearSelection();
                    } catch (err) {
                        window.SX.sxErrLog("layout-deselect", err);
                    }
                })();
            }
            if (Lp && Lp.pointerId === e.pointerId) {
                const t = Lp;
                return Lp = null, void ("pointerup" === e.type && sxFlipFilterOrExpand(t.id));
            }
            if (Tp && Tp.pointerId === e.pointerId) {
                const t = Tp;
                return Tp = null, void ("pointerup" === e.type && sxShowColorGlance(t.index, t.target));
            }
            if (Fp && Fp.pointerId === e.pointerId) {
                const curFp = Fp;
                Fp = null, sxClearCenterHold(), Dp = performance.now();
                if ("pointerup" === e.type && !curFp.longPressed) {
                    sxCenterAvatarClick(e.clientX, e.clientY, e.detail >= 2);
                }
                return;
            }
            if (yn && yn.pointerId === e.pointerId) return "pointerup" === e.type && sxPreviewCurveBend(yn, sxBendFromPointer(yn, e.clientX, e.clientY)),
            void sxClearCurvePreview(!0);
            if (eo && eo.pointerId === e.pointerId) {
                const n = eo;
                eo = null;
                to = !0;
                if (sxSingleTapTimeout) {
                    try { window.clearTimeout(sxSingleTapTimeout); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:66", _); }
                }
                sxSingleTapTimeout = SexcapadesRuntime.TimerManager.setTimeout(() => {
                    to = !1;
                }, 120);
                if (n.longPressed) return;
                // A phone ends a long-press with pointercancel just
                // before the 520ms timer. A finger that stayed put
                // still gets the hover tip.
                if ("pointercancel" === e.type) {
                    const held = n.startTime ? performance.now() - n.startTime : 0, moved = Math.hypot((e.clientX || n.startX) - n.startX, (e.clientY || n.startY) - n.startY);
                    if (held >= 400 && moved < 28) sxShowTopicTip(n.id, n.startX, n.startY, e.pointerType, n.tipEl);
                    return;
                }
                // Ctrl/Cmd-click (no Shift, no Alt) toggles this node's
                // branch in the Anneal checklist. It does not select,
                // focus, or open the sheet. `to` is already set above,
                // so the click that follows this pointerup is swallowed.
                if (sxMapAnnealChord(e)) {
                    if (sxPendingNodeTapTimer) {
                        try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:86", _); }
                        sxPendingNodeTapTimer = null;
                    }
                    sxLastNodeTapTime = 0;
                    sxLastNodeTapId = null;
                    sxToggleAnnealFromMap(n.id);
                    return;
                }

                // Select mode: a tap toggles the topic/branch in
                // Scribe's specific-topics set. No navigate, no
                // camera move, no double-tap sheet. Drags never
                // reach here (pan owns them), so pan/zoom survive.
                if (window.SX.sxMapSelectActive &&
                    window.SX.sxMapSelectActive()) {
                    if (sxPendingNodeTapTimer) {
                        try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:select", _); }
                        sxPendingNodeTapTimer = null;
                    }
                    sxLastNodeTapTime = 0;
                    sxLastNodeTapId = null;
                    window.SX.sxToggleScopeNode(n.id);
                    return;
                }

                const now = performance.now();
                const timeDiff = now - sxLastNodeTapTime;
                const dist = Math.hypot(e.clientX - sxLastNodeTapX, e.clientY - sxLastNodeTapY);
                let rawSid = String(n.id || "");
                if (rawSid.startsWith("cat-")) rawSid = rawSid.slice(4);
                if (rawSid.startsWith("subcategory-")) rawSid = rawSid.slice(12);
                const sid = rawSid;
                const rec = sxNodeRegistry[sid] || sxNodeById(sid);
                const cat = h.find(c => c.name === sid || c.id === sid || catId(c.name) === sid || sxName(c.name) === sxName(sid));
                const isCat = Boolean(cat) || isCatId(sid) || (rec && rec.kind === "Category") || (sid.startsWith("c") && sid.length <= 5);
                const isSub = isSubId(sid) || (rec && rec.kind === "Subcategory") || (sid.startsWith("s") && sid.length <= 5);
                const isKnownNode = isCat || isSub || Boolean(rec);
                const branch = cat ? cat.name : ((rec && rec.branch) || sxLookupNodeBranch(sid) || "");

                const isDouble = (e.detail >= 2) || (timeDiff < 520 && (dist < 60 || sxLastNodeTapId === sid));

                if ((isKnownNode || sid) && isDouble) {
                    // Double tap / click opens the sheet for ALL nodes (category, subcategory, kink/topic)
                    if (sxPendingNodeTapTimer) {
                        try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:114", _); }
                        sxPendingNodeTapTimer = null;
                    }
                    sxClearPlacardTimer();
                    sxLastNodeTapTime = 0;
                    sxLastNodeTapId = null;
                    sxLastDoubleTime = now;
                    window.SX.sxStopFocusZoom && window.SX.sxStopFocusZoom();

                    const targetNodeId = cat ? cat.id : sid;
                    if (typeof sxOpenMarkPlacard === "function") {
                        sxOpenMarkPlacard(targetNodeId, e.clientX, e.clientY);
                    }
                    return;
                }

                sxLastNodeTapTime = now;
                sxLastNodeTapId = sid;
                sxLastNodeTapX = e.clientX;
                sxLastNodeTapY = e.clientY;

                if (sxPendingNodeTapTimer) {
                    try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:136", _); }
                    sxPendingNodeTapTimer = null;
                }
                // Single tap navigates / selects and animates camera focus
                sxPendingNodeTapTimer = SexcapadesRuntime.TimerManager.setTimeout(() => {
                    sxPendingNodeTapTimer = null;
                    if (sxLastDoubleTime && performance.now() - sxLastDoubleTime < 520) return;
                    if ("pointerup" !== e.type) return;
                    if (isCat || isSub) {
                        // Branch-label tap, fast path (Build 2026-11-15_2225):
                        // a label tap on an already-expanded branch used to run
                        // the expand path, whose full re-render holds the camera
                        // zoom behind it (seconds on a loaded machine) although
                        // the branch is already open. When the label's own
                        // aria-expanded says the branch is open, select like
                        // the icon instead and zoom at once; only a collapsed
                        // branch still takes the expand path (which re-renders
                        // to reveal its children before the zoom). The
                        // aria-expanded="true" attribute selector matches only
                        // the real label: the overlay clone carries no
                        // aria-expanded (it is aria-hidden instead).
                        const sxLabelEl = document.querySelector(`.category-label[data-id="${CSS.escape(sid)}"][aria-expanded="true"], .subcategory-label[data-id="${CSS.escape(sid)}"][aria-expanded="true"]`);
                        n.spoke || sxLabelEl ? selectSpokeNode(n.id, !0) : sxImportPeerOrToggle(n.id);
                        window.SX.sxZoomFromNavigation = true;
                        if (typeof sxFrameNodeInCamera === "function") sxFrameNodeInCamera(sid, branch);
                        return;
                    }
                    selectSpokeNode(n.id, !0);
                    window.SX.sxZoomFromNavigation = true;
                    if (typeof sxFrameNodeInCamera === "function") sxFrameNodeInCamera(sid, branch);
                // Wait out the double-tap window before zooming, so the
                // second tap still lands on the topic it started on.
                }, 520);
                return;
            }
            if (Ip && Ip.pointerId === e.pointerId) {
                const t = Ip;
                if (Ip = null, "pointerup" === e.type && t.dragged) {
                    const profileId = sxActiveProfileId(), previousRatedCount = sxOutlineRatedCounts(profileId).rated, n = sxPreviewSpokeThumb(t.el, sxRatingAlongRail(t.el, e.clientX, e.clientY, !0));
                    Number.isNaN(n) ? (sxCommitRailValue(t.el, t.id, t.direction, n), Nt = null, sxRequestMapPaint()) : null === n ? (Nt = {
                        id: t.id,
                        direction: t.direction
                    }, sxRequestMapPaint()) : (sxCommitRailValue(t.el, t.id, t.direction, n), Nt = null, sxRequestMapPaint()), checkMilestoneTransition(profileId, previousRatedCount);
                } else "pointerup" === e.type && t.longPressed, Nt = {
                    id: t.id,
                    direction: t.direction
                }, sxRequestMapPaint(), "mouse" !== e.pointerType && function(e, t, n) {
                    requestAnimationFrame(() => {
                        const i = In.querySelector(`.direction-control[data-id="${CSS.escape(e)}"][data-direction="${CSS.escape(t)}"]`);
                        i && sxOpenRatingFlyout(i, !0, n);
                    });
                }(t.id, t.direction, sxPointerPoint(e));
                return;
            }
            if (Mp && Mp.pointerId === e.pointerId) {
                const t = Mp;
                // pointerup is the commit. lostpointercapture is the
                // fallback when capture ends without a pointerup (the
                // hit node was replaced mid-drag). pointerup runs first
                // and clears Mp, so the fallback does not write again.
                if (Mp = null, "pointerup" === e.type || "lostpointercapture" === e.type) {
                    const profileId = sxActiveProfileId(), previousRatedCount = sxOutlineRatedCounts(profileId).rated;
                    let n;
                    if ("lostpointercapture" === e.type && !e.clientX && !e.clientY && Number.isFinite(Number(t.value))) n = Number(t.value);
                    else n = sxPreviewSpokeThumb(t.el, sxRatingAlongRail(t.el, e.clientX, e.clientY));
                    Number.isNaN(n) ? sxCommitRailValue(t.el, t.id, t.direction, n) : null !== n && sxCommitRailValue(t.el, t.id, t.direction, n),
                    Nt = null, sxRequestMapPaint(), checkMilestoneTransition(profileId, previousRatedCount);
                } else Nt = null, sxRequestMapPaint();
            }
        }
        Cn.addEventListener("pointerover", e => {
            if ("mouse" !== e.pointerType) return;
            const t = sxFindDirectionControl(e.target);
            t && sxOpenRatingFlyout(t, !1, sxPointerPoint(e));
        }), Cn.addEventListener("pointermove", e => {
            Bh && Fs.visibleFor(Bh) && (sxFindDirectionControl(e.target) === Bh || "mouse" !== e.pointerType && (Ip || Mp)) && (jh = sxPointerPoint(e),
            sxMoveRatingFlyout());
        }), Cn.addEventListener("pointerout", e => {
            if ("mouse" !== e.pointerType) return;
            if (!sxFindDirectionControl(e.target)) return;
            const t = sxFindDirectionControl(e.relatedTarget);
            t ? sxOpenRatingFlyout(t, !1, sxPointerPoint(e)) : sxHideRatingFlyout();
        }), Cn.addEventListener("focusin", e => {
            const t = sxFindDirectionControl(e.target);
            t && sxOpenRatingFlyout(t);
        }), Cn.addEventListener("focusout", e => {
            if (!__sxClosestAction(e.target, "directionControl")) return;
            const t = sxFindDirectionControl(e.relatedTarget);
            t ? sxOpenRatingFlyout(t) : sxHideRatingFlyout();
        });
        // On-map n-pole widget interactivity (Build 2026-11-18): helpers for
        // the triad live intensity, radar drag math, live DOM patching, the
        // widget wheel, and the gesture-end placard sync. All rating writes
        // go through the rating setter (never a direct store write); during
        // a drag/wheel burst writes use the no-repaint flag and the widget
        // DOM is patched live; one full repaint + placard sync + milestone
        // check happen at gesture end.
        Cn.addEventListener("wheel", e => {
            e.preventDefault();
            if (mn.staticMap) return;
            if (Xp) { cancelAnimationFrame(Xp); Xp = 0; }
            Cn && Cn.classList.remove("is-camera-moving");
            const t = performance.now(), n = t - Nh, i = 1 === e.deltaMode ? 16 : 2 === e.deltaMode ? 320 : 1, a = e.deltaY * i, r = Math.sign(a), o = Math.abs(a);
            if (!r) return;
            const s = !Fh || n > 180;
            const sxMagnitudeGenuine = o > Math.max(14, 1.35 * Dh);
            if ((0 !== _h || Oh) && 0 !== Fh && r !== Fh && !sxMagnitudeGenuine) {
                if (sxWheelProb.dir !== r || t - sxWheelProb.t > 300) { sxWheelProb.dir = r; sxWheelProb.acc = 0; sxWheelProb.n = 0; }
                sxWheelProb.acc += o; sxWheelProb.n += 1; sxWheelProb.t = t;
                if (sxWheelProb.n < 3 && sxWheelProb.acc < 30) { return Nh = t, void (Dh = o); }
                sxWheelProb.dir = 0; sxWheelProb.acc = 0; sxWheelProb.n = 0;
                Fh = r; _h = 0; Rh = 0; Oh = !1;
            }
            s && (Fh = r, _h = 0, Rh = 0, Oh = !1);
            const l = r !== Fh && (n > 105 || o > Math.max(14, 1.35 * Dh));
            if (r !== Fh && !l) return Nh = t, void (Dh = o);
            if (l && (Fh = r, _h = 0, Rh = 0, Oh = !1), !s && r === Fh && o < .82 * Dh && n < 38 ? Rh++ : Rh = 0,
            Nh = t, Dh = o, Rh >= 4 && (Oh = !0), _h === r || Oh) return;
            const c = Eh(), d = Math.max(-48, Math.min(48, a)), u = $p * Math.exp(.0035 * -d);
            if (u < $p && $p <= 1e-9) return void (_h = r);
            const p = Math.max(1e-9, Math.min(c, u));
            if (Math.abs(p - $p) < 1e-5 * Math.min(1, $p * 1e3)) return void (_h = r);
            const h = sxPointerToMapPoint(e.clientX, e.clientY), g = $p;
            noteFitUserCamera(), $p = p, Ep = h.x - (h.x - Ep) * ($p / g), Ap = h.y - (h.y - Ap) * ($p / g), function() {
                if (sxCancelZoomFrame(), "gpu" !== Kp) return sxMarkCameraMoving(), void sxDebounceCameraStop();
                Gp || (fh = sxLiveCameraProfile()), Gp = !0, Cn.classList.add("is-camera-moving");
                const e = sxLiveCameraProfile();
                e && Cn.style.setProperty("--camera-steady-stroke", sxProfileColor(e));
                let t = sxCameraCssMatrix();
                sxIsCameraDeltaWild(t) && (sxFlushGpuCamera(), t = sxCameraCssMatrix()), Mn.style.transform = `matrix(${t.ratio},0,0,${t.ratio},${t.dx},${t.dy})`,
                sxDebounceCameraStop();
            }();
            sxZoomGateCheck();
        }, {
            passive: !1
        });
        // Readout chip (zoom gate): a click opens the full widget in
        // the popup, exactly like a Hot List row's widget button.
        const sxOpenChipPopup = chip => {
            const id = chip.getAttribute("data-id");
            if (id && "function" === typeof window.sxOpenHotListWidgetPopup) window.sxOpenHotListWidgetPopup(id, sxActiveProfileId());
        };
        // The chip paints inside its spoke group, under the map's
        // hit paths, so a real click usually lands on a hit path
        // rather than the chip itself: hit-test the click point
        // against the chips' screen rects as well as the target.
        const sxChipFromEvent = e => {
            const direct = e.target && e.target.closest ? e.target.closest(".map-readout-chip") : null;
            if (direct) return direct;
            if (!Cn || !e.target || !Cn.contains(e.target)) return null;
            const chips = Cn.querySelectorAll(".map-readout-chip");
            for (const chip of chips) {
                const r = chip.getBoundingClientRect();
                if (e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2) return chip;
            }
            return null;
        };
        document.addEventListener("click", e => {
            const chip = sxChipFromEvent(e);
            if (!chip) return;
            e.preventDefault(), e.stopPropagation(), sxOpenChipPopup(chip);
        }, !0);
        document.addEventListener("keydown", e => {
            if ("Enter" !== e.key && " " !== e.key) return;
            const chip = e.target && e.target.closest ? e.target.closest(".map-readout-chip") : null;
            if (!chip) return;
            e.preventDefault(), e.stopPropagation(), sxOpenChipPopup(chip);
        }, !0);
        // Tap zooms. A hold shows the same tip a mouse hover shows.
        // A second tap opens the About and note sheet. A finger that
        // drifts a little, or a long-press the browser ends itself,
        // still counts as the hold. A widget's first tap still sets
        // the rating; its second tap opens the sheet.
        let sxNoteHold = null, sxNoteTapTime = 0, sxNoteTapId = null, sxNoteTapX = 0, sxNoteTapY = 0;
        function sxNoteSlop(e) {
            return e && ("touch" === e.pointerType || "pen" === e.pointerType) ? 28 : 10;
        }
        function sxClearNoteHold() {
            sxNoteHold && sxNoteHold.timer && t.clear(sxNoteHold.timer), sxNoteHold = null;
        }
        function sxOpenTopicNote(id, x, y, focusNote) {
            if (!id || "function" != typeof sxOpenMarkPlacard) return;
            if (sxPendingNodeTapTimer) {
                try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:659", _); }
                sxPendingNodeTapTimer = null;
            }
            window.SX.sxStopFocusZoom && window.SX.sxStopFocusZoom();
            "function" == typeof sxHideMapTooltip && sxHideMapTooltip();
            sxOpenMarkPlacard(id, x, y, focusNote ? { focusNote: !0 } : void 0);
        }
        function sxShowTopicTip(id, x, y, pointerType, fromEl) {
            if (sxPendingNodeTapTimer) {
                try { window.clearTimeout(sxPendingNodeTapTimer); } catch (_) { window.SX.sxErrLog("06-1-map-widget-gesture:668", _); }
                sxPendingNodeTapTimer = null;
            }
            window.SX.sxStopFocusZoom && window.SX.sxStopFocusZoom();
            const touch = "touch" === pointerType || "pen" === pointerType;
            let el = fromEl && fromEl.closest && fromEl.closest("[data-ui-tooltip]");
            if (!el && id && In) {
                const group = In.querySelector(`.node-group[data-layout-key="${CSS.escape(id)}"]`);
                el = group && group.querySelector("[data-ui-tooltip]");
            }
            const point = { x: x, y: y, pointerType: pointerType || "touch" };
            if (el && "function" == typeof sxShowMapTooltip) return void sxShowMapTooltip(el, touch, point);
            const rec = id && (sxNodeRegistry[id] || ("function" == typeof sxNodeById ? sxNodeById(id) : null));
            const text = rec && "function" == typeof sxPlacardAboutText ? sxPlacardAboutText(rec) : "";
            window.SX.SX_TIP_SHOW && window.SX.SX_TIP_SHOW(el || In, rec && rec.label || "Topic", text, x, y, null, id);
        }
        function sxWidgetNoteOnDown(e, topicId) {
            if (!topicId) return !1;
            const now = performance.now(), dist = Math.hypot(e.clientX - sxNoteTapX, e.clientY - sxNoteTapY);
            if (e.detail >= 2 || sxNoteTapId === topicId && now - sxNoteTapTime < 520 && dist < 60) {
                sxClearNoteHold(), sxNoteTapTime = 0, sxNoteTapId = null, sxOpenTopicNote(topicId, e.clientX, e.clientY, !1);
                return !0;
            }
            sxClearNoteHold();
            const hold = {
                pointerId: e.pointerId,
                id: topicId,
                x: e.clientX,
                y: e.clientY,
                t: now,
                moved: !1,
                fired: !1,
                timer: 0
            };
            hold.el = e.target;
            return hold.timer = t.setTimeout(() => {
                sxNoteHold === hold && !hold.moved && (hold.fired = !0, sxShowTopicTip(hold.id, hold.x, hold.y, e.pointerType, hold.el));
            }, 520), sxNoteHold = hold, !1;
        }
        function sxNoteHoldMove(e) {
            const n = sxNoteHold;
            n && n.pointerId === e.pointerId && !n.fired && !n.moved && Math.hypot(e.clientX - n.x, e.clientY - n.y) >= sxNoteSlop(e) && (n.moved = !0, sxClearNoteHold());
        }
        function sxNoteHoldRelease(e) {
            const n = sxNoteHold;
            if (!n || n.pointerId !== e.pointerId) return;
            const i = n.fired, a = n.moved, r = performance.now() - n.t;
            if (sxClearNoteHold(), i) return;
            if ("pointercancel" === e.type && !a && r >= 400) return sxNoteTapTime = 0, sxNoteTapId = null, void sxShowTopicTip(n.id, n.x, n.y, e.pointerType, n.el);
            a || "pointerup" !== e.type || (sxNoteTapTime = performance.now(), sxNoteTapId = n.id, sxNoteTapX = e.clientX, sxNoteTapY = e.clientY);
        }
