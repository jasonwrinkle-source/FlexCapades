/* ================================================================
   10h55-sentinel-live-core.js — Session room, Phase 3 seam
   (Topic choice, join QR, renderLive, restore, boot;
   ix session cards split verbatim to 10h55a, 2026-12-22.)
   Loaded after 10h55a, before 10h in the bundle; required
   directly under Node. Bodies moved verbatim except
   renderLive's ix state reads, which go through the ix
   module's live getters.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var MCP_ROOM_URL = deps.MCP_ROOM_URL;
        var Session = deps.Session;
        var agendaElapsedSec = deps.agendaElapsedSec;
        var agendaQuestions = deps.agendaQuestions;
        var applyHostAssignment = deps.applyHostAssignment;
        var assemblePanel = deps.assemblePanel;
        var bindAgendaToRoom = deps.bindAgendaToRoom;
        var breakoutActive = deps.breakoutActive;
        var buildUi = deps.buildUi;
        var canControlRoom = deps.canControlRoom;
        var clearActiveRoom = deps.clearActiveRoom;
        var cloneJson = deps.cloneJson;
        var consentCharterPopupHtml = deps.consentCharterPopupHtml;
        var defaultShareConsent = deps.defaultShareConsent;
        var deviceEndpoint = deps.deviceEndpoint;
        var devicePack = deps.devicePack;
        var directPeer = deps.directPeer;
        var doorPanel = deps.doorPanel;
        var el = deps.el;
        var esc = deps.esc;
        var exportPub = deps.exportPub;
        var facilitatorBridgeState = deps.facilitatorBridgeState;
        var flankLabels = deps.flankLabels;
        var fmtClock = deps.fmtClock;
        var focusTopic = deps.focusTopic;
        var forwardFloorToMcp = deps.forwardFloorToMcp;
        var ghostWidgetOverlay = deps.ghostWidgetOverlay;
        var guideAgendaWasOpen = deps.guideAgendaWasOpen;
        var guidePlayByPlayHtml = deps.guidePlayByPlayHtml;
        var headerPanel = deps.headerPanel;
        var homeProfilePid = deps.homeProfilePid;
        var identityPanel = deps.identityPanel;
        var isCohost = deps.isCohost;
        var isConsoleOnly = deps.isConsoleOnly;
        var isMapTopic = deps.isMapTopic;
        var joinLink = deps.joinLink;
        var keyFromPhrase = deps.keyFromPhrase;
        var lookupRoom = deps.lookupRoom;
        var makeKeyPair = deps.makeKeyPair;
        var maybeAutoJoinFromFragment = deps.maybeAutoJoinFromFragment;
        var maybeAutoVoice = deps.maybeAutoVoice;
        var membersHtml = deps.membersHtml;
        var normalizeAgenda = deps.normalizeAgenda;
        var nudgeHtml = deps.nudgeHtml;
        var open = deps.open;
        var openPrivateCards = deps.openPrivateCards;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownGhostProposal = deps.ownGhostProposal;
        var ownReasonWeights = deps.ownReasonWeights;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var pairwiseKey = deps.pairwiseKey;
        var parseFragment = deps.parseFragment;
        var persistActiveRoom = deps.persistActiveRoom;
        var postDoorState = deps.postDoorState;
        var postJoin = deps.postJoin;
        var profileUuidFor = deps.profileUuidFor || function (pid) {
            try {
                var st = typeof window !== "undefined" && window.FlexcapadesStore;
                return st && typeof st.getProfileUuid === "function" ? st.getProfileUuid(pid) : null;
            } catch (e) { return null; }
        };
        var queueCanonicalSend = deps.queueCanonicalSend;
        var randId = deps.randId;
        var readActiveRoom = deps.readActiveRoom;
        var reasonHighlightKey = deps.reasonHighlightKey;
        var relay = deps.relay;
        var respondHtml = deps.respondHtml;
        var restoreMcpBinding = deps.restoreMcpBinding;
        var roomCapState = deps.roomCapState;
        var seatIdFor = deps.seatIdFor;
        var sendCohostIntent = deps.sendCohostIntent;
        var sendShareSnapshot = deps.sendShareSnapshot;
        var setJoinEntryOpen = deps.setJoinEntryOpen;
        var setLocalReview = deps.setLocalReview;
        var sharingHtml = deps.sharingHtml;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var sxTimers = deps.sxTimers;
        var syncOwnIdentity = deps.syncOwnIdentity;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var syncRoomStore = deps.syncRoomStore;
        var tickAgendaTimer = deps.tickAgendaTimer;
        var toggleInfluentialReason = deps.toggleInfluentialReason;
        var topicLabel = deps.topicLabel;
        var topicPanel = deps.topicPanel;
        var transcriptHtml = deps.transcriptHtml;
        var ui = deps.ui;
        var updateGhostPanel = deps.updateGhostPanel;
        var updateGroupOverlayPanel = deps.updateGroupOverlayPanel;
        var updateMcpPanel = deps.updateMcpPanel;
        var updateNudgePanel = deps.updateNudgePanel;
        var updateReasonPanel = deps.updateReasonPanel;
        var useAgenda = deps.useAgenda;
        var writeGuideSlot = deps.writeGuideSlot;

    var _ixCardsModule = (typeof require === "function")
        ? require("./10h55a-sentinel-ix-cards.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_IX_CARDS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_IX_CARDS));

        var _ixCards = _ixCardsModule.create({ MCP_ROOM_URL: MCP_ROOM_URL, Session: Session, breakoutActive: breakoutActive, deviceEndpoint: deviceEndpoint, devicePack: devicePack, directPeer: directPeer, el: el, esc: esc, forwardFloorToMcp: forwardFloorToMcp, open: open, openPrivateCards: openPrivateCards, ownBreakoutGroup: ownBreakoutGroup, pairwiseKey: pairwiseKey, randId: randId, relay: relay, status: status, ui: ui, renderLive: renderLive });
        var ixToken = _ixCards.ixToken,
            ixAuthority = _ixCards.ixAuthority,
            ixGroup = _ixCards.ixGroup,
            ixAllowed = _ixCards.ixAllowed,
            ixTransport = _ixCards.ixTransport,
            ixRequest = _ixCards.ixRequest,
            ixReset = _ixCards.ixReset,
            ixStart = _ixCards.ixStart,
            ixOffer = _ixCards.ixOffer,
            ixAccept = _ixCards.ixAccept,
            ixRefresh = _ixCards.ixRefresh,
            ixDrafts = _ixCards.ixDrafts,
            ixRestore = _ixCards.ixRestore,
            ixContent = _ixCards.ixContent,
            ixHtml = _ixCards.ixHtml,
            ixClick = _ixCards.ixClick;

    function chooseRoomTopic(topicId) {
        var s = ui.session;
        if (!s || !topicId || !isMapTopic(topicId)) return;
        if (s.role === "host") { focusTopic(topicId, { source: "host" }); return; }
        if (isCohost(s)) { sendCohostIntent("focus_topic", { topicId: topicId }); return; }
        setLocalReview(s, topicId);
        renderLive(true);
        status("Showing " + topicLabel(topicId) + " on this device. " +
            "Suggest it to the Sage to bring the room here.");
    }
    function setGuestFocus(on) {
        // A QR guest lands on the widget, not the whole Session
        // workbench: GibberWear, guide setup and every other card
        // leave the guest viewport while the room session lasts.
        if (document.body && document.body.classList) {
            document.body.classList.toggle("sx-room-guest-focus", !!on);
        }
        if (ui.root) ui.root.setAttribute("data-room-role", on ? "guest" : "");
    }
    /* m96 + m97 (Jason, 2026-12-24): Session header keeps join code +
       keyphrase in a compact disclosure triangle; expanding reveals the
       scan-to-join QR for host/co-host only (Stager keeps its own QR home). */
    function updateJoinQrTop() {
        var card = ui.root;
        if (!card) return;
        var s = ui.session;
        var canControl = !!(s && canControlRoom(s));
        card.classList.toggle("sx-room-can-control", canControl);
        var slot = card.querySelector("[data-room-session-qr]");
        if (!slot || !canControl) return;
        var imgSlot = slot.querySelector("[data-room-session-qr-img]");
        if (!imgSlot || typeof joinLink !== "function") return;
        Promise.resolve(joinLink(s)).then(function (link) {
            if (!link || ui.session !== s) return;
            var cacheKey = String(s.code || "") + "|" + String(link);
            if (imgSlot.getAttribute("data-qr-key") === cacheKey && imgSlot.querySelector("img")) return;
            imgSlot.setAttribute("data-qr-key", cacheKey);
            if (typeof window !== "undefined" && window.QRCode &&
                typeof window.QRCode.toDataURL === "function") {
                window.QRCode.toDataURL(link, { width: 200, margin: 2 }).then(function (url) {
                    if (ui.session !== s) return;
                    if (imgSlot.getAttribute("data-qr-key") !== cacheKey) return;
                    imgSlot.innerHTML = '<img alt="QR code to join this room" width="200" height="200" src="' + url + '">';
                }).catch(function () { /* code + key phrase remain visible */ });
            }
        }).catch(function () { /* code + key phrase remain visible */ });
    }
    function renderLive(force) {
        /* Hold-to-talk (Jason, 2026-12-21 23:29, facilitator
           not hearing him): re-rendering replaces the talk
           button under the finger, firing pointercancel and
           ending the hold before speech. Defer every render
           until release; endTalkHold renders then. */
        if (ui._talkHold) { ui._renderAfterTalk = true; return; }
        /* Solo private reply mode (Jason, 2026-12-27): a second
           admitted person strips Confidant/Companion at once. */
        if (ui.session && ui.session.role === "host" &&
            typeof ui._enforceSoloReplyMode === "function")
            ui._enforceSoloReplyMode();
        if (_ixCards.ixLocal && !ixAllowed(_ixCards.ixLocal.session)) ixReset(true);
        if (_ixCards.ixWaiting && (_ixCards.ixWaiting.session !== ui.session || _ixCards.ixWaiting.group !== ixGroup(_ixCards.ixWaiting.session))) _ixCards.clearIxWaiting();
        if (typeof syncRoomStore === "function") syncRoomStore("render-live");
        var card = ui.root;
        if (!card) return;
        var live = card.querySelector("[data-room-live]");
        var home = card.querySelector("[data-room-home]");
        var s = ui.session;
        if (!s) {
            setGuestFocus(false);
            updateJoinQrTop();
            live.hidden = true; home.hidden = false; ui.renderSig = "";
            setJoinEntryOpen(card, !!ui.joinEntryOpen);
            if (ui.clockTimer) { clearInterval(ui.clockTimer); ui.clockTimer = null; }
            return;
        }
        setGuestFocus(s.role !== "host");
        /* Agenda retry (Jason, 2026-12-21): binding only on
           Session-view entry meant one early failure (catalog
           or plan not ready) left the room agenda-less for the
           whole session. While host has no agenda and no live
           focus, retry quietly at most every 15s; bindAgenda
           itself no-ops when nothing is collectable. */
        if (s.role === "host" && !(s.agenda && s.agenda.topicIds.length) &&
            !ui._agendaBindBusy &&
            Date.now() - (ui._agendaBindAt || 0) > 15000) {
            ui._agendaBindAt = Date.now();
            ui._agendaBindBusy = true;
            bindAgendaToRoom({ quiet: true }).then(function () {
                ui._agendaBindBusy = false;
            }, function () { ui._agendaBindBusy = false; });
        }
        maybeAutoVoice();
        updateJoinQrTop();
        home.hidden = true;
        live.hidden = false;
        var labels = flankLabels();
        // Covers a tab that joined before this fix / profile was
        // switched to a sample mid-room: never leave an admitted
        // phone with a silently disabled widget.
        var identity = syncOwnIdentity(s);
        var pid = identity.pid;
        var visualSig = null;
        if (s.visual && s.visual.svg) {
            var visualHash = 5381;
            for (var vi = 0; vi < s.visual.svg.length; vi++) {
                visualHash = ((visualHash << 5) + visualHash +
                    s.visual.svg.charCodeAt(vi)) | 0;
            }
            visualSig = [s.visual.kind, s.visual.topicId,
                s.visual.alt, s.visual.svg.length, visualHash];
        } else if (s.visual) {
            visualSig = [s.visual.kind, s.visual.topicId];
        }
        var sig = JSON.stringify({
            privateWords: (s.whispers || []).length,
            role: s.role, cohost: isCohost(s), consoleOnly: isConsoleOnly(s),
            admitted: !!s.admitted, rejected: !!s.rejected,
            step: s.step,
            // Item 11/12: focus echo (seq/at/source churn, same
            // topic) must not remount the widget under a finger.
            focus: s.focus ? [s.focus.topicId, s.focus.skin, s.focus.stepIndex] : null,
            pendingConfig: s.pendingConfig, breakout: s.breakout, voice: s.voice,
            visual: visualSig,
            agenda: s.agenda, questions: s.questions, pid: pid,
            identity: [identity.name, identity.uuid, identity.recording, identity.reason],
            mcpBinding: ui.mcp && ui.mcp.bindingId ? ui.mcp.bindingId : null,
            timer: [s.agendaStartedAt, s.agendaPausedElapsed],
            agendaPreview: s.agendaPreview || null,
            agendaSignals: s.agendaSignals || null,
            localReview: s.localReviewTopicId || null,
            comments: (s.comments || []).length,
            roomMessages: (s.roomMessages || []).length,
            facilitatorLog: facilitatorBridgeState().log.map(
                function (e) { return [e.id, e.state]; }),
            facilitatorOn: facilitatorBridgeState().on,
            voiceErrors: [ui._facilitatorVoiceError || null,
                ui._voiceEnableError || null,
                ui._voiceJoinError || null,
                ui._providerDegrade || null],
            voiceTransport: ui._voiceTransport || null,
            discordState: ui._discordState
                ? [ui._discordState.state, ui._discordState.hearing,
                   ui._discordState.channel, ui._discordState.attempt]
                : null,
            discordInvite: ui._discordInvite
                ? ui._discordInvite.url : null,
            doorbell: [s.lostCueAt || 0, s.hostLostCueAt || 0,
                s._localLostAt || 0, s._localLostSeq || 0,
                s.pulseCueAt || 0, s._localPulseSeq || 0,
                s._doorbellDismissedSig || "",
                s._doorbellStateJson || "",
                (s.floor && s.floor.holder && s.floor.holder.seatId) || ""],
            share: s.share, veil: !!s.veil,
            waitingReason: s.waitingReason || null,
            door: s.doorState ? s.doorState.roomCap : null,
            roomCap: s.role === "host" ? roomCapState(s)
                : (s.info && s.info.roomCap) || null,
            members: Object.keys(s.members).sort().map(function (id) {
                var m = s.members[id];
                return [id, m.name, m.admitted, !!m.consoleOnly, !!m.activeSurface, isCohost(s, id),
                    m.waitingReason || null,
                    m.prereg && m.prereg.status, m.prereg && m.prereg.entryId];
            })
        });
        if (!force && sig === ui.renderSig && live.querySelector("[data-room-members]")) {
            // Rating/completion polls update the roster only; never
            // remount the widget under someone's finger.
            live.querySelector("[data-room-members]").innerHTML = membersHtml(s, labels, membersHtml.modScopeIds ? membersHtml.modScopeIds(s) : null);
            updateGroupOverlayPanel();
            updateGhostPanel();
            updateReasonPanel();
            updateNudgePanel();
            updateMcpPanel();
            if (typeof syncRoomStore === "function") syncRoomStore("render-live-fast");
            return;
        }
        ui.renderSig = sig;
        var agendaWasOpen = guideAgendaWasOpen();
        if (!live._widgetDiscWired) {
            live._widgetDiscWired = true;
            live.addEventListener("toggle", function (ev) {
                if (!ev.target || !ev.target.matches) return;
                var key = ev.target.matches("[data-room-widget-disclosure]")
                    ? "sxWidgetDisclosureOpen"
                    : ev.target.matches("[data-room-pulse-disclosure]")
                    ? "sxPulseDisclosureOpen"
                    : ev.target.matches("[data-room-facilitator-disclosure]")
                    ? "sxFacilitatorDisclosureOpen" : null;
                if (key) {
                    try { sxLocalStore().set(key, ev.target.open ? "1" : "0"); } catch (e) { /* storage unavailable: default stands */ }
                }
            }, true);
        }
        var pulseDiscEl = live.querySelector("[data-room-pulse-disclosure]");
        if (pulseDiscEl) ui._pulseDisclosureOpen = !!pulseDiscEl.open;
        var html = "";
        var playByPlayHtml = "";
        var headerHtml = "", agendaHtml = "", rosterHtml = "",
            pendingHtml = "", topicHtml = "", receiptHtml = "",
            hostHtml = "", leaveHtml = "";
        if (s.rejected) {
            html += '<p class="safety-hint">The host did not admit you to this room.</p>' +
                '<div class="safety-row"><button type="button" class="action-btn" data-room-leave>Back</button></div>';
            live.innerHTML = html;
        /* Agenda + Back/Next: one home, the play-by-play drawer
           (Jason, 2026-12-21). The agenda disclosure and the
           play-by-play were the same steps twice. */
        writeGuideSlot(playByPlayHtml);
            return;
        }
        headerHtml = headerPanel(s);
        var _identityPanel = identityPanel(s, identity, labels);
        var identityHtml = _identityPanel.identityHtml,
            bindingHtml = _identityPanel.bindingHtml,
            lobbyHtml = _identityPanel.lobbyHtml,
            expectedHtml = _identityPanel.expectedHtml;
        rosterHtml = _identityPanel.rosterHtml;
        var _doorPanel = doorPanel(s);
        var waitingHtml = _doorPanel.waitingHtml,
            waitingCount = _doorPanel.waitingCount;
        pendingHtml = _doorPanel.pendingHtml;
        var _topicPanel = topicPanel(s);
        topicHtml = _topicPanel.topicHtml;
        var q2 = _topicPanel.q2,
            foreignRec = _topicPanel.foreignRec;
        /* Silent nudge: no disclosure triangle (Jason,
           2026-12-22) — controls sit open; nudgeHtml carries
           its own heading + tooltip. */
        var nudge = nudgeHtml(s);
        var shareHtml = sharingHtml(s);
        if (!isConsoleOnly(s)) receiptHtml += '<div class="safety-row">' +
            '<button type="button" class="action-btn" data-room-own-receipt data-ui-tooltip="' +
            (identity.recording ? "Your own room-topic ratings only; unrated stays absent."
                : "Not recording — load your own profile to export a receipt.") + '"' +
            (identity.recording ? "" : " disabled") +
            ">Copy my room receipt</button></div>" +
            '<textarea data-room-receipt-fallback hidden readonly rows="6" style="width:100%" aria-label="Your room receipt for manual copy"></textarea>';
        /* No Back/Next, no Focus-topic pulldown, no Show on
           every phone, no Start agenda timer button (Jason,
           2026-12-21): Coming up rows preview locally, Focus
           room here moves the room, facilitator voice
           start/stop runs the agenda clock, Reset lives in
           Guide. hostDetailsHtml stays as the empty slot. */
        var hostDetailsHtml = "";
        {
            leaveHtml = '<div class="safety-row"><button type="button" class="action-btn" data-room-leave data-ui-tooltip="Leave only; the room persists for return.">Leave room</button></div>';
        }
        if (topicHtml) {
            var widgetOpen = true;
            try { widgetOpen = sxLocalStore().get("sxWidgetDisclosureOpen") !== "0"; } catch (e) { /* storage unavailable: default stands */ }
            /* Live bound topic: widget must not stay gone
               behind a persisted collapse while listening
               (Jason, 2026-12-22; 23:52 agenda bound but
               focus not yet landed still counts — q2 is
               the bound topic the panel resolved). */
            if (q2 && q2.id) widgetOpen = true;
            topicHtml = '<details class="sentinel-disclosure" data-room-widget-disclosure' +
                (widgetOpen ? " open" : "") +
                '><summary data-ui-tooltip="The current topic widget. Collapse it to make room; your rating is kept.">Topic widget ' +
                '<button type="button" class="action-btn" data-room-sources-toggle aria-expanded="false" ' +
                'data-ui-tooltip="Stored sources for the reasons actively being discussed; absent sources stay absent, never invented.">Sources</button></summary>' +
                topicHtml + "</details>";
        }
        html = assemblePanel(s, { identity: identity,
            waitingCount: waitingCount, headerHtml: headerHtml,
            lobbyHtml: lobbyHtml, waitingHtml: waitingHtml,
            pendingHtml: pendingHtml, hostHtml: hostHtml,
            hostDetailsHtml: hostDetailsHtml,
            expectedHtml: expectedHtml, rosterHtml: rosterHtml,
            receiptHtml: receiptHtml, leaveHtml: leaveHtml,
            topicHtml: topicHtml, identityHtml: identityHtml,
            bindingHtml: bindingHtml, shareHtml: shareHtml,
            nudge: nudge });
        playByPlayHtml = guidePlayByPlayHtml(s, agendaWasOpen);
        writeGuideSlot(playByPlayHtml);
        if (_ixCards.ixLocal) ixDrafts(card);
        var prevText = card.querySelector("[data-room-whisper-text]");
        var prevTarget = card.querySelector("[data-room-whisper-target]");
        var sameSession = live._privateOwner === s.me;
        if (sameSession) card.querySelectorAll("[data-answer-draft]").forEach(function (field) {
            var q = s.whispers.find(function (w) { return w.question && !w.mine && w.clientId === field.dataset.answerDraft; });
            if (q && !q.answered) q.draft = field.value;
        });
        live._privateOwner = s.me;
        /* Capture feed scroll BEFORE any rewrite: the
           transcript slot had no preservation at all, so
           every re-render jumped it to the top (Jason,
           2026-12-22); Respond captured after the live
           rewrite. Near-bottom pins to newest, scrolled-up
           readers keep their place. */
        function feedScrollState(el) {
            return el ? {
                top: el.scrollTop,
                nearBottom: el.scrollHeight - el.scrollTop -
                    el.clientHeight < 48
            } : null;
        }
        function restoreFeedScroll(el, state) {
            if (el) el.scrollTop =
                !state || state.nearBottom
                    ? el.scrollHeight : state.top;
        }
        var respondFeedState = feedScrollState(
            document.querySelector("[data-room-respond-history]"));
        var transcriptFeedState = feedScrollState(
            document.querySelector(
                "#gwTranscriptSlot [data-room-transcript-feed]"));
        /* User scroll holds (Jason, 2026-12-27): rewriting
           the live panel collapses its height until the
           widget remounts, so the page scroll clamps upward
           and slings a scrolled reader back to the blinking
           widget on every poll-driven render. Reserve the
           panel height through the rewrite and restore the
           reader's exact page position after mount. */
        var pageScrollX = (typeof window !== "undefined" &&
            window.scrollX) || 0;
        var pageScrollY = (typeof window !== "undefined" &&
            window.scrollY) || 0;
        var liveHeight = live.offsetHeight || 0;
        if (liveHeight && live.style) {
            live.style.minHeight = liveHeight + "px";
        }
        live.innerHTML = consentCharterPopupHtml(s) + html;
        var respondSlotEl = document.getElementById("gwRespondSlot");
        if (respondSlotEl) respondSlotEl.innerHTML = respondHtml(s) ||
            '<p class="safety-hint">Join a room and the response forms appear here.</p>';
        restoreFeedScroll(document.querySelector(
            "[data-room-respond-history]"), respondFeedState);
        var transcriptSlotEl =
            document.getElementById("gwTranscriptSlot");
        if (transcriptSlotEl) transcriptSlotEl.innerHTML =
            transcriptHtml(s) ||
            '<p class="safety-hint">Join a room and the timed transcript appears here.</p>';
        restoreFeedScroll(document.querySelector(
            "#gwTranscriptSlot [data-room-transcript-feed]"),
            transcriptFeedState);
        updateJoinQrTop();
        /* Author drag-arrange (10h12): re-apply this device's
           saved panel order/columns after every rewrite. */
        if (window.__SX_SENTINEL_ARRANGE && window.__SX_SENTINEL_ARRANGE.apply) {
            window.__SX_SENTINEL_ARRANGE.apply(live);
        }
        var nextText = card.querySelector("[data-room-whisper-text]");
        var nextTarget = card.querySelector("[data-room-whisper-target]");
        if (sameSession && prevTarget && nextTarget) nextTarget.value = prevTarget.value;
        if (sameSession && prevText && nextText && !!prevTarget === !!nextTarget) nextText.value = prevText.value;
        if (sameSession) card.querySelectorAll("[data-answer-draft]").forEach(function (field) {
            var q = s.whispers.find(function (w) { return w.question && !w.mine && w.clientId === field.dataset.answerDraft; });
            if (q && !q.answered) field.value = q.draft || "";
        });
        if (_ixCards.ixLocal) ixRestore(card);

        var widgetHost = live.querySelector("[data-room-canonical-widget]");
        if (widgetHost && q2) {
            var mounted = false;
            if (window.SX && typeof window.SX.sxMountCanonicalWidget === "function") {
                mounted = window.SX.sxMountCanonicalWidget(widgetHost, q2.id,
                    foreignRec ? homeProfilePid(foreignRec.skin) : pid, {
                    foreignTopic: foreignRec || undefined,
                    hideIdentity: true, // persistent Recording-as line sits directly above the widget
                    ghost: ghostWidgetOverlay(ownGhostProposal(q2.id)),
                    deferWrites: function () { return !!ownGhostProposal(q2.id); },
                    onProvisional: function (raw, detail) {
                        var proposal = ownGhostProposal(q2.id);
                        if (!proposal) return;
                        proposal.adjusted = { raw: raw, detail: detail };
                        updateGhostPanel();
                    },
                    onWrite: function () { queueCanonicalSend(q2.id); },
                    onRelease: function () {
                        if (!ownGhostProposal(q2.id)) queueCanonicalSend(q2.id);
                    },
                    /* Pole-tip reasons: live Steward highlight state
                       vs own influential selection, kept distinct.
                       Tap alone sends nothing; toggleInfluentialReason
                       stores privately and offers Signal Steward for
                       undiscussed picks exactly as the list did. */
                    getReasonState: function (reasonId, poleKey, flank) {
                        var cur = s.reasonHighlights[q2.id] || null;
                        var key = reasonId + "|" + flank;
                        var activeRef = null, historyRef = null, isCurrent = false;
                        (cur ? cur.reasons : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) activeRef = r;
                        });
                        (cur ? cur.historyReasons || cur.reasons : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) historyRef = r;
                        });
                        (cur ? cur.currentReasons || [] : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) isCurrent = true;
                        });
                        try { if (typeof window !== "undefined" && window.SX && window.SX.sxStats) window.SX.sxStats.reasonExposure(q2.id, reasonId, poleKey, flank, historyRef ? historyRef.state : "shown"); } catch (e) { if (typeof window !== "undefined" && window.SX) window.SX.sxErrLog("stats-hook", e); }
                        var w = ownReasonWeights(q2.id)[reasonId];
                        var proposal = ownGhostProposal(q2.id);
                        var inferred = null;
                        (proposal ? proposal.reasons : []).forEach(function (r) {
                            if (r.reasonId === reasonId && r.flank === flank) inferred = r;
                        });
                        return {
                            selected: !!(w && w.source === "manual" &&
                                Number(w.weight) > 0 && (!w.flank || w.flank === flank)),
                            inferred: !!inferred,
                            inferredIncluded: !inferred || inferred.included !== false,
                            highlightState: historyRef ? historyRef.state : null,
                            current: isCurrent,
                            highlightSeq: cur && cur.seq != null ? cur.seq : null,
                            earlier: !!historyRef && !isCurrent,
                            flash: (s._flashReasonKeys[q2.id + "|" + key] || 0) > Date.now()
                        };
                    },
                    onReasonToggle: function (ref) {
                        return toggleInfluentialReason(ref);
                    }
                });
            }
            if (!mounted) widgetHost.textContent = q2.label + " — widget library unavailable; rate from the Hot List.";
        }
        var updateClock = function () {
            var slot = document.getElementById("gwRoomAgendaSlot");
            var clock = (slot &&
                slot.querySelector("[data-room-clock]")) ||
                live.querySelector("[data-room-clock]");
            if (!clock || !s.agenda) return;
            var elapsed = agendaElapsedSec(s);
            clock.textContent = elapsed == null ? "" :
                "Agenda clock " + fmtClock(elapsed)
                + (s.agendaPausedElapsed != null ? " (paused)" : "")
                + (s.clockSource === "server" ? " · server clock"
                    : s.clockSource === "local" ? " · host-device timer (server clock unavailable)" : "");
        };
        updateClock();
        if (ui.clockTimer) clearInterval(ui.clockTimer);
        ui.clockTimer = /* raw timer: must survive bfcache/pagehide — clock: room clock, re-arms only on render/join */ setInterval(function () {
            if (ui.session !== s) { clearInterval(ui.clockTimer); ui.clockTimer = null; return; }
            updateClock();
            tickAgendaTimer();
        }, 1000);
        /* Release the height reserve once layout settles,
           restoring the reader's position if the rewrite
           moved it (see capture above). A position the
           reader chose after this render is never fought:
           restore runs before the next frame paints. */
        if (typeof window !== "undefined" &&
            typeof window.scrollTo === "function") {
            if (Math.abs((window.scrollY || 0) - pageScrollY) > 1) {
                window.scrollTo(pageScrollX, pageScrollY);
            }
            var settledY = window.scrollY || 0;
            var releaseReserve = function () {
                if (live.style) live.style.minHeight = "";
                /* Only if the reader has not moved since the
                   render: their newest scroll always wins. */
                if (Math.abs((window.scrollY || 0) -
                        settledY) <= 1 &&
                    Math.abs((window.scrollY || 0) -
                        pageScrollY) > 1 &&
                    ui.session === s) {
                    window.scrollTo(pageScrollX, pageScrollY);
                }
            };
            if (typeof requestAnimationFrame === "function") {
                requestAnimationFrame(function () {
                    requestAnimationFrame(releaseReserve);
                });
            } else {
                releaseReserve();
            }
        } else if (live.style) {
            live.style.minHeight = "";
        }

        /* Join link text removed (Jason, 2026-12-22):
           the QR encodes it; code + key phrase are the
           typed fallback. One presentation each. */
    }

    /* Refresh restore: a persisted active room rejoins itself
       at boot -- participant through the ordinary lookup+join
       path with the stored choices, host by rebuilding the host
       session on the same code/seat and re-posting door/info.
       A fresh join fragment wins over the stored record. */
    function restoreActiveRoom() {
        if (ui.session || ui.pendingJoin || ui._restoringRoom) return false;
        var frag = parseFragment();
        if (frag.room && frag.k) return false;
        var rec = readActiveRoom();
        if (!rec || !ui.root) return false;
        if (window.SX && typeof window.SX.sxOpenSentinel === "function") {
            window.SX.sxOpenSentinel();
        }
        ui._restoringRoom = true;
        if (rec.role === "host") { restoreHostRoom(rec); return true; }
        /* Refresh restore keeps the single-QR Discord prompt
           armed; dismissal memory still suppresses it. */
        ui._discordQrPrompt = rec.discordVoice ? {
            code: String(rec.code).toUpperCase(),
            url: /^https:\/\/(discord\.com|discord\.gg)\//
                .test(String(rec.discordUrl || ""))
                ? String(rec.discordUrl) : "",
            channel: String(rec.discordChannel || "")
                .slice(0, 80),
            joined: false, dismissed: false } : null;
        setJoinEntryOpen(ui.root, true);
        var codeEl = ui.root.querySelector("[data-room-code]");
        if (codeEl) codeEl.value = rec.code;
        lookupRoom(rec.code, rec.phrase, rec.rawKey, { restore: rec });
        ui._restoringRoom = false;
        return true;
    }
    function restoreHostRoom(rec) {
        var s = new Session("host");
        s.code = rec.code;
        s.name = rec.name || "Host";
        s.phrase = rec.phrase;
        /* Restored host rates as the pinned / leftmost Host profile
           (Jason, 2026-12-24 m92 + 2026-12-25): refresh must not demote
           the host computer to console-only even if viewing an archetype
           tab; console-only only when no recording profile exists.
           A persisted rec.consoleOnly (room created before any profile
           was loaded on this device/skin) must NOT block rating forever
           once a profile exists (Jason, 2026-12-26, build 1251).
           consoleOnlyExplicit reconcile (2026-12-27): an explicit
           Console-only pick is a decision, not staleness — restore
           honors it even with a profile loaded, until the person
           picks a Host profile again. */
        var hostCanRate = false;
        var hostUuid = null;
        var hostPid = null;
        var hostName = "";
        if (rec.consoleOnlyExplicit === true) {
            s.consoleOnlyExplicit = true;
        } else { /* derive from loaded profile, ignore stale rec.consoleOnly */
            try {
                var store = typeof window !== "undefined" && window.FlexcapadesStore;
                var state = typeof window !== "undefined" && window.SX && window.SX.State;
                var flags = state && typeof state.getSampleFlags === "function"
                    ? state.getSampleFlags() : null;
                var comps = state && typeof state.getComparisons === "function"
                    ? state.getComparisons() : null;
                var allMap = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
                var candIds = [];
                if (rec.profilePid && (!allMap || Object.prototype.hasOwnProperty.call(allMap, rec.profilePid))) {
                    candIds.push(rec.profilePid);
                }
                if (typeof document !== "undefined" && document.querySelectorAll) {
                    Array.prototype.forEach.call(
                        document.querySelectorAll("#profileTabs [data-profile-tab-id], #profileTabs .profile-tab-button[data-view]"),
                        function (b) {
                            var id = b.getAttribute("data-profile-tab-id") || b.getAttribute("data-view");
                            if (id && candIds.indexOf(id) < 0) candIds.push(id);
                        });
                }
                var activePid = store && typeof store.getActiveProfileId === "function"
                    ? store.getActiveProfileId() : null;
                if (activePid && candIds.indexOf(activePid) < 0) candIds.push(activePid);
                if (allMap && typeof allMap === "object") {
                    Object.keys(allMap).forEach(function (id) {
                        if (id && candIds.indexOf(id) < 0) candIds.push(id);
                    });
                }
                var fallbackPid = null;
                for (var ci = 0; ci < candIds.length; ci++) {
                    var cid = candIds[ci];
                    if (!cid || (flags && flags[cid])) continue;
                    if (comps && comps[cid] && (comps[cid].kind === "group" || comps[cid].isPseudoProfile === true)) continue;
                    var cu = profileUuidFor(cid) || null;
                    if (cu) {
                        hostUuid = cu; hostPid = cid; hostCanRate = true;
                        break;
                    }
                    if (!fallbackPid) fallbackPid = cid;
                }
                if (!hostCanRate && fallbackPid) {
                    hostPid = fallbackPid; hostUuid = null; hostCanRate = true;
                }
                if (hostCanRate && hostPid && store && typeof store.getProfileName === "function") {
                    hostName = String(store.getProfileName(hostPid) || "");
                }
            } catch (e) { hostCanRate = false; hostUuid = null; hostPid = null; }
            if (!hostCanRate && typeof ownProfileIdentity === "function") {
                var hostIdentity = ownProfileIdentity() || { recording: false };
                if (hostIdentity.recording) {
                    hostCanRate = true;
                    hostUuid = hostIdentity.uuid || null;
                    hostPid = hostIdentity.pid || null;
                    hostName = hostIdentity.name || "";
                }
            }
        }
        s.ratingParticipation = hostCanRate;
        s.profileUuid = hostCanRate ? hostUuid : null;
        s.roomProfilePid = hostCanRate ? hostPid : null;
        s.hostProfilePid = hostCanRate ? hostPid : null;
        if (hostCanRate && hostName) s.name = hostName;
        function rememberHostSeat(seatId) {
            if (!seatId || !/^host-[A-Za-z0-9-]+$/.test(seatId)) return;
            try {
                if (typeof sxLocalStore === "function") {
                    var ls = sxLocalStore();
                    var rawSeats = ls.get("sxRoomSeats");
                    var seats = rawSeats ? JSON.parse(rawSeats) : {};
                    if (!seats || typeof seats !== "object") seats = {};
                    seats[s.code + "|host"] = seatId;
                    ls.set("sxRoomSeats", JSON.stringify(seats));
                    var rawAct = ls.get("sxActiveRoom.v1");
                    var act = rawAct ? JSON.parse(rawAct) : null;
                    if (act && act.code === s.code) {
                        act.seatId = seatId;
                        ls.set("sxActiveRoom.v1", JSON.stringify(act));
                    }
                }
            } catch (e) { /* storage optional in unit tests */ }
        }
        var savedHostSeat = (rec && typeof rec.seatId === "string" &&
            /^host-[A-Za-z0-9-]+$/.test(rec.seatId)) ? rec.seatId : null;
        s.me = savedHostSeat || seatIdFor("host", s.code, hostCanRate ? { uuid: hostUuid, pid: hostPid } : null).id;
        s.hostId = s.me;
        rememberHostSeat(s.me);
        var attempt = 0;
        /* The relay has lost this room (expired, or the opening
           info/door posts never landed): the host re-registers
           the same code under the same seat — relay create by
           the same host is a heartbeat, and a gone room simply
           registers again — then re-posts info/door/join below.
           Without this, restore failed identically on every
           refresh (Jason, 2026-12-21). A code another host has
           taken since is unrecoverable: clear the stale record
           instead of looping on it. */
        function healLostRoom(lastSeen) {
            return relay({ action: "create", room: s.code,
                host: s.me }).then(function (res) {
                if (!res.ok) {
                    if (res._status === 409) {
                        throw { _roomCodeTaken: true };
                    }
                    throw res;
                }
                s.lastSeen = lastSeen || 0;
                s.info = { approval: false, distribution: "host",
                    sharing: { defaultAudience: "group",
                        maxAudience: "group",
                        scopes: ["agenda", "all"],
                        veilOverrides: true },
                    questions: [], agenda: null,
                    hostName: s.name, hostConsoleOnly: !s.ratingParticipation,
                    voiceScope: (ui._voiceTransport === "discord" ||
                        ui._voiceTransport === "livekit")
                        ? ui._voiceTransport : "local",
                    hostAssignment: { hostSeatId: s.me,
                        cohostSeatIds: [], seq: 1 } };
                s.agenda = null;
                s.questions = [];
                s.hostAssignment = cloneJson(s.info.hostAssignment);
                return null;
            });
        }
        function tryRestore() {
            attempt++;
            var restoredEnv = null;
            return keyFromPhrase(rec.phrase, s.code).then(function (key) {
                s.key = key;
                return relay({ action: "poll", room: s.code, me: s.me,
                    after: 0, door_latest: true });
            }).then(function (res) {
                if (!res.ok) {
                    if (res._status === 404) return healLostRoom(0);
                    throw res;
                }
                var infoEnvs = (res.envelopes || []).filter(function (e) {
                    return e.kind === "info";
                });
                var doorEnvs = (res.envelopes || []).filter(function (e) {
                    return e.kind === "door";
                });
                var env = infoEnvs[infoEnvs.length - 1] ||
                    doorEnvs[doorEnvs.length - 1];
                if (!env) return healLostRoom(res.last || 0);
                restoredEnv = env;
                s.lastSeen = res.last || 0;
                return open(s.key, env);
            }).then(function (info) {
                if (info) {
                    /* Self-heal host seat drift (m119): if an older
                       build persisted no seatId or drifted on refresh,
                       reclaim the live room's authoritative host-*
                       seat from info.hostAssignment or the relay-
                       authenticated info/door sender before posting
                       control envelopes. */
                    var liveHostSeat = (info.hostAssignment &&
                        typeof info.hostAssignment.hostSeatId === "string" &&
                        /^host-[A-Za-z0-9-]+$/.test(info.hostAssignment.hostSeatId))
                        ? info.hostAssignment.hostSeatId
                        : (restoredEnv && typeof restoredEnv.from === "string" &&
                            /^host-[A-Za-z0-9-]+$/.test(restoredEnv.from)
                            ? restoredEnv.from : null);
                    if (liveHostSeat && liveHostSeat !== s.me) {
                        s.me = liveHostSeat;
                        s.hostId = liveHostSeat;
                        rememberHostSeat(liveHostSeat);
                    }
                    s.info = info.door ? (s.info || {}) : info;
                    s.agenda = info.agenda ?
                        normalizeAgenda(info.agenda) : null;
                    s.questions = info.questions ||
                        agendaQuestions(s.agenda);
                    if (info.hostAssignment) {
                        applyHostAssignment(s, info.hostAssignment);
                    }
                }
                return makeKeyPair();
            }).then(function (pair) {
                s.pair = pair;
                return exportPub(pair);
            }).then(function (pub) {
                s.info = s.info || {};
                s.info.hostPub = pub;
                s.info.hostName = s.name;
                s.info.hostConsoleOnly = !s.ratingParticipation;
                s.info.questions = s.questions;
                s.info.agenda = s.agenda;
                if (!s.info.voiceScope) {
                    s.info.voiceScope = (ui._voiceTransport === "discord" ||
                        ui._voiceTransport === "livekit")
                        ? ui._voiceTransport : "local";
                }
                if (!s.info.hostAssignment) {
                    s.info.hostAssignment = s.hostAssignment || {
                        hostSeatId: s.me, cohostSeatIds: [], seq: 1
                    };
                }
                if (!s.hostAssignment) {
                    s.hostAssignment = cloneJson(s.info.hostAssignment);
                }
                s.share = defaultShareConsent();
                s.veil = false;
                s.onNewAdmitted = function () { sendShareSnapshot(s); };
                ui.session = s;
                if (typeof persistActiveRoom === "function") {
                    persistActiveRoom({ code: s.code, role: "host",
                        seatId: s.me, phrase: rec.phrase, name: s.name,
                        profilePid: s.roomProfilePid || null,
                        consoleOnly: !s.ratingParticipation,
                        consoleOnlyExplicit: !!s.consoleOnlyExplicit });
                }
                s.onChange = renderLive;
                s.onError = function (m) { status(m, true); };
                var self = s.member(s.me);
                self.name = s.name; self.admitted = true;
                self.profileUuid = s.profileUuid;
                self.consoleOnly = !s.ratingParticipation;
                self.authority = s.ratingParticipation
                    ? "unverified" : "none";
                self.share = cloneJson(s.share); self.veil = false;
                syncRoomCapInfo(s);
                if (typeof syncRoomStore === "function") syncRoomStore("restore-host");
                s.startPolling();
                return s.post("info", s.info)
                    .catch(function () { return null; });
            }).then(function () {
                return postDoorState(s)
                    .catch(function () { return null; });
            }).then(function () {
                return postJoin(s, {})
                    .catch(function () { return null; });
            }).then(function () {
                ui._restoringRoom = false;
                restoreMcpBinding();
                renderLive();
                status("Room " + s.code +
                    " restored after refresh — you are hosting again. " +
                    (s.ratingParticipation
                        ? "You rate as " + s.name + " on this device."
                        : "This host device is console only — choose a Host profile in Stager to rate here."));
            }).catch(function (err) {
                if (err && err._roomCodeTaken) {
                    ui._restoringRoom = false;
                    clearActiveRoom();
                    status("Your previous room code is in use by " +
                        "another host now — start a new room to " +
                        "continue.", true);
                    return;
                }
                /* Transient relay trouble retries here, in-page,
                   instead of sending the user through a refresh
                   that hits the same failure. The record is kept
                   either way (Jason, 2026-12-21): it expires in
                   7 days and Leave clears it. */
                if (attempt < 4) {
                    status("Restoring your room " + s.code +
                        "… retrying.");
                    return new Promise(function (resolve) {
                        sxTimers().setTimeout(resolve,
                            1500 * attempt);
                    }).then(tryRestore);
                }
                ui._restoringRoom = false;
                status("Your previous room could not be restored " +
                    "— start or join a room to continue. The saved " +
                    "room record is kept, so reopening this page " +
                    "tries again.", true);
            });
        }
        tryRestore();
    }

    /* ---------- boot ---------- */
    function boot() {
        buildUi();
        restoreActiveRoom();
        /* Agenda by default (Jason, 2026-12-18): entering Session
           auto-binds the Setter/Scribe plan as the room agenda —
           no Open-plan or Bind button. Quiet when no plan exists;
           never replaces an agenda already live on a topic. */
        var safetyEl = document.getElementById("safetyDialog");
        if (safetyEl && typeof MutationObserver === "function") {
            new MutationObserver(function () {
                if (!safetyEl.hasAttribute("open")) return;
                if (!ui.root) buildUi();
                if (!ui.root) return;
                if (!ui.session) restoreActiveRoom();
                if (ui.session && ui.session.role === "host") bindAgendaToRoom({ quiet: true });
                else if (!ui.session) useAgenda(ui.root, { quiet: true });
            }).observe(safetyEl, { attributes: true, attributeFilter: ["open"] });
        }
        // A QR scan while the app is already open on this device
        // changes only the fragment; enter the room the same way.
        window.addEventListener("hashchange", function () {
            if (!ui.root) buildUi();
            maybeAutoJoinFromFragment();
        });
        // The Session view may be built after this module loads.
        if (!document.getElementById("sxSentinelRoom")) {
            var tries = 0;
            var iv = /* raw timer: must survive bfcache/pagehide — boot poll: build sentinel UI */ setInterval(function () {
                buildUi();
                if (!ui.session) restoreActiveRoom();
                if (document.getElementById("sxSentinelRoom") || ++tries > 40) clearInterval(iv);
            }, 500);
        }
    }


        var ixLocal = _ixCards.ixLocal, ixWaiting = _ixCards.ixWaiting;
        return {
            ixLocal: ixLocal, ixWaiting: ixWaiting, ixToken: ixToken,
            ixAuthority: ixAuthority, ixGroup: ixGroup, ixAllowed: ixAllowed,
            ixTransport: ixTransport, ixRequest: ixRequest, ixReset: ixReset,
            ixStart: ixStart, ixOffer: ixOffer, ixAccept: ixAccept,
            ixRefresh: ixRefresh, ixDrafts: ixDrafts, ixRestore: ixRestore,
            ixContent: ixContent, ixHtml: ixHtml, ixClick: ixClick,
            chooseRoomTopic: chooseRoomTopic, setGuestFocus: setGuestFocus, updateJoinQrTop: updateJoinQrTop,
            renderLive: renderLive, restoreActiveRoom: restoreActiveRoom, restoreHostRoom: restoreHostRoom,
            boot: boot
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_LIVE_CORE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_LIVE_CORE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
