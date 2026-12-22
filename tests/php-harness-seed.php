<?php
declare(strict_types=1);
/* Fixture seed for tests/php-behavior-harness.test.cjs
   (refactor Phase 2, slice B). Writes ONLY inside a disposable
   capades-php-harness-* tree built by tests/helpers/php-harness.cjs:
   the stats SQLite DB the zero-mention hosted endpoints read
   (completion/histogram/rung_times) and a fixture voice tenant
   for voice-token.php. Every credential here is invented for the
   harness and worthless outside the tree. Prints one JSON line
   describing what was seeded so the suite asserts against the
   seed's own account, pinned by literals on the JS side. */
[$script, $legacyDataDir, $canonicalDataDir] = $argv + [null, '', ''];
foreach ([$legacyDataDir, $canonicalDataDir] as $dir) {
    if (!is_string($dir) || !is_dir($dir)
        || !str_contains($dir, 'capades-php-harness-')) {
        fwrite(STDERR, "refusing to seed outside a harness tree\n");
        exit(2);
    }
}

/* --- stats DB: surveys + events, collect.php's schema --- */
$db = new SQLite3($legacyDataDir . '/flexcapades_data.db');
$db->exec('CREATE TABLE surveys (
    uuid TEXT PRIMARY KEY, browser_uuid TEXT, profile_uuid TEXT,
    skin TEXT, ratings TEXT, marks TEXT, app_version TEXT,
    app_build TEXT, topic_count INTEGER, catalog_total INTEGER,
    utm_source TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
$db->exec('CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT,
    event_type TEXT, utm_source TEXT, skin TEXT,
    elapsed_seconds INTEGER, topic_count INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)');

$insertSurvey = $db->prepare('INSERT INTO surveys
    (uuid, browser_uuid, profile_uuid, skin, ratings, marks,
     topic_count, catalog_total, utm_source, updated_at)
    VALUES (:uuid, :browser, :profile, :skin, :ratings, :marks,
     :topics, 370, :utm, :updated)');
$survey = function (array $row) use ($insertSurvey): void {
    foreach (['uuid', 'browser', 'profile', 'skin', 'ratings',
        'marks', 'utm', 'updated'] as $key) {
        $insertSurvey->bindValue(':' . $key, $row[$key] ?? null,
            ($row[$key] ?? null) === null ? SQLITE3_NULL : SQLITE3_TEXT);
    }
    $insertSurvey->bindValue(':topics', $row['topics'], SQLITE3_INTEGER);
    $insertSurvey->execute();
    $insertSurvey->reset();
};

/* 24 deduplicated sexcapades respondents rating harness_topic
   from -92 to +92; the first 12 also favorite it. */
for ($i = 0; $i < 24; $i++) {
    $survey([
        'uuid' => "u$i", 'browser' => "b$i", 'profile' => "p$i",
        'skin' => 'sexcapades',
        'ratings' => json_encode(['harness_topic' => -92 + $i * 8]),
        'marks' => $i < 12
            ? json_encode(['harness_topic' => ['favorite']]) : '{}',
        'topics' => ($i + 1) * 10,
        'updated' => sprintf('2026-12-21 10:%02d:00', $i),
    ]);
}
/* A newer duplicate row for profile p0: dedup must keep the
   respondent count at 24 (identical values, so bins/avg hold). */
$survey([
    'uuid' => 'u0-duplicate', 'browser' => 'b0', 'profile' => 'p0',
    'skin' => 'sexcapades',
    'ratings' => json_encode(['harness_topic' => -92]),
    'marks' => json_encode(['harness_topic' => ['favorite']]),
    'topics' => 10, 'updated' => '2026-12-21 11:00:00',
]);
/* QA-fleet rows: excluded from every aggregate. */
for ($i = 0; $i < 3; $i++) {
    $survey([
        'uuid' => "fleet$i", 'browser' => "fb$i",
        'profile' => "fp$i", 'skin' => 'sexcapades',
        'ratings' => json_encode(['harness_topic' => 100]),
        'marks' => '{}', 'topics' => 370,
        'utm' => 'fleet-qa', 'updated' => '2026-12-21 11:30:00',
    ]);
}
/* Another skin: isolation keeps it out of sexcapades counts and
   below the enough-data threshold on its own. */
for ($i = 0; $i < 5; $i++) {
    $survey([
        'uuid' => "q$i", 'browser' => "qb$i", 'profile' => "qp$i",
        'skin' => 'questcapades',
        'ratings' => json_encode(['harness_topic' => 50]),
        'marks' => '{}', 'topics' => 40,
        'updated' => '2026-12-21 10:00:00',
    ]);
}

$insertEvent = $db->prepare('INSERT INTO events
    (uuid, event_type, utm_source, skin, elapsed_seconds,
     topic_count, created_at)
    VALUES (:uuid, :type, :utm, :skin, :elapsed, :topics,
     :created)');
$event = function (array $row) use ($insertEvent): void {
    foreach (['uuid', 'type', 'utm', 'skin', 'created'] as $key) {
        $insertEvent->bindValue(':' . $key, $row[$key] ?? null,
            ($row[$key] ?? null) === null ? SQLITE3_NULL : SQLITE3_TEXT);
    }
    $insertEvent->bindValue(':elapsed', $row['elapsed'] ?? null,
        isset($row['elapsed']) ? SQLITE3_INTEGER : SQLITE3_NULL);
    $insertEvent->bindValue(':topics', $row['topics'] ?? null,
        isset($row['topics']) ? SQLITE3_INTEGER : SQLITE3_NULL);
    $insertEvent->execute();
    $insertEvent->reset();
};
/* Six pace sessions: 60 topics in 600s each = 6.0 topics/min.
   Their uuids are survey browser_uuids b0..b5 so completion's
   session-depth count stays the ten browsers below. */
for ($i = 0; $i < 6; $i++) {
    $event(['uuid' => "b$i", 'type' => 'session_stats',
        'skin' => 'sexcapades', 'elapsed' => 600, 'topics' => 60,
        'created' => '2026-12-21 12:00:00']);
}
for ($i = 0; $i < 2; $i++) {
    $event(['uuid' => "fb$i", 'type' => 'session_stats',
        'utm' => 'fleet-qa', 'skin' => 'sexcapades',
        'elapsed' => 60, 'topics' => 370,
        'created' => '2026-12-21 12:00:00']);
}
/* Ten browsers seen on one day: session depth "one" = 10. */
for ($i = 0; $i < 10; $i++) {
    $event(['uuid' => "b$i", 'type' => 'page_view',
        'skin' => 'sexcapades', 'created' => '2026-12-21 12:05:00']);
}
$db->close();

/* --- fixture voice tenant (invented; JWTs mint locally) --- */
$tenantKey = 'harness-tenant-key-0123456789abcdef';
$livekitSecret = 'harness-livekit-secret-0123456789abcdef';
$tenants = ['harness' => [
    'tenant_key_hash' => hash('sha256', $tenantKey),
    'livekit_url' => 'wss://livekit.harness.test',
    'livekit_api_key' => 'harness-api-key',
    'livekit_api_secret' => $livekitSecret,
    'max_participants' => 12,
    'session_ttl_seconds' => 21600,
    'capability_ttl_seconds' => 900,
    'token_ttl_seconds' => 3600,
]];
$configPath = $canonicalDataDir . '/voice-tenants.json';
file_put_contents($configPath, json_encode($tenants) . "\n", LOCK_EX);
chmod($configPath, 0600);

echo json_encode([
    'sex_surveys_deduped' => 24,
    'quest_surveys' => 5,
    'histogram_count' => 24,
    'favorite_count' => 12,
    'avg_topics' => 125.0,
    'pace_sessions' => 6,
    'topics_per_minute' => 6.0,
    'session_users' => 10,
    'tenant_key' => $tenantKey,
    'livekit_secret' => $livekitSecret,
    'livekit_url' => 'wss://livekit.harness.test',
]) . "\n";
