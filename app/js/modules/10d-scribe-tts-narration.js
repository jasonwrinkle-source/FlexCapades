// --------------------------------------------------------------------------
// Scribe Story Narration (Gemini TTS Streaming Audio + SpeechSynthesis fallback)
// Exposes window.SX.sxScribeNarrate for live/post narration coordination with
// 02a-scribe-story-gen.js and diagnostic verification.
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
      if (narrateActive && !narratePaused && narratePlaybackMode === "webaudio") {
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

  var browserUtterance = null;
  var audioAbortController = null;

  // --- Authoritative narration playback state ---
  var narrateAudioCtx = null;
  var narrateNextStart = 0;
  var narrateChunksPlayed = 0;
  var narratePlaybackMode = null; // "webaudio" | "audioel" | "browser"
  var narrateGenToken = 0;
  var narrateActive = false;
  var narratePaused = false;
  var narrateStreamDone = true;
  var narrateActiveSources = 0;
  var narrateScheduledNodes = [];
  var narratePcmQueue = []; // { samples: Float32Array, sampleRate: number, gapBefore: number, flushAfter: boolean, rateFactor: number }
  var narrateLastRateFactor = 1; // diagnostic: the rate factor the pump last applied to a slice
  var narratePcmOffset = 0;
  var narratePendingSpeakerGap = 0;
  var narratePumpTimer = null;
  var narrateWsola = null;
  var narratePendingAudioElPlay = false;
  var narrateAudioElWaitResolve = null;
  var narrateAudioElUrl = null;
  var narrateFinishMessage = "Narration finished.";
  var liveNarrator = null;
  var livePendingStart = null; // broker-route live start awaiting the broker status check

  // --- Pitch-preserving WSOLA time-scaler for 24 kHz mono speech PCM ---
  // Replaces Web Audio AudioBufferSourceNode.playbackRate (which resamples
  // linearly and produces chipmunk pitch shifts) with Waveform Similarity
  // Overlap-Add: phase-locks glottal pitch pulses via normalized
  // cross-correlation before exact COLA Hann crossfading. At speed ~ 1.0x
  // it passes samples through bit-identically with zero correlation cost
  // while keeping overlap state ready for click-free live speed changes.
  function createWsolaTimeScaler(sampleRate) {
    var sr = (sampleRate && sampleRate >= 8000 && sampleRate <= 96000) ? sampleRate : 24000;
    var L = Math.max(120, Math.round(sr * 0.020));         // 20 ms half-window / overlap / synthesis hop (480 @ 24kHz)
    var N = L * 2;                                         // 40 ms full frame (960 @ 24kHz)
    var searchMax = Math.max(80, Math.round(sr * 0.015));  // +/-15 ms pitch-period search (360 @ 24kHz, down to ~67 Hz)
    var hann = new Float32Array(L);
    for (var hi = 0; hi < L; hi++) {
      hann[hi] = 0.5 * (1 - Math.cos(Math.PI * (hi + 0.5) / L));
    }

    var buf = new Float32Array(Math.max(16384, N * 8));
    var bufLen = 0;
    var inPos = 0;
    var naturalPos = -1;
    var prevTail = new Float32Array(L);
    var hasPrev = false;

    function ensureCapacity(extra) {
      var needed = bufLen + extra;
      if (needed <= buf.length) return;
      var newCap = buf.length;
      while (newCap < needed) newCap *= 2;
      var next = new Float32Array(newCap);
      next.set(buf.subarray(0, bufLen), 0);
      buf = next;
    }

    function compactBuffer() {
      var keepFrom = Math.max(0, Math.floor(inPos) - searchMax - 16);
      if (keepFrom > 4096 && keepFrom <= bufLen) {
        buf.copyWithin(0, keepFrom, bufLen);
        bufLen -= keepFrom;
        inPos -= keepFrom;
        if (naturalPos >= 0) naturalPos = naturalPos >= keepFrom ? (naturalPos - keepFrom) : -1;
      }
    }

    function findBestPos(target, dMin, dMax) {
      var tmplEnergy = 0;
      for (var i = 0; i < L; i++) {
        var tv = prevTail[i];
        tmplEnergy += tv * tv;
      }
      if (tmplEnergy < 1e-8) return target;

      var bestD = 0;
      var bestScore = -1e9;
      var coarseStep = 4;

      function evalOffset(d) {
        var base = target + d;
        var dot = 0;
        var candEnergy = 0;
        for (var j = 0; j < L; j++) {
          var cv = buf[base + j];
          dot += prevTail[j] * cv;
          candEnergy += cv * cv;
        }
        var denom = Math.sqrt(tmplEnergy * candEnergy + 1e-12);
        return (dot / denom) - (0.002 * Math.abs(d) / searchMax);
      }

      for (var d = dMin; d <= dMax; d += coarseStep) {
        var sc = evalOffset(d);
        if (sc > bestScore) { bestScore = sc; bestD = d; }
      }
      var fMin = Math.max(dMin, bestD - coarseStep);
      var fMax = Math.min(dMax, bestD + coarseStep);
      for (var fd = fMin; fd <= fMax; fd++) {
        var fsc = evalOffset(fd);
        if (fsc > bestScore) { bestScore = fsc; bestD = fd; }
      }
      return target + bestD;
    }

    function drainFrames(speed, isFlush) {
      var sp = Math.max(0.5, Math.min(2.5, Number(speed) || 1.0));
      var unity = Math.abs(sp - 1.0) < 0.005;
      var frames = [];

      for (;;) {
        if (!hasPrev) {
          if (bufLen < N) break;
          var firstOut = new Float32Array(L);
          firstOut.set(buf.subarray(0, L), 0);
          prevTail.set(buf.subarray(L, N), 0);
          hasPrev = true;
          naturalPos = L;
          inPos = L * sp;
          frames.push(firstOut);
          continue;
        }

        var target = Math.round(inPos);
        if (target < 0) target = 0;
        var needed = isFlush ? (target + N) : (target + searchMax + N);
        if (bufLen < needed) break;

        var dMin = Math.max(-searchMax, -target);
        var dMax = Math.min(searchMax, bufLen - N - target);
        if (dMin > dMax) break;

        var bestPos;
        if (unity && target === naturalPos && target + N <= bufLen) {
          bestPos = target;
        } else {
          bestPos = findBestPos(target, dMin, dMax);
        }

        var out = new Float32Array(L);
        for (var j = 0; j < L; j++) {
          var w = hann[j];
          out[j] = prevTail[j] * (1 - w) + buf[bestPos + j] * w;
        }
        prevTail.set(buf.subarray(bestPos + L, bestPos + N), 0);
        naturalPos = bestPos + L;
        if (unity) {
          inPos = naturalPos;
        } else {
          inPos += L * sp;
        }
        frames.push(out);
        compactBuffer();
      }

      if (!frames.length) return new Float32Array(0);
      if (frames.length === 1) return frames[0];
      var merged = new Float32Array(frames.length * L);
      for (var fi = 0; fi < frames.length; fi++) {
        merged.set(frames[fi], fi * L);
      }
      return merged;
    }

    return {
      sampleRate: sr,
      push: function(samples, speed) {
        if (!samples || !samples.length) return new Float32Array(0);
        ensureCapacity(samples.length);
        buf.set(samples, bufLen);
        bufLen += samples.length;
        return drainFrames(speed, false);
      },
      flush: function(speed) {
        var main = drainFrames(speed, true);
        var tail = null;
        if (hasPrev) {
          tail = new Float32Array(prevTail);
          // Gentle 4 ms fade-out on the very end of the flushed turn so no DC click
          var fadeLen = Math.min(tail.length, Math.round(sr * 0.004));
          for (var i = 0; i < fadeLen; i++) {
            tail[tail.length - 1 - i] *= (i / fadeLen);
          }
        } else if (bufLen > 0) {
          tail = new Float32Array(buf.subarray(0, bufLen));
        }
        bufLen = 0;
        inPos = 0;
        naturalPos = -1;
        hasPrev = false;
        if (!tail || !tail.length) return main;
        if (!main.length) return tail;
        var res = new Float32Array(main.length + tail.length);
        res.set(main, 0);
        res.set(tail, main.length);
        return res;
      },
      reset: function() {
        bufLen = 0;
        inPos = 0;
        naturalPos = -1;
        hasPrev = false;
      },
      hasPending: function() {
        return hasPrev || bufLen > 0;
      }
    };
  }

  function decodePcm16ToFloat32(pcmBytes) {
    if (!pcmBytes || pcmBytes.length < 2) return null;
    var sampleRate = 24000;
    var offset = 0;
    var byteLen = pcmBytes.length;
    if (pcmBytes.length > 44 &&
        pcmBytes[0] === 0x52 && pcmBytes[1] === 0x49 && pcmBytes[2] === 0x46 && pcmBytes[3] === 0x46 &&
        pcmBytes[8] === 0x57 && pcmBytes[9] === 0x41 && pcmBytes[10] === 0x56 && pcmBytes[11] === 0x45) {
      var hdrView = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, pcmBytes.byteLength);
      var parsedSr = hdrView.getUint32(24, true);
      if (parsedSr >= 8000 && parsedSr <= 96000) sampleRate = parsedSr;
      // Locate actual "data" subchunk (standard is offset 36 -> audio at 44)
      var pos = 12;
      offset = 44;
      while (pos + 8 <= pcmBytes.length) {
        var c0 = pcmBytes[pos], c1 = pcmBytes[pos + 1], c2 = pcmBytes[pos + 2], c3 = pcmBytes[pos + 3];
        var chunkSize = hdrView.getUint32(pos + 4, true);
        if (c0 === 0x64 && c1 === 0x61 && c2 === 0x74 && c3 === 0x61) { // "data"
          offset = pos + 8;
          byteLen = Math.min(pcmBytes.length - offset, chunkSize > 0 ? chunkSize : (pcmBytes.length - offset));
          break;
        }
        pos += 8 + chunkSize + (chunkSize & 1);
      }
    } else {
      byteLen = pcmBytes.length;
    }
    var pcmData = pcmBytes.subarray(offset, offset + byteLen);
    var len = Math.floor(pcmData.length / 2);
    if (len < 1) return null;
    var samples = new Float32Array(len);
    var view = new DataView(pcmData.buffer, pcmData.byteOffset, pcmData.byteLength);
    for (var i = 0; i < len; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
    return { samples: samples, sampleRate: sampleRate };
  }

  function syncNarrationPauseUI() {
    if (pauseNarrateBtn) {
      pauseNarrateBtn.textContent = narratePaused ? "Resume" : "Pause";
      pauseNarrateBtn.setAttribute("aria-pressed", narratePaused ? "true" : "false");
    }
    try {
      window.dispatchEvent(new CustomEvent("sx-scribe-narration-state", {
        detail: { active: narrateActive, paused: narratePaused, mode: narratePlaybackMode }
      }));
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:410", _); }
  }

  async function waitIfPaused(token) {
    while (narratePaused && token === narrateGenToken) {
      await new Promise(function(r) { /* raw timer: must survive bfcache/pagehide — sleep loop: narration pause wait */ setTimeout(r, 100); });
    }
  }

  function setNarrationPaused(wantPaused) {
    if (!narrateActive) return false;
    var target = Boolean(wantPaused);
    if (narratePaused === target) {
      syncNarrationPauseUI();
      return narratePaused;
    }
    narratePaused = target;
    syncNarrationPauseUI();

    if (narratePaused) {
      if (narrateAudioCtx && narrateAudioCtx.state !== "closed") {
        try { narrateAudioCtx.suspend(); } catch (_) { window.SX.sxErrLog("10d-narration:suspend", _); }
      }
      if (audioPlayer && !audioPlayer.paused) {
        try { audioPlayer.pause(); } catch (_) { window.SX.sxErrLog("10d-narration:audio-pause", _); }
      }
      if (window.speechSynthesis && (narratePlaybackMode === "browser" || window.speechSynthesis.speaking)) {
        try { window.speechSynthesis.pause(); } catch (_) { window.SX.sxErrLog("10d-narration:synth-pause", _); }
      }
      if (narrateStatus) {
        narrateStatus.textContent = "Paused";
        narrateStatus.style.color = "#fbbf24";
      }
    } else {
      if (narratePlaybackMode === "browser" && window.speechSynthesis) {
        try { window.speechSynthesis.resume(); } catch (_) { window.SX.sxErrLog("10d-narration:synth-resume", _); }
        if (narrateStatus) {
          narrateStatus.textContent = "Speaking…";
          narrateStatus.style.color = "#4ade80";
        }
      } else if (narratePlaybackMode === "audioel" && audioPlayer) {
        applyAudioPlayerSpeed();
        narratePendingAudioElPlay = false;
        if (audioPlayer.src && !audioPlayer.ended) {
          try {
            var playRes = audioPlayer.play();
            if (playRes && typeof playRes.catch === "function") playRes.catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:456", e); });
          } catch (_) { window.SX.sxErrLog("10d-narration:audio-resume", _); }
        }
        if (narrateStatus) {
          narrateStatus.textContent = "Playing Gemini voice…";
          narrateStatus.style.color = "#4ade80";
        }
      } else if (narratePlaybackMode === "webaudio" && narrateAudioCtx && narrateAudioCtx.state !== "closed") {
        try { narrateAudioCtx.resume(); } catch (_) { window.SX.sxErrLog("10d-narration:resume", _); }
        narrateStartPump();
        narratePumpAudio();
        if (narrateStatus) {
          narrateStatus.textContent = "Playing Gemini voice…";
          narrateStatus.style.color = "#4ade80";
        }
      } else {
        if (narrateAudioCtx && narrateAudioCtx.state === "suspended") {
          try { narrateAudioCtx.resume(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:473", _); }
        }
        if (narrateStatus) {
          narrateStatus.textContent = "Resuming…";
          narrateStatus.style.color = "#38bdf8";
        }
      }
    }
    return narratePaused;
  }

  function toggleNarrationPause() {
    if (!narrateActive) return false;
    return setNarrationPaused(!narratePaused);
  }

  function finishNarrationPlayback(token, message) {
    if (token != null && token !== narrateGenToken) return;
    narrateStopPump();
    narrateActive = false;
    narratePaused = false;
    narrateStreamDone = true;
    narratePendingAudioElPlay = false;
    narratePlaybackMode = null;
    if (startNarrateBtn) {
      startNarrateBtn.textContent = "▶ Play Narration";
      startNarrateBtn.disabled = false;
    }
    if (pauseNarrateBtn) {
      pauseNarrateBtn.hidden = true;
      pauseNarrateBtn.textContent = "Pause";
    }
    if (stopNarrateBtn) stopNarrateBtn.hidden = true;
    if (narrateStatus) {
      narrateStatus.textContent = message || narrateFinishMessage || "Narration finished.";
      narrateStatus.style.color = "#4ade80";
    }
    syncNarrationPauseUI();
  }

  function maybeFinishWebAudio(token) {
    if (token !== narrateGenToken) return;
    if (!narrateActive || narratePlaybackMode !== "webaudio") return;
    if (!narrateStreamDone) return;
    if (narratePcmQueue.length > 0) return;
    if (narrateWsola && narrateWsola.hasPending()) return;
    if (narrateActiveSources > 0) return;
    finishNarrationPlayback(token);
  }

  function markNarrationStreamDone(token, finishMsg) {
    if (token !== narrateGenToken) return;
    narrateStreamDone = true;
    if (finishMsg) narrateFinishMessage = finishMsg;
    if (narratePlaybackMode === "webaudio") {
      if (!narratePaused) narratePumpAudio();
      maybeFinishWebAudio(token);
    }
  }

  if (audioPlayer) {
    audioPlayer.addEventListener("pause", function() {
      if (!narrateActive || narratePlaybackMode !== "audioel") return;
      if (audioPlayer.ended) return;
      if (!narratePaused) {
        narratePaused = true;
        if (narrateStatus) {
          narrateStatus.textContent = "Paused";
          narrateStatus.style.color = "#fbbf24";
        }
        syncNarrationPauseUI();
      }
    });
    audioPlayer.addEventListener("play", function() {
      if (!narrateActive || narratePlaybackMode !== "audioel") return;
      applyAudioPlayerSpeed();
      if (narratePaused) {
        narratePaused = false;
        if (narrateStatus) {
          narrateStatus.textContent = "Playing Gemini voice…";
          narrateStatus.style.color = "#4ade80";
        }
        syncNarrationPauseUI();
      }
    });
    audioPlayer.addEventListener("ended", function() {
      if (narrateAudioElWaitResolve) {
        var r = narrateAudioElWaitResolve;
        narrateAudioElWaitResolve = null;
        r(true);
      }
      if (narrateActive && narratePlaybackMode === "audioel" && narrateStreamDone) {
        finishNarrationPlayback(narrateGenToken);
      }
    });
    audioPlayer.addEventListener("error", function() {
      if (narrateAudioElWaitResolve) {
        var re = narrateAudioElWaitResolve;
        narrateAudioElWaitResolve = null;
        re(false);
      }
    });
  }

  function narrateStopPump() {
    if (narratePumpTimer) {
      clearInterval(narratePumpTimer);
      narratePumpTimer = null;
    }
  }

  function narrateStartPump() {
    if (narratePumpTimer) return;
    narratePumpTimer = /* raw timer: must survive bfcache/pagehide — pump: narration playback, re-arms only on start */ setInterval(function() {
      if (!narrateActive || narratePlaybackMode !== "webaudio") {
        narrateStopPump();
        return;
      }
      if (!narratePaused) narratePumpAudio();
    }, 80);
  }

  function narrateStopScheduledNodes() {
    var nodes = narrateScheduledNodes;
    narrateScheduledNodes = [];
    narrateActiveSources = 0;
    for (var i = 0; i < nodes.length; i++) {
      try { nodes[i].onended = null; nodes[i].stop(0); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:600", _); }
      try { nodes[i].disconnect(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:601", _); }
    }
  }

  function narrateScheduleFloatChunk(floatSamples, sampleRate, myToken) {
    if (!floatSamples || !floatSamples.length || !narrateAudioCtx || narrateAudioCtx.state === "closed") return;
    if (myToken !== narrateGenToken) return;
    var buf = narrateAudioCtx.createBuffer(1, floatSamples.length, sampleRate);
    buf.getChannelData(0).set(floatSamples);
    var src = narrateAudioCtx.createBufferSource();
    src.buffer = buf;
    // Always 1.0: time-scaling has already been applied by WSOLA with pitch preserved!
    src.playbackRate.value = 1.0;
    src.connect(narrateAudioCtx.destination);
    var now = narrateAudioCtx.currentTime;
    if (narrateNextStart < now + 0.02) narrateNextStart = now + 0.04;
    src.start(narrateNextStart);
    narrateNextStart += buf.duration;
    narrateActiveSources++;
    narrateScheduledNodes.push(src);
    src.onended = function() {
      var idx = narrateScheduledNodes.indexOf(src);
      if (idx !== -1) narrateScheduledNodes.splice(idx, 1);
      if (myToken !== narrateGenToken) return;
      narrateActiveSources = Math.max(0, narrateActiveSources - 1);
      if (!narratePaused) narratePumpAudio();
      maybeFinishWebAudio(myToken);
    };
  }

  function narratePumpAudio() {
    if (!narrateActive || narratePaused || !narrateAudioCtx || narrateAudioCtx.state === "closed") return;
    if (narratePlaybackMode !== "webaudio") return;
    var myToken = narrateGenToken;
    var LOOKAHEAD_SEC = 0.55;
    var SLICE_SAMPLES = 7200; // ~0.30s at 24 kHz -> live speed changes take effect within ~0.5s

    while (narrateActive && !narratePaused && myToken === narrateGenToken) {
      var ahead = narrateNextStart - narrateAudioCtx.currentTime;
      if (ahead >= LOOKAHEAD_SEC) break;

      if (narratePcmQueue.length > 0) {
        var head = narratePcmQueue[0];
        var sr = head.sampleRate || 24000;
        if (!narrateWsola || narrateWsola.sampleRate !== sr) {
          if (narrateWsola && narrateWsola.hasPending()) {
            var oldTail = narrateWsola.flush(getNarrateSpeed());
            if (oldTail.length) narrateScheduleFloatChunk(oldTail, narrateWsola.sampleRate, myToken);
          }
          narrateWsola = createWsolaTimeScaler(sr);
        }

        if (head.gapBefore > 0 && narratePcmOffset === 0) {
          if (narrateWsola.hasPending()) {
            var preGap = narrateWsola.flush(getNarrateSpeed());
            if (preGap.length) narrateScheduleFloatChunk(preGap, sr, myToken);
          }
          var nowG = narrateAudioCtx.currentTime;
          if (narrateNextStart < nowG + 0.02) narrateNextStart = nowG + 0.04;
          narrateNextStart += head.gapBefore;
          head.gapBefore = 0;
        }

        var end = Math.min(head.samples.length, narratePcmOffset + SLICE_SAMPLES);
        var slice = head.samples.subarray(narratePcmOffset, end);
        narratePcmOffset = end;

        // Per-participant speed (owner order, 2026-12-07): the
        // slice plays at the global speed times this chunk's
        // speaker's rate factor. The WSOLA scaler preserves pitch,
        // so this is a speed-only variation — the speaker's pitch
        // character on Gemini comes from their distinct voice name.
        var sp = getNarrateSpeed() * (head.rateFactor || 1);
        narrateLastRateFactor = head.rateFactor || 1;
        var out = narrateWsola.push(slice, sp);
        if (out.length) narrateScheduleFloatChunk(out, sr, myToken);

        if (narratePcmOffset >= head.samples.length) {
          narratePcmQueue.shift();
          narratePcmOffset = 0;
          if (head.flushAfter && narrateWsola.hasPending()) {
            var turnTail = narrateWsola.flush(sp);
            if (turnTail.length) narrateScheduleFloatChunk(turnTail, sr, myToken);
          }
        }
        continue;
      }

      if (narrateStreamDone && narrateWsola && narrateWsola.hasPending()) {
        var finalTail = narrateWsola.flush(getNarrateSpeed());
        if (finalTail.length) narrateScheduleFloatChunk(finalTail, narrateWsola.sampleRate, myToken);
      }
      break;
    }

    maybeFinishWebAudio(myToken);
  }

  function narrateFlushTurnBoundary() {
    if (narratePcmQueue.length > 0) {
      narratePcmQueue[narratePcmQueue.length - 1].flushAfter = true;
    }
  }

  function narrateCloseAudioCtx() {
    narrateStopPump();
    narrateStopScheduledNodes();
    if (narrateAudioCtx) {
      try { narrateAudioCtx.close(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:120", _); }
      narrateAudioCtx = null;
    }
    narrateNextStart = 0;
  }

  function narrateEnsureAudioCtxRunning() {
    try {
      // Never resume a user-paused context!
      if (narratePaused) return narrateAudioCtx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!narrateAudioCtx || narrateAudioCtx.state === "closed") {
        narrateAudioCtx = new AC();
      }
      if (narrateAudioCtx.state === "suspended") {
        narrateAudioCtx.resume();
      }
      try {
        var unlock = narrateAudioCtx.createBuffer(1, 1, 24000);
        var src = narrateAudioCtx.createBufferSource();
        src.buffer = unlock;
        src.connect(narrateAudioCtx.destination);
        src.start(0);
      } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:142", _); }
      return narrateAudioCtx;
    } catch (_) {
      return null;
    }
  }

  function getAudioPayload(modelName, textToRead, voiceName) {
    var isTts = modelName.indexOf("-tts") !== -1;
    var textContent = isTts
      ? textToRead.slice(0, 4000)
      : ("Read the following text aloud with natural, engaging expressive narration. Do not add introductory or commentary remarks, speak only the exact text provided:\n\n" + textToRead.slice(0, 4000));
    return {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: textContent
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName
            }
          }
        }
      },
      safetySettings: [
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
      ]
    };
  }

  function createLiveStoryNarrator(apiKey, voiceName, modelName, token) {
    var buffer = "";
    var sentenceQueue = []; // {text, speakerId}
    var isProcessing = false;
    var isFinished = false;

    // Incremental casting for live mode: a speaker is cast on first sight and
    // keeps that voice for the whole session. The narrator follows the voice
    // selector live, exactly as single-voice live narration always has.
    var liveByKey = {};
    var liveUsedIds = { narrator: true };
    var liveNameById = { narrator: "Narrator" };
    var liveVoiceById = { narrator: voiceName };
    var liveUsedVoices = {};
    liveUsedVoices[voiceName] = true;
    var liveCurrentSpeakerId = "narrator";
    var liveCtx = { narratorId: "narrator", lastDialogueSpeakerId: "" };

    function liveRegister(name) {
      var clean = String(name || "").replace(/^\*+|\*+$/g, "").replace(/\s+/g, " ").trim();
      if (!clean || sxSpeakerKey(clean) === "narrator") return "narrator";
      var key = sxSpeakerKey(clean);
      if (liveByKey[key]) return liveByKey[key];
      var base = "spk-" + (key.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "voice");
      var id = base, n = 2;
      while (liveUsedIds[id]) { id = base + "-" + n; n++; }
      liveUsedIds[id] = true;
      var voice = sxCastStoredVoice(clean);
      if (!voice || liveUsedVoices[voice]) {
        var idx = sxHashSpeakerKey(key) % SX_GEMINI_VOICES.length;
        var guard = 0;
        while (liveUsedVoices[SX_GEMINI_VOICES[idx].name] && guard < SX_GEMINI_VOICES.length) { idx = (idx + 1) % SX_GEMINI_VOICES.length; guard++; }
        voice = SX_GEMINI_VOICES[idx].name;
      }
      liveUsedVoices[voice] = true;
      liveByKey[key] = id;
      liveNameById[id] = clean;
      liveVoiceById[id] = voice;
      return id;
    }
    liveCtx.register = liveRegister;

    function enqueueTurns(turns) {
      turns.forEach(function(t) {
        sxChunkTurnText(t.text).forEach(function(chunk) {
          sentenceQueue.push({ text: chunk, speakerId: t.speakerId });
        });
      });
      processQueue();
    }

    function handleAssembled(sentence) {
      var s = String(sentence || "").trim();
      if (!s) return;
      var labelMatch = s.match(/^[\s>*#-]*\**([A-Z][A-Za-z.'-]*(?:\s+(?:[A-Z][A-Za-z.'-]*|the|of|de|van|von)){0,3})\**\s*(?::|—|–)\s+(.+)$/s);
      if (labelMatch) {
        var candidate = labelMatch[1].trim();
        var firstWord = candidate.split(/\s+/)[0].toLowerCase();
        if (!SX_LABEL_STOPWORDS[firstWord]) {
          liveCurrentSpeakerId = liveRegister(candidate);
          s = labelMatch[2].replace(/\[[^\]]*\]/g, "").trim();
          if (!s) return;
        }
      }
      if (s.indexOf('"') !== -1) { enqueueTurns(sxSegmentProseBlock(s, liveCtx)); return; }
      enqueueTurns([{ speakerId: liveCurrentSpeakerId, text: s }]);
    }

    var prevLiveSpeaker = "";

    async function processQueue() {
      if (isProcessing) return;
      isProcessing = true;
      while (sentenceQueue.length > 0) {
        await waitIfPaused(token);
        if (token !== narrateGenToken) { isProcessing = false; return; }
        var item = sentenceQueue.shift();
        if (!item || !item.text || !item.text.trim()) continue;

        var currentVoice = item.speakerId === "narrator"
          ? ((geminiVoice ? geminiVoice.value : voiceName) || voiceName || "Aoede")
          : (liveVoiceById[item.speakerId] || voiceName || "Aoede");
        var speakerName = liveNameById[item.speakerId] || "Narrator";
        if (prevLiveSpeaker && prevLiveSpeaker !== item.speakerId) {
          narratePendingSpeakerGap = 0.25;
        }
        prevLiveSpeaker = item.speakerId;

        var audioBase = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelName);
        var streamEndpoint = audioBase + ":streamGenerateContent?alt=sse";
        var audioEndpoint = audioBase + ":generateContent";
        var payload = getAudioPayload(modelName, item.text.trim(), currentVoice);

        try {
          if (narrateStatus && !narratePaused) {
            narrateStatus.textContent = "Narrating live — " + speakerName + " (" + modelName + " · " + currentVoice + ")…";
            narrateStatus.style.color = "#4ade80";
          }
          await narrateStreamGeminiAudio(streamEndpoint, payload, audioAbortController ? audioAbortController.signal : null, token, apiKey, { rateFactor: sxNarrationVoiceVariation(speakerName).rate });
          narrateFlushTurnBoundary();
          narratePlaybackMode = "webaudio";
        } catch (streamErr) {
          if (token !== narrateGenToken) { isProcessing = false; return; }
          console.warn("[Live Story Narrator] Streaming chunk failed, attempting unary:", streamErr.message);
          try {
            var pcm = await narrateFetchUnaryPcm(audioEndpoint, payload, audioAbortController ? audioAbortController.signal : null, apiKey, modelName);
            if (token !== narrateGenToken) { isProcessing = false; return; }
            if (!narrateQueuePcmChunk(pcm, { flushAfter: true, rateFactor: sxNarrationVoiceVariation(speakerName).rate })) {
              await narratePlayAudioBytes(pcm, "audio/wav", { waitForEnd: true, token: token, rateFactor: sxNarrationVoiceVariation(speakerName).rate });
            }
          } catch (uErr) {
            if (token !== narrateGenToken) { isProcessing = false; return; }
            console.warn("[Live Story Narrator] Unary failed:", uErr.message);
            if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== "undefined") {
              await waitIfPaused(token);
              if (token !== narrateGenToken) { isProcessing = false; return; }
              narratePlaybackMode = "browser";
              try {
                await new Promise(function(resolve) {
                  var utt = new SpeechSynthesisUtterance(item.text.trim());
                  var liveVariation = sxNarrationVoiceVariation(speakerName);
                  utt.rate = (typeof getNarrateSpeed === "function" ? getNarrateSpeed() : 1.0) * liveVariation.rate;
                  utt.pitch = liveVariation.pitch;
                  utt.volume = liveVariation.volume;
                  utt.onend = function() { resolve(); };
                  utt.onerror = function() { resolve(); };
                  window.speechSynthesis.speak(utt);
                });
              } catch (_) { window.SX.sxErrLog("10d-live-narrator:fallback", _); }
            }
          }
        }
      }
      isProcessing = false;
      if (isFinished && sentenceQueue.length === 0 && token === narrateGenToken) {
        if (narratePlaybackMode === "webaudio") {
          markNarrationStreamDone(token, "Finished live narration.");
        } else {
          finishNarrationPlayback(token, "Finished live narration.");
        }
      }
    }

    return {
      feed: function(chunkText) {
        if (token !== narrateGenToken) return;
        buffer += chunkText;
        var parts = buffer.split(/([.!?]+(?:\s+|\n+)|(?:\r?\n){2,})/);
        if (parts.length > 2) {
          var assembled = "";
          for (var p = 0; p < parts.length - 1; p += 2) {
            var sent = (parts[p] + (parts[p + 1] || "")).trim();
            if (sent) {
              if (assembled.length < 80) {
                assembled += (assembled ? " " : "") + sent;
              } else {
                handleAssembled(assembled);
                assembled = sent;
              }
            }
          }
          if (assembled) {
            if (assembled.length >= 80) {
              handleAssembled(assembled);
              assembled = "";
            }
          }
          buffer = (assembled ? assembled + " " : "") + (parts[parts.length - 1] || "");
          processQueue();
        }
      },
      finish: function() {
        if (token !== narrateGenToken) return;
        isFinished = true;
        if (buffer.trim()) {
          handleAssembled(buffer.trim());
          buffer = "";
        }
        processQueue();
      }
    };
  }

  function narrateQueuePcmChunk(pcmBytes, opts) {
    var decoded = decodePcm16ToFloat32(pcmBytes);
    if (!decoded) return false;
    try {
      if (!narrateAudioCtx || narrateAudioCtx.state === "closed") {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        narrateAudioCtx = new AC();
      }
      // Strictly respect user pause! Never auto-resume a paused AudioContext.
      if (narratePaused) {
        if (narrateAudioCtx.state === "running") {
          try { narrateAudioCtx.suspend(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:970", _); }
        }
      } else if (narrateAudioCtx.state === "suspended") {
        narrateAudioCtx.resume();
      }

      narratePlaybackMode = "webaudio";
      var gap = narratePendingSpeakerGap || 0;
      narratePendingSpeakerGap = 0;
      narratePcmQueue.push({
        samples: decoded.samples,
        sampleRate: decoded.sampleRate,
        gapBefore: gap,
        flushAfter: Boolean(opts && opts.flushAfter),
        rateFactor: (opts && opts.rateFactor) || 1
      });
      narrateChunksPlayed++;
      if (!narratePaused) {
        narrateStartPump();
        narratePumpAudio();
      }
      return true;
    } catch (_) { return false; }
  }

  function narrateBase64ToBytes(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // Narration route: with a local Gemini key (panel field or this
  // origin's stored key) narration drives the direct streaming path
  // exactly as before. With no local key it rides the AI key broker
  // instead, mirroring text generation in 10b: the broker performs
  // the non-streaming :generateContent call with its own key and
  // returns only the audio. The entry points (Play button, cast
  // audition, live session) set narrateBrokerRoute before any
  // transport call; the transport helpers below branch on it.
  var narrateBrokerRoute = false;

  async function sxBrokerNarrationAvailable() {
    try {
      if (!core || typeof core.sxBrokerStatus !== "function") return false;
      var st = await core.sxBrokerStatus();
      return !!(st && st.hasKey && st.hasKey.gemini);
    } catch (_) { window.SX.sxErrLog("10d-narration:broker-status", _); }
    return false;
  }

  // One TTS clip through the broker: resolves to {bytes, mimeType}.
  // Throws when the broker cannot serve (unreachable, provider error,
  // no audio) so callers keep their existing fallback behaviour; a
  // null result (broker holds no Gemini key) throws the same way.
  async function narrateBrokerAudio(modelName, payload, signal) {
    if (!core || typeof core.sxBrokerTts !== "function") throw new Error("AI key broker unavailable.");
    var res = await core.sxBrokerTts({ model: modelName, payload: payload, signal: signal });
    if (!res || !res.data) throw new Error("AI key broker returned no audio.");
    return { bytes: narrateBase64ToBytes(res.data), mimeType: res.mimeType || "audio/wav" };
  }

  // opts.rateFactor (optional): the current speaker's speed
  // factor, stamped onto every PCM chunk this stream queues so the
  // pump plays them at that speaker's speed. Defaults to 1.
  async function narrateStreamGeminiAudio(streamEndpoint, payload, signal, myToken, apiKey, opts) {
    if (narrateBrokerRoute) throw new Error("Broker narration uses single requests, not streaming.");
    var qRateFactor = (opts && opts.rateFactor) || 1;
    var resp = await core.sxGeminiFetch(streamEndpoint, apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (!resp.ok) {
      var errObj = null;
      try { errObj = await resp.json(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:334", _); }
      var msg = errObj && errObj.error && errObj.error.message ? errObj.error.message : ("HTTP " + resp.status);
      throw new Error(msg);
    }
    if (!resp.body || !resp.body.getReader) throw new Error("Streaming response not supported in this browser.");
    var reader = resp.body.getReader();
    var decoder = new TextDecoder();
    var textBuf = "";
    var consumed = 0;
    var played = 0;
    var pairRe = /"mimeType"\s*:\s*"[^"]*"\s*,\s*"data"\s*:\s*"([A-Za-z0-9+/=]+)"/g;
    var pairRe2 = /"data"\s*:\s*"([A-Za-z0-9+/=]+)"\s*,\s*"mimeType"\s*:\s*"[^"]*"/g;
    var dataRe = /"data"\s*:\s*"([A-Za-z0-9+/=]{200,})"/g;
    for (;;) {
      var step = await reader.read();
      if (step.done) break;
      if (myToken !== narrateGenToken) { try { reader.cancel(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:350", _); } return played; }
      textBuf += decoder.decode(step.value, { stream: true });
      var found = false;
      pairRe.lastIndex = consumed;
      var m;
      while ((m = pairRe.exec(textBuf)) !== null) {
        if (myToken !== narrateGenToken) return played;
        if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]), { rateFactor: qRateFactor })) played++;
        consumed = pairRe.lastIndex;
        found = true;
      }
      if (!found) {
        pairRe2.lastIndex = consumed;
        while ((m = pairRe2.exec(textBuf)) !== null) {
          if (myToken !== narrateGenToken) return played;
          if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]), { rateFactor: qRateFactor })) played++;
          consumed = pairRe2.lastIndex;
          found = true;
        }
      }
      if (!found) {
        dataRe.lastIndex = consumed;
        while ((m = dataRe.exec(textBuf)) !== null) {
          if (myToken !== narrateGenToken) return played;
          if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]), { rateFactor: qRateFactor })) played++;
          consumed = dataRe.lastIndex;
        }
      }
      if (consumed > 0 && textBuf.length > 131072) { textBuf = textBuf.slice(consumed); consumed = 0; }
    }
    textBuf += decoder.decode();
    pairRe.lastIndex = consumed;
    var tail;
    var tailFound = false;
    while ((tail = pairRe.exec(textBuf)) !== null) {
      if (narrateQueuePcmChunk(narrateBase64ToBytes(tail[1]), { rateFactor: qRateFactor })) played++;
      consumed = pairRe.lastIndex;
      tailFound = true;
    }
    if (!tailFound) {
      pairRe2.lastIndex = consumed;
      while ((tail = pairRe2.exec(textBuf)) !== null) {
        if (narrateQueuePcmChunk(narrateBase64ToBytes(tail[1]), { rateFactor: qRateFactor })) played++;
        consumed = pairRe2.lastIndex;
      }
    }
    if (played === 0) throw new Error("Stream returned no audio.");
    return played;
  }

  // Play one clip's raw audio bytes through the audio element (the
  // unary path's playback). Shared by the direct unary call and the
  // broker route, which returns the same inlineData bytes.
  async function narratePlayAudioBytes(bytes, mimeType, opts) {
    var token = opts && opts.token != null ? opts.token : null;
    if (token !== null && token !== narrateGenToken) return false;
    var isAlreadyWav = bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45;

    var audioBlob;
    if (isAlreadyWav) {
      audioBlob = new Blob([bytes], { type: "audio/wav" });
    } else if (mimeType.indexOf("pcm") !== -1 || mimeType.indexOf("audio/L16") !== -1 || mimeType.indexOf("raw") !== -1) {
      audioBlob = pcmToWavBlob(bytes, 24000);
    } else if (mimeType.indexOf("wav") !== -1) {
      audioBlob = new Blob([bytes], { type: "audio/wav" });
    } else {
      audioBlob = pcmToWavBlob(bytes, 24000);
    }
    var audioUrl = URL.createObjectURL(audioBlob);
    if (narrateAudioElUrl) {
      try { URL.revokeObjectURL(narrateAudioElUrl); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:1134", _); }
    }
    narrateAudioElUrl = audioUrl;

    var waitPromise = null;
    if (audioPlayer) {
      if (opts && opts.waitForEnd) {
        waitPromise = new Promise(function(resolve) {
          narrateAudioElWaitResolve = resolve;
        });
      }
      audioPlayer.src = audioUrl;
      applyAudioPlayerSpeed(opts && opts.rateFactor);
      audioPlayer.hidden = false;
      if (narrateActive) narratePlaybackMode = "audioel";
      if (narrateActive && narratePaused) {
        // User paused while audio was fetching: keep loaded & paused until Resume.
        narratePendingAudioElPlay = true;
        syncNarrationPauseUI();
      } else {
        narratePendingAudioElPlay = false;
        await audioPlayer.play();
      }
    }
    if (waitPromise) await waitPromise;
    return true;
  }

  async function narratePlayGeminiUnary(audioEndpoint, payload, signal, modelName, apiKey, opts) {
    if (narrateBrokerRoute) {
      var brokerClip = await narrateBrokerAudio(modelName, payload, signal);
      return narratePlayAudioBytes(brokerClip.bytes, brokerClip.mimeType, opts);
    }
    var resp = await core.sxGeminiFetch(audioEndpoint, apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (!resp.ok) {
      var errObj = null;
      try { errObj = await resp.json(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:409", _); }
      var msg = errObj && errObj.error && errObj.error.message ? errObj.error.message : ("HTTP " + resp.status);
      throw new Error(msg);
    }
    var resultData = await resp.json();
    var audioPart = null;
    if (resultData.candidates && resultData.candidates[0] && resultData.candidates[0].content && resultData.candidates[0].content.parts) {
      for (var pIdx = 0; pIdx < resultData.candidates[0].content.parts.length; pIdx++) {
        var part = resultData.candidates[0].content.parts[pIdx];
        if (part.inlineData && part.inlineData.data) { audioPart = part.inlineData; break; }
      }
    }
    if (!audioPart || !audioPart.data) {
      var reason = "";
      if (resultData.candidates && resultData.candidates[0]) {
        var cand = resultData.candidates[0];
        if (cand.finishReason && cand.finishReason !== "STOP") {
          reason = " (finish reason: " + cand.finishReason + ")";
        }
        if (cand.content && cand.content.parts && cand.content.parts[0] && cand.content.parts[0].text) {
          reason += " (model returned text tokens instead of audio)";
        }
      } else if (resultData.promptFeedback && resultData.promptFeedback.blockReason) {
        reason = " (blocked: " + resultData.promptFeedback.blockReason + ")";
      }
      throw new Error("No audio stream returned" + (modelName ? (" by " + modelName) : "") + reason);
    }
    var bytes = narrateBase64ToBytes(audioPart.data);
    var mimeType = audioPart.mimeType || "audio/wav";
    return narratePlayAudioBytes(bytes, mimeType, opts);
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

  function pcmToWavBlob(pcmData, sampleRate) {
    var numChannels = 1;
    var bitsPerSample = 16;
    var byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    var blockAlign = numChannels * (bitsPerSample / 8);
    var dataSize = pcmData.length;
    var header = new ArrayBuffer(44);
    var view = new DataView(header);

    function writeString(offset, str) {
      for (var i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeString(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, "data");
    view.setUint32(40, dataSize, true);

    return new Blob([header, pcmData], { type: "audio/wav" });
  }


  // ==========================================================================
  // Multi-character narration (Phase 1): script parsing, voice casting,
  // casting brief + panel, and per-turn sequenced playback.
  // Native Gemini multi-speaker was investigated and set aside for Phase 1:
  // it is capped at exactly two speakers and takes one request per script,
  // which cannot drive the streaming sentence pipeline or casts of 3+.
  // Per-turn sequencing reuses that pipeline unchanged for any cast size.
  // ==========================================================================

  // Gemini prebuilt voice catalog with published style qualities.
  var SX_GEMINI_VOICES = [
    { name: "Zephyr", qualities: ["bright", "clear"] },
    { name: "Puck", qualities: ["upbeat", "playful"] },
    { name: "Charon", qualities: ["informative", "measured"] },
    { name: "Kore", qualities: ["firm", "steady"] },
    { name: "Fenrir", qualities: ["excitable", "animated"] },
    { name: "Leda", qualities: ["youthful", "light"] },
    { name: "Orus", qualities: ["firm", "grounded"] },
    { name: "Aoede", qualities: ["breezy", "warm"] },
    { name: "Callirrhoe", qualities: ["easy-going", "relaxed"] },
    { name: "Autonoe", qualities: ["bright", "crisp"] },
    { name: "Enceladus", qualities: ["breathy", "soft"] },
    { name: "Iapetus", qualities: ["clear", "direct"] },
    { name: "Umbriel", qualities: ["easy-going", "mellow"] },
    { name: "Algieba", qualities: ["smooth", "polished"] },
    { name: "Despina", qualities: ["smooth", "even"] },
    { name: "Erinome", qualities: ["clear", "bright"] },
    { name: "Algenib", qualities: ["gravelly", "textured"] },
    { name: "Rasalgethi", qualities: ["informative", "precise"] },
    { name: "Laomedeia", qualities: ["upbeat", "cheerful"] },
    { name: "Achernar", qualities: ["soft", "gentle"] },
    { name: "Alnilam", qualities: ["firm", "resonant"] },
    { name: "Schedar", qualities: ["even", "balanced"] },
    { name: "Gacrux", qualities: ["mature", "seasoned"] },
    { name: "Pulcherrima", qualities: ["forward", "engaged"] },
    { name: "Achird", qualities: ["friendly", "warm"] },
    { name: "Zubenelgenubi", qualities: ["casual", "conversational"] },
    { name: "Vindemiatrix", qualities: ["gentle", "kind"] },
    { name: "Sadachbia", qualities: ["lively", "animated"] },
    { name: "Sadaltager", qualities: ["knowledgeable", "analytical"] },
    { name: "Sulafat", qualities: ["warm", "rich"] }
  ];
  var SX_VOICE_QUALITIES = {};
  SX_GEMINI_VOICES.forEach(function(v) { SX_VOICE_QUALITIES[v.name] = v.qualities; });

  var SX_NEUTRAL_AUDITION_LINES = [
    "The meeting is called to order, and everyone takes their seat.",
    "Let me tell you how this began, and why it matters.",
    "There are three things worth knowing before we start.",
    "The road ahead is longer than it looks on the map.",
    "Thank you. Now — where were we?"
  ];

  // --- Persistent voice assignments (a character keeps their voice) ---
  var SX_CAST_STORE_KEY = "sx_scribe_cast_v1";
  function sxCastLoadStore() {
    try {
      var raw = SexcapadesRuntime.Storage.local.get(SX_CAST_STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && parsed.voices && typeof parsed.voices === "object") return parsed;
    } catch (_) { window.SX.sxErrLog("10d-narration-cast:store-load", _); }
    return { voices: {} };
  }
  function sxCastSaveStore(store) {
    try { SexcapadesRuntime.Storage.local.set(SX_CAST_STORE_KEY, JSON.stringify(store)); } catch (_) { window.SX.sxErrLog("10d-narration-cast:store-save", _); }
    sxBrokerSyncOut();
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
  function sxSpeakerKey(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
  function sxCastStoredVoice(name) {
    var store = sxCastLoadStore();
    return store.voices[sxSpeakerKey(name)] || "";
  }
  function sxCastStoreVoice(name, voice) {
    var store = sxCastLoadStore();
    if (voice) store.voices[sxSpeakerKey(name)] = voice;
    else delete store.voices[sxSpeakerKey(name)];
    sxCastSaveStore(store);
  }

  function sxKnownCastNames() {
    try {
      if (typeof window.SX.sxScribeCastNames === "function") {
        var names = window.SX.sxScribeCastNames();
        if (Array.isArray(names)) return names.map(function(n) { return String(n || "").trim(); }).filter(Boolean);
      }
    } catch (_) { window.SX.sxErrLog("10d-narration-cast:cast-names", _); }
    return [];
  }

  // --- Script parser: prose / indaba / labelled dialogue -> speaker turns ---
  var SX_ATTRIB_VERBS = "said|says|asked|asks|replied|replies|whispered|whispers|murmured|murmurs|muttered|answered|answers|added|adds|continued|called|calls|cried|cries|shouted|laughed|insisted|agreed|objected|noted|observed|remarked|exclaimed|declared|explained|admitted|suggested|warned|promised|began|nodded";
  var SX_NAME_PRONOUNS = { "he": 1, "she": 1, "they": 1, "it": 1, "we": 1, "i": 1, "you": 1, "his": 1, "her": 1, "their": 1, "the": 1 };
  var SX_LABEL_STOPWORDS = { "chapter": 1, "part": 1, "note": 1, "notes": 1, "rule": 1, "rules": 1, "step": 1, "warning": 1, "introduction": 1, "conclusion": 1, "summary": 1, "but": 1, "and": 1, "then": 1, "now": 1, "later": 1, "meanwhile": 1, "suddenly": 1, "finally": 1, "first": 1, "second": 1, "opening": 1, "closing": 1, "climax": 1, "escalation": 1, "title": 1, "scene": 1, "setting": 1, "remember": 1, "important": 1 };

  function sxNormalizeQuotes(text) {
    return String(text || "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  }

  function sxAttributionIn(segment) {
    if (!segment) return "";
    var m = segment.match(new RegExp("([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})\\s+(?:" + SX_ATTRIB_VERBS + ")\\b"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    m = segment.match(new RegExp("\\b(?:" + SX_ATTRIB_VERBS + ")\\s+([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    m = segment.match(new RegExp("([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})[^.!?\"]{0,40}?\\b(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    return "";
  }

  // Segment one block of prose into turns. ctx: {register(name)->speakerId,
  // narratorId, lastDialogueSpeakerId}. Returns [{speakerId, text}].
  // Attribution clauses adjacent to a quote ("Maya said.", ", she whispered")
  // are stripped from the narration so the narrator never reads them aloud.
  function sxStripAttributionEdges(segment, stripLead, stripTail) {
    var out = segment;
    var subj = "(?:[A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2}|he|she|they|He|She|They)";
    if (stripLead) {
      out = out.replace(new RegExp("^[\\s,;:\\u2014-]*" + subj + "\\s+(?:" + SX_ATTRIB_VERBS + ")\\b[^.!?]*?(?:[.!?](?:\\s+|$)|[\\s,;:\\u2014-]+)"), "");
      out = out.replace(new RegExp("^[\\s,;:\\u2014-]*(?:" + SX_ATTRIB_VERBS + ")\\s+" + subj + "\\b[^.!?]*?(?:[.!?](?:\\s+|$)|[\\s,;:\\u2014-]+)"), "");
    }
    if (stripTail) {
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:\\b(?:and|then)\\s+)?" + subj + "\\s+(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"), "");
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:" + SX_ATTRIB_VERBS + ")\\s+" + subj + "\\b[\\s,;:\\u2014-]*$"), "");
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:\\b(?:and|then)\\s+)?(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"), "");
    }
    return out.replace(/\s+([.!?,;:])/g, "$1").replace(/\s+/g, " ").trim();
  }

  function sxSegmentProseBlock(block, ctx) {
    var turns = [];
    var parts = block.split(/("[^"]*")/);
    function isQuotePart(x) { return x && x.charAt(0) === '"' && x.charAt(x.length - 1) === '"' && x.length >= 2; }
    var lastQuoteSpeaker = "";
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part) continue;
      if (isQuotePart(part)) {
        var spoken = part.slice(1, -1).trim();
        if (!spoken) continue;
        var prevSeg = i > 0 ? parts[i - 1] : "";
        var nextSeg = i + 1 < parts.length ? parts[i + 1] : "";
        var speaker = sxAttributionIn(nextSeg) || sxAttributionIn(prevSeg) || "";
        var speakerId = speaker ? ctx.register(speaker) : (lastQuoteSpeaker || ctx.narratorId);
        if (speaker) lastQuoteSpeaker = speakerId;
        turns.push({ speakerId: speakerId, text: spoken });
      } else {
        var narration = sxStripAttributionEdges(part, i > 0 && isQuotePart(parts[i - 1]), i + 1 < parts.length && isQuotePart(parts[i + 1]));
        if (!narration || !/[A-Za-z0-9]/.test(narration)) continue;
        turns.push({ speakerId: ctx.narratorId, text: narration });
      }
    }
    return turns;
  }

  function sxParseNarrationScript(rawText, knownNames) {
    var text = sxNormalizeQuotes(rawText || "");
    // Labelled mode (Phase 1.5, opt-in): a label line anywhere starts a
    // new turn, not only at a paragraph break. Split blocks on label
    // lines so each labelled turn reaches the block-start label path
    // below and is attributed by its label, never by heuristic.
    if (sxLabelledOutputOn()) {
      text = text.replace(/\n(?=[\s>*#-]*\**[A-Z][A-Za-z.'-]*(?:\s+(?:[A-Z][A-Za-z.'-]*|the|of|de|van|von)){0,3}\**\s*(?::|—|–)\s)/g, "\n\n");
    }
    var speakers = [];
    var byKey = {};
    var usedIds = {};
    var narrator = { id: "narrator", name: "Narrator", kind: "narrator" };
    speakers.push(narrator);
    byKey["narrator"] = narrator;
    usedIds["narrator"] = true;

    function register(name) {
      var clean = String(name || "").replace(/^\*+|\*+$/g, "").replace(/\s+/g, " ").trim();
      if (!clean) return narrator.id;
      var key = sxSpeakerKey(clean);
      if (key === "narrator") return narrator.id;
      if (byKey[key]) return byKey[key].id;
      var base = "spk-" + (key.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "voice");
      var id = base, n = 2;
      while (usedIds[id]) { id = base + "-" + n; n++; }
      usedIds[id] = true;
      var spk = { id: id, name: clean, kind: "character" };
      byKey[key] = spk;
      speakers.push(spk);
      return id;
    }

    var known = (knownNames || []).map(function(n) { return String(n || "").trim(); }).filter(Boolean);
    var knownKeys = {};
    known.forEach(function(n) { knownKeys[sxSpeakerKey(n)] = n; });

    var ctx = { register: register, narratorId: narrator.id, lastDialogueSpeakerId: "" };
    var turns = [];
    function pushTurns(list) {
      list.forEach(function(t) {
        if (!t.text || !t.text.trim()) return;
        var last = turns.length ? turns[turns.length - 1] : null;
        if (last && last.speakerId === t.speakerId) last.text += " " + t.text.trim();
        else turns.push({ speakerId: t.speakerId, text: t.text.trim() });
        if (t.speakerId !== narrator.id) ctx.lastDialogueSpeakerId = t.speakerId;
      });
    }

    var blocks = text.split(/\n\s*\n/);
    blocks.forEach(function(rawBlock) {
      var block = rawBlock.replace(/\s*\n\s*/g, " ").trim();
      if (!block) return;
      // Labelled turn: "Name:" / "**Name:**" / "NAME —" at block start.
      var labelMatch = block.match(/^[\s>*#-]*\**([A-Z][A-Za-z.'-]*(?:\s+(?:[A-Z][A-Za-z.'-]*|the|of|de|van|von)){0,3})\**\s*(?::|—|–)\s+(.+)$/s);
      var labelName = "";
      if (labelMatch) {
        var candidate = labelMatch[1].trim();
        var firstWord = candidate.split(/\s+/)[0].toLowerCase();
        if (knownKeys[sxSpeakerKey(candidate)] || !SX_LABEL_STOPWORDS[firstWord]) labelName = candidate;
      }
      if (labelName) {
        var rest = labelMatch[2].replace(/\[[^\]]*\]/g, "").trim();
        if (rest) pushTurns([{ speakerId: register(labelName), text: rest }]);
        return;
      }
      if (block.indexOf('"') !== -1) {
        pushTurns(sxSegmentProseBlock(block, ctx));
        return;
      }
      // Indaba paragraph attribution: exactly one cast member named early.
      var mentioned = [];
      known.forEach(function(n) {
        var idx = block.toLowerCase().indexOf(n.toLowerCase());
        if (idx !== -1) mentioned.push({ name: n, idx: idx });
      });
      if (mentioned.length >= 1) {
        mentioned.sort(function(a, b) { return a.idx - b.idx; });
        var secondIdx = mentioned.length > 1 ? mentioned[1].idx : Infinity;
        if (mentioned[0].idx <= 100 && secondIdx > 200) {
          pushTurns([{ speakerId: register(mentioned[0].name), text: block }]);
          return;
        }
      }
      pushTurns([{ speakerId: narrator.id, text: block }]);
    });

    return { speakers: speakers, turns: turns };
  }

  // Split a turn's text into speakable chunks (~80-700 chars, sentence-aligned).
  function sxChunkTurnText(text) {
    var chunks = [];
    var parts = String(text || "").split(/([.!?]+(?:\s+|$)|(?:\r?\n)+)/);
    var assembled = "";
    function flush() { if (assembled.trim()) chunks.push(assembled.trim()); assembled = ""; }
    for (var p = 0; p < parts.length; p += 2) {
      var sent = ((parts[p] || "") + (parts[p + 1] || "")).trim();
      if (!sent) continue;
      if (sent.length > 700) {
        flush();
        var rest = sent;
        while (rest.length > 700) {
          var cut = rest.lastIndexOf(" ", 700);
          if (cut < 200) cut = 700;
          chunks.push(rest.slice(0, cut).trim());
          rest = rest.slice(cut).trim();
        }
        if (rest) assembled = rest;
        continue;
      }
      if (assembled && (assembled.length + sent.length + 1 > 700 || assembled.length >= 160)) flush();
      assembled += (assembled ? " " : "") + sent;
      if (assembled.length >= 160) flush();
    }
    flush();
    return chunks;
  }

  // --- Auto-casting: deterministic, distinct, never keyed to stance ---
  function sxHashSpeakerKey(key) {
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  // --- Per-participant voice variation (owner order, 2026-12-07) ---
  // In narration mode each participant gets a slightly different
  // pitch, speed and volume of the given voice, so a multi-voice
  // narration sounds like distinct characters while staying
  // recognizably the same voice as its base. Deterministic: derived
  // from the participant's speaker key (the same FNV hash the
  // auto-cast uses), never from random state — the same participant
  // always gets the same variation across plays and sessions, and
  // the variation does not depend on cast order. Subtle by design:
  // pitch ±10%, speed ±6%, volume 0.92–1.00 — inside the range a
  // listener reads as the same voice with character, not a
  // different voice. The browser TTS path applies all three
  // (SpeechSynthesisUtterance exposes pitch, rate and volume); the
  // Gemini path applies the speed factor at playback (the WSOLA
  // time-scaler, which preserves pitch by design, and the audio
  // element, which preserves pitch too) on top of the distinct
  // voice name each participant already gets — the Gemini
  // synthesis API exposes only voiceName, so pitch cannot be set
  // at request time.
  function sxNarrationVoiceVariation(speakerName) {
    var key = sxSpeakerKey(speakerName);
    var hPitch = sxHashSpeakerKey(key);
    var hRate = sxHashSpeakerKey(key + "|rate");
    var hVol = sxHashSpeakerKey(key + "|volume");
    return {
      pitch: Math.round((1 + (((hPitch % 21) - 10) * 0.01)) * 100) / 100,
      rate: Math.round((1 + (((hRate % 13) - 6) * 0.01)) * 100) / 100,
      volume: Math.round((0.92 + ((hVol % 9) * 0.01)) * 100) / 100
    };
  }

  function sxBuildCast(script, narratorVoice) {
    var cast = [];
    var used = {};
    var nVoice = narratorVoice || "Aoede";
    used[nVoice] = true;
    script.speakers.forEach(function(spk) {
      if (spk.kind === "narrator") {
        cast.push({ speakerId: spk.id, name: spk.name, kind: spk.kind, voice: nVoice, qualities: SX_VOICE_QUALITIES[nVoice] || [] });
        return;
      }
      var voice = sxCastStoredVoice(spk.name);
      if (!voice || used[voice]) {
        var idx = sxHashSpeakerKey(sxSpeakerKey(spk.name)) % SX_GEMINI_VOICES.length;
        var guard = 0;
        while (used[SX_GEMINI_VOICES[idx].name] && guard < SX_GEMINI_VOICES.length) { idx = (idx + 1) % SX_GEMINI_VOICES.length; guard++; }
        voice = SX_GEMINI_VOICES[idx].name;
      }
      used[voice] = true;
      cast.push({ speakerId: spk.id, name: spk.name, kind: spk.kind, voice: voice, qualities: SX_VOICE_QUALITIES[voice] || [] });
    });
    return cast;
  }

  function sxCastVoiceMap(cast) {
    var map = {};
    cast.forEach(function(c) { map[c.speakerId] = c.voice; });
    return map;
  }

  function sxBuildCastingBrief(script, cast) {
    var lines = [];
    var turnCounts = {};
    script.turns.forEach(function(t) { turnCounts[t.speakerId] = (turnCounts[t.speakerId] || 0) + 1; });
    lines.push("CASTING BRIEF — " + cast.length + (cast.length === 1 ? " voice" : " voices"));
    cast.forEach(function(c) {
      var role = c.kind === "narrator" ? "Narrator" : "Character";
      var q = c.qualities && c.qualities.length ? " (" + c.qualities.join(", ") + ")" : "";
      var turns = turnCounts[c.speakerId] || 0;
      lines.push(c.name + " — " + role + " — voice: " + c.voice + q + " — " + turns + (turns === 1 ? " turn" : " turns"));
    });
    lines.push("Voices are assigned for vocal distinctness in order of appearance — never by a speaker's stance, side, or role in the discussion. Assignments persist per character across outputs; override any voice in the cast panel.");
    return lines.join("\n");
  }

  // --- Casting panel ---
  var sxCurrentScript = null;
  var sxCurrentCast = null;

  function sxNarratorVoiceChoice() {
    return (geminiVoice ? geminiVoice.value : "Aoede") || "Aoede";
  }

  function sxFirstTurnText(script, speakerId) {
    for (var i = 0; i < script.turns.length; i++) {
      if (script.turns[i].speakerId === speakerId) {
        var t = script.turns[i].text;
        return t.length > 140 ? t.slice(0, 140).trim() + "…" : t;
      }
    }
    return "";
  }

  function sxRefreshCastPanel() {
    var panel = document.getElementById("scribeCastPanel");
    if (!panel || !storyText) return;
    var text = (storyText.value || "").trim();
    if (!text) { panel.hidden = true; sxCurrentScript = null; sxCurrentCast = null; return; }
    var script = sxParseNarrationScript(text, sxKnownCastNames());
    sxCurrentScript = script;
    sxCurrentCast = sxBuildCast(script, sxNarratorVoiceChoice());
    if (script.speakers.length <= 1) { panel.hidden = true; return; }
    panel.hidden = false;
    var summary = document.getElementById("scribeCastSummary");
    if (summary) {
      var chars = script.speakers.length - 1;
      summary.textContent = "Cast: " + chars + (chars === 1 ? " character" : " characters") + " + narrator — voices auto-assigned, ready to play";
    }
    sxRenderCastList();
    var briefEl = document.getElementById("scribeCastBrief");
    if (briefEl && !briefEl.hidden) briefEl.textContent = sxBuildCastingBrief(script, sxCurrentCast);
  }

  function sxRenderCastList() {
    var list = document.getElementById("scribeCastList");
    if (!list || !sxCurrentCast) return;
    list.innerHTML = "";
    sxCurrentCast.forEach(function(c, castIdx) {
      var row = document.createElement("div");
      row.style.cssText = "display: flex; gap: 6px; align-items: center; flex-wrap: wrap; background: rgba(15, 23, 42, 0.6); border: 1px solid #1e293b; border-radius: 4px; padding: 6px 8px;";
      var nameEl = document.createElement("span");
      nameEl.style.cssText = "font-size: 12px; font-weight: 600; color: #f8fafc; min-width: 90px;";
      nameEl.textContent = c.name + (c.kind === "narrator" ? " (narrator)" : "");
      row.appendChild(nameEl);
      var sel = document.createElement("select");
      sel.style.cssText = "padding: 4px 8px; background: #0f172a; border: 1px solid #475569; border-radius: 4px; color: #f8fafc; font-size: 11px;";
      SX_GEMINI_VOICES.forEach(function(v) {
        var opt = document.createElement("option");
        opt.value = v.name;
        opt.textContent = v.name + " (" + v.qualities.join(", ") + ")";
        sel.appendChild(opt);
      });
      sel.value = c.voice;
      sel.setAttribute("data-cast-speaker", c.speakerId);
      sel.addEventListener("change", function() {
        if (c.kind === "narrator") {
          if (geminiVoice) { geminiVoice.value = sel.value; }
        } else {
          sxCastStoreVoice(c.name, sel.value);
        }
        sxRefreshCastPanel();
      });
      row.appendChild(sel);
      var audBtn = document.createElement("button");
      audBtn.type = "button";
      audBtn.className = "action-btn";
      audBtn.style.cssText = "padding: 4px 10px; font-size: 11px;";
      audBtn.textContent = "Audition";
      audBtn.addEventListener("click", function() { sxAuditionSpeaker(c.speakerId, castIdx); });
      row.appendChild(audBtn);
      if (c.kind !== "narrator") {
        var recastBtn = document.createElement("button");
        recastBtn.type = "button";
        recastBtn.className = "action-btn";
        recastBtn.style.cssText = "padding: 4px 10px; font-size: 11px;";
        recastBtn.textContent = "Recast";
        recastBtn.addEventListener("click", function() {
          var used = {};
          sxCurrentCast.forEach(function(o) { if (o.speakerId !== c.speakerId) used[o.voice] = true; });
          var idx = SX_GEMINI_VOICES.findIndex(function(v) { return v.name === c.voice; });
          var guard = 0;
          do { idx = (idx + 1) % SX_GEMINI_VOICES.length; guard++; } while (used[SX_GEMINI_VOICES[idx].name] && guard <= SX_GEMINI_VOICES.length);
          sxCastStoreVoice(c.name, SX_GEMINI_VOICES[idx].name);
          sxRefreshCastPanel();
        });
        row.appendChild(recastBtn);
      }
      list.appendChild(row);
    });
  }

  function sxDeviceVoices() {
    try {
      var vs = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : [];
      var en = vs.filter(function(v) { return /^en([-_]|$)/i.test(v.lang || ""); });
      return en.length ? en : vs;
    } catch (_) { return []; }
  }

  // Browser TTS line, keyed to the SPEAKER's identity (their name),
  // not to their position in the cast: the same participant always
  // gets the same pitch, speed, volume and device voice, and
  // reordering the cast cannot swap two voices. (The old code keyed
  // the pitch table and the device-voice pick to castIndex — the
  // same voice in a different cast order sounded different.)
  function sxSpeakBrowserLine(text, speakerName, token) {
    return new Promise(function(resolve) {
      if (token != null && token !== narrateGenToken) { resolve(false); return; }
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === "undefined") { resolve(false); return; }
      try {
        if (narrateActive) narratePlaybackMode = "browser";
        var utt = new SpeechSynthesisUtterance(text);
        var variation = sxNarrationVoiceVariation(speakerName);
        utt.rate = getNarrateSpeed() * variation.rate;
        utt.pitch = variation.pitch;
        utt.volume = variation.volume;
        var vs = sxDeviceVoices();
        if (vs.length) utt.voice = vs[sxHashSpeakerKey(sxSpeakerKey(speakerName)) % vs.length];
        utt.onend = function() { resolve(true); };
        utt.onerror = function() { resolve(false); };
        window.speechSynthesis.speak(utt);
      } catch (_) { resolve(false); }
    });
  }

  async function sxAuditionSpeaker(speakerId, castIdx) {
    if (!sxCurrentScript || !sxCurrentCast) return;
    var entry = null;
    sxCurrentCast.forEach(function(c) { if (c.speakerId === speakerId) entry = c; });
    if (!entry) return;
    var state = getPlaybackState();
    if (state.isSpeaking) {
      if (narrateStatus) narrateStatus.textContent = "Stop the narration to audition a voice.";
      return;
    }
    var spoilerFree = document.getElementById("scribeCastSpoilerFree");
    var line = "";
    if (!(spoilerFree && spoilerFree.checked)) line = sxFirstTurnText(sxCurrentScript, speakerId);
    if (!line) line = SX_NEUTRAL_AUDITION_LINES[castIdx % SX_NEUTRAL_AUDITION_LINES.length];
    var engine = (narrateEngine ? narrateEngine.value : "gemini") || "gemini";
    if (narrateStatus) { narrateStatus.textContent = "Auditioning " + entry.name + " (" + entry.voice + ")…"; narrateStatus.style.color = "#38bdf8"; }
    if (engine === "gemini") {
      var apiKey = "";
      if (core && core.sxMigrateLocalKeysToBroker) await core.sxMigrateLocalKeysToBroker();
      narrateBrokerRoute = false;
      if (await sxBrokerNarrationAvailable()) narrateBrokerRoute = true;
      if (apiKey || narrateBrokerRoute) {
        var modelEl = document.getElementById("scribeNarrateModel");
        var model = (modelEl && modelEl.value) ? modelEl.value : "gemini-2.5-flash-preview-tts";
        try {
          var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
          await narratePlayGeminiUnary(endpoint, getAudioPayload(model, line, entry.voice), null, model, apiKey, { rateFactor: sxNarrationVoiceVariation(entry.name).rate });
          if (narrateStatus) narrateStatus.textContent = "Auditioned " + entry.name + " (" + entry.voice + ").";
          return;
        } catch (audErr) {
          console.warn("[Scribe Casting] Gemini audition failed, using device voice:", audErr.message);
        }
      }
    }
    await sxSpeakBrowserLine(line, entry.name, narrateGenToken);
    if (narrateStatus) narrateStatus.textContent = "Auditioned " + entry.name + " with a device voice.";
  }

  // --- Multi-cast playback (Gemini, per-turn sequencing over the stream pipeline) ---
  async function narrateFetchUnaryPcm(audioEndpoint, payload, signal, apiKey, modelName) {
    if (narrateBrokerRoute) {
      var brokerClip = await narrateBrokerAudio(modelName, payload, signal);
      return brokerClip.bytes;
    }
    var resp = await core.sxGeminiFetch(audioEndpoint, apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (!resp.ok) {
      var errObj = null;
      try { errObj = await resp.json(); } catch (_) { window.SX.sxErrLog("10d-narration-cast:unary-err", _); }
      throw new Error(errObj && errObj.error && errObj.error.message ? errObj.error.message : ("HTTP " + resp.status));
    }
    var resultData = await resp.json();
    var audioPart = null;
    if (resultData.candidates && resultData.candidates[0] && resultData.candidates[0].content && resultData.candidates[0].content.parts) {
      for (var pIdx = 0; pIdx < resultData.candidates[0].content.parts.length; pIdx++) {
        var part = resultData.candidates[0].content.parts[pIdx];
        if (part.inlineData && part.inlineData.data) { audioPart = part.inlineData; break; }
      }
    }
    if (!audioPart || !audioPart.data) throw new Error("No audio returned.");
    return narrateBase64ToBytes(audioPart.data);
  }

  async function narrateMultiCastGemini(text, script, apiKey) {
    var cast = sxBuildCast(script, sxNarratorVoiceChoice());
    sxCurrentScript = script;
    sxCurrentCast = cast;
    var voiceBySpeaker = sxCastVoiceMap(cast);
    var nameBySpeaker = {};
    cast.forEach(function(c) { nameBySpeaker[c.speakerId] = c.name; });
    var queue = [];
    script.turns.forEach(function(t) {
      sxChunkTurnText(t.text).forEach(function(chunk) {
        queue.push({ speakerId: t.speakerId, text: chunk });
      });
    });
    if (!queue.length) return;

    resetNarrationState(true);
    narrateActive = true;
    narratePaused = false;
    narrateStreamDone = false;
    narrateFinishMessage = "Narration finished.";
    narrateEnsureAudioCtxRunning();
    audioAbortController = new AbortController();
    var myToken = ++narrateGenToken;
    narrateChunksPlayed = 0;
    if (startNarrateBtn) startNarrateBtn.disabled = true;
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
    syncNarrationPauseUI();

    var narrateModelEl = document.getElementById("scribeNarrateModel");
    var preferredModel = (narrateModelEl && narrateModelEl.value) ? narrateModelEl.value : "gemini-2.5-pro-preview-tts";
    var models = [preferredModel, "gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts", "gemini-3.8-flash-tts"];
    models = models.filter(function(m, idx) { return models.indexOf(m) === idx; });
    var modelIdx = 0;
    var prevSpeaker = "";
    var anyPlayed = false;

    for (var qi = 0; qi < queue.length; qi++) {
      await waitIfPaused(myToken);
      if (myToken !== narrateGenToken) return;
      var item = queue[qi];
      var voice = voiceBySpeaker[item.speakerId] || sxNarratorVoiceChoice();
      if (prevSpeaker && prevSpeaker !== item.speakerId) narratePendingSpeakerGap = 0.35; // a beat between speakers
      prevSpeaker = item.speakerId;
      if (narrateStatus && !narratePaused) {
        narrateStatus.textContent = "Narrating — " + (nameBySpeaker[item.speakerId] || "Narrator") + " (" + voice + ") · part " + (qi + 1) + " of " + queue.length;
        narrateStatus.style.color = "#38bdf8";
      }
      var chunkDone = false;
      var tryIdx = modelIdx;
      while (!chunkDone && tryIdx < models.length) {
        var model = models[tryIdx];
        var audioBase = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model);
        var payload = getAudioPayload(model, item.text, voice);
        try {
          await narrateStreamGeminiAudio(audioBase + ":streamGenerateContent?alt=sse", payload, audioAbortController ? audioAbortController.signal : null, myToken, apiKey, { rateFactor: sxNarrationVoiceVariation(nameBySpeaker[item.speakerId] || "Narrator").rate });
          narrateFlushTurnBoundary();
          chunkDone = true;
          modelIdx = tryIdx;
        } catch (streamErr) {
          if (myToken !== narrateGenToken) return;
          try {
            var pcm = await narrateFetchUnaryPcm(audioBase + ":generateContent", payload, audioAbortController ? audioAbortController.signal : null, apiKey, model);
            if (myToken !== narrateGenToken) return;
            if (narrateQueuePcmChunk(pcm, { flushAfter: true, rateFactor: sxNarrationVoiceVariation(nameBySpeaker[item.speakerId] || "Narrator").rate })) { chunkDone = true; modelIdx = tryIdx; }
          } catch (unaryErr) {
            if (myToken !== narrateGenToken) return;
            console.warn("[Scribe Multi-Cast] Chunk failed on " + model + ":", unaryErr.message);
          }
        }
        if (!chunkDone) tryIdx++;
      }
      if (!chunkDone) {
        // Last resort for this chunk: device voice, so the performance continues.
        await waitIfPaused(myToken);
        if (myToken !== narrateGenToken) return;
        await sxSpeakBrowserLine(item.text, nameBySpeaker[item.speakerId] || "Narrator", myToken);
      } else {
        anyPlayed = true;
        narratePlaybackMode = "webaudio";
      }
    }
    if (myToken !== narrateGenToken) return;
    if (narrateStatus && !narratePaused) {
      narrateStatus.textContent = anyPlayed ? "Playing cast narration (" + models[modelIdx] + ")…" : "Narration finished.";
      narrateStatus.style.color = "#4ade80";
    }
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
    if (anyPlayed && narratePlaybackMode === "webaudio") {
      markNarrationStreamDone(myToken, "Narration finished.");
    } else {
      finishNarrationPlayback(myToken, "Narration finished.");
    }
  }

  // --- Multi-cast playback (browser engine, per-speaker device voices) ---
  async function narrateMultiCastBrowser(text, script) {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === "undefined") {
      alert("Your browser does not support local speech synthesis. Please choose Gemini Voice instead.");
      return;
    }
    var cast = sxBuildCast(script, sxNarratorVoiceChoice());
    sxCurrentScript = script;
    sxCurrentCast = cast;
    var nameBySpeaker = {};
    cast.forEach(function(c) { nameBySpeaker[c.speakerId] = c.name; });
    var queue = [];
    script.turns.forEach(function(t) {
      sxChunkTurnText(t.text).forEach(function(chunk) {
        queue.push({ speakerId: t.speakerId, text: chunk });
      });
    });
    resetNarrationState();
    var myToken = narrateGenToken;
    narrateActive = true;
    narratePaused = false;
    narrateStreamDone = false;
    narratePlaybackMode = "browser";
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart"; startNarrateBtn.disabled = false; }
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    syncNarrationPauseUI();
    for (var qi = 0; qi < queue.length; qi++) {
      await waitIfPaused(myToken);
      if (myToken !== narrateGenToken) return;
      var item = queue[qi];
      if (narrateStatus && !narratePaused) narrateStatus.textContent = "Speaking — " + (nameBySpeaker[item.speakerId] || "Narrator") + " · part " + (qi + 1) + " of " + queue.length;
      await sxSpeakBrowserLine(item.text, nameBySpeaker[item.speakerId] || "Narrator", myToken);
    }
    if (myToken !== narrateGenToken) return;
    finishNarrationPlayback(myToken, "Finished narrating.");
  }

  function resetNarrationState(keepCtx) {
    narrateActive = false;
    narratePaused = false;
    narrateStreamDone = true;
    narratePendingAudioElPlay = false;
    narratePendingSpeakerGap = 0;
    narratePcmQueue = [];
    narratePcmOffset = 0;
    if (narrateWsola) narrateWsola.reset();
    narrateStopPump();
    narrateStopScheduledNodes();

    if (narrateAudioElWaitResolve) {
      var rWait = narrateAudioElWaitResolve;
      narrateAudioElWaitResolve = null;
      rWait(false);
    }

    livePendingStart = null;
    if (liveNarrator) {
      try { liveNarrator.finish(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:515", _); }
      liveNarrator = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2005", _); }
    }
    if (audioPlayer) {
      try { audioPlayer.pause(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2008", _); }
      audioPlayer.hidden = true;
    }
    if (narrateAudioElUrl) {
      try { URL.revokeObjectURL(narrateAudioElUrl); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2012", _); }
      narrateAudioElUrl = null;
    }
    if (audioAbortController) {
      audioAbortController.abort();
      audioAbortController = null;
    }
    narrateGenToken++;
    if (!keepCtx) {
      narrateCloseAudioCtx();
    } else {
      narrateNextStart = 0;
      narrateChunksPlayed = 0;
    }
    narratePlaybackMode = null;
    if (startNarrateBtn) {
      startNarrateBtn.textContent = "▶ Play Narration";
      startNarrateBtn.disabled = false;
    }
    if (pauseNarrateBtn) {
      pauseNarrateBtn.hidden = true;
      pauseNarrateBtn.textContent = "Pause";
    }
    if (stopNarrateBtn) stopNarrateBtn.hidden = true;
    if (narrateStatus) {
      narrateStatus.textContent = "Idle";
      narrateStatus.style.color = "#94a3b8";
    }
    syncNarrationPauseUI();
  }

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
        var myBrowserToken = narrateGenToken;
        narrateActive = true;
        narratePaused = false;
        narrateStreamDone = true;
        narratePlaybackMode = "browser";
        if (narrateStatus) { narrateStatus.textContent = "Speaking…"; narrateStatus.style.color = "#4ade80"; }
        if (startNarrateBtn) startNarrateBtn.textContent = "Restart";
        if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
        if (stopNarrateBtn) stopNarrateBtn.hidden = false;
        syncNarrationPauseUI();

        browserUtterance = new SpeechSynthesisUtterance(text);
        browserUtterance.rate = getNarrateSpeed() * 0.95;
        browserUtterance.pitch = 1.0;

        browserUtterance.onstart = function() {
          if (myBrowserToken !== narrateGenToken) return;
          if (narrateStatus && !narratePaused) narrateStatus.textContent = "Speaking…";
        };
        browserUtterance.onend = function() {
          if (myBrowserToken !== narrateGenToken) return;
          finishNarrationPlayback(myBrowserToken, "Finished narrating.");
        };
        browserUtterance.onerror = function() {
          if (myBrowserToken !== narrateGenToken) return;
          finishNarrationPlayback(myBrowserToken, "Speech error.");
        };

        window.speechSynthesis.speak(browserUtterance);
        return;
      }

      var apiKey = "";
      if (core && core.sxMigrateLocalKeysToBroker) await core.sxMigrateLocalKeysToBroker();
      narrateBrokerRoute = false;
      {
        // Broker-only narration, as text generation.
        if (await sxBrokerNarrationAvailable()) {
          narrateBrokerRoute = true;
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
      narrateActive = true;
      narratePaused = false;
      narrateStreamDone = false;
      narrateFinishMessage = "Narration finished.";
      narrateEnsureAudioCtxRunning();

      if (narrateStatus) {
        narrateStatus.textContent = "Generating voice with Gemini (" + chosenVoice + ")…";
        narrateStatus.style.color = "#38bdf8";
      }
      if (startNarrateBtn) startNarrateBtn.disabled = true;
      if (stopNarrateBtn) stopNarrateBtn.hidden = false;
      if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
      syncNarrationPauseUI();

      audioAbortController = new AbortController();
      var myToken = ++narrateGenToken;
      narrateChunksPlayed = 0;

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
        if (narrateStatus && !narratePaused) narrateStatus.textContent = "Connecting voice to " + chosenAudioModel + " (" + chosenVoice + ")…";

        try {
          await narrateStreamGeminiAudio(streamEndpoint, currentPayload, audioAbortController.signal, myToken, apiKey);
          if (myToken !== narrateGenToken) return;
          narratePlaybackMode = "webaudio";
          if (narrateStatus && !narratePaused) {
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
          if (streamErr.name === "AbortError" || myToken !== narrateGenToken) {
            if (narrateStatus) narrateStatus.textContent = "Narration cancelled.";
            if (startNarrateBtn) startNarrateBtn.disabled = false;
            return;
          }
          if (narrateChunksPlayed > 0) {
            console.warn("[Scribe Audio Narration] Stream ended after " + narrateChunksPlayed + " chunks:", streamErr);
            narratePlaybackMode = "webaudio";
            if (narrateStatus && !narratePaused) {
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
              if (narrateStatus && !narratePaused) narrateStatus.textContent = "Generating voice with " + chosenAudioModel + " (" + chosenVoice + ")…";
              await narratePlayGeminiUnary(audioEndpoint, currentPayload, audioAbortController.signal, chosenAudioModel, apiKey, { token: myToken });
              if (myToken !== narrateGenToken) return;
              narrateStreamDone = true;
              if (narrateStatus && !narratePaused) {
                narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ")…";
                narrateStatus.style.color = "#4ade80";
              }
              if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
              if (pauseNarrateBtn) pauseNarrateBtn.hidden = false;
              syncNarrationPauseUI();
              narrationSucceeded = true;
              break;
            } catch (unaryErr) {
              if (unaryErr.name === "AbortError" || myToken !== narrateGenToken) {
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
            narratePlaybackMode = "browser";
            narrateStreamDone = true;
            await waitIfPaused(myToken);
            if (myToken !== narrateGenToken) return;
            if (narrateStatus && !narratePaused) {
              narrateStatus.textContent = "Narrating with local device speech…";
              narrateStatus.style.color = "#4ade80";
            }
            var uttAll = new SpeechSynthesisUtterance(text);
            uttAll.rate = getNarrateSpeed();
            uttAll.onend = function() {
              if (myToken !== narrateGenToken) return;
              finishNarrationPlayback(myToken, "Narration finished.");
            };
            uttAll.onerror = function() {
              if (myToken !== narrateGenToken) return;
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
          narrateActive = false;
          narratePaused = false;
          narrateStreamDone = true;
          narratePlaybackMode = null;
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
      if (narrateStatus && (narratePlaybackMode === "webaudio" || liveNarrator)) {
        narrateStatus.textContent = "Voice switched to " + newV + " (active next sentence)…";
        narrateStatus.style.color = "#38bdf8";
      }
    });
  }

  function getPlaybackState() {
    if (narrateActive) {
      return { isSpeaking: !narratePaused, isPaused: narratePaused };
    }
    var isSpeaking = false;
    var isPaused = false;
    if (audioPlayer && audioPlayer.src && !audioPlayer.hidden) {
      if (!audioPlayer.paused && !audioPlayer.ended) isSpeaking = true;
      else if (audioPlayer.paused && audioPlayer.currentTime > 0 && audioPlayer.currentTime < audioPlayer.duration) isPaused = true;
    } else if (window.speechSynthesis && window.speechSynthesis.speaking) {
      if (window.speechSynthesis.paused) isPaused = true;
      else isSpeaking = true;
    }
    return { isSpeaking: isSpeaking, isPaused: isPaused };
  }

  function beginLiveSession(gemKey) {
    var narrateEng = (narrateEngine ? narrateEngine.value : "gemini") || "gemini";
    if (narrateEng !== "gemini") return false;
    if (gemKey) {
      narrateBrokerRoute = false;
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
      narrateBrokerRoute = true;
      if (beginLiveSessionWithKey("")) {
        pending.buffer.forEach(function(c) { feedLiveChunk(c); });
        if (pending.finished) finishLiveSession();
      }
    });
    return true;
  }

  function beginLiveSessionWithKey(gemKey) {
    resetNarrationState();
    narrateActive = true;
    narratePaused = false;
    narrateStreamDone = false;
    narrateFinishMessage = "Finished live narration.";
    var chosenV = (geminiVoice ? geminiVoice.value : "Aoede") || "Aoede";
    var narrModelEl = document.getElementById("scribeNarrateModel");
    var chosenNarrModel = (narrModelEl && narrModelEl.value) ? narrModelEl.value : "gemini-2.5-pro-preview-tts";
    audioAbortController = new AbortController();
    var myToken = ++narrateGenToken;
    narrateChunksPlayed = 0;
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
    lastRateFactor: function() { return narrateLastRateFactor; },
    setSpeakerVoice: function(name, voice) { sxCastStoreVoice(name, voice); sxRefreshCastPanel(); },
    getStoredVoice: function(name) { return sxCastStoredVoice(name); },
    currentCast: function() { return sxCurrentCast; },
    refreshCastPanel: sxRefreshCastPanel,
    chunksPlayed: function() { return narrateChunksPlayed; },
    mode: function() { return narratePlaybackMode; },
    audioState: function() { return narrateAudioCtx ? narrateAudioCtx.state : "none"; },
    isPaused: function() { return narratePaused; },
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
      if (!briefEl.hidden && sxCurrentScript && sxCurrentCast) briefEl.textContent = sxBuildCastingBrief(sxCurrentScript, sxCurrentCast);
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
