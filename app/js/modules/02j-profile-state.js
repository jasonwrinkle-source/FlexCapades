        const Ke = new Set;
        function sxBlockDeleteProxy(e, t) {
            return new Proxy(t, {
                deleteProperty: (t, n) => (console.error(`Blocked an unexpected ${e} deletion for ${String(n)}.`), 
                !0)
            });
        }
        const Ve = window.SX.SEXCAPADES_PROFILE_SESSION__ || (window.SX.SEXCAPADES_PROFILE_SESSION__ = {
            profileRecords: {},
            profileNameRecords: {},
            ratingSources: {},
            annotations: {},
            fantasyOnly: {},
            alreadyTried: {},
            profileNotes: {},
            profileNoteShared: {},
            profileReasonWeights: {},
            profileAbout: {},
            profileTerms: {},
            importedChildren: {},
            profileGenders: {},
            profilePronouns: {},
            profileSexualities: {},
            profileRoles: {},
            profileAges: {},
            profileLocations: {},
            profilePhotos: {},
            profileContacts: {},
            profileVeils: {},
            profileVeilEnabled: {},
            loaderStates: {},
            profileCompletionTimes: {},
            profileComparisons: {},
            profileDirty: {},
            profileUuids: {},
            profileSampleFlags: {},
            profileSkins: {},
            droppedKeys: {},
            curveBends: {}
        }), {profileRecords: Ye, profileNameRecords: Xe, ratingSources: Ze, annotations: Qe, fantasyOnly: Je, alreadyTried: et, profileNotes: tt, profileNoteShared: sxNoteShared, profileReasonWeights: sxReasonWeights, profileAbout: nt, profileTerms: it, importedChildren: at, profileGenders: rt, profilePronouns: pz = {}, profileSexualities: ot, profileRoles: st, profileAges: lt, profileLocations: ct, profilePhotos: dt, profileContacts: ut, profileVeils: vpt, profileVeilEnabled: vht, loaderStates: gt, profileCompletionTimes: mt, profileComparisons: ft, profileDirty: yt, profileUuids: profileUuids, profileSampleFlags: sampleProfileFlags, profileSkins: profileSkins, droppedKeys: droppedKeyRecords, curveBends: bt} = Ve, vt = sxBlockDeleteProxy("profile", Ye), wt = sxBlockDeleteProxy("profile name", Xe), kt = {
            outline: "List rating",
            kinktest: "KinkTest.co.uk",
            checklist: "Yes / No / Maybe"
        };
        function sxClockText(e) {
            const t = Math.max(0, Math.floor(Number(e) || 0)), n = Math.floor(t / 60), i = t % 60;
            return `${String(n).padStart(2, "0")}:${String(i).padStart(2, "0")}`;
        }
        function sxNormalizeTimers(e) {
            const t = {};
            return e && "object" == typeof e ? (Object.keys(kt).forEach(n => {
                const i = e[n];
                if (!i || "object" != typeof i) return;
                const a = Math.max(0, Math.min(86400, Math.floor(Number(i.durationSeconds) || 0))), r = Number.isNaN(Date.parse(i.completedAt)) ? "" : new Date(i.completedAt).toISOString(), o = Math.max(0, Math.floor(Number(i.count) || 0)), s = Math.max(o, Math.floor(Number(i.total) || 0)), l = "outline" === n && Boolean(i.timerRan || a > 0);
                r && (t[n] = {
                    durationSeconds: a,
                    completedAt: r,
                    count: o,
                    total: s,
                    ...l ? {
                        timerRan: !0
                    } : {}
                });
            }), t) : t;
        }
        function sxRecordTimer(e, t, n, i, a, r = {}) {
            vt[e] && kt[t] && ((mt[e] || (mt[e] = {}))[t] = {
                durationSeconds: Math.max(0, Math.floor(Number(n) || 0)),
                completedAt: (new Date).toISOString(),
                count: Math.max(0, Math.floor(Number(i) || 0)),
                total: Math.max(0, Math.floor(Number(a) || 0)),
                ..."outline" === t && r.timerRan ? {
                    timerRan: !0
                } : {}
            }, sxTouchProfile(e));
        }
        const Et = "__empty-profile-preview__", At = {};
        Ze[Et] = {}, Qe[Et] = {}, Je[Et] = {}, et[Et] = {}, tt[Et] = {}, sxNoteShared[Et] = {}, at[Et] = {};
        let Ct = !1, Mt = null, It = null, Pt = "all", Lt = null, Tt = "", Nt = null, Dt = null, Rt = !1, Ot = "all", Bt = !0;
        let sxSelEditorMirrored = null;

        // Phase 2: Semantic state aliases and runtime state bridge
        const sxProfileRatings = vt;
        const sxProfileNames = wt;
        const sxProfileAnnotations = Qe;
        const sxProfileComparisons = ft;
        const sxProfileDirty = yt;
        const sxRatingSources = Ze;
        const sxFantasyOnly = Je;
        const sxAlreadyTried = et;
        const sxProfileNotes = tt;
        const sxImportedChildren = at;
        const sxProfileVeils = vpt;
        const sxProfileVeilEnabled = vht;
        const sxProfileTimes = mt;
        // Gap 2 (2026-11-30): per-note private/shared split. `sxNoteShared`
        // is the durable flag map, profileNoteShared[profileId][topicId] =
        // true (shared) / false (private). It is a plain object so it
        // survives JSON persistence (local save / import / clone), unlike
        // a property on the note array itself. The array's `.shared`
        // property is a legacy mirror; the durable flag is authoritative.
        // Owner ruling 2026-12-03: sharing requires affirmative permission.
        // A missing flag is not permission; local saves still keep notes.
        function sxIsNoteShared(pid, tid) {
            const per = sxNoteShared && sxNoteShared[pid];
            if (!per || !Object.prototype.hasOwnProperty.call(per, tid)) return false;
            return per[tid] === true;
        }
        function sxSetNoteShared(pid, tid, shared) {
            if (!pid || !tid) return;
            if (shared === undefined || shared === null) {
                // Note deleted: drop the flag so a future note on this
                // topic starts clean (private by default for new notes).
                sxNoteShared[pid] && delete sxNoteShared[pid][tid];
                return;
            }
            sxNoteShared[pid] || (sxNoteShared[pid] = {});
            sxNoteShared[pid][tid] = shared === true;
            // Mirror onto the note array for Gap 1's reader.
            const arr = tt && tt[pid] && tt[pid][tid];
            if (Array.isArray(arr)) arr.shared = sxNoteShared[pid][tid];
        }

        // Reason weights (Steward voice-driven weighting, 2026-12-07):
        // per-profile, per-topic, per-reason endorsement weights, stored as
        // profileReasonWeights[profileId][topicId][reasonId] =
        //   {weight, source, updatedAt}.
        // weight is an integer in [-100, 100], signed, matching the pole
        // convention: positive = endorses this reason, negative = rejects
        // it as a motive (holds the pole for other reasons, or actively
        // disagrees with this reason), absent = no position on this reason.
        // source is "steward-stated" (the participant said the reason in
        // their own words) or "steward-inferred" (the Steward's read that
        // their words point to this reason); the two are never conflated.
        // Weights attach to reason IDs. Once a reasonList ships its IDs
        // are frozen (owner ruling 2026-12-07, renumbering-with-lineage for
        // unpublished splits), so a weight whose reason ID is not in the
        // topic's current reasonList is orphaned by a post-ship change and
        // is ignored on read — fail-closed, a weight never silently
        // transfers to different text. Orphaned weights are preserved in
        // the store, not deleted. The map lives in the session object
        // alongside profileNotes, so it rides the profile; the Steward
        // room writes it only after the owning participant confirms the
        // read-back, never from the AI's word alone.
        function sxReasonWeightsMap() {
            if (typeof sxReasonWeights !== "undefined" && sxReasonWeights && "object" === typeof sxReasonWeights) return sxReasonWeights;
            var s = (typeof Ve !== "undefined" && Ve) ? Ve : null;
            if (!s) return null;
            if (!s.profileReasonWeights || "object" !== typeof s.profileReasonWeights) s.profileReasonWeights = {};
            return s.profileReasonWeights;
        }
        function sxGetReasonWeights(pid, tid) {
            var m = sxReasonWeightsMap();
            var stored = (m && pid && tid && m[pid] && m[pid][tid]) || {};
            var live = null;
            try {
                var rl = null;
                var rlFn = (typeof sxTopicReasonList === "function") ? sxTopicReasonList
                    : (typeof window !== "undefined" && window.SX && typeof window.SX.sxTopicReasonList === "function") ? window.SX.sxTopicReasonList
                    : null;
                if (rlFn) {
                    rl = rlFn(tid);
                } else {
                    var resFn = (typeof window !== "undefined" && window.SX && typeof window.SX.SX_RESEARCH_FOR_TOPIC === "function") ? window.SX.SX_RESEARCH_FOR_TOPIC
                        : (typeof window !== "undefined" && typeof window.__SX_RESEARCH_FOR_TOPIC === "function") ? window.__SX_RESEARCH_FOR_TOPIC
                        : null;
                    if (resFn) {
                        var research = resFn(tid);
                        if (research && "object" === typeof research) {
                            var tmp = {}, any = false;
                            Object.keys(research).forEach(function (pk) {
                                var r = research[pk] || {};
                                if (Array.isArray(r.reasonList) && r.reasonList.length) {
                                    tmp[pk] = r.reasonList;
                                    any = true;
                                }
                            });
                            if (any) rl = tmp;
                        }
                    }
                }
                if (rl) {
                    live = {};
                    Object.keys(rl).forEach(function (pk) {
                        (rl[pk] || []).forEach(function (r) { if (r && r.id) live[r.id] = true; });
                    });
                }
            } catch (_) { live = null; }
            if (!live) return Object.assign({}, stored);
            var out = {};
            Object.keys(stored).forEach(function (id) { if (live[id]) out[id] = stored[id]; });
            return out;
        }
        function sxSetReasonWeight(pid, tid, reasonId, weight, source) {
            if (!pid || !tid || !reasonId) return false;
            var w = Math.max(-100, Math.min(100, Math.round(Number(weight) || 0)));
            if (source !== "steward-stated" && source !== "steward-inferred") source = "steward-inferred";
            var m = sxReasonWeightsMap();
            if (!m) return false;
            m[pid] || (m[pid] = {});
            m[pid][tid] || (m[pid][tid] = {});
            m[pid][tid][reasonId] = { weight: w, source: source, updatedAt: new Date().toISOString() };
            try { sxTouchProfile(pid); } catch (_) {}
            return true;
        }
        function sxClearReasonWeight(pid, tid, reasonId) {
            if (!pid || !tid) return false;
            var m = sxReasonWeightsMap();
            if (!m || !m[pid] || !m[pid][tid]) return false;
            if (reasonId) delete m[pid][tid][reasonId];
            else delete m[pid][tid];
            try { sxTouchProfile(pid); } catch (_) {}
            return true;
        }
        // Exposed for the Steward room (data-features.js is a separate
        // script and reaches bundle functions through window).
        window.__sxGetReasonWeights = sxGetReasonWeights;
        window.__sxSetReasonWeight = sxSetReasonWeight;
        window.__sxClearReasonWeight = sxClearReasonWeight;

        function sxGetActiveProfileId() { return Mt; }
        function sxSetActiveProfileId(id) { Mt = id; }
        function sxGetSelectedTopicId() { return Lt; }
        function sxSetSelectedTopicId(id) { Lt = id; }
        function sxGetSearchTerm() { return Tt; }
        function sxSetSearchTerm(term) { Tt = term; }
        function sxGetCategoryFilter() { return Pt; }
        function sxSetCategoryFilter(f) { Pt = f; }

        window.FlexcapadesStore = {
            getActiveProfileId: () => Mt,
            setActiveProfileId: (id) => { Mt = id; },
            getProfile: (id) => (id ? vt[id] : null),
            getAllProfiles: () => vt,
            getProfileName: (id) => (id ? wt[id] : ""),
            setProfileName: (id, name) => { if (id) { wt[id] = name; sxTouchProfile(id); } },
            getRating: (profileId, topicId) => (profileId && vt[profileId] ? vt[profileId][topicId] : null),
            setRating: (profileId, topicId, valObj) => {
                if (profileId && vt[profileId] && topicId) {
                    if (!vt[profileId][topicId]) vt[profileId][topicId] = {};
                    Object.assign(vt[profileId][topicId], valObj);
                    sxTouchProfile(profileId);
                }
            },
            saveProfile: (id, data) => {
                if (id && data) {
                    vt[id] = data.ratings || data;
                    if (data.name) wt[id] = data.name;
                    sxTouchProfile(id);
                }
            },
            isDirty: (id) => Boolean(yt[id]),
            markDirty: sxTouchProfile,
            markClean: sxClearProfileDirty,
            getSelectedTopicId: () => Lt,
            setSelectedTopicId: (id) => { Lt = id; },
            getSearchTerm: () => Tt,
            setSearchTerm: (term) => { Tt = term; }
        };
        window.Sexcapades2xProfiles = window.FlexcapadesStore;

        window.SexcapadesEngine = window.SexcapadesEngine || {};
        window.SX = window.SexcapadesEngine;
        window.SexcapadesEngine.State = {
            getActiveProfileId: sxGetActiveProfileId,
            setActiveProfileId: sxSetActiveProfileId,
            getSelectedTopicId: sxGetSelectedTopicId,
            setSelectedTopicId: sxSetSelectedTopicId,
            getSearchTerm: sxGetSearchTerm,
            setSearchTerm: sxSetSearchTerm,
            getCategoryFilter: sxGetCategoryFilter,
            setCategoryFilter: sxSetCategoryFilter,
            getRatings: (id) => (id ? vt[id] : vt),
            getNames: (id) => (id ? wt[id] : wt),
            getVeils: (id) => (id ? vpt[id] : vpt),
            getVeilEnabled: (id) => (id ? vht[id] : vht),
            getComparisons: (id) => (id ? ft[id] : ft),
            getRatingSources: (id) => (id ? Ze[id] : Ze),
            getImportedChildren: (id) => (id ? at[id] : at),
            getSampleFlags: (id) => (id ? sampleProfileFlags[id] : sampleProfileFlags),
            getDirty: (id) => (id ? yt[id] : yt),
            getNotes: (id) => (id ? tt[id] : tt),
            // Append one free-text note to a topic, reusing the import
            // contract's rules (06c1): strings only, trimmed, deduped,
            // capped at 16 per topic. Appends — never replaces — so a
            // confirmed paste-back annotation preserves notes already
            // on the topic. New notes are capped at 255 characters
            // (owner ruling 2026-12-11): overlength text is rejected
            // (false), never silently truncated. Existing longer notes
            // are never touched by this call — no destructive migration.
            // Returns true when the note is stored (or already there),
            // false when it cannot be stored.
            appendNote: (profileId, topicId, text) => {
                if (!profileId || !topicId) return false;
                var t = String(text == null ? "" : text).trim();
                if (!t || t.length > 255) return false;
                if (!vt[profileId]) return false;
                tt[profileId] || (tt[profileId] = {});
                var arr = tt[profileId][topicId];
                if (!Array.isArray(arr)) arr = tt[profileId][topicId] = [];
                if (arr.indexOf(t) < 0) {
                    arr.push(t);
                    if (arr.length > 16) arr.length = 16;
                    sxTouchProfile(profileId);
                }
                return true;
            },
            raw: {
                ratings: vt,
                names: wt,
                annotations: Qe,
                comparisons: ft,
                dirty: yt,
                sources: Ze,
                alreadyTried: et,
                notes: tt,
                importedChildren: at,
                sampleFlags: sampleProfileFlags,
                veils: vpt,
                veilEnabled: vht,
                times: mt
            }
        };
        // Expose the note-privacy read/write on SX: the On Deck confirm
        // and export/import paths use the bare functions, but a
        // paste-back confirm (and any external reader) needs the SX
        // accessor — without it, a privacy check reads undefined.
        window.SX.sxIsNoteShared = sxIsNoteShared;
        window.SX.sxSetNoteShared = sxSetNoteShared;
        function sxDirtyProfileId() {
            return Mt && yt[Mt] ? Mt : Object.keys(yt).find(e => vt[e] && yt[e]) || null;
        }
        let qt = !1, Ht = null, Wt = !1;
        const draftRatings = Object.create(null), draftSaveTimers = Object.create(null);
        function cloneProfileData(e) {
            try {
                return JSON.parse(JSON.stringify(e));
            } catch (e) {
                return null;
            }
        }
        function queueDraftAutosave(e) {
            e && vt[e] && (draftRatings[e] = cloneProfileData(vt[e]) || {}, draftSaveTimers[e] && t.clear(draftSaveTimers[e]), 
            draftSaveTimers[e] = t.setTimeout(() => {
                delete draftSaveTimers[e];
                const n = window.SexcapadesRuntime.DOM.byId("rememberProfileCheckbox2x"), i = window.Sexcapades2xRememberProfiles;
                const shouldSave = i && (typeof i.isEnabled === "function" ? i.isEnabled() : (n && n.checked));
                shouldSave && "function" == typeof i.saveNow && i.saveNow() && sxClearProfileDirty(e);
            }, 500));
        }
        function sxBlockUnload(e) {
            !qt && sxDirtyProfileId() && (e.preventDefault(), e.returnValue = !0);
        }
        function sxSyncUnsavedFlag() {
            const e = Boolean(sxDirtyProfileId());
            document.documentElement.classList.toggle("has-unsaved-changes", e), document.body.classList.toggle("has-unsaved-changes", e), 
            e && !Wt ? (window.addEventListener("beforeunload", sxBlockUnload), Wt = !0) : !e && Wt && (window.removeEventListener("beforeunload", sxBlockUnload), 
            Wt = !1);
        }
        function sxMarkProfileTab(t) {
            const n = e.byId("profileTabs");
            if (!n) return;
            const i = Array.from(n.querySelectorAll("button[data-view]")).find(e => e.dataset.view === t);
            if (!i) return;
            let a = i.querySelector(".profile-tab-dirty"), r = (i.getAttribute("aria-label") || "").replace(", unsaved changes", "");
            yt[t] ? (a || (a = document.createElement("sup"), a.className = "profile-tab-dirty", 
            a.setAttribute("aria-hidden", "true"), a.textContent = "*", i.appendChild(a)), i.setAttribute("aria-label", `${r}, unsaved changes`)) : (a && a.remove(), 
            i.setAttribute("aria-label", r));
        }
        function sxTouchProfile(e) {
            e && vt[e] && (yt[e] = !0, queueDraftAutosave(e), sxSyncUnsavedFlag(), sxMarkProfileTab(e), sxRefreshGroupOwn(e), "function" == typeof sxRefreshMatchTabs && sxRefreshMatchTabs());
            try {
                if (e && typeof Oo !== "undefined" && Oo && (typeof Go === "undefined" || !Go || Go === e)) {
                    const name = e === Et ? "New profile" : (wt[e] || "Profile");
                    Oo.textContent = name + (yt[e] ? " *" : "");
                }
            } catch (_) { window.SX.sxErrLog("02j-profile-state:216", _); }
            try { window.SexcapadesEngine?.Map?.invalidateVault(e); } catch (_) { window.SX.sxErrLog("02j-profile-state:217", _); }
        }
        function sxClearProfileDirty(e) {
            e && delete yt[e], e && delete draftRatings[e], e && draftSaveTimers[e] && (t.clear(draftSaveTimers[e]), delete draftSaveTimers[e]), 
            sxSyncUnsavedFlag(), e && sxMarkProfileTab(e);
            try { window.SexcapadesEngine?.Map?.invalidateVault(e); } catch (_) { window.SX.sxErrLog("02j-profile-state:222", _); }
        }
