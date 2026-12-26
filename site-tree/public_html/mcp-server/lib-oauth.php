<?php
/* Capades MCP library seam: OAuth 2.1 anonymous authorization.
   Discovery metadata, DCR/CIMD clients, anonymous-consent
   authorize endpoint, token endpoint, request authentication.
   Extracted verbatim from lib.php (Refactor Phase 2 slice D,
   2026-12-21) at the existing section seam; required by lib.php
   in original order — do not load directly. Shared core
   (constants, private dir/config, locked JSON store) stays in
   lib.php. No function signatures changed. */
declare(strict_types=1);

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

/* ---------- discovery metadata ---------- */

function cap_protected_resource_metadata(?string $resource = null): array {
    $meta = [
        'resource' => cap_request_resource(),
        'authorization_servers' => [cap_request_issuer()],
        'scopes_supported' => CAP_SCOPES,
        'bearer_methods_supported' => ['header'],
        'resource_name' => 'Capades topic widgets',
        'resource_documentation' => 'https://capades.io/mcp/',
    ];
    if ($resource !== null) $meta['resource'] = $resource;
    return $meta;
}

function cap_authorization_server_metadata(): array {
    return [
        'issuer' => cap_request_issuer(),
        'authorization_endpoint' => cap_request_issuer() . '/authorize',
        'token_endpoint' => cap_request_issuer() . '/token',
        'registration_endpoint' => cap_request_issuer() . '/register',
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

function cap_www_authenticate(string $scope, string $error = '',
    string $metadataPath = '/.well-known/oauth-protected-resource/mcp'): string {
    // Keep this header strictly ASCII and minimal: some MCP clients
    // (Grok/reqwest) reject a WWW-Authenticate value containing a
    // UTF-8 em dash in error_description as malformed, which turns a
    // recoverable 401 re-auth challenge into a transport failure.
    $quote = function (string $v): string {
        return '"' . str_replace(['\\', '"'], ['\\\\', '\\"'],
            preg_replace('/[^\x20-\x7E]/', '', $v)) . '"';
    };
    $origin = cap_request_issuer() === 'https://mcp.capades.io/mcp'
        ? 'https://mcp.capades.io' : 'https://capades.io';
    $challenge = 'Bearer resource_metadata='
        . $quote($origin . $metadataPath)
        . ', scope=' . $quote($scope);
    if ($error !== '') $challenge .= ', error=' . $quote($error);
    return $challenge;
}

/* ---------- clients: DCR + CIMD public clients ---------- */

function cap_valid_redirect_uri(string $uri): bool {
    $p = parse_url($uri);
    if (!$p || empty($p['host']) || isset($p['fragment'])) return false;
    if (($p['scheme'] ?? '') === 'https') return true;
    // Loopback http is allowed for native/dev clients (RFC 8252).
    return ($p['scheme'] ?? '') === 'http'
        && in_array(strtolower($p['host']), ['localhost', '127.0.0.1', '::1', '[::1]'], true);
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
    $scopes = array_values(array_unique($scopes));
    if (array_diff($scopes, array_merge(CAP_SCOPES, CAP_COMPAT_SCOPES))) {
        return null;
    }
    /* Capades is one connector permission bundle, not two separately
       linkable products: showing a topic can move every phone in a
       bound room, and binding/recording/highlighting/proposing are
       part of that same host flow. Some clients request only the
       first/read scope they see, then cannot bind or write and do
       not perform incremental authorization. Normalize any valid
       Capades authorization request to both scopes; the consent page
       lists both before approval, and the token response reports
       both. Tokens issued narrow before this bundle existed are
       normalized at authentication and refresh (see
       cap_authenticate): some clients reuse their refresh token
       across a disconnect/reconnect cycle without re-running
       authorization, so a stored narrow grant would otherwise mint
       narrow tokens forever and bind/write would stay broken no
       matter how often the person reconnects. */
    return CAP_SCOPES;
}

function cap_valid_resource($raw): bool {
    if ($raw === null || $raw === '') return true; // default audience
    return in_array(rtrim((string)$raw, '/'), CAP_RESOURCE_ALIASES, true);
}

function cap_authorize_redirect(string $redirectUri, array $params, ?string $issuer = null): void {
    $params['iss'] = $issuer ?? cap_request_issuer(); // RFC 9207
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
        'state' => $state, 'resource' => isset($params['resource']) && (string)$params['resource'] !== '' ? rtrim((string)$params['resource'], '/') : cap_request_resource(),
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
                'resource' => $signed['resource'], 'iss' => cap_request_issuer(), 'exp' => time() + CAP_CODE_TTL,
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
                ? 'bind to a room you name; move its topic widget; record ratings you set or confirm; highlight reasons; and record confirmed notes, breadcrumbs, meta-feedback, and private ghost-rating proposals'
                : 'show and list topic widgets, check room status, and, only when you ask, read back or export your own ratings')
            . '</li>';
    }
    $hidden = '';
    foreach (['response_type' => 'code', 'client_id' => $clientId,
              'redirect_uri' => $redirectUri, 'code_challenge' => $challenge,
              'code_challenge_method' => 'S256', 'scope' => implode(' ', $scopes),
              'resource' => $signed['resource']] as $k => $v) {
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
        . 'your own ratings or an export. The Sex map works only inside an '
        . 'age-gated adult room created by a host who passed the 18+ gate; '
        . 'it is not available as a solo chat map.</p>'
        . '<form method="post" action="' . cap_request_issuer() . '/authorize">' . $hidden
        . '<button class="approve" name="decision" value="approve" type="submit">Approve — link anonymously</button>'
        . '<button name="decision" value="deny" type="submit">No thanks</button>'
        . '</form></body></html>';
    exit;
}

/* ---------- token endpoint ---------- */

function cap_issue_tokens(array &$store, string $subject, string $clientId,
                          array $scopes, string $family,
                          string $resource = CAP_RESOURCE,
                          string $issuer = CAP_ISSUER): array {
    $access = cap_token(32);
    $refresh = cap_token(32);
    $store['access'][cap_hash($access)] = [
        'subject' => $subject, 'client_id' => $clientId, 'scopes' => $scopes,
        'aud' => $resource, 'iss' => $issuer, 'exp' => time() + CAP_ACCESS_TTL,
    ];
    $store['refresh'][cap_hash($refresh)] = [
        'subject' => $subject, 'client_id' => $clientId, 'scopes' => $scopes,
        'aud' => $resource, 'iss' => $issuer, 'family' => $family, 'exp' => time() + CAP_REFRESH_TTL,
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
                $row['scopes'], cap_uuid(), $row['resource'] ?? CAP_RESOURCE,
                $row['iss'] ?? CAP_ISSUER);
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
            // Bundle normalization: a pre-bundle narrow refresh token
            // mints bundle tokens, and the token response reports the
            // bundle so the client updates its stored scope.
            return cap_issue_tokens($store, $row['subject'], $row['client_id'],
                CAP_SCOPES, $row['family'], $row['aud'] ?? CAP_RESOURCE,
                $row['iss'] ?? CAP_ISSUER);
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
    if (!in_array($row['aud'] ?? '', CAP_RESOURCE_ALIASES, true)
        || !in_array($row['iss'] ?? '', CAP_ISSUER_ALIASES, true)) return null;
    /* Bundle normalization at enforcement: Capades is one connector
       permission bundle, and every authorization since 2026-12-17
       consents to both scopes on the consent page. A token stored
       narrow before that (Grok linked read-only, then kept reusing
       its refresh token through disconnect/reconnect without
       re-authorizing) is treated as the bundle it would be granted
       today, so bind/write work without another reconnect cycle.
       Write tools still require their own person-level authorization
       semantics (room bind secret, explicit rating authorization,
       ghost confirmation); the scope is not that gate. */
    $clientRow = $store['clients'][$row['client_id'] ?? ''] ?? null;
    return ['kind' => 'oauth', 'subject' => $row['subject'],
        'client_id' => $row['client_id'] ?? null,
        'client_name' => is_array($clientRow)
            ? ($clientRow['client_name'] ?? null) : null,
        'scopes' => CAP_SCOPES];
}
