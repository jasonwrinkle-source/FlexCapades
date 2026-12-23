        // F3(b) (profiles-data refactor, Edit 3): ratings ingestion
        // for the import path, extracted from rk with no behavior
        // change - single vs. dual shape, clamping to [-100, 100],
        // and per-flank provenance from ratingSources, as before.
        // Fix 1, item 3: ONE rating-application path for the import
        // path and the converter, holding the rules both used to
        // implement separately - single vs. dual shape, clamping to
        // [-100, 100], unknown-topic skip, cat- rejection, and
        // unreadable-rating rejection. The callers differ only in
        // the options: the import path replaces the topic entry
        // wholesale with provenance from ratingSources (see
        // importProfileRatings below); the converter merges per
        // flank into the existing entry with test: provenance, and
        // keeps the documented manual-flip guard (a hand rating
        // changes only when the test moves it to a different camp -
        // the converter dialog's own copy). Guarded flanks are
        // reported in `flipped` so the converter can clear their
        // marks, as its old inline applier did; `changed` carries
        // the applied (clamped) values for the post-merge flash.
        function applyProfileRatings(c, ratings, opts) {
            opts = opts || {};
            const sourceFor = "function" == typeof opts.source ? opts.source : () => "unknown";
            const mergeFlanks = !!opts.mergeFlanks, guardManualFlip = !!opts.guardManualFlip;
            const changed = {}, flipped = [];
            const clamp = v => Math.max(-100, Math.min(100, Number(v)));
            // The xqu0047 -> xqu0046 legacy merge belongs to Quest only (Jason's
            // ruling, 2026-11-28): Quanta topics now use the xqa prefix, and a
            // pre-rename Quanta profile's xqu0047 is a live Quanta topic, never
            // the retired Quest one. ("quantacapades" does not contain "quest".)
            const sxProfileSkin = String(("undefined" != typeof profileSkins && profileSkins && profileSkins[c]) || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase();
            const isQuestProfile = sxProfileSkin.includes("quest");
            const existingFlankValue = (id, flank) => {
                const cur = vt[c][id];
                if ("number" == typeof cur) return cur;
                return cur && "object" == typeof cur ? cur[flank] : void 0;
            };
            const getTopicName = id => {
                const item = sxResolveNode(id, c);
                return (item && (item.label || item.name)) || id;
            };
            Object.entries(ratings).forEach(([origId, rating]) => {
                let id = origId;
                // Legacy remaps live in ONE place: LEGACY_NODE_IDS (02o1-node-engine),
                // applied through migrateNodeKey — the same table the viewport,
                // converter, sync card and FetLife importer use. The pole-level
                // follow-up handling below still keys off (id, origId), unchanged.
                // Sole exception: xqu0047 -> xqu0046 is the Quest Theater-of-the-Mind
                // merge, held back for non-Quest profiles, whose xqu0047 is a live
                // Quanta topic in pre-rename exports (Jason's ruling, 2026-11-28).
                if (id !== "xqu0047" || isQuestProfile) id = migrateNodeKey(id);
                // Quanta rename migration (item 68, 2026-11-29): pre-rename Quanta
                // profiles carry xqu ids, but Quanta topics now use the xqa prefix
                // (Quest kept xqu). Map xquNNNN -> xqaNNNN for Quanta profiles only,
                // and only when the xqa id is a current topic — so a stray xqu id
                // that is not a Quanta topic is still dropped, not invented.
                // Without this, a pre-rename Quanta profile imports with 0 ratings:
                // the guard above skips the Quest remap (correct) but nothing maps
                // the id to xqa, so it matches no current topic and is dropped.
                if (!isQuestProfile && /^xqu\d+$/.test(id)) {
                    var xqaId = "xqa" + id.slice(3);
                    if (Ke.has(xqaId)) id = xqaId;
                }
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id) && !(at[c] && at[c][id]) && !(window.SX.SEXCAPADES_TOPIC_CATALOG && window.SX.SEXCAPADES_TOPIC_CATALOG.labelForId(id))) {
                    if (typeof window.SX.SX_SKIN_LAYOUT_SYNC === "function") {
                        try { window.SX.SX_SKIN_LAYOUT_SYNC(); } catch (_) { window.SX.sxErrLog("06c1-profile-ingest:245", _); }
                    }
                    if (!Ke.has(id) && !isCatId(id) && !isSubId(id) && !(at[c] && at[c][id]) && !(window.SX.SEXCAPADES_TOPIC_CATALOG && window.SX.SEXCAPADES_TOPIC_CATALOG.labelForId(id))) return;
                }
                const topicName = getTopicName(id);
                const incoming = {};
                const shape = sxWidgetConfig(id, c);
                const flanks = shape.keys || [ "give", "receive" ];
                // Placement-shaped ratings (2026-11-22): stance skins store
                // { advocacy: {...poles, intensity}, receptivity: {...} } --
                // the shape sxPersistAdvocacyReceptivity writes and the 02o
                // parser reads. The flank copy below cannot see inside the
                // placements, so without this unwrap every placement payload
                // (the re-rated samples included) died as "unreadable".
                // Placements are coherent wholes: a supplied placement
                // replaces that side wholesale (per-pole mixing would blend
                // two distributions); pole values clamp to [-100, 100] like
                // flanks, placement intensity to the stored [-400, 400].
                // Classic skins carry the same shape under give/receive
                // for n-pole topics: { give: {...poles, intensity},
                // receive: {...} } (2026-11-22). A give/receive OBJECT is
                // only a placement on a multi-pole topic -- on a dual
                // topic those keys are the numeric flanks themselves.
                const hasStanceObj = rating && "object" == typeof rating && (rating.advocacy && "object" == typeof rating.advocacy || rating.receptivity && "object" == typeof rating.receptivity);
                const hasStanceNum = rating && "object" == typeof rating && (Number.isFinite(Number(rating.advocacy)) || Number.isFinite(Number(rating.receptivity)));
                const hasStancePl = hasStanceObj || hasStanceNum;
                const hasClassicPl = rating && "object" == typeof rating && flanks.length > 2 && (rating.give && "object" == typeof rating.give || rating.receive && "object" == typeof rating.receive);
                if (hasStancePl || hasClassicPl) {
                    const validKeys = new Set(flanks.concat(shape.poleKeys || []));
                    const cleanPlacement = pl => {
                        const out = {};
                        if (Number.isFinite(Number(pl))) {
                            const v = clamp(pl);
                            flanks.forEach(fk => { out[fk] = v; });
                            (shape.poleKeys || []).forEach(pk => { out[pk] = v; });
                            out.intensity = Math.max(-400, Math.min(400, Math.round(Number(pl))));
                            return out;
                        }
                        Object.entries(pl).forEach(([k, v]) => {
                            if (!Number.isFinite(Number(v))) return;
                            if ("intensity" === k) out.intensity = Math.max(-400, Math.min(400, Math.round(Number(v))));
                            else if (validKeys.has(k)) out[k] = clamp(v);
                        });
                        if (shape.single && out.give === void 0) {
                            const pks = (shape.poleKeys || []).concat(Object.keys(pl).filter(k => "intensity" !== k));
                            const fk = pks.find(k => Number.isFinite(Number(pl[k])));
                            if (fk !== void 0) out.give = clamp(pl[fk]);
                            else if (Number.isFinite(Number(out.intensity))) out.give = clamp(out.intensity);
                        }
                        if (1 === flanks.length && "line" === flanks[0] && out.line === void 0 && typeof sxDeriveTrilinearLine === "function") {
                            const derived = sxDeriveTrilinearLine(id, pl, shape);
                            if (null != derived) out.line = derived;
                        }
                        return out;
                    };
                    const placed = {};
                    if (rating.advocacy && "object" == typeof rating.advocacy || Number.isFinite(Number(rating.advocacy))) placed.advocacy = cleanPlacement(rating.advocacy);
                    if (rating.receptivity && "object" == typeof rating.receptivity || Number.isFinite(Number(rating.receptivity))) placed.receptivity = cleanPlacement(rating.receptivity);
                    rating.give && "object" == typeof rating.give && (placed.give = cleanPlacement(rating.give));
                    rating.receive && "object" == typeof rating.receive && (placed.receive = cleanPlacement(rating.receive));
                    Object.keys(placed).forEach(side => { if (!Object.keys(placed[side]).length) delete placed[side]; });
                    if (Object.keys(placed).length) {
                        const strongest = o => { let best = 0; Object.entries(o || {}).forEach(([k, v]) => { "intensity" !== k && Math.abs(v) > Math.abs(best) && (best = v); }); return best; };
                        let blocked = !1;
                        const writable = {};
                        Object.entries(placed).forEach(([side, obj]) => {
                            if (guardManualFlip && "manual" === sxFlankSource(c, id, side)) {
                                const cur = vt[c][id];
                                const curObj = cur && "object" == typeof cur ? cur[side] : null;
                                if (curObj && sxRatingCampText(strongest(curObj)) !== sxRatingCampText(strongest(obj))) return void (blocked = !0);
                            }
                            writable[side] = obj;
                        });
                        blocked && flipped.push(id);
                        if (Object.keys(writable).length) {
                            let next;
                            if (mergeFlanks) {
                                const cur = vt[c][id];
                                next = cur && "object" == typeof cur ? Object.assign({}, cur) : {};
                                Object.assign(next, writable);
                            } else next = writable;
                            Object.keys(writable).forEach(side => {
                                (changed[id] || (changed[id] = {}))[side] = writable[side];
                                sxSetFlankSource(c, id, side, sourceFor(id, side, side));
                            });
                            vt[c][id] = next;
                        }
                        return;
                    }
                }
                if (shape.single) {
                    const candidates = "number" == typeof rating ? [ [ "give", rating ] ] : Array.isArray(rating) ? rating.map(v => [ "give", v ]) : rating && "object" == typeof rating ? [ [ "give", rating.give ], [ "receive", rating.receive ], ...Object.entries(rating).filter(([k]) => "give" !== k && "receive" !== k).map(([, v]) => [ "give", v ]) ] : [];
                    const found = candidates.find(([, v]) => Number.isFinite(Number(v)));
                    if (!found) throw new Error(`This profile contains an unreadable rating for "${topicName}"`);
                    const value = clamp(found[1]), supplying = found[0];
                    if (guardManualFlip) {
                        const blocked = [ "give", "receive" ].some(flank => "manual" === sxFlankSource(c, id, flank) && Number.isFinite(Number(existingFlankValue(id, flank))) && sxRatingCampText(Number(existingFlankValue(id, flank))) !== sxRatingCampText(value));
                        if (blocked) return void flipped.push(id);
                    }
                    const before = existingFlankValue(id, "give");
                    vt[c][id] = value;
                    sxSetFlankSource(c, id, "give", sourceFor(id, "give", supplying)), sxSetFlankSource(c, id, "receive", sourceFor(id, "receive", supplying));
                    Number(before) !== value && (changed[id] = value);
                    return;
                }
                if (Number.isFinite(Number(rating))) flanks.forEach(flank => { incoming[flank] = clamp(rating); });
                else if (rating && "object" == typeof rating) {
                    flanks.forEach(flank => {
                        Object.prototype.hasOwnProperty.call(rating, flank) && Number.isFinite(Number(rating[flank])) && (incoming[flank] = clamp(rating[flank]));
                    });
                    // Per-flank appetites (2026-11-24): the cross slider
                    // stores giveIntensity / receiveIntensity beside the
                    // leanings; import keeps them, clamped to the arm's
                    // ±100, so a shared profile re-opens with its pucks
                    // coloured as rated.
                    ["giveIntensity", "receiveIntensity"].forEach(k => {
                        if (Object.prototype.hasOwnProperty.call(rating, k) && Number.isFinite(Number(rating[k]))) incoming[k] = clamp(Math.round(Number(rating[k])));
                    });
                    // Pole-key migration for subsumed phantom multi-pole topics:
                    // the old pole keys do not match the target's keys, so the
                    // copy above leaves incoming empty (or partial) and the
                    // generic positional fallback below would scramble them.
                    // Map the clear correspondences 1:1 (max when two old poles
                    // share one target pole); ambiguous poles are NOT invented -
                    // a rating with nothing mappable and no give/receive falls
                    // through to the whole-rating fallback (strongest pole
                    // value, all flanks), the same as a scalar rating.
                    if (origId === "t0413" || origId === "topic-power-matrix" || origId === "t0419" || origId === "topic-bdsm-archetypes" || origId === "t0417" || origId === "topic-somatosensory-palette" || origId === "t0421" || origId === "topic-impact-modalities") {
                        const pv = k => Number.isFinite(Number(rating[k])) ? clamp(rating[k]) : void 0;
                        const put = (k, v) => { if (v !== void 0) incoming[k] = incoming[k] === void 0 ? v : Math.max(incoming[k], v); };
                        if (origId === "t0413" || origId === "topic-power-matrix") {
                            put("sovereign", pv("master"));
                            put("caregiver", pv("mistress"));
                            // "slave" already exact-matches the target key via the copy above.
                            // "pet" is ambiguous (brat vs primal) - not pole-targeted.
                        } else if (origId === "t0419" || origId === "topic-bdsm-archetypes") {
                            put("sovereign", pv("master"));
                            put("caregiver", pv("nurturer"));
                            put("slave", pv("surrender"));
                            // "primal" and "brat" already exact-match the target keys.
                        } else if (origId === "t0417" || origId === "topic-somatosensory-palette") {
                            put("electric", pv("vibrational"));
                            put("scent", pv("olfactory"));
                            put("sound", pv("auditory"));
                            // "thermal" and "tactile" already exact-match the target keys.
                        } else if (origId === "t0421" || origId === "topic-impact-modalities") {
                            put("impact", pv("sting"));
                            put("impact", pv("thud"));
                            // "thermal" already exact-matches the target key.
                            // "clamp", "deprivation", "overload" have no target pole - not mapped.
                        }
                        if (!Object.keys(incoming).length) {
                            const hasDual = Number.isFinite(Number(rating.give)) || Number.isFinite(Number(rating.receive));
                            if (!hasDual) {
                                const vals = Object.values(rating).filter(Number.isFinite);
                                if (vals.length) {
                                    const m = clamp(Math.max.apply(null, vals));
                                    flanks.forEach(f => { incoming[f] = m; });
                                }
                            }
                        }
                    }
                    // Backwards compatibility migration for legacy dual {give, receive} rated on newly triadic topics
                    if (!Object.keys(incoming).length && (Object.prototype.hasOwnProperty.call(rating, "give") || Object.prototype.hasOwnProperty.call(rating, "receive"))) {
                        const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : 0;
                        const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : 0;
                        const maxVal = Math.max(gVal, rVal);

                        // Specific pole targeted migration for subsumed topics
                        if (id === "t0427") {
                            if (origId === "t0203" || origId === "t0204") incoming.hair = maxVal;
                            else if (origId === "t0208" || origId === "t0209" || origId === "t0210" || origId === "t0211") incoming.bodyhair = maxVal;
                            else if (origId === "t0231") incoming.muscles = maxVal;
                            else if (origId === "t0213") incoming.feet = maxVal;
                            else if (origId === "t0201" || origId === "t0202") incoming.hands = maxVal;
                            else if (origId === "t0220") incoming.breasts = maxVal;
                            else if (origId === "t0218") incoming.glutes = maxVal;
                            else if (origId === "t0222") incoming.pregnancy = maxVal;
                        } else if (id === "t0426") {
                            if (origId === "t0022") incoming.rope = maxVal;
                            else if (origId === "t0050") incoming.shibari = maxVal;
                            else if (origId === "t0025") incoming.cuffs = maxVal;
                            else if (origId === "t0029" || origId === "t0033") incoming.tape = maxVal;
                            else if (origId === "t0032" || origId === "t0039") incoming.mummification = maxVal;
                            else if (origId === "t0034") incoming.blindfold = maxVal;
                            else if (origId === "t0037" || origId === "t0038" || origId === "t0040") incoming.caging = maxVal;
                            else if (origId === "t0043") incoming.suspension = maxVal;
                        } else if (id === "t0425") {
                            if (origId === "t0008") incoming.companionate = maxVal;
                            else if (origId === "t0013") incoming.consummate = maxVal;
                            else if (origId === "t0375") incoming.romantic = maxVal;
                        } else if (id === "t0423") {
                            if (origId === "t0009") incoming.sovereign = maxVal;
                            else if (origId === "t0010") { incoming.sovereign = gVal; incoming.slave = rVal; }
                            else if (origId === "t0012") incoming.brat = maxVal;
                            else if (origId === "t0014") incoming.switch = maxVal;
                            else if (origId === "t0015") incoming.sovereign = maxVal;
                        } else if (id === "t0412" && (origId === "t0110" || origId === "topic-tantra-energy-play")) {
                            incoming.tantric = maxVal;
                        } else if (id === "xqu0046" && isQuestProfile && (origId === "xqu0046" || origId === "xqu0047")) {
                            if (origId === "xqu0047") incoming["theater-of-the-mind"] = maxVal;
                            else incoming["tactical-grid"] = maxVal;
                        }
                        // Preserve already populated poles if merging into existing multi-pole rating
                        const curRating = vt[c][id];
                        if (curRating && typeof curRating === "object") {
                            Object.keys(curRating).forEach(k => {
                                if (incoming[k] === undefined && Number.isFinite(Number(curRating[k]))) incoming[k] = curRating[k];
                            });
                        }

                        if (Object.keys(incoming).length) {
                            // Targeted pole mapped successfully
                        } else if (id === "t0281" || id === "t0288" || id === "topic-cuckold-hotwife" || id === "topic-hotwife" || id === "topic-bull-hotwife-cuckold") {
                            // t0281 legacy: give = outside-partner sex (hotwife / bull), receive = knowledge/view (cuckold)
                            const isFemale = rt[c] && (rt[c].includes("female") || rt[c].includes("woman") || rt[c].includes("f"));
                            if (id === "t0288" || id === "topic-hotwife" || origId === "t0288") {
                                incoming.hotwife = Math.max(gVal, rVal);
                                incoming.bull = 0;
                                incoming.cuckold = 0;
                            } else if (isFemale) {
                                incoming.hotwife = gVal;
                                incoming.bull = 0;
                                incoming.cuckold = 0;
                            } else {
                                incoming.bull = gVal;
                                incoming.cuckold = rVal;
                                incoming.hotwife = 0;
                            }
                        } else if (flanks.length === 3) {
                            if (Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give))) incoming[flanks[0]] = clamp(rating.give);
                            if (Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive))) incoming[flanks[1]] = clamp(rating.receive);
                            if (incoming[flanks[2]] === undefined) incoming[flanks[2]] = 0;
                        } else if (flanks.length === 4) {
                            // Orthogonal projection: give -> poles 0,1; receive -> poles 2,3
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                            }
                            if (rVal !== null) {
                                incoming[flanks[2]] = rVal;
                                incoming[flanks[3]] = rVal;
                            }
                        } else if (flanks.length === 5) {
                            // Orthogonal projection: give -> active/assertive poles (0,1); neutral -> (2); receive -> receptive/intimacy poles (3,4)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[3]] = rVal;
                                incoming[flanks[4]] = rVal;
                            } else if (gVal !== null) {
                                for (let k = 0; k < 5; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 5; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 6) {
                            // Orthogonal projection to 6-pole hexad:
                            // Poles 0, 1: Active / Give / Initiator
                            // Pole 2: Middle / Shared
                            // Poles 3, 4: Receptive / Receive / Introverted
                            // Pole 5: Synthesis / Relational
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((2 * gVal + rVal) / 3);
                                incoming[flanks[3]] = rVal;
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = Math.round((gVal + 2 * rVal) / 3);
                            } else if (gVal !== null) {
                                for (let k = 0; k < 6; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 6; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 7) {
                            // Orthogonal projection to 7-pole heptad:
                            // Poles 0, 1: Active / Sovereign (give)
                            // Pole 2: Instinct / Primal
                            // Pole 3: Synthesis / Switch (average)
                            // Poles 4, 5: Receptive / Brat or Nurturer
                            // Pole 6: Submissive / Slave (receive)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = Math.round((3 * gVal + rVal) / 4);
                                incoming[flanks[2]] = gVal;
                                incoming[flanks[3]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = Math.round((gVal + 3 * rVal) / 4);
                                incoming[flanks[6]] = rVal;
                            } else if (gVal !== null) {
                                for (let k = 0; k < 7; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 7; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 8) {
                            // Orthogonal projection to 8-pole octad:
                            // Diametric pairs (P0/P4, P1/P5, P2/P6, P3/P7)
                            // Poles 0, 1, 2, 3: Active / Give / Dynamic (top hemisphere)
                            // Poles 4, 5, 6, 7: Receptive / Receive / Grounded (bottom hemisphere)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((3 * gVal + rVal) / 4);
                                incoming[flanks[3]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = rVal;
                                incoming[flanks[6]] = Math.round((gVal + 3 * rVal) / 4);
                                incoming[flanks[7]] = Math.round((gVal + rVal) / 2);
                            } else if (gVal !== null) {
                                for (let k = 0; k < 8; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 8; k++) incoming[flanks[k]] = rVal;
                            }
                        }
                    }
                    // And backwards compatibility for triadic/tetradic/pentadic ratings on dual topics
                    if (!Object.keys(incoming).length && flanks.length >= 2) {
                        const vals = Object.values(rating).filter(Number.isFinite);
                        for (let k = 0; k < Math.min(flanks.length, vals.length); k++) {
                            incoming[flanks[k]] = clamp(vals[k]);
                        }
                    }
                    // LINE triad (2026-11-16 fix): a trilinear-line stores one
                    // scalar under the single key "line" (bind writes via
                    // shape.keys[0]), but archetype payloads carry one
                    // affinity per pole. Without a conversion the exact-key
                    // copy above finds no "line" key, the positional
                    // fallback requires >= 2 flanks, and the throw below
                    // aborts the whole load (the Polis Democrat landed 10
                    // of 38 ratings and no tab). Derive the position from
                    // the affinities using the line's own forward semantics
                    // (03e: middle weight = 1 - |V|/100, so |V| =
                    // (100 - middleAffinity) / 2); the direction is the
                    // more-liked end pole, a tie sits at 0. The middle pole
                    // is poles[1] - skins list their line poles in axis
                    // order [left, middle, right] - except the three topics
                    // whose mix pole is listed third (Health insurance:
                    // the ACA; Detector Design: Hybrid; Collaboration:
                    // Coopetition), where it is poles[2]. A missing or
                    // non-numeric pole falls through to the throw below:
                    // a partial affinity set is not silently guessed.
                    if (!Object.keys(incoming).length && 1 === flanks.length && "line" === flanks[0]) {
                        const pk = shape.poleKeys && 3 === shape.poleKeys.length ? shape.poleKeys : Object.keys(rating);
                        const midIdx = "xpo0029" === id || "xex0009" === id ? 2 : 1;
                        const aL = Number(rating[pk[0]]), aM = Number(rating[pk[midIdx]]), aR = Number(rating[pk[1 === midIdx ? 2 : 1]]);
                        if (Number.isFinite(aL) && Number.isFinite(aM) && Number.isFinite(aR)) {
                            const mag = (100 - clamp(aM)) / 2;
                            incoming.line = clamp(Math.round((aL > aR ? -1 : aR > aL ? 1 : 0) * mag));
                        }
                    }
                }
                // The (n+1) intensity is not a flank, so the exact-key
                // copy above never moves it; carry it explicitly when
                // the payload rates it (line topics included - their
                // stored intensity counts like any other topic's).
                if (!("intensity" in incoming) && flanks.indexOf("give") === -1 && rating && Number.isFinite(Number(rating.intensity))) incoming.intensity = clamp(Math.round(Number(rating.intensity)));
                if (!Object.keys(incoming).length) throw new Error(`This profile contains an unreadable rating for "${topicName}"`);
                const applied = {};
                let anyBlocked = !1;
                Object.entries(incoming).forEach(([flank, value]) => {
                    if (guardManualFlip && "manual" === sxFlankSource(c, id, flank) && Number.isFinite(Number(existingFlankValue(id, flank))) && sxRatingCampText(Number(existingFlankValue(id, flank))) !== sxRatingCampText(value)) return void (anyBlocked = !0);
                    applied[flank] = value;
                });
                anyBlocked && flipped.push(id);
                if (!Object.keys(applied).length) return;
                let next;
                if (mergeFlanks) {
                    const cur = vt[c][id];
                    next = "number" == typeof cur ? { give: cur, receive: cur } : cur && "object" == typeof cur ? Object.assign({}, cur) : {};
                    Object.assign(next, applied);
                } else next = applied;
                Object.keys(applied).forEach(flank => {
                    Number(existingFlankValue(id, flank)) !== applied[flank] && ((changed[id] || (changed[id] = {}))[flank] = applied[flank]);
                    sxSetFlankSource(c, id, flank, sourceFor(id, flank, flank));
                });
                vt[c][id] = next;
            });
            return { changed: changed, flipped: flipped };
        }
