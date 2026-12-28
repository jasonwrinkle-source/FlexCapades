#!/usr/bin/env python3
"""Generate the sentinel room wiring stages + export api (2026-12-22).

    python3 app/data/generate-sentinel-wiring.py           # rewrite outputs
    python3 app/data/generate-sentinel-wiring.py --check   # fail if stale

Outputs (DO NOT EDIT by hand; edit this manifest / the satellites
and re-run): app/js/modules/10h56-sentinel-wiring-a.js ..
10h59-sentinel-wiring-d.js and 10h60-sentinel-export-api.js.
Bundle order and filenames are unchanged; 10h-sentinel-room.js
threads one shared scope through the four stages, then the
export api reads it.

Why: the hand-written wiring was 3,920 lines of name lists
(deps objects, return destructures, stage-head scope reads,
publish blocks, export destructure). Every new cross-module
function cost 3-5 hand edits and a typo failed only at call
time, deferred by the lazy wrappers. Now the satellite modules
are the source of truth: this generator parses each satellite's
deps header (`var x = deps.x`) and its create() return keys,
and derives everything else. A dep with no producer, a
duplicate producer, an export with no producer, or a stale
manifest entry is a generation-time error, not a runtime
undefined.

Hand-maintained here (the manifest below): stage membership and
wiring order, module/api variable names, the stage-A locals
(constants, ui, sxTimers), the helpers pick list (the one
satellite without create()), arity-preserving typed wrappers,
two preserved dep quirks (see DEP_OVERRIDES), and the ordered
414-name export list (the curated test surface; do not shrink
it -- EXPECTED_EXPORT_COUNT pins it so a shrink is deliberate).

Dep passing rule, derived from producer position:
  producer wired earlier (any stage)  -> direct reference
  producer wired later in same stage  -> local lazy wrapper
      (var hoisting: reads the local at call time; also covers
      a satellite depending on its own return, e.g. Session)
  producer wired in a later stage     -> scope lazy wrapper
      (scope.X is published by that stage before any call)
Wrappers exist only where the producer is not yet wired --
true cycles / forward references. Satellite creation order is
exactly the manifest order, as in the hand wiring it replaced.
"""
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
MODULES = os.path.join(BASE, "..", "js", "modules")

# ---------------------------------------------------------------- manifest
# Stage entries: (satellite file, module var, api var); api var None
# for the helpers module, which exports its api directly. A string
# entry names a locals block from LOCALS, emitted in place.
STAGES = [
    ("10h56-sentinel-wiring-a.js", "__SX_SENTINEL_WIRING_A", [
        "@locals-head",
        ("10h0-sentinel-helpers.js", "_sentinelHelpers", None),
        ("10h8-sentinel-crypto.js", "_sentinelCrypto", "_crypto"),
        ("10h1-sentinel-door.js", "_sentinelDoor", "_door"),
        ("10h9-sentinel-share-consent.js", "_sentinelShare", "_share"),
        ("10h10-sentinel-breakout.js", "_sentinelBreakout", "_sentinelBreakoutApi"),
        "@ui",
        ("10h34-sentinel-reason-actions.js", "_sentinelReasonActions", "_sentinelReasonActionsApi"),
        ("10h2-sentinel-agenda.js", "_sentinelAgenda", "_agenda"),
        ("10h3-sentinel-receipt.js", "_sentinelReceipt", "_receipt"),
        ("10h11-sentinel-synthesis.js", "_sentinelSynthesis", "_sentinelSynthesisApi"),
        ("10h13-sentinel-voice-runtime.js", "_sentinelVoiceRuntime", "_sentinelVoiceRuntimeApi"),
        ("10h14-sentinel-agenda-play.js", "_sentinelAgendaPlay", "_sentinelAgendaPlayApi"),
        "@lost-cue",
    ]),
    ("10h57-sentinel-wiring-b.js", "__SX_SENTINEL_WIRING_B", [
        ("10h25-sentinel-pulse-render.js", "_sentinelPulseRender", "_sentinelPulseRenderApi"),
        ("10h24-sentinel-group-overlay-render.js", "_sentinelGroupOverlayRender", "_sentinelGroupOverlayRenderApi"),
        ("10h15-sentinel-livekit.js", "_sentinelLivekit", "_sentinelLivekitApi"),
        ("10h17-sentinel-transcript-render.js", "_sentinelTranscriptRender", "_sentinelTranscriptRenderApi"),
        ("10h18-sentinel-respond-render.js", "_sentinelRespondRender", "_sentinelRespondRenderApi"),
        ("10h32-sentinel-canonical.js", "_sentinelCanonical", "_sentinelCanonicalApi"),
        ("10h33-sentinel-whisper-tabletop.js", "_sentinelWhisperTabletop", "_sentinelWhisperTabletopApi"),
        ("10h35-sentinel-prompt-text.js", "_sentinelPromptText", "_sentinelPromptTextApi"),
        ("10h26-sentinel-tabletop-render.js", "_sentinelTabletopRender", "_sentinelTabletopRenderApi"),
        ("10h27-sentinel-breakout-render.js", "_sentinelBreakoutRender", "_sentinelBreakoutRenderApi"),
        ("10h28-sentinel-identity-render.js", "_sentinelIdentityRender", "_sentinelIdentityRenderApi"),
        ("10h29-sentinel-reason-render.js", "_sentinelReasonRender", "_sentinelReasonRenderApi"),
        ("10h30-sentinel-consent-render.js", "_sentinelConsentRender", "_sentinelConsentRenderApi"),
        ("10h31-sentinel-followup-mcp-render.js", "_sentinelFollowupMcpRender", "_sentinelFollowupMcpRenderApi"),
        ("10h16-sentinel-guide-render.js", "_sentinelGuideRender", "_sentinelGuideRenderApi"),
        ("10h19-sentinel-voice-render.js", "_sentinelVoiceRender", "_sentinelVoiceRenderApi"),
        ("10h20-sentinel-members-render.js", "_sentinelMembersRender", "_sentinelMembersRenderApi"),
        ("10h21-sentinel-sharing-render.js", "_sentinelSharingRender", "_sentinelSharingRenderApi"),
        ("10h22-sentinel-floor-render.js", "_sentinelFloorRender", "_sentinelFloorRenderApi"),
        ("10h23-sentinel-live-panels.js", "_sentinelLivePanels", "_sentinelLivePanelsApi"),
    ]),
    ("10h58-sentinel-wiring-c.js", "__SX_SENTINEL_WIRING_C", [
        ("10h38-sentinel-session.js", "_sentinelSession", "_sentinelSessionApi"),
        ("10h36-sentinel-config.js", "_sentinelConfig", "_sentinelConfigApi"),
        ("10h37-sentinel-profile-sync.js", "_sentinelProfileSync", "_sentinelProfileSyncApi"),
        ("10h39-sentinel-collect-agenda.js", "_sentinelCollectAgenda", "_sentinelCollectAgendaApi"),
        ("10h40-sentinel-join.js", "_sentinelJoin", "_sentinelJoinApi"),
        ("10h41-sentinel-wire.js", "_sentinelWire", "_sentinelWireApi"),
        ("10h42-sentinel-flow.js", "_sentinelFlow", "_sentinelFlowApi"),
        ("10h43-sentinel-mcp-binding.js", "_sentinelMcpBinding", "_sentinelMcpBindingApi"),
    ]),
    ("10h59-sentinel-wiring-d.js", "__SX_SENTINEL_WIRING_D", [
        ("10h44-sentinel-host-assignment.js", "_sentinelHostAssignment", "_sentinelHostAssignmentApi"),
        ("10h45-sentinel-voice-nudge-counters.js", "_sentinelVoiceNudgeCounters", "_sentinelVoiceNudgeCountersApi"),
        ("10h46-sentinel-own-profile-prereg.js", "_sentinelOwnProfilePrereg", "_sentinelOwnProfilePreregApi"),
        ("10h47-sentinel-build-ui-device.js", "_sentinelBuildUiDevice", "_sentinelBuildUiDeviceApi"),
        ("10h48-sentinel-start-lookup-join.js", "_sentinelStartLookupJoin", "_sentinelStartLookupJoinApi"),
        ("10h49-sentinel-focus-advance.js", "_sentinelFocusAdvance", "_sentinelFocusAdvanceApi"),
        ("10h50-sentinel-share-comment-private.js", "_sentinelShareCommentPrivate", "_sentinelShareCommentPrivateApi"),
        ("10h51-sentinel-lost-pulse.js", "_sentinelLostPulse", "_sentinelLostPulseApi"),
        ("10h52-sentinel-floor-actions.js", "_sentinelFloorActions", "_sentinelFloorActionsApi"),
        ("10h53-sentinel-followup-pause-llm.js", "_sentinelFollowupPauseLlm", "_sentinelFollowupPauseLlmApi"),
        ("10h54-sentinel-captions-breakout.js", "_sentinelCaptionsBreakout", "_sentinelCaptionsBreakoutApi"),
        ("10h55-sentinel-live-core.js", "_sentinelLiveCore", "_sentinelLiveCoreApi"),
    ]),
]
EXPORT_FILE = ("10h60-sentinel-export-api.js", "__SX_SENTINEL_EXPORT_API")

# Stage-A locals, verbatim from the hand wiring. Names produced:
# RELAY_PATH MCP_ROOM_URL MCP_POLL_MS FREE_JOINERS WINDOW_JOINERS
# POLL_MS DOOR_HEARTBEAT_MS UUID_RE sxTimers (head), ui (before
# reason-actions, its first consumer), LOST_CUE_COOLDOWN_MS (tail).
LOCALS = {
    "@locals-head": (["RELAY_PATH", "MCP_ROOM_URL", "MCP_POLL_MS",
                      "FREE_JOINERS", "WINDOW_JOINERS", "POLL_MS",
                      "DOOR_HEARTBEAT_MS", "UUID_RE", "sxTimers"], '''\
    var RELAY_PATH = "api/relay.php";
    var MCP_ROOM_URL = "https://capades.io/mcp/room";
    var MCP_POLL_MS = 2000;
    var FREE_JOINERS = 5;
    var WINDOW_JOINERS = 25;
    var POLL_MS = 1500;
    var DOOR_HEARTBEAT_MS = 30000;
    var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    /* sxLocalStore: shared family adapter in
       10h0-sentinel-helpers.js (Phase 1 slice D), aliased
       below with the other seam-1 helpers. */
    /* Same call-time resolution for timers: TimerManager in the
       browser, raw globals under Node. One-shot UI/debounce and
       facilitator-speech watchdog timers route here; poll/clock
       timers stay raw at their sites (pagehide clearing would
       kill them across a bfcache restore with no pageshow
       re-arm). */
    function sxTimers() {
        var rt = (typeof window !== "undefined" && window.SexcapadesRuntime) ||
            (typeof SexcapadesRuntime !== "undefined" ? SexcapadesRuntime : null);
        if (rt && rt.TimerManager) return rt.TimerManager;
        return { setTimeout: setTimeout, setInterval: setInterval };
    }
'''),
    "@ui": (["ui", "roomStore", "syncRoomStore"], '''\
    /* ui is the one mutable var dep: a plain object literal,
       never reassigned, only mutated, so every satellite that
       receives it shares one live binding. Defined here, before
       its first consumer (reason-actions). */
    var ui = { session: null, root: null, pendingJoin: null,
        pendingAgenda: null, promptContext: null,
        facilitatorMode: null, renderSig: "", clockTimer: null,
        sendTimer: null, autoJoinCode: null, mcp: null,
        mcpTransport: null, topicCatalogOverride: null,
        pendingReasonHighlights: [], qrScan: null };
    /* Unified reactive RoomStore (P3): single source of truth
       shared between Stager (10g0) and Session (10h*). */
    var roomStore = (typeof window !== "undefined" && window.SX && window.SX.sxRoomStore) ||
        (typeof require === "function" ? require("./01d-room-store.js") : null);
    function syncRoomStore(reason) {
        if (!roomStore || typeof roomStore.syncFromSentinel !== "function") return false;
        return roomStore.syncFromSentinel(ui, {
            isConsoleOnly: scope.isConsoleOnly,
            ownProfileIdentity: scope.ownProfileIdentity,
            roomOccupancy: scope.roomOccupancy,
            hostAssignmentOf: scope.hostAssignmentOf,
            mcpStatusText: scope.mcpStatusText,
            mcpStatusTip: scope.mcpStatusTip,
            voiceTransport: function () {
                try {
                    return (scope.sxLocalStore && scope.sxLocalStore().get("sxVoiceTransportDefault")) || "";
                } catch (e) { return ""; }
            }
        }, reason);
    }
'''),
    "@lost-cue": (["LOST_CUE_COOLDOWN_MS"], '''\
    var LOST_CUE_COOLDOWN_MS = 10 * 60 * 1000;
'''),
}

# 10h0 helpers exports more than the room wires (WORDS, cleanId*,
# sxTooltipAttr, ... are consumed elsewhere); pick exactly the
# names the hand wiring destructured into scope.
HELPERS_PICKS = ["b64u", "unb64u", "randId", "roomCode",
                 "keyPhrase", "esc", "uniq", "cloneJson",
                 "sxLocalStore", "stripForSpeech", "speakText"]

# Arity-preserving wrappers from the hand wiring: (satellite, dep)
# -> parameter list. The generic wrapper is `function ()` with
# apply(null, arguments); these keep the dep's declared arity.
TYPED_WRAPPERS = {
    ("10h10-sentinel-breakout.js", "buildGroupOverlay"): "s",
    ("10h10-sentinel-breakout.js", "flattenRatingLeaves"): "rating, labels",
    ("10h34-sentinel-reason-actions.js", "displayedTopicId"): "s",
    ("10h34-sentinel-reason-actions.js", "isPersonRecipient"): "v",
    ("10h34-sentinel-reason-actions.js", "reasonPanelHtml"): "s, topicId",
    ("10h34-sentinel-reason-actions.js", "normalizeReasonRef"): "r",
    ("10h34-sentinel-reason-actions.js", "toggleGhostReason"): "r",
    ("10h34-sentinel-reason-actions.js", "topicReasonGroups"): "topicId",
    ("10h34-sentinel-reason-actions.js", "validateReasonHighlights"): "raw",
    ("10h34-sentinel-reason-actions.js", "reasonHighlightKey"): "r",
    ("10h15-sentinel-livekit.js", "voiceHostSessionLost"): "s, v",
    ("10h18-sentinel-respond-render.js", "whisperTargets"): "s",
    ("10h18-sentinel-respond-render.js", "whisperListHtml"): "s",
    ("10h33-sentinel-whisper-tabletop.js", "whisperTargets"): "s",
}

# Preserved quirks -- exact hand-wiring semantics, suspected
# latent bugs, NOT silently fixed by this refactor (flagged to
# the owner 2026-12-22; fixing either is a behavior change that
# wants its own live proof):
#  - livekit sendWhisper: direct reference to a local wired
#    later in stage B, so livekit captured undefined.
#  - respond-render PULSE_CUE_COOLDOWN_MS: scope read in stage
#    B of a name stage D publishes, so it captured undefined.
DEP_OVERRIDES = {
    ("10h15-sentinel-livekit.js", "sendWhisper"): "sendWhisper",
    ("10h18-sentinel-respond-render.js",
     "PULSE_CUE_COOLDOWN_MS"): "scope.PULSE_CUE_COOLDOWN_MS",
}

# Ordered export surface (420). Plain names are read from scope;
# EXPORT_SPECIALS gives the verbatim value expression for the
# rest, and the scope names each expression needs.
EXPECTED_EXPORT_COUNT = 420  # 418 (incl. roomOccupancy/effectiveReplyMode/enforceSoloReplyMode) + P3 roomStore & domains
EXPORTS = """
    Session seal open keyFromPhrase importRoomKey exportRoomKey
    deviceEndpoint devicePack deviceUnpack deviceAddress verificationCode openPrivateCards
    makeKeyPair exportPub pairwiseKey roomCode keyPhrase FREE_JOINERS
    WINDOW_JOINERS normalizeRoomCapEntitlement roomCapEntitlement stagedEntryCountsAsIndividual applyPackUpdate packMember
    ratingSurface claimSurface surfaceNotice guestLimit admissionGate inviteRosterMember
    syncPeers broadcastSyncEntry roomCapState roomCapGate roomCapSummaryText syncRoomCapInfo
    refreshRoomCap DOOR_HEARTBEAT_MS maybePostDoorHeartbeat roomCapRemovedKeys removeRoomPerson useRoomWindow
    persistActiveRoom readActiveRoom clearActiveRoom ACTIVE_ROOM_KEY persistMcpBinding readMcpBinding
    clearMcpBinding restoreMcpBinding MCP_BIND_KEY forwardAgendaToMcp parseRoomQrPayload acceptRoomQrPayload
    startRoomQrScan stopRoomQrScan openJoinScanner joinProfileOptions savedJoinProfiles refreshJoinProfilePicker
    selectedJoinProfile resetGuestExplicit joinPickerDiagnostic roomDisplayNameFor decodeRoomQrPhoto normalizeAgenda
    agendaQuestions normalizeReasonRef normalizeReasonHighlights validateReasonHighlights topicReasonGroups extractRoomReasons
    reasonHighlightProtocol taxoPolemicsProtocol extractRoomBreadcrumb normalizeBreadcrumb breadcrumbNoteText recordBreadcrumbAsHost
    applyReasonHighlightsAsHost reasonPanelHtml validateVisual visualPanelHtml toggleInfluentialReason undiscussedReasonPicks
    signalUndiscussedReasons agendaStepForTopic extractRoomFocus focusInstruction mandatoryTopicSyncProtocol FACILITATOR_MODES
    normalizeFacilitatorMode defaultFacilitatorMode currentFacilitatorMode facilitatorModeText facilitatorModeHtml agendaPreviewHtml
    setScribeForm currentScribeForm setterEnabled setSetterEnabled currentCarry setCarry
    carrySwitchHtml carryLabels sessionZeroDiscussionText presentationLevelText setPresentationLevel currentPresentationLevel
    setFacilitatorMode ensureOwnRecordingProfile collectAgenda normalizeHostAssignment hostAssignmentOf isCohost
    canControlRoom isConsoleOnly memberConsoleOnly setRatingParticipation orderedMemberIds applyHostAssignment
    setHostAssignment setCohostByProfileUuid sendCohostIntent cohostPreselectIds setCohostPreselect successorCandidate
    handleHostDeparture normalizeRoomConfig currentRoomConfig configNeedsAllow configSummaryText applyRoomConfig
    roomOccupancy effectiveReplyMode enforceSoloReplyMode
    allowPendingConfig rejectPendingConfig forwardConfigToMcp liveConfigProtocolText richPromptContextText shuffledExplorationText
    groupSharedRatingsPromptText promptContextFor oneFlushPipelineText agendaFromPromptOpts promptFocusInstruction roomStateForLlm
    applyLlmReply serverClockStepAt applyServerClock clockStepsMetadata stripForSpeech speakText
    focusTopic openAgendaRoom reviewDeck displayedTopicId setLocalReview stepLocalReview
    reviewNavHtml normalizeFloorState applyFloorAction tapFloor
    handleFloorIntent floorHtml FLOOR_IDLE_MS normalizeNudge nudgeTally nudgeSummaryText
    sendNudge defaultShareConsent normalizeShareConsent roomShareCeiling shareScopeAllows shareRecipientAllows
    shareAllowsTopic shareConsentLabel defaultJoinShareConsent hostLoadClientProfile sanitizeProfileDetails PROFILE_DETAIL_FIELDS
    ownSharedRatings sendShareSnapshot setSharing sendRatingRecord sharingHtml sharingScopeHtml
    ownProfileIdentity profileUuidFor seatIdFor memberLabel normalizePreregistered loadPreregistered
    savePreregistered publicExpectedGroup preregisteredContributedTopics matchPreregistration claimAuthority enrollProfileDevice
    loadProfileDevices devicePubFingerprint profileClaimText signProfileClaim verifyProfileClaim deviceIdentity
    preregisteredRosterText confirmPreregBinding createRoomShell chooseRoomTopic copyPromptForAi roomShellState
    roomSessionState leftRoomCode leaveRoom pendingDeviceClaims enrollPendingDevice authenticateThisDevice
    thisDeviceEnrolled signDeviceAuth verifyDeviceAuth deviceKeyCodes parseRecipientKeyCode signProfileOffer
    openSealedProfile signDiscordShare signQrKey signOwnerAction recipientPub hostJoinLink
    bindAgendaToRoom refreshExpectedGroupToRoom loadPreregisteredForRoom identityLineHtml duplicateProfileSeats syncOwnIdentity
    mergeSyncEntries syncEntriesFor acceptProfileSync exchangeProfileSync resolveSyncConflict syncConflictsHtml
    buildParticipantsSnapshot buildOwnReceipt ownReceiptText normalizeRoomComment sendRoomComment sendRepairSignal
    convSummary convText forwardConvCountersToMcp hasAgeGatePass sexRoomGateBlocked mcpCreatePayload
    mcpAgendaPayload wanderingAllowed homeMapAddress fetchForeignTopic ensureForeignTopic homeProfilePid
    mcpPromptText createMcpBinding pollMcpOnce applyMcpEvent registerProposedTopic promoteCurrentProposedTopic
    vetoCurrentProposedTopic proposedTopicPanelHtml buildRatingStateSnapshot normalizeBreakout planBreakoutGroups breakoutSeatIds moveBreakoutMember breakoutAgeBand balancedSplitKeys
    loadStagedGroupPlan saveStagedGroupPlan assignStagedGroup normalizeStagedGroupPlan strategySplitEntries selfProvidedLevel
    GROUP_STRATEGIES splitSettings setSplitSettings splitControlsHtml breakoutGroupFor ownBreakoutGroup
    isBreakoutFacilitator breakoutActive breakoutWithMember breakoutWithoutMember breakoutAggregateText breakoutHtml
    normalizeCarrybackTheme carrybackSynthesisText normalizeDecisionState decisionStageAdvance breakoutDecisionHtml DECISION_STAGES
    normalizeCanonicalCandidate ownCanonicalCandidates canonicalCandidatePacketText canonicalFilterHtml offerCanonicalCandidates copyCanonicalPacket
    voiceScopeFor voicePlanFor voiceRoomName normalizeVoiceDescriptor voiceHtml voiceSetupHtml membersHtml
    voiceHostSessionLost facilitatorBridgeHtml queueFacilitatorSpeech speechChunks normalizeTabletop acceptTabletop
    dispatchTabletopAsHost sendTabletopResponse tabletopHtml rollDigital toggleFacilitatorBridge voiceRememberEnabled
    rememberedVoiceHostKey rememberVoiceHostKey forgetVoiceHostKey setVoiceRemember LIVEKIT_CLIENT_PIN livekitClientUrl
    verifyLivekitBytes startBreakout reconveneBreakout buildGroupOverlay groupOverlayHtml recordNoteAsHost
    recordMetaFeedbackAsHost developmentExportText normalizeRoomNote normalizeMetaFeedback normalizeGhostProposal validateGhostProposal
    ghostWidgetOverlay ghostPanelHtml ghostProtocol dispatchGhostAsHost applyGhostProposalAsParticipant confirmGhost
    dismissGhost toggleGhostReason ownGhostProposal forwardRatingStateToMcp sanitizeRatingForSteward ackMcpEvent
    syncHostFocusToMcp stopMcpPolling stopMcpBinding roomStateAggregateText MCP_ROOM_URL MCP_POLL_MS
    formatEstimate agendaOrderedTopicIds agendaTimingPlan reallocateAgendaTimings agendaSessionElapsedSec createAgendaClockState
    agendaClockElapsed agendaActorKind agendaClockTransition agendaClockVoiceAction agendaClockStateForSession applyAgendaClockToSession
    agendaClockVoice agendaClockControl agendaAdvanceDecision REVIEW_LONG_PRESS_MS classifyPress reviewNavGesture
    reviewNavGestureHints tallyAgendaSignals agendaActorForSession agendaPreviewState previewAgendaTopic clearAgendaPreview
    refreshAgendaTimingPlan focusPreviewedTopic recordAgendaSignal
    agendaPreviewOpts agendaClockResetHtml agendaClockFromVoice resetAgendaClock
    suggestTopicToFacilitator cueFacilitatorBind toggleAgendaClock pauseAgendaClock aiFocusTopic sendAgendaSignal bringAllLive applyReviewNavGesture handleAgendaControlClick transcriptFeedEntries
    transcriptFeedHtml transcriptHtml respondHtml echoFacilitatorWords queueTypedAsk cueRoomStart
    typedAsksForScope processTypedAnswers echoWorkerFacilitatorLines agentCapStale groupPositionsSummaryTip _setMcpTransport
    roomStore domains
    _ui _renderLive _boot _copyMcpPrompt _setCopyBtnLabel _finishCopyBtn
""".split()
EXPORT_SPECIALS = {
    "copyPromptForAi": (["ui", "buildUi", "copyMcpPrompt"], '''function (pressedBtn) {
                if (!ui.session || ui.session.role !== "host")
                    return Promise.resolve({ ok: false, error: "Start a room first, then copy the prompt." });
                buildUi();
                return Promise.resolve(copyMcpPrompt(ui.root, pressedBtn || null)).then(function (r) { return { ok: !!(r && r.copied), copied: !!(r && r.copied) }; });
            }'''),
    "domains": ([
        "roomStore", "syncRoomStore", "ui",
        "Session", "createRoomShell", "roomShellState", "roomSessionState",
        "leftRoomCode", "leaveRoom", "hostJoinLink", "roomOccupancy",
        "effectiveReplyMode", "enforceSoloReplyMode",
        "normalizeHostAssignment", "hostAssignmentOf", "isCohost", "canControlRoom",
        "isConsoleOnly", "memberConsoleOnly", "setRatingParticipation",
        "orderedMemberIds", "applyHostAssignment", "setHostAssignment",
        "setCohostByProfileUuid", "cohostPreselectIds", "setCohostPreselect",
        "syncOwnIdentity", "ownProfileIdentity",
        "MCP_ROOM_URL", "MCP_POLL_MS", "mcpPromptText", "createMcpBinding",
        "pollMcpOnce", "applyMcpEvent", "syncHostFocusToMcp", "stopMcpPolling",
        "stopMcpBinding", "roomStateAggregateText", "persistMcpBinding",
        "readMcpBinding", "clearMcpBinding", "restoreMcpBinding",
        "voiceScopeFor", "voicePlanFor", "voiceRoomName", "normalizeVoiceDescriptor",
        "voiceHtml", "voiceSetupHtml", "voiceHostSessionLost", "facilitatorBridgeHtml",
        "queueFacilitatorSpeech", "toggleFacilitatorBridge", "voiceRememberEnabled",
        "setVoiceRemember",
        "normalizeAgenda", "agendaQuestions", "collectAgenda", "focusTopic",
        "openAgendaRoom", "bindAgendaToRoom", "agendaOrderedTopicIds",
        "agendaTimingPlan", "agendaClockStateForSession", "resetAgendaClock",
        "toggleAgendaClock", "pauseAgendaClock",
        "normalizeBreakout", "planBreakoutGroups", "startBreakout",
        "reconveneBreakout", "loadStagedGroupPlan", "saveStagedGroupPlan",
        "assignStagedGroup", "strategySplitEntries", "breakoutActive",
        "breakoutGroupFor", "ownBreakoutGroup"
    ], '''{
                store: { roomStore: roomStore, syncRoomStore: syncRoomStore, ui: ui },
                session: { Session: Session, createRoomShell: createRoomShell, roomShellState: roomShellState, roomSessionState: roomSessionState, leftRoomCode: leftRoomCode, leaveRoom: leaveRoom, hostJoinLink: hostJoinLink, roomOccupancy: roomOccupancy, effectiveReplyMode: effectiveReplyMode, enforceSoloReplyMode: enforceSoloReplyMode },
                hostSeat: { normalizeHostAssignment: normalizeHostAssignment, hostAssignmentOf: hostAssignmentOf, isCohost: isCohost, canControlRoom: canControlRoom, isConsoleOnly: isConsoleOnly, memberConsoleOnly: memberConsoleOnly, setRatingParticipation: setRatingParticipation, orderedMemberIds: orderedMemberIds, applyHostAssignment: applyHostAssignment, setHostAssignment: setHostAssignment, setCohostByProfileUuid: setCohostByProfileUuid, cohostPreselectIds: cohostPreselectIds, setCohostPreselect: setCohostPreselect, syncOwnIdentity: syncOwnIdentity, ownProfileIdentity: ownProfileIdentity },
                mcp: { MCP_ROOM_URL: MCP_ROOM_URL, MCP_POLL_MS: MCP_POLL_MS, mcpPromptText: mcpPromptText, createMcpBinding: createMcpBinding, pollMcpOnce: pollMcpOnce, applyMcpEvent: applyMcpEvent, syncHostFocusToMcp: syncHostFocusToMcp, stopMcpPolling: stopMcpPolling, stopMcpBinding: stopMcpBinding, roomStateAggregateText: roomStateAggregateText, persistMcpBinding: persistMcpBinding, readMcpBinding: readMcpBinding, clearMcpBinding: clearMcpBinding, restoreMcpBinding: restoreMcpBinding },
                voice: { voiceScopeFor: voiceScopeFor, voicePlanFor: voicePlanFor, voiceRoomName: voiceRoomName, normalizeVoiceDescriptor: normalizeVoiceDescriptor, voiceHtml: voiceHtml, voiceSetupHtml: voiceSetupHtml, voiceHostSessionLost: voiceHostSessionLost, facilitatorBridgeHtml: facilitatorBridgeHtml, queueFacilitatorSpeech: queueFacilitatorSpeech, toggleFacilitatorBridge: toggleFacilitatorBridge, voiceRememberEnabled: voiceRememberEnabled, setVoiceRemember: setVoiceRemember },
                agenda: { normalizeAgenda: normalizeAgenda, agendaQuestions: agendaQuestions, collectAgenda: collectAgenda, focusTopic: focusTopic, openAgendaRoom: openAgendaRoom, bindAgendaToRoom: bindAgendaToRoom, agendaOrderedTopicIds: agendaOrderedTopicIds, agendaTimingPlan: agendaTimingPlan, agendaClockStateForSession: agendaClockStateForSession, resetAgendaClock: resetAgendaClock, toggleAgendaClock: toggleAgendaClock, pauseAgendaClock: pauseAgendaClock },
                breakout: { normalizeBreakout: normalizeBreakout, planBreakoutGroups: planBreakoutGroups, startBreakout: startBreakout, reconveneBreakout: reconveneBreakout, loadStagedGroupPlan: loadStagedGroupPlan, saveStagedGroupPlan: saveStagedGroupPlan, assignStagedGroup: assignStagedGroup, strategySplitEntries: strategySplitEntries, breakoutActive: breakoutActive, breakoutGroupFor: breakoutGroupFor, ownBreakoutGroup: ownBreakoutGroup }
            }'''),
    "_setMcpTransport": (["ui"],
                         "function (fn) { ui.mcpTransport = fn; }"),
    "_ui": (["ui"], "ui"),
    "_renderLive": (["renderLive"], "renderLive"),
    "_boot": (["boot"], "boot"),
    "_copyMcpPrompt": (["copyMcpPrompt"], "copyMcpPrompt"),
    "_setCopyBtnLabel": (["setCopyBtnLabel"], "setCopyBtnLabel"),
    "_finishCopyBtn": (["finishCopyBtn"], "finishCopyBtn"),
}

# ------------------------------------------------------------- satellite parse
class WiringError(Exception):
    pass


def _brace_match(s, i):
    """Index of the '}' matching s[i] == '{', skipping strings
    and comments. Regex literals in return/deps objects would
    confuse this; the generator errors on any entry it cannot
    read as a plain `key: key`, so that fails loud, not silent."""
    depth, j = 0, i
    while j < len(s):
        c = s[j]
        if c in "\"'`":
            q, j = c, j + 1
            while j < len(s):
                if s[j] == "\\":
                    j += 2
                    continue
                if s[j] == q:
                    break
                j += 1
        elif c == "/" and s[j + 1:j + 2] == "/":
            j = s.find("\n", j)
        elif c == "/" and s[j + 1:j + 2] == "*":
            j = s.find("*/", j) + 1
        elif c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return j
        j += 1
    raise WiringError("unbalanced braces")


def _object_entries(body, where):
    """Top-level (key, value-text) pairs of an object literal body."""
    parts, depth, start, j = [], 0, 0, 0
    while j < len(body):
        c = body[j]
        if c in "\"'`":
            q, j = c, j + 1
            while j < len(body):
                if body[j] == "\\":
                    j += 2
                    continue
                if body[j] == q:
                    break
                j += 1
        elif c == "/" and body[j + 1:j + 2] == "/":
            j = body.find("\n", j)
        elif c == "/" and body[j + 1:j + 2] == "*":
            j = body.find("*/", j) + 1
        elif c in "{[(":
            depth += 1
        elif c in "}])":
            depth -= 1
        elif c == "," and depth == 0:
            parts.append(body[start:j])
            start = j + 1
        j += 1
    parts.append(body[start:])
    out = []
    for part in parts:
        part = re.sub(r"/\*.*?\*/", "", part, flags=re.S).strip()
        if not part:
            continue
        m = re.match(r"(\w+)\s*:\s*(.+)$", part, re.S)
        if not m:
            raise WiringError("%s: unreadable entry %r" % (where, part[:60]))
        out.append((m.group(1), m.group(2).strip()))
    return out


def parse_satellite(fname):
    """(deps, return keys, window global) for one satellite."""
    path = os.path.join(MODULES, fname)
    if not os.path.exists(path):
        raise WiringError("manifest satellite missing: " + fname)
    with open(path, encoding="utf-8") as fh:
        s = fh.read()
    globals_ = re.findall(r"window\.(__\w+) = api;", s)
    if len(globals_) != 1:
        raise WiringError("%s: expected one window.__* = api, got %r"
                          % (fname, globals_))
    if "function create(deps)" not in s:
        idx = s.rfind("var api = {")
        if idx < 0:
            raise WiringError(fname + ": no create(deps), no var api")
        end = _brace_match(s, s.index("{", idx))
        keys = [k for k, v in _object_entries(
            s[s.index("{", idx) + 1:end], fname + " api")]
        return [], keys, globals_[0]
    deps = []
    for local, dep in re.findall(r"(\w+)\s*=\s*deps\.(\w+)", s):
        if local != dep:
            raise WiringError("%s: renamed dep %s = deps.%s; wiring "
                              "passes same-name deps only"
                              % (fname, local, dep))
        if dep not in deps:
            deps.append(dep)
    stray = set(re.findall(r"deps\.(\w+)", s)) - set(deps)
    if stray:
        raise WiringError("%s: deps read outside header %r; declare "
                          "them in the header" % (fname, sorted(stray)))
    # The api object may carry extra direct exports beside
    # create (e.g. livekit's createByokPartialCutter, consumed
    # unwired); create: create must be among them.
    tail = s.rfind("var api = {")
    if tail >= 0:
        api_end = _brace_match(s, s.index("{", tail))
        api_entries = dict(_object_entries(
            s[s.index("{", tail) + 1:api_end], fname + " api"))
        if api_entries.get("create") != "create":
            tail = -1
    ridx = s.rfind("return {", 0, tail) if tail >= 0 else -1
    if tail < 0 or ridx < 0:
        raise WiringError(fname + ": cannot find create() return object")
    end = _brace_match(s, s.index("{", ridx))
    keys = []
    for k, v in _object_entries(s[s.index("{", ridx) + 1:end],
                                fname + " return"):
        if v != k:
            raise WiringError("%s: return entry %s: %s; wiring "
                              "destructures same-name returns only"
                              % (fname, k, v[:40]))
        keys.append(k)
    return deps, keys, globals_[0]


# ------------------------------------------------------------------ emission
def pack(items, indent, width=100):
    """Join item strings with ', ' into lines of at most width;
    first line prefixed with indent, continuations indented
    four more; no trailing comma on the last item."""
    cont = indent + "    "
    lines, cur = [], indent
    for i, item in enumerate(items):
        piece = item + ("," if i < len(items) - 1 else "")
        if cur.strip() and len(cur) + 1 + len(piece) > width:
            lines.append(cur)
            cur = cont + piece
        else:
            cur = cur + (" " if cur.strip() else "") + piece
    if cur.strip():
        lines.append(cur)
    return lines


def header(fname, global_name, what):
    return """/* ================================================================
   %s -- GENERATED by app/data/generate-sentinel-wiring.py.
   DO NOT EDIT. Regenerate: python3 app/data/generate-sentinel-wiring.py
   Check freshness:       python3 app/data/generate-sentinel-wiring.py --check
   %s
   Loaded before 10h-sentinel-room.js in the bundle; required
   directly under Node. Deps/returns are derived from the
   satellite modules; see the generator for the manifest and
   the dep-passing rule.
   ================================================================ */
(function () {
    "use strict";

    function create(scope) {
""" % (fname, what)


def footer(global_name):
    return """    }
    var api = { create: create };
    if (typeof window !== "undefined") window.%s = api;
    if (typeof globalThis !== "undefined") globalThis.%s = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
""" % (global_name, global_name)


def build():
    """Return {output filename: generated text}. Raises
    WiringError on any inconsistency."""
    # Flatten manifest; parse satellites; map producers.
    flat = []          # (stage idx, entry) in wiring order
    sats = {}          # fname -> (deps, keys, global)
    for si, (_, _, entries) in enumerate(STAGES):
        for entry in entries:
            flat.append((si, entry))
            if not isinstance(entry, str):
                sats[entry[0]] = parse_satellite(entry[0])
    producer = {}      # name -> (flat idx, stage idx, source label)
    for idx, (si, entry) in enumerate(flat):
        if isinstance(entry, str):
            names, label = LOCALS[entry][0], "locals " + entry
        else:
            fname, _, apivar = entry
            keys = sats[fname][1]
            names = HELPERS_PICKS if apivar is None else keys
            label = fname
            if apivar is None:
                missing = [n for n in names if n not in keys]
                if missing:
                    raise WiringError("HELPERS_PICKS not exported by "
                                      "%s: %r" % (fname, missing))
        for name in names:
            if name in producer:
                raise WiringError("duplicate producer for %s: %s and %s"
                                  % (name, producer[name][2], label))
            producer[name] = (idx, si, label)
    # Manifest hygiene: typed wrappers / overrides must name a
    # real dep of a wired satellite.
    for table, label in ((TYPED_WRAPPERS, "TYPED_WRAPPERS"),
                         (DEP_OVERRIDES, "DEP_OVERRIDES")):
        for fname, dep in table:
            if fname not in sats or dep not in sats[fname][0]:
                raise WiringError("%s: stale entry (%s, %s)"
                                  % (label, fname, dep))
    if len(EXPORTS) != EXPECTED_EXPORT_COUNT:
        raise WiringError("EXPORTS has %d names, expected %d "
                          "(EXPECTED_EXPORT_COUNT)"
                          % (len(EXPORTS), EXPECTED_EXPORT_COUNT))
    if len(set(EXPORTS)) != len(EXPORTS):
        raise WiringError("EXPORTS has duplicate names")
    for name in EXPORTS:
        if name not in EXPORT_SPECIALS and name not in producer:
            raise WiringError("export %s has no producer" % name)
    for name, (needs, _) in EXPORT_SPECIALS.items():
        if name not in EXPORTS:
            raise WiringError("EXPORT_SPECIALS %s not in EXPORTS" % name)
        for need in needs:
            if need not in producer:
                raise WiringError("export special %s needs %s, "
                                  "which has no producer" % (name, need))

    def dep_expr(idx, si, fname, dep):
        if (fname, dep) in DEP_OVERRIDES:
            return DEP_OVERRIDES[(fname, dep)]
        if dep not in producer:
            raise WiringError("%s depends on %s, which nothing "
                              "produces" % (fname, dep))
        pidx, psi, _ = producer[dep]
        if pidx < idx:
            return dep
        target = dep if psi == si else "scope." + dep
        if (fname, dep) in TYPED_WRAPPERS:
            params = TYPED_WRAPPERS[(fname, dep)]
            return "function (%s) { return %s(%s); }" % (
                params, target, params)
        return "function () { return %s.apply(null, arguments); }" % target

    outputs = {}
    for si, (out_name, global_name, entries) in enumerate(STAGES):
        stage_flat = [(i, e) for i, (s2, e) in enumerate(flat)
                      if s2 == si]
        # Stage-head scope reads: direct deps produced by an
        # earlier stage (locals of stage A included), in
        # producer order.
        head = []
        for idx, entry in stage_flat:
            if isinstance(entry, str) or entry[2] is None:
                continue
            for dep in sats[entry[0]][0]:
                if (entry[0], dep) in DEP_OVERRIDES or dep not in producer:
                    continue
                pidx, psi, _ = producer[dep]
                if pidx < idx and psi < si and dep not in head:
                    head.append(dep)
        head.sort(key=lambda n: producer[n][0])
        lines = [header(out_name, global_name,
                        "Sentinel wiring stage %s: threads the shared "
                        "scope through %d satellites."
                        % ("ABCD"[si],
                           sum(1 for _, e in stage_flat
                               if not isinstance(e, str))))]
        if head:
            lines.append("        /* Names wired by earlier stages. */")
            lines += pack(["var " + head[0] + " = scope." + head[0]] +
                          ["%s = scope.%s" % (n, n) for n in head[1:]],
                          "        ")
            lines[-1] += ";"
            lines.append("")
        produced, modvars, local_names = [], [], []
        for idx, entry in stage_flat:
            if isinstance(entry, str):
                names, text = LOCALS[entry]
                local_names += names
                lines.append(text.rstrip("\n"))
                lines.append("")
                continue
            fname, modvar, apivar = entry
            deps, keys, sat_global = sats[fname]
            modvars.append(modvar)
            if apivar is not None:
                modvars.append(apivar)
            lines.append("    /* %s */" % fname)
            lines.append('    var %s = (typeof require === "function")'
                         % modvar)
            lines.append('        ? require("./%s")' % fname)
            lines.append('        : ((typeof window !== "undefined" && '
                         'window.%s) ||' % sat_global)
            lines.append('            (typeof globalThis !== "undefined" '
                         '&& globalThis.%s));' % sat_global)
            if apivar is None:
                names = HELPERS_PICKS
                lines += pack(
                    ["var %s = %s.%s" % (names[0], modvar, names[0])] +
                    ["%s = %s.%s" % (n, modvar, n) for n in names[1:]],
                    "    ")
                lines[-1] += ";"
            else:
                names = keys
                lines.append("    var %s = %s.create({" % (apivar, modvar))
                lines += pack(["%s: %s" % (d, dep_expr(idx, si, fname, d))
                               for d in deps], "        ")
                lines.append("    });")
                lines += pack(
                    ["var %s = %s.%s" % (names[0], apivar, names[0])] +
                    ["%s = %s.%s" % (n, apivar, n) for n in names[1:]],
                    "    ")
                lines[-1] += ";"
            produced += names
            lines.append("")
        lines.append("        /* Publish this stage's names into "
                     "the shared scope. */")
        publish = ["scope.%s = %s;" % (n, n)
                   for n in produced + modvars + local_names]
        # Pack publish statements several per line.
        cur = "        "
        for stmt in publish:
            if cur.strip() and len(cur) + 1 + len(stmt) > 100:
                lines.append(cur)
                cur = "        " + stmt
            else:
                cur = cur + (" " if cur.strip() else "") + stmt
        if cur.strip():
            lines.append(cur)
        lines.append("        return scope;")
        outputs[out_name] = "\n".join(lines) + "\n" + footer(global_name)

    # Export api.
    out_name, global_name = EXPORT_FILE
    needs = []
    for name in EXPORTS:
        for need in (EXPORT_SPECIALS[name][0]
                     if name in EXPORT_SPECIALS else [name]):
            if need not in needs:
                needs.append(need)
    needs.sort(key=lambda n: producer[n][0])
    lines = [header(out_name, global_name,
                    "The %d-name export api object, read from the "
                    "shared wiring scope." % len(EXPORTS))]
    lines += pack(["var %s = scope.%s" % (needs[0], needs[0])] +
                  ["%s = scope.%s" % (n, n) for n in needs[1:]],
                  "        ")
    lines[-1] += ";"
    lines.append("        var api = {")
    entries = []
    for name in EXPORTS:
        if name in EXPORT_SPECIALS:
            entries.append("%s: %s" % (name, EXPORT_SPECIALS[name][1]))
        else:
            entries.append("%s: %s" % (name, name))
    lines += pack(entries, "            ")
    lines.append("        };")
    lines.append("        return api;")
    outputs[out_name] = "\n".join(lines) + "\n" + footer(global_name)
    return outputs


def main(argv):
    check = "--check" in argv
    try:
        outputs = build()
    except WiringError as e:
        print("generate-sentinel-wiring: " + str(e), file=sys.stderr)
        return 1
    stale = []
    for name in sorted(outputs):
        path = os.path.join(MODULES, name)
        current = None
        if os.path.exists(path):
            with open(path, encoding="utf-8") as fh:
                current = fh.read()
        if current != outputs[name]:
            stale.append(name)
            if not check:
                with open(path, "w", encoding="utf-8", newline="\n") as f:
                    f.write(outputs[name])
    if check and stale:
        print("generate-sentinel-wiring: stale generated wiring: "
              + ", ".join(stale)
              + "\n  regenerate: python3 app/data/generate-sentinel-wiring.py",
              file=sys.stderr)
        return 1
    print("generate-sentinel-wiring: %s (%d files)"
          % ("check ok" if check else
             ("rewrote " + ", ".join(stale) if stale else "already fresh"),
             len(outputs)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
