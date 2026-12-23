// --------------------------------------------------------------------------
// Scribe TTS orchestration: live story narrator, Gemini/broker audio
// transport (streaming + unary + audio-element clip playback), casting
// panel + audition, and multi-cast sequenced playback (Gemini and
// browser engines). Extracted verbatim from
// 10d-scribe-tts-narration.js (refactor split, 2026-12-22), with the
// former closure variables renamed onto the shared playback state S
// (10d2) and castState (10d), same names after the dot. Loaded
// immediately before 10d in the feature pack; exposes the internal
// window.__sxScribeTtsOrchestration bridge only. narrateBrokerRoute
// stays private here; 10d's entry points set it via setBrokerRoute,
// exactly where they assigned the closure variable before. All other
// closure deps (core, DOM nodes, 10d0/10d1 helpers, 10d2 engine
// methods, speed helpers) are injected by 10d under their original
// names.
// --------------------------------------------------------------------------
(function () {
  function createOrchestration(deps) {
  var core = deps.core;
  var storyText = deps.storyText;
  var narrateEngine = deps.narrateEngine;
  var geminiVoice = deps.geminiVoice;
  var startNarrateBtn = deps.startNarrateBtn;
  var pauseNarrateBtn = deps.pauseNarrateBtn;
  var stopNarrateBtn = deps.stopNarrateBtn;
  var narrateStatus = deps.narrateStatus;
  var audioPlayer = deps.audioPlayer;
  var getNarrateSpeed = deps.getNarrateSpeed;
  var applyAudioPlayerSpeed = deps.applyAudioPlayerSpeed;
  var S = deps.state;
  var castState = deps.castState;
  var waitIfPaused = deps.waitIfPaused;
  var finishNarrationPlayback = deps.finishNarrationPlayback;
  var markNarrationStreamDone = deps.markNarrationStreamDone;
  var narrateFlushTurnBoundary = deps.narrateFlushTurnBoundary;
  var narrateQueuePcmChunk = deps.narrateQueuePcmChunk;
  var narrateEnsureAudioCtxRunning = deps.narrateEnsureAudioCtxRunning;
  var syncNarrationPauseUI = deps.syncNarrationPauseUI;
  var resetNarrationState = deps.resetNarrationState;
  var getPlaybackState = deps.getPlaybackState;
  var getAudioPayload = deps.getAudioPayload;
  var narrateBase64ToBytes = deps.narrateBase64ToBytes;
  var pcmToWavBlob = deps.pcmToWavBlob;
  var SX_GEMINI_VOICES = deps.SX_GEMINI_VOICES;
  var SX_NEUTRAL_AUDITION_LINES = deps.SX_NEUTRAL_AUDITION_LINES;
  var SX_LABEL_STOPWORDS = deps.SX_LABEL_STOPWORDS;
  var sxSpeakerKey = deps.sxSpeakerKey;
  var sxCastStoredVoice = deps.sxCastStoredVoice;
  var sxCastStoreVoice = deps.sxCastStoreVoice;
  var sxKnownCastNames = deps.sxKnownCastNames;
  var sxSegmentProseBlock = deps.sxSegmentProseBlock;
  var sxParseNarrationScript = deps.sxParseNarrationScript;
  var sxChunkTurnText = deps.sxChunkTurnText;
  var sxHashSpeakerKey = deps.sxHashSpeakerKey;
  var sxNarrationVoiceVariation = deps.sxNarrationVoiceVariation;
  var sxBuildCast = deps.sxBuildCast;
  var sxCastVoiceMap = deps.sxCastVoiceMap;
  var sxBuildCastingBrief = deps.sxBuildCastingBrief;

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
        if (token !== S.narrateGenToken) { isProcessing = false; return; }
        var item = sentenceQueue.shift();
        if (!item || !item.text || !item.text.trim()) continue;

        var currentVoice = item.speakerId === "narrator"
          ? ((geminiVoice ? geminiVoice.value : voiceName) || voiceName || "Aoede")
          : (liveVoiceById[item.speakerId] || voiceName || "Aoede");
        var speakerName = liveNameById[item.speakerId] || "Narrator";
        if (prevLiveSpeaker && prevLiveSpeaker !== item.speakerId) {
          S.narratePendingSpeakerGap = 0.25;
        }
        prevLiveSpeaker = item.speakerId;

        var audioBase = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelName);
        var streamEndpoint = audioBase + ":streamGenerateContent?alt=sse";
        var audioEndpoint = audioBase + ":generateContent";
        var payload = getAudioPayload(modelName, item.text.trim(), currentVoice);

        try {
          if (narrateStatus && !S.narratePaused) {
            narrateStatus.textContent = "Narrating live — " + speakerName + " (" + modelName + " · " + currentVoice + ")…";
            narrateStatus.style.color = "#4ade80";
          }
          await narrateStreamGeminiAudio(streamEndpoint, payload, S.audioAbortController ? S.audioAbortController.signal : null, token, apiKey, { rateFactor: sxNarrationVoiceVariation(speakerName).rate });
          narrateFlushTurnBoundary();
          S.narratePlaybackMode = "webaudio";
        } catch (streamErr) {
          if (token !== S.narrateGenToken) { isProcessing = false; return; }
          console.warn("[Live Story Narrator] Streaming chunk failed, attempting unary:", streamErr.message);
          try {
            var pcm = await narrateFetchUnaryPcm(audioEndpoint, payload, S.audioAbortController ? S.audioAbortController.signal : null, apiKey, modelName);
            if (token !== S.narrateGenToken) { isProcessing = false; return; }
            if (!narrateQueuePcmChunk(pcm, { flushAfter: true, rateFactor: sxNarrationVoiceVariation(speakerName).rate })) {
              await narratePlayAudioBytes(pcm, "audio/wav", { waitForEnd: true, token: token, rateFactor: sxNarrationVoiceVariation(speakerName).rate });
            }
          } catch (uErr) {
            if (token !== S.narrateGenToken) { isProcessing = false; return; }
            console.warn("[Live Story Narrator] Unary failed:", uErr.message);
            if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== "undefined") {
              await waitIfPaused(token);
              if (token !== S.narrateGenToken) { isProcessing = false; return; }
              S.narratePlaybackMode = "browser";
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
      if (isFinished && sentenceQueue.length === 0 && token === S.narrateGenToken) {
        if (S.narratePlaybackMode === "webaudio") {
          markNarrationStreamDone(token, "Finished live narration.");
        } else {
          finishNarrationPlayback(token, "Finished live narration.");
        }
      }
    }

    return {
      feed: function(chunkText) {
        if (token !== S.narrateGenToken) return;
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
        if (token !== S.narrateGenToken) return;
        isFinished = true;
        if (buffer.trim()) {
          handleAssembled(buffer.trim());
          buffer = "";
        }
        processQueue();
      }
    };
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
      if (myToken !== S.narrateGenToken) { try { reader.cancel(); } catch (_) { window.SX.sxErrLog("02b-scribe-tts-narration:350", _); } return played; }
      textBuf += decoder.decode(step.value, { stream: true });
      var found = false;
      pairRe.lastIndex = consumed;
      var m;
      while ((m = pairRe.exec(textBuf)) !== null) {
        if (myToken !== S.narrateGenToken) return played;
        if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]), { rateFactor: qRateFactor })) played++;
        consumed = pairRe.lastIndex;
        found = true;
      }
      if (!found) {
        pairRe2.lastIndex = consumed;
        while ((m = pairRe2.exec(textBuf)) !== null) {
          if (myToken !== S.narrateGenToken) return played;
          if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]), { rateFactor: qRateFactor })) played++;
          consumed = pairRe2.lastIndex;
          found = true;
        }
      }
      if (!found) {
        dataRe.lastIndex = consumed;
        while ((m = dataRe.exec(textBuf)) !== null) {
          if (myToken !== S.narrateGenToken) return played;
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
    if (token !== null && token !== S.narrateGenToken) return false;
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
    if (S.narrateAudioElUrl) {
      try { URL.revokeObjectURL(S.narrateAudioElUrl); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10d-scribe-tts-narration.js:1134", _); }
    }
    S.narrateAudioElUrl = audioUrl;

    var waitPromise = null;
    if (audioPlayer) {
      if (opts && opts.waitForEnd) {
        waitPromise = new Promise(function(resolve) {
          S.narrateAudioElWaitResolve = resolve;
        });
      }
      audioPlayer.src = audioUrl;
      applyAudioPlayerSpeed(opts && opts.rateFactor);
      audioPlayer.hidden = false;
      if (S.narrateActive) S.narratePlaybackMode = "audioel";
      if (S.narrateActive && S.narratePaused) {
        // User paused while audio was fetching: keep loaded & paused until Resume.
        S.narratePendingAudioElPlay = true;
        syncNarrationPauseUI();
      } else {
        S.narratePendingAudioElPlay = false;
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

  // --- Casting panel ---
  // Current script/cast live on the shared castState object from 10d
  // (formerly the castState.script/castState.cast closure variables).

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
    if (!text) { panel.hidden = true; castState.script = null; castState.cast = null; return; }
    var script = sxParseNarrationScript(text, sxKnownCastNames());
    castState.script = script;
    castState.cast = sxBuildCast(script, sxNarratorVoiceChoice());
    if (script.speakers.length <= 1) { panel.hidden = true; return; }
    panel.hidden = false;
    var summary = document.getElementById("scribeCastSummary");
    if (summary) {
      var chars = script.speakers.length - 1;
      summary.textContent = "Cast: " + chars + (chars === 1 ? " character" : " characters") + " + narrator — voices auto-assigned, ready to play";
    }
    sxRenderCastList();
    var briefEl = document.getElementById("scribeCastBrief");
    if (briefEl && !briefEl.hidden) briefEl.textContent = sxBuildCastingBrief(script, castState.cast);
  }

  function sxRenderCastList() {
    var list = document.getElementById("scribeCastList");
    if (!list || !castState.cast) return;
    list.innerHTML = "";
    castState.cast.forEach(function(c, castIdx) {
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
          castState.cast.forEach(function(o) { if (o.speakerId !== c.speakerId) used[o.voice] = true; });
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
      if (token != null && token !== S.narrateGenToken) { resolve(false); return; }
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === "undefined") { resolve(false); return; }
      try {
        if (S.narrateActive) S.narratePlaybackMode = "browser";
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
    if (!castState.script || !castState.cast) return;
    var entry = null;
    castState.cast.forEach(function(c) { if (c.speakerId === speakerId) entry = c; });
    if (!entry) return;
    var state = getPlaybackState();
    if (state.isSpeaking) {
      if (narrateStatus) narrateStatus.textContent = "Stop the narration to audition a voice.";
      return;
    }
    var spoilerFree = document.getElementById("scribeCastSpoilerFree");
    var line = "";
    if (!(spoilerFree && spoilerFree.checked)) line = sxFirstTurnText(castState.script, speakerId);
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
    await sxSpeakBrowserLine(line, entry.name, S.narrateGenToken);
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
    castState.script = script;
    castState.cast = cast;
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
    S.narrateActive = true;
    S.narratePaused = false;
    S.narrateStreamDone = false;
    S.narrateFinishMessage = "Narration finished.";
    narrateEnsureAudioCtxRunning();
    S.audioAbortController = new AbortController();
    var myToken = ++S.narrateGenToken;
    S.narrateChunksPlayed = 0;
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
      if (myToken !== S.narrateGenToken) return;
      var item = queue[qi];
      var voice = voiceBySpeaker[item.speakerId] || sxNarratorVoiceChoice();
      if (prevSpeaker && prevSpeaker !== item.speakerId) S.narratePendingSpeakerGap = 0.35; // a beat between speakers
      prevSpeaker = item.speakerId;
      if (narrateStatus && !S.narratePaused) {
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
          await narrateStreamGeminiAudio(audioBase + ":streamGenerateContent?alt=sse", payload, S.audioAbortController ? S.audioAbortController.signal : null, myToken, apiKey, { rateFactor: sxNarrationVoiceVariation(nameBySpeaker[item.speakerId] || "Narrator").rate });
          narrateFlushTurnBoundary();
          chunkDone = true;
          modelIdx = tryIdx;
        } catch (streamErr) {
          if (myToken !== S.narrateGenToken) return;
          try {
            var pcm = await narrateFetchUnaryPcm(audioBase + ":generateContent", payload, S.audioAbortController ? S.audioAbortController.signal : null, apiKey, model);
            if (myToken !== S.narrateGenToken) return;
            if (narrateQueuePcmChunk(pcm, { flushAfter: true, rateFactor: sxNarrationVoiceVariation(nameBySpeaker[item.speakerId] || "Narrator").rate })) { chunkDone = true; modelIdx = tryIdx; }
          } catch (unaryErr) {
            if (myToken !== S.narrateGenToken) return;
            console.warn("[Scribe Multi-Cast] Chunk failed on " + model + ":", unaryErr.message);
          }
        }
        if (!chunkDone) tryIdx++;
      }
      if (!chunkDone) {
        // Last resort for this chunk: device voice, so the performance continues.
        await waitIfPaused(myToken);
        if (myToken !== S.narrateGenToken) return;
        await sxSpeakBrowserLine(item.text, nameBySpeaker[item.speakerId] || "Narrator", myToken);
      } else {
        anyPlayed = true;
        S.narratePlaybackMode = "webaudio";
      }
    }
    if (myToken !== S.narrateGenToken) return;
    if (narrateStatus && !S.narratePaused) {
      narrateStatus.textContent = anyPlayed ? "Playing cast narration (" + models[modelIdx] + ")…" : "Narration finished.";
      narrateStatus.style.color = "#4ade80";
    }
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
    if (anyPlayed && S.narratePlaybackMode === "webaudio") {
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
    castState.script = script;
    castState.cast = cast;
    var nameBySpeaker = {};
    cast.forEach(function(c) { nameBySpeaker[c.speakerId] = c.name; });
    var queue = [];
    script.turns.forEach(function(t) {
      sxChunkTurnText(t.text).forEach(function(chunk) {
        queue.push({ speakerId: t.speakerId, text: chunk });
      });
    });
    resetNarrationState();
    var myToken = S.narrateGenToken;
    S.narrateActive = true;
    S.narratePaused = false;
    S.narrateStreamDone = false;
    S.narratePlaybackMode = "browser";
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart"; startNarrateBtn.disabled = false; }
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    syncNarrationPauseUI();
    for (var qi = 0; qi < queue.length; qi++) {
      await waitIfPaused(myToken);
      if (myToken !== S.narrateGenToken) return;
      var item = queue[qi];
      if (narrateStatus && !S.narratePaused) narrateStatus.textContent = "Speaking — " + (nameBySpeaker[item.speakerId] || "Narrator") + " · part " + (qi + 1) + " of " + queue.length;
      await sxSpeakBrowserLine(item.text, nameBySpeaker[item.speakerId] || "Narrator", myToken);
    }
    if (myToken !== S.narrateGenToken) return;
    finishNarrationPlayback(myToken, "Finished narrating.");
  }


  return {
    createLiveStoryNarrator: createLiveStoryNarrator,
    sxBrokerNarrationAvailable: sxBrokerNarrationAvailable,
    narrateStreamGeminiAudio: narrateStreamGeminiAudio,
    narratePlayAudioBytes: narratePlayAudioBytes,
    narratePlayGeminiUnary: narratePlayGeminiUnary,
    sxRefreshCastPanel: sxRefreshCastPanel,
    sxRenderCastList: sxRenderCastList,
    sxAuditionSpeaker: sxAuditionSpeaker,
    narrateMultiCastGemini: narrateMultiCastGemini,
    narrateMultiCastBrowser: narrateMultiCastBrowser,
    setBrokerRoute: function(v) { narrateBrokerRoute = v; },
    isBrokerRoute: function() { return narrateBrokerRoute; }
  };
  }

  /* Internal bridge for 10d, same pattern as
     __sxCastBuilderEvaluateCore: not a public surface. */
  window.__sxScribeTtsOrchestration = { createOrchestration: createOrchestration };
})();
