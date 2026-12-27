<?php
/* Lost signal + private catch-up (Jason, 2026-12-21).
   "I'm lost" is an aggregate-only cue: the facilitator phone
   counts distinct seats in a 5-minute window in memory only
   (identity solely to dedupe, never rendered or stored), and
   only when the threshold is crossed does it relay an
   aggregate here. The server stores NO seat ids, names, or
   exact count — only a band (several/many), admitted total,
   and cue time. Cue cooldown 10 minutes server-side too, so
   a buggy or hostile relay cannot spam the facilitator.
   Veiled seats may signal; nothing is transcribed/attributed.
   Never record_note, aggregates, exports, or ledger material.
   Private catch-up rides private-ask kind=catch_up. */
declare(strict_types=1);

const CAP_LOST_CUE_COOLDOWN = 600;
const CAP_HOST_LOST_CUE_COOLDOWN = 30;
const CAP_LOST_CUE_TTL = 600;

function cap_lost_threshold(int $admitted): int {
    if ($admitted <= 6) return max(2, (int)ceil($admitted / 2));
    return max(3, (int)ceil($admitted * 0.3));
}

function cap_host_lost_signal(array &$store, array $room,
        string $roomId, array $body): array {
    $count = $body['count'] ?? null;
    $admitted = $body['admitted'] ?? null;
    $hostDirect = !empty($body['host_direct']);
    if (!is_int($count) || !is_int($admitted)
        || $count < 1 || $admitted < 1 || $count > $admitted
        || $admitted > 1000) {
        return ['_code' => 400, 'error' => 'invalid_lost_signal',
            'error_description' => 'host_lost_signal needs integer count<=admitted'];
    }
    if (!$hostDirect && $count < cap_lost_threshold($admitted)) {
        return ['lost_signal' => ['cue' => false,
            'reason' => 'below_threshold']];
    }
    $prev = $store['rooms'][$roomId]['lost_signal'] ?? null;
    $last = (int)(is_array($prev) ? ($prev['at_ts'] ?? 0) : 0);
    $cooldown = $hostDirect ? CAP_HOST_LOST_CUE_COOLDOWN : CAP_LOST_CUE_COOLDOWN;
    if (time() - $last < $cooldown) {
        return ['lost_signal' => ['cue' => false,
            'reason' => 'cue_cooldown']];
    }
    $seq = (int)(is_array($prev) ? ($prev['seq'] ?? 0) : 0) + 1;
    $entry = [
        'cue' => true,
        'band' => $count >= 6 ? 'many' : 'several',
        'admitted' => $admitted,
        'at' => gmdate('c'), 'at_ts' => time(),
        'seq' => $seq,
        'picked_up' => false, 'picked_up_at' => null,
        'picked_up_at_ts' => null,
    ];
    if ($hostDirect && $count === 1) {
        $entry['band'] = 'host';
    }
    $store['rooms'][$roomId]['lost_signal'] = $entry;
    /* MCP event (Jason 2026-12-26 22:40): I'm-lost is the
       silent-stimulus validation event — a tap with no voice,
       so a Sage wake cannot be explained by Discord, LiveKit,
       or the local room mic. Aggregate band + seq only; the
       no-names/no-count law rides into the payload. Queued,
       flushed after the response, delivery-logged. */
    if (function_exists('cap_events_queue')) {
        cap_events_queue($roomId,
            (string)($room['room_code'] ?? ''), 'room.signal_lost',
            ['room_code' => (string)($room['room_code'] ?? ''),
             'band' => $entry['band'], 'seq' => $seq]);
    }
    return ['lost_signal' => ['cue' => true,
        'band' => $entry['band'], 'seq' => $seq]];
}

function cap_lost_signal_state(array $room): ?array {
    $ls = $room['lost_signal'] ?? null;
    if (!is_array($ls) || empty($ls['cue'])) return null;
    if (time() - (int)($ls['at_ts'] ?? 0) > CAP_LOST_CUE_TTL) return null;
    return ['cue' => true, 'band' => $ls['band'] ?? 'several',
        'admitted' => $ls['admitted'] ?? null,
        'at' => $ls['at'] ?? null,
        'seq' => (int)($ls['seq'] ?? 1),
        'picked_up' => !empty($ls['picked_up']),
        /* Pickup time (2026-12-27): pickup is NOT proof the recap
           was spoken, so the host banner persists briefly past
           picked_up; it needs to know when pickup happened. */
        'picked_up_at' => $ls['picked_up_at'] ?? null,
        'picked_up_at_ts' => isset($ls['picked_up_at_ts'])
            ? (int)$ls['picked_up_at_ts'] : null,
        'suggestion' => 'recap_current_topic_plain_words'];
}

function cap_lost_signal_unpicked(array $room): bool {
    $ls = $room['lost_signal'] ?? null;
    if (!is_array($ls) || empty($ls['cue'])) return false;
    if (!empty($ls['picked_up'])) return false;
    return (time() - (int)($ls['at_ts'] ?? 0)) <= CAP_LOST_CUE_TTL;
}

function cap_pickup_lost_signal(string $roomId): ?array {
    $picked = null;
    cap_store_update('rooms', function (array &$store) use ($roomId, &$picked) {
        $ls = $store['rooms'][$roomId]['lost_signal'] ?? null;
        if (!is_array($ls) || empty($ls['cue'])) return;
        if (time() - (int)($ls['at_ts'] ?? 0) > CAP_LOST_CUE_TTL) return;
        $picked = $ls;
        if (empty($ls['picked_up'])) {
            $store['rooms'][$roomId]['lost_signal']['picked_up'] = true;
            $store['rooms'][$roomId]['lost_signal']['picked_up_at']
                = gmdate('c');
            $store['rooms'][$roomId]['lost_signal']['picked_up_at_ts']
                = time();
            /* Regained = the Sage actually picked the cue up
               (first room_status read), once per cue seq. */
            if (function_exists('cap_events_queue')) {
                $code = (string)($store['rooms'][$roomId]['room_code'] ?? '');
                cap_events_queue($roomId, $code,
                    'room.signal_regained',
                    ['room_code' => $code,
                     'band' => (string)($ls['band'] ?? 'several'),
                     'seq' => (int)($ls['seq'] ?? 1)]);
            }
        }
    });
    return $picked;
}
