/* ================================================================
   10h28-sentinel-identity-render.js — Session room, Phase 3 UI
   render seam (Identity/seat-profile panel, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var canControlRoom = deps.canControlRoom;
        var joinProfileOptions = deps.joinProfileOptions;
        var isConsoleOnly = deps.isConsoleOnly;
        var profileUuidFor = deps.profileUuidFor;
        var isCohost = deps.isCohost;

    function ratingParticipationHtml(identity, s) {
        if (!canControlRoom(s)) return "";
        var options = [];
        try { options = joinProfileOptions(); } catch (e) { options = []; }
        var roomUuids = {};
        Object.keys((s && s.members) || {}).forEach(function (id) {
            var m = s.members[id];
            if (m && m.admitted && !m.consoleOnly && m.profileUuid)
                roomUuids[String(m.profileUuid).toLowerCase()] = true;
        });
        var current = isConsoleOnly(s) ? "__console__"
            : (identity && identity.pid) || "__console__";
        var seat = s && s.role === "host" ? "Host seat profile"
            : "Co-host seat profile";
        return '<div class="safety-row" data-room-rating-participation>' +
            '<label>' + seat + ' — recording as ' +
            '<select data-room-rate-profile ' +
            ' ' +
            'data-ui-tooltip="Seat profile = recording profile. Console only runs the room without rating.">' +
            '<option value="__console__"' +
            (current === "__console__" ? " selected" : "") +
            '>Console only — do not rate here</option>' +
            options.map(function (o) {
                var u = null;
                try { u = profileUuidFor(o.pid); } catch (e) { u = null; }
                var inRoom = u && roomUuids[String(u).toLowerCase()];
                return '<option value="' + esc(o.pid) + '"' +
                    (o.pid === current ? " selected" : "") + '>' +
                    esc(o.name) +
                    (inRoom ? " (in room)" :
                     o.saved ? " (saved on this device)" : "") +
                    (o.sampleFlagged ? " (sample-flagged)" : "") +
                    "</option>";
            }).join("") +
            "</select></label>" +
            (options.length ? "" :
             '<span class="safety-hint"> No profile loaded on this device yet — load one, or rate from your phone.</span>') +
            "</div>";
    }
    function identityLineHtml(identity, s) {
        var role = s && s.role === "host" ? "Host"
            : (s && isCohost(s) ? "Co-host" : "");
        if (isConsoleOnly(s)) {
            return '<p class="safety-hint" data-room-identity data-console-only>' +
                (role ? "<strong>" + role + "</strong> · " : "") +
                '<strong>Console only</strong> — not rating here.</p>' +
                ratingParticipationHtml(identity, s);
        }
        if (identity.recording) {
            return '<p class="safety-hint" data-room-identity data-recording-as>' +
                (role ? "<strong>" + role + "</strong> · " : "") +
                'Rating as <strong>' +
                esc(identity.name || "your profile") + "</strong></p>" +
                ratingParticipationHtml(identity, s);
        }
        return '<p class="safety-hint" data-room-identity><strong>Not recording</strong> — ' +
            (identity.reason === "sample"
                ? "a sample/archetype profile is active, and samples never record. Load your own profile to rate."
                : "no active profile on this device. Load your own profile to rate.") + "</p>" +
            ratingParticipationHtml(identity, s);
    }

    function identityDetailsHtml(identity) {
        if (!identity.recording) return "";
        return '<p class="safety-hint">Profile ID <code>' +
            esc(identity.uuid || identity.pid) + "</code></p>";
    }
        return {
            ratingParticipationHtml: ratingParticipationHtml,
            identityLineHtml: identityLineHtml,
            identityDetailsHtml: identityDetailsHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_IDENTITY_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_IDENTITY_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
