/* ================================================================
   10h58-sentinel-wiring-c.js — Session room, Phase 3 seam
   (wiring stage C: session/config/profile-sync/collect-agenda/join/wire/
   flow/MCP-binding wiring, 2026-12-22)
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
            roomCode = scope.roomCode, esc = scope.esc, uniq = scope.uniq,
            cloneJson = scope.cloneJson, sxLocalStore = scope.sxLocalStore, seal = scope.seal,
            open = scope.open, pairwiseKey = scope.pairwiseKey, publicId = scope.publicId,
            publicPoint = scope.publicPoint, relay = scope.relay,
            stagedEntryCountsAsIndividual = scope.stagedEntryCountsAsIndividual,
            admissionGate = scope.admissionGate, inviteRosterMember = scope.inviteRosterMember,
            syncRoomCapInfo = scope.syncRoomCapInfo, postDoorState = scope.postDoorState,
            maybePostDoorHeartbeat = scope.maybePostDoorHeartbeat,
            postAdmittedRoomState = scope.postAdmittedRoomState,
            capTokenForKey = scope.capTokenForKey,
            sanitizeProfileDetails = scope.sanitizeProfileDetails,
            ownProfileDetails = scope.ownProfileDetails,
            defaultShareConsent = scope.defaultShareConsent,
            roomShareCeiling = scope.roomShareCeiling,
            normalizeShareConsent = scope.normalizeShareConsent,
            shareScopeAllows = scope.shareScopeAllows,
            shareRecipientAllows = scope.shareRecipientAllows,
            shareAllowsTopic = scope.shareAllowsTopic, clearSharedMember = scope.clearSharedMember,
            hostLoadClientProfile = scope.hostLoadClientProfile,
            hostClearLoadedClientProfile = scope.hostClearLoadedClientProfile,
            normalizeBreakout = scope.normalizeBreakout, breakoutActive = scope.breakoutActive,
            breakoutGroupFor = scope.breakoutGroupFor, ownBreakoutGroup = scope.ownBreakoutGroup,
            isBreakoutFacilitator = scope.isBreakoutFacilitator,
            breakoutWithMember = scope.breakoutWithMember,
            breakoutWithoutMember = scope.breakoutWithoutMember,
            openMessageTo = scope.openMessageTo, updateReasonPanel = scope.updateReasonPanel,
            signalUndiscussedReasons = scope.signalUndiscussedReasons,
            toggleInfluentialReason = scope.toggleInfluentialReason,
            normalizeAgenda = scope.normalizeAgenda, agendaQuestions = scope.agendaQuestions,
            agendaStepForTopic = scope.agendaStepForTopic,
            agendaClockControl = scope.agendaClockControl,
            REVIEW_LONG_PRESS_MS = scope.REVIEW_LONG_PRESS_MS, classifyPress = scope.classifyPress,
            clearAgendaPreview = scope.clearAgendaPreview,
            authorizeAgendaAdvance = scope.authorizeAgendaAdvance,
            dismissAgendaAdvance = scope.dismissAgendaAdvance,
            recordAgendaSignal = scope.recordAgendaSignal, FOCUS_OPEN = scope.FOCUS_OPEN,
            FOCUS_CLOSE = scope.FOCUS_CLOSE, REASONS_OPEN = scope.REASONS_OPEN,
            REASONS_CLOSE = scope.REASONS_CLOSE, BREADCRUMB_OPEN = scope.BREADCRUMB_OPEN,
            BREADCRUMB_CLOSE = scope.BREADCRUMB_CLOSE,
            reasonHighlightKey = scope.reasonHighlightKey,
            normalizeReasonHighlights = scope.normalizeReasonHighlights,
            validateReasonHighlights = scope.validateReasonHighlights,
            recordBreadcrumbAsHost = scope.recordBreadcrumbAsHost,
            recordNoteAsHost = scope.recordNoteAsHost,
            recordMetaFeedbackAsHost = scope.recordMetaFeedbackAsHost,
            applyGhostProposalAsParticipant = scope.applyGhostProposalAsParticipant,
            dispatchGhostAsHost = scope.dispatchGhostAsHost,
            forwardGhostStateToMcp = scope.forwardGhostStateToMcp,
            flushGhostStatesToMcp = scope.flushGhostStatesToMcp, confirmGhost = scope.confirmGhost,
            dismissGhost = scope.dismissGhost, registerProposedTopic = scope.registerProposedTopic,
            proposedTopicRecord = scope.proposedTopicRecord,
            displayedTopicId = scope.displayedTopicId, stepLocalReview = scope.stepLocalReview,
            noteLiveFocus = scope.noteLiveFocus,
            promoteCurrentProposedTopic = scope.promoteCurrentProposedTopic,
            vetoCurrentProposedTopic = scope.vetoCurrentProposedTopic,
            ghostProtocol = scope.ghostProtocol,
            reasonHighlightProtocol = scope.reasonHighlightProtocol,
            taxoPolemicsProtocol = scope.taxoPolemicsProtocol,
            mandatoryTopicSyncProtocol = scope.mandatoryTopicSyncProtocol,
            FACILITATOR_MODES = scope.FACILITATOR_MODES,
            normalizeFacilitatorMode = scope.normalizeFacilitatorMode,
            currentFacilitatorMode = scope.currentFacilitatorMode,
            facilitatorModeText = scope.facilitatorModeText,
            currentScribeForm = scope.currentScribeForm, setterEnabled = scope.setterEnabled,
            CARRY_MODES = scope.CARRY_MODES, carryLabels = scope.carryLabels,
            currentCarry = scope.currentCarry,
            sessionZeroDiscussionText = scope.sessionZeroDiscussionText,
            setFacilitatorMode = scope.setFacilitatorMode, copyOwnReceipt = scope.copyOwnReceipt,
            copyTextWithFallback = scope.copyTextWithFallback,
            normalizeCarrybackTheme = scope.normalizeCarrybackTheme,
            normalizeDecisionState = scope.normalizeDecisionState,
            breakoutDecisionChanged = scope.breakoutDecisionChanged,
            applyCarrybackAsHost = scope.applyCarrybackAsHost,
            applyDecisionAsHost = scope.applyDecisionAsHost,
            addCarrybackTheme = scope.addCarrybackTheme,
            shareCarrybackThemes = scope.shareCarrybackThemes,
            sendDecisionInput = scope.sendDecisionInput, proposeDecision = scope.proposeDecision,
            advanceDecisionStage = scope.advanceDecisionStage,
            applyDecisionUpdateAsHost = scope.applyDecisionUpdateAsHost,
            forgetVoiceHostKey = scope.forgetVoiceHostKey,
            setVoiceRemember = scope.setVoiceRemember, setupVoice = scope.setupVoice,
            relayAgendaClock = scope.relayAgendaClock, aiFocusTopic = scope.aiFocusTopic,
            bringAllLive = scope.bringAllLive, applyReviewNavGesture = scope.applyReviewNavGesture,
            handleAgendaControlClick = scope.handleAgendaControlClick,
            applyServerClock = scope.applyServerClock, MCP_ROOM_URL = scope.MCP_ROOM_URL,
            MCP_POLL_MS = scope.MCP_POLL_MS, POLL_MS = scope.POLL_MS, ui = scope.ui,
            LOST_CUE_COOLDOWN_MS = scope.LOST_CUE_COOLDOWN_MS, sxTimers = scope.sxTimers,
            disableVoice = scope.disableVoice,
            echoWorkerFacilitatorLines = scope.echoWorkerFacilitatorLines,
            enableVoice = scope.enableVoice, endPairVoice = scope.endPairVoice,
            endPrivateHelp = scope.endPrivateHelp, holdTalkVoice = scope.holdTalkVoice,
            leaveVoiceRoom = scope.leaveVoiceRoom, privateMixDispatch = scope.privateMixDispatch,
            privateMixPriority = scope.privateMixPriority,
            queueFacilitatorSpeech = scope.queueFacilitatorSpeech,
            recordVoiceConsent = scope.recordVoiceConsent,
            relayVoiceConsent = scope.relayVoiceConsent, releaseTalkVoice = scope.releaseTalkVoice,
            setPrivateMixMode = scope.setPrivateMixMode, setVoiceMic = scope.setVoiceMic,
            startPairVoice = scope.startPairVoice,
            toggleFacilitatorBridge = scope.toggleFacilitatorBridge,
            togglePrivateHelp = scope.togglePrivateHelp, toggleVoice = scope.toggleVoice,
            toggleVoiceMute = scope.toggleVoiceMute, validVoicePass = scope.validVoicePass,
            voiceAfterAdmission = scope.voiceAfterAdmission,
            voiceChannelScope = scope.voiceChannelScope,
            voiceConsentOwnVeilRevoke = scope.voiceConsentOwnVeilRevoke,
            voiceConsentVanillaOk = scope.voiceConsentVanillaOk,
            voiceConsentVeilRevoke = scope.voiceConsentVeilRevoke,
            voiceEligible = scope.voiceEligible, flowLedgerHtml = scope.flowLedgerHtml,
            bringAgentHtml = scope.bringAgentHtml, isPersonRecipient = scope.isPersonRecipient,
            respondPrivacyText = scope.respondPrivacyText, messageHtml = scope.messageHtml,
            normalizeCanonicalCandidate = scope.normalizeCanonicalCandidate,
            offerCanonicalCandidates = scope.offerCanonicalCandidates,
            copyCanonicalPacket = scope.copyCanonicalPacket, sendWhisper = scope.sendWhisper,
            normalizeTabletop = scope.normalizeTabletop, acceptTabletop = scope.acceptTabletop,
            dispatchTabletopAsHost = scope.dispatchTabletopAsHost,
            forwardTabletopResponse = scope.forwardTabletopResponse,
            sendTabletopResponse = scope.sendTabletopResponse, rollDigital = scope.rollDigital,
            parseGuideSteps = scope.parseGuideSteps, namedTopicsInStep = scope.namedTopicsInStep,
            capturePromptContext = scope.capturePromptContext,
            promptContextFor = scope.promptContextFor,
            oneFlushPipelineText = scope.oneFlushPipelineText,
            richPromptContextText = scope.richPromptContextText;
    /* Phase 3 seams (2026-12-22): wire / session / collect /
       MCP binding / join / profile sync / config / flow live
       in 10h36-10h43, loaded before this module in the bundle
       and required directly under Node. Bodies moved verbatim.
       Wired here, after every earlier seam, so value deps are
       assigned; cross-cluster function deps ride lazy wrappers
       that resolve at call time (the clusters call each other
       circularly), and earlier seam creates above capture
       these names lazily for the same reason. */
    var _sentinelSession = (typeof require === "function")
        ? require("./10h38-sentinel-session.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_SESSION) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_SESSION));
    var _sentinelSessionApi = _sentinelSession.create({
        cloneJson: cloneJson, open: open, relay: relay,
        FACILITATOR_MODES: FACILITATOR_MODES, POLL_MS: POLL_MS,
        acceptProfileSync: function () {
            return acceptProfileSync.apply(null, arguments); },
        acceptRoomComment: function () {
            return scope.acceptRoomComment.apply(null, arguments); }, acceptTabletop: acceptTabletop,
        admissionGate: admissionGate, advance: function () {
            return scope.advance.apply(null, arguments); }, agendaClockControl: agendaClockControl,
        agendaQuestions: agendaQuestions, agendaStepForTopic: agendaStepForTopic,
        applyCarrybackAsHost: applyCarrybackAsHost, applyDecisionAsHost: applyDecisionAsHost,
        applyFlowAsFacilitator: function () {
            return applyFlowAsFacilitator.apply(null, arguments); },
        applyFlowConfirm: function () {
            return applyFlowConfirm.apply(null, arguments); },
        applyGhostProposalAsParticipant: applyGhostProposalAsParticipant,
        applyHostAssignment: function () {
            return scope.applyHostAssignment.apply(null, arguments); },
        applyPackUpdate: function () {
            return applyPackUpdate.apply(null, arguments); },
        applyPauseRequest: function () {
            return scope.applyPauseRequest.apply(null, arguments); }, applyServerClock: applyServerClock,
        authorizeAgendaAdvance: authorizeAgendaAdvance, breakoutActive: breakoutActive,
        breakoutGroupFor: breakoutGroupFor, breakoutWithMember: breakoutWithMember,
        breakoutWithoutMember: breakoutWithoutMember, bringAllLive: bringAllLive,
        capTokenForKey: capTokenForKey, checkFloorTimeout: function () {
            return scope.checkFloorTimeout.apply(null, arguments); },
        claimAuthority: function () {
            return claimAuthority.apply(null, arguments); },
        clearAgendaPreview: clearAgendaPreview, clearSharedMember: clearSharedMember,
        closeMcpBindingServer: function () {
            return closeMcpBindingServer.apply(null, arguments); },
        cohostPreselectIds: function () {
            return scope.cohostPreselectIds.apply(null, arguments); }, convRecord: function () {
            return scope.convRecord.apply(null, arguments); },
        defaultShareConsent: defaultShareConsent, dismissAgendaAdvance: dismissAgendaAdvance,
        enrollProfileDevice: function () {
            return enrollProfileDevice.apply(null, arguments); },
        ensureForeignTopic: function () {
            return ensureForeignTopic.apply(null, arguments); },
        exchangeProfileSync: function () {
            return exchangeProfileSync.apply(null, arguments); },
        focusTopic: function () {
            return scope.focusTopic.apply(null, arguments); }, forwardGhostStateToMcp: forwardGhostStateToMcp,
        forwardNudgeToMcp: function () {
            return scope.forwardNudgeToMcp.apply(null, arguments); }, forwardTabletopResponse: forwardTabletopResponse,
        handleFloorIntent: function () {
            return scope.handleFloorIntent.apply(null, arguments); }, handleHostDeparture: function () {
            return scope.handleHostDeparture.apply(null, arguments); },
        hostAssignmentOf: function () {
            return scope.hostAssignmentOf.apply(null, arguments); },
        hostClearLoadedClientProfile: hostClearLoadedClientProfile,
        hostLoadClientProfile: hostLoadClientProfile, isBreakoutFacilitator: isBreakoutFacilitator,
        isCohost: function () {
            return scope.isCohost.apply(null, arguments); }, ixAccept: function () {
            return scope.ixAccept.apply(null, arguments); }, ixAuthority: function () {
            return scope.ixAuthority.apply(null, arguments); }, ixOffer: function () {
            return scope.ixOffer.apply(null, arguments); },
        ixReset: function () {
            return scope.ixReset.apply(null, arguments); }, leaveVoiceRoom: leaveVoiceRoom, loadPreregistered: function () {
            return scope.loadPreregistered.apply(null, arguments); },
        loadPreregisteredForRoom: function () {
            return scope.loadPreregisteredForRoom.apply(null, arguments); },
        loadProfileDevices: function () {
            return loadProfileDevices.apply(null, arguments); },
        matchPreregistration: function () {
            return scope.matchPreregistration.apply(null, arguments); }, maybePostDoorHeartbeat: maybePostDoorHeartbeat,
        normalizeAgenda: normalizeAgenda, normalizeBreakout: normalizeBreakout,
        normalizeCanonicalCandidate: normalizeCanonicalCandidate,
        normalizeCarrybackTheme: normalizeCarrybackTheme,
        normalizeDecisionState: normalizeDecisionState, normalizeFloorState: function () {
            return scope.normalizeFloorState.apply(null, arguments); },
        normalizeNudge: function () {
            return scope.normalizeNudge.apply(null, arguments); }, normalizeRoomComment: function () {
            return scope.normalizeRoomComment.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent, normalizeTabletop: normalizeTabletop,
        normalizeVoiceDescriptor: function () {
            return scope.normalizeVoiceDescriptor.apply(null, arguments); }, noteLiveFocus: noteLiveFocus,
        noteLostSignal: function () {
            return scope.noteLostSignal.apply(null, arguments); }, notePulse: function () {
            return scope.notePulse.apply(null, arguments); }, orderedMemberIds: function () {
            return scope.orderedMemberIds.apply(null, arguments); },
        ownBreakoutGroup: ownBreakoutGroup, ownSharedRatings: function () {
            return scope.ownSharedRatings.apply(null, arguments); },
        packMember: function () {
            return packMember.apply(null, arguments); },
        pairwiseKey: pairwiseKey,
        pollMcpOnce: function () {
            return pollMcpOnce.apply(null, arguments); },
        postAdmittedRoomState: postAdmittedRoomState, postDoorState: postDoorState,
        privateMixPriority: privateMixPriority, publicId: publicId, publicPoint: publicPoint,
        pushCaption: function () {
            return scope.pushCaption.apply(null, arguments); }, randId: randId,
        ratingSurface: function () {
            return ratingSurface.apply(null, arguments); },
        reasonHighlightKey: reasonHighlightKey, recordAgendaSignal: recordAgendaSignal,
        recordVoiceConsent: recordVoiceConsent, registerProposedTopic: registerProposedTopic,
        relayAgendaClock: relayAgendaClock, relayPrivateAsk: function () {
            return scope.relayPrivateAsk.apply(null, arguments); },
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        roomSkin: function () {
            return roomSkin.apply(null, arguments); },
        sanitizeProfileDetails: sanitizeProfileDetails, savePreregistered: function () {
            return scope.savePreregistered.apply(null, arguments); },
        seal: seal,
        sendPackUpdate: function () {
            return sendPackUpdate.apply(null, arguments); },
        setFacilitatorMode: setFacilitatorMode, setVoiceMic: setVoiceMic,
        shareAllowsTopic: shareAllowsTopic, shareRecipientAllows: shareRecipientAllows,
        shareScopeAllows: shareScopeAllows, status: function () {
            return scope.status.apply(null, arguments); },
        stopMcpBinding: function () {
            return stopMcpBinding.apply(null, arguments); },
        syncPeers: function () {
            return syncPeers.apply(null, arguments); },
        syncRoomCapInfo: syncRoomCapInfo, ui: ui, validVoicePass: validVoicePass,
        validateReasonHighlights: validateReasonHighlights, validateVisual: function () {
            return scope.validateVisual.apply(null, arguments); },
        verifyProfileClaim: function () {
            return verifyProfileClaim.apply(null, arguments); },
        voiceAfterAdmission: voiceAfterAdmission,
        voiceConsentOwnVeilRevoke: voiceConsentOwnVeilRevoke,
        voiceConsentVeilRevoke: voiceConsentVeilRevoke, voiceEligible: voiceEligible,
        voiceScopeFor: function () {
            return scope.voiceScopeFor.apply(null, arguments); },
        wanderingAllowed: function () {
            return wanderingAllowed.apply(null, arguments); } });
    var Session = _sentinelSessionApi.Session,
        directOnly = _sentinelSessionApi.directOnly,
        directPeer = _sentinelSessionApi.directPeer,
        endPrivateSession = _sentinelSessionApi.endPrivateSession;
    var _sentinelConfig = (typeof require === "function")
        ? require("./10h36-sentinel-config.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_CONFIG) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_CONFIG));
    var _sentinelConfigApi = _sentinelConfig.create({
        FOCUS_CLOSE: FOCUS_CLOSE, cloneJson: cloneJson,
        BREADCRUMB_CLOSE: BREADCRUMB_CLOSE, BREADCRUMB_OPEN: BREADCRUMB_OPEN,
        FOCUS_OPEN: FOCUS_OPEN, REASONS_CLOSE: REASONS_CLOSE, REASONS_OPEN: REASONS_OPEN,
        ackMcpEvent: function () {
            return ackMcpEvent.apply(null, arguments); },
        advance: function () {
            return scope.advance.apply(null, arguments); }, agendaQuestions: agendaQuestions, agendaStepForTopic: agendaStepForTopic,
        applyHostAssignment: function () {
            return scope.applyHostAssignment.apply(null, arguments); }, breakoutActive: breakoutActive,
        broadcastFocus: function () {
            return scope.broadcastFocus.apply(null, arguments); }, currentCarry: currentCarry,
        currentFacilitatorMode: currentFacilitatorMode, facilitatorModeText: facilitatorModeText,
        forwardFloorToMcp: function () {
            return scope.forwardFloorToMcp.apply(null, arguments); }, ghostProtocol: ghostProtocol,
        hostAssignmentOf: function () {
            return scope.hostAssignmentOf.apply(null, arguments); }, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        isMapTopic: function () {
            return isMapTopic.apply(null, arguments); },
        mandatoryTopicSyncProtocol: mandatoryTopicSyncProtocol,
        mcpPost: function () {
            return mcpPost.apply(null, arguments); },
        normalizeAgenda: normalizeAgenda, oneFlushPipelineText: oneFlushPipelineText,
        pairwiseKey: pairwiseKey, parseGuideSteps: parseGuideSteps,
        persistMcpBinding: function () {
            return scope.persistMcpBinding.apply(null, arguments); }, reasonHighlightProtocol: reasonHighlightProtocol,
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        roomSkin: function () {
            return roomSkin.apply(null, arguments); },
        setFacilitatorMode: setFacilitatorMode, setterEnabled: setterEnabled, status: function () {
            return scope.status.apply(null, arguments); },
        taxoPolemicsProtocol: taxoPolemicsProtocol,
        topicCatalog: function () {
            return topicCatalog.apply(null, arguments); },
        topicLabel: function () {
            return topicLabel.apply(null, arguments); }, ui: ui,
        uniq: uniq, validSeatId: function () {
            return scope.validSeatId.apply(null, arguments); } });
    var ROOM_CONFIG_ENUMS = _sentinelConfigApi.ROOM_CONFIG_ENUMS,
        ROOM_CONFIG_KEYS = _sentinelConfigApi.ROOM_CONFIG_KEYS,
        configTopicIds = _sentinelConfigApi.configTopicIds,
        normalizeRoomConfig = _sentinelConfigApi.normalizeRoomConfig,
        currentRoomConfig = _sentinelConfigApi.currentRoomConfig,
        configNeedsAllow = _sentinelConfigApi.configNeedsAllow,
        configSummaryText = _sentinelConfigApi.configSummaryText,
        syncConfigDomControls = _sentinelConfigApi.syncConfigDomControls,
        applyRoomConfig = _sentinelConfigApi.applyRoomConfig,
        agendaSigOf = _sentinelConfigApi.agendaSigOf,
        forwardAgendaToMcp = _sentinelConfigApi.forwardAgendaToMcp,
        forwardConfigToMcp = _sentinelConfigApi.forwardConfigToMcp,
        setHostAssignment = _sentinelConfigApi.setHostAssignment,
        setCohostByProfileUuid = _sentinelConfigApi.setCohostByProfileUuid,
        sendCohostIntent = _sentinelConfigApi.sendCohostIntent,
        allowPendingConfig = _sentinelConfigApi.allowPendingConfig,
        rejectPendingConfig = _sentinelConfigApi.rejectPendingConfig,
        liveConfigProtocolText = _sentinelConfigApi.liveConfigProtocolText,
        focusInstruction = _sentinelConfigApi.focusInstruction;
    var _sentinelProfileSync = (typeof require === "function")
        ? require("./10h37-sentinel-profile-sync.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_PROFILE_SYNC) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_PROFILE_SYNC));
    var _sentinelProfileSyncApi = _sentinelProfileSync.create({
        cloneJson: cloneJson, esc: esc, unb64u: unb64u,
        b64u: b64u, defaultPreregBridge: function () {
            return scope.defaultPreregBridge.apply(null, arguments); },
        directPeer: function () {
            return directPeer.apply(null, arguments); },
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); }, loadPreregisteredForRoom: function () {
            return scope.loadPreregisteredForRoom.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent, ownProfileDetails: ownProfileDetails,
        ownProfileId: function () {
            return scope.ownProfileId.apply(null, arguments); }, ownProfileIdentity: function () {
            return scope.ownProfileIdentity.apply(null, arguments); },
        pairwiseKey: pairwiseKey, randId: randId, renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        sanitizeProfileDetails: sanitizeProfileDetails, shareRecipientAllows: shareRecipientAllows,
        shareScopeAllows: shareScopeAllows,
        stagedEntryCountsAsIndividual: stagedEntryCountsAsIndividual, status: function () {
            return scope.status.apply(null, arguments); },
        sxLocalStore: sxLocalStore,
        topicLabel: function () {
            return topicLabel.apply(null, arguments); }, ui: ui });
    var DEVICE_IDENTITY_KEY = _sentinelProfileSyncApi.DEVICE_IDENTITY_KEY,
        PROFILE_DEVICES_KEY = _sentinelProfileSyncApi.PROFILE_DEVICES_KEY,
        _deviceIdentityPromise = _sentinelProfileSyncApi._deviceIdentityPromise,
        devicePubFingerprint = _sentinelProfileSyncApi.devicePubFingerprint,
        deviceIdentity = _sentinelProfileSyncApi.deviceIdentity,
        profileClaimText = _sentinelProfileSyncApi.profileClaimText,
        signProfileClaim = _sentinelProfileSyncApi.signProfileClaim,
        verifyProfileClaim = _sentinelProfileSyncApi.verifyProfileClaim,
        loadProfileDevices = _sentinelProfileSyncApi.loadProfileDevices,
        enrollProfileDevice = _sentinelProfileSyncApi.enrollProfileDevice,
        claimAuthority = _sentinelProfileSyncApi.claimAuthority,
        postJoin = _sentinelProfileSyncApi.postJoin,
        PROFILE_SYNC_KEY = _sentinelProfileSyncApi.PROFILE_SYNC_KEY,
        syncDeviceLabel = _sentinelProfileSyncApi.syncDeviceLabel,
        syncSkinOf = _sentinelProfileSyncApi.syncSkinOf,
        loadSyncMeta = _sentinelProfileSyncApi.loadSyncMeta,
        saveSyncMeta = _sentinelProfileSyncApi.saveSyncMeta,
        syncEntriesFor = _sentinelProfileSyncApi.syncEntriesFor,
        mergeSyncEntries = _sentinelProfileSyncApi.mergeSyncEntries,
        stampSyncTopic = _sentinelProfileSyncApi.stampSyncTopic,
        localProfilePidForUuid = _sentinelProfileSyncApi.localProfilePidForUuid,
        localRatingsForUuid = _sentinelProfileSyncApi.localRatingsForUuid,
        applySyncedRatings = _sentinelProfileSyncApi.applySyncedRatings,
        ratingSurface = _sentinelProfileSyncApi.ratingSurface,
        surfaceNotice = _sentinelProfileSyncApi.surfaceNotice,
        claimSurface = _sentinelProfileSyncApi.claimSurface,
        packMember = _sentinelProfileSyncApi.packMember,
        sharedPackRating = _sentinelProfileSyncApi.sharedPackRating,
        applyPackUpdate = _sentinelProfileSyncApi.applyPackUpdate,
        sendPackUpdate = _sentinelProfileSyncApi.sendPackUpdate,
        syncPeers = _sentinelProfileSyncApi.syncPeers,
        sendProfileSync = _sentinelProfileSyncApi.sendProfileSync,
        exchangeProfileSync = _sentinelProfileSyncApi.exchangeProfileSync,
        broadcastSyncEntry = _sentinelProfileSyncApi.broadcastSyncEntry,
        acceptProfileSync = _sentinelProfileSyncApi.acceptProfileSync,
        resolveSyncConflict = _sentinelProfileSyncApi.resolveSyncConflict,
        syncConflictsHtml = _sentinelProfileSyncApi.syncConflictsHtml;
    var _sentinelCollectAgenda = (typeof require === "function")
        ? require("./10h39-sentinel-collect-agenda.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_COLLECT_AGENDA) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_COLLECT_AGENDA));
    var _sentinelCollectAgendaApi = _sentinelCollectAgenda.create({
        CARRY_MODES: CARRY_MODES, capturePromptContext: capturePromptContext,
        carryLabels: carryLabels, currentCarry: currentCarry,
        currentFacilitatorMode: currentFacilitatorMode, currentScribeForm: currentScribeForm,
        defaultPreregBridge: function () {
            return scope.defaultPreregBridge.apply(null, arguments); },
        loadPreregisteredForRoom: function () {
            return scope.loadPreregisteredForRoom.apply(null, arguments); }, namedTopicsInStep: namedTopicsInStep,
        normalizeAgenda: normalizeAgenda, normalizeFacilitatorMode: normalizeFacilitatorMode,
        ownProfileIdentity: function () {
            return scope.ownProfileIdentity.apply(null, arguments); }, parseGuideSteps: parseGuideSteps,
        preregisteredContributedTopics: function () {
            return scope.preregisteredContributedTopics.apply(null, arguments); },
        proposedTopicRecord: proposedTopicRecord, publicExpectedGroup: function () {
            return scope.publicExpectedGroup.apply(null, arguments); },
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        roomSkin: function () {
            return roomSkin.apply(null, arguments); },
        sessionZeroDiscussionText: sessionZeroDiscussionText, setterEnabled: setterEnabled,
        status: function () {
            return scope.status.apply(null, arguments); }, ui: ui, uniq: uniq });
    var flankLabels = _sentinelCollectAgendaApi.flankLabels,
        topicCatalog = _sentinelCollectAgendaApi.topicCatalog,
        topicLabel = _sentinelCollectAgendaApi.topicLabel,
        isMapTopic = _sentinelCollectAgendaApi.isMapTopic,
        wanderingAllowed = _sentinelCollectAgendaApi.wanderingAllowed,
        homeMapAddress = _sentinelCollectAgendaApi.homeMapAddress,
        foreignSkinCache = _sentinelCollectAgendaApi.foreignSkinCache,
        fetchForeignTopic = _sentinelCollectAgendaApi.fetchForeignTopic,
        ensureForeignTopic = _sentinelCollectAgendaApi.ensureForeignTopic,
        homeProfilePid = _sentinelCollectAgendaApi.homeProfilePid,
        foreignTopicRecord = _sentinelCollectAgendaApi.foreignTopicRecord,
        collectAgenda = _sentinelCollectAgendaApi.collectAgenda,
        agendaFromPromptOpts = _sentinelCollectAgendaApi.agendaFromPromptOpts;
    var _sentinelJoin = (typeof require === "function")
        ? require("./10h40-sentinel-join.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_JOIN) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_JOIN));
    var _sentinelJoinApi = _sentinelJoin.create({
        esc: esc,
        buildUi: function () {
            return scope.buildUi.apply(null, arguments); }, confirmJoin: function () {
            return scope.confirmJoin.apply(null, arguments); }, el: function () {
            return scope.el.apply(null, arguments); }, lookupRoom: function () {
            return scope.lookupRoom.apply(null, arguments); },
        profileUuidFor: function () {
            return scope.profileUuidFor.apply(null, arguments); }, setGuestFocus: function () {
            return scope.setGuestFocus.apply(null, arguments); }, status: function () {
            return scope.status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, ui: ui });
    var setJoinEntryOpen = _sentinelJoinApi.setJoinEntryOpen,
        maybeAutoJoinFromFragment = _sentinelJoinApi.maybeAutoJoinFromFragment,
        parseRoomQrPayload = _sentinelJoinApi.parseRoomQrPayload,
        acceptRoomQrPayload = _sentinelJoinApi.acceptRoomQrPayload,
        loadRoomQrDecoder = _sentinelJoinApi.loadRoomQrDecoder,
        decodeRoomQrSource = _sentinelJoinApi.decodeRoomQrSource,
        stopRoomQrScan = _sentinelJoinApi.stopRoomQrScan,
        startRoomQrScan = _sentinelJoinApi.startRoomQrScan,
        decodeRoomQrPhoto = _sentinelJoinApi.decodeRoomQrPhoto,
        parseFragment = _sentinelJoinApi.parseFragment,
        roomDisplayNameFor = _sentinelJoinApi.roomDisplayNameFor,
        displayNameOverride = _sentinelJoinApi.displayNameOverride,
        myName = _sentinelJoinApi.myName,
        savedJoinProfiles = _sentinelJoinApi.savedJoinProfiles,
        loadSavedJoinProfile = _sentinelJoinApi.loadSavedJoinProfile,
        joinProfileOptions = _sentinelJoinApi.joinProfileOptions,
        joinPickerDiagnostic = _sentinelJoinApi.joinPickerDiagnostic,
        rememberedJoinProfilePid = _sentinelJoinApi.rememberedJoinProfilePid,
        rememberJoinProfilePid = _sentinelJoinApi.rememberJoinProfilePid,
        refreshJoinProfilePicker = _sentinelJoinApi.refreshJoinProfilePicker,
        resetGuestExplicit = _sentinelJoinApi.resetGuestExplicit,
        selectedJoinProfile = _sentinelJoinApi.selectedJoinProfile,
        syncJoinNameFromPicker = _sentinelJoinApi.syncJoinNameFromPicker,
        openJoinScanner = _sentinelJoinApi.openJoinScanner;
    var _sentinelWire = (typeof require === "function")
        ? require("./10h41-sentinel-wire.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WIRE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WIRE));
    var _sentinelWireApi = _sentinelWire.create({
        esc: esc,
        REVIEW_LONG_PRESS_MS: REVIEW_LONG_PRESS_MS, addCarrybackTheme: addCarrybackTheme,
        advance: function () {
            return scope.advance.apply(null, arguments); }, advanceDecisionStage: advanceDecisionStage,
        allowPendingConfig: function () {
            return allowPendingConfig.apply(null, arguments); },
        allowPendingFocus: function () {
            return scope.allowPendingFocus.apply(null, arguments); }, applyReviewNavGesture: applyReviewNavGesture,
        breakoutDecisionChanged: breakoutDecisionChanged, canControlRoom: function () {
            return scope.canControlRoom.apply(null, arguments); },
        cancelFollowup: function () {
            return scope.cancelFollowup.apply(null, arguments); }, classifyPress: classifyPress, clearPulse: function () {
            return scope.clearPulse.apply(null, arguments); },
        closeMcpBindingServer: function () {
            return closeMcpBindingServer.apply(null, arguments); },
        confirmGhost: confirmGhost, confirmJoin: function () {
            return scope.confirmJoin.apply(null, arguments); },
        confirmPreregBinding: function () {
            return scope.confirmPreregBinding.apply(null, arguments); }, convRecord: function () {
            return scope.convRecord.apply(null, arguments); },
        copyCanonicalPacket: copyCanonicalPacket,
        copyMcpPrompt: function () {
            return copyMcpPrompt.apply(null, arguments); },
        copyOwnReceipt: copyOwnReceipt,
        decodeRoomQrPhoto: function () {
            return decodeRoomQrPhoto.apply(null, arguments); },
        disableVoice: disableVoice, dismissGhost: dismissGhost,
        displayNameOverride: function () {
            return displayNameOverride.apply(null, arguments); },
        displayedTopicId: displayedTopicId, el: function () {
            return scope.el.apply(null, arguments); }, enableVoice: enableVoice,
        endPairVoice: endPairVoice, endPrivateHelp: endPrivateHelp,
        forgetVoiceHostKey: forgetVoiceHostKey, handleAgendaControlClick: handleAgendaControlClick,
        handleFloorIntent: function () {
            return scope.handleFloorIntent.apply(null, arguments); }, holdTalkVoice: holdTalkVoice,
        hostAssignmentOf: function () {
            return scope.hostAssignmentOf.apply(null, arguments); }, inviteRosterMember: inviteRosterMember,
        isCohost: function () {
            return scope.isCohost.apply(null, arguments); }, isPersonRecipient: isPersonRecipient, ixClick: function () {
            return scope.ixClick.apply(null, arguments); },
        leaveRoom: function () {
            return scope.leaveRoom.apply(null, arguments); }, lookupRoom: function () {
            return scope.lookupRoom.apply(null, arguments); }, markSteelman: function () {
            return scope.markSteelman.apply(null, arguments); },
        mcpPost: function () {
            return mcpPost.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent,
        offerCanonicalCandidates: offerCanonicalCandidates, openMessageTo: openMessageTo,
        pauseCommandOf: function () {
            return scope.pauseCommandOf.apply(null, arguments); }, privateMixDispatch: privateMixDispatch,
        promoteCurrentProposedTopic: promoteCurrentProposedTopic, proposeDecision: proposeDecision,
        queueFlowQuestion: function () {
            return queueFlowQuestion.apply(null, arguments); },
        randId: randId, reconveneBreakout: function () {
            return scope.reconveneBreakout.apply(null, arguments); },
        recordCommitment: function () {
            return recordCommitment.apply(null, arguments); },
        recordFollowupReturn: function () {
            return scope.recordFollowupReturn.apply(null, arguments); },
        refreshExpectedGroupToRoom: function () {
            return scope.refreshExpectedGroupToRoom.apply(null, arguments); },
        refreshJoinProfilePicker: function () {
            return refreshJoinProfilePicker.apply(null, arguments); },
        rejectMember: function () {
            return scope.rejectMember.apply(null, arguments); },
        rejectPendingConfig: function () {
            return rejectPendingConfig.apply(null, arguments); },
        rejectPendingFocus: function () {
            return scope.rejectPendingFocus.apply(null, arguments); }, releaseTalkVoice: releaseTalkVoice,
        rememberJoinProfilePid: function () {
            return rememberJoinProfilePid.apply(null, arguments); },
        removeRoomPerson: function () {
            return scope.removeRoomPerson.apply(null, arguments); }, renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        resolveSyncConflict: function () {
            return resolveSyncConflict.apply(null, arguments); },
        respondPrivacyText: respondPrivacyText, rollDigital: rollDigital,
        roomDisplayNameFor: function () {
            return roomDisplayNameFor.apply(null, arguments); },
        scheduleFollowup: function () {
            return scope.scheduleFollowup.apply(null, arguments); },
        selectedJoinProfile: function () {
            return selectedJoinProfile.apply(null, arguments); },
        sendCohostIntent: function () {
            return sendCohostIntent.apply(null, arguments); },
        sendDecisionInput: sendDecisionInput,
        sendFlow: function () {
            return sendFlow.apply(null, arguments); },
        sendLostSignal: function () {
            return scope.sendLostSignal.apply(null, arguments); },
        sendMarker: function () {
            return sendMarker.apply(null, arguments); },
        sendNudge: function () {
            return scope.sendNudge.apply(null, arguments); }, sendPauseRequest: function () {
            return scope.sendPauseRequest.apply(null, arguments); }, sendPrivateAsk: function () {
            return scope.sendPrivateAsk.apply(null, arguments); },
        sendPrivateCatchup: function () {
            return scope.sendPrivateCatchup.apply(null, arguments); }, sendRepairSignal: function () {
            return scope.sendRepairSignal.apply(null, arguments); },
        sendRoomComment: function () {
            return scope.sendRoomComment.apply(null, arguments); }, sendTabletopResponse: sendTabletopResponse,
        sendWhisper: sendWhisper,
        sendWholeRoomMessage: function () {
            return sendWholeRoomMessage.apply(null, arguments); },
        setDepth: function () {
            return scope.setDepth.apply(null, arguments); }, setFacilitatorMode: setFacilitatorMode,
        setHostAssignment: function () {
            return setHostAssignment.apply(null, arguments); },
        setPrivateMixMode: setPrivateMixMode, setPulse: function () {
            return scope.setPulse.apply(null, arguments); },
        setRatingParticipation: function () {
            return scope.setRatingParticipation.apply(null, arguments); }, setShareHeat: function () {
            return scope.setShareHeat.apply(null, arguments); },
        setSharing: function () {
            return scope.setSharing.apply(null, arguments); }, setSplitSettings: function () {
            return scope.setSplitSettings.apply(null, arguments); },
        setVoiceRemember: setVoiceRemember, setupVoice: setupVoice,
        shareCarrybackThemes: shareCarrybackThemes,
        signalUndiscussedReasons: signalUndiscussedReasons, startBreakout: function () {
            return scope.startBreakout.apply(null, arguments); },
        startPairVoice: startPairVoice,
        startRoomQrScan: function () {
            return startRoomQrScan.apply(null, arguments); },
        status: function () {
            return scope.status.apply(null, arguments); }, stepLocalReview: stepLocalReview,
        stopMcpBinding: function () {
            return stopMcpBinding.apply(null, arguments); },
        stopRoomQrScan: function () {
            return stopRoomQrScan.apply(null, arguments); },
        sxLocalStore: sxLocalStore, sxTimers: sxTimers,
        syncJoinNameFromPicker: function () {
            return syncJoinNameFromPicker.apply(null, arguments); },
        tapFloor: function () {
            return scope.tapFloor.apply(null, arguments); }, toggleFacilitatorBridge: toggleFacilitatorBridge,
        toggleInfluentialReason: toggleInfluentialReason, togglePrivateHelp: togglePrivateHelp,
        toggleVoice: toggleVoice, toggleVoiceMute: toggleVoiceMute,
        topicLabel: function () {
            return topicLabel.apply(null, arguments); }, ui: ui,
        updateReasonPanel: updateReasonPanel, useRoomWindow: function () {
            return scope.useRoomWindow.apply(null, arguments); },
        verifyRoomWindow: function () {
            return scope.verifyRoomWindow.apply(null, arguments); }, vetoCurrentProposedTopic: vetoCurrentProposedTopic,
        voiceChannelScope: voiceChannelScope, voiceConsentVanillaOk: voiceConsentVanillaOk });
    var wire = _sentinelWireApi.wire;
    var _sentinelFlow = (typeof require === "function")
        ? require("./10h42-sentinel-flow.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FLOW) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FLOW));
    var _sentinelFlowApi = _sentinelFlow.create({
        LOST_CUE_COOLDOWN_MS: LOST_CUE_COOLDOWN_MS, admittedCount: function () {
            return scope.admittedCount.apply(null, arguments); },
        breakoutActive: breakoutActive, bringAgentHtml: bringAgentHtml,
        directPeer: function () {
            return directPeer.apply(null, arguments); },
        flowLedgerHtml: flowLedgerHtml, isBreakoutFacilitator: isBreakoutFacilitator,
        isPersonRecipient: isPersonRecipient, lostThreshold: function () {
            return scope.lostThreshold.apply(null, arguments); },
        mcpPost: function () {
            return mcpPost.apply(null, arguments); },
        messageHtml: messageHtml, ownBreakoutGroup: ownBreakoutGroup, pairwiseKey: pairwiseKey,
        randId: randId, renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, respondPrivacyText: respondPrivacyText,
        sendRoomComment: function () {
            return scope.sendRoomComment.apply(null, arguments); }, status: function () {
            return scope.status.apply(null, arguments); }, ui: ui });
    var MARKER_WINDOW_MS = _sentinelFlowApi.MARKER_WINDOW_MS,
        MARKER_CUE_TTL_MS = _sentinelFlowApi.MARKER_CUE_TTL_MS,
        liveFlowMarkers = _sentinelFlowApi.liveFlowMarkers,
        flowSnapshot = _sentinelFlowApi.flowSnapshot,
        relayFlowLedger = _sentinelFlowApi.relayFlowLedger,
        broadcastFlowLedger = _sentinelFlowApi.broadcastFlowLedger,
        flowChanged = _sentinelFlowApi.flowChanged,
        noteMarker = _sentinelFlowApi.noteMarker,
        applyFlowAsFacilitator = _sentinelFlowApi.applyFlowAsFacilitator,
        sendFlow = _sentinelFlowApi.sendFlow,
        queueFlowQuestion = _sentinelFlowApi.queueFlowQuestion,
        sendMarker = _sentinelFlowApi.sendMarker,
        recordCommitment = _sentinelFlowApi.recordCommitment,
        applyFlowConfirm = _sentinelFlowApi.applyFlowConfirm,
        dispatchFlowConfirmAsHost = _sentinelFlowApi.dispatchFlowConfirmAsHost,
        applyFlowUpdateAsHost = _sentinelFlowApi.applyFlowUpdateAsHost,
        sendWholeRoomMessage = _sentinelFlowApi.sendWholeRoomMessage,
        sxHelpRequestToFacilitator = _sentinelFlowApi.sxHelpRequestToFacilitator;
    var _sentinelMcpBinding = (typeof require === "function")
        ? require("./10h43-sentinel-mcp-binding.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_MCP_BINDING) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_MCP_BINDING));
    var _sentinelMcpBindingApi = _sentinelMcpBinding.create({
        relay: relay, roomCode: roomCode,
        MCP_POLL_MS: MCP_POLL_MS, MCP_ROOM_URL: MCP_ROOM_URL, advance: function () {
            return scope.advance.apply(null, arguments); },
        agendaQuestions: agendaQuestions, aiFocusTopic: aiFocusTopic,
        applyDecisionUpdateAsHost: applyDecisionUpdateAsHost,
        applyFlowUpdateAsHost: function () {
            return applyFlowUpdateAsHost.apply(null, arguments); },
        applyReasonHighlightsAsHost: function () {
            return scope.applyReasonHighlightsAsHost.apply(null, arguments); },
        applyRoomConfig: function () {
            return applyRoomConfig.apply(null, arguments); },
        breakoutActive: breakoutActive, clearMcpBinding: function () {
            return scope.clearMcpBinding.apply(null, arguments); },
        collectAgenda: function () {
            return collectAgenda.apply(null, arguments); },
        configNeedsAllow: function () {
            return configNeedsAllow.apply(null, arguments); },
        configSummaryText: function () {
            return configSummaryText.apply(null, arguments); },
        consoleIdentity: function () {
            return scope.consoleIdentity.apply(null, arguments); }, copyTextWithFallback: copyTextWithFallback,
        currentRoomConfig: function () {
            return currentRoomConfig.apply(null, arguments); },
        dispatchGhostAsHost: dispatchGhostAsHost,
        dispatchPrivateAnswerAsHost: function () {
            return scope.dispatchPrivateAnswerAsHost.apply(null, arguments); },
        dispatchTabletopAsHost: dispatchTabletopAsHost,
        echoWorkerFacilitatorLines: echoWorkerFacilitatorLines,
        flushCommentsToMcp: function () {
            return scope.flushCommentsToMcp.apply(null, arguments); }, flushGhostStatesToMcp: flushGhostStatesToMcp,
        fmtClock: function () {
            return scope.fmtClock.apply(null, arguments); }, focusTopic: function () {
            return scope.focusTopic.apply(null, arguments); },
        forwardAgendaToMcp: function () {
            return forwardAgendaToMcp.apply(null, arguments); },
        forwardConfigToMcp: function () {
            return forwardConfigToMcp.apply(null, arguments); },
        forwardFloorToMcp: function () {
            return scope.forwardFloorToMcp.apply(null, arguments); }, forwardRatingStateToMcp: function () {
            return scope.forwardRatingStateToMcp.apply(null, arguments); },
        ghostProtocol: ghostProtocol, hasAgeGatePass: function () {
            return scope.hasAgeGatePass.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator, isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); },
        ixReset: function () {
            return scope.ixReset.apply(null, arguments); },
        liveConfigProtocolText: function () {
            return liveConfigProtocolText.apply(null, arguments); },
        mandatoryTopicSyncProtocol: mandatoryTopicSyncProtocol,
        normalizeReasonHighlights: normalizeReasonHighlights,
        normalizeRoomConfig: function () {
            return normalizeRoomConfig.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent, nudgeTally: function () {
            return scope.nudgeTally.apply(null, arguments); },
        ownBreakoutGroup: ownBreakoutGroup, ownProfileId: function () {
            return scope.ownProfileId.apply(null, arguments); },
        ownProfileIdentity: function () {
            return scope.ownProfileIdentity.apply(null, arguments); }, persistMcpBinding: function () {
            return scope.persistMcpBinding.apply(null, arguments); },
        promptContextFor: promptContextFor, queueFacilitatorSpeech: queueFacilitatorSpeech,
        queuePendingReasonHighlights: function () {
            return scope.queuePendingReasonHighlights.apply(null, arguments); },
        ratingSurface: function () {
            return ratingSurface.apply(null, arguments); },
        reasonHighlightProtocol: reasonHighlightProtocol,
        recordBreadcrumbAsHost: recordBreadcrumbAsHost,
        recordMetaFeedbackAsHost: recordMetaFeedbackAsHost, recordNoteAsHost: recordNoteAsHost,
        registerProposedTopic: registerProposedTopic, relayVoiceConsent: relayVoiceConsent,
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, richPromptContextText: richPromptContextText,
        roomShareCeiling: roomShareCeiling, roomStateForLlm: function () {
            return scope.roomStateForLlm.apply(null, arguments); },
        sexRoomGateBlocked: function () {
            return scope.sexRoomGateBlocked.apply(null, arguments); }, shareScopeAllows: shareScopeAllows, status: function () {
            return scope.status.apply(null, arguments); },
        sxLocalStore: sxLocalStore, sxTimers: sxTimers, taxoPolemicsProtocol: taxoPolemicsProtocol,
        topicLabel: function () {
            return topicLabel.apply(null, arguments); }, ui: ui,
        validateVisual: function () {
            return scope.validateVisual.apply(null, arguments); },
        wanderingAllowed: function () {
            return wanderingAllowed.apply(null, arguments); } });
    var mcpRoomUrl = _sentinelMcpBindingApi.mcpRoomUrl,
        mcpPost = _sentinelMcpBindingApi.mcpPost,
        roomSkin = _sentinelMcpBindingApi.roomSkin,
        mcpAgendaPayload = _sentinelMcpBindingApi.mcpAgendaPayload,
        mcpCreatePayload = _sentinelMcpBindingApi.mcpCreatePayload,
        mcpErrorText = _sentinelMcpBindingApi.mcpErrorText,
        relevantNotesText = _sentinelMcpBindingApi.relevantNotesText,
        mcpPromptText = _sentinelMcpBindingApi.mcpPromptText,
        roomStateAggregateText = _sentinelMcpBindingApi.roomStateAggregateText,
        mcpStatusText = _sentinelMcpBindingApi.mcpStatusText,
        mcpStatusTip = _sentinelMcpBindingApi.mcpStatusTip,
        updateMcpPanel = _sentinelMcpBindingApi.updateMcpPanel,
        syncHostFocusToMcp = _sentinelMcpBindingApi.syncHostFocusToMcp,
        retryPendingHostFocus = _sentinelMcpBindingApi.retryPendingHostFocus,
        ensureAgendaForMcp = _sentinelMcpBindingApi.ensureAgendaForMcp,
        createMcpBinding = _sentinelMcpBindingApi.createMcpBinding,
        setCopyBtnLabel = _sentinelMcpBindingApi.setCopyBtnLabel,
        finishCopyBtn = _sentinelMcpBindingApi.finishCopyBtn,
        copyMcpPrompt = _sentinelMcpBindingApi.copyMcpPrompt,
        ackMcpEvent = _sentinelMcpBindingApi.ackMcpEvent,
        applyMcpEvent = _sentinelMcpBindingApi.applyMcpEvent,
        mcpExpired = _sentinelMcpBindingApi.mcpExpired,
        pollMcpOnce = _sentinelMcpBindingApi.pollMcpOnce,
        startMcpPolling = _sentinelMcpBindingApi.startMcpPolling,
        stopMcpPolling = _sentinelMcpBindingApi.stopMcpPolling,
        closeMcpBindingServer = _sentinelMcpBindingApi.closeMcpBindingServer,
        stopMcpBinding = _sentinelMcpBindingApi.stopMcpBinding;

        /* Publish this stage's names into the shared scope. */
        scope.Session = Session; scope.directOnly = directOnly; scope.directPeer = directPeer;
        scope.endPrivateSession = endPrivateSession; scope.ROOM_CONFIG_ENUMS = ROOM_CONFIG_ENUMS;
        scope.ROOM_CONFIG_KEYS = ROOM_CONFIG_KEYS; scope.configTopicIds = configTopicIds;
        scope.normalizeRoomConfig = normalizeRoomConfig;
        scope.currentRoomConfig = currentRoomConfig; scope.configNeedsAllow = configNeedsAllow;
        scope.configSummaryText = configSummaryText;
        scope.syncConfigDomControls = syncConfigDomControls;
        scope.applyRoomConfig = applyRoomConfig; scope.agendaSigOf = agendaSigOf;
        scope.forwardAgendaToMcp = forwardAgendaToMcp;
        scope.forwardConfigToMcp = forwardConfigToMcp; scope.setHostAssignment = setHostAssignment;
        scope.setCohostByProfileUuid = setCohostByProfileUuid;
        scope.sendCohostIntent = sendCohostIntent; scope.allowPendingConfig = allowPendingConfig;
        scope.rejectPendingConfig = rejectPendingConfig;
        scope.liveConfigProtocolText = liveConfigProtocolText;
        scope.focusInstruction = focusInstruction; scope.DEVICE_IDENTITY_KEY = DEVICE_IDENTITY_KEY;
        scope.PROFILE_DEVICES_KEY = PROFILE_DEVICES_KEY;
        scope._deviceIdentityPromise = _deviceIdentityPromise;
        scope.devicePubFingerprint = devicePubFingerprint; scope.deviceIdentity = deviceIdentity;
        scope.profileClaimText = profileClaimText; scope.signProfileClaim = signProfileClaim;
        scope.verifyProfileClaim = verifyProfileClaim;
        scope.loadProfileDevices = loadProfileDevices;
        scope.enrollProfileDevice = enrollProfileDevice; scope.claimAuthority = claimAuthority;
        scope.postJoin = postJoin; scope.PROFILE_SYNC_KEY = PROFILE_SYNC_KEY;
        scope.syncDeviceLabel = syncDeviceLabel; scope.syncSkinOf = syncSkinOf;
        scope.loadSyncMeta = loadSyncMeta; scope.saveSyncMeta = saveSyncMeta;
        scope.syncEntriesFor = syncEntriesFor; scope.mergeSyncEntries = mergeSyncEntries;
        scope.stampSyncTopic = stampSyncTopic;
        scope.localProfilePidForUuid = localProfilePidForUuid;
        scope.localRatingsForUuid = localRatingsForUuid;
        scope.applySyncedRatings = applySyncedRatings; scope.ratingSurface = ratingSurface;
        scope.surfaceNotice = surfaceNotice; scope.claimSurface = claimSurface;
        scope.packMember = packMember; scope.sharedPackRating = sharedPackRating;
        scope.applyPackUpdate = applyPackUpdate; scope.sendPackUpdate = sendPackUpdate;
        scope.syncPeers = syncPeers; scope.sendProfileSync = sendProfileSync;
        scope.exchangeProfileSync = exchangeProfileSync;
        scope.broadcastSyncEntry = broadcastSyncEntry; scope.acceptProfileSync = acceptProfileSync;
        scope.resolveSyncConflict = resolveSyncConflict;
        scope.syncConflictsHtml = syncConflictsHtml; scope.flankLabels = flankLabels;
        scope.topicCatalog = topicCatalog; scope.topicLabel = topicLabel;
        scope.isMapTopic = isMapTopic; scope.wanderingAllowed = wanderingAllowed;
        scope.homeMapAddress = homeMapAddress; scope.foreignSkinCache = foreignSkinCache;
        scope.fetchForeignTopic = fetchForeignTopic; scope.ensureForeignTopic = ensureForeignTopic;
        scope.homeProfilePid = homeProfilePid; scope.foreignTopicRecord = foreignTopicRecord;
        scope.collectAgenda = collectAgenda; scope.agendaFromPromptOpts = agendaFromPromptOpts;
        scope.setJoinEntryOpen = setJoinEntryOpen;
        scope.maybeAutoJoinFromFragment = maybeAutoJoinFromFragment;
        scope.parseRoomQrPayload = parseRoomQrPayload;
        scope.acceptRoomQrPayload = acceptRoomQrPayload;
        scope.loadRoomQrDecoder = loadRoomQrDecoder; scope.decodeRoomQrSource = decodeRoomQrSource;
        scope.stopRoomQrScan = stopRoomQrScan; scope.startRoomQrScan = startRoomQrScan;
        scope.decodeRoomQrPhoto = decodeRoomQrPhoto; scope.parseFragment = parseFragment;
        scope.roomDisplayNameFor = roomDisplayNameFor;
        scope.displayNameOverride = displayNameOverride; scope.myName = myName;
        scope.savedJoinProfiles = savedJoinProfiles;
        scope.loadSavedJoinProfile = loadSavedJoinProfile;
        scope.joinProfileOptions = joinProfileOptions;
        scope.joinPickerDiagnostic = joinPickerDiagnostic;
        scope.rememberedJoinProfilePid = rememberedJoinProfilePid;
        scope.rememberJoinProfilePid = rememberJoinProfilePid;
        scope.refreshJoinProfilePicker = refreshJoinProfilePicker;
        scope.resetGuestExplicit = resetGuestExplicit;
        scope.selectedJoinProfile = selectedJoinProfile;
        scope.syncJoinNameFromPicker = syncJoinNameFromPicker;
        scope.openJoinScanner = openJoinScanner; scope.wire = wire;
        scope.MARKER_WINDOW_MS = MARKER_WINDOW_MS; scope.MARKER_CUE_TTL_MS = MARKER_CUE_TTL_MS;
        scope.liveFlowMarkers = liveFlowMarkers; scope.flowSnapshot = flowSnapshot;
        scope.relayFlowLedger = relayFlowLedger; scope.broadcastFlowLedger = broadcastFlowLedger;
        scope.flowChanged = flowChanged; scope.noteMarker = noteMarker;
        scope.applyFlowAsFacilitator = applyFlowAsFacilitator; scope.sendFlow = sendFlow;
        scope.queueFlowQuestion = queueFlowQuestion; scope.sendMarker = sendMarker;
        scope.recordCommitment = recordCommitment; scope.applyFlowConfirm = applyFlowConfirm;
        scope.dispatchFlowConfirmAsHost = dispatchFlowConfirmAsHost;
        scope.applyFlowUpdateAsHost = applyFlowUpdateAsHost;
        scope.sendWholeRoomMessage = sendWholeRoomMessage;
        scope.sxHelpRequestToFacilitator = sxHelpRequestToFacilitator;
        scope.mcpRoomUrl = mcpRoomUrl; scope.mcpPost = mcpPost; scope.roomSkin = roomSkin;
        scope.mcpAgendaPayload = mcpAgendaPayload; scope.mcpCreatePayload = mcpCreatePayload;
        scope.mcpErrorText = mcpErrorText; scope.relevantNotesText = relevantNotesText;
        scope.mcpPromptText = mcpPromptText; scope.roomStateAggregateText = roomStateAggregateText;
        scope.mcpStatusText = mcpStatusText; scope.mcpStatusTip = mcpStatusTip;
        scope.updateMcpPanel = updateMcpPanel; scope.syncHostFocusToMcp = syncHostFocusToMcp;
        scope.retryPendingHostFocus = retryPendingHostFocus;
        scope.ensureAgendaForMcp = ensureAgendaForMcp; scope.createMcpBinding = createMcpBinding;
        scope.setCopyBtnLabel = setCopyBtnLabel; scope.finishCopyBtn = finishCopyBtn;
        scope.copyMcpPrompt = copyMcpPrompt; scope.ackMcpEvent = ackMcpEvent;
        scope.applyMcpEvent = applyMcpEvent; scope.mcpExpired = mcpExpired;
        scope.pollMcpOnce = pollMcpOnce; scope.startMcpPolling = startMcpPolling;
        scope.stopMcpPolling = stopMcpPolling; scope.closeMcpBindingServer = closeMcpBindingServer;
        scope.stopMcpBinding = stopMcpBinding; scope._sentinelSession = _sentinelSession;
        scope._sentinelSessionApi = _sentinelSessionApi; scope._sentinelConfig = _sentinelConfig;
        scope._sentinelConfigApi = _sentinelConfigApi;
        scope._sentinelProfileSync = _sentinelProfileSync;
        scope._sentinelProfileSyncApi = _sentinelProfileSyncApi;
        scope._sentinelCollectAgenda = _sentinelCollectAgenda;
        scope._sentinelCollectAgendaApi = _sentinelCollectAgendaApi;
        scope._sentinelJoin = _sentinelJoin; scope._sentinelJoinApi = _sentinelJoinApi;
        scope._sentinelWire = _sentinelWire; scope._sentinelWireApi = _sentinelWireApi;
        scope._sentinelFlow = _sentinelFlow; scope._sentinelFlowApi = _sentinelFlowApi;
        scope._sentinelMcpBinding = _sentinelMcpBinding;
        scope._sentinelMcpBindingApi = _sentinelMcpBindingApi;
        return scope;
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WIRING_C = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WIRING_C = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
