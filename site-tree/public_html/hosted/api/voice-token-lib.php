<?php
declare(strict_types=1);
/* Voice-token core helpers (verbatim split from voice-token.php,
 * 2026-12-22; maintainability only, zero behavior change). Tenant
 * config/crypto, LiveKit JWT minting, host-session lookup, worker
 * auth, scope/skin gates, seat-consent and assignment-capability
 * helpers for the voice-token.php endpoint, in their original
 * relative order. Function declarations only -- no top-level
 * statements, no output -- the same shape as bootstrap.php and
 * clock-lib.php beside it, so a direct web request to this file
 * defines functions and does nothing else. strict_types matches
 * the endpoint file these bodies came from, so call coercion
 * inside them is unchanged. The one top-level statement that sat
 * between these helpers, $tenants = loadTenants($configPath),
 * stayed in voice-token.php at its original point in the flow. */

function vfail($code, $msg, $extra = []) { hosted_fail($code, $msg, $extra); }
function vId($v, $max = 80) {
    return hosted_id_matches($v, '/^[A-Za-z0-9_.:-]{1,' . $max . '}$/');
}
/* (string) cast: json_encode can return false, which weak typing
   coerced to '' here before strict_types. */
function vB64u($bin) { return hosted_b64u((string)$bin); }
function vHash($s) { return hash('sha256', (string)$s); }
/* Millisecond stamp for assignment updates (2026-12-23):
   updated_at is integer seconds and the workers poll every
   200ms-1s, so a host assignment_update landing in the same
   second as the previous poll compared equal to the poll
   cursor and stayed invisible until a later-second update --
   BYOK partials and the result arrived together at generation
   end instead of streaming. Every writer that bumps
   updated_at also stamps updated_ms; assignment_poll cursors
   on it (since_ms / server_time_ms). */
function nowMs() { return (int)round(microtime(true) * 1000); }

function loadTenants($configPath) {
    if (!is_readable($configPath)) return [];
    $tenants = json_decode((string)file_get_contents($configPath), true);
    if (!is_array($tenants)) {
        vfail(503, 'Voice configuration is unreadable.',
            ['code' => 'voice_not_configured']);
    }
    return $tenants;
}

function tenantForKey($tenants, $key) {
    if (!is_string($key) || strlen($key) < 16) return null;
    foreach ($tenants as $name => $t) {
        if (!is_array($t) || empty($t['tenant_key_hash'])) continue;
        if (hash_equals((string)$t['tenant_key_hash'], vHash($key))) {
            return [$name, $t];
        }
    }
    return null;
}
function voiceMasterKey($dataDir, $create = false) {
    $path = $dataDir . '/voice-master.key';
    if (is_readable($path)) {
        $key = base64_decode(trim((string)file_get_contents($path)), true);
        return (is_string($key) && strlen($key) === 32) ? $key : null;
    }
    if (!$create) return null;
    $key = random_bytes(32);
    if (file_put_contents($path, base64_encode($key) . "\n", LOCK_EX) === false) {
        return null;
    }
    chmod($path, 0600);
    return $key;
}
function encryptVoiceSecret($dataDir, $secret) {
    $key = voiceMasterKey($dataDir, true);
    if ($key === null || !function_exists('openssl_encrypt')) return null;
    $iv = random_bytes(12); $tag = '';
    $ct = openssl_encrypt($secret, 'aes-256-gcm', $key,
        OPENSSL_RAW_DATA, $iv, $tag, 'capades-voice-v1', 16);
    if ($ct === false) return null;
    return ['v' => 1, 'alg' => 'aes-256-gcm',
        'iv' => base64_encode($iv), 'tag' => base64_encode($tag),
        'ct' => base64_encode($ct)];
}
function decryptVoiceSecret($dataDir, $enc) {
    if (!is_array($enc) || ($enc['alg'] ?? '') !== 'aes-256-gcm') return null;
    $key = voiceMasterKey($dataDir, false);
    if ($key === null || !function_exists('openssl_decrypt')) return null;
    $iv = base64_decode((string)($enc['iv'] ?? ''), true);
    $tag = base64_decode((string)($enc['tag'] ?? ''), true);
    $ct = base64_decode((string)($enc['ct'] ?? ''), true);
    if ($iv === false || $tag === false || $ct === false) return null;
    $plain = openssl_decrypt($ct, 'aes-256-gcm', $key,
        OPENSSL_RAW_DATA, $iv, $tag, 'capades-voice-v1');
    return is_string($plain) ? $plain : null;
}
function storedDisplayName($dataDir, $name) {
    // Display names are encrypted at rest (AES-256-GCM, server
    // master key); the capabilities table never holds plaintext.
    $enc = encryptVoiceSecret($dataDir, $name);
    return $enc === null ? null : json_encode($enc);
}
function readDisplayName($dataDir, $stored) {
    $enc = json_decode((string)$stored, true);
    if (is_array($enc) && ($enc['alg'] ?? '') === 'aes-256-gcm') {
        $plain = decryptVoiceSecret($dataDir, $enc);
        return ($plain === null || $plain === '') ? 'a participant' : $plain;
    }
    // Legacy plaintext rows issued before hardening; they expire
    // with their capability and are never written again.
    $name = trim((string)$stored);
    return $name === '' ? 'a participant' : $name;
}
function tenantLivekitSecret($t, $dataDir) {
    if (!is_array($t)) return '';
    if (!empty($t['livekit_api_secret'])) {
        return (string)$t['livekit_api_secret'];
    }
    $enc = $t['livekit_api_secret_enc'] ?? null;
    if (!is_array($enc) || ($enc['alg'] ?? '') !== 'aes-256-gcm') return '';
    $key = voiceMasterKey($dataDir, false);
    if ($key === null || !function_exists('openssl_decrypt')) return '';
    $iv = base64_decode((string)($enc['iv'] ?? ''), true);
    $tag = base64_decode((string)($enc['tag'] ?? ''), true);
    $ct = base64_decode((string)($enc['ct'] ?? ''), true);
    if ($iv === false || $tag === false || $ct === false) return '';
    $plain = openssl_decrypt($ct, 'aes-256-gcm', $key,
        OPENSSL_RAW_DATA, $iv, $tag, 'capades-voice-v1');
    return is_string($plain) ? $plain : '';
}
function tenantConfigReady($t, $dataDir) {
    if (!is_array($t)) return false;
    $hash = (string)($t['tenant_key_hash'] ?? '');
    $url = (string)($t['livekit_url'] ?? '');
    $key = (string)($t['livekit_api_key'] ?? '');
    $secret = tenantLivekitSecret($t, $dataDir);
    return preg_match('/^[a-f0-9]{64}$/', $hash)
        && preg_match('#^wss://[^\s/]+(?:/[^\s]*)?$#', $url)
        && stripos($url, 'REPLACE') === false
        && stripos($url, 'example.invalid') === false
        && strlen($key) >= 8 && stripos($key, 'REPLACE') === false
        && strlen($secret) >= 16 && stripos($secret, 'REPLACE') === false;
}
/* Discord-only host session virtual tenant (2026-12-26): switching
   or starting a vanilla room on Discord voice does not use LiveKit
   and must not require a LiveKit tenant key. This virtual tenant is
   accepted ONLY for Discord/Local facilitator assignment actions and
   never passes tenantConfigReady() for LiveKit issue/join_token. */
function discordVirtualTenant() {
    return [
        'discord_only' => true,
        'max_participants' => 200,
        'session_ttl_seconds' => 21600,
        'capability_ttl_seconds' => 900,
        'token_ttl_seconds' => 3600,
    ];
}
function sessionTenantFor($tenants, $tenantName) {
    if ($tenantName === '__discord__') return discordVirtualTenant();
    return isset($tenants[$tenantName]) && is_array($tenants[$tenantName])
        ? $tenants[$tenantName] : null;
}
/* LiveKit setup validation (Jason, 2026-12-22): a pasted
   project URL may carry the signaling /rtc path or a trailing
   slash; room.connect appends its own path, so storing either
   verbatim makes every bridge join die with an opaque
   websocket signal error. Normalize to the project origin and
   reject any other path. */
function normalizeLivekitUrl($url) {
    $parts = parse_url((string)$url);
    if (!is_array($parts) || ($parts['scheme'] ?? '') !== 'wss'
        || empty($parts['host'])) return null;
    $path = (string)($parts['path'] ?? '');
    if ($path !== '' && $path !== '/'
        && $path !== '/rtc' && $path !== '/rtc/') return null;
    $port = isset($parts['port']) ? ':' . intval($parts['port']) : '';
    return 'wss://' . strtolower((string)$parts['host']) . $port;
}
/* Prove the API key/secret pair belongs to the LiveKit project
   before tenant_setup saves it. A mismatched pair used to save
   cleanly, Enable voice looked fine, and only the facilitator
   bridge's websocket handshake failed. Only LiveKit Cloud hosts
   are probed (no server request to an arbitrary supplied host);
   a definitive 401/403 rejects the setup, while an unreachable
   probe does not block a possibly-valid self-hosted project. */
function verifyLivekitCredentials($url, $apiKey, $apiSecret) {
    $parts = parse_url((string)$url);
    $host = strtolower((string)($parts['host'] ?? ''));
    if (!preg_match('/^[a-z0-9-]+\.livekit\.cloud$/', $host)) {
        return 'unreachable';
    }
    $header = vB64u(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $claims = ['iss' => (string)$apiKey, 'nbf' => time() - 10,
        'exp' => time() + 300, 'video' => ['roomList' => true]];
    $body = vB64u(json_encode($claims));
    $token = $header . '.' . $body . '.' .
        vB64u(hash_hmac('sha256', $header . '.' . $body,
            (string)$apiSecret, true));
    $port = isset($parts['port']) ? ':' . intval($parts['port']) : '';
    $ctx = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 5,
        'ignore_errors' => true, 'follow_location' => 0,
        'header' => "Authorization: Bearer " . $token . "\r\n" .
            "Content-Type: application/json\r\n",
        'content' => '{}',
    ]]);
    $res = @file_get_contents('https://' . $host . $port .
        '/twirp/livekit.RoomService/ListRooms', false, $ctx);
    if ($res === false || empty($http_response_header[0])) {
        return 'unreachable';
    }
    if (preg_match('#^HTTP/\S+ 200\b#', $http_response_header[0])) {
        return 'ok';
    }
    if (preg_match('#^HTTP/\S+ (401|403)\b#',
            $http_response_header[0])) {
        return 'bad';
    }
    return 'unreachable';
}
function livekitJwt($tenant, $secret, $roomName, $identity, $displayName, $ttl, $maxParticipants, $consent = false, $kind = 'person', $scope = 'whole', $veiled = false, $dispatchSteward = false) {
    $header = vB64u(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $claims = [
        'iss' => (string)$tenant['livekit_api_key'],
        'sub' => $identity,
        'name' => $displayName,
        'nbf' => time() - 10,
        'exp' => time() + $ttl,
        'video' => [
            'roomJoin' => true,
            'room' => $roomName,
            'canPublish' => true,
            'canPublishSources' => ['microphone'],
            'canSubscribe' => true,
            'canPublishData' => false,
            'canUpdateOwnMetadata' => false,
        ],
        'metadata' => json_encode(['capades' => true,
            'max_participants' => $maxParticipants,
            'consent' => $consent === true,
            'veiled' => $veiled === true,
            'kind' => $kind, 'scope' => $scope,
            'private' => isPrivateScope((string)$scope)]),
    ];
    /* Wake Steward on room entry (Jason, 2026-12-21 23:54):
       the polling container sleeps in Scheduling and direct
       voice / Steward-alone text got dead air. Person and
       facilitator-bridge tokens explicitly dispatch the
       capades-steward agent; the worker's own agent token
       never re-dispatches itself. */
    if ($dispatchSteward) {
        $claims['roomConfig'] = ['agents' => [
            ['agentName' => 'capades-steward']]];
    }
    $body = vB64u(json_encode($claims));
    $sig = vB64u(hash_hmac('sha256', $header . '.' . $body,
        $secret, true));
    return $header . '.' . $body . '.' . $sig;
}

function sessionFor($db, $input) {
    $sid = $input['session_id'] ?? ''; $secret = $input['host_secret'] ?? '';
    if (!vId($sid, 64) || !is_string($secret)) return null;
    $stmt = $db->prepare('SELECT * FROM voice_sessions WHERE session_id = :id');
    $stmt->bindValue(':id', $sid, SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row || !hash_equals((string)$row['secret_hash'], vHash($secret))) return null;
    return $row;
}

function workerAuthorized($dataDir, $input) {
    // Worker key hash lives in private voice-worker.json beside
    // tenant config ({"worker_key_hash":"<sha256 hex>"}); the key
    // itself is worker-env only, never repo/chat. No file = feed
    // closed, assignments simply stay pending.
    $path = $dataDir . '/voice-worker.json';
    if (!is_readable($path)) return false;
    $cfg = json_decode((string)file_get_contents($path), true);
    $hash = is_array($cfg) ? (string)($cfg['worker_key_hash'] ?? '') : '';
    $key = $input['worker_key'] ?? '';
    return $hash !== '' && is_string($key) && strlen($key) >= 20
        && hash_equals($hash, vHash($key));
}
/* Facilitator transport routing (Jason, 2026-12-22: LiveKit
   minutes exhausted, Discord backup ordered). An assignment
   rides exactly one transport — 'livekit' (default, every
   legacy row) or 'discord' — and a worker poll claims only
   rows matching its worker_kind, so the two workers can never
   both take the same room. Absent field = default; a present
   but unknown value is refused, never silently rerouted. */
function cleanVoiceTransport($input, $field, $default) {
    if (!is_array($input) || !array_key_exists($field, $input)
            || $input[$field] === null || $input[$field] === '') {
        return $default;
    }
    $v = strtolower(trim((string)$input[$field]));
    if ($v !== 'livekit' && $v !== 'discord'
            && $v !== 'local') {
        vfail(400, 'Unknown voice transport.',
            ['code' => 'bad_transport']);
    }
    return $v;
}
function assignmentTransport($row) {
    $v = strtolower(trim((string)($row['transport'] ?? '')));
    return $v === 'discord' || $v === 'local'
        ? $v : 'livekit';
}
function cleanSeatConsent($seats) {
    // Group-voice facilitator hearing is inherent; the host
    // record carries it per seat. Names ride only as given
    // (host already veils Veiled seats to anonymous).
    $out = [];
    foreach ((array)$seats as $seat) {
        if (!is_array($seat) || !vId($seat['id'] ?? '')) continue;
        $veiled = (($seat['veiled'] ?? false) === true);
        $out['seat-' . $seat['id']] = [
            'consentGranted' =>
                (($seat['consentGranted'] ?? false) === true),
            'name' => substr(trim((string)($seat['name'] ?? '')), 0, 60),
            'veiled' => $veiled];
    }
    return $out;
}
function validVoiceScope($scope) {
    return $scope === 'whole'
        || preg_match('/^group-[A-Za-z0-9_.:-]{1,40}$/', (string)$scope)
        || preg_match('/^private-[A-Za-z0-9_.:-]{1,64}$/', (string)$scope)
        || preg_match('/^pair-[a-f0-9]{32}$/', (string)$scope);
}
function isPrivateScope($scope) {
    return is_string($scope) && str_starts_with($scope, 'private-');
}
function isPairScope($scope) {
    return is_string($scope)
        && preg_match('/^pair-[a-f0-9]{32}$/', $scope) === 1;
}
function isValidSkinId($skin) {
    return is_string($skin)
        && preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', $skin) === 1;
}
function isVanillaSkin($skin) {
    return isValidSkinId($skin)
        && !preg_match('/(^|[-_])(sex|kink|fetish|erotic|adult|nsfw|porn)/', $skin)
        && $skin !== 'sexcapades' && $skin !== 'sex';
}
function vanillaSkinOrFail($skin) {
    if (!isVanillaSkin($skin)) {
        vfail(403, 'Sage voice is not available for this map.',
            ['code' => 'vanilla_law_refused']);
    }
}
/* Discord room picker & 18+ NSFW channel gate (Jason 2026-12-26):
   The local Discord bot syncs its live guild voice/stage channels
   into voice_discord_channels on assignment_poll. Vanilla maps may
   only use non-18+ (nsfw=0) channels (default: General); adult
   maps (e.g. sexcapades) may ONLY use Discord transport and ONLY a
   verified 18+ (nsfw=1) channel (default: nsfw-voice). LiveKit and
   private voice remain strictly vanilla-only. */
function cleanDiscordChannelId($v) {
    if (!is_string($v) && !is_int($v)) return null;
    $s = trim((string)$v);
    return preg_match('/^[0-9]{15,24}$/', $s) ? $s : null;
}
function syncDiscordChannels($db, $channels, $now) {
    if (!is_array($channels)) return 0;
    $kept = [];
    foreach (array_slice($channels, 0, 100) as $ch) {
        if (!is_array($ch)) continue;
        $cid = cleanDiscordChannelId($ch['id'] ?? $ch['channel_id'] ?? null);
        $chName = substr(trim((string)($ch['name'] ?? '')), 0, 100);
        if ($cid === null || $chName === '') continue;
        $gid = cleanDiscordChannelId($ch['guild_id'] ?? null) ?? '';
        $gname = substr(trim((string)($ch['guild_name'] ?? '')), 0, 100);
        $kind = strtolower(trim((string)($ch['kind'] ?? 'voice'))) === 'stage'
            ? 'stage' : 'voice';
        $nsfw = !empty($ch['nsfw']) ? 1 : 0;
        $pos = intval($ch['position'] ?? 0);
        $cat = substr(trim((string)($ch['category'] ?? '')), 0, 100);
        $isDef = (!empty($ch['default']) || !empty($ch['is_default'])) ? 1 : 0;
        $stmt = $db->prepare('INSERT INTO voice_discord_channels
            (channel_id, guild_id, guild_name, name, kind, nsfw,
             position, category, is_default, updated_at)
            VALUES (:cid, :gid, :gname, :chname, :kind, :nsfw,
             :pos, :cat, :isdef, :now)
            ON CONFLICT(channel_id) DO UPDATE SET
            guild_id = excluded.guild_id,
            guild_name = excluded.guild_name,
            name = excluded.name,
            kind = excluded.kind,
            nsfw = excluded.nsfw,
            position = excluded.position,
            category = excluded.category,
            is_default = excluded.is_default,
            updated_at = excluded.updated_at');
        $stmt->bindValue(':cid', $cid, SQLITE3_TEXT);
        $stmt->bindValue(':gid', $gid, SQLITE3_TEXT);
        $stmt->bindValue(':gname', $gname, SQLITE3_TEXT);
        $stmt->bindValue(':chname', $chName, SQLITE3_TEXT);
        $stmt->bindValue(':kind', $kind, SQLITE3_TEXT);
        $stmt->bindValue(':nsfw', $nsfw, SQLITE3_INTEGER);
        $stmt->bindValue(':pos', $pos, SQLITE3_INTEGER);
        $stmt->bindValue(':cat', $cat, SQLITE3_TEXT);
        $stmt->bindValue(':isdef', $isDef, SQLITE3_INTEGER);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->execute();
        $kept[] = $cid;
    }
    if (count($kept) > 0) {
        $in = "'" . implode("','", $kept) . "'";
        $db->exec("DELETE FROM voice_discord_channels WHERE channel_id NOT IN ($in)");
    }
    return count($kept);
}
function listDiscordChannels($db, $now) {
    $channels = [];
    $defaultVanillaId = null;
    $fallbackVanillaVoice = null;
    $fallbackVanillaAny = null;
    $defaultNsfwVoice = null;
    $fallbackNsfwAny = null;
    $maxUpdated = 0;
    $res = $db->query('SELECT channel_id, guild_id, guild_name, name,
        kind, nsfw, position, category, is_default, updated_at
        FROM voice_discord_channels
        ORDER BY is_default DESC, position ASC, LOWER(name) ASC');
    while ($res && ($row = $res->fetchArray(SQLITE3_ASSOC))) {
        $nsfw = intval($row['nsfw']) === 1;
        $isDef = intval($row['is_default']) === 1;
        $kind = ($row['kind'] ?? 'voice') === 'stage' ? 'stage' : 'voice';
        $upd = intval($row['updated_at'] ?? 0);
        if ($upd > $maxUpdated) $maxUpdated = $upd;
        $entry = [
            'id' => (string)$row['channel_id'],
            'guild_id' => (string)$row['guild_id'],
            'guild_name' => (string)$row['guild_name'],
            'name' => (string)$row['name'],
            'kind' => $kind,
            'nsfw' => $nsfw,
            'position' => intval($row['position']),
            'category' => (string)$row['category'],
            'default' => $isDef,
        ];
        $channels[] = $entry;
        if (!$nsfw) {
            if ($isDef && $defaultVanillaId === null) $defaultVanillaId = $entry['id'];
            if ($kind === 'voice' && $fallbackVanillaVoice === null) $fallbackVanillaVoice = $entry['id'];
            if ($fallbackVanillaAny === null) $fallbackVanillaAny = $entry['id'];
        } else {
            if ($kind === 'voice' && $defaultNsfwVoice === null) $defaultNsfwVoice = $entry['id'];
            if ($fallbackNsfwAny === null) $fallbackNsfwAny = $entry['id'];
        }
    }
    return [
        'channels' => $channels,
        'default_vanilla_id' => $defaultVanillaId ?? $fallbackVanillaVoice ?? $fallbackVanillaAny,
        'default_nsfw_id' => $defaultNsfwVoice ?? $fallbackNsfwAny,
        'worker_fresh' => ($maxUpdated > 0 && $maxUpdated >= $now - 300),
    ];
}
function resolveDiscordChannelForSkin($db, $skin, $requestedId, $now) {
    $skin = strtolower(trim((string)$skin));
    if (!isValidSkinId($skin)) {
        vanillaSkinOrFail($skin);
    }
    $catalog = listDiscordChannels($db, $now);
    $byId = [];
    foreach ($catalog['channels'] as $ch) {
        $byId[$ch['id']] = $ch;
    }
    if (isVanillaSkin($skin)) {
        if ($requestedId !== null) {
            if (isset($byId[$requestedId])) {
                if ($byId[$requestedId]['nsfw'] === true) {
                    vfail(403, 'Vanilla maps cannot use an 18+ Discord channel.',
                        ['code' => 'discord_vanilla_channel_required']);
                }
                return $requestedId;
            }
            if (count($byId) > 0) {
                vfail(400, 'Selected Discord voice channel is not available.',
                    ['code' => 'discord_channel_not_found']);
            }
            return $requestedId;
        }
        return $catalog['default_vanilla_id'];
    }
    if ($requestedId !== null) {
        if (!isset($byId[$requestedId]) || $byId[$requestedId]['nsfw'] !== true) {
            vfail(403, 'Adult maps can only use an 18+ (age-restricted) Discord voice channel.',
                ['code' => 'vanilla_law_refused',
                 'reason' => 'discord_nsfw_channel_required']);
        }
        return $requestedId;
    }
    if ($catalog['default_nsfw_id'] !== null) {
        return $catalog['default_nsfw_id'];
    }
    vfail(403, 'Facilitator voice on adult maps requires an 18+ (age-restricted) Discord voice channel.',
        ['code' => 'vanilla_law_refused',
         'reason' => 'discord_nsfw_channel_unavailable']);
}
/* Record host-authenticated room gate state. $cleanSeats is
   cleanSeatConsent() output keyed seat-<id>. A transition to
   Veiled, or to a non-vanilla skin, cancels any live private
   assignment it disqualifies — the gate is not start-only. */
function recordVoiceGate($db, $sessionId, $skin, $cleanSeats, $now) {
    $skin = strtolower(trim((string)$skin));
    if (preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', $skin)) {
        $stmt = $db->prepare('UPDATE voice_sessions SET skin = :skin
            WHERE session_id = :sid');
        $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
        $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
        $stmt->execute();
        if (!isVanillaSkin($skin)) {
            $stmt = $db->prepare("UPDATE voice_assignments
                SET status = 'cancelled', updated_at = :now,
                updated_ms = :nowms
                WHERE session_id = :sid AND scope LIKE 'private-%'
                AND status IN ('pending','claimed')");
            $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
            $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
            $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
            $stmt->execute();
        }
    }
    foreach ((array)$cleanSeats as $key => $rec) {
        if (!str_starts_with((string)$key, 'seat-')) continue;
        $seat = substr((string)$key, 5);
        if (!vId($seat)) continue;
        $veiled = (($rec['veiled'] ?? false) === true) ? 1 : 0;
        $stmt = $db->prepare('INSERT INTO voice_seat_state
            (session_id, seat, veiled, updated_at)
            VALUES (:sid, :seat, :veiled, :now)
            ON CONFLICT(session_id, seat) DO UPDATE SET
            veiled = excluded.veiled, updated_at = excluded.updated_at');
        $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
        $stmt->bindValue(':seat', $seat, SQLITE3_TEXT);
        $stmt->bindValue(':veiled', $veiled, SQLITE3_INTEGER);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->execute();
        if ($veiled === 1) {
            $stmt = $db->prepare("UPDATE voice_assignments
                SET status = 'cancelled', updated_at = :now,
                updated_ms = :nowms
                WHERE session_id = :sid AND scope = :scope
                AND status IN ('pending','claimed')");
            $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
            $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
            $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
            $stmt->bindValue(':scope', 'private-' . $seat, SQLITE3_TEXT);
            $stmt->execute();
        }
    }
}
/* Derive the private-voice gate from server records only:
   session skin + seat Veil state, both host-authenticated.
   Unknown state fails closed. Returns the server skin. */
function privateGateSkinOrFail($db, $sessionId, $seat, $sessionSkin, $allowVeiled = false) {
    $stmt = $db->prepare('SELECT veiled FROM voice_seat_state
        WHERE session_id = :sid AND seat = :seat');
    $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':seat', $seat, SQLITE3_TEXT);
    $rec = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    $skin = strtolower(trim((string)$sessionSkin));
    if (!$rec || $skin === '') {
        vfail(403, 'Private voice gate state is not established for this seat.',
            ['code' => 'private_gate_unknown']);
    }
    if (!$allowVeiled && intval($rec['veiled']) === 1) {
        vfail(403, 'Private voice needs an unveiled seat.',
            ['code' => 'private_veiled_refused']);
    }
    vanillaSkinOrFail($skin);
    return $skin;
}

/* Mint a fresh agent capability for an assignment; returns the
   encrypted-at-rest JSON or null. The plaintext is delivered
   only to the authenticated worker on claim. */
function mintAgentCapability($db, $dataDir, $sessionId, $scope,
        $tenant, $now) {
    $capTtl = max(120, min(3600,
        intval($tenant['capability_ttl_seconds'] ?? 900)));
    $cap = vB64u(random_bytes(32));
    $storedName = storedDisplayName($dataDir, 'Sage');
    $enc = encryptVoiceSecret($dataDir, $cap);
    if ($storedName === null || $enc === null) return null;
    $stmt = $db->prepare('INSERT INTO voice_capabilities
        (cap_hash, session_id, seat, scope, kind, display_name,
         consent, veiled, expires_at)
        VALUES (:hash, :sid, :seat, :scope, :kind, :name, 0, 0,
         :exp)');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':seat', 'agent-' . $scope, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':kind', 'agent', SQLITE3_TEXT);
    $stmt->bindValue(':name', $storedName, SQLITE3_TEXT);
    $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
    $stmt->execute();
    return json_encode($enc);
}
/* Send a claimed-but-not-running assignment back to pending
   with a FRESH agent capability (the old one may be spent or
   rotated away by a dead worker) and a fresh expiry window.
   $row needs assignment_id/session_id/scope/expires_at and
   session_expires. Returns true when re-pended. */
function rependAssignment($db, $dataDir, $row, $tenant, $now) {
    if (!is_array($tenant)) return false;
    $enc = mintAgentCapability($db, $dataDir,
        $row['session_id'], $row['scope'], $tenant, $now);
    if ($enc === null) return false;
    $window = isPrivateScope((string)$row['scope']) ? 600 : 900;
    $exp = max(intval($row['expires_at']),
        min(intval($row['session_expires'] ?? $now + $window),
            $now + $window));
    $stmt = $db->prepare("UPDATE voice_assignments
        SET status = 'pending', worker_id = NULL,
        claimed_at = NULL, joined_at = NULL,
        agent_cap_enc = :cap, updated_at = :now,
        updated_ms = :nowms, expires_at = :exp
        WHERE assignment_id = :id AND status = 'claimed'");
    $stmt->bindValue(':cap', $enc, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $exp, SQLITE3_INTEGER);
    $stmt->bindValue(':id', $row['assignment_id'], SQLITE3_TEXT);
    $stmt->execute();
    return $db->changes() === 1;
}
/* A claimed row is stranded when no worker reported it
   running within the lease window. joined_at is a heartbeat
   (every poll running-report re-stamps it), so a joined row
   whose heartbeat is stale is a dead worker, not a live one
   (Jason, 2026-12-21 23:54: joined once, container slept,
   assignment stranded claimed forever, Steward dead air).
   Legacy rows (no claimed_at) age from creation. */
function assignmentStranded($row, $now) {
    if (($row['status'] ?? '') !== 'claimed') return false;
    if (!empty($row['joined_at']))
        return intval($row['joined_at']) < $now - 90;
    $since = !empty($row['claimed_at'])
        ? intval($row['claimed_at'])
        : intval($row['created_at'] ?? $now);
    return $since < $now - 90;
}
