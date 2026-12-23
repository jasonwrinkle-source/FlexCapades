/* ================================================================
   10h30-sentinel-consent-render.js — Session room, Phase 3 UI
   render seam (Consent charter popup, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;

    /* Consent charter popup (Jason, 2026-12-21): audience
       confirms on joining, before the room — not a disclosure
       buried in Audience room controls (removed there), and
       no "room" wording: this is consent, not room rules.
       Grey charter text; the Confirm button carries the
       whole charter as its hover. What the original button
       did: set charterConfirmed on this device and posted a
       [CHARTER] comment to host + facilitator — kept. */
    function consentCharterPopupHtml(s) {
        if (!s || (s.role !== "host" && !s.admitted)) return "";
        var conv = typeof window !== "undefined" && window.SX &&
            window.SX.sxConvergence;
        if (!conv || !conv.loadState) return "";
        if (conv.loadState(s).charterConfirmed) return "";
        if (conv.consentRemembered && conv.consentRemembered())
            return "";
        var tip = conv.charterTipText ? conv.charterTipText() : "";
        return '<div class="sx-consent-popup" data-room-consent-popup ' +
            'role="dialog" aria-modal="true" ' +
            'aria-label="Consent charter">' +
            '<div class="sx-consent-card">' +
            '<h3>Consent charter</h3>' +
            '<p class="safety-hint">Consent, not rules. ' +
            'Recording off, quoting none, contact only as ' +
            'agreed, carry-out agreed summary only — most ' +
            'restrictive until everyone confirms a change.</p>' +
            '<p class="safety-hint">Anyone may tighten a ' +
            'boundary, pause, or stop at any time, no reason ' +
            'owed. Loosening takes effect only when everyone ' +
            'confirms that exact version. Veiled material is ' +
            'never recorded, quoted, or carried out.</p>' +
            '<p class="safety-hint">Group voice is heard live ' +
            'by the facilitator so it does not talk over ' +
            'anyone — hearing, not recording. Veiled seats ' +
            'are heard anonymously.</p>' +
            '<label class="safety-pre-item" data-ui-tooltip="Skip this charter in future rooms on this device. Clear it anytime in Settings (gear in About)."><input type="checkbox" data-conv-charter-remember> <span>Remember on this device</span></label>' +
            '<div class="safety-row"><button type="button" ' +
            'class="action-btn primary" data-conv-charter-confirm ' +
            'data-ui-tooltip="' + esc(tip) + '">Confirm</button>' +
            '</div></div></div>';
    }
        return {
            consentCharterPopupHtml: consentCharterPopupHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_CONSENT_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_CONSENT_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
