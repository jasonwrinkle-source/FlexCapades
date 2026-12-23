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
                sxRenderOutlineProfileTabs(n);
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
            if (armed && window.requestAnimationFrame) requestAnimationFrame(() => requestAnimationFrame(() => SexcapadesRuntime.TimerManager.setTimeout(doClose, 0))); else doClose();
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
        // Pole hovertip reasons, concise (Jason 2026-12-13, superseding
        // the same-day multi-select hovertip: too complicated, too much
        // reading, poor real estate). The hovertip is plain text only —
        // pole label + brief (set by the caller) plus at most the top
        // three recorded reasons in small type. Nothing to click here:
        // a person's own reasons are matched in LLM conversation, ride
        // the receipt to On Deck for confirm, and are listed on the
        // topic placard ("Your reasons").
        function sxPoleReasonsFor(topicId, poleKey) {
            try {
                const fn = (window.SX && window.SX.SX_RESEARCH_FOR_TOPIC) || window.__SX_RESEARCH_FOR_TOPIC;
                const research = fn ? fn(topicId) : null;
                if (!research || typeof research !== "object") return [];
                const entry = research[poleKey] || research.self || null;
                const list = entry && Array.isArray(entry.reasonList) ? entry.reasonList : [];
                const out = list.filter(r => r && r.id && r.text);
                // Some topics (all Quest/Dance give-receive) carry ONE
                // topic-level list under research.self, shown under both
                // poles. Label it honestly as topic reasons.
                out.topicLevel = !research[poleKey] && Boolean(research.self) && poleKey !== "self";
                return out;
            } catch (_) { return []; }
        }
        function sxRenderPoleReasonsBrief(defEl, anchor, opts) {
            const topicId = (opts && opts.topicId) || anchor?.dataset?.tooltipTopicId || null;
            const poleKey = (opts && opts.poleKey) || anchor?.dataset?.tooltipPoleKey || null;
            if (!topicId || !poleKey) return;
            const reasons = sxPoleReasonsFor(topicId, poleKey).slice(0, 3);
            if (!reasons.length) return;
            const wrap = document.createElement("div");
            wrap.className = "ui-tooltip-reasons-brief";
            const head = document.createElement("div");
            head.className = "ui-tooltip-reasons-brief-head";
            head.textContent = reasons.topicLevel ? "Reasons people give:" : "Often held because:";
            wrap.appendChild(head);
            reasons.forEach(r => {
                const line = document.createElement("div");
                line.className = "ui-tooltip-reasons-brief-line";
                const text = String(r.text).replace(/\s+/g, " ").trim();
                line.textContent = "· " + (text.length > 110 ? text.slice(0, 107) + "…" : text);
                wrap.appendChild(line);
            });
            defEl.appendChild(wrap);
            defEl.hidden = false;
        }

        const Fs = (() => {
            const n = e.byId("uiTooltip"), i = e.byId("uiTooltipName"), a = e.byId("uiTooltipDefinition"), r = e.byId("uiTooltipValue");
            let o = null, s = null, l = 0;
            function sxHideUiTooltip() {
                t.clear(l), l = 0, o?.isConnected && "uiTooltip" === o.getAttribute("aria-describedby") && o.removeAttribute("aria-describedby"),
                o = null, s = null, n.classList.remove("ui-tooltip--panel"), n.hidden = !0, i.textContent = "", i.style.color = "", a.textContent = "", r.textContent = "",
                n.parentNode !== document.body && document.body.appendChild(n);
            }
            function sxPlaceUiTooltip(e = s, t = o) {
                s = e;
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
                    e.style.left = `${Math.max(8, Math.min(r, s))}px`, e.style.top = `${Math.max(8, Math.min(o, l))}px`;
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
                            return n ? n.replace(/\.(?:\s|$)[\s\S]*$/, "").replace(/\s+(?:concept line|topic symbol|branch symbol)$/i, "").trim() : String(e?.querySelector?.("h1,h2,h3,h4")?.textContent || Array.from(e?.childNodes || []).filter(n => 3 === n.nodeType).map(n => n.textContent).join(" ") || e?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90) || "Details";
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
                    a.hidden = !p.definition, r.textContent = p.value, sxRenderPoleReasonsBrief(a, e, u);
                    const h = (e.closest ? e.closest("dialog") : null) || document.body;
                    n.parentNode !== h && h.appendChild(n), n.hidden = !1, e.setAttribute("aria-describedby", "uiTooltip"),
                    sxPlaceUiTooltip(s, e), u.autoHide && (l = t.setTimeout(() => {
                        o === e && sxHideUiTooltip();
                    }, Number(u.duration) || 3200));
                },
                hide: sxHideUiTooltip,
                hideSoon: sxHideUiTooltip,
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
