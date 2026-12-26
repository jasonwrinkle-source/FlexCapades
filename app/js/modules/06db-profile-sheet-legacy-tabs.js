        // FROZEN LEGACY TABLE (Kw): old topic-slug spellings -> current
        // generated slugs, merged over the auto-generated slug->id map when
        // old profile files are imported. It covers only spellings that
        // shipped before profiles began traveling by topic ID (slug-gap
        // fix, 2026-10-22). It is a closed set - never extend it for
        // post-fix files - and it retires at v4.5 (Jason, 2026-11-29:
        // already past v4.0, retirement bumped rather than executed).
        const Gw = "topic-impact-pain-body-modification-whipping", Kw = Object.freeze({
            [Gw]: "topic-impact-pain-body-modification-whips",
            "topic-impact-pain-body-modification-canes": "topic-impact-pain-body-modification-caning",
            "topic-clothing-materials-objects-diaper": "topic-clothing-materials-objects-diapers",
            "topic-fantasy-transformation-genderplay": "topic-fantasy-transformation-gender-play",
            "topic-roleplay-identity-doctor-nurse-roleplay": "topic-roleplay-identity-doctor-nurse",
            "topic-impact-pain-body-modification-clamps-and-clips": "topic-impact-pain-body-modification-clamps",
            "topic-clothing-materials-objects-spandex": "topic-clothing-materials-objects-lycra-spandex",
            "topic-bondage-restriction-suspension": "topic-bondage-restriction-suspension-bondage",
            "topic-primal-pursuit-predator-prey": "topic-primal-pursuit-hunter-prey",
            "topic-impact-pain-body-modification-scratch-bite-play": "topic-primal-pursuit-biting-scratching",
            "topic-sensation-atmosphere-wax": "topic-sensation-atmosphere-wax-temperature",
            "topic-sensation-atmosphere-electro-sensation": "topic-sensation-atmosphere-electrical-play",
            "topic-impact-pain-body-modification-artistic-cutting": "topic-impact-pain-body-modification-cutting",
            "topic-impact-pain-body-modification-decorative-cutting": "topic-impact-pain-body-modification-cutting",
            "topic-impact-pain-body-modification-needles-piercing": "topic-impact-pain-body-modification-needle-play",
            "topic-impact-pain-body-modification-play-piercing": "topic-impact-pain-body-modification-needle-play",
            "topic-impact-pain-body-modification-piercings": "topic-impact-pain-body-modification-needle-play",
            "topic-bondage-restriction-japanese-bondage": "topic-bondage-restriction-rope-bondage",
            "topic-bondage-restriction-hojojutsu": "topic-bondage-restriction-rope-bondage",
            "topic-bondage-restriction-hemp-rope": "topic-bondage-restriction-rope-bondage",
            "topic-bondage-restriction-decorative-rope": "topic-bondage-restriction-rope-bondage",
            "topic-clothing-materials-objects-corsetry": "topic-clothing-materials-objects-corsets",
            "topic-clothing-materials-objects-corset-training": "topic-clothing-materials-objects-corsets",
            "topic-clothing-materials-objects-corset-cinching": "topic-clothing-materials-objects-corsets",
            "topic-body-focus-appearance-tattoos": "topic-body-focus-appearance-body-modification",
            "topic-body-focus-appearance-tattoo-body-modification-focus": "topic-body-focus-appearance-body-modification",
            "topic-service-ritual-sex-magick": "topic-service-ritual-spiritual-play",
            "topic-service-ritual-sacred-sexuality": "topic-service-ritual-spiritual-play",
            "topic-service-ritual-spiritual-bdsm": "topic-service-ritual-spiritual-play",
            "topic-watching-exposure-settings-victorian-pornography": "topic-watching-exposure-settings-vintage-porn",
            "topic-sensation-atmosphere-cigars": "topic-sensation-atmosphere-smoking",
            "topic-sex-acts-douching": "topic-fluids-messy-play-douching",
            "topic-sex-acts-vaginal-fisting": "topic-sex-acts-fisting",
            "topic-sex-acts-tearing-off-clothing": "topic-psychological-dynamics-tearing-off-clothing",
            "topic-body-focus-appearance-foot-massage": "topic-service-ritual-foot-massage",
            "topic-body-focus-appearance-depilation-shaving": "topic-body-focus-appearance-depilation",
            "topic-sensation-atmosphere-liquor": "topic-fluids-messy-play-liquor",
            "topic-clothing-materials-objects-panty-sniffing": "topic-sensation-atmosphere-panty-sniffing",
            "topic-clothing-materials-objects-food-messy-play": "topic-fluids-messy-play-chocolate",
            "topic-clothing-materials-objects-showerheads": "topic-bondage-restriction-waterbondage",
            "topic-bondage-restriction-tape-wrapping": "topic-bondage-restriction-tape",
            "topic-roleplay-identity-doctor-nurse-play": "topic-roleplay-identity-doctor-nurse",
            "topic-body-focus-appearance-toes-and-feet": "topic-body-focus-appearance-toes",
            "topic-bondage-restriction-blindfolded-restraint": "topic-bondage-restriction-blindfold",
            "topic-bondage-restriction-caging-confinement": "topic-bondage-restriction-caging",
            "topic-bondage-restriction-crucifixion-play": "topic-bondage-restriction-crucifixion",
            "topic-bondage-restriction-cuffs-straps": "topic-bondage-restriction-cuffs",
            "topic-bondage-restriction-encasement-fetish": "topic-bondage-restriction-encasement",
            "topic-bondage-restriction-furniture-restraint": "topic-bondage-restriction-furniture",
            "topic-bondage-restriction-medieval-devices": "topic-bondage-restriction-medieval",
            "topic-bondage-restriction-spreaders-bars": "topic-bondage-restriction-spreaders",
            "topic-impact-pain-body-modification-sadism": "topic-psychological-dynamics-sadism",
            "topic-partner-configurations-gangbang-fantasy": "topic-partner-configurations-gangbang",
            "topic-psychological-dynamics-hypnosis-mind-control-fantasy": "topic-psychological-dynamics-hypnosis",
            "topic-psychological-dynamics-praise-in-scene": "topic-psychological-dynamics-praise",
            "topic-psychological-dynamics-small-penis-humiliation": "topic-psychological-dynamics-sph-humiliation",
            "topic-roleplay-identity-1950s-household": "topic-roleplay-identity-1950s",
            "topic-roleplay-identity-age-play-between-adults": "topic-roleplay-identity-age-play",
            "topic-roleplay-identity-captivity-kidnapping": "topic-roleplay-identity-kidnapping",
            "topic-roleplay-identity-caregiver-roles-adults": "topic-roleplay-identity-caregiver",
            "topic-roleplay-identity-consensual-non-consent-fantasy": "topic-roleplay-identity-cnc-fantasy",
            "topic-roleplay-identity-damsels-in-distress": "topic-roleplay-identity-damsels",
            "topic-roleplay-identity-historical-fantasy": "topic-roleplay-identity-historical",
            "topic-roleplay-identity-medical-play": "topic-roleplay-identity-medical",
            "topic-roleplay-identity-pet-play": "topic-roleplay-identity-pet",
            "topic-roleplay-identity-piggy-play": "topic-roleplay-identity-piggy",
            "topic-roleplay-identity-pony-play": "topic-roleplay-identity-pony",
            "topic-roleplay-identity-puppy-play": "topic-roleplay-identity-puppy",
            "topic-roleplay-identity-sister-brother-roleplay": "topic-roleplay-identity-siblings",
            "topic-roleplay-identity-teacher-student-roleplay": "topic-roleplay-identity-teacher-student",
            "topic-roleplay-identity-vampires-gothic": "topic-roleplay-identity-vampires",
            "topic-roleplay-identity-victorian-lifestyles": "topic-roleplay-identity-victorian",
            "topic-sex-acts-anal-training": "topic-sex-acts-training",
            "topic-sex-acts-fingering-mouths": "topic-sex-acts-mouth-fingering",
            "topic-sex-acts-fucking-machines": "topic-sex-acts-machines",
            "topic-sex-acts-urethral-fucking": "topic-sex-acts-urethral",
            "topic-sex-acts-vacuum-pumping": "topic-sex-acts-pumping",
            "topic-sex-acts-vaginal-stretching": "topic-sex-acts-stretching",
            "topic-body-focus-appearance-feet-footwear": "topic-body-focus-appearance-feet"
        }), zw = Object.freeze(Object.fromEntries(h.flatMap(e => e.topics.map(t => [ sxBuildTopicSlugId(e.name, sxName(t)), sxResolveTopicId(t) ])))), Vw = Object.freeze(Object.assign({}, zw, Object.fromEntries(Object.entries(Kw).map(([e, t]) => [ e, zw[t] || t ]))));
        // BURIAL REGISTRY (E4b, slug-gap design-away, 2026-10-22): when
        // the owner rules a topic DELETED from the taxonomy (rather than
        // renamed, split, or merged), its canonical id is entered here
        // at the moment of the ruling, with a one-line reason. Ingest
        // then reports that id's entries as deliberately retired: they
        // are never stored in ratings or side maps, never parked on
        // profile.droppedKeys, and never shown in On Deck. Only
        // canonical ids (t####) belong in this registry - a slug
        // spelling of a deleted topic is not buried; it parks like any
        // other unrecognized spelling.
        const BURIED_TOPIC_IDS = Object.freeze({
            t0001: "Direction (topic deleted)"
        });
        // Explicit ingest resolution order (E4b): a single incoming key
        // resolves through exactly these stages, in this order -
        // (1) a canonical topic id present in the catalog resolves from
        // the catalog alone and never consults any table; (2) the
        // generated slug for a current topic; (3) the FROZEN LEGACY
        // TABLE (Kw), whose target is a generated slug (resolved
        // through zw) or, defensively, a canonical id; (4) no
        // resolution - the caller parks the key. Burial is checked
        // between (1) and (2): a buried id is canonical in form but
        // absent from the catalog, and only a literal canonical id can
        // match the registry, so slug spellings never reach it. This
        // order is what lets a post-fix file load by ID with the rename
        // table bypassed entirely.
        function resolveIngestKey(key) {
            if ("string" != typeof key || !key) return null;
            if (topicLabelById[key]) return {
                id: key,
                via: "id"
            };
            if (Object.prototype.hasOwnProperty.call(BURIED_TOPIC_IDS, key)) return {
                id: key,
                via: "buried"
            };
            if (zw[key]) return {
                id: zw[key],
                via: "slug"
            };
            if (Object.prototype.hasOwnProperty.call(Kw, key)) {
                const target = Kw[key];
                if (zw[target]) return {
                    id: zw[target],
                    via: "legacy"
                };
                if (topicLabelById[target]) return {
                    id: target,
                    via: "legacy"
                };
                return null;
            }
            return null;
        }
        function sxRewriteLegacySlugs(e) {
            if (!e || "object" != typeof e) return e;
            // SUNSET (slug-gap design-away, 2026-10-22): this is the
            // legacy slug-resolution path - incoming keys are rewritten
            // through Vw, the generated slug->id map merged with the
            // FROZEN LEGACY TABLE (Kw). The frozen legacy rename table
            // and this slug-spelling resolution fallback retire at v4.5
            // (bumped from v4.0 by Jason, 2026-11-29):
            // post-fix files travel by topic ID and never consult them.
            // They remain only so pre-fix slug-keyed files resolve one
            // last time, after which the profile re-saves by ID.
            // E4b: the rewrite map is built in the explicit resolution
            // order of resolveIngestKey - generated slugs (stage 2) are
            // entered first and a frozen legacy entry (stage 3) can
            // never shadow one. Canonical topic ids (stage 1) are not
            // keys of this map at all: they resolve from the catalog
            // alone and pass through here untouched, and buried ids are
            // likewise left for rk to report as retired.
            const t = {};
            Object.entries(zw).forEach(([k, v]) => {
                t[k] = v;
            }), Object.entries(Kw).forEach(([k, v]) => {
                Object.prototype.hasOwnProperty.call(t, k) || (t[k] = zw[v] || v);
            });
            Object.entries(LEGACY_NODE_IDS).forEach(([k, v]) => {
                // xqu0047 -> xqu0046 is Quest-only (Jason's ruling, 2026-11-28):
                // while Quanta is active, xqu0047 names a live Quanta topic in
                // pre-rename profiles and must not resolve to the Quest survivor.
                if (k === "xqu0047" && typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN === "quantacapades") return;
                Object.prototype.hasOwnProperty.call(t, k) || (t[k] = v);
            });
            if (e.importedChildren && "object" == typeof e.importedChildren) {
                const n = {};
                Object.entries(e.importedChildren).forEach(([e, i]) => {
                    if (!i || "object" != typeof i) return;
                    const a = (resolveIngestKey(i.parentId) || {}).id || t[i.parentId] || i.parentId, r = sxCleanImportLabelText(i.label), o = a && r ? "subtopic-" + sxSlugifyLabel(a) + "-" + sxSlugifyLabel(r) : e;
                    e !== o && (t[e] = o), i.id && i.id !== o && (t[i.id] = o), n[o] = Object.assign({}, i, {
                        id: o,
                        parentId: a
                    });
                }), e.importedChildren = n;
            }
            const n = (e, t) => {
                if (void 0 === t) return e;
                // LIMITS COMPLETENESS (repair): when two stored keys canonicalize
                // to the same topic, the merged rating keeps the MOST RESTRICTIVE
                // (lowest) value per direction. The old max-merge silently erased
                // a stated deep-red at import time - e.g. a payload carrying both
                // "topic-sex-acts-vaginal-fisting" (-100/-90) and a milder duplicate
                // key for the same topic stored only the mild value, so the topic
                // never reached the checklist's red list.
                const i = e => {
                    if ("object" != typeof e && Number.isFinite(Number(e))) return {
                        give: Number(e),
                        receive: Number(e)
                    };
                    if (!e || "object" != typeof e) return null;
                    const t = {};
                    return [ "give", "receive" ].forEach(n => {
                        Object.prototype.hasOwnProperty.call(e, n) && Number.isFinite(Number(e[n])) && (t[n] = Number(e[n]));
                    }), Object.keys(t).length ? t : null;
                }, a = i(e), r = i(t);
                if (!a) return t;
                if (!r) return e;
                if ("object" != typeof e && "object" != typeof t) return Math.min(Number(e), Number(t));
                const o = {};
                return [ "give", "receive" ].forEach(e => {
                    const t = [ a[e], r[e] ].filter(Number.isFinite);
                    t.length && (o[e] = Math.min(...t));
                }), Object.keys(o).length ? o : t;
            };
            return Object.entries(t).forEach(([t, i]) => {
                const a = (e, n = null) => {
                    if (!e || "object" != typeof e || !Object.prototype.hasOwnProperty.call(e, t)) return;
                    const a = e[t], r = e[i];
                    e[i] = n ? n(a, r) : void 0 === r ? a : r, delete e[t];
                };
                if (a(e.ratings, n), a(e.ratingSources, (e, t) => void 0 === t ? e : Object.assign({}, e, t)), 
                a(e.annotations), a(e.fantasyOnly), a(e.alreadyTried), e.notes && "object" == typeof e.notes && Object.prototype.hasOwnProperty.call(e.notes, t)) {
                    const n = Array.isArray(e.notes[t]) ? e.notes[t] : [], a = Array.isArray(e.notes[i]) ? e.notes[i] : [];
                    // Per-string sharing merges with the notes
                    // (privacy fix 2026-12-11): each side contributes
                    // exactly its own shared strings (true = all of
                    // that side's, array = those strings, else none),
                    // so a private string under the slug key never
                    // inherits the canonical key's sharing.
                    const sharedOf = (key, strings) => {
                        const flag = e.noteShared && Object.prototype.hasOwnProperty.call(e.noteShared, key) ? e.noteShared[key] : false;
                        return flag === true ? strings.slice() : Array.isArray(flag) ? strings.filter(s => flag.includes(s)) : [];
                    };
                    const shared = [ ...new Set([ ...sharedOf(i, a), ...sharedOf(t, n) ]) ];
                    e.notes[i] = [ ...new Set([ ...a, ...n ]) ], delete e.notes[t];
                    if (e.noteShared && "object" == typeof e.noteShared) {
                        e.noteShared[i] = !shared.length ? false : shared.length === e.notes[i].length ? true : shared;
                        delete e.noteShared[t];
                    }
                }
                e.importAttention && "object" == typeof e.importAttention && [ "nodes", "newest" ].forEach(n => {
                    Array.isArray(e.importAttention[n]) && (e.importAttention[n] = [ ...new Set(e.importAttention[n].map(e => e === t ? i : e)) ]);
                }), e.lists && "object" == typeof e.lists && Object.keys(e.lists).forEach(n => {
                    Array.isArray(e.lists[n]) && (e.lists[n] = [ ...new Set(e.lists[n].map(e => e === t ? i : e)) ]);
                });
            }), e;
        }
        let Xw = null;
        function sxRenameInputMarkup(e, t, n) {
            return `<span class="profile-tab is-editing"><input class="profile-name-input" data-profile-name-input type="text" maxlength="40" autocomplete="off" value="${sxEscapeHtmlText(t)}" placeholder="Profile name" aria-label="${sxEscapeHtmlText(n)}"></span>`;
        }
        function sxNormalizePairName(e) {
            // Pair-name normalization (2026-10-27): group records
            // minted before the pair glyphs were split carry the old
            // circle-cross joiner in their stored name. A bowtie
            // group's ⊗ becomes ⋈; a straight group's becomes ⊙.
            // Only group records are touched - a non-group profile's
            // name is never rewritten, whatever it contains. Jw runs
            // on every load and activation, so a legacy name is
            // corrected the first time its tab renders, and zt marks
            // the correction for the persist path like any edit.
            const rec = ft[e];
            if (!rec || "group" !== rec.kind || !wt[e] || !String(wt[e]).includes("⊗")) return;
            wt[e] = String(wt[e]).split("⊗").join(sxPairJoin(sxNormalizePairOp(rec.pairOp)).trim()), sxTouchProfile(e);
        }
        // Duplicate tab labels (owner ruling, 2026-10-27): same-name
        // tabs are told apart by a dash-plus-number suffix on the TAB
        // LABEL ONLY, counting from 2 - the first tab keeps the plain
        // label, the next gets "-2", then "-3", and so on. Profile
        // names (wt) stay clean; identity and selection ride the
        // internal profile ids (data-view), never the label. Jw resets
        // the counter at the start of every tab-strip render and the
        // strip renders profiles in vt key order, so the numbering is
        // stable across renders.
        let sxTabLabelSeen = {};
        function sxDupTabLabel(e, label) {
            const nm = wt[e];
            return sxTabLabelSeen[nm] = (sxTabLabelSeen[nm] || 0) + 1, sxTabLabelSeen[nm] > 1 ? `${label}-${sxTabLabelSeen[nm]}` : label;
        }
        function sxRenderProfileTabs() {
            sxTabLabelSeen = {};
            /* Skin tabs (2026-11-17): show only this skin's profiles.
               Untagged = legacy, shows everywhere; unknown skin =
               fail-open, shows everything. Profiles for other skins stay
               in memory (no data deleted) — their tabs reappear on
               switch-back, when the restore seam re-activates the
               remembered one. */
            const sxCurSkin = window.SX.SX_ACTIVE_SKIN || null;
            const t = sxProfileDisplayOrderIds(Object.keys(vt).filter(e => Boolean(wt[e]) && (!profileSkins[e] || !sxCurSkin || profileSkins[e] === sxCurSkin)));
            Mt && !vt[Mt] && (Mt = null), It && !vt[It] && (It = null), document.documentElement.style.setProperty("--active-profile-color", Mt && vt[Mt] ? sxProfileColor(Mt) : "var(--focus)");
            const sxPinnedSessionPid = (() => {
                try {
                    const sess = window.SX && window.SX.sxSentinelRoom && window.SX.sxSentinelRoom._ui && window.SX.sxSentinelRoom._ui.session;
                    const pid = sess && (sess.roomProfilePid || sess.hostProfilePid);
                    return pid && t.includes(pid) ? pid : null;
                } catch (err) { return null; }
            })();
            const sxHostTabId = sxPinnedSessionPid || t.find(id => !Boolean(ft[id]) && !(typeof st !== "undefined" && st && st[id])) || t[0] || null;
            const i = sxListLiveSelections(), r = Boolean(sxActiveGroupRecord()), o = i.length > 1, s = an && o, l = o || r, c = s || r, d = t.map(e => {
                sxNormalizePairName(e);
                if (Xw && Xw.id === e) return sxDupTabLabel(e, wt[e]), sxRenameInputMarkup(0, wt[e], `Rename ${wt[e]}`);
                const t = i.includes(e), n = sxProfileColor(e), o = sxDupTabLabel(e, wt[e]), s = Mt === e, l = Boolean(ft[e]), isHostTab = sxHostTabId === e, hostBadge = isHostTab ? '<span class="profile-tab-host-badge" aria-hidden="true">host</span>' : "", c = sxClampVeilLevel(vpt[e]), d = Boolean(vht[e]), u = sxInterestColor(2 * (c - 50)), h = yt[e] ? '<sup class="profile-tab-dirty" aria-hidden="true">*</sup>' : "", g = `<button type="button" class="profile-tab-veil${d ? " is-enabled" : ""}" data-profile-veil="${sxEscapeHtmlText(e)}" aria-controls="veilPopover" aria-expanded="false" aria-pressed="${d}" aria-label="${sxEscapeHtmlText(wt[e])} Veil ${d ? "on" : "off"}, level ${c}. Open Veil settings." title="Veil ${d ? "on" : "off"} · ${c}" style="--veil-color:${u}"><svg viewBox="0 0 24 16" aria-hidden="true" focusable="false"><path class="veil-icon-cloth" d="M12 2.4C9.1 2.4 6.7 2.9 4.9 3.8C5.4 7 5.2 10.2 3.5 13.6C5.4 12.6 7.2 12.3 9 13.4C10 12.6 11 12 12 11.7C13 12 14 12.6 15 13.4C16.8 12.3 18.6 12.6 20.5 13.6C18.8 10.2 18.6 7 19.1 3.8C17.3 2.9 14.9 2.4 12 2.4Z"/><path class="veil-icon-fold" d="M8.2 3.9C8.5 6.8 8.4 9.7 7.5 12.6M15.8 3.9C15.5 6.8 15.6 9.7 16.5 12.6M12 4.2V11.4"/></svg></button>`, heatBtn = `<button type="button" class="profile-tab-heat" data-profile-heat="${sxEscapeHtmlText(e)}" data-sx-term="heatMax,heatMin" aria-controls="heatPopover" aria-expanded="false" aria-label="${sxEscapeHtmlText(wt[e])} ${l ? "Group Heat" : "Heat"} ${sxEscapeHtmlText(sxHeatZone(sxHeatDisplayFor(e)))}. Open Heat settings." title="${l ? "Group Heat" : "Heat"} · ${sxEscapeHtmlText(sxHeatZone(sxHeatDisplayFor(e)))}"><svg class="sx-heat-flame" aria-hidden="true" focusable="false" viewBox="0 0 16 16"><path fill="currentColor" d="M8 14c-4-2-4-6-1-9 0 3 2 2 2-3 4 4 5 8-1 12Zm0 0c-2-1-2-3 0-5 2 2 2 4 0 5"/></svg><span class="sx-heat-zone">${sxEscapeHtmlText(sxHeatZone(sxHeatDisplayFor(e)))}</span><svg class="sx-heat-flame" aria-hidden="true" focusable="false" viewBox="0 0 16 16"><path fill="currentColor" d="M8 14c-4-2-4-6-1-9 0 3 2 2 2-3 4 4 5 8-1 12Zm0 0c-2-1-2-3 0-5 2 2 2 4 0 5"/></svg></button>`, loadBtn = `<button type="button" class="profile-tab-load" data-profile-load="${sxEscapeHtmlText(e)}" aria-haspopup="menu" aria-expanded="false" aria-label="Load or import data for ${sxEscapeHtmlText(wt[e])}" data-ui-tooltip="Take a test or import profile data." data-tooltip-tap-first><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v10"/><path d="m7 9 5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg></button>`;
                return `<span class="profile-tab${isHostTab ? " is-host-session" : ""}" draggable="true" data-profile-tab-id="${sxEscapeHtmlText(e)}" title="Drag to reorder tabs" style="--profile-color:${n}"><button type="button" class="profile-tab-save" data-save-profile="${sxEscapeHtmlText(e)}" aria-label="Export ${sxEscapeHtmlText(wt[e])}" data-ui-tooltip="Export this profile map." data-tooltip-tap-first><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 6.5 10 4h4l1.5 2.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h3.5Z"/><circle cx="12" cy="13" r="3.5"/></svg></button>${g}${heatBtn}${loadBtn}<button type="button" role="tab" data-view="${sxEscapeHtmlText(e)}" class="profile-tab-button has-profile-color ${s ? "is-active " : ""}${t ? "is-selected is-multiselected " : ""}${d ? "has-veil" : ""}" style="--profile-color:${n};--veil-color:${u}" aria-selected="${s}" aria-pressed="${s}" data-ui-tooltip="${isHostTab ? "Host session profile (leftmost tab). Switch tabs to inspect others without changing your room profile. Ctrl+click (Cmd+click on Mac) adds it to the group comparison." : "Switch to this profile. Ctrl+click (Cmd+click on Mac) adds it to the group comparison."}" data-tooltip-name="${sxEscapeHtmlText(o)}" aria-label="${sxEscapeHtmlText(o)} profile, ${sxEscapeHtmlText(sxIdentityPlacardText(e))}${isHostTab ? ", host session profile" : ""}${yt[e] ? ", unsaved changes" : ""}${t ? ", selected for grouping" : ""}${d ? `, Veil on at ${c}` : ""}"><span data-profile-label data-full-label="${sxEscapeHtmlText(o)}">${sxEscapeHtmlText(o)}</span>${h}${hostBadge}</button><button type="button" class="profile-tab-close" data-close-profile="${sxEscapeHtmlText(e)}" aria-label="Close ${sxEscapeHtmlText(wt[e])} profile">×</button></span>`;
            }), u = Xw && null === Xw.id ? sxRenameInputMarkup(0, "", "Name new profile") : "", p = `<span class="profile-add-stack"><button type="button" class="profile-add" data-add-profile aria-label="Add or import a profile" aria-haspopup="menu" aria-expanded="false" title="Add or import a profile">+</button></span>`, h = d.pop() || "", g = e.byId("profileTabs"); const sxMtHtml = ""; // Operations live in Setter only (2026-12-18) — no operation icons or match tabs beside the hypermap profile tabs.
            g.classList.remove("is-empty"), e.one(".toolbar").classList.toggle("has-no-profiles", !t.length);
            const m = e.byId("firstVisitCta"), fvcDismissed = new URLSearchParams(location.search).get("hide-start-cta") === "1", fvcRestore = e.byId("showFirstVisitCta");
            m && (m.hidden = Boolean(t.length) || fvcDismissed), fvcRestore && (fvcRestore.hidden = Boolean(t.length) || !fvcDismissed), t.length ? n(g, d.join("") + (h ? `<span class="profile-tab-tail">${h}${p}</span>` : u + p) + (h ? u : "") + sxMtHtml) : n(g, u + p + sxMtHtml), 
            !dv.hidden && Qt && (bv = sxFindVeilButton(Qt) || sv), sxRefreshVeilControls(), dv.hidden || sxSetVeilPopoverOpen(!0), sxFitProfileTabLabels();
            const f = e.byId("scribeTab"), activeActions = e.byId("activeProfileActions");
            activeActions && (activeActions.hidden = !Mt || !vt[Mt]), f && (f.hidden = !0);
            const y = e.byId("openOpener"), b = e.byId("openNegotiation");
            y && (y.hidden = _g && _g.open ? !(Hy && vt[Hy] && !ft[Hy]) : !Mt || !vt[Mt] || Boolean(ft[Mt])), b && (b.hidden = !0);
            const k = e.byId("overlayTab");
            k.hidden = !o, k.textContent = an ? "Hide group overlay" : "Show group overlay", k.title = an ? "Hide the selected profiles’ comparison overlay" : "Show the selected profiles’ comparison overlay", 
            k.setAttribute("aria-pressed", String(an));
            const x = e.byId("overlayStatus");
            x.textContent = "", x.parentElement.hidden = !0, e.one(".filters").hidden = !t.length,
            sxSyncBlindControls(), e.one(".scribe-separator").hidden = !t.length, e.one(".actions-separator").hidden = !t.length, 
            sxRefreshCompareMatch(), "function" == typeof sxRenderOutlineProfileTabs && sxRenderOutlineProfileTabs(Mt), e.byId("newBlankProfile") && (e.byId("newBlankProfile").hidden = !1), sxMarkLoadedSamples();
        }
        function sxFindProfileByName(e) {
            return Object.keys(wt).find(t => wt[t].toLocaleLowerCase() === e.toLocaleLowerCase()) || null;
        }
        function sxCommitProfileRename() {
            if (!Xw) return;
            const e = tl.querySelector("[data-profile-name-input]"), t = Xw.id, n = (e ? e.value : "").trim().replace(/\s+/g, " ");
            if (!n) return Xw = null, void sxRenderProfileTabs();
            const i = sxFindProfileByName(n);
            if (i && i !== t) return sxShowStatusToast(`${n} already has a profile`, {
                tone: "error",
                persistent: !0
            }), void function(e = !1) {
                requestAnimationFrame(() => {
                    const t = tl.querySelector("[data-profile-name-input]");
                    t && (t.focus(), e && t.select());
                });
            }(!0);
            if (Xw = null, null !== t) {
                if (!vt[t]) return sxRenderProfileTabs();
                const e = wt[t];
                return wt[t] = n, e !== n && sxTouchProfile(t), sxRenderProfileTabs(), sxRequestMapPaint(), void (e !== n && sxShowStatusToast(`${e} renamed ${n}`));
            }
            sxOpenProfileDetails(null);
        }
        function sxDeleteProfile(e) {
            sxClearStatusToast();
            const t = Object.keys(vt);
            if (!vt[e]) return void sxRenderProfileTabs();
            const n = Mt === e, i = t.indexOf(e);
            Xw && Xw.id === e && (Xw = null), 
            // F1: close deletes EVERY list on the canonical list (this
            // now includes the uuid list, profileUuids). The deletes
            // after the loop are close-path extras, not profile-record
            // fields: the import path's dropped-key records, and the
            // attention/save-state lists (ln, pn, hn).
            SX_PROFILE_FIELDS.forEach(t => Reflect.deleteProperty(t, e)), delete droppedKeyRecords[e], 
            delete ln[e], delete pn[e], delete hn[e], Qt === e && sxCloseVeilPopover(), sxHeatQt === e && sxCvHeat(), sxSel(e, "remove"), fh === e && (fh = null);
            const rememberProfiles = window.Sexcapades2xRememberProfiles;
            rememberProfiles && rememberProfiles.isEnabled && rememberProfiles.isEnabled() && rememberProfiles.saveNow();
            const a = Object.keys(wt).filter(e => Boolean(vt[e]));
            if (n && a.length) return void sxLoadProfileMap(a[Math.min(Math.max(0, i), a.length - 1)]); /* viewport preserved */
            n ? (Mt = null, It = null, Nt = null, Lt = null, kn = !0, xn = null, Sn = "all", 
            rn.clear(), on.clear(), h.forEach(e => {
                rn.add(e.name), un.set(catId(e.name), "all"), (e.subcategories || []).forEach(t => {
                    const s = sxResolveSubcategoryId(e.name, t.name);
                    un.set(s, "all"), on.add(s);
                }), e.topics.forEach(e => {
                    un.set(sxResolveTopicId(e), "all"), on.add(sxResolveTopicId(e));
                });
            }), Ct = !1) : It === e && (It = Mt), sxRenderProfileTabs(), sxRequestMapPaint(); /* viewport preserved on close */
        }
        /* Skin switch: clear the profiles off the viewport, keep them in
           memory (2026-11-17). A skin switch swaps the taxonomy, widgets
           and layout but never touched profile state, so the old skin's
           profile kept driving the new skin's map. The clear remembers
           the outgoing skin's active profile + comparison set per skin,
           then mirrors the viewport-clear half of nk() WITHOUT its data
           deletion (no Reflect.deleteProperty — the profiles stay in
           vt/wt/notes/veils/drafts, and the dirty flags + beforeunload
           guard survive). The restore re-activates the remembered
           profile on switch-back via Js(). Tabs are NOT hidden — Jw()
           still lists every profile in memory, just not active; that is
           the mechanism by which profiles "reappear". */
        let sxSkinActiveProfile = Object.create(null);
        window.SX.SX_CLEAR_VIEWPORT_PROFILES = function (outgoingSkinId) {
            try {
                sxSkinActiveProfile[outgoingSkinId] = { activeId: Mt, comparisonIds: Array.from(en) };
                sxSel(null, "clear");
                Mt = null, It = null, Nt = null, Lt = null, Pt = "all", Tt = "", kn = !0, xn = null, Sn = "all",
                rn.clear(), on.clear(), h.forEach(e => {
                    rn.add(e.name), un.set(catId(e.name), "all"), (e.subcategories || []).forEach(t => {
                        const s = sxResolveSubcategoryId(e.name, t.name);
                        un.set(s, "all"), on.add(s);
                    }), e.topics.forEach(e => {
                        un.set(sxResolveTopicId(e), "all"), on.add(sxResolveTopicId(e));
                    });
                }), Ct = !1, sxRenderProfileTabs(), sxRequestMapPaint(), sxApplyMapFit();
            } catch (_) { window.SX.sxErrLog("06d-profile-sheet:824", _); }
        };
        window.SX.SX_RESTORE_VIEWPORT_PROFILES = function (incomingSkinId) {
            try {
                const remembered = sxSkinActiveProfile[incomingSkinId];
                if (remembered && remembered.activeId && vt[remembered.activeId]) {
                    sxLoadProfileMap(remembered.activeId);
                    if (remembered.comparisonIds && remembered.comparisonIds.length > 1)
                        sxSel(remembered.comparisonIds, "set");
                }
                /* Rebuild the tabs in all cases: with no remembered
                   profile this hides the old skin's tabs under the new
                   skin's filter (Jw() is the only tab render), and with
                   a restored comparison set it re-shows the match icons
                   — Js's own Jw runs before the set is re-applied, so
                   without this the bowtie/circle-dot buttons stay gone. */
                sxRenderProfileTabs();
            } catch (_) { window.SX.sxErrLog("06d-profile-sheet:841", _); }
        };
        function sxAllocateProfileId(e) {
            const t = "profile-" + (sxSlugifyLabel(e) || "untitled");
            let n = t, i = 2;
            for (;vt[n]; ) n = t + "-" + i++;
            return n;
        }
        function sxActivateProfile(e, t = {}) {
            Xw = null, sxLoadProfileMap(e, t);
        }
        // Blank-profile creation for paste-back (owner order
        // 2026-12-13): the same registration the profile-details
        // dialog's Create performs — every per-profile record list,
        // name, veil default off at 50, uuid, not a sample, dirty
        // (so remember-profiles autosave persists it) — minus the
        // dialog's identity fields, which stay editable later.
        // Untagged for skin, like a dialog-created profile, so its
        // tab shows on this map (and every map). Does not activate;
        // the caller decides the landing. Returns the new id.
        window.SX.sxCreateBlankProfile = function (name) {
            const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 80) || "New profile";
            const id = sxAllocateProfileId(clean);
            SX_PROFILE_RECORD_LISTS.forEach(list => list[id] = {});
            wt[id] = clean;
            rt[id] = [], ot[id] = [], st[id] = [], pz[id] = "", lt[id] = "", ct[id] = "";
            dt[id] = [], ut[id] = null, nt[id] = "", it[id] = "";
            vpt[id] = 50, vht[id] = !1;
            profileUuids[id] = makeProfileUuid(), sampleProfileFlags[id] = !1;
            profileIdentities[id] = { id: profileUuids[id], defaultName: clean, defaultAbout: "", gender: [], pronouns: "" };
            delete profileSkins[id];
            sxTouchProfile(id);
            sxRenderProfileTabs();
            return id;
        };
