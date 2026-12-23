<?php
declare(strict_types=1);
/* Voice typed-ask helpers (verbatim split from voice-token.php,
 * 2026-12-22; maintainability only, zero behavior change). The
 * facilitator chat-binding helpers and the typed Steward
 * ask/answer store that ride the voice assignment row, in their
 * original relative order. Function declarations only -- no
 * top-level statements, no output -- the same shape as
 * bootstrap.php and clock-lib.php beside it, so a direct web
 * request to this file defines functions and does nothing else.
 * strict_types matches the endpoint file these bodies came from,
 * so call coercion inside them is unchanged. Audience
 * whitelists and text caps below are load-bearing (the BYOK
 * audience bugs of 2026-12-22): do not narrow them. */

function mcpBindEnc($dataDir, $input) {
    $b = $input['mcp_binding'] ?? null;
    if (!is_array($b)) return null;
    $id = (string)($b['binding_id'] ?? '');
    $secret = (string)($b['host_secret'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,128}$/', $id) ||
        strlen($secret) < 8 || strlen($secret) > 256) return null;
    $enc = encryptVoiceSecret($dataDir,
        (string)json_encode(['binding_id' => $id, 'host_secret' => $secret]));
    return $enc === null ? null : json_encode($enc);
}
function mcpBindDec($dataDir, $row) {
    if (empty($row['mcp_bind_enc'])) return null;
    $plain = decryptVoiceSecret($dataDir,
        json_decode((string)$row['mcp_bind_enc'], true));
    $b = $plain === null ? null : json_decode($plain, true);
    return is_array($b) && !empty($b['binding_id']) ? $b : null;
}
function cleanTypedAsks($input) {
    $list = $input['typed_asks'] ?? $input['typedAsks']
        ?? $input['private_asks'] ?? $input['privateAsks'] ?? null;
    if (!is_array($list)) return [];
    $out = [];
        /* 50, matching mergeTypedAsks cap: slice(0,10)
           silently dropped ack/partial/result asks past
           ten while the host cleared all sent ids —
           ack lost, watchdog saw a running generation
           as never-acked (2026-12-23). */
    foreach (array_slice($list, 0, 50) as $ask) {
        if (!is_array($ask)) continue;
        $id = (string)($ask['id'] ?? $ask['client_ask_id']
            ?? $ask['clientId'] ?? '');
        $seat = (string)($ask['seat_id'] ?? $ask['seatId']
            ?? $ask['senderId'] ?? '');
        $text = trim((string)($ask['text'] ?? ''));
        if (!vId($id) || !vId($seat) || $text === '') continue;
        /* BYOK result (Jason 2026-12-22): host-generated text
           returning to the worker. Dropping this audience to
           'group' (the old whitelist) meant the worker treated
           the generated reply as a participant turn and the
           pending BYOK generation timed out every time. */
        $audience = ($ask['audience'] ?? '') === 'steward_only'
            ? 'steward_only'
            : (($ask['audience'] ?? '') === 'start_cue'
                ? 'start_cue'
                : (($ask['audience'] ?? '') === 'topic_context'
                    ? 'topic_context'
                    : (($ask['audience'] ?? '') === 'steward_model'
                        ? 'steward_model'
                        : (($ask['audience'] ?? '')
                            === 'byok_llm_result'
                            ? 'byok_llm_result'
                            : (($ask['audience'] ?? '')
                                === 'byok_llm_partial'
                                ? 'byok_llm_partial'
                                : (($ask['audience'] ?? '')
                                    === 'voice_choice'
                                    ? 'voice_choice'
                                    : 'group'))))));
        $out[] = ['id' => $id, 'seat_id' => $seat,
            'audience' => $audience,
            'anonymous' => !empty($ask['anonymous']),
            'topic_id' => vId($ask['topic_id'] ?? '', 64)
                ? $ask['topic_id'] : null,
            'topic_context' => mb_substr(trim((string)
                ($ask['topic_context'] ?? '')), 0, 800),
            'steward_model' => preg_match(
                '/^[A-Za-z0-9][A-Za-z0-9._:\/-]{0,119}$/',
                (string)($ask['steward_model'] ?? ''))
                ? (string)$ask['steward_model'] : '',
            'facilitator_voice' => in_array(
                (string)($ask['facilitator_voice'] ?? ''),
                ['af_heart', 'af_bella', 'af_nicole',
                 'af_kore', 'af_sarah', 'af_aoede'], true)
                ? (string)$ask['facilitator_voice'] : '',
            'steward_voice' => in_array(
                (string)($ask['steward_voice'] ?? ''),
                ['af_heart', 'af_bella', 'af_nicole',
                 'af_kore', 'af_sarah', 'af_aoede'], true)
                ? (string)$ask['steward_voice'] : '',
            'text' => mb_substr($text, 0,
                $audience === 'byok_llm_result' ? 3900 : 1000)];
    }
    return $out;
}
/* Steward brain + Discord voice picks, durable on the
   assignment row (Jason, 2026-12-22 live break): the host
   sent steward_model once as a control ask, the bot acked
   and cleared it, then a bot rebuild/reclaim started a
   fresh session with no model — Discord voice turns carry
   no model of their own, so every spoken turn answered
   "answer brain isn't configured" while the host UI showed
   BYOK Gemini selected. The host's sent-cache also meant
   it never re-sent. So the choice is stored server-side
   from every host relay (top-level field, or any typed ask
   carrying it) and handed back on claim/update; a worker
   restart/reclaim restores the brain and picked voices
   with no host action. Null = not sent this relay (keep
   stored); '' = host chose Default (clear). */
function stewardModelFromInput($input) {
    if (array_key_exists('steward_model', $input)) {
        $m = (string)($input['steward_model'] ?? '');
        return preg_match(
            '/^[A-Za-z0-9][A-Za-z0-9._:\/-]{0,119}$/', $m)
            ? $m : '';
    }
    $found = null;
    foreach (cleanTypedAsks($input) as $ask) {
        if (($ask['audience'] ?? '') === 'steward_model')
            return (string)($ask['steward_model'] ?? '');
        if (($ask['steward_model'] ?? '') !== '')
            $found = (string)$ask['steward_model'];
    }
    return $found;
}
function discordVoicesFromInput($input) {
    $pick = function ($v) {
        return in_array((string)$v,
            ['af_heart', 'af_bella', 'af_kore',
             'af_sarah', 'af_aoede'], true)
            ? (string)$v : null;
    };
    $fac = $pick($input['facilitator_voice'] ?? null);
    $stew = $pick($input['steward_voice'] ?? null);
    if ($fac === null && $stew === null) {
        foreach (cleanTypedAsks($input) as $ask) {
            if (($ask['audience'] ?? '') !== 'voice_choice')
                continue;
            $fac = $pick($ask['facilitator_voice'] ?? null);
            $stew = $pick($ask['steward_voice'] ?? null);
        }
    }
    return [$fac, $stew];
}
/* Bound topic, durable on the assignment row (Jason,
   2026-12-22 23:52, build 2349: facilitator said no
   topic set yet in a room with a bound agenda). Same
   one-shot trap as the brain: topic rode a single
   topic_context control ask the bot acked and cleared,
   the host sent-cache never re-sent, and Discord voice
   turns carry no topic of their own — so a rebuilt or
   reclaimed worker prompted "none set yet" forever.
   Stored from every host relay (top-level topic_id /
   topic_context, or any typed ask carrying them for
   older hosts) and handed back on claim/update. Null =
   not sent this relay (keep stored); '' = host relayed
   no bound topic (clear). Context text (topic name,
   question, poles) is encrypted at rest like typed
   asks; the id rides plain like steward_model. */
function topicFromInput($input) {
    if (array_key_exists('topic_context', $input)
            || array_key_exists('topic_id', $input)) {
        $ctx = mb_substr(trim((string)
            ($input['topic_context'] ?? '')), 0, 800);
        $id = vId($input['topic_id'] ?? '', 64)
            ? (string)$input['topic_id'] : '';
        return [$id, $ctx];
    }
    $found = null;
    foreach (cleanTypedAsks($input) as $ask) {
        if (($ask['topic_context'] ?? '') !== ''
                || !empty($ask['topic_id'])) {
            $found = [(string)($ask['topic_id'] ?? ''),
                (string)($ask['topic_context'] ?? '')];
            if (($ask['audience'] ?? '') === 'topic_context')
                return $found;
        }
    }
    return $found;
}
function topicContextEnc($dataDir, $ctx) {
    if ($ctx === null) return null;
    if ($ctx === '') return '';
    $enc = encryptVoiceSecret($dataDir, $ctx);
    return $enc === null ? null : json_encode($enc);
}
function topicContextDec($dataDir, $row) {
    if (!isset($row['topic_context_enc'])
            || $row['topic_context_enc'] === null) return null;
    if ($row['topic_context_enc'] === '') return '';
    $plain = decryptVoiceSecret($dataDir,
        json_decode((string)$row['topic_context_enc'], true));
    return $plain === null ? null : $plain;
}
function livekitVoicesFromInput($input) {
    $pick = function ($v) {
        return in_array((string)$v, ['Selene', 'Ashley'], true)
            ? (string)$v : null;
    };
    return [$pick($input['livekit_facilitator_voice'] ?? null),
        $pick($input['livekit_steward_voice'] ?? null)];
}
function typedAsksEnc($dataDir, $asks) {
    if (!$asks) return null;
    $enc = encryptVoiceSecret($dataDir,
        (string)json_encode(array_values($asks)));
    return $enc === null ? null : json_encode($enc);
}
function typedAsksDec($dataDir, $row) {
    if (empty($row['typed_asks_enc'])) return [];
    $plain = decryptVoiceSecret($dataDir,
        json_decode((string)$row['typed_asks_enc'], true));
    $asks = $plain === null ? null : json_decode($plain, true);
    return is_array($asks) ? $asks : [];
}
function mergeTypedAsks($existing, $incoming) {
    $byId = [];
    foreach (array_merge($existing ?: [], $incoming ?: []) as $ask) {
        if (is_array($ask) && !empty($ask['id'])) {
            $byId[$ask['id']] = $ask;
        }
    }
    return array_slice(array_values($byId), -50);
}
/* Answered asks leave the assignment (2026-12-21: asks were
   never cleared server-side, so every poll replayed them and a
   worker restart re-answered the whole queue). */
function clearTypedAsks($db, $dataDir, $sessionId, $scope, $ids) {
    $ids = array_values(array_filter(array_map(
        fn($i) => is_string($i) && vId($i) ? $i : null,
        (array)$ids)));
    if (!$ids) return 0;
    $stmt = $db->prepare('SELECT assignment_id, typed_asks_enc
        FROM voice_assignments WHERE session_id = :sid
        AND scope = :scope
        AND status IN (\'pending\', \'claimed\')');
    $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $res = $stmt->execute(); $cleared = 0;
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        $asks = typedAsksDec($dataDir, $row);
        $kept = array_values(array_filter($asks,
            fn($a) => !in_array($a['id'] ?? '', $ids, true)));
        if (count($kept) === count($asks)) continue;
        $cleared += count($asks) - count($kept);
        $upd = $db->prepare('UPDATE voice_assignments
            SET typed_asks_enc = :asks
            WHERE assignment_id = :id');
        $upd->bindValue(':asks', typedAsksEnc($dataDir, $kept),
            SQLITE3_TEXT);
        $upd->bindValue(':id', $row['assignment_id'],
            SQLITE3_TEXT);
        $upd->execute();
    }
    return $cleared;
}
function storeTypedAnswers($db, $dataDir, $sessionId, $scope,
        $input, $now) {
    $list = $input['typed_answers'] ?? $input['answers'] ?? null;
    if (!is_array($list)) return 0;
    $stored = 0; $answeredIds = [];
    foreach (array_slice($list, 0, 20) as $ans) {
        if (!is_array($ans)) continue;
        $id = (string)($ans['id'] ?? $ans['ask_id'] ?? '');
        $seat = (string)($ans['seat_id'] ?? $ans['seatId'] ?? '');
        $text = trim((string)($ans['answerText']
            ?? $ans['text'] ?? ''));
        /* BYOK request (Jason 2026-12-22): worker->host
           generation request. Same whitelist bug as above:
           stored as 'group', the host never recognised it,
           never generated, worker hit byok_host_timeout. */
        $audience = ($ans['audience'] ?? '') === 'steward_only'
            ? 'steward_only'
            : (($ans['audience'] ?? '') === 'byok_llm_request'
                ? 'byok_llm_request'
                : (($ans['audience'] ?? '') === 'voice_transcript'
                    ? 'voice_transcript'
                    : (($ans['audience'] ?? '') === 'discord_invite'
                        ? 'discord_invite'
                        : (($ans['audience'] ?? '') === 'discord_state'
                            ? 'discord_state' : 'group'))));
        if (!vId($id) || !vId($seat) || $text === '') continue;
        /* A Steward-alone answer that claims it was relayed
           is refused outright: relayed:false is the contract. */
        if ($audience === 'steward_only'
            && ($ans['relayed'] ?? false) === true) continue;
        $enc = encryptVoiceSecret($dataDir,
            mb_substr($text, 0,
                $audience === 'byok_llm_request' ? 12000 : 2000));
        if ($enc === null) continue;
        $stmt = $db->prepare('INSERT OR IGNORE INTO
            voice_typed_answers (session_id, scope, answer_id,
            seat_id, audience, text_enc, created_at)
            VALUES (:sid, :scope, :id, :seat, :aud, :enc, :now)');
        $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
        $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
        $stmt->bindValue(':id', $id, SQLITE3_TEXT);
        $stmt->bindValue(':seat', $seat, SQLITE3_TEXT);
        $stmt->bindValue(':aud', $audience, SQLITE3_TEXT);
        $stmt->bindValue(':enc', json_encode($enc), SQLITE3_TEXT);
        $stmt->bindValue(':now', $now, SQLITE3_INTEGER);
        $stmt->execute();
        $stored += $db->changes();
        /* Stored now or already stored: either way the ask is
           answered and must not replay. */
        $answeredIds[] = $id;
    }
    clearTypedAsks($db, $dataDir, $sessionId, $scope,
        $answeredIds);
    return $stored;
}
/* Answers are acked, not fetch-once (2026-12-21: deleting on
   fetch lost Steward-alone answers whenever routing failed
   after the fetch). Fetch replays unacked answers; the host
   acks ids only after routing succeeds, and ack deletes. */
function ackTypedAnswers($db, $sessionId, $scope, $ids) {
    $deleted = 0;
    foreach (array_slice((array)$ids, 0, 50) as $id) {
        if (!is_string($id) || !vId($id)) continue;
        $del = $db->prepare('DELETE FROM voice_typed_answers
            WHERE session_id = :sid AND scope = :scope
            AND answer_id = :id');
        $del->bindValue(':sid', $sessionId, SQLITE3_TEXT);
        $del->bindValue(':scope', $scope, SQLITE3_TEXT);
        $del->bindValue(':id', $id, SQLITE3_TEXT);
        $del->execute();
        $deleted += $db->changes();
    }
    return $deleted;
}
function fetchTypedAnswers($db, $dataDir, $sessionId, $scope) {
    /* BYOK requests first, then oldest, 50 deep: oldest-
       20 starved a generation request behind unacked
       transcripts/answers forever — host never acked,
       repost queued behind the same wall (live
       2026-12-23 15:04 ack_age -1 heartbeats 0). */
    $stmt = $db->prepare('SELECT * FROM voice_typed_answers
        WHERE session_id = :sid AND scope = :scope
        ORDER BY (audience = \'byok_llm_request\') DESC,
            created_at ASC LIMIT 50');
    $stmt->bindValue(':sid', $sessionId, SQLITE3_TEXT);
    $stmt->bindValue(':scope', $scope, SQLITE3_TEXT);
    $res = $stmt->execute();
    $out = [];
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        $text = decryptVoiceSecret($dataDir,
            json_decode((string)$row['text_enc'], true));
        if ($text === null) {
            /* Undecryptable can never route; drop it so it
               cannot block the replay queue forever. */
            ackTypedAnswers($db, $sessionId, $scope,
                [$row['answer_id']]);
            continue;
        }
        $out[] = ['id' => $row['answer_id'],
            'seat_id' => $row['seat_id'],
            'audience' => $row['audience'],
            'answerText' => $text,
            'relayed' => $row['audience'] !== 'steward_only'
                && $row['audience'] !== 'byok_llm_request'];
    }
    return $out;
}
