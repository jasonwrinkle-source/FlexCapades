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
        var topicReasonGroups = deps.topicReasonGroups || function () { return []; };
        var ownReasonWeights = deps.ownReasonWeights || function () { return {}; };
        var reasonHighlightKey = deps.reasonHighlightKey ||
            function (r) { return (r.poleKey || "") + "|" + (r.flank || "") + "|" + r.reasonId; };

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
        /* Single running Reasons list (Jason m107, 2026-12-26,
           restoring the removed view): auto-reveals when reasons
           come up, discussion order across poles, stays tappable
           for the rest of the topic. Pole label in widget color,
           current highlighted briefly (flash keys, no pulsing
           panels), personal selections distinct (green + check).
           No scroll manipulation — the list never jumps. */
        if (!s || !topicId || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var hl = s.reasonHighlights && s.reasonHighlights[topicId];
        var history = ((hl && (hl.historyReasons && hl.historyReasons.length
            ? hl.historyReasons : hl.reasons)) || [])
            .filter(function (r) { return r && r.reasonId; })
            .slice()
            .sort(function (a, b) {
                return (a.addressedOrder || 0) - (b.addressedOrder || 0);
            });
        var unsignaled = undiscussedReasonPicks(s, topicId)
            .filter(function (pick) { return !pick.signaled; });
        if (!history.length && !unsignaled.length) return "";
        var lookup = {};
        topicReasonGroups(topicId).forEach(function (g) {
            (g.reasons || []).forEach(function (r) {
                lookup[r.reasonId] = { text: r.text, poleKey: g.poleKey,
                    poleLabel: g.poleLabel, poleColor: g.poleColor };
            });
        });
        var currentKeys = {};
        ((hl && hl.currentReasons) || []).forEach(function (r) {
            currentKeys[reasonHighlightKey(r)] = true;
        });
        var weights = ownReasonWeights(topicId) || {};
        var now = Date.now();
        var rows = history.map(function (r) {
            var info = lookup[r.reasonId] || {};
            var key = reasonHighlightKey(r);
            var mine = weights[r.reasonId];
            var selected = !!(mine && mine.source === "manual" &&
                Number(mine.weight) > 0 &&
                (!mine.flank || mine.flank === r.flank));
            var flash = s._flashReasonKeys &&
                s._flashReasonKeys[topicId + "|" + key] > now;
            var cls = "sx-room-reason is-discussed" +
                (currentKeys[key] ? " is-current" : " is-earlier") +
                (selected ? " is-influential" : "") +
                (flash ? " is-flash" : "");
            return '<button type="button" class="' + cls + '"' +
                ' data-room-reason data-reason-id="' + esc(r.reasonId) + '"' +
                ' data-pole-key="' + esc(r.poleKey || info.poleKey || "") + '"' +
                ' data-flank="' + esc(r.flank || "") + '"' +
                ' data-state="' + esc(r.state || "discussed") + '"' +
                ' aria-pressed="' + (selected ? "true" : "false") + '">' +
                '<span data-room-reason-mark>' + (selected ? "\u2713" : "") + '</span>' +
                '<span>' + esc(info.text || r.reasonId) + '</span>' +
                '<span></span><span data-room-reason-meta>' +
                '<span data-room-reason-pole-label style="color:' +
                esc(info.poleColor || "inherit") + '">' +
                esc(info.poleLabel || r.poleKey || "") + '</span>' +
                (r.flank ? ' \u00b7 ' + esc(r.flank) : "") +
                (selected ? ' \u00b7 your pick' : "") +
                '</span></button>';
        }).join("");
        var signal = unsignaled.length
            ? '<div class="safety-row"><button type="button" class="action-btn" data-room-signal-reasons title="Optional: sends only those reason texts and your username (anonymous if Veiled) so the Steward discusses them — even if everyone assents, since the same rating may rest on different reasons. Without this, your tags stay private.">' +
              'Signal Steward about ' + unsignaled.length + ' undiscussed pick' +
              (unsignaled.length === 1 ? '' : 's') + '</button></div>'
            : "";
        return '<section data-room-reasons aria-label="Reasons discussed on this topic">' +
            (rows ? '<p data-room-reason-pole>Reasons</p>' +
                '<div data-room-reason-list>' + rows + '</div>' : "") +
            signal + '</section>';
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
