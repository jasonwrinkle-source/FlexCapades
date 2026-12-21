<?php
/**
 * FlexCapades rating pace statistics endpoint
 * GET [?skin=<skin-id>] — returns average rating pace from session_stats events
 *
 * Pipeline fixes (2026-12-02):
 * - Skin isolation across all 25 skins (defaults to sexcapades)
 * - Excludes QA fleet traffic (utm_source LIKE 'fleet%')
 * - Updates stale $TOPIC_TOTAL = 404 -> 370 (Sexcapades current catalog size)
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$MIN_SESSIONS = 5;
$TOPIC_TOTAL = 370;
$BAND_WIDTH = 50;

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

$dbPath = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data/flexcapades_data.db';
if (!file_exists($dbPath) || filesize($dbPath) === 0) {
    echo json_encode(['ok' => false, 'error' => 'no data yet', 'total_sessions' => 0]);
    exit;
}

$filterSkin = normalizeSkinId($_GET['skin'] ?? '', $PREFIX_TO_SKIN);
if ($filterSkin === '') {
    $filterSkin = 'sexcapades';
}

try {
    $db = new SQLite3($dbPath, SQLITE3_OPEN_READONLY);
} catch (Exception $e) {
    echo json_encode(['ok' => false, 'error' => 'db unavailable', 'total_sessions' => 0]);
    exit;
}

$tables = [];
$tres = $db->query("SELECT name FROM sqlite_master WHERE type='table'");
if ($tres) {
    while ($trow = $tres->fetchArray(SQLITE3_ASSOC)) {
        $tables[] = $trow['name'];
    }
}
if (!in_array('events', $tables, true)) {
    $db->close();
    echo json_encode(['ok' => true, 'enough_data' => false, 'total_sessions' => 0, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
    exit;
}

$eventCols = [];
$ecols = $db->query("PRAGMA table_info(events)");
if ($ecols) {
    while ($ecol = $ecols->fetchArray(SQLITE3_ASSOC)) {
        $eventCols[] = $ecol['name'];
    }
}
if (!in_array('elapsed_seconds', $eventCols, true) || !in_array('topic_count', $eventCols, true)) {
    $db->close();
    echo json_encode(['ok' => true, 'enough_data' => false, 'total_sessions' => 0, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
    exit;
}

$totalTopics = 0;
$totalSeconds = 0;
$totalSessions = 0;

$numBands = (int)ceil($TOPIC_TOTAL / $BAND_WIDTH);
$bandSeconds = array_fill(0, $numBands, 0);
$bandN = array_fill(0, $numBands, 0);

$where = [
    "event_type = 'session_stats'",
    "elapsed_seconds IS NOT NULL",
    "topic_count IS NOT NULL",
    "(utm_source IS NULL OR utm_source NOT LIKE 'fleet%')"
];
if (in_array('skin', $eventCols, true)) {
    if ($filterSkin === 'sexcapades') {
        $where[] = "(skin = 'sexcapades' OR skin = 'sex' OR skin IS NULL OR skin = '')";
    } elseif ($filterSkin === 'flexcapades') {
        $where[] = "(skin = 'flexcapades' OR skin = 'flex' OR skin = 'metacapades' OR skin = 'meta')";
    } else {
        $safeSkin = SQLite3::escapeString($filterSkin);
        $safePrefix = SQLite3::escapeString($SKIN_TO_PREFIX[$filterSkin] ?? $filterSkin);
        $where[] = "(skin = '$safeSkin' OR skin = '$safePrefix')";
    }
}

$res = $db->query("SELECT elapsed_seconds, topic_count FROM events WHERE " . implode(' AND ', $where));
if ($res) {
    while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
        $secs = max(0, (int)$row['elapsed_seconds']);
        $topics = max(0, (int)$row['topic_count']);
        if ($topics <= 0 || $secs <= 0) continue;
        if ($topics > 500 || $secs > 12 * 3600) continue;
        $totalTopics += $topics;
        $totalSeconds += $secs;
        $totalSessions++;
        $band = (int)floor($topics / $BAND_WIDTH);
        if ($band >= $numBands) $band = $numBands - 1;
        $bandSeconds[$band] += $secs;
        $bandN[$band]++;
    }
}
$db->close();

if ($totalSessions < $MIN_SESSIONS) {
    echo json_encode(['ok' => true, 'enough_data' => false, 'total_sessions' => $totalSessions, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
    exit;
}

$topicsPerMinute = $totalSeconds > 0 ? round($totalTopics / ($totalSeconds / 60), 1) : 0;

$bins = [];
for ($i = 0; $i < $numBands; $i++) {
    $lo = $i * $BAND_WIDTH;
    $hi = min(($i + 1) * $BAND_WIDTH, $TOPIC_TOTAL);
    $bins[] = [
        'range' => $lo . '-' . $hi,
        'avg_min' => $bandN[$i] > 0 ? round(($bandSeconds[$i] / $bandN[$i]) / 60, 1) : null,
        'n' => $bandN[$i],
    ];
}

echo json_encode([
    'ok' => true,
    'enough_data' => true,
    'skin' => $filterSkin,
    'topics_per_minute' => $topicsPerMinute,
    'total_sessions' => $totalSessions,
    'bins' => $bins,
]);
