const fs=require('fs'),assert=require('assert');
const core=fs.readFileSync('app/js/modules/10b-ai-byok-core.js','utf8');
const lk=fs.readFileSync('app/js/modules/10h15-sentinel-livekit.js','utf8');
const room=fs.readFileSync('app/js/modules/10h-sentinel-room.js','utf8')+fs.readFileSync('app/js/modules/10h19-sentinel-voice-render.js','utf8')+fs.readFileSync('app/js/modules/10h41-sentinel-wire.js','utf8');
// stale status cache re-probes before no-key verdict
assert.match(core,/sxBrokerStatus\(true\)/);
assert.match(core,/async function sxBrokerStatus\(force\)/);
// steward path migrates, Gemini system instruction, thinking headroom
assert.match(lk,/sxMigrateLocalKeysToBroker\(\)[\s\S]{0,200}then\(gen\)/);
assert.match(lk,/useGeminiSystemInstruction: true/);
assert.match(lk,/thinkingBudget: 0/);
assert.match(lk,/byok_llm_partial/);
const broker=fs.readFileSync('site-tree/ai-keys.capades.io/broker.js','utf8');
assert.match(broker,/thinkingConfig/);
assert.match(broker,/thinkingLevel: 'minimal'/);
assert.match(lk,/byok_empty_reply/);
// manage button + broker indication like Scribe/Setter
assert.match(room,/data-room-steward-byok-manage/);
assert.match(room,/Manage' \+\s*' AI key/);
assert.match(room,/Checking ai-keys broker for your/);
assert.match(room,/key available from your AI key/);
assert.match(room,/sxOpenAiKeyDialog/);
// manage/status visible before BYOK selected + during setup
assert.match(room,/must be visible before BYOK is selected/);
assert.match(room,/opts\.stager[\s\S]*?stewardModelHtml\(/);
assert.ok(room.indexOf('byokHtml +=') > room.indexOf('if (sel === "__custom__")'));
assert.match(lk,/sxStewardByok/);
assert.match(lk,/function rememberedStewardByok/);
assert.match(room,/rememberedStewardByok\(\)/);
// PHP channel must preserve BYOK audiences (2026-12-22 timeout root:
// voice-token.php whitelists rewrote both to 'group' + truncated,
// host never generated, worker hit byok_host_timeout every turn)
const php=fs.readFileSync('site-tree/public_html/hosted/api/voice-token.php','utf8')+fs.readFileSync('site-tree/public_html/hosted/api/voice-typed-asks-lib.php','utf8');
assert.match(php,/=== 'byok_llm_result'\s*\? 'byok_llm_result'/);
assert.match(php,/=== 'byok_llm_partial'\s*\? 'byok_llm_partial'/);
assert.match(php,/=== 'byok_llm_request'\s*\? 'byok_llm_request'/);
assert.match(php,/byok_llm_result' \? 3900 : 1000/);
assert.match(php,/byok_llm_request' \? 12000 : 2000/);
// host ack partial names provider/model/thinking exactly as
// generated (no silent swap): thinking label from the core
// geminiThinkingConfig (low/minimal/budget0), non-Gemini n/a
assert.match(core,/geminiThinkingConfig: geminiThinkingConfig/);
assert.match(lk,/core\.geminiThinkingConfig\(req\.model\)/);
assert.match(lk,/thinkingCfg\.thinkingLevel/);
assert.match(lk,/"budget" \+ thinkingCfg\.thinkingBudget/);
assert.match(lk,/req\.provider !== "gemini"[\s\S]{0,40}"n\/a"/);
assert.match(lk,/provider: req\.provider, model: req\.model,\s*\n\s*thinking: thinkingLabel/);
console.log('steward-byok-broker pass');
