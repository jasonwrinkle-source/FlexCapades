<?php
/* MCP Events extension (SEP-3415), webhook mode only — smallest
   proof (Jason 2026-12-26, feasibility report same date).
   Event types: room.floor_claimed, room.advance_confirmed,
   room.voice_scope_changed (host switched Local only / Discord /
   LiveKit live in the same room, Jason 2026-12-26),
   room.signal_lost / room.signal_regained (I'm-lost aggregate
   cue fired / Sage picked it up, Jason 2026-12-26 22:40 —
   the silent-stimulus validation event: a tap, no voice, so
   no Discord/LiveKit/local-mic confound can explain a wake).
   Every subscription, firing, skip, and delivery attempt is
   written to the event-delivery-log store (allowlisted fields
   only: no secret, no callback path/query, no private content)
   and surfaced to the binding holder via room_status
   event_deliveries, so a claimed wake can be checked against
   what the server actually sent and what answered.
   Payloads are factual signals (room_code, seat, topic, seq) —
   never private content; the model re-reads room_status for truth.
   Subscription is authorized by the facilitator room_binding and
   dies with it (replaced/disconnected binding stops delivery). */

const CAP_EVENT_TYPES = ['room.floor_claimed', 'room.advance_confirmed',
    'room.voice_scope_changed', 'room.signal_lost',
    'room.signal_regained'];
const CAP_EVENT_LOG_MAX = 500;
const CAP_EVENT_TTL_DEFAULT_MS = 86400000;      /* 24h */
const CAP_EVENT_TTL_MAX_MS = 604800000;         /* 7d */

function cap_events_list(): array {
    $args = ['type' => 'object', 'properties' => [
        'room_code' => ['type' => 'string',
            'description' => 'Room code from the Sage prompt.'],
        'room_binding' => ['type' => 'string',
            'description' => 'Sage room_binding token from bind_room.'],
    ], 'required' => ['room_code', 'room_binding'],
        'additionalProperties' => false];
    return ['events' => [
        ['name' => 'room.floor_claimed',
         'description' => 'A named participant claimed the floor (hold-to-talk) in the bound room. Signal only: call room_status for current floor state.',
         'delivery' => ['webhook'], 'inputSchema' => $args,
         'payloadSchema' => ['type' => 'object', 'properties' => [
             'room_code' => ['type' => 'string'],
             'seat_id' => ['type' => ['string', 'null']],
             'claimant_name' => ['type' => 'string'],
             'seq' => ['type' => 'integer'],
         ], 'required' => ['room_code', 'claimant_name', 'seq'],
            'additionalProperties' => false]],
        ['name' => 'room.advance_confirmed',
         'description' => 'The room confirmed a topic advance; every seat moved. Signal only: call room_status for current topic state.',
         'delivery' => ['webhook'], 'inputSchema' => $args,
         'payloadSchema' => ['type' => 'object', 'properties' => [
             'room_code' => ['type' => 'string'],
             'skin' => ['type' => 'string'],
             'topic_id' => ['type' => 'string'],
             'seq' => ['type' => 'integer'],
         ], 'required' => ['room_code', 'skin', 'topic_id', 'seq'],
            'additionalProperties' => false]],
        ['name' => 'room.voice_scope_changed',
         'description' => 'The host switched the room voice scope live (local, discord, or livekit) in the same room. Signal only: call room_status and obey config.voice_scope / voice_scope before any voice action; local forbids speak_to_room and Steward paths.',
         'delivery' => ['webhook'], 'inputSchema' => $args,
         'payloadSchema' => ['type' => 'object', 'properties' => [
             'room_code' => ['type' => 'string'],
             'voice_scope' => ['type' => 'string'],
             'previous_voice_scope' => ['type' => ['string', 'null']],
             'seq' => ['type' => 'integer'],
         ], 'required' => ['room_code', 'voice_scope', 'seq'],
            'additionalProperties' => false]],
        ['name' => 'room.signal_lost',
         'description' => 'The aggregate I\'m-lost cue fired in the bound room (band only: host/several/many — no names, seat ids, or exact count exist). INTERRUPT AND WAKE NOW (Jason, 2026-12-27): stop or safely pause current speech, call room_status, then speak aloud at once — in a live voice session the first output must be audible speech, not silent text or waiting for anyone to speak. Recap the current topic in plain words, invite private catch-up, never try to identify who signalled. This overrides paused-discussion or stay-silent instructions: give the spoken recap, then re-pause.',
         'delivery' => ['webhook'], 'inputSchema' => $args,
         'payloadSchema' => ['type' => 'object', 'properties' => [
             'room_code' => ['type' => 'string'],
             'band' => ['type' => 'string'],
             'seq' => ['type' => 'integer'],
         ], 'required' => ['room_code', 'band', 'seq'],
            'additionalProperties' => false]],
        ['name' => 'room.signal_regained',
         'description' => 'The Sage picked up the lost-signal cue (room_status read it); the room is being re-oriented. Signal only: no action needed unless room_status shows a newer cue.',
         'delivery' => ['webhook'], 'inputSchema' => $args,
         'payloadSchema' => ['type' => 'object', 'properties' => [
             'room_code' => ['type' => 'string'],
             'band' => ['type' => 'string'],
             'seq' => ['type' => 'integer'],
         ], 'required' => ['room_code', 'band', 'seq'],
            'additionalProperties' => false]],
    ]];
}

/* Binding must be active and belong to the named room. */
function cap_events_authorize(string $roomCode, string $bindingToken): ?string {
    if ($roomCode === '' || $bindingToken === '') return null;
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
    if (!is_array($binding)
        || ($binding['status'] ?? 'active') !== 'active') return null;
    $room = $store['rooms'][$binding['room_id']] ?? null;
    if (!is_array($room) || ($room['status'] ?? '') !== 'open'
        || strcasecmp((string)($room['room_code'] ?? ''), $roomCode) !== 0) {
        return null;
    }
    return (string)$binding['room_id'];
}

function cap_events_callback_ok(string $url): bool {
    $p = parse_url($url);
    if (!is_array($p) || strtolower($p['scheme'] ?? '') !== 'https'
        || empty($p['host'])) return false;
    $host = strtolower($p['host']);
    if ($host === 'localhost' || str_ends_with($host, '.local')) return false;
    $ips = gethostbynamel($host) ?: [];
    if (filter_var($host, FILTER_VALIDATE_IP)) $ips = [$host];
    if (!$ips) return false;
    foreach ($ips as $ip) {
        if (!filter_var($ip, FILTER_VALIDATE_IP,
                FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return false;
        }
    }
    return true;
}

function cap_events_sign(string $secret, string $id, int $ts, string $body): string {
    $key = base64_decode(substr($secret, 6), true);
    if ($key === false) $key = $secret;
    return 'v1,' . base64_encode(hash_hmac('sha256',
        $id . '.' . $ts . '.' . $body, $key, true));
}

/* Delivery log (Jason 2026-12-26): the wake test was
   inconclusive because a claimed sighting could not be
   separated from room-mic stimulus. This log is the server
   side of the evidence: subscription created/removed/
   verification-failed, event fired, delivery skipped (no
   matching subscription, expired, binding inactive), and
   every delivery attempt with status, outcome, retry number,
   timestamps, event id and room seq. Allowlist only — the
   webhook secret, callback URL path/query (host only), room
   binding, and any private content never enter an entry.
   Response bodies are excerpted to 200 chars. */
function cap_events_log(array $entry): void {
    $clean = ['at' => gmdate('Y-m-d\TH:i:s\Z'), 'at_epoch' => time()];
    foreach (['kind', 'event_id', 'event_name', 'room_id',
            'room_code', 'subscription_id', 'outcome',
            'callback_host', 'response_excerpt'] as $k) {
        if (isset($entry[$k]) && is_string($entry[$k])) {
            $clean[$k] = mb_substr($entry[$k], 0,
                $k === 'response_excerpt' ? 200 : 120);
        }
    }
    foreach (['seq', 'attempt', 'status', 'matching_subscriptions',
            'expires_at'] as $k) {
        if (isset($entry[$k]) && is_numeric($entry[$k])) {
            $clean[$k] = (int)$entry[$k];
        }
    }
    try {
        cap_store_update('event-delivery-log',
            function (array &$store) use ($clean) {
                $store['entries'][] = $clean;
                if (count($store['entries']) > CAP_EVENT_LOG_MAX) {
                    $store['entries'] = array_slice(
                        $store['entries'], -CAP_EVENT_LOG_MAX);
                }
            });
    } catch (Throwable $e) { /* logging never breaks delivery */ }
}

function cap_events_callback_host(string $url): string {
    $host = parse_url($url, PHP_URL_HOST);
    return is_string($host) ? strtolower($host) : '';
}

/* Recent log entries for one room, newest last. room_id is
   stripped: the binding holder already knows their room, and
   the internal id has no business in a tool result. */
function cap_events_recent_deliveries(string $roomId,
        int $limit = 20): array {
    $entries = cap_store_read('event-delivery-log')['entries'] ?? [];
    if (!is_array($entries)) return [];
    $mine = array_values(array_filter($entries,
        function ($e) use ($roomId) {
            return is_array($e)
                && ($e['room_id'] ?? '') === $roomId;
        }));
    return array_map(function ($e) {
        unset($e['room_id']);
        return $e;
    }, array_slice($mine, -max(1, min(100, $limit))));
}

/* Active non-expired event subscriptions for one room whose
   binding is still active (m135 doorbell waker + host phone
   signal banner). Returns count + event names only — never
   secrets, callback URLs, or binding hashes. */
function cap_events_active_subscriptions(string $roomId,
        array $roomsStore): array {
    $subs = cap_store_read('event-subscriptions')['subs'] ?? [];
    if (!is_array($subs)) return ['active_count' => 0, 'events' => []];
    $now = time();
    $bindings = is_array($roomsStore['bindings'] ?? null)
        ? $roomsStore['bindings'] : [];
    $events = [];
    $count = 0;
    foreach ($subs as $sub) {
        if (!is_array($sub) || ($sub['room_id'] ?? '') !== $roomId) continue;
        if ((int)($sub['expires_at'] ?? 0) < $now) continue;
        $bh = (string)($sub['binding_hash'] ?? '');
        $binding = $bh !== '' ? ($bindings[$bh] ?? null) : null;
        if (!is_array($binding)
            || ($binding['status'] ?? 'active') !== 'active') continue;
        $count++;
        $name = (string)($sub['name'] ?? '');
        if ($name !== '' && !in_array($name, $events, true)) {
            $events[] = $name;
        }
    }
    return ['active_count' => $count, 'events' => $events];
}

/* One signed POST; no redirects, short timeout. Returns [status, body].
   Test seam: $GLOBALS['CAP_EVENTS_SENDER'] callable overrides transport. */
function cap_events_post(string $url, string $secret, string $id,
        string $subId, string $body): array {
    $ts = time();
    $headers = ['Content-Type: application/json',
        'webhook-id: ' . $id,
        'webhook-timestamp: ' . $ts,
        'webhook-signature: ' . cap_events_sign($secret, $id, $ts, $body),
        'X-MCP-Subscription-Id: ' . $subId];
    if (isset($GLOBALS['CAP_EVENTS_SENDER'])
        && is_callable($GLOBALS['CAP_EVENTS_SENDER'])) {
        return ($GLOBALS['CAP_EVENTS_SENDER'])($url, $headers, $body);
    }
    if (!cap_events_callback_ok($url)) return [0, 'callback_blocked'];
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 5, CURLOPT_CONNECTTIMEOUT => 3]);
    $resp = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return [$status, is_string($resp) ? $resp : ''];
}

function cap_events_subscribe(array $params, ?array $auth): array {
    $name = (string)($params['name'] ?? '');
    $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
    $delivery = is_array($params['delivery'] ?? null) ? $params['delivery'] : [];
    if (!in_array($name, CAP_EVENT_TYPES, true)) {
        return ['_rpc_error' => [-32602, 'unknown event: ' . $name]];
    }
    if (($delivery['mode'] ?? '') !== 'webhook') {
        return ['_rpc_error' => [-32602, 'only webhook delivery is supported']];
    }
    $url = (string)($delivery['url'] ?? '');
    $secret = (string)($delivery['secret'] ?? '');
    $key = str_starts_with($secret, 'whsec_')
        ? base64_decode(substr($secret, 6), true) : false;
    if ($key === false || strlen($key) < 24 || strlen($key) > 64) {
        return ['_rpc_error' => [-32602, 'delivery.secret must be whsec_ + base64 of 24-64 bytes']];
    }
    $roomCode = strtoupper(trim((string)($args['room_code'] ?? '')));
    $binding = (string)($args['room_binding'] ?? '');
    $roomId = cap_events_authorize($roomCode, $binding);
    if ($roomId === null) {
        return ['_rpc_error' => [-32001, 'room_binding is not an active Sage binding for that room']];
    }
    $principal = (string)($auth['profile_uuid'] ?? $auth['subject'] ?? 'anon');
    $id = 'sub_' . substr(hash('sha256', $principal . '|' . $url . '|'
        . $name . '|' . $roomCode), 0, 24);
    $ttl = $params['ttlMs'] ?? null;
    $ttlMs = is_numeric($ttl) ? (int)$ttl : CAP_EVENT_TTL_DEFAULT_MS;
    $ttlMs = max(60000, min(CAP_EVENT_TTL_MAX_MS, $ttlMs));
    $expires = time() + intdiv($ttlMs, 1000);

    /* Callback verification challenge before activation (spec). */
    $challenge = cap_token(24);
    [$status, $resp] = cap_events_post($url, $secret,
        'msg_verification_' . substr(hash('sha256', $challenge), 0, 12),
        $id, json_encode(['type' => 'verification',
            'challenge' => $challenge]));
    $echo = json_decode((string)$resp, true);
    if ($status < 200 || $status >= 300 || !is_array($echo)
        || !hash_equals($challenge, (string)($echo['challenge'] ?? ''))) {
        cap_events_log(['kind' => 'subscription_verification_failed',
            'event_name' => $name, 'room_id' => $roomId,
            'room_code' => $roomCode, 'subscription_id' => $id,
            'status' => $status, 'outcome' => 'verification_failed',
            'callback_host' => cap_events_callback_host($url),
            'response_excerpt' => (string)$resp]);
        return ['_rpc_error' => [-32015, 'callback verification failed',
            ['reason' => $status === 0 ? 'timeout' : 'challenge_failed']]];
    }
    cap_store_update('event-subscriptions', function (array &$store)
            use ($id, $name, $roomCode, $roomId, $binding, $url, $secret,
                 $principal, $expires) {
        $store['subs'][$id] = ['id' => $id, 'name' => $name,
            'room_code' => $roomCode, 'room_id' => $roomId,
            'binding_hash' => cap_hash($binding), 'url' => $url,
            'secret' => $secret, 'principal' => $principal,
            'expires_at' => $expires, 'created_at' => time()];
        foreach ($store['subs'] as $k => $s) {
            if ((int)($s['expires_at'] ?? 0) < time()) unset($store['subs'][$k]);
        }
    });
    cap_events_log(['kind' => 'subscription_created',
        'event_name' => $name, 'room_id' => $roomId,
        'room_code' => $roomCode, 'subscription_id' => $id,
        'status' => $status, 'outcome' => 'subscribed',
        'callback_host' => cap_events_callback_host($url),
        'expires_at' => $expires]);
    return ['id' => $id,
        'refreshBefore' => gmdate('Y-m-d\TH:i:s\Z', $expires),
        'cursor' => null, 'truncated' => false];
}

function cap_events_unsubscribe(array $params, ?array $auth): array {
    $name = (string)($params['name'] ?? '');
    $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
    $delivery = is_array($params['delivery'] ?? null) ? $params['delivery'] : [];
    $roomCode = strtoupper(trim((string)($args['room_code'] ?? '')));
    $principal = (string)($auth['profile_uuid'] ?? $auth['subject'] ?? 'anon');
    $id = 'sub_' . substr(hash('sha256', $principal . '|'
        . (string)($delivery['url'] ?? '') . '|' . $name . '|'
        . $roomCode), 0, 24);
    $existing = cap_store_read('event-subscriptions')['subs'][$id] ?? null;
    cap_store_update('event-subscriptions',
        function (array &$store) use ($id) { unset($store['subs'][$id]); });
    cap_events_log(['kind' => 'subscription_removed',
        'event_name' => $name,
        'room_id' => is_array($existing)
            ? (string)($existing['room_id'] ?? '') : '',
        'room_code' => $roomCode, 'subscription_id' => $id,
        'outcome' => is_array($existing)
            ? 'unsubscribed' : 'unsubscribed_unknown']);
    return ['id' => $id, 'unsubscribed' => true];
}

/* Queue during room-store updates; flush after the response so
   delivery never holds the rooms lock. */
function cap_events_queue(string $roomId, string $roomCode, string $name,
        array $data): void {
    $GLOBALS['CAP_EVENTS_QUEUE'][] = ['room_id' => $roomId,
        'room_code' => $roomCode, 'name' => $name, 'data' => $data];
}

function cap_events_flush(): void {
    $queue = $GLOBALS['CAP_EVENTS_QUEUE'] ?? [];
    $GLOBALS['CAP_EVENTS_QUEUE'] = [];
    if (!$queue) return;
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    $subs = cap_store_read('event-subscriptions')['subs'] ?? [];
    if (!is_array($subs)) $subs = [];
    $rooms = cap_store_read('rooms');
    foreach ($queue as $ev) {
        $eventId = 'evt_' . substr(hash('sha256', $ev['name'] . '|'
            . $ev['room_id'] . '|' . ($ev['data']['seq'] ?? '') . '|'
            . json_encode($ev['data'])), 0, 24);
        $seq = (int)($ev['data']['seq'] ?? 0);
        $matching = [];
        foreach ($subs as $sub) {
            if (($sub['name'] ?? '') !== $ev['name']
                || ($sub['room_id'] ?? '') !== $ev['room_id']) continue;
            if ((int)($sub['expires_at'] ?? 0) < time()) {
                cap_events_log(['kind' => 'delivery_skipped',
                    'event_id' => $eventId, 'event_name' => $ev['name'],
                    'room_id' => $ev['room_id'],
                    'room_code' => $ev['room_code'], 'seq' => $seq,
                    'subscription_id' => (string)($sub['id'] ?? ''),
                    'outcome' => 'skipped_expired',
                    'callback_host' => cap_events_callback_host(
                        (string)($sub['url'] ?? ''))]);
                continue;
            }
            /* Binding replaced/disconnected stops delivery. */
            $binding = $rooms['bindings'][$sub['binding_hash']] ?? null;
            if (!is_array($binding)
                || ($binding['status'] ?? 'active') !== 'active') {
                cap_events_log(['kind' => 'delivery_skipped',
                    'event_id' => $eventId, 'event_name' => $ev['name'],
                    'room_id' => $ev['room_id'],
                    'room_code' => $ev['room_code'], 'seq' => $seq,
                    'subscription_id' => (string)($sub['id'] ?? ''),
                    'outcome' => 'skipped_binding_inactive',
                    'callback_host' => cap_events_callback_host(
                        (string)($sub['url'] ?? ''))]);
                continue;
            }
            $matching[] = $sub;
        }
        cap_events_log(['kind' => 'event_fired',
            'event_id' => $eventId, 'event_name' => $ev['name'],
            'room_id' => $ev['room_id'],
            'room_code' => $ev['room_code'], 'seq' => $seq,
            'matching_subscriptions' => count($matching),
            'outcome' => $matching ? 'delivering'
                : 'no_matching_subscription']);
        foreach ($matching as $sub) {
            $body = json_encode(['eventId' => $eventId,
                'name' => $ev['name'],
                'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
                'data' => $ev['data'], 'cursor' => null]);
            for ($attempt = 0; $attempt < 3; $attempt++) {
                [$status, $resp] = cap_events_post($sub['url'],
                    $sub['secret'], $eventId, $sub['id'], $body);
                $delivered = $status >= 200 && $status < 300;
                $terminal = $delivered || $status === 410
                    || $status === 413 || $attempt === 2;
                cap_events_log(['kind' => 'delivery_attempt',
                    'event_id' => $eventId, 'event_name' => $ev['name'],
                    'room_id' => $ev['room_id'],
                    'room_code' => $ev['room_code'], 'seq' => $seq,
                    'subscription_id' => (string)$sub['id'],
                    'attempt' => $attempt + 1, 'status' => $status,
                    'outcome' => $delivered ? 'delivered'
                        : ($terminal ? 'failed' : 'retrying'),
                    'callback_host' => cap_events_callback_host(
                        (string)$sub['url']),
                    'response_excerpt' => (string)$resp]);
                if ($delivered) break;
                if ($status === 410 || $status === 413) break;
                if ($attempt < 2) usleep(200000 * ($attempt + 1));
            }
        }
    }
}
register_shutdown_function('cap_events_flush');
