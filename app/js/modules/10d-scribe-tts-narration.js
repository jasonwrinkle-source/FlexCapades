// --------------------------------------------------------------------------
// Scribe Story Narration (Gemini TTS Streaming Audio + SpeechSynthesis fallback)
// Exposes window.SX.sxScribeNarrate for live/post narration coordination with
// 02a-scribe-story-gen.js and diagnostic verification.
//
// Refactor split (2026-12-22): this file keeps the panel wiring, speed /
// labelled-output settings, broker settings sync, Play/Stop/Pause and
// live-session entry points, and the sxScribeNarrate export surface.
// Extracted verbatim into feature-pack modules loaded immediately
// before this one, in this order:
//   10d0-scribe-tts-audio-core.js    WSOLA, PCM/WAV/base64, TTS payload
//   10d1-scribe-tts-cast-script.js   voice catalog, cast store, script
//                                    segmentation, auto-casting, brief
//   10d2-scribe-tts-playback.js      playback state S, pause, PCM pump
//   10d3-scribe-tts-orchestration.js live narrator, transport, cast
//                                    panel/audition, multi-cast playback
// The extracted code reaches this init's closure deps through injected
// deps under their original names; the former closure variables live
// on the shared state object S (10d2) and castState (below), same
// names after the dot. Behavior, DOM ids/handlers, storage keys, and
// the sxScribeNarrate surface are unchanged.
// --------------------------------------------------------------------------
window.SX.sxInit(function initScribeTtsNarration() {
  var core = window.SX.sxAiByokCore;
  var keyInput = document.getElementById("scribeGeminiKey");
  var storyText = document.getElementById("scribeStoryText");
  var narrateEngine = document.getElementById("scribeNarrateEngine");
  var geminiVoiceGroup = document.getElementById("scribeGeminiVoiceGroup");
  var geminiVoice = document.getElementById("scribeGeminiVoice");
  var narrateSpeedSelect = document.getElementById("scribeNarrateSpeed");
  var startNarrateBtn = document.getElementById("scribeStartNarrateBtn");
  var pauseNarrateBtn = document.getElementById("scribePauseNarrateBtn");
  var stopNarrateBtn = document.getElementById("scribeStopNarrateBtn");
  var narrateStatus = document.getElementById("scribeNarrateStatus");
  var audioPlayer = document.getElementById("scribeAudioPlayer");

  // --- Extracted-module wiring (see header) ---
  var audioCore = window.__sxScribeTtsAudioCore;
  var createWsolaTimeScaler = audioCore.createWsolaTimeScaler;
  var getAudioPayload = audioCore.getAudioPayload;
  var castScript = window.__sxScribeTtsCastScript.createCastScript({
    labelledOutputOn: function() { return sxLabelledOutputOn(); },
    brokerSyncOut: function() { sxBrokerSyncOut(); }
  });
  var SX_GEMINI_VOICES = castScript.SX_GEMINI_VOICES;
  var sxCastLoadStore = castScript.sxCastLoadStore;
  var sxCastSaveStore = castScript.sxCastSaveStore;
  var sxCastStoredVoice = castScript.sxCastStoredVoice;
  var sxCastStoreVoice = castScript.sxCastStoreVoice;
  var sxKnownCastNames = castScript.sxKnownCastNames;
  var sxParseNarrationScript = castScript.sxParseNarrationScript;
  var sxNarrationVoiceVariation = castScript.sxNarrationVoiceVariation;
  var sxBuildCast = castScript.sxBuildCast;
  var sxBuildCastingBrief = castScript.sxBuildCastingBrief;
  // Current script/cast, shared with 10d3 (formerly the
  // sxCurrentScript/sxCurrentCast closure variables).
  var castState = { script: null, cast: null };
  var browserUtterance = null;
  var liveNarrator = null;
  var livePendingStart = null; // broker-route live start awaiting the broker status check
  var playback = window.__sxScribeTtsPlayback.createPlayback({
    startNarrateBtn: startNarrateBtn,
    pauseNarrateBtn: pauseNarrateBtn,
    stopNarrateBtn: stopNarrateBtn,
    narrateStatus: narrateStatus,
    audioPlayer: audioPlayer,
    getNarrateSpeed: function() { return getNarrateSpeed(); },
    applyAudioPlayerSpeed: function(rateFactor) { applyAudioPlayerSpeed(rateFactor); },
    createWsolaTimeScaler: audioCore.createWsolaTimeScaler,
    decodePcm16ToFloat32: audioCore.decodePcm16ToFloat32,
    finishLive: function() {
      livePendingStart = null;
      if (liveNarrator) {
        try { liveNarrator.finish(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:515", _); }
        liveNarrator = null;
      }
    }
  });
  var S = playback.state;
  var syncNarrationPauseUI = playback.syncNarrationPauseUI;
  var waitIfPaused = playback.waitIfPaused;
  var setNarrationPaused = playback.setNarrationPaused;
  var toggleNarrationPause = playback.toggleNarrationPause;
  var finishNarrationPlayback = playback.finishNarrationPlayback;
  var markNarrationStreamDone = playback.markNarrationStreamDone;
  var narratePumpAudio = playback.narratePumpAudio;
  var narrateEnsureAudioCtxRunning = playback.narrateEnsureAudioCtxRunning;
  var resetNarrationState = playback.resetNarrationState;
  var getPlaybackState = playback.getPlaybackState;
  var orchestration = window.__sxScribeTtsOrchestration.createOrchestration({
    core: core,
    storyText: storyText,
    narrateEngine: narrateEngine,
    geminiVoice: geminiVoice,
    startNarrateBtn: startNarrateBtn,
    pauseNarrateBtn: pauseNarrateBtn,
    stopNarrateBtn: stopNarrateBtn,
    narrateStatus: narrateStatus,
    audioPlayer: audioPlayer,
    getNarrateSpeed: function() { return getNarrateSpeed(); },
    applyAudioPlayerSpeed: function(rateFactor) { applyAudioPlayerSpeed(rateFactor); },
    state: S,
    castState: castState,
    waitIfPaused: playback.waitIfPaused,
    finishNarrationPlayback: playback.finishNarrationPlayback,
    markNarrationStreamDone: playback.markNarrationStreamDone,
    narrateFlushTurnBoundary: playback.narrateFlushTurnBoundary,
    narrateQueuePcmChunk: playback.narrateQueuePcmChunk,
    narrateEnsureAudioCtxRunning: playback.narrateEnsureAudioCtxRunning,
    syncNarrationPauseUI: playback.syncNarrationPauseUI,
    resetNarrationState: playback.resetNarrationState,
    getPlaybackState: playback.getPlaybackState,
    getAudioPayload: audioCore.getAudioPayload,
    narrateBase64ToBytes: audioCore.narrateBase64ToBytes,
    pcmToWavBlob: audioCore.pcmToWavBlob,
    SX_GEMINI_VOICES: castScript.SX_GEMINI_VOICES,
    SX_NEUTRAL_AUDITION_LINES: castScript.SX_NEUTRAL_AUDITION_LINES,
    SX_LABEL_STOPWORDS: castScript.SX_LABEL_STOPWORDS,
    sxSpeakerKey: castScript.sxSpeakerKey,
    sxCastStoredVoice: castScript.sxCastStoredVoice,
    sxCastStoreVoice: castScript.sxCastStoreVoice,
    sxKnownCastNames: castScript.sxKnownCastNames,
    sxSegmentProseBlock: castScript.sxSegmentProseBlock,
    sxParseNarrationScript: castScript.sxParseNarrationScript,
    sxChunkTurnText: castScript.sxChunkTurnText,
    sxHashSpeakerKey: castScript.sxHashSpeakerKey,
    sxNarrationVoiceVariation: castScript.sxNarrationVoiceVariation,
    sxBuildCast: castScript.sxBuildCast,
    sxCastVoiceMap: castScript.sxCastVoiceMap,
    sxBuildCastingBrief: castScript.sxBuildCastingBrief
  });
  var createLiveStoryNarrator = orchestration.createLiveStoryNarrator;
  var sxBrokerNarrationAvailable = orchestration.sxBrokerNarrationAvailable;
  var narrateStreamGeminiAudio = orchestration.narrateStreamGeminiAudio;
  var narratePlayGeminiUnary = orchestration.narratePlayGeminiUnary;
  var sxRefreshCastPanel = orchestration.sxRefreshCastPanel;
  var sxRenderCastList = orchestration.sxRenderCastList;
  var narrateMultiCastGemini = orchestration.narrateMultiCastGemini;
  var narrateMultiCastBrowser = orchestration.narrateMultiCastBrowser;
  var setBrokerRoute = orchestration.setBrokerRoute;

  function getStorageKey(provider) {
    return core ? core.getStorageKey(provider) : "sx_gemini_byok_api_key";
  }

  async function populateTtsModelOptions(apiKey) {
    var select = document.getElementById("scribeNarrateModel");
    if (!select) return;
    var models = [
      "gemini-2.5-pro-preview-tts",
      "gemini-2.5-flash-preview-tts",
      "gemini-3.8-flash-tts",
      "gemini-3.8-flash-lite-tts",
      "gemini-2.5-flash-tts"
    ];
    if (apiKey) {
      try {
        var lmResp = await core.sxGeminiFetch("https://generativelanguage.googleapis.com/v1beta/models", apiKey);
        if (lmResp.ok) {
          var lmData = await lmResp.json();
          if (lmData && lmData.models && Array.isArray(lmData.models)) {
            lmData.models.forEach(function(m) {
              var mName = (m.name || "").replace(/^models\//, "");
              var isGen = m.supportedGenerationMethods && m.supportedGenerationMethods.indexOf("generateContent") !== -1;
              if (isGen && mName.indexOf("-tts") !== -1) {
                if (models.indexOf(mName) === -1) models.push(mName);
              }
            });
          }
        }
      } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:49", _); }
    }
    models.sort(function(a, b) {
      var order = {
        "gemini-2.5-pro-preview-tts": 1,
        "gemini-2.5-flash-preview-tts": 2,
        "gemini-3.8-flash-tts": 3,
        "gemini-2.5-flash-tts": 4,
        "gemini-3.8-flash-lite-tts": 5
      };
      var oa = order[a] || 10, ob = order[b] || 10;
      return oa - ob;
    });
    var savedChoice = "";
    try { savedChoice = SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_model") || ""; } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:63", _); }
    select.innerHTML = "";
    models.forEach(function(m) {
      var opt = document.createElement("option");
      opt.value = m;
      var label = m;
      if (m === "gemini-2.5-pro-preview-tts") label = "Gemini 2.5 Pro TTS (Studio Quality)";
      else if (m === "gemini-2.5-flash-preview-tts") label = "Gemini 2.5 Flash TTS (Latest / Clean)";
      else if (m === "gemini-3.8-flash-tts") label = "Gemini 3.8 Flash TTS";
      else if (m === "gemini-3.8-flash-lite-tts") label = "Gemini 3.8 Flash Lite TTS (Fast / Crackles)";
      opt.textContent = label;
      select.appendChild(opt);
    });
    if (savedChoice && models.indexOf(savedChoice) !== -1) {
      select.value = savedChoice;
    } else {
      select.value = "gemini-2.5-pro-preview-tts";
    }
  }

  function getNarrateSpeed() {
    var sp = 1.0;
    if (narrateSpeedSelect) {
      sp = parseFloat(narrateSpeedSelect.value) || 1.0;
    }
    return Math.max(0.5, Math.min(2.5, sp));
  }

  // The audio element preserves pitch by design (preservesPitch),
  // so a per-participant factor here changes SPEED only — the pitch
  // character on the Gemini path comes from the distinct voice name
  // each participant already gets. The factor defaults to 1 (the
  // global speed alone) for single-voice paths.
  function applyAudioPlayerSpeed(rateFactor) {
    if (!audioPlayer) return;
    var sp = getNarrateSpeed() * (rateFactor || 1);
    try {
      audioPlayer.preservesPitch = true;
      audioPlayer.mozPreservesPitch = true;
      audioPlayer.webkitPreservesPitch = true;
      audioPlayer.defaultPlaybackRate = sp;
      audioPlayer.playbackRate = sp;
    } catch (_) { window.SX.sxErrLog("10d-narration:audio-speed", _); }
  }

  if (narrateSpeedSelect) {
    try {
      var savedSpeed = SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_speed");
      if (savedSpeed && narrateSpeedSelect.querySelector('option[value="' + savedSpeed + '"]')) {
        narrateSpeedSelect.value = savedSpeed;
      }
    } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:97", _); }
    narrateSpeedSelect.addEventListener("change", function() {
      var sp = getNarrateSpeed();
      try { SexcapadesRuntime.Storage.local.set("sx_scribe_narrate_speed", String(sp)); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:100", _); }
      sxBrokerSyncOut();
      if (audioPlayer && !audioPlayer.hidden) {
        applyAudioPlayerSpeed();
      }
      // Mid-playback Web Audio chunks pick up the new speed on the next
      // ~0.3s WSOLA lookahead slice automatically with natural pitch.
      if (S.narrateActive && !S.narratePaused && S.narratePlaybackMode === "webaudio") {
        narratePumpAudio();
      }
    });
  }

  // Labelled output (Phase 1.5): opt-in, default off. When on, the
  // Scribe prompt (05b2 finisher) asks for speaker-labelled turns and
  // sxParseNarrationScript splits on label lines, so attribution is
  // deterministic instead of heuristic. When off, nothing changes.
  var labelledOutputToggle = document.getElementById("scribeLabelledOutput");
  function sxLabelledOutputOn() {
    try { return "1" === SexcapadesRuntime.Storage.local.get("sx_scribe_labelled_output"); } catch (_) { window.SX.sxErrLog("10d-narration-labelled:read", _); }
    return false;
  }
  if (labelledOutputToggle) {
    try { labelledOutputToggle.checked = sxLabelledOutputOn(); } catch (_) { window.SX.sxErrLog("10d-narration-labelled:init", _); }
    labelledOutputToggle.addEventListener("change", function() {
      try { SexcapadesRuntime.Storage.local.set("sx_scribe_labelled_output", labelledOutputToggle.checked ? "1" : "0"); } catch (_) { window.SX.sxErrLog("10d-narration-labelled:save", _); }
      if (typeof window.SX.sxSyncScribePresentation === "function") {
        window.SX.sxSyncScribePresentation(true);
      } else {
        var status = document.getElementById("sceneDownloadStatus");
        if (status) status.textContent = "Presentation changed. Regenerate the prompt to apply it to new writing.";
      }
    });
  }

  function updateNarrateEngineUI() {
    var isGemini = !narrateEngine || narrateEngine.value === "gemini";
    if (geminiVoiceGroup) geminiVoiceGroup.style.display = isGemini ? "flex" : "none";
    var modelGroup = document.getElementById("scribeNarrateModelGroup");
    if (modelGroup) modelGroup.style.display = isGemini ? "flex" : "none";
  }
  if (narrateEngine) narrateEngine.addEventListener("change", updateNarrateEngineUI);
  updateNarrateEngineUI();

  var narrateModelSelect = document.getElementById("scribeNarrateModel");
  if (narrateModelSelect) {
    narrateModelSelect.addEventListener("change", function() {
      try { SexcapadesRuntime.Storage.local.set("sx_scribe_narrate_model", narrateModelSelect.value); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:475", _); }
      sxBrokerSyncOut();
    });
    try {
      var savedInit = SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_model") || "";
      if (savedInit) narrateModelSelect.value = savedInit;
    } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:480", _); }
  }

  // Broker-held narration settings (ruling 11): ai-keys.capades.io holds the
  // TTS model, speed and cast across subdomains. Local storage stays the
  // working copy and the fallback: broker values prime in at load, filling
  // only what local lacks, and local saves write through.
  function sxBrokerSettingsSnapshot() {
    var model = "", speed = "";
    try { model = SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_model") || ""; } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-snap", _); }
    try { speed = SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_speed") || ""; } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-snap", _); }
    return { ttsModel: model, ttsSpeed: speed, cast: sxCastLoadStore() };
  }
  function sxBrokerSyncOut() {
    try { if (core && typeof core.sxBrokerSetSettings === "function") core.sxBrokerSetSettings(sxBrokerSettingsSnapshot()); } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-out", _); }
  }
  function sxBrokerSyncIn() {
    try {
      if (!core || typeof core.sxBrokerGetSettings !== "function") return;
      core.sxBrokerGetSettings().then(function(s) {
        if (!s) return;
        try {
          if (s.cast && s.cast.voices && typeof s.cast.voices === "object") {
            var local = sxCastLoadStore();
            var merged = Object.assign({}, s.cast.voices, local.voices);
            if (JSON.stringify(merged) !== JSON.stringify(local.voices)) {
              local.voices = merged;
              try { SexcapadesRuntime.Storage.local.set(SX_CAST_STORE_KEY, JSON.stringify(local)); } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-in", _); }
            }
          }
          if (s.ttsModel && !SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_model")) SexcapadesRuntime.Storage.local.set("sx_scribe_narrate_model", s.ttsModel);
          if (s.ttsSpeed && !SexcapadesRuntime.Storage.local.get("sx_scribe_narrate_speed")) SexcapadesRuntime.Storage.local.set("sx_scribe_narrate_speed", s.ttsSpeed);
        } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-in", _); }
      });
    } catch (_) { window.SX.sxErrLog("10d-narration-cast:broker-in", _); }
  }
  sxBrokerSyncIn();

  if (stopNarrateBtn) stopNarrateBtn.addEventListener("click", function() { resetNarrationState(false); });

  if (pauseNarrateBtn) {
    pauseNarrateBtn.addEventListener("click", function() {
      toggleNarrationPause();
    });
  }

  if (startNarrateBtn) {
    startNarrateBtn.addEventListener("click", async function() {
      var text = (storyText ? storyText.value : "").trim();
      if (!text) {
        alert("Please generate or enter a story first before narrating.");
        return;
      }

      var engine = (narrateEngine ? narrateEngine.value : "gemini") || "gemini";

      if (engine === "browser") {
        if (!("speechSynthesis" in window)) {
          alert("Your browser does not support local speech synthesis. Please choose Gemini Voice instead.");
          return;
        }
        var castScriptB = sxParseNarrationScript(text, sxKnownCastNames());
        if (castScriptB.speakers.length > 1) { narrateMultiCastBrowser(text, castScriptB); return; }
        resetNarrationState();
        var myBrowserToken = S.narrateGenToken;
        S.narrateActive = true;
        S.narratePaused = false;
        S.narrateStreamDone = true;
        S.narratePlaybackMode = "browser";
        if (narrateStatus) { narrateStatus.textContent = "Speaking…"; narrateStatus.style.color = "#4ade80"; }
        if (startNarrateBtn) startNarrateBtn.textContent = "Restart";
        if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
        if (stopNarrateBtn) stopNarrateBtn.hidden = false;
        syncNarrationPauseUI();

        browserUtterance = new SpeechSynthesisUtterance(text);
        browserUtterance.rate = getNarrateSpeed() * 0.95;
        browserUtterance.pitch = 1.0;

        browserUtterance.onstart = function() {
          if (myBrowserToken !== S.narrateGenToken) return;
          if (narrateStatus && !S.narratePaused) narrateStatus.textContent = "Speaking…";
        };
        browserUtterance.onend = function() {
          if (myBrowserToken !== S.narrateGenToken) return;
          finishNarrationPlayback(myBrowserToken, "Finished narrating.");
        };
        browserUtterance.onerror = function() {
          if (myBrowserToken !== S.narrateGenToken) return;
          finishNarrationPlayback(myBrowserToken, "Speech error.");
        };

        window.speechSynthesis.speak(browserUtterance);
        return;
      }

      var apiKey = "";
      if (core && core.sxMigrateLocalKeysToBroker) await core.sxMigrateLocalKeysToBroker();
      setBrokerRoute(false);
      {
        // Broker-only narration, as text generation.
        if (await sxBrokerNarrationAvailable()) {
          setBrokerRoute(true);
        } else {
          alert("Save a Gemini API key to your shared AI key broker to use Gemini voice narration.");
          if (keyInput) keyInput.focus();
          return;
        }
      }

      var castScript = sxParseNarrationScript(text, sxKnownCastNames());
      if (castScript.speakers.length > 1) {
        await narrateMultiCastGemini(text, castScript, apiKey);
        return;
      }

      var chosenVoice = (geminiVoice ? geminiVoice.value : "Aoede") || "Aoede";
      resetNarrationState(true);
      S.narrateActive = true;
      S.narratePaused = false;
      S.narrateStreamDone = false;
      S.narrateFinishMessage = "Narration finished.";
      narrateEnsureAudioCtxRunning();

      if (narrateStatus) {
        narrateStatus.textContent = "Generating voice with Gemini (" + chosenVoice + ")…";
        narrateStatus.style.color = "#38bdf8";
      }
      if (startNarrateBtn) startNarrateBtn.disabled = true;
      if (stopNarrateBtn) stopNarrateBtn.hidden = false;
      if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
      syncNarrationPauseUI();

      S.audioAbortController = new AbortController();
      var myToken = ++S.narrateGenToken;
      S.narrateChunksPlayed = 0;

      var narrateModelEl = document.getElementById("scribeNarrateModel");
      var preferredModel = (narrateModelEl && narrateModelEl.value) ? narrateModelEl.value : "gemini-2.5-pro-preview-tts";
      var ttsFallbackModels = [preferredModel, "gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts", "gemini-3.8-flash-tts"];
      ttsFallbackModels = ttsFallbackModels.filter(function(m, idx) { return ttsFallbackModels.indexOf(m) === idx; });

      var narrationSucceeded = false;
      var lastAudioErr = null;

      for (var tmIdx = 0; tmIdx < ttsFallbackModels.length; tmIdx++) {
        var chosenAudioModel = ttsFallbackModels[tmIdx];
        var currentPayload = getAudioPayload(chosenAudioModel, text, chosenVoice);
        var audioBase = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(chosenAudioModel);
        var streamEndpoint = audioBase + ":streamGenerateContent?alt=sse";
        var audioEndpoint = audioBase + ":generateContent";

        console.log("[Scribe Audio Narration] Selected TTS model (" + (tmIdx + 1) + "/" + ttsFallbackModels.length + "):", chosenAudioModel, "voice:", chosenVoice);
        if (narrateStatus && !S.narratePaused) narrateStatus.textContent = "Connecting voice to " + chosenAudioModel + " (" + chosenVoice + ")…";

        try {
          await narrateStreamGeminiAudio(streamEndpoint, currentPayload, S.audioAbortController.signal, myToken, apiKey);
          if (myToken !== S.narrateGenToken) return;
          S.narratePlaybackMode = "webaudio";
          if (narrateStatus && !S.narratePaused) {
            narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ", streaming)…";
            narrateStatus.style.color = "#4ade80";
          }
          if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
          if (pauseNarrateBtn) pauseNarrateBtn.hidden = false;
          syncNarrationPauseUI();
          markNarrationStreamDone(myToken, "Narration finished.");
          narrationSucceeded = true;
          break;
        } catch (streamErr) {
          if (streamErr.name === "AbortError" || myToken !== S.narrateGenToken) {
            if (narrateStatus) narrateStatus.textContent = "Narration cancelled.";
            if (startNarrateBtn) startNarrateBtn.disabled = false;
            return;
          }
          if (S.narrateChunksPlayed > 0) {
            console.warn("[Scribe Audio Narration] Stream ended after " + S.narrateChunksPlayed + " chunks:", streamErr);
            S.narratePlaybackMode = "webaudio";
            if (narrateStatus && !S.narratePaused) {
              narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ", streaming)…";
              narrateStatus.style.color = "#4ade80";
            }
            if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
            if (pauseNarrateBtn) pauseNarrateBtn.hidden = false;
            syncNarrationPauseUI();
            markNarrationStreamDone(myToken, "Narration finished.");
            narrationSucceeded = true;
            break;
          } else {
            console.warn("[Scribe Audio Narration] Streaming failed with " + chosenAudioModel + " (" + streamErr.message + "), trying unary whole clip…");

            try {
              if (narrateStatus && !S.narratePaused) narrateStatus.textContent = "Generating voice with " + chosenAudioModel + " (" + chosenVoice + ")…";
              await narratePlayGeminiUnary(audioEndpoint, currentPayload, S.audioAbortController.signal, chosenAudioModel, apiKey, { token: myToken });
              if (myToken !== S.narrateGenToken) return;
              S.narrateStreamDone = true;
              if (narrateStatus && !S.narratePaused) {
                narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ")…";
                narrateStatus.style.color = "#4ade80";
              }
              if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
              if (pauseNarrateBtn) pauseNarrateBtn.hidden = false;
              syncNarrationPauseUI();
              narrationSucceeded = true;
              break;
            } catch (unaryErr) {
              if (unaryErr.name === "AbortError" || myToken !== S.narrateGenToken) {
                if (narrateStatus) narrateStatus.textContent = "Narration cancelled.";
                if (startNarrateBtn) startNarrateBtn.disabled = false;
                return;
              }
              console.warn("[Scribe Audio Narration] Unary failed with " + chosenAudioModel + ":", unaryErr.message);
              lastAudioErr = unaryErr;
            }
          }
        }
      }

      if (!narrationSucceeded) {
        var errText = lastAudioErr ? lastAudioErr.message : "Failed to generate audio stream.";
        console.warn("[Scribe Audio Narration] Cloud TTS blocked or failed (" + errText + "), attempting SpeechSynthesis fallback…");
        if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== "undefined") {
          try {
            S.narratePlaybackMode = "browser";
            S.narrateStreamDone = true;
            await waitIfPaused(myToken);
            if (myToken !== S.narrateGenToken) return;
            if (narrateStatus && !S.narratePaused) {
              narrateStatus.textContent = "Narrating with local device speech…";
              narrateStatus.style.color = "#4ade80";
            }
            var uttAll = new SpeechSynthesisUtterance(text);
            uttAll.rate = getNarrateSpeed();
            uttAll.onend = function() {
              if (myToken !== S.narrateGenToken) return;
              finishNarrationPlayback(myToken, "Narration finished.");
            };
            uttAll.onerror = function() {
              if (myToken !== S.narrateGenToken) return;
              finishNarrationPlayback(myToken, "Voice narration failed: " + errText);
              if (narrateStatus) narrateStatus.style.color = "#f87171";
            };
            window.speechSynthesis.speak(uttAll);
            narrationSucceeded = true;
            if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
            if (stopNarrateBtn) stopNarrateBtn.hidden = false;
            if (pauseNarrateBtn) pauseNarrateBtn.hidden = false;
            syncNarrationPauseUI();
          } catch (synthErr) {
            console.error("[Scribe SpeechSynthesis fallback failed]", synthErr);
          }
        }
        if (!narrationSucceeded) {
          console.error("[Scribe Audio Narration Failed]", errText);
          S.narrateActive = false;
          S.narratePaused = false;
          S.narrateStreamDone = true;
          S.narratePlaybackMode = null;
          if (narrateStatus) {
            narrateStatus.textContent = "Voice narration failed: " + errText;
            narrateStatus.style.color = "#f87171";
          }
          if (startNarrateBtn) {
            startNarrateBtn.textContent = "▶ Play Narration";
            startNarrateBtn.disabled = false;
          }
          if (stopNarrateBtn) stopNarrateBtn.hidden = true;
          if (pauseNarrateBtn) pauseNarrateBtn.hidden = true;
          syncNarrationPauseUI();
        }
      }
    });
  }

  if (geminiVoice) {
    geminiVoice.addEventListener("change", function() {
      var newV = geminiVoice.value;
      console.log("[Scribe Audio Narration] Selected voice switched to:", newV);
      if (narrateStatus && (S.narratePlaybackMode === "webaudio" || liveNarrator)) {
        narrateStatus.textContent = "Voice switched to " + newV + " (active next sentence)…";
        narrateStatus.style.color = "#38bdf8";
      }
    });
  }


  function beginLiveSession(gemKey) {
    var narrateEng = (narrateEngine ? narrateEngine.value : "gemini") || "gemini";
    if (narrateEng !== "gemini") return false;
    if (gemKey) {
      setBrokerRoute(false);
      return beginLiveSessionWithKey(gemKey);
    }
    // No local key: start on the broker route once the broker
    // confirms it holds a Gemini key. Chunks fed meanwhile are
    // buffered and flushed into the session when it starts; a reset
    // (Stop) drops the pending start.
    if (!core || typeof core.sxBrokerStatus !== "function") return false;
    var pending = { buffer: [], finished: false };
    livePendingStart = pending;
    core.sxBrokerStatus().then(function(st) {
      if (livePendingStart !== pending) return;
      livePendingStart = null;
      if (!st || !st.hasKey || !st.hasKey.gemini) return;
      setBrokerRoute(true);
      if (beginLiveSessionWithKey("")) {
        pending.buffer.forEach(function(c) { feedLiveChunk(c); });
        if (pending.finished) finishLiveSession();
      }
    });
    return true;
  }

  function beginLiveSessionWithKey(gemKey) {
    resetNarrationState();
    S.narrateActive = true;
    S.narratePaused = false;
    S.narrateStreamDone = false;
    S.narrateFinishMessage = "Finished live narration.";
    var chosenV = (geminiVoice ? geminiVoice.value : "Aoede") || "Aoede";
    var narrModelEl = document.getElementById("scribeNarrateModel");
    var chosenNarrModel = (narrModelEl && narrModelEl.value) ? narrModelEl.value : "gemini-2.5-pro-preview-tts";
    S.audioAbortController = new AbortController();
    var myToken = ++S.narrateGenToken;
    S.narrateChunksPlayed = 0;
    liveNarrator = createLiveStoryNarrator(gemKey, chosenV, chosenNarrModel, myToken);
    if (narrateStatus) {
      narrateStatus.textContent = "Live narration started (" + chosenNarrModel + ")…";
      narrateStatus.style.color = "#38bdf8";
    }
    if (startNarrateBtn) startNarrateBtn.disabled = true;
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
    syncNarrationPauseUI();
    return true;
  }

  function feedLiveChunk(chunk) {
    if (liveNarrator) liveNarrator.feed(chunk);
    else if (livePendingStart) livePendingStart.buffer.push(chunk);
  }

  function finishLiveSession() {
    if (liveNarrator) {
      try { liveNarrator.finish(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:825", _); }
      liveNarrator = null;
    } else if (livePendingStart) {
      livePendingStart.finished = true;
    }
  }

  // Diagnostic + cross-module narration coordination handle
  window.SX.sxScribeNarrate = {
    parseScript: function(text, knownNames) { return sxParseNarrationScript(text, knownNames || sxKnownCastNames()); },
    buildCast: function(script, narratorVoice) { return sxBuildCast(script, narratorVoice || sxNarratorVoiceChoice()); },
    buildCastingBrief: function(script, cast) { return sxBuildCastingBrief(script, cast); },
    voiceCatalog: function() { return SX_GEMINI_VOICES.slice(); },
    voiceVariation: function(name) { return sxNarrationVoiceVariation(name); },
    lastRateFactor: function() { return S.narrateLastRateFactor; },
    setSpeakerVoice: function(name, voice) { sxCastStoreVoice(name, voice); sxRefreshCastPanel(); },
    getStoredVoice: function(name) { return sxCastStoredVoice(name); },
    currentCast: function() { return castState.cast; },
    refreshCastPanel: sxRefreshCastPanel,
    chunksPlayed: function() { return S.narrateChunksPlayed; },
    mode: function() { return S.narratePlaybackMode; },
    audioState: function() { return S.narrateAudioCtx ? S.narrateAudioCtx.state : "none"; },
    isPaused: function() { return S.narratePaused; },
    setPaused: setNarrationPaused,
    togglePause: toggleNarrationPause,
    createTimeScaler: createWsolaTimeScaler,
    populateTtsModelOptions: populateTtsModelOptions,
    ensureAudioCtxRunning: narrateEnsureAudioCtxRunning,
    getPlaybackState: getPlaybackState,
    beginLiveSession: beginLiveSession,
    feedLiveChunk: feedLiveChunk,
    finishLiveSession: finishLiveSession,
    resetNarrationState: resetNarrationState
  };

  // Casting panel wiring: refresh as the story text changes.
  if (storyText) {
    var sxCastRefreshTimer = null;
    storyText.addEventListener("input", function() {
      if (sxCastRefreshTimer) clearTimeout(sxCastRefreshTimer);
      sxCastRefreshTimer = SexcapadesRuntime.TimerManager.setTimeout(sxRefreshCastPanel, 400);
    });
  }
  var castToggleBtn = document.getElementById("scribeCastToggleBtn");
  if (castToggleBtn) {
    castToggleBtn.addEventListener("click", function() {
      var list = document.getElementById("scribeCastList");
      if (list) {
        list.hidden = !list.hidden;
        castToggleBtn.textContent = list.hidden ? "Cast details" : "Hide cast";
        if (!list.hidden) sxRenderCastList();
      }
    });
  }
  var castBriefBtn = document.getElementById("scribeCastBriefBtn");
  if (castBriefBtn) {
    castBriefBtn.addEventListener("click", function() {
      var briefEl = document.getElementById("scribeCastBrief");
      if (!briefEl) return;
      briefEl.hidden = !briefEl.hidden;
      if (!briefEl.hidden && castState.script && castState.cast) briefEl.textContent = sxBuildCastingBrief(castState.script, castState.cast);
      castBriefBtn.textContent = briefEl.hidden ? "Casting brief" : "Hide brief";
    });
  }
  var castResetBtn = document.getElementById("scribeCastResetBtn");
  if (castResetBtn) {
    castResetBtn.addEventListener("click", function() {
      sxCastSaveStore({ voices: {} });
      sxRefreshCastPanel();
      if (narrateStatus) narrateStatus.textContent = "Cast re-assigned from scratch.";
    });
  }
  if (geminiVoice) geminiVoice.addEventListener("change", sxRefreshCastPanel);

  // If Gemini key is already saved when TTS module initializes, populate TTS models immediately
  try {
    populateTtsModelOptions("");
  } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:848", _); }
});
