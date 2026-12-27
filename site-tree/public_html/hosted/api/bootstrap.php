<?php
declare(strict_types=1);
/* Shared bootstrap for the hosted PHP endpoints (refactor Phase 2,
 * slice C, 2026-12-21). One home for the pieces every endpoint used
 * to copy: JSON content type, CORS variants, preflight/method
 * guards, JSON body reads and error exits, the skin prefix map and
 * skin normalization/inference, the capades-data directory, and
 * SQLite open/table/column helpers.
 *
 * Behavior-preserving by construction: each helper emits exactly
 * the headers, status codes, and body shapes the copied code did,
 * in the same order. The variants that differ per endpoint stay
 * visible at the call site as arguments:
 *  - reflected-origin CORS (collect/completion fall back to
 *    sexcapades.io; relay/voice-token to capades.io) vs wildcard
 *    CORS (histogram/rung_times send no Allow-Methods/Headers and
 *    do not short-circuit OPTIONS; discord-profile does, with 204)
 *  - preflight status (200 everywhere except discord-profile 204)
 *  - method-guard error body (voice-token carries ok:false, the
 *    others do not)
 *  - the sexcapades clause of the skin filter (collect/completion
 *    events exclude un-skinned landing pings; surveys do not)
 * Endpoint-specific logic (schemas, actions, crypto) stays in the
 * endpoints. clock-lib.php deliberately does not load this file:
 * mcp/lib.php includes it too, and it needs none of this. */

/* ---- JSON / CORS / guards ---- */

function hosted_json_content_type(): void
{
    header('Content-Type: application/json');
}

/* Reflect an allowed Capades origin (with Vary), else send the
 * endpoint's fallback origin. Returns the request Origin ('' when
 * absent) for endpoints that check it again later. */
function hosted_cors_reflected(string $fallbackOrigin): string
{
    $reqOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i', $reqOrigin)) {
        header('Access-Control-Allow-Origin: ' . $reqOrigin);
        header('Vary: Origin');
    } else {
        header('Access-Control-Allow-Origin: ' . $fallbackOrigin);
    }
    return $reqOrigin;
}

function hosted_cors_wildcard(): void
{
    header('Access-Control-Allow-Origin: *');
}

function hosted_cors_methods(string $methods): void
{
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type');
}

/* Answer a CORS preflight and stop. Status is the endpoint's own
 * (200, or 204 for discord-profile). */
function hosted_options_exit(int $status): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code($status);
        exit;
    }
}

function hosted_json_echo(array $body): void
{
    echo json_encode($body);
}

/* Echo a JSON body and stop, optionally setting the status first.
 * Without a status the response keeps whatever code was already
 * set (200 unless the endpoint set one), as the inline
 * echo/exit pairs did. */
function hosted_json_exit(array $body, ?int $status = null): void
{
    if ($status !== null) {
        http_response_code($status);
    }
    hosted_json_echo($body);
    exit;
}

/* 405 with the endpoint's own error body unless the method matches. */
function hosted_require_method(string $method, array $errorBody): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        hosted_json_exit($errorBody, 405);
    }
}

/* The {ok:false, error:...} failure shape relay, voice-token, and
 * discord-profile share (their local fail/vfail wrappers keep each
 * file's argument order). */
function hosted_fail(int $code, string $msg, array $extra = []): void
{
    hosted_json_exit(array_merge(['ok' => false, 'error' => $msg], $extra), $code);
}

/* Decoded JSON request body, or null when absent/malformed.
 * (string) cast: file_get_contents can return false, which weak
 * typing coerced to '' and strict_types would reject. */
function hosted_json_body(): mixed
{
    return json_decode((string)file_get_contents('php://input'), true);
}

function hosted_b64u(string $bin): string
{
    return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
}

function hosted_id_matches(mixed $v, string $pattern): bool
{
    return is_string($v) && (bool)preg_match($pattern, $v);
}

/* ---- Skin map / normalization ---- */

/* Canonical skin prefix <-> ID map (matches app/js/skin-catalog.js)
 * for normalizing incoming `skin` values and inferring the active
 * skin from headers. Was copied into collect, completion,
 * histogram, and rung_times. */
function hosted_prefix_to_skin(): array
{
    return [
        'sex'         => 'sexcapades',
        'flex'        => 'flexcapades',
        'meta'        => 'flexcapades',
        'dance'       => 'dancecapades',
        'quest'       => 'questcapades',
        'aesth'       => 'aesthcapades',
        'bio'         => 'biocapades',
        'chem'        => 'chemcapades',
        'dharma'      => 'dharmacapades',
        'discourse'   => 'discoursecapades',
        'experi'      => 'expericapades',
        'fast'        => 'fastcapades',
        'fores'       => 'forescapades',
        'lingua'      => 'linguacapades',
        'matter'      => 'mattercapades',
        'meta-indaba' => 'metaindabacapades',
        'metaindaba'  => 'metaindabacapades',
        'nous'        => 'nouscapades',
        'philo'       => 'philoscapades',
        'polis'       => 'poliscapades',
        'praxi'       => 'praxicapades',
        'quanta'      => 'quantacapades',
        'sage'        => 'sagecapades',
        'simul'       => 'simulcapades',
        'tech'        => 'techcapades',
        'theori'      => 'theoricapades',
        'voca'        => 'vocapades',
        'trip'        => 'tripcapades',
        'teleo'       => 'teleocapades',
        'responsa'     => 'responsacapades',
        'philia'      => 'philiacapades',
        'oikos'       => 'oikoscapades',
        'nomo'         => 'nomocapades',
        'ludo'         => 'ludocapades',
        'chrono'      => 'chronocapades',
        'labor'       => 'laborcapades',
        'kin'          => 'kincapades',
        'soma'         => 'somacapades',
        'topo'         => 'topocapades',
        'thana'        => 'thanacapades',
    ];
}

/* First prefix wins per skin id (sex before any later alias, flex
 * before meta), exactly as the copied loops built it. */
function hosted_skin_to_prefix(array $prefixToSkin): array
{
    $skinToPrefix = [];
    foreach ($prefixToSkin as $pfx => $sid) {
        if (!isset($skinToPrefix[$sid])) {
            $skinToPrefix[$sid] = $pfx;
        }
    }
    return $skinToPrefix;
}

/* $raw is mixed on purpose: it arrives from JSON/query input and
 * the (string) cast preserves the old weak-typing coercion of
 * numbers/bools/null. */
function normalizeSkinId(mixed $raw, array $prefixToSkin): string
{
    $val = strtolower(substr(trim((string)$raw), 0, 32));
    if ($val === '' || !preg_match('/^[a-z0-9-]+$/', $val)) {
        return '';
    }
    if (isset($prefixToSkin[$val])) {
        return $prefixToSkin[$val];
    }
    if (in_array($val, $prefixToSkin, true)) {
        return $val;
    }
    return $val;
}

function inferSkinFromHeaders(array $prefixToSkin): string
{
    // 1. Check Referer query string for ?skin=...
    $referer = $_SERVER['HTTP_REFERER'] ?? '';
    if ($referer !== '') {
        $q = parse_url($referer, PHP_URL_QUERY);
        if (is_string($q) && $q !== '') {
            parse_str($q, $qp);
            if (!empty($qp['skin'])) {
                $norm = normalizeSkinId($qp['skin'], $prefixToSkin);
                if ($norm !== '') {
                    return $norm;
                }
            }
        }
    }
    // 2. Check Origin, Referer host, and Host header
    $candidates = [];
    if (!empty($_SERVER['HTTP_ORIGIN'])) {
        $h = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
        if (is_string($h)) $candidates[] = strtolower($h);
    }
    if ($referer !== '') {
        $h = parse_url($referer, PHP_URL_HOST);
        if (is_string($h)) $candidates[] = strtolower($h);
    }
    if (!empty($_SERVER['HTTP_HOST'])) {
        $h = strtolower((string)preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST']));
        $candidates[] = $h;
    }
    foreach ($candidates as $host) {
        if ($host === 'sexcapades.io' || $host === 'www.sexcapades.io') {
            return 'sexcapades';
        }
        if ($host === 'capades.io' || $host === 'www.capades.io') {
            return 'flexcapades';
        }
        if (preg_match('/^(?:www\.)?([a-z0-9-]+)\.capades\.io$/', $host, $m)) {
            $pfx = $m[1];
            if (isset($prefixToSkin[$pfx])) {
                return $prefixToSkin[$pfx];
            }
        }
    }
    return '';
}

/* Skin-isolation WHERE fragment shared by the stats readers and
 * collect's get_stats. Only the sexcapades clause differs per
 * caller (legacy NULL/empty skin handling), so it is passed in;
 * flexcapades aliases and the generic escaped pair are identical
 * everywhere. $filterSkin is already normalized to [a-z0-9-], the
 * escape is belt-and-braces as before. */
function hosted_skin_where(string $filterSkin, array $skinToPrefix, string $sexcapadesClause): string
{
    if ($filterSkin === 'sexcapades') {
        return $sexcapadesClause;
    }
    if ($filterSkin === 'flexcapades') {
        return "(skin = 'flexcapades' OR skin = 'flex' OR skin = 'metacapades' OR skin = 'meta')";
    }
    $safeSkin = SQLite3::escapeString($filterSkin);
    $safePrefix = SQLite3::escapeString($skinToPrefix[$filterSkin] ?? $filterSkin);
    return "(skin = '$safeSkin' OR skin = '$safePrefix')";
}

/* ---- Data directory / SQLite ---- */

/* capades-data lives OUTSIDE public_html (sibling of the site
 * trees) so deploys never overwrite it: four levels up from
 * hosted/api/. voice-token's canonical dir is one level shallower
 * and stays spelled out there; this is its legacy fallback. */
function hosted_capades_data_dir(): string
{
    return dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
}

/* mkdir -p when missing. $quiet preserves discord-profile's @mkdir
 * (its store-open failure is reported as JSON, not a warning). */
function hosted_ensure_dir(string $dir, int $mode, bool $quiet = false): void
{
    if (!is_dir($dir)) {
        if ($quiet) {
            @mkdir($dir, $mode, true);
        } else {
            mkdir($dir, $mode, true);
        }
    }
}

/* Open a SQLite database. Defaults match `new SQLite3($path)`
 * (read-write + create); read-only readers pass
 * SQLITE3_OPEN_READONLY, and relay/voice-token pass their 5000ms
 * busy timeout (applied before any schema work, as before). */
function hosted_sqlite_open(string $path, ?int $flags = null, ?int $busyTimeoutMs = null): SQLite3
{
    $db = new SQLite3($path, $flags ?? (SQLITE3_OPEN_READWRITE | SQLITE3_OPEN_CREATE));
    if ($busyTimeoutMs !== null) {
        $db->busyTimeout($busyTimeoutMs);
    }
    return $db;
}

function hosted_sqlite_table_names(SQLite3 $db): array
{
    $tables = [];
    $tres = $db->query("SELECT name FROM sqlite_master WHERE type='table'");
    if ($tres) {
        while ($trow = $tres->fetchArray(SQLITE3_ASSOC)) {
            $tables[] = $trow['name'];
        }
    }
    return $tables;
}

/* Column names of one table, for the idempotent-migration checks.
 * $table is always a literal at the call sites. A failed PRAGMA
 * yields [] (the guarded readers already behaved that way). */
function hosted_sqlite_column_names(SQLite3 $db, string $table): array
{
    $cols = [];
    $res = $db->query("PRAGMA table_info($table)");
    if ($res) {
        while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
            $cols[] = $row['name'];
        }
    }
    return $cols;
}
