// --------------------------------------------------------------------------
// Scribe Story Narration (Gemini TTS Streaming Audio + SpeechSynthesis fallback)
// Exposes window.__sxScribeNarrate for live/post narration coordination with
// 02a-scribe-story-gen.js and diagnostic verification.
// --------------------------------------------------------------------------
__sxInit(function initScribeTtsNarration() {
  var core = window.__sxAiByokCore;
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
      } catch (_) { __sxErrLog("02b-scribe-tts-narration:49", _); }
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
    try { savedChoice = localStorage.getItem("sx_scribe_narrate_model") || ""; } catch (_) { __sxErrLog("02b-scribe-tts-narration:63", _); }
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

  if (narrateSpeedSelect) {
    try {
      var savedSpeed = localStorage.getItem("sx_scribe_narrate_speed");
      if (savedSpeed && narrateSpeedSelect.querySelector('option[value="' + savedSpeed + '"]')) {
        narrateSpeedSelect.value = savedSpeed;
      }
    } catch (_) { __sxErrLog("02b-scribe-tts-narration:97", _); }
    narrateSpeedSelect.addEventListener("change", function() {
      var sp = getNarrateSpeed();
      try { localStorage.setItem("sx_scribe_narrate_speed", String(sp)); } catch (_) { __sxErrLog("02b-scribe-tts-narration:100", _); }
      sxBrokerSyncOut();
      if (audioPlayer && !audioPlayer.hidden) {
        audioPlayer.playbackRate = sp;
      }
    });
  }

  // Labelled output (Phase 1.5): opt-in, default off. When on, the
  // Scribe prompt (05b2 finisher) asks for speaker-labelled turns and
  // sxParseNarrationScript splits on label lines, so attribution is
  // deterministic instead of heuristic. When off, nothing changes.
  var labelledOutputToggle = document.getElementById("scribeLabelledOutput");
  function sxLabelledOutputOn() {
    try { return "1" === localStorage.getItem("sx_scribe_labelled_output"); } catch (_) { __sxErrLog("10d-narration-labelled:read", _); }
    return false;
  }
  if (labelledOutputToggle) {
    try { labelledOutputToggle.checked = sxLabelledOutputOn(); } catch (_) { __sxErrLog("10d-narration-labelled:init", _); }
    labelledOutputToggle.addEventListener("change", function() {
      try { localStorage.setItem("sx_scribe_labelled_output", labelledOutputToggle.checked ? "1" : "0"); } catch (_) { __sxErrLog("10d-narration-labelled:save", _); }
    });
  }

  var browserUtterance = null;
  var audioAbortController = null;

  // --- Streaming Gemini narration (Web Audio queue) ---
  var narrateAudioCtx = null;
  var narrateNextStart = 0;
  var narrateChunksPlayed = 0;
  var narratePlaybackMode = null; // "webaudio" | "audioel" | "browser"
  var narrateGenToken = 0;
  var liveNarrator = null;
  var livePendingStart = null; // broker-route live start awaiting the broker status check

  function narrateCloseAudioCtx() {
    if (narrateAudioCtx) {
      try { narrateAudioCtx.close(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:120", _); }
      narrateAudioCtx = null;
    }
    narrateNextStart = 0;
  }

  function narrateEnsureAudioCtxRunning() {
    try {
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
      } catch (_) { __sxErrLog("02b-scribe-tts-narration:142", _); }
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

    async function processQueue() {
      if (isProcessing) return;
      isProcessing = true;
      while (sentenceQueue.length > 0) {
        if (token !== narrateGenToken) { isProcessing = false; return; }
        var item = sentenceQueue.shift();
        if (!item || !item.text || !item.text.trim()) continue;

        var currentVoice = item.speakerId === "narrator"
          ? ((geminiVoice ? geminiVoice.value : voiceName) || voiceName || "Aoede")
          : (liveVoiceById[item.speakerId] || voiceName || "Aoede");
        var speakerName = liveNameById[item.speakerId] || "Narrator";

        var audioBase = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelName);
        var streamEndpoint = audioBase + ":streamGenerateContent?alt=sse";
        var audioEndpoint = audioBase + ":generateContent";
        var payload = getAudioPayload(modelName, item.text.trim(), currentVoice);

        try {
          if (narrateStatus) {
            narrateStatus.textContent = "Narrating live — " + speakerName + " (" + modelName + " · " + currentVoice + ")…";
            narrateStatus.style.color = "#4ade80";
          }
          await narrateStreamGeminiAudio(streamEndpoint, payload, audioAbortController ? audioAbortController.signal : null, token, apiKey);
          narratePlaybackMode = "webaudio";
        } catch (streamErr) {
          if (token !== narrateGenToken) { isProcessing = false; return; }
          console.warn("[Live Story Narrator] Streaming chunk failed, attempting unary:", streamErr.message);
          try {
            await narratePlayGeminiUnary(audioEndpoint, payload, audioAbortController ? audioAbortController.signal : null, modelName, apiKey);
          } catch (uErr) {
            if (token !== narrateGenToken) { isProcessing = false; return; }
            console.warn("[Live Story Narrator] Unary failed:", uErr.message);
            if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== "undefined") {
              try {
                await new Promise(function(resolve) {
                  var utt = new SpeechSynthesisUtterance(item.text.trim());
                  utt.rate = typeof getNarrateSpeed === "function" ? getNarrateSpeed() : 1.0;
                  utt.onend = function() { resolve(); };
                  utt.onerror = function() { resolve(); };
                  window.speechSynthesis.speak(utt);
                });
              } catch (_) { __sxErrLog("10d-live-narrator:fallback", _); }
            }
          }
        }
      }
      isProcessing = false;
      if (isFinished && sentenceQueue.length === 0) {
        if (narrateStatus) narrateStatus.textContent = "Finished live narration.";
        if (startNarrateBtn) startNarrateBtn.disabled = false;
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

  function narrateQueuePcmChunk(pcmBytes) {
    if (!pcmBytes || pcmBytes.length < 2) return false;
    try {
      if (!narrateAudioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        narrateAudioCtx = new AC();
      }
      if (narrateAudioCtx.state === "suspended") narrateAudioCtx.resume();

      var offset = 0;
      if (pcmBytes.length > 44 &&
          pcmBytes[0] === 0x52 && pcmBytes[1] === 0x49 && pcmBytes[2] === 0x46 && pcmBytes[3] === 0x46 &&
          pcmBytes[8] === 0x57 && pcmBytes[9] === 0x41 && pcmBytes[10] === 0x56 && pcmBytes[11] === 0x45) {
        offset = 44;
      }
      var pcmData = offset > 0 ? pcmBytes.subarray(offset) : pcmBytes;
      var len = Math.floor(pcmData.length / 2);
      if (len < 1) return false;
      var buf = narrateAudioCtx.createBuffer(1, len, 24000);
      var ch = buf.getChannelData(0);
      var view = new DataView(pcmData.buffer, pcmData.byteOffset, pcmData.byteLength);
      for (var i = 0; i < len; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
      var src = narrateAudioCtx.createBufferSource();
      src.buffer = buf;
      var speed = getNarrateSpeed();
      src.playbackRate.value = speed;
      src.connect(narrateAudioCtx.destination);
      var now = narrateAudioCtx.currentTime;
      if (narrateNextStart < now) narrateNextStart = now + 0.05;
      src.start(narrateNextStart);
      narrateNextStart += (buf.duration / speed);
      narrateChunksPlayed++;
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
    } catch (_) { __sxErrLog("10d-narration:broker-status", _); }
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

  async function narrateStreamGeminiAudio(streamEndpoint, payload, signal, myToken, apiKey) {
    if (narrateBrokerRoute) throw new Error("Broker narration uses single requests, not streaming.");
    var resp = await core.sxGeminiFetch(streamEndpoint, apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (!resp.ok) {
      var errObj = null;
      try { errObj = await resp.json(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:334", _); }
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
      if (myToken !== narrateGenToken) { try { reader.cancel(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:350", _); } return played; }
      textBuf += decoder.decode(step.value, { stream: true });
      var found = false;
      pairRe.lastIndex = consumed;
      var m;
      while ((m = pairRe.exec(textBuf)) !== null) {
        if (myToken !== narrateGenToken) return played;
        if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]))) played++;
        consumed = pairRe.lastIndex;
        found = true;
      }
      if (!found) {
        pairRe2.lastIndex = consumed;
        while ((m = pairRe2.exec(textBuf)) !== null) {
          if (myToken !== narrateGenToken) return played;
          if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]))) played++;
          consumed = pairRe2.lastIndex;
          found = true;
        }
      }
      if (!found) {
        dataRe.lastIndex = consumed;
        while ((m = dataRe.exec(textBuf)) !== null) {
          if (myToken !== narrateGenToken) return played;
          if (narrateQueuePcmChunk(narrateBase64ToBytes(m[1]))) played++;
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
      if (narrateQueuePcmChunk(narrateBase64ToBytes(tail[1]))) played++;
      consumed = pairRe.lastIndex;
      tailFound = true;
    }
    if (!tailFound) {
      pairRe2.lastIndex = consumed;
      while ((tail = pairRe2.exec(textBuf)) !== null) {
        if (narrateQueuePcmChunk(narrateBase64ToBytes(tail[1]))) played++;
        consumed = pairRe2.lastIndex;
      }
    }
    if (played === 0) throw new Error("Stream returned no audio.");
    return played;
  }

  // Play one clip's raw audio bytes through the audio element (the
  // unary path's playback). Shared by the direct unary call and the
  // broker route, which returns the same inlineData bytes.
  async function narratePlayAudioBytes(bytes, mimeType) {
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
    if (audioPlayer) {
      audioPlayer.src = audioUrl;
      audioPlayer.playbackRate = getNarrateSpeed();
      audioPlayer.hidden = false;
      await audioPlayer.play();
    }
    narratePlaybackMode = "audioel";
    return true;
  }

  async function narratePlayGeminiUnary(audioEndpoint, payload, signal, modelName, apiKey) {
    if (narrateBrokerRoute) {
      var brokerClip = await narrateBrokerAudio(modelName, payload, signal);
      return narratePlayAudioBytes(brokerClip.bytes, brokerClip.mimeType);
    }
    var resp = await core.sxGeminiFetch(audioEndpoint, apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (!resp.ok) {
      var errObj = null;
      try { errObj = await resp.json(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:409", _); }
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
    return narratePlayAudioBytes(bytes, mimeType);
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
      try { localStorage.setItem("sx_scribe_narrate_model", narrateModelSelect.value); } catch (_) { __sxErrLog("02b-scribe-tts-narration:475", _); }
      sxBrokerSyncOut();
    });
    try {
      var savedInit = localStorage.getItem("sx_scribe_narrate_model") || "";
      if (savedInit) narrateModelSelect.value = savedInit;
    } catch (_) { __sxErrLog("02b-scribe-tts-narration:480", _); }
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
      var raw = localStorage.getItem(SX_CAST_STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && parsed.voices && typeof parsed.voices === "object") return parsed;
    } catch (_) { __sxErrLog("10d-narration-cast:store-load", _); }
    return { voices: {} };
  }
  function sxCastSaveStore(store) {
    try { localStorage.setItem(SX_CAST_STORE_KEY, JSON.stringify(store)); } catch (_) { __sxErrLog("10d-narration-cast:store-save", _); }
    sxBrokerSyncOut();
  }

  // Broker-held narration settings (ruling 11): ai-keys.capades.io holds the
  // TTS model, speed and cast across subdomains. Local storage stays the
  // working copy and the fallback: broker values prime in at load, filling
  // only what local lacks, and local saves write through.
  function sxBrokerSettingsSnapshot() {
    var model = "", speed = "";
    try { model = localStorage.getItem("sx_scribe_narrate_model") || ""; } catch (_) { __sxErrLog("10d-narration-cast:broker-snap", _); }
    try { speed = localStorage.getItem("sx_scribe_narrate_speed") || ""; } catch (_) { __sxErrLog("10d-narration-cast:broker-snap", _); }
    return { ttsModel: model, ttsSpeed: speed, cast: sxCastLoadStore() };
  }
  function sxBrokerSyncOut() {
    try { if (core && typeof core.sxBrokerSetSettings === "function") core.sxBrokerSetSettings(sxBrokerSettingsSnapshot()); } catch (_) { __sxErrLog("10d-narration-cast:broker-out", _); }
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
              try { localStorage.setItem(SX_CAST_STORE_KEY, JSON.stringify(local)); } catch (_) { __sxErrLog("10d-narration-cast:broker-in", _); }
            }
          }
          if (s.ttsModel && !localStorage.getItem("sx_scribe_narrate_model")) localStorage.setItem("sx_scribe_narrate_model", s.ttsModel);
          if (s.ttsSpeed && !localStorage.getItem("sx_scribe_narrate_speed")) localStorage.setItem("sx_scribe_narrate_speed", s.ttsSpeed);
        } catch (_) { __sxErrLog("10d-narration-cast:broker-in", _); }
      });
    } catch (_) { __sxErrLog("10d-narration-cast:broker-in", _); }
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
      if (typeof window.__sxScribeCastNames === "function") {
        var names = window.__sxScribeCastNames();
        if (Array.isArray(names)) return names.map(function(n) { return String(n || "").trim(); }).filter(Boolean);
      }
    } catch (_) { __sxErrLog("10d-narration-cast:cast-names", _); }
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

  function sxSpeakBrowserLine(text, castIndex, token) {
    return new Promise(function(resolve) {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === "undefined") { resolve(false); return; }
      try {
        var utt = new SpeechSynthesisUtterance(text);
        utt.rate = getNarrateSpeed();
        var vs = sxDeviceVoices();
        if (vs.length > 1) utt.voice = vs[castIndex % vs.length];
        else if (vs.length === 1) { utt.voice = vs[0]; utt.pitch = [1.0, 0.85, 1.15, 0.92, 1.08][castIndex % 5]; }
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
      var apiKey = (keyInput ? keyInput.value : "").trim();
      if (!apiKey) { try { apiKey = localStorage.getItem(getStorageKey("gemini")) || ""; } catch (_) { __sxErrLog("10d-narration-cast:audition-key", _); } }
      narrateBrokerRoute = false;
      if (!apiKey && await sxBrokerNarrationAvailable()) narrateBrokerRoute = true;
      if (apiKey || narrateBrokerRoute) {
        var modelEl = document.getElementById("scribeNarrateModel");
        var model = (modelEl && modelEl.value) ? modelEl.value : "gemini-2.5-flash-preview-tts";
        try {
          var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
          await narratePlayGeminiUnary(endpoint, getAudioPayload(model, line, entry.voice), null, model, apiKey);
          if (narrateStatus) narrateStatus.textContent = "Auditioned " + entry.name + " (" + entry.voice + ").";
          return;
        } catch (audErr) {
          console.warn("[Scribe Casting] Gemini audition failed, using device voice:", audErr.message);
        }
      }
    }
    await sxSpeakBrowserLine(line, castIdx, narrateGenToken);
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
      try { errObj = await resp.json(); } catch (_) { __sxErrLog("10d-narration-cast:unary-err", _); }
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
    var castIndexBySpeaker = {};
    cast.forEach(function(c, i) { castIndexBySpeaker[c.speakerId] = i; });

    var queue = [];
    script.turns.forEach(function(t) {
      sxChunkTurnText(t.text).forEach(function(chunk) {
        queue.push({ speakerId: t.speakerId, text: chunk });
      });
    });
    if (!queue.length) return;

    resetNarrationState(true);
    narrateEnsureAudioCtxRunning();
    audioAbortController = new AbortController();
    var myToken = ++narrateGenToken;
    narrateChunksPlayed = 0;
    if (startNarrateBtn) startNarrateBtn.disabled = true;
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }

    var narrateModelEl = document.getElementById("scribeNarrateModel");
    var preferredModel = (narrateModelEl && narrateModelEl.value) ? narrateModelEl.value : "gemini-2.5-pro-preview-tts";
    var models = [preferredModel, "gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts", "gemini-3.8-flash-tts"];
    models = models.filter(function(m, idx) { return models.indexOf(m) === idx; });
    var modelIdx = 0;
    var prevSpeaker = "";
    var anyPlayed = false;

    for (var qi = 0; qi < queue.length; qi++) {
      if (myToken !== narrateGenToken) return;
      // Honour a user pause between chunks (the pause button suspends the
      // context and flips its label to Resume). A context suspended by the
      // browser's autoplay policy is not a pause — the label tells them apart.
      while (narrateAudioCtx && narrateAudioCtx.state === "suspended" && pauseNarrateBtn && pauseNarrateBtn.textContent === "Resume" && myToken === narrateGenToken) {
        await new Promise(function(r) { setTimeout(r, 250); });
      }
      if (myToken !== narrateGenToken) return;
      var item = queue[qi];
      var voice = voiceBySpeaker[item.speakerId] || sxNarratorVoiceChoice();
      if (prevSpeaker && prevSpeaker !== item.speakerId) narrateNextStart += 0.35; // a beat between speakers
      prevSpeaker = item.speakerId;
      if (narrateStatus) {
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
          await narrateStreamGeminiAudio(audioBase + ":streamGenerateContent?alt=sse", payload, audioAbortController ? audioAbortController.signal : null, myToken, apiKey);
          chunkDone = true;
          modelIdx = tryIdx;
        } catch (streamErr) {
          if (myToken !== narrateGenToken) return;
          try {
            var pcm = await narrateFetchUnaryPcm(audioBase + ":generateContent", payload, audioAbortController ? audioAbortController.signal : null, apiKey, model);
            if (narrateQueuePcmChunk(pcm)) { chunkDone = true; modelIdx = tryIdx; }
          } catch (unaryErr) {
            if (myToken !== narrateGenToken) return;
            console.warn("[Scribe Multi-Cast] Chunk failed on " + model + ":", unaryErr.message);
          }
        }
        if (!chunkDone) tryIdx++;
      }
      if (!chunkDone) {
        // Last resort for this chunk: device voice, so the performance continues.
        await sxSpeakBrowserLine(item.text, castIndexBySpeaker[item.speakerId] || 0, myToken);
      } else {
        anyPlayed = true;
        narratePlaybackMode = "webaudio";
      }
    }
    if (myToken !== narrateGenToken) return;
    if (narrateStatus) {
      narrateStatus.textContent = anyPlayed ? "Playing cast narration (" + models[modelIdx] + ")…" : "Narration finished.";
      narrateStatus.style.color = "#4ade80";
    }
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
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
    var castIndexBySpeaker = {};
    cast.forEach(function(c, i) { castIndexBySpeaker[c.speakerId] = i; });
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
    if (startNarrateBtn) { startNarrateBtn.textContent = "Restart"; startNarrateBtn.disabled = false; }
    if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
    if (stopNarrateBtn) stopNarrateBtn.hidden = false;
    for (var qi = 0; qi < queue.length; qi++) {
      if (myToken !== narrateGenToken) return;
      var item = queue[qi];
      if (narrateStatus) narrateStatus.textContent = "Speaking — " + (nameBySpeaker[item.speakerId] || "Narrator") + " · part " + (qi + 1) + " of " + queue.length;
      await sxSpeakBrowserLine(item.text, castIndexBySpeaker[item.speakerId] || 0, myToken);
    }
    if (myToken !== narrateGenToken) return;
    resetNarrationState();
    if (narrateStatus) narrateStatus.textContent = "Finished narrating.";
  }

  function resetNarrationState(keepCtx) {
    livePendingStart = null;
    if (liveNarrator) {
      try { liveNarrator.finish(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:515", _); }
      liveNarrator = null;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (audioPlayer) {
      audioPlayer.pause();
      audioPlayer.hidden = true;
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
    if (pauseNarrateBtn) pauseNarrateBtn.hidden = true;
    if (stopNarrateBtn) stopNarrateBtn.hidden = true;
    if (narrateStatus) narrateStatus.textContent = "Idle";
  }

  if (stopNarrateBtn) stopNarrateBtn.addEventListener("click", function() { resetNarrationState(false); });

  if (pauseNarrateBtn) {
    pauseNarrateBtn.addEventListener("click", function() {
      if (narrateEngine && narrateEngine.value === "browser" && window.speechSynthesis) {
        if (window.speechSynthesis.speaking) {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
            pauseNarrateBtn.textContent = "Pause";
            if (narrateStatus) narrateStatus.textContent = "Speaking…";
          } else {
            window.speechSynthesis.pause();
            pauseNarrateBtn.textContent = "Resume";
            if (narrateStatus) narrateStatus.textContent = "Paused";
          }
        }
      } else if (narratePlaybackMode === "webaudio" && narrateAudioCtx) {
        if (narrateAudioCtx.state === "suspended") {
          narrateAudioCtx.resume();
          pauseNarrateBtn.textContent = "Pause";
          if (narrateStatus) narrateStatus.textContent = "Playing Gemini voice…";
        } else {
          narrateAudioCtx.suspend();
          pauseNarrateBtn.textContent = "Resume";
          if (narrateStatus) narrateStatus.textContent = "Paused";
        }
      } else if (audioPlayer) {
        if (audioPlayer.paused) {
          audioPlayer.play();
          pauseNarrateBtn.textContent = "Pause";
          if (narrateStatus) narrateStatus.textContent = "Playing Gemini voice…";
        } else {
          audioPlayer.pause();
          pauseNarrateBtn.textContent = "Resume";
          if (narrateStatus) narrateStatus.textContent = "Paused";
        }
      }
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
        browserUtterance = new SpeechSynthesisUtterance(text);
        browserUtterance.rate = getNarrateSpeed() * 0.95;
        browserUtterance.pitch = 1.0;

        browserUtterance.onstart = function() {
          if (narrateStatus) narrateStatus.textContent = "Speaking…";
          if (startNarrateBtn) startNarrateBtn.textContent = "Restart";
          if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
          if (stopNarrateBtn) stopNarrateBtn.hidden = false;
        };
        browserUtterance.onend = function() {
          resetNarrationState();
          if (narrateStatus) narrateStatus.textContent = "Finished narrating.";
        };
        browserUtterance.onerror = function() {
          resetNarrationState();
          if (narrateStatus) narrateStatus.textContent = "Speech error.";
        };

        window.speechSynthesis.speak(browserUtterance);
        return;
      }

      var apiKey = (keyInput ? keyInput.value : "").trim();
      if (!apiKey) {
        try { apiKey = localStorage.getItem(getStorageKey("gemini")) || ""; } catch (_) { __sxErrLog("02b-scribe-tts-narration:625", _); }
      }
      narrateBrokerRoute = false;
      if (!apiKey) {
        // No local key: ride the AI key broker, as text generation
        // does. The alert fires only when neither route can serve.
        if (await sxBrokerNarrationAvailable()) {
          narrateBrokerRoute = true;
        } else {
          alert("Please enter and save your Gemini API key above to use Gemini voice narration.");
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
      narrateEnsureAudioCtxRunning();

      if (narrateStatus) {
        narrateStatus.textContent = "Generating voice with Gemini (" + chosenVoice + ")…";
        narrateStatus.style.color = "#38bdf8";
      }
      if (startNarrateBtn) startNarrateBtn.disabled = true;
      if (stopNarrateBtn) stopNarrateBtn.hidden = false;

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
        if (narrateStatus) narrateStatus.textContent = "Connecting voice to " + chosenAudioModel + " (" + chosenVoice + ")…";

        try {
          await narrateStreamGeminiAudio(streamEndpoint, currentPayload, audioAbortController.signal, myToken, apiKey);
          if (myToken !== narrateGenToken) return;
          narratePlaybackMode = "webaudio";
          if (narrateStatus) {
            narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ", streaming)…";
            narrateStatus.style.color = "#4ade80";
          }
          if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
          if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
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
            if (narrateStatus) {
              narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ", streaming)…";
              narrateStatus.style.color = "#4ade80";
            }
            if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
            if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
            narrationSucceeded = true;
            break;
          } else {
            console.warn("[Scribe Audio Narration] Streaming failed with " + chosenAudioModel + " (" + streamErr.message + "), trying unary whole clip…");

            try {
              if (narrateStatus) narrateStatus.textContent = "Generating voice with " + chosenAudioModel + " (" + chosenVoice + ")…";
              await narratePlayGeminiUnary(audioEndpoint, currentPayload, audioAbortController.signal, chosenAudioModel, apiKey);
              if (myToken !== narrateGenToken) return;
              if (narrateStatus) {
                narrateStatus.textContent = "Playing " + chosenAudioModel + " voice (" + chosenVoice + ")…";
                narrateStatus.style.color = "#4ade80";
              }
              if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
              if (pauseNarrateBtn) { pauseNarrateBtn.hidden = false; pauseNarrateBtn.textContent = "Pause"; }
              narrationSucceeded = true;
              break;
            } catch (unaryErr) {
              if (unaryErr.name === "AbortError") {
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
            if (narrateStatus) {
              narrateStatus.textContent = "Narrating with local device speech…";
              narrateStatus.style.color = "#4ade80";
            }
            var uttAll = new SpeechSynthesisUtterance(text);
            uttAll.rate = getNarrateSpeed();
            uttAll.onend = function() {
              if (narrateStatus) narrateStatus.textContent = "Narration finished.";
              if (startNarrateBtn) { startNarrateBtn.textContent = "▶ Start Narration"; startNarrateBtn.disabled = false; }
              if (stopNarrateBtn) stopNarrateBtn.hidden = true;
            };
            uttAll.onerror = function() {
              if (narrateStatus) {
                narrateStatus.textContent = "Voice narration failed: " + errText;
                narrateStatus.style.color = "#f87171";
              }
              if (startNarrateBtn) { startNarrateBtn.textContent = "▶ Start Narration"; startNarrateBtn.disabled = false; }
            };
            window.speechSynthesis.speak(uttAll);
            narrationSucceeded = true;
            if (startNarrateBtn) { startNarrateBtn.textContent = "Restart Narration"; startNarrateBtn.disabled = false; }
            if (stopNarrateBtn) stopNarrateBtn.hidden = false;
          } catch (synthErr) {
            console.error("[Scribe SpeechSynthesis fallback failed]", synthErr);
          }
        }
        if (!narrationSucceeded) {
          console.error("[Scribe Audio Narration Failed]", errText);
          if (narrateStatus) {
            narrateStatus.textContent = "Voice narration failed: " + errText;
            narrateStatus.style.color = "#f87171";
          }
          if (startNarrateBtn) {
            startNarrateBtn.textContent = "▶ Start Narration";
            startNarrateBtn.disabled = false;
          }
          if (stopNarrateBtn) stopNarrateBtn.hidden = true;
          if (pauseNarrateBtn) pauseNarrateBtn.hidden = true;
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
    var isSpeaking = false;
    var isPaused = false;
    if (narratePlaybackMode === "webaudio" && narrateAudioCtx) {
      if (narrateAudioCtx.state === "running") isSpeaking = true;
      else if (narrateAudioCtx.state === "suspended") isPaused = true;
    } else if (audioPlayer && audioPlayer.src && !audioPlayer.hidden) {
      if (!audioPlayer.paused) isSpeaking = true;
      else if (audioPlayer.currentTime > 0 && audioPlayer.currentTime < audioPlayer.duration) isPaused = true;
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
    return true;
  }

  function feedLiveChunk(chunk) {
    if (liveNarrator) liveNarrator.feed(chunk);
    else if (livePendingStart) livePendingStart.buffer.push(chunk);
  }

  function finishLiveSession() {
    if (liveNarrator) {
      try { liveNarrator.finish(); } catch (_) { __sxErrLog("02b-scribe-tts-narration:825", _); }
      liveNarrator = null;
    } else if (livePendingStart) {
      livePendingStart.finished = true;
    }
  }

  // Diagnostic + cross-module narration coordination handle
  window.__sxScribeNarrate = {
    parseScript: function(text, knownNames) { return sxParseNarrationScript(text, knownNames || sxKnownCastNames()); },
    buildCast: function(script, narratorVoice) { return sxBuildCast(script, narratorVoice || sxNarratorVoiceChoice()); },
    buildCastingBrief: function(script, cast) { return sxBuildCastingBrief(script, cast); },
    voiceCatalog: function() { return SX_GEMINI_VOICES.slice(); },
    setSpeakerVoice: function(name, voice) { sxCastStoreVoice(name, voice); sxRefreshCastPanel(); },
    getStoredVoice: function(name) { return sxCastStoredVoice(name); },
    currentCast: function() { return sxCurrentCast; },
    refreshCastPanel: sxRefreshCastPanel,
    chunksPlayed: function() { return narrateChunksPlayed; },
    mode: function() { return narratePlaybackMode; },
    audioState: function() { return narrateAudioCtx ? narrateAudioCtx.state : "none"; },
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
      sxCastRefreshTimer = setTimeout(sxRefreshCastPanel, 400);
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
    var initGemKey = (keyInput ? keyInput.value : "").trim() || localStorage.getItem(getStorageKey("gemini")) || "";
    populateTtsModelOptions(initGemKey);
  } catch (_) { __sxErrLog("02b-scribe-tts-narration:848", _); }
});
