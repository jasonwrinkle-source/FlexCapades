/* ================================================================
   10h25-sentinel-pulse-render.js — Session room, Phase 3 UI
   render seam (Pulse panel, 2026-12-22): profile heat, pulse sliders
   and depth control render
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var ownProfileHeat = deps.ownProfileHeat;
        var depthValue = deps.depthValue;

    function profileHeatHtml(s) {
        var heat = ownProfileHeat(s);
        if (!heat) return "";
        var noun = esc(String(heat.noun || "Heat"));
        var share = s.veil
            ? '<p class="safety-hint">Veil is on: your ' + noun +
              ' never leaves this device.</p>'
            : '<p class="safety-hint">Rides the anonymous aggregate only — bands, nobody named, nothing stored.</p>';
        return '<p class="safety-hint" data-room-profile-heat ' +
            'data-ui-tooltip="Your profile\u2019s current ' + noun +
            ' level, set on your profile tab' +
            (heat.isGroup ? "; group level, lower of members" : "") +
            '. Shown here for context — it is not a discussion slider and not a summary of the sliders above.">' +
            "<strong>" + noun + "</strong> " +
            esc(String(heat.zone)) + "</p>" + share;
    }
    function pulseEnduranceNoun() {
        var T = (typeof window !== "undefined" &&
            window.__SX_TERMS) || null;
        return T && typeof T.enduranceNoun === "string" &&
            T.enduranceNoun ? T.enduranceNoun : "Capacity";
    }
    function pulseThumbColor(v) {
        return v == null ? "var(--line-strong)"
            : v < -33 ? "var(--red-deep)"
            : v > 33 ? "var(--green-deep)" : "var(--curious)";
    }
    function pulseSliderHtml(s, key, label, lowLabel, highLabel) {
        var v = s.myPulse ? s.myPulse[key] : null;
        var unset = v === null || v === undefined;
        return '<div class="safety-hint sx-pulse-row" data-room-pulse-item="' + key + '">' +
            "<div><strong>" + esc(label) + "</strong> " +
            (unset ? "<em>not set</em>" : esc(String(v))) + "</div>" +
            '<span class="sx-pulse-track outline-trilinear-slider-row">' +
            "<span>" + lowLabel + "</span>" +
            '<input type="range" min="-100" max="100" step="5" ' +
            (unset ? 'class="is-unrated" ' : "") +
            'style="--outline-thumb:' + pulseThumbColor(unset ? null : v) + '" ' +
            'data-room-pulse="' + key + '" value="' +
            (unset ? 0 : v) + '" aria-label="' + esc(label) +
            ' pulse slider">' +
            "<span>" + highLabel + "</span></span></div>";
    }
    function depthControlHtml(s) {
        var ex = (typeof window !== "undefined" &&
            window.__SX_SCRIBE && window.__SX_SCRIBE.explicitness) ||
            null;
        var label = ex && ex.label ? String(ex.label) : "Depth";
        var levels = ex && Array.isArray(ex.levels) &&
            ex.levels.length === 5 ? ex.levels
            : ["Overview", "Engaged", "Thorough", "Rigorous",
               "Dissertation defense"];
        var v = s.myPulse ? depthValue(s.myPulse.depth) : null;
        var unset = v === null;
        return '<div class="safety-hint sx-pulse-row" data-room-pulse-item="depth" ' +
            'data-ui-tooltip="The level you want: lower if it is going over your head, higher if it feels too shallow. Aggregate only; nobody is named.">' +
            "<div><strong>" + esc(label) + "</strong> " +
            (unset ? "<em>not set</em>"
                : esc(v + " \u00b7 " + String(levels[v - 1]))) + "</div>" +
            '<span class="sx-pulse-track outline-trilinear-slider-row">' +
            "<span>" + esc(String(levels[0])) + "</span>" +
            '<input type="range" min="1" max="5" step="1" ' +
            (unset ? 'class="is-unrated" ' : "") +
            'style="--outline-thumb:' + pulseThumbColor(unset ? null : (v - 3) * 50) + '" ' +
            'data-room-depth value="' + (unset ? 3 : v) +
            '" aria-label="Desired ' + esc(label) + ' level">' +
            "<span>" + esc(String(levels[4])) + "</span></span>" +
            "</div>";
    }
        return {
            profileHeatHtml: profileHeatHtml,
            pulseEnduranceNoun: pulseEnduranceNoun,
            pulseThumbColor: pulseThumbColor,
            pulseSliderHtml: pulseSliderHtml,
            depthControlHtml: depthControlHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_PULSE_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_PULSE_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
