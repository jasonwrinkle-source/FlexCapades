<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * Capades voice lane token service (LiveKit), 2026-12-18.
 *
 * Host-account model: a church/host tenant pays for voice; guests
 * only scan the room QR and never see a credential. The tenant's
 * LiveKit API key/secret live ONLY in a private config file outside
 * public_html: ~/domains/capades.io/capades-data/voice-tenants.json
 * (directory mode 700, file mode 600, never in the repo or a deploy
 * tar; only voice-tenants.example.json ships). Hosts without server
 * access use the in-app tenant_setup action: the API secret is
 * encrypted at rest (AES-256-GCM, server master key in the same
 * private directory) and a separate host voice key is returned
 * exactly once. Manually written tenant records stay readable.
 * The pre-2026-12-19 sibling location
 * ~/domains/capades-data/voice-tenants.json is read as a fallback.
 *
 * Flow:
 *  1. host_register: host phone presents the tenant key (scoped,
 *     revocable, entered once on the host device) + room code.
 *     Returns a short-lived host session secret (hashed at rest).
 *  2. issue: host session asks for per-seat capabilities for the
 *     current scope (whole room, or one breakout subgroup). The
 *     host phone seals each capability to its seat over the room
 *     relay; capabilities are single-scope, seat-bound, expiring.
 *  3. join_token: a phone presents its capability and receives a
 *     LiveKit JWT for exactly one voice room:
 *       capades-<room>-whole        (before split / after reconvene)
 *       capades-<room>-<groupId>    (during breakout, 5-10 people)
 *     The facilitator agent joins the same voice room with identity
 *     agent-<scope> (issue with kind=agent, host session only), so
 *     its voice is piped to that subgroup — and only that subgroup.
 *
 * Caps come from tenant config: max_participants per voice room,
 * session TTL, token TTL. No names, ratings or profiles are stored
 * here in plaintext: seat ids are the relay's random ids, display
 * name is encrypted at rest, mic consent is explicit per seat
 * (default off), capabilities are single-use with rotation, and
 * JWTs publish microphone only with metadata updates disabled.
 */
require_once __DIR__ . '/voice-token-lib.php';
require_once __DIR__ . '/voice-typed-asks-lib.php';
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
$db->exec('CREATE TABLE IF NOT EXISTS voice_sessions (
    session_id TEXT PRIMARY KEY, tenant TEXT NOT NULL, room TEXT NOT NULL,
    host_seat TEXT NOT NULL, secret_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)');
$db->exec('CREATE TABLE IF NOT EXISTS voice_capabilities (
    cap_hash TEXT PRIMARY KEY, session_id TEXT NOT NULL, seat TEXT NOT NULL,
    scope TEXT NOT NULL, kind TEXT NOT NULL, display_name TEXT NOT NULL,
    expires_at INTEGER NOT NULL, used_at INTEGER)');
$sessionCols = hosted_sqlite_column_names($db, 'voice_sessions');
if (!in_array('skin', $sessionCols, true)) {
    $db->exec("ALTER TABLE voice_sessions ADD COLUMN skin TEXT NOT NULL DEFAULT ''");
}
/* Server-derived private-voice gate: room skin and per-seat Veil
   state are recorded only from host-authenticated room actions
   (host_register / issue / assign_facilitator /
   assignment_update). A participant's private_start claims about
   skin or Veil are ignored entirely. */
$db->exec('CREATE TABLE IF NOT EXISTS voice_seat_state (
    session_id TEXT NOT NULL, seat TEXT NOT NULL,
    veiled INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL,
    PRIMARY KEY (session_id, seat))');
$capCols = hosted_sqlite_column_names($db, 'voice_capabilities');
if (!in_array('consent', $capCols, true)) {
    $db->exec('ALTER TABLE voice_capabilities ADD COLUMN consent INTEGER NOT NULL DEFAULT 0');
}
/* Veil rides the capability into JWT metadata (2026-12-21 live
   break: issue seats carried no consent/veiled, so every token
   said consent:false and the worker dropped all audio). */
if (!in_array('veiled', $capCols, true)) {
    $db->exec('ALTER TABLE voice_capabilities ADD COLUMN veiled INTEGER NOT NULL DEFAULT 0');
}
$db->exec('CREATE TABLE IF NOT EXISTS voice_setup_attempts (
    ip_hash TEXT NOT NULL, created_at INTEGER NOT NULL)');
/* Assignment feed (2026-12-20): host enabling voice enqueues a
   facilitator assignment; the worker (LiveKit Cloud free Build
   agent hosting assumed, or any host with UDP egress) polls and
   claims it. Agent capability is issued server-side, encrypted
   at rest, delivered only to the authenticated worker — never
   to the host phone. Seat consent records ride the assignment;
   group-voice facilitator hearing is inherent; Veiled anonymous. */
$db->exec('CREATE TABLE IF NOT EXISTS voice_assignments (
    assignment_id TEXT PRIMARY KEY, session_id TEXT NOT NULL,
    room TEXT NOT NULL, scope TEXT NOT NULL, skin TEXT NOT NULL,
    agent_cap_enc TEXT NOT NULL, seats_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT \'pending\',
    worker_id TEXT, created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)');
/* Director-and-actor (Jason 2026-12-20): flagship steering notes
   and verbatim escalation lines ride the assignment row and reach
   the worker on its next poll; steering lands in the next reply. */
$asgCols = hosted_sqlite_column_names($db, 'voice_assignments');
if (!in_array('director_json', $asgCols, true)) {
    $db->exec("ALTER TABLE voice_assignments ADD COLUMN director_json TEXT NOT NULL DEFAULT '{}'");
}
/* Facilitator chat binding (Jason, 2026-12-21): voice may start
   before the chat LLM binds; the binding rides the assignment
   (encrypted at rest, worker-only on claim/update) so queued
   voice transcripts flush to the facilitator whenever it binds. */
if (!in_array('mcp_bind_enc', $asgCols, true)) {
    $db->exec("ALTER TABLE voice_assignments ADD COLUMN mcp_bind_enc TEXT");
}
/* Typed Steward asks (2026-12-21): typed_asks ride assignment
   start/update and are delivered on claim/update/duplicate
   poll; the worker dedupes by stable ask id. Ask text is
   encrypted at rest. Steward-alone answers return through
   voice_typed_answers (encrypted, worker-posted, host-fetched
   once, then deleted) so the host phone can route them sealed
   pairwise to the asker only — never broadcast, never logged
   verbatim here. Group answers ride the same return so their
   text can echo in chat/transcript. */
if (!in_array('typed_asks_enc', $asgCols, true)) {
    $db->exec("ALTER TABLE voice_assignments ADD COLUMN typed_asks_enc TEXT");
}
/* Claimed-assignment lease (2026-12-21 live break): a claim that
   never joins (decrypt failure, worker restart, start degrade)
   stranded forever — host heartbeat kept extending its expiry
   and enqueue-once kept returning 'claimed'. claimed_at stamps
   the claim, joined_at stamps the worker's running report;
   unjoined claimed rows go back to pending (fresh capability)
   instead of trapping the room silent. */
if (!in_array('claimed_at', $asgCols, true)) {
    $db->exec('ALTER TABLE voice_assignments ADD COLUMN claimed_at INTEGER');
}
if (!in_array('joined_at', $asgCols, true)) {
    $db->exec('ALTER TABLE voice_assignments ADD COLUMN joined_at INTEGER');
}
/* Announce-once durable (Jason, 2026-12-22): the facilitator
   listening / opt-out / mute line repeated after every worker
   restart because dedupe was process-local. announced_at
   stamps on the first joined report (announce is spoken in
   connect, before the running report) and survives re-pend;
   claim payload carries it so a re-claimed session never
   re-announces to a room that already heard it. */
if (!in_array('announced_at', $asgCols, true)) {
    $db->exec('ALTER TABLE voice_assignments ADD COLUMN announced_at INTEGER');
}
/* Transport routing (Jason, 2026-12-22: LiveKit minutes
   exhausted, Discord backup ordered): each assignment rides
   one transport; legacy/private rows are LiveKit. */
if (!in_array('transport', $asgCols, true)) {
    $db->exec("ALTER TABLE voice_assignments ADD COLUMN transport TEXT NOT NULL DEFAULT 'livekit'");
}
/* Steward brain + Discord voice picks durable on the row
   (Jason, 2026-12-22): a bot rebuild/reclaim lost the
   one-shot steward_model control ask and answered every
   Discord voice turn "answer brain isn't configured"
   while the host showed BYOK selected. Stored from every
   host relay, returned on claim/update — see
   stewardModelFromInput in voice-typed-asks-lib.php. */
foreach (['steward_model', 'facilitator_voice',
        'steward_voice', 'lk_facilitator_voice',
        'lk_steward_voice', 'topic_id',
        'topic_context_enc'] as $brainCol) {
    if (!in_array($brainCol, $asgCols, true)) {
        $db->exec("ALTER TABLE voice_assignments ADD COLUMN $brainCol TEXT");
    }
}
/* Poll cursor granularity (2026-12-23): updated_at is integer
   seconds; workers poll every 200ms-1s and cursor on
   server_time, so a host assignment_update (BYOK partial)
   landing in the same second as the previous poll compared
   equal to the cursor and was invisible until a later-second
   update -- partials + result arrived together at generation
   end. updated_ms is stamped by every assignment writer that
   bumps updated_at (nowMs() in voice-token-lib.php);
   assignment_poll cursors on since_ms / server_time_ms.
   Legacy rows stay NULL and replay via the poll's
   updated_at >= since-1 fallback (worker dedupe absorbs it). */
if (!in_array('updated_ms', $asgCols, true)) {
    $db->exec('ALTER TABLE voice_assignments ADD COLUMN updated_ms INTEGER');
}
if (!in_array('discord_channel_id', $asgCols, true)) {
    $db->exec('ALTER TABLE voice_assignments ADD COLUMN discord_channel_id TEXT');
}
/* Live Discord voice/stage channel catalog synced by the
   local Discord bot on assignment_poll (Jason 2026-12-26). */
$db->exec('CREATE TABLE IF NOT EXISTS voice_discord_channels (
    channel_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    guild_name TEXT NOT NULL DEFAULT \'\',
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT \'voice\',
    nsfw INTEGER NOT NULL DEFAULT 0,
    position INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT \'\',
    is_default INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL)');
$db->exec('CREATE TABLE IF NOT EXISTS voice_typed_answers (
    session_id TEXT NOT NULL, scope TEXT NOT NULL,
    answer_id TEXT NOT NULL, seat_id TEXT NOT NULL,
    audience TEXT NOT NULL, text_enc TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (session_id, answer_id))');
$now = time();
$db->exec('DELETE FROM voice_capabilities WHERE expires_at < ' . $now);
$db->exec('DELETE FROM voice_sessions WHERE expires_at < ' . $now);
$db->exec('DELETE FROM voice_assignments WHERE expires_at < ' . $now);
$db->exec('DELETE FROM voice_typed_answers WHERE created_at < '
    . ($now - 3600));
$db->exec('DELETE FROM voice_setup_attempts WHERE created_at < ' . ($now - 86400));
$db->exec('DELETE FROM voice_seat_state WHERE session_id NOT IN
    (SELECT session_id FROM voice_sessions)');
/* Private AI voice (Jason 2026-12-21): one participant's full-duplex
   voice conversation with the AI in scope private-<seat>, its own
   LiveKit room holding only that seat and the agent. Starts are
   rate-limited per seat; content is never stored here. */
$db->exec('CREATE TABLE IF NOT EXISTS voice_private_starts (
    session_id TEXT NOT NULL, seat TEXT NOT NULL,
    created_at INTEGER NOT NULL)');
$db->exec('DELETE FROM voice_private_starts WHERE created_at < ' . ($now - 3600));

$rawInput = file_get_contents('php://input');
if (!is_string($rawInput) || strlen($rawInput) > 16384) {
    vfail(413, 'Request too large');
}
$input = json_decode($rawInput, true);
if (!is_array($input)) vfail(400, 'JSON body required');
$action = $input['action'] ?? '';

$tenants = loadTenants($configPath);


if ($action === 'tenant_setup') {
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
    echo json_encode(['ok' => true, 'tenant' => $tenantId,
        'host_voice_key' => $hostKey,
        'message' => 'Save this host voice key now; it is shown once.']);
    exit;
}

if ($action === 'discord_channels') {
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
    echo json_encode([
        'ok' => true,
        'channels' => $cat['channels'],
        'default_vanilla_id' => $cat['default_vanilla_id'],
        'default_nsfw_id' => $cat['default_nsfw_id'],
        'recommended_id' => $recId,
        'worker_fresh' => $cat['worker_fresh'],
    ]);
    exit;
}

if ($action === 'host_register') {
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
    echo json_encode(['ok' => true, 'session_id' => $sessionId,
        'host_secret' => $secret, 'expires_at' => $now + $ttl,
        'livekit_url' => $discordOnly ? '' : (string)$tenant['livekit_url'],
        'discord_only' => $discordOnly,
        'max_participants' => max(2, min(200, intval($tenant['max_participants'] ?? 12)))]);
    exit;
}


if ($action === 'issue') {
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
    echo json_encode(['ok' => true, 'capabilities' => $out]);
    exit;
}

if ($action === 'join_token') {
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
    // Single-use: claim atomically; a replayed capability is
    // refused and the caller must use capability_next instead.
    $stmt = $db->prepare('UPDATE voice_capabilities SET used_at = :now
        WHERE cap_hash = :hash AND used_at IS NULL');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->execute();
    if ($db->changes() !== 1) {
        vfail(403, 'Voice capability already used.', ['code' => 'capability_spent']);
    }
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    $capNext = vB64u(random_bytes(32));
    $stmt = $db->prepare('INSERT INTO voice_capabilities
        (cap_hash, session_id, seat, scope, kind, display_name, consent, veiled, expires_at)
        VALUES (:hash, :sid, :seat, :scope, :kind, :name, :consent, :veiled, :exp)');
    $stmt->bindValue(':hash', vHash($capNext), SQLITE3_TEXT);
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $row['scope'], SQLITE3_TEXT);
    $stmt->bindValue(':kind', $row['kind'], SQLITE3_TEXT);
    $stmt->bindValue(':name', $row['display_name'], SQLITE3_TEXT);
    $stmt->bindValue(':consent', intval($row['consent'] ?? 0), SQLITE3_INTEGER);
    $stmt->bindValue(':veiled', intval($row['veiled'] ?? 0), SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
    $stmt->execute();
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
    echo json_encode(['ok' => true,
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
        'capability_expires_at' => $now + $capTtl]);
    exit;
}


if ($action === 'assign_facilitator') {
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $tenant = sessionTenantFor($tenants, (string)$session['tenant']);
    if (!is_array($tenant)) vfail(503, 'Host voice account gone.', ['code' => 'voice_not_configured']);
    $scope = $input['scope'] ?? '';
    if (!validVoiceScope($scope)) vfail(400, 'Invalid voice scope');
    $transport = cleanVoiceTransport($input, 'transport', 'livekit');
    if (($session['tenant'] ?? '') === '__discord__' && $transport === 'livekit') {
        vfail(403, 'LiveKit voice needs a host voice key first.',
            ['code' => 'livekit_not_configured']);
    }
    if ($transport === 'discord' && isPrivateScope($scope)) {
        /* Discord backup is the group facilitator channel; a
           private seat conversation never rides a shared
           Discord channel. */
        vfail(403, 'Private voice stays on LiveKit; Discord backup is for the group Sage.',
            ['code' => 'discord_private_refused']);
    }
    $skin = strtolower(trim((string)($input['skin'] ?? '')));
    $seats = cleanSeatConsent($input['seats'] ?? []);
    if (!isPrivateScope($scope)) {
        recordVoiceGate($db, $session['session_id'], $skin, $seats, $now);
    }
    $discordChannelId = null;
    if (isPrivateScope($scope)) {
        $skin = privateGateSkinOrFail($db, $session['session_id'],
            substr($scope, 8), $session['skin'] ?? '');
    } elseif ($transport === 'discord') {
        $reqChannelId = cleanDiscordChannelId($input['discord_channel_id'] ?? null);
        $discordChannelId = resolveDiscordChannelForSkin($db, $skin, $reqChannelId, $now);
    } else {
        vanillaSkinOrFail($skin);
    }
    if (isPrivateScope($scope)) {
        $owner = 'seat-' . substr($scope, 8);
        if (count($seats) !== 1 || !isset($seats[$owner])
            || ($seats[$owner]['consentGranted'] ?? false) !== true) {
            vfail(400, 'Private scope needs its one seat, consenting.',
                ['code' => 'private_scope_seat_mismatch']);
        }
    }
    if (count($seats) > 200) vfail(400, 'Too many seats');
    // Enqueue-once per session+scope: host-enable / per-seat
    // admission can call this repeatedly. A live pending/claimed
    // assignment is returned as-is (seat records merged, new
    // record wins per seat) — no second assignment, no second
    // agent capability minted, claimed worker never orphaned.
    ackTypedAnswers($db, $session['session_id'], (string)$scope,
        $input['typed_answer_acks'] ?? []);
    $stmt = $db->prepare('SELECT assignment_id, session_id, scope,
        seats_json, status, typed_asks_enc, claimed_at, joined_at,
        created_at, expires_at, transport, director_json, mcp_bind_enc,
        steward_model, facilitator_voice, steward_voice,
        lk_facilitator_voice, lk_steward_voice,
        topic_id, topic_context_enc, discord_channel_id
        FROM voice_assignments WHERE session_id = :sid
        AND scope = :scope AND status IN (\'pending\', \'claimed\')
        AND expires_at > :now');
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $existing = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    $carryAsks = []; $carryDirector = '{}'; $carryBind = null;
    $carryModel = null; $carryFacVoice = null;
    $carryStewVoice = null;
    $relayModel = stewardModelFromInput($input);
    [$relayFacVoice, $relayStewVoice] =
        discordVoicesFromInput($input);
    [$relayLkFac, $relayLkStew] =
        livekitVoicesFromInput($input);
    $carryLkFac = null; $carryLkStew = null;
    $relayTopic = topicFromInput($input);
    $carryTopicId = null; $carryTopicCtxEnc = null;
    if ($existing && assignmentTransport($existing) !== $transport) {
        /* Transport switch: cancel the old row in place (its
           transport unchanged, so its worker receives the
           cancellation on its next poll and stops) and fall
           through to enqueue a fresh row on the new transport.
           Steering, typed asks and the facilitator binding
           carry over; the announce does not — the new channel
           has not heard it. */
        $carryAsks = typedAsksDec($dataDir, $existing);
        $carryDirector = (string)($existing['director_json'] ?? '{}');
        $carryBind = $existing['mcp_bind_enc'] ?? null;
        $carryModel = $existing['steward_model'] ?? null;
        $carryFacVoice = $existing['facilitator_voice'] ?? null;
        $carryStewVoice = $existing['steward_voice'] ?? null;
        $carryLkFac = $existing['lk_facilitator_voice'] ?? null;
        $carryLkStew = $existing['lk_steward_voice'] ?? null;
        $carryTopicId = $existing['topic_id'] ?? null;
        $carryTopicCtxEnc = $existing['topic_context_enc']
            ?? null;
        $stmt = $db->prepare("UPDATE voice_assignments
            SET status = 'cancelled', updated_at = :now,
            updated_ms = :nowms
            WHERE assignment_id = :id");
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
        $stmt->bindValue(':id', $existing['assignment_id'], SQLITE3_TEXT);
        $stmt->execute();
        $existing = null;
    }
    if (!$existing) {
        /* Re-enqueue right after a transport-switch cancel
           (assignment_update path): carry steering/asks/binding
           from the just-cancelled row instead of dropping them. */
        $stmt = $db->prepare('SELECT typed_asks_enc, director_json,
            mcp_bind_enc, steward_model, facilitator_voice,
            steward_voice, lk_facilitator_voice,
            lk_steward_voice, topic_id, topic_context_enc
            FROM voice_assignments
            WHERE session_id = :sid AND scope = :scope
            AND status = \'cancelled\' AND updated_at > :since
            ORDER BY updated_at DESC LIMIT 1');
        $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
        $stmt->bindValue(':since', $now - 900, SQLITE3_INTEGER);
        $dead = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if ($dead) {
            if (!$carryAsks) $carryAsks = typedAsksDec($dataDir, $dead);
            if ($carryDirector === '{}')
                $carryDirector = (string)($dead['director_json'] ?? '{}');
            if ($carryBind === null)
                $carryBind = $dead['mcp_bind_enc'] ?? null;
            if ($carryModel === null)
                $carryModel = $dead['steward_model'] ?? null;
            if ($carryFacVoice === null)
                $carryFacVoice = $dead['facilitator_voice'] ?? null;
            if ($carryStewVoice === null)
                $carryStewVoice = $dead['steward_voice'] ?? null;
            if ($carryLkFac === null)
                $carryLkFac = $dead['lk_facilitator_voice'] ?? null;
            if ($carryLkStew === null)
                $carryLkStew = $dead['lk_steward_voice'] ?? null;
            if ($carryTopicId === null)
                $carryTopicId = $dead['topic_id'] ?? null;
            if ($carryTopicCtxEnc === null)
                $carryTopicCtxEnc = $dead['topic_context_enc']
                    ?? null;
        }
    }
    if ($existing) {
        $merged = array_merge(
            json_decode((string)$existing['seats_json'], true) ?: [], $seats);
        $mergedAsks = mergeTypedAsks(
            typedAsksDec($dataDir, $existing),
            cleanTypedAsks($input));
        $stmt = $db->prepare('UPDATE voice_assignments
            SET seats_json = :seats, updated_at = :now,
            updated_ms = :nowms, typed_asks_enc = :asks,
            steward_model = COALESCE(:model, steward_model),
            facilitator_voice =
                COALESCE(:facvoice, facilitator_voice),
            steward_voice = COALESCE(:stewvoice, steward_voice),
            lk_facilitator_voice =
                COALESCE(:lkfac, lk_facilitator_voice),
            lk_steward_voice =
                COALESCE(:lkstew, lk_steward_voice),
            topic_id = COALESCE(:topicid, topic_id),
            topic_context_enc =
                COALESCE(:topicctx, topic_context_enc),
            discord_channel_id =
                COALESCE(:dchan, discord_channel_id),
            mcp_bind_enc = COALESCE(:bind, mcp_bind_enc)
            WHERE assignment_id = :id');
        $stmt->bindValue(':dchan', $discordChannelId,
            $discordChannelId === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':model', $relayModel,
            $relayModel === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':facvoice', $relayFacVoice,
            $relayFacVoice === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':stewvoice', $relayStewVoice,
            $relayStewVoice === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':lkfac', $relayLkFac,
            $relayLkFac === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':lkstew', $relayLkStew,
            $relayLkStew === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $relayTopicId = $relayTopic === null ? null
            : $relayTopic[0];
        $relayTopicCtxEnc = $relayTopic === null ? null
            : topicContextEnc($dataDir, $relayTopic[1]);
        $stmt->bindValue(':topicid', $relayTopicId,
            $relayTopicId === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':topicctx', $relayTopicCtxEnc,
            $relayTopicCtxEnc === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':asks',
            typedAsksEnc($dataDir, $mergedAsks), SQLITE3_TEXT);
        $stmt->bindValue(':bind', mcpBindEnc($dataDir, $input), SQLITE3_TEXT);
        $stmt->bindValue(':seats', json_encode($merged), SQLITE3_TEXT);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
        $stmt->bindValue(':id', $existing['assignment_id'], SQLITE3_TEXT);
        $stmt->execute();
        /* Enqueue-once must not return a stranded claim as if
           live (2026-12-21 trap): re-pend it so the next worker
           poll claims it with a fresh capability. */
        $status = $existing['status']; $repended = false;
        if (assignmentStranded($existing, $now)) {
            $existing['session_expires'] =
                intval($session['expires_at']);
            $repended = rependAssignment($db, $dataDir,
                $existing, $tenant, $now);
            if ($repended) $status = 'pending';
        }
        echo json_encode(['ok' => true,
            'assignment_id' => $existing['assignment_id'],
            'scope' => $scope, 'status' => $status,
            'transport' => $transport,
            'discord_channel_id' => $discordChannelId ?? ($existing['discord_channel_id'] ?? null),
            'existing' => true, 'repended' => $repended,
            'typed_answers' => fetchTypedAnswers($db, $dataDir,
                $session['session_id'], $scope)]);
        exit;
    }
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    // Issue the agent capability server-side; it is encrypted at
    // rest and returned only to the authenticated worker on claim.
    $cap = vB64u(random_bytes(32));
    $storedName = storedDisplayName($dataDir, 'Sage');
    $enc = encryptVoiceSecret($dataDir, $cap);
    if ($storedName === null || $enc === null) {
        vfail(503, 'Voice setup could not encrypt the assignment.',
            ['code' => 'voice_setup_unavailable']);
    }
    $stmt = $db->prepare('INSERT INTO voice_capabilities
        (cap_hash, session_id, seat, scope, kind, display_name, consent, expires_at)
        VALUES (:hash, :sid, :seat, :scope, :kind, :name, 0, :exp)');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', 'agent-' . $scope, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':kind', 'agent', SQLITE3_TEXT);
    $stmt->bindValue(':name', $storedName, SQLITE3_TEXT);
    $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
    $stmt->execute();
    // Clear only expired rows; live ones returned above
    // (enqueue-once). Cancelled rows survive until expiry so
    // the worker that held them receives the cancellation.
    $stmt = $db->prepare('DELETE FROM voice_assignments
        WHERE session_id = :sid AND scope = :scope
        AND expires_at <= $now');
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->execute();
    $aid = vB64u(random_bytes(18));
    $stmt = $db->prepare('INSERT INTO voice_assignments
        (assignment_id, session_id, room, scope, skin, agent_cap_enc,
         seats_json, status, created_at, updated_at, updated_ms,
         expires_at,
         mcp_bind_enc, typed_asks_enc, transport, director_json,
         steward_model, facilitator_voice, steward_voice,
         lk_facilitator_voice, lk_steward_voice,
         topic_id, topic_context_enc, discord_channel_id)
        VALUES (:id, :sid, :room, :scope, :skin, :cap, :seats,
         \'pending\', :now, :now, :nowms, :exp, :bind, :asks,
         :transport, :director, :model, :facvoice, :stewvoice,
         :lkfac, :lkstew, :topicid, :topicctx, :dchan)');
    $stmt->bindValue(':dchan', $discordChannelId,
        $discordChannelId === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $insModel = $relayModel !== null ? $relayModel : $carryModel;
    $insFac = $relayFacVoice !== null ? $relayFacVoice
        : $carryFacVoice;
    $insStew = $relayStewVoice !== null ? $relayStewVoice
        : $carryStewVoice;
    $stmt->bindValue(':model', $insModel,
        $insModel === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $stmt->bindValue(':facvoice', $insFac,
        $insFac === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $stmt->bindValue(':stewvoice', $insStew,
        $insStew === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $insLkFac = $relayLkFac !== null ? $relayLkFac : $carryLkFac;
    $insLkStew = $relayLkStew !== null ? $relayLkStew
        : $carryLkStew;
    $stmt->bindValue(':lkfac', $insLkFac,
        $insLkFac === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $stmt->bindValue(':lkstew', $insLkStew,
        $insLkStew === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $insTopicId = $relayTopic !== null ? $relayTopic[0]
        : $carryTopicId;
    $insTopicCtxEnc = $relayTopic !== null
        ? topicContextEnc($dataDir, $relayTopic[1])
        : $carryTopicCtxEnc;
    $stmt->bindValue(':topicid', $insTopicId,
        $insTopicId === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $stmt->bindValue(':topicctx', $insTopicCtxEnc,
        $insTopicCtxEnc === null ? SQLITE3_NULL
            : SQLITE3_TEXT);
    $stmt->bindValue(':transport', $transport, SQLITE3_TEXT);
    $stmt->bindValue(':director', $carryDirector, SQLITE3_TEXT);
    $bindEnc = mcpBindEnc($dataDir, $input);
    $stmt->bindValue(':bind', $bindEnc !== null ? $bindEnc : $carryBind,
        SQLITE3_TEXT);
    $stmt->bindValue(':asks',
        typedAsksEnc($dataDir, mergeTypedAsks($carryAsks,
            cleanTypedAsks($input))),
        SQLITE3_TEXT);
    $stmt->bindValue(':id', $aid, SQLITE3_TEXT);
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':room', $session['room'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
    $stmt->bindValue(':cap', json_encode($enc), SQLITE3_TEXT);
    $stmt->bindValue(':seats', json_encode($seats), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':exp', min(intval($session['expires_at']),
            $now + (isPrivateScope($scope)
                ? max(120, min(1800, intval($tenant['private_minutes'] ?? 10) * 60))
                : $capTtl)), SQLITE3_INTEGER);
    $stmt->execute();
    echo json_encode(['ok' => true, 'assignment_id' => $aid,
        'scope' => $scope, 'status' => 'pending',
        'transport' => $transport,
        'discord_channel_id' => $discordChannelId,
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], $scope)]);
    exit;
}
if ($action === 'assignment_update') {
    // Host relays seat consent changes / cancellation. Consent
    // can only be recorded as the seat stated it in-room; the
    // worker treats absent/false as never transcribe, and a
    // revocation update opts the seat out live.
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $scope = $input['scope'] ?? '';
    $transport = cleanVoiceTransport($input, 'transport', null);
    if ($transport === 'discord' && isPrivateScope((string)$scope)) {
        vfail(403, 'Private voice stays on LiveKit; Discord backup is for the group Sage.',
            ['code' => 'discord_private_refused']);
    }
    if (isPrivateScope((string)$scope)
        && ($input['cancel'] ?? false) !== true) {
        vfail(403, 'Private consent is the seat\'s own; cancel only.',
            ['code' => 'private_scope_seat_owned']);
    }
    if (!isPrivateScope((string)$scope)) {
        recordVoiceGate($db, $session['session_id'],
            $input['skin'] ?? '', cleanSeatConsent($input['seats'] ?? []), $now);
    }
    ackTypedAnswers($db, $session['session_id'], (string)$scope,
        $input['typed_answer_acks'] ?? []);
    if (($input['cancel'] ?? false) === true) {
        $stmt = $db->prepare("UPDATE voice_assignments SET status = 'cancelled',
            updated_at = :now, updated_ms = :nowms
            WHERE session_id = :sid AND scope = :scope");
    } else {
        /* Jason, 2026-12-21: assignment expires ~15 min after
           enqueue; relaying consent into the expired claimed row
           reported updated=1, so the host never re-enqueued and
           Steward silently stopped hearing. Only live rows
           update, and a live relay extends the assignment —
           EXCEPT a claimed row no worker ever joined: host
           heartbeat extending it was the 2026-12-21 trap, so
           unjoined claimed rows keep their expiry and fall
           back to re-pending instead. */
        $selAsks = $db->prepare('SELECT assignment_id,
            session_id, scope, skin, status, typed_asks_enc, transport,
            claimed_at, joined_at, created_at, expires_at,
            discord_channel_id
            FROM voice_assignments WHERE session_id = :sid
            AND scope = :scope
            AND status IN (\'pending\', \'claimed\')
            AND expires_at > :now');
        $selAsks->bindValue(':sid', $session['session_id'],
            SQLITE3_TEXT);
        $selAsks->bindValue(':scope', (string)$scope,
            SQLITE3_TEXT);
        $selAsks->bindValue(':now', $now, SQLITE3_INTEGER);
        $askRow = $selAsks->execute()->fetchArray(SQLITE3_ASSOC);
        if ($askRow && $transport !== null
                && assignmentTransport($askRow) !== $transport) {
            /* Transport switch via heartbeat relay: cancel the
               old row (its worker gets the cancellation on its
               next poll) and report updated=0 so the host
               re-enqueues on the new transport through
               assign_facilitator, which carries steering/asks/
               binding over from the just-cancelled row. */
            $stmt = $db->prepare("UPDATE voice_assignments
                SET status = 'cancelled', updated_at = :now,
                updated_ms = :nowms
                WHERE assignment_id = :id");
            $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
            $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
            $stmt->bindValue(':id', $askRow['assignment_id'],
                SQLITE3_TEXT);
            $stmt->execute();
            echo json_encode(['ok' => true, 'updated' => 0,
                'repended' => false, 'transport_switched' => true,
                'transport' => $transport,
                'typed_answers' => fetchTypedAnswers($db, $dataDir,
                    $session['session_id'], (string)$scope)]);
            exit;
        }
        $updDiscordChannelId = null;
        if ($askRow && assignmentTransport($askRow) === 'discord') {
            $updSkin = strtolower(trim((string)(
                ($input['skin'] ?? '') !== ''
                    ? $input['skin']
                    : ($askRow['skin'] ?? ($session['skin'] ?? '')))));
            $reqChan = array_key_exists('discord_channel_id', $input)
                ? cleanDiscordChannelId($input['discord_channel_id'] ?? null)
                : cleanDiscordChannelId($askRow['discord_channel_id'] ?? null);
            $updDiscordChannelId = resolveDiscordChannelForSkin(
                $db, $updSkin, $reqChan, $now);
        }
        $mergedAsks = mergeTypedAsks(
            $askRow ? typedAsksDec($dataDir, $askRow) : [],
            cleanTypedAsks($input));
        [$updFacVoice, $updStewVoice] =
            discordVoicesFromInput($input);
        [$updLkFac, $updLkStew] =
            livekitVoicesFromInput($input);
        $stmt = $db->prepare('UPDATE voice_assignments SET seats_json = :seats,
            updated_at = :now, updated_ms = :nowms,
            typed_asks_enc = :asks,
            steward_model = COALESCE(:model, steward_model),
            facilitator_voice =
                COALESCE(:facvoice, facilitator_voice),
            steward_voice = COALESCE(:stewvoice, steward_voice),
            lk_facilitator_voice =
                COALESCE(:lkfac, lk_facilitator_voice),
            lk_steward_voice =
                COALESCE(:lkstew, lk_steward_voice),
            topic_id = COALESCE(:topicid, topic_id),
            topic_context_enc =
                COALESCE(:topicctx, topic_context_enc),
            discord_channel_id =
                COALESCE(:dchan, discord_channel_id),
            expires_at = CASE WHEN status = \'pending\'
                OR joined_at > :now - 90
                THEN MAX(expires_at, MIN(:exp, :now + 900))
                ELSE expires_at END,
            mcp_bind_enc = COALESCE(:bind, mcp_bind_enc)
            WHERE session_id = :sid AND scope = :scope
            AND status IN (\'pending\', \'claimed\')
            AND expires_at > :now');
        $stmt->bindValue(':dchan', $updDiscordChannelId,
            $updDiscordChannelId === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':asks',
            typedAsksEnc($dataDir, $mergedAsks), SQLITE3_TEXT);
        $updModel = stewardModelFromInput($input);
        $stmt->bindValue(':model', $updModel,
            $updModel === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':facvoice', $updFacVoice,
            $updFacVoice === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':stewvoice', $updStewVoice,
            $updStewVoice === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':lkfac', $updLkFac,
            $updLkFac === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $stmt->bindValue(':lkstew', $updLkStew,
            $updLkStew === null ? SQLITE3_NULL : SQLITE3_TEXT);
        $updTopic = topicFromInput($input);
        $updTopicId = $updTopic === null ? null
            : $updTopic[0];
        $updTopicCtxEnc = $updTopic === null ? null
            : topicContextEnc($dataDir, $updTopic[1]);
        $stmt->bindValue(':topicid', $updTopicId,
            $updTopicId === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':topicctx', $updTopicCtxEnc,
            $updTopicCtxEnc === null ? SQLITE3_NULL
                : SQLITE3_TEXT);
        $stmt->bindValue(':exp', intval($session['expires_at']),
            SQLITE3_INTEGER);
        $stmt->bindValue(':bind', mcpBindEnc($dataDir, $input), SQLITE3_TEXT);
        $stmt->bindValue(':seats', json_encode(cleanSeatConsent($input['seats'] ?? [])), SQLITE3_TEXT);
    }
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', (string)$scope, SQLITE3_TEXT);
    $stmt->execute();
    $updated = $db->changes(); $repended = false;
    /* Dead-worker lease: a claimed row whose heartbeat went
       stale re-pends here (fresh capability) and reports
       updated=0, so the host re-enqueues and the next worker
       poll claims it instead of relaying into dead air. */
    if (($input['cancel'] ?? false) !== true
            && isset($askRow) && $askRow
            && assignmentStranded($askRow, $now)) {
        $askRow['session_expires'] = intval($session['expires_at']);
        $repended = rependAssignment($db, $dataDir, $askRow,
            sessionTenantFor($tenants, (string)$session['tenant']), $now);
        if ($repended) $updated = 0;
    }
    echo json_encode(['ok' => true, 'updated' => $updated,
        'repended' => $repended,
        'transport' => $transport
            ?? (isset($askRow) && $askRow
                ? assignmentTransport($askRow) : 'livekit'),
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], (string)$scope)]);
    exit;
}
if ($action === 'typed_answers_fetch'
        || $action === 'typed_answers_ack') {
    /* Host fetch of worker typed answers for sealed routing
       to askers (steward_only) / chat echo (group). Fetch
       replays until acked; ack (ids routed successfully)
       deletes. Acks may also ride assignment_update /
       assign_facilitator as typed_answer_acks. */
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $scope = (string)($input['scope'] ?? 'whole');
    $acked = ackTypedAnswers($db, $session['session_id'],
        $scope, $input['typed_answer_acks']
            ?? $input['ack_ids'] ?? []);
    echo json_encode(['ok' => true, 'acked' => $acked,
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], $scope)]);
    exit;
}
if ($action === 'typed_answer' || $action === 'typed_answers') {
    /* Worker return channel: answers keyed by stable ask id,
       stored encrypted until the host acks routing them.
       Duplicate/dropped asks ack via typed_ask_acks so they
       clear server-side instead of replaying forever. */
    if (!workerAuthorized($dataDir, $input)) {
        vfail(403, 'Worker not recognized.', ['code' => 'bad_worker_key']);
    }
    $sessionId = (string)($input['session_id'] ?? '');
    $scope = (string)($input['scope'] ?? 'whole');
    if (!vId($sessionId, 64) || !validVoiceScope($scope)) {
        vfail(400, 'Invalid typed answer routing');
    }
    $stored = storeTypedAnswers($db, $dataDir, $sessionId,
        $scope, $input, $now);
    $cleared = clearTypedAsks($db, $dataDir, $sessionId,
        $scope, $input['typed_ask_acks'] ?? []);
    echo json_encode(['ok' => true, 'stored' => $stored,
        'asks_cleared' => $cleared]);
    exit;
}
if ($action === 'assignment_poll') {
    if (!workerAuthorized($dataDir, $input)) {
        vfail(403, 'Worker not recognized.', ['code' => 'bad_worker_key']);
    }
    $workerId = vId($input['worker_id'] ?? '', 64) ? $input['worker_id'] : 'worker';
    /* Transport routing: a poll claims only assignments on its
       own transport and receives updates only for its own
       claimed rows on that transport. Legacy workers send no
       worker_kind and keep claiming LiveKit rows. */
    $workerKind = cleanVoiceTransport($input, 'worker_kind', 'livekit');
    if ($workerKind === 'discord'
            && isset($input['discord_channels'])
            && is_array($input['discord_channels'])) {
        syncDiscordChannels($db, $input['discord_channels'], $now);
    }
    $since = intval($input['since'] ?? 0);
    /* Millisecond cursor (2026-12-23): since/server_time are
       integer seconds, so an update stamped in the same second
       as the previous poll compared equal to the cursor and
       waited for a later-second update (BYOK partials arrived
       with the result at generation end). Workers now cursor
       on since_ms/server_time_ms; since stays for the legacy
       NULL-updated_ms replay fallback below and for workers
       that predate since_ms (derive their ms cursor from the
       second cursor instead of replaying every stamped row). */
    $sinceMs = intval($input['since_ms'] ?? 0);
    if ($sinceMs <= 0 && $since > 0) $sinceMs = $since * 1000;
    if ($since <= 0 && $sinceMs > 0)
        $since = intdiv($sinceMs, 1000);
    /* Answers may also ride the poll body (duplicate-poll
       return): stored encrypted until the host acks routing. */
    if (!empty($input['session_id']) && !empty($input['scope'])
            && vId((string)$input['session_id'], 64)
            && validVoiceScope((string)$input['scope'])) {
        storeTypedAnswers($db, $dataDir,
            (string)$input['session_id'],
            (string)$input['scope'], $input, $now);
    }
    /* Ask acks (duplicate/dropped, no answer text): clear those
       asks so they stop replaying. Entries carry their own
       session/scope routing. */
    foreach (array_slice((array)($input['typed_ask_acks'] ?? []),
            0, 50) as $ack) {
        if (is_array($ack)
                && vId((string)($ack['session_id'] ?? ''), 64)
                && validVoiceScope((string)($ack['scope'] ?? ''))) {
            clearTypedAsks($db, $dataDir,
                (string)$ack['session_id'],
                (string)$ack['scope'], [$ack['id'] ?? '']);
        }
    }
    /* Running report: the worker names assignments it actually
       joined. That stamp (joined_at) is what lets host
       heartbeat extend expiry; unjoined claims never extend. */
    foreach (array_slice(
            (array)($input['running_assignment_ids'] ?? []),
            0, 50) as $aid) {
        if (!is_string($aid) || !vId($aid, 64)) continue;
        $stmt = $db->prepare("UPDATE voice_assignments
            SET joined_at = :now,
            announced_at = COALESCE(announced_at, :now)
            WHERE assignment_id = :id
            AND worker_id = :wid AND status = 'claimed'
            AND transport = :kind
            AND (joined_at IS NULL OR joined_at < :now - 10)");
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->bindValue(':id', $aid, SQLITE3_TEXT);
        $stmt->bindValue(':kind', $workerKind, SQLITE3_TEXT);
        $stmt->bindValue(':wid', $workerId, SQLITE3_TEXT);
        $stmt->execute();
    }
    /* Explicit re-pending: this worker says a claimed assignment
       is NOT running here (restart, start degrade, session
       died). Fresh capability, back to pending, claimable in
       this same poll below. Only its own claims. */
    $repended = 0;
    foreach (array_slice(
            (array)($input['repend_assignment_ids'] ?? []),
            0, 50) as $aid) {
        if (!is_string($aid) || !vId($aid, 64)) continue;
        $stmt = $db->prepare('SELECT a.*,
            s.tenant AS tenant_name,
            s.expires_at AS session_expires
            FROM voice_assignments a
            JOIN voice_sessions s
              ON s.session_id = a.session_id
            WHERE a.assignment_id = :id
            AND a.worker_id = :wid
            AND a.transport = :kind
            AND a.status = \'claimed\'');
        $stmt->bindValue(':id', $aid, SQLITE3_TEXT);
        $stmt->bindValue(':kind', $workerKind, SQLITE3_TEXT);
        $stmt->bindValue(':wid', $workerId, SQLITE3_TEXT);
        $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if ($row && rependAssignment($db, $dataDir, $row,
                sessionTenantFor($tenants, (string)$row['tenant_name']), $now)) {
            $repended++;
        }
    }
    /* Stale-claim sweep: claimed with no fresh heartbeat —
       never joined past grace, or joined then the worker
       died/slept (joined_at heartbeat stale). Re-pend with a
       fresh capability instead of stranding the room. */
    $res = $db->query("SELECT a.*, s.tenant AS tenant_name,
        s.expires_at AS session_expires
        FROM voice_assignments a
        JOIN voice_sessions s ON s.session_id = a.session_id
        WHERE a.status = 'claimed'
        AND a.transport = '$workerKind'
        AND a.expires_at > $now
        AND ((a.joined_at IS NULL
              AND COALESCE(a.claimed_at, a.created_at) < "
        . ($now - 90) . ")
             OR a.joined_at < " . ($now - 90) . ') LIMIT 20');
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        if (rependAssignment($db, $dataDir, $row,
                sessionTenantFor($tenants, (string)$row['tenant_name']), $now)) {
            $repended++;
        }
    }
    // Claim pending assignments atomically, oldest first, capped
    // per poll so one worker cannot drain the queue unboundedly.
    $maxClaims = array_key_exists('max_claims', $input)
        ? max(0, min(20, intval($input['max_claims']))) : 20;
    $claimed = [];
    $res = $maxClaims > 0 ? $db->query("SELECT * FROM voice_assignments
        WHERE status = 'pending' AND expires_at > $now
        AND transport = '$workerKind'
        ORDER BY created_at ASC LIMIT $maxClaims") : false;
    while ($res && ($row = $res->fetchArray(SQLITE3_ASSOC))) {
        /* Decrypt BEFORE claiming (2026-12-21 trap: claim-then-
           decrypt-fail stranded the row claimed forever). An
           undecryptable assignment stays pending, visible. */
        $cap = decryptVoiceSecret($dataDir, json_decode((string)$row['agent_cap_enc'], true));
        if ($cap === null) continue;
        $stmt = $db->prepare("UPDATE voice_assignments SET status = 'claimed',
            worker_id = :wid, updated_at = :now,
            updated_ms = :nowms,
            claimed_at = :now, joined_at = NULL
            WHERE assignment_id = :id AND status = 'pending'");
        $stmt->bindValue(':wid', $workerId, SQLITE3_TEXT);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
        $stmt->bindValue(':id', $row['assignment_id'], SQLITE3_TEXT);
        $stmt->execute();
        if ($db->changes() !== 1) continue;
        $claimed[] = ['assignment_id' => $row['assignment_id'],
            'transport' => assignmentTransport($row),
            'room' => $row['room'], 'scope' => $row['scope'],
            'private' => isPrivateScope((string)$row['scope']),
            'caps' => isPrivateScope((string)$row['scope'])
                ? ['maxParticipants' => 1, 'maxDurationMinutes' => 10,
                   'maxTokens' => 4000, 'maxTranscriptTurns' => 12,
                   'maxParticipantMinutes' => 10] : null,
            'skin' => $row['skin'], 'capability' => $cap,
            'mcp_binding' => mcpBindDec($dataDir, $row),
            'seats' => json_decode((string)$row['seats_json'], true) ?: [],
            'typed_asks' => typedAsksDec($dataDir, $row),
            'steward_model' => $row['steward_model'] ?? null,
            'topic_id' => $row['topic_id'] ?? null,
            'topic_context' =>
                topicContextDec($dataDir, $row),
            'facilitator_voice' =>
                $row['facilitator_voice'] ?? null,
            'steward_voice' => $row['steward_voice'] ?? null,
            'livekit_facilitator_voice' =>
                $row['lk_facilitator_voice'] ?? null,
            'livekit_steward_voice' =>
                $row['lk_steward_voice'] ?? null,
            'discord_channel_id' =>
                $row['discord_channel_id'] ?? null,
            'session_id' => $row['session_id'],
            'announced' => !empty($row['announced_at']),
            'expires_at' => intval($row['expires_at'])];
    }
    // Updates for assignments this worker already claimed:
    // consent changes and cancellations since its last poll.
    // server_time_ms is captured here, after claiming (so the
    // claim stamp itself is behind the cursor and does not
    // replay as an update next poll) and before the updates
    // query (so a write landing during the query stamps after
    // the cursor and is picked up next poll, never skipped).
    // Legacy rows with no updated_ms replay on a one-second
    // updated_at window; worker ask/verbatim dedupe absorbs
    // the replay.
    $serverMs = nowMs();
    $updates = [];
    $stmt = $db->prepare('SELECT * FROM voice_assignments
        WHERE worker_id = :wid
        AND (updated_ms > :since_ms
             OR (updated_ms IS NULL
                 AND updated_at >= :since_replay))
        AND transport = :kind
        AND status IN (\'claimed\', \'cancelled\') LIMIT 50');
    $stmt->bindValue(':wid', $workerId, SQLITE3_TEXT);
    $stmt->bindValue(':kind', $workerKind, SQLITE3_TEXT);
    $stmt->bindValue(':since_ms', $sinceMs, SQLITE3_INTEGER);
    $stmt->bindValue(':since_replay', $since - 1,
        SQLITE3_INTEGER);
    $res = $stmt->execute();
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        if (in_array($row['assignment_id'], array_column($claimed, 'assignment_id'), true)) continue;
        $updates[] = ['assignment_id' => $row['assignment_id'],
            'transport' => assignmentTransport($row),
            'room' => $row['room'], 'scope' => $row['scope'],
            'cancelled' => $row['status'] === 'cancelled',
            'mcp_binding' => mcpBindDec($dataDir, $row),
            'seats' => json_decode((string)$row['seats_json'], true) ?: [],
            'typed_asks' => typedAsksDec($dataDir, $row),
            'steward_model' => $row['steward_model'] ?? null,
            'topic_id' => $row['topic_id'] ?? null,
            'topic_context' =>
                topicContextDec($dataDir, $row),
            'facilitator_voice' =>
                $row['facilitator_voice'] ?? null,
            'steward_voice' => $row['steward_voice'] ?? null,
            'livekit_facilitator_voice' =>
                $row['lk_facilitator_voice'] ?? null,
            'livekit_steward_voice' =>
                $row['lk_steward_voice'] ?? null,
            'discord_channel_id' =>
                $row['discord_channel_id'] ?? null,
            'session_id' => $row['session_id'],
            'expires_at' => intval($row['expires_at']),
            'steering' => (json_decode((string)($row['director_json'] ?? '{}'), true)['steering'] ?? []),
            'verbatim' => (json_decode((string)($row['director_json'] ?? '{}'), true)['verbatim'] ?? null),
            'speech_queue' => (json_decode((string)($row['director_json'] ?? '{}'), true)['speech_queue'] ?? [])];
    }
    /* Authoritative live claimed assignment IDs for this worker
       (m132): expired assignments are hard-deleted above without a
       cancelled update, so workers reconcile against live_assignment_ids
       and evict stale/expired rooms instead of routing hearing to them. */
    $liveIds = [];
    $liveStmt = $db->prepare('SELECT assignment_id FROM voice_assignments
        WHERE worker_id = :wid AND transport = :kind
        AND status = \'claimed\' AND expires_at > :now');
    $liveStmt->bindValue(':wid', $workerId, SQLITE3_TEXT);
    $liveStmt->bindValue(':kind', $workerKind, SQLITE3_TEXT);
    $liveStmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $liveRes = $liveStmt->execute();
    while ($liveRes && ($lr = $liveRes->fetchArray(SQLITE3_ASSOC))) {
        $liveIds[] = (string)$lr['assignment_id'];
    }
    echo json_encode(['ok' => true, 'assignments' => $claimed,
        'updates' => $updates, 'repended' => $repended,
        'live_assignment_ids' => $liveIds,
        'worker_kind' => $workerKind,
        'server_time' => $now,
        'server_time_ms' => $serverMs]);
    exit;
}

if ($action === 'director_steer') {
    // Flagship (via host session) pushes steering notes and/or a
    // verbatim escalation line; worker picks them up on next poll.
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $scope = (string)($input['scope'] ?? '');
    if (isPrivateScope($scope)) {
        vfail(403, 'Private conversations take no director steering.',
            ['code' => 'private_scope_no_director']);
    }
    $notes = [];
    foreach ((array)($input['steering'] ?? []) as $n) {
        $n = substr(trim((string)$n), 0, 500);
        if ($n !== '') $notes[] = $n;
    }
    $verbatim = substr(trim((string)($input['verbatim'] ?? '')), 0, 600);
    // Append, never replace: read the live row, add new notes with
    // ids so poll replay dedupes worker-side; verbatim carries an
    // id for the same reason. Malformed stored JSON degrades to
    // an empty director record, never a crash.
    $sel = $db->prepare('SELECT director_json FROM voice_assignments
        WHERE session_id = :sid AND scope = :scope
        AND status != \'cancelled\'');
    $sel->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $sel->bindValue(':scope', $scope, SQLITE3_TEXT);
    $row = $sel->execute()->fetchArray(SQLITE3_ASSOC);
    $prev = $row ? json_decode((string)($row['director_json'] ?? '{}'), true) : null;
    if (!is_array($prev)) $prev = [];
    /* One record shape shared with the MCP writer
       (cap_director_steer in mcp/lib.php): steering is a list of
       id-stamped notes, verbatim is an id-stamped line or null,
       seen_client_ids carries MCP retry dedupe. Both writers
       preserve every field they do not change, normalizing any
       legacy plain-string notes/verbatim to id-stamped form. */
    $steering = [];
    foreach ((array)($prev['steering'] ?? []) as $old) {
        if (is_array($old) && isset($old['text'])) {
            $text = substr(trim((string)$old['text']), 0, 500);
            if ($text === '') continue;
            $id = (string)($old['id'] ?? '');
            $steering[] = ['id' => $id !== '' ? $id
                : 'legacy-' . md5($text), 'text' => $text];
        } elseif (is_string($old) && trim($old) !== '') {
            $text = substr(trim($old), 0, 500);
            $steering[] = ['id' => 'legacy-' . md5($text),
                'text' => $text];
        }
    }
    foreach ($notes as $n)
        $steering[] = ['id' => bin2hex(random_bytes(8)), 'text' => $n];
    $prevVerbatim = $prev['verbatim'] ?? null;
    if (is_array($prevVerbatim) && isset($prevVerbatim['text'])) {
        $vText = substr(trim((string)$prevVerbatim['text']), 0, 600);
        $vId = (string)($prevVerbatim['id'] ?? '');
        $prevVerbatim = $vText === '' ? null
            : ['id' => $vId !== '' ? $vId : 'legacy-' . md5($vText),
                'text' => $vText];
    } elseif (is_string($prevVerbatim) && trim($prevVerbatim) !== '') {
        $vText = substr(trim($prevVerbatim), 0, 600);
        $prevVerbatim = ['id' => 'legacy-' . md5($vText),
            'text' => $vText];
    } else {
        $prevVerbatim = null;
    }
    $seen = [];
    foreach ((array)($prev['seen_client_ids'] ?? []) as $cid) {
        if (is_string($cid) && $cid !== '') $seen[] = $cid;
    }
    $director = ['steering' => array_slice($steering, -10),
        'speech_queue' => array_slice(
            is_array($prev['speech_queue'] ?? null)
                ? $prev['speech_queue'] : [], -20),
        'verbatim' => $verbatim !== ''
            ? ['id' => bin2hex(random_bytes(8)), 'text' => $verbatim]
            : $prevVerbatim,
        'seen_client_ids' => array_slice($seen, -50)];
    $stmt = $db->prepare('UPDATE voice_assignments
        SET director_json = :d, updated_at = :now,
        updated_ms = :nowms
        WHERE session_id = :sid AND scope = :scope
        AND status != \'cancelled\'');
    $stmt->bindValue(':d', json_encode($director), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->execute();
    echo json_encode(['ok' => true, 'updated' => $db->changes()]);
    exit;
}
if ($action === 'private_start' || $action === 'private_stop') {
    /* Participant-initiated private AI voice conversation. The seat
       proves itself with its own single-use capability (any person
       scope); no host relay, so the host neither hears nor approves
       content. Consent must be explicit true in this request —
       starting is the consent act, and the UI states it plainly.
       Veiled seats are refused: private voice is never a way
       around the Veil. Veil and vanilla are derived server-side
       from host-authenticated room/seat records; any veiled or
       skin fields in this request are ignored. Unknown gate
       state fails closed. */
    $cap = $input['capability'] ?? '';
    if (!is_string($cap) || strlen($cap) < 20) vfail(400, 'Capability required');
    $stmt = $db->prepare('SELECT c.*, s.tenant, s.room, s.skin AS session_skin,
        s.expires_at AS session_expires
        FROM voice_capabilities c
        JOIN voice_sessions s ON s.session_id = c.session_id
        WHERE c.cap_hash = :hash');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row || $row['kind'] !== 'person') {
        vfail(403, 'Voice capability not recognized or expired.',
            ['code' => 'bad_capability']);
    }
    $tenant = $tenants[$row['tenant']] ?? null;
    if (!tenantConfigReady($tenant, $dataDir)) {
        vfail(503, 'Host voice account gone or incomplete.',
            ['code' => 'voice_not_configured']);
    }
    $scope = 'private-' . $row['seat'];
    if ($action === 'private_start') {
        if (($input['consent'] ?? false) !== true) {
            vfail(403, 'Private voice needs your explicit consent.',
                ['code' => 'private_consent_required']);
        }
        /* Steward private voice: veiled seat heard anonymously,
           one seat/device full-duplex (Jason, 2026-12-22). */
        $gateSkin = privateGateSkinOrFail($db, $row['session_id'],
            $row['seat'], $row['session_skin'] ?? '', true);
        // Cost caps: concurrent private sessions per room session,
        // and starts per seat per hour. Degrade plainly, never bill.
        $maxConc = max(1, min(20, intval($tenant['private_max_concurrent'] ?? 4)));
        $stmt = $db->prepare("SELECT COUNT(*) AS n FROM voice_assignments
            WHERE session_id = :sid AND scope LIKE 'private-%'
            AND status IN ('pending','claimed') AND expires_at > :now");
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $conc = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        $stmt = $db->prepare('SELECT COUNT(*) AS n FROM voice_private_starts
            WHERE session_id = :sid AND seat = :seat
            AND created_at > :since');
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
        $stmt->bindValue(':since', $now - 3600, SQLITE3_INTEGER);
        $starts = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if (intval($starts['n'] ?? 0) >= 6) {
            vfail(429, 'Private voice is at its limit for now.',
                ['code' => 'private_start_rate_cap']);
        }
    }
    // Claim the presented capability atomically; replay refused.
    $stmt = $db->prepare('UPDATE voice_capabilities SET used_at = :now
        WHERE cap_hash = :hash AND used_at IS NULL');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->execute();
    if ($db->changes() !== 1) {
        vfail(403, 'Voice capability already used.',
            ['code' => 'capability_spent']);
    }
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    $mintCap = function ($capScope, $consent, $veiled = 0)
            use ($db, $row, $now, $capTtl) {
        $c = vB64u(random_bytes(32));
        $stmt = $db->prepare('INSERT INTO voice_capabilities
            (cap_hash, session_id, seat, scope, kind, display_name, consent, veiled, expires_at)
            VALUES (:hash, :sid, :seat, :scope, :kind, :name, :consent, :veiled, :exp)');
        $stmt->bindValue(':hash', vHash($c), SQLITE3_TEXT);
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
        $stmt->bindValue(':scope', $capScope, SQLITE3_TEXT);
        $stmt->bindValue(':kind', 'person', SQLITE3_TEXT);
        $stmt->bindValue(':name', $row['display_name'], SQLITE3_TEXT);
        $stmt->bindValue(':consent', $consent, SQLITE3_INTEGER);
        $stmt->bindValue(':veiled', $veiled, SQLITE3_INTEGER);
        $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
        $stmt->execute();
        return $c;
    };
    // Rotation for the scope they came from, always returned.
    $capNext = $mintCap($row['scope'],
        intval($row['consent'] ?? 0),
        intval($row['veiled'] ?? 0));
    if ($action === 'private_stop') {
        $stmt = $db->prepare("UPDATE voice_assignments
            SET status = 'cancelled', updated_at = :now,
            updated_ms = :nowms
            WHERE session_id = :sid AND scope = :scope");
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
        $stmt->execute();
        echo json_encode(['ok' => true, 'scope' => $scope,
            'stopped' => true, 'capability_next' => $capNext]);
        exit;
    }
    // Enqueue-once per seat: a live private assignment is reused.
    $stmt = $db->prepare("SELECT assignment_id, session_id, scope,
        status, claimed_at, joined_at, created_at, expires_at
        FROM voice_assignments
        WHERE session_id = :sid AND scope = :scope
        AND status IN ('pending','claimed') AND expires_at > :now");
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $existing = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$existing && intval($conc['n'] ?? 0) >= $maxConc) {
        vfail(429, 'Private voice is at its limit for now.',
            ['code' => 'private_concurrent_cap',
             'capability_next' => $capNext]);
    }
    $privateCap = $mintCap($scope, 1);
    $minutes = max(2, min(30, intval($tenant['private_minutes'] ?? 10)));
    if ($existing) {
        $status = $existing['status'];
        if (assignmentStranded($existing, $now)) {
            $existing['session_expires'] =
                intval($row['session_expires']);
            if (rependAssignment($db, $dataDir, $existing,
                    $tenant, $now)) {
                $status = 'pending';
            }
        }
        echo json_encode(['ok' => true, 'scope' => $scope,
            'assignment_id' => $existing['assignment_id'],
            'status' => $status, 'existing' => true,
            'private_capability' => $privateCap,
            'capability_next' => $capNext,
            'expires_at' => $now + $minutes * 60]);
        exit;
    }
    $agentCap = vB64u(random_bytes(32));
    $storedName = storedDisplayName($dataDir, 'Sage');
    $enc = encryptVoiceSecret($dataDir, $agentCap);
    if ($storedName === null || $enc === null) {
        vfail(503, 'Voice setup could not encrypt the assignment.',
            ['code' => 'voice_setup_unavailable',
             'capability_next' => $capNext]);
    }
    $stmt = $db->prepare('INSERT INTO voice_capabilities
        (cap_hash, session_id, seat, scope, kind, display_name, consent, expires_at)
        VALUES (:hash, :sid, :seat, :scope, :kind, :name, 0, :exp)');
    $stmt->bindValue(':hash', vHash($agentCap), SQLITE3_TEXT);
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', 'agent-' . $scope, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':kind', 'agent', SQLITE3_TEXT);
    $stmt->bindValue(':name', $storedName, SQLITE3_TEXT);
    $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
    $stmt->execute();
    $skin = $gateSkin;
    $seats = ['seat-' . $row['seat'] => [
        'consentGranted' => true, 'name' => '', 'veiled' => false]];
    $aid = vB64u(random_bytes(18));
    $stmt = $db->prepare('INSERT INTO voice_assignments
        (assignment_id, session_id, room, scope, skin, agent_cap_enc,
         seats_json, status, created_at, updated_at, updated_ms,
         expires_at)
        VALUES (:id, :sid, :room, :scope, :skin, :cap, :seats,
         \'pending\', :now, :now, :nowms, :exp)');
    $stmt->bindValue(':id', $aid, SQLITE3_TEXT);
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':room', $row['room'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
    $stmt->bindValue(':cap', json_encode($enc), SQLITE3_TEXT);
    $stmt->bindValue(':seats', json_encode($seats), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':exp', min(intval($row['session_expires']),
        $now + $minutes * 60), SQLITE3_INTEGER);
    $stmt->execute();
    $stmt = $db->prepare('INSERT INTO voice_private_starts
        (session_id, seat, created_at) VALUES (:sid, :seat, :now)');
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();
    echo json_encode(['ok' => true, 'scope' => $scope,
        'assignment_id' => $aid, 'status' => 'pending',
        'private_capability' => $privateCap,
        'capability_next' => $capNext,
        'expires_at' => $now + $minutes * 60]);
    exit;
}
if ($action === 'pairwise_start' || $action === 'pairwise_stop') {
    /* Private-word voice (Jason, 2026-12-21): full-duplex
       two-seat conversation, no hold-to-talk, no AI assignment.
       Each seat proves itself with its own capability and
       explicit consent; the scope is derived server-side from
       the two seat ids, so neither seat (nor the host) can mint
       a room with anyone else. Both seats must be unveiled on a
       vanilla map (same gate as private AI voice). Caps reuse
       the private starts-per-hour limit. */
    $cap = $input['capability'] ?? '';
    $peer = $input['peer_seat'] ?? '';
    if (!is_string($cap) || strlen($cap) < 20 || !vId($peer)) {
        vfail(400, 'Capability and peer_seat required');
    }
    $stmt = $db->prepare('SELECT c.*, s.tenant, s.room,
        s.skin AS session_skin, s.expires_at AS session_expires
        FROM voice_capabilities c
        JOIN voice_sessions s ON s.session_id = c.session_id
        WHERE c.cap_hash = :hash');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row || $row['kind'] !== 'person' || $peer === $row['seat']) {
        vfail(403, 'Voice capability not recognized or expired.',
            ['code' => 'bad_capability']);
    }
    $tenant = $tenants[$row['tenant']] ?? null;
    if (!tenantConfigReady($tenant, $dataDir)) {
        vfail(503, 'Host voice account gone or incomplete.',
            ['code' => 'voice_not_configured']);
    }
    if ($action === 'pairwise_start') {
        if (($input['consent'] ?? false) !== true) {
            vfail(403, 'Private voice needs your explicit consent.',
                ['code' => 'private_consent_required']);
        }
        privateGateSkinOrFail($db, $row['session_id'], $row['seat'],
            $row['session_skin'] ?? '');
        privateGateSkinOrFail($db, $row['session_id'], $peer,
            $row['session_skin'] ?? '');
        $stmt = $db->prepare('SELECT COUNT(*) AS n
            FROM voice_private_starts WHERE session_id = :sid
            AND seat = :seat AND created_at > :since');
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
        $stmt->bindValue(':since', $now - 3600, SQLITE3_INTEGER);
        $starts = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if (intval($starts['n'] ?? 0) >= 6) {
            vfail(429, 'Private voice is at its limit for now.',
                ['code' => 'private_start_rate_cap']);
        }
    }
    $stmt = $db->prepare('UPDATE voice_capabilities SET used_at = :now
        WHERE cap_hash = :hash AND used_at IS NULL');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->execute();
    if ($db->changes() !== 1) {
        vfail(403, 'Voice capability already used.',
            ['code' => 'capability_spent']);
    }
    $pair = [$row['seat'], $peer]; sort($pair, SORT_STRING);
    $scope = 'pair-' . substr(hash('sha256',
        $row['session_id'] . '|' . implode('|', $pair)), 0, 32);
    $capTtl = max(120, min(3600,
        intval($tenant['capability_ttl_seconds'] ?? 900)));
    $mintCap = function ($capScope) use ($db, $row, $now, $capTtl) {
        $c = vB64u(random_bytes(32));
        $stmt = $db->prepare('INSERT INTO voice_capabilities
            (cap_hash, session_id, seat, scope, kind, display_name,
             consent, expires_at)
            VALUES (:hash, :sid, :seat, :scope, :kind, :name, 1, :exp)');
        $stmt->bindValue(':hash', vHash($c), SQLITE3_TEXT);
        $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
        $stmt->bindValue(':scope', $capScope, SQLITE3_TEXT);
        $stmt->bindValue(':kind', 'person', SQLITE3_TEXT);
        $stmt->bindValue(':name', $row['display_name'], SQLITE3_TEXT);
        $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
        $stmt->execute();
        return $c;
    };
    $capNext = $mintCap($row['scope']);
    if ($action === 'pairwise_stop') {
        echo json_encode(['ok' => true, 'scope' => $scope,
            'stopped' => true, 'capability_next' => $capNext]);
        exit;
    }
    $stmt = $db->prepare('INSERT INTO voice_private_starts
        (session_id, seat, created_at) VALUES (:sid, :seat, :now)');
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();
    $minutes = max(2, min(30, intval($tenant['private_minutes'] ?? 10)));
    echo json_encode(['ok' => true, 'scope' => $scope,
        'pairwise_capability' => $mintCap($scope),
        'capability_next' => $capNext,
        'expires_at' => $now + $minutes * 60]);
    exit;
}
if ($action === 'host_close') {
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
    echo json_encode(['ok' => true]);
    exit;
}
vfail(400, 'Unknown action');
