"use strict";
/* Semantic split of voice-token.php (2026-12-22 helper split +
   2026-12-27 P4 routed-handler refactor):
   - Core/typed helpers live in voice-token-lib.php &
     voice-typed-asks-lib.php.
   - Schema/migrations, expiry purge, capability claim/mint, and
     shared director normalization live in voice-token-store-lib.php.
   - Action handlers live in three cohesive function-only libs
     (voice-token-session-actions-lib.php,
      voice-token-facilitator-actions-lib.php,
      voice-token-private-actions-lib.php) and return JSON arrays
     (zero echo/header/exit).
   - voice-token.php is a thin front controller: headers/guards,
     schema + purge, body parse, tenant load, explicit
     $VOICE_ACTION_HANDLERS dispatch table, single echo/exit.
   Behavior is executed by php-behavior-harness.test.cjs (which
   copies all libs via HOSTED_API_ALWAYS in helpers/php-harness.cjs). */
const assert = require("node:assert");
const fs = require("node:fs");
const api = "site-tree/public_html/hosted/api/";
const endpoint = fs.readFileSync(api + "voice-token.php", "utf8");
const core = fs.readFileSync(api + "voice-token-lib.php", "utf8");
const typed = fs.readFileSync(api + "voice-typed-asks-lib.php", "utf8");
const store = fs.readFileSync(api + "voice-token-store-lib.php", "utf8");
const sessionActions = fs.readFileSync(
  api + "voice-token-session-actions-lib.php", "utf8");
const facilitatorActions = fs.readFileSync(
  api + "voice-token-facilitator-actions-lib.php", "utf8");
const privateActions = fs.readFileSync(
  api + "voice-token-private-actions-lib.php", "utf8");
const allVoice = [endpoint, core, typed, store, sessionActions,
  facilitatorActions, privateActions].join("\n");

/* Require order: bootstrap, then all six libs, then headers/guards,
   then schema/purge, body parse, tenant load, dispatch table, and
   unknown-action refusal. */
const landmarks = [
  "declare(strict_types=1);",
  "require_once __DIR__ . '/bootstrap.php';",
  "require_once __DIR__ . '/voice-token-lib.php';",
  "require_once __DIR__ . '/voice-typed-asks-lib.php';",
  "require_once __DIR__ . '/voice-token-store-lib.php';",
  "require_once __DIR__ . '/voice-token-session-actions-lib.php';",
  "require_once __DIR__ . '/voice-token-facilitator-actions-lib.php';",
  "require_once __DIR__ . '/voice-token-private-actions-lib.php';",
  "hosted_json_content_type();",
  "hosted_cors_reflected('https://capades.io')",
  "hosted_cors_methods('POST, OPTIONS');",
  "hosted_options_exit(200);",
  "hosted_require_method('POST', ['ok' => false, 'error' => 'POST only']);",
  "$canonicalDataDir",
  "voiceEnsureSchema($db);",
  "$now = time();",
  "voicePurgeExpired($db, $now);",
  "strlen($rawInput) > 16384",
  "$tenants = loadTenants($configPath);",
  "$VOICE_ACTION_HANDLERS = [",
  "vfail(400, 'Unknown action');",
];
let at = -1;
for (const mark of landmarks) {
  const next = endpoint.indexOf(mark);
  assert.ok(next > at, `endpoint landmark in order: ${mark}`);
  at = next;
}

/* The endpoint declares no helpers; the libs declare all helpers
   and handlers cleanly with no duplicates. */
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
assert.deepStrictEqual(declared(store), [
  "voiceEnsureSchema", "voicePurgeExpired",
  "voiceClaimCapability", "voiceMintPersonCapability",
  "voiceNormalizeDirectorRecord",
], "store lib inventory/order");
assert.deepStrictEqual(declared(sessionActions), [
  "voice_action_tenant_setup", "voice_action_discord_channels",
  "voice_action_host_register", "voice_action_issue",
  "voice_action_join_token", "voice_action_host_close",
], "session-actions lib inventory/order");
assert.deepStrictEqual(declared(facilitatorActions), [
  "voice_action_assign_facilitator", "voice_action_assignment_update",
  "voice_action_typed_answers_host", "voice_action_typed_answers_worker",
  "voice_action_assignment_poll", "voice_action_director_steer",
], "facilitator-actions lib inventory/order");
assert.deepStrictEqual(declared(privateActions), [
  "voice_action_private", "voice_action_pairwise",
], "private-actions lib inventory/order");

/* All six libs are function-only: strict_types up top, every
   top-level line is a declaration/comment/closing brace, and
   zero echo/header/exit calls (direct web request does nothing). */
for (const [name, rawSrc] of [
  ["core", core],
  ["typed", typed],
  ["store", store],
  ["session-actions", sessionActions],
  ["facilitator-actions", facilitatorActions],
  ["private-actions", privateActions],
]) {
  const src = rawSrc.replace(/\r\n/g, "\n");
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

/* Dispatch table maps all 18 actions in original order. */
const tableMatch = endpoint.match(
  /\$VOICE_ACTION_HANDLERS = \[([\s\S]*?)\];/);
assert.ok(tableMatch, "$VOICE_ACTION_HANDLERS table present");
const actions = [...tableMatch[1].matchAll(/'([a-z_]+)'\s*=>\s*'(\w+)'/g)]
  .map((m) => m[1]);
assert.deepStrictEqual(actions, [
  "tenant_setup", "discord_channels", "host_register", "issue", "join_token",
  "assign_facilitator", "assignment_update", "typed_answers_fetch",
  "typed_answers_ack", "typed_answer", "typed_answers",
  "assignment_poll", "director_steer", "private_start",
  "private_stop", "pairwise_start", "pairwise_stop", "host_close",
], "action dispatch table completeness and order");

/* Load-bearing pins preserved across the split family. */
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
assert.match(allVoice, /verifyLivekitCredentials\(\$url, \$apiKey, \$apiSecret\) === 'bad'/);
assert.match(allVoice, /bad_livekit_credentials/);
assert.match(allVoice, /used_at IS NULL/);
assert.match(allVoice, /capability_spent/);
assert.match(allVoice, /'capability_next' => \$capNext/);
assert.match(store, /CREATE TABLE IF NOT EXISTS voice_sessions/);
assert.match(store, /ADD COLUMN consent INTEGER NOT NULL DEFAULT 0/);

console.log("semantic-voice-token-split: ok");
