// --------------------------------------------------------------------------
// Scribe TTS playback engine: the authoritative narration playback state
// (one shared state object, S, created here and handed to 10d3/10d),
// pause/resume, the Web Audio PCM pump + WSOLA scheduling, audio-element
// event wiring, PCM queueing, reset, and playback-state reporting.
// Extracted verbatim from 10d-scribe-tts-narration.js (refactor split,
// 2026-12-22), with the former closure variables renamed onto S (same
// names after the dot). Loaded immediately before 10d3/10d in the
// feature pack; exposes the internal window.__sxScribeTtsPlayback
// bridge only. Closure deps borrowed from the 10d init are injected:
// the DOM nodes, getNarrateSpeed/applyAudioPlayerSpeed, the 10d0 audio
// helpers, and finishLive (reset's live-narrator teardown, which owns
// state that stays in 10d; called at the exact point the inline code
// ran). Creating the engine registers the audio-element listeners,
// exactly as the inline block did during the 10d init.
// --------------------------------------------------------------------------
(function () {
  function createPlayback(deps) {
  var startNarrateBtn = deps.startNarrateBtn;
  var pauseNarrateBtn = deps.pauseNarrateBtn;
  var stopNarrateBtn = deps.stopNarrateBtn;
  var narrateStatus = deps.narrateStatus;
  var audioPlayer = deps.audioPlayer;
  var getNarrateSpeed = deps.getNarrateSpeed;
  var applyAudioPlayerSpeed = deps.applyAudioPlayerSpeed;
  var createWsolaTimeScaler = deps.createWsolaTimeScaler;
  var decodePcm16ToFloat32 = deps.decodePcm16ToFloat32;
  var finishLive = deps.finishLive;

  // --- Authoritative narration playback state ---
  // (formerly closure variables in 10d; same names, now on S)
  var S = {
    narrateAudioCtx: null,
    narrateNextStart: 0,
    narrateChunksPlayed: 0,
    narratePlaybackMode: null, // "webaudio" | "audioel" | "browser"
    narrateGenToken: 0,
    narrateActive: false,
    narratePaused: false,
    narrateStreamDone: true,
    narrateActiveSources: 0,
    narrateScheduledNodes: [],
    narratePcmQueue: [], // { samples: Float32Array, sampleRate: number, gapBefore: number, flushAfter: boolean, rateFactor: number }
    narrateLastRateFactor: 1, // diagnostic: the rate factor the pump last applied to a slice
    narratePcmOffset: 0,
    narratePendingSpeakerGap: 0,
    narratePumpTimer: null,
    narrateWsola: null,
    narratePendingAudioElPlay: false,
    narrateAudioElWaitResolve: null,
    narrateAudioElUrl: null,
    narrateFinishMessage: "Narration finished.",
    audioAbortController: null
  };

  function syncNarrationPauseUI() {
    if (pauseNarrateBtn) {
      pauseNarrateBtn.textContent = S.narratePaused ? "Resume" : "Pause";
      pauseNarrateBtn.setAttribute("aria-pressed", S.narratePaused ? "true" : "false");
    }
    try {
      window.dispatchEvent(new CustomEvent("sx-scribe-narration-state", {
        detail: { active: S.narrateActive, paused: S.narratePaused, mode: S.narratePlaybackMode }
      }));
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:410", _); }
  }

  async function waitIfPaused(token) {
    while (S.narratePaused && token === S.narrateGenToken) {
      await new Promise(function(r) { /* raw timer: must survive bfcache/pagehide — sleep loop: narration pause wait */ setTimeout(r, 100); });
    }
  }

  function setNarrationPaused(wantPaused) {
    if (!S.narrateActive) return false;
    var target = Boolean(wantPaused);
    if (S.narratePaused === target) {
      syncNarrationPauseUI();
      return S.narratePaused;
    }
    S.narratePaused = target;
    syncNarrationPauseUI();

    if (S.narratePaused) {
      if (S.narrateAudioCtx && S.narrateAudioCtx.state !== "closed") {
        try { S.narrateAudioCtx.suspend(); } catch (_) { window.SX.sxErrLog("10d-narration:suspend", _); }
      }
      if (audioPlayer && !audioPlayer.paused) {
        try { audioPlayer.pause(); } catch (_) { window.SX.sxErrLog("10d-narration:audio-pause", _); }
      }
      if (window.speechSynthesis && (S.narratePlaybackMode === "browser" || window.speechSynthesis.speaking)) {
        try { window.speechSynthesis.pause(); } catch (_) { window.SX.sxErrLog("10d-narration:synth-pause", _); }
      }
      if (narrateStatus) {
        narrateStatus.textContent = "Paused";
        narrateStatus.style.color = "#fbbf24";
      }
    } else {
      if (S.narratePlaybackMode === "browser" && window.speechSynthesis) {
        try { window.speechSynthesis.resume(); } catch (_) { window.SX.sxErrLog("10d-narration:synth-resume", _); }
        if (narrateStatus) {
          narrateStatus.textContent = "Speaking…";
          narrateStatus.style.color = "#4ade80";
        }
      } else if (S.narratePlaybackMode === "audioel" && audioPlayer) {
        applyAudioPlayerSpeed();
        S.narratePendingAudioElPlay = false;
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
      } else if (S.narratePlaybackMode === "webaudio" && S.narrateAudioCtx && S.narrateAudioCtx.state !== "closed") {
        try { S.narrateAudioCtx.resume(); } catch (_) { window.SX.sxErrLog("10d-narration:resume", _); }
        narrateStartPump();
        narratePumpAudio();
        if (narrateStatus) {
          narrateStatus.textContent = "Playing Gemini voice…";
          narrateStatus.style.color = "#4ade80";
        }
      } else {
        if (S.narrateAudioCtx && S.narrateAudioCtx.state === "suspended") {
          try { S.narrateAudioCtx.resume(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:473", _); }
        }
        if (narrateStatus) {
          narrateStatus.textContent = "Resuming…";
          narrateStatus.style.color = "#38bdf8";
        }
      }
    }
    return S.narratePaused;
  }

  function toggleNarrationPause() {
    if (!S.narrateActive) return false;
    return setNarrationPaused(!S.narratePaused);
  }

  function finishNarrationPlayback(token, message) {
    if (token != null && token !== S.narrateGenToken) return;
    narrateStopPump();
    S.narrateActive = false;
    S.narratePaused = false;
    S.narrateStreamDone = true;
    S.narratePendingAudioElPlay = false;
    S.narratePlaybackMode = null;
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
      narrateStatus.textContent = message || S.narrateFinishMessage || "Narration finished.";
      narrateStatus.style.color = "#4ade80";
    }
    syncNarrationPauseUI();
  }

  function maybeFinishWebAudio(token) {
    if (token !== S.narrateGenToken) return;
    if (!S.narrateActive || S.narratePlaybackMode !== "webaudio") return;
    if (!S.narrateStreamDone) return;
    if (S.narratePcmQueue.length > 0) return;
    if (S.narrateWsola && S.narrateWsola.hasPending()) return;
    if (S.narrateActiveSources > 0) return;
    finishNarrationPlayback(token);
  }

  function markNarrationStreamDone(token, finishMsg) {
    if (token !== S.narrateGenToken) return;
    S.narrateStreamDone = true;
    if (finishMsg) S.narrateFinishMessage = finishMsg;
    if (S.narratePlaybackMode === "webaudio") {
      if (!S.narratePaused) narratePumpAudio();
      maybeFinishWebAudio(token);
    }
  }

  if (audioPlayer) {
    audioPlayer.addEventListener("pause", function() {
      if (!S.narrateActive || S.narratePlaybackMode !== "audioel") return;
      if (audioPlayer.ended) return;
      if (!S.narratePaused) {
        S.narratePaused = true;
        if (narrateStatus) {
          narrateStatus.textContent = "Paused";
          narrateStatus.style.color = "#fbbf24";
        }
        syncNarrationPauseUI();
      }
    });
    audioPlayer.addEventListener("play", function() {
      if (!S.narrateActive || S.narratePlaybackMode !== "audioel") return;
      applyAudioPlayerSpeed();
      if (S.narratePaused) {
        S.narratePaused = false;
        if (narrateStatus) {
          narrateStatus.textContent = "Playing Gemini voice…";
          narrateStatus.style.color = "#4ade80";
        }
        syncNarrationPauseUI();
      }
    });
    audioPlayer.addEventListener("ended", function() {
      if (S.narrateAudioElWaitResolve) {
        var r = S.narrateAudioElWaitResolve;
        S.narrateAudioElWaitResolve = null;
        r(true);
      }
      if (S.narrateActive && S.narratePlaybackMode === "audioel" && S.narrateStreamDone) {
        finishNarrationPlayback(S.narrateGenToken);
      }
    });
    audioPlayer.addEventListener("error", function() {
      if (S.narrateAudioElWaitResolve) {
        var re = S.narrateAudioElWaitResolve;
        S.narrateAudioElWaitResolve = null;
        re(false);
      }
    });
  }

  function narrateStopPump() {
    if (S.narratePumpTimer) {
      clearInterval(S.narratePumpTimer);
      S.narratePumpTimer = null;
    }
  }

  function narrateStartPump() {
    if (S.narratePumpTimer) return;
    S.narratePumpTimer = /* raw timer: must survive bfcache/pagehide — pump: narration playback, re-arms only on start */ setInterval(function() {
      if (!S.narrateActive || S.narratePlaybackMode !== "webaudio") {
        narrateStopPump();
        return;
      }
      if (!S.narratePaused) narratePumpAudio();
    }, 80);
  }

  function narrateStopScheduledNodes() {
    var nodes = S.narrateScheduledNodes;
    S.narrateScheduledNodes = [];
    S.narrateActiveSources = 0;
    for (var i = 0; i < nodes.length; i++) {
      try { nodes[i].onended = null; nodes[i].stop(0); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:600", _); }
      try { nodes[i].disconnect(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:601", _); }
    }
  }

  function narrateScheduleFloatChunk(floatSamples, sampleRate, myToken) {
    if (!floatSamples || !floatSamples.length || !S.narrateAudioCtx || S.narrateAudioCtx.state === "closed") return;
    if (myToken !== S.narrateGenToken) return;
    var buf = S.narrateAudioCtx.createBuffer(1, floatSamples.length, sampleRate);
    buf.getChannelData(0).set(floatSamples);
    var src = S.narrateAudioCtx.createBufferSource();
    src.buffer = buf;
    // Always 1.0: time-scaling has already been applied by WSOLA with pitch preserved!
    src.playbackRate.value = 1.0;
    src.connect(S.narrateAudioCtx.destination);
    var now = S.narrateAudioCtx.currentTime;
    if (S.narrateNextStart < now + 0.02) S.narrateNextStart = now + 0.04;
    src.start(S.narrateNextStart);
    S.narrateNextStart += buf.duration;
    S.narrateActiveSources++;
    S.narrateScheduledNodes.push(src);
    src.onended = function() {
      var idx = S.narrateScheduledNodes.indexOf(src);
      if (idx !== -1) S.narrateScheduledNodes.splice(idx, 1);
      if (myToken !== S.narrateGenToken) return;
      S.narrateActiveSources = Math.max(0, S.narrateActiveSources - 1);
      if (!S.narratePaused) narratePumpAudio();
      maybeFinishWebAudio(myToken);
    };
  }

  function narratePumpAudio() {
    if (!S.narrateActive || S.narratePaused || !S.narrateAudioCtx || S.narrateAudioCtx.state === "closed") return;
    if (S.narratePlaybackMode !== "webaudio") return;
    var myToken = S.narrateGenToken;
    var LOOKAHEAD_SEC = 0.55;
    var SLICE_SAMPLES = 7200; // ~0.30s at 24 kHz -> live speed changes take effect within ~0.5s

    while (S.narrateActive && !S.narratePaused && myToken === S.narrateGenToken) {
      var ahead = S.narrateNextStart - S.narrateAudioCtx.currentTime;
      if (ahead >= LOOKAHEAD_SEC) break;

      if (S.narratePcmQueue.length > 0) {
        var head = S.narratePcmQueue[0];
        var sr = head.sampleRate || 24000;
        if (!S.narrateWsola || S.narrateWsola.sampleRate !== sr) {
          if (S.narrateWsola && S.narrateWsola.hasPending()) {
            var oldTail = S.narrateWsola.flush(getNarrateSpeed());
            if (oldTail.length) narrateScheduleFloatChunk(oldTail, S.narrateWsola.sampleRate, myToken);
          }
          S.narrateWsola = createWsolaTimeScaler(sr);
        }

        if (head.gapBefore > 0 && S.narratePcmOffset === 0) {
          if (S.narrateWsola.hasPending()) {
            var preGap = S.narrateWsola.flush(getNarrateSpeed());
            if (preGap.length) narrateScheduleFloatChunk(preGap, sr, myToken);
          }
          var nowG = S.narrateAudioCtx.currentTime;
          if (S.narrateNextStart < nowG + 0.02) S.narrateNextStart = nowG + 0.04;
          S.narrateNextStart += head.gapBefore;
          head.gapBefore = 0;
        }

        var end = Math.min(head.samples.length, S.narratePcmOffset + SLICE_SAMPLES);
        var slice = head.samples.subarray(S.narratePcmOffset, end);
        S.narratePcmOffset = end;

        // Per-participant speed (owner order, 2026-12-07): the
        // slice plays at the global speed times this chunk's
        // speaker's rate factor. The WSOLA scaler preserves pitch,
        // so this is a speed-only variation — the speaker's pitch
        // character on Gemini comes from their distinct voice name.
        var sp = getNarrateSpeed() * (head.rateFactor || 1);
        S.narrateLastRateFactor = head.rateFactor || 1;
        var out = S.narrateWsola.push(slice, sp);
        if (out.length) narrateScheduleFloatChunk(out, sr, myToken);

        if (S.narratePcmOffset >= head.samples.length) {
          S.narratePcmQueue.shift();
          S.narratePcmOffset = 0;
          if (head.flushAfter && S.narrateWsola.hasPending()) {
            var turnTail = S.narrateWsola.flush(sp);
            if (turnTail.length) narrateScheduleFloatChunk(turnTail, sr, myToken);
          }
        }
        continue;
      }

      if (S.narrateStreamDone && S.narrateWsola && S.narrateWsola.hasPending()) {
        var finalTail = S.narrateWsola.flush(getNarrateSpeed());
        if (finalTail.length) narrateScheduleFloatChunk(finalTail, S.narrateWsola.sampleRate, myToken);
      }
      break;
    }

    maybeFinishWebAudio(myToken);
  }

  function narrateFlushTurnBoundary() {
    if (S.narratePcmQueue.length > 0) {
      S.narratePcmQueue[S.narratePcmQueue.length - 1].flushAfter = true;
    }
  }

  function narrateCloseAudioCtx() {
    narrateStopPump();
    narrateStopScheduledNodes();
    if (S.narrateAudioCtx) {
      try { S.narrateAudioCtx.close(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:120", _); }
      S.narrateAudioCtx = null;
    }
    S.narrateNextStart = 0;
  }

  function narrateEnsureAudioCtxRunning() {
    try {
      // Never resume a user-paused context!
      if (S.narratePaused) return S.narrateAudioCtx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!S.narrateAudioCtx || S.narrateAudioCtx.state === "closed") {
        S.narrateAudioCtx = new AC();
      }
      if (S.narrateAudioCtx.state === "suspended") {
        S.narrateAudioCtx.resume();
      }
      try {
        var unlock = S.narrateAudioCtx.createBuffer(1, 1, 24000);
        var src = S.narrateAudioCtx.createBufferSource();
        src.buffer = unlock;
        src.connect(S.narrateAudioCtx.destination);
        src.start(0);
      } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:142", _); }
      return S.narrateAudioCtx;
    } catch (_) {
      return null;
    }
  }


  function narrateQueuePcmChunk(pcmBytes, opts) {
    var decoded = decodePcm16ToFloat32(pcmBytes);
    if (!decoded) return false;
    try {
      if (!S.narrateAudioCtx || S.narrateAudioCtx.state === "closed") {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        S.narrateAudioCtx = new AC();
      }
      // Strictly respect user pause! Never auto-resume a paused AudioContext.
      if (S.narratePaused) {
        if (S.narrateAudioCtx.state === "running") {
          try { S.narrateAudioCtx.suspend(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:970", _); }
        }
      } else if (S.narrateAudioCtx.state === "suspended") {
        S.narrateAudioCtx.resume();
      }

      S.narratePlaybackMode = "webaudio";
      var gap = S.narratePendingSpeakerGap || 0;
      S.narratePendingSpeakerGap = 0;
      S.narratePcmQueue.push({
        samples: decoded.samples,
        sampleRate: decoded.sampleRate,
        gapBefore: gap,
        flushAfter: Boolean(opts && opts.flushAfter),
        rateFactor: (opts && opts.rateFactor) || 1
      });
      S.narrateChunksPlayed++;
      if (!S.narratePaused) {
        narrateStartPump();
        narratePumpAudio();
      }
      return true;
    } catch (_) { return false; }
  }

  function resetNarrationState(keepCtx) {
    S.narrateActive = false;
    S.narratePaused = false;
    S.narrateStreamDone = true;
    S.narratePendingAudioElPlay = false;
    S.narratePendingSpeakerGap = 0;
    S.narratePcmQueue = [];
    S.narratePcmOffset = 0;
    if (S.narrateWsola) S.narrateWsola.reset();
    narrateStopPump();
    narrateStopScheduledNodes();

    if (S.narrateAudioElWaitResolve) {
      var rWait = S.narrateAudioElWaitResolve;
      S.narrateAudioElWaitResolve = null;
      rWait(false);
    }

    finishLive(); // 10d: drop pending live start, finish + clear live narrator
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2005", _); }
    }
    if (audioPlayer) {
      try { audioPlayer.pause(); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2008", _); }
      audioPlayer.hidden = true;
    }
    if (S.narrateAudioElUrl) {
      try { URL.revokeObjectURL(S.narrateAudioElUrl); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:2012", _); }
      S.narrateAudioElUrl = null;
    }
    if (S.audioAbortController) {
      S.audioAbortController.abort();
      S.audioAbortController = null;
    }
    S.narrateGenToken++;
    if (!keepCtx) {
      narrateCloseAudioCtx();
    } else {
      S.narrateNextStart = 0;
      S.narrateChunksPlayed = 0;
    }
    S.narratePlaybackMode = null;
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

  function getPlaybackState() {
    if (S.narrateActive) {
      return { isSpeaking: !S.narratePaused, isPaused: S.narratePaused };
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


  return {
    state: S,
    syncNarrationPauseUI: syncNarrationPauseUI,
    waitIfPaused: waitIfPaused,
    setNarrationPaused: setNarrationPaused,
    toggleNarrationPause: toggleNarrationPause,
    finishNarrationPlayback: finishNarrationPlayback,
    maybeFinishWebAudio: maybeFinishWebAudio,
    markNarrationStreamDone: markNarrationStreamDone,
    narrateStopPump: narrateStopPump,
    narrateStartPump: narrateStartPump,
    narrateStopScheduledNodes: narrateStopScheduledNodes,
    narrateScheduleFloatChunk: narrateScheduleFloatChunk,
    narratePumpAudio: narratePumpAudio,
    narrateFlushTurnBoundary: narrateFlushTurnBoundary,
    narrateCloseAudioCtx: narrateCloseAudioCtx,
    narrateEnsureAudioCtxRunning: narrateEnsureAudioCtxRunning,
    narrateQueuePcmChunk: narrateQueuePcmChunk,
    resetNarrationState: resetNarrationState,
    getPlaybackState: getPlaybackState
  };
  }

  /* Internal bridge for 10d3/10d, same pattern as
     __sxCastBuilderEvaluateCore: not a public surface. */
  window.__sxScribeTtsPlayback = { createPlayback: createPlayback };
})();
