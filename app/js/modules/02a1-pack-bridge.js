        /* ============================================================
           A2 pack bridge (2026-12-06): the Scribe panel/prompts
           (05b/05b2) and the importer pipeline (06b/06c*) ship as
           lazy packs (data-scribe.js / data-importers.js) instead of
           inside data-bootstrap.js. Their fragments share this IIFE's
           locals, so a pack cannot run as a standalone script: the
           pack file hands sxRegisterPack a function whose body is
           the fragments; the registrar (02h1) runs it with a scope
           object whose accessors forward to these IIFE locals, so
           no eval (and no CSP unsafe-eval) is involved. Names core code references are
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
        var scribeLengthDisplay = "~5", scribeLengthUnit = "paragraphs", scribeDetailLevel = "balanced", scribeRigor = 4;
        var scribeOperation = "cross", scribeGuideBriefText = "", scribeGuideBriefOrigin = "";
        var scribeEncounterHandoff = null, scribePrivateScope = null;
        var Gk = null, Xk = {}, ktPage = 0;
        /* yx stub until the importer pack registers the real ProfileIO:
           errorMessage works immediately (core failure paths call it
           synchronously); serialize/parse/merge throw a named error
           instead of failing on the sentinel, and every core caller
           awaits sxLoadImporters() first (see 05c/06a/06d3/06e). */
        var yx = {
            __sxPackStub: true,
            errorMessage: function(e, fallback) {
                return (e && "string" == typeof e.message ? e.message.trim() : "") || fallback || "Profile import failed.";
            },
            serialize: function() { throw new Error("Profile serializer is still loading — try again in a moment."); },
            parse: function() { throw new Error("Profile parser is still loading — try again in a moment."); },
            merge: function() { throw new Error("Profile importer is still loading — try again in a moment."); }
        };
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
        /* Option B (2026-12-07): 05d* scene-setter parts ride in the
           Scribe pack, so its core-referenced names are predeclared
           here too. Core Setter entry points gate on sxLoadScribe()
           before touching them; these stubs are only a safety net for
           a path that reaches one sooner (load-and-reinvoke, never a
           synchronous value read against an unloaded pack). */
        var sxSceneCastPrefs = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSceneCastPrefs; });
        var sxSceneNegotiationData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSceneNegotiationData; });
        var sxListItemMarkup = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxListItemMarkup; });
        var sxWriterStamp = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxWriterStamp; });
        var sxCompareSettingsBlockHtml = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxCompareSettingsBlockHtml; });
        var playGuidePromptText = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return playGuidePromptText; });
        var setterParticipantIds = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return setterParticipantIds; });
        var sxSetterModerationData = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSetterModerationData; });
        var sxSetterModerationPanelHtml = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSetterModerationPanelHtml; });
        var sxStoreSceneGuide = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxStoreSceneGuide; });
        var sxSkinDownloadPrefix = sxPackStub(function() { return window.SX.sxLoadScribe(); }, function() { return sxSkinDownloadPrefix; });
        var sxSerializeExportPayload = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxSerializeExportPayload; });
        var sxSerializeCardPayload = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxSerializeCardPayload; });
        var sxMergeAsProfile = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxMergeAsProfile; });
        var sxMergeAsShared = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxMergeAsShared; });
        var sxChoiceButtonMarkup = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxChoiceButtonMarkup; });
        var sxWriteTestProgress = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxWriteTestProgress; });
        var sxOpenResultConverter = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxOpenResultConverter; });
        var sxInflatePngProfile = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxInflatePngProfile; });
        var sxOpenQrCamera = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxOpenQrCamera; });
        var sxImportSelectedFile = sxPackStub(function() { return window.SX.sxLoadImporters(); }, function() { return sxImportSelectedFile; });
        var sxInstallHypermapLaunchConsumer = function() {};
        /* Surface packs (2026-12-22): deknotter cascade + export
           renderers/codec ride the same bridge. Talk needs no
           stubs (window.SX property reads only). Serializers
           stayed core (05cb0): local save and the importer
           serialize synchronously, so they never stub. */
        var sxShareLinkToken = "";
        var dkRunCascade = sxPackStub(function() { return window.SX.sxLoadDeknotter(); }, function() { return dkRunCascade; });
        var qrEncode = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return qrEncode; });
        var sxBlobToDataUrl = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxBlobToDataUrl; });
        var sxDecodeBase45 = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxDecodeBase45; });
        var sxDecodeQrProfile = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxDecodeQrProfile; });
        var sxDrawMapPdfBlob = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxDrawMapPdfBlob; });
        var sxExportFileNames = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportFileNames; });
        var sxExportLiveMapSvg = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportLiveMapSvg; });
        var sxExportProfileHypermap = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportProfileHypermap; });
        var sxExportProfileQrSheet = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportProfileQrSheet; });
        var sxExportSyncCardPages = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportSyncCardPages; });
        var sxExportVisibleMapPdf = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportVisibleMapPdf; });
        var sxExportVisibleMapPng = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxExportVisibleMapPng; });
        var sxLoadImageSrc = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxLoadImageSrc; });
        var sxRenderSingleQr = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxRenderSingleQr; });
        var sxShareEnvelope = sxPackStub(function() { return window.SX.sxLoadExport(); }, function() { return sxShareEnvelope; });
        /* sxImportShareHash is called unconditionally at boot
           (setTimeout) and on every hashchange, so a plain
           load-and-reinvoke stub would download the export pack
           on every boot. No-op unless the fragment actually
           carries a share token; the loader also loads export
           on #share= intent, and the real function dedups on
           sxShareLinkToken, so a queued double-invoke is safe. */
        var sxImportShareHash = function() {
            if (!/(?:^#|&)share=/.test(String(location.hash || ""))) return;
            return window.SX.sxLoadExport().then(function() {
                if (sxImportShareHash && sxImportShareHash.__sxPackStub !== true
                        && typeof sxImportShareHash === "function")
                    return sxImportShareHash();
                throw new Error("export pack failed to register");
            });
        };
        sxImportShareHash.__sxPackStub = true;
        /* The registrar itself lives in 02h1-pack-registrar.js, inside
           the inner IIFE where the pack fragments originally sat;
           this outer scope cannot see inner locals (migrateNodeKey
           and friends), so the scope object is built there. */
        /* Encrypted profile files (Jason, 2026-12-19): every exported
           profile payload — .CapadesIO file, PNG/PDF/SVG embedded
           payload, Discord-shared copy — is AES-GCM encrypted, so
           opening the file in a text editor shows ciphertext, not
           ratings/name/contact. The key is app-held so import stays
           the same taps (no password, no recipient key needed for a
           plain file); that means this protects the file at rest and
           from casual reading, and lets the app enforce a view-until
           window — it is not secrecy from someone running the app
           itself, which must be able to read what it imports. The
           privacy page states this plainly. Legacy plaintext exports
           still import. */
        var sxProfileFileKeyPromise = null;
        function sxProfileFileKey() {
            if (!sxProfileFileKeyPromise) {
                sxProfileFileKeyPromise = crypto.subtle.digest("SHA-256",
                    new TextEncoder().encode("capades-encrypted-profile-v1"))
                    .then(function (h) {
                        return crypto.subtle.importKey("raw", h,
                            { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
                    });
            }
            return sxProfileFileKeyPromise;
        }
        function sxB64FromBytes(bytes) {
            var s = "";
            for (var i = 0; i < bytes.length; i += 0x8000)
                s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
            return btoa(s);
        }
        function sxBytesFromB64(text) {
            var bin = atob(String(text || "")), out = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
            return out;
        }
        function sxIsEncryptedProfile(value) {
            return !!(value && "object" == typeof value
                && "capades-encrypted-profile" === value.app
                && "encrypted-profile" === value.kind
                && "string" == typeof value.ciphertext
                && "string" == typeof value.iv);
        }
        /* opts.viewUntil: ms epoch after which the app refuses to
           open this copy. Carried inside the authenticated envelope
           header (AAD), so editing it breaks decryption. */
        async function sxEncryptProfilePayload(payload, opts) {
            opts = opts || {};
            var viewUntil = Number(opts.viewUntil) > 0 ? Math.round(Number(opts.viewUntil)) : 0;
            var skin = String(opts.skin || (payload && payload.skin) || "").toLowerCase();
            var header = { app: "capades-encrypted-profile", version: 1,
                kind: "encrypted-profile", alg: "AES-GCM",
                skin: skin, viewUntil: viewUntil || undefined,
                exportedAt: new Date().toISOString() };
            var iv = crypto.getRandomValues(new Uint8Array(12));
            var key = await sxProfileFileKey();
            var ct = await crypto.subtle.encrypt(
                { name: "AES-GCM", iv: iv,
                  additionalData: new TextEncoder().encode(JSON.stringify(header)) },
                key, new TextEncoder().encode(JSON.stringify(payload)));
            return Object.assign({}, header, {
                iv: sxB64FromBytes(iv),
                ciphertext: sxB64FromBytes(new Uint8Array(ct)) });
        }
        async function sxDecryptProfilePayload(envelope) {
            if (!sxIsEncryptedProfile(envelope))
                throw new Error("That encrypted profile file is damaged or incomplete.");
            var viewUntil = Number(envelope.viewUntil) || 0;
            if (viewUntil && Date.now() > viewUntil)
                throw new Error("This shared profile's view window has expired (it was viewable until "
                    + new Date(viewUntil).toLocaleString()
                    + "), so the app will not open this copy. Ask its owner for a fresh share.");
            var header = { app: envelope.app, version: envelope.version,
                kind: envelope.kind, alg: envelope.alg,
                skin: envelope.skin || "", viewUntil: viewUntil || undefined,
                exportedAt: envelope.exportedAt };
            var key = await sxProfileFileKey();
            var pt;
            try {
                pt = await crypto.subtle.decrypt(
                    { name: "AES-GCM", iv: sxBytesFromB64(envelope.iv),
                      additionalData: new TextEncoder().encode(JSON.stringify(header)) },
                    key, sxBytesFromB64(envelope.ciphertext));
            } catch (e) {
                throw new Error("That encrypted profile file is damaged, or its view window was tampered with — nothing was imported.");
            }
            return JSON.parse(new TextDecoder().decode(pt));
        }
        /* Decrypt when encrypted, pass legacy plaintext through. */
        async function sxMaybeDecryptProfile(value) {
            return sxIsEncryptedProfile(value)
                ? sxDecryptProfilePayload(value) : value;
        }
        window.SX.sxProfileCrypto = {
            isEncrypted: sxIsEncryptedProfile,
            encrypt: sxEncryptProfilePayload,
            decrypt: sxDecryptProfilePayload,
            maybeDecrypt: sxMaybeDecryptProfile
        };
