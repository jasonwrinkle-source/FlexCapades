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
const CAP_LOST_CUE_TTL = 600;

function cap_lost_threshold(int $admitted): int {
    if ($admitted <= 6) return max(2, (int)ceil($admitted / 2));
    return max(3, (int)ceil($admitted * 0.3));
}

function cap_host_lost_signal(array &$store, array $room,
        string $roomId, array $body): array {
    $count = $body['count'] ?? null;
    $admitted = $body['admitted'] ?? null;
    if (!is_int($count) || !is_int($admitted)
        || $count < 1 || $admitted < 1 || $count > $admitted
        || $admitted > 1000) {
        return ['_code' => 400, 'error' => 'invalid_lost_signal',
            'error_description' => 'host_lost_signal needs integer count<=admitted'];
    }
    if ($count < cap_lost_threshold($admitted)) {
        return ['lost_signal' => ['cue' => false,
            'reason' => 'below_threshold']];
    }
    $last = (int)($store['rooms'][$roomId]['lost_signal']['at_ts'] ?? 0);
    if (time() - $last < CAP_LOST_CUE_COOLDOWN) {
        return ['lost_signal' => ['cue' => false,
            'reason' => 'cue_cooldown']];
    }
    $store['rooms'][$roomId]['lost_signal'] = [
        'cue' => true,
        'band' => $count >= 6 ? 'many' : 'several',
        'admitted' => $admitted,
        'at' => gmdate('c'), 'at_ts' => time(),
    ];
    return ['lost_signal' => ['cue' => true,
        'band' => $store['rooms'][$roomId]['lost_signal']['band']]];
}

function cap_lost_signal_state(array $room): ?array {
    $ls = $room['lost_signal'] ?? null;
    if (!is_array($ls) || empty($ls['cue'])) return null;
    if (time() - (int)($ls['at_ts'] ?? 0) > CAP_LOST_CUE_TTL) return null;
    return ['cue' => true, 'band' => $ls['band'] ?? 'several',
        'admitted' => $ls['admitted'] ?? null,
        'at' => $ls['at'] ?? null,
        'suggestion' => 'recap_current_topic_plain_words'];
}
