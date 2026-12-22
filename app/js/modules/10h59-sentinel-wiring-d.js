/* ================================================================
   10h59-sentinel-wiring-d.js — Session room, Phase 3 seam
   (wiring stage D: host-assignment/voice-nudge-counters/own-profile-prereg/
   build-ui/start-lookup-join/focus-advance/share-comment-private/
   lost-pulse/floor-actions/followup-pause-llm/captions-breakout/
   live-core wiring, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Wiring moved
   verbatim; names from earlier wiring stages are destructured
   from the shared scope, forward lazy wrappers resolve via
   scope at call time, and this stage's names are written
   back into scope for later stages and the export api.
   ================================================================ */
(function () {
    "use strict";

    function create(scope) {
        /* Names wired by earlier stages. */
        var b64u = scope.b64u, unb64u = scope.unb64u, randId = scope.randId,
            roomCode = scope.roomCode, keyPhrase = scope.keyPhrase, esc = scope.esc,
            uniq = scope.uniq, cloneJson = scope.cloneJson, sxLocalStore = scope.sxLocalStore,
            keyFromPhrase = scope.keyFromPhrase, importRoomKey = scope.importRoomKey,
            exportRoomKey = scope.exportRoomKey, open = scope.open,
            makeKeyPair = scope.makeKeyPair, exportPub = scope.exportPub,
            pairwiseKey = scope.pairwiseKey, deviceEndpoint = scope.deviceEndpoint,
            devicePack = scope.devicePack, openPrivateCards = scope.openPrivateCards,
            relay = scope.relay, roomCapFreemium = scope.roomCapFreemium,
            stagedEntryCapKey = scope.stagedEntryCapKey, roomCapState = scope.roomCapState,
            roomCapGate = scope.roomCapGate, syncRoomCapInfo = scope.syncRoomCapInfo,
            postDoorState = scope.postDoorState, refreshRoomCap = scope.refreshRoomCap,
            syncRoomCapTokens = scope.syncRoomCapTokens,
            sanitizeProfileDetails = scope.sanitizeProfileDetails,
            ownProfileDetails = scope.ownProfileDetails, ownJoinAvatar = scope.ownJoinAvatar,
            defaultShareConsent = scope.defaultShareConsent,
            defaultJoinShareConsent = scope.defaultJoinShareConsent,
            roomShareCeiling = scope.roomShareCeiling,
            normalizeShareConsent = scope.normalizeShareConsent,
            agendaTopicIds = scope.agendaTopicIds, shareScopeAllows = scope.shareScopeAllows,
            clearSharedMember = scope.clearSharedMember,
            shareConsentLabel = scope.shareConsentLabel,
            BREAKOUT_DEFAULT_SIZE = scope.BREAKOUT_DEFAULT_SIZE,
            normalizeBreakout = scope.normalizeBreakout, breakoutActive = scope.breakoutActive,
            breakoutGroupFor = scope.breakoutGroupFor, ownBreakoutGroup = scope.ownBreakoutGroup,
            isBreakoutFacilitator = scope.isBreakoutFacilitator,
            planBreakoutGroups = scope.planBreakoutGroups,
            ownReasonWeights = scope.ownReasonWeights, updateReasonPanel = scope.updateReasonPanel,
            toggleInfluentialReason = scope.toggleInfluentialReason,
            normalizeAgenda = scope.normalizeAgenda, agendaQuestions = scope.agendaQuestions,
            agendaStepForTopic = scope.agendaStepForTopic,
            extractRoomFocus = scope.extractRoomFocus,
            reasonHighlightKey = scope.reasonHighlightKey,
            validateReasonHighlights = scope.validateReasonHighlights,
            extractRoomReasons = scope.extractRoomReasons,
            extractRoomBreadcrumb = scope.extractRoomBreadcrumb,
            recordBreadcrumbAsHost = scope.recordBreadcrumbAsHost,
            ownGhostProposal = scope.ownGhostProposal,
            ghostWidgetOverlay = scope.ghostWidgetOverlay,
            flushGhostStatesToMcp = scope.flushGhostStatesToMcp,
            updateGhostPanel = scope.updateGhostPanel,
            proposedTopicRecord = scope.proposedTopicRecord, setLocalReview = scope.setLocalReview,
            ratingSummary = scope.ratingSummary, voiceButtonErrorHtml = scope.voiceButtonErrorHtml,
            providerDegradeHtml = scope.providerDegradeHtml, aiFocusTopic = scope.aiFocusTopic,
            agendaElapsedSec = scope.agendaElapsedSec, relayClock = scope.relayClock,
            tickAgendaTimer = scope.tickAgendaTimer, MCP_ROOM_URL = scope.MCP_ROOM_URL,
            UUID_RE = scope.UUID_RE, ui = scope.ui,
            LOST_CUE_COOLDOWN_MS = scope.LOST_CUE_COOLDOWN_MS, sxTimers = scope.sxTimers,
            updateGroupOverlayPanel = scope.updateGroupOverlayPanel,
            distributeVoiceCapabilities = scope.distributeVoiceCapabilities,
            facilitatorBridgeState = scope.facilitatorBridgeState,
            leaveVoiceRoom = scope.leaveVoiceRoom, maybeAutoVoice = scope.maybeAutoVoice,
            pumpFacilitatorSpeech = scope.pumpFacilitatorSpeech,
            queueTypedAsk = scope.queueTypedAsk, relayVoiceConsent = scope.relayVoiceConsent,
            voiceConsentOwnVeilRevoke = scope.voiceConsentOwnVeilRevoke,
            transcriptHtml = scope.transcriptHtml, respondHtml = scope.respondHtml,
            consentCharterPopupHtml = scope.consentCharterPopupHtml,
            guidePlayByPlayHtml = scope.guidePlayByPlayHtml,
            guideAgendaWasOpen = scope.guideAgendaWasOpen, writeGuideSlot = scope.writeGuideSlot,
            membersHtml = scope.membersHtml, nudgeHtml = scope.nudgeHtml,
            updateNudgePanel = scope.updateNudgePanel, sharingHtml = scope.sharingHtml,
            headerPanel = scope.headerPanel, identityPanel = scope.identityPanel,
            doorPanel = scope.doorPanel, topicPanel = scope.topicPanel,
            assemblePanel = scope.assemblePanel, Session = scope.Session,
            directPeer = scope.directPeer, endPrivateSession = scope.endPrivateSession,
            forwardAgendaToMcp = scope.forwardAgendaToMcp,
            forwardConfigToMcp = scope.forwardConfigToMcp,
            sendCohostIntent = scope.sendCohostIntent, focusInstruction = scope.focusInstruction,
            devicePubFingerprint = scope.devicePubFingerprint,
            deviceIdentity = scope.deviceIdentity, loadProfileDevices = scope.loadProfileDevices,
            enrollProfileDevice = scope.enrollProfileDevice, claimAuthority = scope.claimAuthority,
            postJoin = scope.postJoin, syncSkinOf = scope.syncSkinOf,
            stampSyncTopic = scope.stampSyncTopic, ratingSurface = scope.ratingSurface,
            sendPackUpdate = scope.sendPackUpdate, syncPeers = scope.syncPeers,
            exchangeProfileSync = scope.exchangeProfileSync,
            broadcastSyncEntry = scope.broadcastSyncEntry, flankLabels = scope.flankLabels,
            topicCatalog = scope.topicCatalog, topicLabel = scope.topicLabel,
            isMapTopic = scope.isMapTopic, wanderingAllowed = scope.wanderingAllowed,
            ensureForeignTopic = scope.ensureForeignTopic, homeProfilePid = scope.homeProfilePid,
            foreignTopicRecord = scope.foreignTopicRecord, collectAgenda = scope.collectAgenda,
            agendaFromPromptOpts = scope.agendaFromPromptOpts,
            setJoinEntryOpen = scope.setJoinEntryOpen,
            maybeAutoJoinFromFragment = scope.maybeAutoJoinFromFragment,
            parseFragment = scope.parseFragment, roomDisplayNameFor = scope.roomDisplayNameFor,
            displayNameOverride = scope.displayNameOverride, myName = scope.myName,
            loadSavedJoinProfile = scope.loadSavedJoinProfile,
            joinProfileOptions = scope.joinProfileOptions,
            rememberedJoinProfilePid = scope.rememberedJoinProfilePid,
            rememberJoinProfilePid = scope.rememberJoinProfilePid,
            refreshJoinProfilePicker = scope.refreshJoinProfilePicker,
            resetGuestExplicit = scope.resetGuestExplicit,
            selectedJoinProfile = scope.selectedJoinProfile, wire = scope.wire,
            mcpPost = scope.mcpPost, roomSkin = scope.roomSkin,
            updateMcpPanel = scope.updateMcpPanel, syncHostFocusToMcp = scope.syncHostFocusToMcp,
            ackMcpEvent = scope.ackMcpEvent, mcpExpired = scope.mcpExpired,
            startMcpPolling = scope.startMcpPolling, stopMcpPolling = scope.stopMcpPolling,
            closeMcpBindingServer = scope.closeMcpBindingServer;
    /* Phase 3 seams (2026-12-22): host assignment, voice/
       nudge/counters, own profile/preregistration, build-UI/
       device, start/lookup/join, focus/advance, share/
       comment/private, lost/pulse, floor actions, follow-up/
       pause/LLM, captions/breakout and live core (ix +
       renderLive + restore + boot) live in 10h44-10h55,
       loaded before this module in the bundle and required
       directly under Node. Bodies moved verbatim. Wired
       here, after every earlier seam, so value deps are
       assigned; cross-cluster function deps and earlier
       seam captures of these names ride lazy wrappers that
       resolve at call time (the clusters call each other
       circularly). LOST_CUE_COOLDOWN_MS stays in the room:
       the flow seam create above captures it by value. */
    var _sentinelHostAssignment = (typeof require === "function")
        ? require("./10h44-sentinel-host-assignment.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HOST_ASSIGNMENT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HOST_ASSIGNMENT));
    var _sentinelHostAssignmentApi = _sentinelHostAssignment.create({
        broadcastFloor: function () {
            return broadcastFloor.apply(null, arguments); },
        broadcastFocus: function () {
            return broadcastFocus.apply(null, arguments); },
        clearSharedMember: clearSharedMember, cloneJson: cloneJson,
        normalizeShareConsent: normalizeShareConsent, refreshRoomCap: refreshRoomCap, relay: relay,
        sxLocalStore: sxLocalStore, syncRoomCapInfo: syncRoomCapInfo, ui: ui, uniq: uniq });
    var COHOST_PRESELECT_KEY = _sentinelHostAssignmentApi.COHOST_PRESELECT_KEY, validSeatId = _sentinelHostAssignmentApi.validSeatId,
        normalizeHostAssignment = _sentinelHostAssignmentApi.normalizeHostAssignment, hostAssignmentOf = _sentinelHostAssignmentApi.hostAssignmentOf,
        isCohost = _sentinelHostAssignmentApi.isCohost, canControlRoom = _sentinelHostAssignmentApi.canControlRoom,
        isConsoleOnly = _sentinelHostAssignmentApi.isConsoleOnly, memberConsoleOnly = _sentinelHostAssignmentApi.memberConsoleOnly,
        orderedMemberIds = _sentinelHostAssignmentApi.orderedMemberIds, applyHostAssignment = _sentinelHostAssignmentApi.applyHostAssignment,
        cohostPreselectIds = _sentinelHostAssignmentApi.cohostPreselectIds, setCohostPreselect = _sentinelHostAssignmentApi.setCohostPreselect,
        successorCandidate = _sentinelHostAssignmentApi.successorCandidate, scrubHostOnlyCopies = _sentinelHostAssignmentApi.scrubHostOnlyCopies,
        handleHostDeparture = _sentinelHostAssignmentApi.handleHostDeparture;
    var _sentinelVoiceNudgeCounters = (typeof require === "function")
        ? require("./10h45-sentinel-voice-nudge-counters.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_VOICE_NUDGE_COUNTERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_VOICE_NUDGE_COUNTERS));
    var _sentinelVoiceNudgeCountersApi = _sentinelVoiceNudgeCounters.create({
        agendaTopicIds: agendaTopicIds, breakoutActive: breakoutActive,
        defaultShareConsent: defaultShareConsent, isBreakoutFacilitator: isBreakoutFacilitator,
        mcpPost: mcpPost,
        memberConsoleOnly: function () {
            return memberConsoleOnly.apply(null, arguments); },
        memberLabel: function () {
            return memberLabel.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent, ownBreakoutGroup: ownBreakoutGroup,
        ratingSurface: ratingSurface, roomCode: roomCode, roomShareCeiling: roomShareCeiling,
        roomSkin: roomSkin, topicLabel: topicLabel, ui: ui });
    var voiceScopeFor = _sentinelVoiceNudgeCountersApi.voiceScopeFor, normalizeVoiceDescriptor = _sentinelVoiceNudgeCountersApi.normalizeVoiceDescriptor,
        voiceRoomName = _sentinelVoiceNudgeCountersApi.voiceRoomName, voicePlanFor = _sentinelVoiceNudgeCountersApi.voicePlanFor,
        normalizeNudge = _sentinelVoiceNudgeCountersApi.normalizeNudge, nudgeTally = _sentinelVoiceNudgeCountersApi.nudgeTally,
        nudgeSummaryText = _sentinelVoiceNudgeCountersApi.nudgeSummaryText, convLedger = _sentinelVoiceNudgeCountersApi.convLedger,
        convAdmitted = _sentinelVoiceNudgeCountersApi.convAdmitted, convSummary = _sentinelVoiceNudgeCountersApi.convSummary,
        convText = _sentinelVoiceNudgeCountersApi.convText, forwardConvCountersToMcp = _sentinelVoiceNudgeCountersApi.forwardConvCountersToMcp,
        convRecord = _sentinelVoiceNudgeCountersApi.convRecord, VISUAL_KINDS = _sentinelVoiceNudgeCountersApi.VISUAL_KINDS,
        VISUAL_SVG_MAX = _sentinelVoiceNudgeCountersApi.VISUAL_SVG_MAX, visualSvgSafe = _sentinelVoiceNudgeCountersApi.visualSvgSafe,
        validateVisual = _sentinelVoiceNudgeCountersApi.validateVisual;
    var _sentinelOwnProfilePrereg = (typeof require === "function")
        ? require("./10h46-sentinel-own-profile-prereg.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_OWN_PROFILE_PREREG) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_OWN_PROFILE_PREREG));
    var _sentinelOwnProfilePreregApi = _sentinelOwnProfilePrereg.create({
        UUID_RE: UUID_RE, agendaTopicIds: agendaTopicIds, clearSharedMember: clearSharedMember,
        cloneJson: cloneJson, exchangeProfileSync: exchangeProfileSync,
        flushCommentsToMcp: function () {
            return flushCommentsToMcp.apply(null, arguments); },
        flushGhostStatesToMcp: flushGhostStatesToMcp, foreignTopicRecord: foreignTopicRecord,
        forwardConfigToMcp: forwardConfigToMcp,
        forwardFloorToMcp: function () {
            return forwardFloorToMcp.apply(null, arguments); },
        forwardRatingStateToMcp: function () {
            return forwardRatingStateToMcp.apply(null, arguments); },
        homeProfilePid: homeProfilePid, isBreakoutFacilitator: isBreakoutFacilitator,
        isConsoleOnly: function () {
            return isConsoleOnly.apply(null, arguments); },
        joinProfileOptions: joinProfileOptions, loadSavedJoinProfile: loadSavedJoinProfile,
        mcpExpired: mcpExpired, normalizeShareConsent: normalizeShareConsent, postJoin: postJoin,
        randId: randId, relayVoiceConsent: relayVoiceConsent, rememberJoinProfilePid: rememberJoinProfilePid,
        rememberedJoinProfilePid: rememberedJoinProfilePid,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        roomCapGate: roomCapGate, roomCode: roomCode, roomDisplayNameFor: roomDisplayNameFor,
        roomSkin: roomSkin, shareScopeAllows: shareScopeAllows, stagedEntryCapKey: stagedEntryCapKey,
        startMcpPolling: startMcpPolling,
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, syncPeers: syncPeers,
        thisDeviceEnrolled: function () {
            return thisDeviceEnrolled.apply(null, arguments); },
        topicLabel: topicLabel, ui: ui, updateMcpPanel: updateMcpPanel });
    var ownProfileId = _sentinelOwnProfilePreregApi.ownProfileId, ownRatingRecord = _sentinelOwnProfilePreregApi.ownRatingRecord,
        ownAllRatings = _sentinelOwnProfilePreregApi.ownAllRatings, ownSharedRatings = _sentinelOwnProfilePreregApi.ownSharedRatings,
        profileUuidFor = _sentinelOwnProfilePreregApi.profileUuidFor, ownProfileIdentity = _sentinelOwnProfilePreregApi.ownProfileIdentity,
        isGenericRoomName = _sentinelOwnProfilePreregApi.isGenericRoomName, ensureAddressableRoomName = _sentinelOwnProfilePreregApi.ensureAddressableRoomName,
        ensureOwnRecordingProfile = _sentinelOwnProfilePreregApi.ensureOwnRecordingProfile, roomSeatStore = _sentinelOwnProfilePreregApi.roomSeatStore,
        seatIdFor = _sentinelOwnProfilePreregApi.seatIdFor, ACTIVE_ROOM_KEY = _sentinelOwnProfilePreregApi.ACTIVE_ROOM_KEY,
        persistActiveRoom = _sentinelOwnProfilePreregApi.persistActiveRoom, readActiveRoom = _sentinelOwnProfilePreregApi.readActiveRoom,
        clearActiveRoom = _sentinelOwnProfilePreregApi.clearActiveRoom, MCP_BIND_KEY = _sentinelOwnProfilePreregApi.MCP_BIND_KEY,
        persistMcpBinding = _sentinelOwnProfilePreregApi.persistMcpBinding, readMcpBinding = _sentinelOwnProfilePreregApi.readMcpBinding,
        clearMcpBinding = _sentinelOwnProfilePreregApi.clearMcpBinding, restoreMcpBinding = _sentinelOwnProfilePreregApi.restoreMcpBinding,
        memberLabel = _sentinelOwnProfilePreregApi.memberLabel, duplicateProfileSeats = _sentinelOwnProfilePreregApi.duplicateProfileSeats,
        PREREG_KEY = _sentinelOwnProfilePreregApi.PREREG_KEY, normalizePreregistered = _sentinelOwnProfilePreregApi.normalizePreregistered,
        loadPreregistered = _sentinelOwnProfilePreregApi.loadPreregistered, savePreregistered = _sentinelOwnProfilePreregApi.savePreregistered,
        roomCapRemovedKeys = _sentinelOwnProfilePreregApi.roomCapRemovedKeys, markRoomCapRemoved = _sentinelOwnProfilePreregApi.markRoomCapRemoved,
        loadPreregisteredForRoom = _sentinelOwnProfilePreregApi.loadPreregisteredForRoom, adoptPreregisteredForRoom = _sentinelOwnProfilePreregApi.adoptPreregisteredForRoom,
        publicExpectedGroup = _sentinelOwnProfilePreregApi.publicExpectedGroup, preregisteredContributedTopics = _sentinelOwnProfilePreregApi.preregisteredContributedTopics,
        defaultPreregBridge = _sentinelOwnProfilePreregApi.defaultPreregBridge, matchPreregistration = _sentinelOwnProfilePreregApi.matchPreregistration,
        preregisteredRosterText = _sentinelOwnProfilePreregApi.preregisteredRosterText, consoleIdentity = _sentinelOwnProfilePreregApi.consoleIdentity,
        syncOwnIdentity = _sentinelOwnProfilePreregApi.syncOwnIdentity, setRatingParticipation = _sentinelOwnProfilePreregApi.setRatingParticipation;
    var _sentinelBuildUiDevice = (typeof require === "function")
        ? require("./10h47-sentinel-build-ui-device.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_BUILD_UI_DEVICE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_BUILD_UI_DEVICE));
    var _sentinelBuildUiDeviceApi = _sentinelBuildUiDevice.create({
        b64u: b64u, claimAuthority: claimAuthority, collectAgenda: collectAgenda,
        deviceIdentity: deviceIdentity, devicePubFingerprint: devicePubFingerprint,
        enrollProfileDevice: enrollProfileDevice, flankLabels: flankLabels,
        joinLink: function () {
            return joinLink.apply(null, arguments); },
        loadPreregisteredForRoom: function () {
            return loadPreregisteredForRoom.apply(null, arguments); },
        loadProfileDevices: loadProfileDevices, maybeAutoJoinFromFragment: maybeAutoJoinFromFragment,
        pairwiseKey: pairwiseKey,
        publicExpectedGroup: function () {
            return publicExpectedGroup.apply(null, arguments); },
        refreshJoinProfilePicker: refreshJoinProfilePicker, refreshRoomCap: refreshRoomCap,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        restoreActiveRoom: function () {
            return restoreActiveRoom.apply(null, arguments); },
        startHost: function () {
            return startHost.apply(null, arguments); },
        sxLocalStore: sxLocalStore, syncRoomCapInfo: syncRoomCapInfo, syncRoomCapTokens: syncRoomCapTokens,
        ui: ui, unb64u: unb64u, wire: wire });
    var el = _sentinelBuildUiDeviceApi.el, status = _sentinelBuildUiDeviceApi.status,
        buildUi = _sentinelBuildUiDeviceApi.buildUi, useAgenda = _sentinelBuildUiDeviceApi.useAgenda,
        createRoomShell = _sentinelBuildUiDeviceApi.createRoomShell, hostJoinLink = _sentinelBuildUiDeviceApi.hostJoinLink,
        roomShellState = _sentinelBuildUiDeviceApi.roomShellState, roomSessionState = _sentinelBuildUiDeviceApi.roomSessionState,
        leftRoomCode = _sentinelBuildUiDeviceApi.leftRoomCode, pendingDeviceClaims = _sentinelBuildUiDeviceApi.pendingDeviceClaims,
        enrollPendingDevice = _sentinelBuildUiDeviceApi.enrollPendingDevice, authenticateThisDevice = _sentinelBuildUiDeviceApi.authenticateThisDevice,
        deviceAuthText = _sentinelBuildUiDeviceApi.deviceAuthText, signDeviceAuth = _sentinelBuildUiDeviceApi.signDeviceAuth,
        verifyDeviceAuth = _sentinelBuildUiDeviceApi.verifyDeviceAuth, RECIPIENT_IDENTITY_KEY = _sentinelBuildUiDeviceApi.RECIPIENT_IDENTITY_KEY,
        recipientIdentity = _sentinelBuildUiDeviceApi.recipientIdentity, keyCodeOf = _sentinelBuildUiDeviceApi.keyCodeOf,
        parseRecipientKeyCode = _sentinelBuildUiDeviceApi.parseRecipientKeyCode, deviceKeyCodes = _sentinelBuildUiDeviceApi.deviceKeyCodes,
        profileOfferText = _sentinelBuildUiDeviceApi.profileOfferText, signText = _sentinelBuildUiDeviceApi.signText,
        sha256Hex = _sentinelBuildUiDeviceApi.sha256Hex, signDiscordShare = _sentinelBuildUiDeviceApi.signDiscordShare,
        signQrKey = _sentinelBuildUiDeviceApi.signQrKey, signOwnerAction = _sentinelBuildUiDeviceApi.signOwnerAction,
        recipientPub = _sentinelBuildUiDeviceApi.recipientPub, signProfileOffer = _sentinelBuildUiDeviceApi.signProfileOffer,
        openSealedProfile = _sentinelBuildUiDeviceApi.openSealedProfile, thisDeviceEnrolled = _sentinelBuildUiDeviceApi.thisDeviceEnrolled,
        refreshExpectedGroupToRoom = _sentinelBuildUiDeviceApi.refreshExpectedGroupToRoom;
    var _sentinelStartLookupJoin = (typeof require === "function")
        ? require("./10h48-sentinel-start-lookup-join.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_START_LOOKUP_JOIN) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_START_LOOKUP_JOIN));
    var _sentinelStartLookupJoinApi = _sentinelStartLookupJoin.create({
        Session: Session,
        adoptPreregisteredForRoom: function () {
            return adoptPreregisteredForRoom.apply(null, arguments); },
        agendaQuestions: agendaQuestions,
        applyHostAssignment: function () {
            return applyHostAssignment.apply(null, arguments); },
        cloneJson: cloneJson, collectAgenda: collectAgenda, defaultJoinShareConsent: defaultJoinShareConsent,
        defaultShareConsent: defaultShareConsent, displayNameOverride: displayNameOverride,
        ensureOwnRecordingProfile: function () {
            return ensureOwnRecordingProfile.apply(null, arguments); },
        esc: esc, exportPub: exportPub, forwardAgendaToMcp: forwardAgendaToMcp, importRoomKey: importRoomKey,
        isGenericRoomName: function () {
            return isGenericRoomName.apply(null, arguments); },
        keyFromPhrase: keyFromPhrase, keyPhrase: keyPhrase,
        loadPreregisteredForRoom: function () {
            return loadPreregisteredForRoom.apply(null, arguments); },
        loadSavedJoinProfile: loadSavedJoinProfile, makeKeyPair: makeKeyPair, myName: myName,
        normalizeAgenda: normalizeAgenda, open: open,
        ownProfileIdentity: function () {
            return ownProfileIdentity.apply(null, arguments); },
        persistActiveRoom: function () {
            return persistActiveRoom.apply(null, arguments); },
        postDoorState: postDoorState, postJoin: postJoin,
        publicExpectedGroup: function () {
            return publicExpectedGroup.apply(null, arguments); },
        refreshJoinProfilePicker: refreshJoinProfilePicker, refreshRoomCap: refreshRoomCap, relay: relay,
        relayVoiceConsent: relayVoiceConsent, rememberJoinProfilePid: rememberJoinProfilePid,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        resetGuestExplicit: resetGuestExplicit, roomCode: roomCode, roomDisplayNameFor: roomDisplayNameFor,
        roomShareCeiling: roomShareCeiling,
        seatIdFor: function () {
            return seatIdFor.apply(null, arguments); },
        selectedJoinProfile: selectedJoinProfile,
        sendShareSnapshot: function () {
            return sendShareSnapshot.apply(null, arguments); },
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, syncRoomCapInfo: syncRoomCapInfo, syncRoomCapTokens: syncRoomCapTokens,
        ui: ui,
        useAgenda: function () {
            return useAgenda.apply(null, arguments); } });
    var bindAgendaToRoom = _sentinelStartLookupJoinApi.bindAgendaToRoom, startHost = _sentinelStartLookupJoinApi.startHost,
        hasAgeGatePass = _sentinelStartLookupJoinApi.hasAgeGatePass, sexRoomGateBlocked = _sentinelStartLookupJoinApi.sexRoomGateBlocked,
        lookupRoom = _sentinelStartLookupJoinApi.lookupRoom, persistedPreregClaim = _sentinelStartLookupJoinApi.persistedPreregClaim,
        persistPreregClaim = _sentinelStartLookupJoinApi.persistPreregClaim, confirmPreregBinding = _sentinelStartLookupJoinApi.confirmPreregBinding,
        confirmJoin = _sentinelStartLookupJoinApi.confirmJoin;
    var _sentinelFocusAdvance = (typeof require === "function")
        ? require("./10h49-sentinel-focus-advance.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FOCUS_ADVANCE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FOCUS_ADVANCE));
    var _sentinelFocusAdvanceApi = _sentinelFocusAdvance.create({
        ackMcpEvent: ackMcpEvent, agendaQuestions: agendaQuestions, agendaStepForTopic: agendaStepForTopic,
        applyHostAssignment: function () {
            return applyHostAssignment.apply(null, arguments); },
        bindAgendaToRoom: function () {
            return bindAgendaToRoom.apply(null, arguments); },
        breakoutActive: breakoutActive,
        clearActiveRoom: function () {
            return clearActiveRoom.apply(null, arguments); },
        clearMcpBinding: function () {
            return clearMcpBinding.apply(null, arguments); },
        cloneJson: cloneJson, closeMcpBindingServer: closeMcpBindingServer,
        convLedger: function () {
            return convLedger.apply(null, arguments); },
        convRecord: function () {
            return convRecord.apply(null, arguments); },
        endPrivateSession: endPrivateSession, ensureForeignTopic: ensureForeignTopic,
        foreignTopicRecord: foreignTopicRecord, forwardConfigToMcp: forwardConfigToMcp,
        handleFloorIntent: function () {
            return handleFloorIntent.apply(null, arguments); },
        hostAssignmentOf: function () {
            return hostAssignmentOf.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        isCohost: function () {
            return isCohost.apply(null, arguments); },
        isMapTopic: isMapTopic,
        ixReset: function () {
            return ixReset.apply(null, arguments); },
        leftRoomCode: function () {
            return leftRoomCode.apply(null, arguments); },
        loadPreregistered: function () {
            return loadPreregistered.apply(null, arguments); },
        loadPreregisteredForRoom: function () {
            return loadPreregisteredForRoom.apply(null, arguments); },
        markRoomCapRemoved: function () {
            return markRoomCapRemoved.apply(null, arguments); },
        normalizeAgenda: normalizeAgenda, ownBreakoutGroup: ownBreakoutGroup,
        proposedTopicRecord: proposedTopicRecord,
        publicExpectedGroup: function () {
            return publicExpectedGroup.apply(null, arguments); },
        refreshExpectedGroupToRoom: function () {
            return refreshExpectedGroupToRoom.apply(null, arguments); },
        refreshRoomCap: refreshRoomCap, relay: relay, relayClock: relayClock,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        roomCapFreemium: roomCapFreemium, roomSkin: roomSkin,
        savePreregistered: function () {
            return savePreregistered.apply(null, arguments); },
        stagedEntryCapKey: stagedEntryCapKey,
        status: function () {
            return status.apply(null, arguments); },
        stopMcpPolling: stopMcpPolling,
        successorCandidate: function () {
            return successorCandidate.apply(null, arguments); },
        syncHostFocusToMcp: syncHostFocusToMcp, syncRoomCapInfo: syncRoomCapInfo, topicCatalog: topicCatalog,
        topicLabel: topicLabel, ui: ui, uniq: uniq, updateReasonPanel: updateReasonPanel,
        validateReasonHighlights: validateReasonHighlights, wanderingAllowed: wanderingAllowed });
    var broadcastFocus = _sentinelFocusAdvanceApi.broadcastFocus, broadcastReasonHighlights = _sentinelFocusAdvanceApi.broadcastReasonHighlights,
        applyReasonHighlightsAsHost = _sentinelFocusAdvanceApi.applyReasonHighlightsAsHost, focusTopic = _sentinelFocusAdvanceApi.focusTopic,
        queuePendingReasonHighlights = _sentinelFocusAdvanceApi.queuePendingReasonHighlights, drainPendingReasonHighlights = _sentinelFocusAdvanceApi.drainPendingReasonHighlights,
        allowPendingFocus = _sentinelFocusAdvanceApi.allowPendingFocus, rejectPendingFocus = _sentinelFocusAdvanceApi.rejectPendingFocus,
        advance = _sentinelFocusAdvanceApi.advance, rejectMember = _sentinelFocusAdvanceApi.rejectMember,
        removeRoomPerson = _sentinelFocusAdvanceApi.removeRoomPerson, useRoomWindow = _sentinelFocusAdvanceApi.useRoomWindow,
        verifyRoomWindow = _sentinelFocusAdvanceApi.verifyRoomWindow, closeRoom = _sentinelFocusAdvanceApi.closeRoom,
        leaveRoom = _sentinelFocusAdvanceApi.leaveRoom;
    var _sentinelShareCommentPrivate = (typeof require === "function")
        ? require("./10h50-sentinel-share-comment-private.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_SHARE_COMMENT_PRIVATE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_SHARE_COMMENT_PRIVATE));
    var _sentinelShareCommentPrivateApi = _sentinelShareCommentPrivate.create({
        breakoutActive: breakoutActive, cloneJson: cloneJson,
        convRecord: function () {
            return convRecord.apply(null, arguments); },
        directPeer: directPeer,
        handleFloorIntent: function () {
            return handleFloorIntent.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        isConsoleOnly: function () {
            return isConsoleOnly.apply(null, arguments); },
        mcpPost: mcpPost, normalizeShareConsent: normalizeShareConsent, ownBreakoutGroup: ownBreakoutGroup,
        ownJoinAvatar: ownJoinAvatar, ownProfileDetails: ownProfileDetails,
        ownProfileIdentity: function () {
            return ownProfileIdentity.apply(null, arguments); },
        ownSharedRatings: function () {
            return ownSharedRatings.apply(null, arguments); },
        pairwiseKey: pairwiseKey, queueTypedAsk: queueTypedAsk, randId: randId,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        sendPackUpdate: sendPackUpdate,
        sendPulse: function () {
            return sendPulse.apply(null, arguments); },
        shareConsentLabel: shareConsentLabel,
        status: function () {
            return status.apply(null, arguments); },
        sxTimers: sxTimers,
        syncOwnIdentity: function () {
            return syncOwnIdentity.apply(null, arguments); },
        ui: ui, voiceConsentOwnVeilRevoke: voiceConsentOwnVeilRevoke });
    var postSharePayload = _sentinelShareCommentPrivateApi.postSharePayload, sendShareSnapshot = _sentinelShareCommentPrivateApi.sendShareSnapshot,
        setSharing = _sentinelShareCommentPrivateApi.setSharing, normalizeRoomComment = _sentinelShareCommentPrivateApi.normalizeRoomComment,
        forwardCommentToMcp = _sentinelShareCommentPrivateApi.forwardCommentToMcp, flushCommentsToMcp = _sentinelShareCommentPrivateApi.flushCommentsToMcp,
        acceptRoomComment = _sentinelShareCommentPrivateApi.acceptRoomComment, sendRoomComment = _sentinelShareCommentPrivateApi.sendRoomComment,
        relayPrivateAsk = _sentinelShareCommentPrivateApi.relayPrivateAsk, sendPrivateAsk = _sentinelShareCommentPrivateApi.sendPrivateAsk,
        sendPrivateCatchup = _sentinelShareCommentPrivateApi.sendPrivateCatchup;
    var _sentinelLostPulse = (typeof require === "function")
        ? require("./10h51-sentinel-lost-pulse.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_LOST_PULSE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_LOST_PULSE));
    var _sentinelLostPulseApi = _sentinelLostPulse.create({
        LOST_CUE_COOLDOWN_MS: LOST_CUE_COOLDOWN_MS, breakoutActive: breakoutActive, directPeer: directPeer,
        isBreakoutFacilitator: isBreakoutFacilitator, mcpPost: mcpPost, ownBreakoutGroup: ownBreakoutGroup,
        pairwiseKey: pairwiseKey,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, ui: ui });
    var LOST_WINDOW_MS = _sentinelLostPulseApi.LOST_WINDOW_MS, lostThreshold = _sentinelLostPulseApi.lostThreshold,
        admittedCount = _sentinelLostPulseApi.admittedCount, noteLostSignal = _sentinelLostPulseApi.noteLostSignal,
        sendLostSignal = _sentinelLostPulseApi.sendLostSignal, PULSE_TTL_MS = _sentinelLostPulseApi.PULSE_TTL_MS,
        PULSE_CUE_COOLDOWN_MS = _sentinelLostPulseApi.PULSE_CUE_COOLDOWN_MS, PULSE_LOW = _sentinelLostPulseApi.PULSE_LOW,
        PULSE_DROP = _sentinelLostPulseApi.PULSE_DROP, pulseValue = _sentinelLostPulseApi.pulseValue,
        pulseAggregate = _sentinelLostPulseApi.pulseAggregate, pulseMedianBand = _sentinelLostPulseApi.pulseMedianBand,
        pulseShareBand = _sentinelLostPulseApi.pulseShareBand, pulseCueDecision = _sentinelLostPulseApi.pulseCueDecision,
        depthValue = _sentinelLostPulseApi.depthValue, depthAggregate = _sentinelLostPulseApi.depthAggregate,
        depthCueDecision = _sentinelLostPulseApi.depthCueDecision, notePulse = _sentinelLostPulseApi.notePulse,
        ownProfileHeat = _sentinelLostPulseApi.ownProfileHeat, sendPulse = _sentinelLostPulseApi.sendPulse,
        pulseStale = _sentinelLostPulseApi.pulseStale, syncPulseToGibberWear = _sentinelLostPulseApi.syncPulseToGibberWear,
        setPulse = _sentinelLostPulseApi.setPulse, clearPulse = _sentinelLostPulseApi.clearPulse,
        setShareHeat = _sentinelLostPulseApi.setShareHeat, setDepth = _sentinelLostPulseApi.setDepth,
        dispatchPrivateAnswerAsHost = _sentinelLostPulseApi.dispatchPrivateAnswerAsHost;
    var _sentinelFloorActions = (typeof require === "function")
        ? require("./10h52-sentinel-floor-actions.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FLOOR_ACTIONS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FLOOR_ACTIONS));
    var _sentinelFloorActionsApi = _sentinelFloorActions.create({
        acceptRoomComment: function () {
            return acceptRoomComment.apply(null, arguments); },
        agendaTopicIds: agendaTopicIds, breakoutActive: breakoutActive, breakoutGroupFor: breakoutGroupFor,
        cloneJson: cloneJson,
        convRecord: function () {
            return convRecord.apply(null, arguments); },
        hostAssignmentOf: function () {
            return hostAssignmentOf.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        isCohost: function () {
            return isCohost.apply(null, arguments); },
        isConsoleOnly: function () {
            return isConsoleOnly.apply(null, arguments); },
        mcpPost: mcpPost,
        memberConsoleOnly: function () {
            return memberConsoleOnly.apply(null, arguments); },
        memberLabel: function () {
            return memberLabel.apply(null, arguments); },
        normalizeNudge: function () {
            return normalizeNudge.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent,
        orderedMemberIds: function () {
            return orderedMemberIds.apply(null, arguments); },
        ownBreakoutGroup: ownBreakoutGroup, ownProfileDetails: ownProfileDetails, pairwiseKey: pairwiseKey,
        ratingSurface: ratingSurface,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        sanitizeProfileDetails: sanitizeProfileDetails, shareScopeAllows: shareScopeAllows,
        status: function () {
            return status.apply(null, arguments); },
        topicLabel: topicLabel, ui: ui, updateNudgePanel: updateNudgePanel });
    var FLOOR_IDLE_MS = _sentinelFloorActionsApi.FLOOR_IDLE_MS, normalizeFloorPerson = _sentinelFloorActionsApi.normalizeFloorPerson,
        normalizeFloorState = _sentinelFloorActionsApi.normalizeFloorState, floorGrant = _sentinelFloorActionsApi.floorGrant,
        applyFloorAction = _sentinelFloorActionsApi.applyFloorAction, floorPersonFor = _sentinelFloorActionsApi.floorPersonFor,
        buildParticipantsSnapshot = _sentinelFloorActionsApi.buildParticipantsSnapshot, forwardFloorToMcp = _sentinelFloorActionsApi.forwardFloorToMcp,
        sanitizeRatingForSteward = _sentinelFloorActionsApi.sanitizeRatingForSteward, buildRatingStateSnapshot = _sentinelFloorActionsApi.buildRatingStateSnapshot,
        forwardRatingStateToMcp = _sentinelFloorActionsApi.forwardRatingStateToMcp, broadcastFloor = _sentinelFloorActionsApi.broadcastFloor,
        handleFloorIntent = _sentinelFloorActionsApi.handleFloorIntent, checkFloorTimeout = _sentinelFloorActionsApi.checkFloorTimeout,
        tapFloor = _sentinelFloorActionsApi.tapFloor, forwardNudgeToMcp = _sentinelFloorActionsApi.forwardNudgeToMcp,
        sendNudge = _sentinelFloorActionsApi.sendNudge, sendRepairSignal = _sentinelFloorActionsApi.sendRepairSignal,
        markSteelman = _sentinelFloorActionsApi.markSteelman;
    var _sentinelFollowupPauseLlm = (typeof require === "function")
        ? require("./10h53-sentinel-followup-pause-llm.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FOLLOWUP_PAUSE_LLM) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FOLLOWUP_PAUSE_LLM));
    var _sentinelFollowupPauseLlmApi = _sentinelFollowupPauseLlm.create({
        agendaElapsedSec: agendaElapsedSec, agendaFromPromptOpts: agendaFromPromptOpts,
        aiFocusTopic: aiFocusTopic,
        applyReasonHighlightsAsHost: function () {
            return applyReasonHighlightsAsHost.apply(null, arguments); },
        breakoutActive: breakoutActive, broadcastSyncEntry: broadcastSyncEntry,
        buildUi: function () {
            return buildUi.apply(null, arguments); },
        cloneJson: cloneJson,
        convLedger: function () {
            return convLedger.apply(null, arguments); },
        convRecord: function () {
            return convRecord.apply(null, arguments); },
        convText: function () {
            return convText.apply(null, arguments); },
        exportRoomKey: exportRoomKey, extractRoomBreadcrumb: extractRoomBreadcrumb,
        extractRoomFocus: extractRoomFocus, extractRoomReasons: extractRoomReasons,
        facilitatorBridgeState: facilitatorBridgeState, flankLabels: flankLabels,
        focusInstruction: focusInstruction, foreignTopicRecord: foreignTopicRecord,
        hostAssignmentOf: function () {
            return hostAssignmentOf.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        isConsoleOnly: function () {
            return isConsoleOnly.apply(null, arguments); },
        loadPreregistered: function () {
            return loadPreregistered.apply(null, arguments); },
        memberConsoleOnly: function () {
            return memberConsoleOnly.apply(null, arguments); },
        memberLabel: function () {
            return memberLabel.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent,
        nudgeSummaryText: function () {
            return nudgeSummaryText.apply(null, arguments); },
        open: open, ownBreakoutGroup: ownBreakoutGroup,
        ownProfileIdentity: function () {
            return ownProfileIdentity.apply(null, arguments); },
        ownRatingRecord: function () {
            return ownRatingRecord.apply(null, arguments); },
        pairwiseKey: pairwiseKey,
        postSharePayload: function () {
            return postSharePayload.apply(null, arguments); },
        preregisteredRosterText: function () {
            return preregisteredRosterText.apply(null, arguments); },
        pumpFacilitatorSpeech: pumpFacilitatorSpeech,
        queuePendingReasonHighlights: function () {
            return queuePendingReasonHighlights.apply(null, arguments); },
        ratingSummary: ratingSummary, ratingSurface: ratingSurface,
        recordBreadcrumbAsHost: recordBreadcrumbAsHost,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        roomShareCeiling: roomShareCeiling, roomSkin: roomSkin,
        sendShareSnapshot: function () {
            return sendShareSnapshot.apply(null, arguments); },
        shareConsentLabel: shareConsentLabel, shareScopeAllows: shareScopeAllows,
        stampSyncTopic: stampSyncTopic,
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, sxTimers: sxTimers, syncSkinOf: syncSkinOf, topicLabel: topicLabel,
        ui: ui,
        useAgenda: function () {
            return useAgenda.apply(null, arguments); } });
    var FOLLOWUP_KEY = _sentinelFollowupPauseLlmApi.FOLLOWUP_KEY, followupApi = _sentinelFollowupPauseLlmApi.followupApi,
        loadFollowups = _sentinelFollowupPauseLlmApi.loadFollowups, saveFollowups = _sentinelFollowupPauseLlmApi.saveFollowups,
        scheduleFollowup = _sentinelFollowupPauseLlmApi.scheduleFollowup, cancelFollowup = _sentinelFollowupPauseLlmApi.cancelFollowup,
        recordFollowupReturn = _sentinelFollowupPauseLlmApi.recordFollowupReturn, pauseGateSpeech = _sentinelFollowupPauseLlmApi.pauseGateSpeech,
        applyPauseRequest = _sentinelFollowupPauseLlmApi.applyPauseRequest, sendPauseRequest = _sentinelFollowupPauseLlmApi.sendPauseRequest,
        pauseCommandOf = _sentinelFollowupPauseLlmApi.pauseCommandOf, sendRatingRecord = _sentinelFollowupPauseLlmApi.sendRatingRecord,
        queueCanonicalSend = _sentinelFollowupPauseLlmApi.queueCanonicalSend, joinLink = _sentinelFollowupPauseLlmApi.joinLink,
        fmtClock = _sentinelFollowupPauseLlmApi.fmtClock, roomStateForLlm = _sentinelFollowupPauseLlmApi.roomStateForLlm,
        applyLlmReply = _sentinelFollowupPauseLlmApi.applyLlmReply, openAgendaRoom = _sentinelFollowupPauseLlmApi.openAgendaRoom,
        promptFocusInstruction = _sentinelFollowupPauseLlmApi.promptFocusInstruction;
    var _sentinelCaptionsBreakout = (typeof require === "function")
        ? require("./10h54-sentinel-captions-breakout.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_CAPTIONS_BREAKOUT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_CAPTIONS_BREAKOUT));
    var _sentinelCaptionsBreakoutApi = _sentinelCaptionsBreakout.create({
        BREAKOUT_DEFAULT_SIZE: BREAKOUT_DEFAULT_SIZE, agendaStepForTopic: agendaStepForTopic,
        cloneJson: cloneJson, distributeVoiceCapabilities: distributeVoiceCapabilities,
        facilitatorBridgeState: facilitatorBridgeState,
        forwardCommentToMcp: function () {
            return forwardCommentToMcp.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator, isMapTopic: isMapTopic, leaveVoiceRoom: leaveVoiceRoom,
        normalizeBreakout: normalizeBreakout,
        normalizeVoiceDescriptor: function () {
            return normalizeVoiceDescriptor.apply(null, arguments); },
        planBreakoutGroups: planBreakoutGroups, providerDegradeHtml: providerDegradeHtml, randId: randId,
        renderLive: function () {
            return renderLive.apply(null, arguments); },
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, ui: ui, voiceButtonErrorHtml: voiceButtonErrorHtml });
    var pushCaption = _sentinelCaptionsBreakoutApi.pushCaption, captionsOn = _sentinelCaptionsBreakoutApi.captionsOn,
        echoFacilitatorWords = _sentinelCaptionsBreakoutApi.echoFacilitatorWords, facilitatorBridgeHtml = _sentinelCaptionsBreakoutApi.facilitatorBridgeHtml,
        splitSettings = _sentinelCaptionsBreakoutApi.splitSettings, setSplitSettings = _sentinelCaptionsBreakoutApi.setSplitSettings,
        startBreakout = _sentinelCaptionsBreakoutApi.startBreakout, reconveneBreakout = _sentinelCaptionsBreakoutApi.reconveneBreakout;
    var _sentinelLiveCore = (typeof require === "function")
        ? require("./10h55-sentinel-live-core.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_LIVE_CORE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_LIVE_CORE));
    var _sentinelLiveCoreApi = _sentinelLiveCore.create({
        MCP_ROOM_URL: MCP_ROOM_URL, Session: Session, agendaElapsedSec: agendaElapsedSec,
        agendaQuestions: agendaQuestions,
        applyHostAssignment: function () {
            return applyHostAssignment.apply(null, arguments); },
        assemblePanel: assemblePanel,
        bindAgendaToRoom: function () {
            return bindAgendaToRoom.apply(null, arguments); },
        breakoutActive: breakoutActive,
        buildUi: function () {
            return buildUi.apply(null, arguments); },
        canControlRoom: function () {
            return canControlRoom.apply(null, arguments); },
        clearActiveRoom: function () {
            return clearActiveRoom.apply(null, arguments); },
        cloneJson: cloneJson, consentCharterPopupHtml: consentCharterPopupHtml,
        defaultShareConsent: defaultShareConsent, deviceEndpoint: deviceEndpoint, devicePack: devicePack,
        directPeer: directPeer, doorPanel: doorPanel,
        el: function () {
            return el.apply(null, arguments); },
        esc: esc, exportPub: exportPub, facilitatorBridgeState: facilitatorBridgeState,
        flankLabels: flankLabels,
        fmtClock: function () {
            return fmtClock.apply(null, arguments); },
        focusTopic: function () {
            return focusTopic.apply(null, arguments); },
        forwardFloorToMcp: function () {
            return forwardFloorToMcp.apply(null, arguments); },
        ghostWidgetOverlay: ghostWidgetOverlay, guideAgendaWasOpen: guideAgendaWasOpen,
        guidePlayByPlayHtml: guidePlayByPlayHtml, headerPanel: headerPanel, homeProfilePid: homeProfilePid,
        identityPanel: identityPanel,
        isCohost: function () {
            return isCohost.apply(null, arguments); },
        isConsoleOnly: function () {
            return isConsoleOnly.apply(null, arguments); },
        isMapTopic: isMapTopic,
        joinLink: function () {
            return joinLink.apply(null, arguments); },
        keyFromPhrase: keyFromPhrase,
        lookupRoom: function () {
            return lookupRoom.apply(null, arguments); },
        makeKeyPair: makeKeyPair, maybeAutoJoinFromFragment: maybeAutoJoinFromFragment,
        maybeAutoVoice: maybeAutoVoice, membersHtml: membersHtml, normalizeAgenda: normalizeAgenda,
        nudgeHtml: nudgeHtml, open: open, openPrivateCards: openPrivateCards,
        ownBreakoutGroup: ownBreakoutGroup, ownGhostProposal: ownGhostProposal,
        ownReasonWeights: ownReasonWeights, pairwiseKey: pairwiseKey, parseFragment: parseFragment,
        postDoorState: postDoorState, postJoin: postJoin,
        queueCanonicalSend: function () {
            return queueCanonicalSend.apply(null, arguments); },
        randId: randId,
        readActiveRoom: function () {
            return readActiveRoom.apply(null, arguments); },
        reasonHighlightKey: reasonHighlightKey, relay: relay, respondHtml: respondHtml,
        restoreMcpBinding: function () {
            return restoreMcpBinding.apply(null, arguments); },
        roomCapState: roomCapState,
        seatIdFor: function () {
            return seatIdFor.apply(null, arguments); },
        sendCohostIntent: sendCohostIntent,
        sendShareSnapshot: function () {
            return sendShareSnapshot.apply(null, arguments); },
        setJoinEntryOpen: setJoinEntryOpen, setLocalReview: setLocalReview, sharingHtml: sharingHtml,
        status: function () {
            return status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, sxTimers: sxTimers,
        syncOwnIdentity: function () {
            return syncOwnIdentity.apply(null, arguments); },
        syncRoomCapInfo: syncRoomCapInfo, tickAgendaTimer: tickAgendaTimer,
        toggleInfluentialReason: toggleInfluentialReason, topicLabel: topicLabel, topicPanel: topicPanel,
        transcriptHtml: transcriptHtml, ui: ui, updateGhostPanel: updateGhostPanel,
        updateGroupOverlayPanel: updateGroupOverlayPanel, updateMcpPanel: updateMcpPanel,
        updateNudgePanel: updateNudgePanel, updateReasonPanel: updateReasonPanel,
        useAgenda: function () {
            return useAgenda.apply(null, arguments); },
        writeGuideSlot: writeGuideSlot });
    var ixToken = _sentinelLiveCoreApi.ixToken, ixAuthority = _sentinelLiveCoreApi.ixAuthority,
        ixGroup = _sentinelLiveCoreApi.ixGroup, ixAllowed = _sentinelLiveCoreApi.ixAllowed,
        ixTransport = _sentinelLiveCoreApi.ixTransport, ixRequest = _sentinelLiveCoreApi.ixRequest,
        ixReset = _sentinelLiveCoreApi.ixReset, ixStart = _sentinelLiveCoreApi.ixStart,
        ixOffer = _sentinelLiveCoreApi.ixOffer, ixAccept = _sentinelLiveCoreApi.ixAccept,
        ixRefresh = _sentinelLiveCoreApi.ixRefresh, ixDrafts = _sentinelLiveCoreApi.ixDrafts,
        ixRestore = _sentinelLiveCoreApi.ixRestore, ixContent = _sentinelLiveCoreApi.ixContent,
        ixHtml = _sentinelLiveCoreApi.ixHtml, ixClick = _sentinelLiveCoreApi.ixClick,
        chooseRoomTopic = _sentinelLiveCoreApi.chooseRoomTopic, setGuestFocus = _sentinelLiveCoreApi.setGuestFocus,
        updateJoinQrTop = _sentinelLiveCoreApi.updateJoinQrTop, renderLive = _sentinelLiveCoreApi.renderLive,
        restoreActiveRoom = _sentinelLiveCoreApi.restoreActiveRoom, restoreHostRoom = _sentinelLiveCoreApi.restoreHostRoom,
        boot = _sentinelLiveCoreApi.boot;

        /* Publish this stage's names into the shared scope. */
        scope.COHOST_PRESELECT_KEY = COHOST_PRESELECT_KEY; scope.validSeatId = validSeatId;
        scope.normalizeHostAssignment = normalizeHostAssignment;
        scope.hostAssignmentOf = hostAssignmentOf; scope.isCohost = isCohost;
        scope.canControlRoom = canControlRoom; scope.isConsoleOnly = isConsoleOnly;
        scope.memberConsoleOnly = memberConsoleOnly; scope.orderedMemberIds = orderedMemberIds;
        scope.applyHostAssignment = applyHostAssignment;
        scope.cohostPreselectIds = cohostPreselectIds;
        scope.setCohostPreselect = setCohostPreselect;
        scope.successorCandidate = successorCandidate;
        scope.scrubHostOnlyCopies = scrubHostOnlyCopies;
        scope.handleHostDeparture = handleHostDeparture; scope.voiceScopeFor = voiceScopeFor;
        scope.normalizeVoiceDescriptor = normalizeVoiceDescriptor;
        scope.voiceRoomName = voiceRoomName; scope.voicePlanFor = voicePlanFor;
        scope.normalizeNudge = normalizeNudge; scope.nudgeTally = nudgeTally;
        scope.nudgeSummaryText = nudgeSummaryText; scope.convLedger = convLedger;
        scope.convAdmitted = convAdmitted; scope.convSummary = convSummary;
        scope.convText = convText; scope.forwardConvCountersToMcp = forwardConvCountersToMcp;
        scope.convRecord = convRecord; scope.VISUAL_KINDS = VISUAL_KINDS;
        scope.VISUAL_SVG_MAX = VISUAL_SVG_MAX; scope.visualSvgSafe = visualSvgSafe;
        scope.validateVisual = validateVisual; scope.ownProfileId = ownProfileId;
        scope.ownRatingRecord = ownRatingRecord; scope.ownAllRatings = ownAllRatings;
        scope.ownSharedRatings = ownSharedRatings; scope.profileUuidFor = profileUuidFor;
        scope.ownProfileIdentity = ownProfileIdentity; scope.isGenericRoomName = isGenericRoomName;
        scope.ensureAddressableRoomName = ensureAddressableRoomName;
        scope.ensureOwnRecordingProfile = ensureOwnRecordingProfile;
        scope.roomSeatStore = roomSeatStore; scope.seatIdFor = seatIdFor;
        scope.ACTIVE_ROOM_KEY = ACTIVE_ROOM_KEY; scope.persistActiveRoom = persistActiveRoom;
        scope.readActiveRoom = readActiveRoom; scope.clearActiveRoom = clearActiveRoom;
        scope.MCP_BIND_KEY = MCP_BIND_KEY; scope.persistMcpBinding = persistMcpBinding;
        scope.readMcpBinding = readMcpBinding; scope.clearMcpBinding = clearMcpBinding;
        scope.restoreMcpBinding = restoreMcpBinding; scope.memberLabel = memberLabel;
        scope.duplicateProfileSeats = duplicateProfileSeats; scope.PREREG_KEY = PREREG_KEY;
        scope.normalizePreregistered = normalizePreregistered;
        scope.loadPreregistered = loadPreregistered; scope.savePreregistered = savePreregistered;
        scope.roomCapRemovedKeys = roomCapRemovedKeys;
        scope.markRoomCapRemoved = markRoomCapRemoved;
        scope.loadPreregisteredForRoom = loadPreregisteredForRoom;
        scope.adoptPreregisteredForRoom = adoptPreregisteredForRoom;
        scope.publicExpectedGroup = publicExpectedGroup;
        scope.preregisteredContributedTopics = preregisteredContributedTopics;
        scope.defaultPreregBridge = defaultPreregBridge;
        scope.matchPreregistration = matchPreregistration;
        scope.preregisteredRosterText = preregisteredRosterText;
        scope.consoleIdentity = consoleIdentity; scope.syncOwnIdentity = syncOwnIdentity;
        scope.setRatingParticipation = setRatingParticipation; scope.el = el;
        scope.status = status; scope.buildUi = buildUi; scope.useAgenda = useAgenda;
        scope.createRoomShell = createRoomShell; scope.hostJoinLink = hostJoinLink;
        scope.roomShellState = roomShellState; scope.roomSessionState = roomSessionState;
        scope.leftRoomCode = leftRoomCode; scope.pendingDeviceClaims = pendingDeviceClaims;
        scope.enrollPendingDevice = enrollPendingDevice;
        scope.authenticateThisDevice = authenticateThisDevice;
        scope.deviceAuthText = deviceAuthText; scope.signDeviceAuth = signDeviceAuth;
        scope.verifyDeviceAuth = verifyDeviceAuth;
        scope.RECIPIENT_IDENTITY_KEY = RECIPIENT_IDENTITY_KEY;
        scope.recipientIdentity = recipientIdentity; scope.keyCodeOf = keyCodeOf;
        scope.parseRecipientKeyCode = parseRecipientKeyCode; scope.deviceKeyCodes = deviceKeyCodes;
        scope.profileOfferText = profileOfferText; scope.signText = signText;
        scope.sha256Hex = sha256Hex; scope.signDiscordShare = signDiscordShare;
        scope.signQrKey = signQrKey; scope.signOwnerAction = signOwnerAction;
        scope.recipientPub = recipientPub; scope.signProfileOffer = signProfileOffer;
        scope.openSealedProfile = openSealedProfile; scope.thisDeviceEnrolled = thisDeviceEnrolled;
        scope.refreshExpectedGroupToRoom = refreshExpectedGroupToRoom;
        scope.bindAgendaToRoom = bindAgendaToRoom; scope.startHost = startHost;
        scope.hasAgeGatePass = hasAgeGatePass; scope.sexRoomGateBlocked = sexRoomGateBlocked;
        scope.lookupRoom = lookupRoom; scope.persistedPreregClaim = persistedPreregClaim;
        scope.persistPreregClaim = persistPreregClaim;
        scope.confirmPreregBinding = confirmPreregBinding; scope.confirmJoin = confirmJoin;
        scope.broadcastFocus = broadcastFocus;
        scope.broadcastReasonHighlights = broadcastReasonHighlights;
        scope.applyReasonHighlightsAsHost = applyReasonHighlightsAsHost;
        scope.focusTopic = focusTopic;
        scope.queuePendingReasonHighlights = queuePendingReasonHighlights;
        scope.drainPendingReasonHighlights = drainPendingReasonHighlights;
        scope.allowPendingFocus = allowPendingFocus; scope.rejectPendingFocus = rejectPendingFocus;
        scope.advance = advance; scope.rejectMember = rejectMember;
        scope.removeRoomPerson = removeRoomPerson; scope.useRoomWindow = useRoomWindow;
        scope.verifyRoomWindow = verifyRoomWindow; scope.closeRoom = closeRoom;
        scope.leaveRoom = leaveRoom; scope.postSharePayload = postSharePayload;
        scope.sendShareSnapshot = sendShareSnapshot; scope.setSharing = setSharing;
        scope.normalizeRoomComment = normalizeRoomComment;
        scope.forwardCommentToMcp = forwardCommentToMcp;
        scope.flushCommentsToMcp = flushCommentsToMcp; scope.acceptRoomComment = acceptRoomComment;
        scope.sendRoomComment = sendRoomComment; scope.relayPrivateAsk = relayPrivateAsk;
        scope.sendPrivateAsk = sendPrivateAsk; scope.sendPrivateCatchup = sendPrivateCatchup;
        scope.LOST_WINDOW_MS = LOST_WINDOW_MS; scope.lostThreshold = lostThreshold;
        scope.admittedCount = admittedCount; scope.noteLostSignal = noteLostSignal;
        scope.sendLostSignal = sendLostSignal; scope.PULSE_TTL_MS = PULSE_TTL_MS;
        scope.PULSE_CUE_COOLDOWN_MS = PULSE_CUE_COOLDOWN_MS; scope.PULSE_LOW = PULSE_LOW;
        scope.PULSE_DROP = PULSE_DROP; scope.pulseValue = pulseValue;
        scope.pulseAggregate = pulseAggregate; scope.pulseMedianBand = pulseMedianBand;
        scope.pulseShareBand = pulseShareBand; scope.pulseCueDecision = pulseCueDecision;
        scope.depthValue = depthValue; scope.depthAggregate = depthAggregate;
        scope.depthCueDecision = depthCueDecision; scope.notePulse = notePulse;
        scope.ownProfileHeat = ownProfileHeat; scope.sendPulse = sendPulse;
        scope.pulseStale = pulseStale; scope.syncPulseToGibberWear = syncPulseToGibberWear;
        scope.setPulse = setPulse; scope.clearPulse = clearPulse;
        scope.setShareHeat = setShareHeat; scope.setDepth = setDepth;
        scope.dispatchPrivateAnswerAsHost = dispatchPrivateAnswerAsHost;
        scope.FLOOR_IDLE_MS = FLOOR_IDLE_MS; scope.normalizeFloorPerson = normalizeFloorPerson;
        scope.normalizeFloorState = normalizeFloorState; scope.floorGrant = floorGrant;
        scope.applyFloorAction = applyFloorAction; scope.floorPersonFor = floorPersonFor;
        scope.buildParticipantsSnapshot = buildParticipantsSnapshot;
        scope.forwardFloorToMcp = forwardFloorToMcp;
        scope.sanitizeRatingForSteward = sanitizeRatingForSteward;
        scope.buildRatingStateSnapshot = buildRatingStateSnapshot;
        scope.forwardRatingStateToMcp = forwardRatingStateToMcp;
        scope.broadcastFloor = broadcastFloor; scope.handleFloorIntent = handleFloorIntent;
        scope.checkFloorTimeout = checkFloorTimeout; scope.tapFloor = tapFloor;
        scope.forwardNudgeToMcp = forwardNudgeToMcp; scope.sendNudge = sendNudge;
        scope.sendRepairSignal = sendRepairSignal; scope.markSteelman = markSteelman;
        scope.FOLLOWUP_KEY = FOLLOWUP_KEY; scope.followupApi = followupApi;
        scope.loadFollowups = loadFollowups; scope.saveFollowups = saveFollowups;
        scope.scheduleFollowup = scheduleFollowup; scope.cancelFollowup = cancelFollowup;
        scope.recordFollowupReturn = recordFollowupReturn; scope.pauseGateSpeech = pauseGateSpeech;
        scope.applyPauseRequest = applyPauseRequest; scope.sendPauseRequest = sendPauseRequest;
        scope.pauseCommandOf = pauseCommandOf; scope.sendRatingRecord = sendRatingRecord;
        scope.queueCanonicalSend = queueCanonicalSend; scope.joinLink = joinLink;
        scope.fmtClock = fmtClock; scope.roomStateForLlm = roomStateForLlm;
        scope.applyLlmReply = applyLlmReply; scope.openAgendaRoom = openAgendaRoom;
        scope.promptFocusInstruction = promptFocusInstruction; scope.pushCaption = pushCaption;
        scope.captionsOn = captionsOn; scope.echoFacilitatorWords = echoFacilitatorWords;
        scope.facilitatorBridgeHtml = facilitatorBridgeHtml; scope.splitSettings = splitSettings;
        scope.setSplitSettings = setSplitSettings; scope.startBreakout = startBreakout;
        scope.reconveneBreakout = reconveneBreakout; scope.ixToken = ixToken;
        scope.ixAuthority = ixAuthority; scope.ixGroup = ixGroup; scope.ixAllowed = ixAllowed;
        scope.ixTransport = ixTransport; scope.ixRequest = ixRequest; scope.ixReset = ixReset;
        scope.ixStart = ixStart; scope.ixOffer = ixOffer; scope.ixAccept = ixAccept;
        scope.ixRefresh = ixRefresh; scope.ixDrafts = ixDrafts; scope.ixRestore = ixRestore;
        scope.ixContent = ixContent; scope.ixHtml = ixHtml; scope.ixClick = ixClick;
        scope.chooseRoomTopic = chooseRoomTopic; scope.setGuestFocus = setGuestFocus;
        scope.updateJoinQrTop = updateJoinQrTop; scope.renderLive = renderLive;
        scope.restoreActiveRoom = restoreActiveRoom; scope.restoreHostRoom = restoreHostRoom;
        scope.boot = boot; scope._sentinelHostAssignment = _sentinelHostAssignment;
        scope._sentinelHostAssignmentApi = _sentinelHostAssignmentApi;
        scope._sentinelVoiceNudgeCounters = _sentinelVoiceNudgeCounters;
        scope._sentinelVoiceNudgeCountersApi = _sentinelVoiceNudgeCountersApi;
        scope._sentinelOwnProfilePrereg = _sentinelOwnProfilePrereg;
        scope._sentinelOwnProfilePreregApi = _sentinelOwnProfilePreregApi;
        scope._sentinelBuildUiDevice = _sentinelBuildUiDevice;
        scope._sentinelBuildUiDeviceApi = _sentinelBuildUiDeviceApi;
        scope._sentinelStartLookupJoin = _sentinelStartLookupJoin;
        scope._sentinelStartLookupJoinApi = _sentinelStartLookupJoinApi;
        scope._sentinelFocusAdvance = _sentinelFocusAdvance;
        scope._sentinelFocusAdvanceApi = _sentinelFocusAdvanceApi;
        scope._sentinelShareCommentPrivate = _sentinelShareCommentPrivate;
        scope._sentinelShareCommentPrivateApi = _sentinelShareCommentPrivateApi;
        scope._sentinelLostPulse = _sentinelLostPulse;
        scope._sentinelLostPulseApi = _sentinelLostPulseApi;
        scope._sentinelFloorActions = _sentinelFloorActions;
        scope._sentinelFloorActionsApi = _sentinelFloorActionsApi;
        scope._sentinelFollowupPauseLlm = _sentinelFollowupPauseLlm;
        scope._sentinelFollowupPauseLlmApi = _sentinelFollowupPauseLlmApi;
        scope._sentinelCaptionsBreakout = _sentinelCaptionsBreakout;
        scope._sentinelCaptionsBreakoutApi = _sentinelCaptionsBreakoutApi;
        scope._sentinelLiveCore = _sentinelLiveCore;
        scope._sentinelLiveCoreApi = _sentinelLiveCoreApi;
        return scope;
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WIRING_D = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WIRING_D = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
