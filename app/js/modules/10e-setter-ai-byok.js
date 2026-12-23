// --------------------------------------------------------------------------
// Setter AI Scene Guide Generator (BYOK - Bring Your Own Key)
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
  var setterAiPanel = document.getElementById("setterAiPanel");
  // Neg-guide/e-sign cluster (10e0-neg-guide-esign.js), created
  // below at its original inline point; null until then. The
  // early references guard on it: before creation the inline
  // cluster's hoisted functions were no-ops on unassigned state
  // (key refresh) or guarded by try/catch (playback sync).
  var negGuide = null;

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
    onStateChange: function() { setterSyncGenerateLabel(); if (negGuide) negGuide.negGuideRefreshKeyUILight(); }
  };

  function loadSavedKey() {
    core.loadSavedKey(keyCtx);
  }

  function setterAiSetupReady() {
    var prov = getActiveProvider();
    return Boolean(core.getStoredOrInputKey(keyInput, prov) || (typeof core.brokerHasKey === "function" && core.brokerHasKey(prov)));
  }

  function setterSyncGenerateLabel() {
    if (!genGuideBtn) return;
    if (!setterAiSetupReady()) {
      genGuideBtn.textContent = "Pick your AI";
      return;
    }
    var hasGuide = guideText && guideText.value && guideText.value.trim().length > 0;
    genGuideBtn.textContent = hasGuide ? "↻ Regenerate story guide" : "✨ Generate story guide with AI";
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
      SexcapadesRuntime.TimerManager.setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    });
  }

  if (sendToScribeBtn) {
    sendToScribeBtn.addEventListener("click", async function() {
      // Setter -> Scribe: hand the guide to Scribe as an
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
        if (setterIsModeration()) await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:156", e); });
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
      await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:205", e); });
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
        alert("Please select at least one profile in Setter first.");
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

      var fetchTimer = /* raw timer: must survive bfcache/pagehide — watchdog: fetch abort deadline */ setTimeout(function() {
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
          logPrefix: "Setter",
          writingPrefix: isMod ? "Writing scene guide with " : "Writing scene guide with ",
          emptyErrorMsg: "Failed to generate scene guide across available models.",
          onStreamChunk: chunkHandler.onStreamChunk,
          onClearTimeout: function() { clearTimeout(fetchTimer); }
        });

        var totalText = chunkHandler.state.totalText || result.totalText || "";
        // Zero-profile (2026-12-07, reworked): the generated
        // outline is the talk's outline — record it on the selection
        // so the Steward and the Session read this session's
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
          console.error("[Setter AI Error]", err);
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

  if (keyInput) keyInput.addEventListener("input", setterSyncGenerateLabel);
  if (guideText) guideText.addEventListener("input", setterSyncGenerateLabel);
  if (saveKeyBtn) saveKeyBtn.addEventListener("click", function() { SexcapadesRuntime.TimerManager.setTimeout(setterSyncGenerateLabel, 0); });
  if (clearKeyBtn) clearKeyBtn.addEventListener("click", function() { SexcapadesRuntime.TimerManager.setTimeout(setterSyncGenerateLabel, 0); });
  if (providerSelect) providerSelect.addEventListener("change", setterSyncGenerateLabel);
  setterSyncGenerateLabel();

  // --------------------------------------------------------------------------
  // Scene Guide Playback Linking (Setter <-> Session)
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
    if (negGuideIsSexSkin() && !setterIsModeration() && negGuide) {
      var gate = negGuide.negGuideSceneUnlockState();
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

  function setterDialogOpen() {
    var d = document.getElementById("negotiationDialog");
    return !!(d && d.hasAttribute("open") && !d.hidden);
  }
  function syncSentinelPlayStatus() {
    /* Freeze guard (2026-12-20): no Setter work while Setter is
       closed; the 500ms tick only serves the open Setter. */
    if (!setterDialogOpen()) return;
    if (typeof window.SX.sxGetGuidePlayState !== "function") return;
    var st = window.SX.sxGetGuidePlayState();
    var sPlayBtn = document.getElementById("setterPlayBtn");
    var pgPlayBtn = document.getElementById("setterPlayGuidePlayBtn");
    var dot = document.getElementById("setterPlayDot");
    var live = document.getElementById("setterLivePlayStatus");

    // Conversation-complete detection: if the scene guide played
    // through in Session, the e-signature opens (end of conversation).
    if (negGuide) {
      try { negGuide.negGuideCheckPlanPlayedThrough(st); } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:351", _); }
    }

    var mm = String(Math.floor(st.elapsedSec / 60)).padStart(2, "0");
    var ss = String(st.elapsedSec % 60).padStart(2, "0");
    var timeStr = mm + ":" + ss;

    if (st.on && !st.paused) {
      if (sPlayBtn) sPlayBtn.textContent = "⏸ Pause (" + timeStr + ")";
      if (pgPlayBtn) pgPlayBtn.textContent = "⏸ Pause Guide";
      if (negGuide && negGuide.negGuidePlayBtn) negGuide.negGuidePlayBtn.textContent = "⏸ Pause Plan";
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
      if (negGuide && negGuide.negGuidePlayBtn) negGuide.negGuidePlayBtn.textContent = "▶ Resume Plan";
      if (dot) {
        dot.style.background = "#facc15";
        dot.style.boxShadow = "0 0 6px #facc15";
      }
      if (live) {
        live.textContent = "Paused at " + timeStr + (st.currentActivity ? (" • " + st.currentActivity) : "");
        live.style.color = "#facc15";
      }
    } else {
      if (sPlayBtn) sPlayBtn.textContent = setterIsModeration() ? "▶ Run in Session" : "▶ Play in Session";
      if (pgPlayBtn) pgPlayBtn.textContent = setterIsModeration() ? "▶ Run in Session" : "▶ Play in Session";
      if (negGuide && negGuide.negGuidePlayBtn) negGuide.negGuidePlayBtn.textContent = setterIsModeration() ? "▶ Run in Session" : "▶ Play in Session";
      if (dot) {
        dot.style.background = "#64748b";
        dot.style.boxShadow = "none";
      }
      if (live) {
        live.textContent = setterIsModeration() ? "Session: Ready to run" : "Session: Ready to play";
        live.style.color = "#cbd5e1";
      }
    }

    // Signature-gate hint on the scene Play buttons (per-profile): name who
    // still needs to sign and which form each person signed, so the block
    // is never silent. Only when a written guide exists (no guide —
    // nothing to sign, no gate). Sex-only (item 64): other skins never
    // show the hint.
    try {
      if (negGuide && negGuideIsSexSkin() && !setterIsModeration()) {
        var gateHint = negGuide.negGuideSceneUnlockState();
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
          if (sPlayBtn) sPlayBtn.setAttribute("data-ui-tooltip", hint);
          if (pgPlayBtn) pgPlayBtn.setAttribute("data-ui-tooltip", hint);
        }
      }
    } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:421", _); }
  }

  /* raw timer: must survive bfcache/pagehide — poll: sentinel play status, no pageshow re-arm */ setInterval(syncSentinelPlayStatus, 500);
  syncSentinelPlayStatus();

  // Negotiation guide + e-sign cluster: extracted verbatim to
  // 10e0-neg-guide-esign.js (2026-12-22), loaded immediately before
  // this module in the feature pack. create() runs here, at exactly
  // the point the cluster ran inline, with this closure's deps
  // passed explicitly; the locals below re-bind what the rest of
  // this init (Steward Phase 0 controls, panel init tail) uses.
  negGuide = window.__sxNegGuide.create({
    core: core,
    keyStatus: keyStatus,
    guideText: guideText,
    getActiveProvider: getActiveProvider,
    setterIsModeration: setterIsModeration,
    negGuideIsSexSkin: negGuideIsSexSkin,
    setterDialogOpen: setterDialogOpen
  });
  var negGuideParticipantIds = negGuide.negGuideParticipantIds;
  var negGuideParticipantNames = negGuide.negGuideParticipantNames;
  var negGuideProviderSelect = negGuide.negGuideProviderSelect;
  var negGuideModelSelect = negGuide.negGuideModelSelect;
  var negGuideKeyCtx = negGuide.negGuideKeyCtx;
  var negGuideLoadSavedKey = negGuide.negGuideLoadSavedKey;
  var negGuideSyncGenerateLabel = negGuide.negGuideSyncGenerateLabel;
  var negGuideSetMode = negGuide.negGuideSetMode;
  var refreshNegGuideSignatures = negGuide.refreshNegGuideSignatures;
  var playGuideTextareaEl = negGuide.playGuideTextareaEl;

  // Steward Phase 0 controls in Setter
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
      await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:1535", e); });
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
          if (stEl) stEl.textContent = "Steward prompt copied for Muse / ChatGPT.";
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

  // In-app Steward room: extracted to 10e1-steward-room.js
  // (semantic extraction, 2026-12-22). It registers its own
  // sxInit and loads immediately after this module in the
  // feature pack; the Setter Phase 0 controls above stay here.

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
  /* raw timer: must survive bfcache/pagehide — poll: signature refresh, no pageshow re-arm */ setInterval(function() { refreshNegGuideSignatures(); }, 1000);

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
