<?php
/**
 * FlexCapades Scene Sentinel room relay (2026-12-16, Dec 12 room-code design).
 *
 * The relay is a blind forwarder. It stores ONLY sealed envelopes:
 * AES-GCM ciphertext produced on the sending phone with a room key the
 * server never sees (the key rides in the QR / join-link URL fragment,
 * or is derived from a key phrase shown on the host screen). Display
 * names, the question list, ratings and profile payloads exist only
 * inside the ciphertext. A dump of this database shows room ids,
 * random sender ids, envelope kinds, sequence numbers and ciphertext —
 * no readable name, rating, or topic.
 *
 * API (all POST, JSON body):
 *   action=create  room, host           -> register a room (host id)
 *   action=post    room, from, to?, kind, seq, iv, ct
 *                                       -> append one sealed envelope
 *   action=poll    room, me, after      -> envelopes with id > after that
 *                                          are broadcast (to IS NULL) or
 *                                          addressed to `me`
 *   action=close   room, host           -> delete the room and its mail
 *
 * Roster cap (ruled): the first 5 joiners are free. A 6th distinct
 * joiner posting kind=join is refused with HTTP 402 and the $5/30-day
 * registration-window prompt; no payment is taken here.
 *
 * Rooms expire after 6 hours without activity: posting/polling
 * slides the expiry forward (throttled), so a room with phones
 * still connected never closes out from under its people. Expired
 * rooms and their envelopes are deleted on the next request that
 * touches the store.
 * No IP logging, no PII, no fingerprinting.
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

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'POST only']);
    exit;
}

$ROOM_TTL_SECONDS = 6 * 3600;
$FREE_JOINERS = 5;
$MAX_CT_BYTES = 262144; // 256 KB of base64 ciphertext per envelope
$KINDS = ['info', 'join', 'admit', 'reject', 'step', 'focus', 'rating', 'profile', 'share', 'roster', 'nudge', 'reasons', 'comment', 'floor', 'ghost', 'bye', 'breakout', 'voice', 'whisper', 'cohost', 'tabletop', 'tabletop-response', 'ix-request', 'ix-offer'];

function fail($code, $msg, $extra = []) {
    http_response_code($code);
    echo json_encode(array_merge(['ok' => false, 'error' => $msg], $extra));
    exit;
}
function validId($v) {
    return is_string($v) && preg_match('/^[A-Za-z0-9-]{4,64}$/', $v);
}

// Same store convention as collect.php: outside public_html, sibling of
// the site trees, so deploys never overwrite it.
$dataDir = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0755, true);
}
$db = new SQLite3($dataDir . '/sentinel_relay.db');
$db->busyTimeout(5000);
$db->exec('CREATE TABLE IF NOT EXISTS rooms (
    room TEXT PRIMARY KEY,
    host TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
)');
$db->exec('CREATE TABLE IF NOT EXISTS envelopes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room TEXT NOT NULL,
    sender TEXT NOT NULL,
    recipient TEXT,
    kind TEXT NOT NULL,
    seq INTEGER NOT NULL,
    iv TEXT NOT NULL,
    ct TEXT NOT NULL,
    created_at INTEGER NOT NULL
)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_env_room_id ON envelopes(room, id)');

// Expiry sweep.
$now = time();
$db->exec('DELETE FROM envelopes WHERE room IN (SELECT room FROM rooms WHERE expires_at < ' . $now . ')');
$db->exec('DELETE FROM rooms WHERE expires_at < ' . $now);

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    fail(400, 'JSON body required');
}
$action = $input['action'] ?? '';
$room = $input['room'] ?? '';
if (!validId($room)) {
    fail(400, 'Invalid room');
}

if ($action === 'create') {
    $host = $input['host'] ?? '';
    if (!validId($host)) {
        fail(400, 'Invalid host');
    }
    $stmt = $db->prepare('SELECT host FROM rooms WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if ($row) {
        if ($row['host'] !== $host) {
            fail(409, 'Room code already in use — create a new room.');
        }
        // Host heartbeat: re-create by the same host slides expiry.
        $stmt = $db->prepare('UPDATE rooms SET expires_at = :exp WHERE room = :room');
        $stmt->bindValue(':exp', $now + $ROOM_TTL_SECONDS, SQLITE3_INTEGER);
        $stmt->bindValue(':room', $room, SQLITE3_TEXT);
        $stmt->execute();
        echo json_encode(['ok' => true, 'room' => $room, 'expires_at' => $now + $ROOM_TTL_SECONDS]);
        exit;
    }
    $stmt = $db->prepare('INSERT INTO rooms (room, host, created_at, expires_at) VALUES (:room, :host, :now, :exp)');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':host', $host, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $now + $ROOM_TTL_SECONDS, SQLITE3_INTEGER);
    $stmt->execute();
    echo json_encode(['ok' => true, 'room' => $room, 'expires_at' => $now + $ROOM_TTL_SECONDS]);
    exit;
}

// Every other action needs a live room.
$stmt = $db->prepare('SELECT host, expires_at FROM rooms WHERE room = :room');
$stmt->bindValue(':room', $room, SQLITE3_TEXT);
$roomRow = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
if (!$roomRow) {
    fail(404, 'Room not found — it may have expired (rooms last 6 hours without activity).');
}

// Sliding expiry: any post/poll from a connected phone keeps the
// room alive another 6 hours. Throttled so the 1.5s poll is not a
// write every tick — at most one extension per 10 minutes.
if (($action === 'post' || $action === 'poll')
    && intval($roomRow['expires_at']) - $now < $ROOM_TTL_SECONDS - 600) {
    $stmt = $db->prepare('UPDATE rooms SET expires_at = :exp WHERE room = :room');
    $stmt->bindValue(':exp', $now + $ROOM_TTL_SECONDS, SQLITE3_INTEGER);
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
}

if ($action === 'post') {
    $from = $input['from'] ?? '';
    $to = $input['to'] ?? null;
    $kind = $input['kind'] ?? '';
    $seq = intval($input['seq'] ?? 0);
    $iv = $input['iv'] ?? '';
    $ct = $input['ct'] ?? '';
    if (!validId($from)) {
        fail(400, 'Invalid sender');
    }
    if ($to !== null && !validId($to)) {
        fail(400, 'Invalid recipient');
    }
    if (!in_array($kind, $KINDS, true)) {
        fail(400, 'Invalid kind');
    }
    if (!is_string($iv) || strlen($iv) > 64 || !preg_match('/^[A-Za-z0-9_-]+$/', $iv)) {
        fail(400, 'Invalid iv');
    }
    if (!is_string($ct) || $ct === '' || strlen($ct) > $MAX_CT_BYTES || !preg_match('/^[A-Za-z0-9_-]+$/', $ct)) {
        fail(400, 'Invalid ciphertext');
    }

    // Roster cap: first 5 distinct joiners free; the 6th is refused
    // with the registration-window prompt (reuse of the roster-cap
    // wording; the purchase itself lives in the existing Patreon flow).
    if ($kind === 'join' && $from !== $roomRow['host']) {
        $stmt = $db->prepare("SELECT COUNT(DISTINCT sender) AS n FROM envelopes WHERE room = :room AND kind = 'join' AND sender != :host");
        $stmt->bindValue(':room', $room, SQLITE3_TEXT);
        $stmt->bindValue(':host', $roomRow['host'], SQLITE3_TEXT);
        $n = intval($stmt->execute()->fetchArray(SQLITE3_ASSOC)['n']);
        $stmt = $db->prepare("SELECT COUNT(*) AS n FROM envelopes WHERE room = :room AND kind = 'join' AND sender = :from");
        $stmt->bindValue(':room', $room, SQLITE3_TEXT);
        $stmt->bindValue(':from', $from, SQLITE3_TEXT);
        $already = intval($stmt->execute()->fetchArray(SQLITE3_ASSOC)['n']) > 0;
        if (!$already && $n >= $FREE_JOINERS) {
            fail(402, 'This room already has 5 people in it. A larger room needs a registration window — $5 for 30 days, one room of any size. Buy it on Patreon, then ask the host to start a new room.', [
                'code' => 'roster_cap',
                'free_cap' => $FREE_JOINERS,
                'price_usd' => 5,
                'window_days' => 30,
                'buy_url' => 'https://www.patreon.com/posts/roster-window-30-176571871',
            ]);
        }
    }

    $stmt = $db->prepare('INSERT INTO envelopes (room, sender, recipient, kind, seq, iv, ct, created_at)
        VALUES (:room, :sender, :recipient, :kind, :seq, :iv, :ct, :now)');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':sender', $from, SQLITE3_TEXT);
    $stmt->bindValue(':recipient', $to, $to === null ? SQLITE3_NULL : SQLITE3_TEXT);
    $stmt->bindValue(':kind', $kind, SQLITE3_TEXT);
    $stmt->bindValue(':seq', $seq, SQLITE3_INTEGER);
    $stmt->bindValue(':iv', $iv, SQLITE3_TEXT);
    $stmt->bindValue(':ct', $ct, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();
    echo json_encode(['ok' => true, 'id' => $db->lastInsertRowID()]);
    exit;
}

if ($action === 'poll') {
    $me = $input['me'] ?? '';
    $after = max(0, intval($input['after'] ?? 0));
    if (!validId($me)) {
        fail(400, 'Invalid me');
    }
    $stmt = $db->prepare('SELECT id, sender, recipient, kind, seq, iv, ct FROM envelopes
        WHERE room = :room AND id > :after AND sender != :me
          AND (recipient IS NULL OR recipient = :me)
        ORDER BY id ASC LIMIT 200');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':after', $after, SQLITE3_INTEGER);
    $stmt->bindValue(':me', $me, SQLITE3_TEXT);
    $res = $stmt->execute();
    $out = [];
    $last = $after;
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        $out[] = [
            'id' => intval($row['id']),
            'from' => $row['sender'],
            'to' => $row['recipient'],
            'kind' => $row['kind'],
            'seq' => intval($row['seq']),
            'iv' => $row['iv'],
            'ct' => $row['ct'],
        ];
        $last = max($last, intval($row['id']));
    }
    echo json_encode(['ok' => true, 'envelopes' => $out, 'last' => $last]);
    exit;
}

if ($action === 'close') {
    $host = $input['host'] ?? '';
    if ($host !== $roomRow['host']) {
        fail(403, 'Only the host can close the room.');
    }
    $stmt = $db->prepare('DELETE FROM envelopes WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    $stmt = $db->prepare('DELETE FROM rooms WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    echo json_encode(['ok' => true, 'closed' => $room]);
    exit;
}

fail(400, 'Invalid action. Use create, post, poll, or close.');
