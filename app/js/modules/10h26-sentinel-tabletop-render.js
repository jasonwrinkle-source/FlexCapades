/* ================================================================
   10h26-sentinel-tabletop-render.js — Session room, Phase 3 UI
   render seam (Tabletop panel, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;

    function tabletopHtml(s) {
        var items = (s.tabletop || []).slice(-5);
        if (!items.length) return "";
        return '<div data-room-tabletop>' + items.map(function(it){
            var head = it.audience === "seat" ? "Host-visible · for you (no secrecy promise)" : "For the party";
            var inner = "";
            if (it.kind === "panel") {
                inner = '<strong>' + esc(it.title) + '</strong><p>' + esc(it.body) + '</p>';
            } else if (it.kind === "choice") {
                inner = '<p><strong>' + esc(it.prompt) + '</strong></p>' +
                    (it.answered ? '<p class="safety-hint">Answered — the DM has it.</p>'
                    : it.options.map(function(o){
                        return '<button type="button" class="action-btn" data-room-tabletop-choice="' +
                            esc(it.clientId) + '" data-choice-id="' + esc(o.id) + '">' + esc(o.label) + '</button> ';
                      }).join("") +
                      (it.freeText ? '<div class="safety-row"><input data-room-tabletop-free="' + esc(it.clientId) +
                        '" maxlength="500" placeholder="Or do something else…" aria-label="Your own action">' +
                        '<button type="button" class="action-btn" data-room-tabletop-free-send="' + esc(it.clientId) + '">Send</button></div>' : ""));
            } else {
                var total = it.answered && it.answered.values
                    ? it.answered.values.reduce(function(a,b){return a+b;},0) + it.modifier : null;
                inner = '<p><strong>' + esc(it.label) + '</strong> — roll ' + esc(it.notation) +
                    (it.target != null ? ' (target ' + it.target + ')' : '') + '</p>' +
                    (it.answered ? '<p class="safety-hint">Rolled [' + it.answered.values.join(", ") +
                        '] total ' + total + ' (' + esc(it.answered.mode||"") + ') — the DM has it.</p>'
                    : (it.mode !== "physical" ? '<button type="button" class="action-btn primary" data-room-tabletop-roll="' +
                        esc(it.clientId) + '">Roll ' + esc(it.notation) + '</button> ' : "") +
                      (it.mode !== "digital" ? '<span class="safety-row"><input data-room-tabletop-physical="' + esc(it.clientId) +
                        '" placeholder="Physical dice, e.g. 14' + (it.count>1?', 3':'') + '" aria-label="Physical roll">' +
                        '<button type="button" class="action-btn" data-room-tabletop-physical-send="' + esc(it.clientId) + '">Send roll</button></span>' : ""));
            }
            return '<div style="border:1px solid #334155;border-radius:8px;padding:10px;margin:8px 0">' +
                '<p class="safety-hint" style="margin-top:0">' + head + '</p>' + inner + '</div>';
        }).join("") + '</div>';
    }
        return {
            tabletopHtml: tabletopHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_TABLETOP_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_TABLETOP_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
