        /* ============================================================
           A2 pack bridge (2026-12-06): the Scribe panel/prompts
           (05b/05b2) and the importer pipeline (06b/06c*) ship as
           lazy packs (data-scribe.js / data-importers.js) instead of
           inside data-bootstrap.js. Their fragments share this IIFE's
           locals, so a pack cannot run as a standalone script: the
           pack file hands its source to sxRegisterPack below, whose
           direct eval runs it in this scope, exactly where the
           fragments used to sit. Names core code references are
           predeclared here; the pack's declarations are rewritten by
           build-bundle.py into assignments to these vars (state
           initializers are sentinel-guarded so a late pack load never
           clobbers state core already set). Shared functions start
           as load-and-reinvoke stubs so a first click that reaches
           one before its pack arrives still lands.
           ============================================================ */
        var __sxPackUnset = { sxPackUnset: true };
        /* State defaults match the pack fragments' own initializers, so
           core reads before a pack loads see the same values they always
           did; the sentinel guard in the pack transform then preserves
           anything core set in the meantime. */
        var Oc = e.byId("scribeDialog"), Bc = e.byId("scribeChoiceDialog"), jc = e.byId("novelAiDialog");
        var scribeLeadId = null, scribePartnerId = null, scribeCastIds = [];
        var sxNovelAiFields = null, scribeMode = "porn", scribeTarget = "grok";
        var scribePromptCache = "", scribeLengthValue = "5", scribeRequestText = "";
        var scribeOperation = "cross", scribeGuideBriefText = "", scribeGuideBriefOrigin = "";
        var scribeEncounterHandoff = null, scribePrivateScope = null;
        var Gk = null, Xk = {}, ktPage = 0, yx = __sxPackUnset;
        function sxPackStub(loadFn, getReal) {
            var stub = function() {
                var args = arguments, self = this;
                return loadFn().then(function() {
                    var real = getReal();
                    if (!real || real === stub) throw new Error("pack failed to register");
                    return real.apply(self, args);
                });
            };
            return stub;
        }
        var sxScribeIsDiscussion = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxScribeIsDiscussion; });
        var sxSetterIsModeration = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSetterIsModeration; });
        var sxCastNameText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxCastNameText; });
        var sxPronounText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxPronounText; });
        var sxSingleProfileData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSingleProfileData; });
        var sxCastMatchData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxCastMatchData; });
        var sxMultiMatchData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxMultiMatchData; });
        var sxHardLimitLines = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxHardLimitLines; });
        var sxResolveScribeMode = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxResolveScribeMode; });
        var sxOperationExpectationText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxOperationExpectationText; });
        var sxSyncCounterpointField = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSyncCounterpointField; });
        var sxScribeMatchData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxScribeMatchData; });
        var setterPhaseSection = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return setterPhaseSection; });
        /* Boot-time wiring calls must not pull a pack in: the pack
           wires itself when it loads (05b self-wire, 06c self-install),
           so the pre-load stub is a no-op. */
        var sxWirePhaseToggles = function() {};
        var setterDetailsSection = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return setterDetailsSection; });
        var sxBuildScribePrompt = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxBuildScribePrompt; });
        var sxPrepScribeDialog = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxPrepScribeDialog; });
        var sxRatingProseText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxRatingProseText; });
        var sxGuideBriefText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxGuideBriefText; });
        var unitWord = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return unitWord; });
        var sxEncounterMatchData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxEncounterMatchData; });
        var sxEncounterPlan = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxEncounterPlan; });
        var sxEncounterTopicText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxEncounterTopicText; });
        var sxMinusMatchData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxMinusMatchData; });
        var sxTopicResearchText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxTopicResearchText; });
        var sxPrivateEncounterNotes = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxPrivateEncounterNotes; });
        var sxPersonalNoteText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxPersonalNoteText; });
        var sxIndabaOverlay = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxIndabaOverlay; });
        var sxSerializeExportPayload = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxSerializeExportPayload; });
        var sxSerializeCardPayload = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxSerializeCardPayload; });
        var sxMergeAsProfile = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxMergeAsProfile; });
        var sxMergeAsShared = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxMergeAsShared; });
        var sxChoiceButtonMarkup = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxChoiceButtonMarkup; });
        var sxWriteTestProgress = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxWriteTestProgress; });
        var sxOpenResultConverter = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxOpenResultConverter; });
        var sxInflatePngProfile = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxInflatePngProfile; });
        var sxOpenQrCamera = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxOpenQrCamera; });
        var sxInstallHypermapLaunchConsumer = function() {};
        /* The registrar itself lives in 02h1-pack-registrar.js, inside
           the inner IIFE where the pack fragments originally sat;
           this outer scope cannot see inner locals (migrateNodeKey
           and friends), so an eval from here would not resolve them. */
