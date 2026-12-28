<?php
/* Public serve route for shareable session artifacts
   (Jason, 2026-12-27). The document-root .htaccess rewrites
   /<map>/sessions/<hash>.html here; the bytes live outside
   the docroot in capades-data (see session-artifact.php for
   why). GET serves the page; POST {action:"revoke", map,
   hash, revoke_token} deletes it with the one-time token
   the host received at publish, so revocation still works
   after the room itself has expired. */
declare(strict_types=1);

require_once __DIR__ . '/lib.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $body = json_decode((string)file_get_contents('php://input'),
        true);
    if (!is_array($body)) $body = $_POST;
    $ok = (($body['action'] ?? '') === 'revoke'
        && is_string($body['map'] ?? null)
        && is_string($body['hash'] ?? null)
        && is_string($body['revoke_token'] ?? null)
        && cap_session_revoke_with_token($body['map'],
            $body['hash'], $body['revoke_token']))
        /* Participant withdraw: anyone named on the page can
           take it down with the secret their device kept at
           consent time, no host needed. */
        || (($body['action'] ?? '') === 'withdraw'
        && is_string($body['map'] ?? null)
        && is_string($body['hash'] ?? null)
        && is_string($body['seat_id'] ?? null)
        && is_string($body['withdraw_secret'] ?? null)
        && cap_session_withdraw($body['map'], $body['hash'],
            $body['seat_id'], $body['withdraw_secret']));
    cap_send_json($ok ? 200 : 404,
        $ok ? ['revoked' => true]
            : ['error' => 'not_found']);
}

if ($method !== 'GET' && $method !== 'HEAD') {
    cap_send_json(405, ['error' => 'invalid_request',
        'error_description' => 'GET a session page, or POST '
            . 'a revoke with its token']);
}

$map = (string)($_GET['map'] ?? '');
$hash = (string)($_GET['hash'] ?? '');
[$status, $html] = cap_session_serve($map, $hash);

http_response_code($status);
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'none'; "
    . "style-src 'unsafe-inline'; script-src 'unsafe-inline'; "
    . "img-src data:; base-uri 'none'; form-action 'none'; "
    . "frame-ancestors 'none'");
if ($status !== 200 || $html === null) {
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="en"><head>'
        . '<meta charset="utf-8"><meta name="robots" '
        . 'content="noindex,nofollow"><title>Not found</title>'
        . '</head><body><p>This session page is not here — '
        . 'it may have expired or been revoked by its host.'
        . '</p><p><a href="https://capades.io/">FlexCapades'
        . '</a></p></body></html>';
    exit;
}
header('Content-Type: text/html; charset=utf-8');
if ($method !== 'HEAD') echo $html;
