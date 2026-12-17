<?php
/* Capades MCP shared library — OAuth 2.1 anonymous authorization
   server + room binding + partitioned ratings (2026-12-16).
   Canonical resource/issuer: https://capades.io/mcp
   All secrets, tokens, codes and ratings live OUTSIDE the docroot
   in ../../mcp-private/ (capades.io/mcp-private on the server).
   Nothing secret is ever in this tree or in git: the legacy bearer
   token and any server secret come from mcp-private/config.php,
   which packaging must never carry. Sex map held out pending
   privacy/age-gate review. */
declare(strict_types=1);

const CAP_ISSUER = 'https://capades.io/mcp';
const CAP_RESOURCE = 'https://capades.io/mcp';
const CAP_RESOURCE_ALIASES = ['https://capades.io/mcp', 'https://mcp.capades.io/mcp'];
const CAP_SCOPES = ['capades.read', 'capades.write'];
const CAP_ACCESS_TTL = 3600;
const CAP_REFRESH_TTL = 2592000;      // 30 days, rotated on every use
const CAP_CODE_TTL = 300;
const CAP_ROOM_TTL_DEFAULT = 14400;   // 4 hours
const CAP_ROOM_TTL_MAX = 43200;       // 12 hours

function cap_private_dir(): string {
    return __DIR__ . '/../../mcp-private';
}

function cap_ensure_private(): string {
    $dir = cap_private_dir();
    if (!is_dir($dir)) @mkdir($dir, 0770, true);
    return $dir;
}

/* Optional private config: ['token' => legacy bearer, 'secret' => hmac key].
   Missing config is fine — OAuth anonymous flow works without it;
   only the legacy Claude bearer lane needs the token. */
function cap_config(): array {
    $file = cap_private_dir() . '/config.php';
    if (!is_file($file)) return [];
    $cfg = require $file;
    return is_array($cfg) ? $cfg : [];
}

function cap_server_secret(): string {
    $cfg = cap_config();
    if (!empty($cfg['secret'])) return (string)$cfg['secret'];
    $file = cap_ensure_private() . '/server-secret.txt';
    if (is_file($file)) {
        $hit = trim((string)file_get_contents($file));
        if ($hit !== '') return $hit;
    }
    $secret = bin2hex(random_bytes(32));
    @file_put_contents($file, $secret . "\n", LOCK_EX);
    @chmod($file, 0600);
    return $secret;
}

function cap_cors(): void {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Headers: content-type, authorization, mcp-session-id, mcp-protocol-version');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Expose-Headers: WWW-Authenticate');
}

function cap_send_json(int $code, $body): void {
    http_response_code($code);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    cap_cors();
    echo is_string($body) ? $body : json_encode($body);
    exit;
}

function cap_uuid(): string {
    $b = random_bytes(16);
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x40);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4));
}

function cap_is_uuid($v): bool {
    return is_string($v) && (bool)preg_match(
        '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $v);
}

function cap_token(int $bytes = 32): string {
    return rtrim(strtr(base64_encode(random_bytes($bytes)), '+/', '-_'), '=');
}

function cap_hash(string $secret): string {
    return hash('sha256', $secret);
}

function cap_b64url(string $raw): string {
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}

/* Locked JSON store in the private dir. $fn receives the decoded
   array by reference and returns the value to hand back; the store
   is rewritten atomically-ish under the same lock. */
function cap_store_update(string $name, callable $fn) {
    $dir = cap_ensure_private();
    $file = $dir . '/' . $name . '.json';
    $fh = fopen($file, 'c+');
    if ($fh === false) throw new RuntimeException('private store unavailable');
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) $data = [];
    try {
        $result = $fn($data);
        $encoded = json_encode($data);
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, $encoded === false ? '{}' : $encoded);
        fflush($fh);
        return $result;
    } finally {
        flock($fh, LOCK_UN);
        fclose($fh);
    }
}

function cap_store_read(string $name): array {
    $file = cap_private_dir() . '/' . $name . '.json';
    if (!is_file($file)) return [];
    $data = json_decode((string)file_get_contents($file), true);
    return is_array($data) ? $data : [];
}

function cap_prune_oauth(array &$store): void {
    $now = time();
    foreach (['codes', 'access', 'refresh'] as $bucket) {
        foreach (($store[$bucket] ?? []) as $k => $row) {
            if (($row['exp'] ?? 0) < $now && empty($row['revoked_at'])) {
                // Keep revoked refresh rows until expiry so reuse of a
                // rotated token is still detectable as reuse.
                if ($bucket === 'refresh' && ($row['exp'] ?? 0) >= $now - CAP_REFRESH_TTL) continue;
                unset($store[$bucket][$k]);
            }
        }
    }
    foreach (($store['cimd_cache'] ?? []) as $k => $row) {
        if (($row['cached_until'] ?? 0) < $now) unset($store['cimd_cache'][$k]);
    }
}

function cap_prune_rooms(array &$store): void {
    $now = time();
    foreach (($store['rooms'] ?? []) as $id => $room) {
        if (($room['expires_at'] ?? 0) < $now) unset($store['rooms'][$id]);
    }
    foreach (($store['bindings'] ?? []) as $k => $binding) {
        if (($binding['expires_at'] ?? 0) < $now
            || !isset($store['rooms'][$binding['room_id'] ?? ''])) {
            unset($store['bindings'][$k]);
        }
    }
}

/* ---------- discovery metadata ---------- */

function cap_protected_resource_metadata(): array {
    return [
        'resource' => CAP_RESOURCE,
        'authorization_servers' => [CAP_ISSUER],
        'scopes_supported' => CAP_SCOPES,
        'bearer_methods_supported' => ['header'],
        'resource_name' => 'Capades topic widgets',
        'resource_documentation' => 'https://capades.io/mcp/',
    ];
}

function cap_authorization_server_metadata(): array {
    return [
        'issuer' => CAP_ISSUER,
        'authorization_endpoint' => CAP_ISSUER . '/authorize',
        'token_endpoint' => CAP_ISSUER . '/token',
        'registration_endpoint' => CAP_ISSUER . '/register',
        'response_types_supported' => ['code'],
        'grant_types_supported' => ['authorization_code', 'refresh_token'],
        'code_challenge_methods_supported' => ['S256'],
        'token_endpoint_auth_methods_supported' => ['none'],
        'scopes_supported' => CAP_SCOPES,
        'client_id_metadata_document_supported' => true,
        'authorization_response_iss_parameter_supported' => true,
        'service_documentation' => 'https://capades.io/mcp/',
    ];
}

function cap_www_authenticate(string $scope, string $error = ''): string {
    $challenge = 'Bearer resource_metadata="https://capades.io/.well-known/oauth-protected-resource/mcp"'
        . ', scope="' . $scope . '"';
    if ($error !== '') {
        $challenge .= ', error="' . $error . '"'
            . ', error_description="Link Capades to continue — no account needed, anonymous profile"';
    }
    return $challenge;
}

/* ---------- clients: DCR + CIMD public clients ---------- */

function cap_valid_redirect_uri(string $uri): bool {
    $p = parse_url($uri);
    if (!$p || empty($p['host']) || isset($p['fragment'])) return false;
    if (($p['scheme'] ?? '') === 'https') return true;
    // Loopback http is allowed for native/dev clients (RFC 8252).
    return ($p['scheme'] ?? '') === 'http'
        && in_array(strtolower($p['host']), ['localhost', '127.0.0.1', '::1'], true);
}

function cap_register_client(array $body): void {
    $redirects = $body['redirect_uris'] ?? null;
    if (!is_array($redirects) || !$redirects) {
        cap_send_json(400, ['error' => 'invalid_redirect_uri',
            'error_description' => 'redirect_uris is required']);
    }
    foreach ($redirects as $uri) {
        if (!is_string($uri) || !cap_valid_redirect_uri($uri)) {
            cap_send_json(400, ['error' => 'invalid_redirect_uri',
                'error_description' => 'redirect_uri must be https (or loopback http), no fragment']);
        }
    }
    $authMethod = $body['token_endpoint_auth_method'] ?? 'none';
    if ($authMethod !== 'none') {
        cap_send_json(400, ['error' => 'invalid_client_metadata',
            'error_description' => 'only public clients (token_endpoint_auth_method=none, PKCE S256)']);
    }
    $grants = $body['grant_types'] ?? ['authorization_code', 'refresh_token'];
    if (!is_array($grants)
        || array_diff($grants, ['authorization_code', 'refresh_token'])) {
        cap_send_json(400, ['error' => 'invalid_client_metadata',
            'error_description' => 'grant_types must be authorization_code and/or refresh_token']);
    }
    $clientId = cap_uuid();
    $client = [
        'client_id' => $clientId,
        'client_id_issued_at' => time(),
        'client_name' => is_string($body['client_name'] ?? null) ? $body['client_name'] : 'MCP client',
        'redirect_uris' => array_values($redirects),
        'grant_types' => array_values($grants),
        'response_types' => ['code'],
        'token_endpoint_auth_method' => 'none',
        'scope' => implode(' ', CAP_SCOPES),
    ];
    cap_store_update('oauth', function (array &$store) use ($client) {
        cap_prune_oauth($store);
        $store['clients'][$client['client_id']] = $client;
        return null;
    });
    cap_send_json(201, $client);
}

/* CIMD: client_id is an https URL to a metadata document whose own
   client_id must match the URL. Fetched with SSRF guards and cached. */
function cap_fetch_cimd(string $clientId): ?array {
    $p = parse_url($clientId);
    if (!$p || ($p['scheme'] ?? '') !== 'https' || empty($p['host'])
        || empty($p['path']) || $p['path'] === '/') return null;
    $host = strtolower($p['host']);
    if ($host === 'localhost' || substr($host, -6) === '.local'
        || filter_var($host, FILTER_VALIDATE_IP)) return null;
    $ips = gethostbynamel($host);
    if (is_array($ips)) {
        foreach ($ips as $ip) {
            if (!filter_var($ip, FILTER_VALIDATE_IP,
                    FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                return null;
            }
        }
    }
    $cached = cap_store_read('oauth')['cimd_cache'][cap_hash($clientId)] ?? null;
    if (is_array($cached) && ($cached['cached_until'] ?? 0) > time()) {
        return $cached['client'];
    }
    $ctx = stream_context_create(['http' => [
        'timeout' => 5, 'follow_location' => 0,
        'header' => "Accept: application/json\r\nUser-Agent: capades-mcp/0.4\r\n",
    ], 'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $raw = @file_get_contents($clientId, false, $ctx, 0, 65536);
    if ($raw === false) return null;
    $doc = json_decode($raw, true);
    if (!is_array($doc) || ($doc['client_id'] ?? null) !== $clientId) return null;
    $redirects = $doc['redirect_uris'] ?? null;
    if (!is_array($redirects) || !$redirects) return null;
    foreach ($redirects as $uri) {
        if (!is_string($uri) || !cap_valid_redirect_uri($uri)) return null;
    }
    $client = [
        'client_id' => $clientId,
        'client_name' => is_string($doc['client_name'] ?? null) ? $doc['client_name'] : $host,
        'redirect_uris' => array_values($redirects),
        'grant_types' => ['authorization_code', 'refresh_token'],
        'response_types' => ['code'],
        'token_endpoint_auth_method' => 'none',
        'scope' => implode(' ', CAP_SCOPES),
    ];
    cap_store_update('oauth', function (array &$store) use ($clientId, $client) {
        $store['cimd_cache'][cap_hash($clientId)] = [
            'client' => $client, 'cached_until' => time() + 3600];
        return null;
    });
    return $client;
}

function cap_resolve_client(string $clientId): ?array {
    if ($clientId === '') return null;
    if (strpos($clientId, 'https://') === 0) return cap_fetch_cimd($clientId);
    $store = cap_store_read('oauth');
    $client = $store['clients'][$clientId] ?? null;
    return is_array($client) ? $client : null;
}

/* ---------- authorization endpoint: anonymous consent ---------- */

function cap_parse_scopes($raw): ?array {
    if ($raw === null || trim((string)$raw) === '') return CAP_SCOPES;
    $scopes = preg_split('/\s+/', trim((string)$raw)) ?: [];
    if (array_diff($scopes, CAP_SCOPES)) return null;
    return array_values(array_unique($scopes));
}

function cap_valid_resource($raw): bool {
    if ($raw === null || $raw === '') return true; // default audience
    return in_array(rtrim((string)$raw, '/'), CAP_RESOURCE_ALIASES, true);
}

function cap_authorize_redirect(string $redirectUri, array $params): void {
    $params['iss'] = CAP_ISSUER; // RFC 9207
    $sep = strpos($redirectUri, '?') === false ? '?' : '&';
    header('Location: ' . $redirectUri . $sep . http_build_query($params), true, 302);
    exit;
}

function cap_anon_cookie_subject(): ?string {
    $raw = $_COOKIE['capades_anon'] ?? '';
    if (!is_string($raw) || strpos($raw, '.') === false) return null;
    [$subject, $mac] = explode('.', $raw, 2);
    if (!cap_is_uuid($subject)) return null;
    $expected = cap_b64url(hash_hmac('sha256', $subject, cap_server_secret(), true));
    return hash_equals($expected, $mac) ? $subject : null;
}

function cap_set_anon_cookie(string $subject): void {
    $mac = cap_b64url(hash_hmac('sha256', $subject, cap_server_secret(), true));
    setcookie('capades_anon', $subject . '.' . $mac, [
        'expires' => time() + 31536000, 'path' => '/mcp',
        'secure' => true, 'httponly' => true, 'samesite' => 'Lax',
    ]);
}

function cap_consent_nonce(array $params): string {
    return cap_b64url(hash_hmac('sha256',
        json_encode($params) . '|' . intdiv(time(), 600), cap_server_secret(), true));
}

function cap_consent_nonce_ok(array $params, string $nonce): bool {
    foreach ([intdiv(time(), 600), intdiv(time(), 600) - 1] as $window) {
        $expected = cap_b64url(hash_hmac('sha256',
            json_encode($params) . '|' . $window, cap_server_secret(), true));
        if (hash_equals($expected, $nonce)) return true;
    }
    return false;
}

function cap_handle_authorize(): void {
    $params = $_SERVER['REQUEST_METHOD'] === 'POST' ? $_POST : $_GET;
    $clientId = (string)($params['client_id'] ?? '');
    $redirectUri = (string)($params['redirect_uri'] ?? '');
    $state = isset($params['state']) ? (string)$params['state'] : null;
    $client = cap_resolve_client($clientId);
    // Never redirect to an unvalidated URI.
    if (!$client || !in_array($redirectUri, $client['redirect_uris'], true)) {
        cap_send_json(400, ['error' => 'invalid_request',
            'error_description' => 'unknown client_id or redirect_uri not registered for this client']);
    }
    $fail = function (string $error, string $desc) use ($redirectUri, $state) {
        $out = ['error' => $error, 'error_description' => $desc];
        if ($state !== null) $out['state'] = $state;
        cap_authorize_redirect($redirectUri, $out);
    };
    if (($params['response_type'] ?? '') !== 'code') {
        $fail('unsupported_response_type', 'response_type must be code');
    }
    $challenge = (string)($params['code_challenge'] ?? '');
    if (($params['code_challenge_method'] ?? '') !== 'S256'
        || !preg_match('/^[A-Za-z0-9\-_]{43,128}$/', $challenge)) {
        $fail('invalid_request', 'PKCE code_challenge with method S256 is required');
    }
    $scopes = cap_parse_scopes($params['scope'] ?? null);
    if ($scopes === null) $fail('invalid_scope', 'supported scopes: ' . implode(' ', CAP_SCOPES));
    if (!cap_valid_resource($params['resource'] ?? null)) {
        $fail('invalid_target', 'resource must be ' . CAP_RESOURCE);
    }
    $signed = [
        'client_id' => $clientId, 'redirect_uri' => $redirectUri,
        'code_challenge' => $challenge, 'scope' => implode(' ', $scopes),
        'state' => $state, 'resource' => CAP_RESOURCE,
    ];

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!cap_consent_nonce_ok($signed, (string)($_POST['nonce'] ?? ''))) {
            cap_send_json(400, ['error' => 'invalid_request',
                'error_description' => 'consent form expired; restart the link flow']);
        }
        if (($_POST['decision'] ?? '') !== 'approve') {
            $fail('access_denied', 'the person declined');
        }
        // Anonymous subject: reuse the signed cookie profile when the
        // browser has one, else mint a fresh opaque profile UUID.
        // No account, no email, no name — ever.
        $subject = cap_anon_cookie_subject() ?? cap_uuid();
        cap_set_anon_cookie($subject);
        $code = cap_token(32);
        cap_store_update('oauth', function (array &$store) use ($code, $signed, $subject, $scopes) {
            cap_prune_oauth($store);
            $store['codes'][cap_hash($code)] = [
                'client_id' => $signed['client_id'],
                'redirect_uri' => $signed['redirect_uri'],
                'code_challenge' => $signed['code_challenge'],
                'subject' => $subject, 'scopes' => $scopes,
                'resource' => CAP_RESOURCE, 'exp' => time() + CAP_CODE_TTL,
            ];
            return null;
        });
        $out = ['code' => $code];
        if ($state !== null) $out['state'] = $state;
        cap_authorize_redirect($redirectUri, $out);
    }

    $clientName = htmlspecialchars((string)$client['client_name'], ENT_QUOTES, 'UTF-8');
    $scopeLines = '';
    foreach ($scopes as $scope) {
        $scopeLines .= '<li><code>' . htmlspecialchars($scope, ENT_QUOTES, 'UTF-8') . '</code> — '
            . ($scope === 'capades.write'
                ? 'record the ratings you set on widgets, and bind to a room you name'
                : 'show topic widgets and, only when you ask, read back your own ratings')
            . '</li>';
    }
    $hidden = '';
    foreach (['response_type' => 'code', 'client_id' => $clientId,
              'redirect_uri' => $redirectUri, 'code_challenge' => $challenge,
              'code_challenge_method' => 'S256', 'scope' => implode(' ', $scopes),
              'resource' => CAP_RESOURCE] as $k => $v) {
        $hidden .= '<input type="hidden" name="' . $k . '" value="'
            . htmlspecialchars($v, ENT_QUOTES, 'UTF-8') . '">';
    }
    if ($state !== null) {
        $hidden .= '<input type="hidden" name="state" value="'
            . htmlspecialchars($state, ENT_QUOTES, 'UTF-8') . '">';
    }
    $hidden .= '<input type="hidden" name="nonce" value="'
        . htmlspecialchars(cap_consent_nonce($signed), ENT_QUOTES, 'UTF-8') . '">';
    http_response_code(200);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>Link Capades — no account needed</title>'
        . '<style>body{font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;line-height:1.5}'
        . 'button{font-size:1rem;padding:.6rem 1.2rem;margin-right:.5rem;border-radius:.5rem;cursor:pointer}'
        . '.approve{background:#1a7f37;color:#fff;border:0}</style></head><body>'
        . '<h1>Link Capades to ' . $clientName . '</h1>'
        . '<p>No account, no email, no password. Approving creates an '
        . '<strong>anonymous profile</strong> (a random ID kept in this browser) '
        . 'so the ratings you set on widgets stay yours and nobody else\'s.</p>'
        . '<p>' . $clientName . ' is asking to:</p><ul>' . $scopeLines . '</ul>'
        . '<p>Your ratings are never sent to the AI except when you ask for '
        . 'your own ratings or an export. The Sex map is not available here.</p>'
        . '<form method="post" action="' . CAP_ISSUER . '/authorize">' . $hidden
        . '<button class="approve" name="decision" value="approve" type="submit">Approve — link anonymously</button>'
        . '<button name="decision" value="deny" type="submit">No thanks</button>'
        . '</form></body></html>';
    exit;
}

/* ---------- token endpoint ---------- */

function cap_issue_tokens(array &$store, string $subject, string $clientId,
                          array $scopes, string $family): array {
    $access = cap_token(32);
    $refresh = cap_token(32);
    $store['access'][cap_hash($access)] = [
        'subject' => $subject, 'client_id' => $clientId, 'scopes' => $scopes,
        'aud' => CAP_RESOURCE, 'iss' => CAP_ISSUER, 'exp' => time() + CAP_ACCESS_TTL,
    ];
    $store['refresh'][cap_hash($refresh)] = [
        'subject' => $subject, 'client_id' => $clientId, 'scopes' => $scopes,
        'aud' => CAP_RESOURCE, 'family' => $family, 'exp' => time() + CAP_REFRESH_TTL,
    ];
    return [
        'access_token' => $access, 'token_type' => 'Bearer',
        'expires_in' => CAP_ACCESS_TTL, 'refresh_token' => $refresh,
        'scope' => implode(' ', $scopes),
    ];
}

function cap_handle_token(): void {
    $body = $_POST;
    if (!$body) {
        $decoded = json_decode((string)file_get_contents('php://input'), true);
        if (is_array($decoded)) $body = $decoded;
    }
    $grant = (string)($body['grant_type'] ?? '');
    $clientId = (string)($body['client_id'] ?? '');
    if (!cap_valid_resource($body['resource'] ?? null)) {
        cap_send_json(400, ['error' => 'invalid_target',
            'error_description' => 'resource must be ' . CAP_RESOURCE]);
    }
    if ($grant === 'authorization_code') {
        $code = (string)($body['code'] ?? '');
        $verifier = (string)($body['code_verifier'] ?? '');
        $result = cap_store_update('oauth', function (array &$store) use ($code, $verifier, $clientId, $body) {
            cap_prune_oauth($store);
            $row = $store['codes'][cap_hash($code)] ?? null;
            unset($store['codes'][cap_hash($code)]); // single use, win or lose
            if (!is_array($row) || ($row['exp'] ?? 0) < time()) return ['error' => 'invalid_grant'];
            if ($clientId !== '' && $clientId !== $row['client_id']) return ['error' => 'invalid_grant'];
            if (($body['redirect_uri'] ?? null) !== null
                && (string)$body['redirect_uri'] !== $row['redirect_uri']) return ['error' => 'invalid_grant'];
            $computed = cap_b64url(hash('sha256', $verifier, true));
            if ($verifier === '' || !hash_equals($row['code_challenge'], $computed)) {
                return ['error' => 'invalid_grant', 'error_description' => 'PKCE verification failed'];
            }
            return cap_issue_tokens($store, $row['subject'], $row['client_id'],
                $row['scopes'], cap_uuid());
        });
        cap_send_json(isset($result['error']) ? 400 : 200, $result);
    }
    if ($grant === 'refresh_token') {
        $refresh = (string)($body['refresh_token'] ?? '');
        $result = cap_store_update('oauth', function (array &$store) use ($refresh, $clientId) {
            cap_prune_oauth($store);
            $key = cap_hash($refresh);
            $row = $store['refresh'][$key] ?? null;
            if (!is_array($row)) return ['error' => 'invalid_grant'];
            if (!empty($row['revoked_at'])) {
                // Reuse of a rotated token: revoke the whole family.
                foreach ($store['refresh'] as $k => $r) {
                    if (($r['family'] ?? '') === ($row['family'] ?? '')) {
                        $store['refresh'][$k]['revoked_at'] = time();
                    }
                }
                return ['error' => 'invalid_grant',
                    'error_description' => 'refresh token reuse detected; family revoked'];
            }
            if (($row['exp'] ?? 0) < time()) return ['error' => 'invalid_grant'];
            if ($clientId !== '' && $clientId !== $row['client_id']) return ['error' => 'invalid_grant'];
            $store['refresh'][$key]['revoked_at'] = time(); // rotation
            return cap_issue_tokens($store, $row['subject'], $row['client_id'],
                $row['scopes'], $row['family']);
        });
        cap_send_json(isset($result['error']) ? 400 : 200, $result);
    }
    cap_send_json(400, ['error' => 'unsupported_grant_type',
        'error_description' => 'grant_type must be authorization_code or refresh_token']);
}

/* ---------- request authentication ---------- */

function cap_bearer_token(): string {
    $auth = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($auth === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower($k) === 'authorization') { $auth = $v; break; }
        }
    }
    return stripos($auth, 'Bearer ') === 0 ? trim(substr($auth, 7)) : '';
}

/* Returns ['kind' => 'oauth'|'legacy', 'subject' => ?string,
   'scopes' => [...]] or null when unauthenticated/invalid. */
function cap_authenticate(): ?array {
    $token = cap_bearer_token();
    if ($token === '') return null;
    $cfg = cap_config();
    if (!empty($cfg['token']) && hash_equals((string)$cfg['token'], $token)) {
        return ['kind' => 'legacy', 'subject' => null, 'scopes' => CAP_SCOPES];
    }
    $store = cap_store_read('oauth');
    $row = $store['access'][cap_hash($token)] ?? null;
    if (!is_array($row) || ($row['exp'] ?? 0) < time()) return null;
    if (($row['aud'] ?? '') !== CAP_RESOURCE || ($row['iss'] ?? '') !== CAP_ISSUER) return null;
    return ['kind' => 'oauth', 'subject' => $row['subject'], 'scopes' => $row['scopes']];
}

/* ---------- rooms: host phone capability endpoints ---------- */

function cap_valid_skin_id($skin): bool {
    return is_string($skin) && (bool)preg_match('/^[a-z]+capades$/', $skin)
        && $skin !== 'sexcapades'; // Sex held out pending privacy/age-gate review
}

function cap_normalize_agenda($agenda, string $defaultSkin): ?array {
    if ($agenda === null) return [];
    if (!is_array($agenda) || count($agenda) > 200) return null;
    $out = [];
    foreach ($agenda as $item) {
        if (is_string($item)) $item = ['topic_id' => $item];
        if (!is_array($item) || empty($item['topic_id']) || !is_string($item['topic_id'])) return null;
        $skin = $item['skin'] ?? $defaultSkin;
        if (!cap_valid_skin_id($skin)) return null;
        $out[] = ['skin' => $skin, 'topic_id' => $item['topic_id']];
    }
    return $out;
}

function cap_room_code(): string {
    $alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
    $code = '';
    for ($i = 0; $i < 6; $i++) $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    return $code;
}

function cap_room_public(array $room): array {
    return [
        'room_id' => $room['room_id'], 'room_code' => $room['room_code'],
        'skin' => $room['skin'], 'agenda' => $room['agenda'],
        'host_profile_uuid' => $room['host_profile_uuid'],
        'status' => $room['status'], 'expires_at' => gmdate('c', $room['expires_at']),
        'acked_seq' => $room['acked_seq'], 'latest_seq' => $room['seq'],
    ];
}

/* Host endpoints (room.php): create / poll / ack / close.
   host_secret is the capability for poll/ack/close; bind_secret is
   what the person hands the AI for bind_room. Both are returned
   once at create and stored only as sha256 hashes. */
function cap_handle_room(array $body): void {
    $action = (string)($body['action'] ?? '');
    if ($action === 'create') {
        $skin = $body['skin'] ?? null;
        $hostProfile = $body['host_profile_uuid'] ?? null;
        if (!cap_valid_skin_id($skin)) {
            cap_send_json(400, ['error' => 'invalid_skin',
                'error_description' => 'skin must be a map id; sexcapades is held out']);
        }
        if (!cap_is_uuid($hostProfile)) {
            cap_send_json(400, ['error' => 'invalid_host_profile_uuid',
                'error_description' => 'host_profile_uuid must be a UUID']);
        }
        $agenda = cap_normalize_agenda($body['agenda'] ?? null, $skin);
        if ($agenda === null) {
            cap_send_json(400, ['error' => 'invalid_agenda',
                'error_description' => 'agenda entries are {skin, topic_id}, max 200, no sexcapades']);
        }
        $ttl = isset($body['ttl_seconds']) ? (int)$body['ttl_seconds'] : CAP_ROOM_TTL_DEFAULT;
        $ttl = max(300, min(CAP_ROOM_TTL_MAX, $ttl));
        $hostSecret = cap_token(32);
        $bindSecret = cap_token(24);
        $room = cap_store_update('rooms', function (array &$store) use (
                $skin, $hostProfile, $agenda, $ttl, $hostSecret, $bindSecret) {
            cap_prune_rooms($store);
            do { $code = cap_room_code(); } while (cap_room_by_code($store, $code));
            $room = [
                'room_id' => cap_uuid(), 'room_code' => $code,
                'skin' => $skin, 'agenda' => $agenda,
                'host_profile_uuid' => strtolower($hostProfile),
                'host_secret_hash' => cap_hash($hostSecret),
                'bind_secret_hash' => cap_hash($bindSecret),
                'status' => 'open', 'created_at' => time(),
                'expires_at' => time() + $ttl,
                'seq' => 0, 'acked_seq' => 0, 'events' => [], 'decisions' => [],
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

    if (in_array($action, ['poll', 'ack', 'close'], true)) {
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
            if ($action === 'close') {
                $store['rooms'][$roomId]['status'] = 'closed';
                foreach ($store['bindings'] ?? [] as $k => $b) {
                    if (($b['room_id'] ?? '') === $roomId) unset($store['bindings'][$k]);
                }
                return cap_room_public($store['rooms'][$roomId]);
            }
            if ($action === 'ack') {
                $seq = (int)($body['seq'] ?? 0);
                $decision = ($body['decision'] ?? 'approve') === 'reject' ? 'reject' : 'approve';
                if ($seq > 0 && $seq <= $room['seq']) {
                    $store['rooms'][$roomId]['decisions'][(string)$seq] = $decision;
                    if ($decision === 'approve') {
                        $store['rooms'][$roomId]['acked_seq'] =
                            max($room['acked_seq'], $seq);
                    }
                }
                return cap_room_public($store['rooms'][$roomId])
                    + ['decisions' => $store['rooms'][$roomId]['decisions']];
            }
            // poll
            $since = (int)($body['since_seq'] ?? 0);
            $events = [];
            foreach ($room['events'] as $event) {
                if ($event['seq'] > $since) {
                    $event['decision'] = $room['decisions'][(string)$event['seq']] ?? null;
                    $events[] = $event;
                }
            }
            $bound = 0;
            foreach ($store['bindings'] ?? [] as $b) {
                if (($b['room_id'] ?? '') === $roomId) $bound++;
            }
            return cap_room_public($room) + [
                'events' => array_slice($events, 0, 100),
                'bound_clients' => $bound,
            ];
        });
        $code = $result['_code'] ?? 200;
        unset($result['_code']);
        cap_send_json($code, $result);
    }

    cap_send_json(400, ['error' => 'invalid_action',
        'error_description' => 'action must be create, poll, ack or close']);
}

function cap_room_by_code(array $store, string $code): ?array {
    foreach (($store['rooms'] ?? []) as $room) {
        if (($room['room_code'] ?? '') === $code && ($room['status'] ?? '') === 'open'
            && ($room['expires_at'] ?? 0) > time()) return $room;
    }
    return null;
}

/* bind_room tool: room_code + bind_secret -> opaque room_binding
   capability (hashed at rest, expires with the room). */
function cap_bind_room(string $roomCode, string $bindSecret, ?string $subject): array {
    $bindingToken = cap_token(32);
    return cap_store_update('rooms', function (array &$store) use (
            $roomCode, $bindSecret, $subject, $bindingToken) {
        cap_prune_rooms($store);
        $room = cap_room_by_code($store, strtoupper(trim($roomCode)));
        if (!$room || !hash_equals($room['bind_secret_hash'], cap_hash($bindSecret))) {
            throw new RuntimeException('room not found or bind_secret wrong — ask the host for the current room code and bind secret');
        }
        $store['bindings'][cap_hash($bindingToken)] = [
            'room_id' => $room['room_id'], 'subject' => $subject,
            'created_at' => time(), 'expires_at' => $room['expires_at'],
        ];
        return ['room_binding' => $bindingToken, 'room' => $room];
    });
}

/* Resolve a room_binding to its room, or null. Read-only. */
function cap_resolve_binding($bindingToken): ?array {
    if (!is_string($bindingToken) || $bindingToken === '') return null;
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
    if (!is_array($binding) || ($binding['expires_at'] ?? 0) < time()) return null;
    $room = $store['rooms'][$binding['room_id']] ?? null;
    if (!is_array($room) || ($room['status'] ?? '') !== 'open'
        || ($room['expires_at'] ?? 0) < time()) return null;
    return ['binding' => $binding, 'room' => $room];
}

/* show_topic with a binding records a focus event for the host to
   poll. Outside-agenda topics still record an event (in_agenda
   false) — the host approves or rejects via ack; nothing is
   silently dropped and nothing auto-approves. */
function cap_record_focus_event(string $bindingToken, string $skin, string $topicId): ?array {
    return cap_store_update('rooms', function (array &$store) use ($bindingToken, $skin, $topicId) {
        cap_prune_rooms($store);
        $binding = $store['bindings'][cap_hash($bindingToken)] ?? null;
        if (!is_array($binding)) return null;
        $roomId = $binding['room_id'];
        if (!isset($store['rooms'][$roomId])
            || $store['rooms'][$roomId]['status'] !== 'open') return null;
        $room = &$store['rooms'][$roomId];
        $inAgenda = false;
        foreach ($room['agenda'] as $item) {
            if ($item['skin'] === $skin && $item['topic_id'] === $topicId) {
                $inAgenda = true; break;
            }
        }
        $room['seq']++;
        $event = [
            'seq' => $room['seq'], 'type' => 'focus', 'at' => gmdate('c'),
            'skin' => $skin, 'topic_id' => $topicId, 'in_agenda' => $inAgenda,
            'host_approval' => $inAgenda ? 'not_required' : 'pending',
        ];
        $room['events'][] = $event;
        if (count($room['events']) > 500) {
            $room['events'] = array_slice($room['events'], -500);
        }
        return $event + ['host_profile_uuid' => $room['host_profile_uuid'],
                         'room_code' => $room['room_code']];
    });
}

/* ---------- partitioned ratings ----------
   Every row carries profile_uuid: the OAuth subject by default, the
   room host's profile when bound, or null for legacy-bearer rows
   with no binding. Reads only ever return the caller's own
   partition; legacy no-binding reads only legacy (null) rows. */

function cap_ratings_file(): string {
    return cap_ensure_private() . '/ratings.jsonl';
}

/* Nous architecture batch (2026-12-16): these Nous topics were
   re-poled, narrowed, split, allocation-to-independent, or retired.
   A server-side rating recorded before the batch (no taxonomy_version,
   or an older one) must never be read back or exported as if it meant
   the new question. The row stays in the private file as archive;
   reads skip it. New rows stamp the current taxonomy version. */
const CAP_TAXONOMY_VERSION = '2026-12-16';
const CAP_NOUS_ARCHIVED_TOPICS = [
    'xno0002' => true, 'xno0008' => true, 'xno0010' => true,
    'xno0030' => true, 'xno0035' => true, 'xno0040' => true,
    'xno0042' => true, 'xno0043' => true, 'xno0044' => true,
    'xno0045' => true, 'xno0046' => true, 'xno0047' => true,
    'xno0048' => true, 'xno0050' => true, 'xno0051' => true,
    'xno0052' => true, 'xno0053' => true, 'xno0054' => true,
    'xno0055' => true,
];

function cap_is_archived_nous_row(array $row): bool {
    if (($row['skin'] ?? null) !== 'nouscapades') return false;
    if (!isset(CAP_NOUS_ARCHIVED_TOPICS[(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < CAP_TAXONOMY_VERSION;
}

function cap_record_rating_row(array $args, ?string $profileUuid): array {
    $entry = [
        'at' => gmdate('c'),
        'taxonomy_version' => CAP_TAXONOMY_VERSION,
        'profile_uuid' => $profileUuid,
        'skin' => $args['skin'] ?? null,
        'topic_id' => $args['topic_id'] ?? null,
        'stance' => $args['stance'] ?? null,
        'receipt' => $args['receipt'] ?? '',
    ];
    file_put_contents(cap_ratings_file(), json_encode($entry) . "\n",
        FILE_APPEND | LOCK_EX);
    return $entry;
}

function cap_read_ratings(?string $profileUuid, int $limit = 200): array {
    $file = cap_private_dir() . '/ratings.jsonl';
    if (!is_file($file)) return [];
    $out = [];
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $row = json_decode($line, true);
        if (!is_array($row)) continue;
        $rowProfile = $row['profile_uuid'] ?? null; // pre-partition rows are legacy
        if ($rowProfile !== $profileUuid) continue;
        if (cap_is_archived_nous_row($row)) continue;
        $out[] = $row;
    }
    return $limit > 0 ? array_slice($out, -$limit) : $out;
}

/* Which partition a tool call reads/writes: bound -> host profile;
   OAuth unbound -> subject; legacy unbound -> null (legacy rows). */
function cap_partition_for(array $auth, $bindingToken): array {
    if (is_string($bindingToken) && $bindingToken !== '') {
        $resolved = cap_resolve_binding($bindingToken);
        if (!$resolved) {
            throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
        }
        return ['profile_uuid' => $resolved['room']['host_profile_uuid'],
                'room' => $resolved['room']];
    }
    return ['profile_uuid' => $auth['subject'] ?? null, 'room' => null];
}
