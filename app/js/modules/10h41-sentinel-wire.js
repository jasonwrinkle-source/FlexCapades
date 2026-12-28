/* ================================================================
   10h41-sentinel-wire.js — Session room, Phase 3 seam
   (Room UI wiring (wire), 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var REVIEW_LONG_PRESS_MS = deps.REVIEW_LONG_PRESS_MS;
        var addCarrybackTheme = deps.addCarrybackTheme;
        var advance = deps.advance;
        var advanceDecisionStage = deps.advanceDecisionStage;
        var allowPendingConfig = deps.allowPendingConfig;
        var applyReviewNavGesture = deps.applyReviewNavGesture;
        var breakoutDecisionChanged = deps.breakoutDecisionChanged;
        var canControlRoom = deps.canControlRoom;
        var cancelFollowup = deps.cancelFollowup;
        var classifyPress = deps.classifyPress;
        var clearPulse = deps.clearPulse;
        var closeMcpBindingServer = deps.closeMcpBindingServer;
        var confirmGhost = deps.confirmGhost;
        var confirmJoin = deps.confirmJoin;
        var confirmPreregBinding = deps.confirmPreregBinding;
        var convRecord = deps.convRecord;
        var copyCanonicalPacket = deps.copyCanonicalPacket;
        var copyMcpPrompt = deps.copyMcpPrompt;
        var copyOwnReceipt = deps.copyOwnReceipt;
        var decodeRoomQrPhoto = deps.decodeRoomQrPhoto;
        var disableVoice = deps.disableVoice;
        var dismissGhost = deps.dismissGhost;
        var displayNameOverride = deps.displayNameOverride;
        var displayedTopicId = deps.displayedTopicId;
        var el = deps.el;
        var enableVoice = deps.enableVoice;
        var endPairVoice = deps.endPairVoice;
        var endPrivateHelp = deps.endPrivateHelp;
        var forgetVoiceHostKey = deps.forgetVoiceHostKey;
        var handleAgendaControlClick = deps.handleAgendaControlClick;
        var handleFloorIntent = deps.handleFloorIntent;
        var holdTalkVoice = deps.holdTalkVoice;
        var hostAssignmentOf = deps.hostAssignmentOf;
        var inviteRosterMember = deps.inviteRosterMember;
        var isCohost = deps.isCohost;
        var isPersonRecipient = deps.isPersonRecipient;
        var ixClick = deps.ixClick;
        var leaveRoom = deps.leaveRoom;
        var lookupRoom = deps.lookupRoom;
        var markSteelman = deps.markSteelman;
        var mcpPost = deps.mcpPost;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var offerCanonicalCandidates = deps.offerCanonicalCandidates;
        var openMessageTo = deps.openMessageTo;
        var pauseCommandOf = deps.pauseCommandOf;
        var privateMixDispatch = deps.privateMixDispatch;
        var promoteCurrentProposedTopic = deps.promoteCurrentProposedTopic;
        var proposeDecision = deps.proposeDecision;
        var queueFlowQuestion = deps.queueFlowQuestion;
        var randId = deps.randId;
        var reconveneBreakout = deps.reconveneBreakout;
        var recordCommitment = deps.recordCommitment;
        var recordFollowupReturn = deps.recordFollowupReturn;
        var refreshExpectedGroupToRoom = deps.refreshExpectedGroupToRoom;
        var refreshJoinProfilePicker = deps.refreshJoinProfilePicker;
        var rejectMember = deps.rejectMember;
        var rejectPendingConfig = deps.rejectPendingConfig;
        var releaseTalkVoice = deps.releaseTalkVoice;
        var rememberJoinProfilePid = deps.rememberJoinProfilePid;
        var removeRoomPerson = deps.removeRoomPerson;
        var renderLive = deps.renderLive;
        var resolveSyncConflict = deps.resolveSyncConflict;
        var respondPrivacyText = deps.respondPrivacyText;
        var rollDigital = deps.rollDigital;
        var roomDisplayNameFor = deps.roomDisplayNameFor;
        var scheduleFollowup = deps.scheduleFollowup;
        var selectedJoinProfile = deps.selectedJoinProfile;
        var sendCohostIntent = deps.sendCohostIntent;
        var sendDecisionInput = deps.sendDecisionInput;
        var sendFlow = deps.sendFlow;
        var sendLostSignal = deps.sendLostSignal;
        var sendMarker = deps.sendMarker;
        var sendNudge = deps.sendNudge;
        var sendPauseRequest = deps.sendPauseRequest;
        var sendPrivateAsk = deps.sendPrivateAsk;
        var sendPrivateCatchup = deps.sendPrivateCatchup;
        var sendRepairSignal = deps.sendRepairSignal;
        var sendRoomComment = deps.sendRoomComment;
        var sendTabletopResponse = deps.sendTabletopResponse;
        var sendWhisper = deps.sendWhisper;
        var sendWholeRoomMessage = deps.sendWholeRoomMessage;
        var setDepth = deps.setDepth;
        var setFacilitatorMode = deps.setFacilitatorMode;
        var setHostAssignment = deps.setHostAssignment;
        var setPrivateMixMode = deps.setPrivateMixMode;
        var setPulse = deps.setPulse;
        var setRatingParticipation = deps.setRatingParticipation;
        var setShareHeat = deps.setShareHeat;
        var setSharing = deps.setSharing;
        var setSplitSettings = deps.setSplitSettings;
        var setVoiceRemember = deps.setVoiceRemember;
        var setupVoice = deps.setupVoice;
        var setVoiceTransport = deps.setVoiceTransport;
        var setDiscordVoiceChoice = deps.setDiscordVoiceChoice;
        var setDiscordChannelChoice = deps.setDiscordChannelChoice;
        var setLivekitVoiceChoice = deps.setLivekitVoiceChoice;
        var shareCarrybackThemes = deps.shareCarrybackThemes;
        var signalUndiscussedReasons = deps.signalUndiscussedReasons;
        var startBreakout = deps.startBreakout;
        var moveBreakoutSeat = deps.moveBreakoutSeat;
        var startPairVoice = deps.startPairVoice;
        var startRoomQrScan = deps.startRoomQrScan;
        var status = deps.status;
        var stepLocalReview = deps.stepLocalReview;
        var stopMcpBinding = deps.stopMcpBinding;
        var stopRoomQrScan = deps.stopRoomQrScan;
        var sxLocalStore = deps.sxLocalStore;
        var sxTimers = deps.sxTimers;
        var syncJoinNameFromPicker = deps.syncJoinNameFromPicker;
        var tapFloor = deps.tapFloor;
        var toggleFacilitatorBridge = deps.toggleFacilitatorBridge;
        var toggleInfluentialReason = deps.toggleInfluentialReason;
        var togglePrivateHelp = deps.togglePrivateHelp;
        var toggleVoice = deps.toggleVoice;
        var toggleVoiceMute = deps.toggleVoiceMute;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var updateReasonPanel = deps.updateReasonPanel;
        var useRoomWindow = deps.useRoomWindow;
        var verifyRoomWindow = deps.verifyRoomWindow;
        var vetoCurrentProposedTopic = deps.vetoCurrentProposedTopic;
        var voiceChannelScope = deps.voiceChannelScope;
        var voiceConsentVanillaOk = deps.voiceConsentVanillaOk;

    function wire(card, labels) {
        card.querySelector("[data-room-name]").addEventListener("input", function (ev) {
            /* Typing is the explicit override; clearing the field
               hands the name back to the derived default. */
            if (String(ev.target.value || "").trim()) {
                ev.target.setAttribute("data-room-name-explicit", "1");
            } else {
                ev.target.removeAttribute("data-room-name-explicit");
                syncJoinNameFromPicker(card);
            }
        });
        var joinSel = card.querySelector("[data-room-join-profile]");
        ["focus", "pointerdown"].forEach(function (evt) {
            joinSel.addEventListener(evt, function () {
                refreshJoinProfilePicker(card);
            });
        });
        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) refreshJoinProfilePicker(card);
        });
        window.addEventListener("focus", function () {
            refreshJoinProfilePicker(card);
        });
        /* Profiles may finish loading/restoring after the join
           box rendered; watch the tab strip and refresh the
           picker live instead of leaving guest as the only
           door until some focus event (Jason, 2026-12-19). */
        try {
            var tabStrip = document.getElementById("profileTabs");
            if (tabStrip && typeof MutationObserver === "function") {
                var tabTimer = null;
                new MutationObserver(function () {
                    if (tabTimer) return;
                    tabTimer = sxTimers().setTimeout(function () {
                        tabTimer = null;
                        refreshJoinProfilePicker(card);
                    }, 150);
                }).observe(tabStrip, { childList: true, subtree: true });
            }
        } catch (e) { /* focus refresh still covers it */ }
        card.querySelector("[data-room-join-profile]").addEventListener("change", function (ev) {
            var sel = ev.target;
            if (sel.value === "__new__") {
                sel.setAttribute("data-guest-explicit", "1");
                var nameInput = card.querySelector("[data-room-name]");
                /* A derived default is not a typed guest name. */
                if (nameInput && !displayNameOverride(card)) nameInput.value = "";
                if (nameInput) nameInput.placeholder = "Your name";
            } else {
                sel.removeAttribute("data-guest-explicit");
                rememberJoinProfilePid(sel.value);
            }
            syncJoinNameFromPicker(card);
            var preview = card.querySelector("[data-room-join-preview]");
            if (preview) {
                var picked = selectedJoinProfile(card);
                preview.innerHTML = picked.pid
                    ? "You will join, record, and comment as <strong>" +
                      esc(roomDisplayNameFor(picked.name, displayNameOverride(card))) +
                      "</strong> (profile " + esc(picked.name) +
                      "). Change Join as profile above if that is not you. "
                    : "Joining as a guest creates a new profile on this device under your name above. ";
            }
        });
        card.querySelector("[data-room-qr-scan]").addEventListener("click", function () {
            startRoomQrScan(card);
        });
        /* Enter sends, Shift+Enter newline in Respond
           compose fields (Jason, 2026-12-23 00:26).
           IME composition Enter confirms the candidate,
           never sends. Moment because-text has three
           marker choices, so Enter there only moves
           focus to them — it cannot choose for you. */
        card.addEventListener("keydown", function (ev) {
            if (!ev.target || !ev.target.matches) return;
            if (ev.key !== "Enter" || ev.shiftKey ||
                    ev.isComposing || ev.keyCode === 229)
                return;
            var sendSel =
                ev.target.matches("[data-room-facilitator-text]")
                    ? "[data-room-send-message]"
                : ev.target.matches("[data-flow-commitment-text]")
                    ? "[data-flow-record-commitment]"
                : ev.target.matches("[data-carryback-text]")
                    ? "[data-carryback-add]"
                : ev.target.matches("[data-decision-input-text]")
                    ? "[data-decision-input-send]"
                : null;
            if (sendSel) {
                var btn = card.querySelector(sendSel);
                if (btn && !btn.disabled) {
                    ev.preventDefault();
                    btn.click();
                }
                return;
            }
            if (ev.target.matches("[data-conv-changed-text]")) {
                var first = card.querySelector(
                    "[data-conv-changed]");
                if (first) {
                    ev.preventDefault();
                    first.focus();
                }
            }
        });
        card.addEventListener("input", function (ev) {
            if (!ev.target || !ev.target.matches) return;
            if (ev.target.matches("[data-carryback-text]") && ui.session) {
                ui.session._carrybackDraft = ev.target.value;
            }
            /* LiveKit setup draft: keep typed values across
               re-renders/tab changes (memory only). */
            var lkField = ev.target.matches("[data-room-voice-lk-url]")
                ? "url" : ev.target.matches("[data-room-voice-lk-key]")
                ? "key" : ev.target.matches("[data-room-voice-lk-secret]")
                ? "secret" : ev.target.matches("[data-room-voice-key]")
                ? "hostKey" : null;
            if (lkField) {
                if (!ui._lkSetupDraft)
                    ui._lkSetupDraft = { open: false, url: "",
                        key: "", secret: "", hostKey: null };
                ui._lkSetupDraft[lkField] = ev.target.value;
                if (lkField !== "hostKey")
                    ui._lkSetupDraft.open = true;
            }
        });
        card.addEventListener("toggle", function (ev) {
            if (ev.target && ev.target.matches &&
                ev.target.matches("[data-room-voice-lk-setup]")) {
                if (!ui._lkSetupDraft)
                    ui._lkSetupDraft = { open: false, url: "",
                        key: "", secret: "", hostKey: null };
                ui._lkSetupDraft.open = !!ev.target.open;
            }
            if (ev.target && ev.target.matches &&
                ev.target.matches("[data-room-facilitator-disclosure]")) {
                try { sxLocalStore().set("sxFacilitatorDisclosureOpen",
                    ev.target.open ? "1" : "0"); } catch (e) { /* storage unavailable */ }
            }
        }, true);
        /* Morphing copy button, shared role-aware path
           (Jason, 2026-12-22): host copies the facilitator
           prompt (copyMcpPrompt, which opens Session only
           on a successful copy); audience copies the
           personal-agent invite and likewise lands on
           Session only when the copy succeeds. Blocked
           clipboard: manual fallback shows in place and
           nothing switches away from it. */
        function switchToSessionView() {
            var nav = document.querySelector(
                '[data-view-target="safety"]');
            if (nav && nav.getAttribute("aria-checked") !==
                    "true") nav.click();
        }
        function copyAgentPrompt(role, root, btn) {
            /* Participant-AI join removed (Jason,
               2026-12-27 01:30): host copies the one Sage
               prompt; audience personal-agent invites are
               gone. Participant AIs stay outside the main
               room; breakout subgroup Sages are separate. */
            return copyMcpPrompt(root, btn);
        }
        /* Stager Connect chat AI (Jason, 2026-12-22):
           host setup buttons render in Stager, outside
           this card, so clicks are document-delegated
           and scoped to the Stager slot. Same copy/stop
           paths the in-card buttons used; the slot is
           passed as the card so the manual-copy fallback
           box is the Stager one. Session keeps only the
           live status line. */
        if (!ui._stagerConnectWired) {
            ui._stagerConnectWired = true;
            document.addEventListener("click", function (ev) {
                var t = ev.target;
                if (!t || !t.closest) return;
                var slot = t.closest(
                    "[data-group-connect-ai]");
                if (!slot) return;
                var copyBtn = t.closest(
                    "[data-room-mcp-copy]," +
                    "[data-room-interview-me]");
                if (copyBtn) {
                    copyAgentPrompt("host", slot, copyBtn);
                    return;
                }
                if (t.closest("[data-room-mcp-stop]")) {
                    /* Item 28: Disconnect AI revokes only the
                       facilitator; room + code stay. Never close. */
                    if (window.SX && window.SX.SX_DISCONNECT_FACILITATOR)
                        window.SX.SX_DISCONNECT_FACILITATOR();
                }
            });
        }
        /* Stager People full-roster moderation (Jason,
           2026-12-22 22:16): the same moderation
           actions Session's scoped list uses, rendered
           in Stager outside this card, so clicks and
           the co-host checkbox are document-delegated
           and scoped to the presence slot. No new
           powers; Session keeps urgent/recent only. */
        if (!ui._stagerPeopleWired) {
            ui._stagerPeopleWired = true;
            document.addEventListener("click", function (ev) {
                var t = ev.target;
                if (!t || !t.closest || !ui.session) return;
                if (!t.closest("[data-group-live-presence]")) return;
                var btn;
                if ((btn = t.closest("[data-room-reject]"))) {
                    rejectMember(btn.getAttribute("data-room-reject"));
                } else if ((btn = t.closest("[data-room-enroll-device]"))) {
                    if (ui.session.role === "host")
                        ui.session.enrollMemberDevice(
                            btn.getAttribute("data-room-enroll-device"));
                } else if ((btn = t.closest("[data-room-invite-roster]"))) {
                    if (!inviteRosterMember(ui.session,
                            btn.getAttribute("data-room-invite-roster")))
                        status("Could not add that profile to this roster.", true);
                    renderLive(true);
                } else if ((btn = t.closest("[data-room-mod-mute]"))) {
                    var muteId = btn.getAttribute("data-room-mod-mute");
                    if (ui.session.floor && ui.session.floor.holder &&
                        ui.session.floor.holder.id === muteId)
                        handleFloorIntent("release", muteId);
                    sendWhisper(muteId, "\uD83D\uDD07 Muted by the moderator — your microphone is off. You can unmute yourself.", false);
                } else if ((btn = t.closest("[data-room-mod-nudge]"))) {
                    var parts = String(btn.getAttribute(
                        "data-room-mod-nudge") || "").split("|");
                    sendWhisper(parts[0], parts.slice(1).join("|"), false);
                    status("Silent nudge sent — only they see it.");
                } else if ((btn = t.closest("[data-room-followup-speaker]"))) {
                    openMessageTo(ui.session,
                        btn.getAttribute("data-room-followup-speaker"));
                    var nav = document.querySelector(
                        '[data-view-target="safety"]');
                    if (nav && nav.getAttribute("aria-checked") !== "true")
                        nav.click();
                }
            });
            document.addEventListener("change", function (ev) {
                var t = ev.target;
                if (!t || !t.closest || !ui.session) return;
                if (!t.closest("[data-group-live-presence]")) return;
                if (t.matches && t.matches("[data-room-cohost]")) {
                    var seatId = t.getAttribute("data-room-cohost");
                    var ids = hostAssignmentOf(ui.session).cohostSeatIds
                        .filter(function (id) { return id !== seatId; });
                    if (t.checked) ids.push(seatId);
                    setHostAssignment(ids);
                }
            });
        }
        /* Stager voice setup (Jason, 2026-12-22): setup,
           voice selectors, and Steward brain/BYOK render in
           Stager, outside this card, so their handlers are
           document-delegated and scoped to the Stager slot.
           BYOK management opens the shared ai-keys dialog
           Setter/Scribe use — one key store, no duplicate.
           Pickers/brain save on this device pre-room;
           Save/Enable LiveKit need a started host room. */
        if (!ui._stagerVoiceWired) {
            ui._stagerVoiceWired = true;
            var stagerRoot = function (ev) {
                return ev.target && ev.target.closest
                    ? ev.target.closest(
                        "[data-group-voice-setup]") : null;
            };
            var stagerStatus = function (msg) {
                status(msg);
                var el = document.querySelector(
                    "[data-group-status]");
                if (el) el.textContent = msg;
            };
            var stagerRerender = function (root) {
                var api = window.SX &&
                    window.SX.sxSentinelRoom;
                if (!root || !api || !api.voiceSetupHtml)
                    return;
                var sess = ui.session;
                var host = sess && sess.role === "host"
                    ? sess : null;
                var lost = !!(host &&
                    api.voiceHostSessionLost &&
                    api.voiceHostSessionLost(host,
                        api.normalizeVoiceDescriptor &&
                        api.normalizeVoiceDescriptor(
                            host.voice)));
                root.innerHTML = api.voiceSetupHtml(lost,
                    !!(host && host.voice && !lost), "",
                    sess || host, !!host, { stager: true });
            };
            document.addEventListener("input", function (ev) {
                if (!stagerRoot(ev) || !ev.target.matches)
                    return;
                var f = ev.target.matches(
                        "[data-room-voice-lk-url]") ? "url"
                    : ev.target.matches(
                        "[data-room-voice-lk-key]") ? "key"
                    : ev.target.matches(
                        "[data-room-voice-lk-secret]")
                        ? "secret"
                    : ev.target.matches("[data-room-voice-key]")
                        ? "hostKey" : null;
                if (!f) return;
                if (!ui._lkSetupDraft)
                    ui._lkSetupDraft = { open: false, url: "",
                        key: "", secret: "", hostKey: null };
                ui._lkSetupDraft[f] = ev.target.value;
                if (f !== "hostKey")
                    ui._lkSetupDraft.open = true;
            });
            document.addEventListener("toggle", function (ev) {
                if (!stagerRoot(ev) || !ev.target.matches ||
                        !ev.target.matches(
                            "[data-room-voice-lk-setup]"))
                    return;
                if (!ui._lkSetupDraft)
                    ui._lkSetupDraft = { open: false, url: "",
                        key: "", secret: "", hostKey: null };
                ui._lkSetupDraft.open = !!ev.target.open;
            }, true);
            document.addEventListener("click", function (ev) {
                var root = stagerRoot(ev);
                var t = ev.target;
                if (!root || !t || !t.matches) return;
                if (t.matches("[data-room-steward-byok-manage]")) {
                    var byokCur = parseStewardByok(
                        stewardModelChoice());
                    var provSel = document.getElementById(
                        "aiKeyProvider");
                    if (provSel && byokCur)
                        provSel.value = byokCur.provider;
                    ui._stewardByokBroker = null;
                    if (window.SX.sxOpenAiKeyDialog)
                        window.SX.sxOpenAiKeyDialog();
                    return;
                }
                if (t.matches("[data-room-voice-transport]")) {
                    ev.preventDefault();
                    setVoiceTransport(t.getAttribute(
                        "data-room-voice-transport"));
                    stagerRerender(root);
                    return;
                }
                if (t.matches("[data-room-voice-enable]")) {
                    ev.preventDefault();
                    if (!ui.session ||
                            ui.session.role !== "host") {
                        stagerStatus("Start the room first — " +
                            "then Enable LiveKit voice here.");
                        return;
                    }
                    ui._voiceOptOutRoom = null;
                    enableVoice(root);
                    return;
                }
                if (t.matches(
                        "[data-room-voice-setup-submit]")) {
                    if (!ui.session ||
                            ui.session.role !== "host") {
                        stagerStatus("Start the room first — " +
                            "then Save LiveKit here. Your " +
                            "typed details stay in this form.");
                        return;
                    }
                    setupVoice(root);
                    return;
                }
                if (t.matches("[data-room-voice-reveal]")) {
                    var which = t.getAttribute(
                        "data-room-voice-reveal");
                    if (!ui._voiceReveal)
                        ui._voiceReveal = {};
                    ui._voiceReveal[which] =
                        !ui._voiceReveal[which];
                    var field = root.querySelector(
                        which === "host"
                            ? "[data-room-voice-key]"
                            : "[data-room-voice-lk-secret]");
                    if (field) {
                        if (which === "host")
                            field.style.webkitTextSecurity =
                                ui._voiceReveal[which]
                                    ? "none" : "disc";
                        else field.type =
                            ui._voiceReveal[which]
                                ? "text" : "password";
                        field.focus();
                    }
                    t.setAttribute("aria-pressed",
                        ui._voiceReveal[which]
                            ? "true" : "false");
                    return;
                }
                if (t.matches("[data-room-voice-key-copy]")) {
                    var out = root.querySelector(
                        "[data-room-voice-key-out]");
                    if (out && out.value &&
                            navigator.clipboard) {
                        navigator.clipboard.writeText(
                            out.value).then(function () {
                            stagerStatus("Host voice key " +
                                "copied. Save it in your " +
                                "password manager.");
                        }).catch(function () {
                            out.select(); });
                    } else if (out) out.select();
                    return;
                }
                if (t.matches("[data-room-voice-key-forget]")) {
                    forgetVoiceHostKey();
                    if (ui._lkSetupDraft)
                        ui._lkSetupDraft.hostKey = "";
                    var keyInput = root.querySelector(
                        "[data-room-voice-key]");
                    if (keyInput) keyInput.value = "";
                    var rememberBox = root.querySelector(
                        "[data-room-voice-remember]");
                    if (rememberBox)
                        rememberBox.checked = false;
                    stagerStatus("Host voice key forgotten " +
                        "on this device.");
                    return;
                }
            });
            document.addEventListener("change", function (ev) {
                var root = stagerRoot(ev);
                var t = ev.target;
                if (!root || !t || !t.matches) return;
                if (t.matches("[data-room-discord-channel]")) {
                    if (typeof setDiscordChannelChoice === "function")
                        setDiscordChannelChoice(t.value, ui.session);
                    var chanLabel = t.options && t.selectedIndex >= 0
                        ? t.options[t.selectedIndex].text : t.value;
                    stagerStatus("Discord room: " + chanLabel +
                        " — bot will join there.");
                    return;
                }
                if (t.matches("[data-room-discord-voice]")) {
                    var role = t.getAttribute(
                        "data-room-discord-voice");
                    setDiscordVoiceChoice(role, t.value);
                    stagerStatus((role === "steward"
                        ? "Steward" : "Sage") +
                        " Discord voice: " +
                        t.options[t.selectedIndex].text +
                        " — next spoken line.");
                    return;
                }
                if (t.matches("[data-room-livekit-voice]")) {
                    var lkRole = t.getAttribute(
                        "data-room-livekit-voice");
                    setLivekitVoiceChoice(lkRole, t.value);
                    stagerStatus((lkRole === "steward"
                        ? "Steward" : "Sage") +
                        " LiveKit voice: " +
                        t.options[t.selectedIndex].text +
                        " — next spoken line.");
                    return;
                }
                if (t.matches("[data-room-steward-model]")) {
                    if (t.value === "__custom__") {
                        if (!parseStewardByok(
                                stewardModelChoice())) {
                            var rem = rememberedStewardByok();
                            if (rem) {
                                setStewardModelChoice(
                                    stewardByokChoice(
                                        rem.provider,
                                        rem.model));
                            } else {
                                var core =
                                    window.SX.sxAiByokCore;
                                var prov = "gemini";
                                try {
                                    var saved = sxLocalStore()
                                        .get("sx_ai_provider");
                                    if (saved && core &&
                                            core.isKnownProvider(
                                                saved))
                                        prov = saved;
                                } catch (e) { /* default */ }
                                setStewardModelChoice(
                                    stewardByokChoice(prov,
                                        core.defaultModelFor(
                                            prov)));
                            }
                        }
                        stagerStatus("BYOK brain: pick " +
                            "provider and model — generation " +
                            "uses your shared ai-keys broker " +
                            "keys (same as Setter/Scribe).");
                    } else {
                        setStewardModelChoice(t.value);
                        stagerStatus("Steward brain: " +
                            (t.value || "worker default") +
                            " — applies to the next reply.");
                    }
                    stagerRerender(root);
                    return;
                }
                if (t.matches(
                        "[data-room-steward-byok-provider]") ||
                        t.matches(
                        "[data-room-steward-byok-model]")) {
                    var wrap = t.closest(
                        "[data-room-steward-model-wrap]");
                    var provEl = wrap && wrap.querySelector(
                        "[data-room-steward-byok-provider]");
                    var modEl = wrap && wrap.querySelector(
                        "[data-room-steward-byok-model]");
                    var core1 = window.SX.sxAiByokCore;
                    var prov1 = provEl ? provEl.value
                        : "anthropic";
                    var mod1 = t.matches(
                        "[data-room-steward-byok-model]")
                        ? t.value
                        : core1.defaultModelFor(prov1);
                    setStewardModelChoice(
                        stewardByokChoice(prov1, mod1));
                    stagerStatus("Steward brain: BYOK " +
                        prov1 + " " + mod1 +
                        " via shared ai-keys broker — " +
                        "next reply.");
                    stagerRerender(root);
                    return;
                }
                if (t.matches("[data-room-voice-remember]")) {
                    var voiceKeyInput = root.querySelector(
                        "[data-room-voice-key]");
                    setVoiceRemember(!!t.checked,
                        voiceKeyInput
                            ? voiceKeyInput.value.trim() : "");
                    stagerStatus(t.checked
                        ? "Host voice key will be remembered " +
                          "on this device."
                        : "Host voice key removed from " +
                          "this device.");
                    return;
                }
            });
        }
        var agendaSlotEl = document.getElementById("gwRoomAgendaSlot");
        if (agendaSlotEl && !agendaSlotEl._sxWired) {
            agendaSlotEl._sxWired = true;
            agendaSlotEl.addEventListener("click", function (ev) {
                var t = ev.target;
                if (!t || !t.matches || !ui.session) return;
                handleAgendaControlClick(t);
            });
        }
        card.querySelector("[data-room-qr-stop]").addEventListener("click", function () {
            stopRoomQrScan(card);
            status("Camera stopped.");
        });
        card.querySelector("[data-room-qr-photo]").addEventListener("click", function () {
            stopRoomQrScan(card);
            card.querySelector("[data-room-qr-file]").click();
        });
        card.querySelector("[data-room-qr-file]").addEventListener("change", function (ev) {
            var file = ev.target.files && ev.target.files[0];
            ev.target.value = "";
            decodeRoomQrPhoto(file, card);
        });
        card.querySelector("[data-room-lookup]").addEventListener("click", function () {
            stopRoomQrScan(card);
            var code = (card.querySelector("[data-room-code]").value || "").trim().toUpperCase();
            var phrase = (card.querySelector("[data-room-phrase]").value || "").trim();
            if (!code || !phrase) { status("Enter the room code and the key phrase from the host screen.", true); return; }
            lookupRoom(code, phrase, null);
        });
        card.addEventListener("pointerdown", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("[data-room-reasons]"))
                ui._reasonPanelPointerDown = true;
        });
        card.addEventListener("pointerup", function () {
            ui._reasonPanelPointerDown = false;
            if (ui._reasonPanelPending) { ui._reasonPanelPending = false; updateReasonPanel(true); }
        });
        card.addEventListener("focusout", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("[data-room-reasons]") &&
                ui._reasonPanelPending) {
                sxTimers().setTimeout(function () {
                    if (ui._reasonPanelPending) { ui._reasonPanelPending = false; updateReasonPanel(true); }
                }, 50);
            }
        });
        /* Mobile swipe through placards = local review only.
           Horizontal swipe starting outside the widget, reasons,
           buttons and inputs steps the deck; it never posts,
           never moves room focus. */
        var reviewTouch = null;
        card.addEventListener("touchstart", function (ev) {
            var t = ev.target;
            if (!t.closest || !t.closest("[data-room-review-deck]")) { reviewTouch = null; return; }
            /* Rating gestures never become topic swipes (Jason
               2026-12-25, m99): any touch starting on the widget
               surface (track, stage, canvas, pucks, sliders) is
               rating, not browsing. Left/right browsing stays
               live outside the rating surface. */
            if (t.closest("button,input,select,textarea,a,.pw,[data-room-canonical-widget],[data-room-reason]")) {
                reviewTouch = null; return;
            }
            var touch = ev.changedTouches && ev.changedTouches[0];
            reviewTouch = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }, { passive: true });
        card.addEventListener("touchend", function (ev) {
            if (!reviewTouch || !ui.session) { reviewTouch = null; return; }
            var touch = ev.changedTouches && ev.changedTouches[0];
            var start = reviewTouch; reviewTouch = null;
            if (!touch) return;
            var dx = touch.clientX - start.x, dy = touch.clientY - start.y;
            if (Math.abs(dx) < 56 || Math.abs(dy) > 44) return;
            stepLocalReview(ui.session, dx < 0 ? 1 : -1);
            renderLive(true);
        }, { passive: true });
        /* Review-nav press layer (Jason, 2026-12-21): tap =
           local review for everyone; long-press host/co-host =
           move-room / bring-all-live decree; long-press
           audience = aggregate signal. The fill span charges
           over REVIEW_LONG_PRESS_MS so the layer is visible
           and deliberate; the click after a long-press is
           suppressed so it cannot also tap. */
        var reviewPress = null;
        function reviewPressControl(t) {
            if (!t || !t.closest) return null;
            var btn = t.closest("[data-room-review-prev]," +
                "[data-room-review-next],[data-room-review-live]");
            if (!btn || btn.disabled) return null;
            return { btn: btn,
                control: btn.matches("[data-room-review-prev]")
                    ? "previous"
                    : btn.matches("[data-room-review-next]")
                    ? "next" : "return-live" };
        }
        function endReviewPress(fire) {
            if (!reviewPress) return;
            var press = reviewPress;
            reviewPress = null;
            if (press.timer != null) clearTimeout(press.timer);
            var fill = press.btn.querySelector(
                "[data-room-press-fill]");
            if (fill) {
                fill.style.transition = "none";
                fill.style.width = "0%";
            }
            press.btn.removeAttribute("data-room-pressing");
            if (fire) {
                ui._reviewSuppressClickUntil = Date.now() + 700;
                applyReviewNavGesture(press.control,
                    classifyPress(Date.now() - press.at));
            }
        }
        card.addEventListener("pointerdown", function (ev) {
            var hit = reviewPressControl(ev.target);
            if (!hit || !ui.session) return;
            endReviewPress(false);
            reviewPress = { btn: hit.btn, control: hit.control,
                at: Date.now(), timer: null };
            hit.btn.setAttribute("data-room-pressing", "1");
            var fill = hit.btn.querySelector(
                "[data-room-press-fill]");
            if (fill) {
                fill.style.display = "block";
                fill.style.height = "3px";
                fill.style.background = "currentColor";
                fill.style.width = "0%";
                fill.style.transition = "width " +
                    REVIEW_LONG_PRESS_MS + "ms linear";
                void fill.offsetWidth;
                fill.style.width = "100%";
            }
            reviewPress.timer = /* raw timer: press-and-hold latch, cleared on release */ setTimeout(function () {
                endReviewPress(true);
            }, REVIEW_LONG_PRESS_MS);
        });
        card.addEventListener("pointerup", function () {
            if (reviewPress &&
                classifyPress(Date.now() - reviewPress.at) ===
                    "long-press") {
                endReviewPress(true);
            } else endReviewPress(false);
        });
        card.addEventListener("pointercancel", function () {
            endReviewPress(false);
        });
        card.addEventListener("pointerleave", function (ev) {
            if (reviewPress && ev.target === reviewPress.btn) {
                endReviewPress(false);
            }
        }, true);
        card.addEventListener("contextmenu", function (ev) {
            if (reviewPressControl(ev.target)) ev.preventDefault();
        });
        /* Transcript drag-resize (Jason, 2026-12-22):
           handle bottom-right like a textarea; height
           remembered in ui._transcriptH across renders. */
        card.addEventListener("pointerdown", function (ev) {
            var grip = ev.target.closest &&
                ev.target.closest("[data-room-transcript-resize]");
            if (!grip) return;
            var pane = grip.closest(
                "[data-room-respond-transcript]");
            if (!pane) return;
            ev.preventDefault();
            var startY = ev.clientY;
            var startH = pane.getBoundingClientRect().height;
            var move = function (e2) {
                /* Cap: never bump tabs/compose/Send off
                   screen (Jason, 2026-12-22). */
                var stack = pane.parentElement;
                var others = 0;
                if (stack) Array.prototype.forEach.call(
                    stack.children, function (c) {
                        if (c !== pane) others +=
                            c.getBoundingClientRect().height;
                    });
                var cap = stack ? Math.max(80,
                    stack.getBoundingClientRect().height -
                    others - 8) : 9999;
                var h = Math.min(cap, Math.max(80, Math.round(
                    startH + e2.clientY - startY)));
                pane.style.flex = "0 1 auto";
                pane.style.height = h + "px";
                ui._transcriptH = h;
            };
            var up = function () {
                document.removeEventListener(
                    "pointermove", move);
                document.removeEventListener(
                    "pointerup", up);
            };
            document.addEventListener("pointermove", move);
            document.addEventListener("pointerup", up);
        });
        /* Card click dispatch (2026-12-22): declarative
           action map replacing the former if/else-if chain,
           in the EXACT former branch order. Each entry is
           [selector, handler]: when t.matches(selector) the
           handler runs and dispatch stops. A [null, step]
           entry is a custom step in sequence (the session
           gate, agenda controls, the reason chip, and the
           two closest() branches): it returns true to stop
           dispatch, false to fall through to the next entry.
           No former branch fell through to a later one: the
           pre-gate and early branches all returned, and the
           rest was one mutually exclusive else-if chain with
           nothing after it, so a matched handler always
           stops. Handler bodies are the former branch bodies
           verbatim; card is captured from wire(), and ev/t
           are the click's event and target.
           No Scribe-form / Setter / Carry branches here
           (Phase 1, 2026-12-21): those controls' one homes
           are Scribe, Setter, and Stager respectively; their
           buttons never render in the Session card, so the
           branches were dead. Carry is wired in Stager
           (10g), where its buttons render. */
        var clickActions = [
            ["[data-room-facilitator-mode]", function (ev, t) {
                var fm = t.getAttribute("data-room-facilitator-mode");
                if (ui.session && ui.session.role !== "host" && isCohost(ui.session)) {
                    sendCohostIntent("facilitator_mode", { mode: fm });
                } else setFacilitatorMode(fm);
                return;
            }],
            ["[data-room-confirm-join]", function (ev, t) { confirmJoin(card); return; }],
            ["[data-room-go-group]", function (ev, t) {
                if (window.SX && typeof window.SX.sxOpenScout === "function") window.SX.sxOpenScout();
                else { var gi = document.querySelector('#viewNavMenu [data-view-target="scout"]'); if (gi) gi.click(); }
                return;
            }],
            ["[data-room-steward-byok-manage]", function (ev, t) {
                var byokCur = parseStewardByok(
                    stewardModelChoice());
                var provSel = document.getElementById(
                    "aiKeyProvider");
                if (provSel && byokCur)
                    provSel.value = byokCur.provider;
                ui._stewardByokBroker = null;
                if (window.SX.sxOpenAiKeyDialog)
                    window.SX.sxOpenAiKeyDialog();
                return;
            }],
            /* Session gate, in sequence: the four
               entries above run without a session;
               everything below requires one. */
            [null, function () { return !ui.session; }],
            ["[data-room-rate-here]", function (ev, t) { setRatingParticipation(true); return; }],
            ["[data-room-console-only]", function (ev, t) { setRatingParticipation(false); return; }],
            ["[data-room-all-people-stager]", function (ev, t) {
                /* Show all in Stager sits in the Needs
                   attention disclosure header (Jason,
                   2026-12-23 12:13): clicking it must
                   not toggle the disclosure. Escape
                   hatch to full roster moderation in
                   Stager People; switching views does
                   not leave or end the live room. */
                ev.preventDefault(); ev.stopPropagation();
                var nav = document.querySelector(
                    '[data-view-target="scout"]');
                if (nav) nav.click();
                return;
            }],
            ["[data-room-followup-speaker]", function (ev, t) {
                openMessageTo(ui.session,
                    t.getAttribute("data-room-followup-speaker"));
                return;
            }],
            ["[data-room-private-question]", function (ev, t) {
                /* Private question shortcut into the unified hub:
                   same form, Steward AI preselected. */
                openMessageTo(ui.session, "__steward__");
                return;
            }],
            ["[data-room-respond-tab]", function (ev, t) {
                ui._respondTab =
                    t.getAttribute("data-room-respond-tab");
                renderLive(true);
                return;
            }],
            ["[data-room-sources-toggle]", function (ev, t) {
                ev.preventDefault(); ev.stopPropagation();
                var panel = ui.root && ui.root.querySelector("[data-room-sources-panel]");
                if (panel) {
                    panel.hidden = !panel.hidden;
                    t.setAttribute("aria-expanded", String(!panel.hidden));
                    var disc = t.closest("[data-room-widget-disclosure]");
                    if (disc && !panel.hidden) disc.open = true;
                    if (!panel.hidden && ui.session) {
                        /* Viewed sources logged into wrap-up for
                           later follow-up + receipt (Jason). */
                        var viewed = ui.session._viewedSources =
                            ui.session._viewedSources || [];
                        panel.querySelectorAll("[data-source-for]").forEach(function (el) {
                            var rid = el.getAttribute("data-source-for");
                            if (rid && !viewed.some(function (v) { return v.reasonId === rid; }))
                                viewed.push({ reasonId: rid,
                                    topicId: ui.session.focus ? ui.session.focus.topicId : null,
                                    citation: el.textContent.trim(), at: Date.now() });
                        });
                    }
                }
                return;
            }],
            ["[data-room-signal-reasons]", function (ev, t) { signalUndiscussedReasons(); return; }],
            ["[data-room-review-prev],[data-room-review-next],[data-room-review-live]", function (ev, t) {
                /* Long-press already acted; swallow its click. */
                if (Date.now() < (ui._reviewSuppressClickUntil || 0)) {
                    return;
                }
                applyReviewNavGesture(
                    t.matches("[data-room-review-prev]")
                        ? "previous"
                        : t.matches("[data-room-review-next]")
                        ? "next" : "return-live", "tap");
                return;
            }],
            /* Agenda controls: handled (truthy) stops
               dispatch; falsy falls through. */
            [null, function (ev, t) {
                return handleAgendaControlClick(t);
            }],
            ["[data-room-ghost-confirm]", function (ev, t) { confirmGhost(); return; }],
            ["[data-room-ghost-dismiss]", function (ev, t) { dismissGhost(); return; }],
            /* Reason chip (closest, not matches): a hit
               stops dispatch; no hit falls through. */
            [null, function (ev, t) {
                var reasonBtn = t.closest ? t.closest("[data-room-reason]") : null;
                if (reasonBtn) { toggleInfluentialReason(reasonBtn); return true; }
                return false;
            }],
            ["[data-room-leave]", function (ev, t) { leaveRoom(); }],
            ["[data-room-sync-keep]", function (ev, t) { resolveSyncConflict(t.getAttribute("data-room-sync-keep"), false); }],
            ["[data-room-sync-take]", function (ev, t) { resolveSyncConflict(t.getAttribute("data-room-sync-take"), true); }],
            ["[data-room-enroll-device]", function (ev, t) {
                if (ui.session.role === "host")
                    ui.session.enrollMemberDevice(t.getAttribute("data-room-enroll-device"));
            }],
            ["[data-room-invite-roster]", function (ev, t) {
                if (!inviteRosterMember(ui.session,t.getAttribute("data-room-invite-roster")))
                    status("Could not add that profile to this roster.",true);
                renderLive(true);
            }],
            ["[data-room-admit]", function (ev, t) {
                if (ui.session.role === "host") ui.session.admit(t.getAttribute("data-room-admit"));
                else sendCohostIntent("admit", { who: t.getAttribute("data-room-admit") });
            }],
            ["[data-room-reject]", function (ev, t) { rejectMember(t.getAttribute("data-room-reject")); }],
            ["[data-room-remove-person]", function (ev, t) {
                removeRoomPerson({
                seatId: t.getAttribute("data-room-remove-person"),
                profileUuid: t.getAttribute("data-room-remove-uuid") || null,
                name: t.getAttribute("data-room-remove-name") });
            }],
            ["[data-room-remove-staged]", function (ev, t) {
                removeRoomPerson({
                entryId: t.getAttribute("data-room-remove-staged"),
                profileUuid: t.getAttribute("data-room-remove-uuid") || null,
                name: t.getAttribute("data-room-remove-name") });
            }],
            ["[data-room-use-window]", function (ev, t) { useRoomWindow(); }],
            ["[data-room-verify-window]", function (ev, t) { verifyRoomWindow(); }],
            ["[data-room-promote-topic]", function (ev, t) { promoteCurrentProposedTopic(); }],
            ["[data-room-veto-topic]", function (ev, t) { convRecord(function (ledger) { ledger.recordProposed({ state: "vetoed" }); }); vetoCurrentProposedTopic(); }],
            ["[data-room-allow-config]", function (ev, t) { allowPendingConfig(); }],
            ["[data-room-reject-config]", function (ev, t) { rejectPendingConfig(); }],
            ["[data-room-set-first-topic]", function (ev, t) { advance(1); }],
            ["[data-room-suggest-facilitator]", function (ev, t) {
                var shownTid = displayedTopicId(ui.session);
                if (shownTid) {
                    sendNudge("topic", shownTid);
                    status("Signalled: you want to talk about " + topicLabel(shownTid) + ".");
                }
            }],
            ["[data-room-nudge-stay]", function (ev, t) { sendNudge("stay"); }],
            ["[data-room-nudge-next]", function (ev, t) { sendNudge("next"); }],
            ["[data-room-nudge-wrapup]", function (ev, t) { sendNudge("wrapup"); }],
            ["[data-room-nudge-topic]", function (ev, t) {
                var nsel = card.querySelector("[data-room-nudge-select]");
                if (nsel && nsel.value) sendNudge("topic", nsel.value);
            }],
            ["[data-room-nudge-clear]", function (ev, t) { sendNudge("clear"); }],
            ["[data-room-repair]", function (ev, t) { sendRepairSignal(); }],
            ["[data-room-steelman-offered]", function (ev, t) { markSteelman("offered"); }],
            ["[data-room-steelman-completed]", function (ev, t) { markSteelman("completed"); }],
            ["[data-room-followup-schedule]", function (ev, t) { scheduleFollowup(); }],
            ["[data-room-followup-cancel]", function (ev, t) { cancelFollowup(t.getAttribute("data-room-followup-cancel")); }],
            ["[data-room-followup-return]", function (ev, t) { recordFollowupReturn(t.getAttribute("data-room-followup-return")); }],
            ["[data-room-pause]", function (ev, t) { sendPauseRequest("pause"); }],
            ["[data-room-resume]", function (ev, t) { sendPauseRequest("resume"); }],
            ["[data-room-breakout-start]", function (ev, t) { startBreakout(); }],
            ["[data-room-breakout-reconvene]", function (ev, t) { reconveneBreakout(); }],
            ["[data-room-breakout-copy]", function (ev, t) { copyMcpPrompt(card, t); }],
            ["[data-room-canonical-offer]", function (ev, t) { offerCanonicalCandidates(); }],
            ["[data-room-canonical-copy]", function (ev, t) { copyCanonicalPacket(card); }],
            ["[data-room-voice-enable]", function (ev, t) {
                /* Button lives in the LiveKit disclosure header
                   row; clicking it must enable, not toggle. */
                ev.preventDefault(); ev.stopPropagation();
                ui._voiceOptOutRoom = null; enableVoice(card);
            }],
            ["[data-room-voice-disable]", function (ev, t) { disableVoice(); }],
            ["[data-room-voice-setup-submit]", function (ev, t) { setupVoice(card); }],
            ["[data-room-discord-qr-dismiss]", function (ev, t) {
                /* Dismissed prompt: the Stager Join Discord
                   voice button remains the fallback. */
                if (ui._discordQrPrompt) {
                    ui._discordQrPrompt.dismissed = true;
                    try {
                        sxLocalStore().set(
                            "sxDiscordQrPromptDismissed." +
                            ui._discordQrPrompt.code, "1");
                    } catch (e) { /* session dismissal stands */ }
                }
                renderLive(true);
            }],
            ["[data-room-voice-transport]", function (ev, t) {
                ev.preventDefault(); ev.stopPropagation();
                setVoiceTransport(
                    t.getAttribute("data-room-voice-transport"));
            }],
            ["[data-room-voice-reveal]", function (ev, t) {
                var which = t.getAttribute("data-room-voice-reveal");
                if (!ui._voiceReveal) ui._voiceReveal = {};
                ui._voiceReveal[which] = !ui._voiceReveal[which];
                var field = card.querySelector(which === "host"
                    ? "[data-room-voice-key]"
                    : "[data-room-voice-lk-secret]");
                if (field) {
                    if (which === "host")
                        field.style.webkitTextSecurity =
                            ui._voiceReveal[which] ? "none" : "disc";
                    else field.type = ui._voiceReveal[which]
                        ? "text" : "password";
                    field.focus();
                }
                t.setAttribute("aria-pressed",
                    ui._voiceReveal[which] ? "true" : "false");
                renderLive(true);
                var again = card.querySelector(which === "host"
                    ? "[data-room-voice-key]"
                    : "[data-room-voice-lk-secret]");
                if (again) again.focus();
            }],
            ["[data-room-voice-key-copy]", function (ev, t) {
                var out = card.querySelector("[data-room-voice-key-out]");
                if (out && out.value && navigator.clipboard) {
                    navigator.clipboard.writeText(out.value).then(function () {
                        status("Host voice key copied. Save it in your password manager.");
                    }).catch(function () { out.select(); });
                } else if (out) out.select();
            }],
            ["[data-room-voice-key-forget]", function (ev, t) {
                forgetVoiceHostKey();
                if (ui._lkSetupDraft) ui._lkSetupDraft.hostKey = "";
                var keyInput = card.querySelector("[data-room-voice-key]");
                if (keyInput) keyInput.value = "";
                var rememberBox = card.querySelector("[data-room-voice-remember]");
                if (rememberBox) rememberBox.checked = false;
                status("Host voice key forgotten on this device.");
            }],
            ["[data-room-voice-toggle]", function (ev, t) { toggleVoice(); }],
            ["[data-room-voice-mute]", function (ev, t) { toggleVoiceMute(); }],
            ["[data-room-voice-help]", function (ev, t) { togglePrivateHelp(); }],
            ["[data-room-voice-mix-mode]", function (ev, t) {
                setPrivateMixMode(t.getAttribute("data-room-voice-mix-mode"));
            }],
            ["[data-room-voice-mix-resume]", function (ev, t) {
                privateMixDispatch("host_priority_clear");
                status("Private help resumed.");
                renderLive(true);
            }],
            ["[data-room-facilitator-bridge]", function (ev, t) { toggleFacilitatorBridge(); }],
            /* closest, not matches: a hit stops
               dispatch; no hit falls through. */
            [null, function (ev, t) {
                if (t.closest && t.closest("[data-room-mcp-copy]")) {
                    copyAgentPrompt("host", card, t.closest("[data-room-mcp-copy]"));
                    return true;
                }
                return false;
            }],
            /* closest, not matches: a hit stops
               dispatch; no hit falls through. */
            [null, function (ev, t) {
                if (t.closest && t.closest("[data-room-interview-me]")) {
                    copyAgentPrompt("host", card, t.closest("[data-room-interview-me]"));
                    return true;
                }
                return false;
            }],
            ["[data-room-mcp-stop]", function (ev, t) {
                if (window.SX && window.SX.SX_DISCONNECT_FACILITATOR)
                    window.SX.SX_DISCONNECT_FACILITATOR();
            }],
            ["[data-room-private-catchup]", function (ev, t) {
                sendPrivateCatchup();
            }],
            ["[data-room-im-lost]", function (ev, t) {
                sendLostSignal();
            }],
            ["[data-room-doorbell-copy]", function (ev, t) {
                var txt = t.getAttribute("data-doorbell-prod-text") || "";
                if (!txt) return;
                var done = function () {
                    status("Copied prod for Sage — paste into Sage chat to wake them.");
                };
                if (typeof navigator !== "undefined" && navigator.clipboard &&
                        typeof navigator.clipboard.writeText === "function") {
                    navigator.clipboard.writeText(txt).then(done, function () {
                        status("Prod text: " + txt);
                    });
                } else {
                    status("Prod text: " + txt);
                }
            }],
            ["[data-room-doorbell-dismiss]", function (ev, t) {
                var s = ui.session;
                if (!s) return;
                s._doorbellDismissedSig =
                    t.getAttribute("data-doorbell-sig") || "dismissed";
                renderLive(true);
            }],
            ["[data-conv-misheard],[data-conv-private-channel],[data-conv-mode],[data-conv-changed],[data-conv-carryover-save],[data-conv-carryover-open],[data-conv-follow],[data-conv-charter-confirm],[data-conv-charter-clear],[data-conv-captions-toggle],[data-conv-evidence-btn],[data-conv-decided-set],[data-conv-propose-close],[data-conv-close-confirm],[data-conv-close-decline],[data-conv-session-publish],[data-conv-session-revoke],[data-conv-session-consent-open],[data-conv-session-check],[data-conv-session-consent-tap],[data-conv-session-decline],[data-conv-session-withdraw],[data-group-repair-step],[data-group-repair-let-go]", function (ev, t) {
                var convAction = t.hasAttribute("data-conv-misheard") ? "misheard"
                    : t.hasAttribute("data-conv-private-channel") ? "private-channel"
                    : t.hasAttribute("data-conv-mode") ? "mode"
                    : t.hasAttribute("data-conv-changed") ? "changed"
                    : t.hasAttribute("data-conv-carryover-save") ? "carryover-save"
                    : t.hasAttribute("data-conv-carryover-open") ? "carryover-open"
                    : t.hasAttribute("data-conv-follow") ? "follow"
                    : t.hasAttribute("data-conv-charter-confirm") ? "charter-confirm"
                    : t.hasAttribute("data-conv-charter-clear") ? "charter-clear"
                    : t.hasAttribute("data-conv-captions-toggle") ? "captions-toggle"
                    : t.hasAttribute("data-conv-evidence-btn") ? "evidence"
                    : t.hasAttribute("data-conv-decided-set") ? "decided-set"
                    : t.hasAttribute("data-conv-propose-close") ? "propose-close"
                    : t.hasAttribute("data-conv-close-confirm") ? "close-confirm"
                    : t.hasAttribute("data-conv-close-decline") ? "close-decline"
                    : t.hasAttribute("data-conv-session-publish") ? "session-publish"
                    : t.hasAttribute("data-conv-session-revoke") ? "session-revoke"
                    : t.hasAttribute("data-conv-session-consent-open") ? "session-consent-open"
                    : t.hasAttribute("data-conv-session-check") ? "session-check"
                    : t.hasAttribute("data-conv-session-consent-tap") ? "session-consent-tap"
                    : t.hasAttribute("data-conv-session-decline") ? "session-decline"
                    : t.hasAttribute("data-conv-session-withdraw") ? "session-withdraw"
                    : t.hasAttribute("data-group-repair-step") ? "repair-step"
                    : "repair-let-go";
                if (typeof window !== "undefined" && window.SX &&
                        window.SX.sxConvergence) {
                    window.SX.sxConvergence.handle(convAction, t, card,
                        ui.session, { status: status,
                            canControlMode: !!(ui.session &&
                                canControlRoom(ui.session)),
                            render: function () { renderLive(true); },
                            sendComment: sendRoomComment,
                            post: mcpPost,
                            mcp: ui.mcp ? {
                                bindingId: ui.mcp.bindingId,
                                hostSecret: ui.mcp.hostSecret
                            } : null,
                            skin: (ui.session && ui.session.agenda
                                && ui.session.agenda.skin)
                                || (ui.session && ui.session.info
                                    && ui.session.info.skin)
                                || null });
                }
            }],
            ["[data-lg-cong-create],[data-lg-group-create],[data-lg-join],[data-lg-surface],[data-lg-optin],[data-lg-leave],[data-lg-share],[data-lg-vote],[data-lg-culminate],[data-lg-park],[data-lg-agent-invite],[data-lg-flag],[data-lg-cong-rename-save],[data-lg-reconvene],[data-lg-share-default]", function (ev, t) {
                var lgAction = t.hasAttribute("data-lg-cong-create") ? "cong-create"
                    : t.hasAttribute("data-lg-group-create") ? "group-create"
                    : t.hasAttribute("data-lg-join") ? "join"
                    : t.hasAttribute("data-lg-surface") ? "surface"
                    : t.hasAttribute("data-lg-optin") ? "optin"
                    : t.hasAttribute("data-lg-leave") ? "leave"
                    : t.hasAttribute("data-lg-share") ? "share"
                    : t.hasAttribute("data-lg-vote") ? "vote"
                    : t.hasAttribute("data-lg-culminate") ? "culminate"
                    : t.hasAttribute("data-lg-park") ? "park"
                    : t.hasAttribute("data-lg-flag") ? "flag"
                    : t.hasAttribute("data-lg-cong-rename-save") ? "cong-rename-save"
                    : t.hasAttribute("data-lg-reconvene") ? "reconvene"
                    : t.hasAttribute("data-lg-share-default") ? "share-default"
                    : "agent-invite";
                if (typeof window !== "undefined" && window.SX &&
                        window.SX.sxLifeGroups) {
                    window.SX.sxLifeGroups.handle(lgAction, t, card,
                        ui.session, { status: status,
                            render: function () { renderLive(true); },
                            sendComment: sendRoomComment,
                            setSharing: setSharing,
                            post: mcpPost });
                }
            }],
            ["[data-av-hide],[data-av-swap],[data-av-fullscreen],[data-av-fullscreen-close]", function (ev, t) {
                var avAction = t.hasAttribute("data-av-hide") ? "hide"
                    : t.hasAttribute("data-av-swap") ? "swap"
                    : t.hasAttribute("data-av-fullscreen") ? "fullscreen"
                    : "fullscreen-close";
                if (typeof window !== "undefined" && window.SX &&
                        window.SX.sxAvatarStage) {
                    window.SX.sxAvatarStage.handle(avAction, t, card,
                        ui.session, { status: status,
                            render: function () { renderLive(true); },
                            sendComment: sendRoomComment });
                }
            }],
            ["[data-flow-marker]", function (ev, t) {
                sendMarker(t.getAttribute("data-flow-marker"));
            }],
            ["[data-flow-asker-confirm]", function (ev, t) {
                var aqid = t.getAttribute("data-qid");
                var aconf = t.getAttribute("data-flow-asker-confirm") === "yes";
                var aq = (ui.session.myFlowQuestions || []).find(function (x) { return x.id === aqid; });
                if (aq) aq.status = aconf ? "answered" : "open";
                sendFlow({ kind: "asker_confirm", questionId: aqid, confirmed: aconf });
                status(aconf ? "Marked answered — cleared from the queue." : "Reopened — still queued.");
                renderLive(true);
            }],
            ["[data-flow-record-commitment]", function (ev, t) {
                var fct = card.querySelector("[data-flow-commitment-text]");
                if (fct) recordCommitment(fct.value, true).then(function (res) {
                    if (res.ok) fct.value = "";
                });
            }],
            ["[data-flow-commitment-response]", function (ev, t) {
                var pid = t.getAttribute("data-pid");
                var pconf = t.getAttribute("data-flow-commitment-response") === "yes";
                var prop = (ui.session.myCommitmentProposals || []).find(function (x) { return x.id === pid; });
                ui.session.myCommitmentProposals = (ui.session.myCommitmentProposals || []).filter(function (x) { return x.id !== pid; });
                sendFlow({ kind: "commitment_response", id: pid, text: prop ? prop.text : "", confirmed: pconf });
                status(pconf ? "Commitment confirmed and recorded." : "Declined — nothing recorded.");
                renderLive(true);
            }],
            ["[data-carryback-add]", function (ev, t) {
                var cbt = card.querySelector("[data-carryback-text]");
                var cbs = card.querySelector("[data-carryback-stance]");
                var cbc = card.querySelector("[data-carryback-consent]");
                if (cbt) addCarrybackTheme(cbt.value,
                    cbs ? cbs.value : "convergence",
                    !!(cbc && cbc.checked)).then(function (res) {
                        if (res.ok) {
                            cbt.value = "";
                            if (cbc) cbc.checked = false;
                        }
                    });
            }],
            ["[data-carryback-share]", function (ev, t) {
                shareCarrybackThemes();
            }],
            ["[data-decision-reaction]", function (ev, t) {
                sendDecisionInput({ kind: "reaction",
                    reaction: t.getAttribute(
                        "data-decision-reaction") });
                status("Reaction recorded — counts only, " +
                    "no name attached.");
            }],
            ["[data-decision-input-send]", function (ev, t) {
                var dit = card.querySelector(
                    "[data-decision-input-text]");
                var dik = card.querySelector(
                    "[data-decision-input-kind]");
                var dia = card.querySelector(
                    "[data-decision-anonymous]");
                if (dit && dit.value.trim()) {
                    sendDecisionInput({
                        kind: dik ? dik.value : "clarifying",
                        id: randId("din"), text: dit.value,
                        anonymous: !!(dia && dia.checked) });
                    dit.value = "";
                } else status("Write it first.", true);
            }],
            ["[data-decision-propose]", function (ev, t) {
                var dpt = card.querySelector(
                    "[data-decision-proposal-text]");
                var dpo = card.querySelector(
                    "[data-decision-new-owner]");
                var dpr = card.querySelector(
                    "[data-decision-new-revisit]");
                if (dpt) proposeDecision(dpt.value,
                    dpo ? dpo.value : "",
                    dpr ? dpr.value : "");
            }],
            ["[data-decision-owner-save]", function (ev, t) {
                var dow = card.querySelector(
                    "[data-decision-owner]");
                var drv = card.querySelector(
                    "[data-decision-revisit]");
                if (ui.session.decisionState) {
                    ui.session.decisionState.owner =
                        dow && dow.value.trim()
                            ? dow.value.trim().slice(0, 80)
                            : null;
                    ui.session.decisionState.revisit =
                        drv && drv.value.trim()
                            ? drv.value.trim().slice(0, 120)
                            : null;
                    breakoutDecisionChanged();
                }
            }],
            ["[data-decision-advance]", function (ev, t) {
                advanceDecisionStage(t.getAttribute(
                    "data-decision-advance"));
            }],
            ["[data-room-mod-mute]", function (ev, t) {
                var muteId = t.getAttribute("data-room-mod-mute");
                if (ui.session.floor && ui.session.floor.holder &&
                    ui.session.floor.holder.id === muteId)
                    handleFloorIntent("release", muteId);
                sendWhisper(muteId, "\uD83D\uDD07 Muted by the moderator — your microphone is off. You can unmute yourself.", false);
            }],
            ["[data-room-mod-nudge]", function (ev, t) {
                var nudgeParts = String(t.getAttribute("data-room-mod-nudge") || "").split("|");
                sendWhisper(nudgeParts[0], nudgeParts.slice(1).join("|"), false);
                status("Silent nudge sent — only they see it.");
            }],
            ["[data-room-pulse-clear]", function (ev, t) {
                ev.preventDefault(); ev.stopPropagation();
                clearPulse();
            }],
            ["[data-room-private-catchup-offer]", function (ev, t) {
                ui._privateCatchupOffer = false;
                sendPrivateCatchup();
                renderLive(true);
            }],
            ["[data-room-voice-accept]", function (ev, t) {
                startPairVoice(t.getAttribute("data-room-voice-accept"), true);
            }],
            ["[data-room-send-message-voice]", function (ev, t) {
                var vsel = card.querySelector("[data-room-message-target]");
                var vto = vsel ? vsel.value : "__steward__";
                if (ui.pairVoice) endPairVoice(true);
                else if (ui.voiceHelp &&
                        vto !== "__steward__")
                    endPrivateHelp(true);
                else if (vto === "__steward__") togglePrivateHelp();
                else if (vto === "__host_facilitator__")
                    status("Voice to host + Sage is the LiveKit room voice channel.", true);
                else if (vto === "__private_reply__" ||
                        isPersonRecipient(vto)) {
                    if (!(ui.session.voice &&
                            ui.session.voice.enabled))
                        status("Private LiveKit voice is not " +
                            "enabled in this room — send a " +
                            "private word instead.", true);
                    else startPairVoice(
                        vto === "__private_reply__" ? null : vto,
                        false);
                }
                else status("Voice is per person (or Steward " +
                    "alone) — choose that recipient first.", true);
            }],
            ["[data-room-wrapup-text]", function (ev, t) {
                openMessageTo(ui.session,
                    t.getAttribute("data-room-wrapup-text"));
            }],
            ["[data-room-wrapup-voice]", function (ev, t) {
                if (!ui.pairVoice &&
                        !(ui.session.voice &&
                          ui.session.voice.enabled)) {
                    status("Private LiveKit voice is not enabled " +
                        "in this room — text them instead.",
                        true);
                } else startPairVoice(
                    t.getAttribute("data-room-wrapup-voice"),
                    false);
            }],
            ["[data-room-park-message]", function (ev, t) {
                var pta = card.querySelector(
                    "[data-room-whisper-text]");
                var psel = card.querySelector(
                    "[data-room-message-target]");
                var pto = psel ? psel.value : "__park__";
                if (!pta || !pta.value.trim()) {
                    status("Write the question to park first.",
                        true);
                } else {
                    var ptext = pta.value;
                    pta.value = "";
                    queueFlowQuestion(ptext, "group", {
                        parked: true,
                        forSeatId: isPersonRecipient(pto)
                            ? pto : null });
                }
            }],
            ["[data-room-mailbox-message]", function (ev, t) {
                var bta = card.querySelector(
                    "[data-room-whisper-text]");
                var bsel = card.querySelector(
                    "[data-room-message-target]");
                var bto = bsel ? bsel.value : "";
                var bmember = ui.session.members[bto];
                if (!bta || !bta.value.trim()) {
                    status("Write your question first.", true);
                } else if (!isPersonRecipient(bto) ||
                        !bmember || bmember.veil ||
                        !(bmember.mailName ||
                          bmember.agentInstalled)) {
                    status("That person has no MCP agent " +
                        "mailbox on record.", true);
                } else {
                    var btext = bta.value;
                    bta.value = "";
                    sendRoomComment("[MAILBOX QUESTION] For " +
                        (bmember.name || "Guest") +
                        " (MCP agent mailbox): " +
                        btext.trim().slice(0, 500));
                    status("Sent toward " +
                        (bmember.name || "Guest") +
                        "'s mailbox via their agent.");
                }
            }],
            ["[data-room-send-message]", function (ev, t) {
                var mta = card.querySelector("[data-room-whisper-text]");
                var msel = card.querySelector("[data-room-message-target]");
                var mto = msel ? msel.value : "__host_facilitator__";
                if (!mta || !mta.value.trim()) {
                    status("Write the message first.", true);
                } else if (mto === "__private_reply__" ||
                        isPersonRecipient(mto)) {
                    var mdraft = mta.value, mowner = ui.session;
                    t.disabled = true;
                    sendWhisper(mto === "__private_reply__" ? null : mto, mdraft,
                        false).then(function (result) {
                        t.disabled = false;
                        var mfield = card.querySelector("[data-room-whisper-text]");
                        if (result.ok && mowner === ui.session && mfield && mfield.value === mdraft) mfield.value = "";
                    });
                } else {
                    /* Clear BEFORE dispatch (Jason, 2026-12-21:
                       message stayed after send): dispatch
                       re-renders, and render restores the
                       pre-render draft into the fresh field,
                       so clearing the old node afterwards
                       cleared nothing visible. */
                    var mtext = mta.value;
                    mta.value = "";
                    if (mto === "__whole_room__")
                        sendWholeRoomMessage(mtext);
                    else if (mto === "__host_facilitator__")
                        sendRoomComment(mtext, { source: "typed" });
                    else if (mto === "__question_queue__")
                        queueFlowQuestion(mtext, "group");
                    else if (mto === "__question_queue_private__")
                        queueFlowQuestion(mtext, "private");
                    else if (mto === "__park__")
                        queueFlowQuestion(mtext, "group",
                            { parked: true });
                    else if (mto === "__steward__")
                        sendPrivateAsk(mtext);
                }
            }],
            ["[data-private-answer]", function (ev, t) {
                var answerId = t.getAttribute("data-private-answer");
                var answerBox = t.parentNode.querySelector("textarea");
                var question = ui.session.whispers.find(function (w) {
                    return !w.mine && w.question && w.clientId === answerId;
                });
                if (question && !question.sending && !question.answered && answerBox.value.trim()) {
                    t.disabled = question.sending = true;
                    sendWhisper(question.from, answerBox.value, false, question).then(function (result) {
                        question.sending = false;
                        question.answered = result.ok;
                        if (result.ok) question.draft = "";
                        renderLive(true);
                    });
                }
            }],
            ["[data-ix-action]", function (ev, t) { ixClick(t); }],
            ["[data-room-tabletop-choice]", function (ev, t) {
                sendTabletopResponse(t.getAttribute("data-room-tabletop-choice"),
                    { choiceId: t.getAttribute("data-choice-id") });
            }],
            ["[data-room-tabletop-free-send]", function (ev, t) {
                var fcid = t.getAttribute("data-room-tabletop-free-send");
                var fin = card.querySelector('[data-room-tabletop-free="' + fcid + '"]');
                if (fin && fin.value.trim()) sendTabletopResponse(fcid, { text: fin.value.trim() });
                else status("Write your own action first.", true);
            }],
            ["[data-room-tabletop-roll]", function (ev, t) {
                var rcid = t.getAttribute("data-room-tabletop-roll");
                var ritem = (ui.session.tabletop || []).filter(function(x){ return x.clientId === rcid; })[0];
                if (ritem) sendTabletopResponse(rcid, { values: rollDigital(ritem), mode: "digital" });
            }],
            ["[data-room-tabletop-physical-send]", function (ev, t) {
                var pcid = t.getAttribute("data-room-tabletop-physical-send");
                var pin = card.querySelector('[data-room-tabletop-physical="' + pcid + '"]');
                var pitem = (ui.session.tabletop || []).filter(function(x){ return x.clientId === pcid; })[0];
                var vals = pin ? pin.value.split(/[^0-9]+/).filter(Boolean).map(Number) : [];
                if (pitem && vals.length === pitem.count &&
                    vals.every(function(v){ return v >= 1 && v <= pitem.sides; }))
                    sendTabletopResponse(pcid, { values: vals, mode: "physical" });
                else status("Enter exactly " + (pitem ? pitem.count : "") + " dice, each within its sides.", true);
            }],
            ["[data-room-refresh-expected]", function (ev, t) { refreshExpectedGroupToRoom().then(function () { status("Expected group sent to the room lobby."); }); }],
            ["[data-room-prereg-confirm]", function (ev, t) { confirmPreregBinding(t.getAttribute("data-room-prereg-confirm")); }],
            ["[data-room-prereg-confirm-select]", function (ev, t) {
                var psel = card.querySelector("[data-room-prereg-select]");
                if (psel && psel.value) confirmPreregBinding(psel.value);
                else status("Choose your expected seat first, or stay unregistered — joining as yourself is fine.");
            }],
            ["[data-room-own-receipt]", function (ev, t) { copyOwnReceipt(card); }],
            ["[data-room-share-choice]", function (ev, t) {
                var choice = t.getAttribute("data-room-share-choice");
                var curShare = normalizeShareConsent(ui.session.share, ui.session.info);
                setSharing({ audience: choice === "cohost" ? "host" : choice,
                    scope: curShare.scope, detailFields: curShare.detailFields,
                    lifegroupShare: choice !== "private" && curShare.lifegroupShare,
                    cohostOptIn: choice === "cohost", veiled: false });
            }],
            ["[data-room-share-revoke]", function (ev, t) {
                setSharing({ audience: "private", scope: ui.session.share.scope, veiled: ui.session.veil });
            }],
        ];
        card.addEventListener("click", function (ev) {
            var t = ev.target;
            for (var i = 0; i < clickActions.length; i++) {
                var action = clickActions[i];
                if (action[0] === null) {
                    if (action[1](ev, t)) return;
                } else if (t.matches(action[0])) {
                    action[1](ev, t);
                    return;
                }
            }
        });
        /* One talk control (Jason, 2026-12-18; voice floor
           2026-12-21): Hold to talk IS tap-to-identify and,
           when the host has enabled voice, the voice-channel
           floor — press claims identification and publishes
           the mic, release mutes and clears identification.
           Dictation into a comment is the fallback only when
           voice is not enabled or the channel/mic fails, and
           says so. Document-level release listeners survive
           the live re-render that claiming triggers.
           Keyboard: hold Space/Enter. */
        var endTalkHold = function () {
            var hold = ui._talkHold;
            if (!hold) return;
            ui._talkHold = null;
            document.removeEventListener("pointerup", endTalkHold, true);
            document.removeEventListener("pointercancel", endTalkHold, true);
            window.removeEventListener("blur", endTalkHold);
            if (hold.voiceLive) releaseTalkVoice(hold);
            tapFloor("release");
            /* Dictation final-result race (2026-12-21 23:29):
               rec.stop() delivers the final transcript
               asynchronously in onresult/onend, after release.
               Capturing hold.text at release sent the interim
               (often empty) and ate Jason's words. Wait for
               onend (bounded), then send the latest text once. */
            var sent = false;
            var sendDictated = function () {
                if (sent) return; sent = true;
                var text = (hold.text || "").trim();
                var pauseCmd = pauseCommandOf(text);
                if (pauseCmd) { sendPauseRequest(pauseCmd); return; }
                if (text) {
                    var cta = card.querySelector(
                        "[data-room-comment-text]");
                    if (cta && cta.value.trim() === text)
                        cta.value = "";
                    sendRoomComment(text,
                        { source: "dictated" });
                } else if (!hold.voiceLive) {
                    status("Hold to talk heard nothing — " +
                        "hold, speak, then release; or type " +
                        "the comment.", true);
                }
            };
            if (hold.rec && !hold.recEnded) {
                hold.onRecEnd = sendDictated;
                try { hold.rec.stop(); } catch (e) {
                    sendDictated(); }
                sxTimers().setTimeout(sendDictated, 1500);
            } else sendDictated();
            renderLive(true);
        };
        var startDictationFallback = function (hold, why) {
            if (ui._talkHold !== hold) return;
            var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {
                status(why + " Speech recognition is not available in this " +
                    "browser — you are identified while you hold; " +
                    "type the comment instead.", true);
                renderLive(true);
                return;
            }
            try {
                var rec = hold.rec = new SR();
                rec.interimResults = true;
                rec.continuous = true;
                try { rec.lang = navigator.language || "en-US"; }
                catch (e) { /* default lang */ }
                rec.onend = function () {
                    hold.recEnded = true;
                    hold.dictating = false;
                    if (hold.onRecEnd) hold.onRecEnd();
                };
                rec.onresult = function (e) {
                    var txt = "";
                    for (var i = 0; i < e.results.length; i++)
                        txt += e.results[i][0].transcript;
                    hold.text = txt;
                    var cta = card.querySelector("[data-room-comment-text]");
                    if (cta) cta.value = txt;
                };
                rec.onerror = function () {
                    hold.dictating = false;
                    status("Hold to talk could not hear that — " +
                        "type the comment instead.", true);
                    renderLive(true);
                };
                rec.start();
                hold.dictating = true;
                if (why) status(why + " Dictating a comment instead (fallback) — " +
                    "release to send.");
            } catch (e) { hold.rec = null; }
            renderLive(true);
        };
        var startTalkHold = function (ev) {
            var t = ev.target && ev.target.closest
                ? ev.target.closest("[data-room-talk]") : null;
            if (!t || ui._talkHold) return;
            if (!ui.session) return;
            if (ui.session.role !== "host" && !ui.session.admitted) {
                status("Wait for host approval before identifying " +
                    "yourself as speaking.", true);
                return;
            }
            ev.preventDefault();
            try {
                if (ev.pointerId != null && t.setPointerCapture)
                    t.setPointerCapture(ev.pointerId);
            } catch (e) { /* capture best-effort */ }
            var hold = ui._talkHold = { rec: null, text: "",
                dictating: false, voiceLive: false };
            t.textContent = "Listening\u2026 release to send";
            t.setAttribute("aria-pressed", "true");
            document.addEventListener("pointerup", endTalkHold, true);
            document.addEventListener("pointercancel", endTalkHold, true);
            window.addEventListener("blur", endTalkHold);
            tapFloor("claim");
            if (voiceChannelScope(ui.session) && !ui.voiceHelp) {
                /* Facilitator hearing (Jason, 2026-12-21): voice
                   alone never reached the facilitator. Transcribe
                   alongside the voice hold; release sends the
                   transcript as a comment the facilitator picks
                   up. Vanilla-law gate still bars adult skins. */
                if (voiceConsentVanillaOk(ui.session))
                    startDictationFallback(hold, "");
                holdTalkVoice(hold).then(function (ok) {
                    if (!ok && ui._talkHold === hold && !hold.rec)
                        startDictationFallback(hold,
                            "Voice channel unavailable.");
                });
            } else {
                startDictationFallback(hold, ui.voiceHelp
                    ? "Private LiveKit voice is on, so the LiveKit room channel stays muted."
                    : "LiveKit voice is not enabled in this room.");
            }
            renderLive(true);
        };
        card.addEventListener("pointerdown", startTalkHold);
        card.addEventListener("keydown", function (ev) {
            if (ev.repeat || (ev.key !== " " && ev.key !== "Enter")) return;
            startTalkHold(ev);
        });
        card.addEventListener("keyup", function (ev) {
            if (ev.key !== " " && ev.key !== "Enter") return;
            if (ui._talkHold) { ev.preventDefault(); endTalkHold(); }
        });
        card.addEventListener("change", function (ev) {
            var t = ev.target;
            if (!ui.session || !t || !t.matches) return;
            if (t.matches("[data-room-message-target]")) {
                ui._respondTarget = t.value;
                var person = isPersonRecipient(t.value);
                var opt = t.options && t.selectedIndex >= 0
                    ? t.options[t.selectedIndex] : null;
                var show = function (sel, on) {
                    var btn = card.querySelector(sel);
                    if (btn) btn.hidden = !on;
                };
                show("[data-room-send-message-voice]",
                    t.value === "__steward__" || person ||
                    t.value === "__private_reply__");
                show("[data-room-park-message]",
                    person ||
                    t.value === "__question_queue__");
                show("[data-room-mailbox-message]",
                    person && opt &&
                    opt.getAttribute("data-mailbox") === "1");
                var pline = card.querySelector(
                    "[data-room-message-privacy]");
                if (pline) pline.textContent =
                    respondPrivacyText(t.value, ui.session);
                /* Thread switch rescopes the transcript
                   above; draft survives the re-render. */
                var draftField = card.querySelector(
                    "[data-room-facilitator-text]");
                var draft = draftField ? draftField.value : "";
                renderLive(true);
                var fresh = document.querySelector(
                    "[data-room-facilitator-text]");
                if (fresh && draft) fresh.value = draft;
                return;
            }
            if (t.matches("[data-room-discord-channel]")) {
                if (typeof setDiscordChannelChoice === "function")
                    setDiscordChannelChoice(t.value, ui.session);
                var cardChanLabel = t.options && t.selectedIndex >= 0
                    ? t.options[t.selectedIndex].text : t.value;
                status("Discord room: " + cardChanLabel +
                    " — bot will join there.");
                return;
            }
            if (t.matches("[data-room-discord-voice]")) {
                var role = t.getAttribute(
                    "data-room-discord-voice");
                if (typeof setDiscordVoiceChoice ===
                        "function")
                    setDiscordVoiceChoice(role, t.value);
                status((role === "steward" ? "Steward"
                    : "Sage") + " Discord voice: " +
                    t.options[t.selectedIndex].text +
                    " — next spoken line.");
                return;
            }
            if (t.matches("[data-room-livekit-voice]")) {
                var lkRole = t.getAttribute(
                    "data-room-livekit-voice");
                if (typeof setLivekitVoiceChoice ===
                        "function")
                    setLivekitVoiceChoice(lkRole, t.value);
                status((lkRole === "steward" ? "Steward"
                    : "Sage") + " LiveKit voice: " +
                    t.options[t.selectedIndex].text +
                    " — next spoken line.");
                return;
            }
            if (t.matches("[data-room-steward-model]")) {
                if (t.value === "__custom__") {
                    if (!parseStewardByok(stewardModelChoice())) {
                        var rem0 = rememberedStewardByok();
                        if (rem0) {
                            setStewardModelChoice(
                                stewardByokChoice(rem0.provider,
                                    rem0.model));
                        } else {
                        var core0 = window.SX.sxAiByokCore;
                        var prov0 = "gemini";
                        try { var saved0 = sxLocalStore()
                            .get("sx_ai_provider");
                            if (saved0 && core0.isKnownProvider(
                                saved0)) prov0 = saved0;
                        } catch (e) { /* gemini default */ }
                        setStewardModelChoice(stewardByokChoice(
                            prov0, core0.defaultModelFor(prov0)));
                        }
                    }
                    status("BYOK brain: pick provider and model — generation uses your ai-keys broker keys.");
                } else {
                    setStewardModelChoice(t.value);
                    status("Steward brain: " +
                        (t.value || "worker default") +
                        " — applies to the next reply.");
                }
                renderLive(true);
                return;
            }
            if (t.matches("[data-room-steward-byok-provider]") ||
                    t.matches("[data-room-steward-byok-model]")) {
                var wrap = t.closest(
                    "[data-room-steward-model-wrap]");
                var provEl = wrap && wrap.querySelector(
                    "[data-room-steward-byok-provider]");
                var modEl = wrap && wrap.querySelector(
                    "[data-room-steward-byok-model]");
                var core1 = window.SX.sxAiByokCore;
                var prov1 = provEl ? provEl.value : "anthropic";
                var mod1 = t.matches(
                    "[data-room-steward-byok-model]")
                    ? t.value : core1.defaultModelFor(prov1);
                setStewardModelChoice(
                    stewardByokChoice(prov1, mod1));
                status("Steward brain: BYOK " + prov1 + " " +
                    mod1 + " via ai-keys broker — next reply.");
                renderLive(true);
                return;
            }
            if (t.matches("[data-room-heat-share]")) {
                setShareHeat(!!t.checked);
                return;
            }
            if (t.matches("[data-room-depth]")) {
                setDepth(Number(t.value));
                return;
            }
            if (t.matches("[data-room-pulse]")) {
                setPulse(t.getAttribute("data-room-pulse"),
                    Number(t.value));
                return;
            }
            if (t.matches("[data-room-voice-remember]")) {
                var voiceKeyInput = card.querySelector("[data-room-voice-key]");
                setVoiceRemember(!!t.checked,
                    voiceKeyInput ? voiceKeyInput.value.trim() : "");
                status(t.checked ? "Host voice key will be remembered on this device."
                    : "Host voice key removed from this device.");
                return;
            }
            if (t.matches("[data-room-rate-profile]")) {
                if (t.value === "__console__") setRatingParticipation(false);
                else setRatingParticipation(true, t.value);
                return;
            }
            if (t.matches("[data-room-cohost]")) {
                var seatId = t.getAttribute("data-room-cohost");
                var ids = hostAssignmentOf(ui.session).cohostSeatIds
                    .filter(function (id) { return id !== seatId; });
                if (t.checked) ids.push(seatId);
                setHostAssignment(ids);
                return;
            }
            if (t.matches("[data-room-canonical-own]")) {
                ui.session._canonicalOwnSelected[t.getAttribute("data-room-canonical-own")] = !!t.checked;
                return;
            }
            if (t.matches("[data-room-canonical-packet]")) {
                ui.session._canonicalPacketSelected[t.getAttribute("data-room-canonical-packet")] = !!t.checked;
                return;
            }
            if (t.matches("[data-room-breakout-move]")) {
                moveBreakoutSeat(
                    t.getAttribute("data-room-breakout-move"), t.value);
                return;
            }
            if (t.matches("[data-room-split-primary]")) { setSplitSettings({primary:t.value}); return; }
            if (t.matches("[data-room-split-mix]")) { setSplitSettings({mix:t.value}); return; }
            if (t.matches("[data-room-split-size]")) { setSplitSettings({size:Math.max(3,Math.min(20,Number(t.value)||10))}); return; }
            if (t.matches("[data-room-share-audience],[data-room-share-scope],[data-room-share-veil],[data-room-share-detail],[data-room-share-cohost]")) {
                var audience = card.querySelector("[data-room-share-audience]");
                var scope = card.querySelector("[data-room-share-scope]");
                var veil = card.querySelector("[data-room-share-veil]");
                var cohostBox = card.querySelector("[data-room-share-cohost]");
                setSharing({
                    audience: audience ? audience.value : "private",
                    scope: scope ? scope.value : "agenda",
                    cohostOptIn: !!(cohostBox && cohostBox.checked),
                    veiled: !!(veil && veil.checked),
                    detailFields: Array.prototype.map.call(
                        card.querySelectorAll("[data-room-share-detail]:checked"),
                        function (el) { return el.getAttribute("data-room-share-detail"); })
                });
            }
        });
    }
        return {
            wire: wire
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WIRE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WIRE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
