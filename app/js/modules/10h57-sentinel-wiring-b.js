/* ================================================================
   10h57-sentinel-wiring-b.js — Session room, Phase 3 seam
   (wiring stage B: pulse/group-overlay/LiveKit/transcript/respond/canonical/
   whisper-tabletop/prompt-text and panel render wiring, 2026-12-22)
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
        var randId = scope.randId, esc = scope.esc, uniq = scope.uniq,
            sxLocalStore = scope.sxLocalStore, stripForSpeech = scope.stripForSpeech,
            speakText = scope.speakText, pairwiseKey = scope.pairwiseKey,
            publicId = scope.publicId,
            stagedEntryCountsAsIndividual = scope.stagedEntryCountsAsIndividual,
            roomCapState = scope.roomCapState, admissionGate = scope.admissionGate,
            roomCapSummaryText = scope.roomCapSummaryText,
            PROFILE_DETAIL_FIELDS = scope.PROFILE_DETAIL_FIELDS,
            roomShareCeiling = scope.roomShareCeiling,
            normalizeShareConsent = scope.normalizeShareConsent,
            agendaTopicIds = scope.agendaTopicIds, shareScopeAllows = scope.shareScopeAllows,
            shareAllowsTopic = scope.shareAllowsTopic, shareConsentLabel = scope.shareConsentLabel,
            breakoutActive = scope.breakoutActive, ownBreakoutGroup = scope.ownBreakoutGroup,
            isBreakoutFacilitator = scope.isBreakoutFacilitator,
            fillDiscussedSources = scope.fillDiscussedSources,
            undiscussedReasonPicks = scope.undiscussedReasonPicks,
            REASON_FLANKS = scope.REASON_FLANKS, ghostPanelHtml = scope.ghostPanelHtml,
            displayedTopicId = scope.displayedTopicId, reviewNavHtml = scope.reviewNavHtml,
            proposedTopicPanelHtml = scope.proposedTopicPanelHtml,
            facilitatorModeText = scope.facilitatorModeText,
            agendaPreviewHtml = scope.agendaPreviewHtml,
            copyTextWithFallback = scope.copyTextWithFallback, ratingSummary = scope.ratingSummary,
            breakoutDecisionHtml = scope.breakoutDecisionHtml,
            loadLivekitClient = scope.loadLivekitClient, voicePost = scope.voicePost,
            voiceRememberEnabled = scope.voiceRememberEnabled,
            rememberedVoiceHostKey = scope.rememberedVoiceHostKey,
            rememberVoiceHostKey = scope.rememberVoiceHostKey,
            setVoiceButtonError = scope.setVoiceButtonError,
            voiceButtonErrorHtml = scope.voiceButtonErrorHtml,
            noteProviderDegrade = scope.noteProviderDegrade, agentCapMeta = scope.agentCapMeta,
            agentCapStale = scope.agentCapStale, agendaPreviewOpts = scope.agendaPreviewOpts,
            agendaClockResetHtml = scope.agendaClockResetHtml,
            agendaClockFromVoice = scope.agendaClockFromVoice, ui = scope.ui,
            sxTimers = scope.sxTimers;
    /* Phase 3 UI render seam (Pulse panel, 2026-12-22):
       profile heat, pulse sliders and depth control render
       live in 10h25-sentinel-pulse-render.js, loaded before
       this module in the bundle and required directly under
       Node. Wired here, in place, before the Respond seam
       below consumes them; setDepth (the action) stays here. */
    var _sentinelPulseRender = (typeof require === "function")
        ? require("./10h25-sentinel-pulse-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_PULSE_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_PULSE_RENDER));
    var _sentinelPulseRenderApi = _sentinelPulseRender.create({
        esc: esc, ownProfileHeat: function () {
            return scope.ownProfileHeat.apply(null, arguments); },
        depthValue: function () {
            return scope.depthValue.apply(null, arguments); } });
    var profileHeatHtml = _sentinelPulseRenderApi.profileHeatHtml,
        pulseEnduranceNoun = _sentinelPulseRenderApi.pulseEnduranceNoun,
        pulseThumbColor = _sentinelPulseRenderApi.pulseThumbColor,
        pulseSliderHtml = _sentinelPulseRenderApi.pulseSliderHtml,
        depthControlHtml = _sentinelPulseRenderApi.depthControlHtml;
    /* ---------- group overlay aggregate (Jason, 2026-12-18) ----------
       The shape of where the group stands, on every phone. Built
       only from group-shared opt-ins: private, host-only and
       Veiled ratings are excluded even on a phone that holds a
       host-only copy, and scope is honoured per person. Flanks
       and poles stay separate — dots are individual positions,
       the tick is their mean, missing means no position. No
       names ride the aggregate. */
    /* Phase 3 UI render seam (Group overlay panel,
       2026-12-22): group-shared positions overlay lives in
       10h24-sentinel-group-overlay-render.js, loaded before
       this module in the bundle and required directly under
       Node. Wired here, in place; the breakout seam above
       resolves buildGroupOverlay/flattenRatingLeaves lazily
       at call time. */
    var _sentinelGroupOverlayRender = (typeof require === "function")
        ? require("./10h24-sentinel-group-overlay-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_GROUP_OVERLAY_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_GROUP_OVERLAY_RENDER));
    var _sentinelGroupOverlayRenderApi = _sentinelGroupOverlayRender.create({
        ui: ui, esc: esc,
        sanitizeRatingForSteward: function () {
            return scope.sanitizeRatingForSteward.apply(null, arguments); },
        flankLabels: function () {
            return scope.flankLabels.apply(null, arguments); }, agendaTopicIds: agendaTopicIds,
        normalizeShareConsent: normalizeShareConsent,
        shareScopeAllows: shareScopeAllows,
        ownSharedRatings: function () {
            return scope.ownSharedRatings.apply(null, arguments); },
        topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); } });
    var flattenRatingLeaves = _sentinelGroupOverlayRenderApi.flattenRatingLeaves,
        buildGroupOverlay = _sentinelGroupOverlayRenderApi.buildGroupOverlay,
        groupOverlayTopicHtml = _sentinelGroupOverlayRenderApi.groupOverlayTopicHtml,
        groupPositionsSummaryTip = _sentinelGroupOverlayRenderApi.groupPositionsSummaryTip,
        groupOverlayHtml = _sentinelGroupOverlayRenderApi.groupOverlayHtml,
        updateGroupOverlayPanel = _sentinelGroupOverlayRenderApi.updateGroupOverlayPanel;
    /* LiveKit voice lane (enable/join/mic, consent relay, typed
       asks, private/pair voice, facilitator bridge): Phase 3
       seam 7, 10h15-sentinel-livekit.js. Bodies moved verbatim;
       deps passed in, api destructured back under same names. */
    var _sentinelLivekit = (typeof require === "function")
        ? require("./10h15-sentinel-livekit.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_LIVEKIT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_LIVEKIT));
    var _sentinelLivekitApi = _sentinelLivekit.create({
        agendaClockFromVoice: agendaClockFromVoice,
        agentCapMeta: agentCapMeta,
        agentCapStale: agentCapStale,
        breakoutActive: breakoutActive,
        directPeer: function () {
            return scope.directPeer.apply(null, arguments); },
        dispatchPrivateAnswerAsHost: function () {
            return scope.dispatchPrivateAnswerAsHost.apply(null, arguments); },
        echoFacilitatorWords: function () {
            return scope.echoFacilitatorWords.apply(null, arguments); },
        el: function () {
            return scope.el.apply(null, arguments); },
        focusTopic: function () {
            return scope.focusTopic.apply(null, arguments); },
        loadLivekitClient: loadLivekitClient,
        normalizeVoiceDescriptor: function () {
            return scope.normalizeVoiceDescriptor.apply(null, arguments); },
        noteProviderDegrade: noteProviderDegrade,
        ownBreakoutGroup: ownBreakoutGroup,
        rememberVoiceHostKey: rememberVoiceHostKey,
        rememberedVoiceHostKey: rememberedVoiceHostKey,
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        restoreMcpBinding: function () {
            return scope.restoreMcpBinding.apply(null, arguments); },
        sendWhisper: sendWhisper,
        setVoiceButtonError: setVoiceButtonError,
        status: function () {
            return scope.status.apply(null, arguments); },
        sxTimers: sxTimers,
        syncSkinOf: function () {
            return scope.syncSkinOf.apply(null, arguments); },
        topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); },
        ui: ui,
        normalizeShareConsent: normalizeShareConsent,
        pairwiseKey: pairwiseKey,
        publicId: publicId,
        speakText: speakText,
        stripForSpeech: stripForSpeech,
        sxLocalStore: sxLocalStore,
        /* Lazy: voice render seam (10h19) wires after
           LiveKit; wrapper resolves at call time. */
        voiceHostSessionLost: function (s, v) {
            return voiceHostSessionLost(s, v); },
        voicePlanFor: function () {
            return scope.voicePlanFor.apply(null, arguments); },
        voicePost: voicePost,
        voiceRoomName: function () {
            return scope.voiceRoomName.apply(null, arguments); },
        voiceScopeFor: function () {
            return scope.voiceScopeFor.apply(null, arguments); }
    });
    var PRIVATE_MIX_MODES = _sentinelLivekitApi.PRIVATE_MIX_MODES,
        cueRoomStart = _sentinelLivekitApi.cueRoomStart,
        disableVoice = _sentinelLivekitApi.disableVoice,
        distributeVoiceCapabilities = _sentinelLivekitApi.distributeVoiceCapabilities,
        echoWorkerFacilitatorLines = _sentinelLivekitApi.echoWorkerFacilitatorLines,
        enableVoice = _sentinelLivekitApi.enableVoice,
        endPairVoice = _sentinelLivekitApi.endPairVoice,
        endPrivateHelp = _sentinelLivekitApi.endPrivateHelp,
        facilitatorBridgeState = _sentinelLivekitApi.facilitatorBridgeState,
        holdTalkVoice = _sentinelLivekitApi.holdTalkVoice,
        leaveVoiceRoom = _sentinelLivekitApi.leaveVoiceRoom,
        maybeAutoVoice = _sentinelLivekitApi.maybeAutoVoice,
        privateMixDispatch = _sentinelLivekitApi.privateMixDispatch,
        privateMixPriority = _sentinelLivekitApi.privateMixPriority,
        processTypedAnswers = _sentinelLivekitApi.processTypedAnswers,
        pumpFacilitatorSpeech = _sentinelLivekitApi.pumpFacilitatorSpeech,
        queueFacilitatorSpeech = _sentinelLivekitApi.queueFacilitatorSpeech,
        queueTypedAsk = _sentinelLivekitApi.queueTypedAsk,
        recordVoiceConsent = _sentinelLivekitApi.recordVoiceConsent,
        relayVoiceConsent = _sentinelLivekitApi.relayVoiceConsent,
        releaseTalkVoice = _sentinelLivekitApi.releaseTalkVoice,
        setPrivateMixMode = _sentinelLivekitApi.setPrivateMixMode,
        setVoiceMic = _sentinelLivekitApi.setVoiceMic,
        speechChunks = _sentinelLivekitApi.speechChunks,
        STEWARD_MODELS = _sentinelLivekitApi.STEWARD_MODELS,
        stewardModelChoice =
            _sentinelLivekitApi.stewardModelChoice,
        setStewardModelChoice =
            _sentinelLivekitApi.setStewardModelChoice,
        parseStewardByok =
            _sentinelLivekitApi.parseStewardByok,
        stewardByokChoice =
            _sentinelLivekitApi.stewardByokChoice,
        rememberedStewardByok =
            _sentinelLivekitApi.rememberedStewardByok,
        startPairVoice = _sentinelLivekitApi.startPairVoice,
        toggleFacilitatorBridge = _sentinelLivekitApi.toggleFacilitatorBridge,
        togglePrivateHelp = _sentinelLivekitApi.togglePrivateHelp,
        toggleVoice = _sentinelLivekitApi.toggleVoice,
        toggleVoiceMute = _sentinelLivekitApi.toggleVoiceMute,
        typedAsksForScope = _sentinelLivekitApi.typedAsksForScope,
        validVoicePass = _sentinelLivekitApi.validVoicePass,
        voiceAfterAdmission = _sentinelLivekitApi.voiceAfterAdmission,
        voiceChannelScope = _sentinelLivekitApi.voiceChannelScope,
        voiceConsentOwnVeilRevoke = _sentinelLivekitApi.voiceConsentOwnVeilRevoke,
        voiceConsentSeatVeiled = _sentinelLivekitApi.voiceConsentSeatVeiled,
        voiceConsentVanillaOk = _sentinelLivekitApi.voiceConsentVanillaOk,
        voiceConsentVeilRevoke = _sentinelLivekitApi.voiceConsentVeilRevoke,
        voiceEligible = _sentinelLivekitApi.voiceEligible;
    /* Phase 3 UI render seams (Transcript + Respond panels,
       2026-12-22): transcript feed assembly lives in
       10h17-sentinel-transcript-render.js and the Respond
       surface (flow ledger, wrap-up, private-ask, pulse pair,
       transcript wrapper, tabs, composer) in
       10h18-sentinel-respond-render.js, loaded before this
       module in the bundle and required directly under Node.
       Wired here, after the LiveKit seam, because the feed
       reads facilitatorBridgeState; every call site is at
       runtime (wire handlers / renderLive), after this. */
    var _sentinelTranscriptRender = (typeof require === "function")
        ? require("./10h17-sentinel-transcript-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_TRANSCRIPT_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_TRANSCRIPT_RENDER));
    var _sentinelTranscriptRenderApi = _sentinelTranscriptRender.create({
        esc: esc, facilitatorBridgeState: facilitatorBridgeState });
    var transcriptFeedEntries = _sentinelTranscriptRenderApi.transcriptFeedEntries,
        transcriptFeedHtml = _sentinelTranscriptRenderApi.transcriptFeedHtml;
    var _sentinelRespondRender = (typeof require === "function")
        ? require("./10h18-sentinel-respond-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_RESPOND_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_RESPOND_RENDER));
    var _sentinelRespondRenderApi = _sentinelRespondRender.create({
        ui: ui, esc: esc,
        isBreakoutFacilitator: isBreakoutFacilitator,
        canControlRoom: function () {
            return scope.canControlRoom.apply(null, arguments); },
        liveFlowMarkers: function () {
            return scope.liveFlowMarkers.apply(null, arguments); },
        topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); },
        PULSE_CUE_COOLDOWN_MS: scope.PULSE_CUE_COOLDOWN_MS,
        roomSkin: function () {
            return scope.roomSkin.apply(null, arguments); },
        pulseEnduranceNoun: pulseEnduranceNoun,
        pulseStale: function () {
            return scope.pulseStale.apply(null, arguments); },
        pulseSliderHtml: pulseSliderHtml,
        depthControlHtml: depthControlHtml,
        profileHeatHtml: profileHeatHtml,
        transcriptFeedHtml: transcriptFeedHtml,
        breakoutDecisionHtml: breakoutDecisionHtml,
        ixHtml: function () {
            return scope.ixHtml.apply(null, arguments); },
        /* Lazy: members render seam (10h20) wires after
           Respond; wrappers resolve at call time. */
        whisperTargets: function (s) {
            return whisperTargets(s); },
        whisperListHtml: function (s) {
            return whisperListHtml(s); } });
    var flowLedgerHtml = _sentinelRespondRenderApi.flowLedgerHtml,
        wrapUpHtml = _sentinelRespondRenderApi.wrapUpHtml,
        privateAskHtml = _sentinelRespondRenderApi.privateAskHtml,
        pulseHtml = _sentinelRespondRenderApi.pulseHtml,
        pulsePairHtml = _sentinelRespondRenderApi.pulsePairHtml,
        transcriptHtml = _sentinelRespondRenderApi.transcriptHtml,
        RESPOND_TABS = _sentinelRespondRenderApi.RESPOND_TABS,
        respondTab = _sentinelRespondRenderApi.respondTab,
        respondHtml = _sentinelRespondRenderApi.respondHtml,
        bringAgentHtml = _sentinelRespondRenderApi.bringAgentHtml,
        isPersonRecipient = _sentinelRespondRenderApi.isPersonRecipient,
        respondPrivacyText = _sentinelRespondRenderApi.respondPrivacyText,
        messageHtml = _sentinelRespondRenderApi.messageHtml;
    /* Phase 3 seams (2026-12-22): Canonical candidates,
       Whisper + tabletop actions and Prompt text live in
       10h32/10h33/10h35, loaded before this module in the
       bundle and required directly under Node. Wired before
       the Tabletop/Breakout/Reason render seams, which
       receive canonicalFilterHtml as a dep; whisperTargets
       (members render, wired below) rides a lazy wrapper. */
    var _sentinelCanonical = (typeof require === "function")
        ? require("./10h32-sentinel-canonical.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_CANONICAL) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_CANONICAL));
    var _sentinelCanonicalApi = _sentinelCanonical.create({
        esc: esc, ownBreakoutGroup: ownBreakoutGroup,
        pairwiseKey: pairwiseKey, status: function () {
            return scope.status.apply(null, arguments); }, ui: ui,
        REASON_FLANKS: REASON_FLANKS,
        copyTextWithFallback: copyTextWithFallback });
    var canonicalCandidateKey = _sentinelCanonicalApi.canonicalCandidateKey,
        normalizeCanonicalCandidate = _sentinelCanonicalApi.normalizeCanonicalCandidate,
        ownCanonicalCandidates = _sentinelCanonicalApi.ownCanonicalCandidates,
        canonicalCandidatePacketText = _sentinelCanonicalApi.canonicalCandidatePacketText,
        canonicalCandidateLabel = _sentinelCanonicalApi.canonicalCandidateLabel,
        canonicalFilterHtml = _sentinelCanonicalApi.canonicalFilterHtml,
        offerCanonicalCandidates = _sentinelCanonicalApi.offerCanonicalCandidates,
        copyCanonicalPacket = _sentinelCanonicalApi.copyCanonicalPacket;
    var _sentinelWhisperTabletop = (typeof require === "function")
        ? require("./10h33-sentinel-whisper-tabletop.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WHISPER_TABLETOP) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WHISPER_TABLETOP));
    var _sentinelWhisperTabletopApi = _sentinelWhisperTabletop.create({
        ui: ui, status: function () {
            return scope.status.apply(null, arguments); }, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        ownBreakoutGroup: ownBreakoutGroup,
        breakoutActive: breakoutActive, directPeer: function () {
            return scope.directPeer.apply(null, arguments); },
        pairwiseKey: pairwiseKey, mcpPost: function () {
            return scope.mcpPost.apply(null, arguments); },
        randId: randId, renderLive: function () {
            return scope.renderLive.apply(null, arguments); },
        whisperTargets: function (s) {
            return whisperTargets(s); } });
    var sendWhisper = _sentinelWhisperTabletopApi.sendWhisper,
        normalizeTabletop = _sentinelWhisperTabletopApi.normalizeTabletop,
        acceptTabletop = _sentinelWhisperTabletopApi.acceptTabletop,
        dispatchTabletopAsHost = _sentinelWhisperTabletopApi.dispatchTabletopAsHost,
        forwardTabletopResponse = _sentinelWhisperTabletopApi.forwardTabletopResponse,
        sendTabletopResponse = _sentinelWhisperTabletopApi.sendTabletopResponse,
        rollDigital = _sentinelWhisperTabletopApi.rollDigital;
    var _sentinelPromptText = (typeof require === "function")
        ? require("./10h35-sentinel-prompt-text.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_PROMPT_TEXT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_PROMPT_TEXT));
    var _sentinelPromptTextApi = _sentinelPromptText.create({
        ui: ui, facilitatorModeText: facilitatorModeText,
        flankLabels: function () {
            return scope.flankLabels.apply(null, arguments); },
        flattenRatingLeaves: flattenRatingLeaves,
        fmtClock: function () {
            return scope.fmtClock.apply(null, arguments); }, loadPreregistered: function () {
            return scope.loadPreregistered.apply(null, arguments); },
        normalizeShareConsent: normalizeShareConsent,
        preregisteredRosterText: function () {
            return scope.preregisteredRosterText.apply(null, arguments); },
        shareScopeAllows: shareScopeAllows,
        topicCatalog: function () {
            return scope.topicCatalog.apply(null, arguments); }, topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); },
        uniq: uniq });
    var parseGuideSteps = _sentinelPromptTextApi.parseGuideSteps,
        namedTopicsInStep = _sentinelPromptTextApi.namedTopicsInStep,
        capturePromptContext = _sentinelPromptTextApi.capturePromptContext,
        promptContextFor = _sentinelPromptTextApi.promptContextFor,
        agendaStepsText = _sentinelPromptTextApi.agendaStepsText,
        voiceNamesText = _sentinelPromptTextApi.voiceNamesText,
        formInstructionText = _sentinelPromptTextApi.formInstructionText,
        oneFlushPipelineText = _sentinelPromptTextApi.oneFlushPipelineText,
        groupSharedRatingsPromptText = _sentinelPromptTextApi.groupSharedRatingsPromptText,
        shuffledExplorationText = _sentinelPromptTextApi.shuffledExplorationText,
        richPromptContextText = _sentinelPromptTextApi.richPromptContextText;
    /* Phase 3 UI render seams (2026-12-22): Tabletop,
       Breakout, Identity, Reason/sources, Consent and
       Follow-up/MCP panels live in 10h26-10h31, loaded
       before this module in the bundle and required
       directly under Node. Wired before Guide/Live panels,
       which receive several of these as deps. */
    var _sentinelTabletopRender = (typeof require === "function")
        ? require("./10h26-sentinel-tabletop-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_TABLETOP_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_TABLETOP_RENDER));
    var _sentinelTabletopRenderApi = _sentinelTabletopRender.create({ esc: esc });
    var tabletopHtml = _sentinelTabletopRenderApi.tabletopHtml;
    var _sentinelBreakoutRender = (typeof require === "function")
        ? require("./10h27-sentinel-breakout-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_BREAKOUT_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_BREAKOUT_RENDER));
    var _sentinelBreakoutRenderApi = _sentinelBreakoutRender.create({ esc: esc, splitSettings: function () {
            return scope.splitSettings.apply(null, arguments); }, ownBreakoutGroup: ownBreakoutGroup, breakoutActive: breakoutActive, memberLabel: function () {
            return scope.memberLabel.apply(null, arguments); }, isBreakoutFacilitator: isBreakoutFacilitator, normalizeShareConsent: normalizeShareConsent, roomShareCeiling: roomShareCeiling, canonicalFilterHtml: canonicalFilterHtml });
    var splitControlsHtml = _sentinelBreakoutRenderApi.splitControlsHtml,
        breakoutHtml = _sentinelBreakoutRenderApi.breakoutHtml;
    var _sentinelIdentityRender = (typeof require === "function")
        ? require("./10h28-sentinel-identity-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_IDENTITY_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_IDENTITY_RENDER));
    var _sentinelIdentityRenderApi = _sentinelIdentityRender.create({ esc: esc, canControlRoom: function () {
            return scope.canControlRoom.apply(null, arguments); }, joinProfileOptions: function () {
            return scope.joinProfileOptions.apply(null, arguments); }, isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); }, profileUuidFor: function () {
            return scope.profileUuidFor.apply(null, arguments); }, isCohost: function () {
            return scope.isCohost.apply(null, arguments); } });
    var ratingParticipationHtml = _sentinelIdentityRenderApi.ratingParticipationHtml,
        identityLineHtml = _sentinelIdentityRenderApi.identityLineHtml,
        identityDetailsHtml = _sentinelIdentityRenderApi.identityDetailsHtml;
    var _sentinelReasonRender = (typeof require === "function")
        ? require("./10h29-sentinel-reason-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_REASON_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_REASON_RENDER));
    var _sentinelReasonRenderApi = _sentinelReasonRender.create({ esc: esc, fillDiscussedSources: fillDiscussedSources, isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); }, undiscussedReasonPicks: undiscussedReasonPicks });
    var sourcesDisclosureHtml = _sentinelReasonRenderApi.sourcesDisclosureHtml,
        reasonPanelHtml = _sentinelReasonRenderApi.reasonPanelHtml;
    var _sentinelConsentRender = (typeof require === "function")
        ? require("./10h30-sentinel-consent-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_CONSENT_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_CONSENT_RENDER));
    var _sentinelConsentRenderApi = _sentinelConsentRender.create({ esc: esc });
    var consentCharterPopupHtml = _sentinelConsentRenderApi.consentCharterPopupHtml;
    var _sentinelFollowupMcpRender = (typeof require === "function")
        ? require("./10h31-sentinel-followup-mcp-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FOLLOWUP_MCP_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FOLLOWUP_MCP_RENDER));
    var _sentinelFollowupMcpRenderApi = _sentinelFollowupMcpRender.create({ esc: esc, followupApi: function () {
            return scope.followupApi.apply(null, arguments); }, loadFollowups: function () {
            return scope.loadFollowups.apply(null, arguments); }, ui: ui, mcpStatusText: function () {
            return scope.mcpStatusText.apply(null, arguments); }, mcpStatusTip: function () {
            return scope.mcpStatusTip.apply(null, arguments); } });
    var followupHtml = _sentinelFollowupMcpRenderApi.followupHtml,
        mcpPanelHtml = _sentinelFollowupMcpRenderApi.mcpPanelHtml;
    /* Phase 3 UI render seam (Guide panel, 2026-12-22):
       Guide play-by-play assembly + nudge tally live in
       10h16-sentinel-guide-render.js, loaded before this
       module in the bundle and required directly under Node. */
    var _sentinelGuideRender = (typeof require === "function")
        ? require("./10h16-sentinel-guide-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_GUIDE_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_GUIDE_RENDER));
    var _sentinelGuideRenderApi = _sentinelGuideRender.create({
        agendaPreviewHtml: agendaPreviewHtml,
        agendaPreviewOpts: agendaPreviewOpts,
        agendaClockResetHtml: agendaClockResetHtml,
        canControlRoom: function () {
            return scope.canControlRoom.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        nudgeTally: function () {
            return scope.nudgeTally.apply(null, arguments); }, esc: esc,
        topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); }, isCohost: function () {
            return scope.isCohost.apply(null, arguments); } });
    var nudgeTallyHtml = _sentinelGuideRenderApi.nudgeTallyHtml,
        guidePlayByPlayHtml = _sentinelGuideRenderApi.guidePlayByPlayHtml,
        guideAgendaWasOpen = _sentinelGuideRenderApi.guideAgendaWasOpen,
        writeGuideSlot = _sentinelGuideRenderApi.writeGuideSlot;
    /* Phase 3 UI render seams (2026-12-22): Voice, Members,
       Sharing/nudge and Floor panels live in 10h19-10h22,
       loaded before this module in the bundle and required
       directly under Node. Wired here, after Guide (Sharing
       needs nudgeTallyHtml) and before renderLive. */
    var _sentinelVoiceRender = (typeof require === "function")
        ? require("./10h19-sentinel-voice-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_VOICE_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_VOICE_RENDER));
    var _sentinelVoiceRenderApi = _sentinelVoiceRender.create({
        ui: ui, esc: esc, voiceScopeFor: function () {
            return scope.voiceScopeFor.apply(null, arguments); },
        voiceConsentVanillaOk: voiceConsentVanillaOk,
        voiceButtonErrorHtml: voiceButtonErrorHtml,
        rememberedVoiceHostKey: rememberedVoiceHostKey,
        voiceRememberEnabled: voiceRememberEnabled,
        sxLocalStore: sxLocalStore,
        stewardModelChoice: stewardModelChoice,
        parseStewardByok: parseStewardByok,
        rememberedStewardByok: rememberedStewardByok,
        STEWARD_MODELS: STEWARD_MODELS,
        normalizeVoiceDescriptor: function () {
            return scope.normalizeVoiceDescriptor.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator,
        facilitatorBridgeHtml: function () {
            return scope.facilitatorBridgeHtml.apply(null, arguments); },
        voiceConsentSeatVeiled: voiceConsentSeatVeiled,
        PRIVATE_MIX_MODES: PRIVATE_MIX_MODES });
    var stewardWorkerPresent = _sentinelVoiceRenderApi.stewardWorkerPresent,
        voiceConsentHostHtml = _sentinelVoiceRenderApi.voiceConsentHostHtml,
        voiceEnableButtonHtml = _sentinelVoiceRenderApi.voiceEnableButtonHtml,
        voiceSetupHtml = _sentinelVoiceRenderApi.voiceSetupHtml,
        voiceHostSessionLost = _sentinelVoiceRenderApi.voiceHostSessionLost,
        stewardByokStatusText = _sentinelVoiceRenderApi.stewardByokStatusText,
        stewardByokProbe = _sentinelVoiceRenderApi.stewardByokProbe,
        stewardModelHtml = _sentinelVoiceRenderApi.stewardModelHtml,
        voiceHtml = _sentinelVoiceRenderApi.voiceHtml;
    var _sentinelMembersRender = (typeof require === "function")
        ? require("./10h20-sentinel-members-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_MEMBERS_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_MEMBERS_RENDER));
    var _sentinelMembersRenderApi = _sentinelMembersRender.create({
        esc: esc, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        orderedMemberIds: function () {
            return scope.orderedMemberIds.apply(null, arguments); },
        memberLabel: function () {
            return scope.memberLabel.apply(null, arguments); },
        memberConsoleOnly: function () {
            return scope.memberConsoleOnly.apply(null, arguments); },
        admissionGate: admissionGate, packMember: function () {
            return scope.packMember.apply(null, arguments); },
        ratingSurface: function () {
            return scope.ratingSurface.apply(null, arguments); },
        ratingSummary: ratingSummary,
        normalizeShareConsent: normalizeShareConsent,
        shareConsentLabel: shareConsentLabel,
        shareAllowsTopic: shareAllowsTopic });
    var rosterInviteButton = _sentinelMembersRenderApi.rosterInviteButton,
        membersHtml = _sentinelMembersRenderApi.membersHtml,
        whisperTargets = _sentinelMembersRenderApi.whisperTargets,
        whisperListHtml = _sentinelMembersRenderApi.whisperListHtml;
    var _sentinelSharingRender = (typeof require === "function")
        ? require("./10h21-sentinel-sharing-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_SHARING_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_SHARING_RENDER));
    var _sentinelSharingRenderApi = _sentinelSharingRender.create({
        ui: ui, esc: esc, displayedTopicId: displayedTopicId,
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); }, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        nudgeTallyHtml: nudgeTallyHtml,
        normalizeShareConsent: normalizeShareConsent,
        roomShareCeiling: roomShareCeiling,
        shareConsentLabel: shareConsentLabel,
        PROFILE_DETAIL_FIELDS: PROFILE_DETAIL_FIELDS,
        validateVisual: function () {
            return scope.validateVisual.apply(null, arguments); } });
    var topicFinderHtml = _sentinelSharingRenderApi.topicFinderHtml,
        nudgeHtml = _sentinelSharingRenderApi.nudgeHtml,
        updateNudgePanel = _sentinelSharingRenderApi.updateNudgePanel,
        sharingHtml = _sentinelSharingRenderApi.sharingHtml,
        sharingScopeHtml = _sentinelSharingRenderApi.sharingScopeHtml,
        visualPanelHtml = _sentinelSharingRenderApi.visualPanelHtml,
        speakerBarHtml = _sentinelSharingRenderApi.speakerBarHtml;
    var _sentinelFloorRender = (typeof require === "function")
        ? require("./10h22-sentinel-floor-render.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_FLOOR_RENDER) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_FLOOR_RENDER));
    var _sentinelFloorRenderApi = _sentinelFloorRender.create({
        ui: ui, esc: esc, voiceChannelScope: voiceChannelScope,
        captionsOn: function () {
            return scope.captionsOn.apply(null, arguments); }, voiceHtml: voiceHtml });
    var floorHtml = _sentinelFloorRenderApi.floorHtml;
    /* Live panels (10h23): header/identity/door/topic/
       assembly panels extracted from renderLive
       (2026-12-22); wired after the Floor panel and
       before renderLive. */
    var _sentinelLivePanels = (typeof require === "function")
        ? require("./10h23-sentinel-live-panels.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_LIVE_PANELS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_LIVE_PANELS));
    var _sentinelLivePanelsApi = _sentinelLivePanels.create({
        esc: esc, canControlRoom: function () {
            return scope.canControlRoom.apply(null, arguments); },
        roomShareCeiling: roomShareCeiling,
        identityLineHtml: identityLineHtml, surfaceNotice: function () {
            return scope.surfaceNotice.apply(null, arguments); },
        matchPreregistration: function () {
            return scope.matchPreregistration.apply(null, arguments); },
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); },
        publicExpectedGroup: function () {
            return scope.publicExpectedGroup.apply(null, arguments); },
        loadPreregistered: function () {
            return scope.loadPreregistered.apply(null, arguments); },
        duplicateProfileSeats: function () {
            return scope.duplicateProfileSeats.apply(null, arguments); },
        membersHtml: membersHtml, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        roomCapState: roomCapState, roomCapSummaryText: roomCapSummaryText,
        admissionGate: admissionGate,
        rosterInviteButton: rosterInviteButton,
        loadPreregisteredForRoom: function () {
            return scope.loadPreregisteredForRoom.apply(null, arguments); },
        stagedEntryCountsAsIndividual: stagedEntryCountsAsIndividual,
        syncConflictsHtml: function () {
            return scope.syncConflictsHtml.apply(null, arguments); },
        configSummaryText: function () {
            return scope.configSummaryText.apply(null, arguments); },
        displayedTopicId: displayedTopicId, roomSkin: function () {
            return scope.roomSkin.apply(null, arguments); },
        topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); }, foreignTopicRecord: function () {
            return scope.foreignTopicRecord.apply(null, arguments); },
        ensureForeignTopic: function () {
            return scope.ensureForeignTopic.apply(null, arguments); },
        groupOverlayHtml: groupOverlayHtml,
        visualPanelHtml: visualPanelHtml, reviewNavHtml: reviewNavHtml,
        isMapTopic: function () {
            return scope.isMapTopic.apply(null, arguments); }, homeMapAddress: function () {
            return scope.homeMapAddress.apply(null, arguments); },
        sourcesDisclosureHtml: sourcesDisclosureHtml,
        speakerBarHtml: speakerBarHtml,
        proposedTopicPanelHtml: proposedTopicPanelHtml,
        ghostPanelHtml: ghostPanelHtml, reasonPanelHtml: reasonPanelHtml,
        mcpPanelHtml: mcpPanelHtml,
        isBreakoutFacilitator: isBreakoutFacilitator,
        breakoutHtml: breakoutHtml,
        identityDetailsHtml: identityDetailsHtml,
        sharingScopeHtml: sharingScopeHtml, bringAgentHtml: bringAgentHtml,
        voiceHtml: voiceHtml, floorHtml: floorHtml,
        pulsePairHtml: pulsePairHtml, topicFinderHtml: topicFinderHtml,
        tabletopHtml: tabletopHtml });
    var headerPanel = _sentinelLivePanelsApi.headerPanel,
        identityPanel = _sentinelLivePanelsApi.identityPanel,
        doorPanel = _sentinelLivePanelsApi.doorPanel,
        topicPanel = _sentinelLivePanelsApi.topicPanel,
        assemblePanel = _sentinelLivePanelsApi.assemblePanel;

        /* Publish this stage's names into the shared scope. */
        scope.profileHeatHtml = profileHeatHtml; scope.pulseEnduranceNoun = pulseEnduranceNoun;
        scope.pulseThumbColor = pulseThumbColor; scope.pulseSliderHtml = pulseSliderHtml;
        scope.depthControlHtml = depthControlHtml; scope.flattenRatingLeaves = flattenRatingLeaves;
        scope.buildGroupOverlay = buildGroupOverlay;
        scope.groupOverlayTopicHtml = groupOverlayTopicHtml;
        scope.groupPositionsSummaryTip = groupPositionsSummaryTip;
        scope.groupOverlayHtml = groupOverlayHtml;
        scope.updateGroupOverlayPanel = updateGroupOverlayPanel;
        scope.PRIVATE_MIX_MODES = PRIVATE_MIX_MODES; scope.cueRoomStart = cueRoomStart;
        scope.disableVoice = disableVoice;
        scope.distributeVoiceCapabilities = distributeVoiceCapabilities;
        scope.echoWorkerFacilitatorLines = echoWorkerFacilitatorLines;
        scope.enableVoice = enableVoice; scope.endPairVoice = endPairVoice;
        scope.endPrivateHelp = endPrivateHelp;
        scope.facilitatorBridgeState = facilitatorBridgeState; scope.holdTalkVoice = holdTalkVoice;
        scope.leaveVoiceRoom = leaveVoiceRoom; scope.maybeAutoVoice = maybeAutoVoice;
        scope.privateMixDispatch = privateMixDispatch;
        scope.privateMixPriority = privateMixPriority;
        scope.processTypedAnswers = processTypedAnswers;
        scope.pumpFacilitatorSpeech = pumpFacilitatorSpeech;
        scope.queueFacilitatorSpeech = queueFacilitatorSpeech; scope.queueTypedAsk = queueTypedAsk;
        scope.recordVoiceConsent = recordVoiceConsent; scope.relayVoiceConsent = relayVoiceConsent;
        scope.releaseTalkVoice = releaseTalkVoice; scope.setPrivateMixMode = setPrivateMixMode;
        scope.setVoiceMic = setVoiceMic; scope.speechChunks = speechChunks;
        scope.STEWARD_MODELS = STEWARD_MODELS; scope.stewardModelChoice = stewardModelChoice;
        scope.setStewardModelChoice = setStewardModelChoice;
        scope.parseStewardByok = parseStewardByok; scope.stewardByokChoice = stewardByokChoice;
        scope.rememberedStewardByok = rememberedStewardByok; scope.startPairVoice = startPairVoice;
        scope.toggleFacilitatorBridge = toggleFacilitatorBridge;
        scope.togglePrivateHelp = togglePrivateHelp; scope.toggleVoice = toggleVoice;
        scope.toggleVoiceMute = toggleVoiceMute; scope.typedAsksForScope = typedAsksForScope;
        scope.validVoicePass = validVoicePass; scope.voiceAfterAdmission = voiceAfterAdmission;
        scope.voiceChannelScope = voiceChannelScope;
        scope.voiceConsentOwnVeilRevoke = voiceConsentOwnVeilRevoke;
        scope.voiceConsentSeatVeiled = voiceConsentSeatVeiled;
        scope.voiceConsentVanillaOk = voiceConsentVanillaOk;
        scope.voiceConsentVeilRevoke = voiceConsentVeilRevoke; scope.voiceEligible = voiceEligible;
        scope.transcriptFeedEntries = transcriptFeedEntries;
        scope.transcriptFeedHtml = transcriptFeedHtml; scope.flowLedgerHtml = flowLedgerHtml;
        scope.wrapUpHtml = wrapUpHtml; scope.privateAskHtml = privateAskHtml;
        scope.pulseHtml = pulseHtml; scope.pulsePairHtml = pulsePairHtml;
        scope.transcriptHtml = transcriptHtml; scope.RESPOND_TABS = RESPOND_TABS;
        scope.respondTab = respondTab; scope.respondHtml = respondHtml;
        scope.bringAgentHtml = bringAgentHtml; scope.isPersonRecipient = isPersonRecipient;
        scope.respondPrivacyText = respondPrivacyText; scope.messageHtml = messageHtml;
        scope.canonicalCandidateKey = canonicalCandidateKey;
        scope.normalizeCanonicalCandidate = normalizeCanonicalCandidate;
        scope.ownCanonicalCandidates = ownCanonicalCandidates;
        scope.canonicalCandidatePacketText = canonicalCandidatePacketText;
        scope.canonicalCandidateLabel = canonicalCandidateLabel;
        scope.canonicalFilterHtml = canonicalFilterHtml;
        scope.offerCanonicalCandidates = offerCanonicalCandidates;
        scope.copyCanonicalPacket = copyCanonicalPacket; scope.sendWhisper = sendWhisper;
        scope.normalizeTabletop = normalizeTabletop; scope.acceptTabletop = acceptTabletop;
        scope.dispatchTabletopAsHost = dispatchTabletopAsHost;
        scope.forwardTabletopResponse = forwardTabletopResponse;
        scope.sendTabletopResponse = sendTabletopResponse; scope.rollDigital = rollDigital;
        scope.parseGuideSteps = parseGuideSteps; scope.namedTopicsInStep = namedTopicsInStep;
        scope.capturePromptContext = capturePromptContext;
        scope.promptContextFor = promptContextFor; scope.agendaStepsText = agendaStepsText;
        scope.voiceNamesText = voiceNamesText; scope.formInstructionText = formInstructionText;
        scope.oneFlushPipelineText = oneFlushPipelineText;
        scope.groupSharedRatingsPromptText = groupSharedRatingsPromptText;
        scope.shuffledExplorationText = shuffledExplorationText;
        scope.richPromptContextText = richPromptContextText; scope.tabletopHtml = tabletopHtml;
        scope.splitControlsHtml = splitControlsHtml; scope.breakoutHtml = breakoutHtml;
        scope.ratingParticipationHtml = ratingParticipationHtml;
        scope.identityLineHtml = identityLineHtml; scope.identityDetailsHtml = identityDetailsHtml;
        scope.sourcesDisclosureHtml = sourcesDisclosureHtml;
        scope.reasonPanelHtml = reasonPanelHtml;
        scope.consentCharterPopupHtml = consentCharterPopupHtml; scope.followupHtml = followupHtml;
        scope.mcpPanelHtml = mcpPanelHtml; scope.nudgeTallyHtml = nudgeTallyHtml;
        scope.guidePlayByPlayHtml = guidePlayByPlayHtml;
        scope.guideAgendaWasOpen = guideAgendaWasOpen; scope.writeGuideSlot = writeGuideSlot;
        scope.stewardWorkerPresent = stewardWorkerPresent;
        scope.voiceConsentHostHtml = voiceConsentHostHtml;
        scope.voiceEnableButtonHtml = voiceEnableButtonHtml; scope.voiceSetupHtml = voiceSetupHtml;
        scope.voiceHostSessionLost = voiceHostSessionLost;
        scope.stewardByokStatusText = stewardByokStatusText;
        scope.stewardByokProbe = stewardByokProbe; scope.stewardModelHtml = stewardModelHtml;
        scope.voiceHtml = voiceHtml; scope.rosterInviteButton = rosterInviteButton;
        scope.membersHtml = membersHtml; scope.whisperTargets = whisperTargets;
        scope.whisperListHtml = whisperListHtml; scope.topicFinderHtml = topicFinderHtml;
        scope.nudgeHtml = nudgeHtml; scope.updateNudgePanel = updateNudgePanel;
        scope.sharingHtml = sharingHtml; scope.sharingScopeHtml = sharingScopeHtml;
        scope.visualPanelHtml = visualPanelHtml; scope.speakerBarHtml = speakerBarHtml;
        scope.floorHtml = floorHtml; scope.headerPanel = headerPanel;
        scope.identityPanel = identityPanel; scope.doorPanel = doorPanel;
        scope.topicPanel = topicPanel; scope.assemblePanel = assemblePanel;
        scope._sentinelPulseRender = _sentinelPulseRender;
        scope._sentinelPulseRenderApi = _sentinelPulseRenderApi;
        scope._sentinelGroupOverlayRender = _sentinelGroupOverlayRender;
        scope._sentinelGroupOverlayRenderApi = _sentinelGroupOverlayRenderApi;
        scope._sentinelLivekit = _sentinelLivekit; scope._sentinelLivekitApi = _sentinelLivekitApi;
        scope._sentinelTranscriptRender = _sentinelTranscriptRender;
        scope._sentinelTranscriptRenderApi = _sentinelTranscriptRenderApi;
        scope._sentinelRespondRender = _sentinelRespondRender;
        scope._sentinelRespondRenderApi = _sentinelRespondRenderApi;
        scope._sentinelCanonical = _sentinelCanonical;
        scope._sentinelCanonicalApi = _sentinelCanonicalApi;
        scope._sentinelWhisperTabletop = _sentinelWhisperTabletop;
        scope._sentinelWhisperTabletopApi = _sentinelWhisperTabletopApi;
        scope._sentinelPromptText = _sentinelPromptText;
        scope._sentinelPromptTextApi = _sentinelPromptTextApi;
        scope._sentinelTabletopRender = _sentinelTabletopRender;
        scope._sentinelTabletopRenderApi = _sentinelTabletopRenderApi;
        scope._sentinelBreakoutRender = _sentinelBreakoutRender;
        scope._sentinelBreakoutRenderApi = _sentinelBreakoutRenderApi;
        scope._sentinelIdentityRender = _sentinelIdentityRender;
        scope._sentinelIdentityRenderApi = _sentinelIdentityRenderApi;
        scope._sentinelReasonRender = _sentinelReasonRender;
        scope._sentinelReasonRenderApi = _sentinelReasonRenderApi;
        scope._sentinelConsentRender = _sentinelConsentRender;
        scope._sentinelConsentRenderApi = _sentinelConsentRenderApi;
        scope._sentinelFollowupMcpRender = _sentinelFollowupMcpRender;
        scope._sentinelFollowupMcpRenderApi = _sentinelFollowupMcpRenderApi;
        scope._sentinelGuideRender = _sentinelGuideRender;
        scope._sentinelGuideRenderApi = _sentinelGuideRenderApi;
        scope._sentinelVoiceRender = _sentinelVoiceRender;
        scope._sentinelVoiceRenderApi = _sentinelVoiceRenderApi;
        scope._sentinelMembersRender = _sentinelMembersRender;
        scope._sentinelMembersRenderApi = _sentinelMembersRenderApi;
        scope._sentinelSharingRender = _sentinelSharingRender;
        scope._sentinelSharingRenderApi = _sentinelSharingRenderApi;
        scope._sentinelFloorRender = _sentinelFloorRender;
        scope._sentinelFloorRenderApi = _sentinelFloorRenderApi;
        scope._sentinelLivePanels = _sentinelLivePanels;
        scope._sentinelLivePanelsApi = _sentinelLivePanelsApi;
        return scope;
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WIRING_B = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WIRING_B = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
