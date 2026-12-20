        function sxAllUnorderedPairs(e) {
            const t = [];
            for (let n = 0; n < e.length; n++) for (let i = n + 1; i < e.length; i++) t.push([ e[n], e[i] ]);
            return t;
        }
        function sxCloneProfileRecord(e) {
            return structuredClone(e || {});
        }
        function sxNormalizeRating(e, t) {
            const topicId = t, profileId = e && e.id, importedChildren = e ? e.importedChildren || {} : void 0;
            const n = (e.ratings || {})[topicId];
            if ("number" == typeof n) return {
                give: n,
                receive: n,
                giveKnown: !0,
                receiveKnown: !0,
                giveIntensity: null,
                receiveIntensity: null,
                poles: null,
                polesKnown: !1,
                line: null,
                lineKnown: !1,
                advocacy: null,
                advocacyKnown: !1,
                receptivity: null,
                receptivityKnown: !1
            };
            if (n && "object" == typeof n) {
                const e = Object.prototype.hasOwnProperty.call(n, "give"), t = Object.prototype.hasOwnProperty.call(n, "receive");
                const hasAdv = Boolean(n.advocacy && "object" == typeof n.advocacy);
                const hasRec = Boolean(n.receptivity && "object" == typeof n.receptivity);
                const r = {
                    give: e && Number(n.give) || 0,
                    receive: t && Number(n.receive) || 0,
                    giveKnown: e,
                    receiveKnown: t,
                    giveIntensity: Object.prototype.hasOwnProperty.call(n, "giveIntensity") && Number.isFinite(Number(n.giveIntensity)) ? Number(n.giveIntensity) : null,
                    receiveIntensity: Object.prototype.hasOwnProperty.call(n, "receiveIntensity") && Number.isFinite(Number(n.receiveIntensity)) ? Number(n.receiveIntensity) : null,
                    poles: null,
                    polesKnown: !1,
                    line: null,
                    lineKnown: !1,
                    advocacy: null,
                    advocacyKnown: !1,
                    receptivity: null,
                    receptivityKnown: !1
                };
                const shape = typeof sxWidgetConfig === "function" ? sxWidgetConfig(topicId, profileId, importedChildren) : null;
                const isLineWidget = Boolean(shape && shape.widget === "trilinear-line");
                const isSingleWidget = Boolean(shape && shape.single);
                if (hasAdv || hasRec) {
                    const advObj = hasAdv ? n.advocacy : null;
                    const recObj = hasRec ? n.receptivity : null;
                    const advPoles = advObj ? {} : null;
                    if (advObj) {
                        Object.keys(advObj).forEach(k => {
                            if (k !== "intensity" && k !== "line" && k !== "known" && Number.isFinite(Number(advObj[k]))) advPoles[k] = Number(advObj[k]);
                        });
                    }
                    const recPoles = recObj ? {} : null;
                    if (recObj) {
                        Object.keys(recObj).forEach(k => {
                            if (k !== "intensity" && k !== "line" && k !== "known" && Number.isFinite(Number(recObj[k]))) recPoles[k] = Number(recObj[k]);
                        });
                    }
                    const advInt = (advObj && Number.isFinite(Number(advObj.intensity))) ? Number(advObj.intensity) : null;
                    const recInt = (recObj && Number.isFinite(Number(recObj.intensity))) ? Number(recObj.intensity) : null;
                    const advLine = advObj
                        ? (typeof sxDeriveTrilinearLine === "function"
                            ? sxDeriveTrilinearLine(topicId, advObj, shape)
                            : (Object.prototype.hasOwnProperty.call(advObj, "line") && Number.isFinite(Number(advObj.line)) ? Number(advObj.line) : null))
                        : null;
                    const recLine = recObj
                        ? (typeof sxDeriveTrilinearLine === "function"
                            ? sxDeriveTrilinearLine(topicId, recObj, shape)
                            : (Object.prototype.hasOwnProperty.call(recObj, "line") && Number.isFinite(Number(recObj.line)) ? Number(recObj.line) : null))
                        : null;
                    const flatLine = !hasAdv && Object.prototype.hasOwnProperty.call(n, "line") && Number.isFinite(Number(n.line)) ? Number(n.line) : null;
                    r.intensity = advInt;
                    r.intensityKnown = advInt != null;
                    if (advLine != null || flatLine != null || isLineWidget) {
                        const effLine = advLine != null ? advLine : flatLine;
                        if (effLine != null) {
                            r.line = effLine;
                            r.lineKnown = !0;
                        }
                        r.poles = null;
                        r.polesKnown = !1;
                    } else if (isSingleWidget) {
                        let sv = null;
                        if (advObj) {
                            if (Object.prototype.hasOwnProperty.call(advObj, "give") && Number.isFinite(Number(advObj.give))) sv = Number(advObj.give);
                            else {
                                const pks = ((shape && shape.poleKeys) || []).concat(Object.keys(advPoles || {}));
                                const fk = pks.find(k => advPoles && Object.prototype.hasOwnProperty.call(advPoles, k));
                                if (fk !== void 0) sv = advPoles[fk];
                                else if (advInt != null) sv = advInt;
                            }
                        }
                        if (sv != null) {
                            r.give = sv;
                            r.receive = sv;
                            r.giveKnown = !0;
                            r.receiveKnown = !0;
                        }
                        r.poles = null;
                        r.polesKnown = !1;
                    } else {
                        r.poles = advPoles && Object.keys(advPoles).length ? advPoles : null;
                        r.polesKnown = Boolean(r.poles);
                    }
                    r.advocacy = advObj ? { poles: advPoles, line: advLine, lineKnown: advLine != null, intensity: advInt, intensityKnown: advInt != null } : null;
                    r.advocacyKnown = hasAdv;
                    r.receptivity = recObj ? { poles: recPoles, line: recLine, lineKnown: recLine != null, intensity: recInt, intensityKnown: recInt != null } : null;
                    r.receptivityKnown = hasRec;
                    return r;
                }
                // Line topic (trilinear-line): one scalar under "line", or
                // derived from 3-pole affinities when a skin payload holds
                // raw pole scores without a pre-computed line scalar.
                const flatDerivedLine = Object.prototype.hasOwnProperty.call(n, "line") && Number.isFinite(Number(n.line))
                    ? Number(n.line)
                    : (isLineWidget && typeof sxDeriveTrilinearLine === "function" ? sxDeriveTrilinearLine(topicId, n, shape) : null);
                if (flatDerivedLine != null) {
                    r.line = flatDerivedLine;
                    r.lineKnown = !0;
                    // A line topic's stored (n+1) intensity rides
                    // alongside the scalar and counts like any other
                    // topic's; this return used to drop it, so a line
                    // topic's relevance fell back to its stance size.
                    if (Object.prototype.hasOwnProperty.call(n, "intensity") && Number.isFinite(Number(n.intensity))) {
                        r.intensity = Number(n.intensity);
                        r.intensityKnown = !0;
                    }
                    return r;
                }
                // Multi-pole topic: per-pole affinities under the pole
                // keys. (Flanked topics carry give/receive keys, so they
                // never reach here; a 0 is a rating - an all-zero vector
                // counts.)
                if (!e && !t) {
                    // `intensity` is the (n+1) relevance, not a pole.
                    const k = Object.keys(n).filter(j => "intensity" !== j && "advocacy" !== j && "receptivity" !== j && "line" !== j && "known" !== j && Number.isFinite(Number(n[j])));
                    if (k.length) {
                        const p = {};
                        k.forEach(j => { p[j] = Number(n[j]); });
                        r.poles = p;
                        r.polesKnown = !0;
                        const intVal = Object.prototype.hasOwnProperty.call(n, "intensity") && Number.isFinite(Number(n.intensity)) ? Number(n.intensity) : null;
                        r.advocacy = { poles: p, intensity: intVal, intensityKnown: intVal != null };
                        r.advocacyKnown = !0;
                        r.receptivity = null;
                        r.receptivityKnown = !1;
                    }
                }
                if (Object.prototype.hasOwnProperty.call(n, "intensity") && Number.isFinite(Number(n.intensity))) {
                    r.intensity = Number(n.intensity);
                    r.intensityKnown = !0;
                }
                return r;
            }
            return {
                give: 0,
                receive: 0,
                giveKnown: !1,
                receiveKnown: !1,
                giveIntensity: null,
                receiveIntensity: null,
                poles: null,
                polesKnown: !1,
                line: null,
                lineKnown: !1,
                advocacy: null,
                advocacyKnown: !1,
                receptivity: null,
                receptivityKnown: !1
            };
        }
        function sxAnnotationFor(e, t) {
            return (e.annotations || {})[t] || null;
        }
        function sxHasBlockingMark(e, t) {
            const n = val => "limit" === val || "notinterested" === val;
            if (n(sxAnnotationFor(e, t))) return !0;
            const ancestors = (typeof sxNodeAncestorIds === "function")
                ? sxNodeAncestorIds(t, e?.id, e?.importedChildren || {})
                : (() => {
                    const i = sxNodeById(t) || (e.importedChildren || {})[t];
                    return [ i?.parentId, i?.branch ? catId(i.branch) : null ].filter(Boolean);
                })();
            return ancestors.some(ancId => n(sxAnnotationFor(e, ancId)));
        }
        /* ===== Sync comparison engine v1.1 (ruled algorithm) =====
           The single computation behind every sync percentage in the app:
           the glance panel, the Cast panel, committed group profiles, and
           Scribe all read results produced here. Session inputs: mode is
           carried by the aggregation the caller reads ("play" vs
           "conversation"); per-person Heat in [-100, 100] (default 0)
           shifts the Strong threshold and the shed floor, and above zero
           opens the Soft-no-revisited teaser for that person's own soft
           no's — more topics and more detail as Heat climbs to +100.
           Per-person Veil in [0, 100] (default 50) is primarily a display
           filter, with ONE intended matching exception (ruled
           2026-10-29): teaser candidacy. A topic is a teaser candidate
           only if the excited partner's best positive rating clears
           Aa(veil) — interest >= 80 - 1.8 * veil — and a selected teaser
           feeds conversation.counted and hence the pair Kink Factor, so
           Veil DOES affect matching through teasers. The conversation
           bump itself remains veil-free. The
           retired leniency bands and the inferred role lock play no part
           in any outcome below. */
        function sxClamp(v, lo, hi) {
            return Math.max(lo, Math.min(hi, v));
        }
        function sxMeta(id, profiles) {
            if (id === "xch0022") return null; // Public perception is an observation, never personal stance.
            // Taxonomy first, then the given profiles' own imported
            // children in order; with profiles supplied there is no
            // registry fallback. The shared registry
            // holds every profile's imports after painting, so it
            // must never substitute another profile's private
            // same-ID label/metadata for a canonical topic or for
            // the first profile's own custom topic.
            let m = (typeof sxNodeById === "function" ? sxNodeById(id) : null) || null;
            if (!m && profiles) for (let k = 0; k < profiles.length; k++) {
                const c = (profiles[k].importedChildren || {})[id];
                if (c) { m = c; break; }
            }
            if (m && !m.poleReading && typeof window !== "undefined" && window.SX && window.SX.SX_POLE_READINGS && window.SX.SX_POLE_READINGS[id]) {
                const row = window.SX.SX_POLE_READINGS[id];
                m.poleReading = row.reading;
                m.poleEnemies = row.enemies || [];
            }
            return !m || m.summaryOnly === true || id === "xvo0018" || "Category" === m.kind ? null : m;
        }
        window.__sxMeta = sxMeta;
        function sxAnnoScope(profile, id, meta, value) {
            const a = profile.annotations || {};
            const ancestors = (typeof sxNodeAncestorIds === "function")
                ? sxNodeAncestorIds(id, profile?.id, profile?.importedChildren || {})
                : [ meta?.parentId, meta?.branch ? catId(meta.branch) : null ].filter(Boolean);
            // Interim unification: Branch Limit beats topic Favorite.
            // If checking "favorite", any ancestor limit strictly overrides and cancels it.
            if ("favorite" === value) {
                if (a[id] === "limit") return null;
                if (ancestors.some(ancId => a[ancId] === "limit")) return null;
            }
            if (a[id] === value) return "topic";
            for (const ancId of ancestors) {
                if (a[ancId] === value) {
                    const ancRec = (typeof sxNodeRecord === "function") ? sxNodeRecord(ancId, profile?.id, profile?.importedChildren || {}) : null;
                    return ancRec?.kind?.toLowerCase() || (isCatId(ancId) ? "category" : "subcategory");
                }
            }
            return null;
        }
        function sxFlagScope(store, id, meta, profileId, importedChildren) {
            if (!store) return null;
            if (store[id]) return "topic";
            const ancestors = (typeof sxNodeAncestorIds === "function")
                ? sxNodeAncestorIds(id, profileId, importedChildren)
                : [ meta?.parentId, meta?.branch ? catId(meta.branch) : null ].filter(Boolean);
            for (const ancId of ancestors) {
                if (store[ancId]) {
                    const ancRec = (typeof sxNodeRecord === "function") ? sxNodeRecord(ancId, profileId, importedChildren) : null;
                    return ancRec?.kind?.toLowerCase() || (isCatId(ancId) ? "category" : "subcategory");
                }
            }
            return null;
        }
        function sxTopicData(profile, id, meta) {
            const stored = (profile.ratings || {})[id], raw = sxNormalizeRating(profile, id);
            let single = "number" == typeof stored, singleValue = single ? Number(stored) : null;
            if (!single && Ue.has(id)) {
                single = !0, singleValue = raw.giveKnown ? raw.give : raw.receiveKnown ? raw.receive : null;
            }
            // Multi-pole comparison (ruled 2026-11-16): a pole vector or
            // a line scalar counts as a rating for the boolean, and the
            // vector / scalar is carried through for the pair scorer.
            // A 0 is a rating - an all-zero vector counts as rated.
            const poles = raw.polesKnown ? raw.poles : null;
            const line = raw.lineKnown ? raw.line : null;
            // Relevance is the stored +1. Old ratings have no key yet:
            // seed it the same way the slider does, so the score does
            // not jump the first time a profile is opened.
            let intensity = raw.intensityKnown ? raw.intensity : null;
            let intensityKnown = Boolean(raw.intensityKnown);
            if (!intensityKnown && poles) {
                const seeded = sxSeedTopicIntensity(id, poles);
                if (null != seeded) { intensity = seeded; intensityKnown = !0; }
            }
            // Strongest stance: the signed pole affinity with the largest
            // absolute value (for a line topic, the scalar itself). Used
            // for the Depth Factor intensity and Personal KF.
            let strongest = null;
            if (null != line) strongest = line;
            else if (poles) {
                let best = null;
                Object.keys(poles).forEach(k => {
                    const v = poles[k];
                    if (null == best || Math.abs(v) > Math.abs(best)) best = v;
                });
                strongest = best;
            }
            return {
                raw: raw,
                single: single,
                singleValue: singleValue,
                rated: Boolean(raw.giveKnown || raw.receiveKnown || raw.polesKnown || raw.lineKnown || raw.advocacyKnown || raw.receptivityKnown),
                poles: poles,
                polesKnown: Boolean(raw.polesKnown),
                line: line,
                lineKnown: Boolean(raw.lineKnown),
                intensity: intensity,
                intensityKnown: intensityKnown,
                giveIntensity: null != raw.giveIntensity ? raw.giveIntensity : null,
                receiveIntensity: null != raw.receiveIntensity ? raw.receiveIntensity : null,
                strongest: strongest,
                advocacy: raw.advocacyKnown ? raw.advocacy : null,
                advocacyKnown: Boolean(raw.advocacyKnown),
                receptivity: raw.receptivityKnown ? raw.receptivity : null,
                receptivityKnown: Boolean(raw.receptivityKnown),
                limitScope: sxAnnoScope(profile, id, meta, "limit"),
                notInterested: Boolean(sxAnnoScope(profile, id, meta, "notinterested")),
                favorite: Boolean(sxAnnoScope(profile, id, meta, "favorite")),
                fantasyScope: sxFlagScope(profile.fantasyOnly, id, meta, profile?.id, profile?.importedChildren || {}),
                triedScope: sxFlagScope(profile.alreadyTried, id, meta, profile?.id, profile?.importedChildren || {}),
                // Owner ruling 2026-12-02: a note alone counts the topic
                // as rated (Charted's attended gate). Notes live in the
                // shared tt map, keyed by profile id then topic id.
                hasNote: Boolean((tt[profile?.id] || {})[id] && (tt[profile.id][id] || []).length)
            };
        }
        function sxStance(value, known, T) {
            return !known ? "unknown" : value < 0 ? "against" : value > T ? "strong" : "curious";
        }
        // Multi-pole comparison (ruled 2026-11-16): the agreement
        // between two profiles' stances on one topic, as a fraction
        // 0-1. score = 100 − (mean |A−B| over the poles) ÷ 2, so the
        // fraction is 1 − (mean |A−B|) / 200. A line topic is a
        // one-pole vector (score = 100 − |A−B| ÷ 2). Two all-zero
        // vectors agree perfectly (fraction 1). Returns null when the
        // topic is not a multi-pole topic for both profiles.
        function sxPoleAgreement(a, b) {
            if (!a || !b) return null;
            // Line topic: one scalar each.
            if (a.lineKnown && b.lineKnown) {
                return 1 - Math.abs(a.line - b.line) / 200;
            }
            // Pole vectors: mean |A−B| over the union of pole keys.
            if (a.polesKnown && b.polesKnown) {
                const keys = [...new Set([...Object.keys(a.poles), ...Object.keys(b.poles)])];
                if (!keys.length) return null;
                let sum = 0;
                keys.forEach(k => {
                    const va = k in a.poles ? a.poles[k] : 0;
                    const vb = k in b.poles ? b.poles[k] : 0;
                    sum += Math.abs(va - vb);
                });
                return 1 - (sum / keys.length) / 200;
            }
            return null;
        }
        // Depth Factor for a line topic that has no stored relevance:
        // geometric mean of the two strongest stances. Pole topics do
        // not use this; their relevance is the stored +1.
        function sxPoleIntensity(a, b) {
            if (!a || !b || null == a.strongest || null == b.strongest) return 0;
            return Math.sqrt(Math.abs(a.strongest) * Math.abs(b.strongest)) / 100;
        }
        // Seed a missing +1 from the leanings. Compass sums the four
        // values, a triad carries the sign of the sum on the absolute
        // sum, and every other polygon uses the strongest value with
        // its sign. Same numbers the intensity slider shows on first open.
        function sxSeedTopicIntensity(id, poles) {
            const vals = Object.keys(poles).map(k => Number(poles[k]) || 0);
            if (!vals.length) return null;
            let family = null;
            if (typeof sxWidgetConfig === "function" && typeof sxFamilyOf === "function") family = sxFamilyOf(sxWidgetConfig(id));
            if (family && typeof sxDerivedFromVals === "function") return sxDerivedFromVals(vals, family);
            if (2 === vals.length && typeof sxSignedIntensity === "function") return Math.round(sxSignedIntensity(vals));
            if (3 === vals.length && typeof sxTriSignedIntensity === "function") return Math.round(sxTriSignedIntensity(vals));
            if (vals.length >= 4 && typeof sxSignedIntensity === "function") return Math.round(sxSignedIntensity(vals));
            return null;
        }
        // Role overlap for an n-pole topic. Shares are the non-negative
        // pole numbers, each divided by their sum. Straight is the
        // similar role (sum of shareA × shareB). Cross is the
        // complementary role (1 − straight) when both people put some
        // weight on the topic. Both empty: straight 1, cross 0. Only
        // one empty: both 0 - an empty blend is not a complement.
        function sxRoleOverlap(polesA, polesB) {
            if (!polesA || !polesB) return null;
            const keys = [ ...new Set([ ...Object.keys(polesA), ...Object.keys(polesB) ]) ];
            if (keys.length < 2) return null;
            const mass = poles => {
                let s = 0;
                const m = {};
                keys.forEach(k => {
                    const v = Math.max(0, Number(poles[k]) || 0);
                    m[k] = v;
                    s += v;
                });
                return { m: m, s: s };
            };
            const A = mass(polesA), B = mass(polesB);
            if (A.s <= 0 && B.s <= 0) return { straight: 1, cross: 0, shareA: {}, shareB: {} };
            if (A.s <= 0 || B.s <= 0) return { straight: 0, cross: 0, shareA: {}, shareB: {} };
            const shareA = {}, shareB = {};
            let straight = 0;
            keys.forEach(k => {
                shareA[k] = A.m[k] / A.s;
                shareB[k] = B.m[k] / B.s;
                straight += shareA[k] * shareB[k];
            });
            return { straight: straight, cross: 1 - straight, shareA: shareA, shareB: shareB };
        }
        // Circle-minus weight. Opposite signs are the argument, so they
        // still count. A 0 on either side drops the topic. The Play
        // factor (sxRelevancePair) stays the one that cancels opposite
        // signs; this one is only for the debate rings.
        function sxDebateFactor(vals) {
            if (!vals.length || vals.some(v => null == v || !Number.isFinite(v) || 0 === v)) return 0;
            return Math.min(1, Math.min(...vals.map(v => Math.abs(v))) / 100);
        }
        // How much of a stored feud the two people cover. Each named
        // enemy pair adds both directions (A on one pole, B on the other).
        function sxEnemyOverlap(shareA, shareB, enemies) {
            let e = 0;
            (enemies || []).forEach(pair => {
                if (!pair || pair.length < 2) return;
                const i = pair[0], j = pair[1], ai = shareA[i] || 0, aj = shareA[j] || 0, bi = shareB[i] || 0, bj = shareB[j] || 0;
                e += ai * bj + aj * bi;
            });
            return e > 1 ? 1 : e;
        }
        // The widget's stored reading decides which overlap is a commune
        // and which is an argument. No reading keeps the old cross
        // (every other pole is a complement). Complement keeps that
        // cross. Same poles are talk only. Antipodal and trilemma put
        // the feud on enemy and do not treat the other poles as partners.
        // Coverage pricing (ruled 2026-11-21): the overlaps are priced
        // from the holdings themselves, not from shares. Straight is
        // the diagonal of the pair's joint engagement (sum of the
        // same-pole products, /10000, capped at 1); Cross is the
        // off-diagonal (sum of the cross-pole products, /10000,
        // capped) - completion, normalized by what a pair could
        // cover: two fully committed holders on disjoint poles score
        // the full 10000. Enemy pairs price the same way over the
        // stored enemy pole pairs only. The product grades itself,
        // so weak holdings cross weakly; the readings still decide
        // WHICH poles complete and which are enemies. Empty-vector
        // conventions follow the old share overlap: both empty
        // straight 1, one empty both 0.
        function sxPoleMatch(meta, polesA, polesB) {
            if (!polesA || !polesB) return null;
            const keys = [ ...new Set([ ...Object.keys(polesA), ...Object.keys(polesB) ]) ];
            if (keys.length < 2) return null;
            const hA = {}, hB = {};
            let sA = 0, sB = 0;
            keys.forEach(k => {
                hA[k] = Math.max(0, Number(polesA[k]) || 0), hB[k] = Math.max(0, Number(polesB[k]) || 0);
                sA += hA[k], sB += hB[k];
            });
            if (sA <= 0 && sB <= 0) return { straight: 1, cross: 0, enemy: 0 };
            if (sA <= 0 || sB <= 0) return { straight: 0, cross: 0, enemy: 0 };
            let diag = 0, crossSum = 0;
            keys.forEach(k => { diag += hA[k] * hB[k]; });
            keys.forEach(i => { keys.forEach(j => { if (i !== j) crossSum += hA[i] * hB[j]; }); });
            const straight = Math.min(1, diag / 10000), crossAll = Math.min(1, crossSum / 10000),
                reading = meta && meta.poleReading;
            if (!reading || "complement" === reading) return { straight: straight, cross: crossAll, enemy: 0 };
            if ("same" === reading) return { straight: straight, cross: 0, enemy: 0 };
            let enemy = 0;
            (meta.poleEnemies || []).forEach(pair => {
                if (!pair || pair.length < 2) return;
                enemy += (hA[pair[0]] || 0) * (hB[pair[1]] || 0) + (hA[pair[1]] || 0) * (hB[pair[0]] || 0);
            });
            return { straight: straight, cross: 0, enemy: Math.min(1, enemy / 10000) };
        }
        // Group feud: the strongest way two different people sit on the
        // two poles of one stored enemy pair.
        function sxGroupEnemy(rows, keys, enemies) {
            if (!enemies || !enemies.length || rows.some(r => !r)) return 0;
            const idx = {};
            keys.forEach((k, j) => { idx[k] = j; });
            let best = 0;
            enemies.forEach(pair => {
                const ia = idx[pair[0]], ib = idx[pair[1]];
                if (null == ia || null == ib) return;
                for (let p = 0; p < rows.length; p++) for (let q = 0; q < rows.length; q++) {
                    if (p === q) continue;
                    const prod = rows[p][ia] * rows[q][ib];
                    if (prod > best) best = prod;
                }
            });
            return best > 1 ? 1 : best;
        }
        // How much a topic counts: the smaller |intensity| / 100.
        // A 0 on either side drops it. Opposite signs cancel. Both
        // negative is a real factor, marked aversion so it is not
        // read as enthusiasm to do the thing.
        function sxRelevancePair(iA, iB) {
            return sxRelevanceGroup([ iA, iB ]);
        }
        // Same relevance rule for a whole cast: the smaller |intensity|
        // wins, a 0 drops the topic, opposite signs cancel, and every
        // member negative is shared aversion.
        function sxRelevanceGroup(vals) {
            if (!vals.length || vals.some(v => null == v || !Number.isFinite(v) || 0 === v)) return { factor: 0, aversion: !1, opposed: !1 };
            const pos = vals[0] > 0;
            if (vals.some(v => v > 0 !== pos)) return { factor: 0, aversion: !1, opposed: !0 };
            return {
                factor: Math.min(1, Math.min(...vals.map(v => Math.abs(v))) / 100),
                aversion: vals.every(v => v < 0),
                opposed: !1
            };
        }
        // One person's leanings as shares of the same pole list.
        // A vector with no positive weight fills no role.
        function sxShareRow(poles, keys) {
            let s = 0;
            const raw = keys.map(k => {
                const v = Math.max(0, Number(poles[k]) || 0);
                s += v;
                return v;
            });
            if (s <= 0) return null;
            return raw.map(v => v / s);
        }
        // One person's holdings on the same pole list: each pole's
        // value as a fraction of full, max(0, v) / 100 - NOT shares of
        // the person's total. A share row throws away how much anyone
        // holds (30/30 and 100/100 are the same shape, and a lone 30
        // fills its role like a lone 100); the group numbers are
        // priced by what is actually held, like the pair tensor.
        // (Jason, 2026-11-21: the group scorer includes how much
        // anyone holds a stance.) Intensity keeps its own ruled role
        // on top, as the relevance factor - it is not folded in here,
        // so it is never counted twice.
        function sxHeldRow(poles, keys) {
            return keys.map(k => Math.max(0, Number(poles[k]) || 0) / 100);
        }
        // Best way to give every pole a different person. The score is
        // the product of those holdings, so a missing role scores 0 and a
        // pure one-person-per-role group scores 1.
        function sxBestRoleProduct(rows) {
            const n = rows.length, k = n && rows[0] ? rows[0].length : 0;
            if (!k || n < k || rows.some(r => !r)) return 0;
            let best = 0;
            const used = new Array(n).fill(!1);
            const walk = (pole, prod) => {
                if (prod <= best) return;
                if (pole === k) return void (best = prod);
                for (let p = 0; p < n; p++) {
                    if (used[p] || rows[p][pole] <= 0) continue;
                    used[p] = !0;
                    walk(pole + 1, prod * rows[p][pole]);
                    used[p] = !1;
                }
            };
            return walk(0, 1), best;
        }
        // Group role score. Straight is high when every member leans the
        // same pole. Cross is high only when the cast covers every pole,
        // each with a different person. Two bulls and a hotwife cover
        // two poles, so both numbers stay low. Bull, hotwife, and cuckold
        // cover all three, so cross is high.
        function sxGroupRoleScore(members, meta) {
            const rated = (members || []).filter(m => m && m.poles);
            const empty = { straight: 0, cross: 0, enemy: 0, factor: 0, debate: 0, aversion: !1, opposed: !1 };
            if (rated.length < 2) return empty;
            const keys = [ ...new Set(rated.flatMap(m => Object.keys(m.poles))) ];
            if (keys.length < 2) return empty;
            const rows = rated.map(m => sxHeldRow(m.poles, keys));
            let straight = 0;
            keys.forEach((k, j) => {
                let mn = 1;
                rows.forEach(r => { mn = Math.min(mn, r[j]); });
                if (mn > straight) straight = mn;
            });
            const rel = sxRelevanceGroup(rated.map(m => m.intensity));
            const reading = meta && meta.poleReading;
            const cross = !reading || "complement" === reading ? sxBestRoleProduct(rows) : 0;
            // Opposite interest on a same-pole widget is the argument
            // (Jason 2026-11-19). The overlap moves to the feud. A
            // stored far pole is unchanged.
            const enemy = "same" === reading && rel.opposed ? straight : ("antipodal" === reading || "trilemma" === reading ? sxGroupEnemy(rows, keys, meta.poleEnemies) : 0);
            return {
                straight: straight, cross: cross, enemy: enemy,
                factor: rel.factor, debate: sxDebateFactor(rated.map(m => m.intensity)),
                aversion: rel.aversion, opposed: rel.opposed
            };
        }
        function sxSides(td, heat) {
            const T = sxClamp(35 - heat, 0, 85);
            if (td.notInterested) return { give: "against", receive: "against" };
            if (td.single) {
                const s = !td.rated ? "unknown" : td.singleValue < 0 ? "against" : "curious";
                return { give: s, receive: s };
            }
            return { give: sxStance(td.raw.give, td.raw.giveKnown, T), receive: sxStance(td.raw.receive, td.raw.receiveKnown, T) };
        }
        function sxRawVal(td, dir) {
            if (td.single) return td.rated ? td.singleValue : null;
            return td.raw[dir + "Known"] ? td.raw[dir] : null;
        }
        function sxRoute(gS, gV, gSingle, rS, rV, rSingle) {
            if ("unknown" === gS || "unknown" === rS) return null;
            if ("against" === gS && "against" === rS) return { kind: "mutual-no" };
            if ("against" === gS || "against" === rS) return { kind: "clash" };
            let kind = "strong" === gS && "strong" === rS ? "full" : "curious" === gS && "curious" === rS ? "tentative" : "open";
            if ((gSingle || rSingle) && "full" === kind) kind = "open";
            return { kind: kind, strength: Math.min(gV, rV) };
        }
        function sxOneSidedShape(sA, sB, nameA, nameB) {
            const pos = s => "strong" === s || "curious" === s, aGive = pos(sA.give), aRecv = pos(sA.receive), bGive = pos(sB.give), bRecv = pos(sB.receive);
            if (aGive && bGive && !aRecv && !bRecv) return "both want to give";
            if (aRecv && bRecv && !aGive && !bGive) return "both want to receive";
            const who = [];
            (aGive || aRecv) && who.push(nameA), (bGive || bRecv) && who.push(nameB);
            return `one-sided — ${who.join(" and ") || nameA}`;
        }
        // Match-engine R1: the strongest-first ordering (strongest strength
        // first, ties broken by label A-Z) and the plain label ordering are
        // declared ONCE here, above every use - the pair scorer, the group
        // scorer, and both teaser bumps all sort through these two.
        const byStrength = (x, y) => (y.strength || 0) - (x.strength || 0) || x.label.localeCompare(y.label), byLabel = (x, y) => x.label.localeCompare(y.label);
        function sxLowestSet(pairs, profiles) {
            const kfOf = pr => pr.conversation ? pr.conversation.kinkFactor : null,
                scoreOf = m => {
                    const kfs = pairs.filter(pr => pr.i === m || pr.j === m).map(kfOf).filter(v => null !== v);
                    return kfs.length ? kfs.reduce((a, b) => a + b, 0) / kfs.length : null;
                },
                scores = profiles.map((p, m) => scoreOf(m)),
                min = scores.reduce((a, v) => null === v ? a : null === a ? v : Math.min(a, v), null),
                lowest = null === min ? [] : scores.map((v, m) => v === min ? m : -1).filter(m => m >= 0);
            return { scores: scores, min: min, lowest: lowest };
        }
        // Match-engine R5: the "take the top slice" curve - the first
        // ceil(|list| * heat / 100) entries, floored at one - is declared
        // ONCE here, above every use: the teaser selection and both
        // promotion bumps (pair and group) slice through it, each passing
        // its own heat value unchanged.
        const takeTop = (list, heat) => list.slice(0, Math.max(1, Math.ceil(list.length * heat / 100)));
        // Match-engine R4: the score headline sentence - the percent,
        // then "N of M shared topics" across the dash, with the group
        // prefix (e.g. "group match score for NAME") folded in ahead of
        // the dash where a view carries one - is written ONCE here,
        // above every use: the pair scorer and the group scorer each
        // build their Play and Conversation headline text through it,
        // each passing its own percent / count / considered values (and
        // its prefix, where present) unchanged. A null percent yields
        // null, exactly as each site's own null check did before.
        const sxHeadlineText = (percent, clicks, things, prefix) => null === percent ? null : `${percent}%${prefix ? ` ${prefix}` : ""} — ${clicks} of ${things} shared topics`;
        // Kinkiness weighting (ruled 2026-10-29, all four pair numbers,
        // pair and group both): Play KF, Play MS,
        // Parlay MS, and Parlay KF are weighted by
        // kinkiness just like Personal / Charted. Effective weight =
        // hierarchical share x kinkiness (sxTopicWeight; kinkiness =
        // 1 - the single O6 aggregate popularity per topic), applied
        // ONCE in numerator and denominator alike. The counted and
        // considered SETS (and the counts reported beside the percent)
        // stay exactly as defined at each call site; only the percent
        // is weighted. Numerator and denominator are summed
        // independently, preserving each site's existing set relation
        // (e.g. a teased topic can count toward the pair conversation
        // numerator). Solver energy is EXCLUDED from this weighting:
        // no solver / settler code calls this helper or sxTopicWeight.
        function sxKinkWeightedPct(recs, isCounted, isConsidered) {
            let num = 0, den = 0, consideredCount = 0;
            recs.forEach(r => {
                const w = sxTopicWeight(r.id);
                if (isConsidered(r)) { consideredCount++; den += w; }
                if (isCounted(r)) num += w;
            });
            return consideredCount && den > 0 ? Math.round(100 * num / den) : null;
        }
        // Play inclusion table (six-scores provisional build,
        // 2026-10-30): Play KF and Play MS use Play's OWN table for
        // now, copied from Charted (the FINAL inclusion tables are
        // DEFERRED - recommendation 2 unruled; Charted's own table,
        // sxFlagSum / sxTopicTerms, is NOT used by Play and is
        // unchanged). Per topic, per member, counted once per topic,
        // listing only what counts: Favorite 1, Tried +1, Fantasy
        // +0.5 ONLY when combined with a rating or another flag (a
        // Fantasy-ONLY flag counts 0 in Play). Limit is not in the
        // table at all - a limit-blocked topic is excluded by the
        // callers' considered sets, never scored here.
        function sxPlayTableFlags(td) {
            const fav = td.favorite ? 1 : 0, tried = td.triedScope ? 1 : 0,
                fantasy = td.fantasyScope ? (td.rated || fav || tried ? .5 : 0) : 0;
            return fav + tried + fantasy;
        }
        // A member's Play KF total for a topic: the binary
        // "rated or not" base plus the Play table's flag sum.
        function sxPlayMemberTotal(td) {
            return (td.rated ? 1 : 0) + sxPlayTableFlags(td);
        }
        // Parlay inclusion table (six-scores provisional build,
        // 2026-10-30, FOR-NOW - final table DEFERRED; Favorite
        // RESTORED at +1 2026-10-30 - its removal in the group-Parlay
        // fix was wrong; Favorite was ruled +1 in this table, not
        // zero): Parlay KF and Parlay MS
        // use Parlay's OWN table on the straight match. Per topic,
        // per member, counted once per topic, listing only what
        // counts: Favorite 1, Tried 1, Fantasy 1 (FULL 1, whether combined or
        // fantasy-only - unlike Play). Teased does not enter Parlay consideration at all
        // (absent, not zero). Limit is not in the table -
        // limit-blocked topics stay out of Parlay's considered set
        // entirely.
        function sxParlayTableFlags(td) {
            return (td.favorite ? 1 : 0) + (td.triedScope ? 1 : 0) + (td.fantasyScope ? 1 : 0);
        }
        // A member's Parlay KF total for a topic: the binary
        // "rated or not" base plus the Parlay table's flag sum.
        function sxParlayMemberTotal(td) {
            return (td.rated ? 1 : 0) + sxParlayTableFlags(td);
        }
        function sxPlayGeoMean(vals) {
            if (!vals.length) return 0;
            let prod = 1;
            vals.forEach(v => { prod *= v; });
            return Math.pow(prod, 1 / vals.length);
        }
        // Epsilon (six-scores provisional build, 2026-10-30;
        // recommendation 4 ACCEPTED with scale factor): epsilon =
        // e_0 * e^(-heat/100), with e_0 = 1 for now, in profile units
        // throughout, no rescaling (epsilon scale handling beyond
        // e_0 = 1 is NOT ruled). APPLIED as a threshold: for Play and
        // Parlay, a direction counts as binary fit only where the
        // absolute normed match term (scale -100..+100) exceeds
        // epsilon, with heat = the group heat = the arithmetic mean
        // of the members' individual heats at formation (Parlay
        // groups in Conversation mode included). For a SINGLE
        // profile the same epsilon, from that person's OWN heat,
        // thresholds their RATING: a flank counts by rating only if
        // its absolute rating exceeds epsilon (see sxTopicTerms).
        // Positive heat -> smaller epsilon (more counts); negative
        // heat -> larger epsilon (fewer counts).
        const SX_EPSILON_E0 = 1;
        function sxPlayEpsilon(heats) {
            const hs = (heats || []).filter(Number.isFinite);
            const h = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : 0;
            return SX_EPSILON_E0 * Math.exp(-h / 100);
        }
        // Hierarchy-share x kinkiness weighted mean of per-topic
        // entries (entries are fractions: KF entries are maxFit/100 x
        // geometric mean, MS entries are geometric means), the weight
        // applied ONCE, numerator and denominator alike. Returns the
        // rounded percent plus the counted (entry > 0) and considered
        // topic counts the headline text reports.
        function sxPlayWeightedPct(recs, entryOf, isConsidered) {
            let num = 0, den = 0, consideredCount = 0, countedCount = 0;
            recs.forEach(r => {
                if (!isConsidered(r)) return;
                const e = entryOf(r);
                if (null == e || !Number.isFinite(e)) return;
                const w = sxTopicWeight(r.id);
                consideredCount++, den += w, num += w * e;
                if (e > 0) countedCount++;
            });
            return { pct: consideredCount && den > 0 ? Math.round(100 * num / den) : null, counted: countedCount, considered: consideredCount };
        }
        // Match-engine (Edit 8): the display-layer MOVE rule - a teased
        // topic moves from the red bucket to the yellow bucket - is
        // governed by ONE predicate, stated once here: the topic's
        // teased list is non-empty AND its class is exactly "soft-no".
        // The pair-glance MOVE and the pair ring-bucket MOVE call this
        // predicate directly; the group ring-bucket MOVE calls it on
        // the pair-selected record and adds its own conditions
        // (non-fantasy, teased for a lowest-overall-kink-score member)
        // at its call site - those group-only conditions are NOT part
        // of this predicate and are not folded into it.
        const sxIsTeased = rec => (rec.teaserFor || []).length && "soft-no" === rec.countClass;
        // D024: Reveal is a local filter, not cryptographic confidentiality.
        function sxRevealIsStanceSkin() {
            return typeof sxIsStanceSkin === "function" ? sxIsStanceSkin() : (window.SX && window.SX.SX_ACTIVE_SKIN || "sexcapades") !== "sexcapades";
        }
        function sxRevealOperation(explicit, selected) {
            const normalize = op => ({bowtie:"cross", play:"cross", conversation:"straight", converse:"straight", cross:"cross", straight:"straight", minus:"minus", full_arc:"full_arc"}[op] || null);
            if (explicit != null) return normalize(explicit);
            if (selected != null) return normalize(selected);
            return sxRevealIsStanceSkin() ? "straight" : "cross";
        }
        function sxRevealPairEligible(pair, topicId, operation, stanceSkin) {
            const rec = pair?.topicsById?.[topicId], straight = pair?.straight?.byId?.[topicId];
            if (!rec || !straight || straight.status !== "shared" || rec.limiters?.length || rec.flags?.notInterested?.length || rec.sharedAversion || rec.relevanceOpposed) return false;
            const a = rec.ratings?.a, b = rec.ratings?.b;
            if (!a || !b) return false;
            const positive = v => Number.isFinite(v) && v > 0;
            const same = (x,y) => positive(x) && positive(y);
            const cross = () => {
                if (!stanceSkin) return rec.playOutcome === "match" || rec.playOutcome === "curious-fit";
                const lineBridge = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && (
                    Number.isFinite(rec.receptivityB?.line) && positive(rec.receptivityB.intensity) && rec.lineA * rec.receptivityB.line > 0 ||
                    Number.isFinite(rec.receptivityA?.line) && positive(rec.receptivityA.intensity) && rec.lineB * rec.receptivityA.line > 0
                );
                return (positive(rec.roleCross) && positive(rec.poleIntensity)) || positive(rec.deliberative?.AtoB) || positive(rec.deliberative?.BtoA) || lineBridge;
            };
            const common = () => {
                if (rec.poleRole) return positive(rec.roleStraight) && positive(rec.poleIntensity);
                if (stanceSkin && rec.agreement != null) {
                    const alignedLine = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && rec.lineA * rec.lineB > 0;
                    return rec.agreement >= .5 && positive(rec.careA) && positive(rec.careB) && (positive(rec.straightAdvocacy) || alignedLine);
                }
                return same(a.give,b.give) && a.giveKnown && b.giveKnown || same(a.receive,b.receive) && a.receiveKnown && b.receiveKnown;
            };
            const minus = () => {
                // Canonical feud measures actual divergence (agreement is 0..1,
                // never negative). Require explicit receptivity toward the other
                // side, rather than treating missing or zero as engagement.
                if (!(sxDebateFeud(straight) > 0)) return false;
                const ra = rec.receptivityA, rb = rec.receptivityB;
                if (!ra || !rb || !positive(ra.intensity) || !positive(rb.intensity)) return false;
                const line = Number.isFinite(rec.lineA) && Number.isFinite(rec.lineB) && Number.isFinite(ra.line) && Number.isFinite(rb.line);
                if (line) return rec.lineA * rec.lineB < 0 && ra.line * rec.lineB > 0 && rb.line * rec.lineA > 0;
                return positive(rec.deliberative?.AtoB) && positive(rec.deliberative?.BtoA);
            };
            return operation === "cross" ? cross() : operation === "straight" ? common() : operation === "minus" ? minus() : operation === "full_arc" ? cross() || common() || minus() : false;
        }
        function sxRevealEligibleTopic(topicId, ids, operation, pairs, incomingId = null) {
            if (!operation || ids.length < 2 || ids.some(id => !vt[id] || sxHasBlockingMark(sxProfileById(id),topicId))) return false;
            const stanceSkin = sxRevealIsStanceSkin();
            return pairs.some(({a,b,pair}) => (!incomingId || a === incomingId || b === incomingId) && sxTopicPassesVeil(topicId,a) && sxTopicPassesVeil(topicId,b) && sxRevealPairEligible(pair,topicId,operation,stanceSkin));
        }
        function sxRevealPairs(ids) {
            const pairs = [];
            for (let i=0;i<ids.length;i++) for (let j=i+1;j<ids.length;j++) {
                const a=ids[i], b=ids[j];
                // Fresh canonical records: importing a profile must not reuse a
                // stale cached comparison. Veil is separately enforced above.
                const pair=sxPairCompute(sxProfileById(a),sxProfileById(b),{});
                if (!pair) throw new Error("Reveal comparison unavailable.");
                pairs.push({a,b,pair});
            }
            return pairs;
        }
        function sxBlindFilter(incoming, selected, operation) {
            const ids=[...new Set(selected.filter(id=>id!==incoming && vt[id]))].concat(incoming);
            const maps=[vt[incoming],Ze[incoming],Qe[incoming],Je[incoming],et[incoming],tt[incoming],sxNoteShared[incoming],at[incoming]];
            const candidates=new Set(Object.keys(vt[incoming] || {}).filter(id=>!isCatId(id)));
            let allowed=new Set(), failed=false;
            try {
                if (ids.length<2 || !operation) throw new Error("Reveal scope missing.");
                const pairs=sxRevealPairs(ids);
                allowed=new Set([...candidates].filter(id=>sxRevealEligibleTopic(id,ids,operation,pairs,incoming)));
            } catch (_) { failed=true; }
            // No hidden marks, notes, reasons, or imported-topic metadata persist.
            maps.forEach(map=>Object.keys(map || {}).forEach(id=>{if(!allowed.has(id)) delete map[id];}));
            return {kept:allowed.size,discarded:candidates.size-allowed.size,groupSize:ids.length,failed};
        }

        // Stager Evaluate host bridge (2026-12-05; HOLD repairs):
        // window-mediated feature pack cannot see IIFE state, so scoped
        // canonical pair evidence is exposed read-only. Pair evidence is
        // computed ONLY from profile copies filtered to the authorized
        // topic set, with canonical heat/Veil settings (sxPairByIds
        // semantics) and canonical eligibility categories
        // (sxRevealPairEligible). Provenance is verified from profile
        // metadata: derived/group pseudo-profiles are unsupported;
        // sample flag alone never establishes archetype/human class.
        window.__sxCastBuilderHost = (() => {
            const provenance = id => {
                const meta = (typeof ft !== "undefined" && ft[id]) || null;
                if (meta && (meta.kind === "group" || meta.isPseudoProfile || meta.pairOp)) return "derived-group";
                const reg = (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
                // Verified catalog provenance only via the loader's
                // Zy mapping (catalog key -> runtime profile id).
                // The registry is keyed by catalog key, not runtime
                // id, and a name/flag match proves nothing: a
                // restored sample with no live Zy entry stays
                // sample-unverified.
                let loaded = null;
                try { loaded = typeof Zy !== "undefined" ? Zy : null; } catch (_) { loaded = null; }
                const catalogKey = loaded ? Object.keys(loaded).find(k => loaded[k] === id) : null;
                const entry = catalogKey ? reg[catalogKey] : null;
                if (entry && entry.local) return "local-sample";
                if (entry && entry.kind === "archetype") return "archetype-reference";
                if (entry && entry.kind === "sample") return "catalog-sample";
                if (entry) return "catalog-reference";
                const sample = typeof sampleProfileFlags !== "undefined" && Boolean(sampleProfileFlags[id]);
                if (sample) return "sample-unverified";
                return "loaded-profile";
            };
            // A topic label may be shown only for canonical
            // shared-map topics or the subject's own imported
            // topics. Another profile's private imported/custom
            // topic never enters the selector, the subject scope,
            // or pair evidence labels.
            const canonicalMeta = tid => {
                // Taxonomy-only lookup. sxResolveNode consults the
                // shared sxNodeRegistry first, and painting fills
                // that registry with EVERY profile's imported
                // children — a candidate-private imported topic
                // must never pass as canonical merely because the
                // map painted it. Shared custom maps have no
                // authorized identity/revision here, so they are
                // denied unless subject-owned (ownMeta below).
                const m = typeof sxNodeById === "function" ? sxNodeById(tid) : null;
                return m && "Category" !== m.kind && "Subcategory" !== m.kind ? m : null;
            };
            const ownMeta = (tid, id) => (typeof at !== "undefined" && at[id] && at[id][tid]) || null;
            const labelMeta = (tid, subjectId) => canonicalMeta(tid) || ownMeta(tid, subjectId);
            const veilAllowedTopicIds = id => {
                if (!id || !vt[id]) return [];
                const all = typeof sxAllTopicIds === "function" ? sxAllTopicIds() : Object.keys(vt[id] || {});
                return [...new Set(all)].filter(tid => labelMeta(tid, id) && sxTopicPassesVeil(tid, id));
            };
            const scopedProfile = (id, allowed, baseOverride) => {
                const base = baseOverride || sxProfileById(id);
                // Effective inherited boundary: ancestor records
                // for each allowed leaf ride along internally so
                // canonical sxAnnoScope/sxFlagScope still see
                // branch/subcategory/custom-ancestor limit,
                // not-interested, favorite, fantasy-only and
                // already-tried marks (Veil on or off). Ancestor
                // ratings do NOT ride along, and ancestor
                // names/counts are never returned: only allowed
                // leaf records leave scopedPair below.
                const internal = new Set(allowed);
                allowed.forEach(tid => {
                    let ancestors = [];
                    try {
                        ancestors = typeof sxNodeAncestorIds === "function" ? sxNodeAncestorIds(tid, id) : [];
                    } catch (_) { ancestors = []; }
                    (ancestors || []).forEach(ancId => internal.add(ancId));
                });
                const pick = (map, ids) => {
                    const out = {};
                    ids.forEach(tid => { if (map && tid in map) out[tid] = map[tid]; });
                    return out;
                };
                return { ...base, ratings: pick(base.ratings, allowed),
                    annotations: pick(base.annotations, internal),
                    fantasyOnly: pick(base.fantasyOnly, internal),
                    alreadyTried: pick(base.alreadyTried, internal),
                    importedChildren: pick(base.importedChildren, internal) };
            };
            // Scout targets (2026-12-12, owner ruling): evaluation
            // targets are the opened profiles PLUS the skin's
            // archetypes, samples, and roster-pack members — running
            // the subject against all of them is the primary use
            // case, without manually opening each one. Registry
            // entries already opened appear once, under opened
            // profiles. Unopened entries are evaluated as transient
            // material from their payload ratings; they are never
            // registered in vt/wt, never join the group, and never
            // become participants.
            const registry = () => (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES) || {};
            const loadedSampleIds = () => {
                try { return typeof Zy !== "undefined" && Zy ? Zy : {}; } catch (_) { return {}; }
            };
            const targetEntry = key => {
                const regKey = String(key || "").replace(/^sample:/, "");
                const entry = registry()[regKey];
                return entry && entry.payload && entry.payload.ratings ? { regKey, entry } : null;
            };
            let canonicalCache = { skin: null, ids: null };
            const canonicalTopicIds = () => {
                const skin = (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
                if (canonicalCache.skin === skin && canonicalCache.ids) return canonicalCache.ids;
                const all = typeof sxAllTopicIds === "function" ? sxAllTopicIds() : [];
                canonicalCache = { skin, ids: [...new Set(all)].filter(tid => canonicalMeta(tid)) };
                return canonicalCache.ids;
            };
            const scopedPairCompute = (a, candProfile, candPassesVeil, allowedTopicIds, candHeat, candVeil) => {
                const allowed = [...new Set(Array.isArray(allowedTopicIds) ? allowedTopicIds : [])]
                    .filter(tid => labelMeta(tid, a) && sxTopicPassesVeil(tid, a) && candPassesVeil(tid));
                const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                    : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                // Pair evidence over the allowed topics only, not
                // the whole map per candidate: at Sex scale (38
                // targets x 382 topics) full-map compute blocked
                // for seconds. Per-topic records are computed from
                // the two profiles' data for that topic; the only
                // cross-topic passes (teaser selection, curious
                // bump) do not change eligible categories —
                // curious-fit and match are both cross-eligible,
                // and soft-no is not an eligibility input. Pair
                // aggregates are discarded here regardless.
                const subjScoped = scopedProfile(a, allowed);
                const candScoped = scopedProfile(candProfile.id, allowed, candProfile);
                const metas = [], dataA = [], dataB = [];
                allowed.forEach(tid => {
                    const m = sxMeta(tid, [subjScoped, candScoped]);
                    metas.push(m);
                    dataA.push(m ? sxTopicData(subjScoped, tid, m) : null);
                    dataB.push(m ? sxTopicData(candScoped, tid, m) : null);
                });
                const pair = sxPairFromData(subjScoped, candScoped, allowed, metas, dataA, dataB,
                    { heatA: heat(a), heatB: candHeat, veilA: veil(a), veilB: candVeil });
                if (!pair) return null;
                const stance = sxRevealIsStanceSkin(), cats = {};
                allowed.forEach(tid => {
                    const c = [];
                    if (sxRevealPairEligible(pair, tid, "straight", stance)) c.push("affinity");
                    if (sxRevealPairEligible(pair, tid, "cross", stance)) c.push("complementarity");
                    if (sxRevealPairEligible(pair, tid, "minus", stance)) c.push("tension");
                    if (c.length) cats[tid] = c;
                });
                const topicsById = {}, straightById = {};
                allowed.forEach(tid => {
                    const auth = labelMeta(tid, a);
                    const stamp = rec => auth ? { ...rec, label: auth.label || auth.name || tid, branch: auth.branch || null } : rec;
                    if (pair.topicsById && pair.topicsById[tid]) topicsById[tid] = stamp(pair.topicsById[tid]);
                    if (pair.straight && pair.straight.byId && pair.straight.byId[tid]) straightById[tid] = stamp(pair.straight.byId[tid]);
                });
                return { topicsById, straight: { byId: straightById }, eligibleCategoriesById: cats };
            };
            return {
                profiles: () => Object.keys(vt).map(id => ({
                    id, name: Xe[id] || id,
                    uuid: (typeof profileUuids !== "undefined" && profileUuids[id]) || null,
                    sourceClass: provenance(id)
                })),
                topics: subjectId => veilAllowedTopicIds(subjectId)
                    .map(id => { const m = labelMeta(id, subjectId); return m ? { id, label: m.label || m.name || id } : null; })
                    .filter(Boolean),
                veilAllowedTopicIds,
                scopedPair: (a, b, allowedTopicIds) => {
                    if (!vt[a] || !vt[b] || a === b) return null;
                    if (provenance(a) === "derived-group" || provenance(b) === "derived-group") return null;
                    const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                        : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                    const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                    return scopedPairCompute(a, sxProfileById(b), tid => sxTopicPassesVeil(tid, b),
                        allowedTopicIds, heat(b), veil(b));
                },
                // Every evaluation target, grouped: opened profiles,
                // archetypes, samples, roster-pack members. Full
                // names for archetype/sample targets, always.
                targets: () => {
                    const out = Object.keys(vt).map(id => ({
                        key: "opened:" + id, id, name: Xe[id] || id, group: "opened",
                        uuid: (typeof profileUuids !== "undefined" && profileUuids[id]) || null,
                        sourceClass: provenance(id)
                    }));
                    const loaded = loadedSampleIds(), reg = registry();
                    Object.keys(reg).forEach(regKey => {
                        const entry = reg[regKey] || {};
                        if (!entry.payload || !entry.payload.ratings) return;
                        if (entry.kind !== "archetype" && entry.kind !== "sample") return;
                        const openedId = loaded[regKey];
                        if (openedId && vt[openedId]) return; // already listed under opened
                        const group = entry.rosterKey ? "roster"
                            : entry.kind === "archetype" ? "archetype" : "sample";
                        out.push({
                            key: "sample:" + regKey, id: "sample:" + regKey,
                            name: entry.name || regKey, group,
                            rosterKey: entry.rosterKey || null,
                            rosterName: entry.roster || null,
                            sourceClass: entry.rosterKey ? "roster-member"
                                : entry.local ? "local-sample"
                                : entry.kind === "archetype" ? "archetype-reference" : "catalog-sample"
                        });
                    });
                    return out;
                },
                // Rated topic ids for a target, so evaluation only
                // computes pair evidence where both sides actually
                // hold ratings (Sex: 38 targets x 382 topics would
                // otherwise block for seconds). Evidence semantics
                // unchanged: unrated-by-either topics never carried
                // eligible evidence.
                targetRatedTopicIds: key => {
                    if (String(key || "").indexOf("opened:") === 0) {
                        const id = String(key).slice(7);
                        return vt[id] ? Object.keys(vt[id]) : [];
                    }
                    const found = targetEntry(key);
                    return found ? Object.keys(found.entry.payload.ratings || {}) : [];
                },
                targetVeilTopicIds: key => {
                    if (String(key || "").indexOf("opened:") === 0) return veilAllowedTopicIds(String(key).slice(7));
                    // Archetype/sample/roster material is the map's
                    // recorded positions: canonical topics only. The
                    // subject's Veil scope still bounds the pair.
                    return targetEntry(key) ? canonicalTopicIds() : [];
                },
                scopedPairTarget: (a, key, allowedTopicIds) => {
                    if (!vt[a] || provenance(a) === "derived-group") return null;
                    if (String(key || "").indexOf("opened:") === 0) {
                        const b = String(key).slice(7);
                        if (!vt[b] || a === b || provenance(b) === "derived-group") return null;
                        const heat = id => typeof sxHeatDisplayFor === "function" ? sxHeatDisplayFor(id)
                            : typeof sxHeatFor === "function" ? sxHeatFor(id) : 0;
                        const veil = id => typeof sxVeilFor === "function" ? sxVeilFor(id) : 50;
                        return scopedPairCompute(a, sxProfileById(b), tid => sxTopicPassesVeil(tid, b),
                            allowedTopicIds, heat(b), veil(b));
                    }
                    const found = targetEntry(key);
                    if (!found) return null;
                    const p = found.entry.payload;
                    const cand = {
                        id: key, name: found.entry.name || found.regKey,
                        ratings: p.ratings || {}, annotations: p.annotations || {},
                        fantasyOnly: p.fantasyOnly || {}, alreadyTried: p.alreadyTried || {},
                        importedChildren: {}, genders: [], orientations: []
                    };
                    // Heat/Veil defaults for recorded material (the
                    // map-talk precedent: 0 / 50).
                    return scopedPairCompute(a, cand, tid => !!canonicalMeta(tid), allowedTopicIds, 0, 50);
                },
                stanceSkin: () => sxRevealIsStanceSkin()
            };
        })();
