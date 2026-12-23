        // On Deck (2026-10-21): completion-queue membership. A topic is
        // queued when its rating state is incomplete — Tier 1: unrated
        // topics under a persisted FetLife broad-hit branch/subcategory;
        // Tier 2: marks or flags with no rating in either direction;
        // Direction: a dual-direction topic with exactly one direction
        // rated; Tier 3: coarse converter seed ratings not yet confirmed
        // by hand. Unreviewed (2026-10-27, LAST in precedence): any
        // topic holding a test-sourced direction that no earlier class
        // claimed — both-direction measured scores and mixed
        // hand-rated-plus-test topics alike; an Unreviewed row leaves
        // once every direction on its topic is hand-rated. A topic carrying
        // a hard-limit mark is NEVER queued (owner ruling 2026-10-21:
        // a hard limit is one-and-done).
        // Map-talk sections (2026-12-09): a paste-back prediction is
        // machine-sourced, awaiting hand confirm — the same kind of
        // thing as a converter seed rating. Inferred: topics with a
        // pending paste-back prediction (their predicted values are
        // shown for one-tap confirm from the queue). Mentioned:
        // topics the talk covered (the prompt's topic list) that have
        // no rating and no prediction — unrated, waiting to be rated
        // from scratch via the normal control. Both are sections
        // within this queue, not a new queue; a topic that gets
        // rated (from scratch or by confirming a prediction) leaves
        // the queue the same way any hand-confirmed topic does.
        // The pending state lives in the map-talk module (05b3) and
        // is read here through window.SX.sxMapTalkPending; it is NOT
        // the profile's ratings, so nothing is recorded before the
        // person confirms it.
        const __sxSeedValues = {
            "test:fetlife": [ 100, 85, 80, 0, 33 ],
            "test:kinktest": [ 33, 100 ],
            "test:checklist": [ 0, 20, 35, 40, 60, 80, 100 ],
            "test:bdsmtest": null
        };
        window.SX.sxOnDeckIndex = function sxOnDeckIndex(e) {
            const t = new Map;
            h.forEach(n => {
                const i = catId(n.name);
                t.set(i, {
                    id: i,
                    label: n.name,
                    branch: n.name,
                    kind: "Category",
                    catId: i,
                    subId: null
                });
                (n.subcategories || []).forEach(s => {
                    const sId = sxResolveSubcategoryId(n.name, s.name);
                    t.set(sId, {
                        id: sId,
                        label: s.name,
                        branch: n.name,
                        kind: "Subcategory",
                        parentId: i,
                        catId: i,
                        subId: sId,
                        topics: (s.topics || []).map(sxName)
                    });
                });
                (n.topics || []).forEach(top => {
                    const a = sxResolveTopicId(top), r = sxFindTopicSubcategory(n, top);
                    t.set(a, {
                        id: a,
                        label: top,
                        branch: n.name,
                        kind: "Topic",
                        parentId: r ? sxResolveSubcategoryId(n.name, r.name) : null,
                        catId: i,
                        subId: r ? sxResolveSubcategoryId(n.name, r.name) : null
                    });
                });
            });
            Array.from(t.values()).filter(e => "Topic" === e.kind).forEach(n => {
                sxListImportedChildIds(n.id, e).forEach(i => {
                    const a = (at[e] || {})[i];
                    a && t.set(i, {
                        id: i,
                        label: a.label || i,
                        branch: n.branch,
                        kind: "Imported",
                        parentId: n.id,
                        catId: n.catId,
                        subId: n.subId
                    });
                });
            });
            return t;
        }
        window.SX.sxOnDeckMembers = function sxOnDeckMembers(e) {
            const t = {
                tier1: [],
                tier2: [],
                direction: [],
                tier3: [],
                unreviewed: [],
                inferred: [],
                mentioned: []
            };
            if (!e || e !== Et && !vt[e]) return t;
            const n = window.SX.sxOnDeckIndex(e), i = new Set(Object.values(gt[e] || {}).flatMap(f => (f && f.categoryHits) || [])), a = Qe[e] || {}, r = Je[e] || {}, o = et[e] || {};
            const pending = (typeof window !== "undefined" && window.SX && typeof window.SX.sxMapTalkPending === "function") ? window.SX.sxMapTalkPending(e) : null;
            n.forEach((node, s) => {
                if ("limit" === a[s] || sxIsLimitOrUninterested(s, e)) return;
                // A pending paste-back prediction is the actionable
                // item for this topic, rated or not — it is confirmed
                // (or skipped) from the queue, never silently applied.
                if (pending && pending.ratings && Object.prototype.hasOwnProperty.call(pending.ratings, s)) return void t.inferred.push(s);
                // A pending reason weight is likewise actionable: the
                // topic stays on deck until the reason is confirmed
                // or skipped, even after its rating prediction was
                // confirmed (the rating and the reason are confirmed
                // separately, on deck).
                if (pending && pending.reasons && Object.keys(pending.reasons).some(function (rid) { var w = pending.reasons[rid]; return w && w.topicId === s; })) return void t.inferred.push(s);
                // A pending annotation is likewise actionable: the
                // topic stays on deck until the annotation is
                // confirmed or skipped, even after its rating
                // prediction was confirmed (the rating and the
                // annotation are confirmed separately, on deck).
                if (pending && pending.annotations && Object.keys(pending.annotations).some(function (k) { var a = pending.annotations[k]; return a && a.topicId === s; })) return void t.inferred.push(s);
                const l = sxDecodeTopicStance(s, e), c = sxWidgetConfig(s, e);
                if (!l.giveKnown && !l.receiveKnown) {
                    const ancestors = (typeof sxNodeAncestorIds === "function") ? sxNodeAncestorIds(s, e) : [ node.subId, node.catId ].filter(Boolean);
                    if (i.size && (i.has(s) || ancestors.some(ancId => i.has(ancId)))) return void t.tier1.push(s);
                    if (a[s] || r[s] || o[s]) { t.tier2.push(s); return; }
                    // Mentioned in the talk, but no rating and no
                    // prediction: the talk covered it, the person has
                    // not rated it — it waits to be rated from
                    // scratch via the normal control. "No rating"
                    // here means no recorded rating at all, not just
                    // no give/receive: a stance topic rated through
                    // advocacy has neither giveKnown nor receiveKnown
                    // (sxDecodeTopicStance keys those off give/receive
                    // only), so the branch test alone would wrongly
                    // queue an already-rated stance topic.
                    // Only the explicit MENTIONED block counts
                    // (2026-12-12): pending.scope is the prompt's
                    // topic list — with the full map in the prompt
                    // that claimed nearly every unrated topic was
                    // discussed. No explicit mention, no queue row.
                    if (pending && Array.isArray(pending.mentioned) && pending.mentioned.indexOf(s) >= 0) {
                        let hasRating = false;
                        if (typeof window !== "undefined" && window.SX && typeof window.SX.sxMapTalkRecordedPoles === "function") {
                            try { hasRating = !!window.SX.sxMapTalkRecordedPoles(e, s); } catch (_) { hasRating = false; }
                        } else {
                            hasRating = !!(vt[e] && vt[e][s] != null);
                        }
                        if (!hasRating) t.mentioned.push(s);
                    }
                    return;
                }
                if (!c.single && l.giveKnown !== l.receiveKnown) return void t.direction.push(s);
                const d = c.single ? l.giveKnown ? [ "give" ] : [] : [ "give", "receive" ].filter(fl => l[fl + "Known"]);
                if (d.length && d.every(fl => {
                    const src = sxFlankSource(e, s, fl);
                    if (!src || "manual" === src || !(src in __sxSeedValues)) return !1;
                    const seed = __sxSeedValues[src];
                    return null === seed || seed.includes(Math.round("give" === fl ? l.give : l.receive));
                })) return void t.tier3.push(s);
                d.some(fl => {
                    const src = sxFlankSource(e, s, fl);
                    return src && "manual" !== src && src in __sxSeedValues;
                }) && t.unreviewed.push(s);
            });
            const faultMap = "function" == typeof sxComputeFaultLineScores ? sxComputeFaultLineScores() : null;
            const s = (e, t) => sxCompareHotListIds(e, n.get(e)?.label, t, n.get(t)?.label, faultMap);
            return t.tier1.sort(s), t.tier2.sort(s), t.direction.sort(s), t.tier3.sort(s), t.unreviewed.sort(s), t.inferred.sort(s), t.mentioned.sort(s), t;
        }
        window.SX.sxOnDeckMembers = window.SX.sxOnDeckMembers;
        window.SX.sxOnDeckIndex = window.SX.sxOnDeckIndex;
        window.SX.sxOnDeckTotal = function(e) {
            const t = window.SX.sxOnDeckMembers(e);
            return t.tier1.length + t.tier2.length + t.direction.length + t.tier3.length + t.unreviewed.length + t.inferred.length + t.mentioned.length;
        };
        // On Deck list mode (2026-10-21): the completion queue rendered
        // into the Popularity list through the same As() row factory, so
        // sliders, marks, notes and map write-back are the shipped ones.
        // Session behaviour mirrors the shipped list (the "os" session
        // set): a topic written during this session stays visible until
        // its heading is collapsed and reopened, or the list closes.
        window.SX.sxOnDeck = !1;
        const __sxOnDeckTouched = new Map;
        // Row-pinning (2026-10-27): a touched row pins in the section it
        // was touched in until THAT section completes a collapse + reopen
        // cycle; only then do pending moves (to another queue section)
        // and removals apply. __sxOnDeckCollapsed records which sections
        // have been collapsed since the last render, so a section's
        // reopen — and only a reopen that follows a real collapse —
        // releases its pins. Header counts are untouched by pinning:
        // window.SX.sxOnDeckTotal still counts true membership only, so the
        // header drops the moment a topic completes while its row
        // stays pinned in view.
        const __sxOnDeckCollapsed = new Set;
        // On Deck paste-back panel (2026-12-14): a clear paste
        // section at the top of On
        // Deck itself, wired to the same whole-map handler as the
        // universal dialog. The pasted text is stashed here so a
        // re-render (confirming a row, switching tabs) never eats it;
        // nothing is recorded before On Deck confirmation.
        let __sxOnDeckPasteText = "";
        // Talk-pack cold path (2026-12-22 surface packs): the paste
        // handler (SX.sxHandleRatingPaste) lives in the lazy talk
        // pack, so a paste that lands before the pack arrives must
        // not drop silently. Focus/paste/input intent loads the
        // pack; every intent during that one load coalesces into a
        // single apply of the field's current value when it lands
        // (the handler auto-applies, so re-invoking per keystroke
        // would double-apply). Module-level, not panel-level: a
        // re-render replaces the panel mid-load and must not fork
        // a second apply. Once the pack is in, input applies
        // immediately, exactly as before.
        let __sxOnDeckPasteLoad = null;
        let __sxOnDeckPasteWantApply = false;
        let __sxOnDeckClipboardLoad = null;
        function __sxOnDeckPastebackPanel() {
            // Collapsed disclosure (2026-12-14): clipboard button
            // is the main act; the text field takes no real estate
            // until opened.
            const panel = document.createElement("details");
            panel.className = "sx-ondeck-pasteback";
            panel.id = "sxOnDeckPasteback";
            panel.setAttribute("aria-label", "Paste back a receipt");
            const head = document.createElement("summary");
            head.textContent = "Paste back a receipt";
            const lead = document.createElement("p");
            lead.textContent = "Paste any Flexcapades receipt here — from Setter, Scribe, Session, Interview Me, cartography, or map talk. Explicit and inferred ratings apply at once, shown in the movement log below with undo; only uncertain lines wait for your decision. Your pasted text stays here untouched.";
            let text = document.createElement("textarea");
            text.id = "sxOnDeckPastebackText";
            text.rows = 6;
            text.placeholder = "Paste the whole reply, receipt blocks included";
            text.value = __sxOnDeckPasteText;
            let status = document.createElement("p");
            status.id = "sxOnDeckPastebackStatus";
            status.setAttribute("role", "status");
            let go = document.createElement("div");
            go.id = "sxOnDeckPastebackGo";
            // A re-render may replace this panel while the talk pack
            // loads; apply against the live elements (the stash
            // carries the text across), falling back to this
            // panel's own when none is mounted.
            const liveEls = function () {
                text = document.getElementById("sxOnDeckPastebackText") || text;
                status = document.getElementById("sxOnDeckPastebackStatus") || status;
                go = document.getElementById("sxOnDeckPastebackGo") || go;
            };
            const applyPaste = function () {
                liveEls();
                __sxOnDeckPasteText = text.value;
                const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
                if (typeof SX.sxHandleRatingPaste !== "function") return false;
                SX.sxHandleRatingPaste(text.value, [], go, status, null);
                return true;
            };
            const loadTalkThenApply = function () {
                const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
                if (typeof SX.sxLoadTalk !== "function" || __sxOnDeckPasteLoad) return;
                let load;
                try { load = SX.sxLoadTalk(); } catch (err) { load = Promise.reject(err); }
                __sxOnDeckPasteLoad = load.then(function () {
                    __sxOnDeckPasteLoad = null;
                    if (__sxOnDeckPasteWantApply) {
                        __sxOnDeckPasteWantApply = false;
                        applyPaste();
                    }
                }, function (err) {
                    __sxOnDeckPasteLoad = null;
                    __sxOnDeckPasteWantApply = false;
                    if (typeof SX.sxErrLog === "function") SX.sxErrLog("ondeck-paste-talk-load", err);
                    liveEls();
                    status.textContent = "Couldn't load paste-back — your text is kept here; try again in a moment.";
                });
            };
            const pasteIntent = function (wantApply) {
                const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
                if (typeof SX.sxHandleRatingPaste === "function") return;
                if (wantApply) __sxOnDeckPasteWantApply = true;
                loadTalkThenApply();
            };
            text.addEventListener("input", function () {
                __sxOnDeckPasteText = text.value;
                if (!applyPaste()) pasteIntent(true);
            });
            // Paste fires before the value lands; start the load
            // then, the coalesced apply reads the value at resolve.
            text.addEventListener("paste", function () { pasteIntent(true); });
            // Focus preloads; a field already holding text (stash
            // from before the pack arrived) catches up on load,
            // an empty field applies nothing, as when loaded.
            text.addEventListener("focus", function () { pasteIntent(!!text.value); });
            const clipBtn = document.createElement("button");
            clipBtn.type = "button";
            clipBtn.className = "action-btn primary";
            clipBtn.id = "sxOnDeckPastebackClipboard";
            clipBtn.textContent = "Paste receipt from clipboard";
            clipBtn.addEventListener("click", function () {
                const SX2 = (typeof window !== "undefined") ? (window.SX || {}) : {};
                const livePanel = function () {
                    return document.getElementById("sxOnDeckPasteback") || panel;
                };
                const clipboardUnavailable = function () {
                    liveEls();
                    status.textContent = "Clipboard reading is not available here. Paste by hand below instead.";
                    livePanel().open = true;
                };
                if (typeof SX2.sxClipboardPasteReceipt === "function") {
                    liveEls();
                    SX2.sxClipboardPasteReceipt(status, go, livePanel());
                    return;
                }
                // Same cold path as the field: the clipboard reader
                // is in the talk pack too. One load, one read —
                // repeat clicks while it loads do not stack reads.
                if (typeof SX2.sxLoadTalk !== "function") { clipboardUnavailable(); return; }
                if (__sxOnDeckClipboardLoad) return;
                let load;
                try { load = SX2.sxLoadTalk(); } catch (err) { load = Promise.reject(err); }
                __sxOnDeckClipboardLoad = load.then(function () {
                    __sxOnDeckClipboardLoad = null;
                    const SX3 = (typeof window !== "undefined") ? (window.SX || {}) : {};
                    if (typeof SX3.sxClipboardPasteReceipt === "function") {
                        liveEls();
                        SX3.sxClipboardPasteReceipt(status, go, livePanel());
                    } else clipboardUnavailable();
                }, function (err) {
                    __sxOnDeckClipboardLoad = null;
                    if (typeof SX2.sxErrLog === "function") SX2.sxErrLog("ondeck-clipboard-talk-load", err);
                    clipboardUnavailable();
                });
            });
            panel.append(head, lead, clipBtn, text, status, go);
            return panel;
        }
        const __sxOnDeckTierOrder = [ [ "tier1", "Broad matches from your import — rate these first" ], [ "tier2", "Marked, but not rated yet" ], [ "mentioned", "Mentioned in the talk, not yet rated" ], [ "direction", "One direction missing" ], [ "tier3", "Coarse import ratings — refine when ready" ], [ "inferred", "Uncertain lines from the talk — your decision" ], [ "unreviewed", "Unreviewed ratings from your tests — confirm them as your own" ] ];
        window.SX.sxOnDeckClear = function() {
            window.SX.sxOnDeck = !1, __sxOnDeckTouched.clear(), __sxOnDeckCollapsed.clear();
            const e = document.getElementById("outlineShowOnDeck");
            e && (e.checked = !1);
        };
        function __sxOnDeckMarkTouched(e) {
            const t = e.closest("[data-ondeck-tier]"), n = e.dataset.outlineId;
            t && n && __sxOnDeckTouched.set(n, t.dataset.ondeckTier);
        }
        // Map-talk inferred rows (2026-12-09): a topic with a pending
        // paste-back prediction gets its predicted values and a
        // one-tap confirm (and a Skip) appended to its On Deck row.
        // The row is a grid, so the block spans both columns. The
        // confirm writes through the same path as the dialog's
        // confirm list (sxWritePredictedRating — the standard store,
        // flank sources cleared to manual), then clears the pending
        // entry and re-renders, so the topic leaves the queue. The
        // compare text and button label follow the combine rule:
        // "Keep" when the prediction agrees with what the person
        // already has, "Confirm change" when it differs (naming the
        // change), "Confirm" when nothing is recorded yet. Nothing
        // is recorded before the person confirms it.
        // Movement display (2026-12-13, Jason): before -> after per
        // flank/pole with delta direction, basis, unchanged marked,
        // appetites against recorded, reasons added. Pure: recorded
        // maps + pending prediction + pending reasons in, lines out.
        function sxOnDeckMovementLines(recorded, recordedRec, recordedApp, pred, reasons) {
            pred = pred || {};
            const signed = function (n) { return (n > 0 ? "+" : "") + String(n); };
            const move = function (from, to) {
                if (from === null || from === undefined) return "new \u2192 " + signed(to);
                if (from === to) return signed(from) + " \u2192 " + signed(to) + " (unchanged)";
                const d = to - from;
                return signed(from) + " \u2192 " + signed(to) + " (" + (d > 0 ? "\u25b2 " : "\u25bc ") + signed(d) + ")";
            };
            const lines = [];
            const basis = pred.basis || "inferred";
            lines.push("Movement from the discussion (" + basis + "):");
            const flank = function (name, rec, predicted) {
                Object.keys(predicted || {}).forEach(function (k) {
                    const from = (rec && typeof rec[k] === "number") ? rec[k] : null;
                    lines.push(name + " " + k + ": " + move(from, predicted[k]));
                });
            };
            flank("Advocacy", recorded, pred.poles);
            flank("Receptivity", recordedRec, pred.receptivity);
            Object.keys(pred.appetites || {}).forEach(function (k) {
                const from = (recordedApp && typeof recordedApp[k] === "number") ? recordedApp[k] : null;
                lines.push("Appetite " + k + ": " + move(from, pred.appetites[k]));
            });
            (reasons || []).forEach(function (w) {
                const from = (typeof w.recorded === "number") ? w.recorded : null;
                lines.push("Reason added: " + (w.text || w.reasonId || "reason") + " (" + (w.basis || "inferred") + ") " + move(from, w.weight));
            });
            return lines;
        }
        if (typeof window !== "undefined" && window.SX) window.SX.sxOnDeckMovementLines = sxOnDeckMovementLines;
        function __sxOnDeckAttachPrediction(rowEl, profileId, topicId) {
            const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
            if (typeof SX.sxMapTalkPending !== "function" || typeof SX.sxWritePredictedRating !== "function") return;
            const pending = SX.sxMapTalkPending(profileId);
            if (!pending || !pending.ratings || !pending.ratings[topicId]) return;
            const pred = pending.ratings[topicId], poles = pred.poles || {}, receptivity = pred.receptivity || {}, appetites = pred.appetites || {};
            const signed = (typeof SX.sxMapTalkSigned === "function") ? SX.sxMapTalkSigned : function (n) { return (n > 0 ? "+" : "") + String(n); };
            const recorded = (typeof SX.sxMapTalkRecordedPoles === "function") ? SX.sxMapTalkRecordedPoles(profileId, topicId) : null;
            const recordedRec = (typeof SX.sxMapTalkRecordedReceptivity === "function") ? SX.sxMapTalkRecordedReceptivity(profileId, topicId) : null;
            const box = document.createElement("div");
            box.className = "sx-ondeck-prediction";
            box.setAttribute("data-sx-ondeck-prediction", topicId);
            box.style.cssText = "grid-column:1 / -1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid #1e293b;border-radius:6px;margin:6px 0;background:#0b1120;";
            const text = document.createElement("span");
            text.style.cssText = "font-size:12px;color:#e2e8f0;flex:1 1 100%;";
            let label = "Confirm";
            // Advocacy and receptivity predictions are shown
            // distinctly, each against what is recorded on that
            // flank — the combine rule per flank: a live-entered
            // value is named beside its prediction, never silently
            // overwritten. "Keep" only when every predicted value
            // on both flanks already holds.
            const agreeAll = (!Object.keys(poles).length || ((typeof SX.sxMapTalkRatingChanges === "function") ? SX.sxMapTalkRatingChanges(recorded, poles).agree : false))
                && (!Object.keys(receptivity).length || ((typeof SX.sxMapTalkRatingChanges === "function") ? SX.sxMapTalkRatingChanges(recordedRec, receptivity).agree : false));
            if (recorded || recordedRec) label = agreeAll ? "Keep" : "Confirm change";
            const recordedApp = (typeof SX.sxMapTalkRecordedAppetites === "function") ? SX.sxMapTalkRecordedAppetites(profileId, topicId) : null;
            const topicReasons = Object.keys(pending.reasons || {}).filter(function (rid) { return pending.reasons[rid] && pending.reasons[rid].topicId === topicId; }).map(function (rid) {
                const w = pending.reasons[rid];
                return { reasonId: rid, text: w.text, weight: w.weight, basis: w.basis, recorded: (typeof SX.sxMapTalkRecordedReasonWeight === "function") ? SX.sxMapTalkRecordedReasonWeight(profileId, topicId, rid) : null };
            });
            text.style.whiteSpace = "pre-line";
            text.textContent = sxOnDeckMovementLines(recorded, recordedRec, recordedApp, pred, topicReasons).join("\n") + (pred.reason ? "\n" + pred.reason : "");
            box.appendChild(text);
            const confirm = document.createElement("button");
            confirm.type = "button";
            confirm.className = "action-btn";
            confirm.setAttribute("data-sx-ondeck-confirm", topicId);
            confirm.textContent = label;
            confirm.addEventListener("click", function () {
                // Re-read the pending at click time: the person may
                // have confirmed or skipped it from the dialog meanwhile.
                const cur = (typeof SX.sxMapTalkPending === "function") ? SX.sxMapTalkPending(profileId) : null;
                if (!cur || !cur.ratings || !cur.ratings[topicId]) { box.remove(); if (typeof sxRenderHotList === "function") sxRenderHotList(); return; }
                let skinType = "stance";
                try { const sk = (typeof SX.sxMapTalkSkin === "function") ? SX.sxMapTalkSkin() : null; if (sk && (sk.id || sk.type)) skinType = sk.id || sk.type; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("03d4-outline-ondeck.js:348", e); }
                if (!SX.sxWritePredictedRating(profileId, topicId, cur.ratings[topicId].poles || {}, skinType, cur.ratings[topicId].receptivity || {}, cur.ratings[topicId].appetites || {})) { confirm.textContent = "Could not record — try again"; return; }
                if (typeof SX.sxMapTalkClearPendingRating === "function") SX.sxMapTalkClearPendingRating(profileId, topicId);
                confirm.disabled = true;
                confirm.textContent = "Recorded";
                if (typeof sxRenderHotList === "function") sxRenderHotList();
            });
            const skip = document.createElement("button");
            skip.type = "button";
            skip.className = "action-btn";
            skip.setAttribute("data-sx-ondeck-skip", topicId);
            skip.textContent = "Skip";
            skip.addEventListener("click", function () {
                if (typeof SX.sxMapTalkClearPendingRating === "function") SX.sxMapTalkClearPendingRating(profileId, topicId);
                if (typeof sxRenderHotList === "function") sxRenderHotList();
            });
            box.appendChild(confirm);
            box.appendChild(skip);
            rowEl.appendChild(box);
        }
        // Map-talk reason weights (2026-12-09, owner ruling: On Deck
        // is the single confirm surface): a pending reason weight for
        // this topic gets its own one-tap confirm on the row, beside
        // the rating prediction. The compare text and button label
        // follow the combine rule, exactly as the rating confirm
        // does ("Keep" when the prediction agrees with what the
        // person already has, "Confirm change" when it differs).
        // Nothing is recorded before the person confirms it.
        function __sxOnDeckAttachReasons(rowEl, profileId, topicId) {
            const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
            if (typeof SX.sxMapTalkPending !== "function") return;
            const pending = SX.sxMapTalkPending(profileId);
            if (!pending || !pending.reasons) return;
            const signed = (typeof SX.sxMapTalkSigned === "function") ? SX.sxMapTalkSigned : function (n) { return (n > 0 ? "+" : "") + String(n); };
            Object.keys(pending.reasons).forEach(function (reasonId) {
                const w = pending.reasons[reasonId];
                if (!w || w.topicId !== topicId) return;
                const recorded = (typeof SX.sxMapTalkRecordedReasonWeight === "function") ? SX.sxMapTalkRecordedReasonWeight(profileId, topicId, reasonId) : null;
                const box = document.createElement("div");
                box.className = "sx-ondeck-reason";
                box.setAttribute("data-sx-ondeck-reason", reasonId);
                box.style.cssText = "grid-column:1 / -1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid #1e293b;border-radius:6px;margin:6px 0;background:#0b1120;";
                const text = document.createElement("span");
                text.style.cssText = "font-size:12px;color:#e2e8f0;flex:1 1 100%;";
                let label = "Confirm";
                if (recorded === null || recorded === undefined) {
                    text.textContent = (w.text || reasonId) + " — " + (w.label || topicId) + " (" + (w.basis || "inferred") + "). Predicted weight: " + signed(w.weight) + ".";
                } else {
                    const cmp = (typeof SX.sxMapTalkReasonChange === "function") ? SX.sxMapTalkReasonChange(recorded, w.weight) : { kind: "change" };
                    text.textContent = (w.text || reasonId) + " — " + (w.label || topicId) + " (" + (w.basis || "inferred") + "). You have: " + signed(recorded) + ". Predicted: " + signed(w.weight) + (cmp.kind === "keep" ? " (same)." : " — change " + signed(recorded) + " → " + signed(w.weight) + ".");
                    label = cmp.kind === "keep" ? "Keep" : "Confirm change";
                }
                box.appendChild(text);
                const confirm = document.createElement("button");
                confirm.type = "button";
                confirm.className = "action-btn";
                confirm.setAttribute("data-sx-ondeck-confirm-reason", reasonId);
                confirm.textContent = label;
                confirm.addEventListener("click", function () {
                    const cur = (typeof SX.sxMapTalkPending === "function") ? SX.sxMapTalkPending(profileId) : null;
                    if (!cur || !cur.reasons || !cur.reasons[reasonId]) { box.remove(); if (typeof sxRenderHotList === "function") sxRenderHotList(); return; }
                    const entry = cur.reasons[reasonId];
                    if (typeof SX.sxWritePredictedReason !== "function" || !SX.sxWritePredictedReason(profileId, { topicId: topicId, reasonId: reasonId, weight: entry.weight, basis: entry.basis })) { confirm.textContent = "Could not record — try again"; return; }
                    if (typeof SX.sxMapTalkClearPendingReason === "function") SX.sxMapTalkClearPendingReason(profileId, reasonId);
                    if (typeof SX.sxRenderPlacardReasons === "function") SX.sxRenderPlacardReasons(topicId);
                    confirm.disabled = true;
                    confirm.textContent = "Recorded";
                    if (typeof sxRenderHotList === "function") sxRenderHotList();
                });
                const skip = document.createElement("button");
                skip.type = "button";
                skip.className = "action-btn";
                skip.setAttribute("data-sx-ondeck-skip-reason", reasonId);
                skip.textContent = "Skip";
                skip.addEventListener("click", function () {
                    if (typeof SX.sxMapTalkClearPendingReason === "function") SX.sxMapTalkClearPendingReason(profileId, reasonId);
                    if (typeof sxRenderHotList === "function") sxRenderHotList();
                });
                box.appendChild(confirm);
                box.appendChild(skip);
                rowEl.appendChild(box);
            });
        }
        // Map-talk annotations (2026-12-11, owner ruling: On Deck is
        // the single confirm surface): a pending annotation for this
        // topic gets its own confirm box on the row, beside the rating
        // prediction and the reason weights. The box previews the
        // annotation with its scope and basis (stated vs inferred),
        // offers an edit field to correct it before confirming, a
        // Share checkbox (default off — private unless the person
        // affirmatively shares it), and Confirm / Skip. Confirm
        // appends the annotation to the topic's notes — never
        // replacing notes already there — and only an explicit
        // confirm records it. Nothing is recorded before the person
        // confirms it.
        function __sxOnDeckAttachAnnotations(rowEl, profileId, topicId) {
            const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
            if (typeof SX.sxMapTalkPending !== "function") return;
            const pending = SX.sxMapTalkPending(profileId);
            if (!pending || !pending.annotations) return;
            const storedText = (typeof SX.sxAnnotationStoredText === "function") ? SX.sxAnnotationStoredText : function (scope, target, text) {
                var t = String(text == null ? "" : text).trim();
                if (scope === "pole" || scope === "reason") return "[" + scope + ":" + String(target || "") + "] " + t;
                return t;
            };
            Object.keys(pending.annotations).forEach(function (scopeKey) {
                const a = pending.annotations[scopeKey];
                if (!a || a.topicId !== topicId) return;
                const scopeLabel = a.scope === "pole" ? ("Pole " + (a.target || "")) : a.scope === "reason" ? ("Reason " + (a.target || "")) : "Topic note";
                let existing = [];
                try {
                    // Notes live on SX.State, not on FlexcapadesStore —
                    // the Store read never worked, so the existing-notes
                    // check silently read nothing.
                    const st = (window.SX && window.SX.State) || null;
                    let all = null;
                    if (st && typeof st.getNotes === "function") all = st.getNotes(profileId) || {};
                    else {
                        const store = window.FlexcapadesStore;
                        if (store && typeof store.getNotes === "function") all = store.getNotes(profileId) || {};
                    }
                    if (all && Array.isArray(all[topicId])) existing = all[topicId].slice();
                } catch (e) { existing = []; }
                const box = document.createElement("div");
                box.className = "sx-ondeck-annotation";
                box.setAttribute("data-sx-ondeck-annotation", scopeKey);
                box.style.cssText = "grid-column:1 / -1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid #1e293b;border-radius:6px;margin:6px 0;background:#0b1120;";
                const text = document.createElement("span");
                text.style.cssText = "font-size:12px;color:#e2e8f0;flex:1 1 100%;";
                let label = "Confirm";
                const alreadyThere = existing.indexOf(a.stored || storedText(a.scope, a.target, a.text)) >= 0;
                if (alreadyThere) {
                    text.textContent = scopeLabel + " (" + (a.basis || "inferred") + "): " + (a.text || "") + " — already on this topic.";
                    label = "Keep";
                } else if (existing.length) {
                    text.textContent = "You have: " + existing.map(function (n) { return "\u201C" + String(n).slice(0, 80) + "\u201D"; }).join("; ") + ". Suggested " + scopeLabel + " (" + (a.basis || "inferred") + "): " + (a.text || "");
                    label = "Add note";
                } else {
                    text.textContent = "Suggested " + scopeLabel + " (" + (a.basis || "inferred") + "): " + (a.text || "");
                }
                box.appendChild(text);
                const edit = document.createElement("input");
                edit.type = "text";
                edit.name = "capades-ondeck-annotation-edit";
                edit.autocomplete = "off";
                edit.maxLength = 255;
                edit.value = a.text || "";
                edit.setAttribute("aria-label", "Edit the suggested " + scopeLabel.toLowerCase());
                edit.setAttribute("data-sx-ondeck-annotation-edit", scopeKey);
                edit.style.cssText = "flex:1 1 100%;font-size:12px;padding:6px;border:1px solid #334155;border-radius:4px;background:#0f172a;color:#e2e8f0;";
                box.appendChild(edit);
                const shareWrap = document.createElement("label");
                shareWrap.style.cssText = "font-size:12px;color:#e2e8f0;display:flex;align-items:center;gap:4px;";
                const share = document.createElement("input");
                share.type = "checkbox";
                share.setAttribute("data-sx-ondeck-annotation-share", scopeKey);
                share.title = "Share only this note with the group (off means this note stays private; other notes on the topic keep their own status)";
                shareWrap.appendChild(share);
                shareWrap.appendChild(document.createTextNode("Share note"));
                box.appendChild(shareWrap);
                const confirm = document.createElement("button");
                confirm.type = "button";
                confirm.className = "action-btn";
                confirm.setAttribute("data-sx-ondeck-confirm-annotation", scopeKey);
                confirm.textContent = label;
                confirm.addEventListener("click", function () {
                    const cur = (typeof SX.sxMapTalkPending === "function") ? SX.sxMapTalkPending(profileId) : null;
                    if (!cur || !cur.annotations || !cur.annotations[scopeKey]) { box.remove(); if (typeof sxRenderHotList === "function") sxRenderHotList(); return; }
                    const entry = cur.annotations[scopeKey];
                    const value = String(edit.value || "").trim();
                    if (!value) { confirm.textContent = "Write something first"; return; }
                    const stored = storedText(entry.scope, entry.target, value);
                    if (stored.length > 255) { confirm.textContent = "Too long — 255 characters max"; return; }
                    // The Share choice travels WITH the write and
                    // applies to this exact string only (privacy fix
                    // 2026-12-11): unchecked stays private even when
                    // another string on the topic is shared, and
                    // checked shares only this string, never the
                    // topic's other strings.
                    if (typeof SX.sxWritePendingAnnotation !== "function" || !SX.sxWritePendingAnnotation(profileId, topicId, stored, share.checked)) { confirm.textContent = "Could not record — try again"; return; }
                    if (typeof SX.sxMapTalkClearPendingAnnotation === "function") SX.sxMapTalkClearPendingAnnotation(profileId, scopeKey);
                    confirm.disabled = true;
                    confirm.textContent = "Recorded";
                    if (typeof sxRenderHotList === "function") sxRenderHotList();
                });
                const skip = document.createElement("button");
                skip.type = "button";
                skip.className = "action-btn";
                skip.setAttribute("data-sx-ondeck-skip-annotation", scopeKey);
                skip.textContent = "Skip";
                skip.addEventListener("click", function () {
                    if (typeof SX.sxMapTalkClearPendingAnnotation === "function") SX.sxMapTalkClearPendingAnnotation(profileId, scopeKey);
                    if (typeof sxRenderHotList === "function") sxRenderHotList();
                });
                box.appendChild(confirm);
                box.appendChild(skip);
                rowEl.appendChild(box);
            });
        }
        function __sxOnDeckMakeSection(e) {
            const t = __sxOnDeckTierOrder.find(([t]) => t === e);
            if (!t) return null;
            const n = document.createElement("details");
            n.className = "outline-branch ondeck-branch", n.dataset.ondeckTier = e, n.open = !0;
            const i = document.createElement("summary"), a = document.createElement("span"), r = document.createElement("span"), o = document.createElement("span");
            a.className = "outline-branch-disclosure", a.textContent = "›", a.setAttribute("aria-hidden", "true"), 
            r.className = "outline-branch-title", r.textContent = t[1], o.className = "outline-branch-count", 
            o.textContent = "0", i.append(a, r, o), n.append(i);
            const s = document.createElement("div");
            s.className = "outline-rows", n.append(s), n.addEventListener("toggle", () => __sxOnDeckPrune(n, e));
            const l = __sxOnDeckTierOrder.findIndex(([t]) => t === e);
            let c = null;
            Ro.querySelectorAll(".ondeck-branch[data-ondeck-tier]").forEach(e => {
                if (c) return;
                __sxOnDeckTierOrder.findIndex(([t]) => t === e.dataset.ondeckTier) > l && (c = e);
            });
            const d = c || Ro.querySelector(".ondeck-unresolved") || Ro.querySelector(".ondeck-empty");
            return d ? Ro.insertBefore(n, d) : (Ro.append(n), n);
        }
        function __sxOnDeckPlaceRow(e, t, n, i) {
            const a = i.get(e);
            if (!a) return;
            const r = Ro.querySelector(`.ondeck-branch[data-ondeck-tier="${t}"]`) || __sxOnDeckMakeSection(t);
            if (!r) return;
            const o = r.querySelector(".outline-rows"), s = sxBuildOutlineRow(Object.assign({}, a, { showBreadcrumb: true }), Go), l = n[t], c = l.indexOf(e);
            if ("inferred" === t) { __sxOnDeckAttachPrediction(s, Go, e); __sxOnDeckAttachReasons(s, Go, e); __sxOnDeckAttachAnnotations(s, Go, e); }
            let d = null;
            o.querySelectorAll(".outline-row[data-outline-id]").forEach(e => {
                d || l.indexOf(e.dataset.outlineId) > c && (d = e);
            }), d ? o.insertBefore(s, d) : o.append(s);
            const u = r.querySelector(".outline-branch-count");
            u && (u.textContent = String(o.querySelectorAll(".outline-row[data-outline-id]").length));
        }
        function __sxOnDeckPrune(e, t) {
            if (!window.SX.sxOnDeck || !Go) return;
            if (!e.open) return void __sxOnDeckCollapsed.add(t);
            if (!__sxOnDeckCollapsed.delete(t)) return;
            const n = window.SX.sxOnDeckMembers(Go), i = window.SX.sxOnDeckIndex(Go), a = e => {
                for (const [t] of __sxOnDeckTierOrder) if (n[t].includes(e)) return t;
                return null;
            };
            Array.from(e.querySelectorAll(".outline-row[data-outline-id]")).forEach(e => {
                const r = e.dataset.outlineId;
                if (__sxOnDeckTouched.get(r) !== t) return;
                __sxOnDeckTouched.delete(r);
                const o = a(r);
                o === t || (e.remove(), o && __sxOnDeckPlaceRow(r, o, n, i));
            });
            const r = e.querySelector(".outline-branch-count");
            r && (r.textContent = String(e.querySelectorAll(".outline-row[data-outline-id]").length));
        }
        // On Deck unresolved queue (E4b): entries an import parked on
        // profile.droppedKeys because their keys matched no current
        // topic. They are not On Deck members and never count toward
        // the header's "N topics on deck" total — this section carries
        // its own count and offers hand placement onto a real catalog
        // topic, writing the parked value into the entry's own section.
        const __sxParkedSectionNames = {
            annotations: "annotations",
            fantasyOnly: "fantasy-only list",
            alreadyTried: "already-tried list",
            ratingSources: "rating sources",
            notes: "notes",
            importAttention: "import attention"
        };
        function __sxParkedGuess(rec) {
            if (rec && "string" == typeof rec.label && rec.label) return rec.label;
            const key = String(rec && rec.key || ""), parts = key.replace(/^topic-/, "").split("-").filter(Boolean), tail = parts.length > 2 ? parts.slice(2) : parts;
            return tail.join(" ") || key;
        }
        function __sxPlaceParked(profileId, rec, topicId) {
            if (!profileId || !vt[profileId] || !rec || !topicLabelById[topicId]) return !1;
            const value = rec.value, clone = v => v && "object" == typeof v ? JSON.parse(JSON.stringify(v)) : v;
            if ("ratings" === rec.section) vt[profileId][topicId] = clone(value); else if ("alreadyTried" === rec.section) (et[profileId] || (et[profileId] = {}))[topicId] = !0; else if ("annotations" === rec.section) (Qe[profileId] || (Qe[profileId] = {}))[topicId] = value; else if ("fantasyOnly" === rec.section) (Je[profileId] || (Je[profileId] = {}))[topicId] = value; else if ("ratingSources" === rec.section) Object.entries(clone(value) || {}).forEach(([flank, src]) => sxSetFlankSource(profileId, topicId, flank, src)); else if ("notes" === rec.section) {
                // A parked note record carries no sharing state, so
                // placement fails closed: the placed strings start
                // private and never inherit whatever sharing the
                // target topic already had (privacy fix 2026-12-11).
                (tt[profileId] || (tt[profileId] = {}))[topicId] = clone(value);
                if (typeof sxSetNoteShared === "function") sxSetNoteShared(profileId, topicId, false);
            } else if ("importAttention" === rec.section) (cn[profileId] || (cn[profileId] = new Set)).add(topicId); else return !1;
            const store = droppedKeyRecords[profileId] || [];
            return droppedKeyRecords[profileId] = store.filter(e => e !== rec), sxTouchProfile(profileId), !0;
        }

        // Movement log (2026-12-14): review-after for auto-applied
        // receipts. Each batch shows before -> after per item with
        // basis, one-tap undo per item and for the whole batch.
        function __sxMovementLogSection(profileId) {
            const SX = (typeof window !== "undefined") ? (window.SX || {}) : {};
            if (typeof SX.sxMovementLog !== "function") return null;
            const batches = SX.sxMovementLog(profileId) || [];
            if (!batches.length) return null;
            const section = document.createElement("section");
            section.className = "sx-ondeck-movement-log";
            section.id = "sxOnDeckMovementLog";
            section.setAttribute("aria-label", "Movement log");
            const head = document.createElement("h3");
            head.textContent = "Movement log — applied from receipts (undo anything)";
            section.appendChild(head);
            const signed = n => (typeof n === "number" ? (n > 0 ? "+" : "") + n : "new");
            batches.forEach(batch => {
                const box = document.createElement("div");
                box.className = "sx-movement-batch";
                box.setAttribute("data-sx-movement-batch", batch.id);
                const live = batch.items.filter(it => !it.undone).length;
                const title = document.createElement("p");
                title.textContent = "Receipt applied " + String(batch.at || "").slice(0, 16).replace("T", " ") + " — " + batch.items.length + " item" + (batch.items.length === 1 ? "" : "s") + (live < batch.items.length ? " (" + (batch.items.length - live) + " undone)" : "");
                box.appendChild(title);
                if (live) {
                    const undoAll = document.createElement("button");
                    undoAll.type = "button"; undoAll.className = "action-btn";
                    undoAll.setAttribute("data-sx-undo-batch", batch.id);
                    undoAll.textContent = "Undo whole batch";
                    undoAll.addEventListener("click", function () {
                        if (typeof SX.sxUndoMovementBatch === "function") SX.sxUndoMovementBatch(profileId, batch.id);
                        if (typeof sxRenderHotList === "function") sxRenderHotList();
                    });
                    box.appendChild(undoAll);
                }
                batch.items.forEach((item, idx) => {
                    const row = document.createElement("div");
                    row.className = "sx-movement-item";
                    row.setAttribute("data-sx-movement-item", item.topicId);
                    const text = document.createElement("span");
                    let line = "";
                    if (item.kind === "rating") {
                        const moves = [];
                        const flank = (name, beforeMap, afterMap) => {
                            Object.keys(afterMap || {}).forEach(k => {
                                const from = beforeMap && typeof beforeMap[k] === "number" ? beforeMap[k] : null;
                                moves.push(name + " " + k + ": " + signed(from) + " \u2192 " + signed(afterMap[k]));
                            });
                        };
                        flank("Advocacy", item.before && item.before.poles, item.after && item.after.poles);
                        flank("Receptivity", item.before && item.before.receptivity, item.after && item.after.receptivity);
                        line = item.label + " (" + item.basis + "): " + moves.join("; ") + (item.reason ? " — " + item.reason : "");
                    } else if (item.kind === "reason") {
                        line = item.label + " reason (" + item.basis + "): " + item.text + " " + signed(item.before) + " \u2192 " + signed(item.after);
                    } else if (item.kind === "annotation") {
                        line = item.label + " note (" + item.basis + "): " + item.text;
                    } else if (item.kind === "future-question") {
                        line = item.label + " future question: " + item.text;
                    }
                    text.textContent = line + (item.undone ? " (undone)" : "");
                    row.appendChild(text);
                    if (!item.undone) {
                        const undo = document.createElement("button");
                        undo.type = "button"; undo.className = "action-btn";
                        undo.setAttribute("data-sx-undo-item", item.topicId);
                        undo.textContent = "Undo";
                        undo.addEventListener("click", function () {
                            if (typeof SX.sxUndoMovementItem === "function") SX.sxUndoMovementItem(profileId, batch.id, idx);
                            if (typeof sxRenderHotList === "function") sxRenderHotList();
                        });
                        row.appendChild(undo);
                    }
                    box.appendChild(row);
                });
                section.appendChild(box);
            });
            return section;
        }
        function __sxRenderOnDeck(e) {
            const t = window.SX.sxOnDeckMembers(e), n = window.SX.sxOnDeckIndex(e), i = document.getElementById("outlineShowOnDeck");
            i && (i.checked = !0), sxRenderOutlineProfileTabs(e), Ro.replaceChildren();
            Ro.append(__sxOnDeckPastebackPanel());
            const __mlog = __sxMovementLogSection(e);
            if (__mlog) Ro.append(__mlog);
            __sxOnDeckCollapsed.clear();
            let r = 0;
            __sxOnDeckTierOrder.forEach(([e, i]) => {
                const o = t[e].filter(n => {
                    const t = __sxOnDeckTouched.get(n);
                    return !t || t === e;
                });
                __sxOnDeckTouched.forEach((t, n) => {
                    t === e && !o.includes(n) && o.push(n);
                });
                if (!o.length) return;
                r += o.length;
                const s = document.createElement("details");
                s.className = "outline-branch ondeck-branch", s.dataset.ondeckTier = e, s.open = !0;
                const l = document.createElement("summary"), c = document.createElement("span"), d = document.createElement("span"), u = document.createElement("span");
                c.className = "outline-branch-disclosure", c.textContent = "›", c.setAttribute("aria-hidden", "true"), 
                d.className = "outline-branch-title", d.textContent = i, u.className = "outline-branch-count", 
                u.textContent = String(o.length), l.append(c, d, u), s.append(l);
                const p = document.createElement("div");
                const tierKey = e;
                p.className = "outline-rows", o.forEach(e => {
                    const t = n.get(e);
                    if (!t) return;
                    const rowEl = sxBuildOutlineRow(Object.assign({}, t, { showBreadcrumb: true }), Go);
                    if (rowEl && "inferred" === tierKey) { __sxOnDeckAttachPrediction(rowEl, Go, e); __sxOnDeckAttachReasons(rowEl, Go, e); __sxOnDeckAttachAnnotations(rowEl, Go, e); }
                    p.append(rowEl);
                }), s.append(p), s.addEventListener("toggle", () => __sxOnDeckPrune(s, e)), Ro.append(s);
            });
            const parkedEntries = (droppedKeyRecords[e] || []).filter(rec => rec && "string" == typeof rec.key && rec.key);
            if (parkedEntries.length) {
                const s = document.createElement("details");
                s.className = "outline-branch ondeck-branch ondeck-unresolved", s.open = !0;
                const l = document.createElement("summary"), c = document.createElement("span"), d = document.createElement("span"), u = document.createElement("span");
                c.className = "outline-branch-disclosure", c.textContent = "›", c.setAttribute("aria-hidden", "true"), 
                d.className = "outline-branch-title", d.textContent = "Unresolved imports", u.className = "outline-branch-count", 
                u.textContent = String(parkedEntries.length), l.append(c, d, u), s.append(l);
                const intro = document.createElement("p");
                intro.className = "ondeck-unresolved-intro", intro.textContent = "These came in with an import and match no current topic. Place each one by hand onto the topic it belongs to, and it lands with its imported value.", 
                s.append(intro);
                const p = document.createElement("div");
                p.className = "ondeck-unresolved-rows";
                const topicOptions = Object.keys(topicLabelById).map(id => ({
                    id: id,
                    label: topicLabelById[id]
                })).sort((a, b) => a.label.localeCompare(b.label));
                parkedEntries.forEach(rec => {
                    const row = document.createElement("div");
                    row.className = "ondeck-unresolved-row";
                    const info = document.createElement("div");
                    info.className = "ondeck-unresolved-info";
                    const label = document.createElement("span");
                    label.className = "ondeck-unresolved-label", label.textContent = __sxParkedGuess(rec);
                    const keyLine = document.createElement("span");
                    keyLine.className = "ondeck-unresolved-key", keyLine.textContent = rec.section && "ratings" !== rec.section ? `${rec.key} · from ${__sxParkedSectionNames[rec.section] || rec.section}` : rec.key, 
                    info.append(label, keyLine);
                    const picker = document.createElement("select");
                    picker.className = "ondeck-unresolved-select", picker.setAttribute("aria-label", `Place “${__sxParkedGuess(rec)}” (${rec.key}) on a topic`);
                    const placeholder = document.createElement("option");
                    placeholder.value = "", placeholder.textContent = "Choose a topic…", picker.append(placeholder), topicOptions.forEach(o => {
                        const opt = document.createElement("option");
                        opt.value = o.id, opt.textContent = o.label, picker.append(opt);
                    });
                    const apply = document.createElement("button");
                    apply.type = "button", apply.className = "action-btn ondeck-unresolved-apply", apply.textContent = "Place it", apply.addEventListener("click", () => {
                        const topicId = picker.value;
                        if (!topicId) return void picker.focus();
                        __sxPlaceParked(e, rec, topicId) && (row.remove(), u.textContent = String((droppedKeyRecords[e] || []).length), 
                        (droppedKeyRecords[e] || []).length || s.remove(), sxRefreshHotListStatus());
                    }), row.append(info, picker, apply), p.append(row);
                }), s.append(p), Ro.append(s);
            }
            if (!r && !parkedEntries.length && !__mlog) {
                const e = document.createElement("p");
                e.className = "ondeck-empty", e.textContent = "Nothing on deck yet — paste a receipt above and it applies here, with a movement log and undo.", 
                Ro.append(e);
            }
        }
        document.getElementById("outlineShowOnDeck")?.addEventListener("change", e => {
            window.SX.sxOnDeck = Boolean(e.target.checked), e.target.checked || (__sxOnDeckTouched.clear(), __sxOnDeckCollapsed.clear()), sxRenderHotList();
        });
        Ro.addEventListener("input", e => {
            if (!window.SX.sxOnDeck || !Go) return;
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (t) {
                const n = getOutlineRow(t);
                n && __sxOnDeckMarkTouched(n);
            }
        });
        Ro.addEventListener("click", e => {
            if (!window.SX.sxOnDeck || !Go) return;
            const t = __sxClosestAction(e.target, "outlineMarkFlag");
            if (t) {
                const n = getOutlineRow(t);
                n && __sxOnDeckMarkTouched(n);
            }
        });
        Ro.addEventListener("keydown", e => {
            if (!window.SX.sxOnDeck || !Go) return;
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (t && ("Delete" === e.key || "Backspace" === e.key)) {
                const n = getOutlineRow(t);
                n && __sxOnDeckMarkTouched(n);
            }
        });
        window.addEventListener("pointerup", e => {
            if (!window.SX.sxOnDeck || !Go) return;
            const t = __sxClosestAction(e.target, "outlineDirection");
            if (t) {
                const n = getOutlineRow(t);
                n && __sxOnDeckMarkTouched(n);
            }
        });
