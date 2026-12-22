<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * FlexCapades community completion statistics endpoint
 * GET [?skin=<skin-id>] — returns completion histogram + session depth stats
 *
 * Pipeline fixes (2026-12-02):
 * - Skin isolation across all 25 skins (defaults to sexcapades)
 * - Excludes QA fleet traffic (utm_source LIKE 'fleet%')
 * - Deduplicates legacy duplicate profile_uuid rows
 * - Dynamic skin catalog total (uses catalog_total when recorded; defaults to 370 for sexcapades, not stale 404)
 * - Joins session depth via browser_uuid (falling back to uuid for pre-fix rows)
 * - Returns top-level bins/bin_labels/avg_topics/topic_total alongside completion.* for full client compatibility
 */

hosted_json_content_type();
hosted_cors_reflected('https://sexcapades.io');
hosted_cors_methods('GET, OPTIONS');

hosted_options_exit(200);

$MIN_SURVEYS = 20;
$DEFAULT_TOPIC_TOTAL = 370; // Current Sexcapades catalog size (was stale 404)
$NUM_BINS = 10;

$PREFIX_TO_SKIN = hosted_prefix_to_skin();
$SKIN_TO_PREFIX = hosted_skin_to_prefix($PREFIX_TO_SKIN);

$dataDir = hosted_capades_data_dir();
$dbPath = $dataDir . '/flexcapades_data.db';
if (!file_exists($dbPath) || filesize($dbPath) === 0) {
    hosted_json_exit(['ok' => false, 'error' => 'no data yet', 'count' => 0]);
}

$filterSkin = normalizeSkinId($_GET['skin'] ?? '', $PREFIX_TO_SKIN);
if ($filterSkin === '') {
    $filterSkin = inferSkinFromHeaders($PREFIX_TO_SKIN);
}
if ($filterSkin === '') {
    $filterSkin = 'sexcapades';
}

try {
    $db = hosted_sqlite_open($dbPath, SQLITE3_OPEN_READONLY);
} catch (Exception $e) {
    hosted_json_exit(['ok' => false, 'error' => 'db unavailable', 'count' => 0]);
}

$tables = hosted_sqlite_table_names($db);
if (!in_array('surveys', $tables, true)) {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_SURVEYS, 'skin' => $filterSkin]);
}

$surveyCols = hosted_sqlite_column_names($db, 'surveys');
$hasSkin = in_array('skin', $surveyCols, true);
$hasUtm = in_array('utm_source', $surveyCols, true);
$hasProfileUuid = in_array('profile_uuid', $surveyCols, true);
$hasBrowserUuid = in_array('browser_uuid', $surveyCols, true);
$hasCatalogTotal = in_array('catalog_total', $surveyCols, true);

$whereParts = ["1=1"];
if ($hasUtm) {
    $whereParts[] = "(utm_source IS NULL OR utm_source NOT LIKE 'fleet%')";
}
if ($hasSkin) {
    $whereParts[] = hosted_skin_where($filterSkin, $SKIN_TO_PREFIX,
        "(skin = 'sexcapades' OR skin = 'sex' OR skin IS NULL OR skin = '')");
} elseif ($filterSkin !== 'sexcapades') {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_SURVEYS, 'skin' => $filterSkin]);
}

$selectCols = ['uuid', 'topic_count', 'updated_at'];
if ($hasProfileUuid) $selectCols[] = 'profile_uuid';
if ($hasBrowserUuid) $selectCols[] = 'browser_uuid';
if ($hasCatalogTotal) $selectCols[] = 'catalog_total';

$sres = $db->query("SELECT " . implode(', ', $selectCols) . " FROM surveys WHERE " . implode(' AND ', $whereParts) . " ORDER BY updated_at DESC, rowid DESC");
$dedupRows = [];
$seenProfiles = [];
$detectedTotal = 0;

if ($sres) {
    while ($row = $sres->fetchArray(SQLITE3_ASSOC)) {
        $puid = ($hasProfileUuid && !empty($row['profile_uuid'])) ? (string)$row['profile_uuid'] : '';
        $dedupKey = ($puid !== '') ? 'p:' . $puid : 'u:' . (string)$row['uuid'];
        if (isset($seenProfiles[$dedupKey])) {
            continue;
        }
        $seenProfiles[$dedupKey] = true;
        $dedupRows[] = $row;
        if ($detectedTotal === 0 && $hasCatalogTotal && !empty($row['catalog_total']) && (int)$row['catalog_total'] > 0) {
            $detectedTotal = (int)$row['catalog_total'];
        }
    }
}

$totalSurveys = count($dedupRows);
if ($totalSurveys < $MIN_SURVEYS) {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'count' => $totalSurveys, 'min_required' => $MIN_SURVEYS, 'skin' => $filterSkin]);
}

$TOPIC_TOTAL = $detectedTotal > 0 ? $detectedTotal : $DEFAULT_TOPIC_TOTAL;
$bins = array_fill(0, $NUM_BINS, 0);
$binned = 0;
$topicSum = 0;
$topicN = 0;
$topicByBrowserUuid = [];

foreach ($dedupRows as $crow) {
    if ($crow['topic_count'] === null) continue;
    $tc = max(0, (int)$crow['topic_count']);
    $rowTotal = ($hasCatalogTotal && !empty($crow['catalog_total']) && (int)$crow['catalog_total'] > 0)
        ? (int)$crow['catalog_total']
        : $TOPIC_TOTAL;
    $bin = (int)floor($tc / $rowTotal * $NUM_BINS);
    if ($bin >= $NUM_BINS) $bin = $NUM_BINS - 1;
    $bins[$bin]++;
    $binned++;
    $topicSum += $tc;
    $topicN++;

    $buuid = ($hasBrowserUuid && !empty($crow['browser_uuid'])) ? (string)$crow['browser_uuid'] : (string)$crow['uuid'];
    if (!isset($topicByBrowserUuid[$buuid]) || $tc > $topicByBrowserUuid[$buuid]) {
        $topicByBrowserUuid[$buuid] = $tc;
    }
}

$binLabels = [];
for ($i = 0; $i < $NUM_BINS; $i++) {
    $binLabels[] = ($i * 10) . '–' . (($i + 1) * 10) . '%';
}

// --- Session depth ---
$sessionDist = ['one' => 0, 'two' => 0, 'three' => 0, 'four_plus' => 0];
$singleSum = 0; $singleN = 0;
$multiSum = 0; $multiN = 0;
$usersWithSessions = 0;

if (in_array('events', $tables, true)) {
    $eventCols = hosted_sqlite_column_names($db, 'events');
    $evWhere = ["uuid IS NOT NULL", "uuid != ''", "(utm_source IS NULL OR utm_source NOT LIKE 'fleet%')"];
    if (in_array('skin', $eventCols, true)) {
        $evWhere[] = hosted_skin_where($filterSkin, $SKIN_TO_PREFIX,
            "(skin = 'sexcapades' OR skin = 'sex' OR ((skin IS NULL OR skin = '') AND event_type NOT IN ('picker_landing', 'engine_landing')))");
    }
    $eres = $db->query("SELECT uuid, COUNT(DISTINCT DATE(created_at)) AS days FROM events WHERE " . implode(' AND ', $evWhere) . " GROUP BY uuid");
    if ($eres) {
        while ($erow = $eres->fetchArray(SQLITE3_ASSOC)) {
            $days = (int)$erow['days'];
            if ($days <= 0) continue;
            $usersWithSessions++;
            $tc = isset($topicByBrowserUuid[$erow['uuid']]) ? $topicByBrowserUuid[$erow['uuid']] : null;
            if ($days === 1) {
                $sessionDist['one']++;
                if ($tc !== null) { $singleSum += $tc; $singleN++; }
            } elseif ($days === 2) {
                $sessionDist['two']++;
                if ($tc !== null) { $multiSum += $tc; $multiN++; }
            } elseif ($days === 3) {
                $sessionDist['three']++;
                if ($tc !== null) { $multiSum += $tc; $multiN++; }
            } else {
                $sessionDist['four_plus']++;
                if ($tc !== null) { $multiSum += $tc; $multiN++; }
            }
        }
    }
}

$db->close();
$avgTopics = $topicN > 0 ? round($topicSum / $topicN, 1) : 0;

echo json_encode([
    'ok' => true,
    'enough_data' => true,
    'skin' => $filterSkin,
    'total_surveys' => $totalSurveys,
    'bins' => $bins,
    'bin_labels' => $binLabels,
    'num_bins' => $NUM_BINS,
    'topic_total' => $TOPIC_TOTAL,
    'avg_topics' => $avgTopics,
    'completion' => [
        'bins' => $bins,
        'bin_labels' => $binLabels,
        'num_bins' => $NUM_BINS,
        'topic_total' => $TOPIC_TOTAL,
        'binned_surveys' => $binned,
        'avg_topics' => $avgTopics,
    ],
    'sessions' => [
        'one' => $sessionDist['one'],
        'two' => $sessionDist['two'],
        'three' => $sessionDist['three'],
        'four_plus' => $sessionDist['four_plus'],
        'total_users' => $usersWithSessions,
        'avg_topics_single_session' => $singleN > 0 ? round($singleSum / $singleN, 1) : 0,
        'avg_topics_multi_session' => $multiN > 0 ? round($multiSum / $multiN, 1) : 0,
    ],
]);
