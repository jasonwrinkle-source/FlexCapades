        // Profile serializers (export-pack split, 2026-12-22):
        // sxSerializeProfileOut + sxShareProfileSubset stay CORE
        // (bootstrap), not in the lazy export pack, because
        // sxBuildProfileRecord, the local remember-save, and the
        // importer serialize synchronously and cannot await a pack
        // load. Moved verbatim out of 05cb-share-export-card.js;
        // pack code reaches them through the scope accessor.
        function sxSerializeProfileOut(e, t, n = "", includePrivate = false) {
            // E4a (slug-gap design-away, 2026-10-22): every serialization
            // of a profile that leaves the app passes through here (full
            // profile, filtered export, share payload, Sync Card), and
            // topic data travels by canonical topic id (t####) only. Any
            // stored topic key still spelled as a slug - generated or
            // frozen-legacy - is rewritten to its id on the way out via
            // Vw (idk). Keys that are valid non-topic stored keys (cat-…,
            // subcategory-…, subtopic-… children) are not slug spellings
            // and keep their form.
            // Gap 2 (2026-11-30): per-note private/shared split. The
            // local save ("remember profiles") uses this same serializer,
            // so filtering here unconditionally would DELETE private notes
            // on the next reload. `includePrivate` separates the two
            // uses: local saves pass true (all ratings, Veil-hidden topics,
            // and all notes + per-string noteShared state, so nothing is
            // lost); every share/export/QR/sync-card path passes false
            // (Veiled topics stripped at egress per 2026-12-04 ruling;
            // only explicitly shared note STRINGS travel — privacy fix
            // 2026-12-11, sharing is per string, so a private string on
            // a topic with a shared string never rides along). A note
            // string is private by default (owner's ruling); only an
            // explicit share includes it on shared surfaces.
            let effAllowed = includePrivate ? t : ("function" == typeof sxVeilFilterAllowedIds ? sxVeilFilterAllowedIds(e, t) : t);
            // Responsacapades extra protection: real answers excluded
            // from shared artifacts by default (share/export subset/
            // sync-card/Discord push). Local remember-save and an
            // explicit Backup file (includePrivate) keep them — that
            // is the opt-in. Ordinary Veiled rules apply on top.
            if (!includePrivate && effAllowed && typeof effAllowed.forEach === "function") {
                const gated = new Set();
                effAllowed.forEach(id => {
                    if (String(id).indexOf("responsa:") !== 0 && !/^xra\d{4}$/.test(String(id))) gated.add(id);
                });
                effAllowed = gated;
            }
            const idk = k => Vw[k] || k, i = e => Object.fromEntries(Object.entries(e || {}).map(([k, v]) => [ idk(k), v ]).filter(([e]) => effAllowed.has(e))), a = Object.fromEntries(Object.entries(vt[e] || {}).map(([k, v]) => [ idk(k), v ]).filter(([e]) => effAllowed.has(e))), r = function(e, t = null) {
                const n = {}, i = Ze[e] || {};
                return Object.entries(vt[e] || {}).forEach(([e, a]) => {
                    const k = idk(e);
                    if (t && !t.has(k)) return;
                    const r = "number" == typeof a ? [ "give", "receive" ] : Object.keys(a || {});
                    r.length && r.forEach(t => {
                        const s = "string" == typeof i[k]?.[t] ? i[k][t] : "string" == typeof i[e]?.[t] ? i[e][t] : null;
                        s && "manual" !== s && ((n[k] || (n[k] = {}))[t] = s);
                    });
                }), n;
            }(e, effAllowed), o = i(Qe[e]), s = i(Je[e]), l = i(et[e]), d = i(at[e]), u = [], p = [], h = [], g = [], m = [], f = [];
            // Notes, merged by canonical topic id (a slug-spelled key
            // and its canonical key are the same topic; neither may
            // overwrite the other). `c` is every string (local save);
            // `sharedNotes` is only the explicitly shared strings
            // (share/export); `sharedFlags` is the per-topic export
            // spelling — true (all shared), false (none), or the
            // shared-string array (mixed).
            const c = {}, sharedNotes = {}, sharedFlags = {};
            Object.keys(tt[e] || {}).forEach(storedKey => {
                const k = idk(storedKey);
                if (!effAllowed.has(k)) return;
                const strings = sxNoteStrings(e, storedKey);
                if (!strings.length) return;
                c[k] = [ ...new Set([ ...(c[k] || []), ...strings ]) ];
                const shared = sxSharedNoteStrings(e, storedKey);
                if (shared.length) sharedNotes[k] = [ ...new Set([ ...(sharedNotes[k] || []), ...shared ]) ];
            });
            Object.keys(c).forEach(k => {
                const shared = sharedNotes[k] || [];
                sharedFlags[k] = !shared.length ? false : shared.length === c[k].length ? true : shared.slice();
            });
            const out = (effAllowed.forEach(t => {
                if (!(sxNodeRegistry[t] || sxNodeById(t) || (at[e] || {})[t])) return;
                const n = sxDecodeTopicStance(t, e), i = o[t];
                "favorite" === i && h.push(t), "limit" === i && g.push(t), s[t] && m.push(t), l[t] && f.push(t), 
                (typeof sxAverageKnownPoles === "function" ? sxAverageKnownPoles(t, e) : null) !== null ? (sxAverageKnownPoles(t, e) > 35 ? u.push(t) : sxAverageKnownPoles(t, e) >= 0 && p.push(t)) : (n.giveKnown && n.give > 35 || n.receiveKnown && n.receive > 35 ? u.push(t) : (n.giveKnown && n.give >= 0 || n.receiveKnown && n.receive >= 0) && p.push(t));
            }), {
                app: "capades",
                version: 17,
                profileName: n || wt[e] || "Profile",
                profileUuid: profileUuids[e] || (profileUuids[e] = makeProfileUuid()),
                /* Cross-map identity (2026-12-16, Jason): identity.id is
                   the profileUuid — the same person on every map, no
                   account. defaultName/defaultAbout are the defaults
                   that prepopulate another map's display name/about;
                   profileName/aboutMe above/below remain THIS map's
                   editable overrides. Gender/pronouns are identity
                   language and carry as defaults. A display-name
                   override passed by a masking caller also masks the
                   default name, so a masked export never leaks it. */
                identity: (function () {
                    const ident = "function" == typeof sxProfileIdentity ? sxProfileIdentity(e) : null;
                    const outIdent = ident || {
                        id: profileUuids[e],
                        defaultName: wt[e] || "Profile",
                        defaultAbout: String(nt[e] || ""),
                        gender: sxNormalizeGenders(rt[e]),
                        pronouns: String(pz[e] || "")
                    };
                    if (n && n !== wt[e]) outIdent.defaultName = n;
                    return outIdent;
                })(),
                sampleProfile: Boolean(sampleProfileFlags[e]),
                /* Skin tag (2026-11-17, 2026-11-21): always include the skin
                   name on exported profiles so re-imports and cross-skin
                   import checks know which map this profile is for. */
                skin: profileSkins[e] || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades",
                gender: sxNormalizeGenders(rt[e]),
                pronouns: String(pz[e] || ""),
                sexuality: sxNormalizeOrientations(ot[e]),
                roles: "sexcapades" === String(profileSkins[e] || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase() ? sxNormalizeRoles(st[e]) : [],
                // Self-declared "I call myself" labels (2026-12-17):
                // unrated, never scored; Sex profiles only, so they
                // never leak unlabelled into vanilla exports.
                ...((() => { const skin = String(profileSkins[e] || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase(); const labels = "function" == typeof sxNormalizeSelfLabels ? sxNormalizeSelfLabels(sxSelfLabels[e]).filter(v => "sexcapades" === skin ? !v.startsWith("map-archetype:") : v.startsWith(`map-archetype:${skin}:`)) : []; return labels.length ? { selfDeclaredLabels: labels } : null; })() ? {
                    selfDeclaredLabels: (() => { const skin = String(profileSkins[e] || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase(); return sxNormalizeSelfLabels(sxSelfLabels[e]).filter(v => "sexcapades" === skin ? !v.startsWith("map-archetype:") : v.startsWith(`map-archetype:${skin}:`)); })(),
                    selfDeclaredLabelsNote: "Self-declared labels (I call myself) — unrated, never used in scoring or matching."
                } : {}),
                age: sxNormalizeAgeText(lt[e]),
                location: sxNormalizeLocationText(ct[e]),
                photos: sxClonePhotoRecords(dt[e]),
                color: sxProfileColor(e),
                veil: sxClampVeilLevel(vpt[e]),
                veilEnabled: Boolean(vht[e]),
                net: sxClampVeilLevel(vpt[e]),
                netEnabled: Boolean(vht[e]),
                ratings: a,
                ratingSources: r,
                annotations: o,
                fantasyOnly: s,
                alreadyTried: l,
                notes: includePrivate ? c : sharedNotes,
                noteShared: includePrivate ? sharedFlags : Object.fromEntries(Object.keys(sharedNotes).map(k => [ k, true ])),
                importedChildren: d,
                droppedKeys: includePrivate || !("function" == typeof sxIsVeilEnabled && sxIsVeilEnabled(e)) ? (droppedKeyRecords[e] || []).slice() : [],
                importAttention: sxCollectImportAttention(e, effAllowed),
                completionTimes: sxNormalizeTimers(mt[e]),
                contact: sxCountFilledContacts(ut[e]) ? sxNormalizeContactRecord(ut[e]) : void 0,
                aboutMe: String(nt[e] || ""),
                termsOfService: String(it[e] || ""),
                lists: {
                    favorites: h,
                    limits: g,
                    fantasies: m,
                    tried: f,
                    enthusiasticFor: u,
                    curiousAbout: p
                }
            });
            // E4a: the attention lists get the same travel-by-id
            // normalization, then the file is made self-describing:
            // "taxonomyVersion" names the catalog it was written
            // against, and "topicNames" records the current display
            // label of every topic id contained anywhere in the file
            // (ratings + side maps), so a future reader can interpret
            // the file by the sender's meanings even after a topic is
            // renamed or retired. Additive fields only - the profile
            // format version is unchanged and existing loaders ignore
            // unknown fields.
            const att = out.importAttention;
            att && (att.nodes = (att.nodes || []).map(idk), att.newest = (att.newest || []).map(idk));
            const contained = new Set;
            [ out.ratings, out.ratingSources, out.annotations, out.fantasyOnly, out.alreadyTried, out.notes ].forEach(map => {
                map && Object.keys(map).forEach(k => contained.add(k));
            }), att && [ ...(att.nodes || []), ...(att.newest || []) ].forEach(k => contained.add(k)), [ out.lists.favorites, out.lists.limits, out.lists.fantasies, out.lists.tried, out.lists.enthusiasticFor, out.lists.curiousAbout ].forEach(list => (list || []).forEach(k => contained.add(k)));
            const names = {};
            contained.forEach(k => {
                const label = topicLabelById[k];
                "string" == typeof label && label && (names[k] = label);
            }), out.taxonomyVersion = TAXONOMY_VERSION, out.topicNames = names;
            // LLM-proposed local topics (Tiers 1+2, 2026-12-17):
            // promoted topics travel explicitly labelled yours/local;
            // import is opt-in per topic, never silent.
            try {
                if (window.SX && typeof window.SX.sxLocalTopicsForExport === "function") {
                    const locals = window.SX.sxLocalTopicsForExport(contained);
                    if (locals.length) {
                        out.localTopics = locals;
                        locals.forEach(t => { names[t.id] = t.name; });
                    }
                }
            } catch (e) { /* local topics stay on this device */ }
            // Pair identity, INTERIM (split-center stage, 2026-10-27):
            // a pair profile's kind and operation ride in the profile
            // payload, so an exported or device-remembered pair still
            // says WHAT KIND of profile it is after the trip. This is
            // deliberately not a fuller identity scheme: the pair's
            // source identities do NOT ride along (flagged, not
            // built), so a restored pair cannot recompute or split
            // its center until its members are present again - the
            // import side restores exactly these two fields, as a
            // minimal pair record every compute path already guards
            // against (Rd, sxRefreshGroupOwn and Kd all require the
            // source snapshots this payload does not carry).
            const sxPairRec = ft[e];
            sxPairRec && "group" === sxPairRec.kind && (out.pairKind = "group", out.pairOp = sxNormalizePairOp(sxPairRec.pairOp));
            // Conversation history (2026-12-13 ruling): local save /
            // private Backup (includePrivate) carries per-person
            // history with all other profile data; every share /
            // sync path strips the entries even under opt-in and
            // carries only the partner-blind fatigue summary,
            // Veil-filtered. Parked dropped-key records naming
            // history are stripped on every egress so preserved-
            // unknown can never become a re-export back door.
            if (Array.isArray(out.droppedKeys)) out.droppedKeys = out.droppedKeys.filter(rec => !rec || (rec.section !== "conversationHistory" && rec.section !== "conversationFatigue" && rec.key !== "conversationHistory" && rec.key !== "conversationFatigue"));
            if ("function" == typeof sxHistoryAttach) sxHistoryAttach(out, e, { mode: includePrivate ? "local-backup" : "share", allowedIds: effAllowed });
            if (!includePrivate && window.SX && typeof window.SX.SX_STRIP_RESPONSA === "function") window.SX.SX_STRIP_RESPONSA(out);
            return out;
        }
        function sxShareProfileSubset(e, t, n = !1, i = "", a = !1) {
            const r = sxSerializeProfileOut(e, t, n ? i || wt[e] || "Profile" : "Shared profile");
            // Blind/reveal shares carry no fatigue summary either:
            // topic coverage is inference-sensitive and reveal is
            // fail-closed. History entries never ride any share.
            // Blind/reveal also carries no roster identity: the
            // profile ID would link the reveal to the person's
            // cross-map identity, and reveal is fail-closed.
            if (a) { r.blind = !0; delete r.conversationFatigue; delete r.conversationHistory; delete r.identity; delete r.profileUuid; }
            if (n) return r;
            // E4a: the share subset is self-describing too, with
            // topicNames restricted to the topics this subset carries.
            const names = {};
            return [ r.ratings, r.annotations, r.fantasyOnly, r.alreadyTried ].forEach(map => {
                map && Object.keys(map).forEach(k => {
                    const label = topicLabelById[k];
                    "string" == typeof label && label && (names[k] = label);
                });
            }), {
                app: r.app,
                version: r.version,
                taxonomyVersion: r.taxonomyVersion,
                skin: r.skin || profileSkins[e] || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades",
                topicNames: names,
                profileName: "Shared profile",
                ...a ? {
                    blind: !0
                } : {},
                ratings: r.ratings,
                annotations: r.annotations,
                fantasyOnly: r.fantasyOnly,
                alreadyTried: r.alreadyTried
            };
        }
