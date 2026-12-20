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
 *   action=clock   room, me, op         -> server agenda clock
 *                                          (host runs it; admitted
 *                                          seats read it; waiting
 *                                          seats receive nothing)
 *   action=close   room, host           -> delete the room and its mail
 *
 * Room cap (Jason, 2026-12-19): the host app counts distinct
 * people staged or admitted — five free, 25 with a roster window,
 * more only under an explicit larger entitlement. A joiner past
 * the cap is HELD AT THE DOOR, never refused and nobody kicked:
 * their join is stored, the seat stays waiting, and the relay
 * delivers only door/admit/reject envelopes to a waiting seat.
 * Room content opens only when the host posts an addressed admit.
 *
 * Rooms expire after 6 hours without activity: posting/polling
 * slides the expiry forward (throttled), so a room with phones
 * still connected never closes out from under its people. Expired
 * rooms and their envelopes are deleted on the next request that
 * touches the store.
 * No IP logging, no PII, no fingerprinting.
 */

require_once __DIR__ . '/clock-lib.php';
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
$MAX_CT_BYTES = 262144; // 256 KB of base64 ciphertext per envelope
$KINDS = ['info', 'join', 'admit', 'reject', 'step', 'focus', 'rating', 'profile', 'share', 'roster', 'nudge', 'reasons', 'comment', 'floor', 'ghost', 'bye', 'breakout', 'voice', 'whisper', 'cohost', 'tabletop', 'tabletop-response', 'ix-request', 'ix-offer', 'door', 'profile-sync', 'repair', 'pause_request', 'pause_state'];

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
$db->exec('CREATE TABLE IF NOT EXISTS room_seats (
    room TEXT NOT NULL,
    seat TEXT NOT NULL,
    state TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (room, seat)
)');
function seatState($db, $room, $seat) {
    $stmt = $db->prepare('SELECT state FROM room_seats WHERE room = :room AND seat = :seat');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':seat', $seat, SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    return $row ? $row['state'] : null;
}
function setSeatState($db, $room, $seat, $state, $now) {
    $stmt = $db->prepare('INSERT INTO room_seats (room, seat, state, updated_at)
        VALUES (:room, :seat, :state, :now)
        ON CONFLICT(room, seat) DO UPDATE SET state = :state, updated_at = :now');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':seat', $seat, SQLITE3_TEXT);
    $stmt->bindValue(':state', $state, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();
}

/* Room-close aggregate counters (Jason ruling 2026-12-20): when a
   room expires or is closed, keep only anonymous aggregates — size,
   duration, envelope-kind counts. No room code, no seat ids, no
   content. Facilitator/operation/completion are host-reported to
   collect.php separately (the relay is blind and cannot know them). */
$db->exec('CREATE TABLE IF NOT EXISTS room_close_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT, closed_at INTEGER, duration_seconds INTEGER,
    seats_admitted INTEGER, seats_waiting INTEGER, envelopes INTEGER,
    focus_count INTEGER, rating_count INTEGER, comment_count INTEGER, close_kind TEXT)');
function recordRoomCloseStats($db, $room, $now, $closeKind) {
    $stmt = $db->prepare('SELECT created_at FROM rooms WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    if (!$row) return;
    $q = function ($sql) use ($db, $room) {
        $st = $db->prepare($sql); $st->bindValue(':room', $room, SQLITE3_TEXT);
        return intval($st->execute()->fetchArray(SQLITE3_NUM)[0] ?? 0);
    };
    $stmt = $db->prepare('INSERT INTO room_close_stats (closed_at, duration_seconds, seats_admitted, seats_waiting, envelopes, focus_count, rating_count, comment_count, close_kind) VALUES (:now, :dur, :adm, :wait, :env, :focus, :rating, :comment, :kind)');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':dur', max(0, $now - intval($row['created_at'])), SQLITE3_INTEGER);
    $stmt->bindValue(':adm', $q("SELECT COUNT(*) FROM room_seats WHERE room = :room AND state = 'admitted'"), SQLITE3_INTEGER);
    $stmt->bindValue(':wait', $q("SELECT COUNT(*) FROM room_seats WHERE room = :room AND state = 'waiting'"), SQLITE3_INTEGER);
    $stmt->bindValue(':env', $q('SELECT COUNT(*) FROM envelopes WHERE room = :room'), SQLITE3_INTEGER);
    $stmt->bindValue(':focus', $q("SELECT COUNT(*) FROM envelopes WHERE room = :room AND kind = 'focus'"), SQLITE3_INTEGER);
    $stmt->bindValue(':rating', $q("SELECT COUNT(*) FROM envelopes WHERE room = :room AND kind = 'rating'"), SQLITE3_INTEGER);
    $stmt->bindValue(':comment', $q("SELECT COUNT(*) FROM envelopes WHERE room = :room AND kind = 'comment'"), SQLITE3_INTEGER);
    $stmt->bindValue(':kind', $closeKind, SQLITE3_TEXT);
    $stmt->execute();
}

// Expiry sweep.
$now = time();
clock_ensure_tables($db);
$expiredRooms = [];
$expRes = $db->query('SELECT room FROM rooms WHERE expires_at < ' . $now);
while ($expRow = $expRes->fetchArray(SQLITE3_ASSOC)) $expiredRooms[] = $expRow['room'];
foreach ($expiredRooms as $expiredRoom) recordRoomCloseStats($db, $expiredRoom, $now, 'expired');
$db->exec('DELETE FROM room_clocks WHERE room IN (SELECT room FROM rooms WHERE expires_at < ' . $now . ')');
$db->exec('DELETE FROM pace_events WHERE room IN (SELECT room FROM rooms WHERE expires_at < ' . $now . ')');
$db->exec('DELETE FROM envelopes WHERE room IN (SELECT room FROM rooms WHERE expires_at < ' . $now . ')');
$db->exec('DELETE FROM room_seats WHERE room IN (SELECT room FROM rooms WHERE expires_at < ' . $now . ')');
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
    setSeatState($db, $room, $host, 'admitted', $now);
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

if ($action === 'claim_host') {
    $me = $input['me'] ?? '';
    if (!validId($me)) {
        fail(400, 'Invalid me');
    }
    // Succession only: an already-admitted seat may take the host
    // chair once the old host has left (state 'left'). A waiting
    // seat can never claim its way past the door.
    if (seatState($db, $room, $roomRow['host']) !== 'left'
        || seatState($db, $room, $me) !== 'admitted') {
        fail(403, 'Only an admitted seat can succeed a departed host.');
    }
    $stmt = $db->prepare('UPDATE rooms SET host = :host WHERE room = :room');
    $stmt->bindValue(':host', $me, SQLITE3_TEXT);
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    echo json_encode(['ok' => true, 'host' => $me]);
    exit;
}

if ($action === 'clock') {
    $me = $input['me'] ?? '';
    $op = $input['op'] ?? 'state';
    if (!validId($me)) {
        fail(400, 'Invalid me');
    }
    $isHost = $me === $roomRow['host'];
    $admitted = $isHost || seatState($db, $room, $me) === 'admitted';
    if (!$admitted) {
        fail(403, 'Waiting at the door — the agenda clock opens after the host admits you.');
    }
    if ($op === 'state') {
        echo json_encode(['ok' => true, 'clock' => clock_state($db, $room)]);
        exit;
    }
    if (!$isHost) {
        fail(403, 'Only the host can run the agenda clock.');
    }
    [$clock, $clockError] = clock_apply($db, $room, $op, $input);
    if ($clockError !== null) {
        fail(400, $clockError);
    }
    echo json_encode(['ok' => true, 'clock' => $clock]);
    exit;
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

    // Held at the door: a join is always stored. The seat waits
    // until the host admits it; only door/admit/reject reach it.
    $isHost = $from === $roomRow['host'];
    $fromState = $isHost ? 'admitted' : seatState($db, $room, $from);
    if (in_array($kind, ['admit', 'reject', 'door'], true) && !$isHost) {
        fail(403, 'Only the host can admit, turn away, or post door state.');
    }
    if (!$isHost && $fromState !== 'admitted'
        && !in_array($kind, ['join', 'bye'], true)) {
        fail(403, 'Waiting at the door — room posts open after the host admits you.');
    }
    if ($kind === 'join') {
        if ($isHost) {
            setSeatState($db, $room, $from, 'admitted', $now);
        } elseif ($fromState !== 'admitted') {
            setSeatState($db, $room, $from, 'waiting', $now);
        }
    }
    if ($kind === 'admit' && $to !== null) {
        setSeatState($db, $room, $to, 'admitted', $now);
    }
    if ($kind === 'reject' && $to !== null) {
        setSeatState($db, $room, $to, 'rejected', $now);
    }
    if ($kind === 'bye') {
        setSeatState($db, $room, $from, 'left', $now);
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
    $admitted = $me === $roomRow['host']
        || seatState($db, $room, $me) === 'admitted';
    // Lookup asks for the newest broadcast door only. Returning the
    // oldest 200 door heartbeats would make a rescan land on stale
    // cap state and set its cursor far behind the live room. No
    // agenda/roster/focus is exposed: door envelopes only.
    if (!$admitted && !empty($input['door_latest'])) {
        $stmt = $db->prepare('SELECT id, sender, recipient, kind, seq, iv, ct
            FROM envelopes
            WHERE room = :room AND recipient IS NULL AND kind = \'door\'
              AND sender != :me
            ORDER BY id DESC LIMIT 1');
        $stmt->bindValue(':room', $room, SQLITE3_TEXT);
        $stmt->bindValue(':me', $me, SQLITE3_TEXT);
        $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if (!$row) {
            echo json_encode(['ok' => true, 'envelopes' => [],
                'last' => $after, 'clock' => null, 'door_missing' => true]);
            exit;
        }
        echo json_encode(['ok' => true, 'envelopes' => [[
            'id' => intval($row['id']),
            'from' => $row['sender'],
            'to' => $row['recipient'],
            'kind' => $row['kind'],
            'seq' => intval($row['seq']),
            'iv' => $row['iv'],
            'ct' => $row['ct'],
        ]], 'last' => intval($row['id']), 'clock' => null,
            'door_missing' => false]);
        exit;
    }
    // A waiting/unknown seat receives only the door: broadcast
    // door state plus addressed door/admit/reject. No agenda,
    // roster, focus, profiles or ratings while held.
    $doorFilter = $admitted ? '' :
        " AND ((recipient IS NULL AND kind = 'door')
            OR (recipient = :me AND kind IN ('door', 'admit', 'reject')))";
    $stmt = $db->prepare('SELECT id, sender, recipient, kind, seq, iv, ct FROM envelopes
        WHERE room = :room AND id > :after AND sender != :me
          AND (recipient IS NULL OR recipient = :me)' . $doorFilter . '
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
    echo json_encode(['ok' => true, 'envelopes' => $out, 'last' => $last,
        'clock' => $admitted ? clock_state($db, $room) : null]);
    exit;
}

if ($action === 'close') {
    $host = $input['host'] ?? '';
    if ($host !== $roomRow['host']) {
        fail(403, 'Only the host can close the room.');
    }
    recordRoomCloseStats($db, $room, $now, 'closed');
    $stmt = $db->prepare('DELETE FROM envelopes WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    $stmt = $db->prepare('DELETE FROM room_seats WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    clock_delete_room($db, $room);
    $stmt = $db->prepare('DELETE FROM rooms WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->execute();
    echo json_encode(['ok' => true, 'closed' => $room]);
    exit;
}

fail(400, 'Invalid action. Use create, post, poll, clock, claim_host, or close.');
