/* ================================================================
   10h2-sentinel-agenda.js — Session room agenda facade
   (seam 3, 2026-12-20; verbatim split batch 2026-12-22).
   Bodies live verbatim in 10h2a core/timing, 10h2b markers,
   10h2d proposed/preview, 10h2c suggested ratings, and
   10h2e protocol/config (instantiated in that order: preview
   before suggested, whose bodies reference preview names).
   This facade keeps the original create(deps) surface and
   return object; room-internal names arrive through
   create(deps) from the room module. Loaded after the
   submodules, before 10h in the bundle; required directly
   under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore,
        sxDisclosureHtml = _sxHelpers.sxDisclosureHtml,
        sxSwitchHtml = _sxHelpers.sxSwitchHtml,
        sxTooltipAttr = _sxHelpers.sxTooltipAttr;

    function create(deps) {
        var ackMcpEvent = deps.ackMcpEvent,
            breakoutActive = deps.breakoutActive,
            broadcastFocus = deps.broadcastFocus,
            collectAgenda = deps.collectAgenda,
            ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile,
            esc = deps.esc, flankLabels = deps.flankLabels,
            fmtClock = deps.fmtClock, focusTopic = deps.focusTopic,
            foreignTopicRecord = deps.foreignTopicRecord,
            forwardConfigToMcp = deps.forwardConfigToMcp,
            homeProfilePid = deps.homeProfilePid,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            isCohost = deps.isCohost, isConsoleOnly = deps.isConsoleOnly,
            isMapTopic = deps.isMapTopic, mcpPost = deps.mcpPost,
            memberLabel = deps.memberLabel,
            ownBreakoutGroup = deps.ownBreakoutGroup,
            pairwiseKey = deps.pairwiseKey,
            queueCanonicalSend = deps.queueCanonicalSend,
            refreshPoleTipReasons = deps.refreshPoleTipReasons,
            renderLive = deps.renderLive, roomSkin = deps.roomSkin,
            status = deps.status, topicCatalog = deps.topicCatalog,
            topicLabel = deps.topicLabel, ui = deps.ui, uniq = deps.uniq,
            updateReasonPanel = deps.updateReasonPanel;

    var _agendaCoreModule = (typeof require === "function")
        ? require("./10h2a-sentinel-agenda-core.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_CORE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_CORE));
    var _agendaMarkersModule = (typeof require === "function")
        ? require("./10h2b-sentinel-agenda-markers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_MARKERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_MARKERS));
    var _agendaPreviewModule = (typeof require === "function")
        ? require("./10h2d-sentinel-agenda-preview.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_PREVIEW) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_PREVIEW));
    var _agendaSuggestedModule = (typeof require === "function")
        ? require("./10h2c-sentinel-agenda-suggested.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_SUGGESTED) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_SUGGESTED));
    var _agendaProtocolConfigModule = (typeof require === "function")
        ? require("./10h2e-sentinel-agenda-protocol-config.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_AGENDA_PROTOCOL_CONFIG) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_AGENDA_PROTOCOL_CONFIG));

        var _agendaCore = _agendaCoreModule.create({ status: status, topicCatalog: topicCatalog, uniq: uniq });
        var normalizeAgenda = _agendaCore.normalizeAgenda,
            agendaQuestions = _agendaCore.agendaQuestions,
            agendaStepForTopic = _agendaCore.agendaStepForTopic,
            formatEstimate = _agendaCore.formatEstimate,
            agendaOrderedTopicIds = _agendaCore.agendaOrderedTopicIds,
            topicComplexity = _agendaCore.topicComplexity,
            agendaTimingPlan = _agendaCore.agendaTimingPlan,
            reallocateAgendaTimings = _agendaCore.reallocateAgendaTimings,
            agendaSessionElapsedSec = _agendaCore.agendaSessionElapsedSec,
            createAgendaClockState = _agendaCore.createAgendaClockState,
            agendaClockElapsed = _agendaCore.agendaClockElapsed,
            agendaActorKind = _agendaCore.agendaActorKind,
            agendaClockTransition = _agendaCore.agendaClockTransition,
            agendaClockVoiceAction = _agendaCore.agendaClockVoiceAction,
            agendaClockStateForSession = _agendaCore.agendaClockStateForSession,
            applyAgendaClockToSession = _agendaCore.applyAgendaClockToSession,
            agendaClockVoice = _agendaCore.agendaClockVoice,
            agendaClockControl = _agendaCore.agendaClockControl,
            agendaAdvanceDecision = _agendaCore.agendaAdvanceDecision,
            REVIEW_LONG_PRESS_MS = _agendaCore.REVIEW_LONG_PRESS_MS,
            classifyPress = _agendaCore.classifyPress,
            reviewNavGesture = _agendaCore.reviewNavGesture,
            reviewNavGestureHints = _agendaCore.reviewNavGestureHints,
            tallyAgendaSignals = _agendaCore.tallyAgendaSignals;
        var _agendaMarkers = _agendaMarkersModule.create({ ensureOwnRecordingProfile: ensureOwnRecordingProfile, foreignTopicRecord: foreignTopicRecord, isBreakoutFacilitator: isBreakoutFacilitator, isConsoleOnly: isConsoleOnly, roomSkin: roomSkin, status: status, topicCatalog: topicCatalog, topicLabel: topicLabel, ui: ui });
        var FOCUS_OPEN = _agendaMarkers.FOCUS_OPEN,
            FOCUS_CLOSE = _agendaMarkers.FOCUS_CLOSE,
            REASONS_OPEN = _agendaMarkers.REASONS_OPEN,
            REASONS_CLOSE = _agendaMarkers.REASONS_CLOSE,
            BREADCRUMB_OPEN = _agendaMarkers.BREADCRUMB_OPEN,
            BREADCRUMB_CLOSE = _agendaMarkers.BREADCRUMB_CLOSE,
            BREADCRUMB_CLASSES = _agendaMarkers.BREADCRUMB_CLASSES,
            extractRoomFocus = _agendaMarkers.extractRoomFocus,
            REASON_FLANKS = _agendaMarkers.REASON_FLANKS,
            reasonHighlightKey = _agendaMarkers.reasonHighlightKey,
            normalizeReasonRef = _agendaMarkers.normalizeReasonRef,
            normalizeReasonHighlights = _agendaMarkers.normalizeReasonHighlights,
            topicReasonGroups = _agendaMarkers.topicReasonGroups,
            validateReasonHighlights = _agendaMarkers.validateReasonHighlights,
            extractRoomReasons = _agendaMarkers.extractRoomReasons,
            normalizeBreadcrumb = _agendaMarkers.normalizeBreadcrumb,
            extractRoomBreadcrumb = _agendaMarkers.extractRoomBreadcrumb,
            breadcrumbNoteText = _agendaMarkers.breadcrumbNoteText,
            recordBreadcrumbAsHost = _agendaMarkers.recordBreadcrumbAsHost,
            normalizeRoomNote = _agendaMarkers.normalizeRoomNote,
            recordNoteAsHost = _agendaMarkers.recordNoteAsHost,
            META_CATEGORIES = _agendaMarkers.META_CATEGORIES,
            normalizeMetaFeedback = _agendaMarkers.normalizeMetaFeedback,
            recordMetaFeedbackAsHost = _agendaMarkers.recordMetaFeedbackAsHost,
            recordStructuredAsHost = _agendaMarkers.recordStructuredAsHost;
        var _agendaPreview = _agendaPreviewModule.create({ ackMcpEvent: ackMcpEvent, breakoutActive: breakoutActive, broadcastFocus: broadcastFocus, esc: esc, focusTopic: focusTopic, isBreakoutFacilitator: isBreakoutFacilitator, isCohost: isCohost, isMapTopic: isMapTopic, ownBreakoutGroup: ownBreakoutGroup, renderLive: renderLive, status: status, ui: ui, agendaStepForTopic: agendaStepForTopic, agendaTimingPlan: agendaTimingPlan, reallocateAgendaTimings: reallocateAgendaTimings, agendaSessionElapsedSec: agendaSessionElapsedSec, agendaActorKind: agendaActorKind, agendaClockStateForSession: agendaClockStateForSession, agendaAdvanceDecision: agendaAdvanceDecision, reviewNavGestureHints: reviewNavGestureHints, tallyAgendaSignals: tallyAgendaSignals });
        var registerProposedTopic = _agendaPreview.registerProposedTopic,
            proposedTopicRecord = _agendaPreview.proposedTopicRecord,
            reviewDeck = _agendaPreview.reviewDeck,
            isAgendaTopic = _agendaPreview.isAgendaTopic,
            displayedTopicId = _agendaPreview.displayedTopicId,
            setLocalReview = _agendaPreview.setLocalReview,
            stepLocalReview = _agendaPreview.stepLocalReview,
            agendaActorForSession = _agendaPreview.agendaActorForSession,
            agendaPreviewState = _agendaPreview.agendaPreviewState,
            previewAgendaTopic = _agendaPreview.previewAgendaTopic,
            clearAgendaPreview = _agendaPreview.clearAgendaPreview,
            refreshAgendaTimingPlan = _agendaPreview.refreshAgendaTimingPlan,
            focusPreviewedTopic = _agendaPreview.focusPreviewedTopic,
            recordAgendaSignal = _agendaPreview.recordAgendaSignal,
            noteLiveFocus = _agendaPreview.noteLiveFocus,
            reviewNavHtml = _agendaPreview.reviewNavHtml,
            proposedTopicPanelHtml = _agendaPreview.proposedTopicPanelHtml,
            promoteCurrentProposedTopic = _agendaPreview.promoteCurrentProposedTopic,
            vetoCurrentProposedTopic = _agendaPreview.vetoCurrentProposedTopic;
        var _agendaSuggested = _agendaSuggestedModule.create({ breakoutActive: breakoutActive, ensureOwnRecordingProfile: ensureOwnRecordingProfile, esc: esc, flankLabels: flankLabels, foreignTopicRecord: foreignTopicRecord, homeProfilePid: homeProfilePid, isBreakoutFacilitator: isBreakoutFacilitator, isConsoleOnly: isConsoleOnly, mcpPost: mcpPost, memberLabel: memberLabel, ownBreakoutGroup: ownBreakoutGroup, pairwiseKey: pairwiseKey, queueCanonicalSend: queueCanonicalSend, refreshPoleTipReasons: refreshPoleTipReasons, renderLive: renderLive, status: status, topicCatalog: topicCatalog, topicLabel: topicLabel, ui: ui, updateReasonPanel: updateReasonPanel, reasonHighlightKey: reasonHighlightKey, normalizeReasonRef: normalizeReasonRef, topicReasonGroups: topicReasonGroups, validateReasonHighlights: validateReasonHighlights, proposedTopicRecord: proposedTopicRecord, displayedTopicId: displayedTopicId });
        var normalizeGhostProposal = _agendaSuggested.normalizeGhostProposal,
            validateGhostProposal = _agendaSuggested.validateGhostProposal,
            ownGhostProposal = _agendaSuggested.ownGhostProposal,
            ghostWidgetOverlay = _agendaSuggested.ghostWidgetOverlay,
            applyGhostProposalAsParticipant = _agendaSuggested.applyGhostProposalAsParticipant,
            dispatchGhostAsHost = _agendaSuggested.dispatchGhostAsHost,
            forwardGhostStateToMcp = _agendaSuggested.forwardGhostStateToMcp,
            flushGhostStatesToMcp = _agendaSuggested.flushGhostStatesToMcp,
            sendGhostState = _agendaSuggested.sendGhostState,
            toggleGhostReason = _agendaSuggested.toggleGhostReason,
            confirmGhost = _agendaSuggested.confirmGhost,
            dismissGhost = _agendaSuggested.dismissGhost,
            ghostPanelHtml = _agendaSuggested.ghostPanelHtml,
            updateGhostPanel = _agendaSuggested.updateGhostPanel;
        var _agendaProtocolConfig = _agendaProtocolConfigModule.create({ esc: esc, fmtClock: fmtClock, forwardConfigToMcp: forwardConfigToMcp, renderLive: renderLive, status: status, topicLabel: topicLabel, ui: ui, formatEstimate: formatEstimate, agendaTimingPlan: agendaTimingPlan });
        var ghostProtocol = _agendaProtocolConfig.ghostProtocol,
            facilitatorPreparationText = _agendaProtocolConfig.facilitatorPreparationText,
            facilitatorLiveRulesText = _agendaProtocolConfig.facilitatorLiveRulesText,
            facilitatorReferenceText = _agendaProtocolConfig.facilitatorReferenceText,
            developmentExportText = _agendaProtocolConfig.developmentExportText,
            reasonHighlightProtocol = _agendaProtocolConfig.reasonHighlightProtocol,
            taxoPolemicsProtocol = _agendaProtocolConfig.taxoPolemicsProtocol,
            mandatoryTopicSyncProtocol = _agendaProtocolConfig.mandatoryTopicSyncProtocol,
            FACILITATOR_MODES = _agendaProtocolConfig.FACILITATOR_MODES,
            normalizeFacilitatorMode = _agendaProtocolConfig.normalizeFacilitatorMode,
            storedFacilitatorMode = _agendaProtocolConfig.storedFacilitatorMode,
            defaultFacilitatorMode = _agendaProtocolConfig.defaultFacilitatorMode,
            currentFacilitatorMode = _agendaProtocolConfig.currentFacilitatorMode,
            PRESENTATION_LEVELS = _agendaProtocolConfig.PRESENTATION_LEVELS,
            currentPresentationLevel = _agendaProtocolConfig.currentPresentationLevel,
            presentationLevelText = _agendaProtocolConfig.presentationLevelText,
            setPresentationLevel = _agendaProtocolConfig.setPresentationLevel,
            facilitatorModeText = _agendaProtocolConfig.facilitatorModeText,
            SCRIBE_FORMS = _agendaProtocolConfig.SCRIBE_FORMS,
            currentScribeForm = _agendaProtocolConfig.currentScribeForm,
            setScribeForm = _agendaProtocolConfig.setScribeForm,
            setterEnabled = _agendaProtocolConfig.setterEnabled,
            setSetterEnabled = _agendaProtocolConfig.setSetterEnabled,
            CARRY_MODES = _agendaProtocolConfig.CARRY_MODES,
            carryLabels = _agendaProtocolConfig.carryLabels,
            currentCarry = _agendaProtocolConfig.currentCarry,
            carrySwitchHtml = _agendaProtocolConfig.carrySwitchHtml,
            setCarry = _agendaProtocolConfig.setCarry,
            sessionZeroDiscussionText = _agendaProtocolConfig.sessionZeroDiscussionText,
            agendaPreviewHtml = _agendaProtocolConfig.agendaPreviewHtml,
            facilitatorModeHtml = _agendaProtocolConfig.facilitatorModeHtml,
            setFacilitatorMode = _agendaProtocolConfig.setFacilitatorMode;

        return {
            normalizeAgenda: normalizeAgenda,
            agendaQuestions: agendaQuestions,
            agendaStepForTopic: agendaStepForTopic,
            formatEstimate: formatEstimate,
            agendaOrderedTopicIds: agendaOrderedTopicIds,
            agendaTimingPlan: agendaTimingPlan,
            reallocateAgendaTimings: reallocateAgendaTimings,
            agendaSessionElapsedSec: agendaSessionElapsedSec,
            createAgendaClockState: createAgendaClockState,
            agendaClockElapsed: agendaClockElapsed,
            agendaActorKind: agendaActorKind,
            agendaClockTransition: agendaClockTransition,
            agendaClockVoiceAction: agendaClockVoiceAction,
            agendaClockStateForSession: agendaClockStateForSession,
            applyAgendaClockToSession: applyAgendaClockToSession,
            agendaClockVoice: agendaClockVoice,
            agendaClockControl: agendaClockControl,
            agendaAdvanceDecision: agendaAdvanceDecision,
            REVIEW_LONG_PRESS_MS: REVIEW_LONG_PRESS_MS,
            classifyPress: classifyPress,
            reviewNavGesture: reviewNavGesture,
            reviewNavGestureHints: reviewNavGestureHints,
            tallyAgendaSignals: tallyAgendaSignals,
            agendaActorForSession: agendaActorForSession,
            agendaPreviewState: agendaPreviewState,
            previewAgendaTopic: previewAgendaTopic,
            clearAgendaPreview: clearAgendaPreview,
            refreshAgendaTimingPlan: refreshAgendaTimingPlan,
            focusPreviewedTopic: focusPreviewedTopic,
            recordAgendaSignal: recordAgendaSignal,
            FOCUS_OPEN: FOCUS_OPEN,
            FOCUS_CLOSE: FOCUS_CLOSE, REASONS_OPEN: REASONS_OPEN,
            REASONS_CLOSE: REASONS_CLOSE, BREADCRUMB_OPEN: BREADCRUMB_OPEN,
            BREADCRUMB_CLOSE: BREADCRUMB_CLOSE,
            BREADCRUMB_CLASSES: BREADCRUMB_CLASSES,
            extractRoomFocus: extractRoomFocus,
            REASON_FLANKS: REASON_FLANKS,
            reasonHighlightKey: reasonHighlightKey,
            normalizeReasonRef: normalizeReasonRef,
            normalizeReasonHighlights: normalizeReasonHighlights,
            topicReasonGroups: topicReasonGroups,
            validateReasonHighlights: validateReasonHighlights,
            extractRoomReasons: extractRoomReasons,
            normalizeBreadcrumb: normalizeBreadcrumb,
            extractRoomBreadcrumb: extractRoomBreadcrumb,
            breadcrumbNoteText: breadcrumbNoteText,
            recordBreadcrumbAsHost: recordBreadcrumbAsHost,
            normalizeRoomNote: normalizeRoomNote,
            recordNoteAsHost: recordNoteAsHost,
            META_CATEGORIES: META_CATEGORIES,
            normalizeMetaFeedback: normalizeMetaFeedback,
            recordMetaFeedbackAsHost: recordMetaFeedbackAsHost, recordStructuredAsHost: recordStructuredAsHost,
            normalizeGhostProposal: normalizeGhostProposal,
            validateGhostProposal: validateGhostProposal,
            ownGhostProposal: ownGhostProposal,
            ghostWidgetOverlay: ghostWidgetOverlay,
            applyGhostProposalAsParticipant: applyGhostProposalAsParticipant,
            dispatchGhostAsHost: dispatchGhostAsHost,
            forwardGhostStateToMcp: forwardGhostStateToMcp,
            flushGhostStatesToMcp: flushGhostStatesToMcp,
            sendGhostState: sendGhostState,
            toggleGhostReason: toggleGhostReason,
            confirmGhost: confirmGhost, dismissGhost: dismissGhost,
            ghostPanelHtml: ghostPanelHtml,
            updateGhostPanel: updateGhostPanel,
            registerProposedTopic: registerProposedTopic,
            proposedTopicRecord: proposedTopicRecord,
            reviewDeck: reviewDeck, displayedTopicId: displayedTopicId,
            setLocalReview: setLocalReview,
            stepLocalReview: stepLocalReview, noteLiveFocus: noteLiveFocus,
            reviewNavHtml: reviewNavHtml,
            proposedTopicPanelHtml: proposedTopicPanelHtml,
            promoteCurrentProposedTopic: promoteCurrentProposedTopic,
            vetoCurrentProposedTopic: vetoCurrentProposedTopic,
            ghostProtocol: ghostProtocol,
            facilitatorPreparationText: facilitatorPreparationText,
            facilitatorLiveRulesText: facilitatorLiveRulesText,
            facilitatorReferenceText: facilitatorReferenceText,
            developmentExportText: developmentExportText,
            reasonHighlightProtocol: reasonHighlightProtocol,
            taxoPolemicsProtocol: taxoPolemicsProtocol,
            mandatoryTopicSyncProtocol: mandatoryTopicSyncProtocol,
            FACILITATOR_MODES: FACILITATOR_MODES,
            normalizeFacilitatorMode: normalizeFacilitatorMode,
            storedFacilitatorMode: storedFacilitatorMode,
            defaultFacilitatorMode: defaultFacilitatorMode,
            currentFacilitatorMode: currentFacilitatorMode,
            PRESENTATION_LEVELS: PRESENTATION_LEVELS,
            currentPresentationLevel: currentPresentationLevel,
            presentationLevelText: presentationLevelText,
            setPresentationLevel: setPresentationLevel,
            facilitatorModeText: facilitatorModeText,
            SCRIBE_FORMS: SCRIBE_FORMS,
            currentScribeForm: currentScribeForm,
            setScribeForm: setScribeForm, setterEnabled: setterEnabled,
            setSetterEnabled: setSetterEnabled, CARRY_MODES: CARRY_MODES,
            carryLabels: carryLabels, currentCarry: currentCarry,
            carrySwitchHtml: carrySwitchHtml, setCarry: setCarry,
            sessionZeroDiscussionText: sessionZeroDiscussionText,
            agendaPreviewHtml: agendaPreviewHtml,
            facilitatorModeHtml: facilitatorModeHtml,
            setFacilitatorMode: setFacilitatorMode
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
