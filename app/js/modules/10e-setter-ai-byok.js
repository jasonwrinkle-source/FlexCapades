// --------------------------------------------------------------------------
// Scene Setter AI Scene Guide Generator (BYOK - Bring Your Own Key)
// Mirrors Scribe's compact direct-to-AI treatment without audio narration.
// Uses shared helpers from 01b-ai-byok-core.js (window.SX.sxAiByokCore).
// --------------------------------------------------------------------------
window.SX.sxInit(function initSceneSetterAi() {
  var core = window.SX.sxAiByokCore;
  var keyInput = document.getElementById("setterGeminiKey");
  var saveKeyBtn = document.getElementById("setterSaveKeyBtn");
  var clearKeyBtn = document.getElementById("setterClearKeyBtn");
  var keyStatus = document.getElementById("setterKeyStatus");
  var genGuideBtn = document.getElementById("setterGeneratePlayGuideBtn");
  var stopGuideBtn = document.getElementById("setterStopPlayGuideBtn");
  var modelSelect = document.getElementById("setterGeminiModel");
  var guideContainer = document.getElementById("setterPlayGuideOutputContainer");
  var guideText = document.getElementById("setterPlayGuideText");
  var generatedEncounter = null;
  var guideStatus = document.getElementById("setterPlayGuideStatus");
  var copyGuideBtn = document.getElementById("setterCopyPlayGuideBtn");
  var downloadGuideBtn = document.getElementById("setterDownloadPlayGuideBtn");
  var sendToScribeBtn = document.getElementById("setterSendToScribeBtn");
  var providerSelect = document.getElementById("setterAiProvider");
  var getKeyLink = document.getElementById("setterGetKeyLink");
  var setterGenerateBtn = document.getElementById("setterGenerateBtn");
  var setterAiPanel = document.getElementById("setterAiPanel");

  function setterIsModeration() {
    return !!(window.SX.SX_SETTER && window.SX.SX_SETTER.genre === "moderation");
  }

  // E-sign is sex-only (Jason, 2026-11-29, item 64): the signature blocks,
  // "Mark conversation complete", and the per-profile scene-lock gate belong
  // to the Sex map. Other skins (Polis moderation, Dance, Quest, ...) never
  // show e-sign UI. The negotiation/story-guide generation itself stays
  // available wherever it is; only the e-signing + scene-lock gate is
  // sex-only. Unset skin counts as Sex (the default skin).
  function negGuideIsSexSkin() {
    return !window.SX.SX_ACTIVE_SKIN || window.SX.SX_ACTIVE_SKIN === "sexcapades";
  }

  var activeAbortController = null;

  function getActiveProvider() {
    return core.getActiveProvider(providerSelect);
  }

  function getStorageKey(provider) {
    return core.getStorageKey(provider);
  }

  function queryAvailableModels(apiKey, provider) {
    return core.queryAvailableModels(apiKey, provider);
  }

  function populateModelOptions(apiKey, provider) {
    return core.populateModelOptions(modelSelect, apiKey, provider, {
      preferredSecondGeminiModel: "gemini-3.8-flash"
    });
  }

  function updateKeyUI(hasKey) {
    core.updateKeyUI(keyStatus, getActiveProvider(), hasKey, "scene guide");
  }

  var keyCtx = {
    providerSelect: providerSelect,
    keyInput: keyInput,
    saveKeyBtn: saveKeyBtn,
    clearKeyBtn: clearKeyBtn,
    keyStatus: keyStatus,
    getKeyLink: getKeyLink,
    modelSelect: modelSelect,
    emptyNoun: "scene guide",
    modelOpts: { preferredSecondGeminiModel: "gemini-3.8-flash" },
    onStateChange: function() { setterSyncGenerateLabel(); negGuideRefreshKeyUILight(); }
  };

  function loadSavedKey() {
    core.loadSavedKey(keyCtx);
  }

  function setterAiSetupReady() {
    var prov = getActiveProvider();
    return Boolean(core.getStoredOrInputKey(keyInput, prov) || (typeof core.brokerHasKey === "function" && core.brokerHasKey(prov)));
  }

  function setterSyncGenerateLabel() {
    if (!setterGenerateBtn) return;
    if (!setterAiSetupReady()) {
      setterGenerateBtn.textContent = "Pick your AI";
      return;
    }
    var hasGuide = guideText && guideText.value && guideText.value.trim().length > 0;
    setterGenerateBtn.textContent = hasGuide ? "↻ Regenerate" : (setterIsModeration() ? "✨ Generate Scene Guide" : "✨ Generate Scene Guide");
  }
  window.SX.sxSetterSyncGenerateLabel = setterSyncGenerateLabel;
  setterSyncGenerateLabel();

  function setterOpenAiPanel() {
    if (setterAiPanel) {
      try { setterAiPanel.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:88", _); }
    }
    if (keyInput) keyInput.focus();
    setterSyncGenerateLabel();
  }

  core.bindKeyControls(keyCtx);
  loadSavedKey();
  // The app-wide AI key dialog is the only key form now; when it
  // saves or clears, refresh this panel's status line and models.
  window.addEventListener("sx-ai-key-changed", function() { loadSavedKey(); setterSyncGenerateLabel(); });

  if (copyGuideBtn) {
    copyGuideBtn.addEventListener("click", async function() {
      var text = (guideText ? guideText.value : "").trim();
      if (!text) return;
      await core.copyTextWithFeedback(text, guideText, copyGuideBtn, "Copy scene guide");
    });
  }

  if (downloadGuideBtn) {
    downloadGuideBtn.addEventListener("click", function() {
      var text = (guideText ? guideText.value : "").trim();
      if (!text) return;
      var diag = document.getElementById("negotiationDialog");
      var pStr = diag ? diag.dataset.participants || "" : "";
      var ids = pStr.split(",").filter(Boolean);
      var blob = new Blob([text + "\n"], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "Sexcapades-" + (ids.length ? ids.join("-") : "scene") + "-story-guide.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    });
  }

  if (sendToScribeBtn) {
    sendToScribeBtn.addEventListener("click", async function() {
      // Scene Setter -> Scribe: hand the guide to Scribe as an
      // optional creative brief (window.SX.sxSendGuideToScribe, core
      // bundle). The generated guide wins when present; otherwise
      // the stored negotiation guide / discussion agreement goes.
      // The text is copied - the Setter's own guide stays put.
      // Option B gate (2026-12-07): the Setter prompt builders ride
      // in the lazy Scribe pack. Only the moderation fallback below
      // needs one (sxPlayGuidePromptText); the generated-guide and
      // no-guide paths stay synchronous, and the bridge itself
      // queues behind the pack load when it has not landed yet.
      var text = (guideText ? guideText.value : "").trim();
      var origin = text ? (setterIsModeration() ? "Scene guide" : "Scene Guide") : "";
      if (!text) {
        var panel = document.getElementById("negotiationPanel");
        if (setterIsModeration()) await window.SX.sxLoadScribe().catch(function() {});
        text = setterIsModeration() ? (typeof window.SX.sxPlayGuidePromptText === "function" ? window.SX.sxPlayGuidePromptText() : "") : (panel && panel.dataset.negotiationGuide ? panel.dataset.negotiationGuide.trim() : "");
        origin = setterIsModeration() ? "Discussion agreement" : "Negotiation Guide";
      }
      if (!text) {
        if (guideStatus) guideStatus.textContent = "No guide to send yet — generate a guide first, then send it to Scribe.";
        return;
      }
      var ids = typeof window.SX.sxSetterParticipantIds === "function" ? window.SX.sxSetterParticipantIds() : [];
      if (!ids || !ids.length) {
        var diag = document.getElementById("negotiationDialog");
        var pStr = diag ? diag.dataset.participants || "" : "";
        ids = pStr.split(",").filter(Boolean);
      }
      // The brief's origin carries the Setter's operation, and the
      // bridge pre-selects the same operation in Scribe (Jason's
      // ruling, 2026-11-29): Setter designs under a lens, Scribe
      // authors under it by default.
      var encounter = setterIsModeration() ? ((guideText?.value.trim() && generatedEncounter) || (typeof window.SX.sxSetterEncounterPlan === "function" ? window.SX.sxSetterEncounterPlan() : null)) : null;
      if (encounter && (encounter.ids.length !== ids.length || encounter.ids.some(id => !ids.includes(id)))) {
        alert("This guide belongs to another cast. Generate a new guide before sending it."); return;
      }
      var setterOp = typeof window.SX.sxSetterOperation === "function" ? window.SX.sxSetterOperation() : "";
      if (encounter) setterOp = encounter.operation;
      var setterOpName = { cross: "Communion", straight: "Common ground", minus: "Circle Minus", full_arc: "Full arc" }[setterOp] || "";
      if (setterOpName) origin = origin + " · " + setterOpName;
      var setterDetails = String((document.getElementById("setterDetails") && document.getElementById("setterDetails").value) || "").trim();
      if (typeof window.SX.sxSendGuideToScribe !== "function" || !window.SX.sxSendGuideToScribe(ids, text, origin, setterOp, encounter, setterDetails)) {
        if (guideStatus) guideStatus.textContent = "Could not open Scribe with this guide.";
        return;
      }
      if (guideStatus) guideStatus.textContent = "Guide sent to Scribe as its creative brief — the guide itself stays here, unchanged.";
    });
  }

  if (stopGuideBtn) {
    stopGuideBtn.addEventListener("click", function() {
      if (activeAbortController) {
        activeAbortController.abort();
        activeAbortController = null;
        if (guideStatus) guideStatus.textContent = "Generation cancelled.";
        if (genGuideBtn) genGuideBtn.disabled = false;
        stopGuideBtn.hidden = true;
      }
    });
  }

  if (genGuideBtn) {
    genGuideBtn.addEventListener("click", async function() {
      await window.SX.sxLoadScribe().catch(function() {});
      var ids = typeof window.SX.sxSetterParticipantIds === "function" ? window.SX.sxSetterParticipantIds() : [];
      if (!ids || ids.length < 1) {
        var diag = document.getElementById("negotiationDialog");
        var pStr = diag ? diag.dataset.participants || "" : "";
        ids = pStr.split(",").filter(Boolean);
      }

      var prompt = typeof window.SX.sxPlayGuidePromptText === "function" ? window.SX.sxPlayGuidePromptText() : "";
      if (!prompt) {
        var panel = document.getElementById("negotiationPanel");
        if (panel && panel.dataset.playGuide) prompt = panel.dataset.playGuide;
      }
      // A talk about the map legitimately has no participants — the
      // prompt is the stored outline, not a personal guide — so the
      // "select a profile" requirement does not apply there. The
      // archetype voices are the talk's voices, not missing people.
      var isMapTalkGenerate = typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive();
      if (!prompt || (!isMapTalkGenerate && (!ids || ids.length < 1))) {
        alert("Please select at least one profile in Scene Setter first.");
        return;
      }

      var prov = getActiveProvider();
      var apiKey = await core.resolveApiKey(keyInput, prov);
      if (!apiKey) await core.sxBrokerStatus();
      if (!apiKey && !core.brokerHasKey(prov)) {
        alert("No " + (core.getProviderDisplayName(prov)) + " API key saved yet. Use Manage AI key to set one up — one key works app-wide.");
        if (keyInput) keyInput.focus();
        return;
      }

      var model = (modelSelect ? modelSelect.value : "") || (core.defaultModelFor(prov));

      if (guideContainer) guideContainer.hidden = false;
      if (guideText) guideText.value = "";
      if (guideStatus) guideStatus.textContent = "Connecting to " + prov.toUpperCase() + " (" + model + ")…";
      if (genGuideBtn) genGuideBtn.disabled = true;
      if (stopGuideBtn) stopGuideBtn.hidden = false;

      try {
        guideContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:173", _); }

      var stopwatch = core.startStopwatch(guideStatus, "setterStopwatch", "setterStopwatchTime");
      activeAbortController = new AbortController();

      var fetchTimer = setTimeout(function() {
        if (activeAbortController) {
          activeAbortController.abort();
          if (guideStatus) guideStatus.textContent = "Request timed out after 120 seconds.";
        }
      }, 120000);

      // Zero-profile (2026-12-07, reworked): a talk about the map
      // has ground rules and never a negotiation checklist, so the
      // ground-rules wording applies — a discussion plan on any skin,
      // and a play guide too (its "checklist" is the ground rules).
      // A play guide on an activity skin keeps the
      // intimacy-coordinator system prompt (it is a play guide); a
      // discussion plan takes the moderator prompt.
      var isMapTalkGen = typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive();
      var mapTalkGenKind = isMapTalkGen && window.SX.sxMapTalkContext ? window.SX.sxMapTalkContext.kind : "";
      var isMod = setterIsModeration() || (isMapTalkGen && mapTalkGenKind !== "play");
      generatedEncounter = isMod && typeof window.SX.sxSetterEncounterPlan === "function" ? window.SX.sxSetterEncounterPlan() : null;
      var fullPrompt = prompt + ((isMod || isMapTalkGen)
        ? "\n\nWrite the complete, timed scene guide now in the EXACT required format specified above, adhering strictly to all ground rules and timecodes."
        : "\n\nWrite the complete, timed scene guide now in the EXACT required format specified above, adhering strictly to all checklist agreements and timecodes.");
      var systemPrompt = isMod
        ? "You are an expert discussion moderator who creates structured, balanced, moderated scene guides."
        : "You are an expert intimacy and scene coordinator who creates structured, consensual, boundaried BDSM and intimacy scene guides.";

      var chunkHandler = core.createStreamChunkHandler({
        textEl: guideText,
        statusEl: guideStatus,
        streamingPrefix: function() { return isMod ? "Streaming scene guide (" : "Streaming scene guide ("; }
      });

      try {
        var result = await core.streamTextGeneration({
          provider: prov,
          apiKey: apiKey,
          model: model,
          systemPrompt: systemPrompt,
          fullPrompt: fullPrompt,
          temperature: 0.7,
          useGeminiSystemInstruction: false,
          signal: activeAbortController.signal,
          statusEl: guideStatus,
          logPrefix: "Scene Setter",
          writingPrefix: isMod ? "Writing scene guide with " : "Writing scene guide with ",
          emptyErrorMsg: "Failed to generate scene guide across available models.",
          onStreamChunk: chunkHandler.onStreamChunk,
          onClearTimeout: function() { clearTimeout(fetchTimer); }
        });

        var totalText = chunkHandler.state.totalText || result.totalText || "";
        // Zero-profile (2026-12-07, reworked): the generated
        // outline is the talk's outline — record it on the selection
        // so the Steward and the Sentinel read this session's
        // outline, never a stale personal guide left in the
        // textarea.
        if (totalText && isMapTalkGen && window.SX.sxMapTalkContext) {
          window.SX.sxMapTalkContext.outline = totalText;
        }
        if (guideText && !guideText.value) {
          guideText.value = totalText;
          guideText.scrollTop = guideText.scrollHeight;
        }

        var finalElapsedSec = stopwatch.stop();
        var wordCount = (totalText.trim().match(/\S+/g) || []).length;
        if (guideStatus) {
          guideStatus.textContent = "Complete! (" + wordCount + " words in " + finalElapsedSec + "s via " + (core.getProviderDisplayName(prov)) + ")";
        }
      } catch (err) {
        stopwatch.stop();
        if (err.name === "AbortError") {
          if (guideStatus) guideStatus.textContent = "Generation stopped by user.";
        } else {
          console.error("[Scene Setter AI Error]", err);
          if (guideStatus) guideStatus.textContent = "Error: " + (err.message || "Failed to generate scene guide.");
        }
      } finally {
        clearTimeout(fetchTimer);
        activeAbortController = null;
        if (genGuideBtn) genGuideBtn.disabled = false;
        if (stopGuideBtn) stopGuideBtn.hidden = true;
        setterSyncGenerateLabel();
      }
    });
  }

  if (setterGenerateBtn) {
    setterGenerateBtn.addEventListener("click", function() {
      if (!setterAiSetupReady()) {
        setterOpenAiPanel();
        return;
      }
      if (genGuideBtn && !genGuideBtn.disabled) genGuideBtn.click();
    });
    setterGenerateBtn.addEventListener("dblclick", function() {
      if (setterAiSetupReady() && genGuideBtn && !genGuideBtn.disabled) genGuideBtn.click();
    });
  }

  if (keyInput) keyInput.addEventListener("input", setterSyncGenerateLabel);
  if (guideText) guideText.addEventListener("input", setterSyncGenerateLabel);
  if (saveKeyBtn) saveKeyBtn.addEventListener("click", function() { setTimeout(setterSyncGenerateLabel, 0); });
  if (clearKeyBtn) clearKeyBtn.addEventListener("click", function() { setTimeout(setterSyncGenerateLabel, 0); });
  if (providerSelect) providerSelect.addEventListener("change", setterSyncGenerateLabel);
  setterSyncGenerateLabel();

  // --------------------------------------------------------------------------
  // Scene Guide Playback Linking (Scene Setter <-> Scene Sentinel)
  // --------------------------------------------------------------------------
  function handleSetterPlayToggle() {
    var st = typeof window.SX.sxGetGuidePlayState === "function" ? window.SX.sxGetGuidePlayState() : null;
    if (st && st.on) {
      if (typeof window.SX.sxToggleGuidePlay === "function") {
        window.SX.sxToggleGuidePlay();
      }
      return;
    }

    // Agreement/signature gate — PER-PROFILE (Jason, 2026-11-28, RULING): the
    // scene does not play until EACH participant has e-signed ONE OR THE
    // OTHER form — the written guide or the conversation record.
    // Moderation plans are discussions, not scenes, so the gate applies
    // to play (Sex) only. It does not block generating, copying, or
    // downloading — only playback. E-sign is sex-only (Jason, 2026-11-29,
    // item 64): other skins never gate playback on signatures.
    if (negGuideIsSexSkin() && !setterIsModeration() && typeof negGuideSceneUnlockState === "function") {
      var gate = negGuideSceneUnlockState();
      if (!gate.unlocked) {
        var signedNames = gate.perProfile.filter(function(p) { return p.signed; }).map(function(p) {
          var formLabel = p.form === "both" ? "both forms" : (p.form === "guide" ? "written guide" : "conversation record");
          return p.name + " (" + formLabel + ")";
        });
        var msg = "Before the scene plays, each participant must e-sign one of the two forms — the written guide or the conversation record. Still to sign: " + gate.missing.map(function(p) { return p.name; }).join(", ") + ". They can sign either form.";
        if (signedNames.length) msg += " Already signed: " + signedNames.join(", ") + ".";
        alert(msg);
        return;
      }
    }

    var text = (guideText ? guideText.value : "").trim();
    if (!text && st && st.queuedText) {
      text = st.queuedText.trim();
      if (guideText) guideText.value = text;
    }
    if (!text) {
      if (!setterAiSetupReady()) {
        setterOpenAiPanel();
      }
      alert("Please generate or paste a scene guide first before starting playback.");
      return;
    }

    if (guideContainer) guideContainer.hidden = false;
    if (typeof window.SX.sxQueueAndPlayGuide === "function") {
      var ok = window.SX.sxQueueAndPlayGuide(text, true);
      if (!ok) {
        alert("Could not parse timed activities from scene guide. Ensure the guide contains timecodes like [00:00-05:00].");
        return;
      }
    }
  }

  var setterPlayBtn = document.getElementById("setterPlayBtn");
  var playGuidePlayBtn = document.getElementById("setterPlayGuidePlayBtn");
  var openSentinelBtn = document.getElementById("setterOpenSentinelBtn");

  if (setterPlayBtn) setterPlayBtn.addEventListener("click", handleSetterPlayToggle);
  if (playGuidePlayBtn) playGuidePlayBtn.addEventListener("click", handleSetterPlayToggle);

  if (openSentinelBtn) {
    openSentinelBtn.addEventListener("click", function() {
      var diag = document.getElementById("negotiationDialog");
      if (diag && typeof diag.close === "function") {
        try { diag.close(); } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:332", _); }
      }
      if (typeof window.SX.sxOpenSentinel === "function") {
        window.SX.sxOpenSentinel();
      }
    });
  }

  function syncSentinelPlayStatus() {
    if (typeof window.SX.sxGetGuidePlayState !== "function") return;
    var st = window.SX.sxGetGuidePlayState();
    var sPlayBtn = document.getElementById("setterPlayBtn");
    var pgPlayBtn = document.getElementById("setterPlayGuidePlayBtn");
    var dot = document.getElementById("setterPlayDot");
    var live = document.getElementById("setterLivePlayStatus");

    // Conversation-complete detection: if the scene guide played
    // through in Sentinel, the e-signature opens (end of conversation).
    if (typeof negGuideCheckPlanPlayedThrough === "function") {
      try { negGuideCheckPlanPlayedThrough(st); } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:351", _); }
    }

    var mm = String(Math.floor(st.elapsedSec / 60)).padStart(2, "0");
    var ss = String(st.elapsedSec % 60).padStart(2, "0");
    var timeStr = mm + ":" + ss;

    if (st.on && !st.paused) {
      if (sPlayBtn) sPlayBtn.textContent = "⏸ Pause (" + timeStr + ")";
      if (pgPlayBtn) pgPlayBtn.textContent = "⏸ Pause Guide";
      if (negGuidePlayBtn) negGuidePlayBtn.textContent = "⏸ Pause Plan";
      if (dot) {
        dot.style.background = "#22c55e";
        dot.style.boxShadow = "0 0 8px #22c55e";
      }
      if (live) {
        var act = st.currentActivity ? (" • " + st.currentActivity) : "";
        var stepInfo = (st.stepIdx >= 0 && st.steps && st.steps.length) ? (" (Step " + (st.stepIdx + 1) + "/" + st.steps.length + ")") : "";
        live.textContent = (setterIsModeration() ? "Running " : "Playing ") + timeStr + act + stepInfo;
        live.style.color = "#4ade80";
      }
    } else if (st.on && st.paused) {
      if (sPlayBtn) sPlayBtn.textContent = "▶ Resume (" + timeStr + ")";
      if (pgPlayBtn) pgPlayBtn.textContent = "▶ Resume Guide";
      if (negGuidePlayBtn) negGuidePlayBtn.textContent = "▶ Resume Plan";
      if (dot) {
        dot.style.background = "#facc15";
        dot.style.boxShadow = "0 0 6px #facc15";
      }
      if (live) {
        live.textContent = "Paused at " + timeStr + (st.currentActivity ? (" • " + st.currentActivity) : "");
        live.style.color = "#facc15";
      }
    } else {
      if (sPlayBtn) sPlayBtn.textContent = setterIsModeration() ? "▶ Run" : "▶ Play";
      if (pgPlayBtn) pgPlayBtn.textContent = setterIsModeration() ? "▶ Run in Scene Sentinel" : "▶ Play in Scene Sentinel";
      if (negGuidePlayBtn) negGuidePlayBtn.textContent = setterIsModeration() ? "▶ Run in Scene Sentinel" : "▶ Play in Scene Sentinel";
      if (dot) {
        dot.style.background = "#64748b";
        dot.style.boxShadow = "none";
      }
      if (live) {
        live.textContent = setterIsModeration() ? "Scene Sentinel: Ready to run" : "Scene Sentinel: Ready to play";
        live.style.color = "#cbd5e1";
      }
    }

    // Signature-gate hint on the scene Play buttons (per-profile): name who
    // still needs to sign and which form each person signed, so the block
    // is never silent. Only when a written guide exists (no guide —
    // nothing to sign, no gate). Sex-only (item 64): other skins never
    // show the hint.
    try {
      if (typeof negGuideSceneUnlockState === "function" && negGuideIsSexSkin() && !setterIsModeration()) {
        var gateHint = negGuideSceneUnlockState();
        if (gateHint.names.length) {
          var signedHint = gateHint.perProfile.filter(function(p) { return p.signed; }).map(function(p) {
            var formLabel = p.form === "both" ? "both forms" : (p.form === "guide" ? "written guide" : "conversation record");
            return p.name + " (" + formLabel + ")";
          });
          var hint;
          if (gateHint.unlocked) {
            hint = "All participants have signed — scene unlocked. Signed: " + signedHint.join(", ") + ".";
          } else {
            hint = "Scene locked — still to sign (either form): " + gateHint.missing.map(function(p) { return p.name; }).join(", ") + ".";
            if (signedHint.length) hint += " Signed: " + signedHint.join(", ") + ".";
          }
          if (sPlayBtn) sPlayBtn.title = hint;
          if (pgPlayBtn) pgPlayBtn.title = hint;
        }
      }
    } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:421", _); }
  }

  setInterval(syncSentinelPlayStatus, 500);
  syncSentinelPlayStatus();

  // --------------------------------------------------------------------------
  // Negotiation Guide BYOK: scene guide + readable version (queue item 54)
  // Mirrors the scene guide BYOK panel, sharing the same saved API key
  // (same localStorage keys) and the same provider/model defaults.
  // Tone split (Jason, 2026-11-28): the written guide and the readable
  // version are the binding record - DRY AND PRECISE. The discussion
  // plan is the conversation - warm and playful is allowed there, the
  // pre-scene interview agenda - but its limits, safewords and stop
  // signals stay crisp and unambiguous.
  // --------------------------------------------------------------------------
  var negGuideKeyInput = document.getElementById("negGuideGeminiKey");
  var negGuideSaveKeyBtn = document.getElementById("negGuideSaveKeyBtn");
  var negGuideClearKeyBtn = document.getElementById("negGuideClearKeyBtn");
  var negGuideKeyStatus = document.getElementById("negGuideKeyStatus");
  var negGuideGenBtn = document.getElementById("negGuideGenerateBtn");
  var negGuideStopBtn = document.getElementById("negGuideStopBtn");
  var negGuideModelSelect = document.getElementById("negGuideGeminiModel");
  var negGuideContainer = document.getElementById("negGuideOutputContainer");
  var negGuideText = document.getElementById("negGuideOutputText");
  var negGuideStatus = document.getElementById("negGuideStatus");
  var negGuideCopyBtn = document.getElementById("negGuideCopyBtn");
  var negGuideCopyPromptBtn = document.getElementById("negGuideCopyPromptBtn");
  var negGuideDownloadBtn = document.getElementById("negGuideDownloadBtn");
  var negGuideDownloadPdfsBtn = document.getElementById("negGuideDownloadPdfsBtn");
  var negGuidePlayBtn = document.getElementById("negGuidePlayBtn");
  var negGuideProviderSelect = document.getElementById("negGuideAiProvider");
  var negGuideGetKeyLink = document.getElementById("negGuideGetKeyLink");
  var negGuideModePlanBtn = document.getElementById("negGuideModePlanBtn");
  var negGuideModeReadableBtn = document.getElementById("negGuideModeReadableBtn");
  var negGuideSigSection = document.getElementById("negGuideSignatureSection");
  var negGuidePlanSigSection = document.getElementById("negGuidePlanSignatureSection");

  var negGuideMode = "plan";
  var negGuideOutputs = { plan: "", readable: "" };
  var negGuideOutputKind = "";
  var negGuideAbortController = null;
  var negGuideLastSigNames = "";
  var negGuideLastGuideText = "";
  var negGuidePlanSigNames = "";
  var negGuideLastPlanText = "";
  var negGuideLastCompleteKey = "";
  var negGuideSigState = {};
  var negGuidePlanSigState = {};
  var negGuideSignedPlayGuideBaseline = "";
  var negGuideAmendments = [];
  var negGuideStewardNoticeText = "";

  function negGuideGetActiveProvider() {
    return core.getActiveProvider(negGuideProviderSelect);
  }
  function negGuideSetupReady() {
    var prov = negGuideGetActiveProvider();
    return Boolean(core.getStoredOrInputKey(negGuideKeyInput, prov) || (typeof core.brokerHasKey === "function" && core.brokerHasKey(prov)));
  }
  // Lightweight cross-panel key refresh (no model fetch): fill an empty
  // key input from storage and update the status line. Used so a key
  // saved in one panel shows as saved in the other without clobbering
  // a half-typed key or spamming the model list.
  function negGuideRefreshKeyUILight() {
    if (!negGuideKeyStatus) return;
    try {
      var prov = negGuideGetActiveProvider();
      var stored = localStorage.getItem(core.getStorageKey(prov)) || "";
      core.updateKeyUI(negGuideKeyStatus, prov, Boolean(stored), "scene guide");
    } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:487", _); }
  }
  function playRefreshKeyUILight() {
    if (!keyStatus) return;
    try {
      var prov = getActiveProvider();
      var stored = localStorage.getItem(core.getStorageKey(prov)) || "";
      core.updateKeyUI(keyStatus, prov, Boolean(stored), "scene guide");
    } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:496", _); }
  }
  function negGuideLoadSavedKey() {
    core.loadSavedKey(negGuideKeyCtx);
  }
  var negGuideKeyCtx = {
    providerSelect: negGuideProviderSelect,
    keyInput: negGuideKeyInput,
    saveKeyBtn: negGuideSaveKeyBtn,
    clearKeyBtn: negGuideClearKeyBtn,
    keyStatus: negGuideKeyStatus,
    getKeyLink: negGuideGetKeyLink,
    modelSelect: negGuideModelSelect,
    emptyNoun: "scene guide",
    modelOpts: { preferredSecondGeminiModel: "gemini-3.8-flash" },
    onStateChange: function() { negGuideSyncGenerateLabel(); playRefreshKeyUILight(); }
  };

  function negGuideSyncGenerateLabel() {
    if (!negGuideGenBtn) return;
    if (!negGuideSetupReady()) {
      negGuideGenBtn.textContent = "Pick your AI";
      return;
    }
    negGuideGenBtn.textContent = negGuideMode === "readable" ? "📄 Generate Readable Version with AI" : "✨ Generate Scene Guide with AI";
  }
  function negGuideSetMode(mode) {
    negGuideMode = (mode === "readable") ? "readable" : "plan";
    negGuideOutputKind = negGuideMode;
    if (negGuideModePlanBtn) {
      negGuideModePlanBtn.setAttribute("aria-pressed", negGuideMode === "plan" ? "true" : "false");
      if (negGuideModePlanBtn.classList) negGuideModePlanBtn.classList.toggle("primary", negGuideMode === "plan");
    }
    if (negGuideModeReadableBtn) {
      negGuideModeReadableBtn.setAttribute("aria-pressed", negGuideMode === "readable" ? "true" : "false");
      if (negGuideModeReadableBtn.classList) negGuideModeReadableBtn.classList.toggle("primary", negGuideMode === "readable");
    }
    if (negGuideText) {
      negGuideText.value = negGuideOutputs[negGuideMode] || "";
      negGuideText.scrollTop = negGuideText.scrollHeight;
    }
    if (negGuideContainer) negGuideContainer.hidden = !(negGuideOutputs[negGuideMode] && negGuideOutputs[negGuideMode].trim());
    if (negGuideStatus) {
      negGuideStatus.textContent = (negGuideOutputs[negGuideMode] && negGuideOutputs[negGuideMode].trim())
        ? ((negGuideMode === "readable" ? "Readable version" : "Scene guide") + " — shown above. Generate again to replace it.")
        : "Ready";
    }
    if (negGuidePlanSigSection) {
      // E-sign is sex-only (item 64): the conversation-record form never
      // unhides on another skin. A talk about the map has no real
      // signers, so it never unhides there either.
      var isMapTalkSig = typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive();
      negGuidePlanSigSection.hidden = !(negGuideIsSexSkin() && !isMapTalkSig && negGuideMode === "plan" && negGuideOutputs.plan && negGuideOutputs.plan.trim());
    }
    // Only the scene guide is timed and playable in Scene Sentinel;
    // the readable version has no timecodes.
    if (negGuidePlayBtn) negGuidePlayBtn.hidden = negGuideMode !== "plan";
    negGuideSyncGenerateLabel();
  }

  function negGuideParticipantIds() {
    var ids = typeof window.SX.sxSetterParticipantIds === "function" ? window.SX.sxSetterParticipantIds() : [];
    if (!ids || ids.length < 1) {
      var diag = document.getElementById("negotiationDialog");
      var pStr = diag ? diag.dataset.participants || "" : "";
      ids = pStr.split(",").filter(Boolean);
    }
    return ids || [];
  }
  function negGuideParticipantNames() {
    // 1) A hand-written or pasted guide may carry "Name + Name" on line 2.
    var panel = document.getElementById("negotiationPanel");
    var guide = panel ? (panel.dataset.negotiationGuide || "") : "";
    if (guide) {
      var lines = guide.split("\n");
      if (lines.length >= 2) {
        var first = (lines[0] || "").trim();
        if (first === "NEGOTIATION GUIDE" || first === "DISCUSSION AGREEMENT") {
          var parsed = lines[1].split(" + ").map(function(s) { return s.trim(); }).filter(Boolean);
          if (parsed.length) return parsed;
        }
      }
    }
    // 2) The export dialog writes the names into #negotiationProfiles.
    var profEl = document.getElementById("negotiationProfiles");
    if (profEl) {
      var profNames = (profEl.textContent || "").split(" + ").map(function(s) { return s.trim(); }).filter(Boolean);
      if (profNames.length) return profNames;
    }
    // 3) Resolve the participant ids to display names via the profile
    // store. The app-generated guide text carries no names at all, so a
    // real generated guide reaches the form only through this path.
    // (Item 65: without it the conversation-record form never renders,
    // because the plan refresh requires names.)
    try {
      var ids = negGuideParticipantIds();
      if (ids && ids.length) {
        var store = window.FlexcapadesStore;
        var named = ids.map(function(id) {
          var n = "";
          if (store && typeof store.getProfileName === "function") n = store.getProfileName(id) || "";
          return (n || "").trim();
        }).filter(Boolean);
        if (named.length) return named;
        return ids.map(function(id) { return String(id); });
      }
    } catch (_) { /* fall through */ }
    return [];
  }
  function negGuideSkinPrefix() {
    var key = String(window.SX.SX_ACTIVE_SKIN || "sexcapades");
    var base = key.replace(/capades$/, "");
    return base.charAt(0).toUpperCase() + base.slice(1) + "capades";
  }

  if (negGuideModePlanBtn) negGuideModePlanBtn.addEventListener("click", function() { negGuideSetMode("plan"); });
  if (negGuideModeReadableBtn) negGuideModeReadableBtn.addEventListener("click", function() { negGuideSetMode("readable"); });

  if (negGuideCopyBtn) {
    negGuideCopyBtn.addEventListener("click", async function() {
      var text = (negGuideText ? negGuideText.value : "").trim();
      if (!text) return;
      await core.copyTextWithFeedback(text, negGuideText, negGuideCopyBtn, "Copy");
    });
  }

  // Copy the story-guide prompt itself (2026-12-09, owner ruling):
  // the prompt Generate would send — plan mode is the discussion-plan
  // prompt, readable mode is the readable-version prompt — so the
  // owner can paste it into another program. Generate is untouched.
  if (negGuideCopyPromptBtn) {
    negGuideCopyPromptBtn.addEventListener("click", async function() {
      await window.SX.sxLoadScribe().catch(function() {});
      var kind = negGuideMode;
      var prompt = "";
      if (kind === "readable") {
        prompt = typeof window.SX.sxNegotiationReadablePromptText === "function" ? window.SX.sxNegotiationReadablePromptText() : "";
      } else {
        prompt = typeof window.SX.sxNegotiationDiscussionPlanPromptText === "function" ? window.SX.sxNegotiationDiscussionPlanPromptText() : "";
      }
      if (!prompt) {
        var panel = document.getElementById("negotiationPanel");
        if (panel && panel.dataset.negotiationGuide) prompt = panel.dataset.negotiationGuide;
      }
      if (!prompt) return;
      await core.copyTextWithFeedback(prompt, null, negGuideCopyPromptBtn, "Copy scene guide prompt");
    });
  }

  if (negGuideDownloadBtn) {
    negGuideDownloadBtn.addEventListener("click", function() {
      var text = (negGuideText ? negGuideText.value : "").trim();
      if (!text) return;
      var ids = negGuideParticipantIds();
      var suffix = negGuideOutputKind === "readable"
        ? (setterIsModeration() ? "readable-discussion-agreement" : "readable-negotiation-guide")
        : "story-guide";
      var blob = new Blob([text + "\n"], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = negGuideSkinPrefix() + "-" + (ids.length ? ids.join("-") : "scene") + "-" + suffix + ".txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    });
  }

  // "Download PDFs" (Jason, 2026-11-28): one ungated click downloads
  // both PDFs — the written guide and the conversation record — whether
  // or not everyone has signed. Never gated on signing; each PDF is
  // marked DRAFT when its document is not fully signed.
  if (negGuideDownloadPdfsBtn) {
    negGuideDownloadPdfsBtn.addEventListener("click", function() { negGuideDownloadBothPdfs(); });
  }

  // Scene guide playback (Jason, 2026-11-28): the timed discussion
  // plan plays in Scene Sentinel like a scene guide. Sentinel's parser
  // accepts any step name before the dash and CHECK-IN EVERY is
  // optional (defaults to the panel's 5-min pulse), so the play-side
  // plan needs no format change; the moderation side already carries
  // CHECK-IN EVERY. Only the plan mode is playable — the readable
  // version has no timecodes.
  function handleNegGuidePlayToggle() {
    var st = typeof window.SX.sxGetGuidePlayState === "function" ? window.SX.sxGetGuidePlayState() : null;
    if (st && st.on) {
      if (typeof window.SX.sxToggleGuidePlay === "function") {
        window.SX.sxToggleGuidePlay();
      }
      return;
    }
    if (negGuideMode !== "plan") {
      alert("Playback is for the scene guide. Switch to Scene guide mode first.");
      return;
    }
    var text = (negGuideText ? negGuideText.value : "").trim();
    if (!text) {
      alert("Please generate a scene guide first before starting playback.");
      return;
    }
    if (negGuideContainer) negGuideContainer.hidden = false;
    if (typeof window.SX.sxQueueAndPlayGuide === "function") {
      var ok = window.SX.sxQueueAndPlayGuide(text, true);
      if (!ok) {
        alert("Could not parse timed steps from the scene guide. Ensure the plan contains timecodes like [00:00-05:00].");
        return;
      }
    }
  }
  if (negGuidePlayBtn) negGuidePlayBtn.addEventListener("click", handleNegGuidePlayToggle);

  if (negGuideStopBtn) {
    negGuideStopBtn.addEventListener("click", function() {
      if (negGuideAbortController) {
        negGuideAbortController.abort();
        negGuideAbortController = null;
        if (negGuideStatus) negGuideStatus.textContent = "Generation cancelled.";
        if (negGuideGenBtn) negGuideGenBtn.disabled = false;
        negGuideStopBtn.hidden = true;
      }
    });
  }

  if (negGuideGenBtn) {
    negGuideGenBtn.addEventListener("click", async function() {
      await window.SX.sxLoadScribe().catch(function() {});
      var ids = negGuideParticipantIds();
      var kind = negGuideMode;
      var prompt = "";
      if (kind === "readable") {
        prompt = typeof window.SX.sxNegotiationReadablePromptText === "function" ? window.SX.sxNegotiationReadablePromptText() : "";
      } else {
        prompt = typeof window.SX.sxNegotiationDiscussionPlanPromptText === "function" ? window.SX.sxNegotiationDiscussionPlanPromptText() : "";
      }
      if (!prompt) {
        var panel = document.getElementById("negotiationPanel");
        if (panel && panel.dataset.negotiationGuide) prompt = panel.dataset.negotiationGuide;
      }
      if (!prompt || !ids || ids.length < 1) {
        alert("Please select at least one profile in Scene Setter first.");
        return;
      }
      var prov = negGuideGetActiveProvider();
      var apiKey = await core.resolveApiKey(negGuideKeyInput, prov);
      if (!apiKey) await core.sxBrokerStatus();
      if (!apiKey && !core.brokerHasKey(prov)) {
        if (negGuideStatus) negGuideStatus.textContent = "No API key saved yet — use Manage AI key (one key works app-wide).";
        if (negGuideKeyInput) negGuideKeyInput.focus();
        return;
      }
      var model = (negGuideModelSelect ? negGuideModelSelect.value : "") || (core.defaultModelFor(prov));
      var isMod = setterIsModeration();
      var kindLabel = kind === "readable" ? "readable version" : "scene guide";
      if (negGuideContainer) negGuideContainer.hidden = false;
      if (negGuideText) negGuideText.value = "";
      if (negGuideStatus) negGuideStatus.textContent = "Connecting to " + prov.toUpperCase() + " (" + model + ")…";
      if (negGuideGenBtn) negGuideGenBtn.disabled = true;
      if (negGuideStopBtn) negGuideStopBtn.hidden = false;
      // A fresh generation replaces the stored output and its signatures.
      negGuideOutputs[kind] = "";
      negGuideOutputKind = kind;
      if (kind === "plan" && negGuidePlanSigSection) {
        negGuidePlanSigSection.hidden = true;
        negGuidePlanSigSection.innerHTML = "";
        negGuidePlanSigNames = "";
        negGuidePlanSigState = {};
      }
      try { negGuideContainer.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:705", _); }
      var stopwatch = core.startStopwatch(negGuideStatus, "negGuideStopwatch", "negGuideStopwatchTime");
      negGuideAbortController = new AbortController();
      var fetchTimer = setTimeout(function() {
        if (negGuideAbortController) {
          negGuideAbortController.abort();
          if (negGuideStatus) negGuideStatus.textContent = "Request timed out after 120 seconds.";
        }
      }, 120000);
      var fullPrompt = prompt + (kind === "readable"
        ? "\n\nWrite the complete readable version now, dry and precise, faithful to the agreement above."
        : "\n\nWrite the complete, timed scene guide now in the EXACT required format specified above, adhering strictly to the agreement and its limits.");
      var systemPrompt = kind === "readable"
        ? "You are an expert at writing clear, precise, plain-language agreements. Write dry and precise: no playful or spicy language, no softening of limits, no invented terms."
        : (isMod
          ? "You are an expert discussion moderator who creates structured, balanced, moderated scene guides."
          : "You are an expert negotiation facilitator who writes warm, clear scene guides for a consensual negotiation conversation. Keep every limit, safeword, and stop signal crisp and unambiguous, exactly as agreed.");
      var chunkHandler = core.createStreamChunkHandler({
        textEl: negGuideText,
        statusEl: negGuideStatus,
        streamingPrefix: function() { return kind === "readable" ? "Streaming readable version (" : "Streaming scene guide ("; }
      });
      try {
        var result = await core.streamTextGeneration({
          provider: prov,
          apiKey: apiKey,
          model: model,
          systemPrompt: systemPrompt,
          fullPrompt: fullPrompt,
          temperature: 0.7,
          useGeminiSystemInstruction: false,
          signal: negGuideAbortController.signal,
          statusEl: negGuideStatus,
          logPrefix: "Negotiation Guide",
          writingPrefix: kind === "readable" ? "Writing readable version with " : "Writing scene guide with ",
          emptyErrorMsg: "Failed to generate " + kindLabel + " across available models.",
          onStreamChunk: chunkHandler.onStreamChunk,
          onClearTimeout: function() { clearTimeout(fetchTimer); }
        });
        var totalText = chunkHandler.state.totalText || result.totalText || "";
        if (negGuideText && !negGuideText.value) {
          negGuideText.value = totalText;
          negGuideText.scrollTop = negGuideText.scrollHeight;
        }
        negGuideOutputs[kind] = totalText;
        var finalElapsedSec = stopwatch.stop();
        var wordCount = (totalText.trim().match(/\S+/g) || []).length;
        if (negGuideStatus) {
          negGuideStatus.textContent = "Complete! (" + wordCount + " words in " + finalElapsedSec + "s via " + (core.getProviderDisplayName(prov)) + ")";
        }
        if (kind === "plan") refreshNegGuidePlanSignatures();
      } catch (err) {
        stopwatch.stop();
        if (err.name === "AbortError") {
          if (negGuideStatus) negGuideStatus.textContent = "Generation stopped by user.";
        } else {
          console.error("[Negotiation Guide AI Error]", err);
          if (negGuideStatus) negGuideStatus.textContent = "Error: " + (err.message || ("Failed to generate " + kindLabel + "."));
        }
      } finally {
        clearTimeout(fetchTimer);
        negGuideAbortController = null;
        if (negGuideGenBtn) negGuideGenBtn.disabled = false;
        if (negGuideStopBtn) negGuideStopBtn.hidden = true;
        negGuideSyncGenerateLabel();
      }
    });
  }

  if (negGuideKeyInput) negGuideKeyInput.addEventListener("input", negGuideSyncGenerateLabel);
  if (negGuideText) negGuideText.addEventListener("input", function() {
    if (negGuideOutputKind) negGuideOutputs[negGuideOutputKind] = negGuideText.value;
    // Editing the scene guide text voids its signatures and its
    // conversation completion (the text the signatures covered changed).
    if (negGuideOutputKind === "plan" && negGuideText.value !== negGuideLastPlanText) {
      Object.keys(negGuidePlanSigState).forEach(function(n) { delete negGuidePlanSigState[n]; });
      refreshNegGuidePlanSignatures();
    }
    negGuideSyncGenerateLabel();
  });
  if (negGuideSaveKeyBtn) negGuideSaveKeyBtn.addEventListener("click", function() { setTimeout(negGuideSyncGenerateLabel, 0); });
  if (negGuideClearKeyBtn) negGuideClearKeyBtn.addEventListener("click", function() { setTimeout(negGuideSyncGenerateLabel, 0); });
  if (negGuideProviderSelect) negGuideProviderSelect.addEventListener("change", negGuideSyncGenerateLabel);

  // --------------------------------------------------------------------------
  // E-signature forms (queue item 54): a typed-name signature per
  // participant, with a date. The signed text is the dry, precise
  // written guide — nothing signed is warmed up. The form records
  // agreement; it does not assert legal enforceability. A signature
  // applies to the exact text that was current when it was made: if
  // the agreement or plan text changes afterwards, the signatures
  // are cleared and the participants sign the updated version.
  // --------------------------------------------------------------------------
  // Two distinct signed documents (Jason, 2026-11-28), THREE attestations:
  // the written guide carries "I agree to this guide" (the binding
  // record); the conversation-time document carries BOTH "adequate time
  // was given to discuss the guide's aspects" AND "the timings of the
  // verbal conversation were gone over" (Jason, 2026-11-28 — the
  // scene guide's timed steps are a third thing e-signed, to confirm
  // they were reviewed). Both documents are signed only at the end of
  // the conversation (see the gating below), but they attest different things.
  // NOTE (Jason, 2026-11-28): in the conversation this comment first
  // recorded, the playback gate was not the point — the core
  // requirement was the e-sign covering the timings. The gate was then
  // implemented under his per-profile ruling (see the agreement/
  // signature gate at negGuideSceneUnlockState): for the Sex skin, the
  // scene does not play until EACH participant has e-signed one or the
  // other form. A signature attests agreement with the guide and that
  // adequate discussion time was given — never consent to any act.
  // Ongoing consent during play is not verifiable in code; it lives in
  // the safeword/stop mechanism and the room, not in this gate, and the
  // gate's existence must never be read as covering it.
  function negGuideSignatureStatement(isPlan) {
    if (isPlan) return "By signing, I confirm that adequate time was given to discuss the aspects of the dry, precise written document, and that the timings of the verbal conversation (the timed steps in this document) were gone over, following this scene guide.";
    return setterIsModeration()
      ? "By signing, I confirm I have read this dry, precise written discussion agreement and agree to its terms and ground rules."
      : "By signing, I confirm I have read this dry, precise written negotiation guide and agree to its terms, limits, and safewords.";
  }
  function negGuideTodayISO() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mm + "-" + dd;
  }
  function negGuideNowStamp() {
    var d = new Date();
    return d.toLocaleDateString() + " " + d.toLocaleTimeString();
  }
  // Conversation-complete gating (Jason, 2026-11-28): the e-signature is
  // the closing step of the conversation, not an "I agree" available any
  // time. The signature unlocks when the scene guide has played
  // through in Scene Sentinel, or when the participants mark the
  // conversation complete by hand (for talks held without the timer).
  // The completion is keyed to the exact text it covers: if the plan or
  // guide text changes afterwards, the completion is void and the
  // conversation must be completed again for the updated text.
  // Detection note: Sentinel's elapsed clock reads 0 when playback is
  // off, so completion is caught while playing (elapsed at/past the
  // last step's end) or, on stop, from the furthest elapsed observed
  // while playing (within 2s of the end — one poll cycle of slack).
  var negGuideConversationDoneKey = "";
  var negGuidePlanMaxElapsed = 0;
  function negGuidePlanKey() { return "plan:" + (negGuideOutputs.plan || ""); }
  function negGuideGuideKey() {
    var p = document.getElementById("negotiationPanel");
    return "guide:" + (p ? (p.dataset.negotiationGuide || "") : "");
  }
  function negGuidePlayGuideKey() {
    var gt = document.getElementById("setterPlayGuideText");
    return "playguide:" + (gt ? String(gt.value || "").trim() : "");
  }
  function negGuideHasAnySignature() {
    return Object.keys(negGuideSigState).length > 0 || Object.keys(negGuidePlanSigState).length > 0;
  }
  function negGuideCaptureSignedBaseline() {
    if (!negGuideIsSexSkin()) return;
    var gt = document.getElementById("setterPlayGuideText");
    var cur = gt ? String(gt.value || "").trim() : "";
    if (cur && !negGuideSignedPlayGuideBaseline && negGuideHasAnySignature()) {
      negGuideSignedPlayGuideBaseline = cur;
    }
  }
  function negGuideVoidSignaturesForScopeExpansion(reasonText) {
    Object.keys(negGuideSigState).forEach(function(n) { delete negGuideSigState[n]; });
    Object.keys(negGuidePlanSigState).forEach(function(n) { delete negGuidePlanSigState[n]; });
    negGuideSignedPlayGuideBaseline = "";
    negGuideAmendments = [];
    negGuideStewardNoticeText = reasonText || "Scope expanded (Class 3) — active Scene Guide signatures cleared and Scene Sentinel paused. Re-sign before resuming.";
    var paused = false;
    if (typeof window.SX.sxPauseGuideIfRunning === "function") {
      try { paused = Boolean(window.SX.sxPauseGuideIfRunning()); } catch (_) {}
    }
    var stEl = document.getElementById("setterPlayGuideStatus");
    if (stEl) stEl.textContent = negGuideStewardNoticeText;
    refreshNegGuideSignatures();
    refreshNegGuidePlanSignatures();
    return { signaturesVoided: true, pausedSentinel: paused, amendmentLogged: false };
  }
  function negGuideHandleGuideRevision(info) {
    var cfg = info && typeof info === "object" ? info : {};
    // Moderation / stance skins stay unsigned (D013 / Option A ruling).
    if (!negGuideIsSexSkin()) {
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
    }
    var mc = Number(cfg.mutationClass) || 1;
    if (mc === 4) {
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false, blocked: true };
    }
    negGuideCaptureSignedBaseline();
    var signed = negGuideHasAnySignature();
    if (mc === 3) {
      if (signed) {
        return negGuideVoidSignaturesForScopeExpansion("Scope expanded (Class 3, Rev " + (cfg.revision || 1) + ") — Sexcapades Scene Guide signatures cleared and Scene Sentinel paused. Re-sign before resuming.");
      }
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
    }
    if (mc === 2) {
      var entry = {
        at: new Date().toISOString(),
        rev: cfg.revision || (negGuideAmendments.length + 1),
        mutationClass: 2,
        summary: String(cfg.summary || "Pacing / narrowing adjustment"),
        changelog: Array.isArray(cfg.changelog) ? cfg.changelog.slice() : [],
        timingSupersedes: true
      };
      negGuideAmendments.push(entry);
      negGuideStewardNoticeText = "In-session Amendment logged (Rev " + entry.rev + ", Class 2) alongside immutable signed baseline.";
      var stEl = document.getElementById("setterPlayGuideStatus");
      if (stEl) stEl.textContent = negGuideStewardNoticeText;
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: true, amendment: entry };
    }
    return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
  }
  window.SX.sxHandleGuideRevision = negGuideHandleGuideRevision;
  window.SX.sxActiveSkinIsSex = function() { return negGuideIsSexSkin(); };
  window.SX.sxGetSignedPlayGuideState = function() {
    return {
      playGuideKey: negGuidePlayGuideKey(),
      signedBaseline: negGuideSignedPlayGuideBaseline,
      amendments: negGuideAmendments.slice(),
      sigCount: Object.keys(negGuideSigState).length + Object.keys(negGuidePlanSigState).length,
      unlock: negGuideSceneUnlockState()
    };
  };
  function negGuideIsConversationComplete() {
    if (!negGuideConversationDoneKey) return false;
    return negGuideConversationDoneKey === negGuidePlanKey() || negGuideConversationDoneKey === negGuideGuideKey();
  }
  function negGuideMarkConversationComplete(kind) {
    negGuideConversationDoneKey = kind === "guide" ? negGuideGuideKey() : negGuidePlanKey();
    refreshNegGuidePlanSignatures();
    refreshNegGuideSignatures();
  }
  function negGuideCheckPlanPlayedThrough(st) {
    if (!st || typeof negGuideOutputs === "undefined" || !negGuideOutputs) return;
    // Way B adoption (item 65, 2026-11-29): the scene guide was pasted
    // into Scene Sentinel directly (no BYOK key) rather than generated in
    // the negotiation guide, so the guide never learned it — the
    // conversation-record form stayed hidden, the attestation PDF had no
    // content, and auto-detection could never match. Adopt the queued
    // Sentinel text as the scene guide so the form surfaces, the
    // attestation can be built, and playback completion is detected.
    // Only when the guide has no plan yet AND a written guide exists (the
    // conversation is about that guide). Never adopt the Scene Setter's
    // own scene guide — that is a scene, not a scene guide.
    if ((!negGuideOutputs.plan || !negGuideOutputs.plan.trim()) && st.queuedText && st.queuedText.trim()) {
      var adoptPanel = document.getElementById("negotiationPanel");
      var adoptHasGuide = adoptPanel && (adoptPanel.dataset.negotiationGuide || "").trim();
      var adoptQueued = st.queuedText.trim();
      var adoptPlayGuide = (typeof guideText !== "undefined" && guideText && (guideText.value || "").trim()) || "";
      if (adoptHasGuide && !(adoptPlayGuide && adoptQueued === adoptPlayGuide)) {
        negGuideOutputs.plan = adoptQueued;
        if (negGuideText && negGuideOutputKind === "plan") negGuideText.value = negGuideOutputs.plan;
        if (negGuideContainer) negGuideContainer.hidden = false;
        if (negGuideStatus) negGuideStatus.textContent = "Scene guide — shown above. Generate again to replace it.";
        refreshNegGuidePlanSignatures();
      }
    }
    if (!negGuideOutputs.plan || !negGuideOutputs.plan.trim()) return;
    if (negGuideIsConversationComplete()) return;
    var planText = negGuideOutputs.plan.trim();
    var queued = (st.queuedText || "").trim();
    if (queued !== planText) { negGuidePlanMaxElapsed = 0; return; }
    if (!st.steps || !st.steps.length) return;
    var lastEnd = st.steps[st.steps.length - 1].end;
    if (st.on) {
      if (st.elapsedSec > negGuidePlanMaxElapsed) negGuidePlanMaxElapsed = st.elapsedSec;
      if (st.elapsedSec >= lastEnd) {
        negGuideConversationDoneKey = negGuidePlanKey();
        negGuidePlanMaxElapsed = 0;
        refreshNegGuidePlanSignatures();
        refreshNegGuideSignatures();
      }
    } else if (negGuidePlanMaxElapsed > 0 && negGuidePlanMaxElapsed >= lastEnd - 2) {
      // Playback stopped after reaching (within 2s of) the end — the
      // conversation ran through to its closing step.
      negGuideConversationDoneKey = negGuidePlanKey();
      negGuidePlanMaxElapsed = 0;
      refreshNegGuidePlanSignatures();
      refreshNegGuideSignatures();
    }
  }
  // Agreement/signature gate — PER-PROFILE (Jason, 2026-11-28, RULING,
  // supersedes the earlier per-form OR gate): EACH participant must have
  // signed ONE OR THE OTHER form — the written guide (form 1) OR the
  // conversation record (form 2: conversation-time attestation + the
  // timings gone over). The scene unlocks when EVERY profile has signed
  // at least one form. This is NOT "either form signed by all" — it is
  // "each person signed something." The girl (or the shyest/most
  // reserved one) can do the verbal going-over privately and sign the
  // conversation record, while others separately sign the written guide.
  // The verbal going-over itself does not require other participants to
  // be present — the conversation record can be signed by one person
  // after a private/one-on-one verbal going-over. The gate applies to
  // playing the SCENE (scene guide) only, not to the scene guide
  // (the conversation itself — gating it would deadlock, since the
  // signatures happen at its end), and not to moderation plans (which
  // are discussions, not scenes). If there is no written guide (no
  // negotiation happened), there is nothing to sign and the gate does
  // not block.
  function negGuideSceneUnlockState() {
    var names = (typeof negGuideParticipantNames === "function") ? negGuideParticipantNames() : [];
    var guideState = (typeof negGuideSigState !== "undefined" && negGuideSigState) || {};
    var planState = (typeof negGuidePlanSigState !== "undefined" && negGuidePlanSigState) || {};
    if (!names.length) return { unlocked: true, names: [], perProfile: [], missing: [] };
    var perProfile = names.map(function(n) {
      var guideSigned = !!guideState[n];
      var planSigned = !!planState[n];
      return {
        name: n,
        guideSigned: guideSigned,
        planSigned: planSigned,
        signed: guideSigned || planSigned,
        form: guideSigned ? (planSigned ? "both" : "guide") : (planSigned ? "plan" : "none")
      };
    });
    var missing = perProfile.filter(function(p) { return !p.signed; });
    return { unlocked: missing.length === 0, names: names, perProfile: perProfile, missing: missing };
  }
  // Signed PDFs (Jason, 2026-11-28): two signed documents — the written
  // guide (the agreement + the agreed plan) and the conversation-time
  // attestation. Generated as genuine PDFs with the app's existing
  // lazy-loaded jsPDF (vendor/jspdf.umd.min.js, already used by the map
  // export) — no new dependency was added. The .txt download remains as
  // a fallback. jsPDF's built-in fonts use WinAnsi, so text is
  // sanitised: pair/arrow/check/star glyphs the font lacks are mapped
  // to plain equivalents, anything else outside WinAnsi becomes "?".
  var NEG_GUIDE_PDF_WINANSI = {};
  [0x20AC,0x201A,0x0192,0x201E,0x2026,0x2020,0x2021,0x02C6,0x2030,0x0160,0x2039,0x0152,0x017D,0x2018,0x2019,0x201C,0x201D,0x2022,0x2013,0x2014,0x02DC,0x2122,0x0161,0x203A,0x0153,0x017E,0x0178].forEach(function(cp) { NEG_GUIDE_PDF_WINANSI[cp] = true; });
  function negGuidePdfSafeText(s) {
    var map = { "⋈": "X", "⊙": "O", "⊖": "-", "✓": "[x]", "★": "*", "☁": "", "○": "o" };
    return String(s == null ? "" : s).split("").map(function(ch) {
      if (map[ch]) return map[ch];
      var cp = ch.charCodeAt(0);
      if (cp < 0x80) return ch;
      if (cp >= 0xA0 && cp <= 0xFF) return ch;
      if (NEG_GUIDE_PDF_WINANSI[cp]) return ch;
      return "?";
    }).join("");
  }
  // Synchronous document builder (the caller guarantees jsPDF is
  // loaded). Split out of negGuideBuildSignedPdf so the ungated
  // "Download PDFs" action can build BOTH documents first and save
  // them back-to-back in one turn (see negGuideDownloadBothPdfs).
  function negGuideBuildPdfDoc(opts) {
      var JsPDF = window.jspdf.jsPDF;
      var doc = new JsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      var pageW = 210, pageH = 297, margin = 18, maxW = pageW - margin * 2, y = margin;
      function ensureSpace(need) {
        if (y + need > pageH - margin) { doc.addPage(); y = margin; }
      }
      function writeLines(text, fontSize, lineH, bold) {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(fontSize);
        String(text || "").split(/\r?\n/).forEach(function(raw) {
          var line = negGuidePdfSafeText(raw).trim();
          if (!line) { y += lineH * 0.6; return; }
          doc.splitTextToSize(line, maxW).forEach(function(l) {
            ensureSpace(lineH + 1);
            doc.text(l, margin, y);
            y += lineH;
          });
        });
      }
      doc.setFont("helvetica", "bold"); doc.setFontSize(16);
      ensureSpace(10);
      doc.text(negGuidePdfSafeText(opts.title), margin, y); y += 10;
      // DRAFT marker (Jason, 2026-11-28): the ungated "Download PDFs"
      // option must never be mistaken for the final signed record. A
      // document that is not fully signed gets a bold red DRAFT line
      // right under the title, so it is the first thing seen. The
      // signed path passes no draft flag, so its output is unchanged.
      if (opts.draft) {
        doc.setFont("helvetica", "bold"); doc.setFontSize(13);
        doc.setTextColor(180, 0, 0);
        ensureSpace(10);
        doc.text(negGuidePdfSafeText("DRAFT — NOT FULLY SIGNED"), margin, y); y += 9;
        doc.setTextColor(0, 0, 0);
      }
      if (opts.subtitle) {
        writeLines(opts.subtitle, 11, 6, false);
        y += 3;
      }
      // The body. For the conversation-time document the body is the
      // timed conversation script, headed as the timings that were gone
      // over (Jason, 2026-11-28 — the timings are a third e-signed
      // thing). For the written guide the body is the agreement itself.
      if (opts.bodyHeading) {
        ensureSpace(10);
        doc.setFont("helvetica", "bold"); doc.setFontSize(12);
        doc.text(negGuidePdfSafeText(opts.bodyHeading), margin, y); y += 8;
      }
      // The written guide itself (the dry, precise agreement).
      writeLines(opts.bodyText, 10, 5.5, false);
      // The agreed plan (Jason, 2026-11-28): the Scene guide timings and
      // prompts, written up as WHAT AGREED HAPPENED — the agreed plan
      // recorded in the signed document. Only the written-guide PDF
      // carries it; the conversation-time PDF stays the attestation.
      // If no scene guide was generated, say so rather than inventing one.
      if (opts.agreedPlan !== undefined && opts.agreedPlan !== null) {
        y += 6;
        ensureSpace(12);
        doc.setFont("helvetica", "bold"); doc.setFontSize(12);
        doc.text("Agreed plan — what was agreed to happen", margin, y); y += 8;
        if (opts.agreedPlan) {
          writeLines(opts.agreedPlan, 10, 5.5, false);
        } else {
          doc.setFont("helvetica", "normal"); doc.setFontSize(10);
          ensureSpace(6);
          doc.text("No scene guide generated yet.", margin, y); y += 6;
        }
      }
      // Option A (2026-12-04): immutable signed baseline preserved above;
      // Class 2 pacing/narrowing adjustments logged via Scene Steward are
      // appended here with an honest timing-supersedes disclosure.
      if (Array.isArray(opts.amendments) && opts.amendments.length) {
        y += 6;
        ensureSpace(16);
        doc.setFont("helvetica", "bold"); doc.setFontSize(12);
        doc.text("In-Session Amendments (Scene Steward — Class 2)", margin, y); y += 7;
        writeLines("The signed baseline plan above is preserved unchanged. The pacing/narrowing amendments below were agreed in-session via Scene Steward and supersede the attested baseline timings.", 9.5, 5, false);
        y += 2;
        opts.amendments.forEach(function(am) {
          var line = "Rev " + (am.rev || "?") + " (" + (am.at || "") + ") — " + (am.summary || "Pacing/narrowing adjustment");
          writeLines(line, 10, 5.5, false);
        });
      }
      // Signatures.
      y += 6;
      ensureSpace(20);
      doc.setFont("helvetica", "bold"); doc.setFontSize(12);
      doc.text("Signatures", margin, y); y += 8;
      writeLines(opts.statement, 10, 6, false);
      y += 3;
      if (opts.draft) {
        // The draft states its own status plainly, so a partially
        // signed PDF can never pass as the final record.
        writeLines("This document is a draft — not all participants have signed yet. It is not the final signed record.", 10, 6, false);
        y += 3;
      }
      if (!(opts.names || []).length) {
        // Only reachable on the draft path: the signed path requires
        // names (allSigned needs participants).
        writeLines("No participants selected — no signatures recorded.", 10, 6, false);
      }
      (opts.names || []).forEach(function(n) {
        var s = (opts.state || {})[n];
        var line = s ? (n + " — " + s.typed + ", signed " + s.date + " " + s.stamp) : (n + " — not signed");
        writeLines(line, 10, 6, false);
      });
      y += 5;
      ensureSpace(6);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      doc.text("This form records agreement; it does not assert legal enforceability.", margin, y);
      return doc;
  }
  async function negGuideBuildSignedPdf(opts) {
    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        if (typeof window.SX.loadPdfLibs !== "function") throw new Error("PDF library is not available in this app.");
        await window.SX.loadPdfLibs();
      }
      if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("PDF library did not load.");
      var doc = negGuideBuildPdfDoc(opts);
      doc.save(opts.filename);
      return true;
    } catch (err) {
      console.error("[Negotiation Guide PDF Error]", err);
      if (opts.statusEl) opts.statusEl.textContent = "PDF failed: " + (err.message || "could not generate the PDF") + ". Use Download .txt instead.";
      return false;
    }
  }
  function negGuideAgreedPlanText() {
    // The generated Scene guide (timed steps + prompts) as the agreed
    // plan. For moderation skins this is the moderation plan — the same
    // panel holds it. The stored dataset copy is the PROMPT, not the
    // agreed plan, so only the generated text counts.
    var t = "";
    try {
      var gt = (typeof guideText !== "undefined" && guideText) ? guideText.value : "";
      t = (gt || "").trim();
    } catch (_) { t = ""; }
    return t;
  }
  function negGuideSignedPdfFilename(suffix) {
    return negGuideSignedFilename(suffix).replace(/\.txt$/, ".pdf");
  }
  // "Download PDFs" (Jason, 2026-11-28): ONE ungated action that
  // downloads BOTH PDFs — the written guide and the conversation
  // record — whether or not everyone has signed. The per-document
  // signed-record buttons stay gated on full signing for that
  // document; this one never is, so the PDFs can be reviewed, printed,
  // or signed offline before signing is complete. Each PDF honestly
  // reflects its own signature state, reusing the existing
  // per-participant signature records (negGuideSigState /
  // negGuidePlanSigState): fully signed for that document → the signed
  // record, same content and filename as the gated download; not
  // fully signed → marked DRAFT in the title area, in the Signatures
  // section, and in the filename, with a per-participant signed /
  // not-signed list, so a partial PDF can never be mistaken for the
  // final record. A document with no content yet (no guide built, or
  // no scene guide generated) is skipped and named in the status
  // line instead of downloaded empty.
  async function negGuideDownloadBothPdfs() {
    var btn = negGuideDownloadPdfsBtn;
    var statusEl = document.getElementById("negotiationGuideStatus");
    var panel = document.getElementById("negotiationPanel");
    var guideText = panel ? (panel.dataset.negotiationGuide || "") : "";
    var planText = negGuideOutputs.plan || "";
    var names = negGuideParticipantNames();
    var subtitle = names.length ? (names.join(" + ") + " · " + negGuideTodayISO()) : negGuideTodayISO();
    var guideAllSigned = names.length > 0 && names.every(function(n) { return Boolean(negGuideSigState[n]); });
    var planAllSigned = names.length > 0 && names.every(function(n) { return Boolean(negGuidePlanSigState[n]); });
    if (btn) btn.disabled = true;
    if (statusEl) statusEl.textContent = "Generating PDFs…";
    var downloaded = [];
    var missing = [];
    var anyFailed = false;
    // Build BOTH documents first, then save them back-to-back in one
    // synchronous turn (fix, 2026-11-29 — item 61 check 4: the old
    // build → save → build → save sequence let browsers that gate
    // automatic multiple downloads silently drop the second file, so
    // the attestation never arrived). Blob fallback links are also
    // left behind for each document, so anything a browser still
    // holds back is one explicit click away — a fresh user gesture
    // always downloads.
    var built = [];
    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        if (typeof window.SX.loadPdfLibs !== "function") throw new Error("PDF library is not available in this app.");
        await window.SX.loadPdfLibs();
      }
      if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("PDF library did not load.");
    } catch (libErr) {
      console.error("[Negotiation Guide PDF Error]", libErr);
      if (statusEl) statusEl.textContent = "PDF failed: " + (libErr.message || "could not generate the PDF") + ". Use Download .txt instead.";
      if (btn) btn.disabled = false;
      return;
    }
    function buildOne(opts, label) {
      try {
        built.push({ doc: negGuideBuildPdfDoc(opts), filename: opts.filename, label: label });
        downloaded.push(label);
      } catch (err) {
        console.error("[Negotiation Guide PDF Error]", err);
        if (statusEl) statusEl.textContent = "PDF failed: " + (err.message || "could not generate the PDF") + ". Use Download .txt instead.";
        anyFailed = true;
      }
    }
    if (guideText.trim()) {
      buildOne({
        title: setterIsModeration() ? "Discussion Agreement" : "Negotiation Guide",
        subtitle: subtitle,
        bodyText: guideText,
        agreedPlan: negGuideSignedPlayGuideBaseline || negGuideAgreedPlanText(),
        amendments: negGuideAmendments.slice(),
        statement: negGuideSignatureStatement(false),
        names: names,
        state: negGuideSigState,
        draft: !guideAllSigned,
        filename: negGuideSignedPdfFilename(setterIsModeration()
          ? (guideAllSigned ? "signed-discussion-agreement" : "draft-discussion-agreement")
          : (guideAllSigned ? "signed-negotiation-guide" : "draft-negotiation-guide")),
        statusEl: statusEl
      }, guideAllSigned ? "signed guide" : "guide (draft)");
    } else {
      missing.push("negotiation guide");
    }
    if (planText.trim()) {
      // Item 66 (Clawdia's fix, kept over my 500ms pause): build both
      // documents first, then save them back-to-back in one synchronous
      // turn, so the browser cannot drop the second download. My pause
      // is superseded by the build-both/save-both pattern.
      buildOne({
        title: "Conversation Time Attestation",
        subtitle: subtitle,
        bodyHeading: "Timed conversation script — the timings gone over",
        bodyText: planText,
        statement: negGuideSignatureStatement(true),
        names: names,
        state: negGuidePlanSigState,
        draft: !planAllSigned,
        filename: negGuideSignedPdfFilename(planAllSigned ? "conversation-time-attestation" : "draft-conversation-time-attestation"),
        statusEl: statusEl
      }, planAllSigned ? "conversation record (signed)" : "conversation record (draft)");
    } else {
      missing.push("scene guide");
    }
    built.forEach(function(b) { try { b.doc.save(b.filename); } catch (_) { window.SX.sxErrLog("10e-neg-guide-pdf-save", _); } });
    negGuideRenderPdfFallbackLinks(built, statusEl);
    if (btn) btn.disabled = false;
    // On a generation failure the builder's specific error stays
    // visible (do not overwrite it with a summary).
    if (statusEl && !anyFailed) {
      if (!downloaded.length) {
        statusEl.textContent = "Nothing to download yet — build the negotiation guide first, then generate the scene guide.";
      } else {
        statusEl.textContent = "Downloaded " + downloaded.join(" + ") + (missing.length
          ? (missing[0] === "scene guide" ? ". No scene guide yet — generate one to include it." : ". No negotiation guide yet.")
          : ".");
      }
    }
  }
  var negGuidePdfFallbackUrls = [];
  function negGuideRenderPdfFallbackLinks(built, statusEl) {
    // One explicit download link per generated document, left next to
    // the status line. If the browser held back one of the automatic
    // downloads above, the user still gets every document with one
    // click per file — no browser permission prompt involved.
    var host = document.getElementById("negGuidePdfFallback");
    if (!host) {
      if (!statusEl || !statusEl.parentNode) return;
      host = document.createElement("div");
      host.id = "negGuidePdfFallback";
      host.style.cssText = "margin-top:6px;font-size:12px;display:none;gap:10px;flex-wrap:wrap;";
      statusEl.parentNode.insertBefore(host, statusEl.nextSibling);
    }
    negGuidePdfFallbackUrls.forEach(function(u) { try { URL.revokeObjectURL(u); } catch (_) { window.SX.sxErrLog("10e-neg-guide-pdf-revoke", _); } });
    negGuidePdfFallbackUrls = [];
    host.innerHTML = "";
    if (!built.length) { host.style.display = "none"; return; }
    var note = document.createElement("span");
    note.textContent = "If your browser held one back, download it here:";
    host.appendChild(note);
    built.forEach(function(b) {
      var url = URL.createObjectURL(b.doc.output("blob"));
      negGuidePdfFallbackUrls.push(url);
      var a = document.createElement("a");
      a.href = url;
      a.download = b.filename;
      a.textContent = b.filename;
      host.appendChild(a);
    });
    host.style.display = "flex";
  }
  function negGuideCaptureSigInputs(container) {
    var prev = {};
    if (!container) return prev;
    var rows = container.querySelectorAll("[data-sig-row]");
    rows.forEach(function(row) {
      var name = row.getAttribute("data-sig-row") || "";
      var typed = row.querySelector("[data-sig-typed]");
      var date = row.querySelector("[data-sig-date]");
      if (name) prev[name] = { typed: typed ? typed.value : "", date: date ? date.value : "" };
    });
    return prev;
  }
  function renderNegGuideSignatureBlock(container, opts) {
    if (!container) return;
    var names = opts.names || [];
    var state = opts.state || {};
    var prev = negGuideCaptureSigInputs(container);
    container.innerHTML = "";
    var title = document.createElement("h4");
    title.textContent = opts.title;
    title.style.cssText = "margin: 0 0 6px 0; color: #e2e8f0; font-size: 14px; font-weight: 700;";
    container.appendChild(title);
    var stmt = document.createElement("p");
    stmt.textContent = opts.statement;
    stmt.style.cssText = "font-size: 12px; color: #cbd5e1; margin: 0 0 10px 0;";
    container.appendChild(stmt);
    // Signing is not consent (philosophy Ruling 10; Active Queue item
    // 69): stated on both forms at the point of signing. A signature
    // records agreement with the guide; consent to acts is separate,
    // and during play it stays live, specific, and revocable through
    // the safeword/stop mechanism — the gate never covers it.
    var notConsent = document.createElement("p");
    notConsent.textContent = "Signing records agreement with this guide. It is not consent to any act. Consent during play must remain live, specific, and revocable at any time, through the safewords and stop signals in the guide and in the room.";
    notConsent.style.cssText = "font-size: 11px; color: #94a3b8; margin: 0 0 10px 0;";
    container.appendChild(notConsent);
    if (!names.length) {
      var empty = document.createElement("p");
      empty.textContent = "Select two profiles in Scene Setter to sign.";
      empty.style.cssText = "font-size: 12px; color: #94a3b8; margin: 0;";
      container.appendChild(empty);
      return;
    }
    if (opts.locked) {
      // The signature is the closing step: it opens only once the
      // conversation is complete (plan played through in Scene
      // Sentinel, or marked complete by hand). Show the statement and
      // the way to complete — no sign inputs yet.
      var lockNote = document.createElement("p");
      lockNote.textContent = opts.lockedNote || "Sign at the end of the conversation — play the scene guide in Scene Sentinel, or mark the conversation complete below.";
      lockNote.style.cssText = "font-size: 12px; color: #fbbf24; margin: 0 0 10px 0;";
      container.appendChild(lockNote);
      var markBtn = document.createElement("button");
      markBtn.type = "button";
      markBtn.textContent = "Mark conversation complete";
      markBtn.className = "action-btn primary";
      markBtn.style.cssText = "padding: 6px 14px; font-size: 13px; margin-bottom: 10px;";
      markBtn.addEventListener("click", function() {
        if (typeof opts.onMarkComplete === "function") opts.onMarkComplete();
      });
      container.appendChild(markBtn);
      var lockLegal = document.createElement("p");
      lockLegal.textContent = "This form records agreement; it does not assert legal enforceability.";
      lockLegal.style.cssText = "font-size: 11px; color: #94a3b8; margin: 0;";
      container.appendChild(lockLegal);
      return;
    }
    var list = document.createElement("div");
    list.style.cssText = "display: flex; flex-direction: column; gap: 8px;";
    names.forEach(function(name) {
      var signed = state[name] || null;
      var row = document.createElement("div");
      row.setAttribute("data-sig-row", name);
      row.style.cssText = "display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 8px 10px; background: rgba(15, 23, 42, 0.6); border: 1px solid #334155; border-radius: 6px;";
      var who = document.createElement("span");
      who.textContent = name;
      who.style.cssText = "font-size: 13px; font-weight: 600; color: #f8fafc; min-width: 90px;";
      row.appendChild(who);
      if (signed) {
        var done = document.createElement("span");
        done.textContent = "Signed ✓ " + signed.typed + " · " + signed.date + " · " + signed.stamp;
        done.style.cssText = "font-size: 12px; color: #4ade80; flex: 1;";
        row.appendChild(done);
        var undo = document.createElement("button");
        undo.type = "button";
        undo.textContent = "Undo";
        undo.className = "action-btn";
        undo.style.cssText = "padding: 4px 10px; font-size: 12px;";
        undo.addEventListener("click", function() {
          delete state[name];
          renderNegGuideSignatureBlock(container, opts);
        });
        row.appendChild(undo);
      } else {
        var typedInput = document.createElement("input");
        typedInput.type = "text";
        typedInput.setAttribute("data-sig-typed", "");
        typedInput.placeholder = "Type full name to sign";
        typedInput.value = (prev[name] && prev[name].typed) || "";
        typedInput.autocomplete = "off";
        typedInput.style.cssText = "flex: 1 1 160px; min-width: 140px; padding: 6px 10px; background: #0f172a; border: 1px solid #334155; border-radius: 6px; color: #f8fafc; font-size: 13px;";
        row.appendChild(typedInput);
        var dateInput = document.createElement("input");
        dateInput.type = "date";
        dateInput.setAttribute("data-sig-date", "");
        dateInput.value = (prev[name] && prev[name].date) || negGuideTodayISO();
        dateInput.style.cssText = "padding: 6px 8px; background: #0f172a; border: 1px solid #334155; border-radius: 6px; color: #f8fafc; font-size: 13px;";
        row.appendChild(dateInput);
        var signBtn = document.createElement("button");
        signBtn.type = "button";
        signBtn.textContent = "Sign";
        signBtn.className = "action-btn primary";
        signBtn.style.cssText = "padding: 6px 14px; font-size: 13px;";
        signBtn.addEventListener("click", function() {
          var typed = (typedInput.value || "").trim();
          if (!typed) {
            typedInput.focus();
            if (opts.statusEl) opts.statusEl.textContent = "Type your full name to sign.";
            return;
          }
          state[name] = { typed: typed, date: dateInput.value || negGuideTodayISO(), stamp: negGuideNowStamp() };
          renderNegGuideSignatureBlock(container, opts);
        });
        row.appendChild(signBtn);
      }
      list.appendChild(row);
    });
    container.appendChild(list);
    var allSigned = names.length > 0 && names.every(function(n) { return Boolean(state[n]); });
    var foot = document.createElement("div");
    foot.style.cssText = "display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 10px;";
    if (allSigned) {
      var banner = document.createElement("span");
      banner.textContent = "Signed — all participants.";
      banner.style.cssText = "font-size: 12px; font-weight: 700; color: #4ade80;";
      foot.appendChild(banner);
    }
    var dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.textContent = opts.downloadLabel;
    dlBtn.className = "action-btn primary";
    dlBtn.style.cssText = "padding: 6px 12px; font-size: 12px;";
    dlBtn.disabled = !allSigned;
    dlBtn.style.opacity = allSigned ? "1" : "0.5";
    dlBtn.addEventListener("click", function() {
      var text = (typeof opts.getDocText === "function" ? opts.getDocText() : "") || "";
      if (!text.trim()) return;
      var sigLines = names.map(function(n) {
        var s = state[n];
        return s ? (s.typed + " — signed " + s.date + " " + s.stamp) : (n + " — not signed");
      });
      var full = text.trim() + "\n\nSIGNATURES\n" + opts.statement + "\n" + sigLines.join("\n") + "\nThis form records agreement; it does not assert legal enforceability.\n";
      var blob = new Blob([full], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = opts.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function() { URL.revokeObjectURL(url); }, 0);
      if (opts.statusEl) opts.statusEl.textContent = "Signed document downloaded.";
    });
    foot.appendChild(dlBtn);
    // Signed PDF (Jason, 2026-11-28): a genuine PDF of the signed
    // document, built with the app's existing lazy-loaded jsPDF. Gated
    // on all signatures like the .txt download; the .txt stays as fallback.
    if (typeof opts.getPdfDoc === "function" && opts.pdfFilename) {
      var pdfBtn = document.createElement("button");
      pdfBtn.type = "button";
      pdfBtn.textContent = opts.pdfLabel || "Download signed PDF (.pdf)";
      pdfBtn.className = "action-btn primary";
      pdfBtn.style.cssText = "padding: 6px 12px; font-size: 12px; background: #059669;";
      pdfBtn.disabled = !allSigned;
      pdfBtn.style.opacity = allSigned ? "1" : "0.5";
      pdfBtn.addEventListener("click", async function() {
        pdfBtn.disabled = true;
        if (opts.statusEl) opts.statusEl.textContent = "Generating signed PDF…";
        var doc = opts.getPdfDoc();
        var ok = await negGuideBuildSignedPdf({
          title: doc.title,
          subtitle: doc.subtitle,
          bodyHeading: doc.bodyHeading,
          bodyText: doc.bodyText,
          agreedPlan: doc.agreedPlan,
          statement: opts.statement,
          names: names,
          state: state,
          filename: opts.pdfFilename,
          statusEl: opts.statusEl
        });
        pdfBtn.disabled = !allSigned;
        if (ok && opts.statusEl) opts.statusEl.textContent = "Signed PDF downloaded.";
      });
      foot.appendChild(pdfBtn);
    }
    var note = document.createElement("span");
    note.textContent = "This form records agreement; it does not assert legal enforceability.";
    note.style.cssText = "font-size: 11px; color: #94a3b8;";
    foot.appendChild(note);
    container.appendChild(foot);
  }
  function negGuideSignedFilename(suffix) {
    var ids = negGuideParticipantIds();
    return negGuideSkinPrefix() + "-" + (ids.length ? ids.join("-") : "scene") + "-" + suffix + ".txt";
  }
  function refreshNegGuideSignatures() {
    if (!negGuideSigSection) return;
    // E-sign is sex-only (item 64): never render the written-guide
    // signature block on another skin.
    if (!negGuideIsSexSkin()) {
      negGuideSigSection.hidden = true;
      negGuideSigSection.innerHTML = "";
      return;
    }
    // A talk about the map has no real signers: the dialog carries
    // the map's archetype list as "participants", so rendering here
    // would ask every archetype to sign. Never render in a
    // zero-profile talk.
    if (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive()) {
      negGuideSigSection.hidden = true;
      negGuideSigSection.innerHTML = "";
      return;
    }
    var names = negGuideParticipantNames();
    var panel = document.getElementById("negotiationPanel");
    var guideText = panel ? (panel.dataset.negotiationGuide || "") : "";
    var key = names.join(" + ");
    var docChanged = guideText !== negGuideLastGuideText;
    if (docChanged) {
      // The agreement text changed — earlier signatures no longer apply,
      // and a completion keyed to the old text is void.
      if (negGuideConversationDoneKey === "guide:" + negGuideLastGuideText) negGuideConversationDoneKey = "";
      Object.keys(negGuideSigState).forEach(function(n) { delete negGuideSigState[n]; });
      negGuideLastGuideText = guideText;
    }
    var complete = negGuideIsConversationComplete();
    var completeChanged = negGuideConversationDoneKey !== negGuideLastCompleteKey;
    if (key === negGuideLastSigNames && !docChanged && !completeChanged && negGuideSigSection.children.length) return;
    negGuideLastSigNames = key;
    negGuideLastCompleteKey = negGuideConversationDoneKey;
    Object.keys(negGuideSigState).forEach(function(n) {
      if (names.indexOf(n) < 0) delete negGuideSigState[n];
    });
    renderNegGuideSignatureBlock(negGuideSigSection, {
      title: setterIsModeration() ? "Sign the discussion agreement" : "Sign the negotiation guide",
      statement: negGuideSignatureStatement(false),
      locked: !complete,
      lockedNote: "Sign at the end of the conversation — play the scene guide in Scene Sentinel, or mark the conversation complete below.",
      onMarkComplete: function() { negGuideMarkConversationComplete("guide"); },
      names: names,
      getDocText: function() {
        var p = document.getElementById("negotiationPanel");
        return p ? (p.dataset.negotiationGuide || "") : "";
      },
      filename: negGuideSignedFilename(setterIsModeration() ? "signed-discussion-agreement" : "signed-negotiation-guide"),
      downloadLabel: setterIsModeration() ? "Download signed discussion agreement" : "Download signed negotiation guide",
      getPdfDoc: function() {
        var p = document.getElementById("negotiationPanel");
        return {
          title: setterIsModeration() ? "Discussion Agreement" : "Negotiation Guide",
          subtitle: names.join(" + ") + " · " + negGuideTodayISO(),
          bodyText: p ? (p.dataset.negotiationGuide || "") : "",
          agreedPlan: negGuideSignedPlayGuideBaseline || negGuideAgreedPlanText(),
          amendments: negGuideAmendments.slice()
        };
      },
      pdfFilename: negGuideSignedPdfFilename(setterIsModeration() ? "signed-discussion-agreement" : "signed-negotiation-guide"),
      pdfLabel: "Download signed guide PDF (.pdf)",
      state: negGuideSigState,
      statusEl: document.getElementById("negotiationGuideStatus")
    });
    negGuideCaptureSignedBaseline();
  }
  function refreshNegGuidePlanSignatures() {
    if (!negGuidePlanSigSection) return;
    // E-sign is sex-only (item 64): never render the conversation-record
    // signature block on another skin.
    if (!negGuideIsSexSkin()) {
      negGuidePlanSigSection.hidden = true;
      negGuidePlanSigSection.innerHTML = "";
      return;
    }
    // A talk about the map has no real signers: the dialog carries
    // the map's archetype list as "participants", so rendering here
    // would ask every archetype to sign. Never render in a
    // zero-profile talk.
    if (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive()) {
      negGuidePlanSigSection.hidden = true;
      negGuidePlanSigSection.innerHTML = "";
      return;
    }
    var names = negGuideParticipantNames();
    var planText = negGuideOutputs.plan || "";
    if (!planText.trim() || !names.length) {
      negGuidePlanSigSection.hidden = true;
      return;
    }
    var planChanged = planText !== negGuideLastPlanText;
    if (planChanged) {
      // The plan text changed — earlier signatures no longer apply, and
      // a completion keyed to the old text is void.
      if (negGuideConversationDoneKey === "plan:" + negGuideLastPlanText) negGuideConversationDoneKey = "";
      Object.keys(negGuidePlanSigState).forEach(function(n) { delete negGuidePlanSigState[n]; });
      negGuidePlanMaxElapsed = 0;
      negGuideLastPlanText = planText;
    }
    var complete = negGuideIsConversationComplete();
    var completeChanged = negGuideConversationDoneKey !== negGuideLastCompleteKey;
    var key = names.join(" + ");
    if (key === negGuidePlanSigNames && !planChanged && !completeChanged && negGuidePlanSigSection.children.length && !negGuidePlanSigSection.hidden) return;
    negGuidePlanSigNames = key;
    negGuideLastCompleteKey = negGuideConversationDoneKey;
    Object.keys(negGuidePlanSigState).forEach(function(n) {
      if (names.indexOf(n) < 0) delete negGuidePlanSigState[n];
    });
    negGuidePlanSigSection.hidden = false;
    renderNegGuideSignatureBlock(negGuidePlanSigSection, {
      title: "Sign the scene guide",
      statement: negGuideSignatureStatement(true),
      locked: !complete,
      lockedNote: "Sign at the end of the conversation — play this scene guide in Scene Sentinel, or mark the conversation complete below.",
      onMarkComplete: function() { negGuideMarkConversationComplete("plan"); },
      names: names,
      getDocText: function() { return negGuideOutputs.plan || ""; },
      filename: negGuideSignedFilename("signed-story-guide"),
      downloadLabel: "Download signed scene guide",
      getPdfDoc: function() {
        return {
          title: "Conversation Time Attestation",
          subtitle: names.join(" + ") + " · " + negGuideTodayISO(),
          bodyHeading: "Timed conversation script — the timings gone over",
          bodyText: negGuideOutputs.plan || ""
        };
      },
      pdfFilename: negGuideSignedPdfFilename("conversation-time-attestation"),
      pdfLabel: "Download conversation-time PDF (.pdf)",
      state: negGuidePlanSigState,
      statusEl: negGuideStatus
    });
    negGuideCaptureSignedBaseline();
  }

  // Close the Scene Guide e-sign hash gap on manual edits to #setterPlayGuideText:
  // if Sexcapades is signed and a manual edit adds a new/changed activity (Class 3),
  // void signatures immediately and require re-signing.
  var playGuideTextareaEl = document.getElementById("setterPlayGuideText");
  if (playGuideTextareaEl) {
    playGuideTextareaEl.addEventListener("change", function() {
      if (!negGuideIsSexSkin() || !negGuideHasAnySignature()) return;
      if (!negGuideSignedPlayGuideBaseline) { negGuideCaptureSignedBaseline(); return; }
      var nextVal = String(playGuideTextareaEl.value || "").trim();
      if (nextVal === negGuideSignedPlayGuideBaseline) return;
      var eng = window.SX.sxStewardEngine;
      if (eng && typeof eng.extractDelimitedGuideBlock === "function" && typeof eng.diffPlayGuides === "function") {
        var oldParsed = eng.extractDelimitedGuideBlock(negGuideSignedPlayGuideBaseline).parsed;
        var newParsed = eng.extractDelimitedGuideBlock(nextVal).parsed;
        var diff = eng.diffPlayGuides(oldParsed.steps, newParsed.steps, { oldText: negGuideSignedPlayGuideBaseline, newText: nextVal });
        if (diff.mutationClass === 3 || diff.mutationClass === 4) {
          negGuideVoidSignaturesForScopeExpansion("Manual Scene Guide edit expanded scope (Class 3) — signatures cleared. Re-sign before playing.");
        }
      }
    });
  }

  // Scene Steward Phase 0 controls in Scene Setter
  var setterCopyStewardBtn = document.getElementById("setterCopyStewardBtn");
  var setterImportStewardBtn = document.getElementById("setterImportStewardBtn");
  var setterStewardIncludeExcl = document.getElementById("setterStewardIncludeExcl");
  var setterStewardDisclosureEl = document.getElementById("setterStewardDisclosure");

  function refreshSetterStewardDisclosure() {
    if (!setterStewardDisclosureEl || typeof window.SX.sxSceneStewardDisclosure !== "function") return;
    var gt = document.getElementById("setterPlayGuideText");
    var castIds = (typeof negGuideParticipantIds === "function") ? negGuideParticipantIds() : [];
    var names = (typeof negGuideParticipantNames === "function") ? negGuideParticipantNames() : [];
    setterStewardDisclosureEl.textContent = window.SX.sxSceneStewardDisclosure({
      guideText: gt ? gt.value : "",
      castIds: castIds,
      names: names,
      includeHardExcluded: Boolean(setterStewardIncludeExcl && setterStewardIncludeExcl.checked)
    });
  }
  if (setterStewardIncludeExcl) setterStewardIncludeExcl.addEventListener("change", refreshSetterStewardDisclosure);
  if (playGuideTextareaEl) playGuideTextareaEl.addEventListener("input", refreshSetterStewardDisclosure);
  if (setterCopyStewardBtn) {
    setterCopyStewardBtn.addEventListener("click", async function() {
      await window.SX.sxLoadScribe().catch(function() {});
      if (typeof window.SX.sxBuildSceneStewardPrompt !== "function") return;
      var gt = document.getElementById("setterPlayGuideText");
      var castIds = (typeof negGuideParticipantIds === "function") ? negGuideParticipantIds() : [];
      var names = (typeof negGuideParticipantNames === "function") ? negGuideParticipantNames() : [];
      var curRev = (typeof window.SX.sxGetGuidePlayState === "function" && window.SX.sxGetGuidePlayState().revision) || 0;
      var opts = {
        guideText: gt ? gt.value : "",
        castIds: castIds,
        names: names,
        includeHardExcluded: Boolean(setterStewardIncludeExcl && setterStewardIncludeExcl.checked),
        rev: curRev + 1
      };
      var promptText = window.SX.sxBuildSceneStewardPrompt(opts);
      refreshSetterStewardDisclosure();
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(promptText).then(function() {
          var stEl = document.getElementById("setterPlayGuideStatus");
          if (stEl) stEl.textContent = "Scene Steward prompt copied for Muse / ChatGPT.";
        }).catch(function() {
          var stEl = document.getElementById("setterPlayGuideStatus");
          if (stEl) stEl.textContent = "Clipboard copy blocked — please allow clipboard access.";
        });
      }
    });
  }
  if (setterImportStewardBtn) {
    setterImportStewardBtn.addEventListener("click", function() {
      if (window.SX.sxStewardEngine && typeof window.SX.sxStewardEngine.openImportDialog === "function") {
        window.SX.sxStewardEngine.openImportDialog();
      }
    });
  }

  // In-app Steward: local turns, explicit egress, human-reviewed revisions.
  (function initStewardRoom() {
    function el(id) { return document.getElementById("stewardRoom" + id); }
    var dlg = el(""), room = null, pending = null, serial = 0, recognition = null;
    var voiceInterview = false;
    if (!dlg) return;
    function status(s) { el("Status").textContent = s; }
    // Names the room's UI attributes turns and agreements to. A
    // personal room attributes them to the participants
    // (data.names). A zero-profile room attributes them to the one human
    // ("You" — data.humanNames): the archetype voices are recorded
    // positions, not people who can speak or agree. The prompt keeps
    // data.names = voices; only the UI uses this helper.
    function roomHumanNames(r) {
      if (r && r.data && Array.isArray(r.data.humanNames) && r.data.humanNames.length) return r.data.humanNames;
      return (r && r.data && Array.isArray(r.data.names)) ? r.data.names : [];
    }
    function render() {
      el("Transcript").textContent = room ? room.turns.map(function(t) {
        return (t.role === "assistant" ? "Steward: " : "") + t.content;
      }).join("\n\n") : "";
      el("Review").disabled = !room || !room.proposal || !!pending || room.confirmed.size !== roomHumanNames(room).length;
      el("CopyRoomPrompt").disabled = !room;
      ["Send","Pass","Ask","Synthesize"].forEach(function(k){el(k).disabled=!!pending;});
    }
    // Live listening (2026-12-12, owner-ordered): when a timed plan
    // exists, the Steward view carries a response form in hand —
    // widgets for the topics scheduled to be talked about, in plan
    // order, with the current step highlighted as the timing
    // advances. Timer + manual advance/retreat only; no auditory
    // triggering in this build. Entries write through the normal
    // profile record path as they move (no Save button), so a
    // live-entered rating is the person's own record.
    var live = { steps: [], idx: 0, running: false, startedAt: 0, accum: 0, timer: null, pid: null };
    function liveFmt(sec) {
      sec = Math.max(0, Math.round(sec || 0));
      var m = Math.floor(sec / 60), r = sec % 60;
      return m + ":" + (r < 10 ? "0" : "") + r;
    }
    function liveIsSample(pid) {
      try {
        var flags = window.SX && window.SX.State && window.SX.State.getSampleFlags();
        return !!(flags && flags[pid]);
      } catch (_) { return false; }
    }
    var liveRaterOverride = null;
    function liveOpenedHumanIds() {
      var store = window.FlexcapadesStore;
      var all = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
      if (!all) return [];
      return Object.keys(all).filter(function(id) { return id && !liveIsSample(id); });
    }
    function liveRaterId() {
      var store = window.FlexcapadesStore;
      if (liveRaterOverride && !liveIsSample(liveRaterOverride) && store && store.getProfile(liveRaterOverride)) return liveRaterOverride;
      var active = store && typeof store.getActiveProfileId === "function" ? store.getActiveProfileId() : null;
      if (active && !liveIsSample(active)) return active;
      var parts = negGuideParticipantIds().filter(function(id) { return id && !liveIsSample(id); });
      if (parts.length) return parts[0];
      try {
        var you = localStorage.getItem("sx_you_profile_id");
        if (you && !liveIsSample(you) && store && store.getProfile(you)) return you;
      } catch (_) {}
      // An opened human profile records even when a sample/archetype
      // tab is the active one — archetypes are material, never the
      // recorder, and their being active must not silence the form.
      var opened = liveOpenedHumanIds();
      if (opened.length) return opened[0];
      return null;
    }
    function livePlanSteps() {
      // Plan source, smallest sensible default: the guide queued in
      // Scene Sentinel first (the same plan Sentinel plays), else
      // the generated guide text in the Scene Setter output.
      var play = (typeof window.SX.sxGetGuidePlayState === "function") ? window.SX.sxGetGuidePlayState() : null;
      if (play && Array.isArray(play.steps) && play.steps.length) {
        return { steps: play.steps, source: "Scene Sentinel", play: play };
      }
      if (guideText && guideText.value && typeof window.SX.sxParsePlayGuide === "function") {
        var parsed = window.SX.sxParsePlayGuide(guideText.value);
        if (parsed && parsed.steps && parsed.steps.length) return { steps: parsed.steps, source: "Scene Setter", play: play };
      }
      return { steps: [], source: "", play: play };
    }
    function liveTopicIds() {
      var enc = (typeof window.SX.sxSetterEncounterPlan === "function") ? window.SX.sxSetterEncounterPlan() : null;
      if (enc && Array.isArray(enc.topicIds) && enc.topicIds.length) return enc.topicIds.slice();
      var mt = window.SX && window.SX.sxMapTalkContext;
      if (mt && Array.isArray(mt.topicIds) && mt.topicIds.length) return mt.topicIds.slice();
      return [];
    }
    function livePassesVeil(tid, pid) {
      if (!pid || typeof window.__sxTopicPassesVeil !== "function") return true;
      try { return window.__sxTopicPassesVeil(tid, pid) !== false; } catch (_) { return true; }
    }
    function liveTopicsByStep(steps, pid) {
      var byStep = steps.map(function() { return []; });
      var ids = liveTopicIds().filter(function(tid) { return livePassesVeil(tid, pid); });
      if (ids.length) {
        // Encounter-plan topics in plan order, spread across the
        // steps by elapsed-time share so each widget's time is the
        // step it sits in.
        var total = steps[steps.length - 1].end || 1;
        ids.forEach(function(tid, i) {
          var at = ((i + 0.5) / ids.length) * total;
          var si = steps.findIndex(function(st) { return at >= st.start && at < st.end; });
          if (si < 0) si = at < steps[0].start ? 0 : steps.length - 1;
          if (byStep[si].indexOf(tid) < 0) byStep[si].push(tid);
        });
        // Topics named in a step's own text join that step too, so a
        // question the plan explicitly schedules is never missing
        // from the form just because the encounter list omitted it.
        if (typeof window.SX.sxStewardLiveMatchTopics === "function") {
          var placed = {};
          byStep.forEach(function(a) { a.forEach(function(tid) { placed[tid] = true; }); });
          steps.forEach(function(st, si) {
            window.SX.sxStewardLiveMatchTopics(st.activity + " — " + (st.note || ""))
              .filter(function(tid) { return livePassesVeil(tid, pid) && !placed[tid]; })
              .forEach(function(tid) { placed[tid] = true; byStep[si].push(tid); });
          });
        }
        return byStep;
      }
      // No stored topic list: topics named in each step's own text.
      if (typeof window.SX.sxStewardLiveMatchTopics === "function") {
        steps.forEach(function(st, si) {
          byStep[si] = window.SX.sxStewardLiveMatchTopics(st.activity + " — " + (st.note || ""))
            .filter(function(tid) { return livePassesVeil(tid, pid); });
        });
      }
      return byStep;
    }
    function liveRecorded(pid, tid) {
      var store = window.FlexcapadesStore;
      var r = (pid && store && typeof store.getRating === "function") ? store.getRating(pid, tid) : null;
      return (r && (typeof r === "object" || typeof r === "number")) ? r : {};
    }
    /* Canonical widget adapter (owner order 2026-12-15): Scene
       Sentinel mounts the widget-library widget — the same
       SXPlacardWidget the library page serves, inlined verbatim
       into the app bundle — instead of its old hand-rolled
       per-pole sliders, which ignored the declared shape (a Sage
       diamond topic rendered as four range inputs). The adapter
       owns only seeding and persistence; the widget owns the form.
       Writes are diffed per flank against the seed snapshot, so an
       unrated flank the widget renders with defaults is never
       persisted until the person actually moves it — missing
       stays "no position". */
    function liveTopicWidget(tid, pid) {
      var info = (typeof window.SX.sxStewardLiveTopicInfo === "function") ? window.SX.sxStewardLiveTopicInfo(tid) : null;
      if (!info) return null;
      var box = document.createElement("div");
      box.className = "steward-live-topic";
      box.setAttribute("data-live-topic", tid);
      box.style.cssText = "border:1px solid #1e293b;border-radius:6px;padding:8px;margin:6px 0;background:#020617";
      if (!pid) {
        var note = document.createElement("p");
        note.className = "steward-live-norater";
        note.style.cssText = "font-size:12px;color:#fbbf24;margin:2px 0 6px 0";
        note.textContent = "Not recording — load your profile above to answer this question.";
        box.appendChild(note);
      }
      var mountHost = document.createElement("div");
      mountHost.className = "steward-live-canonical";
      box.appendChild(mountHost);
      var generation = live.generation || 0;
      if (!window.SXPlacardWidget || typeof window.SXPlacardWidget.mount !== "function") {
        mountHost.textContent = info.label + " — widget library unavailable; answer from the Hot List.";
        return box;
      }
      var seeded = window.SX.sxLiveWidgetSeed(info, liveRecorded(pid, tid));
      var snap = seeded.snap;
      var opts = seeded.opts;
      opts.disabled = !pid;
      opts.onChange = function(raw, detail) {
        if (!pid || live.pid !== pid || (live.generation || 0) !== generation) return;
        var actions = window.SX.sxLiveWidgetWritePlan(info, snap, raw, detail);
        if (actions.length) window.SX.sxLiveApplyActions(pid, tid, snap, raw, detail, actions);
      };
      opts.onError = function(message) {
        mountHost.textContent = info.label + " — " + message;
      };
      window.SXPlacardWidget.mount(mountHost, opts);
      return box;
    }
    function liveElapsed() {
      return live.accum + (live.running ? (Date.now() - live.startedAt) / 1000 : 0);
    }
    function liveHighlight(scroll) {
      var wrap = document.getElementById("stewardLiveWidgets");
      if (!wrap || typeof wrap.querySelectorAll !== "function") return;
      wrap.querySelectorAll("[data-live-step]").forEach(function(sec, i) {
        var on = i === live.idx;
        sec.style.outline = on ? "2px solid #38bdf8" : "";
        sec.style.background = on ? "rgba(56,189,248,0.08)" : "";
        if (on) sec.setAttribute("aria-current", "step"); else sec.removeAttribute("aria-current");
        // Auto-scroll follows the highlight only while the widget
        // disclosure is open — never yank scroll when tucked away.
        var liveDisc = document.getElementById("stewardLiveDisclosure");
        if (on && scroll && (!liveDisc || liveDisc.open) && typeof sec.scrollIntoView === "function") sec.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      wrap.querySelectorAll("[data-live-question]").forEach(function(li) {
        var on = Number(li.getAttribute("data-live-question")) === live.idx;
        li.style.outline = on ? "2px solid #38bdf8" : "";
        li.style.background = on ? "rgba(56,189,248,0.12)" : "";
        if (on) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      var clock = document.getElementById("stewardLiveClock");
      if (clock && live.steps.length) {
        var st = live.steps[live.idx];
        clock.textContent = liveFmt(liveElapsed()) + " / " + liveFmt(live.steps[live.steps.length - 1].end)
          + " · step " + (live.idx + 1) + " of " + live.steps.length + (st ? " · " + st.activity : "");
      }
      var sp = document.getElementById("stewardLiveStartPause");
      if (sp) sp.textContent = live.running ? "Pause timer" : "Start timer";
    }
    function liveSetIdx(i, scroll) {
      if (!live.steps.length) return;
      live.idx = Math.max(0, Math.min(live.steps.length - 1, i));
      live.accum = live.steps[live.idx].start;
      if (live.running) live.startedAt = Date.now();
      liveHighlight(scroll !== false);
    }
    function liveTick() {
      if (!live.running || !live.steps.length) return;
      var at = liveElapsed();
      var idx = live.steps.findIndex(function(st) { return at >= st.start && at < st.end; });
      if (idx < 0) idx = at < live.steps[0].start ? 0 : live.steps.length - 1;
      if (idx !== live.idx) { live.idx = idx; liveHighlight(true); }
      else liveHighlight(false);
      if (at >= live.steps[live.steps.length - 1].end) liveStopTimer();
    }
    function liveStopTimer() {
      live.accum = liveElapsed();
      live.running = false;
      if (live.timer) { clearInterval(live.timer); live.timer = null; }
      liveHighlight(false);
    }
    var liveRenderedOnce = false;
    function renderLiveListening(forceOpen) {
      var statusEl = document.getElementById("stewardLiveStatus");
      var controls = document.getElementById("stewardLiveControls");
      var wrap = document.getElementById("stewardLiveWidgets");
      if (!statusEl || !controls || !wrap) return;
      if (live.timer) { clearInterval(live.timer); live.timer = null; }
      live = { steps: [], idx: 0, running: false, startedAt: 0, accum: 0, timer: null, pid: liveRaterId(), generation: (live.generation || 0) + 1 };
      wrap.replaceChildren();
      var plan = livePlanSteps();
      var liveDisc = document.getElementById("stewardLiveDisclosure");
      if (!plan.steps.length) {
        if (liveDisc) liveDisc.open = false;
        controls.hidden = true;
        statusEl.textContent = "The response form appears here when a timed plan is made in Scene Setter or queued in Scene Sentinel.";
        return;
      }
      live.steps = plan.steps;
      // Widget disclosure defaults open when a timed plan populates
      // the form; a later re-render keeps the person's tuck-away
      // choice unless the room was explicitly opened (forceOpen).
      if (liveDisc && (forceOpen || !liveRenderedOnce)) liveDisc.open = true;
      liveRenderedOnce = true;
      var byStep = liveTopicsByStep(plan.steps, live.pid);
      var topicCount = byStep.reduce(function(n, a) { return n + a.length; }, 0);
      controls.hidden = false;
      var store = window.FlexcapadesStore;
      var raterName = live.pid && store && typeof store.getProfileName === "function" ? store.getProfileName(live.pid) : "";
      statusEl.textContent = "Timed plan from " + plan.source + " — " + plan.steps.length + " steps"
        + (topicCount ? ", " + topicCount + " questions to answer as they come up." : ".")
        + (live.pid ? " Recording as " + (raterName || "you") + "; answers save as you move them."
                    : " Load your profile to record responses.");
      if (!live.pid) {
        // Sliders must never look silently dead: say plainly at the
        // form why they are off, with one-tap load/select.
        var picker = document.createElement("div");
        picker.className = "steward-live-norater";
        picker.style.cssText = "border:1px solid #92400e;border-radius:8px;padding:10px;margin:8px 0;background:rgba(251,191,36,0.08);color:#fde68a;font-size:13px";
        var opened = liveOpenedHumanIds();
        var msg = document.createElement("p");
        msg.style.cssText = "margin:0 0 8px 0";
        msg.textContent = opened.length
          ? "These sliders are off because no recording profile is selected. Record as:"
          : "These sliders are off because no profile is loaded. Load your profile to record responses:";
        picker.appendChild(msg);
        opened.forEach(function(id) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "action-btn";
          b.setAttribute("data-live-rater", id);
          b.style.cssText = "padding:4px 12px;font-size:13px;margin:0 6px 6px 0;outline:2px solid #38bdf8";
          b.textContent = "Record as " + ((store && store.getProfileName(id)) || "profile");
          b.addEventListener("click", function() {
            liveRaterOverride = id;
            if (store && typeof store.setActiveProfileId === "function") store.setActiveProfileId(id);
            renderLiveListening(false);
          });
          picker.appendChild(b);
        });
        var load = document.createElement("button");
        load.type = "button"; load.className = "action-btn";
        load.setAttribute("data-live-rater", "load");
        load.style.cssText = "padding:4px 12px;font-size:13px;margin:0 6px 6px 0";
        load.textContent = "Load your profile";
        load.addEventListener("click", function() {
          var add = document.querySelector("[data-add-profile]");
          if (add) add.click();
        });
        picker.appendChild(load);
        wrap.appendChild(picker);
      }
      // Dual-tab question list (2026-12-12, owner ruling): the
      // session's questions named in order at the top of Sentinel,
      // exact Hot List topic names, current step highlighted, so
      // the person can follow along in the second tab and find
      // each topic in the Hot List. Clicking jumps to that step.
      if (topicCount) {
        var qBox = document.createElement("nav");
        qBox.setAttribute("aria-label", "Questions for this session, in order");
        qBox.style.cssText = "border:1px solid #1e293b;border-radius:8px;padding:8px;margin:8px 0";
        var qHead = document.createElement("div");
        qHead.style.cssText = "font-size:13px;color:#e2e8f0;font-weight:600;margin-bottom:4px";
        qHead.textContent = "Questions for this session, in order — rate each in the Hot List tab as it comes up:";
        qBox.appendChild(qHead);
        var qOl = document.createElement("ol");
        qOl.style.cssText = "margin:0;padding-left:22px;font-size:13px;color:#cbd5e1";
        plan.steps.forEach(function(st, si) {
          byStep[si].forEach(function(tid) {
            var info = (typeof window.SX.sxStewardLiveTopicInfo === "function") ? window.SX.sxStewardLiveTopicInfo(tid) : null;
            var li = document.createElement("li");
            li.setAttribute("data-live-question", String(si));
            li.style.cssText = "border-radius:4px;padding:2px 6px;cursor:pointer";
            li.textContent = info ? info.label : tid;
            li.addEventListener("click", function() { liveSetIdx(si, true); });
            qOl.appendChild(li);
          });
        });
        qBox.appendChild(qOl);
        wrap.appendChild(qBox);
      }
      plan.steps.forEach(function(st, si) {
        var sec = document.createElement("section");
        sec.setAttribute("data-live-step", String(si));
        sec.style.cssText = "border:1px solid #1e293b;border-radius:8px;padding:8px;margin:8px 0";
        var head = document.createElement("div");
        head.style.cssText = "font-size:13px;color:#e2e8f0;font-weight:600";
        head.textContent = "[" + liveFmt(st.start) + "–" + liveFmt(st.end) + "] " + st.activity;
        sec.appendChild(head);
        if (st.note) {
          var note = document.createElement("p");
          note.style.cssText = "font-size:12px;color:#94a3b8;margin:2px 0 4px 0";
          note.textContent = st.note;
          sec.appendChild(note);
        }
        byStep[si].forEach(function(tid) {
          var w = liveTopicWidget(tid, live.pid);
          if (w) sec.appendChild(w);
        });
        wrap.appendChild(sec);
      });
      // Mirror Scene Sentinel playback when it is already running;
      // otherwise wait at the first step for Start timer / Next.
      if (plan.play && plan.play.on) {
        live.accum = plan.play.elapsedSec || 0;
        live.running = !plan.play.paused;
        live.startedAt = Date.now();
        if (live.running) live.timer = setInterval(liveTick, 500);
        var idx = plan.steps.findIndex(function(st) { return live.accum >= st.start && live.accum < st.end; });
        live.idx = idx < 0 ? 0 : idx;
      }
      liveHighlight(false);
    }
    window.SX.sxRenderStewardLiveListening = function() { renderLiveListening(false); };
    (function bindLiveControls() {
      var sp = document.getElementById("stewardLiveStartPause");
      var prev = document.getElementById("stewardLivePrev");
      var next = document.getElementById("stewardLiveNext");
      if (sp) sp.addEventListener("click", function() {
        if (live.running) { liveStopTimer(); return; }
        if (!live.steps.length) return;
        if (liveElapsed() >= live.steps[live.steps.length - 1].end) { live.accum = 0; live.idx = 0; }
        live.running = true;
        live.startedAt = Date.now();
        if (live.timer) clearInterval(live.timer);
        live.timer = setInterval(liveTick, 500);
        liveHighlight(false);
      });
      if (prev) prev.addEventListener("click", function() { liveSetIdx(live.idx - 1); });
      if (next) next.addEventListener("click", function() { liveSetIdx(live.idx + 1); });
    })();
    function resetConfirmations() {
      var box=el("Confirmations"); box.replaceChildren(); box.hidden=true;
      if(!room)return;
      room.confirmed.clear();
      if(!room.proposal)return;
      box.hidden=false;
      roomHumanNames(room).forEach(function(name){
        var label=document.createElement("label"), input=document.createElement("input");
        input.type="checkbox"; input.addEventListener("change",function(){
          if(!room)return; if(input.checked)room.confirmed.add(name);else room.confirmed.delete(name);render();
        });
        label.appendChild(input); label.appendChild(document.createTextNode(" "+name+" confirms this exact revision")); box.appendChild(label);
      });
    }
    function stopAudio(){
      if(recognition){try{recognition.abort();}catch(_){}recognition=null;}
      if(window.speechSynthesis)window.speechSynthesis.cancel();
    }
    // Reason weights (Steward voice-driven weighting, 2026-12-07): the
    // Steward maps what participants say to the room's reason IDs and, on
    // request, emits a <<<REASON_WEIGHTS_START>>> block. The parser below
    // is strict, mirroring the guide-block contract: balanced markers,
    // every reason ID must be in the room's reasonTopics, every weight an
    // integer in [-100, 100], every basis stated|inferred, every name a
    // room participant. A malformed block or an unknown ID rejects the
    // WHOLE block (never a partial write). The read-back is a proposal
    // like the guide revision: it is shown for the owning participant to
    // correct and confirm, and weights are written to the profile store
    // only after that participant confirms. It is never persisted with
    // the transcript.
    function reasonLookup(data) {
      var map = {};
      (data.reasonTopics || []).forEach(function (t) {
        Object.keys(t.poles || {}).forEach(function (pk) {
          (t.poles[pk] || []).forEach(function (r) {
            if (r && r.id) map[r.id] = { topicId: t.topicId, text: r.text };
          });
        });
      });
      return map;
    }
    function extractReasonWeightsBlock(rawText, data) {
      var src = String(rawText || "");
      var openTag = "<<<REASON_WEIGHTS_START>>>", closeTag = "<<<REASON_WEIGHTS_END>>>";
      var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
      if (!starts && !ends) return { delimited: false, invalid: false, weights: [] };
      if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, weights: [] };
      var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
      if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, weights: [] };
      var body = src.slice(sIdx + openTag.length, eIdx).trim();
      if (!body) return { delimited: true, invalid: true, weights: [] };
      var lookup = reasonLookup(data);
      var names = data.names || [], castIds = data.castIds || [];
      var weights = [], invalid = false, seen = {};
      body.split(/\r?\n/).forEach(function (line) {
        if (invalid) return;
        line = line.trim();
        if (!line) return;
        var parts = line.split("|").map(function (p) { return p.trim(); });
        if (parts.length !== 4) { invalid = true; return; }
        var name = parts[0], rid = parts[1], wStr = parts[2], basis = parts[3];
        var ni = names.indexOf(name);
        if (ni < 0 || !castIds[ni]) { invalid = true; return; }
        var info = lookup[rid];
        if (!info) { invalid = true; return; }
        if (!/^-?\d+$/.test(wStr)) { invalid = true; return; }
        var w = parseInt(wStr, 10);
        if (w < -100 || w > 100) { invalid = true; return; }
        if (basis !== "stated" && basis !== "inferred") { invalid = true; return; }
        var key = castIds[ni] + "|" + rid;
        var entry = { name: name, profileId: castIds[ni], topicId: info.topicId, reasonId: rid, text: info.text, weight: w, basis: basis };
        if (seen[key] !== undefined) weights[seen[key]] = entry; else { seen[key] = weights.length; weights.push(entry); }
      });
      if (invalid || !weights.length) return { delimited: true, invalid: true, weights: [] };
      return { delimited: true, invalid: false, weights: weights };
    }
    function clearReasonReadback() {
      var box = el("ReasonWeights"); if (box) { box.replaceChildren(); box.hidden = true; }
      var btn = el("ApplyReasons"); if (btn) btn.disabled = true;
      if (room) room.reasonReadback = null;
    }
    function renderReasonReadback() {
      var box = el("ReasonWeights"), btn = el("ApplyReasons");
      if (!box || !btn) return;
      box.replaceChildren(); box.hidden = true; btn.disabled = true;
      if (!room || !room.reasonReadback || !room.reasonReadback.weights.length) return;
      box.hidden = false;
      var byName = {};
      room.reasonReadback.weights.forEach(function (w, i) {
        (byName[w.name] || (byName[w.name] = [])).push({ w: w, i: i });
      });
      Object.keys(byName).forEach(function (name) {
        var h = document.createElement("p");
        h.textContent = name + " — the Steward heard these reasons. Correct any weight, drop any reason that is not yours, then confirm.";
        box.appendChild(h);
        byName[name].forEach(function (item) {
          var w = item.w;
          var row = document.createElement("label");
          var num = document.createElement("input");
          num.type = "number"; num.min = "-100"; num.max = "100"; num.step = "25"; num.value = String(w.weight);
          num.setAttribute("data-rw-index", String(item.i));
          num.setAttribute("aria-label", "Weight for: " + w.text);
          var drop = document.createElement("input");
          drop.type = "checkbox"; drop.setAttribute("data-rw-drop", String(item.i));
          drop.setAttribute("aria-label", "Drop this reason");
          row.appendChild(document.createTextNode(w.text + " (" + w.basis + ") "));
          row.appendChild(num);
          row.appendChild(document.createTextNode(" "));
          row.appendChild(drop);
          row.appendChild(document.createTextNode(" drop"));
          box.appendChild(row);
        });
        var cl = document.createElement("label"), ci = document.createElement("input");
        ci.type = "checkbox"; ci.setAttribute("data-rw-confirm", name);
        ci.addEventListener("change", function () { syncReasonApplyButton(); });
        cl.appendChild(ci);
        cl.appendChild(document.createTextNode(" " + name + " confirms this read — apply these weights"));
        box.appendChild(cl);
      });
      syncReasonApplyButton();
    }
    function syncReasonApplyButton() {
      var btn = el("ApplyReasons"); if (!btn) return;
      var box = el("ReasonWeights"); if (!box) { btn.disabled = true; return; }
      var any = box.querySelector("input[data-rw-confirm]:checked");
      btn.disabled = !any;
    }
    // Persistence (2026-12-05, owner-ordered): the conversation is saved on
    // this device only when every named participant agrees to keep it. The
    // stored copy is keyed by a hash of the room's full context (participants,
    // guide text, operation, revision), so a different room never restores
    // another room's transcript. All storage access is guarded: when
    // localStorage is unavailable the room simply stays in-memory.
    function fnv1aHex(s) {
      var h = 0x811c9dc5, i;
      for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return ("0000000" + h.toString(16)).slice(-8);
    }
    function roomStorageKey(d) { return "sx_steward_room_" + fnv1aHex(JSON.stringify(d)); }
    function storeGet(k) { try { if (typeof localStorage === "undefined") return null; return localStorage.getItem(k); } catch (_) { return null; } }
    function storeSet(k, v) { try { if (typeof localStorage === "undefined") return false; localStorage.setItem(k, v); return true; } catch (_) { return false; } }
    function storeRemove(k) { try { if (typeof localStorage === "undefined") return; localStorage.removeItem(k); } catch (_) {} }
    function persistKey() { return room ? roomStorageKey(room.data) : null; }
    function savePersisted() {
      if (!room || room.persistAgreed.size !== roomHumanNames(room).length) return false;
      var k = persistKey(); if (!k) return false;
      var payload = { v: 1, data: room.data, turns: room.turns.slice(0, 200), provider: room.provider, model: room.model, persistAgreed: Array.from(room.persistAgreed), savedAt: new Date().toISOString() };
      try { return storeSet(k, JSON.stringify(payload)); } catch (_) { return false; }
    }
    function clearStored() { var k = persistKey(); if (k) storeRemove(k); }
    function loadPersisted(r) {
      var k = roomStorageKey(r.data), raw = storeGet(k), p = null, i;
      if (!raw) return null;
      try { p = JSON.parse(raw); } catch (_) { storeRemove(k); return null; }
      if (!p || p.v !== 1 || !Array.isArray(p.turns) || !Array.isArray(p.persistAgreed) || !p.data) { storeRemove(k); return null; }
      if (JSON.stringify(p.data) !== JSON.stringify(r.data)) { storeRemove(k); return null; }
      var humanNames = roomHumanNames(r);
      if (p.persistAgreed.length !== humanNames.length) { storeRemove(k); return null; }
      for (i = 0; i < p.persistAgreed.length; i++) { if (humanNames.indexOf(p.persistAgreed[i]) < 0) { storeRemove(k); return null; } }
      return p;
    }
    function renderPersistBoxes() {
      var wrap = el("Persist"), box = el("PersistBoxes");
      box.replaceChildren(); wrap.hidden = true;
      if (!room) return;
      wrap.hidden = false;
      roomHumanNames(room).forEach(function(name) {
        var label = document.createElement("label"), input = document.createElement("input");
        input.type = "checkbox"; input.checked = room.persistAgreed.has(name);
        input.addEventListener("change", function() {
          if (!room) return;
          if (input.checked) room.persistAgreed.add(name); else room.persistAgreed.delete(name);
          if (room.persistAgreed.size === room.data.names.length) savePersisted(); else clearStored();
        });
        label.appendChild(input); label.appendChild(document.createTextNode(" " + name + " agrees to keep this conversation"));
        box.appendChild(label);
      });
    }
    function clear() {
      voiceInterview=false; var vib=el("VoiceInterview"); if(vib)vib.textContent="Start voice interview";
      stopAudio(); serial++; if(pending) pending.abort(); pending=null; room=null;
      el("Turn").value=""; el("Summary").value=""; el("CopyFallback").value=""; el("CopyFallback").hidden=true; resetConfirmations(); clearReasonReadback(); renderPersistBoxes(); el("Consent").checked=false; el("Consent").disabled=false;
      var illEl = el("Illustration"); if (illEl) illEl.disabled=false;
      el("Active").hidden=true; el("Start").disabled=false; render();
    }
    // The room merged into Scene Sentinel (2026-12-12): it is a
    // card inside the Sentinel view, behind its own disclosure
    // triangle. Opening the room lands in Sentinel with the room
    // disclosure open; closing collapses the room and stays in
    // Sentinel. Leaving Sentinel clears the live room (observer
    // below), as leaving the old Steward view did.
    function openRoomView() {
      var safety = document.getElementById("safetyDialog");
      if (safety && !safety.hasAttribute("open")) {
        if (window.SX.sxDialog && typeof window.SX.sxDialog.open === "function") window.SX.sxDialog.open(safety);
        else { safety.hidden = false; safety.setAttribute("open", ""); }
        if (window.SX.sxSentinelRenderAll) window.SX.sxSentinelRenderAll();
      }
      var disc = document.getElementById("stewardRoomSectionDisclosure");
      if (disc) disc.open = true;
      if (dlg && typeof dlg.scrollIntoView === "function") dlg.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    function closeRoomView() {
      var disc = document.getElementById("stewardRoomSectionDisclosure");
      if (disc) disc.open = false;
    }
    // Opening the room is an explicit mode switch: leave every
    // other view so Sentinel is the one view open.
    function closeOtherViews() {
      if (!window.SX.sxDialog || typeof window.SX.sxDialog.closeById !== "function") return;
      ["sceneScoutDialog", "negotiationDialog", "scribeDialog", "scribeChoiceDialog", "outlineDialog"].forEach(function(id) {
        try { window.SX.sxDialog.closeById(id); } catch (_) {}
      });
    }
    // Scribe illustration (2026-12-07, owner-ordered): the talk the Scribe
    // prepared, pasted here for rooms opened outside Scribe. Writes back to
    // the session store on input (bound to the current Scribe prompt when
    // the room came from Scribe, unbound otherwise). The room's context is
    // fixed at open, so the field is disabled once the room starts.
    var roomIllustrationEl = el("Illustration");
    if (roomIllustrationEl) roomIllustrationEl.addEventListener("input", function(){
      if (typeof window.__sxSetScribeIllustration === "function") {
        window.__sxSetScribeIllustration(roomIllustrationEl.value, !!(room && room.fromScribe));
      }
    });
    function stop() {
      liveStopTimer();
      if(typeof window.SX.sxPauseGuideIfRunning==="function") window.SX.sxPauseGuideIfRunning();
      clearStored(); clear(); closeRoomView();
    }
    function closeKeep() {
      liveStopTimer();
      if(typeof window.SX.sxPauseGuideIfRunning==="function") window.SX.sxPauseGuideIfRunning();
      clear(); closeRoomView();
    }
    // One-flush pipeline (2026-12-16): opening the room from Setter
    // accumulates current Scribe details; opening from Scribe
    // accumulates the Setter guide. Neither stage is sent through
    // an LLM first — the facilitator evaluates both once, silently,
    // then starts the live session.
    function pipelineRoomOpts(fromScribe, guideTextValue, cast, rev) {
      var scribe = null;
      try {
        if (window.SX && typeof window.SX.sxScribeStewardContext === "function") {
          scribe = window.SX.sxScribeStewardContext();
        }
      } catch (_) { scribe = null; }
      var setterGuideText = String(guideTextValue || "").trim();
      var base = fromScribe && scribe ? Object.assign({}, scribe)
        : { guideText: setterGuideText, castIds: cast, rev: rev, includeHardExcluded: false };
      if (scribe) {
        base.castIds = Array.from(new Set([].concat(base.castIds || [], scribe.castIds || [])));
        base.topicIds = Array.from(new Set([].concat(base.topicIds || [], scribe.topicIds || [])));
        base.form = scribe.form || base.form;
        base.delivery = scribe.delivery || base.delivery;
        base.length = scribe.length || base.length;
        base.lengthUnit = scribe.lengthUnit || base.lengthUnit;
        base.detail = scribe.detail || base.detail;
        base.brief = scribe.brief || base.brief;
        base.illustration = scribe.illustration || base.illustration;
        base.scribePromptText = scribe.promptText || "";
        base.scribeScopeText = String(scribe.guideText || "").trim();
        if (!base.operation) base.operation = scribe.operation || "";
      }
      base.setterGuideText = setterGuideText;
      if (setterGuideText) {
        // Timed Setter guide is the conducting guide; Scribe scope
        // rides alongside in scribeScopeText, never replacing it.
        base.guideText = setterGuideText;
        if (fromScribe) base.discussionOnly = false;
      }
      base.rev = rev;
      base.includeHardExcluded = false;
      base.pipeline = { mode: "one-flush", intermediateLlm: false, stages: [
        { stage: "Scene Setter", status: setterGuideText ? "guide carried" : "no guide text yet", detail: setterGuideText ? "timed guide" : "" },
        { stage: "Scene Scribe", status: scribe ? "details carried" : "no Scribe scope yet", detail: scribe ? (scribe.form || "discussion") : "" },
        { stage: "Scene Sentinel room", status: "context carried", detail: "no intermediate LLM" },
        { stage: "MCP/voice facilitator", status: "one flush", detail: "evaluate guide + Scribe silently, then start" }
      ]};
      return base;
    }
    function open(fromSentinel, fromScribe) {
      clear();
      renderLiveListening(true);
      closeOtherViews();
      // Pre-fill the illustration field from the session store (whatever the
      // Scribe staged — BYOK result via Send to Steward, or a paste-back).
      // The binding check in the getter withholds a stale illustration.
      var storedIll = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
      var illField = el("Illustration"); if (illField) { illField.value = storedIll; illField.disabled = false; }
      el("Disclosure").textContent=""; el("Provider").textContent="";
      try{
        var engine=window.SX.sxStewardEngine, guide=fromSentinel&&engine?engine.getGuideState():null;
        var text=guide&&guide.text||(guideText&&guideText.value)||"", cast=negGuideParticipantIds();
        // Zero profiles, no selection yet (2026-12-09, owner ruling):
        // the room needs topics and voices to talk about — start the
        // default selection (the whole map) and re-open the room on
        // it. No picker. The room view itself stays closed until the
        // selection exists.
        if (typeof window.SX.sxZeroProfileSelected === "function" && window.SX.sxZeroProfileSelected()
            && !(typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive())) {
          if (typeof window.SX.sxMapTalkStartDefault === "function" && window.SX.sxMapTalkStartDefault()) open(fromSentinel, fromScribe);
          return;
        }
        // Zero-profile (2026-12-07, reworked; Gap 3): the room is
        // entered from a standard scene view with no profile loaded
        // — the Scribe's Send to Steward / Open room (fromScribe),
        // or the header menu while the zero-profile selection is in
        // effect. Baseline is the Scribe illustration (required);
        // the Setter outline is an enhancement when present.
        // Readiness: illustration + 1 human (the user) + operation
        // + model. Archetype voices are NOT a readiness requirement
        // — they are the material, not participants.
        var mtCtx = window.SX && window.SX.sxMapTalkContext;
        var isMapTalkRoom = !!(mtCtx && mtCtx.archetypeIds && mtCtx.archetypeIds.length && (fromScribe || (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive())));
        if (isMapTalkRoom) {
          // The outline is the context's outline (recorded when the
          // Setter generated it) — never the textarea's possibly
          // stale personal guide. The illustration is the session
          // store's (Send to Steward stages it there).
          var mtOutline = String(mtCtx.outline || "").trim();
          var mtOpts = { mapTalk: mtCtx, guideText: mtOutline, illustration: storedIll, rev: ((guide&&guide.revision)||0)+1, topicIds: (mtCtx.topicIds || []).slice() };
          var mtData = window.SX.sxSceneStewardPromptData(mtOpts);
          var mtProvider = fromScribe ? core.getActiveProvider(document.getElementById("scribeAiProvider")) : getActiveProvider();
          var mtModel = fromScribe ? document.getElementById("scribeGeminiModel")?.value : modelSelect && modelSelect.value;
          var mtMissing = [];
          if (!mtData.illustration.trim()) mtMissing.push("a Scribe illustration — generate one in Scene Scribe and send it to the room first");
          if (!mtData.operation) mtMissing.push("an operation");
          if (!mtModel) mtMissing.push("an AI model");
          if (mtData.names.length !== mtCtx.archetypeIds.length || new Set(mtData.names).size !== mtCtx.archetypeIds.length) mtMissing.push("a distinct name for every voice");
          if (mtMissing.length) {
            el("Start").disabled = true;
            status("Not ready yet — missing: " + mtMissing.join("; ") + ". Add what is missing, then reopen the room.");
            openRoomView(); return;
          }
          room = { opts: mtOpts, data: mtData, provider: mtProvider, model: mtModel, turns: [], proposal: "", reasonReadback: null, confirmed: new Set(), persistAgreed: new Set(), started: false, fromSentinel: fromSentinel, fromScribe: fromScribe, mapTalk: true };
          var mtSaved = loadPersisted(room);
          if (mtSaved) {
            room.turns = mtSaved.turns.slice(0, 200);
            mtSaved.persistAgreed.forEach(function(n){ room.persistAgreed.add(n); });
          }
          renderPersistBoxes(); render();
          el("Disclosure").textContent = mtData.disclosure + " · " + mtData.names.join(", ") + " · " + mtData.operation;
          el("Provider").textContent = mtProvider + " / " + mtModel;
          status(mtSaved && mtSaved.turns.length ? "Restored saved conversation (" + room.turns.length + " turns). Confirm group agreement before starting." : "Confirm group agreement before starting.");
          openRoomView(); return;
        }
        var opts=pipelineRoomOpts(fromScribe,text,cast,((guide&&guide.revision)||0)+1);
        if(!opts){el("Start").disabled=true;status("No eligible shared Scribe topics. Select two or more participants and review the scope.");openRoomView();return;}
        text=opts.guideText;cast=opts.castIds;
        var data=window.SX.sxSceneStewardPromptData(opts), provider=fromScribe?core.getActiveProvider(document.getElementById("scribeAiProvider")):getActiveProvider(), model=fromScribe?document.getElementById("scribeGeminiModel")?.value:modelSelect&&modelSelect.value;
        if(!text.trim()||cast.length<1||!data.operation||data.names.length!==cast.length||new Set(data.names).size!==cast.length||!model){
          el("Start").disabled=true;
          // Name what is actually missing instead of listing every
          // precondition: the old one-size message left users guessing
          // which of the four was absent (and a silent-looking room
          // when the missing piece was not obvious).
          var missing=[];
          if(!text.trim())missing.push(fromSentinel?"a guide queued in Scene Sentinel (or drafted in the Scene Setter)":"a guide in the Scene Setter");
          if(cast.length<1)missing.push("at least one selected participant");
          else if(data.names.length!==cast.length||new Set(data.names).size!==cast.length)missing.push("a distinct name for every participant (two participants share a name — rename one in its profile, then reopen)");
          if(!data.operation)missing.push("an operation");
          if(!model)missing.push("an AI model");
          status("Not ready yet — missing: "+missing.join("; ")+". Add what is missing, then reopen the room.");
          openRoomView(); return;
        }
        room={opts:opts,data:data,provider:provider,model:model,turns:[],proposal:"",reasonReadback:null,confirmed:new Set(),persistAgreed:new Set(),started:false,fromSentinel:fromSentinel,fromScribe:fromScribe};
        var saved=loadPersisted(room);
        if(saved){
          room.turns=saved.turns.slice(0,200);
          saved.persistAgreed.forEach(function(n){room.persistAgreed.add(n);});
        }
        renderPersistBoxes(); render();
        el("Disclosure").textContent=data.disclosure+" · "+data.names.join(", ")+" · "+data.operation;
        el("Provider").textContent=provider+" / "+model; status(saved&&saved.turns.length?"Restored saved conversation ("+room.turns.length+" turns). Confirm group agreement before starting.":"Confirm group agreement before starting.");
      }catch(_){
        clear(); el("Disclosure").textContent="";el("Provider").textContent="";
        el("Start").disabled=true; status("Could not prepare the room. Check the guide, participants and provider, then reopen.");
      }
      openRoomView();
    }
    el("Start").onclick=function(){
      if(!room||!el("Consent").checked)return status("Confirm everyone's agreement first.");
      // Sync the Scribe illustration into the room opts before starting.
      // The field writes back to the session store on input; the getter
      // applies the prompt-binding check, so a stale illustration never
      // starts a room. The field is disabled from here on: the room's
      // context is fixed at open, and changing it requires reopening.
      var illNow = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
      if (illNow !== (room.opts.illustration || "")) {
        room.opts.illustration = illNow;
        room.data = window.__sxSceneStewardPromptData(room.opts);
        el("Disclosure").textContent = room.data.disclosure + " · " + room.data.names.join(", ") + " · " + room.data.operation;
      }
      var illEl = el("Illustration"); if (illEl) illEl.disabled = true;
      room.started=true; el("Start").disabled=true; el("Consent").disabled=true; el("Active").hidden=false;
      el("Speaker").replaceChildren(); roomHumanNames(room).forEach(function(name){var o=document.createElement("option");o.value=name;o.textContent=name;el("Speaker").appendChild(o);});
      el("Speaker").selectedIndex=-1; status("Select your own name before contributing.");
    };
    function add(pass){
      if(!room||!room.started||pending)return;
      var name=el("Speaker").value, value=pass?"Pass.":el("Turn").value.trim();
      if(!name||!value)return status("Select your name and enter a contribution.");
      if(room.turns.length>=200)return status("Local room limit reached. Start a fresh room from the reviewed guide.");
      room.turns.push({role:"user",content:name+": "+value});room.proposal="";resetConfirmations();clearReasonReadback();savePersisted();
      el("Turn").value="";el("Speaker").selectedIndex=-1;render();status("Added locally. Invite Steward when ready.");
    }
    el("Send").onclick=function(){add(false);};el("Pass").onclick=function(){add(true);};
    function currentContext(here){

      var engineNow=window.SX.sxStewardEngine, active=here.fromSentinel&&engineNow?engineNow.getGuideState():null;
      var currentText=active&&active.text||(guideText&&guideText.value)||"";
      // Zero-profile (2026-12-07, reworked): the room's context
      // is the selection (voices + outline), never the personal
      // participants or the Scribe's 2+ profile context. The
      // illustration is the session store's — the Start handler
      // syncs it into the opts, so the context check reads the same
      // store. A changed outline or illustration correctly fails the
      // match (the room's context is fixed at open) and the room
      // rejects with "Disclosure changed", as a personal room does.
      if (here.mapTalk) {
        var mt = window.SX && window.SX.sxMapTalkContext;
        if (!mt || !mt.archetypeIds || !mt.archetypeIds.length) return null;
        var mtIll = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
        var mtOpts = { mapTalk: mt, guideText: String(mt.outline || "").trim(), illustration: mtIll, rev: ((active&&active.revision)||0)+1 };
        return window.SX.sxSceneStewardPromptData(mtOpts);
      }
      var currentOpts=pipelineRoomOpts(here.fromScribe,currentText,here.fromScribe?(here.opts.castIds||[]):negGuideParticipantIds(),((active&&active.revision)||0)+1);
      return currentOpts && window.SX.sxSceneStewardPromptData(currentOpts);
    }
    function contextMatches(here){
      try{return JSON.stringify(currentContext(here))===JSON.stringify(here.data);}catch(_){return false;}
    }
    function rejectContext(message){
      clearStored();clear();el("Start").disabled=true;el("Disclosure").textContent="";el("Provider").textContent="";status(message);
    }
    async function invite(synth){
      if(!room||!room.started||pending)return;
      var here=room,ticket=++serial;
      if(here.turns.length>=200)return status("Local room limit reached. End this room and start fresh.");
      if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified. Reopen and renew agreement.");
      here.proposal="";resetConfirmations();clearReasonReadback();
      var recent=here.turns.slice(-12), recap=el("Summary").value.trim();
      var messages=[];
      if(here.turns.length>recent.length)messages.push({role:"user",content:"Earlier turns omitted from this provider context. Do not infer their contents or consent. "+(recap?"Group-entered recap (not authorization): "+recap:"No recap supplied.")});
      else if(recap)messages.push({role:"user",content:"Group-entered recap (not authorization): "+recap});
      messages=messages.concat(recent.map(function(t){return {role:t.role,content:t.content};}));
      var roomBridge=window.SX.sxSentinelRoom;
      var roomState=roomBridge&&typeof roomBridge.roomStateForLlm==="function"?roomBridge.roomStateForLlm():null;
      messages.push({role:"user",content:(synth?"Human invitation: Synthesize.":"Human invitation: facilitate the next useful exchange.")+
        (roomState?"\n\nCURRENT MULTI-DEVICE ROOM STATE (host-supplied; values/completion only where disclosure permits):\n"+roomState+
          "\nMANDATORY TOPIC–WIDGET SYNCHRONIZATION: before this reply introduces, advances to, skips to, meanders to, or returns to any different topic, resolve its exact ID and end the reply with exactly one ROOM_FOCUS marker for that destination topic; only then discuss it. A participant saying next/skip/move on, your own decision to change topics, session opening, and returning to an earlier topic all require the marker first. Remaining on the same topic does not. Outside-agenda topics wait for host Allow and are not current until confirmed. Track conversational topic separately from last confirmed room topic and check they match before replying; never claim a transition succeeded without confirmation.\nDISCUSSED-REASON HIGHLIGHTS: when this reply discusses or prompts specific recorded reasons on the current topic, also end it with exactly one silent ROOM_REASONS marker: <<<ROOM_REASONS>>> then a line topic=<exact current topic ID> | mode=add, then one line per reason reason=<exact reason ID> | pole=<exact pole key> | flank=advocacy or receptivity (give/receive on activity maps) | state=discussed or prompted, then <<<ROOM_REASONS_END>>>. Highlight only the few reasons genuinely in play, never the whole list; phones shade/flash them and every reason is tappable to tag influential in their pole selection, discussed or not, privately on each own profile with no taps/counts/names returned to you — unless a person explicitly signals undiscussed picks, which arrives as an [undiscussed influential reason] comment naming only those reasons; then highlight and discuss them, never skipping merely because assent is unanimous or ratings match, since the same rating may rest on different reasons; read it through the encounter operation — Cross similarity, Straight complementarity, Circle Minus difference. Never vocalize IDs or the marker, and highlight none if no recorded reason fits. Synchronization is conversationally invisible: silently synchronize topics and highlight reasons, never announce the tool, marker, widget, sync, or any ID, and mention the widget only when genuinely helpful (a participant is lost or cannot see it); blocking synchronization and verification are unchanged. Facilitation is map-driven, not bound to a single topic or agenda order: meander across topics as the conversation discovers (outside-agenda topics still wait for host Allow), use recognizable reason language verbatim enough that a phone user recognizes it in its pole tip and can multi-select it there, with natural paraphrase and illustration around it, breadcrumb only genuinely unmapped discoveries after confirmation, and do not dwell on increasingly narrow questions at the expense of exploring the map. Speak so a listener can follow entirely by ear, carrying topic, pole, and reason substance in the discussion itself. Notes, breadcrumbs, and reasons carry provenance — who said it, participant testimony vs facilitator observation/hypothesis vs canonical map material, topic/pole/reason, confirmed vs unconfirmed — and facilitator inference is never participant testimony; private/host-shared/Veiled boundaries unchanged.":"")});
      messages=messages.reduce(function(a,m){var last=a[a.length-1];if(last&&last.role===m.role)last.content+="\n"+m.content;else a.push(m);return a;},[]);
      while(messages.length>1 && messages[0].role==="assistant")messages.shift();
      if(messages.some(function(m){return m.content.length>24000;}))return status("Recent contributions exceed provider context; shorten your recap or start a new room.");
      pending=new AbortController();var signal=pending.signal,timer=setTimeout(function(){if(pending&&serial===ticket)pending.abort();},60000);
      render();status("Waiting for Steward…");
      try{
        var key=await core.resolveApiKey(null,here.provider);
        if(signal.aborted||serial!==ticket)return;
        if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified before sending. Reopen and renew agreement.");
        var result=await core.streamTextGeneration({provider:here.provider,model:here.model,apiKey:key,systemPrompt:window.SX.sxBuildSceneStewardPrompt(here.opts),messages:messages,fullPrompt:messages.map(function(m){return m.role+": "+m.content;}).join("\n\n"),useGeminiSystemInstruction:true,signal:signal,maxTokens:1600,temperature:0.5,logPrefix:"Scene Steward"});
        if(serial!==ticket||signal.aborted)return;
        if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified while awaiting reply. Reopen and renew agreement.");
        var reply=String(result.totalText||"").trim();if(!reply)throw Error("Empty reply");
        var focusResult=null;
        if(roomBridge&&typeof roomBridge.applyLlmReply==="function"){
          focusResult=await roomBridge.applyLlmReply(reply,{source:"steward-byok"});
          if(focusResult&&typeof focusResult.text==="string"&&focusResult.text)reply=focusResult.text;
          else if(focusResult&&focusResult.delimited)reply=reply.replace(/<<<ROOM_(?:FOCUS|REASONS)>>>[\s\S]*?<<<ROOM_(?:FOCUS|REASONS)_END>>>/g,"").trim();
        }
        here.turns.push({role:"assistant",content:reply}); savePersisted();
        var engine=window.SX.sxStewardEngine,parsed=engine&&engine.extractDelimitedGuideBlock(reply);
        here.proposal=!here.fromScribe&&!result.hitTokenLimit&&parsed&&parsed.delimited&&parsed.revision===here.data.nextRev&&parsed.parsed.steps.length&&reply.includes("<<<SENTINEL_CHANGELOG_END>>>")?reply:"";
        resetConfirmations();
        var rw=extractReasonWeightsBlock(reply,here.data);
        var focusNote=focusResult&&focusResult.highlighted?" Discussed reasons highlighted on every phone; influential-reason tags stay private."
          :focusResult&&focusResult.moved?" Shared widget moved to the discussed topic on every phone."
          :focusResult&&focusResult.needsApproval?" Outside-agenda topic awaits host Allow in the phone room; widget has not moved yet."
          :focusResult&&focusResult.delimited&&focusResult.invalid?" Room-focus marker was invalid; widget stayed put."
          :focusResult&&focusResult.delimited&&focusResult.error?" "+focusResult.error:"";
        if (rw.delimited && rw.invalid) {
          clearReasonReadback();
          status("Steward replied, but its reason read-back could not be read — ask it to restate the reasons."+focusNote);
        } else if (rw.delimited && rw.weights.length) {
          here.reasonReadback={weights:rw.weights};
          renderReasonReadback();
          status("Steward replied. A reason read-back is ready below — each person corrects and confirms only their own."+(here.proposal?" A guide revision is also awaiting confirmation.":"")+focusNote);
        } else {
          clearReasonReadback();
          status((result.hitTokenLimit?"Reply truncated; no revision available.":"Steward replied. No guide change applied.")+focusNote);
        }
        if(voiceInterview&&room===here){
          // Speak the natural reply only; the focus marker was
          // already parsed silently and stripped from `reply`.
          pending=null;render();
          speakSteward(reply,function(){if(voiceInterview&&room===here)listenOnce();});
        }
      }catch(e){if(serial===ticket){status("Request failed or stopped. No revision applied.");if(voiceInterview){pending=null;listenOnce();}}}
      finally{clearTimeout(timer);if(serial===ticket){pending=null;render();}}
    }
    el("Summary").addEventListener("input",function(){if(room){room.proposal="";resetConfirmations();render();}});
    el("Ask").onclick=function(){invite(false);};el("Synthesize").onclick=function(){invite(true);};
    var applyPastebackBtn=el("ApplyPasteback");
    if(applyPastebackBtn)applyPastebackBtn.onclick=async function(){
      if(!room||!room.started)return status("Start the Steward room first.");
      var box=el("Pasteback"), text=box?String(box.value||"").trim():"";
      if(!text)return status("Paste the external Steward reply first.");
      var bridge=window.SX.sxSentinelRoom;
      if(!bridge||typeof bridge.applyLlmReply!=="function")return status("Phone-room bridge unavailable in this build.");
      var res=await bridge.applyLlmReply(text,{source:"steward-pasteback"});
      var clean=res&&typeof res.text==="string"&&res.text?res.text:text.replace(/<<<ROOM_(?:FOCUS|REASONS)>>>[\s\S]*?<<<ROOM_(?:FOCUS|REASONS)_END>>>/g,"").trim();
      if(clean){room.turns.push({role:"assistant",content:clean});savePersisted();render();}
      if(res&&res.moved){if(box)box.value="";status("External Steward reply applied. Shared widget moved on every phone.");}
      else if(res&&res.needsApproval)status("External Steward reply added. Outside-agenda topic awaits host Allow in the phone room.");
      else if(res&&res.delimited&&res.invalid)status(res.error||"Room-focus marker was invalid; widget stayed put.");
      else if(res&&!res.delimited)status("External Steward reply added, but it carried no room-focus marker; widget stayed put.");
      else status((res&&res.error)||"External Steward reply added; widget stayed put.");
    };
    var openDeviceRoomBtn=el("OpenDeviceRoom");
    if(openDeviceRoomBtn)openDeviceRoomBtn.onclick=function(){
      var bridge=window.SX.sxSentinelRoom;
      if(!bridge||typeof bridge.openAgendaRoom!=="function")return status("Phone-room bridge unavailable in this build.");
      var agenda=bridge.openAgendaRoom();
      status(agenda?"Setter/Scribe agenda loaded into the phone room below. Start the room to get its code and QR."
        :"No Setter/Scribe agenda found yet — prepare a timed plan or Scribe scope first.");
    };
    el("Review").onclick=function(){
      if(!room||!room.proposal||pending||room.confirmed.size!==room.data.names.length)return;
      if(!contextMatches(room))return rejectContext("Disclosure changed or could not be verified; reopen and renew agreement.");
      var proposal=room.proposal;
      clear();closeRoomView();var input=document.getElementById("stewardImportInput");
      if(input&&window.SX.sxStewardEngine){input.value=proposal;window.SX.sxStewardEngine.openImportDialog();}
    };
    el("ApplyReasons").onclick=function(){
      if(!room||!room.reasonReadback||pending)return;
      var box=el("ReasonWeights"); if(!box)return;
      var setFn=window.__sxSetReasonWeight, clearFn=window.__sxClearReasonWeight;
      if(typeof setFn!=="function")return status("Reason weights cannot be saved in this build.");
      var confirmed={};
      box.querySelectorAll("input[data-rw-confirm]:checked").forEach(function (c) { confirmed[c.getAttribute("data-rw-confirm")] = true; });
      var applied=0, dropped=0;
      room.reasonReadback.weights.forEach(function (w, i) {
        if (!confirmed[w.name]) return;
        var dropEl=box.querySelector('input[data-rw-drop="'+i+'"]');
        if (dropEl && dropEl.checked) {
          if (typeof clearFn === "function") clearFn(w.profileId, w.topicId, w.reasonId);
          dropped++;
          return;
        }
        var numEl=box.querySelector('input[data-rw-index="'+i+'"]');
        var val=w.weight;
        if (numEl) { var n=parseInt(numEl.value, 10); if (Number.isFinite(n)) val=Math.max(-100, Math.min(100, n)); }
        if (setFn(w.profileId, w.topicId, w.reasonId, val, "steward-" + w.basis, null, { confirmed: true })) { applied++; try { if (window.SX && typeof window.SX.sxRecordConversationHistory === "function") window.SX.sxRecordConversationHistory(w.profileId, { topic: w.topicId, reasons: [ w.reasonId ], source: "steward-confirmed" }); } catch (_) {} } // read-back checkbox is the person's explicit confirm
      });
      var names=Object.keys(confirmed);
      clearReasonReadback();
      status("Reason weights applied for " + (names.length ? names.join(", ") : "nobody") + " (" + applied + " kept, " + dropped + " dropped). Each person confirmed only their own read-back.");
    };
    el("CopyRoomPrompt").onclick=function(){
      if(!room)return status("Open the room first.");
      var text="";
      try{ text=(typeof window.SX.sxBuildSceneStewardRoomExport==="function")?window.SX.sxBuildSceneStewardRoomExport(room.opts):""; }catch(_){ text=""; }
      if(!text)return status("Could not build the room prompt. Check the guide and participants, then try again.");
      var box=el("CopyFallback"); box.value=text; box.hidden=false; if(typeof box.select==="function")box.select();
      var nav=(typeof navigator!=="undefined")?navigator:null;
      if(nav&&nav.clipboard&&typeof nav.clipboard.writeText==="function"){
        nav.clipboard.writeText(text).then(function(){ status("Room prompt copied. Paste it into any AI chat to run the room there."); }).catch(function(){ status("Clipboard copy blocked — the prompt is shown below; copy it manually."); });
      }else{
        status("Clipboard unavailable — the prompt is shown below; copy it manually.");
      }
    };
    // Voice interview: speak naturally; the app adds the turn,
    // invites the Steward (BYOK, no copy-paste), parses the silent
    // focus marker so every phone shows the topic widget, speaks
    // the reply aloud with the marker stripped, then reopens the
    // microphone. Say "stop voice interview" or tap the button.
    function speakSteward(text, onDone){
      var bridge=window.SX.sxSentinelRoom;
      if(bridge&&typeof bridge.speakText==="function")return bridge.speakText(text,onDone);
      var clean=String(text||"").replace(/<<<[A-Z_]+>>>[\s\S]*?<<<[A-Z_]+_END>>>/g," ").replace(/\s+/g," ").trim();
      if(!clean||!window.speechSynthesis||!window.SpeechSynthesisUtterance){if(onDone)onDone(false);return false;}
      stopAudio();
      var utt=new window.SpeechSynthesisUtterance(clean);
      var voice=window.speechSynthesis.getVoices().find(function(v){return v.localService;});
      if(voice)utt.voice=voice;
      utt.onend=function(){if(onDone)onDone(true);};
      utt.onerror=function(){if(onDone)onDone(false);};
      window.speechSynthesis.speak(utt);
      return true;
    }
    function voiceInterviewButton(){
      var b=el("VoiceInterview");
      if(b)b.textContent=voiceInterview?"Stop voice interview":"Start voice interview";
    }
    function stopVoiceInterview(note){
      voiceInterview=false; voiceInterviewButton(); stopAudio();
      if(note)status(note);
    }
    function listenOnce(){
      if(!voiceInterview||!room||!room.started||pending)return;
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return stopVoiceInterview("Speech recognition unavailable in this browser; voice interview stopped.");
      if(!el("Speaker").value){
        var names=roomHumanNames(room);
        if(names.length)el("Speaker").value=names[0];
      }
      var here=room;
      recognition=new STT();recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=function(e){
        if(room!==here||!voiceInterview)return;
        var said=String(e.results[0][0].transcript||"").trim().slice(0,4000);
        if(!said){listenOnce();return;}
        if(/\bstop (the )?voice interview\b/i.test(said))return stopVoiceInterview("Voice interview stopped.");
        el("Turn").value=said;
        add(false);
        status("Heard you. Asking the Steward…");
        invite(false);
      };
      recognition.onerror=function(e){
        if(!voiceInterview)return;
        if(e&&(e.error==="no-speech"||e.error==="aborted")){listenOnce();return;}
        stopVoiceInterview("Microphone unavailable; voice interview stopped. Type instead, or start it again.");
      };
      recognition.onend=function(){recognition=null;};
      status("Listening — speak naturally. Say “stop voice interview” to end.");
      try{recognition.start();}catch(_){stopVoiceInterview("Microphone could not start; voice interview stopped.");}
    }
    var voiceInterviewBtn=el("VoiceInterview");
    if(voiceInterviewBtn)voiceInterviewBtn.onclick=function(){
      if(voiceInterview)return stopVoiceInterview("Voice interview stopped.");
      if(!room||!room.started)return status("Start the room first, then start the voice interview.");
      if(pending)return status("Wait for the Steward reply first.");
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return status("Speech recognition unavailable in this browser.");
      if(!window.confirm("Voice interview: your speech may go to your browser's speech provider, each turn is sent to the selected AI provider, and replies are read aloud. The room-focus marker is silent and never spoken. Start?"))return;
      voiceInterview=true; voiceInterviewButton();
      // Open with the Steward taking up the current/first topic,
      // unless a conversation is already under way.
      if(!room.turns.length){status("Voice interview started. Asking the Steward to open…");invite(false);}
      else listenOnce();
    };
    el("Voice").onclick=function(){
      if(!room||!room.started||pending||!el("Speaker").value)return status("Select your name first.");
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return status("Speech recognition unavailable in this browser.");
      if(!window.confirm("Speech recognition may send audio to your browser's speech provider. Dictate only your own contribution; review the text before adding it."))return;
      stopAudio(); var here=room, who=el("Speaker").value;
      recognition=new STT();recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=function(e){if(room===here&&el("Speaker").value===who)el("Turn").value=String(e.results[0][0].transcript||"").slice(0,4000);};
      recognition.onerror=function(){status("Dictation unavailable; type instead.");};
      try{recognition.start();}catch(_){status("Dictation unavailable; type instead.");}
    };
    el("Read").onclick=function(){
      if(!room||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return status("Read-aloud unavailable.");
      var last=room.turns.slice().reverse().find(t=>t.role==="assistant");
      if(!last)return status("No Steward reply yet.");
      // Marker/machine blocks are silent: never read them aloud.
      if(!speakSteward(last.content))return status("No local speech voice available.");
    };
    el("Silence").onclick=stopAudio;
    el("Retract").onclick=function(){stop();window.alert("Local conversation cleared. Provider records may remain. Binding limits are unchanged.");};
    el("Stop").onclick=stop;el("Close").onclick=closeKeep;
    // Leaving Sentinel clears the live room and stops the form
    // timer, as leaving the old Steward view did: watch the
    // Sentinel view's open attribute. clear() never touches it.
    var safetyEl = document.getElementById("safetyDialog");
    if (typeof MutationObserver === "function" && safetyEl) {
      try {
        new MutationObserver(function(records) {
          for (var i = 0; i < records.length; i++) {
            if (records[i].attributeName !== "open") continue;
            if (!safetyEl.hasAttribute("open")) { liveStopTimer(); clear(); break; }
          }
        }).observe(safetyEl, { attributes: true, attributeFilter: ["open"] });
      } catch (_) { window.SX.sxErrLog("steward-room-close-watch", _); }
    }
    var a=document.getElementById("setterOpenStewardRoom"),b=document.getElementById("gwOpenStewardRoom");
    if(a)a.onclick=function(){open(false);};if(b)b.onclick=function(){open(true);};
    var c=document.getElementById("scribeOpenStewardRoom");if(c)c.onclick=function(){open(false,true);};
    // Room entry: former Steward entry points land here, in
    // Sentinel. Prefers a guide queued in Scene Sentinel, falls
    // back to the Scene Setter's guide text.
    window.SX.sxOpenStewardRoom = function() { open(true); };
    // No-guide path: leave Sentinel for the Setter. The Setter
    // entry (openNegotiation) carries its own pack gate.
    var pg = document.getElementById("stewardRoomPrepareGuide");
    if (pg) pg.onclick = function() {
      closeRoomView();
      if (window.SX.sxDialog) { try { window.SX.sxDialog.closeById("safetyDialog"); } catch (_) {} }
      var nb = document.getElementById("openNegotiation");
      if (nb) nb.click();
      else if (window.SX.sxDialog) { try { window.SX.sxDialog.openById("negotiationDialog"); } catch (_) {} }
    };
  })();

  // Negotiation guide panel init: default provider to the scene guide
  // panel's provider, then load the shared saved key.
  try {
    if (negGuideProviderSelect && providerSelect) negGuideProviderSelect.value = providerSelect.value;
  } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:1446", _); }
  core.bindKeyControls(negGuideKeyCtx);
  negGuideLoadSavedKey();
  window.addEventListener("sx-ai-key-changed", function() { negGuideLoadSavedKey(); negGuideSyncGenerateLabel(); });
  try {
    if (negGuideModelSelect && modelSelect && modelSelect.value) {
      for (var nmi = 0; nmi < negGuideModelSelect.options.length; nmi++) {
        if (negGuideModelSelect.options[nmi].value === modelSelect.value) { negGuideModelSelect.value = modelSelect.value; break; }
      }
    }
  } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:1455", _); }
  negGuideSetMode("plan");
  refreshNegGuideSignatures();
  refreshSetterStewardDisclosure();
  setInterval(function() { refreshNegGuideSignatures(); }, 1000);

  window.addEventListener("storage", function() {
    loadSavedKey();
    setterSyncGenerateLabel();
    negGuideLoadSavedKey();
    negGuideSyncGenerateLabel();
  });
  var negDialog = document.getElementById("negotiationDialog");
  if (negDialog) {
    negDialog.addEventListener("click", function() {
      setterSyncGenerateLabel();
      refreshNegGuideSignatures();
      refreshSetterStewardDisclosure();
    });
  }
});
