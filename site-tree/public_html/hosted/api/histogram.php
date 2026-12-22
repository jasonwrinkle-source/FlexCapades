<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * FlexCapades community ratings histogram endpoint
 * GET ?topic=<topic-id>[&skin=<skin-id>] — returns histogram bins for a topic's ratings
 *
 * Pipeline fixes (2026-12-02):
 * - Strict per-skin isolation (all 25 skins; legacy NULL/empty skin -> sexcapades only)
 * - Excludes QA fleet traffic (utm_source LIKE 'fleet%')
 * - Deduplicates legacy duplicate profile_uuid rows (newest row per profile wins)
 * - True unique-respondent k-anonymity (1 observation per respondent; eliminates
 *   give+receive flank double-counting that halved the $MIN_RATINGS threshold)
 * - Supports scalar, bidirectional {give, receive}, trilinear {line}, and stance {advocacy} shapes
 * - Aggregates whitelisted markers over the same skin-isolated, non-fleet, deduplicated denominator
 */

hosted_json_content_type();
hosted_cors_wildcard();

$MIN_RATINGS = 20;
$NUM_BINS = 12; // bins across -100 to +100
$BIN_WIDTH = 200 / $NUM_BINS;

$PREFIX_TO_SKIN = hosted_prefix_to_skin();
$SKIN_TO_PREFIX = hosted_skin_to_prefix($PREFIX_TO_SKIN);

/**
 * Extract a single representative numeric score in [-100, 100] per respondent
 * so each unique respondent contributes at most 1 observation to the histogram.
 */
function extractRespondentScore($r) {
    if (is_numeric($r)) {
        return (float)$r;
    }
    if (!is_array($r)) {
        return null;
    }
    // Bidirectional {give, receive}
    $flanks = [];
    if (isset($r['give']) && is_numeric($r['give'])) {
        $flanks[] = (float)$r['give'];
    }
    if (isset($r['receive']) && is_numeric($r['receive'])) {
        $flanks[] = (float)$r['receive'];
    }
    if (!empty($flanks)) {
        return array_sum($flanks) / count($flanks);
    }
    // Trilinear line {line: N}
    if (isset($r['line']) && is_numeric($r['line'])) {
        return (float)$r['line'];
    }
    // Stance {advocacy: N | {...}}
    if (isset($r['advocacy'])) {
        if (is_numeric($r['advocacy'])) {
            return (float)$r['advocacy'];
        }
        if (is_array($r['advocacy'])) {
            $adv = $r['advocacy'];
            if (isset($adv['line']) && is_numeric($adv['line'])) {
                return (float)$adv['line'];
            }
            $best = null;
            $bestAbs = -1.0;
            foreach ($adv as $k => $v) {
                if ($k === 'intensity') continue;
                if (is_numeric($v)) {
                    $fv = (float)$v;
                    if (abs($fv) > $bestAbs) {
                        $bestAbs = abs($fv);
                        $best = $fv;
                    }
                }
            }
            if ($best !== null) {
                return $best;
            }
        }
    }
    // Fallback scalar fields
    if (isset($r['value']) && is_numeric($r['value'])) {
        return (float)$r['value'];
    }
    if (isset($r['intensity']) && is_numeric($r['intensity'])) {
        return (float)$r['intensity'];
    }
    // Generic multi-pole numeric map fallback (e.g. poleA/poleB/triad)
    $poleVals = [];
    foreach ($r as $k => $v) {
        if ($k === 'intensity') continue;
        if (is_numeric($v)) {
            $poleVals[] = (float)$v;
        }
    }
    if (!empty($poleVals)) {
        return array_sum($poleVals) / count($poleVals);
    }
    return null;
}

/**
 * Wilson score 95% confidence interval half-width.
 * Returns [centre_pct, half_width_pct].
 */
function wilson_ci($successes, $n, $z = 1.96) {
    if ($n <= 0) return [0.0, 0.0];
    $p = $successes / $n;
    $z2 = $z * $z;
    $denominator = 1 + $z2 / $n;
    $centre = ($p + $z2 / (2 * $n)) / $denominator;
    $half = $z * sqrt($p * (1 - $p) / $n + $z2 / (4 * $n * $n)) / $denominator;
    return [round($centre * 100, 1), round($half * 100, 1)];
}

// SQLite DB lives OUTSIDE public_html (same location collect.php writes to).
$dataDir = hosted_capades_data_dir();
$dbPath = $dataDir . '/flexcapades_data.db';
if (!file_exists($dbPath)) {
    hosted_json_exit(['ok' => false, 'error' => 'no data yet', 'count' => 0]);
}

$topic = $_GET['topic'] ?? '';
if (!$topic || strlen($topic) > 200 || !preg_match('/^[a-zA-Z0-9_-]+$/', $topic)) {
    hosted_json_exit(['ok' => false, 'error' => 'missing or invalid topic'], 400);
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

// Inspect available columns for backward compatibility with older DBs
$surveyCols = hosted_sqlite_column_names($db, 'surveys');
if (empty($surveyCols)) {
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_RATINGS, 'skin' => $filterSkin]);
}

$hasSkin = in_array('skin', $surveyCols, true);
$hasMarks = in_array('marks', $surveyCols, true);
$hasUtm = in_array('utm_source', $surveyCols, true);
$hasProfileUuid = in_array('profile_uuid', $surveyCols, true);

$whereParts = ["ratings IS NOT NULL", "ratings != ''"];
if ($hasUtm) {
    $whereParts[] = "(utm_source IS NULL OR utm_source NOT LIKE 'fleet%')";
}
if ($hasSkin) {
    $whereParts[] = hosted_skin_where($filterSkin, $SKIN_TO_PREFIX,
        "(skin = 'sexcapades' OR skin = 'sex' OR skin IS NULL OR skin = '')");
} elseif ($filterSkin !== 'sexcapades') {
    // Pre-migration DB without a skin column only holds legacy Sexcapades data
    $db->close();
    hosted_json_exit(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_RATINGS, 'skin' => $filterSkin]);
}

$selectCols = ['uuid', 'ratings', 'updated_at'];
if ($hasProfileUuid) $selectCols[] = 'profile_uuid';
if ($hasMarks) $selectCols[] = 'marks';

$sql = "SELECT " . implode(', ', $selectCols) . " FROM surveys WHERE " . implode(' AND ', $whereParts) . " ORDER BY updated_at DESC, rowid DESC";
$result = $db->query($sql);

$MARKER_TYPES = ['favorite', 'limit', 'notinterested', 'fantasyonly', 'alreadytried'];
$markerCounts = array_fill_keys($MARKER_TYPES, 0);
$bins = array_fill(0, $NUM_BINS, 0);
$total = 0; // unique respondents who rated this topic
$totalSurveys = 0; // unique deduplicated surveys in this skin
$seenProfiles = [];

if ($result) {
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        $puid = ($hasProfileUuid && !empty($row['profile_uuid'])) ? (string)$row['profile_uuid'] : '';
        $dedupKey = ($puid !== '') ? 'p:' . $puid : 'u:' . (string)$row['uuid'];
        if (isset($seenProfiles[$dedupKey])) {
            continue;
        }
        $seenProfiles[$dedupKey] = true;
        $totalSurveys++;

        // Marks aggregation (from the exact same deduplicated skin respondent set)
        if ($hasMarks && !empty($row['marks']) && $row['marks'] !== '{}') {
            $mm = json_decode((string)$row['marks'], true);
            if (is_array($mm) && isset($mm[$topic])) {
                $v = $mm[$topic];
                $list = is_array($v) ? $v : [$v];
                $seenMk = [];
                foreach ($list as $mk) {
                    if (is_string($mk) && in_array($mk, $MARKER_TYPES, true) && !isset($seenMk[$mk])) {
                        $markerCounts[$mk]++;
                        $seenMk[$mk] = true;
                    }
                }
            }
        }

        // Ratings aggregation (JSON object keyed by canonical topic ID)
        $ratings = json_decode((string)$row['ratings'], true);
        if (!is_array($ratings) || !isset($ratings[$topic])) {
            continue;
        }
        $score = extractRespondentScore($ratings[$topic]);
        if ($score === null) {
            continue;
        }
        $v = max(-100.0, min(100.0, $score));
        $bin = (int)floor(($v + 100.0) / $BIN_WIDTH);
        if ($bin >= $NUM_BINS) $bin = $NUM_BINS - 1;
        if ($bin < 0) $bin = 0;
        $bins[$bin]++;
        $total++;
    }
}
$db->close();

$markersOut = null;
if ($hasMarks && $totalSurveys >= $MIN_RATINGS) {
    $markersOut = [];
    foreach ($MARKER_TYPES as $mt) {
        list($pct, $ci) = wilson_ci($markerCounts[$mt], $totalSurveys);
        $markersOut[$mt] = ['pct' => $pct, 'ci' => $ci, 'n' => $markerCounts[$mt]];
    }
    $markersOut['_surveys'] = $totalSurveys;
}

if ($total < $MIN_RATINGS) {
    $resp = [
        'ok' => true,
        'enough_data' => false,
        'count' => $total,
        'respondents' => $total,
        'min_required' => $MIN_RATINGS,
        'skin' => $filterSkin,
    ];
    if ($markersOut !== null) $resp['markers'] = $markersOut;
    hosted_json_exit($resp);
}

$binLabels = [];
for ($i = 0; $i < $NUM_BINS; $i++) {
    $lo = -100 + $i * $BIN_WIDTH;
    $hi = $lo + $BIN_WIDTH;
    $binLabels[] = round($lo) . ' to ' . round($hi);
}

echo json_encode([
    'ok' => true,
    'enough_data' => true,
    'count' => $total,
    'respondents' => $total,
    'skin' => $filterSkin,
    'bins' => $bins,
    'bin_labels' => $binLabels,
    'num_bins' => $NUM_BINS,
    'markers' => $markersOut,
]);
