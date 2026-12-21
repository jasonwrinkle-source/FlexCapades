<?php
// Sentinel mailbox (2026-12-19): the app pushes a device-signed profile
// here directly over HTTPS ("Share via Sentinel" — preferred path, no
// manual export/upload), the Discord bot proxies claims/gets/keys from
// Discord, and "Load via Sentinel" claims a QR key in-app. The bot runs
// outbound-only on a VM, so this endpoint is its mailbox; profile bytes
// are only released sealed to a recipient key (claim/load) or under an
// explicit server scope (fetch-discord). Sex-map profiles are refused
// (vanilla law). Store lives in capades-data/, outside public_html.
declare(strict_types=1);
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['error' => 'POST only']); exit; }

$dataDir = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
if (!is_dir($dataDir)) @mkdir($dataDir, 0755, true);
$storeFile = $dataDir . '/discord-profiles.json';

function fail(string $msg, int $code = 400): void {
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg]);
    exit;
}
function b64u(string $bin): string { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function unb64u(string $s): string {
    $s = strtr(trim($s), '-_', '+/');
    $pad = strlen($s) % 4;
    if ($pad) $s .= str_repeat('=', 4 - $pad);
    $out = base64_decode($s, true);
    return $out === false ? '' : $out;
}
function ecPubPem(array $pub): ?string {
    if (!isset($pub['x'], $pub['y'])) return null;
    $x = unb64u((string)$pub['x']); $y = unb64u((string)$pub['y']);
    if (strlen($x) !== 32 || strlen($y) !== 32) return null;
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d03010703420004') . $x . $y;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}
function derInt(string $bin): string {
    $bin = ltrim($bin, "\x00");
    if ($bin === '') $bin = "\x00";
    if (ord($bin[0]) & 0x80) $bin = "\x00" . $bin;
    return "\x02" . chr(strlen($bin)) . $bin;
}
function verifySig(array $pub, string $text, string $sigB64u): bool {
    $pem = ecPubPem($pub);
    if (!$pem) return false;
    $raw = unb64u($sigB64u);
    if (strlen($raw) !== 64) return false;
    $body = derInt(substr($raw, 0, 32)) . derInt(substr($raw, 32, 32));
    $der = "\x30" . chr(strlen($body)) . $body;
    return openssl_verify($text, $der, $pem, OPENSSL_ALGO_SHA256) === 1;
}
function pubFp(?array $pub): string {
    return ($pub && isset($pub['x'], $pub['y'])) ? $pub['x'] . '.' . $pub['y'] : '';
}
function sealProfile(string $profileJson, array $recipientPub, string $skin, string $name): array {
    $eph = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
    if (!$eph) fail('sealing unavailable on server', 500);
    $recipPem = ecPubPem($recipientPub);
    if (!$recipPem) fail('recipient key does not parse');
    $secret = openssl_pkey_derive($recipPem, $eph, 32);
    if ($secret === false || strlen($secret) !== 32) fail('sealing failed', 500);
    $iv = random_bytes(12); $tag = '';
    $ct = openssl_encrypt($profileJson, 'aes-256-gcm', $secret, OPENSSL_RAW_DATA, $iv, $tag);
    if ($ct === false) fail('sealing failed', 500);
    $details = openssl_pkey_get_details($eph);
    return [
        'app' => 'capades-sealed-profile', 'v' => 1, 'skin' => $skin, 'name' => $name,
        'ephemeralPub' => ['x' => b64u($details['ec']['x']), 'y' => b64u($details['ec']['y'])],
        'iv' => b64u($iv), 'ct' => b64u($ct . $tag),
    ];
}

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body) || empty($body['action'])) fail('JSON action required');
$action = (string)$body['action'];
$nowMs = (int)round(microtime(true) * 1000);

/* Refactor Phase 0 (2026-12-21): lock a dedicated lockfile and
   save via temp file + rename, so a crash mid-write cannot
   truncate the live store. */
$fh = fopen($storeFile . '.lock', 'c');
if (!$fh) fail('store unavailable', 500);
flock($fh, LOCK_EX);
$raw = is_file($storeFile) ? file_get_contents($storeFile) : '';
$store = $raw ? json_decode($raw, true) : null;
if (!is_array($store)) $store = ['profiles' => [], 'keys' => [], 'claims' => [], 'revoked' => []];
$save = function () use ($storeFile, &$store) {
    $tmp = $storeFile . '.tmp.' . bin2hex(random_bytes(6));
    if (file_put_contents($tmp, json_encode($store), LOCK_EX) === false
        || !rename($tmp, $storeFile)) {
        if (is_file($tmp)) unlink($tmp);
        fail('store write failed', 500);
    }
};
$done = function (array $out) use ($fh) {
    flock($fh, LOCK_UN); fclose($fh);
    echo json_encode(array_merge(['ok' => true], $out));
    exit;
};

if ($action === 'share') {
    $profileId = (string)($body['profileId'] ?? '');
    $skin = strtolower((string)($body['skin'] ?? ''));
    $skins = array_map(fn($s) => strtolower((string)$s), (array)($body['skins'] ?? [$skin]));
    $scope = ($body['scope'] ?? 'private') === 'server' ? 'server' : 'private';
    $profileJson = (string)($body['profileJson'] ?? '');
    $discordUserId = preg_replace('/\D/', '', (string)($body['discordUserId'] ?? ''));
    $ts = (int)($body['ts'] ?? 0);
    if (!$profileId || !$skin || !$profileJson) fail('profileId, skin, profileJson required');
    if (strlen($profileJson) > 8 * 1024 * 1024) fail('profile too large (8 MB max)');
    foreach ($skins as $s) if (preg_match('/^sex/', $s)) fail('vanilla-law: Sex-map profiles are never shared via Sentinel');
    if (abs($nowMs - $ts) > 10 * 60 * 1000) fail('share signature window expired — retry');
    $signingPub = (array)($body['signingPub'] ?? []);
    $viewUntil = (int)($body['viewUntil'] ?? 0);
    $text = implode('|', ['capades-discord-share-v1', $profileId, $skin, $scope,
        $discordUserId, $ts, hash('sha256', $profileJson), $viewUntil]);
    if (!verifySig($signingPub, $text, (string)($body['sig'] ?? ''))) fail('share signature did not verify', 403);
    $existing = $store['profiles'][$profileId] ?? null;
    $tomb = $store['revoked'][$profileId] ?? null;
    if (!$existing && $tomb && pubFp($tomb['signingPub'] ?? null) !== pubFp($signingPub)) {
        fail('this profile share was revoked from a different device key — authenticate this device first', 403);
    }
    if ($existing && pubFp($existing['signingPub'] ?? null) !== pubFp($signingPub)) {
        fail('this profile is already shared from a different device key — authenticate this device first', 403);
    }
    $store['profiles'][$profileId] = [
        'profileId' => $profileId, 'skin' => $skin, 'skins' => $skins,
        'name' => substr((string)($body['name'] ?? ''), 0, 80), 'scope' => $scope,
        'profileJson' => $profileJson, 'signingPub' => $signingPub,
        'recipientPub' => $body['recipientPub'] ?? null,
        'discordUserId' => $discordUserId,
        'autoUpdate' => !empty($body['autoUpdate']), 'viewUntil' => $viewUntil,
        'updatedAt' => gmdate('c'),
    ];
    unset($store['revoked'][$profileId]);
    $save();
    $done(['shared' => true, 'scope' => $scope, 'skins' => $skins,
        'updatedAt' => $store['profiles'][$profileId]['updatedAt']]);
}

if ($action === 'key') {
    // Register/revoke one QR key. Multiple keys per profile: permanent
    // sync-card keys (reusable, revocable) and temporary phone-display
    // keys (hours, one claim). Pushed by the app as soon as minted;
    // the app queues and retries while Sentinel/the VM is down.
    $keyId = (string)($body['keyId'] ?? '');
    $profileId = (string)($body['profileId'] ?? '');
    $skin = strtolower((string)($body['skin'] ?? ''));
    $mode = ($body['mode'] ?? 'temporary') === 'permanent' ? 'permanent' : 'temporary';
    $exp = (int)($body['exp'] ?? 0);
    $reusable = !empty($body['reusable']) ? '1' : '0';
    $label = substr((string)($body['label'] ?? ''), 0, 60);
    $revoked = !empty($body['revoked']) ? '1' : '0';
    $ts = (int)($body['ts'] ?? 0);
    if (!$keyId || !$profileId || !$skin) fail('keyId, profileId, skin required');
    if (preg_match('/^sex/', $skin)) fail('vanilla-law: Sex-map profiles are never offered on Discord');
    if (abs($nowMs - $ts) > 10 * 60 * 1000) fail('key signature window expired — retry');
    $signingPub = (array)($body['signingPub'] ?? []);
    $text = implode('|', ['capades-qr-key-v1', $keyId, $profileId, $skin, $mode,
        $exp, $reusable, $label, $revoked, $ts]);
    if (!verifySig($signingPub, $text, (string)($body['sig'] ?? ''))) fail('key signature did not verify', 403);
    $profile = $store['profiles'][$profileId] ?? null;
    if ($profile && pubFp($profile['signingPub'] ?? null) !== pubFp($signingPub)) {
        fail('key signing device does not match the shared profile device', 403);
    }
    $cur = $store['keys'][$keyId] ?? ['claims' => 0, 'createdAt' => gmdate('c')];
    $store['keys'][$keyId] = array_merge($cur, [
        'keyId' => $keyId, 'profileId' => $profileId, 'skin' => $skin,
        'name' => substr((string)($body['name'] ?? ''), 0, 80),
        'mode' => $mode, 'exp' => $exp, 'reusable' => $reusable === '1',
        'label' => $label, 'revoked' => $revoked === '1',
        'discordUserId' => $profile['discordUserId'] ?? preg_replace('/\D/', '', (string)($body['discordUserId'] ?? '')),
        'updatedAt' => gmdate('c'),
    ]);
    $save();
    $done(['key' => $store['keys'][$keyId]]);
}

if ($action === 'claim' || $action === 'load') {
    $token = (string)($body['code'] ?? '');
    $offer = json_decode(unb64u($token), true);
    if (!is_array($offer) || ($offer['kind'] ?? '') !== 'capades-profile-offer'
        || empty($offer['profileId']) || empty($offer['skin']) || empty($offer['sig'])) {
        fail('that is not a Capades profile offer code');
    }
    $skin = strtolower((string)$offer['skin']);
    if (preg_match('/^sex/', $skin)) fail('vanilla-law: Sex-map profiles are never offered on Discord');
    if ($nowMs > (int)($offer['exp'] ?? 0)) fail('that QR key has expired — ask for a fresh one');
    $recipientFp = !empty($offer['recipientPub']) ? pubFp($offer['recipientPub']) : '';
    if (!empty($offer['keyId'])) {
        $text = implode('|', ['capades-profile-offer-v2', $skin, $offer['profileId'],
            $offer['ownerDiscordId'] ?? '', $recipientFp, $offer['exp'], $offer['nonce'],
            $offer['keyId'], $offer['mode'] ?? '', !empty($offer['reusable']) ? '1' : '0',
            $offer['label'] ?? '']);
    } else {
        $text = implode('|', ['capades-profile-offer-v1', $skin, $offer['profileId'],
            $offer['ownerDiscordId'] ?? '', $recipientFp, $offer['exp'], $offer['nonce']]);
    }
    if (!verifySig((array)$offer['ownerPub'], $text, (string)$offer['sig'])) {
        fail('profile offer signature did not verify — nothing shared', 403);
    }
    $profile = $store['profiles'][$offer['profileId']] ?? null;
    if ($profile && !empty($profile['viewUntil']) && $nowMs > (int)$profile['viewUntil'])
        fail('that shared profile view window has expired — ask its owner for a fresh share', 403);
    if (!$profile) fail('that profile has not been shared via Sentinel yet — its owner uses Share via Sentinel first', 404);
    if (pubFp($profile['signingPub'] ?? null) !== pubFp((array)$offer['ownerPub'])) {
        fail('that offer was not signed by the shared profile device — nothing shared', 403);
    }
    $keyRec = null;
    if (!empty($offer['keyId'])) {
        $keyRec = $store['keys'][$offer['keyId']] ?? null;
        if (!$keyRec) fail('Sentinel does not know that QR key yet — its owner device may still be retrying the push', 404);
        if (!empty($keyRec['revoked'])) fail('that QR key was revoked by its owner', 403);
        if (empty($keyRec['reusable']) && (int)($keyRec['claims'] ?? 0) >= 1) {
            fail('that QR key was already claimed — ask for a fresh one', 403);
        }
    }
    $recipientPub = $offer['recipientPub'] ?? null;
    $supplied = $body['recipientPub'] ?? null;
    if ($recipientPub && $supplied && pubFp($supplied) !== pubFp($recipientPub)) {
        fail('this offer is key-sealed to a named recipient — only that person can load it', 403);
    }
    if (!$recipientPub) {
        if (!$supplied) fail('add your recipient key so the profile seals to your device');
        $recipientPub = $supplied;
    }
    $sealed = sealProfile($profile['profileJson'], (array)$recipientPub, $skin, $profile['name'] ?? '');
    $store['claims'][] = [
        'profileId' => $offer['profileId'], 'skin' => $skin, 'name' => $profile['name'] ?? '',
        'at' => gmdate('c'), 'via' => !empty($offer['keyId']) ? 'qr-key' : 'offer',
        'keyId' => $offer['keyId'] ?? '', 'label' => $offer['label'] ?? '',
        'discordUserId' => preg_replace('/\D/', '', (string)($body['discordUserId'] ?? '')),
        'recipientFp' => substr(hash('sha256', pubFp((array)$recipientPub)), 0, 12),
    ];
    if (count($store['claims']) > 2000) $store['claims'] = array_slice($store['claims'], -2000);
    if ($keyRec) {
        $store['keys'][$offer['keyId']]['claims'] = (int)($keyRec['claims'] ?? 0) + 1;
        $store['keys'][$offer['keyId']]['lastClaimAt'] = gmdate('c');
    }
    $save();
    $done(['sealed' => $sealed, 'name' => $profile['name'] ?? '', 'skin' => $skin,
        'skins' => $profile['skins'] ?? [$skin],
        'mode' => $offer['mode'] ?? 'temporary', 'label' => $offer['label'] ?? '']);
}

if ($action === 'fetch-discord') {
    // Sentinel /profile get fallback for app-shared profiles. Only
    // server-scope profiles leave this way; private ones need a QR key.
    $discordUserId = preg_replace('/\D/', '', (string)($body['discordUserId'] ?? ''));
    foreach ($store['profiles'] as $p) {
        if (($p['discordUserId'] ?? '') === $discordUserId && $discordUserId !== '') {
            if (($p['scope'] ?? 'private') !== 'server') fail('that profile is private — load it with a QR key', 403);
            if (!empty($p['viewUntil']) && $nowMs > (int)$p['viewUntil'])
                fail('that shared profile view window has expired — ask its owner for a fresh share', 403);
            $store['claims'][] = [
                'profileId' => $p['profileId'], 'skin' => $p['skin'], 'name' => $p['name'] ?? '',
                'at' => gmdate('c'), 'via' => 'discord-get', 'keyId' => '', 'label' => '',
                'discordUserId' => preg_replace('/\D/', '', (string)($body['claimerDiscordUserId'] ?? '')),
                'recipientFp' => '',
            ];
            $save();
            $done(['profileJson' => $p['profileJson'], 'name' => $p['name'] ?? '',
                'skin' => $p['skin'], 'skins' => $p['skins'] ?? [$p['skin']]]);
        }
    }
    fail('no app-shared profile bound to that Discord user', 404);
}

if ($action === 'key-index') {
    // Sentinel tracking: QR-key metadata only — never tokens or profiles.
    $discordUserId = preg_replace('/\D/', '', (string)($body['discordUserId'] ?? ''));
    $keys = [];
    foreach ($store['keys'] as $k) {
        if ($discordUserId !== '' && ($k['discordUserId'] ?? '') !== $discordUserId) continue;
        $keys[] = ['keyId' => $k['keyId'], 'label' => $k['label'] ?? '', 'mode' => $k['mode'],
            'skin' => $k['skin'], 'name' => $k['name'] ?? '', 'exp' => $k['exp'],
            'reusable' => !empty($k['reusable']), 'revoked' => !empty($k['revoked']),
            'claims' => (int)($k['claims'] ?? 0), 'createdAt' => $k['createdAt'] ?? '',
            'lastClaimAt' => $k['lastClaimAt'] ?? null];
    }
    $done(['keys' => $keys]);
}

if ($action === 'revoke-share' || $action === 'claims') {
    // Owner-only, device-signed: revoke the whole Discord share
    // (Sentinel deletes its copy and revokes every QR key; copies
    // already loaded cannot be clawed back), or list who got copies.
    $profileId = (string)($body['profileId'] ?? '');
    $ts = (int)($body['ts'] ?? 0);
    if (!$profileId) fail('profileId required');
    if (abs($nowMs - $ts) > 10 * 60 * 1000) fail('signature window expired — retry');
    $signingPub = (array)($body['signingPub'] ?? []);
    $text = implode('|', ['capades-' . $action . '-v1', $profileId, $ts]);
    if (!verifySig($signingPub, $text, (string)($body['sig'] ?? ''))) fail('signature did not verify', 403);
    $owner = $store['profiles'][$profileId] ?? $store['revoked'][$profileId] ?? null;
    if (!$owner) fail('that profile has not been shared to Discord', 404);
    if (pubFp($owner['signingPub'] ?? null) !== pubFp($signingPub)) {
        fail('only the device that shared this profile can do that', 403);
    }
    if ($action === 'claims') {
        $mine = array_values(array_filter($store['claims'] ?? [],
            fn($c) => ($c['profileId'] ?? '') === $profileId));
        $done(['claims' => array_slice(array_reverse($mine), 0, 200),
            'revoked' => isset($store['revoked'][$profileId])]);
    }
    $store['revoked'][$profileId] = [
        'profileId' => $profileId, 'signingPub' => $signingPub,
        'name' => $owner['name'] ?? '', 'revokedAt' => gmdate('c'),
    ];
    unset($store['profiles'][$profileId]);
    $revokedKeys = 0;
    foreach ($store['keys'] as $kid => $k) {
        if (($k['profileId'] ?? '') === $profileId && empty($k['revoked'])) {
            $store['keys'][$kid]['revoked'] = true; $revokedKeys++;
        }
    }
    $save();
    $done(['revoked' => true, 'revokedKeys' => $revokedKeys]);
}

if ($action === 'claims-discord') {
    // Sentinel /profile claims: copies of profiles bound to this
    // Discord user (metadata only, newest first).
    $discordUserId = preg_replace('/\D/', '', (string)($body['discordUserId'] ?? ''));
    $mine = [];
    foreach ($store['profiles'] as $p) {
        if ($discordUserId !== '' && ($p['discordUserId'] ?? '') === $discordUserId)
            $mine[$p['profileId']] = true;
    }
    $claims = array_values(array_filter($store['claims'] ?? [],
        fn($c) => isset($mine[$c['profileId'] ?? ''])));
    $done(['claims' => array_slice(array_reverse($claims), 0, 50)]);
}

if ($action === 'status') {
    $profileId = (string)($body['profileId'] ?? '');
    $p = $store['profiles'][$profileId] ?? null;
    $keyCount = 0;
    foreach ($store['keys'] as $k) if (($k['profileId'] ?? '') === $profileId && empty($k['revoked'])) $keyCount++;
    $done(['shared' => (bool)$p, 'scope' => $p['scope'] ?? null,
        'updatedAt' => $p['updatedAt'] ?? null, 'activeKeys' => $keyCount]);
}

fail('unknown action');
