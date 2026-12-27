/* Capades AI key broker — ai-keys.capades.io
 *
 * The trusted origin for AI keys across the Capades maps (owner rulings,
 * 2026-11-30). Keys are entered ONLY on this origin and NEVER leave it:
 * client maps ask the broker to perform a generation, and the broker
 * returns the result — never the key (phased implementation plan, Phase 1).
 * The single exception is the user-initiated "Move my keys" migration
 * (Phase 2), where a client sends a key TO the broker once, at the user's
 * explicit click, and then deletes its own copy.
 *
 * postMessage protocol (clients must be on the allowlist):
 *   {sxBroker:1, type:'ping'}                       -> {type:'pong'}
 *   {sxBroker:1, type:'status'}                     -> {type:'status', hasKey:{gemini,grok,openai,anthropic,deepseek,openrouter,mistral}, choice}
 *   {sxBroker:1, type:'generate', id, provider, model,
 *      systemPrompt, fullPrompt, temperature, maxTokens,
 *      useGeminiSystemInstruction}                 -> {type:'chunk', id, text}*
 *                                                      {type:'done', id, hitTokenLimit, safety}
 *                                                      {type:'genError', id, error}
 *   {sxBroker:1, type:'tts', id, model, payload}    -> {type:'ttsAudio', id, data, mimeType}
 *                                                      {type:'ttsError', id, error}
 *        (payload is the client's Gemini TTS generateContent body; the
 *         broker performs the non-streaming :generateContent call with
 *         its own Gemini key and returns only the base64 audio)
 *   {sxBroker:1, type:'abort', id}                  -> (aborts that generate)
 *   {sxBroker:1, type:'storeKey', id, provider, key}-> {type:'keyStored', id, provider}
 *   {sxBroker:1, type:'settings'}                   -> {type:'settings', settings}
 *   {sxBroker:1, type:'setSettings', id, settings}  -> {type:'settingsSaved', id}
 *        (narration settings + shared provider/model choice only;
 *         keys are never settable except via the explicit storeKey move)
 *
 * Usage log records origin/time/provider/model only — never keys, never
 * prompt or response content.
 */
(function() {
  'use strict';

  // Key fields are masked text (-webkit-text-security), not password
  // fields, so Chrome never pops a save-password prompt or autofills
  // them. Where CSS masking is unsupported, fall back to
  // type=password so a key never shows in plain text.
  if (!(window.CSS && CSS.supports &&
        CSS.supports('-webkit-text-security', 'disc'))) {
    document.querySelectorAll('.key-input').forEach(function(el) {
      el.type = 'password';
    });
  }

  // ALLOWLIST-BEGIN — one line per origin; maintained by add-skin-origin.py
  var ALLOWLIST = [
    "https://capades.io",
    "https://aesth.capades.io",
    "https://bio.capades.io",
    "https://chem.capades.io",
    "https://chrono.capades.io",
    "https://dance.capades.io",
    "https://dharma.capades.io",
    "https://discourse.capades.io",
    "https://experi.capades.io",
    "https://fast.capades.io",
    "https://flex.capades.io",
    "https://fores.capades.io",
    "https://indaba.capades.io",
    "https://kin.capades.io",
    "https://labor.capades.io",
    "https://lingua.capades.io",
    "https://ludo.capades.io",
    "https://matter.capades.io",
    "https://meta-indaba.capades.io",
    "https://nomo.capades.io",
    "https://nous.capades.io",
    "https://oikos.capades.io",
    "https://philia.capades.io",
    "https://philo.capades.io",
    "https://polis.capades.io",
    "https://praxi.capades.io",
    "https://quanta.capades.io",
    "https://quest.capades.io",
    "https://responsa.capades.io",
    "https://sage.capades.io",
    "https://sex.capades.io",
    "https://sexcapades.io",
    "https://simul.capades.io",
    "https://soma.capades.io",
    "https://tech.capades.io",
    "https://teleo.capades.io",
    "https://theori.capades.io",
    "https://topo.capades.io",
    "https://thana.capades.io",
    "https://trip.capades.io",
    "https://voca.capades.io"
  ];
  // ALLOWLIST-END

  var KEYS_LS = 'sx_broker_keys_v1';
  var SETTINGS_LS = 'sx_broker_settings_v1';
  var LOG_LS = 'sx_broker_log_v1';
  var PROVIDERS = ['gemini', 'grok', 'openai', 'anthropic', 'deepseek', 'openrouter', 'mistral'];
  var RATE_LIMIT = 20;          // requests per origin per window
  var RATE_WINDOW_MS = 60000;
  var rateHits = {};            // origin -> [timestamps]
  var inflight = {};            // request id -> AbortController

  // Test hook only: a page may set window.__SX_BROKER_TEST_BASE before this
  // script loads to point the Gemini base at a mock provider. Unused in
  // production (no page sets it).
  var GEMINI_BASE = (typeof window !== 'undefined' && window.__SX_BROKER_TEST_BASE) || 'https://generativelanguage.googleapis.com';
  var CHAT_ENDPOINTS = {
    grok: 'https://api.x.ai/v1/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    mistral: 'https://api.mistral.ai/v1/chat/completions',
    // Anthropic's Messages API is NOT OpenAI-shaped (see the anthropic
    // branch in performGenerate): the key travels in x-api-key, the
    // system prompt is a top-level `system` field, and browser-direct
    // calls need the opt-in header below.
    anthropic: 'https://api.anthropic.com/v1/messages'
  };
  var ANTHROPIC_VERSION = '2023-06-01';
  var ANTHROPIC_DEFAULT_MAX_TOKENS = 4096;

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function storeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full/blocked */ }
  }
  function getKeys() { return loadJSON(KEYS_LS, {}); }
  function getKey(provider) { return getKeys()[provider] || ''; }
  function getSettings() { return loadJSON(SETTINGS_LS, {}); }

  function logUse(entry) {
    var log = loadJSON(LOG_LS, []);
    log.push(entry);
    if (log.length > 500) log = log.slice(log.length - 500);
    storeJSON(LOG_LS, log);
  }

  function rateOk(origin) {
    var now = Date.now();
    var hits = (rateHits[origin] || []).filter(function(t) { return now - t < RATE_WINDOW_MS; });
    if (hits.length >= RATE_LIMIT) { rateHits[origin] = hits; return false; }
    hits.push(now);
    rateHits[origin] = hits;
    return true;
  }

  // Narration makes one broker call per spoken chunk, so TTS gets its
  // own, larger bucket instead of the generate bucket above.
  var TTS_RATE_LIMIT = 240;     // narration requests per origin per window
  var ttsRateHits = {};         // origin -> [timestamps]
  function ttsRateOk(origin) {
    var now = Date.now();
    var hits = (ttsRateHits[origin] || []).filter(function(t) { return now - t < RATE_WINDOW_MS; });
    if (hits.length >= TTS_RATE_LIMIT) { ttsRateHits[origin] = hits; return false; }
    hits.push(now);
    ttsRateHits[origin] = hits;
    return true;
  }

  function chatMessages(d) {
    if (d.messages === undefined) return [{ role: "user", content: d.fullPrompt || "" }];
    if (!Array.isArray(d.messages) || !d.messages.length || d.messages.length > 24 || d.messages.some(function(m) { return !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 24000; })) throw new Error("Invalid chat history");
    return d.messages.map(function(m) { return { role: m.role, content: m.content }; });
  }

  function geminiThinkingConfig(model) {
    var m = String(model || '').toLowerCase();
    // Gemini 3.7/3.8 Flash reject thinkingLevel minimal
    // (400 INVALID_ARGUMENT; Jason live screenshot
    // 2026-12-22). Their lowest supported level is low.
    // Only known minimal-supporting Gemini 3 variants keep
    // minimal; unknown/future/latest aliases use low so a
    // model roll-forward cannot recreate the 400.
    if (/^gemini-3\.[56](?:-|$)/.test(m) ||
        /^gemini-helium(?:-|$)/.test(m) ||
        /flash-lite/.test(m)) {
      return { thinkingLevel: 'minimal' };
    }
    if (/^gemini-[3-9]/.test(m) ||
        /^gemini-(?:flash|pro)-latest$/.test(m)) {
      return { thinkingLevel: 'low' };
    }
    if (/^gemini-2\.5-.*pro/.test(m)) {
      // 2.5 Pro cannot disable thinking; use its smallest
      // documented budget instead of an invalid zero.
      return { thinkingBudget: 128 };
    }
    return { thinkingBudget: 0 };
  }

  function geminiContents(d) {
    var out = [];
    chatMessages(d).forEach(function(m) {
      var role = m.role === 'assistant' ? 'model' : 'user';
      // Gemini multi-turn contents must start with user and
      // alternate roles. Synthetic room transcripts can start
      // with facilitator/model or repeat a speaker; fold those
      // into labelled user/model text instead of sending a
      // shape Gemini rejects.
      if (!out.length && role === 'model') role = 'user';
      var last = out[out.length - 1];
      if (last && last.role === role) {
        last.parts[0].text += '\n' + m.content;
      } else {
        out.push({ role: role,
          parts: [{ text: m.content }] });
      }
    });
    return out;
  }

  function geminiPayload(d) {
    var payload = {
      contents: geminiContents(d),
      safetySettings: [
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
      ],
      generationConfig: { temperature: d.temperature != null ? d.temperature : 0.7, topP: 0.95 }
    };
    if (d.systemPrompt && d.useGeminiSystemInstruction) {
      payload.systemInstruction = { parts: [{ text: d.systemPrompt }] };
    }
    if (d.maxTokens) payload.generationConfig.maxOutputTokens = Math.min(8192, d.maxTokens);
    // Latency (Jason 2026-12-22, interrupt reply >10s): a voice
    // turn asks for the lowest thinking setting the exact
    // model supports. This is model-specific: 3.7/3.8 reject
    // minimal and must receive low on the first request, not
    // a 400 followed by a slower default-thinking retry.
    if (d.thinkingBudget === 0 || d.thinkingLevel === 'minimal' ||
        d.thinkingLevel === 'low') {
      payload.generationConfig.thinkingConfig =
        geminiThinkingConfig(d.model);
    }
    return payload;
  }

  async function streamSse(response, onData) {
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var buf = '';
    for (;;) {
      var step = await reader.read();
      if (step.done) break;
      buf += decoder.decode(step.value, { stream: true });
      var lines = buf.split('\n');
      buf = lines.pop();
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i].trim();
        if (l.indexOf('data: ') === 0) onData(l.slice(6).trim());
      }
    }
  }

  async function performGenerate(d, origin, reply) {
    var provider = d.provider;
    var key = getKey(provider);
    if (!key) { reply({ type: 'genError', id: d.id, error: 'The broker holds no key for ' + provider + '.' }); return; }
    var controller = new AbortController();
    inflight[d.id] = controller;
    var hitTokenLimit = false;
    var safety = false;
    try {
      if (provider === 'gemini') {
        var url = GEMINI_BASE + '/v1beta/models/' + encodeURIComponent(d.model) + ':streamGenerateContent?alt=sse';
        var resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(geminiPayload(d)),
          signal: controller.signal
        });
        if (resp.status === 400 &&
            (d.thinkingBudget === 0 || d.thinkingLevel)) {
          // Safety net only: the first request now sends the
          // model-supported lowest level. If a future model
          // still rejects thinkingConfig, retry once without
          // it rather than failing the voice turn outright.
          var noThink = Object.assign({}, d);
          delete noThink.thinkingBudget; delete noThink.thinkingLevel;
          resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify(geminiPayload(noThink)),
            signal: controller.signal
          });
        }
        if (resp.status === 401 || resp.status === 404) {
          resp = await fetch(url + '&key=' + encodeURIComponent(key), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(geminiPayload(d)),
            signal: controller.signal
          });
        }
        if (resp.status === 404 && d.model === 'gemini-helium') {
          // Safety net: if a user's key does not have gemini-helium
          // enabled, fall back cleanly to gemini-3.8-flash.
          var fb = Object.assign({}, d, { model: 'gemini-3.8-flash' });
          var fbUrl = GEMINI_BASE + '/v1beta/models/' + encodeURIComponent(fb.model) + ':streamGenerateContent?alt=sse';
          resp = await fetch(fbUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify(geminiPayload(fb)),
            signal: controller.signal
          });
        }
        if (!resp.ok) {
          var gErr = null;
          try { gErr = await resp.json(); } catch (e) { /* non-JSON error */ }
          throw new Error((gErr && gErr.error && gErr.error.message) || ('HTTP ' + resp.status));
        }
        await streamSse(resp, function(dataStr) {
          if (dataStr === '[DONE]') return;
          try {
            var j = JSON.parse(dataStr);
            var cand = j.candidates && j.candidates[0];
            if (cand && cand.content && cand.content.parts) {
              var text = cand.content.parts.map(function(p) { return p.text || ''; }).join('');
              if (text) reply({ type: 'chunk', id: d.id, text: text });
            }
            if (cand && cand.finishReason === 'MAX_TOKENS') hitTokenLimit = true;
            if (cand && cand.finishReason === 'SAFETY') safety = true;
          } catch (e) { /* skip malformed chunk */ }
        });
      } else if (provider === 'anthropic') {
        // Anthropic Messages API — NOT OpenAI-shaped. The system prompt
        // is a top-level `system` field (never a system-role message);
        // the key travels in `x-api-key`, not Authorization; `max_tokens`
        // is required; and browser-direct calls need the documented
        // opt-in header (the broker IS the browser here — the key is
        // still the user's own, stored on this origin only, and the
        // broker never returns it to any client).
        var aBody = {
          model: d.model,
          max_tokens: d.maxTokens ? Math.min(16384, d.maxTokens) : ANTHROPIC_DEFAULT_MAX_TOKENS,
          messages: chatMessages(d),
          temperature: d.temperature != null ? d.temperature : 0.7,
          stream: true
        };
        if (d.systemPrompt) aBody.system = d.systemPrompt;
        var aResp = await fetch(CHAT_ENDPOINTS.anthropic, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': ANTHROPIC_VERSION,
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify(aBody),
          signal: controller.signal
        });
        if (!aResp.ok) {
          var aErr = null;
          try { aErr = await aResp.json(); } catch (e) { /* non-JSON error */ }
          throw new Error((aErr && aErr.error && aErr.error.message) || ('HTTP ' + aResp.status));
        }
        await streamSse(aResp, function(dataStr) {
          try {
            var j = JSON.parse(dataStr);
            if (j.type === 'content_block_delta' && j.delta && j.delta.type === 'text_delta' && j.delta.text) {
              reply({ type: 'chunk', id: d.id, text: j.delta.text });
            }
            if (j.type === 'message_delta' && j.delta && j.delta.stop_reason === 'max_tokens') hitTokenLimit = true;
          } catch (e) { /* skip malformed chunk */ }
        });
      } else {
        var endpoint = CHAT_ENDPOINTS[provider];
        if (!endpoint) throw new Error('Unknown provider: ' + provider);
        var bodyObj = {
          model: d.model,
          messages: [{ role: 'system', content: d.systemPrompt || '' }].concat(chatMessages(d)),
          temperature: d.temperature != null ? d.temperature : 0.7,
          stream: true
        };
        if (d.maxTokens) bodyObj.max_tokens = Math.min(16384, d.maxTokens);
        if (provider === 'openrouter') {
          // No-train/no-store routing by default (see client core).
          bodyObj.provider = { data_collection: 'deny' };
        }
        var cHeaders = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key };
        if (provider === 'openrouter') { cHeaders['HTTP-Referer'] = 'https://ai-keys.capades.io'; cHeaders['X-Title'] = 'Capades'; }
        var cResp = await fetch(endpoint, {
          method: 'POST',
          headers: cHeaders,
          body: JSON.stringify(bodyObj),
          signal: controller.signal
        });
        if (!cResp.ok) {
          var cErr = null;
          try { cErr = await cResp.json(); } catch (e) { /* non-JSON error */ }
          throw new Error((cErr && cErr.error && cErr.error.message) || ('HTTP ' + cResp.status));
        }
        await streamSse(cResp, function(dataStr) {
          if (dataStr === '[DONE]') return;
          try {
            var j = JSON.parse(dataStr);
            var choice = j.choices && j.choices[0];
            var delta = choice && choice.delta && choice.delta.content;
            // DeepSeek thinking (reasoning_content) rides its own
            // channel so it never lands in the answer text.
            var reasoning = choice && choice.delta && choice.delta.reasoning_content;
            if (reasoning) reply({ type: 'reasoningChunk', id: d.id, text: reasoning });
            if (delta) reply({ type: 'chunk', id: d.id, text: delta });
            if (choice && choice.finish_reason === 'length') hitTokenLimit = true;
          } catch (e) { /* skip malformed chunk */ }
        });
      }
      logUse({ t: new Date().toISOString(), origin: origin, kind: 'generate', provider: provider, model: d.model || null, served: true });
      reply({ type: 'done', id: d.id, hitTokenLimit: hitTokenLimit, safety: safety });
    } catch (err) {
      logUse({ t: new Date().toISOString(), origin: origin, kind: 'generate', provider: provider, model: d.model || null, served: false });
      reply({ type: 'genError', id: d.id, error: (err && err.name === 'AbortError') ? 'Aborted.' : String((err && err.message) || err) });
    } finally {
      delete inflight[d.id];
    }
  }

  // Gemini TTS for Scribe narration: the client sends the generateContent
  // body it built (contents + AUDIO speechConfig + safety settings); the
  // broker performs the non-streaming call with its own key and returns
  // only the base64 audio — the key and the audio request never cross
  // back (results-only, same as generate).
  async function performTts(d, origin, reply) {
    var key = getKey('gemini');
    if (!key) { reply({ type: 'ttsError', id: d.id, error: 'The broker holds no Gemini key.' }); return; }
    if (!d.model || !d.payload || typeof d.payload !== 'object') { reply({ type: 'ttsError', id: d.id, error: 'bad-request' }); return; }
    var controller = new AbortController();
    inflight[d.id] = controller;
    try {
      var url = GEMINI_BASE + '/v1beta/models/' + encodeURIComponent(d.model) + ':generateContent';
      var resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(d.payload),
        signal: controller.signal
      });
      if (resp.status === 401 || resp.status === 404) {
        resp = await fetch(url + '?key=' + encodeURIComponent(key), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(d.payload),
          signal: controller.signal
        });
      }
      if (!resp.ok) {
        var tErr = null;
        try { tErr = await resp.json(); } catch (e) { /* non-JSON error */ }
        throw new Error((tErr && tErr.error && tErr.error.message) || ('HTTP ' + resp.status));
      }
      var result = await resp.json();
      var audioPart = null;
      var parts = result && result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts;
      if (parts) {
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].inlineData && parts[i].inlineData.data) { audioPart = parts[i].inlineData; break; }
        }
      }
      if (!audioPart) {
        var reason = '';
        var cand = result && result.candidates && result.candidates[0];
        if (cand && cand.finishReason && cand.finishReason !== 'STOP') reason = ' (finish reason: ' + cand.finishReason + ')';
        else if (result && result.promptFeedback && result.promptFeedback.blockReason) reason = ' (blocked: ' + result.promptFeedback.blockReason + ')';
        throw new Error('No audio returned by the model.' + reason);
      }
      logUse({ t: new Date().toISOString(), origin: origin, kind: 'tts', provider: 'gemini', model: d.model || null, served: true });
      reply({ type: 'ttsAudio', id: d.id, data: audioPart.data, mimeType: audioPart.mimeType || 'audio/wav' });
    } catch (err) {
      logUse({ t: new Date().toISOString(), origin: origin, kind: 'tts', provider: 'gemini', model: d.model || null, served: false });
      reply({ type: 'ttsError', id: d.id, error: (err && err.name === 'AbortError') ? 'Aborted.' : String((err && err.message) || err) });
    } finally {
      delete inflight[d.id];
    }
  }

  window.addEventListener('message', function(event) {
    if (ALLOWLIST.indexOf(event.origin) === -1) return;   // strangers get silence
    var d = event.data;
    if (!d || d.sxBroker !== 1 || typeof d.type !== 'string') return;
    var reply = function(msg) {
      msg.sxBroker = 1;
      if (d.id != null) msg.id = d.id;
      event.source.postMessage(msg, event.origin);
    };

    if (d.type === 'ping') { reply({ type: 'pong' }); return; }

    if (d.type === 'abort') {
      var ctl = inflight[d.id];
      if (ctl) { try { ctl.abort(); } catch (e) { /* already done */ } }
      return;
    }

    if (d.type === 'tts') {
      if (!ttsRateOk(event.origin)) { reply({ type: 'ttsError', error: 'rate-limited' }); return; }
      performTts(d, event.origin, reply);
      return;
    }

    if (!rateOk(event.origin)) { reply({ type: 'error', error: 'rate-limited' }); return; }

    if (d.type === 'status') {
      var keys = getKeys();
      var hasKey = {};
      PROVIDERS.forEach(function(p) { hasKey[p] = Boolean(keys[p]); });
      reply({ type: 'status', hasKey: hasKey, choice: getSettings().choice || null });
      return;
    }

    if (d.type === 'generate') {
      if (PROVIDERS.indexOf(d.provider) === -1 || !d.model) { reply({ type: 'genError', error: 'bad-request' }); return; }
      performGenerate(d, event.origin, reply);
      return;
    }

    if (d.type === 'storeKey') {
      // Phase 2 migration: the ONLY inbound key transit, sent by the client
      // once at the user's explicit click in the key dialog.
      if (PROVIDERS.indexOf(d.provider) !== -1 && typeof d.key === 'string' && d.key.trim()) {
        var all = getKeys();
        all[d.provider] = d.key.trim();
        storeJSON(KEYS_LS, all);
        logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'key-store', provider: d.provider, model: null, served: true });
        reply({ type: 'keyStored', provider: d.provider });
      } else reply({ type: 'error', error: 'bad-key' });
      return;
    }

    if (d.type === 'clearKey') {
      if (PROVIDERS.indexOf(d.provider) !== -1) {
        var remaining = getKeys();
        delete remaining[d.provider];
        storeJSON(KEYS_LS, remaining);
        logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'key-clear', provider: d.provider, model: null, served: true });
        reply({ type: 'keyCleared', provider: d.provider });
      } else reply({ type: 'error', error: 'bad-provider' });
      return;
    }

    if (d.type === 'settings') {
      reply({ type: 'settings', settings: getSettings() });
      return;
    }
    if (d.type === 'setSettings') {
      // Narration settings + shared choice only, merged key-by-key. Keys are
      // never settable through this channel.
      if (d.settings && typeof d.settings === 'object') {
        var merged = getSettings();
        Object.keys(d.settings).forEach(function(k) { merged[k] = d.settings[k]; });
        storeJSON(SETTINGS_LS, merged);
        logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'settings-write', provider: null, model: null, served: true });
        reply({ type: 'settingsSaved' });
      } else reply({ type: 'error', error: 'bad-settings' });
      return;
    }

    reply({ type: 'error', error: 'unknown-type' });
  });

  /* ---- Vault UI (this page only) ---- */
  function el(id) { return document.getElementById(id); }
  // Set a <select>'s value, keeping a saved value that is not among the
  // built-in options (a custom model or speed) instead of dropping it.
  function setSelectValue(select, value) {
    if (!select) return;
    if (value) {
      var found = false;
      for (var i = 0; i < select.options.length; i++) if (select.options[i].value === value) { found = true; break; }
      if (!found) {
        var opt = document.createElement('option');
        opt.value = value; opt.textContent = value;
        select.appendChild(opt);
      }
      select.value = value;
    }
  }
  function renderVault() {
    var keys = getKeys();
    PROVIDERS.forEach(function(p) {
      var input = el('key-' + p);
      var state = el('state-' + p);
      if (input) input.value = keys[p] || '';
      if (state) state.textContent = keys[p] ? 'Key saved on this origin.' : 'No key saved.';
    });
    var s = getSettings();
    setSelectValue(el('set-model'), s.ttsModel);
    setSelectValue(el('set-speed'), s.ttsSpeed);
    if (el('set-cast')) el('set-cast').value = s.cast ? JSON.stringify(s.cast, null, 1) : '';
    if (el('set-choice')) el('set-choice').textContent = s.choice ? (s.choice.provider + ' / ' + (s.choice.model || '')) : '(not set)';
    var log = loadJSON(LOG_LS, []);
    if (el('log')) {
      el('log').textContent = log.length
        ? log.slice(-100).reverse().map(function(e) {
            return e.t + '  ' + e.origin + '  ' + e.kind + (e.provider ? '  ' + e.provider : '') + (e.model ? '  ' + e.model : '') + (e.served === false ? '  (not served)' : '');
          }).join('\n')
        : 'No broker use recorded yet.';
    }
  }
  /* ---- OpenRouter OAuth (PKCE), broker-origin only ----
   * Sign-in redirects to openrouter.ai/auth and back to this page with
   * ?code=; the code is exchanged here and the issued key is stored in
   * broker storage. The key never transits any map origin. */
  var OR_VERIFIER_SS = 'sx_openrouter_pkce_verifier';
  function base64Url(bytes) {
    var bin = '';
    bytes.forEach(function(x) { bin += String.fromCharCode(x); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function startOpenRouterOAuth() {
    var state = el('state-openrouter');
    try {
      var verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
      var digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      var challenge = base64Url(new Uint8Array(digest));
      sessionStorage.setItem(OR_VERIFIER_SS, verifier);
      var callback = window.location.origin + window.location.pathname;
      window.location.href = 'https://openrouter.ai/auth?callback_url=' + encodeURIComponent(callback) +
        '&code_challenge=' + encodeURIComponent(challenge) + '&code_challenge_method=S256';
    } catch (e) {
      if (state) state.textContent = 'OpenRouter sign-in could not start in this browser — paste a key instead.';
    }
  }
  async function finishOpenRouterOAuthIfPresent() {
    var params = new URLSearchParams(window.location.search);
    var code = params.get('code');
    if (!code) return;
    var verifier = null;
    try { verifier = sessionStorage.getItem(OR_VERIFIER_SS); sessionStorage.removeItem(OR_VERIFIER_SS); } catch (e) { /* ignore */ }
    // Clean the code out of the address bar either way.
    try { history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* ignore */ }
    var state = el('state-openrouter');
    if (!verifier) {
      if (state) state.textContent = 'OpenRouter sign-in returned without a matching verifier — nothing was stored. Try again from this page.';
      return;
    }
    try {
      var resp = await fetch('https://openrouter.ai/api/v1/auth/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, code_verifier: verifier, code_challenge_method: 'S256' })
      });
      var data = await resp.json().catch(function() { return null; });
      if (!resp.ok || !data || !data.key) throw new Error('exchange failed');
      var all = getKeys();
      all.openrouter = data.key;
      storeJSON(KEYS_LS, all);
      logUse({ t: new Date().toISOString(), origin: window.location.origin, kind: 'oauth-key-store', provider: 'openrouter', model: null, served: true });
      renderVault();
      if (state) state.textContent = 'Signed in with OpenRouter — key saved on this origin.';
    } catch (e) {
      if (state) state.textContent = 'OpenRouter sign-in did not complete — no key was stored. Paste a key instead, or try again.';
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    var oauthBtn = el('oauth-openrouter');
    if (oauthBtn) oauthBtn.addEventListener('click', startOpenRouterOAuth);
    finishOpenRouterOAuthIfPresent();
    PROVIDERS.forEach(function(p) {
      var save = el('save-' + p);
      var clear = el('clear-' + p);
      if (save) save.addEventListener('click', function() {
        var all = getKeys();
        var v = (el('key-' + p).value || '').trim();
        if (v) all[p] = v; else delete all[p];
        storeJSON(KEYS_LS, all);
        renderVault();
      });
      if (clear) clear.addEventListener('click', function() {
        var all = getKeys();
        delete all[p];
        storeJSON(KEYS_LS, all);
        renderVault();
      });
    });
    var saveSettings = el('save-settings');
    if (saveSettings) saveSettings.addEventListener('click', function() {
      var s = getSettings();
      s.ttsModel = el('set-model').value.trim();
      s.ttsSpeed = el('set-speed').value.trim();
      try { s.cast = el('set-cast').value.trim() ? JSON.parse(el('set-cast').value) : null; }
      catch (e) { el('set-cast-state').textContent = 'Cast JSON did not parse — settings not saved.'; return; }
      storeJSON(SETTINGS_LS, s);
      el('set-cast-state').textContent = 'Settings saved.';
      renderVault();
    });
    // Voice chooser: character name + voice dropdown -> add to the cast.
    // The cast is { voices: { "Character": "Voice" } }; the textarea above
    // stays the overview and the editable record.
    var addCast = el('add-cast');
    if (addCast) addCast.addEventListener('click', function() {
      var name = (el('cast-name').value || '').trim();
      var voice = el('cast-voice').value;
      var state = el('set-cast-state');
      if (!name) { state.textContent = 'Type a character name first.'; return; }
      var cast = null;
      try { cast = el('set-cast').value.trim() ? JSON.parse(el('set-cast').value) : null; }
      catch (e) { state.textContent = 'Cast JSON did not parse — fix it before adding a voice.'; return; }
      if (!cast || typeof cast !== 'object') cast = {};
      if (!cast.voices || typeof cast.voices !== 'object') cast.voices = {};
      cast.voices[name] = voice;
      el('set-cast').value = JSON.stringify(cast, null, 1);
      var s = getSettings();
      s.cast = cast;
      storeJSON(SETTINGS_LS, s);
      el('cast-name').value = '';
      state.textContent = 'Added ' + name + ' as ' + voice + ' — settings saved.';
      renderVault();
    });
    var clearLog = el('clear-log');
    if (clearLog) clearLog.addEventListener('click', function() { storeJSON(LOG_LS, []); renderVault(); });
    renderVault();
  });
})();
