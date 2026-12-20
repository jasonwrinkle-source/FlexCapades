/* Actual experience is a separate, optional placement, never a Tried flag
 * or a desired/advocacy rating. This module has no ambient profile, network,
 * taxonomy mutation, or persistence side effects. Callers supply the
 * canonical, independently reviewed topic anchors and authorized scope. */
"use strict";
(function(root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.SXActualExperience = api;
})(typeof window === "object" ? window : globalThis, function() {
    const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
    const record = x => !!x && typeof x === "object" && !Array.isArray(x);
    const valid = x => typeof x === "number" && Number.isFinite(x) && x >= -100 && x <= 100;
    const topicId = x => typeof x === "string" && /^[a-z][a-z0-9]{1,31}$/.test(x);
    // No production topics are enabled by this module. The canonical skin
    // owner must supply an actual anchor independent of desired advocacy.
    function eligible(catalog, id) {
        if (!topicId(id) || !record(catalog) || !own(catalog,id)) return null;
        const t = catalog[id];
        if (!record(t) || t.actualEnabled !== true || typeof t.anchorVersion !== "string" ||
            !t.anchorVersion || !["line","poles"].includes(t.geometry) ||
            !Array.isArray(t.axes) || t.axes.length !== (t.geometry === "line" ? 1 : 2)) return null;
        if (t.geometry === "line" && t.axes[0] !== "line") return null;
        if (new Set(t.axes).size !== t.axes.length || t.axes.some(k => !topicId(k) && !/^[a-z][a-z0-9-]{1,60}$/.test(k))) return null;
        if (t.axes.some(k => ["__proto__","constructor","prototype"].includes(k))) return null;
        return t;
    }
    function normalizePlacement(value, spec) {
        if (!record(value) || !spec || value.anchorVersion !== spec.anchorVersion ||
            !record(value.position)) return null;
        const keys = Object.keys(value.position);
        if (!keys.length || keys.some(k => !spec.axes.includes(k) || !valid(value.position[k]))) return null;
        // Explicit zero is a known coordinate only where the actual anchor
        // defines it; absence never silently becomes zero.
        if (keys.some(k => Array.isArray(spec.choices?.[k]) && !spec.choices[k].some(c=>c.value===value.position[k]))) return null;
        if (keys.some(k => value.position[k] === 0 && !(spec.zeroMeaningful || []).includes(k))) return null;
        return { anchorVersion: spec.anchorVersion, position: Object.fromEntries(keys.map(k => [k,value.position[k]])) };
    }
    function normalizeMap(input, catalog) {
        const out = {};
        if (record(input)) for (const [id,value] of Object.entries(input)) {
            const v = normalizePlacement(value, eligible(catalog,id));
            if (v) out[id] = v;
        }
        return out;
    }
    function edit(profile, id, value, catalog) {
        if (!record(profile) || profile.archetype || profile.sampleKind === "archetype" || profile.pairKind || profile.blind) throw Error("Actual experience requires an individual, non-archetype profile");
        const spec = eligible(catalog,id);
        if (!spec) throw Error("Topic has no approved actual-experience anchors");
        const map = normalizeMap(profile.actualRatings,catalog);
        if (value === null) delete map[id];
        else {
            const v = normalizePlacement(value,spec);
            if (!v) throw Error("Invalid actual-experience placement");
            map[id] = v;
        }
        return {...profile, actualRatings:map};
    }
    // Explicit export mode required. Ordinary full profile sharing defaults
    // to inclusion, but only within the caller's existing authorized Veil
    // scope. QR is a validated transport since the owner's 2026-12-13
    // authorization, but only under D028's explicit sharing control:
    // omitted unless includeActual is exactly true, Veil scope still
    // applies. AI, surveys, telemetry, Reveal and portable receipts stay
    // fail-closed until their individual transport contracts are validated.
    function serialize(profile, catalog, options = {}) {
        const actual = normalizeMap(profile?.actualRatings,catalog);
        if (profile?.archetype || profile?.sampleKind === "archetype" || profile?.pairKind || profile?.blind) return {};
        if (options.mode === "local-backup") return actual;
        if (options.mode === "qr" && options.includeActual !== true) return {};
        if ((options.mode !== "ordinary-profile" && options.mode !== "qr") || options.includeActual === false ||
            !(options.allowedIds instanceof Set) || typeof options.passesVeil !== "function") return {};
        const out = {};
        for (const [id,value] of Object.entries(actual)) {
            try { if (options.allowedIds.has(id) && options.passesVeil(id) === true) out[id] = value; } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("layer.js:76", _); }
        }
        return out;
    }
    function profilePayload(profile, catalog, options = {}) {
        const out = {...profile};
        delete out.actualRatings;
        const actual = serialize(profile,catalog,options);
        if (Object.keys(actual).length) out.actualRatings = actual;
        return out;
    }
    function disclosure(profile,catalog,options = {}) {
        const included = Object.keys(serialize(profile,catalog,{...options,mode:"ordinary-profile"})).length;
        return included ? "Actual experience included (" + included + " topics)" : "No actual experience included";
    }
    function importLayer(payload, catalog, options = {}) {
        if (!record(payload) || payload.blind || payload.pairKind || payload.archetype ||
            payload.sampleKind === "archetype" || options.mergeIntoGroup) return {};
        return normalizeMap(payload.actualRatings,catalog);
    }
    // Caller must supply only authorized actual and desired values. A
    // numeric gap requires separately validated shared coordinate meaning.
    function compare(actual, desired, spec, authorized = false) {
        if (authorized !== true || !spec || spec.comparable !== true ||
            !spec.actualEnabled || !record(desired) || desired.anchorVersion !== spec.anchorVersion) return null;
        const a = normalizePlacement(actual,spec), d = desired.position;
        if (!a || !record(d) || spec.axes.some(k => !own(a.position,k) || !own(d,k) || !valid(d[k])) ||
            Object.keys(d).some(k => !spec.axes.includes(k))) return null;
        const gaps = Object.fromEntries(spec.axes.map(k => [k,d[k]-a.position[k]]));
        return { distance:Object.values(gaps).reduce((s,v)=>s+Math.abs(v),0)/(200*spec.axes.length), gaps };
    }
    return Object.freeze({eligible,normalizePlacement,normalizeMap,edit,serialize,profilePayload,disclosure,importLayer,compare});
});
