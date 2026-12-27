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
            profileIdentities: {},
            profileSampleFlags: {},
            profileSkins: {},
            droppedKeys: {},
            curveBends: {}
        }), {profileRecords: Ye, profileNameRecords: Xe, ratingSources: Ze, annotations: Qe, fantasyOnly: Je, alreadyTried: et, profileNotes: tt, profileNoteShared: sxNoteShared, profileReasonWeights: sxReasonWeights, profileAbout: nt, profileTerms: it, importedChildren: at, profileGenders: rt, profilePronouns: pz = {}, profileSexualities: ot, profileRoles: st, profileAges: lt, profileLocations: ct, profilePhotos: dt, profileContacts: ut, profileVeils: vpt, profileVeilEnabled: vht, loaderStates: gt, profileCompletionTimes: mt, profileComparisons: ft, profileDirty: yt, profileUuids: profileUuids, profileSampleFlags: sampleProfileFlags, profileSkins: profileSkins, droppedKeys: droppedKeyRecords, curveBends: bt} = Ve, vt = sxBlockDeleteProxy("profile", Ye), wt = sxBlockDeleteProxy("profile name", Xe), kt = {
            outline: "List rating",
            kinktest: "KinkTest.co.uk",
            checklist: "Yes / No / Maybe"
        };
        const sxActualRatings = Ve.actualRatings || (Ve.actualRatings = Object.create(null));
        // Self-declared profile labels (2026-12-17, Jason rulings):
        // "I call myself" labels from the retired BDSM archetypes /
        // Top-bottom-side / Erotic love styles topics. Unrated,
        // never in scoring/match math/aggregates; Sex surface only.
        const sxSelfLabels = Ve.profileSelfLabels && "object" == typeof Ve.profileSelfLabels ? Ve.profileSelfLabels : (Ve.profileSelfLabels = {});
        // Cross-map identity defaults (2026-12-16, Jason): profileIdentities
        // holds, per loaded profile record, the identity that travels
        // between maps — {id, defaultName, defaultAbout, gender, pronouns}.
        // `id` is the existing profileUuid: the authoritative roster
        // identity, the same on every map, with no account behind it.
        // defaultName/defaultAbout only PREPOPULATE a map's display
        // name (wt) and about (nt); editing those on a map changes that
        // map's override (exported as profileName/aboutMe), never the
        // defaults, unless the person explicitly promotes them in the
        // profile editor. Gender/pronouns are identity language, not
        // per-map overrides: the live rt/pz values are authoritative
        // and ride in the identity on export. A session object created
        // before this field existed gets it here, in place.
        const profileIdentities = Ve.profileIdentities && "object" == typeof Ve.profileIdentities ? Ve.profileIdentities : (Ve.profileIdentities = {});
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
        // is the durable sharing map. Privacy fix (2026-12-11): sharing
        // belongs to each exact note STRING, not to the whole topic —
        // profileNoteShared[profileId][topicId] is the array of that
        // topic's shared strings. A topic can therefore hold a shared
        // string and a private string at once: confirming an annotation
        // without Share keeps that string private no matter what else is
        // on the topic, and confirming with Share shares only that
        // string. Legacy values still read correctly: true means every
        // string that existed under the old topic-level flag was shared,
        // false / missing means none was. The first write through these
        // helpers normalizes a legacy value into the explicit string
        // list BEFORE any new string lands, so a new private string can
        // never inherit a legacy topic flag. Export keeps the compact
        // legacy spelling when it is exact (true = all shared, false =
        // none shared) and writes the string array only for a mixed
        // topic; import accepts all three. It is a plain object/array
        // so it survives JSON persistence (local save / import / clone),
        // unlike a property on the note array itself. The array's
        // `.shared` property is a legacy mirror (true only when every
        // string is shared); the durable map is authoritative.
        // Owner ruling 2026-12-03: sharing requires affirmative permission.
        // A missing flag is not permission; local saves still keep notes.
        function sxNoteStrings(pid, tid) {
            const v = tt && tt[pid] && tt[pid][tid];
            if (Array.isArray(v)) return v.filter(x => typeof x === "string");
            if (typeof v === "string") return v ? [ v ] : [];
            if (v && typeof v === "object" && typeof v.text === "string" && v.text) return [ v.text ];
            return [];
        }
        function sxSharedNoteStrings(pid, tid) {
            const strings = sxNoteStrings(pid, tid);
            const per = sxNoteShared && sxNoteShared[pid];
            if (!per || !Object.prototype.hasOwnProperty.call(per, tid)) return [];
            const raw = per[tid];
            if (raw === true) return strings.slice();
            if (Array.isArray(raw)) return strings.filter(x => raw.indexOf(x) >= 0);
            return [];
        }
        function sxPrivateNoteStrings(pid, tid) {
            const shared = sxSharedNoteStrings(pid, tid);
            return sxNoteStrings(pid, tid).filter(x => shared.indexOf(x) < 0);
        }
        // The export spelling of a topic's sharing: true when every
        // string is shared, false when none is, else the shared-string
        // array itself (mixed topic).
        function sxNoteSharedState(pid, tid) {
            const strings = sxNoteStrings(pid, tid);
            const shared = sxSharedNoteStrings(pid, tid);
            if (!shared.length) return false;
            if (shared.length === strings.length) return true;
            return shared.slice();
        }
        // With a text argument: is that exact string shared? Without:
        // are ALL of the topic's strings shared (the whole-topic editor
        // checkbox meaning — a mixed topic reads unchecked, fail-closed,
        // so saving the combined editor text never exposes the private
        // strings by default)?
        function sxIsNoteShared(pid, tid, text) {
            if (text !== undefined) {
                const t = String(text == null ? "" : text).trim();
                return !!t && sxSharedNoteStrings(pid, tid).indexOf(t) >= 0;
            }
            const strings = sxNoteStrings(pid, tid);
            return strings.length > 0 && sxSharedNoteStrings(pid, tid).length === strings.length;
        }
        function sxMirrorNoteShared(pid, tid) {
            const arr = tt && tt[pid] && tt[pid][tid];
            if (Array.isArray(arr)) arr.shared = sxIsNoteShared(pid, tid);
        }
        function sxWriteNoteSharedList(pid, tid, list) {
            sxNoteShared[pid] || (sxNoteShared[pid] = {});
            const strings = sxNoteStrings(pid, tid);
            const clean = [];
            (list || []).forEach(x => {
                if (typeof x === "string" && strings.indexOf(x) >= 0 && clean.indexOf(x) < 0) clean.push(x);
            });
            sxNoteShared[pid][tid] = clean;
            sxMirrorNoteShared(pid, tid);
            return clean;
        }
        // shared === undefined/null: drop the topic's sharing record
        // (note deleted; a future note starts private). With a text
        // argument, set that one string's status only — an absent
        // string is never pre-shared. Without text, the explicit
        // whole-topic editor toggle: share or unshare every string
        // currently on the topic.
        function sxSetNoteShared(pid, tid, shared, text) {
            if (!pid || !tid) return false;
            if (shared === undefined || shared === null) {
                sxNoteShared[pid] && delete sxNoteShared[pid][tid];
                sxMirrorNoteShared(pid, tid);
                return true;
            }
            if (text !== undefined) {
                const t = String(text == null ? "" : text).trim();
                const list = sxSharedNoteStrings(pid, tid);
                if (shared === true) {
                    if (sxNoteStrings(pid, tid).indexOf(t) < 0) {
                        // Normalize a legacy flag, but never pre-share a
                        // string that is not on the topic yet.
                        sxWriteNoteSharedList(pid, tid, list);
                        return false;
                    }
                    if (list.indexOf(t) < 0) list.push(t);
                } else {
                    const at = list.indexOf(t);
                    if (at >= 0) list.splice(at, 1);
                }
                sxWriteNoteSharedList(pid, tid, list);
                return true;
            }
            sxWriteNoteSharedList(pid, tid, shared === true ? sxNoteStrings(pid, tid) : []);
            return true;
        }
        // Append one note string and apply ITS sharing choice in the
        // same operation, so there is no interval where the new string
        // sits under a legacy topic flag. An exact duplicate is not
        // duplicated; the Share choice still applies to that string
        // (unchecked makes it private, checked shares only it). A new
        // string that cannot land (16-per-topic cap) changes nothing
        // and returns false — it never reports success for a note that
        // was silently truncated away.
        function sxAppendNoteWithSharing(pid, tid, text, shared) {
            if (!pid || !tid || !vt[pid]) return false;
            const t = String(text == null ? "" : text).trim();
            if (!t || t.length > 255) return false;
            tt[pid] || (tt[pid] = {});
            let arr = tt[pid][tid];
            if (!Array.isArray(arr)) arr = tt[pid][tid] = sxNoteStrings(pid, tid);
            const beforeShared = sxSharedNoteStrings(pid, tid);
            const exists = arr.indexOf(t) >= 0;
            if (!exists && arr.length >= 16) {
                sxWriteNoteSharedList(pid, tid, beforeShared);
                return false;
            }
            let changed = false;
            if (!exists) { arr.push(t); changed = true; }
            const list = beforeShared.slice();
            if (shared === true) {
                if (list.indexOf(t) < 0) { list.push(t); changed = true; }
            } else {
                const at = list.indexOf(t);
                if (at >= 0) { list.splice(at, 1); changed = true; }
            }
            const per = sxNoteShared && sxNoteShared[pid];
            const wasExplicitList = !!(per && Array.isArray(per[tid]));
            sxWriteNoteSharedList(pid, tid, list);
            if (changed || !wasExplicitList) sxTouchProfile(pid);
            return true;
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
        function sxSetReasonWeight(pid, tid, reasonId, weight, source, flank, opts) {
            if (!pid || !tid || !reasonId) return false;
            var w = Math.max(-100, Math.min(100, Math.round(Number(weight) || 0)));
            // "manual" = the person selected the reason themselves (the
            // retired hovertip multi-select, 2026-12-13); it overrides
            // any inferred weight and is never silently overwritten by
            // one. An explicit On Deck confirm (opts.confirmed) is the
            // person's own act, so it does replace a manual weight —
            // without it, confirming a predicted reason over a manual
            // one failed forever with no way through.
            if (source !== "steward-stated" && source !== "steward-inferred" && source !== "manual") source = "steward-inferred";
            var m = sxReasonWeightsMap();
            if (!m) return false;
            m[pid] || (m[pid] = {});
            m[pid][tid] || (m[pid][tid] = {});
            var prev = m[pid][tid][reasonId];
            if (prev && prev.source === "manual" && source !== "manual" && !(opts && opts.confirmed)) return false;
            m[pid][tid][reasonId] = { weight: w, source: source, flank: flank || (prev && prev.flank) || null, updatedAt: new Date().toISOString() };
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j-profile-state.js:357", _); }
            return true;
        }
        function sxClearReasonWeight(pid, tid, reasonId) {
            if (!pid || !tid) return false;
            var m = sxReasonWeightsMap();
            if (!m || !m[pid] || !m[pid][tid]) return false;
            if (reasonId) delete m[pid][tid][reasonId];
            else delete m[pid][tid];
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j-profile-state.js:366", _); }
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
            getProfileUuid: (id) => sxProfileUuid(id),
            getProfileIdentity: (id) => sxProfileIdentity(id),
            getProfileAvatar: (id, skin) => {
                if (!id) return null;
                // Whole photo set (Jason, 2026-12-21): every
                // profile photo travels, avatar = first.
                const setOf = pid => (dt[pid] || []).slice(0, 8)
                    .map(r => r && typeof r.data === "string" &&
                        r.data.length <= 200000 ? r.data : "")
                    .filter(Boolean);
                const own = setOf(id);
                if (own.length) return {
                    avatars: { [skin || profileSkins[id] || "default"]: own[0] },
                    photos: own,
                    avatarVanillaSafe: (profileSkins[id] || skin) !== "sexcapades" };
                // Global default filters down: same identity's
                // photo set on another profile, vanilla-safe
                // only when that profile is not the Sex profile.
                const uuid = profileUuids[id];
                const donor = uuid && Object.keys(dt).find(pid =>
                    pid !== id && profileUuids[pid] === uuid && setOf(pid).length);
                if (!donor) return null;
                const set = setOf(donor);
                return { avatars: { default: set[0] }, photos: set,
                    avatarVanillaSafe: profileSkins[donor] !== "sexcapades" };
            },
            getProfileDetails: (id) => id ? { name: wt[id]||'', about: nt[id]||'', terms: it[id]||'', gender: rt[id]||[], pronouns: pz[id]||'', orientation: ot[id]||[], role: st[id]||[], labels: sxSelfLabels[id]||[], age: lt[id]||'', location: ct[id]||'', contact: ut[id]||null } : null,
            findProfileByUuid: (uuid, opts) => sxFindProfileByUuid(uuid, opts),
            createIdentityProfile: (identity, opts) => sxCreateIdentityProfile(identity, opts),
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
            getProfileUuid: (id) => sxProfileUuid(id),
            getProfileIdentity: (id) => sxProfileIdentity(id),
            findProfileByUuid: (uuid, opts) => sxFindProfileByUuid(uuid, opts),
            createIdentityProfile: (identity, opts) => sxCreateIdentityProfile(identity, opts),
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
            // The fourth argument is THIS string's sharing choice
            // (default private), applied atomically with the append so
            // the string never inherits another string's status.
            // Returns true when the note is stored (or already there),
            // false when it cannot be stored.
            appendNote: (profileId, topicId, text, shared) => sxAppendNoteWithSharing(profileId, topicId, text, shared === true),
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
                uuids: profileUuids,
                identities: profileIdentities,
                skins: profileSkins,
                abouts: nt,
                genders: rt,
                pronouns: pz,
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
        window.SX.sxNoteStrings = sxNoteStrings;
        window.SX.sxSharedNoteStrings = sxSharedNoteStrings;
        window.SX.sxPrivateNoteStrings = sxPrivateNoteStrings;
        window.SX.sxNoteSharedState = sxNoteSharedState;
        // Profile skin tag (paste-back fix 2026-12-13): the tab
        // strips show a profile only on its tagged skin (untagged
        // shows everywhere). The paste-back resolver needs the tag
        // to tell a profile that can receive a receipt on THIS map
        // (tab visible here) from one tagged to another map, whose
        // tab would never appear here — filing a receipt under the
        // latter is how confirmed ratings "disappeared" with no tab.
        // Clearing the tag makes a cross-map identity (the "You"
        // profile) visible on every map, like a blank-created one.
        window.SX.sxProfileSkinTag = function (id) { return (id && profileSkins[id]) || null; };
        window.SX.sxClearProfileSkinTag = function (id) {
            if (!id || !profileSkins[id]) return false;
            delete profileSkins[id];
            if (vt[id]) sxTouchProfile(id);
            return true;
        };
        window.SX.sxProfileIsSample = function (id) { return Boolean(id && sampleProfileFlags[id]); };
        // Loaded-profile count for the landing door (Jason,
        // 2026-12-26 23:03): profiles loaded ON THIS MAP, counted
        // the way the tab strip shows them — a profile tagged to
        // another skin is not loaded here, an untagged one shows
        // everywhere. A lone group profile expands to its source
        // cast in Scribe, so it is multi-profile in substance and
        // counts as 2, never as the single-profile Story door.
        window.SX.sxLandingProfileCount = function () {
            const skin = window.SX.SX_ACTIVE_SKIN || null;
            const ids = Object.keys(vt).filter(id => Boolean(wt[id]) && (!profileSkins[id] || !skin || profileSkins[id] === skin));
            if (ids.length === 1 && ft[ids[0]] && "group" === ft[ids[0]].kind) return 2;
            return ids.length;
        };
        // ---- Cross-map profile identity (2026-12-16, Jason) ----
        // One person, one profile ID (the existing profileUuid), on
        // every map; no accounts. Each map keeps its own profile
        // record (its own ratings, display name, and about), and the
        // records are tied together only by sharing that ID. The
        // export contract is identity {id, defaultName, defaultAbout,
        // gender, pronouns} beside the per-map overrides profileName
        // and aboutMe. Importing a profile or roster from another map
        // creates (or selects) the same-ID record on the current map
        // with EMPTY ratings — other-map ratings never travel — and
        // name/about/gender/pronouns prepopulated from the identity.
        // The same ID already on this map dedupes: select the existing
        // record instead of duplicating it (samples and reveal/blind
        // imports are excluded by their callers: sample material and
        // encounter disclosure are not roster identity).
        function sxValidProfileUuid(value) {
            return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || "").trim());
        }
        function sxCleanIdentityName(value) {
            return String(value == null ? "" : value).trim().replace(/\s+/g, " ").slice(0, 40);
        }
        function sxCleanIdentityAbout(value) {
            return String(value == null ? "" : value).trim().slice(0, 1500);
        }
        function sxCleanIdentityGenders(value) {
            if ("function" == typeof sxNormalizeGenders) return sxNormalizeGenders(value);
            const list = Array.isArray(value) ? value : value ? [ value ] : [], out = [];
            list.forEach(item => {
                const clean = String(item || "").trim().toLowerCase();
                clean && !out.includes(clean) && out.push(clean);
            });
            return out.slice(0, 3);
        }
        // Normalize any identity-shaped input (an identity object, or
        // a profile payload / roster entry carrying one) to the
        // contract shape. Returns null when there is no usable name:
        // an identity with no name cannot prepopulate a profile.
        // A missing/invalid id mints a fresh one only when
        // opts.mint is set; otherwise id is "" so callers can tell
        // "no identity carried" from "identity carried".
        function sxNormalizeProfileIdentity(raw, opts = {}) {
            if (!raw || "object" != typeof raw) return null;
            const inner = raw.identity && "object" == typeof raw.identity ? raw.identity : null;
            const src = inner || raw;
            const idRaw = src.id || src.profileUuid || raw.profileUuid || "";
            const id = sxValidProfileUuid(idRaw) ? String(idRaw).trim().toLowerCase() : opts.mint && "function" == typeof makeProfileUuid ? makeProfileUuid() : "";
            const defaultName = sxCleanIdentityName(src.defaultName || src.name || raw.profileName || raw.name || "");
            if (!defaultName && !id) return null;
            return {
                id: id,
                /* Person link (item 17 draft): snapshot's person ID,
                   carried through export/import; defaults to own id. */
                personId: sxValidProfileUuid(src.personId) ? String(src.personId).trim().toLowerCase() : id,
                defaultName: defaultName || "Profile",
                defaultAbout: sxCleanIdentityAbout(null != src.defaultAbout ? src.defaultAbout : null != src.about ? src.about : null != raw.aboutMe ? raw.aboutMe : ""),
                gender: sxCleanIdentityGenders(null != src.gender ? src.gender : raw.gender),
                pronouns: String(null != src.pronouns ? src.pronouns : raw.pronouns || "").trim().slice(0, 60),
                defaultsSticky: Boolean(src.defaultsSticky)
            };
        }
        function sxIdentityFromPayload(payload, opts = {}) {
            return sxNormalizeProfileIdentity(payload, opts);
        }
        // The profile's UUID, minting and storing one on first ask so
        // every real profile record has a stable identity to export.
        function sxProfileUuid(id) {
            if (!id || !vt[id]) return "";
            if (!sxValidProfileUuid(profileUuids[id])) profileUuids[id] = makeProfileUuid();
            return profileUuids[id];
        }
        // The identity to export for a loaded profile: stored defaults
        // for name/about (falling back to this map's override when no
        // default was ever stored), live gender/pronouns.
        function sxProfileIdentity(id) {
            if (!id || !vt[id]) return null;
            const stored = profileIdentities[id] && "object" == typeof profileIdentities[id] ? profileIdentities[id] : {};
            return {
                id: sxProfileUuid(id),
                personId: sxValidProfileUuid(stored.personId) ? String(stored.personId).trim().toLowerCase() : sxProfileUuid(id),
                defaultName: sxCleanIdentityName(stored.defaultName || wt[id] || "Profile"),
                defaultAbout: sxCleanIdentityAbout(null != stored.defaultAbout ? stored.defaultAbout : nt[id] || ""),
                gender: sxCleanIdentityGenders(rt[id]),
                pronouns: String(pz[id] || "").trim().slice(0, 60),
                defaultsSticky: Boolean(stored.defaultsSticky)
            };
        }
        function sxSetProfileIdentity(id, identity) {
            if (!id || !vt[id]) return null;
            const clean = sxNormalizeProfileIdentity(identity, { mint: true });
            if (!clean) return null;
            profileUuids[id] = clean.id;
            profileIdentities[id] = clean;
            return sxProfileIdentity(id);
        }
        function sxCurrentSkinId() {
            return String((typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase();
        }
        // Find the loaded record for an identity ID. With a skin, only
        // a record on that map counts (untagged records show on every
        // map, so they count everywhere); without one, any map's
        // record matches. Samples, archetypes, groups, and the empty
        // preview are not roster identity and never match unless
        // opts.includeSamples is set.
        function sxFindProfileByUuid(uuid, opts = {}) {
            if (!sxValidProfileUuid(uuid)) return null;
            const wanted = String(uuid).trim().toLowerCase();
            const skin = opts.skin ? String(opts.skin).toLowerCase() : null;
            return Object.keys(vt).find(id => {
                if (id === Et || !vt[id]) return false;
                if (String(profileUuids[id] || "").toLowerCase() !== wanted) return false;
                if (!opts.includeSamples && sampleProfileFlags[id]) return false;
                if (ft[id] && "group" === ft[id].kind) return false;
                if (skin && profileSkins[id] && String(profileSkins[id]).toLowerCase() !== skin) return false;
                return true;
            }) || null;
        }
        function sxUniqueIdentityDisplayName(name, exceptId) {
            const taken = candidate => Object.keys(wt).some(id => id !== exceptId && vt[id] && String(wt[id] || "").toLocaleLowerCase() === candidate.toLocaleLowerCase());
            if (!taken(name)) return name;
            let n = 2, candidate = "";
            do {
                const suffix = ` (${n++})`;
                candidate = name.slice(0, Math.max(1, 40 - suffix.length)).trimEnd() + suffix;
            } while (taken(candidate));
            return candidate;
        }
        // Create-or-select the current map's record for an identity.
        // Accepts an identity object or a whole profile payload /
        // roster entry; ONLY identity fields are read from it, so a
        // payload's ratings can never ride in through here. A new
        // record starts with empty ratings and name/about/gender/
        // pronouns prepopulated from the identity defaults; an
        // existing same-ID record on this map is selected as-is
        // (per-map overrides and ratings untouched, empty identity
        // fields filled). opts: {skin, select (default true),
        // exactName}. Returns the profile record id, or null when
        // the input carries no usable identity.
        function sxCreateIdentityProfile(raw, opts = {}) {
            const identity = sxNormalizeProfileIdentity(raw, { mint: true });
            if (!identity) return null;
            const skin = String(opts.skin || sxCurrentSkinId()).toLowerCase();
            const existing = sxFindProfileByUuid(identity.id, { skin: skin });
            if (existing) {
                let changed = false;
                if (!profileIdentities[existing]) { profileIdentities[existing] = identity; changed = true; }
                if (!String(nt[existing] || "").trim() && identity.defaultAbout) { nt[existing] = identity.defaultAbout; changed = true; }
                if (!sxCleanIdentityGenders(rt[existing]).length && identity.gender.length) { rt[existing] = identity.gender.slice(); changed = true; }
                if (!String(pz[existing] || "").trim() && identity.pronouns) { pz[existing] = identity.pronouns; changed = true; }
                if (changed) sxTouchProfile(existing);
                if (opts.select !== false) sxSelectIdentityProfile(existing);
                return existing;
            }
            const displayName = opts.exactName ? identity.defaultName : sxUniqueIdentityDisplayName(identity.defaultName, null);
            let id = null;
            if ("function" == typeof sxAllocateProfileId) id = sxAllocateProfileId(displayName);
            else {
                const base = "profile-" + (displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "untitled");
                id = base;
                let n = 2;
                while (vt[id]) id = base + "-" + n++;
            }
            [ Ye, Ze, Qe, Je, et, tt, sxNoteShared, at, gt, mt, sxActualRatings ].forEach(list => list[id] = {});
            if ("undefined" != typeof sxConversationHistory && sxConversationHistory) sxConversationHistory[id] = {};
            wt[id] = displayName;
            nt[id] = identity.defaultAbout;
            rt[id] = identity.gender.slice();
            pz[id] = identity.pronouns;
            ot[id] = [], st[id] = [], lt[id] = "", ct[id] = "";
            dt[id] = [], ut[id] = null, it[id] = "";
            vpt[id] = 50, vht[id] = !1;
            profileUuids[id] = identity.id;
            profileIdentities[id] = identity;
            sampleProfileFlags[id] = !1;
            profileSkins[id] = skin;
            sxTouchProfile(id);
            if ("function" == typeof sxRenderProfileTabs) sxRenderProfileTabs();
            if (opts.select !== false) sxSelectIdentityProfile(id);
            return id;
        }
        function sxSelectIdentityProfile(id) {
            if (!id || !vt[id]) return false;
            try {
                if ("function" == typeof sxAutoSelect) sxAutoSelect(id);
                else if ("function" == typeof sxActivateProfile) sxActivateProfile(id);
                else if ("function" == typeof sxLoadProfileMap) sxLoadProfileMap(id);
                else sxSetActiveProfileId(id);
            } catch (_) { window.SX.sxErrLog("02j-profile-state:identity-select", _); }
            return true;
        }
        window.SX.sxValidProfileUuid = sxValidProfileUuid;
        window.SX.sxNormalizeProfileIdentity = sxNormalizeProfileIdentity;
        window.SX.sxIdentityFromPayload = sxIdentityFromPayload;
        window.SX.sxProfileUuid = sxProfileUuid;
        window.SX.sxEnsureProfileUuid = sxProfileUuid;
        window.SX.sxProfileIdentity = sxProfileIdentity;
        window.SX.sxSetProfileIdentity = sxSetProfileIdentity;
        window.SX.sxFindProfileByUuid = sxFindProfileByUuid;
        window.SX.sxFindIdentityProfile = sxFindProfileByUuid;
        window.SX.sxCreateIdentityProfile = sxCreateIdentityProfile;
        window.SX.sxEnsureIdentityProfile = sxCreateIdentityProfile;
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
                    sxRenderOutlineProfileTabs(e);
                }
            } catch (_) { window.SX.sxErrLog("02j-profile-state:216", _); }
            try { window.SexcapadesEngine?.Map?.invalidateVault(e); } catch (_) { window.SX.sxErrLog("02j-profile-state:217", _); }
        }
        function sxClearProfileDirty(e) {
            e && delete yt[e], e && delete draftRatings[e], e && draftSaveTimers[e] && (t.clear(draftSaveTimers[e]), delete draftSaveTimers[e]), 
            sxSyncUnsavedFlag(), e && sxMarkProfileTab(e);
            try { window.SexcapadesEngine?.Map?.invalidateVault(e); } catch (_) { window.SX.sxErrLog("02j-profile-state:222", _); }
        }
