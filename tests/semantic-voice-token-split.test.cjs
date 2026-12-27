"use strict";
/* Semantic split of voice-token.php (2026-12-22): every helper
   moved verbatim into two function-only libs beside the endpoint
   (voice-token-lib.php, voice-typed-asks-lib.php -- the
   bootstrap.php / clock-lib.php shape), leaving the endpoint as
   headers, schema, body parse, tenant load, and the action chain
   in its original order. Zero behavior change by construction:
   the libs are required before any endpoint code runs (the
   original top-level declarations were compile-time hoisted, so
   helpers were always available from the first line), each lib
   carries declare(strict_types=1) like the file the bodies came
   from, and the one top-level statement that sat between helpers
   ($tenants = loadTenants($configPath)) stayed in the endpoint.
   This test pins that shape so a future edit cannot silently
   re-interleave helpers, drop a whitelist audience, or reorder
   actions. Behavior itself is executed by
   php-behavior-harness.test.cjs (which must copy both libs --
   see HOSTED_API_ALWAYS in helpers/php-harness.cjs). */
const assert = require("node:assert");
const fs = require("node:fs");
const api = "site-tree/public_html/hosted/api/";
const endpoint = fs.readFileSync(api + "voice-token.php", "utf8");
const core = fs.readFileSync(api + "voice-token-lib.php", "utf8");
const typed = fs.readFileSync(api + "voice-typed-asks-lib.php", "utf8");

/* Require order: bootstrap, then both libs, then headers/guards.
   No helper may be needed before it is loaded, and headers must
   still precede every action. */
const landmarks = [
  "declare(strict_types=1);",
  "require_once __DIR__ . '/bootstrap.php';",
  "require_once __DIR__ . '/voice-token-lib.php';",
  "require_once __DIR__ . '/voice-typed-asks-lib.php';",
  "hosted_json_content_type();",
  "hosted_cors_reflected('https://capades.io')",
  "hosted_cors_methods('POST, OPTIONS');",
  "hosted_options_exit(200);",
  "hosted_require_method('POST', ['ok' => false, 'error' => 'POST only']);",
  "$canonicalDataDir",
  "CREATE TABLE IF NOT EXISTS voice_sessions",
  "ADD COLUMN consent INTEGER NOT NULL DEFAULT 0",
  "$now = time();",
  "strlen($rawInput) > 16384",
  "$action = $input['action'] ?? '';",
  "$tenants = loadTenants($configPath);",
  "if ($action === 'tenant_setup')",
  "vfail(400, 'Unknown action');",
];
let at = -1;
for (const mark of landmarks) {
  const next = endpoint.indexOf(mark);
  assert.ok(next > at, `endpoint landmark in order: ${mark}`);
  at = next;
}

/* The endpoint declares no helpers; the libs declare all 37, in
   their original relative order, with no duplicates. */
assert.ok(!/^function /m.test(endpoint),
  "endpoint carries no helper declarations");
const declared = (src) =>
  [...src.matchAll(/^function (\w+)/gm)].map((m) => m[1]);
assert.deepStrictEqual(declared(core), [
  "vfail", "vId", "vB64u", "vHash", "nowMs",
  "loadTenants", "tenantForKey", "voiceMasterKey",
  "encryptVoiceSecret", "decryptVoiceSecret", "storedDisplayName",
  "readDisplayName", "tenantLivekitSecret", "tenantConfigReady",
  "discordVirtualTenant", "sessionTenantFor",
  "normalizeLivekitUrl", "verifyLivekitCredentials",
  "livekitJwt", "sessionFor", "workerAuthorized", "cleanVoiceTransport",
  "assignmentTransport",
  "cleanSeatConsent", "validVoiceScope", "isPrivateScope",
  "isPairScope", "isValidSkinId", "isVanillaSkin", "vanillaSkinOrFail",
  "cleanDiscordChannelId", "syncDiscordChannels",
  "listDiscordChannels", "resolveDiscordChannelForSkin",
  "recordVoiceGate", "privateGateSkinOrFail", "mintAgentCapability",
  "rependAssignment", "assignmentStranded",
], "core lib inventory/order");
assert.deepStrictEqual(declared(typed), [
  "mcpBindEnc", "mcpBindDec", "cleanTypedAsks",
  "stewardModelFromInput", "discordVoicesFromInput",
  "topicFromInput", "topicContextEnc", "topicContextDec",
  "livekitVoicesFromInput", "typedAsksEnc",
  "typedAsksDec", "mergeTypedAsks", "clearTypedAsks",
  "storeTypedAnswers", "ackTypedAnswers", "fetchTypedAnswers",
], "typed-asks lib inventory/order");

/* Libs are function-only: strict_types up top, and every
   top-level line is a declaration, comment, or closing brace --
   a direct web request defines functions and does nothing else
   (same exposure as bootstrap.php / clock-lib.php). */
for (const [name, src] of [["core", core], ["typed", typed]]) {
  assert.ok(src.startsWith("<?php\ndeclare(strict_types=1);\n"),
    `${name} lib opens with strict_types`);
  for (const line of src.split("\n")) {
    if (!line || /^\s/.test(line)) continue;
    assert.match(line, /^(<\?php$|declare\(|\/\*| \*|function |\}$)/,
      `${name} lib top-level line is declaration-only: ${line}`);
  }
  assert.ok(!/\becho\b|\bheader\(|\bexit\b/.test(src),
    `${name} lib emits nothing and never exits`);
}

/* Action chain order is the original dispatch order. */
const actions = [...endpoint.matchAll(/\$action === '([a-z_]+)'/g)]
  .map((m) => m[1]);
assert.deepStrictEqual(actions, [
  "tenant_setup", "discord_channels", "host_register", "issue", "join_token",
  "assign_facilitator", "assignment_update", "typed_answers_fetch",
  "typed_answers_ack", "typed_answer", "typed_answers",
  "assignment_poll", "director_steer", "private_start",
  "private_stop", "private_start", "private_stop",
  "pairwise_start", "pairwise_stop", "pairwise_start",
  "pairwise_stop", "host_close",
], "action dispatch order unchanged");

/* Load-bearing pins in their new homes: the BYOK audience
   whitelists/caps that silently ate messages when narrowed
   (2026-12-22), and the hardened JWT grant shape. */
for (const audience of ["steward_only", "start_cue", "topic_context",
    "steward_model", "byok_llm_result", "byok_llm_request"]) {
  assert.ok(typed.includes(`'${audience}'`),
    `typed-asks whitelist keeps ${audience}`);
}
assert.match(typed, /\$audience === 'byok_llm_result' \? 3900 : 1000/);
assert.match(typed, /\$audience === 'byok_llm_request' \? 12000 : 2000/);
assert.match(core, /'canPublishSources' => \['microphone'\]/);
assert.match(core, /'canUpdateOwnMetadata' => false/);
assert.match(core, /'canPublishData' => false/);
assert.match(core, /'consent' => \$consent === true/);
assert.match(core, /function storedDisplayName/);
assert.match(core, /aes-256-gcm/);
assert.ok(!core.includes("bindValue(':name', $name"),
  "plaintext display name never bound");
assert.match(core, /function normalizeLivekitUrl/);
assert.match(core, /\/twirp\/livekit\.RoomService\/ListRooms/);
assert.match(endpoint, /verifyLivekitCredentials\(\$url, \$apiKey, \$apiSecret\) === 'bad'/);
assert.match(endpoint, /bad_livekit_credentials/);
assert.match(endpoint, /used_at IS NULL/);
assert.match(endpoint, /capability_spent/);
assert.match(endpoint, /'capability_next' => \$capNext/);

console.log("semantic-voice-token-split: ok");
