<?php
/* Capades MCP shared library — OAuth 2.1 anonymous authorization
   server + room binding + partitioned ratings (2026-12-16).
   Canonical resource/issuer: https://capades.io/mcp
   All secrets, tokens, codes and ratings live OUTSIDE the docroot
   in ../../mcp-private/ (capades.io/mcp-private on the server).
   Nothing secret is ever in this tree or in git: the legacy bearer
   token and any server secret come from mcp-private/config.php,
   which packaging must never carry. Sex map is adult-room-only:
   the host phone must attest it passed the 18+ age gate, every
   participant phone goes through that gate before joining, and
   solo Sex tool calls stay closed. */
declare(strict_types=1);
require_once __DIR__ . '/interactions.php';
require_once __DIR__ . '/mail.php';
require_once __DIR__ . '/propose-collect.php';
require_once __DIR__ . '/calendar.php';
require_once __DIR__ . '/mail-bridge.php';
require_once __DIR__ . '/evidence.php';
require_once __DIR__ . '/info.php';
require_once __DIR__ . '/network.php';
require_once __DIR__ . '/private-ask.php';
require_once __DIR__ . '/lost-signal.php';
require_once __DIR__ . '/pulse-signal.php';
require_once __DIR__ . '/flow-ledger.php';
require_once __DIR__ . '/breakout-decision.php';
require_once __DIR__ . '/carryover.php';
require_once __DIR__ . '/life-groups.php';
require_once __DIR__ . '/sage-protocol.php';

const CAP_ISSUER = 'https://capades.io/mcp';
const CAP_RESOURCE = 'https://capades.io/mcp';
const CAP_ISSUER_ALIASES = ['https://capades.io/mcp', 'https://mcp.capades.io/mcp'];
const CAP_RESOURCE_ALIASES = [
    'https://capades.io/mcp',
    'https://mcp.capades.io/mcp',
    'https://capades.io/mcp/oauth',
    'https://mcp.capades.io/mcp/oauth',
];
const CAP_SCOPES = ['capades.read', 'capades.write'];
/* Some MCP clients (notably Grok) add conventional identity scopes
   even though Capades issues no ID token or identity claims. Accept
   and strip these during authorization instead of failing the whole
   link flow with invalid_scope. They never appear in granted scope. */
const CAP_COMPAT_SCOPES = ['openid', 'profile', 'email', 'offline_access',
    'name', 'given_name', 'family_name', 'nickname', 'picture',
    'created_at', 'updated_at', 'identities', 'email_verified',
    'phone', 'address'];
function cap_request_issuer(): string {
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $host = preg_replace('/:\d+$/', '', $host);
    return $host === 'mcp.capades.io'
        ? 'https://mcp.capades.io/mcp' : CAP_ISSUER;
}
function cap_request_resource(): string { return cap_request_issuer(); }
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
   array by reference and returns the value to hand back.
   Refactor Phase 0 (2026-12-21): writes go to a temp file in the
   same directory and rename over the store under a dedicated
   lockfile, so a crash mid-write can never truncate the live
   store (the old ftruncate-in-place could). Reads take the shared
   lock, so they never observe a half-renamed state. */
function cap_store_lock(string $name, bool $exclusive) {
    $dir = cap_ensure_private();
    $fh = fopen($dir . '/' . $name . '.lock', 'c');
    if ($fh === false) throw new RuntimeException('private store unavailable');
    flock($fh, $exclusive ? LOCK_EX : LOCK_SH);
    return $fh;
}

function cap_store_decode_file(string $file): ?array {
    if (!is_file($file)) return null;
    $data = json_decode((string)file_get_contents($file), true);
    return is_array($data) ? $data : null;
}

function cap_store_update(string $name, callable $fn) {
    $dir = cap_ensure_private();
    $file = $dir . '/' . $name . '.json';
    $lock = cap_store_lock($name, true);
    try {
        // Deploy-preservation (2026-12-23): private state lives outside
        // the deploy tarball. If a mirror-style deploy wiped/corrupted
        // the live store, recover the last good backup instead of
        // silently starting empty (which knocked OAuth clients off).
        $data = cap_store_decode_file($file)
            ?? cap_store_decode_file($file . '.bak') ?? [];
        $result = $fn($data);
        $encoded = json_encode($data);
        $tmp = $file . '.tmp.' . bin2hex(random_bytes(6));
        if (file_put_contents($tmp, $encoded === false ? '{}' : $encoded,
                LOCK_EX) === false
            || !rename($tmp, $file)) {
            if (is_file($tmp)) unlink($tmp);
            throw new RuntimeException('private store write failed');
        }
        @copy($file, $file . '.bak');
        @chmod($file . '.bak', 0600);
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function cap_store_read(string $name): array {
    $file = cap_private_dir() . '/' . $name . '.json';
    if (!is_file($file) && !is_file($file . '.bak')) return [];
    $lock = cap_store_lock($name, false);
    try {
        return cap_store_decode_file($file)
            ?? cap_store_decode_file($file . '.bak') ?? [];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/* Library seams (Refactor Phase 2 slice D, 2026-12-21): the OAuth,
   rooms and partitioned-ratings bodies that used to follow here now
   live in their own files, required in original order. Everything
   above is the shared core they build on. */
require_once __DIR__ . '/lib-oauth.php';
require_once __DIR__ . '/lib-rooms.php';
require_once __DIR__ . '/lib-ratings.php';
require_once __DIR__ . '/lib-events.php';
