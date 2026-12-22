/* ================================================================
   10h56-sentinel-wiring-a.js — Session room, Phase 3 seam
   (wiring stage A: constants, ui state, sxTimers, helpers/crypto/door/share/
   breakout/agenda/receipt/synthesis/voice-runtime/agenda-play wiring, 2026-12-22)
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
    var RELAY_PATH = "api/relay.php";
    var MCP_ROOM_URL = "https://capades.io/mcp/room.php";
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
       timers stay raw at
       their sites (pagehide clearing would kill them across a
       bfcache restore with no pageshow re-arm). */
    function sxTimers() {
        var rt = (typeof window !== "undefined" && window.SexcapadesRuntime) ||
            (typeof SexcapadesRuntime !== "undefined" ? SexcapadesRuntime : null);
        if (rt && rt.TimerManager) return rt.TimerManager;
        return { setTimeout: setTimeout, setInterval: setInterval };
    }

    /* Seam 1 (2026-12-19): pure helpers + speech-safe text live in
       10h0-sentinel-helpers.js, loaded before this module in the
       bundle and required directly under Node. */
    var _sentinelHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var b64u = _sentinelHelpers.b64u, unb64u = _sentinelHelpers.unb64u,
        randId = _sentinelHelpers.randId, roomCode = _sentinelHelpers.roomCode,
        keyPhrase = _sentinelHelpers.keyPhrase, esc = _sentinelHelpers.esc,
        uniq = _sentinelHelpers.uniq, cloneJson = _sentinelHelpers.cloneJson,
        sxLocalStore = _sentinelHelpers.sxLocalStore,
        stripForSpeech = _sentinelHelpers.stripForSpeech,
        speakText = _sentinelHelpers.speakText;

    /* Phase 3 seam 1 (2026-12-21): crypto + relay transport live
       in 10h8-sentinel-crypto.js, loaded before this module in
       the bundle and required directly under Node. Bodies moved
       verbatim; deps passed in, api destructured back under the
       same names. */
    var _sentinelCrypto = (typeof require === "function")
        ? require("./10h8-sentinel-crypto.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_CRYPTO) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_CRYPTO));
    var _crypto = _sentinelCrypto.create({
        b64u: b64u, unb64u: unb64u,
        RELAY_PATH: RELAY_PATH, sxLocalStore: sxLocalStore
    });
    var keyFromPhrase = _crypto.keyFromPhrase,
        importRoomKey = _crypto.importRoomKey,
        exportRoomKey = _crypto.exportRoomKey,
        seal = _crypto.seal, open = _crypto.open,
        makeKeyPair = _crypto.makeKeyPair,
        exportPub = _crypto.exportPub,
        pairwiseKey = _crypto.pairwiseKey,
        publicId = _crypto.publicId,
        publicPoint = _crypto.publicPoint,
        deviceAddress = _crypto.deviceAddress,
        deviceEndpoint = _crypto.deviceEndpoint,
        devicePack = _crypto.devicePack,
        deviceUnpack = _crypto.deviceUnpack,
        verificationCode = _crypto.verificationCode,
        openPrivateCards = _crypto.openPrivateCards,
        relayUrl = _crypto.relayUrl, relay = _crypto.relay;

    /* Seam 2 (2026-12-20): room cap / held at the door lives in
       10h1-sentinel-door.js, loaded before this module in the
       bundle and required directly under Node. The bodies moved
       verbatim; the room-internal names they use are passed in as
       deps (function declarations below hoist, so later-defined
       helpers are already bound here) and the returned api is
       destructured back into this scope under the same names. */
    var _sentinelDoor = (typeof require === "function")
        ? require("./10h1-sentinel-door.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_DOOR) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_DOOR));
    var _door = _sentinelDoor.create({
        FREE_JOINERS: FREE_JOINERS, WINDOW_JOINERS: WINDOW_JOINERS,
        DOOR_HEARTBEAT_MS: DOOR_HEARTBEAT_MS, UUID_RE: UUID_RE,
        cloneJson: cloneJson, isGenericRoomName: function () {
            return scope.isGenericRoomName.apply(null, arguments); },
        loadPreregistered: function () {
            return scope.loadPreregistered.apply(null, arguments); },
        loadPreregisteredForRoom: function () {
            return scope.loadPreregisteredForRoom.apply(null, arguments); },
        loadProfileDevices: function () {
            return scope.loadProfileDevices.apply(null, arguments); },
        publicExpectedGroup: function () {
            return scope.publicExpectedGroup.apply(null, arguments); },
        savePreregistered: function () {
            return scope.savePreregistered.apply(null, arguments); }, sha256Hex: function () {
            return scope.sha256Hex.apply(null, arguments); }
    });
    var ROOM_CAP_BUY_URL = _door.ROOM_CAP_BUY_URL,
        ROOM_CAP_LARGE_URL = _door.ROOM_CAP_LARGE_URL,
        roomCapFreemium = _door.roomCapFreemium,
        normalizeRoomCapEntitlement = _door.normalizeRoomCapEntitlement,
        storedLargeGroupEntitlement = _door.storedLargeGroupEntitlement,
        roomCapEntitlement = _door.roomCapEntitlement,
        stagedEntryCountsAsIndividual = _door.stagedEntryCountsAsIndividual,
        stagedEntryCapKey = _door.stagedEntryCapKey,
        memberCapKey = _door.memberCapKey,
        guestLimit = _door.guestLimit,
        roomCapState = _door.roomCapState,
        roomCapGate = _door.roomCapGate,
        admissionGate = _door.admissionGate,
        inviteRosterMember = _door.inviteRosterMember,
        roomCapSummaryText = _door.roomCapSummaryText,
        syncRoomCapInfo = _door.syncRoomCapInfo,
        doorPayload = _door.doorPayload,
        postDoorState = _door.postDoorState,
        maybePostDoorHeartbeat = _door.maybePostDoorHeartbeat,
        postAdmittedRoomState = _door.postAdmittedRoomState,
        refreshRoomCap = _door.refreshRoomCap,
        syncRoomCapTokens = _door.syncRoomCapTokens,
        capTokenForKey = _door.capTokenForKey;

    /* Phase 3 seam 2 (2026-12-21): share consent / privacy
       ceilings live in 10h9-sentinel-share-consent.js, loaded
       before this module in the bundle and required directly
       under Node. Bodies moved verbatim; deps passed in (later
       function declarations hoist), api destructured back under
       the same names. */
    var _sentinelShare = (typeof require === "function")
        ? require("./10h9-sentinel-share-consent.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_SHARE_CONSENT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_SHARE_CONSENT));
    var _share = _sentinelShare.create({
        ownProfileId: function () {
            return scope.ownProfileId.apply(null, arguments); }, cloneJson: cloneJson,
        uniq: uniq, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        admissionGate: admissionGate
    });
    var PROFILE_DETAIL_FIELDS = _share.PROFILE_DETAIL_FIELDS,
        sanitizeProfileDetails = _share.sanitizeProfileDetails,
        ownProfileDetails = _share.ownProfileDetails,
        ownJoinAvatar = _share.ownJoinAvatar,
        defaultShareConsent = _share.defaultShareConsent,
        defaultJoinShareConsent = _share.defaultJoinShareConsent,
        roomShareCeiling = _share.roomShareCeiling,
        normalizeShareConsent = _share.normalizeShareConsent,
        agendaTopicIds = _share.agendaTopicIds,
        shareScopeAllows = _share.shareScopeAllows,
        shareRecipientAllows = _share.shareRecipientAllows,
        shareAllowsTopic = _share.shareAllowsTopic,
        clearSharedMember = _share.clearSharedMember,
        hostLoadClientProfile = _share.hostLoadClientProfile,
        hostClearLoadedClientProfile = _share.hostClearLoadedClientProfile,
        shareConsentLabel = _share.shareConsentLabel;

    /* Phase 3 seam 3 (2026-12-21): breakout planning live in
       10h10-sentinel-breakout.js, loaded before this module in the bundle and
       required directly under Node. Bodies moved verbatim; deps
       passed in, api destructured back under the same names. */
    var _sentinelBreakout = (typeof require === "function")
        ? require("./10h10-sentinel-breakout.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_BREAKOUT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_BREAKOUT));
    var _sentinelBreakoutApi = _sentinelBreakout.create({
        cloneJson: cloneJson, uniq: uniq,
        sxLocalStore: sxLocalStore,
        normalizeShareConsent: normalizeShareConsent,
        shareScopeAllows: shareScopeAllows,
        /* Lazy: group overlay render seam (10h24) wires
           below; wrappers resolve at call time. */
        buildGroupOverlay: function (s) {
            return scope.buildGroupOverlay(s); },
        flankLabels: function () {
            return scope.flankLabels.apply(null, arguments); },
        flattenRatingLeaves: function (rating, labels) {
            return scope.flattenRatingLeaves(rating, labels); }, ratingSurface: function () {
            return scope.ratingSurface.apply(null, arguments); } });
    var         BREAKOUT_DEFAULT_SIZE = _sentinelBreakoutApi.BREAKOUT_DEFAULT_SIZE,
        STAGED_GROUP_KEY = _sentinelBreakoutApi.STAGED_GROUP_KEY,
        GROUP_STRATEGIES = _sentinelBreakoutApi.GROUP_STRATEGIES,
        normalizeBreakout = _sentinelBreakoutApi.normalizeBreakout,
        breakoutActive = _sentinelBreakoutApi.breakoutActive,
        breakoutGroupFor = _sentinelBreakoutApi.breakoutGroupFor,
        ownBreakoutGroup = _sentinelBreakoutApi.ownBreakoutGroup,
        isBreakoutFacilitator = _sentinelBreakoutApi.isBreakoutFacilitator,
        breakoutAgeBand = _sentinelBreakoutApi.breakoutAgeBand,
        breakoutViewScore = _sentinelBreakoutApi.breakoutViewScore,
        normalizeStagedGroupPlan = _sentinelBreakoutApi.normalizeStagedGroupPlan,
        loadStagedGroupPlan = _sentinelBreakoutApi.loadStagedGroupPlan,
        saveStagedGroupPlan = _sentinelBreakoutApi.saveStagedGroupPlan,
        balancedSplitKeys = _sentinelBreakoutApi.balancedSplitKeys,
        selfProvidedLevel = _sentinelBreakoutApi.selfProvidedLevel,
        strategySplitEntries = _sentinelBreakoutApi.strategySplitEntries,
        assignStagedGroup = _sentinelBreakoutApi.assignStagedGroup,
        planBreakoutGroups = _sentinelBreakoutApi.planBreakoutGroups,
        breakoutWithMember = _sentinelBreakoutApi.breakoutWithMember,
        breakoutWithoutMember = _sentinelBreakoutApi.breakoutWithoutMember,
        breakoutAggregateText = _sentinelBreakoutApi.breakoutAggregateText;

    /* Seam 3 (2026-12-20): agenda + LLM focus contract lives in
       10h2-sentinel-agenda.js, loaded before this module in the
       bundle and required directly under Node. The bodies moved
       verbatim; the room-internal names they use are passed in as
       deps (function declarations below hoist, so later-defined
       helpers are already bound here; esc/uniq are assigned above)
       and the returned api is destructured back into this scope
       under the same names. ui is the one mutable var dep: its
       plain object literal moved up here (it was defined at the
       UI section below) so create() receives the live object —
       it is never reassigned, only mutated, so both modules share
       one binding. */
    var ui = { session: null, root: null, pendingJoin: null, pendingAgenda: null, promptContext: null, facilitatorMode: null, renderSig: "", clockTimer: null, sendTimer: null, autoJoinCode: null, mcp: null, mcpTransport: null, topicCatalogOverride: null, pendingReasonHighlights: [], qrScan: null };
    /* Phase 3 seam (Reason actions, 2026-12-22): reason
       weights/sources/panel/signal/tag actions live in
       10h34-sentinel-reason-actions.js, loaded before this
       module in the bundle and required directly under Node.
       Wired here, before the agenda seam create() below
       captures refreshPoleTipReasons/updateReasonPanel;
       deps assigned later in this module ride lazy wrappers
       that resolve at call time. */
    var _sentinelReasonActions = (typeof require === "function")
        ? require("./10h34-sentinel-reason-actions.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_REASON_ACTIONS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_REASON_ACTIONS));
    var _sentinelReasonActionsApi = _sentinelReasonActions.create({
        ui: ui, esc: esc, status: function () {
            return scope.status.apply(null, arguments); },
        ownProfileId: function () {
            return scope.ownProfileId.apply(null, arguments); }, topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); },
        ensureOwnRecordingProfile: function () {
            return scope.ensureOwnRecordingProfile.apply(null, arguments); },
        sendRoomComment: function () {
            return scope.sendRoomComment.apply(null, arguments); },
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); },
        displayedTopicId: function (s) {
            return displayedTopicId(s); },
        isPersonRecipient: function (v) {
            return scope.isPersonRecipient(v); },
        reasonPanelHtml: function (s, topicId) {
            return scope.reasonPanelHtml(s, topicId); },
        normalizeReasonRef: function (r) {
            return normalizeReasonRef(r); },
        toggleGhostReason: function (r) {
            return toggleGhostReason(r); },
        topicReasonGroups: function (topicId) {
            return topicReasonGroups(topicId); },
        validateReasonHighlights: function (raw) {
            return validateReasonHighlights(raw); },
        reasonHighlightKey: function (r) {
            return reasonHighlightKey(r); } });
    var ownReasonWeights = _sentinelReasonActionsApi.ownReasonWeights,
        fillDiscussedSources = _sentinelReasonActionsApi.fillDiscussedSources,
        openMessageTo = _sentinelReasonActionsApi.openMessageTo,
        refreshPoleTipReasons = _sentinelReasonActionsApi.refreshPoleTipReasons,
        updateReasonPanel = _sentinelReasonActionsApi.updateReasonPanel,
        undiscussedReasonPicks = _sentinelReasonActionsApi.undiscussedReasonPicks,
        signalUndiscussedReasons = _sentinelReasonActionsApi.signalUndiscussedReasons,
        toggleInfluentialReason = _sentinelReasonActionsApi.toggleInfluentialReason;
    var _sentinelAgenda = (typeof require === "function")
        ? require("./10h2-sentinel-agenda.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA));
    var _agenda = _sentinelAgenda.create({
        ackMcpEvent: function () {
            return scope.ackMcpEvent.apply(null, arguments); }, breakoutActive: breakoutActive,
        broadcastFocus: function () {
            return scope.broadcastFocus.apply(null, arguments); }, collectAgenda: function () {
            return scope.collectAgenda.apply(null, arguments); },
        ensureOwnRecordingProfile: function () {
            return scope.ensureOwnRecordingProfile.apply(null, arguments); }, esc: esc,
        flankLabels: function () {
            return scope.flankLabels.apply(null, arguments); }, fmtClock: function () {
            return scope.fmtClock.apply(null, arguments); },
        focusTopic: function () {
            return scope.focusTopic.apply(null, arguments); }, foreignTopicRecord: function () {
            return scope.foreignTopicRecord.apply(null, arguments); },
        forwardConfigToMcp: function () {
            return scope.forwardConfigToMcp.apply(null, arguments); },
        homeProfilePid: function () {
            return scope.homeProfilePid.apply(null, arguments); },
        isBreakoutFacilitator: isBreakoutFacilitator, isCohost: function () {
            return scope.isCohost.apply(null, arguments); },
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); }, isMapTopic: function () {
            return scope.isMapTopic.apply(null, arguments); },
        mcpPost: function () {
            return scope.mcpPost.apply(null, arguments); }, memberLabel: function () {
            return scope.memberLabel.apply(null, arguments); },
        ownBreakoutGroup: ownBreakoutGroup, pairwiseKey: pairwiseKey,
        queueCanonicalSend: function () {
            return scope.queueCanonicalSend.apply(null, arguments); },
        refreshPoleTipReasons: refreshPoleTipReasons,
        renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, roomSkin: function () {
            return scope.roomSkin.apply(null, arguments); }, status: function () {
            return scope.status.apply(null, arguments); },
        topicCatalog: function () {
            return scope.topicCatalog.apply(null, arguments); }, topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); }, ui: ui,
        uniq: uniq, updateReasonPanel: updateReasonPanel
    });
    var normalizeAgenda = _agenda.normalizeAgenda,
        agendaQuestions = _agenda.agendaQuestions,
        agendaStepForTopic = _agenda.agendaStepForTopic,
        formatEstimate = _agenda.formatEstimate,
        agendaOrderedTopicIds = _agenda.agendaOrderedTopicIds,
        agendaTimingPlan = _agenda.agendaTimingPlan,
        reallocateAgendaTimings = _agenda.reallocateAgendaTimings,
        agendaSessionElapsedSec = _agenda.agendaSessionElapsedSec,
        createAgendaClockState = _agenda.createAgendaClockState,
        agendaClockElapsed = _agenda.agendaClockElapsed,
        agendaActorKind = _agenda.agendaActorKind,
        agendaClockTransition = _agenda.agendaClockTransition,
        agendaClockVoiceAction = _agenda.agendaClockVoiceAction,
        agendaClockStateForSession = _agenda.agendaClockStateForSession,
        applyAgendaClockToSession = _agenda.applyAgendaClockToSession,
        agendaClockVoice = _agenda.agendaClockVoice,
        agendaClockControl = _agenda.agendaClockControl,
        agendaAdvanceDecision = _agenda.agendaAdvanceDecision,
        REVIEW_LONG_PRESS_MS = _agenda.REVIEW_LONG_PRESS_MS,
        classifyPress = _agenda.classifyPress,
        reviewNavGesture = _agenda.reviewNavGesture,
        reviewNavGestureHints = _agenda.reviewNavGestureHints,
        tallyAgendaSignals = _agenda.tallyAgendaSignals,
        agendaActorForSession = _agenda.agendaActorForSession,
        agendaPreviewState = _agenda.agendaPreviewState,
        previewAgendaTopic = _agenda.previewAgendaTopic,
        clearAgendaPreview = _agenda.clearAgendaPreview,
        refreshAgendaTimingPlan = _agenda.refreshAgendaTimingPlan,
        focusPreviewedTopic = _agenda.focusPreviewedTopic,
        proposeAgendaAdvance = _agenda.proposeAgendaAdvance,
        authorizeAgendaAdvance = _agenda.authorizeAgendaAdvance,
        dismissAgendaAdvance = _agenda.dismissAgendaAdvance,
        recordAgendaSignal = _agenda.recordAgendaSignal,
        FOCUS_OPEN = _agenda.FOCUS_OPEN, FOCUS_CLOSE = _agenda.FOCUS_CLOSE,
        REASONS_OPEN = _agenda.REASONS_OPEN,
        REASONS_CLOSE = _agenda.REASONS_CLOSE,
        BREADCRUMB_OPEN = _agenda.BREADCRUMB_OPEN,
        BREADCRUMB_CLOSE = _agenda.BREADCRUMB_CLOSE,
        BREADCRUMB_CLASSES = _agenda.BREADCRUMB_CLASSES,
        extractRoomFocus = _agenda.extractRoomFocus,
        REASON_FLANKS = _agenda.REASON_FLANKS,
        reasonHighlightKey = _agenda.reasonHighlightKey,
        normalizeReasonRef = _agenda.normalizeReasonRef,
        normalizeReasonHighlights = _agenda.normalizeReasonHighlights,
        topicReasonGroups = _agenda.topicReasonGroups,
        validateReasonHighlights = _agenda.validateReasonHighlights,
        extractRoomReasons = _agenda.extractRoomReasons,
        normalizeBreadcrumb = _agenda.normalizeBreadcrumb,
        extractRoomBreadcrumb = _agenda.extractRoomBreadcrumb,
        breadcrumbNoteText = _agenda.breadcrumbNoteText,
        recordBreadcrumbAsHost = _agenda.recordBreadcrumbAsHost,
        normalizeRoomNote = _agenda.normalizeRoomNote,
        recordNoteAsHost = _agenda.recordNoteAsHost,
        META_CATEGORIES = _agenda.META_CATEGORIES,
        normalizeMetaFeedback = _agenda.normalizeMetaFeedback,
        recordMetaFeedbackAsHost = _agenda.recordMetaFeedbackAsHost,
        normalizeGhostProposal = _agenda.normalizeGhostProposal,
        validateGhostProposal = _agenda.validateGhostProposal,
        ownGhostProposal = _agenda.ownGhostProposal,
        ghostWidgetOverlay = _agenda.ghostWidgetOverlay,
        applyGhostProposalAsParticipant = _agenda.applyGhostProposalAsParticipant,
        dispatchGhostAsHost = _agenda.dispatchGhostAsHost,
        forwardGhostStateToMcp = _agenda.forwardGhostStateToMcp,
        flushGhostStatesToMcp = _agenda.flushGhostStatesToMcp,
        sendGhostState = _agenda.sendGhostState,
        toggleGhostReason = _agenda.toggleGhostReason,
        confirmGhost = _agenda.confirmGhost,
        dismissGhost = _agenda.dismissGhost,
        ghostPanelHtml = _agenda.ghostPanelHtml,
        updateGhostPanel = _agenda.updateGhostPanel,
        registerProposedTopic = _agenda.registerProposedTopic,
        proposedTopicRecord = _agenda.proposedTopicRecord,
        reviewDeck = _agenda.reviewDeck,
        displayedTopicId = _agenda.displayedTopicId,
        setLocalReview = _agenda.setLocalReview,
        stepLocalReview = _agenda.stepLocalReview,
        noteLiveFocus = _agenda.noteLiveFocus,
        reviewNavHtml = _agenda.reviewNavHtml,
        proposedTopicPanelHtml = _agenda.proposedTopicPanelHtml,
        promoteCurrentProposedTopic = _agenda.promoteCurrentProposedTopic,
        vetoCurrentProposedTopic = _agenda.vetoCurrentProposedTopic,
        ghostProtocol = _agenda.ghostProtocol,
        developmentExportText = _agenda.developmentExportText,
        reasonHighlightProtocol = _agenda.reasonHighlightProtocol,
        taxoPolemicsProtocol = _agenda.taxoPolemicsProtocol,
        mandatoryTopicSyncProtocol = _agenda.mandatoryTopicSyncProtocol,
        FACILITATOR_MODES = _agenda.FACILITATOR_MODES,
        normalizeFacilitatorMode = _agenda.normalizeFacilitatorMode,
        storedFacilitatorMode = _agenda.storedFacilitatorMode,
        defaultFacilitatorMode = _agenda.defaultFacilitatorMode,
        currentFacilitatorMode = _agenda.currentFacilitatorMode,
        PRESENTATION_LEVELS = _agenda.PRESENTATION_LEVELS,
        currentPresentationLevel = _agenda.currentPresentationLevel,
        presentationLevelText = _agenda.presentationLevelText,
        setPresentationLevel = _agenda.setPresentationLevel,
        facilitatorModeText = _agenda.facilitatorModeText,
        SCRIBE_FORMS = _agenda.SCRIBE_FORMS,
        currentScribeForm = _agenda.currentScribeForm,
        setScribeForm = _agenda.setScribeForm,
        setterEnabled = _agenda.setterEnabled,
        setSetterEnabled = _agenda.setSetterEnabled,
        CARRY_MODES = _agenda.CARRY_MODES,
        carryLabels = _agenda.carryLabels,
        currentCarry = _agenda.currentCarry,
        carrySwitchHtml = _agenda.carrySwitchHtml,
        setCarry = _agenda.setCarry,
        sessionZeroDiscussionText = _agenda.sessionZeroDiscussionText,
        agendaPreviewHtml = _agenda.agendaPreviewHtml,
        facilitatorModeHtml = _agenda.facilitatorModeHtml,
        setFacilitatorMode = _agenda.setFacilitatorMode;

    /* Seam 4 (2026-12-20): own export receipt lives in
       10h3-sentinel-receipt.js, loaded before this module in the
       bundle and required directly under Node. The bodies moved
       verbatim; the room-internal names they use are passed in as
       deps (function declarations below hoist, so later-defined
       helpers are already bound here; uniq/ui/developmentExportText
       are assigned above) and the returned api is destructured
       back into this scope under the same names. No mutable var
       state moved: the section is function declarations only, and
       ui is the same live object seam 3 already shares. */
    var _sentinelReceipt = (typeof require === "function")
        ? require("./10h3-sentinel-receipt.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_RECEIPT) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_RECEIPT));
    var _receipt = _sentinelReceipt.create({
        developmentExportText: developmentExportText,
        flankLabels: function () {
            return scope.flankLabels.apply(null, arguments); }, homeMapAddress: function () {
            return scope.homeMapAddress.apply(null, arguments); },
        isConsoleOnly: function () {
            return scope.isConsoleOnly.apply(null, arguments); },
        ownProfileIdentity: function () {
            return scope.ownProfileIdentity.apply(null, arguments); },
        ownRatingRecord: function () {
            return scope.ownRatingRecord.apply(null, arguments); }, roomSkin: function () {
            return scope.roomSkin.apply(null, arguments); },
        status: function () {
            return scope.status.apply(null, arguments); }, topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); }, ui: ui, uniq: uniq
    });
    var receiptNum = _receipt.receiptNum,
        receiptBagText = _receipt.receiptBagText,
        receiptRatingParts = _receipt.receiptRatingParts,
        buildOwnReceipt = _receipt.buildOwnReceipt,
        roomTopicList = _receipt.roomTopicList,
        ownReceiptText = _receipt.ownReceiptText,
        copyOwnReceipt = _receipt.copyOwnReceipt,
        copyTextWithFallback = _receipt.copyTextWithFallback,
        ratingSummary = _receipt.ratingSummary;

    /* Phase 3 seam 4 (2026-12-21): breakout synthesis live in
       10h11-sentinel-synthesis.js, loaded before this module in the bundle and
       required directly under Node. Bodies moved verbatim; deps
       passed in, api destructured back under the same names. */
    var _sentinelSynthesis = (typeof require === "function")
        ? require("./10h11-sentinel-synthesis.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_SYNTHESIS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_SYNTHESIS));
    var _sentinelSynthesisApi = _sentinelSynthesis.create({ ui: ui, esc: esc, randId: randId, admittedCount: function () {
            return scope.admittedCount.apply(null, arguments); }, advance: function () {
            return scope.advance.apply(null, arguments); }, directPeer: function () {
            return scope.directPeer.apply(null, arguments); }, mcpPost: function () {
            return scope.mcpPost.apply(null, arguments); }, renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, status: function () {
            return scope.status.apply(null, arguments); } });
    var         CARRYBACK_STANCES = _sentinelSynthesisApi.CARRYBACK_STANCES,
        DECISION_STAGES = _sentinelSynthesisApi.DECISION_STAGES,
        DECISION_REACTIONS = _sentinelSynthesisApi.DECISION_REACTIONS,
        normalizeCarrybackTheme = _sentinelSynthesisApi.normalizeCarrybackTheme,
        carrybackSynthesisText = _sentinelSynthesisApi.carrybackSynthesisText,
        normalizeDecisionList = _sentinelSynthesisApi.normalizeDecisionList,
        normalizeDecisionState = _sentinelSynthesisApi.normalizeDecisionState,
        decisionStageAdvance = _sentinelSynthesisApi.decisionStageAdvance,
        breakoutDecisionSnapshot = _sentinelSynthesisApi.breakoutDecisionSnapshot,
        relayBreakoutDecision = _sentinelSynthesisApi.relayBreakoutDecision,
        broadcastBreakoutDecision = _sentinelSynthesisApi.broadcastBreakoutDecision,
        breakoutDecisionChanged = _sentinelSynthesisApi.breakoutDecisionChanged,
        applyCarrybackAsHost = _sentinelSynthesisApi.applyCarrybackAsHost,
        recountDecisionReactions = _sentinelSynthesisApi.recountDecisionReactions,
        applyDecisionAsHost = _sentinelSynthesisApi.applyDecisionAsHost,
        sendSealedToHost = _sentinelSynthesisApi.sendSealedToHost,
        addCarrybackTheme = _sentinelSynthesisApi.addCarrybackTheme,
        shareCarrybackThemes = _sentinelSynthesisApi.shareCarrybackThemes,
        sendDecisionInput = _sentinelSynthesisApi.sendDecisionInput,
        proposeDecision = _sentinelSynthesisApi.proposeDecision,
        advanceDecisionStage = _sentinelSynthesisApi.advanceDecisionStage,
        applyDecisionUpdateAsHost = _sentinelSynthesisApi.applyDecisionUpdateAsHost,
        breakoutDecisionHtml = _sentinelSynthesisApi.breakoutDecisionHtml;

    /* ---------- voice lane (LiveKit, Jason 2026-12-18) ----------
       Host-account model: church/host tenant pays, guests scan.
       Whole room hears one voice room; breakout subgroups of
       5-10 each hear only their subgroup voice room, facilitator
       agent piped into that room; reconvene returns everyone to
       the whole-room voice room. Capabilities are host-issued,
       seat-bound, scope-bound and sealed to each seat over the
       relay. Without server tenant config the lane fails closed
       and the room runs text/widget only. */
    /* Phase 3 seam 5 (2026-12-22): voice runtime lives in
       10h13-sentinel-voice-runtime.js, loaded before this module in
       the bundle and required directly under Node. Bodies moved
       verbatim; deps passed in, api destructured back under the
       same names. */
    var _sentinelVoiceRuntime = (typeof require === "function")
        ? require("./10h13-sentinel-voice-runtime.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_VOICE_RUNTIME) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_VOICE_RUNTIME));
    var _sentinelVoiceRuntimeApi = _sentinelVoiceRuntime.create({ ui: ui, esc: esc, status: function () {
            return scope.status.apply(null, arguments); }, renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, normalizeVoiceDescriptor: function () {
            return scope.normalizeVoiceDescriptor.apply(null, arguments); } });
    var         LIVEKIT_CLIENT_PIN = _sentinelVoiceRuntimeApi.LIVEKIT_CLIENT_PIN,
        livekitClientUrl = _sentinelVoiceRuntimeApi.livekitClientUrl,
        verifyLivekitBytes = _sentinelVoiceRuntimeApi.verifyLivekitBytes,
        loadLivekitClient = _sentinelVoiceRuntimeApi.loadLivekitClient,
        voiceEndpoint = _sentinelVoiceRuntimeApi.voiceEndpoint,
        voicePost = _sentinelVoiceRuntimeApi.voicePost,
        VOICE_HOST_KEY_STORAGE = _sentinelVoiceRuntimeApi.VOICE_HOST_KEY_STORAGE,
        VOICE_REMEMBER_STORAGE = _sentinelVoiceRuntimeApi.VOICE_REMEMBER_STORAGE,
        voiceDeviceStorage = _sentinelVoiceRuntimeApi.voiceDeviceStorage,
        voiceRememberEnabled = _sentinelVoiceRuntimeApi.voiceRememberEnabled,
        rememberedVoiceHostKey = _sentinelVoiceRuntimeApi.rememberedVoiceHostKey,
        rememberVoiceHostKey = _sentinelVoiceRuntimeApi.rememberVoiceHostKey,
        forgetVoiceHostKey = _sentinelVoiceRuntimeApi.forgetVoiceHostKey,
        setVoiceRemember = _sentinelVoiceRuntimeApi.setVoiceRemember,
        setupVoice = _sentinelVoiceRuntimeApi.setupVoice,
        setVoiceButtonError = _sentinelVoiceRuntimeApi.setVoiceButtonError,
        voiceButtonErrorHtml = _sentinelVoiceRuntimeApi.voiceButtonErrorHtml,
        providerDegradeHtml = _sentinelVoiceRuntimeApi.providerDegradeHtml,
        noteProviderDegrade = _sentinelVoiceRuntimeApi.noteProviderDegrade,
        agentCapMeta = _sentinelVoiceRuntimeApi.agentCapMeta,
        agentCapStale = _sentinelVoiceRuntimeApi.agentCapStale;

    /* Phase 3 seam 6 (2026-12-22): play-by-play integration lives
       in 10h14-sentinel-agenda-play.js, loaded before this module
       in the bundle and required directly under Node. Bodies moved
       verbatim; deps passed in, api destructured back under the
       same names. */
    var _sentinelAgendaPlay = (typeof require === "function")
        ? require("./10h14-sentinel-agenda-play.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_PLAY) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_PLAY));
    var _sentinelAgendaPlayApi = _sentinelAgendaPlay.create({
        ui: ui, esc: esc, status: function () {
            return scope.status.apply(null, arguments); }, renderLive: function () {
            return scope.renderLive.apply(null, arguments); }, agendaActorForSession: agendaActorForSession, agendaActorKind: agendaActorKind, agendaAdvanceDecision: agendaAdvanceDecision, agendaClockControl: agendaClockControl, agendaClockStateForSession: agendaClockStateForSession, agendaClockVoice: agendaClockVoice,
            agendaOrderedTopicIds: agendaOrderedTopicIds, agendaPreviewState: agendaPreviewState, agendaSessionElapsedSec: agendaSessionElapsedSec, agendaStepForTopic: agendaStepForTopic, authorizeAgendaAdvance: authorizeAgendaAdvance, breakoutActive: breakoutActive, clearAgendaPreview: clearAgendaPreview, directPeer: function () {
            return scope.directPeer.apply(null, arguments); },
            dismissAgendaAdvance: dismissAgendaAdvance, displayedTopicId: displayedTopicId, focusPreviewedTopic: focusPreviewedTopic, focusTopic: function () {
            return scope.focusTopic.apply(null, arguments); }, isBreakoutFacilitator: isBreakoutFacilitator, isCohost: function () {
            return scope.isCohost.apply(null, arguments); }, ownBreakoutGroup: ownBreakoutGroup, pairwiseKey: pairwiseKey, previewAgendaTopic: previewAgendaTopic,
                proposeAgendaAdvance: proposeAgendaAdvance, recordAgendaSignal: recordAgendaSignal, refreshAgendaTimingPlan: refreshAgendaTimingPlan, reviewDeck: reviewDeck, reviewNavGesture: reviewNavGesture, sendCohostIntent: function () {
            return scope.sendCohostIntent.apply(null, arguments); }, tallyAgendaSignals: tallyAgendaSignals, topicLabel: function () {
            return scope.topicLabel.apply(null, arguments); }, relay: relay });
    var agendaCanFocusRoom = _sentinelAgendaPlayApi.agendaCanFocusRoom,
        agendaPreviewOpts = _sentinelAgendaPlayApi.agendaPreviewOpts,
        agendaClockResetHtml = _sentinelAgendaPlayApi.agendaClockResetHtml,
        relayAgendaClock = _sentinelAgendaPlayApi.relayAgendaClock,
        agendaClockFromVoice = _sentinelAgendaPlayApi.agendaClockFromVoice,
        resetAgendaClock = _sentinelAgendaPlayApi.resetAgendaClock,
        focusPreviewedRoomTopic = _sentinelAgendaPlayApi.focusPreviewedRoomTopic,
        aiAgendaAdvanceProposal = _sentinelAgendaPlayApi.aiAgendaAdvanceProposal,
        aiFocusTopic = _sentinelAgendaPlayApi.aiFocusTopic,
        sendAgendaSignal = _sentinelAgendaPlayApi.sendAgendaSignal,
        bringAllLive = _sentinelAgendaPlayApi.bringAllLive,
        applyReviewNavGesture = _sentinelAgendaPlayApi.applyReviewNavGesture,
        handleAgendaControlClick = _sentinelAgendaPlayApi.handleAgendaControlClick,
        agendaElapsedSec = _sentinelAgendaPlayApi.agendaElapsedSec,
        serverClockStepAt = _sentinelAgendaPlayApi.serverClockStepAt,
        clockStepsMetadata = _sentinelAgendaPlayApi.clockStepsMetadata,
        relayClock = _sentinelAgendaPlayApi.relayClock,
        applyServerClock = _sentinelAgendaPlayApi.applyServerClock,
        tickAgendaTimer = _sentinelAgendaPlayApi.tickAgendaTimer;
    var LOST_CUE_COOLDOWN_MS = 10 * 60 * 1000;

        /* Publish this stage's names into the shared scope. */
        scope.b64u = b64u; scope.unb64u = unb64u; scope.randId = randId; scope.roomCode = roomCode;
        scope.keyPhrase = keyPhrase; scope.esc = esc; scope.uniq = uniq;
        scope.cloneJson = cloneJson; scope.sxLocalStore = sxLocalStore;
        scope.stripForSpeech = stripForSpeech; scope.speakText = speakText;
        scope.keyFromPhrase = keyFromPhrase; scope.importRoomKey = importRoomKey;
        scope.exportRoomKey = exportRoomKey; scope.seal = seal; scope.open = open;
        scope.makeKeyPair = makeKeyPair; scope.exportPub = exportPub;
        scope.pairwiseKey = pairwiseKey; scope.publicId = publicId;
        scope.publicPoint = publicPoint; scope.deviceAddress = deviceAddress;
        scope.deviceEndpoint = deviceEndpoint; scope.devicePack = devicePack;
        scope.deviceUnpack = deviceUnpack; scope.verificationCode = verificationCode;
        scope.openPrivateCards = openPrivateCards; scope.relayUrl = relayUrl; scope.relay = relay;
        scope.ROOM_CAP_BUY_URL = ROOM_CAP_BUY_URL; scope.ROOM_CAP_LARGE_URL = ROOM_CAP_LARGE_URL;
        scope.roomCapFreemium = roomCapFreemium;
        scope.normalizeRoomCapEntitlement = normalizeRoomCapEntitlement;
        scope.storedLargeGroupEntitlement = storedLargeGroupEntitlement;
        scope.roomCapEntitlement = roomCapEntitlement;
        scope.stagedEntryCountsAsIndividual = stagedEntryCountsAsIndividual;
        scope.stagedEntryCapKey = stagedEntryCapKey; scope.memberCapKey = memberCapKey;
        scope.guestLimit = guestLimit; scope.roomCapState = roomCapState;
        scope.roomCapGate = roomCapGate; scope.admissionGate = admissionGate;
        scope.inviteRosterMember = inviteRosterMember;
        scope.roomCapSummaryText = roomCapSummaryText; scope.syncRoomCapInfo = syncRoomCapInfo;
        scope.doorPayload = doorPayload; scope.postDoorState = postDoorState;
        scope.maybePostDoorHeartbeat = maybePostDoorHeartbeat;
        scope.postAdmittedRoomState = postAdmittedRoomState; scope.refreshRoomCap = refreshRoomCap;
        scope.syncRoomCapTokens = syncRoomCapTokens; scope.capTokenForKey = capTokenForKey;
        scope.PROFILE_DETAIL_FIELDS = PROFILE_DETAIL_FIELDS;
        scope.sanitizeProfileDetails = sanitizeProfileDetails;
        scope.ownProfileDetails = ownProfileDetails; scope.ownJoinAvatar = ownJoinAvatar;
        scope.defaultShareConsent = defaultShareConsent;
        scope.defaultJoinShareConsent = defaultJoinShareConsent;
        scope.roomShareCeiling = roomShareCeiling;
        scope.normalizeShareConsent = normalizeShareConsent; scope.agendaTopicIds = agendaTopicIds;
        scope.shareScopeAllows = shareScopeAllows;
        scope.shareRecipientAllows = shareRecipientAllows;
        scope.shareAllowsTopic = shareAllowsTopic; scope.clearSharedMember = clearSharedMember;
        scope.hostLoadClientProfile = hostLoadClientProfile;
        scope.hostClearLoadedClientProfile = hostClearLoadedClientProfile;
        scope.shareConsentLabel = shareConsentLabel;
        scope.BREAKOUT_DEFAULT_SIZE = BREAKOUT_DEFAULT_SIZE;
        scope.STAGED_GROUP_KEY = STAGED_GROUP_KEY; scope.GROUP_STRATEGIES = GROUP_STRATEGIES;
        scope.normalizeBreakout = normalizeBreakout; scope.breakoutActive = breakoutActive;
        scope.breakoutGroupFor = breakoutGroupFor; scope.ownBreakoutGroup = ownBreakoutGroup;
        scope.isBreakoutFacilitator = isBreakoutFacilitator;
        scope.breakoutAgeBand = breakoutAgeBand; scope.breakoutViewScore = breakoutViewScore;
        scope.normalizeStagedGroupPlan = normalizeStagedGroupPlan;
        scope.loadStagedGroupPlan = loadStagedGroupPlan;
        scope.saveStagedGroupPlan = saveStagedGroupPlan;
        scope.balancedSplitKeys = balancedSplitKeys; scope.selfProvidedLevel = selfProvidedLevel;
        scope.strategySplitEntries = strategySplitEntries;
        scope.assignStagedGroup = assignStagedGroup; scope.planBreakoutGroups = planBreakoutGroups;
        scope.breakoutWithMember = breakoutWithMember;
        scope.breakoutWithoutMember = breakoutWithoutMember;
        scope.breakoutAggregateText = breakoutAggregateText;
        scope.ownReasonWeights = ownReasonWeights;
        scope.fillDiscussedSources = fillDiscussedSources; scope.openMessageTo = openMessageTo;
        scope.refreshPoleTipReasons = refreshPoleTipReasons;
        scope.updateReasonPanel = updateReasonPanel;
        scope.undiscussedReasonPicks = undiscussedReasonPicks;
        scope.signalUndiscussedReasons = signalUndiscussedReasons;
        scope.toggleInfluentialReason = toggleInfluentialReason;
        scope.normalizeAgenda = normalizeAgenda; scope.agendaQuestions = agendaQuestions;
        scope.agendaStepForTopic = agendaStepForTopic; scope.formatEstimate = formatEstimate;
        scope.agendaOrderedTopicIds = agendaOrderedTopicIds;
        scope.agendaTimingPlan = agendaTimingPlan;
        scope.reallocateAgendaTimings = reallocateAgendaTimings;
        scope.agendaSessionElapsedSec = agendaSessionElapsedSec;
        scope.createAgendaClockState = createAgendaClockState;
        scope.agendaClockElapsed = agendaClockElapsed; scope.agendaActorKind = agendaActorKind;
        scope.agendaClockTransition = agendaClockTransition;
        scope.agendaClockVoiceAction = agendaClockVoiceAction;
        scope.agendaClockStateForSession = agendaClockStateForSession;
        scope.applyAgendaClockToSession = applyAgendaClockToSession;
        scope.agendaClockVoice = agendaClockVoice; scope.agendaClockControl = agendaClockControl;
        scope.agendaAdvanceDecision = agendaAdvanceDecision;
        scope.REVIEW_LONG_PRESS_MS = REVIEW_LONG_PRESS_MS; scope.classifyPress = classifyPress;
        scope.reviewNavGesture = reviewNavGesture;
        scope.reviewNavGestureHints = reviewNavGestureHints;
        scope.tallyAgendaSignals = tallyAgendaSignals;
        scope.agendaActorForSession = agendaActorForSession;
        scope.agendaPreviewState = agendaPreviewState;
        scope.previewAgendaTopic = previewAgendaTopic;
        scope.clearAgendaPreview = clearAgendaPreview;
        scope.refreshAgendaTimingPlan = refreshAgendaTimingPlan;
        scope.focusPreviewedTopic = focusPreviewedTopic;
        scope.proposeAgendaAdvance = proposeAgendaAdvance;
        scope.authorizeAgendaAdvance = authorizeAgendaAdvance;
        scope.dismissAgendaAdvance = dismissAgendaAdvance;
        scope.recordAgendaSignal = recordAgendaSignal; scope.FOCUS_OPEN = FOCUS_OPEN;
        scope.FOCUS_CLOSE = FOCUS_CLOSE; scope.REASONS_OPEN = REASONS_OPEN;
        scope.REASONS_CLOSE = REASONS_CLOSE; scope.BREADCRUMB_OPEN = BREADCRUMB_OPEN;
        scope.BREADCRUMB_CLOSE = BREADCRUMB_CLOSE; scope.BREADCRUMB_CLASSES = BREADCRUMB_CLASSES;
        scope.extractRoomFocus = extractRoomFocus; scope.REASON_FLANKS = REASON_FLANKS;
        scope.reasonHighlightKey = reasonHighlightKey;
        scope.normalizeReasonRef = normalizeReasonRef;
        scope.normalizeReasonHighlights = normalizeReasonHighlights;
        scope.topicReasonGroups = topicReasonGroups;
        scope.validateReasonHighlights = validateReasonHighlights;
        scope.extractRoomReasons = extractRoomReasons;
        scope.normalizeBreadcrumb = normalizeBreadcrumb;
        scope.extractRoomBreadcrumb = extractRoomBreadcrumb;
        scope.breadcrumbNoteText = breadcrumbNoteText;
        scope.recordBreadcrumbAsHost = recordBreadcrumbAsHost;
        scope.normalizeRoomNote = normalizeRoomNote; scope.recordNoteAsHost = recordNoteAsHost;
        scope.META_CATEGORIES = META_CATEGORIES;
        scope.normalizeMetaFeedback = normalizeMetaFeedback;
        scope.recordMetaFeedbackAsHost = recordMetaFeedbackAsHost;
        scope.normalizeGhostProposal = normalizeGhostProposal;
        scope.validateGhostProposal = validateGhostProposal;
        scope.ownGhostProposal = ownGhostProposal; scope.ghostWidgetOverlay = ghostWidgetOverlay;
        scope.applyGhostProposalAsParticipant = applyGhostProposalAsParticipant;
        scope.dispatchGhostAsHost = dispatchGhostAsHost;
        scope.forwardGhostStateToMcp = forwardGhostStateToMcp;
        scope.flushGhostStatesToMcp = flushGhostStatesToMcp; scope.sendGhostState = sendGhostState;
        scope.toggleGhostReason = toggleGhostReason; scope.confirmGhost = confirmGhost;
        scope.dismissGhost = dismissGhost; scope.ghostPanelHtml = ghostPanelHtml;
        scope.updateGhostPanel = updateGhostPanel;
        scope.registerProposedTopic = registerProposedTopic;
        scope.proposedTopicRecord = proposedTopicRecord; scope.reviewDeck = reviewDeck;
        scope.displayedTopicId = displayedTopicId; scope.setLocalReview = setLocalReview;
        scope.stepLocalReview = stepLocalReview; scope.noteLiveFocus = noteLiveFocus;
        scope.reviewNavHtml = reviewNavHtml; scope.proposedTopicPanelHtml = proposedTopicPanelHtml;
        scope.promoteCurrentProposedTopic = promoteCurrentProposedTopic;
        scope.vetoCurrentProposedTopic = vetoCurrentProposedTopic;
        scope.ghostProtocol = ghostProtocol; scope.developmentExportText = developmentExportText;
        scope.reasonHighlightProtocol = reasonHighlightProtocol;
        scope.taxoPolemicsProtocol = taxoPolemicsProtocol;
        scope.mandatoryTopicSyncProtocol = mandatoryTopicSyncProtocol;
        scope.FACILITATOR_MODES = FACILITATOR_MODES;
        scope.normalizeFacilitatorMode = normalizeFacilitatorMode;
        scope.storedFacilitatorMode = storedFacilitatorMode;
        scope.defaultFacilitatorMode = defaultFacilitatorMode;
        scope.currentFacilitatorMode = currentFacilitatorMode;
        scope.PRESENTATION_LEVELS = PRESENTATION_LEVELS;
        scope.currentPresentationLevel = currentPresentationLevel;
        scope.presentationLevelText = presentationLevelText;
        scope.setPresentationLevel = setPresentationLevel;
        scope.facilitatorModeText = facilitatorModeText; scope.SCRIBE_FORMS = SCRIBE_FORMS;
        scope.currentScribeForm = currentScribeForm; scope.setScribeForm = setScribeForm;
        scope.setterEnabled = setterEnabled; scope.setSetterEnabled = setSetterEnabled;
        scope.CARRY_MODES = CARRY_MODES; scope.carryLabels = carryLabels;
        scope.currentCarry = currentCarry; scope.carrySwitchHtml = carrySwitchHtml;
        scope.setCarry = setCarry; scope.sessionZeroDiscussionText = sessionZeroDiscussionText;
        scope.agendaPreviewHtml = agendaPreviewHtml;
        scope.facilitatorModeHtml = facilitatorModeHtml;
        scope.setFacilitatorMode = setFacilitatorMode; scope.receiptNum = receiptNum;
        scope.receiptBagText = receiptBagText; scope.receiptRatingParts = receiptRatingParts;
        scope.buildOwnReceipt = buildOwnReceipt; scope.roomTopicList = roomTopicList;
        scope.ownReceiptText = ownReceiptText; scope.copyOwnReceipt = copyOwnReceipt;
        scope.copyTextWithFallback = copyTextWithFallback; scope.ratingSummary = ratingSummary;
        scope.CARRYBACK_STANCES = CARRYBACK_STANCES; scope.DECISION_STAGES = DECISION_STAGES;
        scope.DECISION_REACTIONS = DECISION_REACTIONS;
        scope.normalizeCarrybackTheme = normalizeCarrybackTheme;
        scope.carrybackSynthesisText = carrybackSynthesisText;
        scope.normalizeDecisionList = normalizeDecisionList;
        scope.normalizeDecisionState = normalizeDecisionState;
        scope.decisionStageAdvance = decisionStageAdvance;
        scope.breakoutDecisionSnapshot = breakoutDecisionSnapshot;
        scope.relayBreakoutDecision = relayBreakoutDecision;
        scope.broadcastBreakoutDecision = broadcastBreakoutDecision;
        scope.breakoutDecisionChanged = breakoutDecisionChanged;
        scope.applyCarrybackAsHost = applyCarrybackAsHost;
        scope.recountDecisionReactions = recountDecisionReactions;
        scope.applyDecisionAsHost = applyDecisionAsHost; scope.sendSealedToHost = sendSealedToHost;
        scope.addCarrybackTheme = addCarrybackTheme;
        scope.shareCarrybackThemes = shareCarrybackThemes;
        scope.sendDecisionInput = sendDecisionInput; scope.proposeDecision = proposeDecision;
        scope.advanceDecisionStage = advanceDecisionStage;
        scope.applyDecisionUpdateAsHost = applyDecisionUpdateAsHost;
        scope.breakoutDecisionHtml = breakoutDecisionHtml;
        scope.LIVEKIT_CLIENT_PIN = LIVEKIT_CLIENT_PIN; scope.livekitClientUrl = livekitClientUrl;
        scope.verifyLivekitBytes = verifyLivekitBytes; scope.loadLivekitClient = loadLivekitClient;
        scope.voiceEndpoint = voiceEndpoint; scope.voicePost = voicePost;
        scope.VOICE_HOST_KEY_STORAGE = VOICE_HOST_KEY_STORAGE;
        scope.VOICE_REMEMBER_STORAGE = VOICE_REMEMBER_STORAGE;
        scope.voiceDeviceStorage = voiceDeviceStorage;
        scope.voiceRememberEnabled = voiceRememberEnabled;
        scope.rememberedVoiceHostKey = rememberedVoiceHostKey;
        scope.rememberVoiceHostKey = rememberVoiceHostKey;
        scope.forgetVoiceHostKey = forgetVoiceHostKey; scope.setVoiceRemember = setVoiceRemember;
        scope.setupVoice = setupVoice; scope.setVoiceButtonError = setVoiceButtonError;
        scope.voiceButtonErrorHtml = voiceButtonErrorHtml;
        scope.providerDegradeHtml = providerDegradeHtml;
        scope.noteProviderDegrade = noteProviderDegrade; scope.agentCapMeta = agentCapMeta;
        scope.agentCapStale = agentCapStale; scope.agendaCanFocusRoom = agendaCanFocusRoom;
        scope.agendaPreviewOpts = agendaPreviewOpts;
        scope.agendaClockResetHtml = agendaClockResetHtml;
        scope.relayAgendaClock = relayAgendaClock;
        scope.agendaClockFromVoice = agendaClockFromVoice;
        scope.resetAgendaClock = resetAgendaClock;
        scope.focusPreviewedRoomTopic = focusPreviewedRoomTopic;
        scope.aiAgendaAdvanceProposal = aiAgendaAdvanceProposal; scope.aiFocusTopic = aiFocusTopic;
        scope.sendAgendaSignal = sendAgendaSignal; scope.bringAllLive = bringAllLive;
        scope.applyReviewNavGesture = applyReviewNavGesture;
        scope.handleAgendaControlClick = handleAgendaControlClick;
        scope.agendaElapsedSec = agendaElapsedSec; scope.serverClockStepAt = serverClockStepAt;
        scope.clockStepsMetadata = clockStepsMetadata; scope.relayClock = relayClock;
        scope.applyServerClock = applyServerClock; scope.tickAgendaTimer = tickAgendaTimer;
        scope._sentinelHelpers = _sentinelHelpers; scope._sentinelCrypto = _sentinelCrypto;
        scope._crypto = _crypto; scope._sentinelDoor = _sentinelDoor; scope._door = _door;
        scope._sentinelShare = _sentinelShare; scope._share = _share;
        scope._sentinelBreakout = _sentinelBreakout;
        scope._sentinelBreakoutApi = _sentinelBreakoutApi;
        scope._sentinelReasonActions = _sentinelReasonActions;
        scope._sentinelReasonActionsApi = _sentinelReasonActionsApi;
        scope._sentinelAgenda = _sentinelAgenda; scope._agenda = _agenda;
        scope._sentinelReceipt = _sentinelReceipt; scope._receipt = _receipt;
        scope._sentinelSynthesis = _sentinelSynthesis;
        scope._sentinelSynthesisApi = _sentinelSynthesisApi;
        scope._sentinelVoiceRuntime = _sentinelVoiceRuntime;
        scope._sentinelVoiceRuntimeApi = _sentinelVoiceRuntimeApi;
        scope._sentinelAgendaPlay = _sentinelAgendaPlay;
        scope._sentinelAgendaPlayApi = _sentinelAgendaPlayApi; scope.RELAY_PATH = RELAY_PATH;
        scope.MCP_ROOM_URL = MCP_ROOM_URL; scope.MCP_POLL_MS = MCP_POLL_MS;
        scope.FREE_JOINERS = FREE_JOINERS; scope.WINDOW_JOINERS = WINDOW_JOINERS;
        scope.POLL_MS = POLL_MS; scope.DOOR_HEARTBEAT_MS = DOOR_HEARTBEAT_MS;
        scope.UUID_RE = UUID_RE; scope.ui = ui; scope.LOST_CUE_COOLDOWN_MS = LOST_CUE_COOLDOWN_MS;
        scope.sxTimers = sxTimers;
        return scope;
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WIRING_A = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WIRING_A = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
