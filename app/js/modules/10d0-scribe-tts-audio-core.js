// --------------------------------------------------------------------------
// Scribe TTS audio core: pitch-preserving WSOLA time-scaler, PCM16 decode,
// base64 -> bytes, PCM -> WAV blob, and the Gemini audio request payload.
// Extracted verbatim from 10d-scribe-tts-narration.js (refactor split,
// 2026-12-22). Loaded immediately before 10d1/10d2/10d3/10d in the feature
// pack; exposes the internal window.__sxScribeTtsAudioCore bridge only.
// Pure helpers: no DOM, no storage, no narration state.
// --------------------------------------------------------------------------
(function () {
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

  function narrateBase64ToBytes(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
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

  /* Internal bridge for 10d2/10d3/10d, same pattern as
     __sxCastBuilderEvaluateCore: not a public surface. The public
     window.SX.sxScribeNarrate object is assembled by 10d with its
     original keys, order, and types. */
  window.__sxScribeTtsAudioCore = {
    createWsolaTimeScaler: createWsolaTimeScaler,
    decodePcm16ToFloat32: decodePcm16ToFloat32,
    getAudioPayload: getAudioPayload,
    narrateBase64ToBytes: narrateBase64ToBytes,
    pcmToWavBlob: pcmToWavBlob
  };
})();
