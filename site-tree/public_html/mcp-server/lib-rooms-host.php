<?php
declare(strict_types=1);
/* Host-action and binding helpers (verbatim split from
 * lib-rooms.php, 2026-12-22; maintainability only, zero
 * behavior change). Host endpoints (create, the cap_host_*
 * action handlers, cap_room_host_action, cap_handle_room),
 * room lookup/bind/resolve, and the MCP-side focus/reason/
 * breadcrumb event recorders, in their original relative
 * order. Function declarations only, no top-level statements,
 * no output. strict_types matches lib-rooms.php, the file
 * these bodies came from, so call coercion inside them is
 * unchanged. Required by lib-rooms.php in original order --
 * do not load directly. */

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
            'host_skin' => $skin, 'host_skin_reported_at' => gmdate('c'),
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
            'ever_breakout' => $breakout !== null,
            'ever_private_mode' => in_array(
                $initialConfig['reply_mode'] ?? null,
                ['confidant', 'companion'], true),
            'facilitator' => null, 'facilitator_generation' => 0,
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

/* Item 28 (Jason, 2026-12-25): ONE facilitator binding per room.
   The host may copy the facilitator prompt to more than one LLM to
   switch: the newest bind wins, every older binding is revoked
   (tombstoned, so the old facilitator's next tool call gets an
   explicit disconnected status naming who replaced it, not a bare
   invalid-token error), and the host phone sees who is bound via
   cap_room_public.facilitator on every poll. Disconnect AI (host
   action below) revokes the binding and rotates bind_secret so the
   disconnected AI cannot silently rebind with the old prompt; the
   room_code itself never advances on switch or disconnect — only
   Leave room / Start a new room mints a new code. */
function cap_facilitator_name_sanitize($name, $fallback): string {
    $name = is_string($name) ? trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $name)) : '';
    if ($name === '') $name = is_string($fallback) ? trim($fallback) : '';
    if ($name === '') $name = 'an AI Sage';
    return mb_substr($name, 0, 60);
}

function cap_facilitator_public($facilitator): ?array {
    if (!is_array($facilitator) || empty($facilitator['name'])) return null;
    return [
        'name' => (string)$facilitator['name'],
        'client_name' => $facilitator['client_name'] ?? null,
        'bound_at' => isset($facilitator['bound_at'])
            ? gmdate('c', (int)$facilitator['bound_at']) : null,
        'generation' => (int)($facilitator['generation'] ?? 0),
        'replaced_name' => $facilitator['replaced_name'] ?? null,
    ];
}

/* Revoke every active binding for a room; returns the prior
   facilitator display name (newest first) or null. Tombstones keep
   the room expiry so the disconnected status stays answerable for
   the life of the room; cap_prune_rooms reaps them with the room. */
function cap_revoke_room_bindings(array &$store, string $roomId,
        string $reason, ?string $replacedBy): ?string {
    $priorName = null; $priorAt = -1;
    foreach (($store['bindings'] ?? []) as $k => $b) {
        if (($b['room_id'] ?? '') !== $roomId) continue;
        if (($b['status'] ?? 'active') !== 'active') continue;
        $store['bindings'][$k]['status'] = 'revoked';
        $store['bindings'][$k]['revoked_reason'] = $reason;
        $store['bindings'][$k]['replaced_by'] = $replacedBy;
        $store['bindings'][$k]['revoked_at'] = time();
        if ((int)($b['created_at'] ?? 0) >= $priorAt) {
            $priorAt = (int)($b['created_at'] ?? 0);
            $priorName = $b['facilitator_name'] ?? null;
        }
    }
    return $priorName;
}

/* Disconnect AI (Stager): revoke the facilitator, rotate the bind
   secret (the old prompt dies), keep the room, its agenda/seats and
   its room_code exactly as they are. The fresh bind_secret returns
   to the host phone only, so the next Copy facilitator prompt
   carries it under the same room code. */
function cap_host_disconnect_facilitator(array &$store, array $room,
        string $roomId, array $body): array {
    $prior = $store['rooms'][$roomId]['facilitator']['name'] ?? null;
    $revokedName = cap_revoke_room_bindings($store, $roomId,
        'host_disconnect', null);
    $newSecret = cap_token(24);
    $store['rooms'][$roomId]['bind_secret_hash'] = cap_hash($newSecret);
    $store['rooms'][$roomId]['facilitator'] = null;
    $store['rooms'][$roomId]['facilitator_generation'] =
        (int)($store['rooms'][$roomId]['facilitator_generation'] ?? 0) + 1;
    return cap_room_public($store['rooms'][$roomId]) + [
        'bind_secret' => $newSecret,
        'facilitator' => null,
        'disconnected_facilitator' => $prior ?? $revokedName,
        'room_code_unchanged' => true,
    ];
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
    // A host move supersedes facilitator requests the host
    // phone has not applied yet: the phones are on the
    // host's topic, and a stale request must not later
    // drag them back. Facilitator advance needs no host
    // authorization (2026-12-25); host veto-after is this
    // superseding move.
    foreach ($room['events'] as $event) {
        if (($event['type'] ?? 'focus') !== 'focus') continue;
        $k = (string)($event['seq'] ?? '');
        $priorDecision = $store['rooms'][$roomId]['decisions'][$k] ?? null;
        if ($priorDecision === null) {
            $store['rooms'][$roomId]['decisions'][$k] = 'superseded';
        } elseif ($priorDecision === 'pending-host-authorization'
            || $priorDecision === 'pending-host-allow') {
            /* Legacy pending advance: a host move to the same
               topic applies it (approve the original seq); a
               host move elsewhere supersedes it. */
            $sameTopic = ($event['topic_id'] ?? null) === $topicId
                && ($event['skin'] ?? null) === $skin;
            $store['rooms'][$roomId]['decisions'][$k] =
                $sameTopic ? 'approve' : 'superseded';
            $store['rooms'][$roomId]['decision_reasons'][$k] =
                $sameTopic ? 'Sage-advance-applied'
                    : 'host-moved-elsewhere';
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
    cap_events_queue($roomId, (string)($room['room_code'] ?? ''),
        'room.advance_confirmed',
        ['room_code' => (string)($room['room_code'] ?? ''),
         'skin' => $skin, 'topic_id' => $topicId,
         'seq' => (int)$event['seq']]);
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
            ? 'Sage'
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
        $seatId = (string)($raw['seat_id'] ?? '');
        if ($seatId !== '' && !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $seatId)) return false;
        $guest = !empty($raw['guest']) || $name === '' || $name === 'Guest';
        $person = ['seat_id' => $seatId !== '' ? $seatId : null,
            'name' => $anonymous ? 'a participant'
            : ($guest ? 'Guest (unnamed seat)' : $name),
            'guest' => $guest && !$anonymous,
            'anonymous' => $anonymous];
        if (isset($raw['since']) && is_numeric($raw['since'])) {
            $person['since'] = (int)$raw['since'];
        }
        return $person;
    };
    $holder = ($body['holder'] ?? null) === null ? null : $person($body['holder']);
    $lastSpeaker = ($body['last_speaker'] ?? null) === null ? null : $person($body['last_speaker']);
    if ($lastSpeaker === false) $lastSpeaker = null;
    if (is_array($lastSpeaker) && isset($body['last_speaker']['released_at'])
        && is_numeric($body['last_speaker']['released_at'])) {
        $lastSpeaker['released_at'] = (int)$body['last_speaker']['released_at'];
    }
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
    // Claimer must be an admitted seat in the same snapshot;
    // an unadmitted/unknown seat claim is refused, never
    // silently attributed to the host (Jason 2026-12-25).
    if ($participants !== null && is_array($holder)
        && !empty($holder['seat_id'])) {
        $seatIds = array_column($participants['seats'] ?? [], 'seat_id');
        if (!in_array($holder['seat_id'], $seatIds, true)) {
            return ['_code' => 403, 'error' => 'floor_claimer_not_admitted',
                'error_description' => 'floor holder seat_id is not an admitted seat in this room'];
        }
    }
    if ($lastSpeaker === null && is_array($room['floor']['holder'] ?? null)
        && $holder === null) {
        $lastSpeaker = $room['floor']['holder'];
    }
    $currentSeq = (int)(($room['floor']['seq'] ?? 0));
    $priorHolder = $room['floor']['holder'] ?? null;
    if ($seq > $currentSeq && is_array($holder)
        && (($priorHolder['seat_id'] ?? null) !== ($holder['seat_id'] ?? null)
            || ($priorHolder['name'] ?? null) !== ($holder['name'] ?? null))) {
        cap_events_queue($roomId, (string)($room['room_code'] ?? ''),
            'room.floor_claimed',
            ['room_code' => (string)($room['room_code'] ?? ''),
             'seat_id' => $holder['seat_id'] ?? null,
             'claimant_name' => (string)($holder['name'] ?? 'a participant'),
             'seq' => $seq]);
    }
    if ($seq >= $currentSeq) {
        $store['rooms'][$roomId]['floor'] = [
            'holder' => $holder, 'queue' => $queue,
            'last_speaker' => $lastSpeaker, 'seq' => $seq,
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
    /* "pending" ack = host Allow still owed for a
       consent-weakening config change or queued reason
       highlights. Topic advance never acks pending:
       facilitator controls the agenda (2026-12-25).
       Every non-approve ack carries its reason slug. */
    $rawDecision = (string)($body['decision'] ?? 'approve');
    $decision = $rawDecision === 'reject' ? 'reject'
        : ($rawDecision === 'pending'
            ? 'pending-host-allow' : 'approve');
    $status = strtolower(trim((string)($body['status'] ?? '')));
    $reason = preg_replace('/[^a-z0-9-]+/', '-', $status);
    $reason = trim((string)$reason, '-');
    if (str_starts_with($reason, 'rejected-')) {
        $reason = substr($reason, 9);
    }
    if ($reason === '' || strlen($reason) > 80) {
        $reason = $decision === 'reject' ? 'host-rejected'
            : ($decision === 'pending-host-allow'
                ? 'awaiting-host-allow' : 'applied');
    }
    $prior = $room['decisions'][(string)$seq] ?? null;
    // A superseded request stays superseded: a late ack
    // must not revert the phones' canonical topic to a
    // request the host already moved past.
    if ($seq > 0 && $seq <= $room['seq'] && $prior !== 'superseded') {
        $store['rooms'][$roomId]['decisions'][(string)$seq] = $decision;
        $store['rooms'][$roomId]['decision_reasons'][(string)$seq] = $reason;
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
        /* acked_seq = host processed through here (m114):
           a terminal reject is processed too. Leaving acked
           behind on reject read as a stalled host (acked 2
           of latest 4) long after the host had ruled.
           Pending does not advance it. */
        if ($decision === 'approve' || $decision === 'reject') {
            $store['rooms'][$roomId]['acked_seq'] =
                max($room['acked_seq'], $seq);
        }
        if ($decision === 'approve') {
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
                    if ($prior !== 'approve' && !empty($event['skin'])
                        && !empty($event['topic_id'])) {
                        cap_events_queue($roomId,
                            (string)($room['room_code'] ?? ''),
                            'room.advance_confirmed',
                            ['room_code' => (string)($room['room_code'] ?? ''),
                             'skin' => (string)$event['skin'],
                             'topic_id' => (string)$event['topic_id'],
                             'seq' => $seq]);
                    }
                }
                break;
            }
        }
    }
    return cap_room_public($store['rooms'][$roomId])
        + ['decisions' => $store['rooms'][$roomId]['decisions']];
}

/* Host map/skin switch report (item 25): the host phone names the
   map it is showing now. Recorded verbatim (validated map id only);
   cap_skin_switch_state derives the new-room signal for
   room_status. The room's own skin never changes here. */
function cap_host_skin_switch(array &$store, array $room, string $roomId, array $body): array {
    $hostSkin = $body['host_skin'] ?? null;
    if (!cap_valid_skin_id($hostSkin)) {
        return ['_code' => 400, 'error' => 'invalid_host_skin',
            'error_description' => 'host_skin_switch needs host_skin as a map id'];
    }
    $store['rooms'][$roomId]['host_skin'] = $hostSkin;
    $store['rooms'][$roomId]['host_skin_reported_at'] = gmdate('c');
    return cap_room_public($store['rooms'][$roomId]);
}

/* Host-console rating sync (2026-12-27): the host device may
   start rating (pick a Host profile in Stager) or go console
   only AFTER the room/binding was created. Without this, the
   server kept the create-time host_profile_uuid forever: a
   console-created room stayed console-only to Sage (no ghost,
   no receipt, never addressed) and a rating-created room kept
   claiming a profile the host had dropped. The host phone
   (host_secret holder) reports its current claim here; null is
   the explicit console-only claim, a UUID is the rating
   profile. room_status host_profile_uuid + participants.host
   are the live authority over any copied prompt's initial
   host line. Idempotent: re-reporting the same claim dedupes. */
function cap_host_profile(array &$store, array $room, string $roomId, array $body): array {
    if (!empty($room['breakout'])) {
        return ['_code' => 403, 'error' => 'breakout_host_profile_forbidden',
            'error_description' => 'a subgroup connection cannot set the whole-room host profile'];
    }
    if (!array_key_exists('host_profile_uuid', $body)) {
        return ['_code' => 400, 'error' => 'invalid_host_profile_uuid',
            'error_description' => 'host_profile needs host_profile_uuid as a UUID, or null for a console-only host'];
    }
    $hostProfile = $body['host_profile_uuid'];
    if ($hostProfile !== null && !cap_is_uuid($hostProfile)) {
        return ['_code' => 400, 'error' => 'invalid_host_profile_uuid',
            'error_description' => 'host_profile_uuid must be a UUID or null for a console-only host'];
    }
    $next = $hostProfile === null ? null : strtolower($hostProfile);
    $prior = $room['host_profile_uuid'] ?? null;
    $deduped = $prior === $next;
    if (!$deduped) {
        $store['rooms'][$roomId]['host_profile_uuid'] = $next;
        $store['rooms'][$roomId]['host_profile_updated_at'] = gmdate('c');
    }
    return cap_room_public($store['rooms'][$roomId]) + [
        'host_console_only' => $next === null,
        'host_profile_deduped' => $deduped,
    ];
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
        if ($action === 'host_disconnect_facilitator') return cap_host_disconnect_facilitator($store, $room, $roomId, $body);
        if ($action === 'host_skin_switch') return cap_host_skin_switch($store, $room, $roomId, $body);
        if ($action === 'host_profile') return cap_host_profile($store, $room, $roomId, $body);
        if ($action === 'host_focus') return cap_host_focus($store, $room, $roomId, $body);
        if ($action === 'host_comment') return cap_host_comment($store, $room, $roomId, $body);
        if ($action === 'host_private_ask') return cap_host_private_ask($store, $room, $roomId, $body);
        if ($action === 'host_lost_signal') return cap_host_lost_signal($store, $room, $roomId, $body);
        if ($action === 'host_pulse_signal') return cap_host_pulse_signal($store, $room, $roomId, $body);
        if ($action === 'host_flow_ledger') return cap_host_flow_ledger($store, $room, $roomId, $body);
        if ($action === 'host_breakout_decision') return cap_host_breakout_decision($store, $room, $roomId, $body);
        if ($action === 'host_carryover') return cap_host_carryover($store, $room, $roomId, $body);
        if ($action === 'host_session_consent_open') return cap_host_session_consent_open($store, $room, $roomId, $body);
        if ($action === 'host_session_publish') return cap_host_session_publish($store, $room, $roomId, $body);
        if ($action === 'host_session_revoke') return cap_host_session_revoke($store, $room, $roomId, $body);
        if ($action === 'host_floor') return cap_host_floor($store, $room, $roomId, $body);

        if ($action === 'host_rating_state') return cap_host_rating_state($store, $room, $roomId, $body);
        if ($action === 'host_conversational_counters') return cap_host_conversational_counters($store, $room, $roomId, $body);

        if ($action === 'host_tabletop_response') return cap_host_tabletop_response($store, $room, $roomId, $body);
        if ($action === 'host_ghost_state') return cap_host_ghost_state($store, $room, $roomId, $body);
        if ($action === 'host_config') return cap_host_config($store, $room, $roomId, $body);
        if ($action === 'ack') return cap_host_ack($store, $room, $roomId, $body);
        // Item 25: every poll also reports the map the host phone
        // is showing, so an in-place skin switch surfaces in
        // room_status.skin_switch within one poll cycle.
        if (cap_valid_skin_id($body['host_skin'] ?? null)) {
            $store['rooms'][$roomId]['host_skin'] = $body['host_skin'];
            $store['rooms'][$roomId]['host_skin_reported_at'] = gmdate('c');
            $room['host_skin'] = $body['host_skin'];
            $room['host_skin_reported_at'] =
                $store['rooms'][$roomId]['host_skin_reported_at'];
        }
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
            if (($b['room_id'] ?? '') === $roomId
                && ($b['status'] ?? 'active') === 'active') $bound++;
        }
        return cap_room_public($room) + [
            'events' => array_slice($events, 0, 100),
            'bound_clients' => $bound,
            'event_deliveries' => function_exists('cap_events_recent_deliveries')
                ? cap_events_recent_deliveries($roomId, 20) : [],
            'event_subscriptions' => function_exists('cap_events_active_subscriptions')
                ? cap_events_active_subscriptions($roomId, $store)
                : ['active_count' => 0, 'events' => []],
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

    if ($action === 'session_consent_tap') {
        $r = cap_store_update('rooms', function (array &$store) use ($body) {
            cap_prune_rooms($store);
            return cap_session_consent_tap($store, $body);
        });
        $code = $r['_code'] ?? 200; unset($r['_code']);
        cap_send_json($code, $r); return;
    }
    if ($action === 'session_withdraw') {
        /* Participant withdraw, direct from their device. */
        $ok = is_string($body['map'] ?? null)
            && is_string($body['hash'] ?? null)
            && is_string($body['seat_id'] ?? null)
            && is_string($body['withdraw_secret'] ?? null)
            && cap_session_withdraw($body['map'],
                $body['hash'], $body['seat_id'],
                $body['withdraw_secret']);
        cap_send_json($ok ? 200 : 404,
            $ok ? ['withdrawn' => true]
                : ['error' => 'not_found']);
        return;
    }
    if ($action === 'session_consent_status') {
        $r = cap_session_consent_status(
            cap_store_read('rooms'), $body);
        $code = $r['_code'] ?? 200; unset($r['_code']);
        cap_send_json($code, $r); return;
    }
    if (in_array($action, ['poll', 'ack', 'close', 'host_focus', 'host_comment', 'host_private_ask', 'host_lost_signal', 'host_pulse_signal', 'host_flow_ledger', 'host_breakout_decision', 'host_carryover', 'host_session_consent_open', 'host_session_publish', 'host_session_revoke', 'host_floor', 'host_rating_state', 'host_ghost_state', 'host_config', 'host_tabletop_response', 'host_conversational_counters', 'host_skin_switch', 'host_profile', 'host_disconnect_facilitator'], true)) { cap_room_host_action($action, $body); return; }

    cap_send_json(400, ['error' => 'invalid_action',
        'error_description' => 'action must be create, poll, ack, host_focus, host_comment, host_private_ask, host_lost_signal, host_pulse_signal, host_flow_ledger, host_breakout_decision, host_carryover, host_session_consent_open, host_session_publish, host_session_revoke, session_consent_tap, session_consent_status, host_floor, host_rating_state, host_ghost_state, host_config, host_tabletop_response, host_conversational_counters, host_skin_switch, host_profile, host_disconnect_facilitator or close']);
}

function cap_room_by_code(array $store, string $code): ?array {
    foreach (($store['rooms'] ?? []) as $room) {
        if (($room['room_code'] ?? '') === $code && ($room['status'] ?? '') === 'open'
            && ($room['expires_at'] ?? 0) > time()) return $room;
    }
    return null;
}

/* bind_room tool: room_code + bind_secret -> opaque room_binding
   capability (hashed at rest, expires with the room). Item 28:
   one facilitator per room — this bind revokes every older binding
   for the room (the switch), records who bound for the host phone,
   and leaves the room_code untouched. */
function cap_bind_room(string $roomCode, string $bindSecret, ?string $subject,
        $facilitatorName = null, $clientName = null): array {
    $bindingToken = cap_token(32);
    $name = cap_facilitator_name_sanitize($facilitatorName, $clientName);
    $client = is_string($clientName) && trim($clientName) !== ''
        ? mb_substr(trim($clientName), 0, 60) : null;
    return cap_store_update('rooms', function (array &$store) use (
            $roomCode, $bindSecret, $subject, $bindingToken, $name, $client) {
        cap_prune_rooms($store);
        $room = cap_room_by_code($store, strtoupper(trim($roomCode)));
        if (!$room || !hash_equals($room['bind_secret_hash'], cap_hash($bindSecret))) {
            throw new RuntimeException('room not found or bind_secret wrong — ask the host for the current room code and bind secret (after Disconnect AI the host must copy a fresh Sage prompt; the room code does not change)');
        }
        if (!cap_room_age_gate_ok($room)) {
            throw new RuntimeException('this Sex room has no 18+ age-gate attestation; '
                . 'the host must pass the age gate and create a fresh room');
        }
        $roomId = $room['room_id'];
        $priorName = $store['rooms'][$roomId]['facilitator']['name'] ?? null;
        $revokedName = cap_revoke_room_bindings($store, $roomId,
            'replaced', $name);
        $replacedName = $priorName ?? $revokedName;
        $generation = (int)($store['rooms'][$roomId]['facilitator_generation'] ?? 0) + 1;
        $facilitator = [
            'name' => $name, 'client_name' => $client,
            'bound_at' => time(), 'generation' => $generation,
            'replaced_name' => $replacedName,
        ];
        $store['rooms'][$roomId]['facilitator'] = $facilitator;
        $store['rooms'][$roomId]['facilitator_generation'] = $generation;
        $store['bindings'][cap_hash($bindingToken)] = [
            'room_id' => $roomId, 'subject' => $subject,
            'created_at' => time(), 'expires_at' => $room['expires_at'],
            'status' => 'active', 'facilitator_name' => $name,
            'client_name' => $client, 'generation' => $generation,
        ];
        return ['room_binding' => $bindingToken,
            'room' => $store['rooms'][$roomId],
            'facilitator' => cap_facilitator_public($facilitator),
            'replaced_facilitator' => $replacedName];
    });
}

/* Resolve a room_binding to its room, or null. Read-only. A revoked
   (replaced/disconnected) binding never resolves. */
function cap_resolve_binding($bindingToken): ?array {
    if (!is_string($bindingToken) || $bindingToken === '') return null;
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
    if (!is_array($binding) || ($binding['expires_at'] ?? 0) < time()) return null;
    if (($binding['status'] ?? 'active') !== 'active') return null;
    $room = $store['rooms'][$binding['room_id']] ?? null;
    if (!is_array($room) || ($room['status'] ?? '') !== 'open'
        || ($room['expires_at'] ?? 0) < time()) return null;
    return ['binding' => $binding, 'room' => $room];
}

/* Explicit disconnected status for a revoked binding (item 28):
   the old facilitator learns it was replaced/disconnected, by whom,
   and that it must not rebind unless the host copies it a fresh
   prompt. Null when the token is not a known revoked binding. */
function cap_binding_disconnected_message($bindingToken): ?string {
    if (!is_string($bindingToken) || $bindingToken === '') return null;
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
    if (!is_array($binding) || ($binding['status'] ?? 'active') === 'active') {
        return null;
    }
    $room = $store['rooms'][$binding['room_id']] ?? null;
    $code = is_array($room) ? ($room['room_code'] ?? '') : '';
    if (($binding['revoked_reason'] ?? '') === 'host_disconnect') {
        return 'DISCONNECTED: the host pressed Disconnect AI and disconnected '
            . 'you from room ' . $code . '. You are no longer the Sage; '
            . 'stop facilitating and do not call room tools with this '
            . 'room_binding. Do not rebind unless the host copies you a fresh '
            . 'Sage prompt.';
    }
    return 'DISCONNECTED: you were replaced as Sage of room ' . $code
        . ' by ' . ($binding['replaced_by'] ?? 'another AI')
        . ' — one Sage binds a room at a time and the newest bind wins. '
        . 'Stop facilitating and do not call room tools with this '
        . 'room_binding. Do not rebind unless the host copies you a fresh '
        . 'Sage prompt.';
}

/* show_topic with a binding records a focus event for the host to
   poll. Outside-agenda topics still record an event (in_agenda
   false) — the host approves or rejects via ack; nothing is
   silently dropped and nothing auto-approves. */
function cap_record_focus_event(string $bindingToken, string $skin, string $topicId): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken, $skin, $topicId) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
        if (!is_array($binding) || ($binding['status'] ?? 'active') !== 'active') return null;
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
