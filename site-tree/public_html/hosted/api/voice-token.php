<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * Capades voice lane token service (LiveKit + Discord backup).
 *
 * Thin front controller (P4 refactor, 2026-12-27): enforces HTTP
 * headers/CORS/method/body bounds, opens voice_lane.db, runs
 * canonical schema/migrations + expiry purge via
 * voice-token-store-lib.php, loads tenant config, and dispatches
 * each action through $VOICE_ACTION_HANDLERS to pure handler
 * functions returning a JSON response array (or failing via vfail).
 *
 * Modules:
 *  - voice-token-lib.php                  Core crypto/JWT/gates/Discord catalog
 *  - voice-typed-asks-lib.php             MCP bind, typed asks/answers, voices/topic
 *  - voice-token-store-lib.php            Schema, migrations, expiry purge, director/cap helpers
 *  - voice-token-session-actions-lib.php  tenant_setup, discord_channels, host_register, issue, join_token, host_close
 *  - voice-token-facilitator-actions-lib.php assign_facilitator, assignment_update, typed_answers_*, assignment_poll, director_steer
 *  - voice-token-private-actions-lib.php  private_start/stop, pairwise_start/stop
 */
require_once __DIR__ . '/voice-token-lib.php';
require_once __DIR__ . '/voice-typed-asks-lib.php';
require_once __DIR__ . '/voice-token-store-lib.php';
require_once __DIR__ . '/voice-token-session-actions-lib.php';
require_once __DIR__ . '/voice-token-facilitator-actions-lib.php';
require_once __DIR__ . '/voice-token-private-actions-lib.php';

hosted_json_content_type();
$reqOrigin = hosted_cors_reflected('https://capades.io');
hosted_cors_methods('POST, OPTIONS');
hosted_options_exit(200);
hosted_require_method('POST', ['ok' => false, 'error' => 'POST only']);

$canonicalDataDir = dirname(dirname(dirname(__DIR__))) . '/capades-data';
$legacyDataDir = hosted_capades_data_dir();
$dataDir = $canonicalDataDir;
$configPath = $dataDir . '/voice-tenants.json';
if (!is_readable($configPath) && is_readable($legacyDataDir . '/voice-tenants.json')) {
    $dataDir = $legacyDataDir;
    $configPath = $dataDir . '/voice-tenants.json';
}
hosted_ensure_dir($dataDir, 0700);
$db = hosted_sqlite_open($dataDir . '/voice_lane.db', null, 5000);
voiceEnsureSchema($db);
$now = time();
voicePurgeExpired($db, $now);

$rawInput = file_get_contents('php://input');
if (!is_string($rawInput) || strlen($rawInput) > 16384) {
    vfail(413, 'Request too large');
}
$input = json_decode($rawInput, true);
if (!is_array($input)) vfail(400, 'JSON body required');
$action = is_string($input['action'] ?? null) ? $input['action'] : '';

$tenants = loadTenants($configPath);

$VOICE_ACTION_HANDLERS = [
    'tenant_setup'        => 'voice_action_tenant_setup',
    'discord_channels'    => 'voice_action_discord_channels',
    'host_register'       => 'voice_action_host_register',
    'issue'               => 'voice_action_issue',
    'join_token'          => 'voice_action_join_token',
    'assign_facilitator'  => 'voice_action_assign_facilitator',
    'assignment_update'   => 'voice_action_assignment_update',
    'typed_answers_fetch' => 'voice_action_typed_answers_host',
    'typed_answers_ack'   => 'voice_action_typed_answers_host',
    'typed_answer'        => 'voice_action_typed_answers_worker',
    'typed_answers'       => 'voice_action_typed_answers_worker',
    'assignment_poll'     => 'voice_action_assignment_poll',
    'director_steer'      => 'voice_action_director_steer',
    'private_start'       => 'voice_action_private',
    'private_stop'        => 'voice_action_private',
    'pairwise_start'      => 'voice_action_pairwise',
    'pairwise_stop'       => 'voice_action_pairwise',
    'host_close'          => 'voice_action_host_close',
];

$handler = $VOICE_ACTION_HANDLERS[$action] ?? null;
if ($handler === null) {
    vfail(400, 'Unknown action');
}

$ctx = [
    'db'         => $db,
    'input'      => $input,
    'action'     => $action,
    'now'        => $now,
    'dataDir'    => $dataDir,
    'configPath' => $configPath,
    'tenants'    => $tenants,
    'reqOrigin'  => $reqOrigin,
];

$result = $handler($ctx);
echo json_encode($result);
exit;
