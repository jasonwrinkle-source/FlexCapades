<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
/**
 * Meaning search across maps (Jason, 2026-12-27).
 * GET ?q=<topic or question>&skin=<current skin>
 *
 * The header search field carries everywhere: type a topic, or ask
 * a question. Scope defaults to this map (client-side keyword);
 * expanding to all maps -- or asking a question, which expands it
 * -- lands here. Every topic was embedded once, server-side, into
 * meaning-index.json (scripts/build-meaning-index.py: sparse
 * TF-IDF + concept tokens over name/question/poles/hovertip).
 * The query is embedded the same way and scored by cosine; the
 * phone receives only the nearest topics, each named with its
 * map and address so a jump is never a surprise.
 *
 * Vanilla law: adult (Sexcapades) topics are returned only when
 * the asking surface is the Sex map itself.
 */
hosted_json_content_type();
hosted_cors_wildcard();

$q = trim((string)($_GET['q'] ?? ''));
$skin = trim((string)($_GET['skin'] ?? ''));
if ($q === '' || mb_strlen($q) > 300) {
    hosted_json_exit(['ok' => false, 'error' => 'q required (max 300 chars)'], 400);
}
$indexPath = __DIR__ . '/meaning-index.json';
$index = json_decode((string)@file_get_contents($indexPath), true);
if (!is_array($index) || !isset($index['topics'], $index['idf'])) {
    hosted_json_exit(['ok' => false, 'error' => 'meaning index unavailable'], 503);
}

function meaning_stem(string $w): string
{
    foreach (['ingly', 'edly', 'ing', 'ed', 'es', 's'] as $suf) {
        if (strlen($w) > strlen($suf) + 3 && str_ends_with($w, $suf)) {
            return substr($w, 0, -strlen($suf));
        }
    }
    return $w;
}

$stop = array_flip($index['stop'] ?? []);
$syn = $index['synonyms'] ?? [];
$idf = $index['idf'];
preg_match_all("/[a-z][a-z'-]+/", strtolower($q), $m);
$vec = [];
foreach ($m[0] as $raw) {
    if (isset($stop[$raw]) || strlen($raw) <= 2) continue;
    $w = meaning_stem($raw);
    if (isset($idf[$w])) $vec[$w] = ($vec[$w] ?? 0) + $idf[$w];
    if (isset($syn[$w])) $vec[$syn[$w]] = max($vec[$syn[$w]] ?? 0, 5.0);
}
if (!$vec) {
    hosted_json_exit(['ok' => true, 'query' => $q, 'results' => []]);
}
$norm = sqrt(array_sum(array_map(fn($v) => $v * $v, $vec))) ?: 1.0;
foreach ($vec as $k => $v) $vec[$k] = $v / $norm;

$adultOk = ($skin === 'sexcapades');
$scored = [];
foreach ($index['topics'] as $t) {
    if (!empty($t['adult']) && !$adultOk) continue;
    $score = 0.0;
    foreach ($t['vec'] as $term => $weight) {
        if (isset($vec[$term])) $score += $vec[$term] * $weight;
    }
    if ($score > 0.04) $scored[] = [$score, $t];
}
usort($scored, fn($a, $b) => $b[0] <=> $a[0]);

$results = [];
foreach (array_slice($scored, 0, 12) as [$score, $t]) {
    $results[] = [
        'skin' => $t['skin'], 'map' => $t['map'], 'address' => $t['address'],
        'id' => $t['id'], 'label' => $t['label'], 'question' => $t['question'],
        'cat' => $t['cat'], 'score' => round($score, 3),
    ];
}
hosted_json_exit(['ok' => true, 'query' => $q, 'results' => $results]);
