<?php
declare(strict_types=1);
/* Room sync-state helpers (verbatim split from lib-rooms.php,
 * 2026-12-22; maintainability only, zero behavior change).
 * The sync-state projections and event appenders/recorders the
 * facilitator and host phone read back -- focus, reason,
 * visual, breadcrumb, note, ghost, proposed-topic, rating,
 * speech, director-steer and tabletop state, room_public, and
 * pace/comment pickup -- in their original relative order.
 * Function declarations only, no top-level statements, no
 * output. strict_types matches lib-rooms.php, the file these
 * bodies came from, so call coercion inside them is unchanged.
 * Required by lib-rooms.php in original order -- do not load
 * directly. */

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
/* Bug 13 (2026-12-25): an ack carries a reason slug (host
   dismissed, unknown topic, awaiting authorization...). It is
   stored beside the decision so room_sync can say WHY, never a
   bare "rejected". Slugs only: no free text from the host phone. */
function cap_decision_reason(array $room, $seq): ?string {
    $reason = $room['decision_reasons'][(string)$seq] ?? null;
    return is_string($reason) && $reason !== '' ? $reason : null;
}
function cap_room_sync_state(array $room): array {
    $confirmed = is_array($room['current_focus'] ?? null)
        ? $room['current_focus'] : null;
    $latest = null; $pending = null;
    foreach (($room['events'] ?? []) as $event) {
        if (($event['type'] ?? 'focus') !== 'focus') continue;
        $latest = $event;
        $decision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($confirmed === null && $decision === 'approve') $confirmed = $event;
        /* Legacy pending-host-authorization (pre-2026-12-25
           facilitator-advance proposals) reads as posted
           awaiting host-phone apply: facilitator controls
           the agenda now, no host authorization step. */
        if ($decision === null
            || $decision === 'pending-host-allow'
            || $decision === 'pending-host-allow') $pending = $event;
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
    $pick = function ($e) use ($room) {
        return $e === null ? null : [
            'seq' => $e['seq'] ?? null, 'skin' => $e['skin'] ?? null,
            'topic_id' => $e['topic_id'] ?? null,
            'in_agenda' => !empty($e['in_agenda']),
            'source' => $e['source'] ?? 'mcp-chat',
            'decision' => $room['decisions'][(string)($e['seq'] ?? '')] ?? null,
            'reason' => cap_decision_reason($room, $e['seq'] ?? ''),
        ];
    };
    $latestReason = $latest === null ? null
        : cap_decision_reason($room, $latest['seq'] ?? '');
    return [
        'state' => $state,
        /* Why the latest request has not moved the phones, in
           plain words the facilitator can act on. Null once
           confirmed. */
        'reason' => ($state === 'rejected'
                ? 'host phone rejected the move: '
                    . ($latestReason ?? 'no reason recorded')
                : ($state === 'posted_pending_host_ack'
                    ? 'posted to the host phone, not yet ruled on'
                    : null)),
        'rejection_reason' => $state === 'rejected' ? $latestReason : null,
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
        'host_approval' => 'not_required',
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
        $evDecision = $room['decisions'][(string)($event['seq'] ?? '')] ?? null;
        if ($evDecision === null
            || $evDecision === 'pending-host-allow') {
            $pending = $event;
        }
    }
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if ($decision === 'approve') $state = 'confirmed';
        elseif ($decision === 'reject' || $decision === 'superseded') {
            /* m114: latest request rejected must say so, even
               when an older highlight is still confirmed —
               'confirmed' alone hid the rejection. The older
               confirmed set stays in 'confirmed' below. */
            $state = 'rejected';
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
        'rejection_reason' => $state === 'rejected' && $latest !== null
            ? cap_decision_reason($room, $latest['seq'] ?? null) : null,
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        $route = (string)($event['speech']['route'] ?? 'host-bridge');
        /* m132: route=discord-bot events were already verified and
           queued directly into voice_lane.db by tool_speak_to_room.
           A host browser's LiveKit-bridge rejection
           (discord-selected-livekit-bridge-off) must NEVER mark a
           Discord-routed line rejected when the Discord bot is the
           transport. */
        $rejReason = null;
        if (is_string($decision) && str_starts_with($decision, 'rejected-')) {
            $rejReason = substr($decision, strlen('rejected-'));
        } elseif ($decision === 'reject' || $decision === 'superseded') {
            $rejReason = cap_decision_reason($room, $event['seq'] ?? '')
                ?? $decision;
        }
        $isDiscordBot = ($route === 'discord-bot');
        $isRejected = !$isDiscordBot && ($decision === 'reject'
            || $decision === 'superseded'
            || (is_string($decision) && str_starts_with($decision, 'rejected-')));
        if ($isDiscordBot || $decision === 'approve') $queued++;
        elseif ($isRejected) $rejected++;
        $itemState = $isDiscordBot
            ? 'queued_for_discord_bot'
            : ($decision === 'approve'
                ? 'queued_on_host_device'
                : ($decision === null
                    ? 'posted_pending_host_ack'
                    : 'rejected'));
        $recent[] = ['seq' => (int)($event['seq'] ?? 0),
            'text' => (string)($event['speech']['text'] ?? ''),
            'state' => $itemState,
            'rejection_reason' => $isRejected ? $rejReason : null,
            'at' => $event['at'] ?? null];
    }
    $recent = array_slice($recent, -10);
    $state = 'none';
    if ($latest !== null) {
        $decision = $room['decisions'][(string)($latest['seq'] ?? '')] ?? null;
        if (($latest['speech']['route'] ?? '') === 'discord-bot') {
            $state = 'queued_for_discord_bot';
        } elseif ($decision === 'approve') {
            $state = 'queued_on_host_device';
        } elseif ($decision === null) {
            $state = 'posted_pending_host_ack';
        } else {
            $state = 'rejected';
        }
    }
    $latestReason = ($state === 'rejected' && $recent !== [])
        ? ($recent[count($recent) - 1]['rejection_reason'] ?? null)
        : null;
    return ['state' => $state, 'posted_count' => $posted,
        'queued_count' => $queued, 'rejected_count' => $rejected,
        'reason' => $state === 'rejected'
            ? 'host device rejected the speech: '
                . ($latestReason ?? 'no reason recorded')
                . ' — the words were not spoken; facilitate in text or have the host switch voice scope live (livekit enables speak_to_room)'
            : null,
        'rejection_reason' => $latestReason,
        'latest_seq' => $latest['seq'] ?? null,
        'recent_spoken' => $recent,
        'heard_proof' => false];
}


/* Shared voice_lane.db opener for MCP writers (P4 refactor,
   2026-12-27): locates the SQLite store, loads voice-token-store-lib
   when present so expiry/orphan cleanup (voicePurgeExpired) and
   director normalization stay canonical across voice-token.php and
   mcp-server, and ensures updated_ms exists before any update. */
function cap_open_voice_db(int &$now, ?array &$asgCols = null): ?SQLite3 {
    if (!class_exists('SQLite3')) return null;
    $candidates = [cap_private_dir() . '/../capades-data/voice_lane.db',
        dirname(cap_private_dir()) . '/capades-data/voice_lane.db',
        dirname(dirname(cap_private_dir())) . '/capades-data/voice_lane.db'];
    $dbFile = null;
    foreach ($candidates as $c) if (is_file($c)) { $dbFile = $c; break; }
    if ($dbFile === null) return null;
    $voiceStoreLib = dirname(__DIR__) . '/hosted/api/voice-token-store-lib.php';
    if (is_file($voiceStoreLib)) {
        require_once $voiceStoreLib;
    }
    $db = new SQLite3($dbFile);
    $db->busyTimeout(5000);
    $now = time();
    if (function_exists('voicePurgeExpired')) {
        voicePurgeExpired($db, $now);
    }
    /* updated_ms poll cursor (2026-12-23): stamp steering
       writes in milliseconds like voice-token.php, or a steer
       landing in the same second as the worker's last poll is
       invisible until a later-second update. Migrate here too:
       this writer can run before voice-token.php's migration. */
    $cols = [];
    $colRes = $db->query('PRAGMA table_info(voice_assignments)');
    while ($colRes && ($c = $colRes->fetchArray(SQLITE3_ASSOC)))
        $cols[] = $c['name'];
    if ($cols && !in_array('updated_ms', $cols, true)) {
        $db->exec('ALTER TABLE voice_assignments'
            . ' ADD COLUMN updated_ms INTEGER');
        $cols[] = 'updated_ms';
    }
    $asgCols = $cols;
    return $db;
}

/* MCP-native director steer (Jason 2026-12-20): the bound chat
   AI (flagship/director) pushes steering notes directly onto the
   live facilitator assignment for its bound room + scope; the
   worker picks them up on its next poll and they land in its next
   reply. Append-only, capped 10 notes x 500 chars, deduped by
   stable client_id; optional verbatim line spoken as written.
   Room is stamped from the binding, never caller-supplied. */
function cap_director_steer(string $roomCode, string $scope,
        array $notes, string $verbatim, string $clientId,
        ?string $altRoomCode = null): array {
    if (!class_exists('SQLite3')) {
        return ['ok' => false, 'error' => 'voice store unavailable'];
    }
    $now = time();
    $asgCols = [];
    $db = cap_open_voice_db($now, $asgCols);
    if ($db === null) {
        return ['ok' => false,
            'error' => 'no live Sage assignment for this room/scope'];
    }
    $primaryRoom = trim($roomCode);
    $fallbackRoom = trim((string)($altRoomCode ?? ''));
    if ($fallbackRoom === $primaryRoom) $fallbackRoom = '';
    $stmt = $db->prepare('SELECT assignment_id, room, director_json
        FROM voice_assignments
        WHERE (room = :room OR (:alt != \'\' AND room = :alt))
        AND scope = :scope
        AND status != \'cancelled\' AND expires_at > :now');
    $stmt->bindValue(':room', $primaryRoom, SQLITE3_TEXT);
    $stmt->bindValue(':alt', $fallbackRoom, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $res = $stmt->execute();
    $updated = 0; $deduped = false; $queued = 0; $matchedRoom = $primaryRoom;
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        if (!empty($row['room'])) $matchedRoom = (string)$row['room'];
        $director = json_decode($row['director_json'] ?? '{}', true);
        if (!is_array($director)) $director = [];
        $seen = is_array($director['seen_client_ids'] ?? null)
            ? $director['seen_client_ids'] : [];
        if ($clientId !== '' && in_array($clientId, $seen, true)) {
            $deduped = true; $updated++; continue;
        }
        /* One record shape shared with the voice-token writer
           via voiceNormalizeDirectorRecord in voice-token-store-lib.php. */
        if (function_exists('voiceNormalizeDirectorRecord')) {
            $director = voiceNormalizeDirectorRecord(
                $director, $notes, $verbatim, $clientId, true);
            $queued = count($director['steering']);
        } else {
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
                'speech_queue' => array_slice(
                    is_array($director['speech_queue'] ?? null)
                        ? $director['speech_queue'] : [], -20),
                'verbatim' => $verbatim !== ''
                    ? ['id' => bin2hex(random_bytes(8)),
                        'text' => substr(trim($verbatim), 0, 600)]
                    : $prevVerbatim,
                'seen_client_ids' => array_slice($seen, -50)];
        }
        $up = $db->prepare('UPDATE voice_assignments
            SET director_json = :d, updated_at = :now,
            updated_ms = :nowms
            WHERE assignment_id = :id');
        $up->bindValue(':d', json_encode($director), SQLITE3_TEXT);
        $up->bindValue(':now', $now, SQLITE3_INTEGER);
        $up->bindValue(':nowms',
            (int)round(microtime(true) * 1000), SQLITE3_INTEGER);
        $up->bindValue(':id', $row['assignment_id'], SQLITE3_TEXT);
        $up->execute();
        $updated += $db->changes();
    }
    if ($updated === 0) {
        return ['ok' => false,
            'error' => 'no live Sage assignment for this room/scope'];
    }
    return ['ok' => true, 'updated' => $updated, 'deduped' => $deduped,
        'queued_notes' => $queued, 'room' => $matchedRoom, 'scope' => $scope];
}


/* Discord speak_to_room routing (Jason correction 2026-12-26):
   the VM Steward bot is stopped, Jason's LOCAL Discord bot stays
   connected and on. It claims the discord-transport assignment
   row and polls director_json; speak_to_room appends to
   speech_queue there and the bot speaks each line in order,
   deduped by client_id. No live discord assignment = refusal
   with reason, never accept-then-silently-reject (the old host
   bridge rejected discord-selected-livekit-bridge-off). */
function cap_discord_speech_queue(string $roomCode, string $scope,
        string $text, string $clientId, ?string $altRoomCode = null): array {
    if (!class_exists('SQLite3')) {
        return ['ok' => false, 'error' => 'voice store unavailable'];
    }
    $now = time();
    $cols = [];
    $db = cap_open_voice_db($now, $cols);
    if ($db === null) {
        return ['ok' => false, 'error' =>
            'no live discord assignment for this room (local bot not claimed)'];
    }
    $hasTransport = in_array('transport', $cols, true);
    $primaryRoom = trim($roomCode);
    $fallbackRoom = trim((string)($altRoomCode ?? ''));
    if ($fallbackRoom === $primaryRoom) $fallbackRoom = '';
    $stmt = $db->prepare('SELECT assignment_id, room, director_json'
        . ($hasTransport ? ', transport' : '')
        . ' FROM voice_assignments'
        . ' WHERE (room = :room OR (:alt != \'\' AND room = :alt))'
        . ' AND scope = :scope'
        . ' AND status != \'cancelled\' AND expires_at > :now');
    $stmt->bindValue(':room', $primaryRoom, SQLITE3_TEXT);
    $stmt->bindValue(':alt', $fallbackRoom, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
    $res = $stmt->execute();
    $updated = 0; $deduped = false; $matchedRoom = $primaryRoom;
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        if ($hasTransport && ($row['transport'] ?? 'livekit') !== 'discord')
            continue;
        if (!empty($row['room'])) $matchedRoom = (string)$row['room'];
        $director = json_decode($row['director_json'] ?? '{}', true);
        if (!is_array($director)) $director = [];
        $queue = is_array($director['speech_queue'] ?? null)
            ? $director['speech_queue'] : [];
        foreach ($queue as $q) {
            if (is_array($q) && ($q['id'] ?? '') === $clientId) {
                $deduped = true; $updated++; continue 2;
            }
        }
        $queue[] = ['id' => $clientId, 'text' => $text];
        $director['speech_queue'] = array_slice($queue, -20);
        /* Compatibility: a local bot build predating speech_queue
           still speaks the verbatim slot; updated bots dedupe
           queue entry vs verbatim by the shared client_id. */
        $director['verbatim'] = ['id' => $clientId,
            'text' => mb_substr($text, 0, 600)];
        $up = $db->prepare('UPDATE voice_assignments
            SET director_json = :d, updated_at = :now,
            updated_ms = :nowms WHERE assignment_id = :id');
        $up->bindValue(':d', json_encode($director), SQLITE3_TEXT);
        $up->bindValue(':now', $now, SQLITE3_INTEGER);
        $up->bindValue(':nowms',
            (int)round(microtime(true) * 1000), SQLITE3_INTEGER);
        $up->bindValue(':id', $row['assignment_id'], SQLITE3_TEXT);
        $up->execute();
        $updated += $db->changes();
    }
    if ($updated === 0) {
        return ['ok' => false, 'error' =>
            'no live discord assignment for this room (local bot not claimed)'];
    }
    return ['ok' => true, 'updated' => $updated, 'deduped' => $deduped,
        'room' => $matchedRoom];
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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

/* Map/skin switch surface (item 25, Jason 2026-12-25): the room
   itself is created on one map and does not migrate — its agenda,
   config, seats' maps and age gate are that map's. The host phone
   reports the map it is currently showing (host_skin on every poll,
   plus a host_skin_switch report before a cross-subdomain skin pick
   navigates away). When the two differ, room_status carries an
   explicit new-room signal instead of leaving the facilitator
   conducting the old map blind. Cross-map wandering still works
   where vanilla law allows; a full switch needs a new room. */
function cap_skin_switch_state(array $room): array {
    $roomSkin = (string)($room['skin'] ?? '');
    $hostSkin = $room['host_skin'] ?? null;
    $hostSkin = cap_valid_skin_id($hostSkin) ? $hostSkin : null;
    $switched = $hostSkin !== null && $hostSkin !== $roomSkin;
    return [
        'room_skin' => $roomSkin,
        'host_skin' => $hostSkin,
        'host_skin_reported_at' => $room['host_skin_reported_at'] ?? null,
        'switched' => $switched,
        'action' => $switched ? 'new_room_required' : 'none',
        'wandering_allowed' => $switched
            ? cap_wandering_allowed($room, $hostSkin) : null,
    ];
}

function cap_room_public(array $room, ?int $sinceSeq = null): array {
    $facilitator = cap_facilitator_public($room['facilitator'] ?? null);
    if ($facilitator !== null) {
        /* Sage continuity: when the bound Sage last called a room
           tool (bind counts), so the host phone can tell a live
           facilitator from a silent one. Null until first stamp. */
        $lastToolAt = $room['facilitator']['last_tool_at'] ?? null;
        $facilitator['last_tool_at'] = is_int($lastToolAt)
            ? gmdate('c', $lastToolAt) : null;
    }
    return [
        'room_id' => $room['room_id'], 'room_code' => $room['room_code'],
        'skin' => $room['skin'], 'agenda' => $room['agenda'],
        'skin_switch' => cap_skin_switch_state($room),
        'facilitator' => $facilitator,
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
        'session_consent' => function_exists(
            'cap_session_consent_state')
            ? cap_session_consent_state($room) : null,
        'session_artifact' => $room['session_artifact'] ?? null,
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
