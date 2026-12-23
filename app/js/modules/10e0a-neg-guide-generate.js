// --------------------------------------------------------------------------
// Negotiation guide + e-signature cluster: extracted verbatim from
// 10e-setter-ai-byok.js (2026-12-22), where it sat inside the Setter
// AI sxInit closure. Loaded immediately BEFORE 10e in the feature
// pack (parts order in app/data/build-bundle.py; FEATURE_PARTS
// member); it only publishes the internal window.__sxNegGuide
// bridge. 10e calls create(deps) at exactly the point the cluster
// ran inline, passing its closure deps explicitly, so DOM lookups,
// listener registration, storage keys, and signature state all
// happen at the same time and in the same order as before. The
// returned object carries only what the rest of 10e references.
// --------------------------------------------------------------------------
(function () {
  function createNegGuide(deps) {
    var core = deps.core;
    var keyStatus = deps.keyStatus;
    var guideText = deps.guideText;
    var getActiveProvider = deps.getActiveProvider;
    var setterIsModeration = deps.setterIsModeration;
    var negGuideIsSexSkin = deps.negGuideIsSexSkin;
    var setterDialogOpen = deps.setterDialogOpen;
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
  var negGuideKeyStatus = document.getElementById("setterKeyStatus");
  var negGuideGenBtn = document.getElementById("negGuideGenerateBtn");
  var negGuideStopBtn = document.getElementById("negGuideStopBtn");
  var negGuideModelSelect = document.getElementById("setterGeminiModel"); /* one shared AI control set (Jason, 2026-12-19) */
  var negGuideContainer = document.getElementById("negGuideOutputContainer");
  var negGuideText = document.getElementById("negGuideOutputText");
  var negGuideStatus = document.getElementById("negGuideStatus");
  var negGuideCopyBtn = document.getElementById("negGuideCopyBtn");
  var negGuideCopyPromptBtn = document.getElementById("negGuideCopyPromptBtn");
  var negGuideDownloadBtn = document.getElementById("negGuideDownloadBtn");
  var negGuidePlayBtn = document.getElementById("negGuidePlayBtn");
  var negGuideProviderSelect = document.getElementById("setterAiProvider");
  var negGuideGetKeyLink = document.getElementById("negGuideGetKeyLink");
  var negGuideModePlanBtn = document.getElementById("negGuideModePlanBtn");
  var negGuideModeReadableBtn = document.getElementById("negGuideModeReadableBtn");
  var negGuideSigSection = document.getElementById("negGuideSignatureSection");
  var negGuidePlanSigSection = document.getElementById("negGuidePlanSignatureSection");

  /* Copy/Download surfaced in disclosure headers must not
     toggle the disclosure (Jason, 2026-12-19). */
  document.querySelectorAll(".sx-header-surfaced button").forEach(function(b) {
    b.addEventListener("click", function(ev) { ev.stopPropagation(); });
  });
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
      var stored = SexcapadesRuntime.Storage.local.get(core.getStorageKey(prov)) || "";
      core.updateKeyUI(negGuideKeyStatus, prov, Boolean(stored), "scene guide");
    } catch (_) { window.SX.sxErrLog("03-setter-ai-byok:487", _); }
  }
  function playRefreshKeyUILight() {
    if (!keyStatus) return;
    try {
      var prov = getActiveProvider();
      var stored = SexcapadesRuntime.Storage.local.get(core.getStorageKey(prov)) || "";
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
    // Only the scene guide is timed and playable in Session;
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
      await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:736", e); });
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
      SexcapadesRuntime.TimerManager.setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    });
  }

  /* PDF apparatus removed (Jason, 2026-12-19): Copy + Download (.txt) are the record. jsPDF stays for map export. */

  // Scene guide playback (Jason, 2026-11-28): the timed discussion
  // plan plays in Session like a scene guide. Session's parser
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
      await window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:824", e); });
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
        alert("Please select at least one profile in Setter first.");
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
      var fetchTimer = /* raw timer: must survive bfcache/pagehide — watchdog: fetch abort deadline */ setTimeout(function() {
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
  if (negGuideSaveKeyBtn) negGuideSaveKeyBtn.addEventListener("click", function() { SexcapadesRuntime.TimerManager.setTimeout(negGuideSyncGenerateLabel, 0); });
  if (negGuideClearKeyBtn) negGuideClearKeyBtn.addEventListener("click", function() { SexcapadesRuntime.TimerManager.setTimeout(negGuideSyncGenerateLabel, 0); });
  if (negGuideProviderSelect) negGuideProviderSelect.addEventListener("change", negGuideSyncGenerateLabel);

