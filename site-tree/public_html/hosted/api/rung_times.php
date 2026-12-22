<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * FlexCapades rating pace statistics endpoint
 * GET [?skin=<skin-id>] — returns average rating pace from session_stats events
 *
 * Pipeline fixes (2026-12-02):
 * - Skin isolation across all 25 skins (defaults to sexcapades)
 * - Excludes QA fleet traffic (utm_source LIKE 'fleet%')
 * - Updates stale $TOPIC_TOTAL = 404 -> 370 (Sexcapades current catalog size)
 */

hosted_json_content_type();
hosted_cors_wildcard();

$MIN_SESSIONS = 5;
$TOPIC_TOTAL = 370;
$BAND_WIDTH = 50;

$PREFIX_TO_SKIN = hosted_prefix_to_skin();
$SKIN_TO_PREFIX = hosted_skin_to_prefix($PREFIX_TO_SKIN);

$dbPath = hosted_capades_data_dir() . '/flexcapades_data.db';
if (!file_exists($dbPath) || filesize($dbPath) === 0) {
    hosted_json_exit(['ok' => false, 'error' => 'no data yet', 'total_sessions' => 0]);
}

$filterSkin = normalizeSkinId($_GET['skin'] ?? '', $PREFIX_TO_SKIN);
if ($filterSkin === '') {
    $filterSkin = 'sexcapades';
}

try {
    $db = hosted_sqlite_open($dbPath, SQLITE3_OPEN_READONLY);
} catch (Exception $e) {
    hosted_json_exit(['ok' => false, 'error' => 'db unavailable', 'total_sessions' => 0]);
}

$tables = hosted_sqlite_table_names($db);
if (!in_array('events', $tables, true)) {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'total_sessions' => 0, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
}

$eventCols = hosted_sqlite_column_names($db, 'events');
if (!in_array('elapsed_seconds', $eventCols, true) || !in_array('topic_count', $eventCols, true)) {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'total_sessions' => 0, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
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
    $where[] = hosted_skin_where($filterSkin, $SKIN_TO_PREFIX,
        "(skin = 'sexcapades' OR skin = 'sex' OR skin IS NULL OR skin = '')");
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
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'total_sessions' => $totalSessions, 'min_required' => $MIN_SESSIONS, 'skin' => $filterSkin]);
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
