<?php
/* MCP Events extension (SEP-3415), webhook mode only — smallest
   proof (Jason 2026-12-26, feasibility report same date).
   Two event types: room.floor_claimed, room.advance_confirmed.
   Payloads are factual signals (room_code, seat, topic, seq) —
   never private content; the model re-reads room_status for truth.
   Subscription is authorized by the facilitator room_binding and
   dies with it (replaced/disconnected binding stops delivery). */

const CAP_EVENT_TYPES = ['room.floor_claimed', 'room.advance_confirmed'];
const CAP_EVENT_TTL_DEFAULT_MS = 86400000;      /* 24h */
const CAP_EVENT_TTL_MAX_MS = 604800000;         /* 7d */

function cap_events_list(): array {
    $args = ['type' => 'object', 'properties' => [
        'room_code' => ['type' => 'string',
            'description' => 'Room code from the facilitator prompt.'],
        'room_binding' => ['type' => 'string',
            'description' => 'Facilitator room_binding token from bind_room.'],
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
        return ['_rpc_error' => [-32001, 'room_binding is not an active facilitator binding for that room']];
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
    cap_store_update('event-subscriptions',
        function (array &$store) use ($id) { unset($store['subs'][$id]); });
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
    if (!is_array($subs) || !$subs) return;
    $rooms = cap_store_read('rooms');
    foreach ($queue as $ev) {
        foreach ($subs as $sub) {
            if (($sub['name'] ?? '') !== $ev['name']
                || ($sub['room_id'] ?? '') !== $ev['room_id']
                || (int)($sub['expires_at'] ?? 0) < time()) continue;
            /* Binding replaced/disconnected stops delivery. */
            $binding = $rooms['bindings'][$sub['binding_hash']] ?? null;
            if (!is_array($binding)
                || ($binding['status'] ?? 'active') !== 'active') continue;
            $eventId = 'evt_' . substr(hash('sha256', $ev['name'] . '|'
                . $ev['room_id'] . '|' . ($ev['data']['seq'] ?? '') . '|'
                . json_encode($ev['data'])), 0, 24);
            $body = json_encode(['eventId' => $eventId,
                'name' => $ev['name'],
                'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
                'data' => $ev['data'], 'cursor' => null]);
            for ($attempt = 0; $attempt < 3; $attempt++) {
                [$status] = cap_events_post($sub['url'], $sub['secret'],
                    $eventId, $sub['id'], $body);
                if ($status >= 200 && $status < 300) break;
                if ($status === 410 || $status === 413) break;
                if ($attempt < 2) usleep(200000 * ($attempt + 1));
            }
        }
    }
}
register_shutdown_function('cap_events_flush');
