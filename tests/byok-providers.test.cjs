// BYOK providers (2026-12-15): DeepSeek + OpenRouter + Mistral lanes,
// picker warnings, broker allowlist, unknown-provider error, Guided
// Socratic broker path. Behavioral where possible: the real 10b core
// runs in a vm with a mocked fetch.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const coreSrc = fs.readFileSync('app/js/modules/10b-ai-byok-core.js', 'utf8');
const broker = fs.readFileSync('site-tree/ai-keys.capades.io/broker.js', 'utf8');
const vault = fs.readFileSync('site-tree/ai-keys.capades.io/index.html', 'utf8');
const views = fs.readFileSync('app/html/03-views.html', 'utf8');
const guided = (fs.readFileSync('app/js/modules/10fa-guided-socratic-encounter.js', 'utf8') + fs.readFileSync('app/js/modules/10fb-guided-socratic-synthesis-ui.js', 'utf8'));
const scribe = fs.readFileSync('app/js/modules/10c-scribe-story-gen.js', 'utf8');
const setter = ((fs.readFileSync('app/js/modules/10e0a-neg-guide-generate.js', 'utf8') + fs.readFileSync('app/js/modules/10e0b-neg-guide-esign-forms.js', 'utf8')) + fs.readFileSync('app/js/modules/10e-setter-ai-byok.js', 'utf8'));
const companion = fs.readFileSync('app/companion.html', 'utf8');
const skinCatalog = fs.readFileSync('app/js/skin-catalog.js', 'utf8');

let captured = null;
function sseResponse(chunks) {
  const data = new TextEncoder().encode(chunks.map(c => 'data: ' + JSON.stringify(c) + '\n').join('') + 'data: [DONE]\n');
  return { ok: true, status: 200, body: { getReader() { let done = false; return { async read() { if (done) return { done: true }; done = true; return { done: false, value: data }; } }; } } };
}
const store = {};
const context = {
  console: { log() {}, warn() {} }, TextDecoder, TextEncoder, URLSearchParams, setTimeout, clearTimeout,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
  document: { body: { appendChild() {} }, getElementById: () => null, createElement: () => ({ style: {}, dataset: {}, setAttribute() {}, addEventListener() {} }), querySelectorAll: () => [] },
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
context.SexcapadesRuntime = {
  Storage: { local: {
    get: k => context.localStorage.getItem(k),
    set: (k, v) => context.localStorage.setItem(k, v),
    remove: k => context.localStorage.removeItem(k)
  } },
  TimerManager: { setTimeout, setInterval, clear: clearTimeout }
};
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

  // Broker-only generation: even a supplied/local key is never used
  // directly from a map origin; without the broker it fails plainly.
  captured = null;
  await assert.rejects(
    core.streamTextGeneration({ provider: 'deepseek', apiKey: 'sk-test', model: 'deepseek-flash', systemPrompt: 'sys', fullPrompt: 'hi' }),
    /shared AI key broker/);
  assert.equal(captured, null, 'no direct provider fetch from map origin');
  assert.equal(core.getStoredOrInputKey({ value: 'sk-test' }, 'deepseek'), '');
  assert.ok(!coreSrc.includes('localStorage.setItem(getStorageKey'), 'no local key save path');
  assert.match(coreSrc, /sxMigrateLocalKeysToBroker/);
  assert.match(broker, /type: 'keyCleared'/);

  // OpenRouter live catalog: free + big-context only, router first, cached.
  const models = await core.queryAvailableModels('', 'openrouter');
  assert.deepEqual(JSON.parse(JSON.stringify(models)), ['openrouter/free', 'acme/big:free']);
  const models2 = await core.queryAvailableModels('', 'openrouter');
  assert.deepEqual(JSON.parse(JSON.stringify(models2)), JSON.parse(JSON.stringify(models)));

  // Broker: allowlist, providers, endpoints, no-train, reasoning channel, OAuth.
  const catalogPrefixes = [...skinCatalog.matchAll(/prefix: "([^"]+)"/g)].map(m => m[1]);
  assert.ok(catalogPrefixes.length >= 27, 'catalog prefixes parsed: ' + catalogPrefixes.length);
  for (const prefix of catalogPrefixes) {
    assert.ok(broker.includes('"https://' + prefix + '.capades.io"'), prefix + '.capades.io allowlisted');
  }
  assert.ok(vault.includes('<script src="broker.js?v=__SX_CACHE__"></script>'), 'vault loads build-stamped broker.js');
  assert.ok(!vault.includes('<script src="broker.js"></script>'), 'vault never loads unversioned broker.js');
  // Client frame: build-keyed cache-bust, never the bare broker root —
  // an unversioned frame can run a stale cached broker (pre-fix
  // allowlist) and silently ignore this origin (Trip, 2026-12-15).
  assert.ok(coreSrc.includes('SX_BROKER_ORIGIN + "/?v="'), 'broker frame URL is cache-busted');
  assert.ok(!coreSrc.includes('f.src = SX_BROKER_ORIGIN + "/";'), 'broker frame never loads bare broker root');
  assert.ok(coreSrc.includes('teardownBrokerFrame'), 'dead broker frame is torn down for a fresh retry');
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
