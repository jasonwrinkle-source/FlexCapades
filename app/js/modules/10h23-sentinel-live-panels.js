/* ================================================================
   10h23-sentinel-live-panels.js — Session room, Phase 3 UI
   render seam (live panels, 2026-12-22): header, identity/
   binding/lobby/roster, door/waiting/pending, topic, and the
   host/subgroup/guest panel assembly — extracted from
   renderLive in 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var canControlRoom = deps.canControlRoom;
        var roomShareCeiling = deps.roomShareCeiling;
        var identityLineHtml = deps.identityLineHtml;
        var surfaceNotice = deps.surfaceNotice;
        var matchPreregistration = deps.matchPreregistration;
        var isConsoleOnly = deps.isConsoleOnly;
        var publicExpectedGroup = deps.publicExpectedGroup;
        var loadPreregistered = deps.loadPreregistered;
        var duplicateProfileSeats = deps.duplicateProfileSeats;
        var membersHtml = deps.membersHtml;
        var isCohost = deps.isCohost;
        var roomCapState = deps.roomCapState;
        var roomCapSummaryText = deps.roomCapSummaryText;
        var admissionGate = deps.admissionGate;
        var rosterInviteButton = deps.rosterInviteButton;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var stagedEntryCountsAsIndividual = deps.stagedEntryCountsAsIndividual;
        var syncConflictsHtml = deps.syncConflictsHtml;
        var configSummaryText = deps.configSummaryText;
        var displayedTopicId = deps.displayedTopicId;
        var roomSkin = deps.roomSkin;
        var topicLabel = deps.topicLabel;
        var foreignTopicRecord = deps.foreignTopicRecord;
        var ensureForeignTopic = deps.ensureForeignTopic;
        var groupOverlayHtml = deps.groupOverlayHtml;
        var visualPanelHtml = deps.visualPanelHtml;
        var reviewNavHtml = deps.reviewNavHtml;
        var isMapTopic = deps.isMapTopic;
        var homeMapAddress = deps.homeMapAddress;
        var sourcesDisclosureHtml = deps.sourcesDisclosureHtml;
        var speakerBarHtml = deps.speakerBarHtml;
        var proposedTopicPanelHtml = deps.proposedTopicPanelHtml;
        var ghostPanelHtml = deps.ghostPanelHtml;
        var reasonPanelHtml = deps.reasonPanelHtml;
        var mcpPanelHtml = deps.mcpPanelHtml;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var breakoutHtml = deps.breakoutHtml;
        var identityDetailsHtml = deps.identityDetailsHtml;
        var sharingScopeHtml = deps.sharingScopeHtml;
        var bringAgentHtml = deps.bringAgentHtml;
        var voiceHtml = deps.voiceHtml;
        var discordQrPromptHtml =
            deps.discordQrPromptHtml ||
            function () { return ""; };
        var floorHtml = deps.floorHtml;
        var pulsePairHtml = deps.pulsePairHtml;
        var topicFinderHtml = deps.topicFinderHtml;
        var tabletopHtml = deps.tabletopHtml;

    function headerPanel(s) {
        var headerHtml = "";
        if (canControlRoom(s)) {
            /* m96 + m97 (Jason, 2026-12-24): Session keeps join code +
               keyphrase in a compact disclosure header; expanding reveals
               the scan-to-join QR without taking Session space while closed.
               Host/co-host only — never exposed to non-joined guests. */
            headerHtml += '<details class="sentinel-disclosure" data-room-session-qr-disclosure>' +
                '<summary class="safety-hint" data-ui-tooltip="' +
                esc((s.info.approval ? "Joiners wait for approval. " : "Open rooms admit up to capacity, no approval needed. ") +
                "Client profiles relay to the host by default (agenda topics) and load here; participants may go private/Veil or share wider with " +
                (roomShareCeiling(s.info) === "group" ? "the whole group." : "the host only.") +
                " Expand to show the scan-to-join QR code.") +
                '"><strong style="font-size:1.25em">' + esc(s.code) + '</strong> · ' +
                (s.role === "host" && s.phrase ? '<strong>' + esc(s.phrase) + '</strong>'
                    : s.role === "host" ? '<strong>Host controls inherited</strong>'
                    : 'hosted by ' + esc(s.info.hostName || "the host")) + '</summary>' +
                '<div data-room-session-qr style="margin-top:8px">' +
                '<div data-room-session-qr-img aria-label="QR code to join this room"></div>' +
                '<p class="safety-hint" data-room-session-qr-hint>Scan to join room <strong>' + esc(s.code) + '</strong>.</p>' +
                '</div></details>';
        } else {
            headerHtml += '<p class="safety-hint" tabindex="0" ' +
                'data-ui-tooltip="Your profile relays to ' +
                "the host by default (agenda topics); " +
                "change or widen sharing with " +
                (roomShareCeiling(s.info) === "group"
                    ? "host or group" : "host only") +
                '." aria-label="Room ' + esc(s.code) +
                ", hosted by " + esc(s.info.hostName || "the host") +
                ". Your profile relays to the host by " +
                "default, agenda topics; change or widen " +
                "sharing with " +
                (roomShareCeiling(s.info) === "group"
                    ? "host or group" : "host only") +
                (s.admitted ? "" : ". Waiting for host approval") +
                '">Room <strong>' + esc(s.code) +
                "</strong> · hosted by " +
                esc(s.info.hostName || "the host") +
                (s.admitted ? "" : " · <strong>waiting for host approval</strong>") +
                "</p>";
        }
        return headerHtml;
    }

    function identityPanel(s, identity, labels) {
        var rosterHtml = "";
        var identityHtml = identityLineHtml(identity, s) +
            (surfaceNotice(s) ? '<p role="status" data-room-surface>'+esc(surfaceNotice(s))+'</p>' : "");
        var selfMember = s.members[s.me] || {};
        var myPrereg = selfMember.prereg || null;
        // Guest-side match computed locally too (roster may lag):
        if (!myPrereg && s.info && s.info.expectedGroup) {
            var localMatch = matchPreregistration(s.info.expectedGroup, {
                entryId: s.preregEntryId || null, confirmed: !!s.preregConfirmed,
                profileUuid: s.profileUuid || identity.uuid, name: s.name });
            myPrereg = { status: localMatch.status,
                entryId: localMatch.entry ? localMatch.entry.entryId : null,
                entryName: localMatch.entry ? localMatch.entry.name : null,
                warning: localMatch.warning || "" };
        }
        var bindingHtml = "";
        if (isConsoleOnly(s)) {
            bindingHtml = "";
        } else if (myPrereg && myPrereg.status === "mismatch") {
            bindingHtml = '<p class="safety-hint" data-room-prereg-warning role="alert"><strong>Profile mismatch.</strong> ' +
                esc(myPrereg.warning) + "</p>";
        } else if (myPrereg && myPrereg.status === "match-unconfirmed" && myPrereg.entryId) {
            bindingHtml = '<div data-room-prereg-confirm-box><p class="safety-hint">' + esc(myPrereg.warning) + "</p>" +
                '<button type="button" class="action-btn primary" data-room-prereg-confirm="' +
                esc(myPrereg.entryId) + '">Confirm: I am ' + esc(myPrereg.entryName || "this expected person") +
                "</button></div>";
        } else if (myPrereg && myPrereg.status === "bound") {
            bindingHtml = '<p class="safety-hint" ' +
                'data-room-prereg-bound tabindex="0" ' +
                'data-ui-tooltip="One identifier, addressed ' +
                "once, not a guest beside your own profile. " +
                'Rejoining recovers this same seat." ' +
                'aria-label="Preregistered seat confirmed' +
                (myPrereg.entryName
                    ? " as " + esc(myPrereg.entryName) : "") +
                ": one identifier, addressed once, not a " +
                "guest beside your own profile. Rejoining " +
                'recovers this same seat.">' +
                "Preregistered seat confirmed" +
                (myPrereg.entryName ? " as " + esc(myPrereg.entryName) : "") +
                "</p>";
        }
        var isLobby = !s.agenda;
        var lobbyHtml = isLobby
            ? '<div data-room-lobby><p class="safety-hint"><strong data-ui-tooltip="Room shell before the plan — a Setter/Scribe plan loads automatically on entry/start.">Room lobby</strong></p>' +
              (s.role === "host"
                  ? '<div class="safety-row"><button type="button" class="action-btn" data-room-go-group>Stager — profiles &amp; room</button>' +
                    '<button type="button" class="action-btn" data-room-refresh-expected>Send expected group to room</button></div>'
                  : "") +
              "</div>"
            : "";
        var expectedList = (s.info && s.info.expectedGroup) ||
            (s.role === "host" ? publicExpectedGroup(loadPreregistered()) : []);
        if (!bindingHtml && expectedList.length && s.role !== "host" && !isConsoleOnly(s)) {
            // QR join lands here with no seat selected: the
            // participant confirms their expected seat in the live
            // view (mismatch warning above if IDs differ).
            bindingHtml = '<div data-room-prereg-pick><label class="safety-field"><span>Expected group — I am</span>' +
                '<select data-room-prereg-select><option value="">Not preregistered / just myself</option>' +
                expectedList.map(function (e) {
                    return '<option value="' + esc(e.entryId) + '">' + esc(e.name) + "</option>";
                }).join("") + "</select></label>" +
                '<button type="button" class="action-btn" data-room-prereg-confirm-select>Confirm my expected seat</button></div>';
        }
        var expectedHtml = expectedList.length
            ? '<p class="safety-hint" data-room-expected><strong data-ui-tooltip="Expected \u2260 live until confirmed.">Preregistered expected group</strong>: ' +
              expectedList.map(function (e) {
                  var bound = Object.keys(s.members).some(function (id) {
                      var mm = s.members[id];
                      return mm.admitted && mm.prereg && mm.prereg.status === "bound" &&
                          mm.prereg.entryId === e.entryId;
                  });
                  return esc(e.name) + (bound ? " [live]" : " [expected]");
              }).join(", ") + "</p>"
            : "";
        var dupSeats = duplicateProfileSeats(s);
        /* Session moderation scope (Jason, 2026-12-22
           22:16): urgent/actionable only — current
           speaker, last 3 speakers, and flagged seats
           (new-device/unverified profile claim,
           preregistered mismatch). Pending door
           requests stay in the door panel above.
           Full roster moderation lives in Stager
           People; the All people button is the escape
           hatch so a quiet disruptive participant is
           never unreachable. Switching views does not
           leave or end the live room. */
        var modScope = membersHtml.modScopeIds ? membersHtml.modScopeIds(s) : Object.keys(s.members || {});
        var liveCount = Object.keys(s.members || {}).filter(function (id) {
            return s.members[id] && s.members[id].admitted;
        }).length;
        /* Disclosed by default, Show all in Stager in
           the disclosure header (Jason, 2026-12-23
           12:13). Button click must not toggle the
           disclosure — wire handler stops it. */
        rosterHtml = '<details class="sentinel-disclosure" data-room-live-disclosure open style="grid-column:1/-1;width:100%"><summary data-ui-tooltip="Urgent moderation only: current speaker, last 3 speakers, and flagged seats. Presence is not profile sharing: Veiled/private people are live without sharing their profile with the host. Full roster moderation is in Stager People; switching views does not leave or end the room.' +
            (dupSeats.length ? ' Multiple enrolled devices sync as one profile.' : '') +
            '"><strong>Needs attention / Recent speakers</strong> (' + modScope.length + ' of ' + liveCount + ' live) ' +
            '<button type="button" class="action-btn" data-room-all-people-stager>Show all in Stager</button></summary>' +
            '<ul class="gw-link-log" data-room-members>' + membersHtml(s, labels, modScope) + "</ul></details>";
        return { identityHtml: identityHtml,
            bindingHtml: bindingHtml, lobbyHtml: lobbyHtml,
            expectedHtml: expectedHtml, rosterHtml: rosterHtml };
    }

    function doorPanel(s) {
        var pendingHtml = "";
        var waitingHtml = "";
        var waitingCount = 0;
        if (s.role === "host" || isCohost(s)) {
            var capState = roomCapState(s);
            var waiting = Object.keys(s.members).filter(function (id) {
                return id !== s.me && !s.members[id].admitted;
            });
            waitingCount = waiting.length;
            waitingHtml = '<div data-room-cap><p class="safety-hint" data-ui-tooltip="Distinct people staged or admitted count once; a second device with the same profile and a console-only host consume no extra slot. Members never pay — the host or organization does."><strong>' +
                esc(roomCapSummaryText(capState)) + '</strong> ' +
                (capState.roster ? 'Guests inside cap: '+capState.guestCount+' / '+capState.guestLimit+'.' : '') + '</p>';
            if (waiting.length) {
                waitingHtml += '<div data-room-waiting><p class="safety-hint"><strong data-ui-tooltip="Leave them waiting, free a slot below, or raise the cap — then tap Admit. Nobody already in is kicked out.">Waiting at the door</strong></p><ul class="gw-link-log">' +
                    waiting.map(function (id) {
                        var m = s.members[id];
                        var gate = admissionGate(s,id,false);
                        var reason = " — " + (gate.reason || (gate.guest ? "guest for tonight" : "waiting for approval")).replace(/-/g," ");
                        var invite = rosterInviteButton(s,id,gate);
                        return "<li>" + esc(m.name) + esc(reason) + invite +
                            ' <button type="button" class="action-btn primary" data-room-admit="' + esc(id) + '"' +
                            (gate.allowed && (!gate.manual || s.role==="host") ? "" : " disabled") +
                            '>'+(gate.guest ? "Admit for tonight" : m.authority==="new-device" ? "Approve and enroll" : "Admit")+'</button>' +
                            (s.role === "host"
                                ? ' <button type="button" class="action-btn" data-room-reject="' + esc(id) + '">Turn away</button>'
                                : "") + "</li>";
                    }).join("") + "</ul></div>";
            }
            if (s.role === "host") {
                var stagedPeople = (s.inheritedHost ? [] :
                    loadPreregisteredForRoom(s.code)).filter(stagedEntryCountsAsIndividual);
                var admittedPeople = Object.keys(s.members).filter(function (id) {
                    return id !== s.me && s.members[id].admitted &&
                        !s.members[id].consoleOnly;
                });
                if (waiting.length && (stagedPeople.length || admittedPeople.length)) {
                    waitingHtml += '<div data-room-cap-remove><p class="safety-hint"><strong data-ui-tooltip="Removing a staged or admitted person frees their slot for someone waiting; nobody is kicked out automatically.">Free a slot</strong></p><ul class="gw-link-log">' +
                        admittedPeople.map(function (id) {
                            var m = s.members[id];
                            return "<li>" + esc(m.name) + " (in room)" +
                                ' <button type="button" class="action-btn" data-room-remove-person="' + esc(id) +
                                '" data-room-remove-uuid="' + esc(m.profileUuid || "") +
                                '" data-room-remove-name="' + esc(m.name) + '">Remove from room</button></li>';
                        }).join("") +
                        stagedPeople.filter(function (e) {
                            return !admittedPeople.some(function (id) {
                                return e.profileUuid &&
                                    s.members[id].profileUuid === e.profileUuid;
                            });
                        }).map(function (e) {
                            return "<li>" + esc(e.name) + " (staged)" +
                                ' <button type="button" class="action-btn" data-room-remove-staged="' + esc(e.entryId) +
                                '" data-room-remove-uuid="' + esc(e.profileUuid || "") +
                                '" data-room-remove-name="' + esc(e.name) + '">Remove staged from room</button></li>';
                        }).join("") + "</ul></div>";
                }
                if (capState.canUseWindow) {
                    waitingHtml += '<div class="safety-row"><button type="button" class="action-btn primary" data-room-use-window data-ui-tooltip="Raises this room\'s cap to the larger roster window you already hold, up to 25 distinct people.">Use larger roster window (up to 25)</button></div>';
                } else if (capState.tier === "free" && (capState.full || waiting.length)) {
                    waitingHtml += '<div class="safety-row">' +
                        '<a class="action-btn" href="' + esc(capState.buyUrl) + '" target="_blank" rel="noopener" data-ui-tooltip="$5 buys a 30-day larger roster, capped at 25. Members never pay — the host or organization does.">Buy roster window ($5, up to 25)</a> ' +
                        '<button type="button" class="action-btn" data-room-verify-window data-ui-tooltip="Checks your purchase and raises this room\'s cap if it verifies.">Verify my purchase</button></div>';
                } else if (capState.tier === "window" && (capState.full || waiting.length)) {
                    waitingHtml += '<div class="safety-row"><a class="action-btn" href="' + esc(capState.largeUrl) + '" target="_blank" rel="noopener" data-ui-tooltip="At the 25-person window cap the next distinct person waits. A Church / Large Group entitlement ($25/month, host or organization pays) can raise this room\'s cap when verified for the room — no larger number is assumed.">Church / Large Group</a></div>';
                }
            }
            waitingHtml += "</div>";
        }
        pendingHtml += syncConflictsHtml(s);
        if (s.role === "host" && s.pendingConfig) {
            pendingHtml += '<div data-room-pending-config style="border:1px solid #92400e;border-radius:8px;padding:10px;margin:8px 0">' +
                '<p class="safety-hint">Chat AI wants to change the room setup: <strong>' +
                esc(configSummaryText(s.pendingConfig.config)) +
                '</strong>. Allow it? Nothing changes until you do.</p>' +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-allow-config>Allow setup change</button>' +
                '<button type="button" class="action-btn" data-room-reject-config>Keep current setup</button></div></div>';
        }
        return { waitingHtml: waitingHtml,
            waitingCount: waitingCount, pendingHtml: pendingHtml };
    }

    /* Bound topic when focus has not landed yet (23:52:
       agenda bound, focus null, phones showed no widget
       and the facilitator said no topic set): current
       step, else first agenda topic across steps /
       topicIds / topics / questions shapes. */
    function boundTopicIdForPanel(s) {
        var out = [], seen = {};
        function add(v) {
            var id = !v ? null : typeof v === "string" ? v
                : v.topicId || v.topic_id || v.id;
            if (id && !seen[id]) { seen[id] = true;
                out.push(id); }
        }
        var agenda = (s && s.agenda) || {};
        (agenda.steps || []).forEach(function (st) {
            ((st && (st.topicIds || st.topics)) || [])
                .forEach(add);
        });
        (agenda.topicIds || []).forEach(add);
        (agenda.topics || []).forEach(add);
        ((s && s.questions) || []).forEach(add);
        if (s && Number.isInteger(s.step) && s.step >= 0 &&
                out[s.step]) return out[s.step];
        return out[0] || null;
    }
    function topicPanel(s) {
        var topicHtml = "";
        var shownId = displayedTopicId(s) ||
            boundTopicIdForPanel(s);
        var shownQ = shownId ? (s.questions || []).filter(function (x) {
            return x && x.id === shownId; })[0] : null;
        var shownSkin = (s.focus && shownId === s.focus.topicId && s.focus.skin)
            || (shownQ && shownQ.skin) || roomSkin(s);
        var agendaRec = shownId && s.agenda &&
            (s.agenda.topics || []).filter(function (x) {
                return x && (x.id === shownId ||
                    x.topicId === shownId); })[0];
        var shownLabel = (shownQ && shownQ.label) ||
            (agendaRec && (agendaRec.label || agendaRec.name)) ||
            topicLabel(shownId);
        var q2 = shownId ? { id: shownId, label: shownLabel, skin: shownSkin }
            : (s.step >= 0 ? s.questions[s.step] : null);
        var reviewing = !!(s.focus && shownId && shownId !== s.focus.topicId);
        var foreignRec = q2 ? foreignTopicRecord(q2.id) : null;
        if (q2 && q2.skin && q2.skin !== roomSkin(s) && !foreignRec) {
            ensureForeignTopic(q2.skin, q2.id);
        }
        if (!q2) {
            /* Genuinely no bound topic: plain status, and
               for the host one tap to set the first topic
               (advance binds the Setter/Scribe agenda if
               one exists, then focuses its first topic;
               with no plan it says so plainly). */
            topicHtml += '<p class="safety-hint" ' +
                'data-room-no-topic>No topic set yet.' +
                (s.role === "host"
                    ? " Set the first topic to open its " +
                      "widget on every phone."
                    : " Waiting for the host to set " +
                      "the first topic.") + "</p>";
            if (s.role === "host")
                topicHtml += '<div class="safety-row">' +
                    '<button type="button" ' +
                    'class="action-btn primary" ' +
                    'data-room-set-first-topic ' +
                    'data-ui-tooltip="Binds the ' +
                    'Setter/Scribe agenda if one is ' +
                    'planned and focuses its first ' +
                    'topic on every phone.">' +
                    "Set first topic</button></div>";
            topicHtml += groupOverlayHtml(s);
            topicHtml += visualPanelHtml(s);
        } else {
            /* Topic place first, step second (Jason,
               2026-12-21): clicking e.g. Superheroes among
               ~10 topics in 3 steps read "Step 2 of 3" as if
               that were the topic's place. */
            var topicPos = s.agenda && s.agenda.topicIds
                ? s.agenda.topicIds.indexOf(q2.id) : -1;
            var stepLabel = !reviewing && s.focus && s.agenda
                ? ((topicPos >= 0
                    ? "Topic " + (topicPos + 1) + " of " +
                      s.agenda.topicIds.length + " · " : "") +
                   (s.focus.stepIndex >= 0 &&
                    s.agenda.steps.length !== s.agenda.topicIds.length
                    ? "Step " + (s.focus.stepIndex + 1) + " of " +
                      s.agenda.steps.length + " · " : ""))
                : "";
            topicHtml += reviewNavHtml(s, q2.id);
            topicHtml += '<div data-room-review-deck data-reviewing="' + reviewing + '">' +
                '<p data-room-step><strong>' + esc(stepLabel) + esc(q2.label) + "</strong>" +
                (reviewing ? ' <span class="safety-hint">(local review)</span>' : "") + "</p>";
            if (s.role === "host" || s.admitted) {
                if (isMapTopic(q2.id)) {
                    topicHtml += (foreignRec
                        ? '<p class="safety-hint" ' +
                          'data-room-foreign-home tabindex="0" ' +
                          'data-ui-tooltip="Rating saves to ' +
                          'your profile on that map." ' +
                          'aria-label="From ' +
                          esc(homeMapAddress(foreignRec.skin)) +
                          ": rating saves to your profile on " +
                          'that map.">From ' +
                          esc(homeMapAddress(foreignRec.skin)) +
                          "</p>" : "") +
                        '<div data-room-canonical-widget data-topic-id="' + esc(q2.id) +
                        '" data-topic-skin="' + esc(q2.skin || roomSkin(s)) + '"></div>' +
                        (isConsoleOnly(s) ? '<p class="safety-hint" data-room-console-widget>Console view — this device is not rating. Participants rate this topic on their phones.</p>' : "");
                    topicHtml += sourcesDisclosureHtml(s, q2.id, q2.skin || roomSkin(s));
                    topicHtml += speakerBarHtml(s);
                    topicHtml += proposedTopicPanelHtml(s, q2.id);
                    topicHtml += ghostPanelHtml(s, q2.id);
                    topicHtml += groupOverlayHtml(s);
                    topicHtml += reasonPanelHtml(s, q2.id);
                    topicHtml += visualPanelHtml(s);
                } else {
                    topicHtml += '<p class="safety-hint">This step has no map topic, so there is no widget to rate.</p>';
                    topicHtml += visualPanelHtml(s);
                }
            }
            topicHtml += "</div>";
        }
        return { topicHtml: topicHtml, q2: q2,
            foreignRec: foreignRec };
    }

    /* Host-as-doorbell unmissable signal banner (m134/m135, Jason
       2026-12-27): local-voice rooms have no bot, so the host phone
       IS the doorbell. Surfaces unpicked room signals plainly at the
       very top of the host live strip with a one-tap Copy prod button
       (never names/counts on lost/pulse). Pickup is NOT proof the
       recap was spoken (2026-12-27): the lost item persists for a
       grace window after picked_up_at so the host can prod again if
       no recap is heard, then clears. Also surfaces when a non-local
       Sage has no active subscription FOR THAT SIGNAL (any-subscription
       counting hid lost cues behind e.g. a floor-only subscription),
       or an event delivery failed/was skipped (expired or
       binding-inactive after a rebind). */
    function hostSignalDoorbellBannerHtml(s) {
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return "";
        var now = Date.now();
        var db = s._doorbellState && typeof s._doorbellState === "object"
            ? s._doorbellState : null;
        var voiceScope = (s.info && s.info.voiceScope) || "local";
        var isLocalVoice = voiceScope === "local";
        var activeSubEvents = db && Array.isArray(db.activeSubscriptionEvents)
            ? db.activeSubscriptionEvents : [];
        var hasLostSub = activeSubEvents.indexOf("room.signal_lost") >= 0;
        var hasFloorSub = activeSubEvents.indexOf("room.floor_claimed") >= 0;
        var deliveries = db && Array.isArray(db.eventDeliveries)
            ? db.eventDeliveries : [];

        var deliveredIds = {};
        var maxRegainedLostSeq = 0;
        deliveries.forEach(function (d) {
            if (!d || typeof d !== "object") return;
            if (d.kind === "delivery_attempt" && d.outcome === "delivered" && d.event_id) {
                deliveredIds[String(d.event_id)] = true;
            }
            if (d.event_name === "room.signal_regained") {
                var rsq = Number(d.seq) || 0;
                if (rsq > maxRegainedLostSeq) maxRegainedLostSeq = rsq;
            }
        });

        var items = [];
        var sigParts = [];
        var hasUndeliveredEvent = false;
        var coveredLost = false;
        /* True when some item shown has no live subscription that
           would wake Sage for it: the host is the fallback then,
           whatever other subscriptions exist. */
        var uncovered = false;
        var srvLost = db && db.lostSignal && typeof db.lostSignal === "object"
            ? db.lostSignal : null;
        var srvLostPicked = !!(srvLost && srvLost.picked_up);
        var srvLostSeq = srvLost ? (Number(srvLost.seq) || 0) : 0;

        // 1. I'm lost signal (band only — never names or exact counts)
        var lostPickedAtMs = 0;
        if (srvLostPicked) {
            lostPickedAtMs = Number(srvLost.picked_up_at_ts)
                ? Number(srvLost.picked_up_at_ts) * 1000
                : (srvLost.picked_up_at
                    ? Date.parse(srvLost.picked_up_at) : 0);
            if (!lostPickedAtMs && db &&
                    Number(db.lostPickedUpSeq) === srvLostSeq) {
                lostPickedAtMs = Number(db.lostPickedUpAtClient) || 0;
            }
        }
        var lostPickedPersist = srvLostPicked && lostPickedAtMs &&
            now - lostPickedAtMs < 2 * 60 * 1000;
        if (srvLost && srvLost.cue && (!srvLostPicked || lostPickedPersist)) {
            var band = String(srvLost.band || "several");
            if (lostPickedPersist) {
                items.push("I\u2019m lost picked up by Sage (" +
                    (band === "host" ? "host" : band + " — no names") +
                    ") — spoken recap should follow now; " +
                    "prod again if you hear nothing");
                sigParts.push("lost:srv:" + srvLostSeq + ":" + band + ":picked");
                uncovered = true;
            } else {
                items.push(band === "host"
                    ? "I\u2019m lost signalled (host — recap requested)"
                    : "I\u2019m lost signalled (" + band + " — no names)");
                sigParts.push("lost:srv:" + srvLostSeq + ":" + band);
                if (!hasLostSub) uncovered = true;
            }
            coveredLost = true;
        } else if (!srvLostPicked) {
            var localLostAt = Math.max(
                Number(s._localLostAt) || 0,
                Number(s.lostCueAt) || 0,
                Number(s.hostLostCueAt) || 0);
            if (localLostAt && now - localLostAt < 10 * 60 * 1000) {
                var localBand = s._localLostBand ||
                    (s.hostLostCueAt && (!s.lostCueAt || s.hostLostCueAt >= s.lostCueAt)
                        ? "host" : "several");
                items.push(localBand === "host"
                    ? "I\u2019m lost signalled (host — recap requested)"
                    : "I\u2019m lost signalled (" + localBand + " — no names)");
                sigParts.push("lost:loc:" + (s._localLostSeq || localLostAt) + ":" + localBand);
                coveredLost = true;
                uncovered = true;
            }
        }

        // 2. Room pulse / depth signal (aggregate bands only — never names)
        var srvPulse = db && db.pulseSignal && typeof db.pulseSignal === "object"
            ? db.pulseSignal : null;
        var srvPulsePicked = !!(srvPulse && srvPulse.picked_up);
        if (srvPulse && srvPulse.cue && !srvPulsePicked) {
            items.push("Room pulse cue active (aggregate only — no names)");
            sigParts.push("pulse:srv:" + (Number(srvPulse.seq) || 1));
            uncovered = true;
        } else if (!srvPulsePicked && s.pulseCueAt &&
                now - s.pulseCueAt < 10 * 60 * 1000) {
            items.push("Room pulse cue active (aggregate only — no names)");
            sigParts.push("pulse:loc:" + (s._localPulseSeq || s.pulseCueAt));
            uncovered = true;
        }

        // 3. Floor claimed (hold-to-talk)
        var floorObj = (db && db.floor) || s.floor || null;
        if (floorObj && floorObj.holder) {
            var holder = floorObj.holder;
            var who = (holder.anonymous || holder.veiled)
                ? "anonymous participant"
                : String(holder.name || "a participant");
            items.push("Floor claimed by " + who);
            sigParts.push("floor:" + (floorObj.seq || holder.seatId || who));
            if (!hasFloorSub) uncovered = true;
        }

        // 4. Unpicked room messages / comments waiting for Sage
        var pendingCount = db ? (Number(db.pendingCommentsCount) || 0) : 0;
        if (pendingCount > 0) {
            items.push(pendingCount + (pendingCount === 1
                ? " room message waiting for Sage"
                : " room messages waiting for Sage"));
            sigParts.push("pending:" + pendingCount + ":" + (db.pendingCommentsLatestId || ""));
            uncovered = true;
        }

        // 5. Undelivered MCP Events from server event log
        deliveries.forEach(function (d) {
            if (!d || typeof d !== "object") return;
            var evName = String(d.event_name || "");
            if (!evName || evName === "room.signal_regained") return;
            var evId = String(d.event_id || "");
            if (evId && deliveredIds[evId]) return;
            /* Skipped = a subscription existed but could not be
               used (expired, or binding-inactive after a rebind
               killed it): Sage was NOT woken, same as no match. */
            var undelivered =
                (d.kind === "event_fired" && d.outcome === "no_matching_subscription") ||
                (d.kind === "delivery_attempt" && d.outcome === "failed") ||
                (d.kind === "delivery_skipped" &&
                    (d.outcome === "skipped_expired" ||
                     d.outcome === "skipped_binding_inactive"));
            if (!undelivered) return;
            var evSeq = Number(d.seq) || 0;
            if (evName === "room.signal_lost") {
                if (evSeq <= maxRegainedLostSeq || (srvLostPicked && evSeq <= srvLostSeq)) return;
                hasUndeliveredEvent = true;
                uncovered = true;
                if (!coveredLost) {
                    items.push("I\u2019m lost event fired (not delivered to Sage)");
                    sigParts.push("evt:" + (evId || evName + ":" + evSeq));
                    coveredLost = true;
                }
                return;
            }
            hasUndeliveredEvent = true;
            uncovered = true;
            if (evName === "room.advance_confirmed" || evName === "room.voice_scope_changed") {
                var label = evName === "room.advance_confirmed"
                    ? "Topic advance confirmed (Sage not auto-woken)"
                    : "Voice scope changed (Sage not auto-woken)";
                items.push(label);
                sigParts.push("evt:" + (evId || evName + ":" + evSeq));
            }
        });

        if (!items.length) return "";
        if (!isLocalVoice && !uncovered && !hasUndeliveredEvent) return "";

        var sig = sigParts.join("|");
        if (s._doorbellDismissedSig && s._doorbellDismissedSig === sig) return "";

        if (s._doorbellAlertedSig !== sig) {
            s._doorbellAlertedSig = sig;
            try {
                if (typeof navigator !== "undefined" &&
                        typeof navigator.vibrate === "function") {
                    navigator.vibrate([80, 40, 80]);
                }
            } catch (_) { /* vibrate optional */ }
        }

        var roomCode = (db && db.roomCode) || s.code || "";
        var prodText = "Check room_status for room " + (roomCode || "this room") +
            " — active signal: " + items.join("; ") + ".";
        var subLine = isLocalVoice
            ? "Local room (no bot) — you are the doorbell. Prod the Sage to check room_status."
            : (hasUndeliveredEvent
                ? "Sage client did not auto-wake for this signal. Prod the Sage to check room_status."
                : "Prod the Sage to check room_status.");

        return '<section data-room-host-signal-banner data-doorbell-sig="' + esc(sig) +
            '" role="alert" aria-live="assertive" aria-label="Signal waiting for Sage">' +
            '<p data-room-host-signal-head><span data-room-host-signal-dot aria-hidden="true"></span>' +
            '<span>Signal for Sage \u2014 prod them to check room_status</span></p>' +
            '<p data-room-host-signal-sub>' + esc(subLine) + '</p>' +
            '<ul data-room-host-signal-list>' +
            items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join("") +
            '</ul>' +
            '<div data-room-host-signal-actions>' +
            '<button type="button" class="action-btn primary" data-room-doorbell-copy data-doorbell-prod-text="' +
            esc(prodText) + '">Copy prod for Sage</button>' +
            '<button type="button" class="action-btn" data-room-doorbell-dismiss data-doorbell-sig="' +
            esc(sig) + '">Dismiss</button>' +
            '</div></section>';
    }

    function assemblePanel(s, p) {
        var identity = p.identity,
            waitingCount = p.waitingCount,
            headerHtml = p.headerHtml,
            lobbyHtml = p.lobbyHtml,
            waitingHtml = p.waitingHtml,
            pendingHtml = p.pendingHtml,
            expectedHtml = p.expectedHtml,
            rosterHtml = p.rosterHtml,
            receiptHtml = p.receiptHtml,
            leaveHtml = p.leaveHtml,
            topicHtml = p.topicHtml,
            identityHtml = p.identityHtml,
            bindingHtml = p.bindingHtml,
            shareHtml = p.shareHtml,
            nudge = p.nudge;
        var html = "";
        var doorbellBannerHtml = hostSignalDoorbellBannerHtml(s);
        if (canControlRoom(s)) {
            /* Host and Audience room controls are separate
               drawers (Jason, 2026-12-21). Host drawer: QR,
               Connect chat AI, approvals, setup, voice setup —
               top live block, defaults open; QR is part of it,
               right column, controls pack the left, no blank
               void. Audience drawer: the seat's own controls
               (roster, sharing, receipt, join voice, leave),
               same drawer guests get. A co-host on their only
               phone still rates on the main surface and gains
               no connection authority. */
            var attention = waitingCount +
                (s.pendingConfig ? 1 : 0);
            var mainPromptHtml = s.role === "host"
                ? mcpPanelHtml(s, { pointer: true }) : "";
            var facilitatorHtml = s.role === "host" ? ""
                : '<p class="safety-hint" data-room-cohost-facilitator data-ui-tooltip="Connect chat AI is host setup in Stager' +
                  (isBreakoutFacilitator(s) ? " — your subgroup prompt is on the main surface." : ".") +
                  '"><strong>Connect chat AI</strong> · host control</p>';
            /* Host controls shell gutted (Jason,
               2026-12-22): setup lives in Stager, so Session
               keeps no Host room controls section — only
               the live exceptions themselves in one compact
               strip: join code/key once (room QR lives in
               Stager only — Jason, 2026-12-22 23:48, out of
               Session), Connect chat
               status, door/cap, pending requests, breakout
               split/reconvene, live roster, voice toggle.
               No setup hint paragraph; the status lines
               already point to Stager. */
            var controlsHtml =
                '<div data-room-host-live-strip ' +
                'aria-label="Host live controls' +
                (s.role === "host" ? "" : " (co-host)") +
                (attention ? ", " + attention + " waiting" : "") +
                '">' +
                doorbellBannerHtml +
                mainPromptHtml +
                facilitatorHtml + headerHtml + waitingHtml + pendingHtml +
                /* Split into breakouts + Leave room on
                   the same line (Jason, 2026-12-23
                   12:13); one Leave home — not repeated
                   in audience row. */
                '<div class="safety-row" data-room-breakout-leave-row>' +
                breakoutHtml(s, "controls") + leaveHtml + "</div>" +
                rosterHtml +
                '<div data-room-voice-controls-block><strong data-ui-tooltip="Discord voice and LiveKit voice are separate services with separate controls. Choose one for this room.">Voice controls</strong>' + voiceHtml(s, "controls") +
                "</div></div>" +
                /* Audience controls: one row, no disclosure
                   triangle (Jason, 2026-12-22) — few enough
                   controls to sit inline. */
                /* Audience header removed (Jason, 2026-12-22):
                   controls alone on one line. */
                '<div class="safety-row" data-room-audience-controls data-room-audience-row aria-label="Audience room controls">' +
                identityDetailsHtml(identity) +
                sharingScopeHtml(s) + bringAgentHtml(s) + receiptHtml +
                voiceHtml(s, "main") +
                "</div>";
            /* Room controls first for host/co-host, QR and
               Connect chat AI inside it (Jason, 2026-12-21),
               then widget, floor and the rest.
               Guests and subgroup-only facilitators keep
               their order. Guide play-by-play assembled below
               by guidePlayByPlayHtml (10h16). */
            html = controlsHtml + topicHtml + floorHtml(s) + pulsePairHtml(s) + topicFinderHtml(s) + identityHtml +
                bindingHtml + breakoutHtml(s, "main") +
                tabletopHtml(s) +
                shareHtml + nudge;
        } else if (isBreakoutFacilitator(s)) {
            /* Subgroup facilitator who is neither host nor co-host
               still needs subgroup prompt, presentation, canonical
               filter and voice bridge — same drawer, subgroup scope. */
            var subgroupControls =
                '<div data-room-subgroup-live-strip ' +
                'aria-label="Subgroup live controls">' +
                doorbellBannerHtml +
                breakoutHtml(s, "controls") + headerHtml +
                rosterHtml + identityDetailsHtml(identity) +
                sharingScopeHtml(s) +
                receiptHtml + '<div class="safety-row">' + voiceHtml(s, "main") +
                "</div>" + leaveHtml + "</div>";
            html = topicHtml + floorHtml(s) + pulsePairHtml(s) + topicFinderHtml(s) + identityHtml +
                lobbyHtml + bindingHtml + breakoutHtml(s, "main") +
                tabletopHtml(s) +
                shareHtml + nudge + subgroupControls;
        } else {
            // Guest phone: the current widget is the page. Only the
            // participant's own controls stay out — rate, rating
            // sharing opt-in, silent nudge, leave. Room code,
            // agenda, roster and receipt wait behind one disclosure.
            if (!s.admitted) {
                var doorCap = (s.doorState && s.doorState.roomCap) ||
                    (s.info && s.info.roomCap) || {};
                var doorReason = s.waitingReason ||
                    (doorCap.full ? "room-full" : "approval");
                html = identityHtml +
                    '<div data-room-door-waiting><p class="safety-hint"><strong>' +
                    (doorReason === "room-full"
                        ? "Room full at " + esc(doorCap.cap || 5) + " — you are waiting at the door."
                        : doorReason==="guest-limit" ? "Guest places are full. The host can invite you onto the roster."
                        : doorReason==="enrollment-required" ? "This device needs verification before joining."
                        : doorReason==="named-profile-required" ? "Rejoin with a named profile."
                        : doorReason==="guest-approval" ? "Waiting: this room requires host approval for guests — the host admits you from Stager or Session."
                        : "Waiting for the host to admit you — this room has admission approval on; the host admits you from Stager or Session.") +
                    '</strong></p><p class="safety-hint">' +
                    (doorReason === "room-full"
                        ? "Nobody already in is kicked out. The host can free a slot or use a larger roster, then admit you. Room content stays hidden while you wait."
                        : "Room content stays hidden until the host admits you.") +
                    '</p><p class="safety-hint">Still waiting after a minute? This device may be running a stale cached build. ' +
                    '<button type="button" class="action-btn" data-room-waiting-refresh onclick="location.reload()">Refresh this device</button></p></div>' + leaveHtml;
            } else html = topicHtml + floorHtml(s) + pulsePairHtml(s) + topicFinderHtml(s) + identityHtml +
                lobbyHtml + bindingHtml + breakoutHtml(s, "main") + waitingHtml +
                tabletopHtml(s) + shareHtml + nudge +
                /* Audience controls: one row, no disclosure
                   triangle (Jason, 2026-12-22). */
                '<div class="safety-row" data-room-details data-room-audience-row aria-label="Audience room controls">' +
                (s.admitted ? headerHtml : "") + expectedHtml +
                identityDetailsHtml(identity) +
                sharingScopeHtml(s) + bringAgentHtml(s) +
                receiptHtml + voiceHtml(s, "main") +
                leaveHtml + "</div>";
        }
        /* Single-QR Discord prompt once, at the top, for a
           guest who joined from a Discord-selected QR —
           waiting or admitted. Host never sees it; the
           Stager Join Discord voice button stays fallback. */
        return discordQrPromptHtml(s) + html;
    }
        return {
            headerPanel: headerPanel,
            identityPanel: identityPanel,
            doorPanel: doorPanel,
            topicPanel: topicPanel,
            assemblePanel: assemblePanel
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_LIVE_PANELS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_LIVE_PANELS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
