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
require_once __DIR__ . '/session-artifact.php';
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
    header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
    header('Access-Control-Expose-Headers: WWW-Authenticate, Mcp-Session-Id');
    /* Sage continuity: mcp.php parks the minted/validated session id
       here so every response path (cap_send_json, the cacheable
       list path, 204s) emits it without threading it through. */
    $sessionId = $GLOBALS['CAP_MCP_SESSION_ID'] ?? null;
    if (is_string($sessionId)
            && preg_match('/^[A-Za-z0-9_-]{43}$/', $sessionId)) {
        header('Mcp-Session-Id: ' . $sessionId);
    }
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

/* Sage continuity phase 1 (2026-12-27): Mcp-Session-Id sessions so
   a bound Sage that drops its room_binding token mid-conversation
   can be re-attached server-side — and only then. A session is
   minted at initialize for OAuth callers only (subject + client_id
   are the identity continuity keys on; anonymous/legacy callers
   have neither and stay stateless exactly as before), stored
   hashed in the private mcp-sessions store, and validated on every
   later request that presents it: unknown, expired, malformed or
   identity-mismatched ids fail closed (mcp.php answers 404, the
   Streamable HTTP signal to re-initialize). bind_room records the
   session hash + OAuth client_id on the binding row; dispatch
   (tool-registry.php) injects a binding only when EXACTLY ONE
   active, unexpired, current-generation binding matches
   session+subject+client — zero or several injects nothing.
   The original room_binding token is hashed at rest and cannot be
   recovered for injection, so injection mints a short-lived alias
   binding row (alias_of the original, same room/generation/expiry,
   also hashed at rest) and injects that token instead; it never
   reaches the model. Revocation is respected structurally:
   host-disconnect and rebind revoke every active binding for the
   room, aliases included, and injection re-checks the original is
   still the sole active match before minting each alias, retiring
   this session's aliases when it no longer is. last_tool_at on
   the binding and the room facilitator record feeds the host
   phone's facilitator status (cap_room_public). */
const CAP_MCP_SESSION_TTL = 43200;      // 12h, sliding on use
const CAP_CONTINUITY_ALIAS_TTL = 3600;  // alias rows kept 1h max
const CAP_CONTINUITY_ALIAS_MAX = 32;    // per session+room

function cap_mcp_session_presented(): ?string {
    $raw = $_SERVER['HTTP_MCP_SESSION_ID'] ?? null;
    if (!is_string($raw) && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower((string)$k) === 'mcp-session-id') {
                $raw = $v;
                break;
            }
        }
    }
    if (!is_string($raw)) return null;
    $raw = trim($raw);
    return $raw === '' ? null : $raw;
}

/* [subject, client_id] when the caller carries both, else null —
   continuity never keys on a partial identity. */
function cap_mcp_session_identity(?array $auth): ?array {
    if (!is_array($auth)) return null;
    $subject = $auth['subject'] ?? null;
    $client = $auth['client_id'] ?? null;
    if (!is_string($subject) || $subject === ''
            || !is_string($client) || $client === '') return null;
    return [$subject, $client];
}

function cap_mcp_sessions_prune(array &$store): void {
    $now = time();
    foreach (($store['sessions'] ?? []) as $k => $s) {
        if (!is_array($s) || (int)($s['expires_at'] ?? 0) <= $now) {
            unset($store['sessions'][$k]);
        }
    }
}

/* Mint a session for an OAuth caller; null for anonymous/legacy
   (no identity to bind continuity to). Returns id + stored hash. */
function cap_mcp_session_mint(?array $auth): ?array {
    $identity = cap_mcp_session_identity($auth);
    if ($identity === null) return null;
    [$subject, $client] = $identity;
    $id = cap_token(32);
    $hash = cap_hash($id);
    $now = time();
    cap_store_update('mcp-sessions',
        function (array &$store) use ($hash, $subject, $client, $now) {
            cap_mcp_sessions_prune($store);
            $store['sessions'][$hash] = [
                'subject' => $subject, 'client_id' => $client,
                'created_at' => $now, 'last_seen_at' => $now,
                'expires_at' => $now + CAP_MCP_SESSION_TTL,
            ];
            return null;
        });
    return ['id' => $id, 'hash' => $hash];
}

/* Validate a presented session id against the caller's identity.
   Returns the session hash when valid, false when presented but
   malformed/unknown/expired/mismatched (fail closed), null when
   absent. Callers with no identity never reach here — mcp.php
   ignores presented ids for them rather than breaking stateless
   lanes that invent their own. */
function cap_mcp_session_validate(?string $id, ?array $auth) {
    if ($id === null) return null;
    if (!preg_match('/^[A-Za-z0-9_-]{43}$/', $id)) return false;
    $identity = cap_mcp_session_identity($auth);
    if ($identity === null) return false;
    [$subject, $client] = $identity;
    $hash = cap_hash($id);
    $now = time();
    $store = cap_store_read('mcp-sessions');
    $row = $store['sessions'][$hash] ?? null;
    if (!is_array($row) || (int)($row['expires_at'] ?? 0) <= $now) {
        return false;
    }
    if (!hash_equals((string)($row['subject'] ?? ''), $subject)
            || !hash_equals((string)($row['client_id'] ?? ''), $client)) {
        return false;
    }
    if ((int)($row['last_seen_at'] ?? 0) < $now - 60) {
        cap_store_update('mcp-sessions',
            function (array &$store) use ($hash, $subject, $client, $now) {
                cap_mcp_sessions_prune($store);
                $row = $store['sessions'][$hash] ?? null;
                if (is_array($row)
                        && ($row['subject'] ?? null) === $subject
                        && ($row['client_id'] ?? null) === $client) {
                    $store['sessions'][$hash]['last_seen_at'] = $now;
                    $store['sessions'][$hash]['expires_at'] =
                        $now + CAP_MCP_SESSION_TTL;
                }
                return null;
            });
    }
    return $hash;
}

function cap_mcp_session_delete(string $hash): void {
    cap_store_update('mcp-sessions',
        function (array &$store) use ($hash) {
            unset($store['sessions'][$hash]);
            return null;
        });
}

/* Stamp the room facilitator's last_tool_at, but only while the
   binding is still the room's current facilitator generation — a
   replaced/disconnected Sage must not move the host's status. */
function cap_continuity_touch_facilitator(array &$store,
        array $binding, int $now): void {
    $roomId = $binding['room_id'] ?? null;
    if (!is_string($roomId) || !isset($store['rooms'][$roomId])) return;
    $facilitator = $store['rooms'][$roomId]['facilitator'] ?? null;
    if (!is_array($facilitator)) return;
    if ((int)($facilitator['generation'] ?? 0)
            !== (int)($binding['generation'] ?? -1)) return;
    $store['rooms'][$roomId]['facilitator']['last_tool_at'] = $now;
}

/* bind_room continuity stamp: session hash + OAuth client_id +
   last_tool_at on the fresh binding row. Refuses (false) when the
   binding is no longer active or belongs to another subject, so a
   bind that was already replaced cannot acquire continuity. */
function cap_binding_attach_continuity(string $bindingToken,
        array $auth): bool {
    $client = $auth['client_id'] ?? null;
    $client = is_string($client) && $client !== '' ? $client : null;
    $sessionHash = $auth['mcp_session_hash'] ?? null;
    if (!is_string($sessionHash)
            || !preg_match('/^[0-9a-f]{64}$/', $sessionHash)
            || cap_mcp_session_identity($auth) === null) {
        $sessionHash = null;
    }
    $subject = $auth['subject'] ?? null;
    $now = time();
    return cap_store_update('rooms',
        function (array &$store) use ($bindingToken, $sessionHash,
                $client, $subject, $now) {
            $key = cap_hash($bindingToken);
            $binding = $store['bindings'][$key] ?? null;
            if (!is_array($binding)
                    || ($binding['status'] ?? 'active') !== 'active'
                    || (int)($binding['expires_at'] ?? 0) <= $now
                    || ($binding['subject'] ?? null) !== $subject) {
                return false;
            }
            $store['bindings'][$key]['mcp_session_hash'] = $sessionHash;
            $store['bindings'][$key]['oauth_client_id'] = $client;
            $store['bindings'][$key]['last_tool_at'] = $now;
            cap_continuity_touch_facilitator(
                $store, $store['bindings'][$key], $now);
            return true;
        });
}

/* Dispatch injection: the sole active original binding matching
   this session+subject+client, as a fresh alias token — or null
   (inject nothing) on zero/several matches, any identity gap, a
   closed/expired room, or a stale facilitator generation. */
function cap_continuity_inject_binding(array $auth): ?string {
    $identity = cap_mcp_session_identity($auth);
    if ($identity === null) return null;
    $sessionHash = $auth['mcp_session_hash'] ?? null;
    if (!is_string($sessionHash)
            || !preg_match('/^[0-9a-f]{64}$/', $sessionHash)) {
        return null;
    }
    [$subject, $client] = $identity;
    $now = time();
    $aliasToken = cap_token(32);
    return cap_store_update('rooms',
        function (array &$store) use ($sessionHash, $subject, $client,
                $now, $aliasToken) {
            $matches = [];
            foreach (($store['bindings'] ?? []) as $key => $b) {
                if (!is_array($b) || !empty($b['alias_of'])) continue;
                if (($b['status'] ?? 'active') !== 'active'
                        || (int)($b['expires_at'] ?? 0) <= $now) continue;
                if (!is_string($b['mcp_session_hash'] ?? null)
                        || !hash_equals($b['mcp_session_hash'],
                            $sessionHash)) continue;
                if (($b['subject'] ?? null) !== $subject
                        || ($b['oauth_client_id'] ?? null) !== $client) {
                    continue;
                }
                $room = $store['rooms'][$b['room_id'] ?? ''] ?? null;
                if (!is_array($room)
                        || ($room['status'] ?? '') !== 'open'
                        || (int)($room['expires_at'] ?? 0) <= $now) {
                    continue;
                }
                $facilitator = $room['facilitator'] ?? null;
                if (!is_array($facilitator)
                        || (int)($facilitator['generation'] ?? 0)
                            !== (int)($b['generation'] ?? -1)) {
                    continue;
                }
                $matches[$key] = $b;
            }
            if (count($matches) !== 1) {
                /* Fail closed, and retire this session's aliases so
                   none outlives the ambiguity/revocation that ended
                   the sole match. */
                foreach (($store['bindings'] ?? []) as $key => $b) {
                    if (is_array($b) && !empty($b['alias_of'])
                            && is_string($b['mcp_session_hash'] ?? null)
                            && hash_equals($b['mcp_session_hash'],
                                $sessionHash)
                            && ($b['subject'] ?? null) === $subject
                            && ($b['oauth_client_id'] ?? null)
                                === $client) {
                        unset($store['bindings'][$key]);
                    }
                }
                return null;
            }
            $origKey = array_key_first($matches);
            $orig = $matches[$origKey];
            /* Bound alias accumulation (parallel calls keep their
               alias for the hour; oldest/excess are reaped). */
            $aliases = [];
            foreach (($store['bindings'] ?? []) as $key => $b) {
                if (is_array($b) && !empty($b['alias_of'])
                        && ($b['room_id'] ?? '') === ($orig['room_id'] ?? '')
                        && is_string($b['mcp_session_hash'] ?? null)
                        && hash_equals($b['mcp_session_hash'],
                            $sessionHash)) {
                    $aliases[$key] = (int)($b['created_at'] ?? 0);
                }
            }
            asort($aliases);
            foreach ($aliases as $key => $created) {
                if ($created <= $now - CAP_CONTINUITY_ALIAS_TTL
                        || count($aliases) >= CAP_CONTINUITY_ALIAS_MAX) {
                    unset($store['bindings'][$key], $aliases[$key]);
                } else {
                    break;
                }
            }
            $alias = $orig;
            $alias['alias_of'] = $origKey;
            $alias['created_at'] = $now;
            $alias['last_tool_at'] = $now;
            unset($alias['revoked_reason'], $alias['replaced_by'],
                $alias['revoked_at']);
            $store['bindings'][cap_hash($aliasToken)] = $alias;
            $store['bindings'][$origKey]['last_tool_at'] = $now;
            cap_continuity_touch_facilitator($store, $orig, $now);
            return $aliasToken;
        });
}

/* Explicit-binding tool calls also move last_tool_at (throttled to
   one rooms-store write per 5s per binding). Revoked/unknown
   tokens touch nothing. */
function cap_continuity_touch_binding($bindingToken): void {
    if (!is_string($bindingToken) || $bindingToken === '') return;
    $key = cap_hash($bindingToken);
    $now = time();
    $store = cap_store_read('rooms');
    $binding = $store['bindings'][$key] ?? null;
    if (!is_array($binding)
            || ($binding['status'] ?? 'active') !== 'active'
            || (int)($binding['last_tool_at'] ?? 0) >= $now - 5) {
        return;
    }
    cap_store_update('rooms',
        function (array &$store) use ($key, $now) {
            $binding = $store['bindings'][$key] ?? null;
            if (!is_array($binding)
                    || ($binding['status'] ?? 'active') !== 'active'
                    || (int)($binding['expires_at'] ?? 0) <= $now
                    || (int)($binding['last_tool_at'] ?? 0) >= $now - 5) {
                return null;
            }
            $store['bindings'][$key]['last_tool_at'] = $now;
            $origKey = $binding['alias_of'] ?? null;
            if (is_string($origKey)
                    && isset($store['bindings'][$origKey])
                    && ($store['bindings'][$origKey]['status']
                        ?? 'active') === 'active') {
                $store['bindings'][$origKey]['last_tool_at'] = $now;
            }
            cap_continuity_touch_facilitator($store, $binding, $now);
            return null;
        });
}

/* Library seams (Refactor Phase 2 slice D, 2026-12-21): the OAuth,
   rooms and partitioned-ratings bodies that used to follow here now
   live in their own files, required in original order. Everything
   above is the shared core they build on. */
require_once __DIR__ . '/lib-oauth.php';
require_once __DIR__ . '/lib-rooms.php';
require_once __DIR__ . '/lib-ratings.php';
require_once __DIR__ . '/lib-events.php';
