<?php
/* Capades MCP library seam: rooms / host phone capability endpoints.
   Room config, sync-state event ledgers, host actions,
   room create/bind/resolve and binding event recorders.
   Extracted verbatim from lib.php (Refactor Phase 2 slice D,
   2026-12-21) at the existing section seam; required by lib.php
   in original order — do not load directly. Shared core
   (constants, private dir/config, locked JSON store) stays in
   lib.php. No function signatures changed. */
declare(strict_types=1);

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
];
const CAP_CONFIG_KEYS = ['facilitator_mode', 'form', 'setter', 'carry', 'operation', 'mode',
    'delivery', 'presentation', 'length', 'length_unit', 'detail',
    'explicitness', 'timing_steps', 'agenda_topic_ids',
    'agenda_add_topic_ids', 'agenda_remove_topic_ids',
    'guide_text', 'brief', 'host_assignment'];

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

function cap_config_sync_state(array $room): array {
    $latest = null; $pending = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'config') continue;
        $latest = $event;
        if (($room['decisions'][(string)($event['seq'] ?? '')] ?? null) === null) {
            $pending = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = !empty($room['config']) ? 'confirmed' : 'rejected';
        } elseif (($latest['host_approval'] ?? '') === 'pending') {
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
    $room['config'] = array_merge($current, $config);
}

function cap_record_config_event(string $bindingToken, array $config): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken, $config) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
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

/* Programmatic room-sync state (2026-12-16). The connector cannot
   see or gate the model's prose, so it cannot by itself force a
   topic change to call show_topic; what it CAN do is make the
   invariant inspectable: every show_topic/room_status result
   states plainly whether the destination is merely posted,
   pending host approval, rejected, or confirmed on the phones.
   confirmed_topic_id is the canonical current focus — set by a
   host ack approving a chat request OR by the host phone itself
   advancing topics (host_focus) — never merely the latest
   request. Host-initiated moves write the exact same room record
   show_topic/room_status read, so the facilitator sees manual
   advances instead of falling out of sync with the phones. */
function cap_room_sync_state(array $room): array {
    $confirmed = is_array($room['current_focus'] ?? null)
        ? $room['current_focus'] : null;
    $latest = null; $pending = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== 'focus') continue;
        $latest = $event;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($confirmed === null && $decision === 'approve') $confirmed = $event;
        if ($decision === null) $pending = $event;
    }
    $state = 'no_focus_yet';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject') $state = 'rejected';
        elseif ($decision === 'superseded') {
            $state = $confirmed !== null ? 'confirmed' : 'rejected';
        }
        else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'in_agenda' => !empty($e['in_agenda']),
            'source' => $e['source'] ?? 'mcp-chat',
        ];
    };
    return [
        'state' => $state,
        'confirmed_topic_id' => $confirmed['topic_id'] ?? null,
        'confirmed_seq' => $confirmed['seq'] ?? null,
        'confirmed' => $pick($confirmed),
        'latest_request' => $pick($latest),
        'pending_request' => $pick($pending),
        'acked_seq' => $room['acked_seq'] ?? 0,
        'latest_seq' => $room['seq'] ?? 0,
    ];
}

/* Append one focus event to the canonical room record. Chat
   requests (show_topic) arrive undecided; host-phone moves arrive
   already approved by the person who made them. */
function cap_append_focus_event(array &$room, string $skin, string $topicId,
        string $source, ?int $clientFocusSeq = null): array {
    $inAgenda = false;
    foreach ($room['agenda'] as $item) {
        if ($item['skin'] === $skin && $item['topic_id'] === $topicId) {
            $inAgenda = true; break;
        }
    }
    $room['seq']++;
    $event = [
        'seq' => $room['seq'], 'type' => 'focus', 'at' => gmdate('c'),
        'skin' => $skin, 'topic_id' => $topicId, 'in_agenda' => $inAgenda,
        'source' => $source,
        'host_approval' => $source === 'mcp-chat'
            ? 'not_required' : 'approved_by_host',
    ];
    if ($clientFocusSeq !== null) $event['client_focus_seq'] = $clientFocusSeq;
    $room['events'][] = $event;
    if (count($room['events']) > 500) {
        $room['events'] = array_slice($room['events'], -500);
    }
    return $event;
}

/* Discussed-reason highlight sync (2026-12-16). The facilitator
   highlights exact recorded reasons it is discussing/prompting;
   the host phone validates again against its map, broadcasts the
   highlight sealed, and acks. Persuasive taps are local to each
   phone and never enter this record: no tap, count, name, rating,
   or reason weight is stored or returned here. */
function cap_reason_sync_state(array $room): array {
    $confirmed = is_array($room['current_reasons'] ?? null)
        ? $room['current_reasons'] : null;
    $latest = null; $pending = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== 'reasons') continue;
        $latest = $event;
        if (($room['decisions'][(string)($event['seq'] ?? '')] ?? null) === null) {
            $pending = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = $confirmed !== null ? 'confirmed' : 'rejected';
        } else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'mode' => $e['mode'] ?? 'add',
            'reasons' => $e['reasons'] ?? [],
            'source' => $e['source'] ?? 'mcp-chat',
        ];
    };
    return [
        'state' => $state,
        'confirmed' => $pick($confirmed),
        'latest_request' => $pick($latest),
        'pending_request' => $pick($pending),
        'taps_reported' => false,
    ];
}

function cap_append_reason_event(array &$room, string $skin, string $topicId,
        string $mode, array $reasons): array {
    $inAgenda = false;
    foreach ($room['agenda'] as $item) {
        if ($item['skin'] === $skin && $item['topic_id'] === $topicId) {
            $inAgenda = true; break;
        }
    }
    $room['seq']++;
    $event = [
        'seq' => $room['seq'], 'type' => 'reasons', 'at' => gmdate('c'),
        'skin' => $skin, 'topic_id' => $topicId, 'in_agenda' => $inAgenda,
        'mode' => $mode, 'reasons' => $reasons, 'source' => 'mcp-chat',
        'host_approval' => 'pending_host_ack',
    ];
    $room['events'][] = $event;
    if (count($room['events']) > 500) {
        $room['events'] = array_slice($room['events'], -500);
    }
    return $event;
}

/* Info-flow visuals (Jason 2026-12-21): server-generated SVG
   only (taxonomy geometry/glyph/aggregate), posted to the host
   phone like reason highlights; host validates + broadcasts
   sealed. Aggregate payloads are thresholded upstream and carry
   no names; private/Veiled ratings never enter the event. */
function cap_visual_sync_state(array $room): array {
    $latest = null; $confirmed = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'visual') continue;
        $latest = $event;
        if (($room['decisions'][(string)($event['seq'] ?? '')] ?? null) === 'approve') {
            $confirmed = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = $confirmed !== null ? 'confirmed' : 'rejected';
        } else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'kind' => $e['visual']['kind'] ?? null,
            'alt' => $e['visual']['alt'] ?? null,
            'source' => $e['source'] ?? 'mcp-chat',
        ];
    };
    return ['state' => $state, 'confirmed' => $pick($confirmed),
            'latest_request' => $pick($latest)];
}

function cap_record_visual_event(string $bindingToken, string $skin,
        string $topicId, array $payload): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $topicId, $payload) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $clientId = (string)($payload['client_id'] ?? '');
        if ($clientId !== '') {
            foreach (($room['events'] ?? []) as $event) {
                if (($event['type'] ?? '') === 'visual'
                    && (($event['visual']['client_id'] ?? '') === $clientId)) {
                    return $event + ['room_code' => $room['room_code'],
                                     'deduped' => true];
                }
            }
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'visual', 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topicId,
            'visual' => $payload, 'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

/* Breadcrumbs (2026-12-16): participant-confirmed discoveries
   beyond the map. The facilitator posts one only after the
   participant confirms/corrects the wording; the host phone
   stores it as a private note on the host profile (existing
   notes infrastructure) and acks. Never canonical map content,
   never a rating, never shared by this record. */
function cap_breadcrumb_sync_state(array $room): array {
    $latest = null; $confirmed = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== 'breadcrumb') continue;
        $latest = $event;
        if (($room['decisions'][(string)($event['seq'] ?? '')] ?? null) === 'approve') {
            $confirmed = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = $confirmed !== null ? 'confirmed' : 'rejected';
        } else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'classification' => $e['breadcrumb']['classification'] ?? null,
        ];
    };
    return ['state' => $state, 'confirmed' => $pick($confirmed),
            'latest_request' => $pick($latest)];
}


/* Live rating state (Steward meta-feedback Phase A, Jason ruling
   2026-12-17): the host phone forwards completion counts and
   shared ratings under the existing opt-in consent: group-shared,
   plus host-audience (host and facilitator only, Jason
   2026-12-19; each entry carries its audience so the facilitator
   never discloses host-audience values to the group). Private
   and Veiled ratings never enter this record. Advocacy and
   receptivity stay separate flanks; an unrated topic/flank is
   absent, never neutral. The server sanitizes every value: names,
   topic/pole keys, and numbers only, clamped to the rating range. */
function cap_sanitize_rating_value($raw, int $depth = 0) {
    if (is_int($raw) || is_float($raw)) {
        if (!is_finite((float)$raw)) return null;
        return max(-100, min(100, (int)round((float)$raw)));
    }
    if (!is_array($raw) || $depth > 1) return null;
    $out = [];
    foreach ($raw as $k => $v) {
        if (!is_string($k) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $k)) continue;
        $clean = cap_sanitize_rating_value($v, $depth + 1);
        if ($clean !== null) $out[$k] = $clean;
        if (count($out) >= 24) break;
    }
    return $out === [] ? null : $out;
}

function cap_sanitize_rating_state($raw): ?array {
    if (!is_array($raw)) return null;
    $seq = (int)($raw['seq'] ?? 0);
    if ($seq < 0) return null;
    $topicsRaw = is_array($raw['topics'] ?? null) ? $raw['topics'] : [];
    if (count($topicsRaw) > 200) return null;
    $topics = [];
    foreach ($topicsRaw as $tid => $entry) {
        if (!is_string($tid) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $tid)
            || !is_array($entry)) continue;
        $shared = [];
        foreach ((is_array($entry['shared'] ?? null) ? $entry['shared'] : []) as $person) {
            if (!is_array($person)) continue;
            $name = trim((string)($person['name'] ?? ''));
            if ($name === '' || mb_strlen($name) > 80) continue;
            $rating = cap_sanitize_rating_value($person['rating'] ?? null);
            if ($rating === null) continue;
            $aud = ($person['audience'] ?? '') === 'host' ? 'host' : 'group';
            $shared[] = ['name' => $name, 'audience' => $aud, 'rating' => $rating];
            if (count($shared) >= 20) break;
        }
        $topics[$tid] = [
            'eligible_count' => max(0, min(50, (int)($entry['eligible_count'] ?? 0))),
            'completed_count' => max(0, min(50, (int)($entry['completed_count'] ?? 0))),
            'shared' => $shared,
        ];
    }
    return [
        'seq' => $seq,
        'admitted_count' => max(0, min(50, (int)($raw['admitted_count'] ?? 0))),
        'eligible_count' => max(0, min(50, (int)($raw['eligible_count'] ?? 0))),
        'group_shared_count' => max(0, min(50, (int)($raw['group_shared_count'] ?? 0))),
        'host_shared_count' => max(0, min(50, (int)($raw['host_shared_count'] ?? 0))),
        'current_topic_id' => is_string($raw['current_topic_id'] ?? null)
            && preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $raw['current_topic_id'])
            ? $raw['current_topic_id'] : null,
        'topics' => $topics,
    ];
}

/* Encounter ledger summary: one event ledger the facilitator can
   check at close to verify what persisted — focus/reason/
   breadcrumb/note/meta events by type and decision, comments
   picked up vs pending, rating-state freshness. Counts only;
   no private values, no Veiled identities. */
function cap_encounter_ledger(array $room): array {
    $byType = []; $byDecision = [];
    foreach (($room['events'] ?? []) as $event) {
        $type = (string)($event['type'] ?? 'focus');
        $byType[$type] = ($byType[$type] ?? 0) + 1;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? 'pending';
        $byDecision[$decision] = ($byDecision[$decision] ?? 0) + 1;
    }
    $pendingComments = 0; $pickedComments = 0;
    foreach (($room['comments'] ?? []) as $c) {
        if (!empty($c['picked_up'])) $pickedComments++; else $pendingComments++;
    }
    return [
        'latest_seq' => $room['seq'] ?? 0,
        'acked_seq' => $room['acked_seq'] ?? 0,
        'events_by_type' => $byType,
        'events_by_decision' => $byDecision,
        'comments_pending' => $pendingComments,
        'comments_picked_up' => $pickedComments,
        'rating_state_seq' => $room['rating_state']['seq'] ?? null,
        'rating_state_at' => $room['rating_state']['at'] ?? null,
        'status' => $room['status'] ?? null,
    ];
}



/* Notes + meta-feedback sync (Steward meta-feedback Phase B,
   Jason ruling 2026-12-17): record_note stores a topic/session
   note on the host phone, host-private by default;
   record_meta_feedback queues a development observation on the
   host device for a host-filed export — nothing auto-sends off
   the host device, nothing auto-promotes to canonical map
   content, facilitator interpretation is never stored as
   testimony (provenance is explicit), and the Sex adult-room
   gate applies exactly as for breadcrumbs. Stable client_id
   makes retries idempotent. */
function cap_record_room_note_event(string $bindingToken, string $skin,
        string $type, ?string $topicId, array $payload): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $type, $topicId, $payload) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $clientId = (string)($payload['client_id'] ?? '');
        if ($clientId !== '') {
            foreach (($room['events'] ?? []) as $event) {
                if (($event['type'] ?? '') === $type
                    && (($event[$type]['client_id'] ?? '') === $clientId)) {
                    return $event + ['room_code' => $room['room_code'],
                                     'deduped' => true];
                }
            }
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => $type, 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topicId,
            $type => $payload, 'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

function cap_note_sync_state(array $room, string $type): array {
    $latest = null; $confirmed = null; $confirmedCount = 0;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== $type) continue;
        $latest = $event;
        if (($room['decisions'][(string)($event['seq'] ?? '')] ?? null) === 'approve') {
            $confirmed = $event; $confirmedCount++;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            $state = $confirmed !== null ? 'confirmed' : 'rejected';
        } else $state = 'posted_pending_host_ack';
    }
    $pick = function ($e) use ($type) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'client_id' => $e[$type]['client_id'] ?? null,
            'category' => $e[$type]['category'] ?? null,
        ];
    };
    return ['state' => $state, 'confirmed' => $pick($confirmed),
            'latest_request' => $pick($latest),
            'confirmed_count' => $confirmedCount];
}


/* Ghost suggested ratings (Dance inference ruling, 2026-12-17):
   the facilitator may PROPOSE a rating grounded in attributed
   testimony; it may never commit an unconfirmed one. A proposal
   rides the room event ledger to the host phone, which routes it
   sealed pairwise to the named participant only. The provisional
   values are private to that participant: they never enter
   rating_state, comparisons, aggregates, or room_status beyond
   counts (posted / delivered / confirmed-by-participant /
   dismissed / rejected). Only the participant's own confirmation
   on their own phone commits anything, through the normal
   placement path on that phone. A Veiled or unnamed participant
   cannot be addressed — the host rejects such a proposal plainly
   and nothing is shown. Stable client_id makes retries
   idempotent. */
function cap_record_ghost_event(string $bindingToken, string $skin,
        string $topicId, array $payload): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $topicId, $payload) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $clientId = (string)($payload['client_id'] ?? '');
        if ($clientId !== '') {
            foreach (($room['events'] ?? []) as $event) {
                if (($event['type'] ?? '') === 'ghost'
                    && (($event['ghost']['client_id'] ?? '') === $clientId)) {
                    return $event + ['room_code' => $room['room_code'],
                                     'deduped' => true];
                }
            }
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'ghost', 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topicId,
            'ghost' => $payload, 'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

/* Counts only, by design: no participant name, no flank values,
   no reasons, no basis ever return to the facilitator here. The
   confirmation state is the only participant response reported,
   and it is reported as a count, not a value. */
function cap_ghost_sync_state(array $room): array {
    $posted = 0; $delivered = 0; $rejected = 0; $latest = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== 'ghost') continue;
        $posted++; $latest = $event;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $delivered++;
        elseif ($decision === 'reject' || $decision === 'superseded') $rejected++;
    }
    $confirmed = 0; $dismissed = 0;
    foreach (($room['ghost_states'] ?? []) as $state) {
        if ($state === 'confirmed') $confirmed++;
        elseif ($state === 'dismissed') $dismissed++;
    }
    $state = 'none';
    if ($latest !== null) {
        $latestClient = (string)($latest['ghost']['client_id'] ?? '');
        $latestState = $room['ghost_states'][$latestClient] ?? null;
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($latestState === 'confirmed') $state = 'confirmed_by_participant';
        elseif ($latestState === 'dismissed') $state = 'dismissed_by_participant';
        elseif ($decision === 'approve') $state = 'delivered_unconfirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') $state = 'rejected';
        else $state = 'posted_pending_host_ack';
    }
    return [
        'state' => $state,
        'posted_count' => $posted,
        'delivered_count' => $delivered,
        'rejected_count' => $rejected,
        'confirmed_count' => $confirmed,
        'dismissed_count' => $dismissed,
        'latest' => $latest === null ? null : [
            'seq' => $latest['seq'] ?? null,
            'topic_id' => $latest['topic_id'] ?? null,
            'client_id' => $latest['ghost']['client_id'] ?? null,
        ],
        'latest_rejection_reason' => ($latest !== null
            && is_string($room['decisions'][(string)($latest['seq'] ?? '')] ?? null)
            && str_starts_with($room['decisions'][(string)($latest['seq'] ?? '')], 'rejected-'))
            ? substr($room['decisions'][(string)($latest['seq'] ?? '')], 9) : null,
        'values_reported' => false,
        'participant_reported' => false,
    ];
}


/* LLM-proposed topics, Tiers 1+2 (Jason rulings 2026-12-17):
   the facilitator proposes a topic the discussion invented; it
   surfaces directly on every phone (no Allow gate), host veto
   after removes it. The record lives in the room record so
   ghost/highlight/show can resolve it exactly like a canonical
   topic; promotion into a local skin happens on each phone.
   Tier 3 filter-up is not built: nothing leaves the room. */
function cap_record_proposed_topic_event(string $bindingToken, string $skin,
        array $topic): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $topic) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $clientId = (string)($topic['provenance']['client_id'] ?? '');
        if ($clientId !== '') {
            foreach (($room['events'] ?? []) as $event) {
                if (($event['type'] ?? '') === 'proposed_topic'
                    && (($event['proposed_topic']['provenance']['client_id'] ?? '') === $clientId)) {
                    return $event + ['room_code' => $room['room_code'], 'deduped' => true];
                }
            }
        }
        $room['proposed_topics'][$topic['id']] = $topic;
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'proposed_topic', 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topic['id'],
            'proposed_topic' => $topic, 'source' => 'mcp-chat',
            'host_approval' => 'surface_directly_host_veto_after',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

function cap_proposed_topic_sync_state(array $room): array {
    $latest = null; $vetoed = 0; $surfaced = 0;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'proposed_topic') continue;
        $latest = $event;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $surfaced++;
        elseif ($decision === 'reject') $vetoed++;
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'surfaced';
        elseif ($decision === 'reject') $state = 'vetoed_by_host';
        elseif ($decision === 'superseded') $state = 'superseded';
        else $state = 'posted_pending_host_ack';
    }
    return [
        'state' => $state,
        'latest_topic_id' => $latest['topic_id'] ?? null,
        'latest_seq' => $latest['seq'] ?? null,
        'surfaced_count' => $surfaced,
        'vetoed_count' => $vetoed,
        'proposed_topic_ids' => array_keys($room['proposed_topics'] ?? []),
    ];
}

function cap_rating_state_public(array $room, ?int $sinceSeq = null): ?array {
    $state = $room['rating_state'] ?? null;
    if (!is_array($state)) return null;
    if ($sinceSeq !== null) {
        $changed = [];
        foreach (($state['topic_changed_seq'] ?? []) as $tid => $seq) {
            if ((int)$seq > $sinceSeq) $changed[] = $tid;
        }
        $state['changed_since_seq'] = $sinceSeq;
        $state['changed_topic_ids'] = $changed;
    }
    return $state;
}

/* Breakout subgroup metadata (Jason, 2026-12-18): a subgroup
   facilitator creates its own MCP room record for one subgroup of
   a larger sealed room. Metadata only — parent room code, group
   id/label, member count. No member names, ratings or profiles
   are stored here; the facilitator phone scopes every event to
   its subgroup and forwards group-shared opt-ins only. */
function cap_sanitize_breakout($raw): ?array {
    if (!is_array($raw)) return null;
    $parent = $raw['parent_room_code'] ?? null;
    $groupId = $raw['group_id'] ?? null;
    $label = trim((string)($raw['label'] ?? ''));
    $count = isset($raw['member_count']) ? (int)$raw['member_count'] : 0;
    if (!is_string($parent) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $parent)
        || !is_string($groupId) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $groupId)
        || $label === '' || mb_strlen($label) > 40
        || $count < 1 || $count > 200) return null;
    return ['parent_room_code' => $parent, 'group_id' => $groupId,
        'label' => $label, 'member_count' => $count];
}


/* Facilitator voice bridge (2026-12-19): speak_to_room carries the
   bound LLM's exact spoken words to the host device, which
   synthesizes them into the LiveKit voice room as the Facilitator.
   Chat prose alone never reaches the room. Stable client_id makes
   retries idempotent; the host ack means queued on the host
   device, not proof the room heard it (bridge may be off). */
function cap_record_speech_event(string $bindingToken, array $payload): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $payload) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_room_age_gate_ok($room)) return null;
        $clientId = (string)($payload['client_id'] ?? '');
        if ($clientId !== '') {
            foreach (($room['events'] ?? []) as $event) {
                if (($event['type'] ?? '') === 'speech'
                    && (($event['speech']['client_id'] ?? '') === $clientId)) {
                    return $event + ['room_code' => $room['room_code'],
                                     'deduped' => true];
                }
            }
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'speech', 'at' => gmdate('c'),
            'skin' => $room['skin'], 'topic_id' => null,
            'speech' => $payload, 'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}

function cap_speech_sync_state(array $room): array {
    $posted = 0; $queued = 0; $rejected = 0; $latest = null;
    $recent = [];
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'speech') continue;
        $posted++; $latest = $event;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $queued++;
        elseif ($decision === 'reject' || $decision === 'superseded'
            || (is_string($decision) && str_starts_with($decision, 'rejected-')))
            $rejected++;
        /* Jason, 2026-12-21: speak_to_room was heard in the room
           but invisible in the facilitator text chat. Carry the
           recent spoken lines in speech_sync so every room_status
           sync shows the exchange, not just counts. */
        $recent[] = ['seq' => (int)($event['seq'] ?? 0),
            'text' => (string)($event['speech']['text'] ?? ''),
            'state' => $decision === 'approve'
                ? 'queued_on_host_device'
                : ($decision === null
                    ? 'posted_pending_host_ack' : 'rejected'),
            'at' => $event['at'] ?? null];
    }
    $recent = array_slice($recent, -10);
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'queued_on_host_device';
        elseif ($decision === null) $state = 'posted_pending_host_ack';
        else $state = 'rejected';
    }
    return ['state' => $state, 'posted_count' => $posted,
        'queued_count' => $queued, 'rejected_count' => $rejected,
        'latest_seq' => $latest['seq'] ?? null,
        'recent_spoken' => $recent,
        'heard_proof' => false];
}


/* MCP-native director steer (Jason 2026-12-20): the bound chat
   AI (flagship/director) pushes steering notes directly onto the
   live facilitator assignment for its bound room + scope; the
   worker picks them up on its next poll and they land in its next
   reply. Append-only, capped 10 notes x 500 chars, deduped by
   stable client_id; optional verbatim line spoken as written.
   Room is stamped from the binding, never caller-supplied. */
function cap_director_steer(string $roomCode, string $scope,
        array $notes, string $verbatim, string $clientId): array {
    if (!class_exists('SQLite3')) {
        return ['ok' => false, 'error' => 'voice store unavailable'];
    }
    $candidates = [cap_private_dir() . '/../capades-data/voice_lane.db',
        dirname(cap_private_dir()) . '/capades-data/voice_lane.db',
        dirname(dirname(cap_private_dir())) . '/capades-data/voice_lane.db'];
    $dbFile = null;
    foreach ($candidates as $c) if (is_file($c)) { $dbFile = $c; break; }
    if ($dbFile === null) {
        return ['ok' => false,
            'error' => 'no live facilitator assignment for this room/scope'];
    }
    $db = new SQLite3($dbFile);
    $db->busyTimeout(5000);
    $now = time();
    $stmt = $db->prepare('SELECT assignment_id, director_json
        FROM voice_assignments WHERE room = :room AND scope = :scope
        AND status != \'cancelled\' AND expires_at > :now');
    $stmt->bindValue(':room', $roomCode, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $res = $stmt->execute();
    $updated = 0; $deduped = false; $queued = 0;
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        $director = json_decode($row['director_json'] ?? '{}', true);
        if (!is_array($director)) $director = [];
        $seen = is_array($director['seen_client_ids'] ?? null)
            ? $director['seen_client_ids'] : [];
        if ($clientId !== '' && in_array($clientId, $seen, true)) {
            $deduped = true; $updated++; continue;
        }
        /* One record shape shared with the voice-token writer
           (director_steer in hosted/api/voice-token.php): steering
           is a list of id-stamped notes, verbatim is an
           id-stamped line or null, seen_client_ids carries MCP
           retry dedupe. Both writers preserve every field they
           do not change, normalizing any legacy plain-string
           notes/verbatim to id-stamped form, so poll replay
           dedupes worker-side whichever path wrote last. */
        $steering = []; $steeringTexts = [];
        foreach ((array)($director['steering'] ?? []) as $old) {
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
        foreach ($notes as $n) {
            $n = substr(trim((string)$n), 0, 500);
            if ($n !== '' && !in_array($n, $steeringTexts, true)) {
                $steering[] = ['id' => bin2hex(random_bytes(8)),
                    'text' => $n];
                $steeringTexts[] = $n;
            }
        }
        $steering = array_slice($steering, -10);
        $queued = count($steering);
        if ($clientId !== '') $seen[] = $clientId;
        $prevVerbatim = $director['verbatim'] ?? null;
        if (is_array($prevVerbatim) && isset($prevVerbatim['text'])) {
            $vText = substr(trim((string)$prevVerbatim['text']), 0, 600);
            $vId = (string)($prevVerbatim['id'] ?? '');
            $prevVerbatim = $vText === '' ? null
                : ['id' => $vId !== '' ? $vId
                    : 'legacy-' . md5($vText), 'text' => $vText];
        } elseif (is_string($prevVerbatim)
                && trim($prevVerbatim) !== '') {
            $vText = substr(trim($prevVerbatim), 0, 600);
            $prevVerbatim = ['id' => 'legacy-' . md5($vText),
                'text' => $vText];
        } else {
            $prevVerbatim = null;
        }
        $director = ['steering' => $steering,
            'verbatim' => $verbatim !== ''
                ? ['id' => bin2hex(random_bytes(8)),
                    'text' => substr(trim($verbatim), 0, 600)]
                : $prevVerbatim,
            'seen_client_ids' => array_slice($seen, -50)];
        $up = $db->prepare('UPDATE voice_assignments
            SET director_json = :d, updated_at = :now
            WHERE assignment_id = :id');
        $up->bindValue(':d', json_encode($director), SQLITE3_TEXT);
        $up->bindValue(':now', $now, SQLITE3_INTEGER);
        $up->bindValue(':id', $row['assignment_id'], SQLITE3_TEXT);
        $up->execute();
        $updated += $db->changes();
    }
    if ($updated === 0) {
        return ['ok' => false,
            'error' => 'no live facilitator assignment for this room/scope'];
    }
    return ['ok' => true, 'updated' => $updated, 'deduped' => $deduped,
        'queued_notes' => $queued, 'room' => $roomCode, 'scope' => $scope];
}


/* Tabletop first slice (Jason kickoff 2026-12-19): private panels,
   choices with free text, dice requests. No character sheets.
   The DM addresses one exact seat (room_status.participants.seats)
   or the whole party. Host phone forwards seat panels pairwise
   sealed; party panels room-sealed. Responses return through the
   host phone, first response per seat wins, retries dedupe — no
   duplicate choice/roll on retry. Campaign state only; ratings
   and preference data never ride this record. */
function cap_tabletop_sync_state(array $room): array {
    $posted=0;$delivered=0;$rejected=0;$latest=null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'tabletop') continue;
        $posted++; $latest=$event;
        $d=$room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($d==='approve') $delivered++;
        elseif ($d==='reject'||$d==='superseded'||(is_string($d)&&str_starts_with($d,'rejected-'))) $rejected++;
    }
    $responses=$room['tabletop_responses'] ?? [];
    $state='none';
    if ($latest!==null) {
        $d=$room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        $state=$d==='approve'?'host_approved_queued':($d===null?'posted_pending_host_ack':'rejected');
    }
    return ['state'=>$state,'posted_count'=>$posted,'host_approved_count'=>$delivered,
        'rejected_count'=>$rejected,'response_count'=>count($responses),
        'responses_pending_pickup'=>count(array_filter($responses,function($r){return empty($r['picked_up']);})),
        'latest'=>$latest===null?null:['seq'=>$latest['seq']??null,
            'kind'=>$latest['tabletop']['kind']??null,
            'client_id'=>$latest['tabletop']['client_id']??null,
            'audience'=>$latest['tabletop']['audience']??null,
            'seat_id'=>$latest['tabletop']['seat_id']??null]];
}
function cap_record_tabletop_event(string $bindingToken, array $payload): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken,$payload) {
        cap_prune_rooms($store);
        $binding=$store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId=$binding['room_id'];
        if (!isset($store['rooms'][$roomId])||$store['rooms'][$roomId]['status']!=='open') return null;
        $room=&$store['rooms'][$roomId];
        if (!cap_room_age_gate_ok($room)) return null;
        foreach (($room['events'] ?? []) as $event) {
            if (($event['type']??'')==='tabletop'&&(($event['tabletop']['client_id']??'')===$payload['client_id'])) {
                return $event+['room_code'=>$room['room_code'],'deduped'=>true];
            }
        }
        if (($payload['audience']??'')==='seat') {
            $seats=$room['participants']['seats'] ?? null;
            if (!is_array($seats)) return ['_error'=>'seats_not_reported'];
            $found=null;
            foreach ($seats as $seat) if (($seat['seat_id']??'')===$payload['seat_id']) $found=$seat;
            if ($found===null) return ['_error'=>'seat_not_found'];
            $payload['seat_name']=$found['name'] ?? 'a participant';
        }
        $room['seq']++;
        $event=['seq'=>$room['seq'],'type'=>'tabletop','at'=>gmdate('c'),
            'skin'=>$room['skin'],'topic_id'=>null,'tabletop'=>$payload,
            'source'=>'mcp-chat','host_approval'=>'pending_host_ack'];
        $room['events'][]=$event;
        if (count($room['events'])>500) $room['events']=array_slice($room['events'],-500);
        return $event+['room_code'=>$room['room_code']];
    });
}
function cap_pickup_tabletop_responses(string $roomId): array {
    return cap_store_update('rooms', function (array &$store) use ($roomId) {
        if (!isset($store['rooms'][$roomId])) return [];
        $pending=[];
        foreach (($store['rooms'][$roomId]['tabletop_responses'] ?? []) as $i=>$r) {
            if (empty($r['picked_up'])) { $pending[]=$r; $store['rooms'][$roomId]['tabletop_responses'][$i]['picked_up']=true; }
        }
        return $pending;
    });
}

function cap_room_public(array $room, ?int $sinceSeq = null): array {
    return [
        'room_id' => $room['room_id'], 'room_code' => $room['room_code'],
        'skin' => $room['skin'], 'agenda' => $room['agenda'],
        'adult_only' => cap_is_adult_skin($room['skin'] ?? null),
        'age_gate_attested_18_plus' => !empty($room['age_gate_attested_18_plus']),
        'host_profile_uuid' => $room['host_profile_uuid'],
        'breakout' => $room['breakout'] ?? null,
        'status' => $room['status'], 'expires_at' => gmdate('c', $room['expires_at']),
        'acked_seq' => $room['acked_seq'], 'latest_seq' => $room['seq'],
        'room_sync' => cap_room_sync_state($room),
        'reason_sync' => cap_reason_sync_state($room),
        'visual_sync' => cap_visual_sync_state($room),
        'breadcrumb_sync' => cap_breadcrumb_sync_state($room),
        'note_sync' => cap_note_sync_state($room, 'note'),
        'meta_sync' => cap_note_sync_state($room, 'meta_feedback'),
        'ghost_sync' => cap_ghost_sync_state($room),
        'proposed_topic_sync' => cap_proposed_topic_sync_state($room),
        'config' => cap_config_public($room['config'] ?? null),
        'config_sync' => cap_config_sync_state($room),
        'speech_sync' => cap_speech_sync_state($room),
        'tabletop_sync' => cap_tabletop_sync_state($room),
        'floor' => $room['floor'] ?? ['holder' => null, 'queue' => [], 'seq' => 0],
        'participants' => $room['participants'] ?? null,
        'rating_state' => cap_rating_state_public($room, $sinceSeq),
        'encounter_ledger' => cap_encounter_ledger($room),
        'conversational_counters' => $room['conversational_counters'] ?? null,
        'private_ask_sync' => cap_private_ask_sync_state($room),
        'lost_signal' => cap_lost_signal_state($room),
        'pulse_signal' => cap_pulse_signal_state($room),
        'flow_ledger' => cap_flow_ledger_state($room),
        'breakout_decision' => cap_breakout_decision_state($room),
        'carryover' => cap_carryover_state($room),
        'pending_comments' => array_values(array_filter(
            $room['comments'] ?? [],
            function ($c) { return empty($c['picked_up']); })),
        /* Worker-spoken facilitator lines (2026-12-21): relayed
           by the voice worker via host_comment, surfaced here
           on every host poll (picked_up or not) so the host
           phone echoes them in chat + transcript feed. Echo
           only — never re-synthesized. */
        'facilitator_lines' => array_slice(array_values(
            array_map(function ($c) {
                return ['client_comment_id' =>
                        $c['client_comment_id'] ?? '',
                    'at' => $c['at'] ?? null,
                    'text' => $c['text'] ?? '',
                    'topic_id' => $c['topic_id'] ?? null];
            }, array_filter($room['comments'] ?? [],
                function ($c) {
                    return ($c['source'] ?? '')
                        === 'worker-facilitator';
                }))), -20),
    ];
}

/* Push-to-talk comments (2026-12-16): phones send addressed
   comments sealed to the host; the host phone forwards them here
   (host_comment) and the facilitator picks them up by reading
   room_status, which marks them picked_up so each comment is
   delivered to the LLM once. Veiled senders arrive anonymous. */

/* Server agenda clock pace events (Jason, 2026-12-19): the relay
   owns timing; boundaries queue pace events the facilitator picks
   up exactly once by reading room_status. Pickup proves delivery
   to this tool result, never that the LLM heard or acted. The
   latest transition also lands in canonical focus state so
   room_sync.confirmed_topic_id follows the phones even while the
   host device sleeps. Breakout subgroup connections carry no
   whole-room clock. */
function cap_pickup_pace(array $room): array {
    $empty = ['clock' => null, 'pace_events' => []];
    $relayRoom = $room['relay_room'] ?? null;
    if (!empty($room['breakout']) || !is_string($relayRoom)
        || !preg_match('/^[A-Za-z0-9-]{4,64}$/', $relayRoom)
        || !class_exists('SQLite3')) return $empty;
    $clockLib = __DIR__ . '/../hosted/api/clock-lib.php';
    $dbFile = dirname(__DIR__, 3) . '/capades-data/sentinel_relay.db';
    if (!is_file($clockLib) || !is_file($dbFile)) return $empty;
    require_once $clockLib;
    try {
        $db = new SQLite3($dbFile);
        $db->busyTimeout(5000);
        $picked = clock_pickup_pace($db, $relayRoom);
        $db->close();
    } catch (Throwable $e) {
        return $empty;
    }
    $events = $picked['pace_events'] ?? [];
    if ($events) {
        $latest = end($events);
        $topicId = $latest['topic_id'] ?? null;
        if (is_string($topicId) && $topicId !== '') {
            cap_store_update('rooms', function (array &$store) use ($room, $topicId) {
                $roomId = $room['room_id'];
                if (!isset($store['rooms'][$roomId])) return null;
                $current = $store['rooms'][$roomId]['current_focus'] ?? null;
                if (is_array($current)
                    && ($current['topic_id'] ?? null) === $topicId
                    && ($current['source'] ?? '') === 'timer') return null;
                $event = cap_append_focus_event(
                    $store['rooms'][$roomId], $room['skin'], $topicId, 'timer');
                $store['rooms'][$roomId]['decisions'][(string)$event['seq']] = 'approve';
                $store['rooms'][$roomId]['acked_seq'] = max(
                    (int)$store['rooms'][$roomId]['acked_seq'], $event['seq']);
                $store['rooms'][$roomId]['current_focus'] = $event;
                return $event;
            });
        }
    }
    return ['clock' => $picked['clock'] ?? null, 'pace_events' => $events];
}

function cap_pickup_comments(string $roomId): array {
    return cap_store_update('rooms', function (array &$store) use ($roomId) {
        if (!isset($store['rooms'][$roomId])) return [];
        $pending = [];
        foreach (($store['rooms'][$roomId]['comments'] ?? []) as $i => $c) {
            if (empty($c['picked_up'])) {
                $pending[] = $c;
                $store['rooms'][$roomId]['comments'][$i]['picked_up'] = true;
            }
        }
        return $pending;
    });
}

/* Host endpoints (room.php): create / poll / ack / host_focus / close.
   host_secret is the capability for poll/ack/close; bind_secret is
   what the person hands the AI for bind_room. Both are returned
   once at create and stored only as sha256 hashes. */
function cap_room_create(array $body): void {
    $skin = $body['skin'] ?? null;
    $hostProfile = $body['host_profile_uuid'] ?? null;
    if (!cap_valid_skin_id($skin)) {
        cap_send_json(400, ['error' => 'invalid_skin',
            'error_description' => 'skin must be a map id']);
    }
    $ageGateAttested = ($body['age_gate_attested_18_plus'] ?? null) === true;
    if (cap_is_adult_skin($skin) && !$ageGateAttested) {
        cap_send_json(403, ['error' => 'age_gate_required',
            'error_description' => 'Sex rooms require the host phone to pass the 18+ age gate first; '
                . 'create the room from the age-gated Sex map']);
    }
    // Console-only host (2026-12-19): running the room and
    // connecting the facilitator need no rating profile.
    // Null is explicit; a supplied value must still be a UUID.
    if ($hostProfile !== null && !cap_is_uuid($hostProfile)) {
        cap_send_json(400, ['error' => 'invalid_host_profile_uuid',
            'error_description' => 'host_profile_uuid must be a UUID or null for a console-only host']);
    }
    $agenda = cap_normalize_agenda($body['agenda'] ?? null, $skin);
    if ($agenda === null) {
        cap_send_json(400, ['error' => 'invalid_agenda',
            'error_description' => 'agenda entries are {skin, topic_id}, max 200; Sex topics are refused in a vanilla room (vanilla law)']);
    }
    $initialConfig = null;
    if (isset($body['config'])) {
        [$initialConfig, $configError] = cap_sanitize_room_config($body['config']);
        if ($initialConfig === null) {
            cap_send_json(400, ['error' => 'invalid_config',
                'error_description' => $configError]);
        }
        // Host-originated guide/brief bodies stay on the host
        // phone; only presence markers may ride the create.
        foreach (['guide_text', 'brief'] as $k) unset($initialConfig[$k]);
    }
    $breakout = null;
    if (isset($body['breakout'])) {
        $breakout = cap_sanitize_breakout($body['breakout']);
        if ($breakout === null) {
            cap_send_json(400, ['error' => 'invalid_breakout',
                'error_description' => 'breakout needs parent_room_code, group_id, label and member_count']);
        }
        // A subgroup connection carries no whole-room config.
        $initialConfig = null;
    }
    $relayRoom = isset($body['room_code']) && is_string($body['room_code'])
        && preg_match('/^[A-Za-z0-9-]{4,64}$/', $body['room_code'])
        ? $body['room_code'] : null;
    $ttl = isset($body['ttl_seconds']) ? (int)$body['ttl_seconds'] : CAP_ROOM_TTL_DEFAULT;
    $ttl = max(300, min(CAP_ROOM_TTL_MAX, $ttl));
    $hostSecret = cap_token(32);
    $bindSecret = cap_token(24);
    $room = cap_store_update('rooms', function (array &$store) use (
            $skin, $hostProfile, $agenda, $ttl, $hostSecret, $bindSecret,
            $ageGateAttested, $initialConfig, $breakout, $relayRoom) {
        cap_prune_rooms($store);
        do { $code = cap_room_code(); } while (cap_room_by_code($store, $code));
        $room = [
            'room_id' => cap_uuid(), 'room_code' => $code,
            'skin' => $skin, 'agenda' => $agenda,
            'adult_only' => cap_is_adult_skin($skin),
            'age_gate_attested_18_plus' => cap_is_adult_skin($skin)
                ? $ageGateAttested : false,
            'age_gate_attested_at' => cap_is_adult_skin($skin)
                ? gmdate('c') : null,
            'host_profile_uuid' => $hostProfile === null ? null : strtolower($hostProfile),
            'host_secret_hash' => cap_hash($hostSecret),
            'bind_secret_hash' => cap_hash($bindSecret),
            'status' => 'open', 'created_at' => time(),
            'expires_at' => time() + $ttl,
            'seq' => 0, 'acked_seq' => 0, 'events' => [], 'decisions' => [],
            'current_focus' => null, 'current_reasons' => null,
            'config' => $initialConfig, 'config_seq' => 0, 'config_client_seq' => 0,
            'breakout' => $breakout, 'relay_room' => $relayRoom,
        ];
        $store['rooms'][$room['room_id']] = $room;
        return $room;
    });
    cap_send_json(201, cap_room_public($room) + [
        'host_secret' => $hostSecret, 'bind_secret' => $bindSecret,
        'bind_hint' => 'Tell the AI: bind_room with room_code ' . $room['room_code']
            . ' and this bind_secret. Keep host_secret on the host phone only.',
    ]);
}

function cap_host_close(array &$store, array $room, string $roomId, array $body): array {
    $store['rooms'][$roomId]['status'] = 'closed';
    ix_close($store['rooms'][$roomId]);
    foreach ($store['bindings'] ?? [] as $k => $b) {
        if (($b['room_id'] ?? '') === $roomId) unset($store['bindings'][$k]);
    }
    return cap_room_public($store['rooms'][$roomId]);
}

function cap_host_focus(array &$store, array $room, string $roomId, array $body): array {
    // The host moved the phones directly (advance, jump,
    // back, timer, or Allow). Record it in the same
    // canonical state room_status reads, already
    // approved — no redundant approval for the host's
    // own move, and no feedback loop: the host poll
    // skips events whose source is not mcp-chat.
    $skin = $body['skin'] ?? null;
    $topicId = $body['topic_id'] ?? null;
    $source = (string)($body['source'] ?? 'host');
    $clientSeq = isset($body['client_focus_seq'])
        ? (int)$body['client_focus_seq'] : null;
    if (!cap_valid_skin_id($skin) || !cap_wandering_allowed($room, $skin)
        || !is_string($topicId)
        || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $topicId)
        || !in_array($source, ['host', 'timer', 'steward',
            'external', 'host-allow', 'host-seed'], true)) {
        return ['_code' => 400, 'error' => 'invalid_focus',
            'error_description' => 'host_focus needs an allowed map skin (vanilla law: no Sex topic into a vanilla room), an exact topic_id, and a host source'];
    }
    // Idempotent retry: a lost response must not mint a
    // second event for the same host-phone focus.
    if ($clientSeq !== null) {
        foreach ($room['events'] as $event) {
            if (($event['client_focus_seq'] ?? null) === $clientSeq
                && ($event['topic_id'] ?? null) === $topicId
                && ($event['source'] ?? 'mcp-chat') !== 'mcp-chat') {
                return cap_room_public($room)
                    + ['focus_event' => $event, 'deduped' => true];
            }
        }
    }
    // A host move supersedes chat requests the host has
    // not ruled on: the phones are on the host's topic,
    // and a stale pending request must not later drag
    // them back. (An Allow posts its own host_focus, so
    // allowing still lands the outside topic.)
    foreach ($room['events'] as $event) {
        if (($event['type'] ?? 'focus') !== 'focus') continue;
        $k = (string)($event['seq'] ?? '');
        if (!isset($store['rooms'][$roomId]['decisions'][$k])) {
            $store['rooms'][$roomId]['decisions'][$k] = 'superseded';
        }
    }
    $event = cap_append_focus_event(
        $store['rooms'][$roomId], $skin, $topicId, $source, $clientSeq);
    if (empty($event['in_agenda'])) {
        // Host-initiated or host-allowed: the topic joins
        // the agenda, matching the host phone.
        $store['rooms'][$roomId]['agenda'][] =
            ['skin' => $skin, 'topic_id' => $topicId];
    }
    $store['rooms'][$roomId]['decisions'][(string)$event['seq']] = 'approve';
    $store['rooms'][$roomId]['acked_seq'] =
        max($room['acked_seq'], $event['seq']);
    $store['rooms'][$roomId]['current_focus'] = $event;
    return cap_room_public($store['rooms'][$roomId])
        + ['focus_event' => $event];
}

function cap_host_comment(array &$store, array $room, string $roomId, array $body): array {
    $text = trim((string)($body['text'] ?? ''));
    $name = trim((string)($body['name'] ?? ''));
    $anonymous = !empty($body['anonymous']);
    $topicId = $body['topic_id'] ?? null;
    $clientId = (string)($body['client_comment_id'] ?? '');
    /* Source-labelled relay: participant voice transcripts vs
       worker-spoken facilitator lines (echo path). Facilitator
       lines may run to the worker reply cap (600) and beyond
       for announce lines; participant comments stay 500. */
    $source = in_array($body['source'] ?? '',
        ['voice', 'worker-facilitator', 'typed', 'dictated'],
        true) ? $body['source'] : null;
    $maxText = $source === 'worker-facilitator' ? 1200 : 500;
    if ($text === '' || mb_strlen($text) > $maxText
        || mb_strlen($name) > 80
        || ($topicId !== null && (!is_string($topicId)
            || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $topicId)))
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $clientId)) {
        return ['_code' => 400, 'error' => 'invalid_comment',
            'error_description' => 'host_comment needs text (1-500 chars), a client_comment_id, and a valid topic_id'];
    }
    foreach (($room['comments'] ?? []) as $c) {
        if (($c['client_comment_id'] ?? '') === $clientId) {
            return cap_room_public($room) + ['comment' => $c, 'deduped' => true];
        }
    }
    $comment = [
        'client_comment_id' => $clientId, 'at' => gmdate('c'),
        'name' => $source === 'worker-facilitator'
            ? 'Facilitator'
            : ($anonymous ? 'a participant'
                : ($name !== '' ? $name : 'a participant')),
        'anonymous' => $source === 'worker-facilitator'
            ? false : $anonymous,
        'topic_id' => $topicId, 'source' => $source,
        'text' => $text, 'picked_up' => false,
    ];
    $store['rooms'][$roomId]['comments'][] = $comment;
    if (count($store['rooms'][$roomId]['comments']) > 200) {
        $store['rooms'][$roomId]['comments'] =
            array_slice($store['rooms'][$roomId]['comments'], -200);
    }
    return cap_room_public($store['rooms'][$roomId])
        + ['comment' => $comment];
}

function cap_host_floor(array &$store, array $room, string $roomId, array $body): array {
    /* Tap-to-talk floor (2026-12-16): the host phone is
       the single arbiter — tap request, seize when free,
       release passes automatically to the next queued.
       It forwards each state change here so room_status
       always names the current speaker and queue.
       Veiled holders/queue arrive anonymous. Names only;
       no member ids cross to the facilitator. */
    $seq = (int)($body['seq'] ?? 0);
    $person = function ($raw) {
        if (!is_array($raw)) return null;
        $anonymous = !empty($raw['anonymous']);
        $name = trim((string)($raw['name'] ?? ''));
        if (mb_strlen($name) > 80) return false;
        $person = ['name' => $anonymous ? 'a participant'
            : ($name !== '' ? $name : 'a participant'),
            'anonymous' => $anonymous];
        if (isset($raw['since']) && is_numeric($raw['since'])) {
            $person['since'] = (int)$raw['since'];
        }
        return $person;
    };
    $holder = ($body['holder'] ?? null) === null ? null : $person($body['holder']);
    $queueRaw = $body['queue'] ?? [];
    if ($seq < 0 || $holder === false || !is_array($queueRaw)
        || count($queueRaw) > 20) {
        return ['_code' => 400, 'error' => 'invalid_floor',
            'error_description' => 'host_floor needs seq, holder {name, anonymous} or null, and queue of at most 20'];
    }
    $queue = [];
    foreach ($queueRaw as $q) {
        $qp = $person($q);
        if ($qp === null || $qp === false) {
            return ['_code' => 400, 'error' => 'invalid_floor',
                'error_description' => 'host_floor queue entries are {name, anonymous}'];
        }
        $queue[] = $qp;
    }
    $participants = null;
    if (is_array($body['participants'] ?? null)) {
        $raw = $body['participants'];
        $host = $person($raw['host'] ?? null);
        $addressable = [];
        foreach ((is_array($raw['addressable'] ?? null)
            ? $raw['addressable'] : []) as $name) {
            $name = trim((string)$name);
            if ($name !== '' && mb_strlen($name) <= 80
                ) {
                $addressable[] = $name;
            }
            if (count($addressable) >= 20) break;
        }
        $profiles = [];
        foreach ((is_array($raw['profiles'] ?? null) ? $raw['profiles'] : []) as $pr) {
            if (!is_array($pr)) continue;
            $aud = ($pr['audience'] ?? '') === 'group' ? 'group' : (($pr['audience'] ?? '') === 'host' ? 'host' : null);
            $nm = trim((string)($pr['name'] ?? ''));
            if ($aud === null || $nm === '' || !is_array($pr['details'] ?? null)) continue;
            $d = $pr['details']; $det = [];
            $str = function ($v, $n) { return mb_substr(trim((string)$v), 0, $n); };
            $arr = function ($v) use ($str) { $o=[]; foreach ((is_array($v)?$v:[]) as $x) { $x=$str($x,60); if($x!=='')$o[]=$x; if(count($o)>=12)break; } return $o; };
            if (!empty($d['about'])) $det['about'] = $str($d['about'], 1000);
            if (is_array($d['basics'] ?? null)) $det['basics'] = ['gender'=>$arr($d['basics']['gender']??[]),'pronouns'=>$str($d['basics']['pronouns']??'',60),'orientation'=>$arr($d['basics']['orientation']??[]),'role'=>$arr($d['basics']['role']??[])];
            if (!empty($d['labels'])) $det['labels'] = $arr($d['labels']);
            if (is_array($d['ageLocation'] ?? null)) $det['ageLocation'] = ['age'=>$str($d['ageLocation']['age']??'',10),'location'=>$str($d['ageLocation']['location']??'',120)];
            if (!empty($d['terms'])) $det['terms'] = $str($d['terms'], 400);
            if (is_array($d['contact'] ?? null)) { $c=[]; foreach ($d['contact'] as $k=>$v) { if (preg_match('/^[A-Za-z0-9_-]{1,40}$/',(string)$k) && is_string($v)) $c[$k]=$str($v,200); if(count($c)>=12)break; } if($c)$det['contact']=$c; }
            if ($det) $profiles[] = ['name'=>mb_substr($nm,0,80),'audience'=>$aud,'details'=>$det];
            if (count($profiles) >= 50) break;
        }
        $seats = [];
        foreach ((is_array($raw['seats'] ?? null) ? $raw['seats'] : []) as $seat) {
            if (!is_array($seat)) continue;
            $sid = (string)($seat['seat_id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $sid)) continue;
            $anon = !empty($seat['anonymous']);
            $snm = trim((string)($seat['name'] ?? ''));
            $role = in_array($seat['role'] ?? '', ['host','cohost','participant'], true) ? $seat['role'] : 'participant';
            $seats[] = ['seat_id'=>$sid,'name'=>$anon?'a participant':($snm!==''?mb_substr($snm,0,80):'a participant'),'anonymous'=>$anon,'role'=>$role,'console_only'=>!empty($seat['console_only'])];
            if (count($seats) >= 50) break;
        }
        $participants = [
            'seats' => $seats,
            'profiles' => $profiles,
            'host' => $host === false ? null : $host,
            'addressable' => $addressable,
            'veiled_count' => max(0, min(50, (int)($raw['veiled_count'] ?? 0))),
            'admitted_count' => max(0, min(50, (int)($raw['admitted_count'] ?? 0))),
            'distinct_profile_count' => max(0, min(50, (int)($raw['distinct_profile_count'] ?? 0))),
            'duplicate_profile_seats' => max(0, min(50, (int)($raw['duplicate_profile_seats'] ?? 0))),
            'pending_count' => max(0, min(50, (int)($raw['pending_count'] ?? 0))),
            'at' => gmdate('c'),
        ];
    }
    $currentSeq = (int)(($room['floor']['seq'] ?? 0));
    if ($seq >= $currentSeq) {
        $store['rooms'][$roomId]['floor'] = [
            'holder' => $holder, 'queue' => $queue, 'seq' => $seq,
            'at' => gmdate('c')];
        if ($participants !== null) {
            $store['rooms'][$roomId]['participants'] = $participants;
            ix_prune($store['rooms'][$roomId]);
        }
    }
    return cap_room_public($store['rooms'][$roomId]);
}

function cap_host_rating_state(array &$store, array $room, string $roomId, array $body): array {
    $incoming = cap_sanitize_rating_state($body['rating_state'] ?? null);
    if ($incoming === null) {
        return ['_code' => 400, 'error' => 'invalid_rating_state',
            'error_description' => 'host_rating_state needs rating_state {seq, admitted_count, eligible_count, group_shared_count, topics}'];
    }
    $current = $room['rating_state'] ?? null;
    if (is_array($current) && $incoming['seq'] <= (int)($current['seq'] ?? 0)) {
        return cap_room_public($room) + ['deduped' => true];
    }
    // Per-topic change seqs power room_status deltas:
    // a topic whose entry differs from the previous
    // snapshot changed at this seq; unchanged topics
    // keep their earlier change seq.
    $changedSeq = is_array($current['topic_changed_seq'] ?? null)
        ? $current['topic_changed_seq'] : [];
    $prevTopics = is_array($current['topics'] ?? null) ? $current['topics'] : [];
    foreach ($incoming['topics'] as $tid => $entry) {
        if (($prevTopics[$tid] ?? null) !== $entry) {
            $changedSeq[$tid] = $incoming['seq'];
        }
    }
    foreach (array_keys($prevTopics) as $tid) {
        if (!isset($incoming['topics'][$tid])) {
            $changedSeq[$tid] = $incoming['seq'];
        }
    }
    $incoming['topic_changed_seq'] = $changedSeq;
    $incoming['at'] = gmdate('c');
    $store['rooms'][$roomId]['rating_state'] = $incoming;
    return cap_room_public($store['rooms'][$roomId]);
}

/* Conversational counters (Jason 2026-12-20, Clawdia audit):
   host phone forwards its room-life ledger summary so the MCP
   facilitator sees the same counters as the host-device
   facilitator. Whitelist sanitizer: counters/timestamps, fixed
   choice keys, topic IDs with skin, addressable names only.
   No content, private, Veiled, or free-text fields survive;
   seat IDs are dropped; a vanilla room can never carry a Sex
   topic entry. Activity counters are labelled activity, never
   emotion; safety signals have no path here. */
function cap_sanitize_conv_value($value, int $depth) {
    if ($depth > 5) return null;
    if (is_bool($value) || $value === null) return $value;
    if (is_int($value)) return max(-1000000, min(1000000, $value));
    if (is_float($value)) return is_finite($value) ? round($value, 3) : null;
    if (is_string($value)) return mb_substr($value, 0, 300);
    if (!is_array($value)) return null;
    $out = [];
    foreach ($value as $k => $v) {
        if (count($out) >= 80) break;
        if (is_int($k)) {
            $clean = cap_sanitize_conv_value($v, $depth + 1);
            if ($clean !== null || $v === null) $out[] = $clean;
            continue;
        }
        $key = (string)$k;
        if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $key)) continue;
        if (in_array($key, ['id','seat_id','senderId','text','content',
            'private','privateWord','note_text','transcript'], true)) continue;
        $clean = cap_sanitize_conv_value($v, $depth + 1);
        if ($clean !== null || $v === null) $out[$key] = $clean;
    }
    return $out;
}
function cap_host_conversational_counters(array &$store, array $room, string $roomId, array $body): array {
    $raw = $body['conversational_counters'] ?? null;
    if (!is_array($raw) || ($raw['kind'] ?? '') !== 'conversational_counters') {
        return ['_code' => 400, 'error' => 'invalid_conversational_counters',
            'error_description' => 'host_conversational_counters needs conversational_counters {kind: conversational_counters, seq, steering, silence, airtime, movement, repair, unasked, activity_counters, steelman, deference, pace}'];
    }
    $clean = cap_sanitize_conv_value($raw, 0);
    if (!is_array($clean)) {
        return ['_code' => 400, 'error' => 'invalid_conversational_counters',
            'error_description' => 'conversational counters were not readable'];
    }
    // Vanilla law at emission: Sex-topic entries cannot render
    // for a vanilla room, whatever the host phone sent.
    if (($room['skin'] ?? '') !== 'sexcapades') {
        if (is_array($clean['steering']['time_per_topic'] ?? null)) {
            $clean['steering']['time_per_topic'] = array_values(array_filter(
                $clean['steering']['time_per_topic'],
                function ($e) { return !is_array($e) || ($e['skin'] ?? '') !== 'sexcapades'; }));
        }
        if (is_array($clean['movement']['by_topic'] ?? null)) {
            foreach ($clean['movement']['by_topic'] as $tid => $entry) {
                if (is_array($entry) && ($entry['skin'] ?? '') === 'sexcapades') {
                    unset($clean['movement']['by_topic'][$tid]);
                }
            }
        }
        if (is_array($clean['steelman']['by_topic'] ?? null)) {
            foreach ($clean['steelman']['by_topic'] as $tid => $entry) {
                if (is_array($entry) && ($entry['skin'] ?? '') === 'sexcapades') {
                    unset($clean['steelman']['by_topic'][$tid]);
                }
            }
        }
    }
    $seq = (int)($clean['seq'] ?? 0);
    $current = $room['conversational_counters'] ?? null;
    if (is_array($current) && $seq <= (int)($current['seq'] ?? 0)) {
        return cap_room_public($room) + ['deduped' => true];
    }
    $clean['at'] = gmdate('c');
    $store['rooms'][$roomId]['conversational_counters'] = $clean;
    return cap_room_public($store['rooms'][$roomId]);
}

function cap_host_tabletop_response(array &$store, array $room, string $roomId, array $body): array {
    $clientId=(string)($body['client_id'] ?? '');
    $respId=(string)($body['client_response_id'] ?? '');
    $seatId=(string)($body['seat_id'] ?? '');
    $name=trim((string)($body['name'] ?? ''));
    $anonymous=!empty($body['anonymous']);
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/',$clientId)
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/',$respId)
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/',$seatId)
        || mb_strlen($name)>80) {
        return ['_code'=>400,'error'=>'invalid_tabletop_response',
            'error_description'=>'host_tabletop_response needs client_id, client_response_id, seat_id'];
    }
    foreach (($room['tabletop_responses'] ?? []) as $r) {
        if (($r['client_response_id']??'')===$respId)
            return cap_room_public($room)+['tabletop_response'=>$r,'deduped'=>true];
        if (($r['client_id']??'')===$clientId && ($r['seat_id']??'')===$seatId)
            return cap_room_public($room)+['tabletop_response'=>$r,'deduped'=>true,'first_response_wins'=>true];
    }
    $target=null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type']??'')==='tabletop'&&(($event['tabletop']['client_id']??'')===$clientId)) $target=$event['tabletop'];
    }
    if ($target===null) return ['_code'=>400,'error'=>'tabletop_not_found','error_description'=>'no tabletop event with that client_id'];
    if (($target['audience']??'')==='seat' && ($target['seat_id']??'')!==$seatId)
        return ['_code'=>403,'error'=>'wrong_seat','error_description'=>'that panel was addressed to another seat'];
    $resp=['client_id'=>$clientId,'client_response_id'=>$respId,'seat_id'=>$seatId,
        'name'=>$anonymous?'a participant':($name!==''?$name:'a participant'),
        'anonymous'=>$anonymous,'kind'=>$target['kind'],'at'=>gmdate('c'),'picked_up'=>false];
    if ($target['kind']==='choice') {
        $choiceId=(string)($body['choice_id'] ?? '');
        $text=trim((string)($body['text'] ?? ''));
        $valid=false;
        foreach (($target['options'] ?? []) as $opt) if (($opt['id']??'')===$choiceId) { $valid=true; $resp['choice_label']=$opt['label']; }
        if ($choiceId!=='' && !$valid) return ['_code'=>400,'error'=>'invalid_choice','error_description'=>'choice_id is not one of the offered options'];
        if ($choiceId==='' && ($text===''||empty($target['free_text'])))
            return ['_code'=>400,'error'=>'invalid_choice','error_description'=>'pick an offered choice'.(!empty($target['free_text'])?' or write your own':'')];
        if (mb_strlen($text)>500) return ['_code'=>400,'error'=>'invalid_choice','error_description'=>'free text is 500 characters or fewer'];
        $resp['choice_id']=$choiceId!==''?$choiceId:null; $resp['text']=$text;
    } elseif ($target['kind']==='dice') {
        $values=$body['values'] ?? null; $mode=(string)($body['mode'] ?? '');
        if (!is_array($values)||count($values)!==(int)$target['count']
            || !in_array($mode,['digital','physical'],true)
            || (($target['mode']??'either')!=='either' && $target['mode']!==$mode))
            return ['_code'=>400,'error'=>'invalid_roll','error_description'=>'roll needs exactly the requested dice and an allowed mode'];
        $clean=[];
        foreach ($values as $v) { $v=(int)$v; if ($v<1||$v>(int)$target['sides']) return ['_code'=>400,'error'=>'invalid_roll','error_description'=>'each die must be within its sides']; $clean[]=$v; }
        $resp['values']=$clean; $resp['mode']=$mode;
        $resp['modifier']=(int)$target['modifier'];
        $resp['total']=array_sum($clean)+(int)$target['modifier'];
        $resp['notation']=$target['notation'];
        if (isset($target['target'])) { $resp['target']=$target['target']; $resp['met_target']=$resp['total']>=(int)$target['target']; }
    } else {
        return ['_code'=>400,'error'=>'panel_no_response','error_description'=>'panels take no response; use choice or dice'];
    }
    $store['rooms'][$roomId]['tabletop_responses'][]=$resp;
    if (count($store['rooms'][$roomId]['tabletop_responses'])>200)
        $store['rooms'][$roomId]['tabletop_responses']=array_slice($store['rooms'][$roomId]['tabletop_responses'],-200);
    return cap_room_public($store['rooms'][$roomId])+['tabletop_response'=>$resp];
}

function cap_host_ghost_state(array &$store, array $room, string $roomId, array $body): array {
    /* Participant confirm/dismiss, forwarded by the host
       phone as a count only: client_id + state, never a
       name, value, reason, or basis. Only a delivered
       (not rejected) proposal can change state; the first
       participant decision wins and retries dedupe. */
    $clientId = (string)($body['client_id'] ?? '');
    $ghostState = (string)($body['state'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $clientId)
        || !in_array($ghostState, ['confirmed', 'dismissed'], true)) {
        return ['_code' => 400, 'error' => 'invalid_ghost_state',
            'error_description' => 'host_ghost_state needs client_id and state confirmed or dismissed'];
    }
    /* Pending host ack still counts: the participant can
       only confirm/dismiss a ghost the host phone
       actually delivered, and their answer can race the
       ack bookkeeping. A rejected/superseded proposal
       was never shown, so its state cannot change. */
    $delivered = false;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? '') !== 'ghost'
            || (($event['ghost']['client_id'] ?? '') !== $clientId)) continue;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($decision !== 'reject' && $decision !== 'superseded') {
            $delivered = true; break;
        }
    }
    if (!$delivered) {
        return ['_code' => 400, 'error' => 'ghost_not_delivered',
            'error_description' => 'no delivered ghost proposal with that client_id'];
    }
    $prior = $store['rooms'][$roomId]['ghost_states'][$clientId] ?? null;
    if ($prior !== null && $prior !== $ghostState) {
        return ['_code' => 409, 'error' => 'ghost_state_conflict',
            'error_description' => 'that ghost proposal already has a participant decision'];
    }
    $store['rooms'][$roomId]['ghost_states'][$clientId] = $ghostState;
    return cap_room_public($store['rooms'][$roomId])
        + ['deduped' => $prior !== null];
}

function cap_host_config(array &$store, array $room, string $roomId, array $body): array {
    if (!empty($room['breakout'])) {
        return ['_code' => 403, 'error' => 'breakout_config_forbidden',
            'error_description' => 'a subgroup connection cannot write whole-room config'];
    }
    /* Host phone forwards its current conduct config
       (button changes, agenda edits it made itself) so
       room_status always reads the phones' truth.
       Guide/brief bodies are stripped: they stay local. */
    [$hostConfig, $configError] = cap_sanitize_room_config($body['config'] ?? null);
    if ($hostConfig === null) {
        return ['_code' => 400, 'error' => 'invalid_config',
            'error_description' => $configError];
    }
    foreach (['guide_text', 'brief'] as $k) unset($hostConfig[$k]);
    $clientSeq = (int)($body['client_config_seq'] ?? 0);
    $storedSeq = (int)($room['config_client_seq'] ?? 0);
    if ($clientSeq > 0 && $clientSeq <= $storedSeq) {
        /* Jason, 2026-12-21: after a host refresh the client seq
           restarted at 1, so every re-forward (agenda included)
           was silently deduped and facilitator-side agenda stayed
           0. A stale seq carrying a DIFFERENT config is a reused
           seq, not a retry: apply it and advance past stored. */
        $current = is_array($room['config'] ?? null)
            ? $room['config'] : [];
        unset($current['guide_text'], $current['brief']);
        if ($hostConfig == $current) {
            return cap_room_public($room) + ['deduped' => true,
                'config_client_seq' => $storedSeq];
        }
        $clientSeq = $storedSeq + 1;
    }
    cap_apply_config_to_room($store['rooms'][$roomId], $hostConfig);
    if ($clientSeq > 0) {
        $store['rooms'][$roomId]['config_client_seq'] = $clientSeq;
    }
    return cap_room_public($store['rooms'][$roomId])
        + ['config_client_seq' =>
            (int)($store['rooms'][$roomId]['config_client_seq'] ?? 0)];
}

function cap_host_ack(array &$store, array $room, string $roomId, array $body): array {
    $seq = (int)($body['seq'] ?? 0);
    $decision = ($body['decision'] ?? 'approve') === 'reject' ? 'reject' : 'approve';
    $prior = $room['decisions'][(string)$seq] ?? null;
    // A superseded request stays superseded: a late ack
    // must not revert the phones' canonical topic to a
    // request the host already moved past.
    if ($seq > 0 && $seq <= $room['seq'] && $prior !== 'superseded') {
        $store['rooms'][$roomId]['decisions'][(string)$seq] = $decision;
        // Steward privacy: once the relay acks routing a private
        // answer to its seat, scrub the text server-side so no
        // later host poll can retrieve it.
        foreach ($store['rooms'][$roomId]['events'] as $ei => $ev2) {
            if ((int)($ev2['seq'] ?? 0) === $seq
                && ($ev2['type'] ?? '') === 'private_answer'
                && isset($ev2['private_answer']['text'])) {
                $store['rooms'][$roomId]['events'][$ei]
                    ['private_answer']['text'] = '';
            }
        }
        if ($decision === 'reject') {
            foreach ($store['rooms'][$roomId]['events'] as $ei => $ev2) {
                if ((int)($ev2['seq'] ?? 0) === $seq
                    && ($ev2['type'] ?? '') === 'config'
                    && isset($ev2['config'])) {
                    $store['rooms'][$roomId]['events'][$ei]['config'] =
                        cap_config_public($ev2['config']);
                }
            }
        }
        if ($decision === 'approve') {
            $store['rooms'][$roomId]['acked_seq'] =
                max($room['acked_seq'], $seq);
            foreach ($room['events'] as $event) {
                if ((int)($event['seq'] ?? 0) !== $seq) continue;
                if (($event['type'] ?? 'focus') === 'reasons') {
                    $currentReasonSeq = (int)(
                        $room['current_reasons']['seq'] ?? 0);
                    if ($seq >= $currentReasonSeq) {
                        $store['rooms'][$roomId]['current_reasons'] =
                            ($event['mode'] ?? 'add') === 'clear'
                            && empty($event['reasons']) ? null : $event;
                    }
                } elseif (($event['type'] ?? 'focus') === 'proposed_topic') {
                    $currentSeq = (int)($room['current_focus']['seq'] ?? 0);
                    if ($seq >= $currentSeq) {
                        $store['rooms'][$roomId]['current_focus'] = [
                            'seq' => $event['seq'], 'type' => 'focus',
                            'skin' => $event['skin'],
                            'topic_id' => $event['topic_id'],
                            'in_agenda' => false,
                            'source' => 'proposed-topic',
                        ];
                    }
                } elseif (($event['type'] ?? '') === 'config') {
                    cap_apply_config_to_room(
                        $store['rooms'][$roomId], $event['config'] ?? []);
                    $store['rooms'][$roomId]['config_seq'] = $seq;
                    // Scrub guide/brief bodies from the
                    // stored event once ruled on.
                    foreach ($store['rooms'][$roomId]['events'] as $ei => $ev2) {
                        if ((int)($ev2['seq'] ?? 0) === $seq
                            && isset($ev2['config'])) {
                            $store['rooms'][$roomId]['events'][$ei]['config'] =
                                cap_config_public($ev2['config']);
                        }
                    }
                } elseif (($event['type'] ?? 'focus') === 'focus') {
                    $currentSeq = (int)($room['current_focus']['seq'] ?? 0);
                    if ($seq >= $currentSeq) {
                        $store['rooms'][$roomId]['current_focus'] = $event;
                    }
                    // Approved wandering topic joins the
                    // mixed-map agenda with its home skin.
                    $inAgenda = false;
                    foreach ($store['rooms'][$roomId]['agenda'] as $ai) {
                        if (($ai['skin'] ?? null) === ($event['skin'] ?? null)
                            && ($ai['topic_id'] ?? null) === ($event['topic_id'] ?? null)) $inAgenda = true;
                    }
                    if (!$inAgenda && !empty($event['skin']) && !empty($event['topic_id'])) {
                        $store['rooms'][$roomId]['agenda'][] = [
                            'skin' => $event['skin'],
                            'topic_id' => $event['topic_id']];
                    }
                }
                break;
            }
        }
    }
    return cap_room_public($store['rooms'][$roomId])
        + ['decisions' => $store['rooms'][$roomId]['decisions']];
}

function cap_room_host_action(string $action, array $body): void {
    $roomId = (string)($body['room_id'] ?? '');
    $secret = (string)($body['host_secret'] ?? '');
    $result = cap_store_update('rooms', function (array &$store) use ($action, $roomId, $secret, $body) {
        cap_prune_rooms($store);
        $room = $store['rooms'][$roomId] ?? null;
        if (!is_array($room)
            || !hash_equals($room['host_secret_hash'], cap_hash($secret))) {
            return ['_code' => 403, 'error' => 'forbidden',
                'error_description' => 'unknown room or bad host_secret'];
        }
        if ($action === 'close') return cap_host_close($store, $room, $roomId, $body);
        if ($action === 'host_focus') return cap_host_focus($store, $room, $roomId, $body);
        if ($action === 'host_comment') return cap_host_comment($store, $room, $roomId, $body);
        if ($action === 'host_private_ask') return cap_host_private_ask($store, $room, $roomId, $body);
        if ($action === 'host_lost_signal') return cap_host_lost_signal($store, $room, $roomId, $body);
        if ($action === 'host_pulse_signal') return cap_host_pulse_signal($store, $room, $roomId, $body);
        if ($action === 'host_flow_ledger') return cap_host_flow_ledger($store, $room, $roomId, $body);
        if ($action === 'host_breakout_decision') return cap_host_breakout_decision($store, $room, $roomId, $body);
        if ($action === 'host_carryover') return cap_host_carryover($store, $room, $roomId, $body);
        if ($action === 'host_floor') return cap_host_floor($store, $room, $roomId, $body);

        if ($action === 'host_rating_state') return cap_host_rating_state($store, $room, $roomId, $body);
        if ($action === 'host_conversational_counters') return cap_host_conversational_counters($store, $room, $roomId, $body);

        if ($action === 'host_tabletop_response') return cap_host_tabletop_response($store, $room, $roomId, $body);
        if ($action === 'host_ghost_state') return cap_host_ghost_state($store, $room, $roomId, $body);
        if ($action === 'host_config') return cap_host_config($store, $room, $roomId, $body);
        if ($action === 'ack') return cap_host_ack($store, $room, $roomId, $body);
        // poll — host heartbeat: sliding expiry, so a room with
        // the host phone still connected never expires mid-talk.
        // Throttled to one extension per 10 minutes.
        if (($room['expires_at'] ?? 0) - time() < CAP_ROOM_TTL_DEFAULT - 600
            && ($room['status'] ?? '') === 'open') {
            $room['expires_at'] = time() + CAP_ROOM_TTL_DEFAULT;
            $store['rooms'][$roomId]['expires_at'] = $room['expires_at'];
            foreach ($store['bindings'] ?? [] as $k => $b) {
                if (($b['room_id'] ?? '') === $roomId) {
                    $store['bindings'][$k]['expires_at'] = $room['expires_at'];
                }
            }
        }
        $since = (int)($body['since_seq'] ?? 0);
        $events = [];
        foreach ($room['events'] as $event) {
            if ($event['seq'] > $since) {
                $event['decision'] = $room['decisions'][(string)$event['seq']] ?? null;
                if (($event['type'] ?? '') === 'private_answer'
                    && $event['decision'] !== null) {
                    $event['private_answer']['text'] = '';
                }
                $events[] = $event;
            }
        }
        $bound = 0;
        foreach ($store['bindings'] ?? [] as $b) {
            if (($b['room_id'] ?? '') === $roomId) $bound++;
        }
        return cap_room_public($room) + [
            'events' => array_slice($events, 0, 100),
            'bound_clients' => $bound,
        ];
    });
    $code = $result['_code'] ?? 200;
    unset($result['_code']);
    cap_send_json($code, $result);
}

function cap_handle_room(array $body): void {
    $action = (string)($body['action'] ?? '');
    if (in_array($action, ['ix_ticket','ix_join','ix_poll','ix_reply','ix_leave','ix_ack','ix_revoke'], true)) {
        try { cap_send_json(200, ix_phone($body)); }
        catch (Throwable $e) { cap_send_json(403, ['error'=>'interaction_unavailable']); }
    }
    if ($action === 'create') { cap_room_create($body); return; }
    if (str_starts_with($action, 'lg_')) {
        $r = cap_lg_action($body);
        $code = $r['_code'] ?? 200; unset($r['_code']);
        cap_send_json($code, $r); return;
    }

    if (in_array($action, ['poll', 'ack', 'close', 'host_focus', 'host_comment', 'host_private_ask', 'host_lost_signal', 'host_pulse_signal', 'host_flow_ledger', 'host_breakout_decision', 'host_carryover', 'host_floor', 'host_rating_state', 'host_ghost_state', 'host_config', 'host_tabletop_response', 'host_conversational_counters'], true)) { cap_room_host_action($action, $body); return; }

    cap_send_json(400, ['error' => 'invalid_action',
        'error_description' => 'action must be create, poll, ack, host_focus, host_comment, host_private_ask, host_lost_signal, host_pulse_signal, host_flow_ledger, host_breakout_decision, host_carryover, host_floor, host_rating_state, host_ghost_state, host_config, host_tabletop_response, host_conversational_counters or close']);
}

function cap_room_by_code(array $store, string $code): ?array {
    foreach (($store['rooms'] ?? []) as $room) {
        if (($room['room_code'] ?? '') === $code && ($room['status'] ?? '') === 'open'
            && ($room['expires_at'] ?? 0) > time()) return $room;
    }
    return null;
}

/* bind_room tool: room_code + bind_secret -> opaque room_binding
   capability (hashed at rest, expires with the room). */
function cap_bind_room(string $roomCode, string $bindSecret, ?string $subject): array {
    $bindingToken = cap_token(32);
    return cap_store_update('rooms', function (array &$store) use (
            $roomCode, $bindSecret, $subject, $bindingToken) {
        cap_prune_rooms($store);
        $room = cap_room_by_code($store, strtoupper(trim($roomCode)));
        if (!$room || !hash_equals($room['bind_secret_hash'], cap_hash($bindSecret))) {
            throw new RuntimeException('room not found or bind_secret wrong — ask the host for the current room code and bind secret');
        }
        if (!cap_room_age_gate_ok($room)) {
            throw new RuntimeException('this Sex room has no 18+ age-gate attestation; '
                . 'the host must pass the age gate and create a fresh room');
        }
        $store['bindings'][cap_hash($bindingToken)] = [
            'room_id' => $room['room_id'], 'subject' => $subject,
            'created_at' => time(), 'expires_at' => $room['expires_at'],
        ];
        return ['room_binding' => $bindingToken, 'room' => $room];
    });
}

/* Resolve a room_binding to its room, or null. Read-only. */
function cap_resolve_binding($bindingToken): ?array {
    if (!is_string($bindingToken) || $bindingToken === '') return null;
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
    if (!is_array($binding) || ($binding['expires_at'] ?? 0) < time()) return null;
    $room = $store['rooms'][$binding['room_id']] ?? null;
    if (!is_array($room) || ($room['status'] ?? '') !== 'open'
        || ($room['expires_at'] ?? 0) < time()) return null;
    return ['binding' => $binding, 'room' => $room];
}

/* show_topic with a binding records a focus event for the host to
   poll. Outside-agenda topics still record an event (in_agenda
   false) — the host approves or rejects via ack; nothing is
   silently dropped and nothing auto-approves. */
function cap_record_focus_event(string $bindingToken, string $skin, string $topicId): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken, $skin, $topicId) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $event = cap_append_focus_event($room, $skin, $topicId, 'mcp-chat');
        return $event + ['host_profile_uuid' => $room['host_profile_uuid'],
                         'room_code' => $room['room_code']];
    });
}

/* highlight_reasons with a binding records a reason-highlight
   event for the host to poll/validate/broadcast/ack. Reason refs
   were validated against the topic's recorded reasonList by the
   tool layer; the host validates again. No participant response
   to a highlight is recorded here. */
function cap_record_reason_event(string $bindingToken, string $skin,
        string $topicId, string $mode, array $reasons): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $topicId, $mode, $reasons) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $event = cap_append_reason_event($room, $skin, $topicId, $mode, $reasons);
        return $event + ['room_code' => $room['room_code']];
    });
}

function cap_record_breadcrumb_event(string $bindingToken, string $skin,
        string $topicId, array $breadcrumb): ?array {
    return cap_store_update('rooms', function (array &$store) use (
            $bindingToken, $skin, $topicId, $breadcrumb) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_wandering_allowed($room, $skin)) return null;
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'breadcrumb', 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topicId,
            'breadcrumb' => $breadcrumb, 'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['room_code' => $room['room_code']];
    });
}
