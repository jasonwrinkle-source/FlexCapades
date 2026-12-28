<?php
declare(strict_types=1);
/* Voice-token facilitator assignment, heartbeat update, typed answer
 * return channel, worker poll, and director steering action handlers
 * (P4 refactor, 2026-12-27). Function declarations only -- no
 * top-level statements, no direct output. */

function voice_action_assign_facilitator(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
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
    // record wins per seat) -- no second assignment, no second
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
           carry over; the announce does not -- the new channel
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
        return ['ok' => true,
            'assignment_id' => $existing['assignment_id'],
            'scope' => $scope, 'status' => $status,
            'transport' => $transport,
            'discord_channel_id' => $discordChannelId ?? ($existing['discord_channel_id'] ?? null),
            'existing' => true, 'repended' => $repended,
            'typed_answers' => fetchTypedAnswers($db, $dataDir,
                $session['session_id'], $scope)];
    }
    $capTtl = max(120, min(3600, intval($tenant['capability_ttl_seconds'] ?? 900)));
    // Issue the agent capability server-side; it is encrypted at
    // rest and returned only to the authenticated worker on claim.
    $agentCapJson = mintAgentCapability($db, $dataDir,
        (string)$session['session_id'], (string)$scope, $tenant, $now);
    if ($agentCapJson === null) {
        vfail(503, 'Voice setup could not encrypt the assignment.',
            ['code' => 'voice_setup_unavailable']);
    }
    // Clear only expired rows; live ones returned above
    // (enqueue-once). Cancelled rows survive until expiry so
    // the worker that held them receives the cancellation.
    $stmt = $db->prepare('DELETE FROM voice_assignments
        WHERE session_id = :sid AND scope = :scope
        AND expires_at <= :now');
    $stmt->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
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
    $stmt->bindValue(':cap', $agentCapJson, SQLITE3_TEXT);
    $stmt->bindValue(':seats', json_encode($seats), SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
    $stmt->bindValue(':exp', min(intval($session['expires_at']),
            $now + (isPrivateScope($scope)
                ? max(120, min(1800, intval($tenant['private_minutes'] ?? 10) * 60))
                : $capTtl)), SQLITE3_INTEGER);
    $stmt->execute();
    return ['ok' => true, 'assignment_id' => $aid,
        'scope' => $scope, 'status' => 'pending',
        'transport' => $transport,
        'discord_channel_id' => $discordChannelId,
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], $scope)];
}

function voice_action_assignment_update(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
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
    $askRow = null;
    if (($input['cancel'] ?? false) === true) {
        $stmt = $db->prepare("UPDATE voice_assignments SET status = 'cancelled',
            updated_at = :now, updated_ms = :nowms
            WHERE session_id = :sid AND scope = :scope");
    } else {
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
               assign_facilitator. */
            $stmt = $db->prepare("UPDATE voice_assignments
                SET status = 'cancelled', updated_at = :now,
                updated_ms = :nowms
                WHERE assignment_id = :id");
            $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
            $stmt->bindValue(':nowms', nowMs(), SQLITE3_INTEGER);
            $stmt->bindValue(':id', $askRow['assignment_id'],
                SQLITE3_TEXT);
            $stmt->execute();
            return ['ok' => true, 'updated' => 0,
                'repended' => false, 'transport_switched' => true,
                'transport' => $transport,
                'typed_answers' => fetchTypedAnswers($db, $dataDir,
                    $session['session_id'], (string)$scope)];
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
            && $askRow
            && assignmentStranded($askRow, $now)) {
        $askRow['session_expires'] = intval($session['expires_at']);
        $repended = rependAssignment($db, $dataDir, $askRow,
            sessionTenantFor($tenants, (string)$session['tenant']), $now);
        if ($repended) $updated = 0;
    }
    return ['ok' => true, 'updated' => $updated,
        'repended' => $repended,
        'transport' => $transport
            ?? ($askRow ? assignmentTransport($askRow) : 'livekit'),
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], (string)$scope)];
}

function voice_action_typed_answers_host(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $dataDir = $ctx['dataDir'];
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $scope = (string)($input['scope'] ?? 'whole');
    $acked = ackTypedAnswers($db, $session['session_id'],
        $scope, $input['typed_answer_acks']
            ?? $input['ack_ids'] ?? []);
    return ['ok' => true, 'acked' => $acked,
        'typed_answers' => fetchTypedAnswers($db, $dataDir,
            $session['session_id'], $scope)];
}

function voice_action_typed_answers_worker(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir'];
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
    return ['ok' => true, 'stored' => $stored,
        'asks_cleared' => $cleared];
}

function voice_action_assignment_poll(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    $dataDir = $ctx['dataDir']; $tenants = $ctx['tenants'];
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
    $sinceMs = intval($input['since_ms'] ?? 0);
    if ($sinceMs <= 0 && $since > 0) $sinceMs = $since * 1000;
    if ($since <= 0 && $sinceMs > 0)
        $since = intdiv($sinceMs, 1000);
    if (!empty($input['session_id']) && !empty($input['scope'])
            && vId((string)$input['session_id'], 64)
            && validVoiceScope((string)$input['scope'])) {
        storeTypedAnswers($db, $dataDir,
            (string)$input['session_id'],
            (string)$input['scope'], $input, $now);
    }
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
        $dirDecoded = json_decode((string)($row['director_json'] ?? '{}'), true);
        if (!is_array($dirDecoded)) $dirDecoded = [];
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
            'steering' => ($dirDecoded['steering'] ?? []),
            'verbatim' => ($dirDecoded['verbatim'] ?? null),
            'speech_queue' => ($dirDecoded['speech_queue'] ?? [])];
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
    return ['ok' => true, 'assignments' => $claimed,
        'updates' => $updates, 'repended' => $repended,
        'live_assignment_ids' => $liveIds,
        'worker_kind' => $workerKind,
        'server_time' => $now,
        'server_time_ms' => $serverMs];
}

function voice_action_director_steer(array $ctx): array {
    $db = $ctx['db']; $input = $ctx['input']; $now = $ctx['now'];
    // Flagship (via host session) pushes steering notes and/or a
    // verbatim escalation line; worker picks them up on next poll.
    $session = sessionFor($db, $input);
    if (!$session) vfail(403, 'Voice host session not recognized or expired.', ['code' => 'bad_voice_session']);
    $scope = (string)($input['scope'] ?? '');
    if (isPrivateScope($scope)) {
        vfail(403, 'Private conversations take no director steering.',
            ['code' => 'private_scope_no_director']);
    }
    $notes = (array)($input['steering'] ?? []);
    $verbatim = (string)($input['verbatim'] ?? '');
    $sel = $db->prepare('SELECT director_json FROM voice_assignments
        WHERE session_id = :sid AND scope = :scope
        AND status != \'cancelled\'');
    $sel->bindValue(':sid', $session['session_id'], SQLITE3_TEXT);
    $sel->bindValue(':scope', $scope, SQLITE3_TEXT);
    $row = $sel->execute()->fetchArray(SQLITE3_ASSOC);
    $prev = $row ? json_decode((string)($row['director_json'] ?? '{}'), true) : null;
    $director = voiceNormalizeDirectorRecord(
        is_array($prev) ? $prev : null, $notes, $verbatim, '', false);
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
    return ['ok' => true, 'updated' => $db->changes()];
}
