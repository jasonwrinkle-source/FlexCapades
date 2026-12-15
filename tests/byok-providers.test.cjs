// BYOK providers (2026-12-15): DeepSeek + OpenRouter + Mistral lanes,
// picker warnings, broker allowlist, unknown-provider error, Guided
// Socratic broker path. Behavioral where possible: the real 10b core
// runs in a vm with a mocked fetch.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const coreSrc = fs.readFileSync('app/js/modules/10b-ai-byok-core.js', 'utf8');
const broker = fs.readFileSync('site-tree/ai-keys.capades.io/broker.js', 'utf8');
const vault = fs.readFileSync('site-tree/ai-keys.capades.io/index.html', 'utf8');
const views = fs.readFileSync('app/html/03-views.html', 'utf8');
const guided = fs.readFileSync('app/js/modules/10f-guided-socratic.js', 'utf8');
const scribe = fs.readFileSync('app/js/modules/10c-scribe-story-gen.js', 'utf8');
const setter = fs.readFileSync('app/js/modules/10e-setter-ai-byok.js', 'utf8');
const companion = fs.readFileSync('app/companion.html', 'utf8');

let captured = null;
function sseResponse(chunks) {
  const data = new TextEncoder().encode(chunks.map(c => 'data: ' + JSON.stringify(c) + '\n').join('') + 'data: [DONE]\n');
  return { ok: true, status: 200, body: { getReader() { let done = false; return { async read() { if (done) return { done: true }; done = true; return { done: false, value: data }; } }; } } };
}
const store = {};
const context = {
  console: { log() {}, warn() {} }, TextDecoder, TextEncoder, URLSearchParams,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
  document: { getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {} }), querySelectorAll: () => [] },
  fetch: async (url, opts) => {
    captured = { url, headers: (opts && opts.headers) || {}, body: opts && opts.body ? JSON.parse(opts.body) : null };
    if (String(url).includes('openrouter.ai/api/v1/models')) {
      return { ok: true, status: 200, json: async () => ({ data: [
        { id: 'acme/small:free', context_length: 32768 },
        { id: 'acme/big:free', context_length: 1048576 },
        { id: 'acme/paid', context_length: 1048576 },
        { id: 'openrouter/free', context_length: 200000 },
      ] }) };
    }
    return sseResponse([
      { choices: [{ delta: { reasoning_content: 'thinking…' } }] },
      { choices: [{ delta: { content: 'Hello ' } }] },
      { choices: [{ delta: { content: 'world' }, finish_reason: 'stop' }] },
    ]);
  },
};
context.window = { SX: { sxErrLog() {}, sxInit() {} }, location: { origin: 'https://flex.capades.io' }, addEventListener() {} };
context.window.SX.sxErrLog = () => {};
vm.createContext(context);
vm.runInContext(coreSrc, context);
const core = context.window.SX.sxAiByokCore;
assert.ok(core, 'core exported');

(async () => {
  // Provider config: seven providers, endpoints, defaults, warnings.
  assert.deepEqual(Object.keys(core.PROVIDER_CONFIG).sort(),
    ['anthropic', 'deepseek', 'gemini', 'grok', 'mistral', 'openai', 'openrouter']);
  assert.equal(core.PROVIDER_CONFIG.deepseek.endpoint, 'https://api.deepseek.com/chat/completions');
  assert.equal(core.defaultModelFor('deepseek'), 'deepseek-flash');
  assert.deepEqual(JSON.parse(JSON.stringify(core.PROVIDER_CONFIG.deepseek.defaultModels)), ['deepseek-flash', 'deepseek-v4-pro']);
  assert.equal(core.PROVIDER_CONFIG.openrouter.endpoint, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(core.defaultModelFor('openrouter'), 'openrouter/free');
  assert.equal(core.PROVIDER_CONFIG.mistral.endpoint, 'https://api.mistral.ai/v1/chat/completions');
  assert.equal(core.defaultModelFor('mistral'), 'mistral-small-2603');
  assert.ok(core.PROVIDER_CONFIG.mistral.defaultModels.includes('mistral-large-4-0'));
  for (const p of Object.keys(core.PROVIDER_CONFIG)) {
    const w = core.getProviderWarning(p);
    assert.ok(w.length > 40, p + ' warning present');
    assert.ok(/free|paid/i.test(w), p + ' warning states free/paid');
    assert.ok(/train/i.test(w), p + ' warning states training');
    assert.ok(/adult|story/i.test(w), p + ' warning states adult-story stance');
    assert.equal(core.getStorageKey(p), 'sx_' + p + '_byok_api_key');
  }
  assert.match(core.getProviderWarning('deepseek'), /mainland China/);
  assert.match(core.getProviderWarning('deepseek'), /no free tier/i);
  assert.match(core.getProviderWarning('deepseek'), /NOT use it for explicit Story/);
  assert.match(core.getProviderWarning('openrouter'), /rate-limited/);
  assert.match(core.getProviderWarning('mistral'), /does not train/);

  // Unknown provider: explicit error, never a Gemini model name.
  assert.equal(core.isKnownProvider('bogus'), false);
  assert.throws(() => core.defaultModelFor('bogus'), /Unknown AI provider "bogus"/);
  assert.match(core.getProviderDisplayName('bogus'), /Unknown provider/);
  await assert.rejects(
    core.streamTextGeneration({ provider: 'bogus', apiKey: 'k', model: 'x', systemPrompt: 's', fullPrompt: 'hi' }),
    /Unknown AI provider "bogus"/);
  assert.ok(!/prov === "anthropic" \? "claude-sonnet-5-5" : "gemini/.test(scribe), '10c Gemini fallback gone');
  assert.ok(!/prov === "anthropic" \? "claude-sonnet-5-5" : "gemini/.test(setter), '10e Gemini fallback gone');

  // DeepSeek streaming: reasoning_content separate from answer text.
  let res = await core.streamTextGeneration({ provider: 'deepseek', apiKey: 'sk-test', model: 'deepseek-flash', systemPrompt: 'sys', fullPrompt: 'hi' });
  assert.equal(captured.url, 'https://api.deepseek.com/chat/completions');
  assert.equal(captured.headers.Authorization, 'Bearer sk-test');
  assert.equal(captured.body.model, 'deepseek-flash');
  assert.equal(res.totalText, 'Hello world');
  assert.equal(res.reasoningText, 'thinking…');

  // OpenRouter: no-train provider filter on every request.
  res = await core.streamTextGeneration({ provider: 'openrouter', apiKey: 'sk-or-test', model: 'openrouter/free', systemPrompt: 'sys', fullPrompt: 'hi' });
  assert.equal(captured.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.deepEqual(JSON.parse(JSON.stringify(captured.body.provider)), { data_collection: 'deny' });
  assert.equal(res.totalText, 'Hello world');

  // Mistral request shape.
  res = await core.streamTextGeneration({ provider: 'mistral', apiKey: 'm-test', model: 'mistral-small-2603', systemPrompt: 'sys', fullPrompt: 'hi' });
  assert.equal(captured.url, 'https://api.mistral.ai/v1/chat/completions');
  assert.equal(captured.body.model, 'mistral-small-2603');
  assert.equal(captured.body.stream, true);
  assert.deepEqual(JSON.parse(JSON.stringify(captured.body.messages[0])), { role: 'system', content: 'sys' });

  // OpenRouter live catalog: free + big-context only, router first, cached.
  const models = await core.queryAvailableModels('', 'openrouter');
  assert.deepEqual(JSON.parse(JSON.stringify(models)), ['openrouter/free', 'acme/big:free']);
  const models2 = await core.queryAvailableModels('', 'openrouter');
  assert.deepEqual(JSON.parse(JSON.stringify(models2)), JSON.parse(JSON.stringify(models)));

  // Broker: allowlist, providers, endpoints, no-train, reasoning channel, OAuth.
  assert.ok(broker.includes('"https://sex.capades.io"'), 'sex.capades.io allowlisted');
  assert.ok(broker.includes("'deepseek', 'openrouter', 'mistral'"), 'broker providers');
  assert.ok(broker.includes("deepseek: 'https://api.deepseek.com/chat/completions'"));
  assert.ok(broker.includes("openrouter: 'https://openrouter.ai/api/v1/chat/completions'"));
  assert.ok(broker.includes("mistral: 'https://api.mistral.ai/v1/chat/completions'"));
  assert.ok(broker.includes("data_collection: 'deny'"), 'broker no-train filter');
  assert.ok(broker.includes("type: 'reasoningChunk'"), 'broker reasoning channel');
  assert.ok(broker.includes('https://openrouter.ai/auth?callback_url='), 'broker OAuth PKCE start');
  assert.ok(broker.includes('https://openrouter.ai/api/v1/auth/keys'), 'broker OAuth exchange');
  assert.ok(!/logUse\(\{[^}]*prompt/.test(broker), 'usage log carries no prompt content');

  // Vault: cards + warnings, results-only copy (no key-handing claim).
  for (const p of ['gemini', 'grok', 'openai', 'anthropic', 'deepseek', 'openrouter', 'mistral']) {
    assert.ok(vault.includes('data-provider="' + p + '"'), 'vault card ' + p);
    assert.ok(vault.includes('id="key-' + p + '"'), 'vault input ' + p);
  }
  assert.ok(vault.includes('id="oauth-openrouter"'), 'vault OAuth button');
  assert.match(vault, /mainland China/);
  assert.ok(!vault.includes('hands a key only to'), 'vault no longer claims keys are handed to maps');
  assert.match(vault, /hands back only the generated text/);

  // Picker selects: all four carry all seven providers with labels.
  for (const p of ['gemini', 'grok', 'openai', 'anthropic', 'deepseek', 'openrouter', 'mistral']) {
    const count = (views.match(new RegExp('<option value="' + p + '"', 'g')) || []).length;
    assert.ok(count >= 4, p + ' in all four provider selects (got ' + count + ')'); // gemini also appears in the TTS voice select
  }
  assert.match(views, /DeepSeek — paid pennies, data in mainland China may train, NOT for explicit Story/);
  assert.match(views, /OpenRouter — free models \(rate-limited\)/);
  assert.match(views, /Mistral — paid cheap, no training, adult story allowed/);
  assert.ok(views.includes('id="aiKeyOpenRouterOAuthBtn"'), 'dialog OAuth button');

  // Guided Socratic: broker-only path exists (no hard-fail on empty local key).
  assert.match(guided, /sxBrokerStatus/);
  assert.match(guided, /Broker-only users/);
  assert.match(guided, /window\.SX && window\.SX\.sxAiByokCore/, 'guided reads the real core export');

  // Manual covers the new providers.
  for (const name of ['DeepSeek', 'OpenRouter', 'Mistral']) assert.ok(companion.includes(name), 'companion ' + name);
  assert.match(companion, /mainland China/);

  console.log('PASS: seven BYOK providers, warnings, unknown-provider error, DeepSeek reasoning split, OpenRouter no-train + live catalog, Mistral shape, broker allowlist/OAuth, vault + picker labels, guided broker path, manual');
})().catch(e => { console.error(e); process.exitCode = 1; });
