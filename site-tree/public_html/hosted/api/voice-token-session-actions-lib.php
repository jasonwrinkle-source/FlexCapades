<?php
declare(strict_types=1);
/* Voice-token session, tenant, Discord catalog, and token-minting
 * action handlers (P4 refactor, 2026-12-27). Function declarations
 * only -- no top-level statements, no direct output. Each handler
 * receives the normalized request context $ctx and returns the JSON
 * payload array (or terminates via vfail on validation/auth error). */

function voice_action_tenant_setup(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $configPath = $ctx['configPath'];
    $reqOrigin = $ctx['reqOrigin'];
    // In-app onboarding for hosts without server access. Strict
    // origin, rate limit, encrypted secret at rest, host voice
    // key returned exactly once and stored only as a hash.
    if (!preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i',
            $reqOrigin)) {
        vfail(403, 'Voice setup must start from a Capades page.',
            ['code' => 'bad_origin']);
    }
    $ipHash = vHash((string)($_SERVER['REMOTE_ADDR'] ?? '') . '|voice-setup');
    $stmt = $db->prepare('SELECT COUNT(*) AS n FROM voice_setup_attempts
        WHERE ip_hash = :h AND created_at > :since');
    $stmt->bindValue(':h', $ipHash, SQLITE3_TEXT);
    $stmt->bindValue(':since', $now - 3600, SQLITE3_INTEGER);
    $attempts = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if ($attempts && intval($attempts['n']) >= 5) {
        vfail(429, 'Too many voice setup attempts. Try again in an hour.',
            ['code' => 'setup_rate_limited']);
    }
    $stmt = $db->prepare('INSERT INTO voice_setup_attempts
        (ip_hash, created_at) VALUES (:h, :now)');
    $stmt->bindValue(':h', $ipHash, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();

    $url = is_string($input['livekit_url'] ?? null)
        ? trim($input['livekit_url']) : '';
    $apiKey = is_string($input['livekit_api_key'] ?? null)
        ? trim($input['livekit_api_key']) : '';
    $apiSecret = is_string($input['livekit_api_secret'] ?? null)
        ? trim($input['livekit_api_secret']) : '';
    $urlParts = parse_url($url);
    if (!is_array($urlParts) || ($urlParts['scheme'] ?? '') !== 'wss'
        || empty($urlParts['host'])
        || isset($urlParts['user']) || isset($urlParts['pass'])
        || isset($urlParts['query']) || isset($urlParts['fragment'])
        || !preg_match('/^[A-Za-z0-9.-]{1,253}$/', $urlParts['host'])
        || stripos($url, 'REPLACE') !== false
        || stripos($url, 'example.invalid') !== false
        || strlen($url) > 300) {
        vfail(400, 'Enter your LiveKit WebSocket URL (it starts with wss://).',
            ['code' => 'bad_livekit_url']);
    }
    if (!preg_match('/^[A-Za-z0-9_.:-]{8,128}$/', $apiKey)
        || stripos($apiKey, 'REPLACE') !== false) {
        vfail(400, 'That LiveKit API key does not look right.',
            ['code' => 'bad_livekit_key']);
    }
    if (strlen($apiSecret) < 16 || strlen($apiSecret) > 256
        || preg_match('/\s/', $apiSecret)
        || stripos($apiSecret, 'REPLACE') !== false) {
        vfail(400, 'That LiveKit API secret does not look right.',
            ['code' => 'bad_livekit_secret']);
    }
    $normalizedUrl = normalizeLivekitUrl($url);
    if ($normalizedUrl === null) {
        vfail(400, 'Enter only your LiveKit project URL (wss://your-project.livekit.cloud), with no path after it.',
            ['code' => 'bad_livekit_url']);
    }
    $url = $normalizedUrl;
    if (verifyLivekitCredentials($url, $apiKey, $apiSecret) === 'bad') {
        vfail(400, 'LiveKit rejected that API key/secret pair for this project URL. Check all three came from the same LiveKit project, then save again.',
            ['code' => 'bad_livekit_credentials']);
    }

    $lock = fopen($dataDir . '/.voice-tenants.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        vfail(503, 'Voice setup is unavailable right now.',
            ['code' => 'voice_setup_unavailable']);
    }
    $tenants = loadTenants($configPath);
    if (count($tenants) >= 1000) {
        flock($lock, LOCK_UN); fclose($lock);
        vfail(503, 'Voice setup is full on this server.',
            ['code' => 'voice_setup_full']);
    }
    $enc = encryptVoiceSecret($dataDir, $apiSecret);
    if ($enc === null) {
        flock($lock, LOCK_UN); fclose($lock);
        vfail(503, 'Voice setup could not encrypt the secret.',
            ['code' => 'voice_setup_unavailable']);
    }
    $tenantId = 't_' . bin2hex(random_bytes(8));
    $hostKey = 'cap_voice_' . vB64u(random_bytes(32));
    $tenants[$tenantId] = [
        'tenant_key_hash' => vHash($hostKey),
        'livekit_url' => $url,
        'livekit_api_key' => $apiKey,
        'livekit_api_secret_enc' => $enc,
        'max_participants' => 12,
        'session_ttl_seconds' => 21600,
        'capability_ttl_seconds' => 900,
        'token_ttl_seconds' => 3600,
        'created_at' => $now,
    ];
    $tmpPath = $dataDir . '/.voice-tenants.' . bin2hex(random_bytes(6)) . '.tmp';
    $written = file_put_contents($tmpPath,
        json_encode($tenants, JSON_PRETTY_PRINT) . "\n", LOCK_EX);
    if ($written === false || !chmod($tmpPath, 0600)
        || !rename($tmpPath, $configPath)) {
        if (is_file($tmpPath)) unlink($tmpPath);
        flock($lock, LOCK_UN); fclose($lock);
        vfail(503, 'Voice setup could not be saved.',
            ['code' => 'voice_setup_unavailable']);
    }
    flock($lock, LOCK_UN); fclose($lock);
    return ['ok' => true, 'tenant' => $tenantId,
        'host_voice_key' => $hostKey,
        'message' => 'Save this host voice key now; it is shown once.'];
}

function voice_action_discord_channels(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $reqOrigin = $ctx['reqOrigin'];
    if ($reqOrigin !== '' && !preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i', $reqOrigin)) {
        vfail(403, 'Discord channel list must be requested from a Capades page.',
            ['code' => 'bad_origin']);
    }
    $cat = listDiscordChannels($db, $now);
    $reqSkin = strtolower(trim((string)($input['skin'] ?? '')));
    $recId = null;
    if (isValidSkinId($reqSkin)) {
        $recId = isVanillaSkin($reqSkin)
            ? $cat['default_vanilla_id']
            : $cat['default_nsfw_id'];
    }
    return [
        'ok' => true,
        'channels' => $cat['channels'],
        'default_vanilla_id' => $cat['default_vanilla_id'],
        'default_nsfw_id' => $cat['default_nsfw_id'],
        'recommended_id' => $recId,
        'worker_fresh' => $cat['worker_fresh'],
    ];
}

function voice_action_host_register(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
    $reqOrigin = $ctx['reqOrigin'];
    $reqTransport = cleanVoiceTransport($input, 'transport', 'livekit');
    $found = $tenants ? tenantForKey($tenants, $input['tenant_key'] ?? '') : null;
    $discordOnly = false;
    if ($found) {
        [$tenantName, $tenant] = $found;
        if (!tenantConfigReady($tenant, $dataDir)) {
            vfail(503, 'Host voice account is incomplete.', ['code' => 'voice_not_configured']);
        }
    } elseif ($reqTransport === 'discord') {
        if (!is_readable($dataDir . '/voice-worker.json')) {
            vfail(503, 'Discord voice worker is not configured on this server.',
                ['code' => 'discord_worker_not_configured']);
        }
        if ($reqOrigin !== '' && !preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i', $reqOrigin)) {
            vfail(403, 'Discord voice must start from a Capades page.',
                ['code' => 'bad_origin']);
        }
        $tenantName = '__discord__';
        $tenant = discordVirtualTenant();
        $discordOnly = true;
    } else {
        if (!$tenants) {
            vfail(503, 'No host voice account yet. Set up voice with your LiveKit details first.',
                ['code' => 'voice_not_configured']);
        }
        vfail(403, 'That host voice key was not recognized.', ['code' => 'bad_tenant_key']);
    }
    $room = $input['room'] ?? ''; $hostSeat = $input['host_seat'] ?? '';
    if (!vId($room, 64) || !vId($hostSeat)) vfail(400, 'Invalid room or host seat');
    $skin = strtolower(trim((string)($input['skin'] ?? '')));
    if ($skin !== '' && !preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', $skin)) {
        vfail(400, 'Invalid skin');
    }
    if ($discordOnly) {
        $reqChannelId = cleanDiscordChannelId($input['discord_channel_id'] ?? null);
        resolveDiscordChannelForSkin($db, $skin, $reqChannelId, $now);
    }
    $ttl = max(600, min(12 * 3600, intval($tenant['session_ttl_seconds'] ?? 6 * 3600)));
    $sessionId = vB64u(random_bytes(18));
    $secret = vB64u(random_bytes(32));
    $stmt = $db->prepare('INSERT INTO voice_sessions
        (session_id, tenant, room, host_seat, secret_hash, created_at, expires_at, skin)
        VALUES (:id, :tenant, :room, :host, :hash, :now, :exp, :skin)');
    $stmt->bindValue(':id', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':tenant', $tenantName, SQLITE3_TEXT);
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':host', $hostSeat, SQLITE3_TEXT);
    $stmt->bindValue(':hash', vHash($secret), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $now + $ttl, SQLITE3_INTEGER);
    $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
    $stmt->execute();
    return ['ok' => true, 'session_id' => $sessionId,
        'host_secret' => $secret, 'expires_at' => $now + $ttl,
        'livekit_url' => $discordOnly ? '' : (string)$tenant['livekit_url'],
        'discord_only' => $discordOnly,
        'max_participants' => max(2, min(200, intval($tenant['max_participants'] ?? 12)))];
}

function voice_action_issue(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $tenant = $tenants[$session['tenant']] ?? null;
    if (!is_array($tenant)) vfail(503, 'Host voice account gone.', ['code' => 'voice_not_configured']);
    $scope = $input['scope'] ?? '';
    if (!validVoiceScope($scope)) vfail(400, 'Invalid voice scope');
    if (isPairScope($scope)) {
        vfail(403, 'Pairwise voice is started by its two seats only.',
            ['code' => 'pair_scope_seat_only']);
    }
    $seats = $input['seats'] ?? [];
    if (isPrivateScope($scope)
        && (count((array)$seats) !== 1
            || (($seats[0]['id'] ?? '') !== substr($scope, 8)
                && (($seats[0]['kind'] ?? '') !== 'agent')))) {
        vfail(400, 'Private scope is one seat only.',
            ['code' => 'private_scope_seat_mismatch']);
    }
    if (!is_array($seats) || count($seats) < 1 || count($seats) > 200) {
        vfail(400, 'Seats required (1-200)');
    }
    $maxP = max(2, min(200, intval($tenant['max_participants'] ?? 12)));
    if ($scope !== 'whole' && count($seats) > $maxP) {
        vfail(400, 'Subgroup voice room is capped at ' . $maxP . ' seats.', ['code' => 'voice_room_cap']);
    }
    $issueSkin = strtolower(trim((string)($input['skin'] ?? '')));
    if (!isPrivateScope($scope)) {
        recordVoiceGate($db, $session['session_id'], $issueSkin,
            cleanSeatConsent($seats), $now);
    }
    $gateSkin = $issueSkin !== '' ? $issueSkin
        : strtolower(trim((string)($session['skin'] ?? '')));
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    $out = [];
    foreach ($seats as $seat) {
        $seatId = is_array($seat) ? ($seat['id'] ?? '') : '';
        $kind = is_array($seat) && ($seat['kind'] ?? '') === 'agent' ? 'agent' : 'person';
        if (!vId($seatId)) vfail(400, 'Invalid seat');
        $name = $kind === 'agent' ? 'Sage'
            : substr(trim((string)($seat['name'] ?? 'a participant')), 0, 60);
        if ($name === '') $name = 'a participant';
        // Facilitator hearing is inherent to group voice
        // (Jason, 2026-12-21): no per-seat toggle. Veiled
        // seats are heard anonymously (name already veiled
        // host-side). Vanilla-law gate remains.
        $consent = $kind === 'person'
            && isVanillaSkin($gateSkin)
            && (($seat['consent'] ?? false) === true
                || ($seat['consentGranted'] ?? false) === true) ? 1 : 0;
        $veiled = $kind === 'person'
            && (($seat['veiled'] ?? false) === true) ? 1 : 0;
        $storedName = storedDisplayName($dataDir, $name);
        if ($storedName === null) {
            vfail(503, 'Voice setup could not encrypt the display name.',
                ['code' => 'voice_setup_unavailable']);
        }
        $cap = vB64u(random_bytes(32));
        $stmt = $db->prepare('INSERT INTO voice_capabilities
            (cap_hash, session_id, seat, scope, kind, display_name, consent, veiled, expires_at)
            VALUES (:hash, :sid, :seat, :scope, :kind, :name, :consent, :veiled, :exp)');
        $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
        $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $seatId, SQLITE3_TEXT);
        $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
        $stmt->bindValue(':kind', $kind, SQLITE3_TEXT);
        $stmt->bindValue(':name', $storedName, SQLITE3_TEXT);
        $stmt->bindValue(':consent', $consent, SQLITE3_INTEGER);
        $stmt->bindValue(':veiled', $veiled, SQLITE3_INTEGER);
        $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
        $stmt->execute();
        $out[] = ['seat' => $seatId, 'kind' => $kind, 'capability' => $cap,
            'scope' => $scope, 'expires_at' => $now + $capTtl];
    }
    return ['ok' => true, 'capabilities' => $out];
}

function voice_action_join_token(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
    $cap = $input['capability'] ?? '';
    if (!is_string($cap) || strlen($cap) < 20) vfail(400, 'Capability required');
    $stmt = $db->prepare('SELECT c.*, s.tenant, s.room, s.skin AS session_skin
        FROM voice_capabilities c
        JOIN voice_sessions s ON s.session_id = c.session_id
        WHERE c.cap_hash = :hash');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row) vfail(403, 'Voice capability not recognized or expired.', ['code' => 'bad_capability']);
    $tenant = $tenants[$row['tenant']] ?? null;
    if (!tenantConfigReady($tenant, $dataDir)) vfail(503, 'Host voice account gone or incomplete.', ['code' => 'voice_not_configured']);
    if ($row['kind'] === 'person' && (isPrivateScope((string)$row['scope'])
            || isPairScope((string)$row['scope']))) {
        // Re-derive at join: a Veil/adult transition after
        // private_start must not leave a joinable private room.
        privateGateSkinOrFail($db, $row['session_id'], $row['seat'],
            $row['session_skin'] ?? '');
    }
    voiceClaimCapability($db, $cap, $now);
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    $capNext = voiceMintPersonCapability($db, $row, (string)$row['scope'],
        intval($row['consent'] ?? 0), intval($row['veiled'] ?? 0),
        $now, $capTtl, (string)$row['kind']);
    $roomName = 'capades-' . $row['room'] . '-' . $row['scope'];
    /* Bridge vs worker identities must differ: both joined
       as agent-<scope>, LiveKit duplicate identity kicked
       each other, bridge died "room connection has been
       cancelled" and Stop/Start oscillated (2026-12-21
       23:45). Worker seat agent-<scope>; host bridge seat
       facilitator-<scope>. */
    $identity = $row['kind'] === 'agent'
        ? (strpos((string)$row['seat'], 'facilitator-') === 0
            ? 'facilitator-' . $row['scope']
            : 'agent-' . $row['scope'])
        : 'seat-' . $row['seat'];
    $ttl = max(300, min(6 * 3600, intval($tenant['token_ttl_seconds'] ?? 3600)));
    $maxP = (isPrivateScope((string)$row['scope'])
            || isPairScope((string)$row['scope'])) ? 2
        : max(2, min(200, intval($tenant['max_participants'] ?? 12)));
    return ['ok' => true,
        'livekit_url' => (string)$tenant['livekit_url'],
        'token' => livekitJwt($tenant,
            tenantLivekitSecret($tenant, $dataDir), $roomName, $identity,
            readDisplayName($dataDir, $row['display_name']), $ttl, $maxP,
            intval($row['consent'] ?? 0) === 1, (string)$row['kind'],
            (string)$row['scope'],
            intval($row['veiled'] ?? 0) === 1,
            strpos($identity, 'agent-') !== 0),
        'voice_room' => $roomName, 'scope' => $row['scope'],
        'identity' => $identity, 'expires_at' => $now + $ttl,
        'capability_next' => $capNext,
        'capability_expires_at' => $now + $capTtl];
}

function voice_action_host_close(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized.', ['code' => 'bad_voice_session']);
    $stmt = $db->prepare('DELETE FROM voice_capabilities WHERE session_id = :id');
    $stmt->bindValue(':id', $session['session_id'], SQLITE3_TEXT);
    $stmt->execute();
    $stmt = $db->prepare("UPDATE voice_assignments SET status = 'cancelled',
        updated_at = :now, updated_ms = :nowms
        WHERE session_id = :id");
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':id', $session['session_id'], SQLITE3_TEXT);
    $stmt->execute();
    $stmt = $db->prepare('DELETE FROM voice_sessions WHERE session_id = :id');
    $stmt->bindValue(':id', $session['session_id'], SQLITE3_TEXT);
    $stmt->execute();
    return ['ok' => true];
}
