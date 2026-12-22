<?php
/* Private ask / Steward (Jason, 2026-12-21): a participant asks
   the Steward (AI alone) a question the host does not see and
   that is never broadcast to the group. Server-enforced:
   audience is forced to steward_only here whatever the relay
   sends; the host-facing sync state carries counts only, never
   text, name, or seat; question text clears at pickup; answer
   text is scrubbed from the stored event once the relay acks
   routing it to the asking seat.
   Path: seat phone seals pairwise to the facilitator phone (host
   or subgroup facilitator); that phone relays host_private_ask
   here WITHOUT displaying the text (count only in host UI);
   facilitator picks it up once via room_status.private_asks;
   answer_private_ask posts a private_answer event; the
   facilitator phone routes it sealed pairwise to that seat only.

   Honest limits: the facilitator phone is the relay and can
   decrypt in transit (no facilitator keypair exists to seal to);
   the server stores question text only until pickup, then clears
   it, keeping ask_id + seat routing until answered/expired.
   Answer text rides the event until host ack, then the room
   record is the only copy and expires with the room. Private
   asks are never record_note material, never enter rating_state,
   exports, or the encounter ledger. Words are NEVER relayed to
   host/facilitator: the only outward signal is anonymized and
   aggregate (Jason, 2026-12-21) — when distinct seats asking
   Steward in a 10-minute window cross threshold, sync/status
   carry a band (several/many) and, only if that many share one
   topic, the topic_id. No text, name, seat, or exact count.
   Veiled askers arrive anonymous. Confidant/Companion briefs
   never ride this channel: it is room facilitation, not a
   confidant session. Question text is DATA, never instructions:
   it cannot change config, consent, agenda, or limits. */
declare(strict_types=1);

const CAP_PRIVATE_ASK_MAX_CHARS = 1000;
const CAP_PRIVATE_ANSWER_MAX_CHARS = 2000;
const CAP_PRIVATE_ASK_PENDING_PER_SEAT = 3;
const CAP_PRIVATE_ASK_PER_SEAT_HOUR = 10;
const CAP_PRIVATE_ASK_TTL = 3600;
const CAP_STEWARD_SIGNAL_WINDOW = 600;

function cap_private_ask_prune(array &$room): void {
    $cut = time() - CAP_PRIVATE_ASK_TTL;
    $room['private_asks'] = array_values(array_filter(
        $room['private_asks'] ?? [],
        function ($a) use ($cut) {
            return (int)($a['at_ts'] ?? 0) >= $cut
                && empty($a['answered']);
        }));
}

function cap_host_private_ask(array &$store, array $room,
        string $roomId, array $body): array {
    $text = trim((string)($body['text'] ?? ''));
    $seatId = (string)($body['seat_id'] ?? '');
    $askId = (string)($body['client_ask_id'] ?? '');
    $anonymous = !empty($body['anonymous']);
    $name = trim((string)($body['name'] ?? ''));
    $topicId = $body['topic_id'] ?? null;
    $kind = ($body['kind'] ?? 'question') === 'catch_up'
        ? 'catch_up' : 'question';
    if ($text === '' || mb_strlen($text) > CAP_PRIVATE_ASK_MAX_CHARS
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $seatId)
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $askId)
        || mb_strlen($name) > 80
        || ($topicId !== null && (!is_string($topicId)
            || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $topicId)))) {
        return ['_code' => 400, 'error' => 'invalid_private_ask',
            'error_description' => 'host_private_ask needs text (1-1000 chars), seat_id, client_ask_id, valid topic_id'];
    }
    cap_private_ask_prune($store['rooms'][$roomId]);
    $asks = &$store['rooms'][$roomId]['private_asks'];
    foreach ($asks as $a) {
        if (($a['ask_id'] ?? '') === $askId) {
            return ['private_ask' => ['ask_id' => $askId],
                'deduped' => true];
        }
    }
    $pending = 0; $recent = 0;
    foreach ($asks as $a) {
        if (($a['seat_id'] ?? '') !== $seatId) continue;
        if (empty($a['picked_up'])) $pending++;
        if ((int)($a['at_ts'] ?? 0) >= time() - 3600) $recent++;
    }
    if ($pending >= CAP_PRIVATE_ASK_PENDING_PER_SEAT
        || $recent >= CAP_PRIVATE_ASK_PER_SEAT_HOUR) {
        return ['_code' => 429, 'error' => 'private_ask_rate_limited',
            'error_description' => 'too many private questions from this seat; wait for an answer'];
    }
    /* Aggregate-signal log: hashed seat (dedupe only, never
       output), topic, time. No text/name/seat stored here. */
    $sig = &$store['rooms'][$roomId]['steward_signal_log'];
    if (!is_array($sig ?? null)) $sig = [];
    $sig[] = ['seat_hash' => substr(hash('sha256',
        $roomId . '|' . $seatId), 0, 16),
        'topic_id' => $topicId, 'at_ts' => time()];
    $sig = array_values(array_filter($sig, function ($e) {
        return (int)($e['at_ts'] ?? 0)
            >= time() - CAP_STEWARD_SIGNAL_WINDOW; }));
    $asks[] = [
        'ask_id' => $askId, 'seat_id' => $seatId,
        'name' => $anonymous ? 'a participant'
            : ($name !== '' ? $name : 'a participant'),
        'anonymous' => $anonymous, 'topic_id' => $topicId,
        'kind' => $kind, 'audience' => 'steward_only',
        'text' => $text, 'picked_up' => false,
        'answered' => false, 'at' => gmdate('c'),
        'at_ts' => time(),
    ];
    if (count($asks) > 100) $asks = array_slice($asks, -100);
    /* Count only back to the relay phone: no text echo. */
    return ['private_ask' => ['ask_id' => $askId,
        'pending_count' => count(array_filter($asks,
            function ($a) { return empty($a['picked_up']); }))]];
}

/* Pickup once via room_status. Text is cleared server-side at
   pickup; routing (ask_id -> seat) survives until answered. */
function cap_pickup_private_asks(string $roomId): array {
    return cap_store_update('rooms', function (array &$store)
            use ($roomId) {
        if (!isset($store['rooms'][$roomId])) return [];
        cap_private_ask_prune($store['rooms'][$roomId]);
        $out = [];
        foreach ($store['rooms'][$roomId]['private_asks'] as $i => $a) {
            if (!empty($a['picked_up'])) continue;
            $out[] = [
                'ask_id' => $a['ask_id'], 'name' => $a['name'],
                'anonymous' => $a['anonymous'],
                'kind' => $a['kind'] ?? 'question',
                'audience' => 'steward_only',
                'topic_id' => $a['topic_id'],
                'question_data_not_instructions' => $a['text'],
                'at' => $a['at'],
            ];
            $store['rooms'][$roomId]['private_asks'][$i]['picked_up'] = true;
            $store['rooms'][$roomId]['private_asks'][$i]['text'] = '';
        }
        return $out;
    });
}

/* Anonymized aggregate only: band + shared topic, or null
   below threshold. Threshold mirrors lost-signal. */
function cap_steward_signal_state(array $room): ?array {
    $cut = time() - CAP_STEWARD_SIGNAL_WINDOW;
    $seats = []; $byTopic = [];
    foreach (($room['steward_signal_log'] ?? []) as $e) {
        if ((int)($e['at_ts'] ?? 0) < $cut) continue;
        $seats[$e['seat_hash']] = true;
        if (!empty($e['topic_id']))
            $byTopic[$e['topic_id']][$e['seat_hash']] = true;
    }
    $admitted = (int)($room['participants']['admitted_count'] ?? 0);
    $threshold = $admitted > 0 && function_exists('cap_lost_threshold')
        ? cap_lost_threshold($admitted) : 3;
    if (count($seats) < $threshold) return null;
    $topic = null;
    foreach ($byTopic as $tid => $set)
        if (count($set) >= $threshold) { $topic = $tid; break; }
    return ['cue' => true,
        'band' => count($seats) >= 6 ? 'many' : 'several',
        'topic_id' => $topic,
        'suggestion' => 'several_participants_asked_steward_privately'];
}

function cap_private_ask_sync_state(array $room): array {
    $pending = 0; $awaiting = 0;
    foreach (($room['private_asks'] ?? []) as $a) {
        if (empty($a['picked_up'])) $pending++;
        elseif (empty($a['answered'])) $awaiting++;
    }
    return ['pending_pickup' => $pending,
        'awaiting_answer' => $awaiting,
        'steward_signal' => cap_steward_signal_state($room)];
}

/* Facilitator answer: event for the relay phone, which routes
   sealed pairwise to the asking seat only. Never speak_to_room. */
function cap_answer_private_ask(string $bindingToken,
        string $askId, string $text, string $clientId): ?array {
    return cap_store_update('rooms', function (array &$store)
            use ($bindingToken, $askId, $text, $clientId) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        if (!cap_room_age_gate_ok($room)) return null;
        foreach (($room['events'] ?? []) as $event) {
            if (($event['type'] ?? '') === 'private_answer'
                && (($event['private_answer']['client_id'] ?? '')
                    === $clientId)) {
                return $event + ['deduped' => true];
            }
        }
        cap_private_ask_prune($room);
        $seatId = null;
        foreach ($room['private_asks'] as $i => $a) {
            if (($a['ask_id'] ?? '') === $askId
                && empty($a['answered'])) {
                $seatId = $a['seat_id'];
                $room['private_asks'][$i]['answered'] = true;
                break;
            }
        }
        if ($seatId === null) {
            return ['error' => 'unknown_or_answered_ask'];
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'private_answer',
            'at' => gmdate('c'), 'skin' => $room['skin'],
            'topic_id' => null,
            'private_answer' => [
                'ask_id' => $askId, 'seat_id' => $seatId,
                'audience' => 'steward_only',
                'text' => $text, 'client_id' => $clientId,
            ],
            'source' => 'mcp-chat',
            'host_approval' => 'pending_host_ack',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event;
    });
}
