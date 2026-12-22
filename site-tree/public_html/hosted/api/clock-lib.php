<?php
declare(strict_types=1);
/* Server agenda clock (Jason, 2026-12-19): the relay owns agenda
 * timing so pacing survives host tab sleep, host death, and host
 * leaving. The server stores ONLY timing/step/topic metadata the
 * host explicitly registers when starting the timer (step windows,
 * first topic id + label per step). Names, ratings, profiles and
 * agenda notes stay sealed in envelopes; waiting seats never
 * receive clock state. Transitions are recorded lazily on the
 * next server request that touches the room (phone poll, clock
 * action, or facilitator room_status) and queue one pace event
 * per transition for the facilitator to pick up on its next turn.
 * Nothing here wakes or interrupts a chat LLM. */

function clock_ensure_tables($db) {
    $db->exec('CREATE TABLE IF NOT EXISTS room_clocks (
        room TEXT PRIMARY KEY,
        steps_json TEXT NOT NULL,
        running INTEGER NOT NULL DEFAULT 0,
        base_elapsed REAL NOT NULL DEFAULT 0,
        started_at REAL,
        current_step INTEGER NOT NULL DEFAULT -1,
        transition_seq INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
    )');
    $db->exec('CREATE TABLE IF NOT EXISTS pace_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room TEXT NOT NULL,
        transition_seq INTEGER NOT NULL,
        payload_json TEXT NOT NULL,
        picked_up INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        UNIQUE(room, transition_seq)
    )');
}

function clock_sanitize_steps($raw) {
    if (!is_array($raw) || count($raw) < 1 || count($raw) > 64) return null;
    $steps = [];
    foreach ($raw as $st) {
        if (!is_array($st)) return null;
        $start = $st['start'] ?? null;
        $end = $st['end'] ?? null;
        if (!is_numeric($start) || !is_numeric($end)) return null;
        $start = max(0.0, (float)$start);
        $end = max($start, (float)$end);
        $topicId = $st['topic_id'] ?? null;
        if ($topicId !== null && (!is_string($topicId)
            || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $topicId))) return null;
        $label = $st['label'] ?? '';
        if (!is_string($label) || strlen($label) > 160) return null;
        $steps[] = ['start' => $start, 'end' => $end,
            'topic_id' => $topicId, 'label' => $label];
    }
    return $steps;
}

function clock_row($db, $room) {
    clock_ensure_tables($db);
    $stmt = $db->prepare('SELECT * FROM room_clocks WHERE room = :room');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $row = $stmt->execute()->fetchArray(SQLITE3_ASSOC);
    return $row ?: null;
}

function clock_elapsed($row, $now) {
    $elapsed = (float)$row['base_elapsed'];
    if (!empty($row['running']) && $row['started_at'] !== null) {
        $elapsed += max(0.0, $now - (float)$row['started_at']);
    }
    return $elapsed;
}

function clock_step_at($steps, $elapsed) {
    $idx = -1;
    foreach ($steps as $i => $st) {
        if ($elapsed >= $st['start'] && $elapsed < $st['end']) return $i;
        if ($elapsed >= $st['end']) $idx = $i;
    }
    return $idx;
}

function clock_save($db, $room, $row, $now) {
    $stmt = $db->prepare('INSERT INTO room_clocks
        (room, steps_json, running, base_elapsed, started_at,
         current_step, transition_seq, updated_at)
        VALUES (:room, :steps, :running, :base, :started, :step, :seq, :now)
        ON CONFLICT(room) DO UPDATE SET steps_json = :steps,
            running = :running, base_elapsed = :base,
            started_at = :started, current_step = :step,
            transition_seq = :seq, updated_at = :now');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':steps', $row['steps_json'], SQLITE3_TEXT);
    $stmt->bindValue(':running', !empty($row['running']) ? 1 : 0, SQLITE3_INTEGER);
    $stmt->bindValue(':base', (float)$row['base_elapsed'], SQLITE3_FLOAT);
    $stmt->bindValue(':started', $row['started_at'],
        $row['started_at'] === null ? SQLITE3_NULL : SQLITE3_FLOAT);
    $stmt->bindValue(':step', (int)$row['current_step'], SQLITE3_INTEGER);
    $stmt->bindValue(':seq', (int)$row['transition_seq'], SQLITE3_INTEGER);
    $stmt->bindValue(':now', (int)$now, SQLITE3_INTEGER);
    $stmt->execute();
}

function clock_queue_pace($db, $room, $row, $steps, $elapsed, $kind, $now) {
    $idx = (int)$row['current_step'];
    $st = $steps[$idx] ?? null;
    if (!$st) return;
    $payload = [
        'kind' => $kind,
        'transition_seq' => (int)$row['transition_seq'],
        'step' => $idx + 1,
        'of' => count($steps),
        'window' => [$st['start'], $st['end']],
        'elapsed' => round($elapsed, 1),
        'over_by' => round($elapsed - $st['start'], 1),
        'topic_id' => $st['topic_id'],
        'label' => $st['label'],
        'at' => gmdate('c', (int)$now),
        'heard_proof' => false,
    ];
    $stmt = $db->prepare('INSERT OR IGNORE INTO pace_events
        (room, transition_seq, payload_json, picked_up, created_at)
        VALUES (:room, :seq, :payload, 0, :now)');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $stmt->bindValue(':seq', (int)$row['transition_seq'], SQLITE3_INTEGER);
    $stmt->bindValue(':payload', json_encode($payload), SQLITE3_TEXT);
    $stmt->bindValue(':now', (int)$now, SQLITE3_INTEGER);
    $stmt->execute();
}

/* Advance lazy transitions; returns public clock state or null. */
function clock_state($db, $room, $now = null) {
    $now = $now === null ? microtime(true) : (float)$now;
    $row = clock_row($db, $room);
    if (!$row) return null;
    $steps = json_decode((string)$row['steps_json'], true);
    if (!is_array($steps) || !$steps) return null;
    $elapsed = clock_elapsed($row, $now);
    if (!empty($row['running'])) {
        $idx = clock_step_at($steps, $elapsed);
        if ($idx >= 0 && $idx !== (int)$row['current_step']) {
            $row['current_step'] = $idx;
            $row['transition_seq'] = (int)$row['transition_seq'] + 1;
            clock_save($db, $room, $row, $now);
            clock_queue_pace($db, $room, $row, $steps, $elapsed,
                'boundary', $now);
        }
    }
    $idx = (int)$row['current_step'];
    $st = $steps[$idx] ?? null;
    $lastEnd = $steps[count($steps) - 1]['end'];
    return [
        'source' => 'server',
        'running' => !empty($row['running']),
        'elapsed' => round($elapsed, 1),
        'step_index' => $idx,
        'step' => $idx >= 0 ? $idx + 1 : null,
        'of' => count($steps),
        'window' => $st ? [$st['start'], $st['end']] : null,
        'topic_id' => $st ? $st['topic_id'] : null,
        'label' => $st ? $st['label'] : null,
        'transition_seq' => (int)$row['transition_seq'],
        'finished' => $elapsed >= $lastEnd,
        'server_now' => round($now, 1),
    ];
}

/* Host clock mutations. Returns [state, error]. */
function clock_apply($db, $room, $op, $input, $now = null) {
    $now = $now === null ? microtime(true) : (float)$now;
    clock_ensure_tables($db);
    $row = clock_row($db, $room);
    if ($op === 'start') {
        $steps = clock_sanitize_steps($input['steps'] ?? null);
        if ($steps === null) return [null, 'start needs timed steps'];
        $startElapsed = isset($input['start_elapsed'])
            && is_numeric($input['start_elapsed'])
            ? max(0.0, (float)$input['start_elapsed']) : 0.0;
        $row = [
            'steps_json' => json_encode($steps),
            'running' => 1,
            'base_elapsed' => $startElapsed,
            'started_at' => $now,
            'current_step' => clock_step_at($steps, $startElapsed),
            'transition_seq' => $row ? (int)$row['transition_seq'] + 1 : 1,
        ];
        clock_save($db, $room, $row, $now);
        if ($row['current_step'] >= 0) {
            clock_queue_pace($db, $room, $row, $steps, $startElapsed,
                'start', $now);
        }
        return [clock_state($db, $room, $now), null];
    }
    if (!$row) return [null, 'no server clock for this room'];
    $steps = json_decode((string)$row['steps_json'], true);
    $elapsed = clock_elapsed($row, $now);
    if ($op === 'pause') {
        $row['base_elapsed'] = $elapsed;
        $row['running'] = 0;
        $row['started_at'] = null;
    } elseif ($op === 'resume') {
        if (empty($row['running'])) {
            $row['base_elapsed'] = $elapsed;
            $row['started_at'] = $now;
            $row['running'] = 1;
        }
    } elseif ($op === 'reset') {
        $row['base_elapsed'] = 0.0;
        $row['running'] = 0;
        $row['started_at'] = null;
        $row['current_step'] = -1;
        $row['transition_seq'] = (int)$row['transition_seq'] + 1;
    } elseif ($op === 'goto' || $op === 'skip' || $op === 'back') {
        $idx = $op === 'goto'
            ? (isset($input['step_index']) && is_numeric($input['step_index'])
                ? (int)$input['step_index'] : -1)
            : (int)$row['current_step'] + ($op === 'skip' ? 1 : -1);
        if ($idx < 0 || $idx >= count($steps)) {
            return [null, 'step out of range'];
        }
        /* Manual move re-anchors the clock to that step's start;
           the running/paused state is preserved. */
        $row['base_elapsed'] = (float)$steps[$idx]['start'];
        $row['started_at'] = !empty($row['running']) ? $now : null;
        $row['current_step'] = $idx;
        $row['transition_seq'] = (int)$row['transition_seq'] + 1;
        clock_save($db, $room, $row, $now);
        clock_queue_pace($db, $room, $row, $steps,
            (float)$steps[$idx]['start'], 'manual', $now);
        return [clock_state($db, $room, $now), null];
    } else {
        return [null, 'unknown clock op'];
    }
    clock_save($db, $room, $row, $now);
    return [clock_state($db, $room, $now), null];
}

/* Facilitator pickup: each pace event exactly once. */
function clock_pickup_pace($db, $room, $now = null) {
    $state = clock_state($db, $room, $now);
    clock_ensure_tables($db);
    $stmt = $db->prepare('SELECT id, payload_json FROM pace_events
        WHERE room = :room AND picked_up = 0 ORDER BY transition_seq ASC');
    $stmt->bindValue(':room', $room, SQLITE3_TEXT);
    $res = $stmt->execute();
    $events = [];
    $ids = [];
    while ($r = $res->fetchArray(SQLITE3_ASSOC)) {
        $payload = json_decode((string)$r['payload_json'], true);
        if (is_array($payload)) $events[] = $payload;
        $ids[] = (int)$r['id'];
    }
    foreach ($ids as $id) {
        $stmt = $db->prepare('UPDATE pace_events SET picked_up = 1 WHERE id = :id');
        $stmt->bindValue(':id', $id, SQLITE3_INTEGER);
        $stmt->execute();
    }
    return ['clock' => $state, 'pace_events' => $events];
}

function clock_delete_room($db, $room) {
    clock_ensure_tables($db);
    foreach (['room_clocks', 'pace_events'] as $table) {
        $stmt = $db->prepare('DELETE FROM ' . $table . ' WHERE room = :room');
        $stmt->bindValue(':room', $room, SQLITE3_TEXT);
        $stmt->execute();
    }
}
