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
        var allowPendingFocus = deps.allowPendingFocus;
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
        var rejectPendingFocus = deps.rejectPendingFocus;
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
        var shareCarrybackThemes = deps.shareCarrybackThemes;
        var signalUndiscussedReasons = deps.signalUndiscussedReasons;
        var startBreakout = deps.startBreakout;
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
        card.addEventListener("input", function (ev) {
            if (ev.target && ev.target.matches &&
                ev.target.matches("[data-carryback-text]") && ui.session) {
                ui.session._carrybackDraft = ev.target.value;
            }
        });
        card.addEventListener("toggle", function (ev) {
            if (ev.target && ev.target.matches &&
                ev.target.matches("[data-room-facilitator-disclosure]")) {
                try { sxLocalStore().set("sxFacilitatorDisclosureOpen",
                    ev.target.open ? "1" : "0"); } catch (e) { /* storage unavailable */ }
            }
        }, true);
        var agendaSlotEl = document.getElementById("gwRoomAgendaSlot");
        if (agendaSlotEl && !agendaSlotEl._sxWired) {
            agendaSlotEl._sxWired = true;
            agendaSlotEl.addEventListener("click", function (ev) {
                var t = ev.target;
                if (!t || !t.matches || !ui.session) return;
                handleAgendaControlClick(t);
            });
        }
        card.addEventListener("click", function (ev) {
            var slot = ev.target && ev.target.closest
                ? ev.target.closest("[data-room-join-qr-top]") : null;
            if (!slot) return;
            var enlarged = slot.classList.toggle("is-enlarged");
            var btn = slot.querySelector(".sx-room-qr-btn");
            if (btn) {
                btn.setAttribute("aria-expanded", enlarged ? "true" : "false");
                btn.setAttribute("aria-label", enlarged
                    ? "Shrink the QR code to join this room"
                    : "Enlarge the QR code to join this room");
            }
        });
        document.addEventListener("keydown", function (ev) {
            if (ev.key !== "Escape" && ev.key !== "Esc") return;
            var slot = card.querySelector("[data-room-join-qr-top].is-enlarged");
            if (slot) {
                slot.classList.remove("is-enlarged");
                var btn = slot.querySelector(".sx-room-qr-btn");
                if (btn) { btn.setAttribute("aria-expanded", "false"); btn.focus(); }
            }
        });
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
            if (t.closest("button,input,select,textarea,a,.pw-xs-puck,[data-room-reason]")) {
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
            reviewPress.timer = setTimeout(function () {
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
        card.addEventListener("click", function (ev) {
            var t = ev.target;
            /* No Scribe-form / Setter / Carry branches here
               (Phase 1, 2026-12-21): those controls' one homes
               are Scribe, Setter, and Stager respectively; their
               buttons never render in the Session card, so the
               branches were dead. Carry is wired in Stager
               (10g), where its buttons render. */
            if (t.matches("[data-room-facilitator-mode]")) {
                var fm = t.getAttribute("data-room-facilitator-mode");
                if (ui.session && ui.session.role !== "host" && isCohost(ui.session)) {
                    sendCohostIntent("facilitator_mode", { mode: fm });
                } else setFacilitatorMode(fm);
                return;
            }
            if (t.matches("[data-room-confirm-join]")) { confirmJoin(card); return; }
            if (t.matches("[data-room-go-group]")) {
                if (window.SX && typeof window.SX.sxOpenScout === "function") window.SX.sxOpenScout();
                else { var gi = document.querySelector('#viewNavMenu [data-view-target="scout"]'); if (gi) gi.click(); }
                return;
            }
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
            if (!ui.session) return;
            if (t.matches("[data-room-rate-here]")) { setRatingParticipation(true); return; }
            if (t.matches("[data-room-console-only]")) { setRatingParticipation(false); return; }
            if (t.matches("[data-room-followup-speaker]")) {
                openMessageTo(ui.session,
                    t.getAttribute("data-room-followup-speaker"));
                return;
            }
            if (t.matches("[data-room-private-question]")) {
                /* Private question shortcut into the unified hub:
                   same form, Steward AI preselected. */
                openMessageTo(ui.session, "__steward__");
                return;
            }
            if (t.matches("[data-room-respond-tab]")) {
                ui._respondTab =
                    t.getAttribute("data-room-respond-tab");
                renderLive(true);
                return;
            }
            if (t.matches("[data-room-sources-toggle]")) {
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
            }
            if (t.matches("[data-room-signal-reasons]")) { signalUndiscussedReasons(); return; }
            if (t.matches("[data-room-review-prev]," +
                    "[data-room-review-next]," +
                    "[data-room-review-live]")) {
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
            }
            if (handleAgendaControlClick(t)) return;
            if (t.matches("[data-room-ghost-confirm]")) { confirmGhost(); return; }
            if (t.matches("[data-room-ghost-dismiss]")) { dismissGhost(); return; }
            var reasonBtn = t.closest ? t.closest("[data-room-reason]") : null;
            if (reasonBtn) { toggleInfluentialReason(reasonBtn); return; }
            if (t.matches("[data-room-leave]")) leaveRoom();
            else if (t.matches("[data-room-sync-keep]")) resolveSyncConflict(t.getAttribute("data-room-sync-keep"), false);
            else if (t.matches("[data-room-sync-take]")) resolveSyncConflict(t.getAttribute("data-room-sync-take"), true);
            else if (t.matches("[data-room-enroll-device]")) {
                if (ui.session.role === "host")
                    ui.session.enrollMemberDevice(t.getAttribute("data-room-enroll-device"));
            }
            else if (t.matches("[data-room-invite-roster]")) {
                if (!inviteRosterMember(ui.session,t.getAttribute("data-room-invite-roster")))
                    status("Could not add that profile to this roster.",true);
                renderLive(true);
            }
            else if (t.matches("[data-room-admit]")) {
                if (ui.session.role === "host") ui.session.admit(t.getAttribute("data-room-admit"));
                else sendCohostIntent("admit", { who: t.getAttribute("data-room-admit") });
            }
            else if (t.matches("[data-room-reject]")) rejectMember(t.getAttribute("data-room-reject"));
            else if (t.matches("[data-room-remove-person]")) removeRoomPerson({
                seatId: t.getAttribute("data-room-remove-person"),
                profileUuid: t.getAttribute("data-room-remove-uuid") || null,
                name: t.getAttribute("data-room-remove-name") });
            else if (t.matches("[data-room-remove-staged]")) removeRoomPerson({
                entryId: t.getAttribute("data-room-remove-staged"),
                profileUuid: t.getAttribute("data-room-remove-uuid") || null,
                name: t.getAttribute("data-room-remove-name") });
            else if (t.matches("[data-room-use-window]")) useRoomWindow();
            else if (t.matches("[data-room-verify-window]")) verifyRoomWindow();
            else if (t.matches("[data-room-promote-topic]")) promoteCurrentProposedTopic();
            else if (t.matches("[data-room-veto-topic]")) { convRecord(function (ledger) { ledger.recordProposed({ state: "vetoed" }); }); vetoCurrentProposedTopic(); }
            else if (t.matches("[data-room-allow-config]")) allowPendingConfig();
            else if (t.matches("[data-room-reject-config]")) rejectPendingConfig();
            else if (t.matches("[data-room-allow-focus]")) allowPendingFocus();
            else if (t.matches("[data-room-reject-focus]")) rejectPendingFocus();
            else if (t.matches("[data-room-suggest-facilitator]")) {
                var shownTid = displayedTopicId(ui.session);
                if (shownTid) {
                    sendNudge("topic", shownTid);
                    status("Signalled: you want to talk about " + topicLabel(shownTid) + ".");
                }
            }
            else if (t.matches("[data-room-nudge-stay]")) sendNudge("stay");
            else if (t.matches("[data-room-nudge-next]")) sendNudge("next");
            else if (t.matches("[data-room-nudge-wrapup]")) sendNudge("wrapup");
            else if (t.matches("[data-room-nudge-topic]")) {
                var nsel = card.querySelector("[data-room-nudge-select]");
                if (nsel && nsel.value) sendNudge("topic", nsel.value);
            }
            else if (t.matches("[data-room-nudge-clear]")) sendNudge("clear");
            else if (t.matches("[data-room-repair]")) sendRepairSignal();
            else if (t.matches("[data-room-steelman-offered]")) markSteelman("offered");
            else if (t.matches("[data-room-steelman-completed]")) markSteelman("completed");
            else if (t.matches("[data-room-followup-schedule]")) scheduleFollowup();
            else if (t.matches("[data-room-followup-cancel]")) cancelFollowup(t.getAttribute("data-room-followup-cancel"));
            else if (t.matches("[data-room-followup-return]")) recordFollowupReturn(t.getAttribute("data-room-followup-return"));
            else if (t.matches("[data-room-pause]")) sendPauseRequest("pause");
            else if (t.matches("[data-room-resume]")) sendPauseRequest("resume");
            else if (t.matches("[data-room-breakout-start]")) startBreakout();
            else if (t.matches("[data-room-breakout-reconvene]")) reconveneBreakout();
            else if (t.matches("[data-room-breakout-copy]")) copyMcpPrompt(card, t);
            else if (t.matches("[data-room-canonical-offer]")) offerCanonicalCandidates();
            else if (t.matches("[data-room-canonical-copy]")) copyCanonicalPacket(card);
            else if (t.matches("[data-room-voice-enable]")) {
                /* Button lives in the LiveKit disclosure header
                   row; clicking it must enable, not toggle. */
                ev.preventDefault(); ev.stopPropagation();
                ui._voiceOptOutRoom = null; enableVoice(card);
            }
            else if (t.matches("[data-room-voice-disable]")) disableVoice();
            else if (t.matches("[data-room-voice-setup-submit]")) setupVoice(card);
            else if (t.matches("[data-room-voice-key-copy]")) {
                var out = card.querySelector("[data-room-voice-key-out]");
                if (out && out.value && navigator.clipboard) {
                    navigator.clipboard.writeText(out.value).then(function () {
                        status("Host voice key copied. Save it in your password manager.");
                    }).catch(function () { out.select(); });
                } else if (out) out.select();
            }
            else if (t.matches("[data-room-voice-key-forget]")) {
                forgetVoiceHostKey();
                var keyInput = card.querySelector("[data-room-voice-key]");
                if (keyInput) keyInput.value = "";
                var rememberBox = card.querySelector("[data-room-voice-remember]");
                if (rememberBox) rememberBox.checked = false;
                status("Host voice key forgotten on this device.");
            }
            else if (t.matches("[data-room-voice-toggle]")) toggleVoice();
            else if (t.matches("[data-room-voice-mute]")) toggleVoiceMute();
            else if (t.matches("[data-room-voice-help]")) togglePrivateHelp();
            else if (t.matches("[data-room-voice-mix-mode]"))
                setPrivateMixMode(t.getAttribute("data-room-voice-mix-mode"));
            else if (t.matches("[data-room-voice-mix-resume]")) {
                privateMixDispatch("host_priority_clear");
                status("Private help resumed.");
                renderLive(true);
            }
            else if (t.matches("[data-room-facilitator-bridge]")) toggleFacilitatorBridge();
            else if (t.closest && t.closest("[data-room-mcp-copy]")) copyMcpPrompt(card, t.closest("[data-room-mcp-copy]"));
            else if (t.closest && t.closest("[data-room-interview-me]")) copyMcpPrompt(card, t.closest("[data-room-interview-me]"));
            else if (t.matches("[data-room-mcp-stop]")) {
                closeMcpBindingServer();
                stopMcpBinding("Chat AI disconnected by the host. The room itself stays open.");
            }
            else if (t.matches("[data-room-private-catchup]")) {
                sendPrivateCatchup();
            }
            else if (t.matches("[data-room-im-lost]")) {
                sendLostSignal();
            }
            else if (t.matches("[data-conv-misheard],[data-conv-private-channel],[data-conv-mode],[data-conv-changed],[data-conv-carryover-save],[data-conv-carryover-open],[data-conv-follow],[data-conv-charter-confirm],[data-conv-captions-toggle],[data-conv-evidence-btn],[data-conv-decided-set],[data-conv-propose-close],[data-conv-close-confirm],[data-conv-close-decline],[data-group-repair-step],[data-group-repair-let-go]")) {
                var convAction = t.hasAttribute("data-conv-misheard") ? "misheard"
                    : t.hasAttribute("data-conv-private-channel") ? "private-channel"
                    : t.hasAttribute("data-conv-mode") ? "mode"
                    : t.hasAttribute("data-conv-changed") ? "changed"
                    : t.hasAttribute("data-conv-carryover-save") ? "carryover-save"
                    : t.hasAttribute("data-conv-carryover-open") ? "carryover-open"
                    : t.hasAttribute("data-conv-follow") ? "follow"
                    : t.hasAttribute("data-conv-charter-confirm") ? "charter-confirm"
                    : t.hasAttribute("data-conv-captions-toggle") ? "captions-toggle"
                    : t.hasAttribute("data-conv-evidence-btn") ? "evidence"
                    : t.hasAttribute("data-conv-decided-set") ? "decided-set"
                    : t.hasAttribute("data-conv-propose-close") ? "propose-close"
                    : t.hasAttribute("data-conv-close-confirm") ? "close-confirm"
                    : t.hasAttribute("data-conv-close-decline") ? "close-decline"
                    : t.hasAttribute("data-group-repair-step") ? "repair-step"
                    : "repair-let-go";
                if (typeof window !== "undefined" && window.SX &&
                        window.SX.sxConvergence) {
                    window.SX.sxConvergence.handle(convAction, t, card,
                        ui.session, { status: status,
                            canControlMode: !!(ui.session &&
                                canControlRoom(ui.session)),
                            render: function () { renderLive(true); },
                            sendComment: sendRoomComment });
                }
            }
            else if (t.matches("[data-lg-cong-create],[data-lg-group-create],[data-lg-join],[data-lg-surface],[data-lg-optin],[data-lg-leave],[data-lg-share],[data-lg-vote],[data-lg-culminate],[data-lg-park],[data-lg-agent-invite],[data-lg-flag],[data-lg-cong-rename-save],[data-lg-reconvene],[data-lg-share-default]")) {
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
            }
            else if (t.matches("[data-av-hide],[data-av-swap],[data-av-fullscreen],[data-av-fullscreen-close]")) {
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
            }
            else if (t.matches("[data-flow-marker]")) {
                sendMarker(t.getAttribute("data-flow-marker"));
            }
            else if (t.matches("[data-flow-asker-confirm]")) {
                var aqid = t.getAttribute("data-qid");
                var aconf = t.getAttribute("data-flow-asker-confirm") === "yes";
                var aq = (ui.session.myFlowQuestions || []).find(function (x) { return x.id === aqid; });
                if (aq) aq.status = aconf ? "answered" : "open";
                sendFlow({ kind: "asker_confirm", questionId: aqid, confirmed: aconf });
                status(aconf ? "Marked answered — cleared from the queue." : "Reopened — still queued.");
                renderLive(true);
            }
            else if (t.matches("[data-flow-record-commitment]")) {
                var fct = card.querySelector("[data-flow-commitment-text]");
                if (fct) recordCommitment(fct.value, true).then(function (res) {
                    if (res.ok) fct.value = "";
                });
            }
            else if (t.matches("[data-flow-commitment-response]")) {
                var pid = t.getAttribute("data-pid");
                var pconf = t.getAttribute("data-flow-commitment-response") === "yes";
                var prop = (ui.session.myCommitmentProposals || []).find(function (x) { return x.id === pid; });
                ui.session.myCommitmentProposals = (ui.session.myCommitmentProposals || []).filter(function (x) { return x.id !== pid; });
                sendFlow({ kind: "commitment_response", id: pid, text: prop ? prop.text : "", confirmed: pconf });
                status(pconf ? "Commitment confirmed and recorded." : "Declined — nothing recorded.");
                renderLive(true);
            }
            else if (t.matches("[data-carryback-add]")) {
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
            }
            else if (t.matches("[data-carryback-share]")) {
                shareCarrybackThemes();
            }
            else if (t.matches("[data-decision-reaction]")) {
                sendDecisionInput({ kind: "reaction",
                    reaction: t.getAttribute(
                        "data-decision-reaction") });
                status("Reaction recorded — counts only, " +
                    "no name attached.");
            }
            else if (t.matches("[data-decision-input-send]")) {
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
            }
            else if (t.matches("[data-decision-propose]")) {
                var dpt = card.querySelector(
                    "[data-decision-proposal-text]");
                var dpo = card.querySelector(
                    "[data-decision-new-owner]");
                var dpr = card.querySelector(
                    "[data-decision-new-revisit]");
                if (dpt) proposeDecision(dpt.value,
                    dpo ? dpo.value : "",
                    dpr ? dpr.value : "");
            }
            else if (t.matches("[data-decision-owner-save]")) {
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
            }
            else if (t.matches("[data-decision-advance]")) {
                advanceDecisionStage(t.getAttribute(
                    "data-decision-advance"));
            }
            else if (t.matches("[data-room-mod-mute]")) {
                var muteId = t.getAttribute("data-room-mod-mute");
                if (ui.session.floor && ui.session.floor.holder &&
                    ui.session.floor.holder.id === muteId)
                    handleFloorIntent("release", muteId);
                sendWhisper(muteId, "\uD83D\uDD07 Muted by the moderator — your microphone is off. You can unmute yourself.", false);
            }
            else if (t.matches("[data-room-mod-nudge]")) {
                var nudgeParts = String(t.getAttribute("data-room-mod-nudge") || "").split("|");
                sendWhisper(nudgeParts[0], nudgeParts.slice(1).join("|"), false);
                status("Silent nudge sent — only they see it.");
            }
            else if (t.matches("[data-room-pulse-clear]")) {
                ev.preventDefault(); ev.stopPropagation();
                clearPulse();
            }
            else if (t.matches("[data-room-private-catchup-offer]")) {
                ui._privateCatchupOffer = false;
                sendPrivateCatchup();
                renderLive(true);
            }
            else if (t.matches("[data-room-voice-accept]")) {
                startPairVoice(t.getAttribute("data-room-voice-accept"), true);
            }
            else if (t.matches("[data-room-send-message-voice]")) {
                var vsel = card.querySelector("[data-room-message-target]");
                var vto = vsel ? vsel.value : "__steward__";
                if (ui.pairVoice) endPairVoice(true);
                else if (ui.voiceHelp &&
                        vto !== "__steward__")
                    endPrivateHelp(true);
                else if (vto === "__steward__") togglePrivateHelp();
                else if (vto === "__host_facilitator__")
                    status("Voice to host + facilitator is the room voice channel.", true);
                else if (vto === "__private_reply__" ||
                        isPersonRecipient(vto)) {
                    if (!(ui.session.voice &&
                            ui.session.voice.enabled))
                        status("Private voice is not " +
                            "enabled in this room — send a " +
                            "private word instead.", true);
                    else startPairVoice(
                        vto === "__private_reply__" ? null : vto,
                        false);
                }
                else status("Voice is per person (or Steward " +
                    "alone) — choose that recipient first.", true);
            }
            else if (t.matches("[data-room-bring-agent-copy]")) {
                var bs = ui.session;
                var prompt = "Join FlexCapades room " + (bs ? bs.code : "") +
                    " as my agent PARTICIPANT (not facilitator, not co-host), " +
                    "beside my seat " + (bs ? bs.me : "") + ". Connect the " +
                    "Capades MCP connector and call life_group with " +
                    "action=agent_ready, room_code=" + (bs ? bs.code : "") +
                    ", seat_id=" + (bs ? bs.me : "") + ", name=" +
                    (bs ? (bs.name || "participant") : "") +
                    " to signal readiness. Stay silent unless addressed; " +
                    "never relay Veiled or private content.";
                if (navigator.clipboard && navigator.clipboard.writeText)
                    navigator.clipboard.writeText(prompt).then(function () {
                        status("Agent prompt copied — paste it to your agent.");
                    });
                else status(prompt);
            }
            else if (t.matches("[data-room-wrapup-text]")) {
                openMessageTo(ui.session,
                    t.getAttribute("data-room-wrapup-text"));
            }
            else if (t.matches("[data-room-wrapup-voice]")) {
                if (!ui.pairVoice &&
                        !(ui.session.voice &&
                          ui.session.voice.enabled)) {
                    status("Private voice is not enabled " +
                        "in this room — text them instead.",
                        true);
                } else startPairVoice(
                    t.getAttribute("data-room-wrapup-voice"),
                    false);
            }
            else if (t.matches("[data-room-park-message]")) {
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
            }
            else if (t.matches("[data-room-mailbox-message]")) {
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
            }
            else if (t.matches("[data-room-send-message]")) {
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
            }
            else if (t.matches("[data-private-answer]")) {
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
            }
            else if (t.matches("[data-ix-action]")) ixClick(t);
            else if (t.matches("[data-room-tabletop-choice]")) {
                sendTabletopResponse(t.getAttribute("data-room-tabletop-choice"),
                    { choiceId: t.getAttribute("data-choice-id") });
            }
            else if (t.matches("[data-room-tabletop-free-send]")) {
                var fcid = t.getAttribute("data-room-tabletop-free-send");
                var fin = card.querySelector('[data-room-tabletop-free="' + fcid + '"]');
                if (fin && fin.value.trim()) sendTabletopResponse(fcid, { text: fin.value.trim() });
                else status("Write your own action first.", true);
            }
            else if (t.matches("[data-room-tabletop-roll]")) {
                var rcid = t.getAttribute("data-room-tabletop-roll");
                var ritem = (ui.session.tabletop || []).filter(function(x){ return x.clientId === rcid; })[0];
                if (ritem) sendTabletopResponse(rcid, { values: rollDigital(ritem), mode: "digital" });
            }
            else if (t.matches("[data-room-tabletop-physical-send]")) {
                var pcid = t.getAttribute("data-room-tabletop-physical-send");
                var pin = card.querySelector('[data-room-tabletop-physical="' + pcid + '"]');
                var pitem = (ui.session.tabletop || []).filter(function(x){ return x.clientId === pcid; })[0];
                var vals = pin ? pin.value.split(/[^0-9]+/).filter(Boolean).map(Number) : [];
                if (pitem && vals.length === pitem.count &&
                    vals.every(function(v){ return v >= 1 && v <= pitem.sides; }))
                    sendTabletopResponse(pcid, { values: vals, mode: "physical" });
                else status("Enter exactly " + (pitem ? pitem.count : "") + " dice, each within its sides.", true);
            }
            else if (t.matches("[data-room-refresh-expected]")) refreshExpectedGroupToRoom().then(function () { status("Expected group sent to the room lobby."); });
            else if (t.matches("[data-room-prereg-confirm]")) confirmPreregBinding(t.getAttribute("data-room-prereg-confirm"));
            else if (t.matches("[data-room-prereg-confirm-select]")) {
                var psel = card.querySelector("[data-room-prereg-select]");
                if (psel && psel.value) confirmPreregBinding(psel.value);
                else status("Choose your expected seat first, or stay unregistered — joining as yourself is fine.");
            }
            else if (t.matches("[data-room-own-receipt]")) copyOwnReceipt(card);
            else if (t.matches("[data-room-share-choice]")) {
                var choice = t.getAttribute("data-room-share-choice");
                var curShare = normalizeShareConsent(ui.session.share, ui.session.info);
                setSharing({ audience: choice === "cohost" ? "host" : choice,
                    scope: curShare.scope, detailFields: curShare.detailFields,
                    lifegroupShare: choice !== "private" && curShare.lifegroupShare,
                    cohostOptIn: choice === "cohost", veiled: false });
            }
            else if (t.matches("[data-room-share-revoke]")) {
                setSharing({ audience: "private", scope: ui.session.share.scope, veiled: ui.session.veil });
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
                    ? "Private voice is on, so the room channel stays muted."
                    : "Voice is not enabled in this room.");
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
