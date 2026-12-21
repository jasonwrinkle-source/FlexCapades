<?php
/**
 * Sexcapades anonymous data collection endpoint
 * 
 * Handles:
 * 1. Survey upserts: POST action=survey, uuid, ratings, app_version, app_build
 * 2. Funnel events: POST action=event, uuid, event_type, utm_source, skin
 *    (skin = the skin id the event fired under, e.g. "sexcapades" or
 *    "poliscapades"; added 2026-11-18 so events can be told apart per skin.
 *    Old clients send no skin and the column stays NULL; old servers
 *    ignore the extra field — the field is optional on both sides.)
 * 
 * Privacy: No IP logging, no PII, no fingerprinting. UUID is random per-browser.
 * SQLite upsert: repeat submissions update the same record.
 */

header('Content-Type: application/json');
$reqOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^https:\/\/([a-z0-9-]+\.)?(sexcapades\.io|capades\.io)$/i', $reqOrigin)) {
    header('Access-Control-Allow-Origin: ' . $reqOrigin);
    header('Vary: Origin');
} else {
    header('Access-Control-Allow-Origin: https://sexcapades.io');
}
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Canonical 37-skin prefix <-> ID map (matches app/js/skin-catalog.js) for
// normalizing incoming `skin` values and inferring active skin from headers.
$PREFIX_TO_SKIN = [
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
    'trip'         => 'tripcapades',
    'teleo'        => 'teleocapades',
    'responsa'     => 'responsacapades',
    'philia'       => 'philiacapades',
    'oikos'        => 'oikoscapades',
    'nomo'         => 'nomocapades',
    'ludo'         => 'ludocapades',
    'chrono'       => 'chronocapades',
    'labor'        => 'laborcapades',
    'kin'          => 'kincapades',
    'soma'         => 'somacapades',
    'topo'         => 'topocapades',
];
$SKIN_TO_PREFIX = [];
foreach ($PREFIX_TO_SKIN as $pfx => $sid) {
    if (!isset($SKIN_TO_PREFIX[$sid])) {
        $SKIN_TO_PREFIX[$sid] = $pfx;
    }
}

function normalizeSkinId($raw, $prefixToSkin) {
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

function inferSkinFromHeaders($prefixToSkin) {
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
        $h = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST']));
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

// get_stats is read-only — allow GET. All write actions require POST.
$isGetStats = ($_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['action'] ?? '') === 'get_stats');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' && !$isGetStats) {
    http_response_code(405);
    echo json_encode(['error' => 'POST only (GET allowed for action=get_stats)']);
    exit;
}

// SQLite DB (auto-created) — stored OUTSIDE public_html so deploys don't overwrite it
// Path: ~/domains/capades-data/flexcapades_data.db (sibling of the site trees, not inside them)
$dataDir = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0755, true);
}
$dbPath = $dataDir . '/flexcapades_data.db';
$db = new SQLite3($dbPath);

// Create tables if not exist
$db->exec('CREATE TABLE IF NOT EXISTS surveys (
    uuid TEXT PRIMARY KEY,
    browser_uuid TEXT,
    profile_uuid TEXT,
    skin TEXT,
    ratings TEXT,
    marks TEXT,
    app_version TEXT,
    app_build TEXT,
    topic_count INTEGER,
    catalog_total INTEGER,
    utm_source TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)');

$db->exec('CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT,
    event_type TEXT,
    utm_source TEXT,
    skin TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)');

$db->exec('CREATE TABLE IF NOT EXISTS unmapped_fetishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fetish_name TEXT NOT NULL,
    list_type TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_unmapped_name ON unmapped_fetishes(fetish_name)');

// Migration: add elapsed_seconds + topic_count columns to events if missing (2026-10-12)
$eventCols = [];
$ecols = $db->query("PRAGMA table_info(events)");
while ($ecol = $ecols->fetchArray(SQLITE3_ASSOC)) {
    $eventCols[] = $ecol['name'];
}
if (!in_array('elapsed_seconds', $eventCols, true)) {
    $db->exec('ALTER TABLE events ADD COLUMN elapsed_seconds INTEGER');
}
if (!in_array('topic_count', $eventCols, true)) {
    $db->exec('ALTER TABLE events ADD COLUMN topic_count INTEGER');
}
// Migration: add skin to events so events can be told apart per skin (2026-11-18)
if (!in_array('skin', $eventCols, true)) {
    $db->exec('ALTER TABLE events ADD COLUMN skin TEXT');
}

// Idempotent surveys migrations (2026-10-14, 2026-12-02 pipeline fix)
$surveyCols = [];
$scols = $db->query("PRAGMA table_info(surveys)");
while ($scol = $scols->fetchArray(SQLITE3_ASSOC)) {
    $surveyCols[] = $scol['name'];
}
if (!in_array('profile_uuid', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN profile_uuid TEXT');
}
if (!in_array('browser_uuid', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN browser_uuid TEXT');
}
if (!in_array('app_build', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN app_build TEXT');
}
if (!in_array('skin', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN skin TEXT');
}
if (!in_array('marks', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN marks TEXT');
}
if (!in_array('utm_source', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN utm_source TEXT');
}
if (!in_array('catalog_total', $surveyCols, true)) {
    $db->exec('ALTER TABLE surveys ADD COLUMN catalog_total INTEGER');
}
if (!in_array('created_at', $surveyCols, true)) {
    // SQLite ALTER TABLE does not allow non-constant CURRENT_TIMESTAMP default
    $db->exec('ALTER TABLE surveys ADD COLUMN created_at DATETIME');
}
// Lookup indexes (non-unique so pre-existing DBs with legacy duplicate rows never error on open)
$db->exec('CREATE INDEX IF NOT EXISTS idx_surveys_profile_uuid_lookup ON surveys(profile_uuid)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_surveys_skin ON surveys(skin)');

/* Statistics collection (Jason ruling 2026-12-20: collect the lot).
   Append-only survey snapshots, topic/reason exposure, room-close
   aggregate counters, stamped events. IDs/counts/buckets only —
   never private words, Veiled material, or free text. */
foreach (['app_build','catalog_version','device_class','entry_view','language','return_interval','skin_path'] as $col) {
    if (!in_array($col, $eventCols, true)) $db->exec("ALTER TABLE events ADD COLUMN $col TEXT");
}
foreach (['reasons','reason_set_version','catalog_version'] as $col) {
    if (!in_array($col, $surveyCols, true)) $db->exec("ALTER TABLE surveys ADD COLUMN $col TEXT");
}
$db->exec('CREATE TABLE IF NOT EXISTS survey_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT, browser_uuid TEXT, profile_uuid TEXT,
    skin TEXT, ratings TEXT, marks TEXT, reasons TEXT, reason_set_version TEXT,
    catalog_version TEXT, app_version TEXT, app_build TEXT, topic_count INTEGER,
    catalog_total INTEGER, utm_source TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
$db->exec('CREATE TABLE IF NOT EXISTS topic_exposures (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT, skin TEXT, topic_id TEXT,
    catalog_version TEXT, order_index INTEGER, shown_count INTEGER, rated INTEGER,
    revisions INTEGER, dwell_ms INTEGER, latency_ms INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
$db->exec('CREATE INDEX IF NOT EXISTS idx_exposure_skin_topic ON topic_exposures(skin, topic_id)');
$db->exec('CREATE TABLE IF NOT EXISTS reason_exposures (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT, skin TEXT, topic_id TEXT,
    reason_id TEXT, pole_key TEXT, flank TEXT, state TEXT, shown_count INTEGER,
    catalog_version TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
$db->exec('CREATE TABLE IF NOT EXISTS room_close_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT, skin TEXT, room_size INTEGER,
    facilitator_type TEXT, operation TEXT, completion TEXT, duration_seconds INTEGER,
    topics_focused INTEGER, catalog_version TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
/* Conversational close-out counters (2026-12-20): aggregate only,
   no names/seat IDs/topic IDs/content. Columns added in place so
   existing stores migrate without losing rows. */
$roomCloseCols = [];
foreach ($db->query('PRAGMA table_info(room_close_stats)') as $col) {
    $roomCloseCols[] = $col['name'];
}
foreach (['conv_floor_turns','conv_identified_seconds','conv_pace_votes',
          'conv_shared_rating_changes','conv_repair_signals',
          'conv_outside_agenda','conv_wandering','conv_vetoed',
          'conv_agenda_covered','conv_agenda_original',
          'conv_comments_typed','conv_comments_dictated',
          'conv_steelman_offered','conv_steelman_completed',
          'conv_reasons_discussed_linked','conv_deference_invite'] as $convCol) {
    if (!in_array($convCol, $roomCloseCols, true)) {
        $db->exec('ALTER TABLE room_close_stats ADD COLUMN ' . $convCol . ' INTEGER');
    }
}

// Parse input
$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    $input = $_POST;
}
// For GET requests (get_stats), action comes from query string
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $input = $_GET;
}

$action = $input['action'] ?? '';
$uuid = $input['uuid'] ?? '';

// UUID validation only for actions that write data (survey, event)
// get_stats is read-only and doesn't need a UUID
if ($action !== 'get_stats') {
    // Validate UUID (must be non-empty, max 64 chars, alphanumeric + hyphens)
    if (!preg_match('/^[a-zA-Z0-9-]{1,64}$/', $uuid)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid UUID']);
        exit;
    }
}

if ($action === 'survey') {
    // Upsert anonymous survey ratings & marks (2026-12-02 pipeline fix):
    // - Single-row upsert keyed on profile_uuid when provided (else browser uuid),
    //   preventing both cross-profile clobber and the legacy duplicate-row bug.
    // - Stores skin, utm_source, catalog_total, marks (whitelisted tokens only),
    //   and immutable created_at alongside updated_at.
    $rawRatings = $input['ratings'] ?? '';
    if (is_array($rawRatings)) {
        $ratings = json_encode($rawRatings);
        if ($ratings === false) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid ratings JSON']);
            exit;
        }
    } else {
        $ratings = (string)$rawRatings;
    }

    if (strlen($ratings) > 120000) {
        http_response_code(400);
        echo json_encode(['error' => 'Ratings too large']);
        exit;
    }
    // If client sends JSON ratings (preferred), validate structure; still tolerate
    // legacy SX Base64URL strings from cached clients during rollout.
    $trimmedRatings = ltrim($ratings);
    if ($trimmedRatings !== '' && ($trimmedRatings[0] === '{' || $trimmedRatings[0] === '[')) {
        $decodedRatings = json_decode($ratings, true);
        if (!is_array($decodedRatings)) {
            http_response_code(400);
            echo json_encode(['error' => 'Malformed ratings JSON']);
            exit;
        }
    }

    // Sanitize optional marks JSON: whitelist ONLY the 5 anonymous marker tokens
    // so free-text notes or PII can never enter the database.
    $allowedMarks = ['favorite', 'limit', 'notinterested', 'fantasyonly', 'alreadytried'];
    $rawMarks = $input['marks'] ?? null;
    $marksJson = '';
    if ($rawMarks !== null && $rawMarks !== '') {
        if (is_string($rawMarks)) {
            if (strlen($rawMarks) > 30000) {
                http_response_code(400);
                echo json_encode(['error' => 'Marks too large']);
                exit;
            }
            $decodedMarks = json_decode($rawMarks, true);
        } elseif (is_array($rawMarks)) {
            $decodedMarks = $rawMarks;
        } else {
            $decodedMarks = null;
        }
        if (is_array($decodedMarks)) {
            $cleanMarks = [];
            foreach ($decodedMarks as $tid => $mval) {
                if (!is_string($tid) || strlen($tid) > 100 || !preg_match('/^[a-zA-Z0-9_-]+$/', $tid)) {
                    continue;
                }
                $list = is_array($mval) ? $mval : [$mval];
                $kept = [];
                foreach ($list as $mk) {
                    if (is_string($mk) && in_array($mk, $allowedMarks, true) && !in_array($mk, $kept, true)) {
                        $kept[] = $mk;
                    }
                }
                if (count($kept) === 1) {
                    $cleanMarks[$tid] = $kept[0];
                } elseif (count($kept) > 1) {
                    $cleanMarks[$tid] = $kept;
                }
            }
            $marksJson = empty($cleanMarks) ? '{}' : json_encode($cleanMarks);
            if ($marksJson === false || strlen($marksJson) > 30000) {
                $marksJson = '{}';
            }
        }
    }

    // Reasons: IDs only, pole/flank/discussed/weight/source whitelist.
    $reasonsJson = '';
    $rawReasons = $input['reasons'] ?? null;
    if ($rawReasons !== null && $rawReasons !== '') {
        $decodedReasons = is_string($rawReasons) ? (strlen($rawReasons) <= 120000 ? json_decode($rawReasons, true) : null) : $rawReasons;
        if (is_array($decodedReasons)) {
            $cleanReasons = [];
            foreach ($decodedReasons as $tid => $list) {
                if (!is_string($tid) || !preg_match('/^[a-zA-Z0-9_-]+$/', $tid) || !is_array($list)) continue;
                $kept = [];
                foreach (array_slice($list, 0, 64) as $r) {
                    if (!is_array($r)) continue;
                    $rid = (string)($r['reason_id'] ?? '');
                    if (!preg_match('/^[a-zA-Z0-9_-]+$/', $rid)) continue;
                    $kept[] = ['reason_id' => $rid,
                        'pole_key' => substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($r['pole_key'] ?? '')), 0, 64),
                        'flank' => substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($r['flank'] ?? '')), 0, 16),
                        'weight' => max(-100, min(100, intval($r['weight'] ?? 0))),
                        'source' => substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($r['source'] ?? '')), 0, 24),
                        'discussed' => !empty($r['discussed']) ? 1 : 0];
                }
                if ($kept) $cleanReasons[$tid] = $kept;
            }
            $reasonsJson = json_encode($cleanReasons);
            if ($reasonsJson === false || strlen($reasonsJson) > 120000) $reasonsJson = '';
        }
    }
    $reasonSetVersion = substr((string)($input['reason_set_version'] ?? ''), 0, 64);
    $catalogVersion = substr((string)($input['catalog_version'] ?? ''), 0, 64);
    $appVersion = substr((string)($input['app_version'] ?? ''), 0, 32);
    $appBuild = substr((string)($input['app_build'] ?? ''), 0, 32);
    $topicCount = max(0, min(5000, intval($input['topic_count'] ?? 0)));
    $catalogTotal = isset($input['catalog_total']) && $input['catalog_total'] !== ''
        ? max(0, min(5000, intval($input['catalog_total'])))
        : null;
    $profileUuid = (string)($input['profile_uuid'] ?? '');
    $utmSource = substr((string)($input['utm_source'] ?? ''), 0, 128);

    // Validate profile_uuid if provided
    if ($profileUuid !== '' && !preg_match('/^[a-zA-Z0-9-]{1,64}$/', $profileUuid)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid profile UUID']);
        exit;
    }

    $skin = normalizeSkinId($input['skin'] ?? '', $PREFIX_TO_SKIN);
    if ($skin === '') {
        $skin = inferSkinFromHeaders($PREFIX_TO_SKIN);
    }
    if ($skin === '') {
        $skin = 'sexcapades';
    }

    // Single canonical row key: profile_uuid when provided, else browser uuid.
    $rowKey = ($profileUuid !== '') ? $profileUuid : $uuid;

    // Clean up any legacy duplicate row from pre-fix double-insert behavior.
    if ($profileUuid !== '') {
        $delStmt = $db->prepare('DELETE FROM surveys WHERE profile_uuid = :profile_uuid AND uuid != :row_key');
        $delStmt->bindValue(':profile_uuid', $profileUuid, SQLITE3_TEXT);
        $delStmt->bindValue(':row_key', $rowKey, SQLITE3_TEXT);
        $delStmt->execute();
    }

    $stmt = $db->prepare('INSERT INTO surveys (uuid, browser_uuid, profile_uuid, skin, ratings, marks, reasons, reason_set_version, catalog_version, app_version, app_build, topic_count, catalog_total, utm_source, created_at, updated_at)
        VALUES (:row_key, :browser_uuid, :profile_uuid, :skin, :ratings, :marks, :reasons, :reason_set_version, :catalog_version, :app_version, :app_build, :topic_count, :catalog_total, :utm_source, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(uuid) DO UPDATE SET
            browser_uuid = :browser_uuid,
            profile_uuid = :profile_uuid,
            skin = :skin,
            ratings = :ratings,
            marks = CASE WHEN :marks != "" THEN :marks ELSE surveys.marks END,
            reasons = CASE WHEN :reasons != "" THEN :reasons ELSE surveys.reasons END,
            reason_set_version = CASE WHEN :reason_set_version != "" THEN :reason_set_version ELSE surveys.reason_set_version END,
            catalog_version = CASE WHEN :catalog_version != "" THEN :catalog_version ELSE surveys.catalog_version END,
            app_version = :app_version,
            app_build = :app_build,
            topic_count = :topic_count,
            catalog_total = COALESCE(:catalog_total, surveys.catalog_total),
            utm_source = :utm_source,
            created_at = COALESCE(surveys.created_at, CURRENT_TIMESTAMP),
            updated_at = CURRENT_TIMESTAMP');
    $stmt->bindValue(':row_key', $rowKey, SQLITE3_TEXT);
    $stmt->bindValue(':browser_uuid', $uuid, SQLITE3_TEXT);
    $stmt->bindValue(':profile_uuid', $profileUuid, SQLITE3_TEXT);
    $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
    $stmt->bindValue(':ratings', $ratings, SQLITE3_TEXT);
    $stmt->bindValue(':marks', $marksJson, SQLITE3_TEXT);
    $stmt->bindValue(':reasons', $reasonsJson, SQLITE3_TEXT);
    $stmt->bindValue(':reason_set_version', $reasonSetVersion, SQLITE3_TEXT);
    $stmt->bindValue(':catalog_version', $catalogVersion, SQLITE3_TEXT);
    $stmt->bindValue(':app_version', $appVersion, SQLITE3_TEXT);
    $stmt->bindValue(':app_build', $appBuild, SQLITE3_TEXT);
    $stmt->bindValue(':topic_count', $topicCount, SQLITE3_INTEGER);
    $stmt->bindValue(':catalog_total', $catalogTotal, $catalogTotal === null ? SQLITE3_NULL : SQLITE3_INTEGER);
    $stmt->bindValue(':utm_source', $utmSource, SQLITE3_TEXT);
    $stmt->execute();

    // Append-only snapshot: history survives the upsert.
    $snap = $db->prepare('INSERT INTO survey_snapshots (uuid, browser_uuid, profile_uuid, skin, ratings, marks, reasons, reason_set_version, catalog_version, app_version, app_build, topic_count, catalog_total, utm_source) VALUES (:row_key, :browser_uuid, :profile_uuid, :skin, :ratings, :marks, :reasons, :reason_set_version, :catalog_version, :app_version, :app_build, :topic_count, :catalog_total, :utm_source)');
    $snap->bindValue(':row_key', $rowKey, SQLITE3_TEXT);
    $snap->bindValue(':browser_uuid', $uuid, SQLITE3_TEXT);
    $snap->bindValue(':profile_uuid', $profileUuid, SQLITE3_TEXT);
    $snap->bindValue(':skin', $skin, SQLITE3_TEXT);
    $snap->bindValue(':ratings', $ratings, SQLITE3_TEXT);
    $snap->bindValue(':marks', $marksJson, SQLITE3_TEXT);
    $snap->bindValue(':reasons', $reasonsJson, SQLITE3_TEXT);
    $snap->bindValue(':reason_set_version', $reasonSetVersion, SQLITE3_TEXT);
    $snap->bindValue(':catalog_version', $catalogVersion, SQLITE3_TEXT);
    $snap->bindValue(':app_version', $appVersion, SQLITE3_TEXT);
    $snap->bindValue(':app_build', $appBuild, SQLITE3_TEXT);
    $snap->bindValue(':topic_count', $topicCount, SQLITE3_INTEGER);
    $snap->bindValue(':catalog_total', $catalogTotal, $catalogTotal === null ? SQLITE3_NULL : SQLITE3_INTEGER);
    $snap->bindValue(':utm_source', $utmSource, SQLITE3_TEXT);
    $snap->execute();
    echo json_encode(['ok' => true, 'action' => 'survey_upserted', 'skin' => $skin]);
    
} elseif ($action === 'event') {
    // Log funnel event
    $eventType = $input['event_type'] ?? '';
    $utmSource = $input['utm_source'] ?? '';
    
    // Validate event type (whitelist)
    $allowedEvents = ['quickstart_started', 'quickstart_completed', 'qr_sheet_shared', 'gate_passed', 'scan_started', 'session_stats', 'picker_landing', 'engine_landing', 'ghost_confirmed', 'ghost_dismissed', 'room_joined', 'room_rated', 'room_stayed', 'skin_switched'];
    if (!in_array($eventType, $allowedEvents)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid event type']);
        exit;
    }
    
    // Sanitize UTM (max 128 chars)
    $utmSource = substr($utmSource, 0, 128);

    // Skin id (per-skin analytics, 2026-11-18): normalize prefix/full ID,
    // and fall back to Origin/Referer/Host if omitted so events are always
    // attributed to the skin being visited.
    $skin = normalizeSkinId($input['skin'] ?? '', $PREFIX_TO_SKIN);
    if ($skin === '') {
        $skin = inferSkinFromHeaders($PREFIX_TO_SKIN);
    }

    // Optional session stats payload (topic_count, elapsed_seconds)
    $elapsedSeconds = isset($input['elapsed_seconds']) ? max(0, intval($input['elapsed_seconds'])) : null;
    $statTopicCount = isset($input['topic_count']) ? max(0, intval($input['topic_count'])) : null;
    
    $stamp = function ($k, $n) use ($input) { return substr(preg_replace('/[^a-zA-Z0-9@._>:\/-]/', '', (string)($input[$k] ?? '')), 0, $n); };
    $stmt = $db->prepare('INSERT INTO events (uuid, event_type, utm_source, skin, elapsed_seconds, topic_count, app_build, catalog_version, device_class, entry_view, language, return_interval, skin_path) VALUES (:uuid, :event_type, :utm_source, :skin, :elapsed_seconds, :topic_count, :app_build, :catalog_version, :device_class, :entry_view, :language, :return_interval, :skin_path)');
    $stmt->bindValue(':uuid', $uuid, SQLITE3_TEXT);
    $stmt->bindValue(':event_type', $eventType, SQLITE3_TEXT);
    $stmt->bindValue(':utm_source', $utmSource, SQLITE3_TEXT);
    $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
    $stmt->bindValue(':elapsed_seconds', $elapsedSeconds, $elapsedSeconds === null ? SQLITE3_NULL : SQLITE3_INTEGER);
    $stmt->bindValue(':topic_count', $statTopicCount, $statTopicCount === null ? SQLITE3_NULL : SQLITE3_INTEGER);
    $stmt->bindValue(':app_build', $stamp('app_build', 32), SQLITE3_TEXT);
    $stmt->bindValue(':catalog_version', $stamp('catalog_version', 64), SQLITE3_TEXT);
    $stmt->bindValue(':device_class', $stamp('device_class', 16), SQLITE3_TEXT);
    $stmt->bindValue(':entry_view', $stamp('entry_view', 32), SQLITE3_TEXT);
    $stmt->bindValue(':language', $stamp('language', 16), SQLITE3_TEXT);
    $stmt->bindValue(':return_interval', $stamp('return_interval', 16), SQLITE3_TEXT);
    $stmt->bindValue(':skin_path', $stamp('skin_path', 256), SQLITE3_TEXT);
    $stmt->execute();
    
    echo json_encode(['ok' => true, 'action' => 'event_logged', 'skin' => $skin]);
    
} elseif ($action === 'exposure' || $action === 'reason_exposure' || $action === 'room_close') {
    $catalogVersion = substr((string)($input['catalog_version'] ?? ''), 0, 64);
    $cleanId = function ($v, $n = 64) { return substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)$v), 0, $n); };
    if ($action === 'room_close') {
        /* Small-room suppression: conversational counters persist
           only for rooms of 5+ admitted seats; below that they
           could identify by elimination, so zeros are stored. */
        $conv = is_array($input['conversational'] ?? null) ? $input['conversational'] : [];
        $convOk = intval($input['room_size'] ?? 0) >= 5;
        $convInt = function ($k) use ($conv, $convOk) {
            return $convOk ? max(0, min(100000, intval($conv[$k] ?? 0))) : 0;
        };
        $stmt = $db->prepare('INSERT INTO room_close_stats (uuid, skin, room_size, facilitator_type, operation, completion, duration_seconds, topics_focused, catalog_version, conv_floor_turns, conv_identified_seconds, conv_pace_votes, conv_shared_rating_changes, conv_repair_signals, conv_outside_agenda, conv_wandering, conv_vetoed, conv_agenda_covered, conv_agenda_original, conv_comments_typed, conv_comments_dictated, conv_steelman_offered, conv_steelman_completed, conv_reasons_discussed_linked, conv_deference_invite) VALUES (:uuid, :skin, :room_size, :facilitator_type, :operation, :completion, :duration_seconds, :topics_focused, :catalog_version, :cft, :cis, :cpv, :csrc, :crs, :coa, :cw, :cv, :cac, :cao, :cct, :ccd, :cso, :csc, :crdl, :cdi)');
        $stmt->bindValue(':uuid', $uuid, SQLITE3_TEXT);
        $stmt->bindValue(':skin', normalizeSkinId($input['skin'] ?? '', $PREFIX_TO_SKIN), SQLITE3_TEXT);
        $stmt->bindValue(':room_size', max(0, min(500, intval($input['room_size'] ?? 0))), SQLITE3_INTEGER);
        $stmt->bindValue(':facilitator_type', $cleanId($input['facilitator_type'] ?? 'none', 16), SQLITE3_TEXT);
        $stmt->bindValue(':operation', $cleanId($input['operation'] ?? '', 16), SQLITE3_TEXT);
        $stmt->bindValue(':completion', $cleanId($input['completion'] ?? '', 16), SQLITE3_TEXT);
        $stmt->bindValue(':duration_seconds', max(0, min(86400, intval($input['duration_seconds'] ?? 0))), SQLITE3_INTEGER);
        $stmt->bindValue(':topics_focused', max(0, min(5000, intval($input['topics_focused'] ?? 0))), SQLITE3_INTEGER);
        $stmt->bindValue(':catalog_version', $catalogVersion, SQLITE3_TEXT);
        $stmt->bindValue(':cft', $convInt('floor_turns'), SQLITE3_INTEGER);
        $stmt->bindValue(':cis', $convInt('identified_seconds_total'), SQLITE3_INTEGER);
        $stmt->bindValue(':cpv', $convInt('pace_votes'), SQLITE3_INTEGER);
        $stmt->bindValue(':csrc', $convInt('shared_rating_changes'), SQLITE3_INTEGER);
        $stmt->bindValue(':crs', $convInt('repair_signals'), SQLITE3_INTEGER);
        $stmt->bindValue(':coa', $convInt('outside_agenda_focuses'), SQLITE3_INTEGER);
        $stmt->bindValue(':cw', $convInt('wandering_focuses'), SQLITE3_INTEGER);
        $stmt->bindValue(':cv', $convInt('vetoed_count'), SQLITE3_INTEGER);
        $stmt->bindValue(':cac', $convInt('agenda_topics_covered'), SQLITE3_INTEGER);
        $stmt->bindValue(':cao', $convInt('agenda_topics_original'), SQLITE3_INTEGER);
        $stmt->bindValue(':cct', $convInt('comments_typed'), SQLITE3_INTEGER);
        $stmt->bindValue(':ccd', $convInt('comments_dictated'), SQLITE3_INTEGER);
        $stmt->bindValue(':cso', $convInt('steelman_offered'), SQLITE3_INTEGER);
        $stmt->bindValue(':csc', $convInt('steelman_completed'), SQLITE3_INTEGER);
        $stmt->bindValue(':crdl', $convInt('reasons_discussed_linked'), SQLITE3_INTEGER);
        $stmt->bindValue(':cdi', $convInt('deference_invite_signal'), SQLITE3_INTEGER);
        $stmt->execute();
        echo json_encode(['ok' => true, 'action' => 'room_close_logged']);
    } else {
        $rows = is_array($input['rows'] ?? null) ? array_slice($input['rows'], 0, 600) : [];
        $count = 0;
        $db->exec('BEGIN');
        foreach ($rows as $r) {
            if (!is_array($r)) continue;
            $skin = normalizeSkinId($r['skin'] ?? '', $PREFIX_TO_SKIN);
            $topicId = $cleanId($r['topic_id'] ?? '');
            if ($topicId === '') continue;
            if ($action === 'exposure') {
                $stmt = $db->prepare('INSERT INTO topic_exposures (uuid, skin, topic_id, catalog_version, order_index, shown_count, rated, revisions, dwell_ms, latency_ms) VALUES (:uuid, :skin, :topic_id, :catalog_version, :order_index, :shown_count, :rated, :revisions, :dwell_ms, :latency_ms)');
                $stmt->bindValue(':order_index', max(0, intval($r['order_index'] ?? 0)), SQLITE3_INTEGER);
                $stmt->bindValue(':shown_count', max(0, min(10000, intval($r['shown_count'] ?? 0))), SQLITE3_INTEGER);
                $stmt->bindValue(':rated', !empty($r['rated']) ? 1 : 0, SQLITE3_INTEGER);
                $stmt->bindValue(':revisions', max(0, min(10000, intval($r['revisions'] ?? 0))), SQLITE3_INTEGER);
                $stmt->bindValue(':dwell_ms', max(0, min(86400000, intval($r['dwell_ms'] ?? 0))), SQLITE3_INTEGER);
                $lat = isset($r['latency_ms']) && $r['latency_ms'] !== null ? max(0, min(86400000, intval($r['latency_ms']))) : null;
                $stmt->bindValue(':latency_ms', $lat, $lat === null ? SQLITE3_NULL : SQLITE3_INTEGER);
            } else {
                $reasonId = $cleanId($r['reason_id'] ?? '');
                if ($reasonId === '') continue;
                $stmt = $db->prepare('INSERT INTO reason_exposures (uuid, skin, topic_id, reason_id, pole_key, flank, state, shown_count, catalog_version) VALUES (:uuid, :skin, :topic_id, :reason_id, :pole_key, :flank, :state, :shown_count, :catalog_version)');
                $stmt->bindValue(':reason_id', $reasonId, SQLITE3_TEXT);
                $stmt->bindValue(':pole_key', $cleanId($r['pole_key'] ?? ''), SQLITE3_TEXT);
                $stmt->bindValue(':flank', $cleanId($r['flank'] ?? '', 16), SQLITE3_TEXT);
                $state = $cleanId($r['state'] ?? 'shown', 16);
                $stmt->bindValue(':state', in_array($state, ['shown','highlighted','discussed','prompted'], true) ? $state : 'shown', SQLITE3_TEXT);
                $stmt->bindValue(':shown_count', max(0, min(10000, intval($r['shown_count'] ?? 0))), SQLITE3_INTEGER);
            }
            $stmt->bindValue(':uuid', $uuid, SQLITE3_TEXT);
            $stmt->bindValue(':skin', $skin, SQLITE3_TEXT);
            $stmt->bindValue(':topic_id', $topicId, SQLITE3_TEXT);
            $stmt->bindValue(':catalog_version', $catalogVersion, SQLITE3_TEXT);
            $stmt->execute();
            $count++;
        }
        $db->exec('COMMIT');
        echo json_encode(['ok' => true, 'action' => $action . '_logged', 'count' => $count]);
    }

} elseif ($action === 'unmapped') {
    // Anonymous unmapped fetish name collection for importer mapping improvement
    // Expects: fetishes = array of {name, list_type} (already decoded from JSON body)
    $fetishes = $input['fetishes'] ?? [];
    if (!is_array($fetishes)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid fetishes payload']);
        exit;
    }
    $stmt = $db->prepare('INSERT INTO unmapped_fetishes (fetish_name, list_type) VALUES (:name, :list_type)');
    $count = 0;
    foreach ($fetishes as $f) {
        $name = trim($f['name'] ?? '');
        $listType = $f['list_type'] ?? '';
        if ($name === '' || !in_array($listType, ['into', 'curious'])) continue;
        if (mb_strlen($name) > 200) $name = mb_substr($name, 0, 200);
        $stmt->bindValue(':name', $name, SQLITE3_TEXT);
        $stmt->bindValue(':list_type', $listType, SQLITE3_TEXT);
        $stmt->execute();
        $count++;
    }
    echo json_encode(['ok' => true, 'action' => 'unmapped_logged', 'count' => $count]);

} elseif ($action === 'get_stats') {
    // Public visitor count for odometer display (no PII, just aggregates)
    // Fleet traffic is EXCLUDED from the public count: the QA fleet (browser
    // squads + Playwright) loads the app with ?utm_source=fleet, and those
    // events are tagged, not counted. Collection itself is unchanged
    // (analytics law) — only the displayed count excludes them. The 'fleet%'
    // pattern also covers 'fleet-playwright' / 'fleet-squad' if used later.
    $notFleet = "utm_source IS NULL OR utm_source NOT LIKE 'fleet%'";

    // Per-skin breakdown (strict per-skin isolation): always resolve a canonical
    // skin ID (from explicit `skin` parameter or Origin/Referer/Host headers,
    // defaulting to 'sexcapades' so global cross-skin totals are never returned
    // to skin visitor counters).
    $filterSkin = normalizeSkinId($input['skin'] ?? '', $PREFIX_TO_SKIN);
    if ($filterSkin === '') {
        $filterSkin = inferSkinFromHeaders($PREFIX_TO_SKIN);
    }
    if ($filterSkin === '') {
        $filterSkin = 'sexcapades';
    }

    if ($filterSkin === 'sexcapades') {
        // Legacy pre-2026-11-18 Sexcapades events had skin IS NULL or skin = '',
        // EXCEPT picker_landing / engine_landing rows which were logged with empty
        // skin from non-Sexcapades skins. Exclude un-skinned landing pings from Sexcapades.
        $skinWhere = " AND (skin = 'sexcapades' OR skin = 'sex' OR ((skin IS NULL OR skin = '') AND event_type NOT IN ('picker_landing', 'engine_landing')))";
    } else {
        $safeSkin = SQLite3::escapeString($filterSkin);
        $safePrefix = SQLite3::escapeString($SKIN_TO_PREFIX[$filterSkin] ?? $filterSkin);
        if ($filterSkin === 'flexcapades') {
            $skinWhere = " AND (skin = 'flexcapades' OR skin = 'flex' OR skin = 'metacapades' OR skin = 'meta')";
        } else {
            $skinWhere = " AND (skin = '$safeSkin' OR skin = '$safePrefix')";
        }
    }

    $uniqueVisitors = $db->querySingle("SELECT COUNT(DISTINCT uuid) FROM events WHERE ($notFleet)$skinWhere");
    $gatePasses = $db->querySingle("SELECT COUNT(*) FROM events WHERE event_type = 'gate_passed' AND ($notFleet)$skinWhere");
    $qsStarts = $db->querySingle("SELECT COUNT(*) FROM events WHERE event_type = 'quickstart_started' AND ($notFleet)$skinWhere");
    $qsCompletes = $db->querySingle("SELECT COUNT(*) FROM events WHERE event_type = 'quickstart_completed' AND ($notFleet)$skinWhere");
    
    echo json_encode([
        'ok' => true,
        'skin' => $filterSkin,
        'unique_visitors' => (int)$uniqueVisitors,
        'gate_passed' => (int)$gatePasses,
        'quickstart_started' => (int)$qsStarts,
        'quickstart_completed' => (int)$qsCompletes
    ]);
    
} else {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid action. Use action=survey, action=event, action=unmapped, or action=get_stats']);
}

$db->close();
