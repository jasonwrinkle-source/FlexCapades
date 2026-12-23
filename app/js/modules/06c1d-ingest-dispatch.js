        // F3(b) (profiles-data refactor, Edit 3): ratings ingestion
        // for the import path, extracted from rk with no behavior
        // change - single vs. dual shape, clamping to [-100, 100],
        // and per-flank provenance from ratingSources, as before.
        // Fix 1, item 3: now a thin wrapper over
        // applyProfileRatings, the same path the converter uses.
        function importProfileRatings(c, e) {
            applyProfileRatings(c, e.ratings, { source: (topic, flank, supplying) => {
                const i = e.ratingSources && e.ratingSources[topic] && e.ratingSources[topic][supplying || flank];
                return "string" == typeof i && i.trim() ? i : "manual";
            } });
        }
        // Fix 1, item 2: the section ingestions rk used to write
        // twice - once for the load-into (pair) branch and once for
        // the create branch - now live here, once. The only
        // difference between the branches is notes: load-into merges
        // with the pair's existing notes, create starts from the
        // fresh (empty) lists, so mergeNotes selects it.
        function ingestProfileSections(c, e, noteDropped, mergeNotes) {
            e.annotations && "object" == typeof e.annotations && Object.entries(e.annotations).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void noteDropped(id, "annotations", value);
                // Importer rework Part A (R1 STRICT): only the three legal
                // annotation values (favorite / limit / notinterested) are
                // retained; any other value is dropped WITH RECORD via
                // noteDropped, never silently ignored.
                "favorite" !== value && "limit" !== value && "notinterested" !== value ? noteDropped(id, "annotations", value, "value") : (Qe[c][id] = value);
            }), e.fantasyOnly && "object" == typeof e.fantasyOnly && Object.entries(e.fantasyOnly).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void (value && noteDropped(id, "fantasyOnly", value));
                value && (Je[c][id] = !0);
            }), e.alreadyTried && "object" == typeof e.alreadyTried && Object.entries(e.alreadyTried).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void (value && noteDropped(id, "alreadyTried", value));
                value && (et[c][id] = !0);
            }), e.notes && "object" == typeof e.notes && Object.entries(e.notes).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void noteDropped(id, "notes", value);
                if (!Array.isArray(value)) return;
                // Importer fix package (2026-11-05): a note longer than
                // 255 characters is trimmed to 255 WITH RECORD (kind
                // "trimmed"), never silently shortened. Cap raised
                // 64 -> 255 by owner ruling 2026-12-11 ("lift it") so
                // 255-char annotations survive export/import round trip.
                // Per-string sharing (privacy fix 2026-12-11): the
                // payload's noteShared entry is true (every string
                // shared, legacy spelling), false/missing (none —
                // fail closed, Gap 2 / D020), or an array of the
                // exact shared strings (mixed topic). Track each
                // string's payload status through the 255 trim so a
                // trimmed shared string stays shared.
                const payloadShared = e.noteShared && Object.prototype.hasOwnProperty.call(e.noteShared, id) ? e.noteShared[id] : false;
                const pairs = value.filter(v => "string" == typeof v).map(v => v.trim()).filter(Boolean).map(v => ({
                    text: v.length > 255 ? (noteDropped(id, "notes", v, "trimmed"), v.slice(0, 255)) : v,
                    shared: payloadShared === true || (Array.isArray(payloadShared) && (payloadShared.includes(v) || payloadShared.includes(v.slice(0, 255))))
                }));
                const filtered = pairs.map(p => p.text);
                const existing = mergeNotes ? sxNoteStringsFailSafe("sxNoteStrings", c, id) : [];
                const existingShared = mergeNotes ? sxNoteStringsFailSafe("sxSharedNoteStrings", c, id) : [];
                const merged = [ ...new Set(existing.concat(filtered)) ];
                const capped = merged.slice(0, 16);
                // R1 STRICT, caps ruled 2026-11-05: notes are trimmed /
                // deduped / capped at 16 per topic; the excess over the
                // cap is dropped WITH RECORD as a value-drop (kind
                // "value") - the topic is current, only the extra
                // values are refused. Per-note character trim is 255
                // (raised from 64 by owner ruling 2026-12-11).
                merged.length > 16 && noteDropped(id, "notes", merged.slice(16), "value");
                if (capped.length) {
                    tt[c][id] = capped;
                    // Merge rule: strings already here keep their
                    // local status (an imported shared copy never
                    // exposes a local private string, and an imported
                    // private string never inherits a local shared
                    // topic); the payload status applies only to
                    // strings this import actually adds.
                    const finalShared = capped.filter(text => existing.includes(text)
                        ? existingShared.includes(text)
                        : pairs.some(p => p.text === text && p.shared));
                    sxWriteNoteSharedList(c, id, finalShared);
                }
            });
        }
        // ---- Import core (2026-11-28): the shared first steps of every
        // importer (06b FetLife, 06c1 ingest, 06c2 converter, 06e KinkTest).
        // Term normalization and label probing live here, in the ingest
        // module all importers feed, instead of inside one importer.
        // Probe a normalized-label map with a raw import label: exact
        // normalized hit first, then the parenthetical-stripped variant.
        // Returns { t, n, i, hit } so callers can run their own fallbacks
        // (plural/space variants, regex tables) on the same n/i.
        function sxImportProbe(map, e) {
            const t = sxCleanImportLabelText(e), n = sxNormalizeTermText(t);
            if (map && map[n]) return { t: t, n: n, i: n, hit: map[n] };
            const i = sxNormalizeTermText(t.replace(/\([^)]*\)/g, " "));
            return { t: t, n: n, i: i, hit: map && map[i] ? map[i] : null };
        }
        // Skin relation of an incoming profile (2026-12-16, Jason):
        // a profile from another map is no longer refused. Its
        // identity (profileUuid + default name/about/gender/pronouns)
        // creates or selects the same-ID record on the current map
        // with empty ratings; the other map's ratings never import.
        // This helper only reports the relation — sxIngestProfileFile
        // decides, because samples, reveal, pair merges, and the
        // remember-restore path each treat cross-map differently.
        // A payload with no skin tag is a legacy Sexcapades profile.
        function sxCheckSkinCompatibility(e) {
            const curSkin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase();
            if (!e || typeof e !== "object") return { currentSkin: curSkin, fileSkin: null, crossMap: false };
            const fileSkin = (typeof e.skin === "string" && e.skin.trim()) ? e.skin.trim().toLowerCase() : "sexcapades";
            return { currentSkin: curSkin, fileSkin: fileSkin, crossMap: fileSkin !== curSkin };
        }
        function sxIngestProfileFile(e, n = {}) {
            // Fail-safe restore (2026-12-20): a stored profile with a
            // missing/non-object ratings field is an empty profile,
            // not a restore failure. Normalize once at the door so
            // every migration below can assume an object.
            if (!e.ratings || "object" != typeof e.ratings || Array.isArray(e.ratings)) e.ratings = {};
            sxClearStatusToast();
            const i = ("string" == typeof e.profileName && e.profileName.trim() ? e.profileName : e.identity && "string" == typeof e.identity.defaultName ? e.identity.defaultName : "").trim().replace(/\s+/g, " ").slice(0, 40);
            if (!i) throw new Error("This profile file does not include a profile name.");
            const sxSkinInfo = sxCheckSkinCompatibility(e) || {};
            // Reveal authorization is an encounter commitment, never inferred
            // from a flag, profile selection or import alone. Static sender
            // agreement cannot be cryptographically verified.
            const reveal = e.blind === true;
            let revealIds = [], revealOp = null;
            if (reveal) {
                if (n.mergeIntoGroup) throw new Error("Reveal cannot load into a group profile. Import as a separate participant.");
                const group = sxActiveGroupRecord();
                const requested = Array.isArray(n.comparisonIds) ? n.comparisonIds : sxListLiveSelections();
                const source = requested.length ? requested : group?.sourceIds?.length ? group.sourceIds : [sxActiveProfileId()];
                revealIds = [...new Set(source.flatMap(id=>ft[id]?.kind==="group" ? ft[id].sourceIds || [] : [id]))].filter(id=>vt[id]);
                if (!revealIds.length) throw new Error("Reveal requires at least one existing participant and an agreed encounter.");
                revealOp = sxRevealOperation(n.revealOperation, group?.operation || group?.pairOp || (typeof sxTabsReg === "function" && sxTabsReg().stageOn ? sxcv.mode : null));
                if (!revealOp) throw new Error("Reveal operation unavailable.");
                const label = {cross:"Bow-tie / Communion",straight:"Common Ground",minus:"Circle Minus",full_arc:"Full Arc"}[revealOp];
                // One confirmation covers the selected operation, including
                // its divergence component. A changed cast/operation needs
                // a new confirmation. No background import may bypass this.
                if (n.quiet) throw new Error("Reveal requires an interactive encounter agreement.");
                const agreed = window.prompt("Reveal (local file filter) — selected: "+label+"\nCast: "+revealIds.map(id=>wt[id]||"Profile").concat(i).join(", ")+"\nThe file still contains its Veil-cleared ratings. This filter is not confidentiality.\nOnly if every participant has agreed to this cast, disclosure policy and operation, enter that operation (cross, straight, minus, full_arc). Cancel otherwise.", revealOp);
                if (agreed == null || agreed.trim() !== revealOp) throw new Error("Reveal cancelled: encounter agreement required.");
            }
            importTopicNames = e.topicNames && "object" == typeof e.topicNames ? e.topicNames : null;
            // Cross-map identity + same-ID dedupe (2026-12-16, Jason).
            // Runs after reveal authorization, before any rating is
            // read. Excluded, by design: reveal/blind (encounter
            // disclosure is not roster identity), samples/archetypes
            // (map material, not people), pair/group payloads, and
            // pair-tab merges. The remember-restore path
            // (opts.rememberRestore) is local persistence, not an
            // import: it restores the record on its own map with its
            // ratings, so it bypasses the cross-map branch — but a
            // same-ID record already loaded on that map still dedupes.
            const sxIsSamplePayload = !0 === e.sampleProfile || Boolean(e.archetype);
            const sxCrossMap = Boolean(sxSkinInfo.crossMap);
            if (!reveal && !sxIsSamplePayload && "group" !== e.pairKind && !(n && n.mergeIntoGroup)) {
                const sxIdentity = "function" == typeof sxIdentityFromPayload ? sxIdentityFromPayload(e) : null;
                const sxRestoreSkin = n && n.rememberRestore ? (sxSkinInfo.fileSkin || sxSkinInfo.currentSkin) : null;
                if (sxCrossMap && !sxRestoreSkin) {
                    // Identity only: sxCreateIdentityProfile reads no
                    // ratings, so the other map's ratings cannot ride
                    // in. Name/about/gender/pronouns prepopulate from
                    // the identity defaults (profileName/aboutMe are
                    // the other map's overrides and do not override
                    // the defaults here).
                    const sxCreatedId = sxCreateIdentityProfile(e, {
                        skin: sxSkinInfo.currentSkin,
                        select: n && void 0 !== n.select ? Boolean(n.select) : !(n && n.quiet)
                    });
                    if (!sxCreatedId) throw new Error("This profile file does not include a usable identity.");
                    sxCloseModalDialog(Sg);
                    if (!(n && n.quiet)) sxShowStatusToast(`${wt[sxCreatedId] || i} is on this map now with a fresh, empty profile — ratings from the other map were not imported.`, { persistent: !0 });
                    return sxCreatedId;
                }
                if (sxIdentity && sxIdentity.id) {
                    const sxExistingId = sxFindProfileByUuid(sxIdentity.id, { skin: sxRestoreSkin || sxSkinInfo.currentSkin });
                    if (sxExistingId) {
                        // Same ID, same map: select the existing record
                        // rather than duplicate it. Its ratings and
                        // per-map overrides stay exactly as they are;
                        // re-importing a file never silently overwrites
                        // local edits.
                        if (!(n && n.quiet) || (n && n.select)) sxSelectIdentityProfile(sxExistingId);
                        sxCloseModalDialog(Sg);
                        if (!(n && n.quiet)) sxShowStatusToast(`${wt[sxExistingId] || i} is already on this map — selected the existing profile instead of importing a duplicate.`, { persistent: !0 });
                        return sxExistingId;
                    }
                }
            } else if (sxCrossMap && !(n && n.rememberRestore)) {
                // Fail closed where identity creation would be wrong:
                // sample/archetype material and reveal stay on their
                // own map, and a pair merge never takes other-map
                // ratings.
                const sxSkinTitle = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : "Sexcapades";
                if (reveal) throw new Error("A blind/reveal profile from another map cannot be revealed here — reveal it on its own map, in the agreed encounter.");
                if (sxIsSamplePayload) throw new Error(`This sample is for the ${sxSkinTitle(sxSkinInfo.fileSkin)} map, not ${sxSkinTitle(sxSkinInfo.currentSkin)} — samples load on their own map.`);
                if (n && n.mergeIntoGroup) throw new Error("A profile from another map cannot be loaded into a pair here — its ratings belong to the other map. Import it as its own profile instead.");
                if ("group" === e.pairKind) throw new Error("A pair/group profile from another map cannot be imported here — its ratings belong to the other map.");
            }
            const a = {};
            e.importedChildren && "object" == typeof e.importedChildren && Object.values(e.importedChildren).forEach(e => {
                if (!e || "object" != typeof e) return;
                const t = sxCreateImportedTopic(a, e.label, e.parentId);
                if (!t || e.id !== t.id) throw new Error("This profile uses an unknown imported-topic ID.");
            });
            // LLM-proposed local topics in the file (Tiers 1+2):
            // importing someone else's local topic is opt-in per
            // topic. Declined topics' ratings park as dropped keys,
            // never silently absorbed. Quiet/restore imports keep
            // already-promoted topics without re-asking.
            const sxAcceptedLocalIds = [];
            if (Array.isArray(e.localTopics) && e.localTopics.length &&
                window.SX && typeof window.SX.sxRegisterRoomTopic === "function") {
                e.localTopics.forEach(t => {
                    const rec = window.SX.sxNormalizeLocalTopic ? window.SX.sxNormalizeLocalTopic(t) : null;
                    if (!rec) return;
                    const already = window.SX.sxIsPromotedLocalTopic && window.SX.sxIsPromotedLocalTopic(rec.id);
                    const accept = already || (n && n.quiet && n.rememberRestore) ||
                        (typeof window.confirm === "function" && window.confirm(
                            "This profile carries a local topic its owner kept in their own map: \u201c" +
                            rec.name + "\u201d — " + rec.question +
                            " Import it into your local skin too? Cancel leaves it out; its rating will not be absorbed."));
                    if (accept) {
                        window.SX.sxRegisterRoomTopic(rec);
                        if (window.SX.sxPromoteLocalTopic) window.SX.sxPromoteLocalTopic(rec.id, {});
                        sxAcceptedLocalIds.push(rec.id);
                    }
                });
            }
            const r = new Set([ ...Ke, ...Object.keys(a), ...sxAcceptedLocalIds ]);
            // F3(a): dropped/parked/retired bookkeeping lives in
            // importDropBookkeeping (above rk); noteDropped stays in
            // scope here for the section ingestions below.
            const { parked, dropped, retired, noteDropped } = importDropBookkeeping(e, r);
            // Pair-tab load (owner ruling, 2026-10-27): when the file
            // was chosen from a pair tab's Load menu, the load goes
            // INTO the active pair record - it never creates a
            // separate profile, never renames the pair, and never
            // touches its group record (the create path below deletes
            // ft for its fresh id; a merge must not). Ratings,
            // annotations, fantasy/tried flags, notes, and imported
            // children merge over the pair's existing data through
            // the same ingestion the create path uses. Merged values
            // are direct ratings written into the pair's computed
            // map: zt marks the pair dirty and sxMergeSaveNow then
            // saves the merged data to profile memory immediately
            // (split-center stage, 2026-10-27) - they do not wait on
            // the draft-autosave timer - and they survive
            // the session - but a later recompute (Rd, e.g. a
            // leniency change) rebuilds the pair from its source
            // profiles and replaces them, because the record cannot
            // distinguish merged values from computed ones.
            const sxMergeTarget = n && n.mergeIntoGroup && ft[n.mergeIntoGroup] && "group" === ft[n.mergeIntoGroup].kind && vt[n.mergeIntoGroup] ? n.mergeIntoGroup : null;
            if (sxMergeTarget) {
                const c = sxMergeTarget;
                // Switch-first-then-merge guard (load-target stage,
                // 2026-10-27): the merge enforces foreground = its
                // target itself, so the pressed-from rule holds even
                // if a future caller reaches this branch without the
                // Load menu's origin discipline.
                c !== Mt && sxLoadProfileMap(c);
                if (e.importedChildren && "object" == typeof e.importedChildren) {
                    const ma = Object.assign({}, at[c] || {});
                    Object.values(e.importedChildren).forEach(en => {
                        if (!en || "object" != typeof en) return;
                        const t = sxCreateImportedTopic(ma, en.label, en.parentId);
                        t && Ke.add(t.id);
                    }), at[c] = ma;
                }
                importProfileRatings(c, e), ingestProfileSections(c, e, noteDropped, !0), e.droppedKeys = parked.concat(dropped), droppedKeyRecords[c] = e.droppedKeys,
                sxPairLoadInto = null, sxCloseModalDialog(Sg), sxTouchProfile(c), sxMergeSaveNow(c), sxSel(c), sxSel(null, "dismiss"), sxRenderProfileTabs(), sxRequestMapPaint({
                    animate: !1,
                    forceRepaint: !0
                }), sxApplyMapFit(), n.quiet || sxShowStatusToast(`Loaded into ${wt[c]}: the file's ${Object.keys(e.ratings || {}).length} ratings merged with the pair's existing data.${dropped.length ? ` ${dropped.length} ${1 === dropped.length ? "entry was" : "entries were"} not loaded because their topic keys match no current topic.` : ""}`, {
                    persistent: !0
                });
                return c;
            }
            const o = function(e) {
                if (!sxFindProfileByName(e)) return e;
                let t = 2, n = "";
                do {
                    const i = ` (${t++})`;
                    n = e.slice(0, Math.max(1, 40 - i.length)).trimEnd() + i;
                } while (sxFindProfileByName(n));
                return n;
            }(i), c = sxAllocateProfileId(o);
            SX_PROFILE_RECORD_LISTS.forEach(e => e[c] = {}), wt[c] = o, profileUuids[c] = sxValidProfileUuid(e.identity && e.identity.id) ? String(e.identity.id).toLowerCase() : sxValidProfileUuid(e.profileUuid) ? String(e.profileUuid).toLowerCase() : makeProfileUuid(), sampleProfileFlags[c] = !0 === e.sampleProfile || Boolean(e.archetype), rt[c] = sxNormalizeGenders(null != e.gender ? e.gender : e.identity && e.identity.gender), pz[c] = String(null != e.pronouns ? e.pronouns : e.identity && e.identity.pronouns || "").trim().slice(0, 60),
            ot[c] = sxNormalizeOrientations(e.sexuality), st[c] = sxNormalizeRoles(e.roles || e.role), sxSelfLabels[c] = sxNormalizeSelfLabels(e.selfDeclaredLabels || e.selfLabels), lt[c] = sxNormalizeAgeText(e.age), ct[c] = sxNormalizeLocationText(e.location),
            dt[c] = sxSanitizePhotoRecords(e.photos), ut[c] = sxNormalizeContactRecord(e.contact), nt[c] = String(null != e.aboutMe ? e.aboutMe : e.identity && e.identity.defaultAbout || "").trim().slice(0, 1500),
            it[c] = String(e.termsOfService || "").trim().slice(0, 1500), vpt[c] = sxClampVeilLevel(null != e.veil ? e.veil : e.net),
            vht[c] = Boolean(null != e.veilEnabled ? e.veilEnabled : e.netEnabled), at[c] = a, gt[c] = e.loaderState && "object" == typeof e.loaderState ? e.loaderState : {},
            mt[c] = sxNormalizeTimers(e.completionTimes), delete ft[c], "group" === e.pairKind && (ft[c] = {
                kind: "group",
                pairOp: sxNormalizePairOp(e.pairOp)
            }), Object.keys(a).forEach(e => Ke.add(e)),
            /* Skin tag (2026-11-17): the skin this profile belongs to —
               the incoming file's own tag when it carries one (a Remember
               restore or a re-imported export), else the skin on screen
               right now. Jw() shows a tab only for the current skin
               (untagged = legacy, shows everywhere). */
            profileSkins[c] = "string" == typeof e.skin && e.skin ? e.skin : window.SX.SX_ACTIVE_SKIN || "sexcapades",
            sxProfileColor(c);
            // Identity defaults ride with the record (2026-12-16):
            // defaultName/defaultAbout from the payload identity when
            // carried, else this import's name/about become the
            // defaults. wt/nt above stay this map's overrides.
            profileIdentities[c] = {
                id: profileUuids[c],
                defaultName: sxCleanIdentityName(e.identity && e.identity.defaultName || i),
                defaultAbout: sxCleanIdentityAbout(e.identity && null != e.identity.defaultAbout ? e.identity.defaultAbout : nt[c]),
                gender: sxNormalizeGenders(e.identity && null != e.identity.gender ? e.identity.gender : rt[c]),
                pronouns: String(e.identity && null != e.identity.pronouns ? e.identity.pronouns : pz[c] || "").trim().slice(0, 60)
            };
            importProfileRatings(c, e), ingestProfileSections(c, e, noteDropped, !1), e.ratingSources && "object" == typeof e.ratingSources && Object.keys(e.ratingSources).forEach(k => {
                r.has(k) || noteDropped(k, "ratingSources", e.ratingSources[k]);
            });
            sxActualRestore(c, e, reveal);
            // Conversation history restore (2026-12-13 ruling): a
            // private Backup brings history back; a shared profile
            // brings fatigue only; reveal/blind and sample imports
            // receive neither (sxHistoryRestore fails closed).
            if ("function" == typeof sxHistoryRestore) sxHistoryRestore(c, e, reveal);
            const u = reveal ? sxBlindFilter(c, revealIds, revealOp) : null;
            if (reveal) { gt[c] = {}; mt[c] = {}; delete ft[c]; importTopicNames = null; }
            sxCloseModalDialog(Sg);
            const p = !reveal && Object.prototype.hasOwnProperty.call(e, "importAttention");
            !reveal && e.importAttention && "object" == typeof e.importAttention && [ "nodes", "newest" ].forEach(nm => {
                Array.isArray(e.importAttention[nm]) && e.importAttention[nm].forEach(id => {
                    if ("string" != typeof id || sxResolveNode(id) || a[id]) return;
                    noteDropped(id, "importAttention", id);
                });
            }), e.droppedKeys = reveal ? [] : parked.concat(dropped), droppedKeyRecords[c] = e.droppedKeys, n.quiet || reveal || !0 === e.sampleProfile || showImportResultDialog(o, Object.keys(vt[c]).length, dropped, retired);
            return (n.autoSelect ? sxAutoSelect(c) : sxClearSelectionColor(c)), sxLoadLanding(c, n), sxLandProfileOnMap(c, {
                ratings: vt[c],
                annotations: Qe[c],
                notes: tt[c],
                children: at[c]
            }, {
                noFlash: !0 === e.noFlash,
                hasAttentionState: p,
                attentionState: reveal ? null : e.importAttention
            }), (e.sampleProfile || e.archetype || sampleProfileFlags[c] ? sxClearProfileDirty(c) : (sxTouchProfile(c), sxMergeSaveNow(c))), (!reveal && sxAdoptDraftRatings(c)) && sxRequestMapPaint(), sxSetImportStatus(""), xg.textContent = "", n.quiet || (o !== i && sxShowStatusToast(`Imported as ${o}`),
            sxMissingDetailKeys(c).length && t.setTimeout(() => sxOpenProfileDetails(c), 0)), u && sxShowStatusToast(u.failed ? "Reveal comparison failed; no incoming topics were retained." : "Reveal kept "+u.kept+" qualifying incoming topics. The original static file is unchanged and still contains its Veil-cleared ratings.", {
                persistent: !0
            }), c;
        }
