// --------------------------------------------------------------------------
// Shared AI BYOK Core Helpers (Scribe & Setter)
// Provides unified provider metadata, localStorage key helpers, model discovery,
// stopwatch UI management, and streaming completions (OpenAI/Grok, Anthropic & Gemini SSE).
// --------------------------------------------------------------------------
window.SX.sxAiByokCore = (function() {
  var PROVIDER_CONFIG = {
    gemini: {
      placeholder: "Paste Gemini API key (AIzaSy...)",
      link: "https://aistudio.google.com/app/apikey",
      linkText: "Get free Google AI Studio key ↗",
      label: "Free tier · may train on your data · no adult story · 1M context (fits full-map prompt)",
      warning: "Google Gemini — free tier. On the free tier Google may use your prompts to train its models and people may review them. Adult story content is not allowed. 1M-token context, so a full-map prompt fits.",
      defaultModels: ["gemini-helium", "gemini-flash-latest", "gemini-3.8-flash", "gemini-3.8-flash-lite", "gemini-3.7-flash", "gemini-pro-latest"],
      fallbackModels: ["gemini-helium", "gemini-3.8-flash", "gemini-2.5-flash", "gemini-pro-latest", "gemini-flash-latest"]
    },
    grok: {
      placeholder: "Paste xAI Grok API key (xai-...)",
      link: "https://console.x.ai",
      linkText: "Get xAI Grok API key ↗",
      label: "Paid · check xAI data policy · not an adult-story lane · large context",
      warning: "xAI Grok — paid, no free tier. Whether xAI trains on API data is set by its current data policy — check it before sending private material. Explicit adult story content is restricted, so this is not a story lane. Large context; a full-map prompt fits on current models.",
      defaultModels: ["grok-2", "grok-2-latest", "grok-beta"],
      endpoint: "https://api.x.ai/v1/chat/completions"
    },
    openai: {
      placeholder: "Paste OpenAI API key (sk-...)",
      link: "https://platform.openai.com/api-keys",
      linkText: "Get OpenAI API key ↗",
      label: "Paid · API data not used for training by default · no adult story · large context",
      warning: "OpenAI — paid, no free tier. API data is not used to train OpenAI's models by default. Adult erotica is restricted, so this is not a story lane. Large context; a full-map prompt fits on current models.",
      defaultModels: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo"],
      endpoint: "https://api.openai.com/v1/chat/completions"
    },
    anthropic: {
      placeholder: "Paste Anthropic API key (sk-ant-...)",
      link: "https://console.anthropic.com/settings/keys",
      linkText: "Get Anthropic API key ↗",
      label: "Paid · API data not used for training · no adult story · large context",
      warning: "Anthropic Claude — paid, no free tier. API data is not used to train Anthropic's models. Adult erotica is restricted, so this is not a story lane. Large context; a full-map prompt fits on current models.",
      defaultModels: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"],
      endpoint: "https://api.anthropic.com/v1/messages"
    },
    deepseek: {
      placeholder: "Paste DeepSeek API key (sk-...)",
      link: "https://platform.deepseek.com/api_keys",
      linkText: "Get DeepSeek API key ↗",
      label: "Paid pennies, no free tier · data stored in mainland China, may train · NOT for explicit Story · 1M context",
      warning: "DeepSeek — paid pennies per call, no free tier. Your data is stored in mainland China and DeepSeek may train on it by default, with no self-serve opt-out. On China-sensitive topics (for example Taiwan, Tiananmen, Xinjiang) the model may slant its answers or refuse. Do NOT use it for explicit Story mode: DeepSeek's terms prohibit adult literotica and your account could be closed. 1M-token context, so a full-map prompt fits.",
      defaultModels: ["deepseek-flash", "deepseek-v4-pro"],
      endpoint: "https://api.deepseek.com/chat/completions"
    },
    openrouter: {
      placeholder: "Paste OpenRouter API key (sk-or-...)",
      link: "https://openrouter.ai/settings/keys",
      linkText: "Get OpenRouter API key ↗",
      label: "Free models (rate-limited, flaky) + paid · upstream privacy varies, no-train filter on · adult story via permissive models",
      warning: "OpenRouter — one key reaches many models, including free ones. Free models are rate-limited and can be flaky or disappear; the model list here is fetched live. Upstream privacy varies by who serves the model, so every request carries a no-train/no-store provider filter (data_collection: deny) — that narrows the pool and a free model may still refuse. There is no platform ban on adult content, so permissive open models are a story lane; check the model you pick. Pick a model with at least ~200k context for a full-map prompt.",
      defaultModels: ["openrouter/free", "google/gemini-2.5-flash", "openai/gpt-4.1-mini", "anthropic/claude-sonnet-4", "meta-llama/llama-3.3-70b-instruct:free", "deepseek/deepseek-chat-v3-0324:free"],
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      modelsEndpoint: "https://openrouter.ai/api/v1/models"
    },
    mistral: {
      placeholder: "Paste Mistral API key",
      link: "https://console.mistral.ai/api-keys",
      linkText: "Get Mistral API key ↗",
      label: "Paid, cheap · paid API does not train on your data · adult story allowed · Small 256k / Large 1M context",
      warning: "Mistral — paid, cheap, no free API tier. The paid API does not train on your data. Mistral has no general ban on consensual adult erotica, so this is a story lane. Small 4 has a 256k-token context (a full-map prompt fits, with less room to spare); Large 4 has 1M.",
      defaultModels: ["mistral-small-2603", "mistral-large-4-0", "mistral-small-latest"],
      endpoint: "https://api.mistral.ai/v1/chat/completions"
    }
  };
  var ANTHROPIC_VERSION = "2023-06-01";

  function geminiThinkingConfig(model) {
    var m = String(model || "").toLowerCase();
    /* Gemini 3.7/3.8 Flash reject thinkingLevel minimal
       with 400; low is their lowest supported level. Keep
       minimal only for known supporting variants, and use
       low for unknown/future/latest aliases. */
    if (/^gemini-3\.[56](?:-|$)/.test(m) ||
        /^gemini-helium(?:-|$)/.test(m) ||
        /flash-lite/.test(m)) {
      return { thinkingLevel: "minimal" };
    }
    if (/^gemini-[3-9]/.test(m) ||
        /^gemini-(?:flash|pro)-latest$/.test(m)) {
      return { thinkingLevel: "low" };
    }
    if (/^gemini-2\.5-.*pro/.test(m)) {
      return { thinkingBudget: 128 };
    }
    return { thinkingBudget: 0 };
  }

  function getActiveProvider(providerSelect) {
    return (providerSelect ? providerSelect.value : "gemini") || "gemini";
  }

  function isKnownProvider(provider) {
    return Object.prototype.hasOwnProperty.call(PROVIDER_CONFIG, provider);
  }

  function getProviderDisplayName(provider) {
    if (provider === "gemini") return "Google Gemini";
    if (provider === "grok") return "xAI Grok";
    if (provider === "openai") return "OpenAI";
    if (provider === "anthropic") return "Anthropic Claude";
    if (provider === "deepseek") return "DeepSeek";
    if (provider === "openrouter") return "OpenRouter";
    if (provider === "mistral") return "Mistral";
    return "Unknown provider (" + String(provider || "none") + ")";
  }

  function getStorageKey(provider) {
    if (!isKnownProvider(provider)) return "sx_unknown_byok_api_key";
    return "sx_" + provider + "_byok_api_key";
  }

  // The provider's own default model. An unknown provider is an
  // explicit error, never a silent Gemini model name (2026-12-15).
  function defaultModelFor(provider) {
    if (!isKnownProvider(provider)) {
      throw new Error("Unknown AI provider \"" + String(provider || "none") + "\". Pick a provider in Manage AI key and try again.");
    }
    return PROVIDER_CONFIG[provider].defaultModels[0];
  }

  function getProviderWarning(provider) {
    if (!isKnownProvider(provider)) {
      return "Unknown AI provider \"" + String(provider || "none") + "\" — pick one of the listed providers. Nothing will be sent until you do.";
    }
    return PROVIDER_CONFIG[provider].warning || "";
  }

  // Plain-language provider warning shown right under every provider
  // picker (2026-12-15 ruling): free/paid, training, adult story,
  // context. Created once per select, updated on every load/change.
  function updateProviderWarning(providerSelect) {
    if (!providerSelect || !providerSelect.parentNode) return;
    var el = providerSelect._sxProviderWarning;
    if (!el || !el.isConnected) {
      el = document.createElement("p");
      el.className = "sx-provider-warning";
      el.setAttribute("role", "note");
      el.style.cssText = "font-size:11px;line-height:1.45;color:#fbbf24;margin:6px 0 0 0;max-width:560px;";
      var host = providerSelect.closest ? (providerSelect.closest("label") || providerSelect) : providerSelect;
      if (host.parentNode) host.parentNode.insertBefore(el, host.nextSibling);
      providerSelect._sxProviderWarning = el;
    }
    el.textContent = getProviderWarning(getActiveProvider(providerSelect));
  }

  function getStoredOrInputKey() {
    // Broker-only keys (owner ruling 2026-12-15): a map origin never
    // returns or uses a key. Legacy local keys are migrated by
    // sxMigrateLocalKeysToBroker and then deleted.
    return "";
  }

  // AI key broker (ai-keys.capades.io) — the trusted origin holding one
  // key per provider for every Capades subdomain (owner rulings,
  // 2026-11-30; phased plan in docs/collaboration). RESULTS-ONLY design:
  // the broker performs provider calls itself and returns the generated
  // text — the key never leaves the broker origin, and this client never
  // receives it. Broker-only since 2026-12-15: no per-origin fallback.
  // Legacy local keys migrate once through sxBrokerStoreKey and are
  // deleted only after the broker confirms storage.
  var SX_BROKER_ORIGIN = "https://ai-keys.capades.io";
  var __sxBrokerFrame = null;
  var __sxBrokerPending = {};
  var __sxBrokerSeq = 0;
  var __sxBrokerStatus = null;
  var __sxBrokerStatusPromise = null;
  var __sxBrokerDown = false;
  var __sxBrokerDownAt = 0;
  var __sxChoiceApplied = false;

  function brokerFrameUrl() {
    // Cache-bust the broker document itself, keyed to this build. The
    // broker index carries no Cache-Control and broker.js is served
    // with a 7-day max-age, so an unversioned frame URL can keep
    // running a pre-fix broker (stale allowlist) in an already-open
    // tab or from HTTP cache long after a deploy lands — observed
    // 2026-12-15 on Trip after the allowlist fix hosted. A build-keyed
    // URL is a fresh cache key every deploy, and the fresh index in
    // turn loads broker.js?v=<build>.
    var build = "";
    try {
      var meta = document.querySelector('meta[name="sexcapades-build"]');
      build = (meta && meta.getAttribute("content")) || "";
    } catch (_) { build = ""; }
    return SX_BROKER_ORIGIN + "/?v=" + encodeURIComponent(build || String(Date.now()));
  }

  function teardownBrokerFrame() {
    if (__sxBrokerFrame && __sxBrokerFrame.parentNode) {
      __sxBrokerFrame.parentNode.removeChild(__sxBrokerFrame);
    }
    __sxBrokerFrame = null;
  }

  function ensureBrokerFrame() {
    if (__sxBrokerFrame) return __sxBrokerFrame;
    var f = document.createElement("iframe");
    f.src = brokerFrameUrl();
    f.style.display = "none";
    f.setAttribute("aria-hidden", "true");
    f.setAttribute("title", "AI key broker");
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
    if (d.type === "reasoningChunk") {
      // Model thinking (e.g. DeepSeek reasoning_content) rides its own
      // channel: kept out of the answer text, returned separately.
      if (entry && entry.kind === "stream") entry.reasoningText = (entry.reasoningText || "") + (d.text || "");
      return;
    }
    if (d.type === "done") {
      if (entry && entry.kind === "stream") {
        delete __sxBrokerPending[d.id];
        entry.resolve({ totalText: entry.totalText, reasoningText: entry.reasoningText || "", hitTokenLimit: !!d.hitTokenLimit, safety: !!d.safety });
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

  function sxBrokerRequestOnce(type, provider, model, settings, extra) {
    return new Promise(function(resolve) {
      var frame = ensureBrokerFrame();
      var id = "b" + (++__sxBrokerSeq) + "-" + Date.now().toString(36);
      var timer = null;
      __sxBrokerPending[id] = { kind: "req", resolve: function(d) { if (timer) clearTimeout(timer); resolve(d); } };
      var send = function() {
        if (!__sxBrokerPending[id]) return;
        try {
          frame.contentWindow.postMessage(Object.assign({ sxBroker: 1, type: type, id: id, provider: provider, model: model, settings: settings }, extra || {}), SX_BROKER_ORIGIN);
        } catch (_) { delete __sxBrokerPending[id]; resolve(null); return; }
        // The clock starts when the message is actually sent, not
        // while the frame is still loading — a slow first load used
        // to burn the whole 2.5s budget before anything was posted.
        timer = /* raw timer: must survive bfcache/pagehide — watchdog: broker request timeout resolves promise */ setTimeout(function() {
          delete __sxBrokerPending[id];
          __sxBrokerDown = true;
          __sxBrokerDownAt = Date.now();
          // A frame that does not answer may be a stale cached broker;
          // tear it down so the next attempt builds a fresh
          // cache-busted frame instead of reusing the dead one.
          if (__sxBrokerFrame === frame) teardownBrokerFrame();
          resolve(null);
        }, 8000);
      };
      if (frame.dataset.ready === "1") send();
      else frame.addEventListener("load", send);
    });
  }

  async function sxBrokerRequest(type, provider, model, settings, extra) {
    var d = await sxBrokerRequestOnce(type, provider, model, settings, extra);
    if (d) { __sxBrokerDown = false; return d; }
    // One retry on a fresh frame: the first attempt may have hit a
    // stale cached broker document (pre-fix allowlist) that silently
    // ignores this origin. The retry's frame is cache-busted, so it
    // reaches the current broker. Status stays single-attempt — it
    // runs on its own at startup and must not double the wait.
    if (type === "status") return null;
    teardownBrokerFrame();
    d = await sxBrokerRequestOnce(type, provider, model, settings, extra);
    if (d) __sxBrokerDown = false;
    return d;
  }

  async function sxBrokerStatus(force) {
    if (force) __sxBrokerStatus = null;
    if (__sxBrokerStatus) return __sxBrokerStatus;
    // A failed probe must not latch for the whole page session: after
    // a short cooldown, probe again (on a fresh cache-busted frame).
    if (__sxBrokerDown && Date.now() - __sxBrokerDownAt < 15000) return null;
    __sxBrokerDown = false;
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
    var ok = !!(d && d.type === "keyStored");
    if (ok) {
      __sxBrokerDown = false;
      if (!__sxBrokerStatus) __sxBrokerStatus = { hasKey: {}, choice: null };
      __sxBrokerStatus.hasKey[provider] = true;
    }
    return ok;
  }

  async function sxBrokerClearKey(provider) {
    var d = await sxBrokerRequest("clearKey", provider);
    var ok = !!(d && d.type === "keyCleared");
    if (ok && __sxBrokerStatus && __sxBrokerStatus.hasKey) __sxBrokerStatus.hasKey[provider] = false;
    return ok;
  }

  var __sxBrokerMigrationPromise = null;
  function sxMigrateLocalKeysToBroker() {
    if (__sxBrokerMigrationPromise) return __sxBrokerMigrationPromise;
    __sxBrokerMigrationPromise = (async function() {
      var local = {};
      Object.keys(PROVIDER_CONFIG).forEach(function(provider) {
        try {
          var value = (SexcapadesRuntime.Storage.local.get(getStorageKey(provider)) || "").trim();
          if (value) local[provider] = value;
        } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:migrate-read", _); }
      });
      var providers = Object.keys(local);
      if (!providers.length) return { ok: true, migrated: [], pending: [] };
      var status = await sxBrokerStatus();
      if (!status) return { ok: false, migrated: [], pending: providers };
      var migrated = [], pending = [];
      for (var i = 0; i < providers.length; i++) {
        var provider = providers[i];
        var stored = !!(status.hasKey && status.hasKey[provider]) || await sxBrokerStoreKey(provider, local[provider]);
        if (stored) {
          try { SexcapadesRuntime.Storage.local.remove(getStorageKey(provider)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:migrate-delete", _); }
          migrated.push(provider);
        } else pending.push(provider);
      }
      __sxBrokerStatus = null;
      await sxBrokerStatus();
      return { ok: pending.length === 0, migrated: migrated, pending: pending };
    })().finally(function() { __sxBrokerMigrationPromise = null; });
    return __sxBrokerMigrationPromise;
  }

  // Broker-side streaming generation. Returns null when the broker is
  // unreachable or holds no key; there is no per-origin fallback.
  async function sxBrokerGenerate(opts) {
    var status = await sxBrokerStatus();
    if (opts.signal && opts.signal.aborted) throw new DOMException("Aborted", "AbortError");
    if (!status || !status.hasKey || !status.hasKey[opts.provider]) {
      // Stale-cache guard (Jason 2026-12-22, Steward BYOK Gemini):
      // status is cached for the page session, so a key saved in
      // Manage AI key / another tab after the first probe read as
      // "no key" forever. Re-probe once before giving up.
      status = await sxBrokerStatus(true);
    }
    if (!status || !status.hasKey || !status.hasKey[opts.provider]) return null;
    var model = opts.model;
    if (opts.provider === "gemini" && (!model || model === "gemini-2.0-flash" || model === "gemini-flash-latest")) {
      model = "gemini-helium";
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
      var timer = /* raw timer: must survive bfcache/pagehide — watchdog: broker generation deadline */ setTimeout(function() {
        if (__sxBrokerPending[id]) {
          delete __sxBrokerPending[id];
          try { frame.contentWindow.postMessage({ sxBroker: 1, type: "abort", id: id }, SX_BROKER_ORIGIN); } catch (_) { __sxErrLog("01b-ai-byok-core:broker-watchdog", _); }
          reject(new Error("AI key broker generation timed out."));
        }
      }, 150000);
      __sxBrokerPending[id] = {
        kind: "stream", totalText: "", reasoningText: "", onChunk: opts.onChunk || null,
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
            thinkingBudget: opts.thinkingBudget,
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
      var timer = /* raw timer: must survive bfcache/pagehide — watchdog: broker narration deadline */ setTimeout(function() {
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

  // Broker-only key resolution: migrate any legacy local key, then
  // return no key to this origin. Generation goes through the broker.
  async function resolveApiKey() {
    await sxMigrateLocalKeysToBroker();
    return "";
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
    if (provider === "openrouter") {
      // The free catalog rotates weekly, so it is fetched live from
      // OpenRouter's public /models list (no key needed) and cached
      // for 6 hours; openrouter/free (the free-models router) stays
      // first as the always-valid fallback.
      var cacheKey = "sx_openrouter_models_v1";
      try {
        var cached = JSON.parse(SexcapadesRuntime.Storage.local.get(cacheKey) || "null");
        if (cached && cached.at && Date.now() - cached.at < 6 * 3600 * 1000 && Array.isArray(cached.models) && cached.models.length) {
          return cached.models;
        }
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:or-cache", _); }
      try {
        var orHeaders = {};
        var orRes = await fetch(PROVIDER_CONFIG.openrouter.modelsEndpoint, { headers: orHeaders });
        if (orRes.ok) {
          var orData = await orRes.json();
          var free = ((orData && orData.data) || []).filter(function(m) {
            return m && typeof m.id === "string" && (/:free$/.test(m.id) || m.id === "openrouter/free") &&
              (!m.context_length || m.context_length >= 131072);
          }).sort(function(a, b) { return (b.context_length || 0) - (a.context_length || 0); })
            .map(function(m) { return m.id; });
          var models = ["openrouter/free"].concat(free.filter(function(id) { return id !== "openrouter/free"; }));
          try { SexcapadesRuntime.Storage.local.set(cacheKey, JSON.stringify({ at: Date.now(), models: models })); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:or-cache-write", _); }
          return models;
        }
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:or-models", _); }
      return PROVIDER_CONFIG.openrouter.defaultModels.slice();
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
        if (a === "gemini-helium") return -1;
        if (b === "gemini-helium") return 1;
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
      keyStatusEl.textContent = provName + " API key saved in your shared AI key broker.";
      keyStatusEl.style.color = "#4ade80";
    } else {
      var targetNoun = typeof emptyNounFn === "function" ? emptyNounFn() : (emptyNounFn || "content");
      keyStatusEl.textContent = "Enter your " + provName + " API key to enable direct " + targetNoun + " generation.";
      keyStatusEl.style.color = "#94a3b8";
    }
  }

  function loadSavedKey(ctx) {
    var prov = getActiveProvider(ctx.providerSelect);
    updateProviderWarning(ctx.providerSelect);
    var oauthBtn = document.getElementById("aiKeyOpenRouterOAuthBtn");
    if (oauthBtn) oauthBtn.hidden = prov !== "openrouter";
    var oauthNote = document.getElementById("aiKeyOpenRouterOAuthNote");
    if (oauthNote) oauthNote.hidden = prov !== "openrouter";
    if (!isKnownProvider(prov)) {
      if (ctx.keyStatus) {
        ctx.keyStatus.textContent = getProviderWarning(prov);
        ctx.keyStatus.style.color = "#f87171";
      }
      if (ctx.modelSelect) ctx.modelSelect.innerHTML = "";
      return;
    }
    var cfg = PROVIDER_CONFIG[prov];
    if (ctx.keyInput) ctx.keyInput.placeholder = cfg.placeholder;
    if (ctx.getKeyLink) {
      ctx.getKeyLink.href = cfg.link;
      ctx.getKeyLink.textContent = cfg.linkText;
    }
    if (ctx.keyInput) ctx.keyInput.value = "";
    updateKeyUI(ctx.keyStatus, prov, false, ctx.emptyNoun);
    populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
    sxMigrateLocalKeysToBroker().then(function() { return sxBrokerStatus(); }).then(function(st) {
      if (!st) return;
      if (st.choice && st.choice.provider && !__sxChoiceApplied) {
        var localChoice = "";
        try { localChoice = SexcapadesRuntime.Storage.local.get("sx_ai_provider") || ""; } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:broker-choice", _); }
        if (!localChoice && ctx.providerSelect && ctx.providerSelect.value !== st.choice.provider) {
          __sxChoiceApplied = true;
          ctx.providerSelect.value = st.choice.provider;
          loadSavedKey(ctx);
          return;
        }
      }
      if (!st.hasKey || !st.hasKey[prov]) return;
      if (ctx.keyStatus) {
        ctx.keyStatus.textContent = getProviderDisplayName(prov) + " API key available from your AI key broker (ai-keys.capades.io).";
        ctx.keyStatus.style.color = "#4ade80";
      }
      populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
    });
  }

  function bindKeyControls(ctx) {
    if (ctx.providerSelect) {
      updateProviderWarning(ctx.providerSelect);
      // Phase 0.4: the provider choice persists per origin (it used to
      // reset to Gemini on every reload).
      try {
        var savedProv = SexcapadesRuntime.Storage.local.get("sx_ai_provider");
        if (savedProv && ctx.providerSelect.querySelector('option[value="' + savedProv + '"]')) ctx.providerSelect.value = savedProv;
      } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:provider-restore", _); }
      ctx.providerSelect.addEventListener("change", function() {
        try { SexcapadesRuntime.Storage.local.set("sx_ai_provider", getActiveProvider(ctx.providerSelect)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:provider-persist", _); }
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
      ctx.saveKeyBtn.addEventListener("click", async function() {
        var prov = getActiveProvider(ctx.providerSelect);
        var val = (ctx.keyInput ? ctx.keyInput.value : "").trim();
        if (!val) {
          if (ctx.keyStatus) { ctx.keyStatus.textContent = "Please enter an API key first."; ctx.keyStatus.style.color = "#f87171"; }
          return;
        }
        if (ctx.keyStatus) { ctx.keyStatus.textContent = "Saving to your shared AI key broker…"; ctx.keyStatus.style.color = "#94a3b8"; }
        var ok = await sxBrokerStoreKey(prov, val);
        if (!ok) {
          if (ctx.keyStatus) { ctx.keyStatus.textContent = "The shared broker could not be reached — the key was not saved locally."; ctx.keyStatus.style.color = "#f87171"; }
          return;
        }
        try { SexcapadesRuntime.Storage.local.remove(getStorageKey(prov)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:save-delete-local", _); }
        if (ctx.keyInput) ctx.keyInput.value = "";
        updateKeyUI(ctx.keyStatus, prov, true, ctx.emptyNoun);
        populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
        if (typeof ctx.onStateChange === "function") ctx.onStateChange();
      });
    }
    if (ctx.clearKeyBtn) {
      ctx.clearKeyBtn.addEventListener("click", async function() {
        var prov = getActiveProvider(ctx.providerSelect);
        var ok = await sxBrokerClearKey(prov);
        try { SexcapadesRuntime.Storage.local.remove(getStorageKey(prov)); } catch (_) { window.SX.sxErrLog("01b-ai-byok-core:clear-local", _); }
        if (ctx.keyInput) ctx.keyInput.value = "";
        updateKeyUI(ctx.keyStatus, prov, false, ctx.emptyNoun);
        populateModelOptions(ctx.modelSelect, "", prov, ctx.modelOpts);
        if (ctx.keyStatus) {
          ctx.keyStatus.textContent = ok ? "API key removed from your shared broker." : "The shared broker could not be reached — clear it at ai-keys.capades.io.";
          ctx.keyStatus.style.color = ok ? "#94a3b8" : "#f87171";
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
    var timer = SexcapadesRuntime.TimerManager.setInterval(function() {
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
    var reasoningText = "";
    if (!PROVIDER_CONFIG[prov]) {
      throw new Error("Unknown AI provider \"" + String(prov || "none") + "\". Pick a provider in Manage AI key and try again.");
    }

    {
      // Broker-only generation: migrate legacy local keys, then the
      // broker performs the call and streams back only the text.
      await sxMigrateLocalKeysToBroker();
      var brokerResult = await sxBrokerGenerate({
        provider: prov, model: model, systemPrompt: systemPrompt, fullPrompt: fullPrompt, messages: params.messages,
        temperature: temperature, maxTokens: maxTokens,
        thinkingBudget: params.thinkingBudget,
        useGeminiSystemInstruction: params.useGeminiSystemInstruction,
        signal: signal, onChunk: onStreamChunk
      });
      if (brokerResult) {
        if (typeof onClearTimeout === "function") onClearTimeout();
        if (brokerResult.safety && statusEl) statusEl.textContent = "Generation halted: triggered safety filter.";
        return { totalText: brokerResult.totalText, reasoningText: brokerResult.reasoningText || "", hitTokenLimit: brokerResult.hitTokenLimit };
      }
      throw new Error("No " + getProviderDisplayName(prov) + " key in your shared AI key broker. Open Manage AI key and save one to the broker.");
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
    } else if (prov === "grok" || prov === "openai" || prov === "deepseek" || prov === "openrouter" || prov === "mistral") {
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
      if (prov === "openrouter") {
        // No-train/no-store routing by default: only upstream
        // providers that do not collect data may serve the request.
        // (zdr:true is deliberately not forced — it would exclude
        // most free endpoints and kill the free lane.)
        bodyObj.provider = { data_collection: "deny" };
      }
      var chatHeaders = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey
      };
      if (prov === "openrouter") {
        if (typeof window !== "undefined" && window.location) chatHeaders["HTTP-Referer"] = window.location.origin;
        chatHeaders["X-Title"] = "Capades";
      }

      var response = await fetch(chatEndpoint, {
        method: "POST",
        headers: chatHeaders,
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
                var deltaObj = parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].delta;
                var delta = deltaObj && deltaObj.content;
                // DeepSeek thinking arrives as reasoning_content: kept
                // separate from the answer, never silently dropped
                // into it and never shown as story/discussion text.
                if (deltaObj && deltaObj.reasoning_content) reasoningText += deltaObj.reasoning_content;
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
          reasoningText = fallbackJson.choices[0].message.reasoning_content || reasoningText;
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
      /* Thinking config is set per attempt below: fallback
         models do not all support the same lowest level. */

      var effectiveModel = model;
      if (!effectiveModel || effectiveModel === "gemini-2.0-flash" || effectiveModel === "gemini-flash-latest") {
        effectiveModel = "gemini-helium";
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
          var attemptPayload = JSON.parse(JSON.stringify(payload));
          if (params.thinkingBudget === 0) {
            attemptPayload.generationConfig.thinkingConfig =
              geminiThinkingConfig(currentAttemptModel);
          }
          var gResp = await sxGeminiFetch(streamEndpoint, apiKey, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(attemptPayload),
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

    return { totalText: totalText, reasoningText: reasoningText, hitTokenLimit: hitTokenLimit };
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
      SexcapadesRuntime.TimerManager.setTimeout(function() { buttonEl.textContent = restore; }, waitMs);
    }
    return copied;
  }

  return {
    PROVIDER_CONFIG: PROVIDER_CONFIG,
    getActiveProvider: getActiveProvider,
    getProviderDisplayName: getProviderDisplayName,
    isKnownProvider: isKnownProvider,
    defaultModelFor: defaultModelFor,
    getProviderWarning: getProviderWarning,
    updateProviderWarning: updateProviderWarning,
    getStorageKey: getStorageKey,
    getStoredOrInputKey: getStoredOrInputKey,
    sxBrokerStatus: sxBrokerStatus,
    brokerHasKey: brokerHasKey,
    sxBrokerGenerate: sxBrokerGenerate,
    sxBrokerTts: sxBrokerTts,
    sxBrokerStoreKey: sxBrokerStoreKey,
    sxBrokerClearKey: sxBrokerClearKey,
    sxMigrateLocalKeysToBroker: sxMigrateLocalKeysToBroker,
    resolveApiKey: resolveApiKey,
    sxBrokerGetSettings: sxBrokerGetSettings,
    sxBrokerSetSettings: sxBrokerSetSettings,
    sxGeminiFetch: sxGeminiFetch,
    geminiThinkingConfig: geminiThinkingConfig,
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
// consolidation. Keys live only in the shared broker. Panels listen for
// "sx-ai-key-changed" to refresh their status line and model list
// after a save or clear here.
window.SX.sxInit(function initAiKeyDialog() {
  var core = window.SX.sxAiByokCore;
  var dialog = document.getElementById("aiKeyDialog");
  if (!core || !dialog) return;
  // Masked text, not a password field (Jason, 2026-12-18): Chrome's
  // password manager treated the lone hidden password input as a
  // login form — autofilling it, offering it in search, and popping
  // a save-password prompt after unrelated clicks that re-rendered
  // the page (e.g. connecting the chat AI). -webkit-text-security
  // keeps the dots Jason likes with none of that. Only where CSS
  // masking is unsupported do we fall back to type=password, so the
  // key never shows in plain text.
  var keyInputEl = document.getElementById("aiKeyInput");
  if (keyInputEl && !(window.CSS && CSS.supports &&
      CSS.supports("-webkit-text-security", "disc"))) {
    keyInputEl.type = "password";
  }
  var ctx = {
    providerSelect: document.getElementById("aiKeyProvider"),
    keyInput: keyInputEl,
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
  var oauthBtn = document.getElementById("aiKeyOpenRouterOAuthBtn");
  if (oauthBtn) {
    oauthBtn.addEventListener("click", function() {
      // OpenRouter OAuth (PKCE) runs on the broker origin so the
      // issued key is stored there and never transits this map.
      window.open("https://ai-keys.capades.io/#provider-openrouter", "_blank", "noopener");
    });
  }
  var moveBtn = document.getElementById("aiKeyMoveBtn");
  if (moveBtn) {
    moveBtn.addEventListener("click", async function() {
      if (ctx.keyStatus) { ctx.keyStatus.textContent = "Moving any legacy local keys to the shared broker…"; ctx.keyStatus.style.color = "#94a3b8"; }
      var result = await core.sxMigrateLocalKeysToBroker();
      if (ctx.keyStatus) {
        ctx.keyStatus.textContent = result.ok ? "Legacy local keys moved to the shared broker and removed from this map." : "The broker could not be reached — legacy keys remain pending migration and will not be used locally.";
        ctx.keyStatus.style.color = result.ok ? "#4ade80" : "#f87171";
      }
      core.loadSavedKey(ctx);
      if (typeof ctx.onStateChange === "function") ctx.onStateChange();
    });
  }
  window.SX.sxOpenAiKeyDialog = function() {
    /* Jason 2026-12-26: Manage AI key in Stager did
       nothing. Never let a status-load error or a
       hidden ancestor swallow the open. */
    try { core.loadSavedKey(ctx); } catch (_) {
      window.SX.sxErrLog("10b-ai-key-dialog:load", _); }
    try {
      if (dialog.parentNode !== document.body)
        document.body.appendChild(dialog);
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else if (window.SX.sxDialog &&
          typeof window.SX.sxDialog.open === "function")
        window.SX.sxDialog.open(dialog);
      else dialog.setAttribute("open", "");
    } catch (_) {
      window.SX.sxErrLog("10b-ai-key-dialog:open", _);
      try { dialog.setAttribute("open", ""); }
      catch (e2) { window.open(
        "https://ai-keys.capades.io/", "_blank",
        "noopener"); }
    }
  };
  document.addEventListener("click", function(ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest(".ai-key-manage-btn," +
          "[data-room-steward-byok-manage]") : null;
    if (t) window.SX.sxOpenAiKeyDialog();
  });
  var closeBtn = document.getElementById("aiKeyCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", function() {
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else if (window.SX.sxDialog && typeof window.SX.sxDialog.close === "function") window.SX.sxDialog.close(dialog);
  });
});
