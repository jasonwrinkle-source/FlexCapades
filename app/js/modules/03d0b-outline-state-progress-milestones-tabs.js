        function sxComputePhaseProgress(profileId) {
            const guided = sxComputeGuidedLadder();
            const total = guided.totalTopics || 0;
            let totalRated = 0;
            let honestCount = 0;
            let hitIncomplete = false;
            let currentPhase = null;
            const phaseStats = guided.phases.map(p => {
                let done = 0;
                for (let i = 0; i < p.ids.length; i++) {
                    if (profileId && sxIsOutlineRated(p.ids[i], profileId)) done++;
                }
                totalRated += done;
                const complete = p.ids.length > 0 && done >= p.ids.length;
                if (!hitIncomplete) {
                    honestCount += done;
                    if (!complete) {
                        hitIncomplete = true;
                        currentPhase = Object.assign({}, p, { done: done, total: p.ids.length, complete: false });
                    }
                }
                return Object.assign({}, p, { done: done, total: p.ids.length, complete: complete });
            });
            return {
                phases: phaseStats,
                currentPhase: currentPhase,
                allComplete: total > 0 && totalRated >= total,
                honestCount: honestCount,
                totalRated: totalRated,
                totalTopics: total,
                honestPct: total > 0 ? Math.min(100, (100 * honestCount) / total) : 0,
                rawPct: total > 0 ? Math.min(100, (100 * totalRated) / total) : 0
            };
        }
        window.SX.SX_GUIDED_LADDER = sxComputeGuidedLadder;
        window.SX.SX_PHASE_PROGRESS = sxComputePhaseProgress;
        function sxOutlineTimerSeconds() {
            return Math.max(0, Math.floor((Yo + (Vo ? Date.now() - Vo : 0)) / 1e3));
        }
        function sxSyncTimerPauseButton() {
            Ho.classList.toggle("is-paused", Zo), Ho.setAttribute("aria-label", Zo ? "Resume elapsed timer" : "Pause elapsed timer"), 
            Ho.title = Zo ? "Resume timer" : "Pause timer";
        }
        function sxEnsureOutlineAudio() {
            if (!es) try {
                const e = window.AudioContext || window.webkitAudioContext;
                if (!e) return;
                es = new e, "suspended" === es.state && es.resume().catch((e) => { window.SX.sxErrLog("audio-context", e); });
            } catch (e) {
                es = null;
            }
        }
        function sxStopConfettiFrame() {
            ts && cancelAnimationFrame(ts), ts = 0;
        }
        function sxDismissCompletion() {
            t.clear(ns), ns = 0, sxStopConfettiFrame(), sxCloseModalDialog(Eg), milestoneProfileId = null, milestoneValue = 0;
        }
        // Milestone dialogs (core map / deeper map / completion) show
        // ONCE EVER per profile+skin, persisted in localStorage — not
        // once per session. The in-memory Map alone forgot on reload,
        // so Jason got both boxes every session (2026-12-13). A silent
        // baseline is seeded on first observation each session:
        // milestones already achieved before we looked are marked shown
        // without popping; only a genuine crossing after that shows.
        const MILESTONE_SHOWN_KEY = "sx_milestone_shown_v1", milestoneBaselineSeeded = new Set;
        function milestoneKey(e) {
            const skin = (typeof vt !== "undefined" && vt[e] && vt[e].skin) || window.SX.SX_ACTIVE_SKIN || window.SX.SX_SKIN_PREFIX || location.hostname;
            return String(skin) + "|" + String(e);
        }
        function milestonePersisted() {
            try {
                const raw = SexcapadesRuntime.Storage.local.get(MILESTONE_SHOWN_KEY), parsed = raw && JSON.parse(raw);
                return parsed && "object" == typeof parsed ? parsed : {};
            } catch (err) { return {}; }
        }
        function milestoneWasShown(e, t) {
            const key = milestoneKey(e);
            if (milestoneShownByProfile.get(key)?.has(t)) return !0;
            const shown = milestonePersisted()[key];
            return Array.isArray(shown) && shown.includes(t);
        }
        function markMilestoneShown(e, t) {
            const key = milestoneKey(e);
            milestoneShownByProfile.has(key) || milestoneShownByProfile.set(key, new Set), milestoneShownByProfile.get(key).add(t);
            try {
                const all = milestonePersisted(), shown = Array.isArray(all[key]) ? all[key] : [];
                shown.includes(t) || shown.push(t), all[key] = shown, SexcapadesRuntime.Storage.local.set(MILESTONE_SHOWN_KEY, JSON.stringify(all));
            } catch (err) { window.SX.sxErrLog && window.SX.sxErrLog("milestone-shown-save", err); }
        }
        function sxSeedMilestoneBaseline(e) {
            if (!e) return;
            const key = milestoneKey(e);
            if (milestoneBaselineSeeded.has(key)) return;
            milestoneBaselineSeeded.add(key);
            const prog = sxComputePhaseProgress(e);
            prog.phases.forEach(p => {
                (p.key === "core" || p.key === "deeper") && p.complete && markMilestoneShown(e, p.cumEnd);
            });
            prog.allComplete && prog.totalTopics > 0 && (markMilestoneShown(e, prog.totalTopics), markMilestoneShown(e, 403));
        }
        window.SX.sxSeedMilestoneBaseline = sxSeedMilestoneBaseline;
        function closeMilestoneCelebration() {
            sxCloseModalDialog(milestoneDialog), milestoneProfileId = null, milestoneValue = 0;
        }
        function showMilestoneCelebration(t, n, phaseMeta = null) {
            if (!t || milestoneWasShown(t, n)) return;
            const guided = sxComputeGuidedLadder();
            const fullTotal = guided.totalTopics || 403;
            if (n >= fullTotal) return void sxShowCompletionCelebration(t);
            if (milestoneDialog.open || Eg.open) return;
            markMilestoneShown(t, n), milestoneProfileId = t, milestoneValue = n;
            if (phaseMeta && phaseMeta.key === "core") {
                milestoneTitle.textContent = `Core map ready (${n} topics)`;
                milestoneMessage.textContent = "You’ve covered every category with its sharpest fault lines — your archetype projection is accurate and your map is ready to compare with a partner.";
            } else if (phaseMeta && phaseMeta.key === "deeper") {
                milestoneTitle.textContent = `Deeper map reached (${n} topics)`;
                milestoneMessage.textContent = "Your hypermap now captures secondary preferences across every category — ideal for Scribe, Setter, or partner comparisons.";
            } else {
                milestoneTitle.textContent = `${n} topics rated`;
                milestoneMessage.textContent = "Your hypermap has enough detail to be useful now. You can keep building it or put it to work.";
            }
            sxOpenModalDialog(milestoneDialog), requestAnimationFrame(() => milestoneContinue.focus({
                preventScroll: !0
            }));
        }
        function checkMilestoneTransition(e, t) {
            if (!e || !Number.isFinite(t)) return;
            const prog = sxComputePhaseProgress(e);
            if (prog.totalRated <= t) return;
            if (!milestoneBaselineSeeded.has(milestoneKey(e))) {
                // First observation is after a rating change (no Hot List
                // baseline yet): only a count crossing the milestone
                // threshold is a genuine new crossing. Anything already
                // complete beyond the threshold is seeded silently.
                milestoneBaselineSeeded.add(milestoneKey(e));
                let genuine = null;
                prog.phases.forEach(p => {
                    if ((p.key === "core" || p.key === "deeper") && p.complete && !milestoneWasShown(e, p.cumEnd)) {
                        if (t < p.cumEnd && prog.totalRated >= p.cumEnd && !genuine) genuine = p;
                        else markMilestoneShown(e, p.cumEnd);
                    }
                });
                if (prog.allComplete && prog.totalTopics > 0 && !milestoneWasShown(e, prog.totalTopics) && !(t < prog.totalTopics)) {
                    markMilestoneShown(e, prog.totalTopics), markMilestoneShown(e, 403);
                }
                if (genuine) return void showMilestoneCelebration(e, genuine.cumEnd, genuine);
                if (!(prog.allComplete && t < prog.totalTopics)) return;
            }
            for (let i = 0; i < prog.phases.length; i++) {
                const p = prog.phases[i];
                if ((p.key === "core" || p.key === "deeper") && p.complete && !milestoneWasShown(e, p.cumEnd)) {
                    showMilestoneCelebration(e, p.cumEnd, p);
                    return;
                }
            }
            if (prog.allComplete && prog.totalTopics > 0 && !milestoneWasShown(e, prog.totalTopics)) {
                sxShowCompletionCelebration(e);
            }
        }
        function openMilestoneDestination(e) {
            const t = milestoneProfileId;
            milestoneDialog.open ? closeMilestoneCelebration() : Eg.open && sxDismissCompletion(), Do.open && sxCloseHotList(!1);
            requestAnimationFrame(() => {
                const n = t => {
                    if (!t || !vt[t]) return;
                    if ("export" === e) return void sxOpenProfileExport(t);
                    if ("import" === e) return t !== Mt && sxLoadProfileMap(t), void sxOpenProfileImport();
                    if ("scribe" === e) return t !== Mt && sxLoadProfileMap(t), void (document.getElementById("scribeTab") ? document.getElementById("scribeTab").click() : (sxClearScribeReady(), sxEnterScribeCast()));
                    t !== Mt && sxLoadProfileMap(t);
                    const n = Object.keys(vt).filter(e => e !== t), i = tl.querySelector("[data-add-profile]");
                    if (!n.length) return i && (sxCloseLoadMenu(), sxCloseAddMenu(), sxCloseSampleSubmenus(), sxToggleAddProfileMenu(i)), void sxShowStatusToast("Add or import your partner’s profile, then hold its tab to compare.");
                    sxSel(null, "clear"), sxToggleCompareProfile(t);
                    const a = tl.querySelector(`button[data-view]:not([data-view="${CSS.escape(t)}"])`);
                    a && a.focus({
                        preventScroll: !0
                    }), sxShowStatusToast("Choose a partner: hold their profile tab — or Ctrl+click on a computer.");
                };
                t === Et || !vt[t] ? (Vy = n, sxOpenProfileDetails(null)) : n(t);
            });
        }
        function sxShowCompletionCelebration(t = Go || sxActiveProfileId()) {
            if (!t || milestoneWasShown(t, 403) && !Eg.open) return;
            markMilestoneShown(t, 403), milestoneProfileId = t, milestoneValue = 403;
            if (!Eg.open) {
                Cg.textContent = "Over 400 topics rated.", Ag.dataset.submitted = "false", sxOpenModalDialog(Eg), 
                function() {
                    sxStopConfettiFrame();
                    const e = Mg.getBoundingClientRect();
                    if (!e.width || !e.height) return;
                    const t = Math.min(2, window.devicePixelRatio || 1), n = e.width, i = e.height, a = Mg.getContext("2d");
                    Mg.width = Math.round(n * t), Mg.height = Math.round(i * t), a.setTransform(t, 0, 0, t, 0, 0);
                    const r = [ "#63c796", "#63c2c8", "#d7bd55", "#e4ac5f", "#e06f6a", "#eff2ec" ];
                    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                        a.clearRect(0, 0, n, i);
                        for (let e = 0; e < 44; e++) {
                            const t = e % 2 == 0, o = t ? e % 4 == 0 ? 10 + 75 * Math.random() : n - 85 + 75 * Math.random() : Math.random() * n, s = t ? Math.random() * i : 10 + 55 * Math.random();
                            a.fillStyle = r[e % r.length], a.save(), a.translate(o, s), a.rotate(.77 * e % Math.PI), 
                            a.fillRect(-3, -1.5, 6, 3), a.restore();
                        }
                        return;
                    }
                    const o = Array.from({
                        length: 96
                    }, (e, t) => ({
                        x: .5 * n + 46 * (Math.random() - .5),
                        y: .64 * i + 18 * (Math.random() - .5),
                        vx: 8.8 * (Math.random() - .5),
                        vy: -5.4 - 7.2 * Math.random(),
                        gravity: .13 + .07 * Math.random(),
                        spin: .28 * (Math.random() - .5),
                        angle: Math.random() * Math.PI,
                        w: 4 + 5 * Math.random(),
                        h: 2 + 4 * Math.random(),
                        color: r[t % r.length]
                    })), s = performance.now(), l = e => {
                        const t = e - s;
                        a.clearRect(0, 0, n, i), o.forEach(e => {
                            e.x += e.vx, e.y += e.vy, e.vy += e.gravity, e.vx *= .992, e.angle += e.spin, a.save(), 
                            a.globalAlpha = sxClampUnit((2500 - t) / 450), a.translate(e.x, e.y), a.rotate(e.angle), a.fillStyle = e.color, 
                            a.fillRect(-e.w / 2, -e.h / 2, e.w, e.h), a.restore();
                        }), ts = t < 2500 && Eg.open ? requestAnimationFrame(l) : 0;
                    };
                    ts = requestAnimationFrame(l);
                }(), function() {
                    const e = es;
                    if (e && "closed" !== e.state) try {
                        const t = e.currentTime + .025, n = e.createGain();
                        n.gain.setValueAtTime(1e-4, t), n.gain.exponentialRampToValueAtTime(.2, t + .035), 
                        n.gain.exponentialRampToValueAtTime(1e-4, t + 1.05), n.connect(e.destination), [ [ 523.25, 0 ], [ 659.25, .13 ], [ 783.99, .26 ], [ 1046.5, .43 ] ].forEach(([i, a], r) => {
                            const o = e.createOscillator(), s = e.createGain(), l = t + a, c = l + (3 === r ? .52 : .3);
                            o.type = 3 === r ? "sine" : "triangle", o.frequency.setValueAtTime(i, l), s.gain.setValueAtTime(1e-4, l), 
                            s.gain.exponentialRampToValueAtTime(3 === r ? .72 : .52, l + .025), s.gain.exponentialRampToValueAtTime(1e-4, c), 
                            o.connect(s), s.connect(n), o.start(l), o.stop(c + .03);
                        });
                    } catch (e) { window.SX.sxErrLog("audio-blip", e); }
                }(), requestAnimationFrame(() => e.byId("dismissCompletionCelebration").focus({
                    preventScroll: !0
                }));
                try {
                    sxSendSessionStats();
                } catch (e) { window.SX.sxErrLog("audio-blip", e); }
            }
        }
        function sxSendSessionStats() {
            try {
                var t = Go;
                if (!t) return;
                var n = 0;
                try {
                    n = sxOutlineRatedCounts(t).rated || 0;
                } catch (e) { window.SX.sxErrLog("storage", e); }
                var i = 0;
                try {
                    i = sxOutlineTimerSeconds();
                } catch (e) { window.SX.sxErrLog("storage", e); }
                if (n <= 0 && i < 10) return;
                var a = "";
                try {
                    a = sxAnonUuid();
                } catch (e) { window.SX.sxErrLog("storage", e); }
                if (!a) return;
                /* Send gate above unchanged (something rated, or 10+
                   seconds elapsed). The POST goes through the shared
                   analytics path (sxSendAnalytics) with this sender's
                   legacy dedup key, so the hostname guard and the dedup
                   live there and the sent marker is written only on
                   success — a failed send can retry on a later call
                   instead of being lost for the session. */
                sxSendAnalytics({
                    action: "event",
                    uuid: a,
                    event_type: "session_stats",
                    elapsed_seconds: i,
                    topic_count: n
                }, "sexcapades_session_stats");
            } catch (e) { window.SX.sxErrLog("analytics-beacon", e); }
        }
        function sxQueueCompletionCheck() {
            t.clear(ns), ns = t.setTimeout(() => {
                if (ns = 0, !Go || !vt[Go]) return;
                const e = sxOutlineRatedCounts(Go);
                e.total > 0 && e.rated === e.total && sxShowCompletionCelebration();
            }, 160);
        }
        // Status toast (relocated from the 06c converter-pipeline parts,
        // refactor A2, 2026-11-29): core modules across the bundle show
        // toasts, so the toast pair lives in the core bundle now that
        // the converter pipeline ships in the lazy importer pack. It
        // sits inside the app IIFE, where the runtime destructure
        // (e = DOM, t = TimerManager, from 02a) is in scope.
        var Xx;
        function sxClearStatusToast() {
            const n = e.byId("toast"), i = e.byId("toastMessage");
            t.clear(Xx), n.classList.remove("show", "is-persistent"), n.removeAttribute("data-tone"),
            n.setAttribute("role", "status"), i.textContent = "";
        }
        function sxShowStatusToast(n, i = {}) {
            const a = e.byId("toast"), r = e.byId("toastMessage"), o = !0 === i.persistent || "error" === i.tone;
            r.textContent = n, a.classList.toggle("is-persistent", o), i.tone ? a.dataset.tone = i.tone : a.removeAttribute("data-tone"),
            a.setAttribute("role", "error" === i.tone ? "alert" : "status"), a.classList.add("show"),
            t.clear(Xx), o || (Xx = t.setTimeout(() => a.classList.remove("show"), i.duration || 1800));
        }
        if (e.byId("toastDismiss")) e.byId("toastDismiss").addEventListener("click", sxClearStatusToast);
        // Prompt auto-copy (2026-12-14, Jason): hitting a button
        // that generates a prompt also copies it to the clipboard,
        // in addition to whatever else the button does. Callers
        // gate on the click being the person's own (isTrusted), so
        // programmatic prompt builds (BYOK generation clicking
        // Prompt for itself) never clobber the clipboard. Success
        // toasts; failure opens the fallback disclosure (when the
        // surface has one), selects the text, and says so plainly.
        async function sxAutoCopyPrompt(text, opts) {
            opts = opts || {};
            const label = opts.label || "Prompt";
            if (!text) return false;
            let ok = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                    ok = true;
                }
            } catch (_) { ok = false; }
            if (!ok) {
                const ta = opts.textarea || null;
                if (opts.disclosure) opts.disclosure.open = true;
                try {
                    if (ta) { ta.focus(); ta.select(); ok = document.execCommand("copy"); }
                } catch (_) { ok = false; }
            }
            if (ok) {
                sxShowStatusToast(label + " copied to clipboard.");
                if (opts.statusEl) opts.statusEl.textContent = label + " copied to clipboard.";
                if (opts.copyBtn) {
                    const btn = opts.copyBtn, prev = btn.textContent;
                    btn.textContent = "Copied";
                    t.setTimeout(() => { btn.textContent = prev; }, 1600);
                }
            } else {
                if (opts.disclosure) opts.disclosure.open = true;
                if (opts.textarea) { try { opts.textarea.focus(); opts.textarea.select(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("03d0-outline-state.js:870", _); } }
                sxShowStatusToast("Clipboard blocked — " + label.toLowerCase() + " is shown below; copy it manually.", { tone: "error" });
                if (opts.statusEl) opts.statusEl.textContent = "Clipboard blocked — copy the " + label.toLowerCase() + " manually.";
            }
            return ok;
        }
        window.SX.sxAutoCopyPrompt = sxAutoCopyPrompt;
        // Simple Hot List profile tabs + shared display order
        // (2026-12-13, Jason): name-only tabs in the titlebar region
        // that showed the current profile; click flips the active
        // profile (sxLoadProfileMap re-opens the list for them).
        // Reorder is DISPLAY order only, persisted separately and
        // shared by HyperMap tabs and Hot List tabs. It never
        // touches vt key order or the selection set (en): scoring
        // order, pair direction (profiles[0] vs [1]), participant
        // resolution, and cast subject all keep their own order.
        const SX_PROFILE_TAB_ORDER_KEY = "sx_profile_tab_order_v1";
        function sxProfileTabOrderStored() {
            try { const v = JSON.parse(SexcapadesRuntime.Storage.local.get(SX_PROFILE_TAB_ORDER_KEY) || "[]"); return Array.isArray(v) ? v.filter(x => "string" == typeof x) : []; } catch (_) { return []; }
        }
        function sxProfileDisplayOrderIds(ids) {
            const stored = sxProfileTabOrderStored(), set = new Set(ids);
            return stored.filter(id => set.has(id)).concat(ids.filter(id => !stored.includes(id)));
        }
        function sxSaveProfileTabOrder(ids) {
            try { SexcapadesRuntime.Storage.local.set(SX_PROFILE_TAB_ORDER_KEY, JSON.stringify(ids)); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("03d0-outline-state.js:895", _); }
        }
        function sxMoveProfileTab(id, targetId) {
            const cur = window.SX.SX_ACTIVE_SKIN || null;
            const ids = sxProfileDisplayOrderIds(Object.keys(vt).filter(e => Boolean(wt[e]) && (!profileSkins[e] || !cur || profileSkins[e] === cur)));
            const from = ids.indexOf(id), to = ids.indexOf(targetId);
            if (from < 0 || to < 0 || from === to) return;
            const beforeHostId = ids[0];
            ids.splice(to, 0, ids.splice(from, 1)[0]);
            // Preserve stored ids for other skins after this skin's order.
            const rest = sxProfileTabOrderStored().filter(x => !ids.includes(x));
            sxSaveProfileTabOrder(ids.concat(rest));
            /* Top is Host, and the host profile is the recording
               profile (Jason, 2026-12-18): a drag that changes the
               top profile — dragging someone to the top, or dragging
               the Host away from it — hands Host to the new top and
               activates them. Without this, the old active profile
               stayed recording while no longer on top, and the next
               Stager render dragged them back to the top, so the
               reorder visibly snapped back within a second. A drag
               that leaves the top alone changes order only; clicking
               a profile never reorders (see Stager render). */
            if (ids[0] && ids[0] !== beforeHostId && ids[0] !== Mt &&
                "function" == typeof sxActivateProfile) {
                sxActivateProfile(ids[0]);
                if ("function" == typeof sxShowStatusToast)
                    sxShowStatusToast("Host changed: " + (wt[ids[0]] || ids[0]) +
                        " is now top — Host · Recording as " + (wt[ids[0]] || ids[0]) + ".");
            }
            if ("function" == typeof sxRenderProfileTabs) sxRenderProfileTabs();
            sxRenderOutlineProfileTabs(Mt || Go);
        }
        function sxEscapeTabText(s) { return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
        function sxRenderOutlineProfileTabs(activeId) {
            if (!Oo) return;
            const cur = window.SX.SX_ACTIVE_SKIN || null;
            const ids = sxProfileDisplayOrderIds(Object.keys(vt).filter(e => Boolean(wt[e]) && (!profileSkins[e] || !cur || profileSkins[e] === cur)));
            if (!ids.length) { Oo.textContent = (activeId === Et ? "New profile" : wt[activeId] || "New profile"); return; }
            /* Chips, not tabs (Jason, 2026-12-19): tabs are
               hypermap-only; Hot List carries the same profile
               chips as Stager/Setter/Scribe — Host first, active
               checked, + at the right, little × to close. */
            Oo.classList.add("sx-profile-chips");
            Oo.innerHTML = ids.map((id, i) => `<span class="sx-profile-chip${id === activeId ? " is-active" : ""}" draggable="true" data-outline-profile-tab="${sxEscapeTabText(id)}" title="Show ${sxEscapeTabText(wt[id])} in the Hot List. Drag to reorder (top is Host)."><button type="button" class="sx-profile-chip-name" aria-pressed="${id === activeId}">${sxEscapeTabText(wt[id])}${yt[id] ? " *" : ""}${i === 0 ? " <strong>Host</strong>" : ""}${id === activeId ? " \u2713" : ""}</button><button type="button" class="sx-profile-chip-close" data-outline-chip-close="${sxEscapeTabText(id)}" aria-label="Close ${sxEscapeTabText(wt[id])} profile">\u00d7</button></span>`).join("") +
                `<button type="button" class="sx-profile-chip-add" data-outline-chip-add aria-label="Add or import a profile" title="Add or import a profile">+</button>`;
        }
        window.sxRenderOutlineProfileTabs = sxRenderOutlineProfileTabs;
        window.sxProfileDisplayOrderIds = sxProfileDisplayOrderIds;
        window.sxMoveProfileTab = sxMoveProfileTab;
        if (Oo) {
            Oo.addEventListener("click", ev => {
                const close = ev.target.closest("[data-outline-chip-close]");
                if (close) {
                    const cb = document.querySelector('#profileTabs [data-close-profile="' +
                        close.getAttribute("data-outline-chip-close") + '"]');
                    if (cb) cb.click();
                    return;
                }
                if (ev.target.closest("[data-outline-chip-add]")) {
                    const add = document.querySelector("#profileTabs [data-add-profile]");
                    if (add) add.click();
                    return;
                }
                const btn = ev.target.closest("[data-outline-profile-tab]");
                if (!btn) return;
                const id = btn.dataset.outlineProfileTab;
                if (id && vt[id] && id !== Go) sxActivateProfile(id);
                else sxRenderOutlineProfileTabs(id);
            });
            Oo.addEventListener("dragstart", ev => {
                const btn = ev.target.closest("[data-outline-profile-tab]");
                if (btn && ev.dataTransfer) { ev.dataTransfer.setData("text/plain", btn.dataset.outlineProfileTab); ev.dataTransfer.effectAllowed = "move"; }
            });
            Oo.addEventListener("dragover", ev => { if (ev.target.closest("[data-outline-profile-tab]")) ev.preventDefault(); });
            Oo.addEventListener("drop", ev => {
                const btn = ev.target.closest("[data-outline-profile-tab]");
                if (!btn) return;
                ev.preventDefault();
                const id = ev.dataTransfer && ev.dataTransfer.getData("text/plain");
                if (id) sxMoveProfileTab(id, btn.dataset.outlineProfileTab);
            });
            Oo.addEventListener("keydown", ev => {
                if (!ev.altKey || ("ArrowLeft" !== ev.key && "ArrowRight" !== ev.key)) return;
                const btn = ev.target.closest("[data-outline-profile-tab]");
                if (!btn) return;
                ev.preventDefault();
                const tabs = Array.from(Oo.querySelectorAll("[data-outline-profile-tab]"));
                const i = tabs.indexOf(btn), j = i + ("ArrowLeft" === ev.key ? -1 : 1);
                if (tabs[j]) { sxMoveProfileTab(btn.dataset.outlineProfileTab, tabs[j].dataset.outlineProfileTab); const nb = Oo.querySelector(`[data-outline-profile-tab="${CSS.escape(btn.dataset.outlineProfileTab)}"]`); nb && nb.focus(); }
            });
        }
        // HyperMap tab drag reorder: same display order, same store.
        document.addEventListener("dragstart", ev => {
            const tab = ev.target.closest && ev.target.closest(".profile-tab[data-profile-tab-id]");
            if (tab && ev.dataTransfer) { ev.dataTransfer.setData("text/plain", tab.dataset.profileTabId); ev.dataTransfer.effectAllowed = "move"; }
        });
        document.addEventListener("dragover", ev => {
            if (ev.target.closest && ev.target.closest(".profile-tab[data-profile-tab-id]")) ev.preventDefault();
        });
        document.addEventListener("drop", ev => {
            const tab = ev.target.closest && ev.target.closest(".profile-tab[data-profile-tab-id]");
            if (!tab) return;
            const id = ev.dataTransfer && ev.dataTransfer.getData("text/plain");
            if (id && id !== tab.dataset.profileTabId) { ev.preventDefault(); sxMoveProfileTab(id, tab.dataset.profileTabId); }
        });
