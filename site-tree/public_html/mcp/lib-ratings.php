<?php
/* Capades MCP library seam: partitioned ratings.
   Taxonomy-version archive filters and per-profile rating
   row record/read; partition selection for tool calls.
   Extracted verbatim from lib.php (Refactor Phase 2 slice D,
   2026-12-21) at the existing section seam; required by lib.php
   in original order — do not load directly. Shared core
   (constants, private dir/config, locked JSON store) stays in
   lib.php. No function signatures changed. */
declare(strict_types=1);

/* ---------- partitioned ratings ----------
   Every row carries profile_uuid: the OAuth subject by default, the
   room host's profile when bound, or null for legacy-bearer rows
   with no binding. Reads only ever return the caller's own
   partition; legacy no-binding reads only legacy (null) rows. */

function cap_ratings_file(): string {
    return cap_ensure_private() . '/ratings.jsonl';
}

/* Nous architecture batch (2026-12-16): these Nous topics were
   re-poled, narrowed, split, allocation-to-independent, or retired.
   A server-side rating recorded before the batch (no taxonomy_version,
   or an older one) must never be read back or exported as if it meant
   the new question. The row stays in the private file as archive;
   reads skip it. New rows stamp the current taxonomy version. */
const CAP_TAXONOMY_VERSION = '2026-12-20.2';
const CAP_NOUS_ARCHIVED_TOPICS = [
    'xno0002' => true, 'xno0008' => true, 'xno0010' => true,
    'xno0030' => true, 'xno0035' => true, 'xno0040' => true,
    'xno0042' => true, 'xno0043' => true, 'xno0044' => true,
    'xno0045' => true, 'xno0046' => true, 'xno0047' => true,
    'xno0048' => true, 'xno0050' => true, 'xno0051' => true,
    'xno0052' => true, 'xno0053' => true, 'xno0054' => true,
    'xno0055' => true,
    // Nous pilot rulings reconciliation (2026-12-17.1): rulings
    // archive list plus retained-line shifted IDs xno0061-xno0066.
    'xno0003' => true, 'xno0016' => true, 'xno0017' => true,
    'xno0018' => true, 'xno0019' => true, 'xno0020' => true,
    'xno0049' => true, 'xno0061' => true, 'xno0062' => true,
    'xno0063' => true, 'xno0064' => true, 'xno0065' => true,
    'xno0066' => true,
];

function cap_is_archived_nous_row(array $row): bool {
    if (($row['skin'] ?? null) !== 'nouscapades') return false;
    if (!isset(CAP_NOUS_ARCHIVED_TOPICS[(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-17.1';
}

/* Geometry splits/merges (2026-12-16.1): pre-geometry rows on split
   topics, the lumped ultralight topic, and retired merge topics stay
   in the private file as archive; reads/exports skip them. Survivor
   merge-topic rows keep reading (that rating stands). */
const CAP_GEOMETRY_ARCHIVED_TOPICS = [
    'praxicapades' => ['xpr0069' => true],
    'simulcapades' => ['xsi0074' => true],
    'quantacapades' => ['xqa0065' => true, 'xqa0050' => true],
    'chemcapades' => ['xch0075' => true, 'xch0047' => true],
    'theoricapades' => ['xth0043' => true],
    'sexcapades' => ['t0155' => true, 't0312' => true],
];

function cap_is_archived_geometry_row(array $row): bool {
    $skin = (string)($row['skin'] ?? '');
    if (!isset(CAP_GEOMETRY_ARCHIVED_TOPICS[$skin][(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-16.1';
}

/* Polis unified integration (2026-12-17): changed-meaning Polis
   topics (re-poled, split/refocused, merged survivors, retired)
   archive pre-integration rows the same way; reads/exports skip
   them, nothing is averaged or invented. */
const CAP_POLIS_ARCHIVED_TOPICS = [
    'xpo0013' => true,
    'xpo0015' => true,
    'xpo0017' => true,
    'xpo0022' => true,
    'xpo0023' => true,
    'xpo0028' => true,
    'xpo0032' => true,
    'xpo0036' => true,
    'xpo0040' => true,
    'xpo0042' => true,
    'xpo0044' => true,
    'xpo0045' => true,
    'xpo0054' => true,
    'xpo0056' => true,
    'xpo0057' => true,
    'xpo0058' => true,
    'xpo0063' => true,
    'xpo0066' => true,
    'xpo0068' => true,
    'xpo0069' => true,
    'xpo0074' => true,
    'xpo0081' => true,
    'xpo0083' => true,
    'xpo0090' => true,
    'xpo0091' => true,
    'xpo0098' => true,
    'xpo0099' => true,
    'xpo0102' => true,
    'xpo0103' => true,
    'xpo0107' => true,
    'xpo0109' => true,
    'xpo0110' => true,
    'xpo0111' => true
];

function cap_is_archived_polis_row(array $row): bool {
    if (($row['skin'] ?? null) !== 'poliscapades') return false;
    if (!isset(CAP_POLIS_ARCHIVED_TOPICS[(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-17';
}


/* Sex appropriateness Batch 1 (2026-12-17.2): changed/retired Sex
   topics archive pre-batch rows the same way; reads/exports skip
   them, nothing is averaged or reinterpreted. */
const CAP_SEX_BATCH1_ARCHIVED_TOPICS = [
    't0004' => true,
    't0017' => true,
    't0021' => true,
    't0036' => true,
    't0049' => true,
    't0081' => true,
    't0082' => true,
    't0084' => true,
    't0086' => true,
    't0098' => true,
    't0101' => true,
    't0121' => true,
    't0122' => true,
    't0124' => true,
    't0125' => true,
    't0126' => true,
    't0127' => true,
    't0129' => true,
    't0130' => true,
    't0132' => true,
    't0136' => true,
    't0140' => true,
    't0142' => true,
    't0143' => true,
    't0148' => true,
    't0166' => true,
    't0167' => true,
    't0168' => true,
    't0176' => true,
    't0181' => true,
    't0195' => true,
    't0196' => true,
    't0206' => true,
    't0212' => true,
    't0230' => true,
    't0237' => true,
    't0239' => true,
    't0244' => true,
    't0245' => true,
    't0246' => true,
    't0247' => true,
    't0263' => true,
    't0266' => true,
    't0267' => true,
    't0268' => true,
    't0269' => true,
    't0271' => true,
    't0275' => true,
    't0278' => true,
    't0279' => true,
    't0280' => true,
    't0281' => true,
    't0286' => true,
    't0287' => true,
    't0306' => true,
    't0309' => true,
    't0311' => true,
    't0316' => true,
    't0318' => true,
    't0319' => true,
    't0321' => true,
    't0322' => true,
    't0326' => true,
    't0334' => true,
    't0336' => true,
    't0346' => true,
    't0347' => true,
    't0359' => true,
    't0370' => true,
    't0371' => true,
    't0379' => true,
    't0380' => true,
    't0384' => true,
    't0385' => true,
    't0406' => true,
    't0407' => true,
    't0409' => true,
    't0414' => true,
    't0415' => true,
    't0418' => true,
    't0423' => true,
    't0424' => true,
    't0430' => true,
    't0433' => true,
    't0434' => true,
    't0435' => true,
    't0436' => true,
    't0437' => true,
];

function cap_is_archived_sex_batch1_row(array $row): bool {
    if (($row['skin'] ?? null) !== 'sexcapades') return false;
    if (!isset(CAP_SEX_BATCH1_ARCHIVED_TOPICS[(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-17.2';
}

/* Sex profile labels + gap topics (2026-12-17.3): BDSM archetypes,
   Top / bottom / side, and Erotic love styles retired as rated
   topics (poles are now unrated self-declared profile labels);
   pre-retirement rows archive the same way. */
const CAP_SEX_LABELS_ARCHIVED_TOPICS = [
    't0407' => true,
    't0420' => true,
    't0423' => true,
];

function cap_is_archived_sex_labels_row(array $row): bool {
    if (($row['skin'] ?? null) !== 'sexcapades') return false;
    if (!isset(CAP_SEX_LABELS_ARCHIVED_TOPICS[(string)($row['topic_id'] ?? '')])) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-17.3';
}


// Retain original rows for rollback. Never reinterpret pre-repair marks.
const CAP_BATCH6_ARCHIVED_TOPICS = [
    'linguacapades' => ['xli0007', 'xli0013', 'xli0015', 'xli0019', 'xli0022', 'xli0029', 'xli0033', 'xli0034', 'xli0036', 'xli0038', 'xli0039'],
    'techcapades' => ['xte0022', 'xte0024', 'xte0034', 'xte0035', 'xte0036', 'xte0037', 'xte0038', 'xte0039', 'xte0040'],
    'oikoscapades' => ['xoi0001', 'xoi0007', 'xoi0009', 'xoi0011', 'xoi0018', 'xoi0019', 'xoi0028', 'xoi0032'],
    'vocapades' => ['xvo0006', 'xvo0007', 'xvo0014', 'xvo0025', 'xvo0031', 'xvo0032', 'xvo0036', 'xvo0037', 'xvo0038'],
    'fastcapades' => ['xfa0005', 'xfa0006', 'xfa0007', 'xfa0010', 'xfa0013', 'xfa0017', 'xfa0019', 'xfa0025', 'xfa0030', 'xfa0033'],
    'flexcapades' => ['xfl0012', 'xfl0017', 'xfl0019', 'xfl0020', 'xfl0024', 'xfl0025', 'xfl0027', 'xfl0028', 'xfl0030'],
    'philoscapades' => ['xph0001', 'xph0002', 'xph0004', 'xph0005', 'xph0009', 'xph0013', 'xph0016', 'xph0019', 'xph0022', 'xph0024'],
];
// Historical rows stay on disk. Never reassign a retired pole.
function cap_batch6_reading(array $row): ?array {
    if (is_string($row['taxonomy_version'] ?? null) && $row['taxonomy_version'] >= '2026-12-20.1') return $row;
    $skin = $row['skin'] ?? '';
    $id = $row['topic_id'] ?? '';
    if (in_array($id, CAP_BATCH6_ARCHIVED_TOPICS[$skin] ?? [], true)) return null;
    if ($skin !== 'flexcapades' || !in_array($id, ['xfl0023','xfl0026'], true)) return $row;
    $drop = $id === 'xfl0023' ? 'dont-care' : 'not-my-question';
    $clean = [];
    foreach (['advocacy','receptivity'] as $side) {
        $bag = $row['stance'][$side] ?? null;
        if (!is_array($bag) || array_key_exists('line', $bag)) continue;
        unset($bag[$drop], $bag['intensity']);
        $values = array_filter($bag, 'is_numeric');
        if ($values) $clean[$side] = $bag + ['intensity' => max(array_map('abs', $values))];
    }
    if (!$clean) return null;
    $row['stance'] = $clean;
    unset($row['receipt']);
    return $row;
}

const CAP_BATCH3_ARCHIVED_TOPICS = [
    'dancecapades' => ['xda0020', 'xda0047', 'xda0069', 'xda0049', 'xda0054', 'xda0055', 'xda0076', 'xda0082', 'xda0083', 'xda0044', 'xda0045'],
    'simulcapades' => ['xsi0010', 'xsi0017', 'xsi0019', 'xsi0022', 'xsi0029', 'xsi0030', 'xsi0033', 'xsi0035', 'xsi0039', 'xsi0064', 'xsi0018'],
    'chemcapades' => ['xch0011', 'xch0014', 'xch0015', 'xch0016', 'xch0022', 'xch0024', 'xch0026', 'xch0027', 'xch0030', 'xch0031', 'xch0041', 'xch0065', 'xch0028'],
    'praxicapades' => ['xpr0018', 'xpr0020', 'xpr0022', 'xpr0033', 'xpr0049', 'xpr0061'],
];
function cap_is_archived_batch3_row(array $row): bool {
    $ids = CAP_BATCH3_ARCHIVED_TOPICS[$row['skin'] ?? ''] ?? [];
    $version = $row['taxonomy_version'] ?? '';
    return in_array($row['topic_id'] ?? '', $ids, true)
        && (!is_string($version) || $version < '2026-12-19.1');
}

/* Batch 5 appropriateness (2026-12-17.4): re-pole/split/merge
   topics across six maps; pre-batch rows archive (read-skip). */
const CAP_BATCH5_ARCHIVED_TOPICS = [
    'metaindabacapades' => ['xmi0005', 'xmi0020', 'xmi0025', 'xmi0038', 'xmi0043', 'xmi0046', 'xmi0049', 'xmi0052', 'xmi0053', 'xmi0054', 'xmi0055', 'xmi0056', 'xmi0057'],
    'discoursecapades' => ['xdi0015', 'xdi0017', 'xdi0019', 'xdi0023', 'xdi0045', 'xdi0047', 'xdi0049', 'xdi0050', 'xdi0051'],
    'sagecapades' => ['xsa0006', 'xsa0010', 'xsa0014', 'xsa0015', 'xsa0016', 'xsa0022', 'xsa0030', 'xsa0031', 'xsa0036'],
    'aesthcapades' => ['xae0008', 'xae0009', 'xae0011', 'xae0013', 'xae0028', 'xae0036', 'xae0038', 'xae0041', 'xae0046', 'xae0047', 'xae0048'],
    'biocapades' => ['xbi0002', 'xbi0003', 'xbi0004', 'xbi0005', 'xbi0009', 'xbi0010', 'xbi0011', 'xbi0023', 'xbi0028', 'xbi0031', 'xbi0036', 'xbi0038', 'xbi0041', 'xbi0046'],
    'dharmacapades' => ['xdh0001', 'xdh0011', 'xdh0022', 'xdh0028', 'xdh0029', 'xdh0038', 'xdh0041'],
];

function cap_is_archived_batch5_row(array $row): bool {
    $skin = (string)($row['skin'] ?? '');
    if (!isset(CAP_BATCH5_ARCHIVED_TOPICS[$skin])) return false;
    if (!in_array((string)($row['topic_id'] ?? ''), CAP_BATCH5_ARCHIVED_TOPICS[$skin], true)) return false;
    $version = $row['taxonomy_version'] ?? '';
    return !is_string($version) || $version < '2026-12-17.4';
}

// Batch 4 (Jason rulings 2026-12-20): pre-repair rows on changed,
// split, or retired Theorica/Experi/Matter/Quanta topics archive
// (read-skip); never reinterpreted against the new questions.
const CAP_BATCH4_ARCHIVED_TOPICS = [
    'theoricapades' => ['xth0001', 'xth0006', 'xth0034', 'xth0037', 'xth0071', 'xth0017', 'xth0019', 'xth0025', 'xth0050', 'xth0063', 'xth0073', 'xth0032', 'xth0021', 'xth0013'],
    'expericapades' => ['xex0034', 'xex0008', 'xex0014', 'xex0025', 'xex0059', 'xex0013', 'xex0017', 'xex0026', 'xex0051', 'xex0032'],
    'mattercapades' => ['xma0003', 'xma0037', 'xma0006', 'xma0039', 'xma0011', 'xma0013', 'xma0014', 'xma0031', 'xma0057', 'xma0018', 'xma0022', 'xma0024', 'xma0028', 'xma0012', 'xma0001'],
    'quantacapades' => ['xqa0003', 'xqa0005', 'xqa0033', 'xqa0007', 'xqa0008', 'xqa0011', 'xqa0045', 'xqa0012', 'xqa0018', 'xqa0026', 'xqa0058', 'xqa0063', 'xqa0009', 'xqa0065', 'xqa0016'],
];
function cap_is_archived_batch4_row(array $row): bool {
    $ids = CAP_BATCH4_ARCHIVED_TOPICS[$row['skin'] ?? ''] ?? [];
    $version = $row['taxonomy_version'] ?? '';
    return in_array($row['topic_id'] ?? '', $ids, true)
        && (!is_string($version) || $version < '2026-12-20.2');
}

function cap_record_rating_row(array $args, ?string $profileUuid): array {
    $entry = [
        'at' => gmdate('c'),
        'taxonomy_version' => CAP_TAXONOMY_VERSION,
        'profile_uuid' => $profileUuid,
        'skin' => $args['skin'] ?? null,
        'topic_id' => $args['topic_id'] ?? null,
        'stance' => $args['stance'] ?? null,
        'detail' => $args['detail'] ?? null,
        'receipt' => $args['receipt'] ?? '',
    ];
    file_put_contents(cap_ratings_file(), json_encode($entry) . "\n",
        FILE_APPEND | LOCK_EX);
    return $entry;
}

function cap_read_ratings(?string $profileUuid, int $limit = 200): array {
    $file = cap_private_dir() . '/ratings.jsonl';
    if (!is_file($file)) return [];
    $out = [];
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $row = json_decode($line, true);
        if (!is_array($row)) continue;
        $rowProfile = $row['profile_uuid'] ?? null; // pre-partition rows are legacy
        if ($rowProfile !== $profileUuid) continue;
        if (cap_is_archived_nous_row($row)) continue;
        if (cap_is_archived_geometry_row($row)) continue;
        if (cap_is_archived_polis_row($row)) continue;
        if (cap_is_archived_sex_batch1_row($row)) continue;
        if (cap_is_archived_sex_labels_row($row)) continue;
        if (cap_is_archived_batch5_row($row)) continue;
        if (cap_is_archived_batch3_row($row)) continue;
        if (cap_is_archived_batch4_row($row)) continue;
        $row = cap_batch6_reading($row);
        if ($row === null) continue;
        $out[] = $row;
    }
    return $limit > 0 ? array_slice($out, -$limit) : $out;
}

/* Which partition a tool call reads/writes: bound -> host profile
   (null for a console-only host; profile tools fail closed there);
   OAuth unbound -> subject; legacy unbound -> null (legacy rows). */
function cap_partition_for(array $auth, $bindingToken): array {
    if (is_string($bindingToken) && $bindingToken !== '') {
        $resolved = cap_resolve_binding($bindingToken);
        if (!$resolved) {
            throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
        }
        return ['profile_uuid' => $resolved['room']['host_profile_uuid'],
                'room' => $resolved['room']];
    }
    return ['profile_uuid' => $auth['subject'] ?? null, 'room' => null];
}
