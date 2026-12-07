// --------------------------------------------------------------------------
// Shared AI BYOK Core Helpers (Scribe & Scene Setter)
// Provides unified provider metadata, localStorage key helpers, model discovery,
// stopwatch UI management, and streaming completions (OpenAI/Grok, Anthropic & Gemini SSE).
// --------------------------------------------------------------------------
window.SX.sxAiByokCore = (function() {
  var PROVIDER_CONFIG = {
    gemini: {
      placeholder: "Paste Gemini API key (AIzaSy...)",
      link: "https://aistudio.google.com/app/apikey",
      linkText: "Get free Google AI Studio key ↗",
      defaultModels: ["gemini-flash-latest", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-pro-latest"],
      fallbackModels: ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-pro-latest", "gemini-flash-latest"]
    },
    grok: {
      placeholder: "Paste xAI Grok API key (xai-...)",
      link: "https://console.x.ai",
      linkText: "Get xAI Grok API key ↗",
      defaultModels: ["grok-2", "grok-2-latest", "grok-beta"],
      endpoint: "https://api.x.ai/v1/chat/completions"
    },
    openai: {
      placeholder: "Paste OpenAI API key (sk-...)",
      link: "https://platform.openai.com/api-keys",
      linkText: "Get OpenAI API key ↗",
      defaultModels: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo"],
      endpoint: "https://api.openai.com/v1/chat/completions"
    },
    anthropic: {
      placeholder: "Paste Anthropic API key (sk-ant-...)",
      link: "https://console.anthropic.com/settings/keys",
      linkText: "Get Anthropic API key ↗",
      defaultModels: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"],
      endpoint: "https://api.anthropic.com/v1/messages"
    }
  };
  var ANTHROPIC_VERSION = "2023-06-01";

  function getActiveProvider(providerSelect) {
    return (providerSelect ? providerSelect.value : "gemini") || "gemini";
  }

  function getProviderDisplayName(provider) {
    if (provider === "grok") return "xAI Grok";
    if (provider === "openai") return "OpenAI";
    if (provider === "anthropic") return "Anthropic Claude";
    return "Google Gemini";
  }

  function getStorageKey(provider) {
    if (provider === "grok") return "sx_grok_byok_api_key";
    if (provider === "openai") return "sx_openai_byok_api_key";
    if (provider === "anthropic") return "sx_anthropic_byok_api_key";
    return "sx_gemini_byok_api_key";
  }

  function getStoredOrInputKey(keyInput, provider) {
    var key = (keyInput ? keyInput.value : "").trim();
    if (!key) {
      try { key = localStorage.getItem(getStorageKey(provider)) || ""; } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:50", _); }
    }
    return key.trim();
  }

  // AI key broker (ai-keys.capades.io) — the trusted origin holding one
  // key per provider for every Capades subdomain (owner rulings,
  // 2026-11-30; phased plan in docs/collaboration). RESULTS-ONLY design:
  // the broker performs provider calls itself and returns the generated
  // text — the key never leaves the broker origin, and this client never
  // receives it. Per-origin keys below remain the fallback (Phase 2).
  // The one inbound key transit is the user-initiated "Move my keys"
  // migration (sxBrokerStoreKey), sent once at the user's explicit click.
  var SX_BROKER_ORIGIN = "https://ai-keys.capades.io";
  var __sxBrokerFrame = null;
  var __sxBrokerPending = {};
  var __sxBrokerSeq = 0;
  var __sxBrokerStatus = null;
  var __sxBrokerStatusPromise = null;
  var __sxBrokerDown = false;
  var __sxChoiceApplied = false;

  function ensureBrokerFrame() {
    if (__sxBrokerFrame) return __sxBrokerFrame;
    var f = document.createElement("iframe");
    f.src = SX_BROKER_ORIGIN + "/";
    f.style.display = "none";
    f.setAttribute("aria-hidden", "true");
    f.addEventListener("load", function() { f.dataset.ready = "1"; });
    document.body.appendChild(f);
    __sxBrokerFrame = f;
    return f;
  }

  window.addEventListener("message", function(event) {
    if (event.origin !== SX_BROKER_ORIGIN) return;
    var d = event.data;
    if (!d || d.sxBroker !== 1 || d.id == null) return;
    var entry = __sxBrokerPending[d.id];
    if (d.type === "chunk") {
      if (entry && entry.kind === "stream") {
        entry.totalText += d.text || "";
        if (entry.onChunk) { try { entry.onChunk(d.text); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:broker-chunk", _); } }
      }
      return;
    }
    if (d.type === "done") {
      if (entry && entry.kind === "stream") {
        delete __sxBrokerPending[d.id];
        entry.resolve({ totalText: entry.totalText, hitTokenLimit: !!d.hitTokenLimit, safety: !!d.safety });
      }
      return;
    }
    if (d.type === "genError") {
      if (entry && entry.kind === "stream") {
        delete __sxBrokerPending[d.id];
        var be = new Error(d.error || "Broker generation failed.");
        if (d.error === "Aborted.") be.name = "AbortError";
        entry.reject(be);
      }
      return;
    }
    if (d.type === "ttsAudio" || d.type === "ttsError") {
      if (entry && entry.kind === "tts") {
        delete __sxBrokerPending[d.id];
        if (d.type === "ttsAudio") {
          entry.resolve({ data: d.data || "", mimeType: d.mimeType || "audio/wav" });
        } else {
          var te = new Error(d.error || "Broker narration failed.");
          if (d.error === "Aborted.") te.name = "AbortError";
          entry.reject(te);
        }
      }
      return;
    }
    if (!entry || entry.kind !== "req") return;
    delete __sxBrokerPending[d.id];
    entry.resolve(d);
  });

  function sxBrokerRequest(type, provider, model, settings, extra) {
    return new Promise(function(resolve) {
      var frame = ensureBrokerFrame();
      var id = "b" + (++__sxBrokerSeq) + "-" + Date.now().toString(36);
      var timer = setTimeout(function() { delete __sxBrokerPending[id]; __sxBrokerDown = true; resolve(null); }, 2500);
      __sxBrokerPending[id] = { kind: "req", resolve: function(d) { clearTimeout(timer); resolve(d); } };
      var send = function() {
        try {
          frame.contentWindow.postMessage(Object.assign({ sxBroker: 1, type: type, id: id, provider: provider, model: model, settings: settings }, extra || {}), SX_BROKER_ORIGIN);
        } catch (_) { clearTimeout(timer); delete __sxBrokerPending[id]; resolve(null); }
      };
      if (frame.dataset.ready === "1") send();
      else frame.addEventListener("load", send);
    });
  }

  async function sxBrokerStatus() {
    if (__sxBrokerStatus) return __sxBrokerStatus;
    if (__sxBrokerDown) return null;
    if (!__sxBrokerStatusPromise) {
      __sxBrokerStatusPromise = sxBrokerRequest("status").then(function(d) {
        __sxBrokerStatusPromise = null;
        if (d && d.type === "status") {
          __sxBrokerStatus = { hasKey: d.hasKey || {}, choice: d.choice || null };
          return __sxBrokerStatus;
        }
        return null;
      });
    }
    return __sxBrokerStatusPromise;
  }

  function brokerHasKey(provider) {
    return !!(__sxBrokerStatus && __sxBrokerStatus.hasKey && __sxBrokerStatus.hasKey[provider]);
  }

  async function sxBrokerGetSettings() {
    var d = await sxBrokerRequest("settings");
    return d && d.type === "settings" ? d.settings : null;
  }

  async function sxBrokerSetSettings(settings) {
    var d = await sxBrokerRequest("setSettings", null, null, settings);
    return !!(d && d.type === "settingsSaved");
  }

  async function sxBrokerStoreKey(provider, key) {
    var d = await sxBrokerRequest("storeKey", provider, null, null, { key: key });
    return !!(d && d.type === "keyStored");
  }

  // Broker-side streaming generation. Returns null when the broker is
  // unreachable or holds no key for the provider (caller falls back to a
  // per-origin key); throws on a real provider error relayed by the broker.
  async function sxBrokerGenerate(opts) {
    var status = await sxBrokerStatus();
    if (opts.signal && opts.signal.aborted) throw new DOMException("Aborted", "AbortError");
    if (!status || !status.hasKey || !status.hasKey[opts.provider]) return null;
    var model = opts.model;
    if (opts.provider === "gemini" && (!model || model === "gemini-2.0-flash" || model === "gemini-flash-latest")) {
      model = "gemini-3.8-flash";
    }
    return new Promise(function(resolve, reject) {
      var frame = ensureBrokerFrame();
      var id = "g" + (++__sxBrokerSeq) + "-" + Date.now().toString(36);
      // Watchdog (mirrors the TTS path's 90s timer): a broker stream
      // that never posts done/genError must not pend forever — before
      // this, a stalled broker generation hung its caller silently
      // with no error and no recovery. 150s stays above every caller's
      // own deadline (60–120s), so caller policy fires first and this
      // only backstops a caller with no timer of its own.
      var timer = setTimeout(function() {
        if (__sxBrokerPending[id]) {
          delete __sxBrokerPending[id];
          try { frame.contentWindow.postMessage({ sxBroker: 1, type: "abort", id: id }, SX_BROKER_ORIGIN); } catch (_) { __sxErrLog("01b-ai-byok-core:broker-watchdog", _); }
          reject(new Error("AI key broker generation timed out."));
        }
      }, 150000);
      __sxBrokerPending[id] = {
        kind: "stream", totalText: "", onChunk: opts.onChunk || null,
        resolve: function(v) { clearTimeout(timer); resolve(v); },
        reject: function(e) { clearTimeout(timer); reject(e); }
      };
      var send = function() {
        if (!__sxBrokerPending[id] || (opts.signal && opts.signal.aborted)) return;
        try {
          frame.contentWindow.postMessage({
            sxBroker: 1, type: "generate", id: id, provider: opts.provider, model: model,
            systemPrompt: opts.systemPrompt || "", fullPrompt: opts.fullPrompt || "", messages: opts.messages,
            temperature: opts.temperature, maxTokens: opts.maxTokens,
            useGeminiSystemInstruction: !!opts.useGeminiSystemInstruction
          }, SX_BROKER_ORIGIN);
        } catch (_) { delete __sxBrokerPending[id]; resolve(null); }
      };
      if (frame.dataset.ready === "1") send();
      else frame.addEventListener("load", send);
      if (opts.signal && typeof opts.signal.addEventListener === "function") {
        opts.signal.addEventListener("abort", function() {
          try { frame.contentWindow.postMessage({ sxBroker: 1, type: "abort", id: id }, SX_BROKER_ORIGIN); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:broker-abort", _); }
          if (__sxBrokerPending[id]) {
            delete __sxBrokerPending[id];
            clearTimeout(timer);
            var ae = new Error("Aborted.");
            ae.name = "AbortError";
            reject(ae);
          }
        });
      }
    });
  }

  // Broker-side Gemini TTS for Scribe narration: the broker performs
  // the non-streaming :generateContent call with its own key and
  // returns only the base64 audio (results-only design, same latch and
  // status cache as sxBrokerGenerate). Returns null when the broker is
  // unreachable or holds no Gemini key (caller falls back); throws on
  // a real provider error relayed by the broker.
  async function sxBrokerTts(opts) {
    var status = await sxBrokerStatus();
    if (!status || !status.hasKey || !status.hasKey.gemini) return null;
    return new Promise(function(resolve, reject) {
      var frame = ensureBrokerFrame();
      var id = "t" + (++__sxBrokerSeq) + "-" + Date.now().toString(36);
      var timer = setTimeout(function() {
        if (__sxBrokerPending[id]) {
          delete __sxBrokerPending[id];
          reject(new Error("AI key broker narration timed out."));
        }
      }, 90000);
      __sxBrokerPending[id] = {
        kind: "tts",
        resolve: function(v) { clearTimeout(timer); resolve(v); },
        reject: function(e) { clearTimeout(timer); reject(e); }
      };
      var send = function() {
        try {
          frame.contentWindow.postMessage({
            sxBroker: 1, type: "tts", id: id, model: opts.model, payload: opts.payload
          }, SX_BROKER_ORIGIN);
        } catch (_) { clearTimeout(timer); delete __sxBrokerPending[id]; resolve(null); }
      };
      if (frame.dataset.ready === "1") send();
      else frame.addEventListener("load", send);
      if (opts.signal && typeof opts.signal.addEventListener === "function") {
        opts.signal.addEventListener("abort", function() {
          try { frame.contentWindow.postMessage({ sxBroker: 1, type: "abort", id: id }, SX_BROKER_ORIGIN); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:broker-tts-abort", _); }
          if (__sxBrokerPending[id]) {
            delete __sxBrokerPending[id];
            clearTimeout(timer);
            var ae = new Error("Aborted.");
            ae.name = "AbortError";
            reject(ae);
          }
        });
      }
    });
  }

  // Per-origin key resolution (typed input, then this origin's stored
  // key). Broker-held keys are used through sxBrokerGenerate instead —
  // they are never handed to this origin.
  async function resolveApiKey(keyInput, provider) {
    var typed = (keyInput ? keyInput.value : "") || "";
    if (typed.trim()) return typed.trim();
    return getStoredOrInputKey(keyInput, provider);
  }

  // Gemini transport (ruling 7 / plan Phase 0.2): the key travels in the
  // x-goog-api-key header, never in the URL. If the provider rejects the
  // header form (401/404 — the reported AQ.-key edge case), retry once
  // with the legacy ?key= form.
  async function sxGeminiFetch(url, apiKey, options) {
    var opts = Object.assign({}, options || {});
    var headers = Object.assign({}, opts.headers || {}, { "x-goog-api-key": apiKey });
    opts.headers = headers;
    var resp = await fetch(url, opts);
    if (resp.status === 401 || resp.status === 404) {
      var sep = url.indexOf("?") === -1 ? "?" : "&";
      resp = await fetch(url + sep + "key=" + encodeURIComponent(apiKey), options || {});
    }
    return resp;
  }

  async function queryAvailableModels(apiKey, provider) {
    if (!apiKey) return [];
    if (provider === "gemini") {
      try {
        var res = await sxGeminiFetch("https://generativelanguage.googleapis.com/v1beta/models", apiKey);
        if (!res.ok) return [];
        var data = await res.json();
        if (data && data.models) {
          return data.models.filter(function(m) {
            return m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent");
          }).map(function(m) {
            return m.name.replace(/^models\//, "");
          });
        }
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:69", _); }
    }
    return (PROVIDER_CONFIG[provider] && PROVIDER_CONFIG[provider].defaultModels) || [];
  }

  async function populateModelOptions(selectEl, apiKey, provider, opts) {
    if (!selectEl) return;
    if (opts && typeof opts.onBeforePopulate === "function") {
      opts.onBeforePopulate(apiKey, provider);
    }
    var models = await queryAvailableModels(apiKey, provider);
    if (!models || models.length === 0) {
      models = (opts && opts.defaultModels && opts.defaultModels[provider]) ||
               (PROVIDER_CONFIG[provider] && PROVIDER_CONFIG[provider].defaultModels) || [];
    } else if (provider === "gemini") {
      var prefSecond = (opts && opts.preferredSecondGeminiModel) || "gemini-3.8-flash";
      models.sort(function(a, b) {
        if (a === "gemini-flash-latest") return -1;
        if (b === "gemini-flash-latest") return 1;
        if (a === prefSecond) return -1;
        if (b === prefSecond) return 1;
        return 0;
      });
    }
    selectEl.innerHTML = "";
    models.forEach(function(m, idx) {
      var opt = document.createElement("option");
      opt.value = m;
      opt.textContent = m + (idx === 0 ? " (Recommended)" : "");
      selectEl.appendChild(opt);
    });
  }

  function updateKeyUI(keyStatusEl, provider, hasKey, emptyNounFn) {
    var provName = getProviderDisplayName(provider);
    if (!keyStatusEl) return;
    if (hasKey) {
      keyStatusEl.textContent = provName + " API key saved locally on your device.";
      keyStatusEl.style.color = "#4ade80";
    } else {
      var targetNoun = typeof emptyNounFn === "function" ? emptyNounFn() : (emptyNounFn || "content");
      keyStatusEl.textContent = "Enter your " + provName + " API key to enable direct " + targetNoun + " generation.";
      keyStatusEl.style.color = "#94a3b8";
    }
  }

  function loadSavedKey(ctx) {
    var prov = getActiveProvider(ctx.providerSelect);
    var cfg = PROVIDER_CONFIG[prov] || PROVIDER_CONFIG.gemini;
    if (ctx.keyInput) ctx.keyInput.placeholder = cfg.placeholder;
    if (ctx.getKeyLink) {
      ctx.getKeyLink.href = cfg.link;
      ctx.getKeyLink.textContent = cfg.linkText;
    }
    var saved = "";
    try {
      saved = localStorage.getItem(getStorageKey(prov)) || "";
      if (ctx.keyInput) ctx.keyInput.value = saved;
      updateKeyUI(ctx.keyStatus, prov, Boolean(saved), ctx.emptyNoun);
      populateModelOptions(ctx.modelSelect, saved, prov, ctx.modelOpts);
    } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:128", _); }
    sxBrokerStatus().then(function(st) {
      if (!st) return;
      if (st.choice && st.choice.provider && !__sxChoiceApplied) {
        var localChoice = "";
        try { localChoice = localStorage.getItem("sx_ai_provider") || ""; } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:broker-choice", _); }
        if (!localChoice && ctx.providerSelect && ctx.providerSelect.value !== st.choice.provider) {
          __sxChoiceApplied = true;
          ctx.providerSelect.value = st.choice.provider;
          loadSavedKey(ctx);
          return;
        }
      }
      if (!st.hasKey || !st.hasKey[prov] || saved) return;
      if (ctx.keyStatus) {
        ctx.keyStatus.textContent = getProviderDisplayName(prov) + " API key available from your AI key broker (ai-keys.capades.io).";
        ctx.keyStatus.style.color = "#4ade80";
      }
      populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
    });
  }

  function bindKeyControls(ctx) {
    if (ctx.providerSelect) {
      // Phase 0.4: the provider choice persists per origin (it used to
      // reset to Gemini on every reload).
      try {
        var savedProv = localStorage.getItem("sx_ai_provider");
        if (savedProv && ctx.providerSelect.querySelector('option[value="' + savedProv + '"]')) ctx.providerSelect.value = savedProv;
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:provider-restore", _); }
      ctx.providerSelect.addEventListener("change", function() {
        try { localStorage.setItem("sx_ai_provider", getActiveProvider(ctx.providerSelect)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:provider-persist", _); }
        // Phase 3: the shared choice lives at the broker; per-origin stays fallback.
        sxBrokerSetSettings({ choice: { provider: getActiveProvider(ctx.providerSelect), model: ctx.modelSelect ? ctx.modelSelect.value : "" } });
        loadSavedKey(ctx);
        if (typeof ctx.onStateChange === "function") ctx.onStateChange();
      });
    }
    if (ctx.modelSelect) {
      ctx.modelSelect.addEventListener("change", function() {
        sxBrokerSetSettings({ choice: { provider: getActiveProvider(ctx.providerSelect), model: ctx.modelSelect.value } });
      });
    }
    if (ctx.saveKeyBtn) {
      ctx.saveKeyBtn.addEventListener("click", function() {
        var prov = getActiveProvider(ctx.providerSelect);
        var val = (ctx.keyInput ? ctx.keyInput.value : "").trim();
        if (!val) {
          if (ctx.keyStatus) {
            ctx.keyStatus.textContent = "Please enter an API key first.";
            ctx.keyStatus.style.color = "#f87171";
          }
          return;
        }
        try {
          localStorage.setItem(getStorageKey(prov), val);
          updateKeyUI(ctx.keyStatus, prov, true, ctx.emptyNoun);
          if (ctx.keyStatus) {
            ctx.keyStatus.textContent = "API key saved! Loading models…";
            ctx.keyStatus.style.color = "#4ade80";
          }
          populateModelOptions(ctx.modelSelect, val, prov, ctx.modelOpts).then(function() {
            if (ctx.keyStatus) {
              ctx.keyStatus.textContent = "API key verified & ready!";
              ctx.keyStatus.style.color = "#4ade80";
            }
          });
          if (typeof ctx.onStateChange === "function") ctx.onStateChange();
        } catch (err) {
          if (ctx.keyStatus) {
            ctx.keyStatus.textContent = "Failed to save key to browser storage.";
            ctx.keyStatus.style.color = "#f87171";
          }
        }
      });
    }
    if (ctx.clearKeyBtn) {
      ctx.clearKeyBtn.addEventListener("click", function() {
        var prov = getActiveProvider(ctx.providerSelect);
        try { localStorage.removeItem(getStorageKey(prov)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:174", _); }
        if (ctx.keyInput) ctx.keyInput.value = "";
        updateKeyUI(ctx.keyStatus, prov, false, ctx.emptyNoun);
        populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
        if (ctx.keyStatus) {
          ctx.keyStatus.textContent = "API key removed from this device.";
          ctx.keyStatus.style.color = "#94a3b8";
        }
        if (typeof ctx.onStateChange === "function") ctx.onStateChange();
      });
    }
  }

  function startStopwatch(statusEl, stopwatchId, timeSpanId) {
    var start = Date.now();
    var swEl = document.getElementById(stopwatchId);
    var swTime = document.getElementById(timeSpanId);
    if (!swEl && statusEl && statusEl.parentNode) {
      swEl = document.createElement("span");
      swEl.id = stopwatchId;
      swEl.style.cssText = "display:inline-flex;align-items:center;gap:4px;font-family:monospace;font-size:12px;font-weight:700;color:#facc15;background:rgba(15,23,42,0.85);padding:2px 8px;border-radius:4px;border:1px solid rgba(250,204,21,0.4);margin-left:8px;";
      swEl.innerHTML = '⏱️ <span id="' + timeSpanId + '">00:00</span>';
      statusEl.parentNode.insertBefore(swEl, statusEl.nextSibling);
      swTime = document.getElementById(timeSpanId);
    }
    if (swEl) swEl.style.display = "inline-flex";
    var timer = setInterval(function() {
      var elapsedSec = Math.floor((Date.now() - start) / 1000);
      var mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
      var ss = String(elapsedSec % 60).padStart(2, "0");
      if (swTime) swTime.textContent = mm + ":" + ss;
    }, 200);
    return {
      stop: function() {
        if (timer) { clearInterval(timer); timer = null; }
        var finalSec = Math.floor((Date.now() - start) / 1000);
        var fMm = String(Math.floor(finalSec / 60)).padStart(2, "0");
        var fSs = String(finalSec % 60).padStart(2, "0");
        if (swTime) swTime.textContent = fMm + ":" + fSs;
        return finalSec;
      }
    };
  }

  function createStreamChunkHandler(opts) {
    var state = { totalText: "" };
    return {
      state: state,
      onStreamChunk: function(chunk) {
        if (!chunk) return;
        state.totalText += chunk;
        if (opts.textEl) {
          opts.textEl.value = state.totalText;
          opts.textEl.scrollTop = opts.textEl.scrollHeight;
        }
        var wc = (state.totalText.trim().match(/\S+/g) || []).length;
        if (opts.statusEl) {
          var prefix = typeof opts.streamingPrefix === "function" ? opts.streamingPrefix() : (opts.streamingPrefix || "Streaming (");
          opts.statusEl.textContent = prefix + wc + " words)…";
        }
        if (typeof opts.onChunk === "function") {
          opts.onChunk(chunk, state.totalText);
        }
      }
    };
  }

  async function streamTextGeneration(params) {
    var prov = params.provider;
    var apiKey = params.apiKey;
    var model = params.model;
    var systemPrompt = params.systemPrompt;
    var fullPrompt = params.fullPrompt;
    var messages = params.messages || [{ role: "user", content: fullPrompt }];
    var temperature = params.temperature != null ? params.temperature : 0.7;
    var maxTokens = params.maxTokens;
    var signal = params.signal;
    var statusEl = params.statusEl;
    var logPrefix = params.logPrefix || "AI BYOK";
    var onStreamChunk = params.onStreamChunk;
    var onClearTimeout = params.onClearTimeout;
    var hitTokenLimit = false;
    var totalText = "";

    if (!apiKey) {
      // No per-origin key: the broker performs the call with its own key
      // and streams back only the text (results-only design). A null
      // result means the broker has no key either — fall through to the
      // direct path, which surfaces the usual no-key error.
      var brokerResult = await sxBrokerGenerate({
        provider: prov, model: model, systemPrompt: systemPrompt, fullPrompt: fullPrompt, messages: params.messages,
        temperature: temperature, maxTokens: maxTokens,
        useGeminiSystemInstruction: params.useGeminiSystemInstruction,
        signal: signal, onChunk: onStreamChunk
      });
      if (brokerResult) {
        if (typeof onClearTimeout === "function") onClearTimeout();
        if (brokerResult.safety && statusEl) statusEl.textContent = "Generation halted: triggered safety filter.";
        return { totalText: brokerResult.totalText, hitTokenLimit: brokerResult.hitTokenLimit };
      }
    }

    if (prov === "anthropic") {
      // Anthropic Messages API, direct per-origin path — NOT OpenAI-shaped.
      // System prompt is a top-level `system` field (never a system-role
      // message); the key travels in `x-api-key`; `max_tokens` is required;
      // and browser-direct calls need the documented opt-in header (this
      // is the user's own key on their own device — the same exposure as
      // the per-origin keys for every other provider).
      var anthropicEndpoint = PROVIDER_CONFIG.anthropic.endpoint;
      console.log("[" + logPrefix + " ANTHROPIC] Sending streaming request to:", anthropicEndpoint);

      if (statusEl && params.writingPrefix) {
        statusEl.textContent = params.writingPrefix + "ANTHROPIC (" + model + ")…";
      }

      var aBodyObj = {
        model: model,
        max_tokens: maxTokens ? Math.min(16384, maxTokens) : 4096,
        messages: messages,
        temperature: temperature,
        stream: true
      };
      if (systemPrompt) aBodyObj.system = systemPrompt;

      var aResponse = await fetch(anthropicEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify(aBodyObj),
        signal: signal
      });

      if (typeof onClearTimeout === "function") onClearTimeout();

      if (!aResponse.ok) {
        var aErrJson = null;
        try { aErrJson = await aResponse.json(); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:anthropic-err", _); }
        var aErrMsg = aErrJson && aErrJson.error && aErrJson.error.message ? aErrJson.error.message : ("HTTP " + aResponse.status);
        throw new Error(aErrMsg);
      }

      if (aResponse.body && aResponse.body.getReader) {
        var aReader = aResponse.body.getReader();
        var aDecoder = new TextDecoder();
        var aSseBuf = "";
        for (;;) {
          var aStep = await aReader.read();
          if (aStep.done) break;
          aSseBuf += aDecoder.decode(aStep.value, { stream: true });
          var aLines = aSseBuf.split("\n");
          aSseBuf = aLines.pop();
          for (var ai = 0; ai < aLines.length; ai++) {
            var al = aLines[ai].trim();
            if (al.indexOf("data: ") === 0) {
              var aDataStr = al.slice(6).trim();
              try {
                var aParsed = JSON.parse(aDataStr);
                if (aParsed && aParsed.type === "content_block_delta" && aParsed.delta && aParsed.delta.type === "text_delta" && aParsed.delta.text) {
                  totalText += aParsed.delta.text;
                  if (onStreamChunk) onStreamChunk(aParsed.delta.text);
                }
                if (aParsed && aParsed.type === "message_delta" && aParsed.delta && aParsed.delta.stop_reason === "max_tokens") {
                  hitTokenLimit = true;
                  if (statusEl) statusEl.textContent = "Stopped at the token budget — the output was cut short at the length limit.";
                }
              } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:anthropic-chunk", _); }
            }
          }
        }
      } else {
        var aFallbackJson = await aResponse.json();
        if (aFallbackJson.content) {
          totalText = aFallbackJson.content.map(function(b) { return b.text || ""; }).join("");
        }
        if (aFallbackJson.stop_reason === "max_tokens") {
          hitTokenLimit = true;
        }
      }
    } else if (prov === "grok" || prov === "openai") {
      var chatEndpoint = PROVIDER_CONFIG[prov].endpoint;
      console.log("[" + logPrefix + " " + prov.toUpperCase() + "] Sending streaming request to:", chatEndpoint);

      if (statusEl && params.writingPrefix) {
        statusEl.textContent = params.writingPrefix + prov.toUpperCase() + " (" + model + ")…";
      }

      var bodyObj = {
        model: model,
        messages: [{ role: "system", content: systemPrompt }].concat(messages),
        temperature: temperature,
        stream: true
      };
      if (maxTokens) bodyObj.max_tokens = Math.min(16384, maxTokens);

      var response = await fetch(chatEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify(bodyObj),
        signal: signal
      });

      if (typeof onClearTimeout === "function") onClearTimeout();

      if (!response.ok) {
        var errJson = null;
        try { errJson = await response.json(); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:290", _); }
        var errMsg = errJson && errJson.error && errJson.error.message ? errJson.error.message : ("HTTP " + response.status);
        throw new Error(errMsg);
      }

      if (response.body && response.body.getReader) {
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var sseBuf = "";
        for (;;) {
          var step = await reader.read();
          if (step.done) break;
          sseBuf += decoder.decode(step.value, { stream: true });
          var lines = sseBuf.split("\n");
          sseBuf = lines.pop();
          for (var i = 0; i < lines.length; i++) {
            var l = lines[i].trim();
            if (l.indexOf("data: ") === 0) {
              var dataStr = l.slice(6).trim();
              if (dataStr === "[DONE]") break;
              try {
                var parsed = JSON.parse(dataStr);
                var delta = parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content;
                if (delta) {
                  totalText += delta;
                  if (onStreamChunk) onStreamChunk(delta);
                }
                var fr = parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].finish_reason;
                if (fr === "length") {
                  hitTokenLimit = true;
                  if (statusEl) statusEl.textContent = "Stopped at the token budget — the output was cut short at the length limit.";
                }
              } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:322", _); }
            }
          }
        }
      } else {
        var fallbackJson = await response.json();
        if (fallbackJson.choices && fallbackJson.choices[0] && fallbackJson.choices[0].message) {
          totalText = fallbackJson.choices[0].message.content || "";
        }
        if (fallbackJson.choices && fallbackJson.choices[0] && fallbackJson.choices[0].finish_reason === "length") {
          hitTokenLimit = true;
        }
      }
    } else {
      // Google Gemini API with SSE streaming & fallback cascade
      var payload = {
        contents: messages.map(function(m) { return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }; }),
        safetySettings: [
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ],
        generationConfig: {
          temperature: temperature,
          topP: 0.95
        }
      };
      if (systemPrompt && params.useGeminiSystemInstruction) {
        payload.systemInstruction = { parts: [{ text: systemPrompt }] };
      }
      if (maxTokens) {
        payload.generationConfig.maxOutputTokens = Math.min(8192, maxTokens);
      }

      var effectiveModel = model;
      if (!effectiveModel || effectiveModel === "gemini-2.0-flash" || effectiveModel === "gemini-flash-latest") {
        effectiveModel = "gemini-3.8-flash";
      }
      var fallbackModels = [effectiveModel].concat(PROVIDER_CONFIG.gemini.fallbackModels);
      fallbackModels = fallbackModels.filter(function(item, pos) { return fallbackModels.indexOf(item) === pos; });

      var streamedSuccessfully = false;
      var lastErrorMsg = "";

      for (var mIdx = 0; mIdx < fallbackModels.length; mIdx++) {
        var currentAttemptModel = fallbackModels[mIdx];
        var streamEndpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(currentAttemptModel) + ":streamGenerateContent?alt=sse";
        console.log("[" + logPrefix + " Gemini BYOK] Attempting (" + (mIdx + 1) + "/" + fallbackModels.length + ") streaming with model:", currentAttemptModel);

        if (statusEl) {
          statusEl.textContent = "Connecting stream to " + currentAttemptModel + "…";
        }

        try {
          var gResp = await sxGeminiFetch(streamEndpoint, apiKey, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: signal
          });

          console.log("[" + logPrefix + " Gemini BYOK] Response status for " + currentAttemptModel + ":", gResp.status);

          if (!gResp.ok) {
            var responseText = await gResp.text();
            var gParsed = null;
            try { gParsed = JSON.parse(responseText); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:394", _); }
            var gErrMsg = gParsed && gParsed.error && gParsed.error.message ? gParsed.error.message : ("HTTP " + gResp.status);
            lastErrorMsg = gErrMsg;

            if ((gResp.status === 503 || gResp.status === 404) && mIdx < fallbackModels.length - 1) {
              console.warn("[" + logPrefix + " Gemini BYOK] Model " + currentAttemptModel + " unavailable (" + gResp.status + "). Retrying with " + fallbackModels[mIdx + 1] + "…");
              continue;
            }
            throw new Error(gErrMsg);
          }

          if (typeof onClearTimeout === "function") onClearTimeout();

          if (gResp.body && gResp.body.getReader) {
            var gReader = gResp.body.getReader();
            var gDecoder = new TextDecoder();
            var gSseBuf = "";
            for (;;) {
              var gStep = await gReader.read();
              if (gStep.done) break;
              gSseBuf += gDecoder.decode(gStep.value, { stream: true });
              var gLines = gSseBuf.split("\n");
              gSseBuf = gLines.pop();
              for (var gi = 0; gi < gLines.length; gi++) {
                var gl = gLines[gi].trim();
                if (gl.indexOf("data: ") === 0) {
                  var gDataStr = gl.slice(6).trim();
                  if (gDataStr === "[DONE]") break;
                  try {
                    var chunkJson = JSON.parse(gDataStr);
                    if (chunkJson.candidates && chunkJson.candidates[0] && chunkJson.candidates[0].content && chunkJson.candidates[0].content.parts) {
                      var partText = chunkJson.candidates[0].content.parts.map(function(p) { return p.text || ""; }).join("");
                      if (partText) {
                        totalText += partText;
                        if (onStreamChunk) onStreamChunk(partText);
                      }
                    }
                    if (chunkJson.candidates && chunkJson.candidates[0] && chunkJson.candidates[0].finishReason === "SAFETY") {
                      if (statusEl) statusEl.textContent = "Generation halted: triggered safety filter.";
                    }
                    if (chunkJson.candidates && chunkJson.candidates[0] && chunkJson.candidates[0].finishReason === "MAX_TOKENS") {
                      hitTokenLimit = true;
                      if (statusEl) statusEl.textContent = "Stopped at the token budget — the output was cut short at the length limit.";
                    }
                  } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:438", _); }
                }
              }
            }
            streamedSuccessfully = true;
            break;
          } else {
            var resText = await gResp.text();
            var fullJson = JSON.parse(resText);
            if (fullJson.candidates && fullJson.candidates[0] && fullJson.candidates[0].content && fullJson.candidates[0].content.parts) {
              totalText = fullJson.candidates[0].content.parts.map(function(p) { return p.text || ""; }).join("");
            }
            if (fullJson.candidates && fullJson.candidates[0] && fullJson.candidates[0].finishReason === "MAX_TOKENS") {
              hitTokenLimit = true;
            }
            streamedSuccessfully = true;
            break;
          }
        } catch (attemptErr) {
          if (attemptErr.name === "AbortError") throw attemptErr;
          if (mIdx < fallbackModels.length - 1) {
            console.warn("[" + logPrefix + " Gemini BYOK] Attempt failed: " + attemptErr.message + ". Trying fallback model…");
            continue;
          }
          throw attemptErr;
        }
      }

      if (typeof onClearTimeout === "function") onClearTimeout();
      if (!streamedSuccessfully && !totalText) {
        throw new Error(lastErrorMsg || (params.emptyErrorMsg || "Failed to generate content across available models."));
      }
    }

    return { totalText: totalText, hitTokenLimit: hitTokenLimit };
  }

  async function copyTextWithFeedback(text, fallbackInputEl, buttonEl, restoreLabel, copiedLabel, delayMs) {
    if (!text) return false;
    var flashLabel = copiedLabel || "Copied!";
    var restore = restoreLabel || (buttonEl ? buttonEl.textContent : "Copy");
    var waitMs = delayMs || 1600;
    var copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:486", _); }
    if (!copied && fallbackInputEl && typeof fallbackInputEl.select === "function") {
      try {
        fallbackInputEl.select();
        document.execCommand("copy");
        copied = true;
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:492", _); }
    }
    if (copied && buttonEl) {
      buttonEl.textContent = flashLabel;
      setTimeout(function() { buttonEl.textContent = restore; }, waitMs);
    }
    return copied;
  }

  return {
    PROVIDER_CONFIG: PROVIDER_CONFIG,
    getActiveProvider: getActiveProvider,
    getProviderDisplayName: getProviderDisplayName,
    getStorageKey: getStorageKey,
    getStoredOrInputKey: getStoredOrInputKey,
    sxBrokerStatus: sxBrokerStatus,
    brokerHasKey: brokerHasKey,
    sxBrokerGenerate: sxBrokerGenerate,
    sxBrokerTts: sxBrokerTts,
    sxBrokerStoreKey: sxBrokerStoreKey,
    resolveApiKey: resolveApiKey,
    sxBrokerGetSettings: sxBrokerGetSettings,
    sxBrokerSetSettings: sxBrokerSetSettings,
    sxGeminiFetch: sxGeminiFetch,
    queryAvailableModels: queryAvailableModels,
    populateModelOptions: populateModelOptions,
    updateKeyUI: updateKeyUI,
    loadSavedKey: loadSavedKey,
    bindKeyControls: bindKeyControls,
    startStopwatch: startStopwatch,
    createStreamChunkHandler: createStreamChunkHandler,
    streamTextGeneration: streamTextGeneration,
    copyTextWithFeedback: copyTextWithFeedback
  };
})();
window.SX.sxAiByokCore = window.SX.sxAiByokCore;

// App-wide AI key dialog (2026-11-29, Jason's ruling): the ONE key
// form in the app. The tool panels keep only a status line and a
// Manage button (.ai-key-manage-btn); the keys were always shared -
// one localStorage key per provider - so this is a pure UI
// consolidation with no storage change. Panels listen for
// "sx-ai-key-changed" to refresh their status line and model list
// after a save or clear here.
window.SX.sxInit(function initAiKeyDialog() {
  var core = window.SX.sxAiByokCore;
  var dialog = document.getElementById("aiKeyDialog");
  if (!core || !dialog) return;
  var ctx = {
    providerSelect: document.getElementById("aiKeyProvider"),
    keyInput: document.getElementById("aiKeyInput"),
    saveKeyBtn: document.getElementById("aiKeySaveBtn"),
    clearKeyBtn: document.getElementById("aiKeyClearBtn"),
    keyStatus: document.getElementById("aiKeyStatus"),
    getKeyLink: document.getElementById("aiKeyGetLink"),
    modelSelect: null,
    emptyNoun: function() { return "AI"; },
    onStateChange: function() {
      try { window.dispatchEvent(new CustomEvent("sx-ai-key-changed")); } catch (_) { window.SX.sxErrLog("10b-ai-key-dialog", _); }
    }
  };
  core.bindKeyControls(ctx);
  var moveBtn = document.getElementById("aiKeyMoveBtn");
  if (moveBtn) {
    moveBtn.addEventListener("click", async function() {
      // Phase 2 migration: move this origin's key for the selected
      // provider to the shared broker, then delete the local copy. The
      // key transits this origin once, at the user's explicit click —
      // the same exposure as saving it here today.
      var prov = core.getActiveProvider(ctx.providerSelect);
      var val = (ctx.keyInput ? ctx.keyInput.value : "").trim();
      if (!val) { try { val = (localStorage.getItem(core.getStorageKey(prov)) || "").trim(); } catch (_) { window.SX.sxErrLog("10b-ai-key-dialog:move-read", _); } }
      if (!val) {
        if (ctx.keyStatus) { ctx.keyStatus.textContent = "No key on this device to move for " + core.getProviderDisplayName(prov) + "."; ctx.keyStatus.style.color = "#f87171"; }
        return;
      }
      if (ctx.keyStatus) { ctx.keyStatus.textContent = "Moving your key to the shared broker…"; ctx.keyStatus.style.color = "#94a3b8"; }
      var ok = await core.sxBrokerStoreKey(prov, val);
      if (ok) {
        try { localStorage.removeItem(core.getStorageKey(prov)); } catch (_) { window.SX.sxErrLog("10b-ai-key-dialog:move-delete", _); }
        if (ctx.keyInput) ctx.keyInput.value = "";
        if (ctx.keyStatus) { ctx.keyStatus.textContent = "Key moved to the shared broker (ai-keys.capades.io) and removed from this device."; ctx.keyStatus.style.color = "#4ade80"; }
        core.loadSavedKey(ctx);
        if (typeof ctx.onStateChange === "function") ctx.onStateChange();
      } else if (ctx.keyStatus) {
        ctx.keyStatus.textContent = "The broker could not be reached — your key is unchanged on this device.";
        ctx.keyStatus.style.color = "#f87171";
      }
    });
  }
  window.SX.sxOpenAiKeyDialog = function() {
    core.loadSavedKey(ctx);
    if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
    else if (window.SX.sxDialog && typeof window.SX.sxDialog.open === "function") window.SX.sxDialog.open(dialog);
  };
  document.querySelectorAll(".ai-key-manage-btn").forEach(function(btn) {
    btn.addEventListener("click", function() { window.SX.sxOpenAiKeyDialog(); });
  });
  var closeBtn = document.getElementById("aiKeyCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", function() {
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else if (window.SX.sxDialog && typeof window.SX.sxDialog.close === "function") window.SX.sxDialog.close(dialog);
  });
});
