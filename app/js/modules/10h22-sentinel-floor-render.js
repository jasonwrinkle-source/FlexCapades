/* ================================================================
   10h22-sentinel-floor-render.js — Session room, Phase 3 UI
   render seam (Floor panel, 2026-12-22): Hold-to-talk floor panel with join-voice and
   captions beside it
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var voiceChannelScope = deps.voiceChannelScope;
        var captionsOn = deps.captionsOn;
        var voiceHtml = deps.voiceHtml;

    function floorHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var f = s.floor || { holder: null, queue: [] };
        var holder = f.holder;
        var mine = !!(holder && holder.id === s.me);
        var holding = !!ui._talkHold;
        var line = holder
            ? (mine ? "You are identified as speaking." : esc(holder.name) + " is identified as speaking.")
            : "No speaker is identified right now.";
        var voiceOn = !!voiceChannelScope(s);
        var label = holding
            ? (ui._talkHold.joiningVoice ? "Joining voice\u2026 keep holding"
                : ui._talkHold.voiceLive ? "Speaking \u2014 release to mute"
                : ui._talkHold.dictating ? "Listening\u2026 release to send"
                : "Hold to talk")
            : "Hold to talk";
        var tip = "Press and hold to identify yourself as speaking" +
            (holder && !mine ? " (transfers from " + holder.name + ")" : "") +
            (voiceOn
                ? " and publish your microphone into the voice channel; " +
                  "release mutes and clears the identification. " +
                  "The facilitator hears group voice so it does not " +
                  "talk over you; Veiled seats are heard anonymously."
                : "; voice is not enabled in this room, so holding " +
                  "dictates a comment to the facilitator and release " +
                  "sends it and clears the identification.") +
            " Identification only, not a gag: anyone may speak or " +
            "comment at any time.";
        var btn = '<button type="button" class="action-btn primary" data-room-talk aria-pressed="' +
            (mine || holding ? "true" : "false") + '" aria-label="Hold to talk — ' + tip + '" data-ui-tooltip="' + tip + '" style="touch-action:none;user-select:none;-webkit-user-select:none">' +
            label + "</button>";
        /* Join voice beside Hold to talk (Jason, 2026-12-21: he
           could not find it — host main surface never rendered it,
           only the bridge in controls). Same button also lives in
           Room controls for every role. */
        /* Captions beside Join voice (Jason, 2026-12-21),
           visible regardless of voice join — not buried in
           audience controls. */
        var capBtn = '<button type="button" class="action-btn' +
            (captionsOn() ? " primary" : "") +
            '" data-conv-captions-toggle aria-pressed="' +
            (captionsOn() ? "true" : "false") +
            '" data-ui-tooltip="Captions: verbatim text with ' +
            'speaker label only; a Veiled speaker is a ' +
            'participant. Works without joining voice. ' +
            'Preference stays on this device.">' +
            (captionsOn() ? "Captions on" : "Captions") +
            "</button>";
        return '<div data-room-floor-panel style="margin:8px 0">' +
            '<div class="safety-row">' + btn + voiceHtml(s, "main") +
            capBtn + "</div></div>";
    }
        return {
            floorHtml: floorHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FLOOR_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FLOOR_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
