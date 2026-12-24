<?php
/* Engagement pulse (Jason, 2026-12-21): how the discussion
   itself is going, independent of topic widgets/ratings.
   Terms from the GibberWear spec: Enjoyment (E) stays
   Enjoyment (no invented synonym, Jason 2026-12-21);
   Receive/Capacity (N), the endurance of the
   three-ring example "(enjoyment, heat, endurance)": noun
   skinned client-side (Jason, 2026-12-21) — Endurance in
   the original context, Capacity (stamina to keep going,
   distinct from Enjoyment = liking this) in discussion
   skins; internal key stays "endurance". Heat/Intensity
   (H) is the profile-level
   intensity, noun skinned per skin; surfaced in the room
   panel (Jason, 2026-12-21) and relayed here ONLY as an
   opt-in aggregate band — default off, Veiled never.
   The facilitator phone aggregates latest-per-seat values in
   memory only and relays ONLY when enough distinct seats
   signalled and the aggregate is low or sharply dropped.
   The server stores bands only — no seat ids, names, exact
   seat count, medians, or shares. Cue cooldown 10 minutes
   server-side too. Veiled seats may signal; nothing is
   attributed. Never ratings, profile, export, record_note,
   or position aggregates. Facilitator guidance is pacing
   tact only: never name an emotion for a person, never
   single anyone out.
   Depth signal (Jason, 2026-12-21): desired level on the
   Scribe 1-5 control (Sex Explicitness, discussion Depth/
   rigor, Dance Detail), aggregated the same way. Server
   stores direction + bands only: too_deep (talked over
   heads, simplify) or too_shallow (raise rigor/detail). */
declare(strict_types=1);

const CAP_PULSE_CUE_COOLDOWN = 600;
const CAP_PULSE_CUE_TTL = 600;

function cap_pulse_band_ok($band, array $allowed): bool {
    return is_string($band) && in_array($band, $allowed, true);
}

function cap_host_pulse_signal(array &$store, array $room,
        string $roomId, array $body): array {
    $seats = $body['seats'] ?? null;
    $admitted = $body['admitted'] ?? null;
    if (!is_int($seats) || !is_int($admitted)
        || $seats < 1 || $admitted < 1 || $seats > $admitted
        || $admitted > 1000) {
        return ['_code' => 400, 'error' => 'invalid_pulse_signal',
            'error_description' =>
                'host_pulse_signal needs integer seats<=admitted'];
    }
    if ($seats < cap_lost_threshold($admitted)) {
        return ['pulse_signal' => ['cue' => false,
            'reason' => 'below_threshold']];
    }
    $cue = ['cue' => true, 'admitted' => $admitted,
        'at' => gmdate('c'), 'at_ts' => time()];
    $any = false;
    foreach (['enjoyment', 'endurance', 'heat'] as $key) {
        $part = $body[$key] ?? null;
        if (!is_array($part)) continue;
        if (!cap_pulse_band_ok($part['median_band'] ?? null,
                ['very_low', 'low', 'dipping', 'steady'])
            || !cap_pulse_band_ok($part['share_band'] ?? null,
                ['most', 'half', 'some', 'none'])) {
            return ['_code' => 400, 'error' => 'invalid_pulse_signal',
                'error_description' => 'pulse bands must be enums'];
        }
        $cue[$key] = ['median_band' => $part['median_band'],
            'share_band' => $part['share_band'],
            'drop' => !empty($part['drop'])];
        $any = true;
    }
    $depth = $body['depth'] ?? null;
    if (is_array($depth)) {
        if (!cap_pulse_band_ok($depth['direction'] ?? null,
                ['too_deep', 'too_shallow'])
            || !cap_pulse_band_ok($depth['median_band'] ?? null,
                ['low', 'mid', 'high'])
            || !cap_pulse_band_ok($depth['share_band'] ?? null,
                ['most', 'half', 'some', 'none'])) {
            return ['_code' => 400, 'error' => 'invalid_pulse_signal',
                'error_description' => 'depth bands must be enums'];
        }
        $cue['depth'] = ['direction' => $depth['direction'],
            'median_band' => $depth['median_band'],
            'share_band' => $depth['share_band']];
        $any = true;
    }
    if (!$any) {
        return ['_code' => 400, 'error' => 'invalid_pulse_signal',
            'error_description' =>
                'host_pulse_signal needs an enjoyment, endurance, heat or depth band'];
    }
    $last = (int)($store['rooms'][$roomId]['pulse_signal']['at_ts'] ?? 0);
    if (time() - $last < CAP_PULSE_CUE_COOLDOWN) {
        return ['pulse_signal' => ['cue' => false,
            'reason' => 'cue_cooldown']];
    }
    $store['rooms'][$roomId]['pulse_signal'] = $cue;
    $out = $cue;
    unset($out['at_ts']);
    return ['pulse_signal' => $out];
}

function cap_pulse_signal_state(array $room): ?array {
    $ps = $room['pulse_signal'] ?? null;
    if (!is_array($ps) || empty($ps['cue'])) return null;
    if (time() - (int)($ps['at_ts'] ?? 0) > CAP_PULSE_CUE_TTL) return null;
    $out = ['cue' => true, 'admitted' => $ps['admitted'] ?? null,
        'at' => $ps['at'] ?? null,
        'suggestion' => isset($ps['depth'])
            ? 'adjust_depth_rigor' : 'pacing_tact_pause_or_recap'];
    foreach (['enjoyment', 'endurance', 'heat', 'depth'] as $key) {
        if (isset($ps[$key])) $out[$key] = $ps[$key];
    }
    return $out;
}
