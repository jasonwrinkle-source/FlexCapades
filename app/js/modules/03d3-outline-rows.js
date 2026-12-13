        function sxBuildOutlineRow(e, t) {
            const n = document.createElement("div"), i = sxWidgetConfig(e.id, t), a = Boolean(e.expandable);
            n.className = "outline-row" + ("Imported" === e.kind ? " is-imported" : ""), n.dataset.outlineId = e.id, 
            e.parentId && (n.dataset.outlineParent = e.parentId);
            const r = document.createElement("div");
            r.className = "outline-topic-meta";
            // Question number (2026-12-12 owner order): Hot List
            // page order, same number Interview Me references.
            // Number comes from the Guided Ladder flattening — the
            // page's own order — cached per skin.
            try {
                const skinKey = (window.SX && window.SX.SX_ACTIVE_SKIN) || "";
                if (!window.__sxRowNumberCache || window.__sxRowNumberCache.skin !== skinKey) {
                    const map = {};
                    const lad = (window.SX && typeof window.SX.SX_GUIDED_LADDER === "function") ? window.SX.SX_GUIDED_LADDER() : null;
                    let n = 0;
                    ((lad && lad.phases) || []).forEach(ph => (ph.ids || []).forEach(id => { if (!(id in map)) map[id] = ++n; }));
                    window.__sxRowNumberCache = { skin: skinKey, map };
                }
                const num = window.__sxRowNumberCache.map[e.id];
                if (num) {
                    const numEl = document.createElement("span");
                    numEl.className = "outline-row-number";
                    numEl.textContent = String(num);
                    numEl.setAttribute("aria-label", `Question ${num}`);
                    r.append(numEl);
                    n.dataset.outlineNumber = String(num);
                }
            } catch (err) { /* number is a marker; never break the row */ }
            const o = sxTopicIcon(e.label, e.branch);
            r.insertAdjacentHTML("beforeend", sxPracticeIconMarkup(o));
            const s = r.querySelector(":scope>.glance-tooltip-practice-icon"), l = sxPopularityTooltipText(e);
            s && (s.dataset.popularityTooltip = l, s.tabIndex = 0, s.setAttribute("aria-hidden", "false"), 
            s.setAttribute("role", "img"), s.setAttribute("aria-label", `Popularity details for ${e.label}`));
            const c = document.createElement("div");
            c.className = "outline-topic-copy";
            const d = document.createElement("span");
            if (d.className = "outline-topic-label outline-description-trigger", d.textContent = e.label, 
            d.tabIndex = 0, d.setAttribute("role", "button"), d.setAttribute("aria-label", `${e.label}. ${a ? "Expand or collapse nested topics. " : ""}Press and hold for description.`), 
            d.dataset.outlineDescription = sxPlacardAboutText(e), a && (d.dataset.outlineExpandable = "true", 
            d.setAttribute("aria-expanded", String(Boolean(e.expanded)))), c.append(d), e.showBreadcrumb && e.branch) {
                // The grey subtitle is the topic's question (owner
                // order 2026-12-12), not the branch breadcrumb —
                // the breadcrumb rides as the subtitle's hovertip.
                const crumb = document.createElement("small");
                crumb.className = "outline-topic-crumb outline-topic-question";
                const catalog = (typeof window !== "undefined" && window.SX && window.SX.SX_SKIN_TOPICS) || null;
                const entry = Array.isArray(catalog) ? catalog.find(x => x && x.id === e.id) : null;
                const question = entry && entry.question ? String(entry.question).replace(/\s+/g, " ").trim() : "";
                crumb.textContent = question || (e.subName ? `${e.branch} › ${e.subName}` : e.branch);
                if (question) {
                    crumb.setAttribute("data-ui-tooltip", e.subName ? `${e.branch} › ${e.subName}` : e.branch);
                    crumb.setAttribute("data-tooltip-name", e.label);
                }
                c.append(crumb);
            }
            // Mentioned status is a compact marker, not a grey
            // paragraph (2026-12-12): only topics the paste-back
            // explicitly listed as mentioned carry it.
            try {
                const pending = (typeof window !== "undefined" && window.SX && typeof window.SX.sxMapTalkPending === "function") ? window.SX.sxMapTalkPending(t) : null;
                if (pending && Array.isArray(pending.mentioned) && pending.mentioned.indexOf(e.id) >= 0) {
                    const chip = document.createElement("span");
                    chip.className = "outline-mentioned-chip";
                    chip.textContent = "Mentioned";
                    chip.setAttribute("data-ui-tooltip", "Mentioned in the talk, not yet rated — it came up, but no position was expressed, so it waits for a hand rating.");
                    chip.setAttribute("data-tooltip-name", e.label);
                    chip.tabIndex = 0;
                    c.append(chip);
                }
            } catch (err) { /* marker only; never break the row */ }
            if ("Imported" === e.kind) {
                const e = document.createElement("small");
                e.className = "outline-imported-note", e.textContent = "added topic", c.append(e);
            }
            r.append(c);
            const u = document.createElement("span");
            u.className = "outline-marks", [ "favorite", "notinterested", "limit" ].forEach(t => {
                const m = sxMarkLabel(t);
                if (!m) return;
                const a = document.createElement("button");
                a.type = "button", a.className = "outline-mark", a.dataset.outlineMark = t, a.textContent = m.symbol,
                a.title = m.tooltip, a.setAttribute("aria-label", `${m.tooltip}: ${e.label}`), a.setAttribute("aria-pressed", "false"),
                u.append(a);
            }), [ "fantasy", "tried" ].forEach(t => {
                const m = sxMarkLabel(t);
                if (!m) return;
                const a = document.createElement("button");
                a.type = "button", a.className = "outline-mark", a.dataset.outlineFlag = t, a.textContent = m.symbol,
                a.title = m.tooltip, a.setAttribute("aria-label", `${m.tooltip}: ${e.label}`), a.setAttribute("aria-pressed", "false"),
                u.append(a);
            });
            const p = document.createElement("button");
            p.type = "button", p.className = "outline-mark", p.dataset.outlineNote = "", p.dataset.hasNote = "false", 
            p.textContent = "📝", p.title = "Add or edit note", p.setAttribute("aria-label", `Add or edit note: ${e.label}`), 
            p.setAttribute("aria-expanded", "false"), u.append(p), r.append(u), n.append(r);
            const h = document.createElement("div");
            h.className = "outline-rating-group";
            if (i.octad || i.heptad || i.hexad || i.pentad || i.tetrad || i.triangle || i.triple) {
                const inline = document.createElement("div");
                inline.className = "outline-inline-widget";
                inline.innerHTML = '<canvas class="outline-inline-canvas" width="148" height="148" aria-label="Topic widget"></canvas>' +
                    '<label class="outline-inline-intensity"><span>Intensity</span><input class="outline-inline-slider mark-thumb-disc" type="range" min="-100" max="100" step="1" value="0" aria-label="Advocacy intensity"><output class="outline-inline-out">0</output></label>' +
                    '<label class="outline-inline-intensity outline-inline-rec" hidden=""><span>○ Rec</span><input class="outline-inline-slider outline-inline-rec-slider mark-thumb-ring" type="range" min="-100" max="100" step="1" value="0" aria-label="Receptivity intensity"><output class="outline-inline-rec-out">—</output></label>' +
                    '<button class="outline-inline-clear" type="button">Clear</button><div class="outline-inline-readout mark-triangle-readout"></div>';
                h.append(inline);
                typeof window.sxOpenHotListWidgetPopup === "function" && window.sxOpenHotListWidgetPopup(e.id, t, inline);
            } else if (i.widget === "trilinear-line") {
                const r = document.createElement("div");
                r.className = "outline-rating outline-rating-trilinear";
                const poleBar = document.createElement("div");
                poleBar.className = "outline-trilinear-poles";
                const triParts = i.labels.length === 2 ? [i.labels[0] || "", "", i.labels[1] || ""] : [i.labels[0] || "", i.labels[1] || "", i.labels[2] || ""];
                const poleClasses = ["tri-pole-left", "tri-pole-center", "tri-pole-right"];
                triParts.forEach((p, idx) => {
                    const sp = document.createElement("span");
                    sp.className = `outline-trilinear-pole ${poleClasses[idx]}`;
                    sp.textContent = p;
                    const poleKey = i.labels.length === 2 ? ((i.poleKeys && i.poleKeys[idx === 2 ? 1 : 0]) || null) : ((i.poleKeys && i.poleKeys[idx]) || (i.keys && i.keys[idx]));
                    if (typeof sxSetPoleTip === "function") sxSetPoleTip(sp, e.id, poleKey);
                    if (!sp.getAttribute("data-ui-tooltip") && p) {
                        const fallbackTip = (typeof window.SX.SX_POLE_LINE_FOR === "function" ? window.SX.SX_POLE_LINE_FOR(e.id, poleKey) : null) || p;
                        const sep = fallbackTip.indexOf(" — ");
                        const tipName = sep !== -1 ? fallbackTip.slice(0, sep).trim() : p;
                        const tipDef = sep !== -1 ? fallbackTip.slice(sep + 3).trim() : fallbackTip;
                        sp.setAttribute("data-ui-tooltip", fallbackTip);
                        sp.setAttribute("data-tooltip-name", tipName);
                        sp.setAttribute("data-tooltip-definition", tipDef);
                        sp.setAttribute("data-tooltip-tap-first", "");
                        sp.dataset.ratingTooltip = fallbackTip;
                    }
                    // Pole colour from sxPoleColor, the single source
                    // the hovertip name uses — not the CSS position
                    // palette (kept only as a no-JS-colour fallback).
                    if (poleKey && typeof sxPoleColor === "function") {
                        const poleCol = sxPoleColor(e.id, poleKey);
                        if (poleCol) sp.style.color = poleCol;
                    }
                    sp.tabIndex = 0;
                    poleBar.appendChild(sp);
                });
                // Cross sliders in the row (2026-12-12, owner
                // order): advocacy disc + receptivity ring on the
                // spectrum under the pole bar, appetite on the
                // vertical arm centred on the puck -- the placard
                // component, compact. Writes {line, intensity}
                // through the line helpers; no gradient inputs.
                const cfg = sxCrossLineConfigFor(e.id, i);
                const fl = cfg.flanks;
                const host = document.createElement("div");
                host.className = "outline-cross-host outline-line-cross-host";
                const getFlank = (dir) => sxCrossLineFlankState(sxDecodeTopicStance(e.id, Go), dir);
                let pair = null;
                const renderPair = () => { if (pair) { pair.first.render(); pair.second.render(); } };
                const writeFlank = (dir, value) => {
                    sxCrossWriteLineFlank(e.id, dir, value, Go);
                    renderPair();
                };
                const finishGesture = () => { sxSyncOutlineRow(n); };
                const mk = (dir, label) => sxCreateCrossSlider({ dir: dir, label: label, leftLabel: cfg.leftLabel, rightLabel: cfg.rightLabel, centerLabel: cfg.centerLabel, centerKey: cfg.centerKey, isPoles: true, topicId: e.id, poleKeys: cfg.keys, compact: true, get: () => getFlank(dir), onChange: v => writeFlank(dir, v), onRelease: () => finishGesture() });
                pair = { first: mk(fl[0], cfg.firstLabel), second: mk(fl[1], cfg.secondLabel) };
                if (cfg.single) pair.second.root.hidden = true;
                sxMountCrossPair(host, pair.first, pair.second);
                n.__sxCrossPair = pair;
                r.append(poleBar, host);
                h.append(r);
            } else if (!i.single && i.keys && i.keys.length === 2 && !(i.keys[0] === "give" && i.keys[1] === "receive")) {
                // Give/receive topics (351, granularity audit
                // 2026-12-12) are NOT pair gradients: run it and
                // face it are independent appetites, both can be
                // 100. They fall through to the two independent
                // range sliders below, labelled with the topic's
                // own words; no leaning, no tradeoff.
                // Pair topic: the placard's cross slider, in the row
                // (owner ruling, 2026-11-25 — one widget in three
                // places: placard, hypermap, hotlist). The two fader
                // range inputs go away; the row mounts the same cross
                // slider component the placard mounts (compact), so
                // the receptivity ring and the appetite arm are here
                // in the row — the ring can finally be set from the
                // Hot List / outline row, not only from the popup.
                // The row's fader drag (03d) gates on
                // [data-outline-direction], which the cross slider
                // has none of, and the row's click/dblclick guards
                // ignore .outline-rating-group, so the slider's own
                // gestures are undisturbed.
                // Gated pole-space topics (Phase 2, 2026-12-01, owner
                // ruling 6) mount the two-puck pole-space canvas in
                // the row instead: 148x148, the cross pair's height.
                // Its glue mirrors the placard's -- state from the
                // decoded placement record, writes through the
                // placement persister, a null write clears the flank.
                if (typeof sxIsPoleSpaceTopic === "function" && sxIsPoleSpaceTopic(e.id)) {
                    const psCfg = sxCrossSliderConfigFor(e.id, i);
                    const psKeys = psCfg.keys;
                    const psCanvas = document.createElement("canvas");
                    psCanvas.className = "outline-polespace-canvas";
                    psCanvas.width = 148;
                    psCanvas.height = 148;
                    psCanvas.tabIndex = 0;
                    h.append(psCanvas);
                    const psGet = (dir) => {
                        const rec = sxDecodeTopicStance(e.id, Go);
                        if (!rec || !rec[dir + "Known"] || !rec[dir] || "object" != typeof rec[dir]) return null;
                        const fs = sxCrossFlankState(rec, dir, psKeys);
                        if (!fs) return null;
                        return {
                            v0: sxPoleSpaceClamp(rec[dir][psKeys[0]]),
                            v1: sxPoleSpaceClamp(rec[dir][psKeys[1]]),
                            intensity: fs.app
                        };
                    };
                    const psWrite = (dir, value) => {
                        if (null === value || undefined === value) {
                            if (typeof sxClearAdvocacyReceptivity === "function") sxClearAdvocacyReceptivity(e.id, dir, Go);
                        } else {
                            const vals = {};
                            vals[psKeys[0]] = sxPoleSpaceClamp(value.v0);
                            vals[psKeys[1]] = sxPoleSpaceClamp(value.v1);
                            sxPersistAdvocacyReceptivity(e.id, dir, vals, sxPoleSpaceClamp(value.intensity), Go);
                        }
                        if (n.__sxPoleSpace) n.__sxPoleSpace.render();
                    };
                    const psInst = sxCreatePoleSpaceSwitchbox(psCanvas, {
                        pad: 12,
                        get: psGet,
                        onChange: psWrite,
                        onRelease: () => { sxSyncOutlineRow(n); }
                    });
                    psInst.setContext({
                        labels: [psCfg.leftLabel, psCfg.rightLabel],
                        flankNames: [psCfg.firstLabel, psCfg.secondLabel]
                    });
                    n.__sxPoleSpace = psInst;
                } else {
                const host = document.createElement("div");
                host.className = "outline-cross-host";
                h.append(host);
                const cfg = sxCrossSliderConfigFor(e.id, i);
                const fl = cfg.flanks;
                const keys = cfg.keys;
                const getFlank = (dir) => sxCrossFlankState(sxDecodeTopicStance(e.id, Go), dir, keys);
                let pair = null;
                const renderPair = () => { if (pair) { pair.first.render(); pair.second.render(); } };
                const writeFlank = (dir, value) => {
                    sxCrossWriteFlank(e.id, dir, value, Go, keys);
                    renderPair();
                };
                const finishGesture = () => { sxSyncOutlineRow(n); };
                pair = {
                    first: sxCreateCrossSlider({ dir: fl[0], label: cfg.firstLabel, leftLabel: cfg.leftLabel, rightLabel: cfg.rightLabel, isPoles: cfg.isPoles, topicId: e.id, poleKeys: keys, compact: true, get: () => getFlank(fl[0]), onChange: v => writeFlank(fl[0], v), onRelease: () => finishGesture() }),
                    second: sxCreateCrossSlider({ dir: fl[1], label: cfg.secondLabel, leftLabel: cfg.leftLabel, rightLabel: cfg.rightLabel, isPoles: cfg.isPoles, topicId: e.id, poleKeys: keys, compact: true, get: () => getFlank(fl[1]), onChange: v => writeFlank(fl[1], v), onRelease: () => finishGesture() })
                };
                if (typeof sxSetPoleTip === "function") {
                    if (cfg.firstTipKey) sxSetPoleTip(pair.first.labelEl, e.id, cfg.firstTipKey);
                    if (cfg.secondTipKey) sxSetPoleTip(pair.second.labelEl, e.id, cfg.secondTipKey);
                }
                sxMountCrossPair(host, pair.first, pair.second);
                n.__sxCrossPair = pair;
                }
            } else (i.single ? [ "give" ] : i.keys).forEach((n, a) => {
                const r = document.createElement("label"), o = !i.single && "give" === i.labels[0] && "receive" === i.labels[1];
                r.className = "outline-rating" + (i.single ? " outline-rating-single" : (i.keys && i.keys[0] === "give" && i.keys[1] === "receive" ? " outline-rating-give-receive" : ""));
                const s = document.createElement("span");
                if (i.single) {
                    // Single topic (2026-12-12, owner): one pole at the
                    // end of the line, labelled "this appeals" (a named
                    // sole pole keeps its label there); the far end is
                    // less appeal. Puck toward "this appeals" = more
                    // appeal -- never the legacy "everything" label at
                    // the less end, which read backwards. Pole bar
                    // spans the track; slider below is full row width,
                    // same track length/alignment as dual-pole cross
                    // sliders (34px compact inset each side).
                    const endLabel = (i.labels && i.labels[0] && i.labels[0] !== "everything") ? i.labels[0] : "this appeals";
                    s.className = "outline-single-poles";
                    const less = document.createElement("span");
                    less.className = "outline-single-less", less.textContent = "less appeal";
                    const more = document.createElement("span");
                    more.className = "outline-single-more", more.textContent = endLabel;
                    s.append(less, more);
                } else {
                    s.className = "outline-rating-label", s.textContent = o ? n : i.labels[a] || n;
                    // Give/receive label wears its pole colour, the
                    // same source the hovertip name paints.
                    if (i.keys && i.keys[0] === "give" && typeof sxPoleColor === "function") {
                        const pc = sxPoleColor(e.id, n);
                        if (pc) s.style.color = pc;
                    }
                }
                const l = o ? function(e, t, n = sxActiveProfileId()) {
                    const i = sxWidgetConfig(e, n);
                    if (i.single || "give" !== i.labels[0] || "receive" !== i.labels[1]) return "";
                    const a = sxGiveReceiveNounText(e, t), r = sxNodeLabelText(e, n), o = e => String(e || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ");
                    return a && o(a) !== o(r) ? `${"receive" === t ? "Receive" : "Give"}: ${a}` : "";
                }(e.id, n, t) : "";
                // Hovertip for EVERY pole, not just give/receive pairs
                // (2026-11-19): the placard's pole line is the first
                // source (skin topics carry a "Label — text" line per
                // pole); fall back to the pole's full label so the tip
                // always names the whole pole. No native title here —
                // the shared popup is this row's one tooltip, and a
                // title would arrive late and overlap it.
                const grTip = (i.keys && i.keys[0] === "give" && i.keys[1] === "receive" && !i.single)
                    ? `${s.textContent} — Independent appetite: slide right for more, left for less or aversion. This side does not trade off against “${i.labels[1 - a] || ""}” — both can be 100. Pull up/down while dragging for its separate appetite arm.`
                    : "";
                const tip = i.single
                    ? `${s.lastChild.textContent} — Slide toward “${s.lastChild.textContent}” (right) to vote for more appeal; slide away toward “less appeal” (left) for less or none. The further right, the more this appeals to you.`
                    : grTip || l || (typeof window.SX.SX_POLE_LINE_FOR === "function" ? window.SX.SX_POLE_LINE_FOR(e.id, n) : null) || (o ? "" : s.textContent);
                if (tip) {
                    r.dataset.ratingTooltip = tip;
                    r.setAttribute("data-tooltip-tap-first", "");
                    r.setAttribute("data-ui-tooltip", tip);
                    r.setAttribute("data-tooltip-topic-id", e.id);
                    r.setAttribute("data-tooltip-pole-key", i.single ? ((i.keys && i.keys[0]) || "self") : n);
                    const sep = tip.indexOf(" — ");
                    if (sep !== -1) {
                        r.setAttribute("data-tooltip-name", tip.slice(0, sep).trim());
                        r.setAttribute("data-tooltip-definition", tip.slice(sep + 3).trim());
                    } else {
                        r.setAttribute("data-tooltip-name", s.textContent);
                        r.setAttribute("data-tooltip-definition", tip);
                    }
                    // Pole-name color: the shared tooltip paints its name
                    // in the pole's color; a pole with no color stays plain.
                    const col = (typeof sxPoleColor === "function") ? sxPoleColor(e.id, n) : null;
                    if (col) r.setAttribute("data-tooltip-name-color", col);
                    else r.removeAttribute("data-tooltip-name-color");
                }
                const c = document.createElement("input");
                c.type = "range", c.min = "-100", c.max = "100", c.step = "1", c.value = "0", c.dataset.outlineDirection = n, 
                c.setAttribute("aria-label", i.single ? `${e.label}, less appeal to ${s.lastChild.textContent}` : `${e.label}, ${s.textContent}${l ? `: ${l.replace(/^[^:]+:\s*/, "")}` : ""}`);
                const d = document.createElement("output");
                r.append(s, c, d), h.append(r);
            });
            n.append(h);
            const g = document.createElement("label");
            g.className = "outline-note-editor", g.hidden = !0;
            const m = document.createElement("span");
            m.textContent = `Note about ${e.label}`;
            const f = document.createElement("textarea");
            f.rows = 2, f.maxLength = 255, f.title = "Notes are limited to 255 characters", f.dataset.outlineNoteInput = "", f.placeholder = "Add context, preferences, or anything you want to remember…";
            // Gap 2 (2026-11-30): share toggle, unchecked (private) by
            // default. Sharing is per string (privacy fix 2026-12-11);
            // this editor joins the topic's strings, so the toggle is
            // the explicit whole-topic choice and reads checked only
            // when every string on the topic is shared.
            const sh = document.createElement("span");
            sh.className = "outline-note-share";
            const cb = document.createElement("input");
            cb.type = "checkbox", cb.checked = !1, cb.dataset.outlineNoteShared = "", cb.setAttribute("aria-label", "Share notes on this topic"), cb.title = "Share every note on this topic (off keeps them private on this device)";
            const cl = document.createElement("span");
            cl.textContent = "Share notes on this topic";
            sh.append(cb, cl);
            return g.append(m, f, sh), n.append(g), sxSyncOutlineRow(n), n;
        }
