<?php
declare(strict_types=1);
/* Voice-token participant-initiated private AI voice and pairwise
 * two-seat voice action handlers (P4 refactor, 2026-12-27).
 * Function declarations only -- no top-level statements, no
 * direct output. */

function voice_action_private(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
    $action = $ctx['action'];
    /* Participant-initiated private AI voice conversation. The seat
       proves itself with its own single-use capability (any person
       scope); no host relay, so the host neither hears nor approves
       content. Consent must be explicit true in this request --
       starting is the consent act, and the UI states it plainly.
       Veil and vanilla are derived server-side from host-authenticated
       room/seat records; any veiled or skin fields in this request
       are ignored. Unknown gate state fails closed. */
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
    $gateSkin = ''; $maxConc = 4; $conc = ['n' => 0];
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
        $conc = $stmt->execute()->fetchArray(SQLITE3_ASSOC) ?: ['n' => 0];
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
    voiceClaimCapability($db, $cap, $now);
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    // Rotation for the scope they came from, always returned.
    $capNext = voiceMintPersonCapability($db, $row, (string)$row['scope'],
        intval($row['consent'] ?? 0), intval($row['veiled'] ?? 0),
        $now, $capTtl);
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
        return ['ok' => true, 'scope' => $scope,
            'stopped' => true, 'capability_next' => $capNext];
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
    $privateCap = voiceMintPersonCapability($db, $row, $scope, 1, 0,
        $now, $capTtl);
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
        return ['ok' => true, 'scope' => $scope,
            'assignment_id' => $existing['assignment_id'],
            'status' => $status, 'existing' => true,
            'private_capability' => $privateCap,
            'capability_next' => $capNext,
            'expires_at' => $now + $minutes * 60];
    }
    $agentCapJson = mintAgentCapability($db, $dataDir,
        (string)$row['session_id'], $scope, $tenant, $now);
    if ($agentCapJson === null) {
        vfail(503, 'Voice setup could not encrypt the assignment.',
            ['code' => 'voice_setup_unavailable',
             'capability_next' => $capNext]);
    }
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
    $stmt->bindValue(':cap', $agentCapJson, SQLITE3_TEXT);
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
    return ['ok' => true, 'scope' => $scope,
        'assignment_id' => $aid, 'status' => 'pending',
        'private_capability' => $privateCap,
        'capability_next' => $capNext,
        'expires_at' => $now + $minutes * 60];
}

function voice_action_pairwise(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
    $action = $ctx['action'];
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
    voiceClaimCapability($db, $cap, $now);
    $pair = [$row['seat'], $peer]; sort($pair, SORT_STRING);
    $scope = 'pair-' . substr(hash('sha256',
        $row['session_id'] . '|' . implode('|', $pair)), 0, 32);
    $capTtl = max(120, min(3600,
        intval($tenant['capability_ttl_seconds'] ?? 900)));
    $capNext = voiceMintPersonCapability($db, $row, (string)$row['scope'],
        1, 0, $now, $capTtl);
    if ($action === 'pairwise_stop') {
        return ['ok' => true, 'scope' => $scope,
            'stopped' => true, 'capability_next' => $capNext];
    }
    $stmt = $db->prepare('INSERT INTO voice_private_starts
        (session_id, seat, created_at) VALUES (:sid, :seat, :now)');
    $stmt->bindValue(':sid', $row['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':seat', $row['seat'], SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->execute();
    $minutes = max(2, min(30, intval($tenant['private_minutes'] ?? 10)));
    return ['ok' => true, 'scope' => $scope,
        'pairwise_capability' => voiceMintPersonCapability(
            $db, $row, $scope, 1, 0, $now, $capTtl),
        'capability_next' => $capNext,
        'expires_at' => $now + $minutes * 60];
}
