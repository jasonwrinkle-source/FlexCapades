/* ================================================================
   10h21-sentinel-sharing-render.js — Session room, Phase 3 UI
   render seam (Sharing/nudge panel, 2026-12-22): Topic suggest button, silent nudge, rating
   sharing/scope, facilitator visual, speaker bar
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
        var displayedTopicId = deps.displayedTopicId;
        var isConsoleOnly = deps.isConsoleOnly;
        var isCohost = deps.isCohost;
        var nudgeTallyHtml = deps.nudgeTallyHtml;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var roomShareCeiling = deps.roomShareCeiling;
        var shareConsentLabel = deps.shareConsentLabel;
        var PROFILE_DETAIL_FIELDS = deps.PROFILE_DETAIL_FIELDS;
        var validateVisual = deps.validateVisual;

    /* Find + Choose a topic: the TOP header set is the one
       set (Jason, 2026-12-21, superseding the below-widget
       duplicate of 2026-12-19). Top selection acts in the room
       by role via chooseRoomTopic. All that remains here is the
       floating Suggest button for a participant reviewing a
       topic the room is not on. */
    function topicFinderHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var shown = displayedTopicId(s);
        if (!shown || isConsoleOnly(s)) return "";
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) &&
            s.myNudge.choice === "topic" && s.myNudge.topicId === shown;
        return '<div data-room-talk-about style="margin:8px 0">' +
            '<button type="button" class="action-btn primary" data-room-suggest-facilitator aria-pressed="' +
            !!mine + '" data-ui-tooltip="Signal to the facilitator and host that you want to talk about this topic. ' +
            'Host and co-host signals weigh more; audience signals count together per topic. Veiled stays anonymous.">' +
            "I want to talk about this</button></div>";
    }
    function nudgeHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        if (isConsoleOnly(s)) {
            return '<div data-room-nudge style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
                '<p class="safety-hint" style="margin-top:0">' +
            '<strong tabindex="0" data-ui-tooltip="' +
            "Counts from rating participants; this " +
            'console does not vote." aria-label="Silent ' +
            "nudge: counts from rating participants; " +
            'this console does not vote.">Silent nudge' +
            "</strong></p>" +
                '<div data-room-nudge-tally>' + nudgeTallyHtml(s) + "</div></div>";
        }
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        var cur = s.focus ? s.focus.topicId : null;
        var suggestions = s.questions.filter(function (q) { return q.id !== cur; });
        var html = '<div data-room-nudge style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong data-ui-tooltip="Sealed, host-only counts, no names. Advises — never moves the widget itself.">Silent nudge</strong></p>' +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn' + (mine && mine.choice === "stay" ? " primary" : "") +
            '" data-room-nudge-stay aria-pressed="' + !!(mine && mine.choice === "stay") + '">Stay here</button>' +
            '<button type="button" class="action-btn' + (mine && mine.choice === "next" ? " primary" : "") +
            '" data-room-nudge-next aria-pressed="' + !!(mine && mine.choice === "next") + '">Next topic</button>' +
            '<button type="button" class="action-btn' + (mine && mine.choice === "wrapup" ? " primary" : "") +
            '" data-room-nudge-wrapup aria-pressed="' + !!(mine && mine.choice === "wrapup") +
            '" data-ui-tooltip="Private aggregate signal: host and facilitator see only how many want to wrap up, never who.">Wrap up</button>';
        if (suggestions.length) {
            html += '<label class="safety-field"><span>Suggest a topic</span>' +
                '<select data-room-nudge-select>' + suggestions.map(function (q) {
                    return '<option value="' + esc(q.id) + '"' +
                        (mine && mine.choice === "topic" && mine.topicId === q.id ? " selected" : "") +
                        ">" + esc(q.label) + "</option>";
                }).join("") + "</select></label>" +
                '<button type="button" class="action-btn' + (mine && mine.choice === "topic" ? " primary" : "") +
                '" data-room-nudge-topic aria-pressed="' + !!(mine && mine.choice === "topic") + '">Suggest</button>';
        }
        html += '<button type="button" class="action-btn" data-room-repair title="Explicit signal only: counted in aggregate for the facilitator; no name stored with it, nothing inferred.">Say that again / I\'m lost</button>';
        var pausedNow = !!(s.pauseState && s.pauseState.paused);
        html += pausedNow
            ? '<button type="button" class="action-btn primary" data-room-resume data-ui-tooltip="Resume: facilitator recaps its last point in one line, then continues. Host may resume over any pause.">Resume — go on</button>'
            : '<button type="button" class="action-btn" data-room-pause data-ui-tooltip="Pause the facilitator mid-thought to think; it holds its place and the clocks hold. Or say pause while holding Hold to talk.">Pause</button>';
        if (pausedNow) html += '<span class="safety-hint">Paused — thinking time is not silence.</span>';
        if (mine) html += '<button type="button" class="action-btn" data-room-nudge-clear>Clear my nudge</button>';
        html += '</div><div data-room-nudge-tally>' + nudgeTallyHtml(s) + "</div></div>";
        return html;
    }
    function updateNudgePanel() {
        // Tally-only update: never remount the canonical widget or
        // reset a suggestion select under someone's finger.
        var s = ui.session;
        if (!s || !ui.root) return;
        var tally = ui.root.querySelector("[data-room-nudge-tally]");
        if (tally) tally.innerHTML = nudgeTallyHtml(s);
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        [["[data-room-nudge-stay]", "stay"], ["[data-room-nudge-next]", "next"],
         ["[data-room-nudge-wrapup]", "wrapup"],
         ["[data-room-nudge-topic]", "topic"]].forEach(function (pair) {
            var btn = ui.root.querySelector(pair[0]);
            if (!btn) return;
            var on = !!(mine && mine.choice === pair[1]);
            btn.classList.toggle("primary", on);
            btn.setAttribute("aria-pressed", String(on));
        });
    }
    function sharingHtml(s) {
        if (!s || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var consent = normalizeShareConsent(s.share, s.info);
        var ceiling = roomShareCeiling(s.info);
        var audienceOptions = '<option value="private"' +
            (consent.audience === "private" ? " selected" : "") + '>Private — share nothing</option>';
        if (s.role !== "host") {
            audienceOptions += '<option value="host"' +
                (consent.audience === "host" ? " selected" : "") + '>Host &amp; facilitator only</option>';
        }
        if (ceiling === "group") {
            audienceOptions += '<option value="group"' +
                (consent.audience === "group" ? " selected" : "") + '>Whole group</option>';
        }
        return '<div data-room-sharing style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong data-ui-tooltip="Shared with the whole group by default \u2014 change, widen, or revoke; share with ' +
            (ceiling === "group" ? 'the host or whole group' : 'the host') +
            '; Veil overrides; revoke clears the shared copy.">Rating sharing</strong></p>' +
            '<div class="safety-row">' +
            '<label class="safety-field"><span>Share with</span>' +
            '<select data-room-share-audience>' + audienceOptions + '</select></label>' +
            '<label class="safety-pre-item"><input type="checkbox" data-room-share-veil' +
            (s.veil ? " checked" : "") + '> <span>Veil — private values + completion</span></label>' +
            '<label class="safety-pre-item" data-ui-tooltip="Co-hosts are less tied to the organization, so they receive your shared profile and ratings only if you opt in here. Host sharing is the default; opt out above any time."><input type="checkbox" data-room-share-cohost' +
            (consent.cohostOptIn ? " checked" : "") + '> <span>Also share with co-hosts (opt-in)</span></label>' +
            '<button type="button" class="action-btn" data-room-share-revoke' +
            (consent.audience === "private" && !s.veil ? " disabled" : "") +
            '>Revoke sharing</button></div>' +
            '<div class="safety-row" title="Opt in per field: shared profile details go to the audience above; host-only reaches the host and facilitator, never the group. Fill in your about-me so the facilitator understands its audience.">' +
            PROFILE_DETAIL_FIELDS.map(function (f) {
                var labels = { about: "About me", basics: "Gender/pronouns/orientation/role", labels: "I call myself", ageLocation: "Age/location", terms: "Terms", contact: "Contact" };
                return '<label class="safety-pre-item"><input type="checkbox" data-room-share-detail="' + f + '"' +
                    (consent.detailFields.indexOf(f) >= 0 ? " checked" : "") + '> <span>' + labels[f] + '</span></label>';
            }).join("") + '</div>' +
            '<p class="safety-hint"' +
            (ceiling !== "group" && s.role === "host"
                ? ' tabindex="0" data-ui-tooltip="This ' +
                  "room allows host-only opt-ins, so " +
                  "there is no group audience for your " +
                  'own ratings." aria-label="Current ' +
                  "sharing: this room allows host-only " +
                  "opt-ins, so there is no group " +
                  'audience for your own ratings."'
                : "") +
            ">Current: <strong>" + esc(shareConsentLabel(
                Object.assign({}, consent, { veiled: !!s.veil }))) +
            "</strong></p></div>";
    }

    function sharingScopeHtml(s) {
        if (!s || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var consent = normalizeShareConsent(s.share, s.info);
        return '<div class="safety-row"><label class="safety-field"><span>Sharing scope</span>' +
            '<select data-room-share-scope>' +
            '<option value="agenda"' + (consent.scope === "agenda" ? " selected" : "") + '>Agenda topics only</option>' +
            '<option value="all"' + (consent.scope === "all" ? " selected" : "") + '>All-map (explicit)</option>' +
            '</select></label></div>';
    }
    function visualPanelHtml(s) {
        if (!s || !s.visual ||
            (s.role !== "host" && !s.admitted)) return "";
        // Re-validate at render: stored state is never trusted
        // as markup, however it arrived.
        var visual = validateVisual(s.visual);
        if (!visual || visual.kind === "clear") return "";
        // A visual for another topic (focus moved, or this
        // phone is locally reviewing) never sits under the
        // wrong widget; with no topic shown it still displays.
        var shownId = displayedTopicId(s);
        if (shownId && visual.topicId !== shownId) return "";
        if (!shownId && s.focus &&
            visual.topicId !== s.focus.topicId) return "";
        var svgHtml = /<svg[^>]*\sstyle\s*=/i.test(visual.svg)
            ? visual.svg
            : visual.svg.replace(/^<svg/i,
                '<svg style="max-width:100%;height:auto;' +
                'display:block"');
        return '<figure data-room-visual data-visual-kind="' +
            esc(visual.kind) + '" data-visual-topic="' +
            esc(visual.topicId) + '" ' +
            'style="border:1px solid #1e293b;border-radius:8px;' +
            'padding:10px;margin:8px 0">' + svgHtml +
            '<figcaption class="safety-hint">' +
            esc(visual.alt || "Facilitator visual") +
            '</figcaption></figure>';
    }

    /* Sources disclosure inside the topic widget (Jason,
       2026-12-21): shows sources for reasons actively being
       discussed (highlighted/discussed), from the stored
       citation sidecar; absent citation stays absent. */
    var _citationCache = {};
    function speakerBarHtml(s) {
        /* Around the speaking avatar in the topic widget (Jason,
           2026-12-21): direct nudges host/co-host only; audience
           wrap-up is the private aggregate signal; follow-up
           opens the unified message form preselected. */
        var holder = s && s.floor && s.floor.holder;
        if (!holder || holder.id === s.me) return "";
        var initial = esc(String(holder.name || "?").slice(0, 1).toUpperCase());
        var mod = s.role === "host" || isCohost(s);
        var btns = mod
            ? '<button type="button" class="action-btn" data-room-mod-nudge="' + esc(holder.id) +
              '|Please keep on topic." data-ui-tooltip="Silent private nudge, only they see it.">On topic</button>' +
              '<button type="button" class="action-btn" data-room-mod-nudge="' + esc(holder.id) +
              '|Please wrap up soon." data-ui-tooltip="Silent private nudge, only they see it.">Wrap up</button>' +
              '<button type="button" class="action-btn" data-room-mod-nudge="' + esc(holder.id) +
              '|Please let others speak." data-ui-tooltip="Silent private nudge, only they see it.">Let others speak</button>'
            : '<button type="button" class="action-btn" data-room-nudge-wrapup ' +
              'data-ui-tooltip="Private aggregate signal: host and facilitator see only how many want to wrap up, never who.">Wrap up</button>';
        return '<div class="safety-row" data-room-speaker-bar>' +
            '<span aria-hidden="true" style="display:inline-flex;width:36px;height:36px;border-radius:50%;' +
            'align-items:center;justify-content:center;background:var(--surface-2,#334155);font-weight:700">' +
            initial + '</span><strong>' + esc(holder.name) + ' is speaking</strong>' + btns +
            (holder.anonymous ||
                (s.members[holder.id] &&
                 s.members[holder.id].veil)
                ? ""
                : '<button type="button" class="action-btn" ' +
                  'data-room-followup-speaker="' +
                  esc(holder.id) +
                  '" data-ui-tooltip="Follow up in Respond: ' +
                  "speaker preselected for a private word, " +
                  'voice, park, or mailbox, current topic ' +
                  'attached.">Follow up</button>') + "</div>";
    }
    /* Follow-up preselect (audience included): the person
       is a recipient option for every admitted seat now,
       so preselecting the speaker / a roster person /
       a wrap-up counterpart lands on their private-word
       option with voice/park/mailbox actions shown.
       Veiled or unadmitted people are not recipients:
       say so instead of silently clearing the pulldown. */
        return {
            topicFinderHtml: topicFinderHtml,
            nudgeHtml: nudgeHtml,
            updateNudgePanel: updateNudgePanel,
            sharingHtml: sharingHtml,
            sharingScopeHtml: sharingScopeHtml,
            visualPanelHtml: visualPanelHtml,
            speakerBarHtml: speakerBarHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_SHARING_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_SHARING_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
