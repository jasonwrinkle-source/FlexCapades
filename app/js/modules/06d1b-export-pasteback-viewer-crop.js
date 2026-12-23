        // Setter paste-back (rating driver, owner ruling 2026-12-09):
        // the AI's single reply is pasted here; its predicted-ratings
        // block is parsed and the dialog offers a Go to Hot List
        // button — confirming happens on deck, not in the dialog.
        // Only live during a talk about the map (zero-profile
        // context); a personal Setter has no map-talk topics to
        // validate against, so the field is hidden there.
        (() => {
            var paste = e.byId("setterResponsePaste");
            if (!paste || paste.__sxRatingPasteWired) return;
            paste.__sxRatingPasteWired = true;
            // Talk-pack cold path (2026-12-22 surface packs): the
            // paste handler and the zero-profile check both live in
            // the lazy talk pack. A paste landing before it arrives
            // loads it and applies once, with the field's current
            // value, when it lands — intents during that one load
            // coalesce, because the handler auto-applies and a
            // per-keystroke re-invoke would double-apply. Once the
            // pack is in, input applies immediately, as before.
            var talkLoad = null;
            var wantApply = false;
            var applyPaste = () => {
                var SX = window.SX || {};
                if (typeof SX.sxHandleRatingPaste !== "function") return false;
                var container = e.byId("setterRatingSuggestions");
                var statusEl = e.byId("setterRatingStatus");
                if (typeof SX.sxZeroProfileActive !== "function" || !SX.sxZeroProfileActive()) {
                    if (container) { container.replaceChildren(); container.hidden = true; }
                    if (statusEl) statusEl.textContent = "";
                    return true;
                }
                var ctx = SX.sxMapTalkContext;
                SX.sxHandleRatingPaste(paste.value, ctx ? ctx.topicIds : [], container, statusEl);
                // A successful parse renders the Go to Hot List button
                // inside the (collapsed) paste-back triangle — open it
                // so the button is seen.
                var pasteDetails = e.byId("setterResponsePasteDetails");
                if (pasteDetails && container && container.children.length) pasteDetails.open = true;
                return true;
            };
            var loadTalkThenApply = () => {
                var SX = window.SX || {};
                if (typeof SX.sxLoadTalk !== "function" || talkLoad) return;
                var load;
                try { load = SX.sxLoadTalk(); } catch (err) { load = Promise.reject(err); }
                talkLoad = load.then(() => {
                    talkLoad = null;
                    if (wantApply) {
                        wantApply = false;
                        applyPaste();
                    }
                }, (err) => {
                    talkLoad = null;
                    wantApply = false;
                    if (typeof SX.sxErrLog === "function") SX.sxErrLog("setter-paste-talk-load", err);
                    var statusEl = e.byId("setterRatingStatus");
                    if (statusEl) statusEl.textContent = "Couldn't load paste-back — your text is kept here; try again in a moment.";
                });
            };
            var pasteIntent = (apply) => {
                var SX = window.SX || {};
                if (typeof SX.sxHandleRatingPaste === "function") return;
                if (apply) wantApply = true;
                loadTalkThenApply();
            };
            paste.addEventListener("input", () => {
                if (!applyPaste()) pasteIntent(true);
            });
            // Paste fires before the value lands; start the load
            // then, the coalesced apply reads the value at resolve.
            paste.addEventListener("paste", () => { pasteIntent(true); });
            // Focus preloads; a field already holding text catches
            // up on load, an empty field applies nothing.
            paste.addEventListener("focus", () => { pasteIntent(!!paste.value); });
        })(),
        ey.addEventListener("click", e => {
            e.target === ey && sxCloseModalDialog(ey);
        }), ey.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseModalDialog(ey);
        }), e.byId("copyOpenerMessage") && e.byId("copyOpenerMessage").addEventListener("click", async () => {
            const t = e.byId("openerMessage");
            await sxCopyText(t.value, e.byId("openerCopyStatus"), "Message copied", "Copy failed", null, {
                ta: t,
                throughOnEmpty: !0
            });
        }), e.byId("nextOpenerMessage") && e.byId("nextOpenerMessage").addEventListener("click", sxFillOpenerMessage), (function () {
            // Responsa group leak fix (YoBiche 2026-12-20 verdicts
            // section 3): a multi-profile Setter prompt is a group
            // surface, so the brief entry carries group:true and the
            // core withholds Confidant/Companion briefs there. Solo
            // Setter (cast <= 1) keeps its private brief. The mode
            // chip is rendered with the same group state, so the
            // private modes are disabled in a group Setter.
            function responsaSetterChipCastIds() {
                var dlg = e.byId("negotiationDialog");
                return String((dlg && dlg.dataset.participants) || "")
                    .split(",").filter(function (id) { return id && vt[id]; });
            }
            function renderResponsaSetterChip(castIds) {
                var chip = document.querySelector('[data-responsa-mode-chip="setter"]');
                if (chip && window.SX &&
                    typeof window.SX.SX_RESPONSA_RENDER_MODE_CHIP === "function")
                    window.SX.SX_RESPONSA_RENDER_MODE_CHIP(chip, "setter",
                        { group: castIds.length >= 2 });
            }
            window.__sxResponsaRefreshSetterChip = function () {
                try {
                    renderResponsaSetterChip(responsaSetterChipCastIds());
                } catch (_) {
                    // Participants not readable yet: fail closed,
                    // private modes disabled until solo is known.
                    renderResponsaSetterChip([null, null]);
                }
            };
            window.__sxResponsaSetterPrompt = function (text) {
                if (!text || !window.SX) return text;
                var castIds = setterParticipantIds().filter(function (id) { return vt[id]; });
                renderResponsaSetterChip(castIds);
                if (typeof window.SX.SX_RESPONSA_APPEND_BRIEF === "function")
                    text = window.SX.SX_RESPONSA_APPEND_BRIEF(text, "setter",
                        { group: castIds.length >= 2 });
                if (castIds.length >= 2 &&
                    typeof window.SX.SX_RESPONSA_APPEND_ROSTER_BRIEF === "function") {
                    text = window.SX.SX_RESPONSA_APPEND_ROSTER_BRIEF(text,
                        castIds.map(function (id) {
                            return { name: wt[id] || id, ratings: vt[id] };
                        }), "setter", { veilCheck: function (idx, topicId) {
                            var pid = castIds[idx];
                            return !(typeof sxIsVeilEnabled === "function" &&
                                sxIsVeilEnabled(pid)) ||
                                (typeof sxTopicPassesVeil === "function" &&
                                    sxTopicPassesVeil(topicId, pid));
                        } });
                }
                return text;
            };
            window.__sxResponsaRefreshSetterChip();
        })(), e.byId("copyNegotiation") && e.byId("copyNegotiation").addEventListener("click", async () => {
            await window.SX.sxLoadScribe().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d1-export-dialog.js:629", e); });
            setterParticipantIds(), await sxCopyText(window.__sxResponsaSetterPrompt ? window.__sxResponsaSetterPrompt(playGuidePromptText()) : playGuidePromptText(), e.byId("negotiationCopyStatus"), sxSetterIsModeration() ? "AI story-guide prompt copied" : "AI story-guide prompt copied", "Copy failed", e.byId("negotiationDialog"));
        }), e.byId("copyNegotiationGuide") && e.byId("copyNegotiationGuide").addEventListener("click", async () => {
            await window.SX.sxLoadScribe().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d1-export-dialog.js:632", e); });
            const t = e.byId("negotiationPanel");
            setterParticipantIds(), await sxCopyText(t.dataset.negotiationGuide || "", e.byId("negotiationGuideStatus"), sxSetterIsModeration() ? "Discussion agreement copied" : "Negotiation guide copied", "Copy failed", e.byId("negotiationDialog"));
        }), e.byId("downloadNegotiationGuide") && e.byId("downloadNegotiationGuide").addEventListener("click", async () => {
            await window.SX.sxLoadScribe().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d1-export-dialog.js:636", e); });
            const ids = setterParticipantIds();
            const t = e.byId("negotiationPanel"), text = t?.dataset.negotiationGuide || "", status = e.byId("negotiationGuideStatus");
            if (!text) return void (status && (status.textContent = "Select two profiles first."));
            const names = sxFilenameSlug(ids.map(id => wt[id] || id).join("-"), "profiles"), blob = new Blob([ text + "\n" ], {
                type: "text/plain;charset=utf-8"
            }), url = URL.createObjectURL(blob), a = document.createElement("a");
            a.href = url, a.download = `${sxSkinDownloadPrefix()}-${names}-${sxSetterIsModeration() ? "discussion-agreement" : "negotiation-guide"}.txt`, a.hidden = !0, document.body.appendChild(a), a.click(), a.remove(), SexcapadesRuntime.TimerManager.setTimeout(() => URL.revokeObjectURL(url), 0), status && (status.textContent = sxSetterIsModeration() ? "Discussion agreement downloaded." : "Negotiation guide downloaded.");
        }), e.byId("downloadPlayGuide") && e.byId("downloadPlayGuide").addEventListener("click", async () => {
            await window.SX.sxLoadScribe().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d1-export-dialog.js:645", e); });
            const ids = setterParticipantIds();
            const t = e.byId("negotiationPanel"), text = window.__sxResponsaSetterPrompt ? window.__sxResponsaSetterPrompt(playGuidePromptText()) : playGuidePromptText(), status = e.byId("negotiationCopyStatus");
            if (!text) return void (status && (status.textContent = "Select two profiles first."));
            const names = sxFilenameSlug(ids.map(id => wt[id] || id).join("-"), "profiles"), blob = new Blob([ text + "\n" ], {
                type: "text/plain;charset=utf-8"
            }), url = URL.createObjectURL(blob), a = document.createElement("a");
            a.href = url, a.download = `${sxSkinDownloadPrefix()}-${names}-${sxSetterIsModeration() ? "story-guide-prompt" : "story-guide-prompt"}.txt`, a.hidden = !0, document.body.appendChild(a), a.click(), a.remove(), SexcapadesRuntime.TimerManager.setTimeout(() => URL.revokeObjectURL(url), 0), status && (status.textContent = sxSetterIsModeration() ? "Scene guide prompt downloaded." : "Scene guide prompt downloaded.");
        }), (() => {
            // Operation stance set (Jason, 2026-12-20, pared):
            // ONE set surfaced, following the chosen operation.
            // Copy stance set, Copy prose prompt and Download
            // sit in its header, present open or closed, normal
            // flow — the same convention as the Agreements and
            // session plan headers. The text is the stored
            // canonical stance set (or set + prose addendum) for
            // the chosen operation; setterParticipantIds()
            // refreshes it first so a copy never carries a stale
            // cast or a stale operation.
            const refresh = async (tag) => {
                await window.SX.sxLoadScribe().catch((err) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d1-export-dialog.js:" + tag, err); });
                return setterParticipantIds();
            };
            const copyBtn = e.byId("copyOpSet"), dlBtn = e.byId("downloadOpSet");
            copyBtn && copyBtn.addEventListener("click", async () => {
                await refresh("op-set-copy");
                const t = e.byId("negotiationPanel");
                const title = t?.dataset.operationStanceSetTitle || "Operation";
                await sxCopyText(t?.dataset.operationStanceSet || "", e.byId("opSetStatus"), title + " stance set copied", "Copy failed", e.byId("negotiationDialog"));
            });
            const proseBtn = e.byId("copyOpSetProse");
            proseBtn && proseBtn.addEventListener("click", async () => {
                await refresh("op-set-prose-copy");
                const t = e.byId("negotiationPanel");
                const title = t?.dataset.operationStanceSetTitle || "Operation";
                await sxCopyText(t?.dataset.operationStanceSetProse || "", e.byId("opSetStatus"), title + " prose prompt copied", "Copy failed", e.byId("negotiationDialog"));
            });
            dlBtn && dlBtn.addEventListener("click", async () => {
                const ids = await refresh("op-set-download");
                const t = e.byId("negotiationPanel"), text = t?.dataset.operationStanceSet || "", status = e.byId("opSetStatus");
                if (!text) return void (status && (status.textContent = "Select two profiles and an operation first."));
                const title = t?.dataset.operationStanceSetTitle || "Operation";
                const slug = t?.dataset.operationStanceSetSlug || "operation-stance-set";
                const names = sxFilenameSlug(ids.map(id => wt[id] || id).join("-"), "profiles"), blob = new Blob([ text + "\n" ], {
                    type: "text/plain;charset=utf-8"
                }), url = URL.createObjectURL(blob), a = document.createElement("a");
                a.href = url, a.download = `${sxSkinDownloadPrefix()}-${names}-${slug}.txt`, a.hidden = !0, document.body.appendChild(a), a.click(), a.remove(), SexcapadesRuntime.TimerManager.setTimeout(() => URL.revokeObjectURL(url), 0), status && (status.textContent = title + " stance set downloaded.");
            });
        })(), exportPhotoGrid.addEventListener("click", e => {
            const t = __sxClosestAction(e.target, "exportPhoto");
            if (!t || t.disabled) return;
            const n = Number(t.dataset.exportPhoto);
            exportPhotoSelection.has(n) ? exportPhotoSelection.delete(n) : exportPhotoSelection.add(n), renderExportPhotoPicker();
        }), e.byId("selectAllExportPhotos").onclick = () => {
            sxClonePhotoRecords(dt[kf] || []).forEach((e, t) => exportPhotoSelection.add(t)), renderExportPhotoPicker();
        }, e.byId("clearExportPhotos").onclick = () => {
            exportPhotoSelection.clear(), exportPhotoSelection.add(0), renderExportPhotoPicker();
        }, Tm.addEventListener("click", e => {
            const t = __sxClosestAction(e.target, "lowresPhoto");
            if (!t) return;
            const n = Number(t.dataset.lowresPhoto);
            Pf.has(n) ? Pf.delete(n) : Pf.add(n), sxRefreshLowResPicker();
        }), e.byId("selectAllLowResPhotos").onclick = () => {
            Tm.querySelectorAll("[data-lowres-photo]").forEach(e => Pf.add(Number(e.dataset.lowresPhoto))),
            sxRefreshLowResPicker();
        }, e.byId("clearLowResPhotos").onclick = () => {
            Pf.clear(), sxRefreshLowResPicker();
        }, e.byId("createLowResExport").onclick = () => {
            const e = Ef, t = new Set(Af), n = Cf, i = Mf, a = [ ...Pf ].sort((e, t) => e - t), r = Lf || "png-lowres", o = If;
            sxCloseLowResPicker(), e && vt[e] && ("pdf" === r ? sxExportVisibleMapPdf(e, {
                photoIndices: a,
                includeProfileInfo: n,
                blind: i,
                background: o,
                allowedIds: t
            }) : sxExportVisibleMapPng(e, {
                lowRes: "png" !== r,
                photoIndices: a,
                includeProfileInfo: n,
                blind: i,
                background: o,
                allowedIds: t
            }));
        }, e.byId("closeLowResPhoto").onclick = sxCloseLowResPicker, Pm.addEventListener("click", e => {
            e.target === Pm && sxCloseLowResPicker();
        }), Pm.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseLowResPicker();
        }), e.byId("closeFileDialog").onclick = sxCloseExportDialog, Gm.addEventListener("click", () => {
            sxPaintExportProgress(vf, 100, "Starting download", "Handing the finished file to your browser…", !0),
            mf ? hf && sxClickDownloadLink(hf, gf) : sxClickDownloadLink(uf, Gm.dataset.filename), yf && sxClearProfileDirty(yf);
        }), Km.addEventListener("click", () => {
            window.open("https://ninjatransfers.com", "_blank", "noopener,noreferrer"), sxClickDownloadLink(uf, Gm.dataset.filename),
            yf && sxClearProfileDirty(yf);
        }), Rm.addEventListener("click", () => {
            sxClickDownloadLink(pf, Rm.dataset.filename), yf && sxClearProfileDirty(yf);
        }), Qm && (Qm.onclick = () => sxSetPreparedZoom(1.25 * Ff)), Jm && (Jm.onclick = () => sxSetPreparedZoom(Ff / 1.25)), ef && (ef.onclick = () => sxSetPreparedZoom(1)),
        Ym.addEventListener("wheel", e => {
            Nf && (e.preventDefault(), sxSetPreparedZoom(e.deltaY < 0 ? 1.2 * Ff : Ff / 1.2));
        }, {
            passive: !1
        }), Ym.addEventListener("pointerdown", e => {
            if (Nf && ("mouse" !== e.pointerType && "pen" !== e.pointerType || 0 === e.button)) {
                Df.set(e.pointerId, {
                    x: e.clientX,
                    y: e.clientY
                });
                try {
                    Ym.setPointerCapture(e.pointerId);
                } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
                if (2 === Df.size) {
                    const e = [ ...Df.values() ];
                    _f = {
                        distance: Math.hypot(e[1].x - e[0].x, e[1].y - e[0].y),
                        zoom: Ff
                    };
                }
            }
        }), Ym.addEventListener("pointermove", e => {
            const t = Df.get(e.pointerId);
            if (!t) return;
            const n = {
                x: e.clientX,
                y: e.clientY
            };
            if (Df.set(e.pointerId, n), Df.size >= 2) {
                const t = [ ...Df.values() ].slice(0, 2), n = Math.hypot(t[1].x - t[0].x, t[1].y - t[0].y);
                return _f || (_f = {
                    distance: n,
                    zoom: Ff
                }), _f.distance > 0 && sxSetPreparedZoom(_f.zoom * n / _f.distance, !1), void e.preventDefault();
            }
            Ff > 1 && (Ym.scrollLeft -= n.x - t.x, Ym.scrollTop -= n.y - t.y, Ym.classList.add("is-dragging"),
            e.preventDefault());
        });
        const iy = e => {
            Df.delete(e.pointerId), Ym.classList.remove("is-dragging"), Df.size < 2 && (_f = null);
        };
        Ym.addEventListener("pointerup", iy), Ym.addEventListener("pointercancel", iy),
        window.addEventListener("resize", () => {
            sxClipCameraOverlays(), Nf && Om.open && sxLayoutPreparedZoom(!1), um.open && sxLayoutViewerZoom(!1), gy && gy.open && sxLayoutCropPreview();
        }), Om.addEventListener("click", e => {
            e.target === Om && sxCloseExportDialog();
        }), Om.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseExportDialog();
        });
        let ay = [], ry = 0, oy = 1, sy = null;
        const ly = new Map;
        function sxLayoutViewerZoom(t = !0) {
            if (!pm.naturalWidth || !hm.clientWidth || !hm.clientHeight) return;
            const n = hm.clientWidth, i = hm.clientHeight, a = Math.max(1, gm.scrollWidth), r = Math.max(1, gm.scrollHeight), o = (hm.scrollLeft + n / 2) / a, s = (hm.scrollTop + i / 2) / r, l = Math.min(n / pm.naturalWidth, i / pm.naturalHeight), c = Math.max(1, Math.round(pm.naturalWidth * l * oy)), d = Math.max(1, Math.round(pm.naturalHeight * l * oy)), u = Math.max(n, c), p = Math.max(i, d);
            gm.style.width = `${u}px`, gm.style.height = `${p}px`, pm.style.width = `${c}px`,
            pm.style.height = `${d}px`, hm.classList.toggle("is-zoomed", oy > 1.001), fm.value = `${Math.round(100 * oy)}%`,
            e.byId("profilePhotoZoomOut").disabled = oy <= 1, e.byId("profilePhotoZoomIn").disabled = oy >= 6,
            e.byId("profilePhotoZoomFit").disabled = oy <= 1, t && requestAnimationFrame(() => {
                hm.scrollLeft = Math.max(0, o * gm.scrollWidth - n / 2), hm.scrollTop = Math.max(0, s * gm.scrollHeight - i / 2);
            });
        }
        function sxSetViewerZoom(e, t = !0) {
            oy = Math.max(1, Math.min(6, e)), sxLayoutViewerZoom(t);
        }
        function sxShowViewerPhoto(t) {
            ay.length && (ry = (t + ay.length) % ay.length, oy = 1, sy = null, ly.clear(), hm.classList.remove("is-zoomed", "is-dragging"),
            gm.removeAttribute("style"), pm.removeAttribute("style"), mm.value = `${ry + 1} of ${ay.length}`,
            pm.alt = `Attached profile photo ${ry + 1} of ${ay.length}`, pm.onload = () => requestAnimationFrame(() => sxLayoutViewerZoom(!1)),
            pm.src = ay[ry].data, e.byId("profilePhotoPrevious").disabled = ay.length < 2, e.byId("profilePhotoNext").disabled = ay.length < 2);
        }
        function sxClosePhotoViewer() {
            sxCloseModalDialog(um), ly.clear(), sy = null, pm.onload = null, pm.removeAttribute("src"), ay = [];
        }
        e.byId("closeProfilePhoto").onclick = sxClosePhotoViewer, um.addEventListener("click", e => {
            e.target === um && sxClosePhotoViewer();
        }), um.addEventListener("cancel", e => {
            e.preventDefault(), sxClosePhotoViewer();
        }), e.byId("profilePhotoPrevious").onclick = () => sxShowViewerPhoto(ry - 1), e.byId("profilePhotoNext").onclick = () => sxShowViewerPhoto(ry + 1),
        e.byId("profilePhotoZoomIn").onclick = () => sxSetViewerZoom(1.25 * oy), e.byId("profilePhotoZoomOut").onclick = () => sxSetViewerZoom(oy / 1.25),
        e.byId("profilePhotoZoomFit").onclick = () => sxSetViewerZoom(1), hm.addEventListener("wheel", e => {
            e.preventDefault(), sxSetViewerZoom(e.deltaY < 0 ? 1.2 * oy : oy / 1.2);
        }, {
            passive: !1
        }), hm.addEventListener("pointerdown", e => {
            if ("mouse" !== e.pointerType && "pen" !== e.pointerType || 0 === e.button) {
                ly.set(e.pointerId, {
                    x: e.clientX,
                    y: e.clientY
                });
                try {
                    hm.setPointerCapture(e.pointerId);
                } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
                if (2 === ly.size) {
                    const e = [ ...ly.values() ];
                    sy = {
                        distance: Math.hypot(e[1].x - e[0].x, e[1].y - e[0].y),
                        zoom: oy
                    };
                }
            }
        }), hm.addEventListener("pointermove", e => {
            const t = ly.get(e.pointerId);
            if (!t) return;
            const n = {
                x: e.clientX,
                y: e.clientY
            };
            if (ly.set(e.pointerId, n), ly.size >= 2) {
                const t = [ ...ly.values() ].slice(0, 2), n = Math.hypot(t[1].x - t[0].x, t[1].y - t[0].y);
                return sy || (sy = {
                    distance: n,
                    zoom: oy
                }), sy.distance > 0 && sxSetViewerZoom(sy.zoom * n / sy.distance, !1), void e.preventDefault();
            }
            oy > 1 && (hm.scrollLeft -= n.x - t.x, hm.scrollTop -= n.y - t.y, hm.classList.add("is-dragging"),
            e.preventDefault());
        });
        const hy = e => {
            ly.delete(e.pointerId), hm.classList.remove("is-dragging"), ly.size < 2 && (sy = null);
        };
        hm.addEventListener("pointerup", hy), hm.addEventListener("pointercancel", hy);
        const gy = e.byId("profileCropDialog"), my = e.byId("profileCropPreview"), fy = e.byId("profileCropImage"), yy = e.byId("profileCropZoom"), by = e.byId("profileCropZoomValue"), vy = e.byId("profileCropRotateRing"), wy = e.byId("profileCropRotateThumb"), ky = e.byId("profileCropRotateValue");
        let xy = null, Sy = null, $y = null, Ey = null, Ay = 0, Cy = 0, My = 0;
        function sxLayoutCropPreview() {
            if (!Sy || !my.clientWidth) return;
            const e = my.clientWidth, t = my.clientHeight, n = Math.max(e / Sy.width, t / Sy.height) * Sy.cropZoom, i = Sy.width * n, a = Sy.height * n, r = i > e ? e / (2 * i) : .5, o = i > e ? 1 - r : .5, s = a > t ? t / (2 * a) : .5, l = a > t ? 1 - s : .5;
            Sy.cropX = Math.max(r, Math.min(o, Sy.cropX)), Sy.cropY = Math.max(s, Math.min(l, Sy.cropY)),
            Sy.cropRotation = Math.max(-180, Math.min(180, Number(Sy.cropRotation) || 0)), fy.style.width = `${i}px`,
            fy.style.height = `${a}px`, fy.style.left = e / 2 - Sy.cropX * i + "px", fy.style.top = t / 2 - Sy.cropY * a + "px",
            fy.style.transformOrigin = `${(100 * Sy.cropX).toFixed(3)}% ${(100 * Sy.cropY).toFixed(3)}%`,
            fy.style.transform = `rotate(${Sy.cropRotation.toFixed(2)}deg) translateZ(0)`, yy.value = String(Sy.cropZoom),
            by.value = `${Math.round(100 * Sy.cropZoom)}%`;
            const c = Sy.cropRotation * Math.PI / 180, d = 50 + 47 * Math.sin(c), u = 50 - 47 * Math.cos(c), p = Math.round(Sy.cropRotation);
            wy.setAttribute("cx", d.toFixed(2)), wy.setAttribute("cy", u.toFixed(2)), ky.value = `${p}°`,
            vy.setAttribute("aria-valuenow", String(p)), vy.setAttribute("aria-valuetext", `${p} degrees`);
        }
        function sxCommitPhotoCrop() {
            if (null === xy || !Sy) return;
            const e = Object.assign({}, Sy, {
                cropReady: !0,
                manualCrop: !0 === Sy.manualCrop
            });
            Wy[xy] = e;
        }
        function sxMarkManualCrop() {
            Sy && (Cy++, Sy.cropReady = !0, Sy.manualCrop = !0);
        }
        function sxOpenPhotoCropper(e) {
            const t = Wy[e];
            if (!t) return;
            My++, Cy = 0, xy = e, Sy = Object.assign({}, t);
            const n = _g.querySelector(".dialog-body");
            Ay = n ? n.scrollTop : 0, _g.open && sxCloseModalDialog(_g), fy.onload = async () => {
                await async function(e = !1) {
                    if (!Sy || !fy.naturalWidth) return !1;
                    if (!0 === Sy.manualCrop) return !1;
                    if (!e && Sy.cropReady) return !1;
                    if (!e && (Math.abs(Sy.cropX - .5) > .001 || Math.abs(Sy.cropY - .5) > .001 || Math.abs(Sy.cropZoom - 1) > .001)) return !1;
                    const t = Sy, n = Cy, i = ++My, a = await sxDetectFaceCrop(fy, t.width, t.height);
                    return Sy === t && i === My && n === Cy && (a ? Object.assign(Sy, a, {
                        cropReady: !0,
                        manualCrop: !1
                    }) : Object.assign(Sy, {
                        cropX: .5,
                        cropY: .5,
                        cropZoom: 1,
                        cropReady: !0,
                        manualCrop: !1
                    }), sxLayoutCropPreview(), Boolean(a));
                }(), requestAnimationFrame(sxLayoutCropPreview);
            }, fy.src = t.data, sxOpenModalDialog(gy), requestAnimationFrame(sxLayoutCropPreview);
        }
        function sxClosePhotoCropper() {
            My++, sxCommitPhotoCrop(), sxCloseModalDialog(gy), $y = null, Ey = null, vy.classList.remove("is-dragging"), xy = null,
            Sy = null, fy.onload = null, fy.removeAttribute("src"), sxOpenModalDialog(_g), sxRenderPhotoThumbs(), Hy && sxRequestMapPaint({
                animate: !1
            }), requestAnimationFrame(() => {
                const e = _g.querySelector(".dialog-body");
                e && (e.scrollTop = Ay);
            });
        }
        function sxSetCropRotation(e, t = !0) {
            Sy && (sxMarkManualCrop(), Sy.cropRotation = Math.max(-180, Math.min(180, Number(e) || 0)), sxLayoutCropPreview(),
            t && sxCommitPhotoCrop());
        }
        function sxReadCropDialAngle(e) {
            const t = vy.getBoundingClientRect(), n = e.clientX - (t.left + t.width / 2), i = e.clientY - (t.top + t.height / 2);
            return 180 * Math.atan2(n, -i) / Math.PI;
        }
        e.byId("closeProfileCrop").onclick = sxClosePhotoCropper, gy.addEventListener("click", e => {
            e.target === gy && sxClosePhotoCropper();
        }), gy.addEventListener("cancel", e => {
            e.preventDefault(), sxClosePhotoCropper();
        }), yy.addEventListener("input", () => {
            Sy && (sxMarkManualCrop(), Sy.cropZoom = Number(yy.value), sxLayoutCropPreview(), sxCommitPhotoCrop());
        }), vy.addEventListener("pointerdown", e => {
            if (Sy && ("mouse" !== e.pointerType && "pen" !== e.pointerType || 0 === e.button)) {
                Ey = e.pointerId, vy.classList.add("is-dragging");
                try {
                    vy.setPointerCapture(e.pointerId);
                } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
                sxSetCropRotation(sxReadCropDialAngle(e), !1), e.preventDefault(), e.stopPropagation();
            }
        }), vy.addEventListener("pointermove", e => {
            Ey === e.pointerId && (sxSetCropRotation(sxReadCropDialAngle(e), !1), e.preventDefault());
        });
        const Dy = e => {
            Ey === e.pointerId && (Ey = null, vy.classList.remove("is-dragging"), sxCommitPhotoCrop());
        };
        vy.addEventListener("pointerup", Dy), vy.addEventListener("pointercancel", Dy),
        vy.addEventListener("keydown", e => {
            if (!Sy || ![ "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home" ].includes(e.key)) return;
            e.preventDefault();
            const t = e.shiftKey ? 10 : 1, n = Number(Sy.cropRotation) || 0;
            sxSetCropRotation("Home" === e.key ? 0 : n + ("ArrowLeft" === e.key || "ArrowDown" === e.key ? -t : t));
        }), e.byId("resetProfileCrop").onclick = () => {
            Sy && (sxMarkManualCrop(), Object.assign(Sy, {
                cropX: .5,
                cropY: .5,
                cropZoom: 1,
                cropRotation: 0,
                cropReady: !0,
                manualCrop: !0
            }), sxLayoutCropPreview(), sxCommitPhotoCrop());
        }, e.byId("saveProfileCrop").onclick = () => {
            null !== xy && Sy && (sxCommitPhotoCrop(), sxClosePhotoCropper(), sm.textContent = "Crop saved.");
        }, my.addEventListener("pointerdown", e => {
            if (!Sy || ("mouse" === e.pointerType || "pen" === e.pointerType) && 0 !== e.button) return;
            sxMarkManualCrop();
            const t = my.clientWidth, n = my.clientHeight, i = Math.max(t / Sy.width, n / Sy.height) * Sy.cropZoom;
            $y = {
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                cropX: Sy.cropX,
                cropY: Sy.cropY,
                drawWidth: Sy.width * i,
                drawHeight: Sy.height * i
            }, my.classList.add("is-dragging");
            try {
                my.setPointerCapture(e.pointerId);
            } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
            e.preventDefault();
        }), my.addEventListener("pointermove", e => {
            $y && $y.pointerId === e.pointerId && Sy && (Sy.cropX = $y.cropX - (e.clientX - $y.startX) / $y.drawWidth,
            Sy.cropY = $y.cropY - (e.clientY - $y.startY) / $y.drawHeight, sxLayoutCropPreview(), e.preventDefault());
        });
        const Ry = e => {
            $y && $y.pointerId === e.pointerId && ($y = null, my.classList.remove("is-dragging"));
        };
        my.addEventListener("pointerup", Ry), my.addEventListener("pointercancel", Ry);
