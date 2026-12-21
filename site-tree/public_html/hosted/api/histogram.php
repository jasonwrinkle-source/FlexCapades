<?php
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

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$MIN_RATINGS = 20;
$NUM_BINS = 12; // bins across -100 to +100
$BIN_WIDTH = 200 / $NUM_BINS;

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
$dataDir = dirname(dirname(dirname(dirname(__DIR__)))) . '/capades-data';
$dbPath = $dataDir . '/flexcapades_data.db';
if (!file_exists($dbPath)) {
    echo json_encode(['ok' => false, 'error' => 'no data yet', 'count' => 0]);
    exit;
}

$topic = $_GET['topic'] ?? '';
if (!$topic || strlen($topic) > 200 || !preg_match('/^[a-zA-Z0-9_-]+$/', $topic)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'missing or invalid topic']);
    exit;
}

$filterSkin = normalizeSkinId($_GET['skin'] ?? '', $PREFIX_TO_SKIN);
if ($filterSkin === '') {
    $filterSkin = inferSkinFromHeaders($PREFIX_TO_SKIN);
}
if ($filterSkin === '') {
    $filterSkin = 'sexcapades';
}

try {
    $db = new SQLite3($dbPath, SQLITE3_OPEN_READONLY);
} catch (Exception $e) {
    echo json_encode(['ok' => false, 'error' => 'db unavailable', 'count' => 0]);
    exit;
}

// Inspect available columns for backward compatibility with older DBs
$surveyCols = [];
$cols = $db->query("PRAGMA table_info(surveys)");
if ($cols) {
    while ($col = $cols->fetchArray(SQLITE3_ASSOC)) {
        $surveyCols[] = $col['name'];
    }
}
if (empty($surveyCols)) {
    $db->close();
    echo json_encode(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_RATINGS, 'skin' => $filterSkin]);
    exit;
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
    if ($filterSkin === 'sexcapades') {
        $whereParts[] = "(skin = 'sexcapades' OR skin = 'sex' OR skin IS NULL OR skin = '')";
    } elseif ($filterSkin === 'flexcapades') {
        $whereParts[] = "(skin = 'flexcapades' OR skin = 'flex' OR skin = 'metacapades' OR skin = 'meta')";
    } else {
        $safeSkin = SQLite3::escapeString($filterSkin);
        $safePrefix = SQLite3::escapeString($SKIN_TO_PREFIX[$filterSkin] ?? $filterSkin);
        $whereParts[] = "(skin = '$safeSkin' OR skin = '$safePrefix')";
    }
} elseif ($filterSkin !== 'sexcapades') {
    // Pre-migration DB without a skin column only holds legacy Sexcapades data
    $db->close();
    echo json_encode(['ok' => true, 'enough_data' => false, 'count' => 0, 'min_required' => $MIN_RATINGS, 'skin' => $filterSkin]);
    exit;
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
            $mm = json_decode($row['marks'], true);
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
        $ratings = json_decode($row['ratings'], true);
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
    echo json_encode($resp);
    exit;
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
