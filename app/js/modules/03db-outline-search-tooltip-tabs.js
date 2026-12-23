        function sxApplyOutlineSearch() {
            const query = (e.byId("outlineSearch")?.value || "").trim().toLowerCase();
            Ro && Ro.querySelectorAll(".outline-branch").forEach(branch => {
                let anyVisible = false;
                branch.querySelectorAll(".outline-row").forEach(row => {
                    const label = row.querySelector(".outline-topic-label")?.textContent?.toLowerCase() || "";
                    const crumb = row.querySelector(".outline-topic-crumb")?.textContent?.toLowerCase() || "";
                    const matches = !query || label.includes(query) || crumb.includes(query);
                    row.hidden = !matches;
                    if (matches) anyVisible = true;
                });
                if (query) {
                    branch.hidden = !anyVisible;
                    if (anyVisible) branch.open = true;
                } else {
                    branch.hidden = false;
                    branch._syncOutlineVisibility?.(Number(branch.dataset.outlineVisible || 0));
                }
            });
        }
        const outlineSearchEl = e.byId("outlineSearch");
        outlineSearchEl && outlineSearchEl.addEventListener("input", sxApplyOutlineSearch);
        [ e.byId("outlineModeLadder"), e.byId("outlineModeCategory") ].forEach(btn => {
            if (!btn) return;
            btn.addEventListener("click", () => {
                const mode = btn.dataset.outlineMode === "category" ? "category" : "ladder";
                if (window.SX.sxOutlineViewMode === mode && !window.SX.sxOnDeck) return;
                window.SX.sxOutlineViewMode = mode;
                if (window.SX.sxOnDeck && typeof window.SX.sxOnDeckClear === "function") window.SX.sxOnDeckClear();
                if (typeof window.SX.sxSyncOutlineModeButtons === "function") window.SX.sxSyncOutlineModeButtons();
                sxRenderHotList();
            });
        });
        const tl = e.byId("profileTabs");
        let nl = null, il = null, al = null, rl = 0, ol = null, tfHide = 0;
        // Submenu hover delay (item 63, 2026-11-29 — re-fix of item 52):
        // the Archetypes/Samples submenu rows carry their description in a
        // hover tip; a diagonal move to the next row swapped the tip the
        // instant the pointer entered it, so the description flickered
        // between rows. A 200ms hold on SWITCHING between submenu rows lets
        // the pointer pass over a row without swapping the tip. First show
        // (no tip visible) and non-submenu tips stay instant; only a switch
        // from one submenu row to another is delayed. Pending switches are
        // cancelled the moment the pointer leaves the new row or moves on.
        let sxTipSwitchTimer = 0, sxTipSwitchPending = null;
        const sxIsSampleRowTip = el => {
            if (!el || !el.closest) return false;
            return Boolean(el.closest("[data-sample-profile]") || el.closest(".profile-sample-menu"));
        };
        function sxCancelTipSwitch() {
            if (sxTipSwitchTimer) { clearTimeout(sxTipSwitchTimer); sxTipSwitchTimer = 0; }
            sxTipSwitchPending = null;
        }
        function sxShowMapTooltipDelayed(el, autoHide, point) {
            // Switch between two submenu rows: hold 200ms so a diagonal
            // pass does not swap the description instantly.
            sxCancelTipSwitch();
            sxTipSwitchPending = el;
            sxTipSwitchTimer = SexcapadesRuntime.TimerManager.setTimeout(() => {
                sxTipSwitchTimer = 0;
                var pending = sxTipSwitchPending;
                sxTipSwitchPending = null;
                if (!pending) return;
                // Only show if the pointer is still on (or inside) the
                // pending row — a fast pass that already left cancels.
                if (pending.matches && pending.matches(":hover")) sxShowMapTooltip(pending, autoHide, point);
            }, 200);
        }
        function sxHideMapTooltip() {
            nl && Fs.visibleFor(nl) && Fs.hideSoon(), nl = null, il = null;
        }
        function sxPlaceMapTooltip(e = nl, t = il) {
            e && Fs.visibleFor(e) && Fs.position(t, e);
        }
        function sxShowMapTooltip(e, t = !1, n = null) {
            const i = e?.dataset?.uiTooltip;
            i && (nl = e, il = n, Fs.show(e, {
                name: e.dataset.tooltipName,
                definition: e.dataset.tooltipDefinition || i,
                value: e.dataset.tooltipValue,
                nameColor: e.dataset.tooltipNameColor,
                point: n,
                autoHide: t
            }));
        }
        const dl = window.matchMedia ? window.matchMedia("(hover: hover)") : {
            matches: !0
        };
        function sxBindMapTooltip(e) {
            e && "true" !== e.dataset.mapTooltipBound && (e.dataset.mapTooltipBound = "true", 
            e.addEventListener("pointerenter", t => {
                !dl.matches || t.pointerType && "mouse" !== t.pointerType || sxShowMapTooltip(e, !1, sxPointerPoint(t));
            }), e.addEventListener("pointermove", t => {
                nl !== e || !Fs.visibleFor(e) || !dl.matches || t.pointerType && "mouse" !== t.pointerType || (il = sxPointerPoint(t), 
                sxPlaceMapTooltip());
            }), e.addEventListener("pointerleave", t => {
                nl !== e || t.relatedTarget && (e.contains(t.relatedTarget) || (t.relatedTarget.closest && t.relatedTarget.closest("#uiTooltip"))) || sxHideMapTooltip();
            }));
        }
        const pl = e => e && e.closest ? __sxClosestAction(e, "uiTooltip") : null;
        document.addEventListener("pointerover", e => {
            if (!dl.matches || e.pointerType && "mouse" !== e.pointerType) return;
            const t = pl(e.target);
            if (!t) return;
            // A pending switch to this row stays pending (the timer shows
            // it); a pending switch to a different row is superseded.
            if (sxTipSwitchPending && sxTipSwitchPending !== t) sxCancelTipSwitch();
            if (sxTipSwitchPending === t) return;
            // Switching between two submenu rows holds 200ms (item 63);
            // first show and all other tips are instant.
            if (nl && nl !== t && sxIsSampleRowTip(nl) && sxIsSampleRowTip(t)) {
                sxShowMapTooltipDelayed(t, !1, sxPointerPoint(e));
                return;
            }
            sxShowMapTooltip(t, !1, sxPointerPoint(e));
        }), document.addEventListener("pointermove", e => {
            if (!nl || !Fs.visibleFor(nl)) return;
            const t = pl(e.target);
            ("mouse" === e.pointerType && t === nl || "mouse" !== e.pointerType && nl.contains(e.target)) && (il = sxPointerPoint(e), 
            sxPlaceMapTooltip());
        }), document.addEventListener("pointerout", e => {
            if (!dl.matches || e.pointerType && "mouse" !== e.pointerType) return;
            if (!pl(e.target)) return;
            if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("#uiTooltip")) return;
            const t = pl(e.relatedTarget);
            if (!t) {
                // Left every tip: hide at once, and drop any pending switch.
                sxCancelTipSwitch();
                sxHideMapTooltip();
                return;
            }
            // Moved to another tip. A pending switch to a different row is
            // superseded; a switch between two submenu rows holds 200ms.
            if (sxTipSwitchPending && sxTipSwitchPending !== t) sxCancelTipSwitch();
            if (sxTipSwitchPending === t) return;
            if (nl && nl !== t && sxIsSampleRowTip(nl) && sxIsSampleRowTip(t)) {
                sxShowMapTooltipDelayed(t, !1, sxPointerPoint(e));
                return;
            }
            sxShowMapTooltip(t, !1, sxPointerPoint(e));
        }), document.addEventListener("focusin", e => {
            const t = e.target.closest && __sxClosestAction(e.target, "uiTooltip");
            t && sxShowMapTooltip(t);
        }), document.addEventListener("focusout", e => {
            e.target.closest && __sxClosestAction(e.target, "uiTooltip") && (e.relatedTarget && e.relatedTarget.closest && __sxClosestAction(e.relatedTarget, "uiTooltip") || sxHideMapTooltip());
        }), window.SX.sxOnPtr( e => {
            if (nl && Fs.visibleFor(nl) && !nl.contains(e.target) && !(e.target.closest && e.target.closest("#uiTooltip")) && sxHideMapTooltip(), "mouse" === e.pointerType) return;
            const t = e.target.closest && __sxClosestAction(e.target, "uiTooltipHover");
            t && sxShowMapTooltip(t, !0, sxPointerPoint(e));
        }, !0),         document.addEventListener("pointerdown", e => {
            if ("mouse" === e.pointerType) return;
            const el = __sxClosestAction(e.target, "tooltipTapFirst");
            if (!el) return;
            // A touch on a map node used to die here: the first tap
            // showed the little tooltip and stopImmediatePropagation
            // kept the hold and the second tap from ever reaching the
            // map, so the About and note sheet never opened. Map nodes
            // keep that gesture. Buttons elsewhere still tap-to-show.
            if (el.closest && el.closest("#mapSvg")) return;
            const useCard = Boolean(el.dataset && el.dataset.uiTooltip), useOutline = !useCard && Boolean(sxOutlineTooltipText(el));
            if (!useCard && !useOutline) return;
            const n = performance.now();
            if (al === el && n < rl) return al = null, rl = 0, ol = null, t.clear(tfHide), tfHide = 0, void (sxHideMapTooltip(), sxHideOutlineTooltip());
            al = el, rl = n + 3200, ol = el, useCard ? sxShowMapTooltip(el, !0, sxPointerPoint(e)) : sxShowOutlineTooltip(el, sxOutlineTooltipText(el), sxPointerPoint(e)), t.clear(tfHide), tfHide = t.setTimeout(() => {
                al === el && (al = null, rl = 0), useOutline && Ns === el && sxHideOutlineTooltip();
            }, 3400), e.preventDefault(), e.stopImmediatePropagation();
        }, !0), document.addEventListener("click", e => {
            const el = __sxClosestAction(e.target, "tooltipTapFirst");
            el && ol === el && (ol = null, e.preventDefault(), e.stopImmediatePropagation());
        }, !0), addEventListener("resize", () => {
            nl && Fs.visibleFor(nl) && sxPlaceMapTooltip();
        });
        let hl = 0;
        function sxFitProfileTabLabels() {
            hl && cancelAnimationFrame(hl), hl = requestAnimationFrame(() => {
                hl = 0;
                const e = Array.from(tl.querySelectorAll(".profile-tab")), t = e.map(e => e.querySelector("[data-profile-label]")), n = matchMedia("(max-width:620px)").matches;
                if (tl.classList.remove("is-wrapped"), e.forEach(e => e.style.removeProperty("--profile-tab-width")), 
                t.forEach(e => {
                    e.textContent = e.dataset.fullLabel || "";
                }), !n || !e.length) return;
                const i = tl.querySelector(".profile-add-stack"), a = Math.max(0, tl.clientWidth - 6), r = i ? Math.ceil(i.getBoundingClientRect().width) : 42, o = 2 * (e.length + 1), s = [ {
                    name: "full",
                    labels: t.map(e => e.dataset.fullLabel || ""),
                    widths: t.map(e => Math.max(168, Math.min(220, 70 + 7 * (e.dataset.fullLabel || "").length)))
                }, {
                    name: "short",
                    labels: t.map(e => (e.dataset.fullLabel || "").slice(0, 12)),
                    widths: t.map(() => 168)
                }, {
                    name: "initial",
                    labels: t.map(e => (e.dataset.fullLabel || "").slice(0, 8)),
                    widths: t.map(() => 148)
                } ];
                let l = s.find(e => e.widths.reduce((e, t) => e + t, r + o) <= a) || s[s.length - 1];
                l.labels.forEach((e, n) => {
                    t[n] && (t[n].textContent = e);
                }), e.forEach((e, t) => e.style.setProperty("--profile-tab-width", l.widths[t] + "px")), 
                l.widths.reduce((e, t) => e + t, r + o) > a && tl.classList.add("is-wrapped");
            });
        }
        addEventListener("resize", sxFitProfileTabLabels), "ResizeObserver" in window && new ResizeObserver(sxFitProfileTabLabels).observe(tl);
        let ml = null, fl = null, yl = !1, bl = null, vl = 0;
        function sxSuppressTabClick() {
            yl = !0, t.clear(bl), bl = t.setTimeout(() => {
                yl = !1;
            }, 800);
        }
        function sxCancelTabHold() {
            fl && (t.clear(fl), fl = null), ml = null;
        }
        if (tl) {
            tl.addEventListener("pointerdown", e => {
                const n = __sxClosestAction(e.target, "viewButton");
                if (n && 0 === e.button) if (e.ctrlKey || e.metaKey) sxCancelTabHold(); else {
                    sxCancelTabHold(), ml = {
                        pointerId: e.pointerId,
                        id: n.dataset.view,
                        startX: e.clientX,
                        startY: e.clientY
                    };
                    try {
                        n.setPointerCapture(e.pointerId);
                    } catch (e) { window.SX.sxErrLog("pointer-capture", e); }
                    fl = t.setTimeout(() => {
                        if (!ml || ml.pointerId !== e.pointerId) return;
                        const t = ml.id;
                        vl = Date.now(), sxSuppressTabClick(), sxToggleCompareProfile(t);
                    }, 360);
                }
            });
            tl.addEventListener("pointermove", e => {
                ml && ml.pointerId === e.pointerId && Math.hypot(e.clientX - ml.startX, e.clientY - ml.startY) > 14 && sxCancelTabHold();
            });
            tl.addEventListener("pointerup", sxCancelTabHold);
            tl.addEventListener("pointercancel", sxCancelTabHold);
            tl.addEventListener("lostpointercapture", sxCancelTabHold);
            tl.addEventListener("keydown", e => {
                if (__sxClosestAction(e.target, "profileNameInput")) return void ("Enter" === e.key ? (e.preventDefault(),
                sxCommitProfileRename()) : "Escape" === e.key && (e.preventDefault(), Xw && (Xw = null, sxRenderProfileTabs())));
                const t = __sxClosestAction(e.target, "viewButton");
                t && (!(e.shiftKey || e.ctrlKey || e.metaKey) || "Enter" !== e.key && " " !== e.key ? !e.altKey || "Enter" !== e.key && " " !== e.key || (e.preventDefault(),
                sxOpenProfileDetails(t.dataset.view)) : (e.preventDefault(), sxToggleCompareProfile(t.dataset.view)));
            });
            tl.addEventListener("focusout", e => {
                const n = __sxClosestAction(e.target, "profileNameInput");
                if (!n) return;
                const i = Xw;
                t.setTimeout(() => {
                    Xw === i && document.activeElement !== n && sxCommitProfileRename();
                }, 0);
            });
            tl.addEventListener("contextmenu", e => {
                const t = __sxClosestAction(e.target, "viewButton");
                if (!t) return;
                e.preventDefault();
                const n = Date.now() - vl < 900;
                sxCancelTabHold(), n || (vl = Date.now(), sxSuppressTabClick(), sxToggleCompareProfile(t.dataset.view));
            });
            let sxLastTabTapTime = 0, sxLastTabTapId = null;
            // W1B-2 (usability Wave 1B): one-tap Compare — put the active
            // profile into the comparison selection and guide the user
            // to add a sample/partner, instead of hiding compare behind
            // long-press / Ctrl+click alone.
            function sxStartCompare() {
                const pid = sxActiveProfileId();
                if (!pid || !vt[pid]) return;
                const others = Object.keys(vt).filter(id => id !== pid);
                if (!others.length) {
                    const i = tl.querySelector("[data-add-profile]");
                    i && sxToggleAddProfileMenu(i);
                    sxShowStatusToast("Add a sample or import a partner profile to compare.");
                    return;
                }
                sxSel(null, "clear"), sxToggleCompareProfile(pid);
                sxShowStatusToast("Comparing: hold another profile tab — or Ctrl+click — to add them.");
            }
            window.SX.sxStartCompare = sxStartCompare;
            tl.addEventListener("click", t => {
                const n = __sxClosestAction(t.target, "profileVeil");
                if (n) {
                    const e = n.dataset.profileVeil;
                    return dv.hidden || Qt !== e || bv !== n ? (Qt = e, bv = n, sxRefreshVeilControls(), void sxSetVeilPopoverOpen(!0, !0)) : void sxCloseVeilPopover();
                }
                const i = __sxClosestAction(t.target, "saveProfile");
                if (i) return void sxOpenProfileExport(i.dataset.saveProfile);
                const a = __sxClosestAction(t.target, "closeProfile");
                if (a) return void function(t, n) {
                    if (!vt[t]) return;
                    if (sxCloseLoadMenu(), sxCloseAddMenu(), !yt[t]) return void sxDeleteProfile(t);
                    const i = e.byId("rememberProfileCheckbox2x"), a = Boolean(i && i.checked);
                    vm.hidden = !a, wf = t, bm.textContent = a ? "Save or discard changes?" : "Discard changes?",
                    e.byId("closeProfileQuestion").textContent = a ? `Save ${wt[t]} on this device before closing, or discard its unsaved changes?` : `Close ${wt[t]} and lose its unsaved changes?`,
                    sxOpenModalDialog(ym), requestAnimationFrame(() => {
                        const t = n && n.getBoundingClientRect(), i = ym.offsetWidth, r = ym.offsetHeight, o = t ? Math.max(8, Math.min(innerWidth - i - 8, t.right - i)) : Math.max(8, innerWidth - i - 12), s = t ? Math.max(8, Math.min(innerHeight - r - 8, t.bottom + 6)) : 12;
                        ym.style.left = `${o}px`, ym.style.top = `${s}px`, (a ? vm : e.byId("discardClosingProfile")).focus();
                    });
                }(a.dataset.closeProfile, a);
                const r = __sxClosestAction(t.target, "profileLoad");
                if (r) return void function(e, t) {
                    if (!vt[e]) return;
                    const n = !Oy.hidden && qy === e;
                    if (sxCloseLoadMenu(), sxCloseAddMenu(), sxCloseSampleSubmenus(), n) return;
                    e !== Mt && sxLoadProfileMap(e), qy = e, Oy.hidden = !1;
                    const i = [ ...tl.querySelectorAll("[data-profile-load]") ].find(t => t.dataset.profileLoad === e) || t;
                    i.setAttribute("aria-expanded", "true"), Oy.setAttribute("aria-label", `Load or import data for ${wt[e]}`),
                    sxPlaceMenuAtTrigger(Oy, i), Oy.querySelector("button").focus({
                        preventScroll: !0
                    });
                }(r.dataset.profileLoad, r);
                const sxMo = t.target.closest && t.target.closest("[data-sx-match-open]");
                if (sxMo) return void sxOpenMatchTab(sxMo.dataset.sxMatchOpen);
                const sxMb = t.target.closest && t.target.closest("[data-sx-match-tab-btn]");
                if (sxMb) return void sxActivateMatchTab(sxMb.dataset.sxMatchTabBtn, !0);
                const sxMc = t.target.closest && t.target.closest("[data-sx-match-close]");
                if (sxMc) return void sxCloseMatchTab(sxMc.dataset.sxMatchClose);
                const sxHb = __sxClosestAction(t.target, "profileHeat");
                if (sxHb) return void sxToggleHeatPopover(sxHb.dataset.profileHeat, sxHb);
                const s = __sxClosestAction(t.target, "addProfile");
                if (s) return void sxToggleAddProfileMenu(s);
                const l = __sxClosestAction(t.target, "viewButton");
                if (!l) return;
                if (yl) return yl = !1, void t.preventDefault();
                const c = l.dataset.view;
                if (t.ctrlKey || t.metaKey) return t.preventDefault(), sxCancelTabHold(), void sxToggleCompareProfile(c);
                yl = !1;
                const now = performance.now();
                const isDbl = t.detail >= 2 || (now - sxLastTabTapTime < 520 && sxLastTabTapId === c);
                if (isDbl) {
                    sxLastTabTapTime = 0;
                    sxLastTabTapId = null;
                    c !== Mt && sxLoadProfileMap(c);
                    sxOpenProfileDetails(c, { mode: "about" });
                    return;
                }
                sxLastTabTapTime = now;
                sxLastTabTapId = c;
                c !== Mt && sxLoadProfileMap(c);
            });
            tl.addEventListener("dblclick", t => {
                const l = __sxClosestAction(t.target, "viewButton");
                if (!l) return;
                const c = l.dataset.view;
                if (!c || !vt[c]) return;
                t.preventDefault(), t.stopPropagation();
                sxLastTabTapTime = 0, sxLastTabTapId = null;
                c !== Mt && sxLoadProfileMap(c);
                if (!(_g && _g.open && Hy === c && "about" === gw)) {
                    sxOpenProfileDetails(c, { mode: "about" });
                }
            });
        }
        e.byId("overlayTab") && e.byId("overlayTab").addEventListener("click", ev => {
            ev.preventDefault(), ev.stopPropagation();
            const ids = sxListLiveSelections();
            if (ids.length < 2) return;
            const hide = Boolean(an);
            sxVaultInvalidate();
            sxSel(ids, "set");
            sxSel(null, hide ? "dismiss" : "show");
            const sxKeepOverlayControl = () => {
                sxListLiveSelections().length < 2 && (sxSel(ids, "set"), sxSel(null, hide ? "dismiss" : "show"));
                sxRenderProfileTabs();
                const k = e.byId("overlayTab");
                k && (k.hidden = !1, k.textContent = an ? "Hide group overlay" : "Show group overlay", k.title = an ? "Hide the selected profiles’ comparison overlay" : "Show the selected profiles’ comparison overlay", k.setAttribute("aria-pressed", String(Boolean(an))));
            };
            sxKeepOverlayControl();
            const painted = sxRequestMapPaint();
            painted && "function" == typeof painted.then
                ? painted.then(() => { sxKeepOverlayControl(); })
                : sxKeepOverlayControl();
        });
        e.all("[data-filter]").forEach(t => t.addEventListener("click", () => {
            "true" !== t.getAttribute("aria-disabled") && !Rt && (sxVaultInvalidate(), Pt = t.dataset.filter, e.all("[data-filter]").forEach(e => e.setAttribute("aria-pressed", String(e === t))),
            sxRequestMapPaint());
        }));
        const xl = e.byId("blindModeToggle");
        xl && xl.addEventListener("click", () => function(e, {render: t = !0} = {}) {
            sxVaultInvalidate();
            const n = Boolean(e) && sxCanRunComparison();
            n !== Rt ? (n ? (Ot = Pt, Pt = "mutual", Nt = null, sxCloseMarkPlacard()) : Pt = Ot || "all", Rt = n, 
            sxSyncBlindControls(), t && sxRequestMapPaint({
                animate: !1
            })) : sxSyncBlindControls();
        }(!Rt)), function() {
            const t = e.byId("shareOverlapBtn"), n = e.byId("overlapShareDialog"), i = e.byId("closeOverlapShare");
            t && n && t.addEventListener("click", () => {
                sxCloseModalDialog(e.one("dialog[open]")), sxOpenModalDialog(n);
            }), i && n && i.addEventListener("click", () => sxCloseModalDialog(n));
            const a = e.byId("overlapSharePerson"), r = e.byId("overlapShareCouple");
            a && a.addEventListener("click", () => {
                sxCloseModalDialog(n), sxDownloadOverlapShare("person");
            }), r && r.addEventListener("click", () => {
                sxCloseModalDialog(n), sxDownloadOverlapShare("couple");
            }), n && n.addEventListener("click", e => {
                e.target === n && sxCloseModalDialog(n);
            });
        }();
        const Sl = e.byId("localCommunitiesDialog"), $l = e.byId("localCommunityConsentRow"), El = e.byId("localCommunityStatus"), Al = e.byId("localCommunityResults"), Cl = e.byId("localCommunityPlace"), Ml = e.byId("localFetlifeLinks"), Il = e.byId("localRedditLinks"), Pl = e.byId("nationalCommunityList");
        let Ll = !1, Tl = null, Fl = null;
        function sxAppendExternalLink(e, t, n) {
            const i = document.createElement("a");
            i.href = n, i.target = "_blank", i.rel = "noopener noreferrer", i.textContent = t, 
            e.append(i);
        }
        function sxSearchUrlText(e, t, n = "") {
            return `${e}${encodeURIComponent(t)}${n}`;
        }
        function sxFillLocalCommunities(e) {
            const t = (e && e.city || "").trim(), n = (e && e.state || "").trim(), i = [ t, n ].filter(Boolean).join(", "), a = t || n;
            if (Ml.replaceChildren(), Il.replaceChildren(), !a) return Cl.textContent = "Area name unavailable", 
            void (Al.hidden = !0);
            if (Cl.textContent = i, t && sxAppendExternalLink(Ml, `Groups in ${t}`, sxSearchUrlText("https://fetlife.com/groups/search?q=", t)), 
            n && n !== t && sxAppendExternalLink(Ml, `Groups in ${n}`, sxSearchUrlText("https://fetlife.com/groups/search?q=", n)), 
            sxAppendExternalLink(Ml, "Search area places & events", sxSearchUrlText("https://fetlife.com/groups/search?q=", `${a} events`)), 
            sxAppendExternalLink(Il, `Search Reddit for ${a} kink communities`, sxSearchUrlText("https://www.reddit.com/search/?q=", `${a} kink`, "&type=sr")), 
            t) {
                const e = t.toLowerCase().replace(/[^a-z0-9]+/g, "");
                e && sxAppendExternalLink(Il, `Search for r/${e}kink`, sxSearchUrlText("https://www.reddit.com/search/?q=", `r/${e}kink`, "&type=sr"));
            }
            (function() {
                Pl.replaceChildren();
                const e = function(e = 5) {
                    const t = sxActiveProfileId();
                    if (!t || !vt[t]) return [];
                    const n = [];
                    h.forEach(e => e.topics.forEach(e => {
                        const i = sxResolveTopicId(e);
                        if (sxIsLimitOrUninterested(i, t)) return;
                        const a = sxDecodeTopicStance(i, t), r = sxHasAppliedMarker(i, t, "favorite"), o = Math.max(a.giveKnown ? a.give : -101, a.receiveKnown ? a.receive : -101, r ? 101 : -101), s = sxPrimaryLink(e, "fetlife");
                        o > 0 && s && s.url && n.push({
                            label: e,
                            score: o,
                            community: s
                        });
                    })), sxCollectComparedImports().forEach(e => {
                        if (sxIsLimitOrUninterested(e.id, t)) return;
                        const i = sxDecodeTopicStance(e.id, t), a = sxHasAppliedMarker(e.id, t, "favorite"), r = Math.max(i.giveKnown ? i.give : -101, i.receiveKnown ? i.receive : -101, a ? 101 : -101), o = sxPrimaryLink(e.label, "fetlife");
                        r > 0 && o && o.url && n.push({
                            label: e.label,
                            score: r,
                            community: o
                        });
                    });
                    const i = new Set;
                    return n.sort((e, t) => t.score - e.score || e.label.localeCompare(t.label)).filter(e => !i.has(e.community.url) && (i.add(e.community.url), 
                    !0)).slice(0, e);
                }();
                if (!e.length) {
                    const e = document.createElement("li"), t = document.createElement("small");
                    return t.textContent = "Rate topics you’re into to see relevant national groups.", 
                    e.append(t), void Pl.append(e);
                }
                e.forEach(e => {
                    const t = document.createElement("li"), n = document.createElement("a"), i = document.createElement("small");
                    n.href = e.community.url, n.target = "_blank", n.rel = "noopener noreferrer", n.textContent = e.community.name || e.label, 
                    i.textContent = `Matched from ${e.label}`, t.append(n, i), Pl.append(t);
                });
            })(), Al.hidden = !1;
        }
        function sxShowLocationDenied() {
            El.dataset.tone = "error", El.textContent = "Location unavailable — local search needs location permission.", 
            Al.hidden = !0, $l.hidden = !0;
        }
        function sxOpenLocalCommunities() {
            sxOpenModalDialog(Sl), Tl && Fl && sxFillLocalCommunities(Fl), requestAnimationFrame(() => {
                (Ll ? e.byId("closeLocalCommunities") : e.byId("findLocalCommunities")).focus();
            });
        }

        e.byId("profileCommunityMatches")?.addEventListener("click", () => {
            if (Hy && vt[Hy]) Et = Hy;
            sxCloseModalDialog(_g);
            sxOpenLocalCommunities();
            const t = sxActiveProfileId(), matches = [];
            h.forEach(branch => branch.topics.forEach(label => { const id=sxResolveTopicId(label), rating=sxDecodeTopicStance(id,t), score=Math.max(rating.giveKnown?rating.give:-101,rating.receiveKnown?rating.receive:-101), community=sxPrimaryLink(label,"fetlife"); if(score>0&&community&&community.url) matches.push({label,score,community}); }));
            const grouped = new Map(); matches.forEach(m => { const key=m.community.url; if(!grouped.has(key)) grouped.set(key,{community:m.community,labels:[],score:m.score}); const g=grouped.get(key); g.labels.push(m.label); g.score=Math.max(g.score,m.score); });
            Pl.replaceChildren(); [...grouped.values()].sort((a,b)=>b.labels.length-a.labels.length||b.score-a.score).slice(0,8).forEach(m=>{ const li=document.createElement("li"),a=document.createElement("a"),small=document.createElement("small"); a.href=m.community.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=m.community.name||m.labels[0];small.textContent=(m.labels.length>1?`${m.labels.length} green matches: `:"Matched: ")+m.labels.join(", ");li.append(a,small);Pl.append(li); });
            Al.hidden = !1;
        });
        e.byId("localCommunitiesButton") && e.byId("localCommunitiesButton").addEventListener("click", () => {
            Pi.open && sxCloseModalDialog(Pi), sxOpenLocalCommunities();
        }), e.byId("findLocalCommunities") && e.byId("findLocalCommunities").addEventListener("click", async function() {
            Ll || (Ll = !0, El.removeAttribute("data-tone"), El.textContent = "Requesting location…", 
            navigator.geolocation ? navigator.geolocation.getCurrentPosition(async e => {
                Tl = {
                    latitude: e.coords.latitude,
                    longitude: e.coords.longitude
                }, $l.hidden = !0, El.textContent = "Finding your area…";
                try {
                    Fl = await async function() {
                        const e = new AbortController, n = t.setTimeout(() => e.abort(), 7e3), i = encodeURIComponent(Tl.latitude), a = encodeURIComponent(Tl.longitude);
                        try {
                            const t = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${i}&lon=${a}&zoom=10&addressdetails=1`, {
                                headers: {
                                    Accept: "application/json"
                                },
                                credentials: "omit",
                                cache: "no-store",
                                referrerPolicy: "strict-origin-when-cross-origin",
                                signal: e.signal
                            });
                            if (!t.ok) throw new Error("Reverse geocoding unavailable");
                            const n = await t.json(), r = n && n.address || {};
                            return {
                                city: r.city || r.town || r.village || r.municipality || r.county || "",
                                state: r.state || r.region || ""
                            };
                        } finally {
                            t.clear(n);
                        }
                    }(), El.textContent = "";
                } catch (e) {
                    Fl = null, El.textContent = "City lookup unavailable. No location was sent to FetLife or Reddit.";
                }
                sxFillLocalCommunities(Fl);
            }, sxShowLocationDenied, {
                enableHighAccuracy: !1,
                maximumAge: 0,
                timeout: 1e4
            }) : sxShowLocationDenied());
        }), e.byId("closeLocalCommunities") && e.byId("closeLocalCommunities").addEventListener("click", () => sxCloseModalDialog(Sl)), Sl && Sl.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseModalDialog(Sl);
        });
        const Bl = e.byId("searchInput"), jl = e.byId("searchDropdown"), ql = e.byId("topicPicker"), Hl = e.byId("topicPickerButton"), Wl = e.byId("topicPickerMenu"), Ul = [], Gl = sxOrderByScore(h, sxBranchMeanScore);
        function sxPracticeIconMarkup(e, t = !1) {
            const n = !t && e.hankyKey && "subcategory" !== e.hankyKey ? ` data-hanky-code="${sxEscapeHtmlText(e.hankyKey)}"` : "";
            const iconSize = (48 * 0.62).toFixed(2);
            const iconOffset = ((48 - 48 * 0.62) / 2).toFixed(2);
            return `<svg class="glance-tooltip-practice-icon ${t ? "branch-icon" : "topic-icon"}${"subcategory" === e.hankyKey ? " subcategory-icon" : "noCode" === e.hankyKey ? " no-hanky-code-icon" : ""}" viewBox="0 0 48 48" aria-hidden="true"${n} style="--icon-family:${sxEscapeHtmlText(e.color)};color:${sxEscapeHtmlText(e.color)}"><circle class="icon-ring-outline icon-ring-outline-outer" cx="24" cy="24" r="23.5"/><circle class="icon-disc" cx="24" cy="24" r="22"/><circle class="icon-ring-outline icon-ring-outline-inner" cx="24" cy="24" r="20.5"/><svg viewBox="${e.viewBox || "0 0 24 24"}" width="${iconSize}" height="${iconSize}" x="${iconOffset}" y="${iconOffset}" overflow="visible">${e.glyph}${e.accent || ""}</svg></svg>`;
        }
        function sxCreateTopicPicker(e) {
            let t = [], i = [], a = -1, r = !1;
            const o = new Set;
            // P1 refactor (Build 2026-10-18_2227): zl internals split by
            // responsibility — zlFlatten prepares the visible item list
            // (tree flattening), zlRenderRows renders the option rows,
            // zlMove is the keyboard highlight step used by the key handler.
