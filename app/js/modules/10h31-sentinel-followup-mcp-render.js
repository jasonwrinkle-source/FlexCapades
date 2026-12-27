/* ================================================================
   10h31-sentinel-followup-mcp-render.js — Session room, Phase 3 UI
   render seam (Follow-up + MCP panel, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var followupApi = deps.followupApi;
        var loadFollowups = deps.loadFollowups;
        var ui = deps.ui;
        var mcpStatusText = deps.mcpStatusText;
        var mcpStatusTip = deps.mcpStatusTip;

    function followupHtml(s) {
        if (!s || s.role !== "host") return "";
        var api = followupApi();
        var rows = loadFollowups();
        var due = api ? api.dueRecords(rows, Date.now()) : [];
        var html = '<div data-room-followup style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0">' +
            '<strong tabindex="0" data-ui-tooltip="' +
            "Counters only; restatement words are never " +
            'stored and nobody is scored." ' +
            'aria-label="Steelman and follow-up, host ' +
            "only: counters only; restatement words " +
            "are never stored and nobody is " +
            'scored.">Steelman + follow-up (host only)' +
            "</strong></p>" +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn" data-room-steelman-offered title="Count that a restate-in-your-own-words invitation was offered before a rebuttal. Declining is complete and uncounted.">Steelman offered</button>' +
            '<button type="button" class="action-btn" data-room-steelman-completed title="Count a completed restatement the holder recognized. Only the count is kept.">Restated ✓</button></div>' +
            '<p class="safety-hint">Follow-up check-in days later is opt-in and host-device only: no server push, no message sent to anyone — it surfaces on this device when due, and you can cancel any time. Drift and return are aggregate counts only; private and Veiled material never enters.</p>' +
            '<div class="safety-row">' +
            '<label class="safety-pre-item"><input type="checkbox" data-room-followup-consent> <span>I consent to schedule</span></label>' +
            '<label class="safety-pre-item"><input type="checkbox" data-room-followup-2d> <span>in 2 days</span></label>' +
            '<label class="safety-pre-item"><input type="checkbox" data-room-followup-7d checked> <span>in 7 days</span></label>' +
            '<button type="button" class="action-btn" data-room-followup-schedule>Schedule follow-up</button></div>';
        if (due.length) {
            html += '<p class="safety-hint"><strong>Follow-up due</strong> on this device (' +
                due.length + '). Reopen the conversation, then record the aggregate return.</p>';
        }
        rows.forEach(function (r) {
            var when = (r.due_at || []).map(function (d) {
                return new Date(d).toLocaleDateString();
            }).join(", ");
            var done = (r.returns || []).length;
            html += '<div class="safety-row"><span class="safety-hint">Follow-up ' +
                esc(r.room_skin || "") + " · due " + esc(when) +
                (done ? " · returns recorded " + done : "") + '</span>' +
                '<button type="button" class="action-btn" data-room-followup-return="' +
                esc(r.id) + '">Record return (aggregate)</button>' +
                '<button type="button" class="action-btn" data-room-followup-cancel="' +
                esc(r.id) + '">Cancel</button></div>';
        });
        return html + "</div>";
    }
    function mcpPanelHtml(s, opts) {
        if (!s || s.role !== "host") return "";
        /* Connect chat AI setup lives in Stager (Jason,
           2026-12-22, superseding the Room-controls home):
           host setup with the other host setup. Session
           keeps only the live status line (pointer mode)
           so a disconnect is visible in-room; the buttons
           are Stager-only. Host-only either way. The
           audience personal-agent invite is a different
           prompt and stays in Session audience controls. */
        if (opts && opts.pointer) {
            return '<p class="safety-hint" ' +
                'data-room-connect-ai-pointer>' +
                '<strong>Connect chat AI</strong> · ' +
                '<span data-room-mcp-status role="status" ' +
                'aria-live="polite" data-ui-tooltip="' +
                esc(mcpStatusTip()) + '">' +
                esc(mcpStatusText()) + "</span>" +
                ' · setup in Stager</p>';
        }
        /* Optional but recommended, explanation in the
           one concise hovertip only — no grey helper
           duplicating it (Jason, 2026-12-22 22:52).
           HOST facilitator prompt, distinct from the
           audience personal-agent invite. */
        return '<div class="safety-row" data-room-mcp data-room-mcp-main>' +
            '<strong tabindex="0" data-ui-tooltip="Copy a prompt, paste into your chat AI. Sage: runs the room. Interview: gathers your ratings. Copying opens Session.">Connect chat AI (optional, recommended)</strong>' +
            '<span class="safety-hint" data-room-mcp-status role="status" aria-live="polite" data-ui-tooltip="' + esc(mcpStatusTip()) + '">' + esc(mcpStatusText()) + "</span>" +
            '<button type="button" class="action-btn primary" data-room-mcp-copy data-room-agent-copy-role="host" data-ui-tooltip="Facilitate this room.">Copy Sage prompt</button>' +
            '<button type="button" class="action-btn primary" data-room-interview-me data-room-agent-copy-role="host" data-ui-tooltip="Gather your ratings.">Copy interview prompt</button>' +
            '<button type="button" class="action-btn" data-room-mcp-stop' +
            (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped ? "" : " hidden") + " data-ui-tooltip=\"Disconnect the bound AI Sage. The room and its code stay; copy the prompt to connect another AI.\">Disconnect AI</button>" +
            '<span class="safety-hint" data-room-mcp-disconnect-status role="status" aria-live="polite"></span>' +
            '<textarea data-room-mcp-fallback hidden readonly rows="6" style="width:100%" aria-label="Chat AI prompt for manual copy"></textarea>' +
            '</div>';
    }
        return {
            followupHtml: followupHtml,
            mcpPanelHtml: mcpPanelHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FOLLOWUP_MCP_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FOLLOWUP_MCP_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
