<?php
declare(strict_types=1);
/* Room setup helpers (verbatim split from lib-rooms.php,
 * 2026-12-22; maintainability only, zero behavior change).
 * Room pruning, skin/adult-room gates, agenda and room-config
 * sanitize/apply/record, and room-code minting, in their
 * original relative order. Declarations only -- functions plus
 * the two CAP_CONFIG_* consts that sat between them -- no
 * top-level statements, no output, so a direct web request to
 * this file defines them and does nothing else (the mcp
 * .htaccess deny list covers it regardless). strict_types
 * matches lib-rooms.php, the file these bodies came from, so
 * call coercion inside them is unchanged. Required by
 * lib-rooms.php in original order -- do not load directly. */

function cap_prune_rooms(array &$store): void {
    $now = time();
    foreach (($store['rooms'] ?? []) as $id => $room) {
        if (($room['expires_at'] ?? 0) < $now) unset($store['rooms'][$id]);
    }
    foreach (($store['bindings'] ?? []) as $k => $binding) {
        if (($binding['expires_at'] ?? 0) < $now
            || !isset($store['rooms'][$binding['room_id'] ?? ''])) {
            unset($store['bindings'][$k]);
        }
    }
}

/* ---------- rooms: host phone capability endpoints ---------- */

function cap_valid_skin_id($skin): bool {
    return is_string($skin) && (bool)preg_match('/^[a-z]+capades$/', $skin);
}

function cap_is_adult_skin($skin): bool {
    return $skin === 'sexcapades';
}

/* Adult-room gate (Jason, 2026-12-16): Sex MCP access exists only
   inside a room whose host phone attested, at creation, that it
   passed the existing 18+ age gate. Participant phones are gated
   by the app before they can join a Sex room. The attestation is
   the same self-confirmation the gate itself uses; what the
   server adds is fail-closed binding: no attested room, no Sex
   topic/reason/breadcrumb/rating/export through MCP at all. */
function cap_room_age_gate_ok(array $room): bool {
    return !cap_is_adult_skin($room['skin'] ?? null)
        || !empty($room['age_gate_attested_18_plus']);
}

/* Vanilla law (Jason, 2026-12-19): cross-map wandering is
   allowed, but a vanilla room may NEVER surface a Sex topic.
   Refusal is server-side on every surfacing path (focus,
   agenda, propose, reasons, ghost, note, receipt/export);
   the Sex room may surface vanilla topics, and vanilla-to-
   vanilla wandering is allowed. Restored 2026-12-20: the MCP
   handler split was built on a stale base and dropped this. */
function cap_wandering_allowed(array $room, $topicSkin): bool {
    if (!cap_valid_skin_id($topicSkin)) return false;
    if (cap_is_adult_skin($topicSkin)) {
        return cap_is_adult_skin($room['skin'] ?? null)
            && cap_room_age_gate_ok($room);
    }
    return true;
}

function cap_require_adult_room_binding($bindingToken, string $skin): array {
    $resolved = cap_resolve_binding($bindingToken);
    if (!$resolved) {
        throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
    }
    $room = $resolved['room'];
    if (($room['skin'] ?? null) !== $skin || !cap_room_age_gate_ok($room)) {
        throw new RuntimeException('the Sex map is available only inside an age-gated adult room: '
            . 'the host must pass the 18+ age gate, create the room on that map, '
            . 'and bind this chat to that room');
    }
    return $resolved;
}

function cap_normalize_agenda($agenda, string $defaultSkin): ?array {
    if ($agenda === null) return [];
    if (!is_array($agenda) || count($agenda) > 200) return null;
    $out = [];
    foreach ($agenda as $item) {
        if (is_string($item)) $item = ['topic_id' => $item];
        if (!is_array($item) || empty($item['topic_id']) || !is_string($item['topic_id'])) return null;
        $skin = $item['skin'] ?? $defaultSkin;
        // Mixed-map agenda (wandering): foreign topics allowed,
        // except Sex topics into a vanilla room — refused here
        // at creation, server-side (vanilla law).
        if (!cap_valid_skin_id($skin)
            || (cap_is_adult_skin($skin) && !cap_is_adult_skin($defaultSkin))) return null;
        $out[] = ['skin' => $skin, 'topic_id' => $item['topic_id']];
    }
    return $out;
}

/* Live room configuration (Tier 1+2+3, Jason 2026-12-18): one
   update_room_config tool with typed, allowlisted fields rides
   the same event/ack rail as focus. Only the host session's
   connected chat AI may write (room_binding is minted from the
   host phone's bind secret; guests never hold one), and the host
   phone re-validates every field before applying. Consent is
   NOT configuration: sharing scope, Veil, admission, profiles,
   and e-sign have no keys here and can never be added as
   free-form fields — unknown keys reject the whole update.
   host_assignment is the one typed exception: seat IDs only,
   host seat must match the live host, co-hosts must be admitted
   seats (host phone validates), authority change waits for the
   host Allow tap, and no profile data rides in it.
   Guide/brief text is host-approval-gated and scrubbed from the
   server record once ruled on; the host phone regenerates the
   plan locally, so profiles/ratings never leave it. */
const CAP_CONFIG_ENUMS = [
    'facilitator_mode' => ['guide', 'moderate', 'participate'],
    'form' => ['off', 'discussion', 'story'],
    'setter' => ['on', 'off'],
    'carry' => ['both', 'plan', 'zero'],
    'operation' => ['exploration', 'cross', 'straight', 'minus', 'full_arc'],
    'mode' => ['co_explore', 'explore_each_other'],
    'delivery' => ['oneshot', 'installments'],
    'presentation' => ['narrated', 'dramatized'],
    'length_unit' => ['words', 'paragraphs', 'pages', 'minutes', 'chapters'],
    'detail' => ['concise', 'balanced', 'detailed'],
    'voice_scope' => ['local', 'discord', 'livekit'],
    // Confidant/companion: private modes, solo room only
    // (Jason, 2026-12-27) — host phone coerces to everyday
    // when a second person is admitted.
    'reply_mode' => ['confidant', 'companion', 'everyday', 'research', 'instruction', 'creative', 'none'],
    // Voice control (Jason 2026-12-27): whole app speakable via Sage.
    'view' => ['map', 'list', 'stager', 'setter', 'scribe', 'session'],
    'story_purpose' => ['explore', 'fulfill'],
    'flank' => ['advocacy', 'receptivity', 'give', 'receive'],
    'paused' => ['on', 'off'],
];
const CAP_CONFIG_KEYS = ['facilitator_mode', 'form', 'setter', 'carry', 'operation', 'mode',
    'delivery', 'presentation', 'length', 'length_unit', 'detail',
    'explicitness', 'timing_steps', 'agenda_topic_ids',
    'agenda_add_topic_ids', 'agenda_remove_topic_ids',
    'guide_text', 'brief', 'host_assignment', 'voice_scope', 'reply_mode',
    'view', 'story_purpose', 'flank', 'paused'];

function cap_config_topic_ids($raw): ?array {
    if (!is_array($raw) || count($raw) > 200) return null;
    $out = [];
    foreach ($raw as $tid) {
        if (!is_string($tid) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $tid)) return null;
        if (!in_array($tid, $out, true)) $out[] = $tid;
    }
    return $out;
}

/* Returns [config|null, error|null]. Partial updates only: absent
   keys mean "leave as is", never reset. */
function cap_sanitize_room_config($raw): array {
    if (!is_array($raw) || $raw === []) return [null, 'config must name at least one field'];
    foreach (array_keys($raw) as $k) {
        if (!in_array($k, CAP_CONFIG_KEYS, true)) {
            return [null, 'unknown config field: ' . $k
                . ' (sharing, Veil, admission and e-sign are never live-configurable)'];
        }
    }
    $out = [];
    foreach (CAP_CONFIG_ENUMS as $k => $allowed) {
        if (!array_key_exists($k, $raw)) continue;
        $v = strtolower(trim((string)$raw[$k]));
        if (!in_array($v, $allowed, true)) {
            return [null, $k . ' must be one of: ' . implode(', ', $allowed)];
        }
        $out[$k] = $v;
    }
    if (array_key_exists('length', $raw)) {
        $v = $raw['length'];
        if (is_string($v) && preg_match('/^\d{1,5}(?:\.\d)?(?:\s*[-–]\s*\d{1,5}(?:\.\d)?)?$/', trim($v))) {
            $out['length'] = trim($v);
        } elseif (is_numeric($v) && $v > 0 && $v <= 100000) {
            $out['length'] = $v + 0;
        } else return [null, 'length must be a positive number or range'];
    }
    if (array_key_exists('explicitness', $raw)) {
        $v = $raw['explicitness'];
        if (!is_numeric($v) || (int)$v != $v || $v < 1 || $v > 5) {
            return [null, 'explicitness must be an integer 1-5'];
        }
        $out['explicitness'] = (int)$v;
    }
    foreach (['agenda_topic_ids', 'agenda_add_topic_ids', 'agenda_remove_topic_ids'] as $k) {
        if (!array_key_exists($k, $raw)) continue;
        $ids = cap_config_topic_ids($raw[$k]);
        if ($ids === null) return [null, $k . ' must be at most 200 exact topic IDs'];
        $out[$k] = $ids;
    }
    if (array_key_exists('timing_steps', $raw)) {
        $steps = $raw['timing_steps'];
        if (!is_array($steps) || count($steps) > 60) {
            return [null, 'timing_steps must be at most 60 steps'];
        }
        $clean = [];
        foreach ($steps as $st) {
            if (!is_array($st)) return [null, 'timing_steps entries are objects'];
            foreach (array_keys($st) as $sk) {
                if (!in_array($sk, ['start', 'end', 'activity', 'note', 'topic_ids'], true)) {
                    return [null, 'unknown timing step field: ' . $sk];
                }
            }
            $start = $st['start'] ?? null; $end = $st['end'] ?? null;
            foreach ([$start, $end] as $t) {
                if ($t !== null && (!is_numeric($t) || $t < 0 || $t > 86400)) {
                    return [null, 'timing step start/end are seconds 0-86400 or null'];
                }
            }
            $ids = cap_config_topic_ids($st['topic_ids'] ?? []);
            if ($ids === null) return [null, 'timing step topic_ids must be exact topic IDs'];
            $activity = trim((string)($st['activity'] ?? ''));
            $note = trim((string)($st['note'] ?? ''));
            if (mb_strlen($activity) > 160 || mb_strlen($note) > 500) {
                return [null, 'timing step activity/note too long'];
            }
            $clean[] = ['start' => $start === null ? null : $start + 0,
                'end' => $end === null ? null : $end + 0,
                'activity' => $activity, 'note' => $note, 'topic_ids' => $ids];
        }
        $out['timing_steps'] = $clean;
    }
    foreach (['guide_text' => 20000, 'brief' => 8000] as $k => $max) {
        if (!array_key_exists($k, $raw)) continue;
        $v = $raw[$k];
        if (!is_string($v) || mb_strlen($v) > $max) {
            return [null, $k . ' must be text of at most ' . $max . ' characters'];
        }
        $out[$k] = $v;
    }
    if (array_key_exists('host_assignment', $raw)) {
        $ha = $raw['host_assignment'];
        if (!is_array($ha) || $ha === []) {
            return [null, 'host_assignment must be an object with host_seat_id and/or cohost_seat_ids'];
        }
        foreach (array_keys($ha) as $k) {
            if (!in_array($k, ['host_seat_id', 'cohost_seat_ids'], true)) {
                return [null, 'unknown host_assignment field: ' . $k
                    . ' (seat IDs only; no profile data)'];
            }
        }
        $assignment = [];
        if (array_key_exists('host_seat_id', $ha)) {
            if (!is_string($ha['host_seat_id'])
                || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $ha['host_seat_id'])) {
                return [null, 'host_assignment.host_seat_id must be an exact seat ID from room_status.participants.seats'];
            }
            $assignment['host_seat_id'] = $ha['host_seat_id'];
        }
        if (array_key_exists('cohost_seat_ids', $ha)) {
            if (!is_array($ha['cohost_seat_ids']) || count($ha['cohost_seat_ids']) > 20) {
                return [null, 'host_assignment.cohost_seat_ids must be at most 20 exact seat IDs'];
            }
            $ids = [];
            foreach ($ha['cohost_seat_ids'] as $id) {
                if (!is_string($id) || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $id)) {
                    return [null, 'host_assignment.cohost_seat_ids must be exact seat IDs from room_status.participants.seats'];
                }
                if (!in_array($id, $ids, true)) $ids[] = $id;
            }
            $assignment['cohost_seat_ids'] = $ids;
        }
        if (isset($assignment['host_seat_id'], $assignment['cohost_seat_ids'])
            && in_array($assignment['host_seat_id'], $assignment['cohost_seat_ids'], true)) {
            return [null, 'host_assignment host seat cannot also be a co-host'];
        }
        $out['host_assignment'] = $assignment;
    }
    return [$out, null];
}

/* Which config writes wait for the host's Allow tap:
   consent-weakening changes — guide/brief replacement (limits
   live there) or raising explicitness — and host_assignment
   authority changes. Agenda add/reorder/
   remove and conduct apply on host-phone ack; the facilitator
   explores freely and the host vetoes after (Jason 2026-12-18). */
function cap_config_needs_allow(array $room, array $config): bool {
    if (array_key_exists('host_assignment', $config)) return true;
    if (array_key_exists('guide_text', $config)
        || array_key_exists('brief', $config)) return true;
    if (isset($config['explicitness'])) {
        $current = $room['config']['explicitness'] ?? null;
        if ($current === null || $config['explicitness'] > (int)$current) return true;
    }
    return false;
}

/* Public view of a config: guide/brief bodies never echo back —
   presence, size and hash only. The proposing AI knows its text;
   the host phone holds the applied copy locally. */
function cap_config_public($config): ?array {
    if (!is_array($config)) return null;
    $out = $config;
    foreach (['guide_text', 'brief'] as $k) {
        if (array_key_exists($k, $out)) {
            $out[$k . '_chars'] = mb_strlen((string)$out[$k]);
            $out[$k . '_sha256'] = hash('sha256', (string)$out[$k]);
            unset($out[$k]);
        }
    }
    return $out;
}

/* Room voice scope (Jason 2026-12-26): Local only / Discord /
   LiveKit is live room config, switchable in the same room by
   the host (Stager/Session) or the bound facilitator
   (update_room_config, host phone applies). Unset means local:
   Local only is the default and the fail-closed reading, so a
   room that never reported a scope never gets a worker. */
function cap_room_voice_scope(array $room): string {
    $scope = $room['config']['voice_scope'] ?? null;
    if (in_array($scope, ['local', 'discord', 'livekit'], true)) {
        return $scope;
    }
    /* Breakout subgroup connections carry no whole-room config;
       subgroup voice is LiveKit voice, and blocking it here
       would break a path the parent room already enabled. */
    return !empty($room['breakout']) ? 'livekit' : 'local';
}

function cap_voice_scope_state(array $room): array {
    $scope = cap_room_voice_scope($room);
    return [
        'voice_scope' => $scope,
        'previous_voice_scope' => $room['voice_scope_previous'] ?? null,
        'changed_at' => $room['voice_scope_changed_at'] ?? null,
        'config_revision' => (int)($room['config_revision'] ?? 0),
        /* CHATGPT-2026-12-26-VOICE-1640, corrected by Jason
           2026-12-26: the VM Steward bot is stopped, but Jason's
           LOCAL Discord bot stays connected and on. Discord
           speak_to_room routes through that local bot (speech
           queue on the discord assignment row it polls); LiveKit
           rides the host-device bridge. Never accept-then-
           silently-reject: no live discord assignment means a
           server refusal naming that reason. */
        'speak_to_room_allowed' => $scope !== 'local',
        'steward_allowed' => $scope !== 'local',
        'instruction' => $scope === 'local'
            ? 'LOCAL ONLY: do not call speak_to_room and do not use any Steward/Discord/LiveKit voice path; facilitate in text. Re-read room_status voice_scope before any voice action — the host may switch it live in the same room.'
            : ($scope === 'discord'
                ? 'DISCORD scope: speak_to_room routes through the host local Discord bot, which speaks it in the Discord channel; verify speech_sync=queued_for_discord_bot. A refusal naming no live discord assignment means the local bot has not claimed this room — tell the host, facilitate in text meanwhile. Re-read room_status voice_scope before any voice action — the host may switch it live.'
                : 'Voice scope is livekit: speak_to_room and the LiveKit Steward/worker path are enabled for this room. Re-read room_status voice_scope before any voice action — the host may switch it live, and local forbids speak_to_room.'),
    ];
}

function cap_config_sync_state(array $room): array {
    $latest = null; $pending = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'config') continue;
        $latest = $event;
        $evDecision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($evDecision === null
            || $evDecision === 'pending-host-allow'
            || $evDecision === 'pending-host-authorization') {
            $pending = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = !empty($room['config']) ? 'confirmed' : 'rejected';
        } elseif ($decision === 'pending-host-allow'
            || $decision === 'pending-host-authorization'
            || ($latest['host_approval'] ?? '') === 'pending') {
            $state = 'pending_host_approval';
        } else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null,
            'config' => cap_config_public($e['config'] ?? null),
            'host_approval' => $e['host_approval'] ?? null,
            'source' => $e['source'] ?? 'mcp-chat',
        ];
    };
    return [
        'state' => $state,
        'config' => cap_config_public($room['config'] ?? null),
        'config_seq' => $room['config_seq'] ?? 0,
        'config_revision' => (int)($room['config_revision'] ?? 0),
        'voice_scope' => cap_voice_scope_state($room),
        'latest_request' => $pick($latest),
        'pending_request' => $pick($pending),
    ];
}

/* Merge an approved/host config into the room record. Agenda
   fields rewrite the canonical agenda the same way the host
   phone rewrites its sealed agenda; guide/brief bodies are
   scrubbed to presence markers once applied. */
function cap_apply_config_to_room(array &$room, array $config): void {
    $current = is_array($room['config'] ?? null) ? $room['config'] : [];
    $agendaIds = [];
    foreach (($room['agenda'] ?? []) as $item) $agendaIds[] = $item['topic_id'];
    if (isset($config['agenda_topic_ids'])) $agendaIds = $config['agenda_topic_ids'];
    if (!empty($config['agenda_add_topic_ids'])) {
        foreach ($config['agenda_add_topic_ids'] as $tid) {
            if (!in_array($tid, $agendaIds, true)) $agendaIds[] = $tid;
        }
    }
    if (!empty($config['agenda_remove_topic_ids'])) {
        $agendaIds = array_values(array_diff($agendaIds, $config['agenda_remove_topic_ids']));
    }
    if (isset($config['agenda_topic_ids']) || isset($config['agenda_add_topic_ids'])
        || isset($config['agenda_remove_topic_ids'])) {
        $room['agenda'] = array_map(function ($tid) use ($room) {
            return ['skin' => $room['skin'], 'topic_id' => $tid];
        }, $agendaIds);
        $config['agenda_topic_ids'] = $agendaIds;
        unset($config['agenda_add_topic_ids'], $config['agenda_remove_topic_ids']);
    }
    foreach (['guide_text', 'brief'] as $k) {
        if (array_key_exists($k, $config)) {
            $config[$k . '_chars'] = mb_strlen((string)$config[$k]);
            $config[$k . '_sha256'] = hash('sha256', (string)$config[$k]);
            unset($config[$k]);
        }
    }
    $previousScope = cap_room_voice_scope($room);
    $room['config'] = array_merge($current, $config);
    if (in_array($room['config']['reply_mode'] ?? null,
            ['confidant', 'companion'], true)) {
        /* Ever-private: shareable publish stays blocked
           even after coercion back to everyday. */
        $room['ever_private_mode'] = true;
    }
    $room['config_revision'] = (int)($room['config_revision'] ?? 0) + 1;
    $newScope = cap_room_voice_scope($room);
    if ($newScope !== $previousScope) {
        $room['voice_scope_previous'] = $previousScope;
        $room['voice_scope_changed_at'] = gmdate('c');
        /* Facilitator wake for the switch itself; room_status
           voice_scope stays the authority for anyone who was
           not subscribed or missed the event. */
        if (!empty($room['room_id']) && function_exists('cap_events_queue')) {
            cap_events_queue((string)$room['room_id'],
                (string)($room['room_code'] ?? ''),
                'room.voice_scope_changed',
                ['room_code' => (string)($room['room_code'] ?? ''),
                 'voice_scope' => $newScope,
                 'previous_voice_scope' => $previousScope,
                 'seq' => (int)$room['config_revision']]);
        }
    }
}

function cap_record_config_event(string $bindingToken, array $config): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken, $config) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_room_age_gate_ok($room)) return null;
        $needsAllow = cap_config_needs_allow($room, $config);
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'config', 'at' => gmdate('c'),
            'skin' => $room['skin'], 'config' => $config,
            'source' => 'mcp-chat',
            'host_approval' => $needsAllow ? 'pending' : 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

function cap_room_code(): string {
    $alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
    $code = '';
    for ($i = 0; $i < 6; $i++) $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    return $code;
}
