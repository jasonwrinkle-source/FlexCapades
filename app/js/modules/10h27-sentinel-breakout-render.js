/* ================================================================
   10h27-sentinel-breakout-render.js — Session room, Phase 3 UI
   render seam (Breakout panel, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var splitSettings = deps.splitSettings;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var breakoutActive = deps.breakoutActive;
        var memberLabel = deps.memberLabel;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var roomShareCeiling = deps.roomShareCeiling;
        var canonicalFilterHtml = deps.canonicalFilterHtml;
        var isCohost = deps.isCohost;
        var breakoutSeatIds = deps.breakoutSeatIds;

    function splitControlsHtml(){var v=splitSettings();
        var opt=function(val,label,cur){return '<option value="'+val+'"'+(val===cur?" selected":"")+'>'+label+'</option>';};
        return ' <label title="Primary split axis. Age/cognitive groups similar ages together (from opted-in shared age only; unknown ages are never guessed). Viewpoint uses group-shared ratings only."><span>Split by</span> <select data-room-split-primary>'+
            opt("viewpoint","Viewpoint mix",v.primary)+opt("age","Age / cognitive",v.primary)+'</select></label>'+
            (v.primary==="viewpoint"?' <label title="Complementary pairs opposite viewpoints, Same clusters similar viewpoints, Mixed spreads viewpoints evenly."><span>Mix</span> <select data-room-split-mix>'+
            opt("mixed","Mixed",v.mix)+opt("complementary","Complementary",v.mix)+opt("same","Same viewpoint",v.mix)+'</select></label>':"")+
            ' <label title="Target subgroup size, 3-20. Five to ten suits voice subgroups; larger rosters come from the paid large-roster window."><span>Size</span> <input type="number" min="3" max="20" step="1" value="'+v.size+'" data-room-split-size style="width:4em"></label>';}
    function ownBreakoutGroupFor(s, id) {
        return (s.breakout.groups || []).filter(function (g) {
            return g.memberIds.indexOf(id) >= 0;
        })[0] || null;
    }
    function breakoutHtml(s, surface) {
        if (!s || (s.role !== "host" && !s.admitted)) return "";
        var controls = surface === "controls";
        var tip = "Subgroups of about ten, each with its own facilitator chat AI. Ratings pool only from group-shared opt-ins; private, host-only and Veiled ratings never enter a subgroup prompt or the pooled overlay.";
        if (!s.breakout) {
            if (!controls) return ""; /* join voice lives by Hold to talk */
            if (s.role !== "host") {
                return '<p class="safety-hint" data-room-breakout-controls>Subgroups and voice setup are host controls. Join voice from the main room surface when the host enables it.</p>';
            }
            return '<p class="safety-hint" data-room-breakout-controls>' +
                '<button type="button" class="action-btn" data-room-breakout-start data-ui-tooltip="' + tip + '">Split into breakout groups (5-10)</button>' +
                '</p>';
        }
        var own = ownBreakoutGroup(s);
        var html = '<p class="safety-hint" data-room-breakout><strong data-ui-tooltip="' + tip + '">' +
            (breakoutActive(s) ? "Breakout groups" : "Reconvened") + "</strong>";
        if (own) {
            var names = own.memberIds.map(function (id) {
                var m = s.members[id];
                return esc(m ? memberLabel(s, m) : "a participant") +
                    (id === own.facilitatorId ? " (facilitator)" : "") +
                    (id === s.me ? " (you)" : "");
            }).join(", ");
            html += " · " + esc(own.label) + ": " + names;
        } else if (s.role === "host") {
            html += " · " + s.breakout.groups.length + " breakout groups";
        }
        if (breakoutActive(s) && isBreakoutFacilitator(s) && s.role !== "host") {
            /* Subgroup copy is that facilitator's main button:
               main surface, full-width. Audience presentation
               lives in Scribe only (Jason, 2026-12-21). */
            if (!controls) html += ' <button type="button" class="action-btn primary" data-room-breakout-copy style="margin-top:8px" data-ui-tooltip="Your subgroup prompt; moves only your subgroup.">Copy subgroup prompt for AI</button>' +
                '<textarea data-room-breakout-fallback hidden readonly rows="6" style="width:100%" aria-label="Subgroup chat AI prompt for manual copy"></textarea>';
        }
        if (controls && s.role === "host" && breakoutActive(s)) {
            html += ' <button type="button" class="action-btn primary" data-room-breakout-reconvene data-ui-tooltip="Whole room together; pooled shape in the overlay.">Reconvene whole room</button>';
        }
        if (controls && breakoutActive(s) &&
                (s.role === "host" || isCohost(s))) {
            /* Manual assignment for every live seat (Jason,
               2026-12-22): presence is enough — unshared,
               partial-scope and Veiled seats move the same way.
               Labels only; no profile data in the control. */
            html += '<span data-room-breakout-move-list> Move: ' +
                breakoutSeatIds(s).map(function (id) {
                    var m = s.members[id] || {};
                    var cur = ownBreakoutGroupFor(s, id);
                    return '<label>' + esc(memberLabel(s, m)) +
                        ' <select data-room-breakout-move="' + esc(id) +
                        '" aria-label="Breakout group for ' +
                        esc(memberLabel(s, m)) + '">' +
                        s.breakout.groups.map(function (g) {
                            return '<option value="' + esc(g.id) + '"' +
                                (cur && cur.id === g.id ? " selected" : "") +
                                '>' + esc(g.label) + '</option>';
                        }).join("") +
                        '<option value="new">New group</option>' +
                        '</select></label>';
                }).join(" ") + '</span>';
        }
        if (!controls && breakoutActive(s) && s.role !== "host" && !s.veil) {
            var bConsent = normalizeShareConsent(s.share, s.info);
            html += '<span data-room-breakout-sharing> Profile sharing' +
                (bConsent.lifegroupShare
                    ? " (life group: shared with co-host + subgroup by default; Private opts out)" : "") + ': ' +
                '<button type="button" class="action-btn" data-room-share-choice="host" data-ui-tooltip="Default: shared with the host for full use. Opt out with Private.">Host' +
                (bConsent.audience === "host" && !bConsent.cohostOptIn ? " \u2713" : "") + '</button>' +
                '<button type="button" class="action-btn" data-room-share-choice="cohost" data-ui-tooltip="Opt in: also share with co-hosts. They never receive it by default.">+ Co-hosts' +
                (bConsent.cohostOptIn ? " \u2713" : "") + '</button>' +
                (roomShareCeiling(s.info) === "group"
                    ? '<button type="button" class="action-btn" data-room-share-choice="group" data-ui-tooltip="Opt in: share with the whole group.">Whole group' +
                      (bConsent.audience === "group" ? " \u2713" : "") + '</button>' : "") +
                '<button type="button" class="action-btn" data-room-share-choice="private" data-ui-tooltip="Opt out: share nothing; revokes the shared copy.">Private' +
                (bConsent.audience === "private" ? " \u2713" : "") + '</button></span>';
        }
        return html + "</p>" + (controls ? canonicalFilterHtml(s) : "");
    }
        return {
            splitControlsHtml: splitControlsHtml,
            breakoutHtml: breakoutHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_BREAKOUT_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_BREAKOUT_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
