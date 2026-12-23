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
