<?php
/* Private ask / Steward (Jason, 2026-12-21; sealed 23:54):
   a participant asks Steward (AI alone) a question the host
   and facilitator never see and that is never broadcast.
   The words travel only to the Steward voice worker through
   the typed-ask assignment channel and back sealed to the
   asker. This MCP path carries NO words at all: the relay
   posts an aggregate signal only (hashed seat for dedupe,
   topic, kind, time), and even an old client that still
   sends text/name has them discarded here, never stored.
   room_status.private_asks is always empty; the facilitator
   sees only the anonymized aggregate steward_signal (band
   several/many + shared topic past threshold, no names,
   seats, exact counts, or words). answer_private_ask is
   refused: Steward-alone words cannot be answered by the
   facilitator because the facilitator never receives them.
   Legacy stored asks are cleared on sight so pre-seal text
   can never be picked up. Veiled askers anonymous.
   Confidant/Companion briefs never ride this channel.
   Private asks are never record_note material. */
declare(strict_types=1);

const CAP_PRIVATE_ASK_MAX_CHARS = 1000;
const CAP_PRIVATE_ANSWER_MAX_CHARS = 2000;
const CAP_PRIVATE_ASK_PENDING_PER_SEAT = 3;
const CAP_PRIVATE_ASK_PER_SEAT_HOUR = 10;
const CAP_PRIVATE_ASK_TTL = 3600;
const CAP_STEWARD_SIGNAL_WINDOW = 600;

/* Seal: any legacy stored private asks (pre-seal rows with
   text) are destroyed, never picked up or answered. */
function cap_private_ask_prune(array &$room): void {
    $room['private_asks'] = [];
}

function cap_host_private_ask(array &$store, array $room,
        string $roomId, array $body): array {
    /* Aggregate signal only. $body text/name from an old
       client are deliberately never read into storage. */
    $seatId = (string)($body['seat_id'] ?? '');
    $askId = (string)($body['client_ask_id'] ?? '');
    $topicId = $body['topic_id'] ?? null;
    $kind = ($body['kind'] ?? 'question') === 'catch_up'
        ? 'catch_up' : 'question';
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $seatId)
        || !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $askId)
        || ($topicId !== null && (!is_string($topicId)
            || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $topicId)))) {
        return ['_code' => 400, 'error' => 'invalid_private_ask',
            'error_description' => 'host_private_ask is aggregate-only: seat_id, client_ask_id, valid topic_id; words are never accepted or stored'];
    }
    cap_private_ask_prune($store['rooms'][$roomId]);
    $seatHash = substr(hash('sha256',
        $roomId . '|' . $seatId), 0, 16);
    $askHash = substr(hash('sha256',
        $roomId . '|ask|' . $askId), 0, 16);
    $sig = &$store['rooms'][$roomId]['steward_signal_log'];
    if (!is_array($sig ?? null)) $sig = [];
    $sig = array_values(array_filter($sig, function ($e) {
        return (int)($e['at_ts'] ?? 0)
            >= time() - CAP_STEWARD_SIGNAL_WINDOW; }));
    foreach ($sig as $e) {
        if (($e['ask_hash'] ?? '') === $askHash) {
            return ['private_ask' => ['sealed' => true,
                'audience' => 'steward_only'],
                'deduped' => true];
        }
    }
    $recent = 0;
    foreach ($sig as $e) {
        if (($e['seat_hash'] ?? '') === $seatHash) $recent++;
    }
    if ($recent >= CAP_PRIVATE_ASK_PER_SEAT_HOUR) {
        return ['_code' => 429, 'error' => 'private_ask_rate_limited',
            'error_description' => 'too many private questions from this seat; wait for an answer'];
    }
    $sig[] = ['seat_hash' => $seatHash, 'ask_hash' => $askHash,
        'topic_id' => $topicId, 'kind' => $kind,
        'at_ts' => time()];
    return ['private_ask' => ['sealed' => true,
        'audience' => 'steward_only']];
}

/* No pickup exists. Calling this seals any legacy stored
   asks and returns empty, forever. */
function cap_pickup_private_asks(string $roomId): array {
    return cap_store_update('rooms', function (array &$store)
            use ($roomId) {
        if (isset($store['rooms'][$roomId]))
            cap_private_ask_prune($store['rooms'][$roomId]);
        return [];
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
    /* Aggregate only: no exact pending/awaiting counts. */
    return ['sealed' => true,
        'steward_signal' => cap_steward_signal_state($room)];
}

/* Facilitator answer: refused. Steward-alone words are
   never relayed to the facilitator, so there is nothing
   here to answer; Steward answers the asker directly. */
function cap_answer_private_ask(string $bindingToken,
        string $askId, string $text, string $clientId): ?array {
    return ['error' => 'steward_only_sealed'];
}
