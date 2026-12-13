/* Capades widget pack — host adapter.
 *
 * This file is the seam between the app's widget code and any host page.
 * It is bundled FIRST inside the pack's IIFE, ahead of the verbatim app
 * modules, and provides the ambient services those modules expect:
 *
 *   - the storage seam (decode / persist / clear) bound to the mounted
 *     topic's raw stance, which the HOST owns;
 *   - the small shared helpers the widget code checks for
 *     (sxInterestColor, sxSignedIntensity, __sxErrLog);
 *   - the topic -> widget-shape conversion the app's skin loader runs
 *     (widgetConfigFor, adapted from skin-loader/03-taxonomy-loader-layout.js);
 *   - the public API: window.CapadesWidgets.mountPair(el, opts) and
 *     window.CapadesWidgets.mountPoleSpace(el, opts).
 *
 * Storage model (mirrors app/js/modules/03f1-placement-write.js for
 * stance skins): a pair topic's raw stance is
 *   { advocacy: {poleA, poleB, intensity}, receptivity: {poleA, poleB, intensity},
 *     poleA, poleB, intensity }   // advocacy mirrored flat
 * The host keeps this object; the pack reads it through the decode seam
 * and writes it through the persist seam, calling opts.onChange with a
 * deep copy after every write (null when the stance is fully cleared).
 *
 * Limits of this slice: one mounted pair widget per page (the adapter
 * holds a single active mount), stance skins only (dual placements),
 * pair topics (xy-switchbox) only. mountPoleSpace serves only the
 * gated pole-space topics (03f4's sxIsPoleSpaceTopic) and refuses the
 * rest — non-gated pair topics keep mountPair. Pole hovertips
 * (sxSetPoleTip) are an app tooltip system and are not provided;
 * scale labels render as text.
 */

var WP = {
    skinId: null,
    topicId: null,
    shape: null,
    raw: null,
    onChange: null,
    sliders: [],
    poleSpace: null,
    clearBtn: null
};

function __sxErrLog(where, err) {
    if (typeof console !== "undefined" && console.warn) console.warn("[widget-pack] " + where, err);
}

/* Copied from app/js/modules/02o2-stance-scales.js (the app's own
 * implementation): single lerp from the curious stop toward the
 * positive/negative stop; at 0 the theme's --curious value wins when
 * the host page defines one. */
var WP_INTEREST_STOPS = {
    curious: [215, 189, 85],
    positive: [61, 168, 116],
    negative: [189, 79, 81]
};
function sxInterestColor(e) {
    e = Number(e) || 0;
    if (0 === e) {
        try {
            var cv = getComputedStyle(document.documentElement).getPropertyValue("--curious").trim();
            if (cv) return cv;
        } catch (err) { /* fall through to the stop */ }
        return "rgb(215,189,85)";
    }
    var n = Math.min(1, Math.abs(e) / 100), i = WP_INTEREST_STOPS.curious, a = e > 0 ? WP_INTEREST_STOPS.positive : WP_INTEREST_STOPS.negative;
    return "rgb(" + Math.round(i[0] + (a[0] - i[0]) * n) + "," + Math.round(i[1] + (a[1] - i[1]) * n) + "," + Math.round(i[2] + (a[2] - i[2]) * n) + ")";
}

/* Copied from app/js/modules/03f1-polygon-math.js: the signed
 * largest-|value| entry. */
function sxSignedIntensity(vals) {
    var best = 0;
    for (var i = 0; i < vals.length; i++) {
        var v = Number(vals[i]) || 0;
        if (Math.abs(v) > Math.abs(best)) best = v;
    }
    return best;
}

/* Copied from app/js/modules/03f1-polygon-math.js: the axis label
 * up to any parenthetical ("X-Axis (Give / ...)" -> "X-Axis"). 03f4's
 * corner and axis labels shorten through it when present. */
function sxShortAxisWord(label) {
    const s = String(label || "");
    if (!s) return "";
    const cut = s.indexOf(" (");
    return (cut >= 0 ? s.slice(0, cut) : s).trim();
}

function wpClamp100(v) { return Math.max(-100, Math.min(100, Math.round(Number(v) || 0))); }
function wpDeepCopy(o) { return o == null ? null : JSON.parse(JSON.stringify(o)); }
function wpNotify() { if (typeof WP.onChange === "function") WP.onChange(wpDeepCopy(WP.raw)); }

/* --- The storage seam -------------------------------------------------
 * These four functions are the surface 03f3-cross-slider.js writes and
 * reads through. Their semantics follow 03f1-placement-write.js and
 * the placement branch of 02o2-stance-scales.js (sxPlacementIntensity /
 * sxPlacementMirrors), specialised to the mounted pair topic. */

function sxDualPlacements(topicId) {
    /* App rule (03f1-placement-write.js): dual placements apply on
     * every stance skin. The pack's slice covers stance skins. */
    return true;
}

function wpPlacementFromFlat(raw, keys) {
    /* sxWritePlacement rebuilds a missing side object from the flat
     * mirrored keys; decode does the same here for advocacy. */
    if (!raw || !keys) return null;
    var has = keys.some(function (k) { return Number.isFinite(Number(raw[k])); });
    if (!has) return null;
    var p = {};
    keys.forEach(function (k) { if (Number.isFinite(Number(raw[k]))) p[k] = Number(raw[k]); });
    if (Number.isFinite(Number(raw.intensity))) p.intensity = Number(raw.intensity);
    return p;
}

function sxDecodeTopicStance(topicId) {
    var raw = (topicId === WP.topicId) ? WP.raw : null;
    var keys = WP.shape && WP.shape.keys ? WP.shape.keys : [];
    var res = {};
    ["advocacy", "receptivity"].forEach(function (dir) {
        var p = raw && raw[dir] && typeof raw[dir] === "object" ? raw[dir] : null;
        if (!p && dir === "advocacy") p = wpPlacementFromFlat(raw, keys);
        res[dir] = p;
        var known = !!(p && keys.some(function (k) { return Number.isFinite(Number(p[k])); }));
        res[dir + "Known"] = known;
        if (p && Number.isFinite(Number(p.intensity))) {
            res[dir + "Intensity"] = wpClamp100(p.intensity);
            res[dir + "IntensityKnown"] = true;
        } else if (known) {
            var vals = keys.map(function (k) { return Number(p[k]) || 0; });
            res[dir + "Intensity"] = wpClamp100(sxSignedIntensity(vals));
            res[dir + "IntensityKnown"] = true;
        } else {
            res[dir + "IntensityKnown"] = false;
        }
    });
    return res;
}

function sxPersistAdvocacyReceptivity(topicId, mode, values, intensity) {
    if (topicId !== WP.topicId) return;
    var raw = WP.raw && typeof WP.raw === "object" ? WP.raw : (WP.raw = {});
    var placement = {};
    Object.keys(values || {}).forEach(function (k) { placement[k] = values[k]; });
    if (null != intensity) placement.intensity = wpClamp100(intensity);
    if (mode === "receptivity") {
        raw.receptivity = placement;
        if (!raw.advocacy) {
            var adv = wpPlacementFromFlat(raw, WP.shape ? WP.shape.keys : []);
            if (adv) raw.advocacy = adv;
        }
    } else {
        raw.advocacy = placement;
        Object.keys(placement).forEach(function (k) { raw[k] = placement[k]; });
    }
    wpNotify();
    return raw;
}

function sxClearAdvocacyReceptivity(topicId, mode) {
    if (topicId !== WP.topicId || !WP.raw) return;
    var raw = WP.raw;
    if (mode === "receptivity") {
        delete raw.receptivity;
    } else {
        delete raw.advocacy;
        if (WP.shape && WP.shape.keys) WP.shape.keys.forEach(function (k) { delete raw[k]; });
        delete raw.intensity;
    }
    if (!raw.advocacy && !raw.receptivity) WP.raw = null;
    wpNotify();
}

/* Flat setters: the non-placement path of sxCrossWriteFlank. The pair
 * mount always takes the placement path (sxDualPlacements is true), so
 * these exist for completeness and mirror the app's flat record. */
function sxStoreFlankRating(topicId, dir, value) {
    if (topicId !== WP.topicId) return;
    var raw = WP.raw && typeof WP.raw === "object" ? WP.raw : (WP.raw = {});
    raw[dir] = wpClamp100(value);
    wpNotify();
}
function sxClearTopicRating(topicId, dir) {
    if (topicId !== WP.topicId || !WP.raw) return;
    delete WP.raw[dir];
    wpNotify();
}

/* --- Topic -> widget shape -------------------------------------------
 * Adapted verbatim from the app skin loader's widgetConfig()
 * (app/js/skin-loader/03-taxonomy-loader-layout.js): the same mapping
 * the app applies to every skin topic at load. */
function wpWidgetConfigFor(topic) {
    if (!topic || (!topic.widget && (!topic.poles || !topic.poles.length))) {
        return null;
    }
    var poles = topic.poles || [];
    var keys = poles.map(function (p) { return p.key; });
    var labels = poles.map(function (p) { return p.label; });
    var cfg = {
        single: topic.widget === "monopole-slider",
        widget: topic.widget || (poles.length === 1 ? "monopole-slider" : "xy-switchbox"),
        keys: keys.length ? keys : ["give", "receive"],
        labels: labels.length ? labels : ["give", "receive"]
    };
    if (topic.widget === "monopole-slider") {
        cfg.poleKeys = keys;
        cfg.keys = ["give"];
        cfg.labels = labels.length ? labels : ["everything"];
    }
    if (topic.widget === "xy-switchbox") {
        if (!cfg.keys || !cfg.keys.length) cfg.keys = ["give", "receive"];
        if (!cfg.labels || !cfg.labels.length) cfg.labels = ["give", "receive"];
    }
    if (topic.widget === "trilinear-line") cfg.keys = ["line"];
    if (topic.axes) cfg.axes = topic.axes.slice();
    if (topic.widget === "trilinear-line") cfg.poleKeys = keys;
    if (topic.archetype) cfg.archetype = topic.archetype;
    if (topic.widget !== "trilinear-line") {
        if (poles.length === 3) cfg.triangle = true;
        if (poles.length === 4) cfg.tetrad = true;
        if (poles.length === 5) cfg.pentad = true;
        if (poles.length === 6) cfg.hexad = true;
        if (poles.length === 7) cfg.heptad = true;
        if (poles.length === 8) cfg.octad = true;
    }
    return cfg;
}

/* --- Public API --------------------------------------------------------
 * CapadesWidgets.mountPair(el, {
 *   skinId:  "metaindabacapades",
 *   topic:   the topic object from the skin JSON,
 *   value:   raw stance object (house shape) or null,
 *   onChange: function (rawOrNull) {},
 *   compact: false
 * }) -> { getValue(), setValue(raw), destroy() }                        */
function wpMountPair(el, opts) {
    opts = opts || {};
    var topic = opts.topic;
    if (!el || !topic || !topic.id) throw new Error("CapadesWidgets.mountPair: an element and a topic object are required");
    var shape = wpWidgetConfigFor(topic);
    if (!shape || shape.widget !== "xy-switchbox") throw new Error("CapadesWidgets.mountPair: topic " + topic.id + " is not a pair (xy-switchbox) topic");
    WP.skinId = opts.skinId || null;
    window.__SX_ACTIVE_SKIN = WP.skinId;
    WP.topicId = topic.id;
    WP.shape = shape;
    WP.raw = wpDeepCopy(opts.value || null);
    WP.onChange = typeof opts.onChange === "function" ? opts.onChange : null;
    WP.sliders = [];
    WP.poleSpace = null;
    el.innerHTML = "";
    var cfg = sxCrossSliderConfigFor(topic.id, shape);
    var clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "wp-clear";
    clearBtn.textContent = "Clear";
    clearBtn.addEventListener("click", function () {
        sxClearAdvocacyReceptivity(topic.id, "advocacy");
        sxClearAdvocacyReceptivity(topic.id, "receptivity");
        WP.sliders.forEach(function (s) { s.render(); });
    });
    el.appendChild(clearBtn);
    WP.clearBtn = clearBtn;
    cfg.flanks.forEach(function (dir, idx) {
        var slider = sxCreateCrossSlider({
            dir: dir,
            compact: !!opts.compact,
            label: idx === 0 ? cfg.firstLabel : cfg.secondLabel,
            leftLabel: cfg.leftLabel,
            rightLabel: cfg.rightLabel,
            isPoles: cfg.isPoles,
            topicId: topic.id,
            poleKeys: cfg.keys,
            get: function () {
                return sxCrossFlankState(sxDecodeTopicStance(topic.id), dir, cfg.keys);
            },
            onChange: function (v) {
                sxCrossWriteFlank(topic.id, dir, v, null, cfg.keys);
            },
            onRelease: function () {}
        });
        WP.sliders.push(slider);
    });
    sxMountCrossPair(el, WP.sliders[0], WP.sliders[1]);
    return {
        getValue: function () { return wpDeepCopy(WP.raw); },
        setValue: function (raw) {
            WP.raw = wpDeepCopy(raw || null);
            WP.sliders.forEach(function (s) { s.render(); });
        },
        destroy: function () {
            el.innerHTML = "";
            WP.sliders = [];
            WP.clearBtn = null;
            WP.topicId = null;
            WP.raw = null;
            WP.onChange = null;
        }
    };
}

/* --- Pole-space mount --------------------------------------------------
 * CapadesWidgets.mountPoleSpace(el, {
 *   skinId:  "metaindabacapades",
 *   topic:   the topic object from the skin JSON,
 *   value:   raw stance object (house shape) or null,
 *   onChange: function (rawOrNull) {},
 *   compact: false
 * }) -> { getValue(), setValue(raw), destroy() }
 *
 * The two-puck pole-space switchbox (03f4), the same control the
 * app's placard, Hot List popup and rows mount for the gated topics.
 * The glue mirrors the placard's (03e1-mark-dialog.js): a flank's
 * state reads through the decode seam with sxCrossFlankState
 * carrying the intensity; a write persists the flank's two pole
 * values and its intensity through the placement seam above; a null
 * write clears the flank. The gate is 03f4's own sxIsPoleSpaceTopic
 * over the skin id the host passes — a topic outside the gate is
 * refused here, and its host keeps mountPair. The canvas is the
 * placard's own 288 square with its tabindex (compact mounts draw
 * at 240), and the readout block mirrors the placard's readout
 * elements (flank names, per-flank values, the zone caption). */
function wpPoleSpaceState(dir, keys) {
    var rec = sxDecodeTopicStance(WP.topicId);
    if (!rec || !rec[dir + "Known"] || !rec[dir] || typeof rec[dir] !== "object") return null;
    var fs = sxCrossFlankState(rec, dir, keys);
    if (!fs) return null;
    return {
        v0: sxPoleSpaceClamp(rec[dir][keys[0]]),
        v1: sxPoleSpaceClamp(rec[dir][keys[1]]),
        intensity: fs.app
    };
}

function wpPoleSpaceWrite(dir, value, keys) {
    if (null === value || undefined === value) {
        sxClearAdvocacyReceptivity(WP.topicId, dir);
        return;
    }
    var vals = {};
    vals[keys[0]] = sxPoleSpaceClamp(value.v0);
    vals[keys[1]] = sxPoleSpaceClamp(value.v1);
    sxPersistAdvocacyReceptivity(WP.topicId, dir, vals, sxPoleSpaceClamp(value.intensity));
}

function wpMountPoleSpace(el, opts) {
    opts = opts || {};
    var topic = opts.topic;
    if (!el || !topic || !topic.id) throw new Error("CapadesWidgets.mountPoleSpace: an element and a topic object are required");
    var shape = wpWidgetConfigFor(topic);
    if (!shape || shape.widget !== "xy-switchbox") throw new Error("CapadesWidgets.mountPoleSpace: topic " + topic.id + " is not a pair (xy-switchbox) topic");
    WP.skinId = opts.skinId || null;
    window.__SX_ACTIVE_SKIN = WP.skinId;
    if (typeof sxIsPoleSpaceTopic !== "function" || !sxIsPoleSpaceTopic(topic.id)) {
        throw new Error("CapadesWidgets.mountPoleSpace: topic " + topic.id + " is not a pole-space topic for skin " + (WP.skinId || "(none)") + " — use mountPair");
    }
    WP.topicId = topic.id;
    WP.shape = shape;
    WP.raw = wpDeepCopy(opts.value || null);
    WP.onChange = typeof opts.onChange === "function" ? opts.onChange : null;
    WP.sliders = [];
    WP.poleSpace = null;
    el.innerHTML = "";
    var cfg = sxCrossSliderConfigFor(topic.id, shape);
    var keys = cfg.keys;
    var clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "wp-clear";
    clearBtn.textContent = "Clear";
    clearBtn.addEventListener("click", function () {
        sxClearAdvocacyReceptivity(topic.id, "advocacy");
        sxClearAdvocacyReceptivity(topic.id, "receptivity");
        if (WP.poleSpace) WP.poleSpace.render();
    });
    el.appendChild(clearBtn);
    WP.clearBtn = clearBtn;
    var canvas = document.createElement("canvas");
    var size = opts.compact ? 240 : 288;
    canvas.width = size;
    canvas.height = size;
    canvas.className = "wp-ps-canvas";
    canvas.tabIndex = 0;
    el.appendChild(canvas);
    var readoutBox = document.createElement("div");
    readoutBox.className = "wp-ps-readout";
    function readoutLine() {
        var line = document.createElement("div");
        var name = document.createElement("span");
        name.className = "wp-ps-name";
        var val = document.createElement("span");
        line.appendChild(name);
        line.appendChild(document.createTextNode(" "));
        line.appendChild(val);
        readoutBox.appendChild(line);
        return { name: name, val: val };
    }
    var advLine = readoutLine();
    var recLine = readoutLine();
    var role = document.createElement("div");
    role.className = "wp-ps-role";
    readoutBox.appendChild(role);
    el.appendChild(readoutBox);
    var widget = sxCreatePoleSpaceSwitchbox(canvas, {
        get: function (dir) { return wpPoleSpaceState(dir, keys); },
        onChange: function (dir, v) { wpPoleSpaceWrite(dir, v, keys); },
        onRelease: function () {},
        readout: {
            advVal: advLine.val,
            recVal: recLine.val,
            role: role,
            advName: advLine.name,
            recName: recLine.name
        }
    });
    widget.setContext({
        labels: [cfg.leftLabel, cfg.rightLabel],
        flankNames: [cfg.firstLabel, cfg.secondLabel]
    });
    WP.poleSpace = widget;
    return {
        getValue: function () { return wpDeepCopy(WP.raw); },
        setValue: function (raw) {
            WP.raw = wpDeepCopy(raw || null);
            if (WP.poleSpace) WP.poleSpace.render();
        },
        destroy: function () {
            el.innerHTML = "";
            WP.poleSpace = null;
            WP.clearBtn = null;
            WP.topicId = null;
            WP.raw = null;
            WP.onChange = null;
        }
    };
}

window.CapadesWidgets = {
    mountPair: wpMountPair,
    mountPoleSpace: wpMountPoleSpace,
    widgetConfigFor: wpWidgetConfigFor,
    version: "0.2.0"
};
