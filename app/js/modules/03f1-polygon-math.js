        /* Pole colour/line + intensity derivations kept after the
           canonical widget migration (2026-12-16): the renderer is
           SXPlacardWidget; these helpers serve hovertips, scoring
           and intensity seeding. */
        const SX_COMPASS_COLORS = ["#22c55e", "#eab308", "#ef4444", "#3b82f6"];
        const SX_PENTAD_COLORS = ["#a855f7", "#06b6d4", "#f59e0b", "#ef4444", "#22c55e"];
        const SX_HEXAD_COLORS = ["#22c55e", "#06b6d4", "#6366f1", "#ef4444", "#f97316", "#eab308"];
        const SX_HEPTAD_COLORS = ["#22c55e", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316"];
        const SX_OCTAD_COLORS = ["#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316"];
        function sxPoleColor(topicId, key, profileId) {
            if (!topicId || !key) return null;
            if (typeof sxWidgetConfig !== "function") return null;
            const shape = profileId ? sxWidgetConfig(topicId, profileId) : sxWidgetConfig(topicId);
            if (!shape || !shape.keys || !shape.keys.length) return null;
            let idx = shape.keys.indexOf(key);
            if (-1 === idx && shape.poleKeys) idx = shape.poleKeys.indexOf(key);
            if (-1 === idx) return null;
            // Trilinear-line topics: the pole colors are the spectrum
            // positions the row labels and placard labels already use
            // in CSS (left red, centre amber, right green). Without
            // this branch these topics fell through to the two-pole
            // default below, so hovertips painted the first pole
            // green, the second blue and the third not at all
            // (owner report, 2026-11-30).
            if ("trilinear-line" === shape.widget) {
                const m = (shape.poleKeys || shape.keys).length;
                if (3 === m) return (["#f87171", "#fbbf24", "#4ade80"][idx] || null);
                if (2 === m) return (["#f87171", "#4ade80"][idx] || null);
                return "#fbbf24";
            }
            const n = shape.keys.length;
            const isOctad = Boolean(shape.octad || 8 === n);
            const isHeptad = Boolean(shape.heptad || 7 === n);
            const isHexad = Boolean(shape.hexad || 6 === n);
            const isPentad = Boolean(shape.pentad || 5 === n);
            const isCompass = "quad-compass" === shape.widget;
            const isTetrad = !isCompass && Boolean(shape.tetrad || 4 === n);
            const isTriad = Boolean(shape.triangle || 3 === n);
            if (isOctad) return (SX_OCTAD_COLORS[idx] || null);
            if (isHeptad) return (SX_HEPTAD_COLORS[idx] || null);
            if (isHexad) return (SX_HEXAD_COLORS[idx] || null);
            if (isPentad) return (SX_PENTAD_COLORS[idx] || null);
            if (isCompass) return (SX_COMPASS_COLORS[idx] || null);
            if (isTetrad) return (["#22c55e", "#eab308", "#ef4444", "#3b82f6"][idx] || null);
            if (isTriad) return (["#ef4444", "#22c55e", "#3b82f6"][idx] || null);
            return (["#22c55e", "#3b82f6"][idx] || null);
        }
        function sxPoleLine(topicId, key) {
            // One pole's "Label - text" line. Skin-registered topics come
            // first (loader); Sexcapades give/receive uses the custom
            // wording where it exists (Ge labels are the topic's own verbs,
            // e.g. "overpower" / "be overpowered"), else the ruled
            // "Give - <topic> / Receive - <topic>" form (Q2).
            if (!topicId || !key) return null;
            if (typeof window.SX.SX_POLE_LINE_FOR === "function") {
                const line = window.SX.SX_POLE_LINE_FOR(topicId, key);
                if (line) return line;
            }
            if (typeof sxWidgetConfig === "function") {
                const shape = sxWidgetConfig(topicId);
                if (key === "give" || key === "receive") {
                    const idx = key === "give" ? 0 : 1;
                    const verb = shape && shape.labels && shape.labels[idx];
                    if (verb && verb !== "give" && verb !== "receive") return (key === "give" ? "Give — " : "Receive — ") + verb;
                    let name = "";
                    const rec = (typeof sxNodeRegistry !== "undefined" && sxNodeRegistry[topicId]) || null;
                    if (rec) name = rec.label || rec.name || "";
                    if (!name) {
                        const t = e.byId("markMenuTitle");
                        if (t) name = t.textContent.replace(/\s*\(tray\)\s*$/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
                    }
                    return (key === "give" ? "Give — " : "Receive — ") + (name || topicId);
                }
                if (shape && shape.keys && shape.labels) {
                    const idx = shape.keys.indexOf(key);
                    if (idx !== -1 && shape.labels[idx]) return shape.labels[idx];
                    if (shape.poleKeys) {
                        const pIdx = shape.poleKeys.indexOf(key);
                        if (pIdx !== -1 && shape.labels[pIdx]) return shape.labels[pIdx];
                    }
                }
            }
            return null;
        }
        function sxSignedIntensity(vals) {
            let best = 0;
            for (let i = 0; i < vals.length; i++) {
                const v = Number(vals[i]) || 0;
                if (Math.abs(v) > Math.abs(best)) best = v;
            }
            return best;
        }
        // Triad intensity, matching the placard's derivation: the sign of
        // the sum carried on the magnitude of the absolute sum, so a
        // mixed-sign vector keeps its magnitude when the sum cancels.
        function sxTriSignedIntensity(vals) {
            let sum = 0, sumAbs = 0;
            for (let i = 0; i < vals.length; i++) {
                const v = Number(vals[i]) || 0;
                sum += v; sumAbs += Math.abs(v);
            }
            if (!sumAbs) return 0;
            return sum < 0 ? -sumAbs : sumAbs;
        }
        // (n+1) intensity (Jason, 2026-11-19). The pole numbers are the
        // leanings. `intensity` on the rating object is the extra number:
        // relevance, signed, negative meaning aversion to the topic as a
        // whole. Missing on old ratings: seed it from today's derivation
        // (compass = sum, triad = signed absolute sum, radar = signed
        // strongest) so the slider still reads the number it read before.
        // The slider writes only this field. Scoring reads this number
        // as relevance and does not fold it back into the poles.
        function sxFamilyOf(shape) {
            if (!shape || shape.single) return null;
            const widget = shape.widget || "";
            if (widget === "xy-switchbox" || widget === "monopole-slider" || widget === "trilinear-sliders" || widget === "quad-sliders") return null;
            if (widget === "quad-compass") return "compass";
            if (widget === "triangle" || shape.triangle) return "triad";
            const n = (shape.keys || []).length;
            if (n >= 4 || shape.tetrad || shape.pentad || shape.hexad || shape.heptad || shape.octad) return "radar";
            if (n === 3) return "triad";
            return null;
        }
        function sxDerivedFromVals(vals, family) {
            if (family === "compass") {
                let s = 0;
                for (let i = 0; i < vals.length; i++) s += Number(vals[i]) || 0;
                return Math.round(s);
            }
            if (family === "triad") return Math.round(sxTriSignedIntensity(vals));
            return Math.round(sxSignedIntensity(vals));
        }
        const sxIntensitySeeded = new Set;
        function sxSeedProfileIntensities(profileId) {
            if (!profileId || sxIntensitySeeded.has(profileId) || typeof vt === "undefined" || !vt[profileId]) return;
            sxIntensitySeeded.add(profileId);
            const bag = vt[profileId];
            Object.keys(bag).forEach(topicId => {
                const raw = bag[topicId];
                if (!raw || typeof raw !== "object" || Object.prototype.hasOwnProperty.call(raw, "intensity")) return;
                // Line topics have no widget family below; their
                // derivation is the stance's own size, so seed |line|
                // and a line topic carries its (n+1) like any other.
                if (Number.isFinite(Number(raw.line))) {
                    sxPersistIntensity(topicId, Math.abs(Number(raw.line)), profileId);
                    return;
                }
                const shape = sxWidgetConfig(topicId, profileId);
                const family = sxFamilyOf(shape);
                if (!family) return;
                const keys = shape.keys || [];
                const rec = sxDecodeTopicStance(topicId, profileId);
                if (!keys.some(k => rec[k + "Known"])) return;
                const vals = keys.map(k => rec[k + "Known"] ? rec[k] : 0);
                sxPersistIntensity(topicId, sxDerivedFromVals(vals, family), profileId);
            });
        }
