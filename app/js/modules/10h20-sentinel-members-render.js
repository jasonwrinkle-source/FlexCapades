/* ================================================================
   10h20-sentinel-members-render.js — Session room, Phase 3 UI
   render seam (Members panel, 2026-12-22): Roster/members list, private-word targets and
   whisper list (sendWhisper stays in the room module)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var isCohost = deps.isCohost;
        var orderedMemberIds = deps.orderedMemberIds;
        var memberLabel = deps.memberLabel;
        var memberConsoleOnly = deps.memberConsoleOnly;
        var admissionGate = deps.admissionGate;
        var packMember = deps.packMember;
        var ratingSurface = deps.ratingSurface;
        var ratingSummary = deps.ratingSummary;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var shareConsentLabel = deps.shareConsentLabel;
        var shareAllowsTopic = deps.shareAllowsTopic;

    function rosterInviteButton(s,id,gate) {
        var m=s.members[id];
        if (s.role!=="host" || s.inheritedHost || !m.deviceFp || m.veil || !gate.guest ||
                (!gate.allowed && gate.reason!=="guest-limit")) return "";
        return ' <button type="button" class="action-btn" data-room-invite-roster="'+esc(id)+'">Add to roster</button>';
    }
    function membersHtml(s, labels, onlyIds) {
        /* Recent profiles (Jason, 2026-12-27): explicitly
           shared profiles only; recorder enforces consent. */
        try {
            if (typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxRecentRoomsMembers === "function" && s && s.code)
                window.SX.sxRecentRoomsMembers(s.code, s.members, s.me, s.role);
        } catch (e) { /* best-effort */ }
        var html = "";
        /* Order is the assignment (Jason, 2026-12-18): Host
           first, checked Co-hosts next, then everyone else. */
        var speakerRank = {};
        if (s.floor && s.floor.holder) speakerRank[s.floor.holder.id] = 0;
        ((s.floor && s.floor.queue) || []).forEach(function (q, i) {
            if (speakerRank[q.id] == null) speakerRank[q.id] = 1 + i;
        });
        orderedMemberIds(s).sort(function (x, y) {
            /* Audience sort (Jason, 2026-12-21): current speaker,
               then last-spoken first, then alphabetical for
               those who have not spoken. */
            var rx = speakerRank[x] == null ? 1000 : speakerRank[x];
            var ry = speakerRank[y] == null ? 1000 : speakerRank[y];
            if (rx !== ry && (rx < 1000 || ry < 1000)) return rx - ry;
            var lx = (s._lastSpoken || {})[x] || 0;
            var ly = (s._lastSpoken || {})[y] || 0;
            if (lx || ly) return ly - lx;
            var nx = String((s.members[x] || {}).name || x).toLowerCase();
            var ny = String((s.members[y] || {}).name || y).toLowerCase();
            return nx < ny ? -1 : nx > ny ? 1 : 0;
        }).forEach(function (id) {
            var m = s.members[id];
            if (onlyIds && onlyIds.indexOf(id) < 0) return;
            if (!m.admitted || ratingSurface(s,id)!==id) return;
            var topicId = s.focus ? s.focus.topicId : (s.step >= 0 && s.questions[s.step] ? s.questions[s.step].id : null);
            var consent = normalizeShareConsent(m.share, s.info);
            var entitled = id === s.me ||
                (topicId && shareAllowsTopic(s, id, consent, topicId));
            var mark = "";
            if (topicId && entitled && !m.veil && m.done[topicId]) mark = " · done ✓";
            var vals = "";
            if (labels && topicId && entitled && !m.veil && m.ratings[topicId] != null) {
                vals = ratingSummary(m.ratings[topicId], labels);
            }
            var shareMark = "";
            if (id === s.me || consent.audience === "group" ||
                (consent.audience === "host" && s.role === "host") || m.veil) {
                shareMark = " · " + shareConsentLabel(consent);
            }
            var preregMark = m.prereg && m.prereg.status === "bound"
                ? " · preregistered seat confirmed" + (m.prereg.entryName ? " (" + m.prereg.entryName + ")" : "")
                : m.prereg && m.prereg.status === "mismatch"
                ? " · ⚠ profile mismatch — not the expected profile; nothing merged"
                : m.prereg && m.prereg.status === "match-unconfirmed"
                ? " · expected seat match, unconfirmed" : "";
            if (s.role === "host" && id !== s.me && m.profileUuid &&
                m.authority === "new-device")
                preregMark += " · ⚠ new device claiming this profile — Approve enrolls it only if it really is them";
            else if (s.role === "host" && id !== s.me && m.profileUuid &&
                m.authority === "unverified")
                preregMark += " · ⚠ profile ID claim unverified — ID alone is not authority";
            html += "<li>" + esc(memberLabel(s, m)) +
                (id === s.hostId
                    ? " · <strong>Host" + (memberConsoleOnly(s, id) ? " · console only" : "") + "</strong>"
                    : (isCohost(s, id)
                        ? " · <strong>Co-host ✓" + (memberConsoleOnly(s, id) ? " · console only" : "") + "</strong>"
                        : (memberConsoleOnly(s, id) ? " · console only" : ""))) +
                (id === s.me ? " (you)" : "") +
                (m.admitted ? "" : " · waiting") + esc(preregMark) + esc(shareMark) + esc(mark) + esc(vals);
            if (s.role === "host" && m.admitted && id !== s.me) {
                html += ' <label title="Checked co-hosts can advance topics, admit waiting seats, set Sage mode, send private words, and inherit first if you leave. They never receive host-only sharing."><input type="checkbox" data-room-cohost="' +
                    esc(id) + '"' + (isCohost(s, id) ? " checked" : "") + '> Co-host</label>';
            }
            if (s.role === "host" && m.admitted && id !== s.me &&
                m.profileUuid && m.authority === "new-device") {
                html += ' <button type="button" class="action-btn primary" data-room-enroll-device="' + esc(id) +
                    '" title="One tap: enroll this device for ' + esc(memberLabel(s, m)) +
                    '\'s profile. Only do this if it really is them — a shared profile file carries the ID, not authority.">Enroll device</button>';
            }
            if ((s.role === "host" || isCohost(s)) && m.admitted && id !== s.me && id !== s.hostId) {
                html += ' <button type="button" class="action-btn" data-room-reject="' + esc(id) +
                    '" title="Remove from the ROOM (for a stale duplicate); their profile on their device and ratings are untouched">Remove from room</button>';
            }
            if (id!==s.me && s.role==="host") {
                html+=rosterInviteButton(s,id,admissionGate(s,id,false));
                var ref=!m.veil && packMember(s,m.profileUuid);
                if (ref) html+=" · read-only roster reference · last seen "+
                    esc(ref.row.lastSeen ? new Date(ref.row.lastSeen).toLocaleString() : "unknown");
            }
            if ((s.role === "host" || isCohost(s)) && id !== s.me && m.admitted) {
                var tap = ' style="min-height:44px;min-width:44px"';
                html += ' <span data-room-mod-controls>' +
                    '<button type="button" class="action-btn"' + tap + ' data-room-mod-mute="' + esc(id) + '" data-ui-tooltip="Mute this seat\u2019s microphone and clear speaker identification. They can unmute themselves.">Mute</button>' +
                    '<button type="button" class="action-btn"' + tap + ' data-room-mod-nudge="' + esc(id) + '|Please keep on topic." data-ui-tooltip="Silent private nudge, only they see it.">On topic</button>' +
                    '<button type="button" class="action-btn"' + tap + ' data-room-mod-nudge="' + esc(id) + '|Please wrap up soon." data-ui-tooltip="Silent private nudge, only they see it.">Wrap up</button>' +
                    '<button type="button" class="action-btn"' + tap + ' data-room-mod-nudge="' + esc(id) + '|Please let others speak." data-ui-tooltip="Silent private nudge, only they see it.">Let others speak</button></span>';
            }
            if (id !== s.me && m.admitted && !m.veil) {
                html += ' <button type="button" class="action-btn" data-room-followup-speaker="' +
                    esc(id) + '" data-ui-tooltip="Follow up in Respond: this person preselected for a private word, voice, park, or mailbox, current topic attached.">Follow up</button>';
            }
            html += "</li>";
        });
        return html;
    }
    /* Session moderation scope (Jason, 2026-12-22
       22:16): current speaker + last 3 speakers +
       flagged seats (new-device/unverified profile
       claim, preregistered mismatch). Full roster
       moderation lives in Stager People. */
    function modScopeIds(s) {
        var scope = [];
        function add(id) {
            if (id && scope.indexOf(id) < 0) scope.push(id);
        }
        if (s.floor && s.floor.holder) add(s.floor.holder.id);
        var holderId = s.floor && s.floor.holder
            ? s.floor.holder.id : null;
        Object.keys(s.members || {}).filter(function (id) {
            return id !== holderId && (s._lastSpoken || {})[id];
        }).sort(function (a, b) {
            return (s._lastSpoken[b] || 0) -
                (s._lastSpoken[a] || 0);
        }).slice(0, 3).forEach(add);
        Object.keys(s.members || {}).forEach(function (id) {
            var mm = s.members[id];
            if (mm && mm.admitted && ((mm.profileUuid &&
                    (mm.authority === "new-device" ||
                     mm.authority === "unverified")) ||
                    (mm.prereg &&
                     mm.prereg.status === "mismatch")))
                add(id);
        });
        return scope;
    }
    membersHtml.modScopeIds = modScopeIds;
    /* nudgeTallyHtml: Phase 3 Guide render seam, 10h16-sentinel-guide-render.js (wired below before renderLive). */
    /* Private word (2026-12-18; unified Respond follow-up
       2026-12-21): sealed pairwise to one phone — host,
       co-host, breakout facilitator, or any audience seat
       following up with another person. Never broadcast,
       never forwarded to the MCP room record. Person
       recipients are every admitted non-Veiled seat but
       yourself, ordered current speaker first, then
       last-spoken first, then alphabetical. */
    function whisperTargets(s) {
        if (!s || (s.role !== "host" && !s.admitted)) return [];
        var holderId = s.floor && s.floor.holder
            ? s.floor.holder.id : null;
        return Object.keys(s.members || {}).filter(function (id) {
            var m = s.members[id];
            return id !== s.me && m && m.admitted && !m.veil;
        }).sort(function (x, y) {
            if (x === holderId) return -1;
            if (y === holderId) return 1;
            var lx = (s._lastSpoken || {})[x] || 0;
            var ly = (s._lastSpoken || {})[y] || 0;
            if (lx || ly) return ly - lx;
            var nx = String((s.members[x] || {}).name || x)
                .toLowerCase();
            var ny = String((s.members[y] || {}).name || y)
                .toLowerCase();
            if (nx !== ny) return nx < ny ? -1 : 1;
            return x < y ? -1 : x > y ? 1 : 0;
        });
    }
    function whisperListHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var targets = whisperTargets(s);
        var list = (s.whispers || []).length
            ? '<ul class="gw-link-log" data-room-whispers>' + s.whispers.filter(function (w,i,all) {
                return i >= all.length-10 || (w.question && !w.mine && !w.answered);
              }).map(function (w) {
                var response = "";
                if (w.question && !w.mine && w.clientId) {
                    response = w.answered ? "<p>Answered privately</p>" :
                        '<div><textarea rows="2" maxlength="1000" aria-label="Private answer" data-answer-draft="'+esc(w.clientId)+'">'+
                        esc(w.draft || "")+'</textarea><button type="button" class="action-btn" data-private-answer="'+
                        esc(w.clientId)+'"'+(w.sending ? " disabled" : "")+'>Reply only to '+esc(w.name)+'</button></div>';
                }
                var original = w.replyTo && s.whispers.find(function (q) {
                    return q.question && q.from === w.from && q.clientId === w.replyTo;
                });
                return "<li>" + (w.mine ? "You → <strong>" + esc(w.name) + "</strong>"
                    : "<strong>" + esc(w.name) + "</strong> → you") + (w.question ? " · Private question" : "") +
                    (w.voiceInvite && !w.mine ? ' <button type="button" class="action-btn" data-room-voice-accept="' +
                        esc(w.from) + '">Accept private voice</button>' : "") +
                    (original ? " · Re “"+esc(original.text.slice(0,60))+"”" : "") + ": " + esc(w.text) + response + "</li>";
              }).join("") + "</ul>" : "";
        return list ? '<div data-room-whisper-panel>' + list + "</div>" : "";
    }
    /* Tabletop first slice (2026-12-19): DM panels/choices/dice.
       Seat items sealed pairwise to that phone; party room-sealed.
       Responses sealed back to host, forwarded to MCP record;
       first answer per seat wins, no re-roll on retry. */
        return {
            rosterInviteButton: rosterInviteButton,
            membersHtml: membersHtml,
            modScopeIds: modScopeIds,
            whisperTargets: whisperTargets,
            whisperListHtml: whisperListHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_MEMBERS_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_MEMBERS_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
