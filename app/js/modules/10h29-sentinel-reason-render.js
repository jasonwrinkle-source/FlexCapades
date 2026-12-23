/* ================================================================
   10h29-sentinel-reason-render.js — Session room, Phase 3 UI
   render seam (Reason/sources panel, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var fillDiscussedSources = deps.fillDiscussedSources;
        var isConsoleOnly = deps.isConsoleOnly;
        var undiscussedReasonPicks = deps.undiscussedReasonPicks;

    function sourcesDisclosureHtml(s, topicId, skin) {
        var hl = s && s.reasonHighlights && s.reasonHighlights[topicId];
        var discussed = ((hl && (hl.currentReasons && hl.currentReasons.length
            ? hl.currentReasons : hl.reasons)) || [])
            .filter(function (r) { return r && r.reasonId; });
        var body;
        if (!discussed.length) {
            body = '<p class="safety-hint">No reasons are being discussed yet — sources for discussed reasons appear here as the facilitator takes them up.</p>';
        } else {
            body = '<ul class="gw-link-log">' + discussed.map(function (r) {
                return '<li><strong>' + esc(r.reasonId) + '</strong> (' +
                    esc(r.flank || "") + (r.state ? " · " + esc(r.state) : "") +
                    ')<br><span data-source-for="' + esc(r.reasonId) +
                    '">Loading source\u2026</span></li>';
            }).join("") + "</ul>";
            /* raw timer: next-tick defer so render completes first */ setTimeout(function () { fillDiscussedSources(skin); }, 0);
        }
        return '<section data-room-sources-panel hidden style="grid-column:1/-1;width:100%" aria-label="Sources for this topic">' +
            '<p class="safety-hint"><strong>Sources for this topic</strong> — reasons actively being discussed.</p>' +
            body +
            '</section>';
    }
    function reasonPanelHtml(s, topicId) {
        /* Reasons live ONLY in the pole tap overlay (Jason
           2026-12-19, triple-duplication cut): no All Reasons
           list, no per-pole lists under the widget. This panel
           now carries only the Signal Steward consent button for
           undiscussed influential picks, when any exist. */
        if (!s || !topicId || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var unsignaled = undiscussedReasonPicks(s, topicId)
            .filter(function (pick) { return !pick.signaled; });
        if (!unsignaled.length) return "";
        return '<section data-room-reasons aria-label="Signal Steward about undiscussed picks">' +
            '<div class="safety-row"><button type="button" class="action-btn" data-room-signal-reasons title="Optional: sends only those reason texts and your username (anonymous if Veiled) so the Steward discusses them — even if everyone assents, since the same rating may rest on different reasons. Without this, your tags stay private.">' +
            'Signal Steward about ' + unsignaled.length + ' undiscussed pick' +
            (unsignaled.length === 1 ? '' : 's') + '</button></div></section>';
    }
        return {
            sourcesDisclosureHtml: sourcesDisclosureHtml,
            reasonPanelHtml: reasonPanelHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_REASON_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_REASON_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
