<?php
/**
 * Capades voice lane token service (LiveKit), 2026-12-18.
 *
 * Host-account model: a church/host tenant pays for voice; guests
 * only scan the room QR and never see a credential. The tenant's
 * LiveKit API key/secret live ONLY in a private config file outside
 * public_html: ~/domains/capades.io/capades-data/voice-tenants.json
 * (directory mode 700, file mode 600, never in the repo or a deploy
 * tar; only voice-tenants.example.json ships). The pre-2026-12-19
 * sibling location ~/domains/capades-data/voice-tenants.json is read
 * as a fallback. Without either file every action fails
 * closed with 503 voice_not_configured — no signup, no spend, and
 * the room simply runs without the voice lane.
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
 * here: seat ids are the relay's random ids, display name is the
 * participant's own chosen room name or "a participant" if Veiled.
 */
header('Content-Type: application/json');
$reqOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i', $reqOrigin)) {
    header('Access-Control-Allow-Origin: ' . $reqOrigin);
    header('Vary: Origin');
} else {
    header('Access-Control-Allow-Origin: https://capades.io');
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'POST only']);
    exit;
}
function vfail($code, $msg, $extra = []) {
    http_response_code($code);
    echo json_encode(array_merge(['ok' => false, 'error' => $msg], $extra));
    exit;
}
function vId($v, $max = 80) {
    return is_string($v) && preg_match('/^[A-Za-z0-9_.:-]{1,' . $max . '}$/', $v);
}
function vB64u($bin) { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function vHash($s) { return hash('sha256', (string)$s); }

$canonicalDataDir = dirname(dirname(dirname(__DIR__))) . '/capades-data';
$legacyDataDir = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
$dataDir = $canonicalDataDir;
$configPath = $dataDir . '/voice-tenants.json';
if (!is_readable($configPath) && is_readable($legacyDataDir . '/voice-tenants.json')) {
    $dataDir = $legacyDataDir;
    $configPath = $dataDir . '/voice-tenants.json';
}
if (!is_readable($configPath)) {
    vfail(503, 'Voice is not configured on this server yet. The room runs without the voice lane until the host account is set up.',
        ['code' => 'voice_not_configured']);
}
$tenants = json_decode((string)file_get_contents($configPath), true);
if (!is_array($tenants) || !$tenants) {
    vfail(503, 'Voice configuration is unreadable.', ['code' => 'voice_not_configured']);
}
if (!is_dir($dataDir)) mkdir($dataDir, 0700, true);
$db = new SQLite3($dataDir . '/voice_lane.db');
$db->busyTimeout(5000);
$db->exec('CREATE TABLE IF NOT EXISTS voice_sessions (
    session_id TEXT PRIMARY KEY, tenant TEXT NOT NULL, room TEXT NOT NULL,
    host_seat TEXT NOT NULL, secret_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)');
$db->exec('CREATE TABLE IF NOT EXISTS voice_capabilities (
    cap_hash TEXT PRIMARY KEY, session_id TEXT NOT NULL, seat TEXT NOT NULL,
    scope TEXT NOT NULL, kind TEXT NOT NULL, display_name TEXT NOT NULL,
    expires_at INTEGER NOT NULL, used_at INTEGER)');
$now = time();
$db->exec('DELETE FROM voice_capabilities WHERE expires_at < ' . $now);
$db->exec('DELETE FROM voice_sessions WHERE expires_at < ' . $now);

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) vfail(400, 'JSON body required');
$action = $input['action'] ?? '';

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
function tenantConfigReady($t) {
    if (!is_array($t)) return false;
    $hash = (string)($t['tenant_key_hash'] ?? '');
    $url = (string)($t['livekit_url'] ?? '');
    $key = (string)($t['livekit_api_key'] ?? '');
    $secret = (string)($t['livekit_api_secret'] ?? '');
    return preg_match('/^[a-f0-9]{64}$/', $hash)
        && preg_match('#^wss://[^\s/]+(?:/[^\s]*)?$#', $url)
        && stripos($url, 'REPLACE') === false
        && stripos($url, 'example.invalid') === false
        && strlen($key) >= 8 && stripos($key, 'REPLACE') === false
        && strlen($secret) >= 16 && stripos($secret, 'REPLACE') === false;
}
function livekitJwt($tenant, $roomName, $identity, $displayName, $ttl, $maxParticipants) {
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
            'canSubscribe' => true,
            'canPublishData' => false,
        ],
        'metadata' => json_encode(['capades' => true,
            'max_participants' => $maxParticipants]),
    ];
    $body = vB64u(json_encode($claims));
    $sig = vB64u(hash_hmac('sha256', $header . '.' . $body,
        (string)$tenant['livekit_api_secret'], true));
    return $header . '.' . $body . '.' . $sig;
}

if ($action === 'host_register') {
    $found = tenantForKey($tenants, $input['tenant_key'] ?? '');
    if (!$found) vfail(403, 'That host voice key was not recognized.', ['code' => 'bad_tenant_key']);
    [$tenantName, $tenant] = $found;
    if (!tenantConfigReady($tenant)) {
        vfail(503, 'Host voice account is incomplete.', ['code' => 'voice_not_configured']);
    }
    $room = $input['room'] ?? ''; $hostSeat = $input['host_seat'] ?? '';
    if (!vId($room, 64) || !vId($hostSeat)) vfail(400, 'Invalid room or host seat');
    $ttl = max(600, min(12 * 3600, intval($tenant['session_ttl_seconds'] ?? 6 * 3600)));
    $sessionId = vB64u(random_bytes(18));
    $secret = vB64u(random_bytes(32));
    $stmt = $db->prepare('INSERT INTO voice_sessions
        (session_id, tenant, room, host_seat, secret_hash, created_at, expires_at)
        VALUES (:id, :tenant, :room, :host, :hash, :now, :exp)');
    $stmt->bindValue(':id', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':tenant', $tenantName, SQLITE3_TEXT);
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':host', $hostSeat, SQLITE3_TEXT);
    $stmt->bindValue(':hash', vHash($secret), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $now + $ttl, SQLITE3_INTEGER);
    $stmt->execute();
    echo json_encode(['ok' => true, 'session_id' => $sessionId,
        'host_secret' => $secret, 'expires_at' => $now + $ttl,
        'livekit_url' => (string)$tenant['livekit_url'],
        'max_participants' => max(2, min(200, intval($tenant['max_participants'] ?? 12)))]);
    exit;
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

if ($action === 'issue') {
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $tenant = $tenants[$session['tenant']] ?? null;
    if (!is_array($tenant)) vfail(503, 'Host voice account gone.', ['code' => 'voice_not_configured']);
    $scope = $input['scope'] ?? '';
    if ($scope !== 'whole' && !preg_match('/^group-[A-Za-z0-9_.:-]{1,40}$/', (string)$scope)) {
        vfail(400, 'Invalid voice scope');
    }
    $seats = $input['seats'] ?? [];
    if (!is_array($seats) || count($seats) < 1 || count($seats) > 200) {
        vfail(400, 'Seats required (1-200)');
    }
    $maxP = max(2, min(200, intval($tenant['max_participants'] ?? 12)));
    if ($scope !== 'whole' && count($seats) > $maxP) {
        vfail(400, 'Subgroup voice room is capped at ' . $maxP . ' seats.', ['code' => 'voice_room_cap']);
    }
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    $out = [];
    foreach ($seats as $seat) {
        $seatId = is_array($seat) ? ($seat['id'] ?? '') : '';
        $kind = is_array($seat) && ($seat['kind'] ?? '') === 'agent' ? 'agent' : 'person';
        if (!vId($seatId)) vfail(400, 'Invalid seat');
        $name = $kind === 'agent' ? 'Facilitator'
            : substr(trim((string)($seat['name'] ?? 'a participant')), 0, 60);
        if ($name === '') $name = 'a participant';
        $cap = vB64u(random_bytes(32));
        $stmt = $db->prepare('INSERT INTO voice_capabilities
            (cap_hash, session_id, seat, scope, kind, display_name, expires_at)
            VALUES (:hash, :sid, :seat, :scope, :kind, :name, :exp)');
        $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
        $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
        $stmt->bindValue(':seat', $seatId, SQLITE3_TEXT);
        $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
        $stmt->bindValue(':kind', $kind, SQLITE3_TEXT);
        $stmt->bindValue(':name', $name, SQLITE3_TEXT);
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
    $stmt = $db->prepare('SELECT c.*, s.tenant, s.room FROM voice_capabilities c
        JOIN voice_sessions s ON s.session_id = c.session_id
        WHERE c.cap_hash = :hash');
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row) vfail(403, 'Voice capability not recognized or expired.', ['code' => 'bad_capability']);
    $tenant = $tenants[$row['tenant']] ?? null;
    if (!tenantConfigReady($tenant)) vfail(503, 'Host voice account gone or incomplete.', ['code' => 'voice_not_configured']);
    $stmt = $db->prepare('UPDATE voice_capabilities SET used_at = :now WHERE cap_hash = :hash');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->execute();
    $roomName = 'capades-' . $row['room'] . '-' . $row['scope'];
    $identity = $row['kind'] === 'agent'
        ? 'agent-' . $row['scope'] : 'seat-' . $row['seat'];
    $ttl = max(300, min(6 * 3600, intval($tenant['token_ttl_seconds'] ?? 3600)));
    $maxP = max(2, min(200, intval($tenant['max_participants'] ?? 12)));
    echo json_encode(['ok' => true,
        'livekit_url' => (string)$tenant['livekit_url'],
        'token' => livekitJwt($tenant, $roomName, $identity,
            (string)$row['display_name'], $ttl, $maxP),
        'voice_room' => $roomName, 'scope' => $row['scope'],
        'identity' => $identity, 'expires_at' => $now + $ttl]);
    exit;
}

if ($action === 'host_close') {
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized.', ['code' => 'bad_voice_session']);
    $stmt = $db->prepare('DELETE FROM voice_capabilities WHERE session_id = :id');
    $stmt->bindValue(':id', $session['session_id'], SQLITE3_TEXT);
    $stmt->execute();
    $stmt = $db->prepare('DELETE FROM voice_sessions WHERE session_id = :id');
    $stmt->bindValue(':id', $session['session_id'], SQLITE3_TEXT);
    $stmt->execute();
    echo json_encode(['ok' => true]);
    exit;
}
vfail(400, 'Unknown action');
