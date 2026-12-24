<?php
/* Capades room host endpoints — https://capades.io/mcp/room
   The host phone creates a room (skin, agenda, host profile UUID),
   then polls for focus events the AI posts via show_topic, acks
   (approve/reject) them, and closes the room. Capability secrets:
   host_secret (poll/ack/close, stays on the host phone) and
   bind_secret (handed to the AI for bind_room). Both returned once
   at create, stored only as sha256 hashes, expire with the room.
   CORS open: the host app runs on another capades.io origin and the
   secrets are the authorization. */
declare(strict_types=1);

require_once __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    cap_cors();
    http_response_code(204);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    cap_send_json(405, ['error' => 'invalid_request',
        'error_description' => 'POST {action: create|poll|ack|close, ...}']);
}
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) $body = $_POST;
try {
    cap_handle_room($body);
} catch (Throwable $e) {
    cap_send_json(500, ['error' => 'server_error',
        'error_description' => $e->getMessage()]);
}
