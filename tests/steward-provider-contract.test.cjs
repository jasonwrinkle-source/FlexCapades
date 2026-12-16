const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const src = fs.readFileSync('app/js/modules/10b-ai-byok-core.js', 'utf8');
const broker = fs.readFileSync('site-tree/ai-keys.capades.io/broker.js', 'utf8');
const extract = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const messages = [
  { role: 'user', content: 'Question' },
  { role: 'assistant', content: 'Earlier answer' },
  { role: 'user', content: 'Follow-up' }
];
const sys = 'Synthetic system prompt';
let captured, migrations = 0, brokerHasKey = true;
const context = {
  console: { log() {}, warn() {} },
  PROVIDER_CONFIG: { openai: {}, grok: {}, anthropic: {}, gemini: {} },
  getProviderDisplayName: p => p,
  // Broker-only keys (Jason, 2026-12-15): generation migrates any legacy
  // local key, then the shared broker performs the call. There is no
  // direct per-origin provider path for this test to exercise any more.
  sxMigrateLocalKeysToBroker: async () => { migrations++; return { ok: true, migrated: [], pending: [] }; },
  sxBrokerGenerate: async o => {
    captured = o;
    return brokerHasKey ? { totalText: 'broker reply', hitTokenLimit: false } : null;
  }
};
vm.createContext(context);
vm.runInContext(extract(src, '  async function streamTextGeneration(params)', '  async function copyTextWithFeedback'), context);
vm.runInContext(extract(broker, '  function chatMessages(d)', '  async function streamSse'), context);

(async () => {
  for (const provider of ['openai', 'grok', 'anthropic', 'gemini']) {
    const res = await context.streamTextGeneration({
      provider, apiKey: 'synthetic-local-key', model: 'mock',
      systemPrompt: sys, fullPrompt: 'legacy', messages,
      useGeminiSystemInstruction: true
    });
    assert.equal(res.totalText, 'broker reply');
    assert.equal(captured.provider, provider);
    assert.equal(captured.model, 'mock');
    assert.equal(captured.systemPrompt, sys);
    assert.deepEqual(captured.messages, messages);
    // The local key never travels to the broker request: broker-only.
    assert.equal('apiKey' in captured, false);
  }
  assert.equal(migrations, 4);

  // No key in the broker: plain error, no local fallback.
  brokerHasKey = false;
  await assert.rejects(
    context.streamTextGeneration({ provider: 'openai', model: 'mock', systemPrompt: sys, fullPrompt: 'legacy', messages }),
    /No openai key in your shared AI key broker/
  );

  // Unknown provider: plain error before any broker call.
  await assert.rejects(
    context.streamTextGeneration({ provider: 'bogus', model: 'mock', systemPrompt: sys, fullPrompt: 'legacy', messages }),
    /Unknown AI provider/
  );

  // Broker-side history contract is unchanged.
  assert.deepEqual(JSON.parse(JSON.stringify(context.chatMessages({ messages }))), messages);
  assert.throws(() => context.chatMessages({ messages: [{ role: 'system', content: 'bad' }] }), /Invalid/);
  assert.throws(() => context.chatMessages({ messages: [] }), /Invalid/);
  assert.throws(() => context.chatMessages({ messages: Array(25).fill(messages[0]) }), /Invalid/);
  assert.throws(() => context.chatMessages({ messages: [{ role: 'user', content: 'x'.repeat(24001) }] }), /Invalid/);
  assert.deepEqual(JSON.parse(JSON.stringify(context.chatMessages({ fullPrompt: 'legacy' }))), [{ role: 'user', content: 'legacy' }]);
  console.log('PASS: broker-only forwarding for four providers, no local key travels, plain no-key/unknown errors, legacy payload and invalid history rejection');
})().catch(e => { console.error(e); process.exitCode = 1; });
