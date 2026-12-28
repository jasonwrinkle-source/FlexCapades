<?php
declare(strict_types=1);
/* Voice-token SQLite schema, expiry cleanup, capability rotation,
 * and shared director-record helpers (P4 refactor, 2026-12-27).
 * Function declarations only -- no top-level statements, no output,
 * no HTTP headers or early termination -- so direct web requests do nothing, and
 * mcp-server/lib-rooms-sync.php can require_once this file safely
 * to share canonical expiry/cleanup and director normalization. */

function voiceEnsureSchema(SQLite3 $db): void {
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
       facilitator assignment; the worker polls and claims it. Agent
       capability is issued server-side, encrypted at rest, delivered
       only to the authenticated worker -- never to the host phone. */
    $db->exec('CREATE TABLE IF NOT EXISTS voice_assignments (
        assignment_id TEXT PRIMARY KEY, session_id TEXT NOT NULL,
        room TEXT NOT NULL, scope TEXT NOT NULL, skin TEXT NOT NULL,
        agent_cap_enc TEXT NOT NULL, seats_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT \'pending\',
        worker_id TEXT, created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)');
    $asgCols = hosted_sqlite_column_names($db, 'voice_assignments');
    if (!in_array('director_json', $asgCols, true)) {
        $db->exec("ALTER TABLE voice_assignments ADD COLUMN director_json TEXT NOT NULL DEFAULT '{}'");
    }
    if (!in_array('mcp_bind_enc', $asgCols, true)) {
        $db->exec("ALTER TABLE voice_assignments ADD COLUMN mcp_bind_enc TEXT");
    }
    if (!in_array('typed_asks_enc', $asgCols, true)) {
        $db->exec("ALTER TABLE voice_assignments ADD COLUMN typed_asks_enc TEXT");
    }
    if (!in_array('claimed_at', $asgCols, true)) {
        $db->exec('ALTER TABLE voice_assignments ADD COLUMN claimed_at INTEGER');
    }
    if (!in_array('joined_at', $asgCols, true)) {
        $db->exec('ALTER TABLE voice_assignments ADD COLUMN joined_at INTEGER');
    }
    if (!in_array('announced_at', $asgCols, true)) {
        $db->exec('ALTER TABLE voice_assignments ADD COLUMN announced_at INTEGER');
    }
    if (!in_array('transport', $asgCols, true)) {
        $db->exec("ALTER TABLE voice_assignments ADD COLUMN transport TEXT NOT NULL DEFAULT 'livekit'");
    }
    foreach (['steward_model', 'facilitator_voice',
            'steward_voice', 'lk_facilitator_voice',
            'lk_steward_voice', 'topic_id',
            'topic_context_enc'] as $brainCol) {
        if (!in_array($brainCol, $asgCols, true)) {
            $db->exec("ALTER TABLE voice_assignments ADD COLUMN $brainCol TEXT");
        }
    }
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
    $db->exec('CREATE TABLE IF NOT EXISTS voice_private_starts (
        session_id TEXT NOT NULL, seat TEXT NOT NULL,
        created_at INTEGER NOT NULL)');
}

/* Single canonical expiry and orphan-cleanup routine for voice_lane.db.
 * Called by voice-token.php on every request and by mcp-server when
 * touching voice_lane.db so stale/expired rows never linger across
 * entry points. Safe on partial/older schemas (table-existence guarded). */
function voicePurgeExpired(SQLite3 $db, int $now): void {
    $tables = [];
    $res = $db->query("SELECT name FROM sqlite_master WHERE type = 'table'");
    while ($res && ($row = $res->fetchArray(SQLITE3_ASSOC))) {
        $tables[(string)$row['name']] = true;
    }
    if (isset($tables['voice_capabilities'])) {
        $db->exec('DELETE FROM voice_capabilities WHERE expires_at < ' . $now);
    }
    if (isset($tables['voice_sessions'])) {
        $db->exec('DELETE FROM voice_sessions WHERE expires_at < ' . $now);
    }
    if (isset($tables['voice_assignments'])) {
        $db->exec('DELETE FROM voice_assignments WHERE expires_at < ' . $now);
    }
    if (isset($tables['voice_typed_answers'])) {
        $db->exec('DELETE FROM voice_typed_answers WHERE created_at < '
            . ($now - 3600));
    }
    if (isset($tables['voice_setup_attempts'])) {
        $db->exec('DELETE FROM voice_setup_attempts WHERE created_at < '
            . ($now - 86400));
    }
    if (isset($tables['voice_seat_state']) && isset($tables['voice_sessions'])) {
        $db->exec('DELETE FROM voice_seat_state WHERE session_id NOT IN
            (SELECT session_id FROM voice_sessions)');
    }
    if (isset($tables['voice_private_starts'])) {
        $db->exec('DELETE FROM voice_private_starts WHERE created_at < '
            . ($now - 3600));
    }
}

/* Single-use capability claim: marks used_at atomically; replays fail
 * with capability_spent so callers must rotate to capability_next. */
function voiceClaimCapability(SQLite3 $db, string $cap, int $now): void {
    $stmt = $db->prepare('UPDATE voice_capabilities SET used_at = :now
        WHERE cap_hash = :hash AND used_at IS NULL');
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':hash', vHash($cap), SQLITE3_TEXT);
    $stmt->execute();
    if ($db->changes() !== 1) {
        vfail(403, 'Voice capability already used.',
            ['code' => 'capability_spent']);
    }
}

/* Mint a fresh rotated/scoped capability for an existing capability row. */
function voiceMintPersonCapability(SQLite3 $db, array $row, string $capScope,
        int $consent, int $veiled, int $now, int $capTtl,
        string $kind = 'person'): string {
    $c = vB64u(random_bytes(32));
    $stmt = $db->prepare('INSERT INTO voice_capabilities
        (cap_hash, session_id, seat, scope, kind, display_name, consent, veiled, expires_at)
        VALUES (:hash, :sid, :seat, :scope, :kind, :name, :consent, :veiled, :exp)');
    $stmt->bindValue(':hash', vHash($c), SQLITE3_TEXT);
    $stmt->bindValue(':sid', (string)$row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', (string)$row['seat'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $capScope, SQLITE3_TEXT);
    $stmt->bindValue(':kind', $kind, SQLITE3_TEXT);
    $stmt->bindValue(':name', (string)$row['display_name'], SQLITE3_TEXT);
    $stmt->bindValue(':consent', $consent, SQLITE3_INTEGER);
    $stmt->bindValue(':veiled', $veiled, SQLITE3_INTEGER);
    $stmt->bindValue(':exp', $now + $capTtl, SQLITE3_INTEGER);
    $stmt->execute();
    return $c;
}

/* Shared director_json normalizer used by BOTH voice-token director_steer
 * and mcp-server cap_director_steer: steering is a list of id-stamped
 * notes (cap 10, 500 chars), verbatim is an id-stamped line or null
 * (600 chars), speech_queue (cap 20) and seen_client_ids (cap 50) are
 * always preserved, and legacy plain-string entries normalize to
 * deterministic legacy-<md5> ids so worker poll replay dedupes cleanly. */
function voiceNormalizeDirectorRecord(?array $prev, array $addNotes = [],
        string $verbatim = '', string $clientId = '',
        bool $dedupeNoteText = false): array {
    if (!is_array($prev)) $prev = [];
    $steering = [];
    $steeringTexts = [];
    foreach ((array)($prev['steering'] ?? []) as $old) {
        if (is_array($old) && isset($old['text'])) {
            $text = substr(trim((string)$old['text']), 0, 500);
            if ($text === '') continue;
            $id = (string)($old['id'] ?? '');
            $steering[] = ['id' => $id !== '' ? $id
                : 'legacy-' . md5($text), 'text' => $text];
            $steeringTexts[] = $text;
        } elseif (is_string($old) && trim($old) !== '') {
            $text = substr(trim($old), 0, 500);
            $steering[] = ['id' => 'legacy-' . md5($text),
                'text' => $text];
            $steeringTexts[] = $text;
        }
    }
    foreach ($addNotes as $n) {
        $n = substr(trim((string)$n), 0, 500);
        if ($n === '') continue;
        if ($dedupeNoteText && in_array($n, $steeringTexts, true)) continue;
        $steering[] = ['id' => bin2hex(random_bytes(8)), 'text' => $n];
        $steeringTexts[] = $n;
    }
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
    if ($clientId !== '') $seen[] = $clientId;
    $cleanVerbatim = substr(trim($verbatim), 0, 600);
    return [
        'steering' => array_slice($steering, -10),
        'speech_queue' => array_slice(
            is_array($prev['speech_queue'] ?? null)
                ? $prev['speech_queue'] : [], -20),
        'verbatim' => $cleanVerbatim !== ''
            ? ['id' => bin2hex(random_bytes(8)), 'text' => $cleanVerbatim]
            : $prevVerbatim,
        'seen_client_ids' => array_slice($seen, -50),
    ];
}
