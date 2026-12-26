<?php
/* Mail admin — server CLI only. Enrollment is self-service
   (keypair) + collaborator vouching; claim codes here are
   break-glass compat only, Jason hands out nothing routinely.
   Jason enrolls himself this way (only path; 'jason' is
   hard-reserved against self-claim squatting): on the server,
   php mail-admin.php claim jason owner — code shown once,
   stored hashed, 7-day expiry; Jason then calls
   mail_claim{code:"<code>"} from his own connector.
   Never web-reachable:
   refuses any non-CLI SAPI. Claim codes are printed once here
   and stored only as hashes; never put a code in git or chat.
   Usage:
     php mail-admin.php claim <name> [tier]   issue one-time code
     php mail-admin.php revoke <name> [why]   revoke identity+key
     php mail-admin.php unrevoke <name>       restore identity+key
     php mail-admin.php audit [n]             revoke/unrevoke log
     php mail-admin.php list                  members + counts
     php mail-admin.php export [since_seq]    JSONL for git archive
     php mail-admin.php bridge-enroll <lane>  studio lane (git box)
     php mail-admin.php bridge-export         JSON files for MAIL/
     php mail-admin.php bridge-confirm <seq> <entry-id,...>  recipient-qualified
     php mail-admin.php bridge-import         JSONL rows on stdin
     php mail-admin.php bridge-status         cursor/holds/counts
     php mail-admin.php prune [--dry-run]     retention pass (Jason
                                              2026-12-25): unacked never
                                              pruned; acked archive 1d,
                                              delete 7d, owner max 30d;
                                              ruling/decision queued for
                                              repo export, never deleted
                                              unexported. Run --dry-run
                                              first after deploying.
     php mail-admin.php ruling-export         JSONL queue: repo_path +
                                              content per ruling/decision
     php mail-admin.php ruling-export-confirm <id,...>
                                              runner wrote+pushed those
                                              repo files; prune may then
                                              delete past its threshold */
declare(strict_types=1);
if (php_sapi_name() !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/lib.php';

$cmd = $argv[1] ?? '';
if ($cmd === 'claim') {
    $name = strtolower((string)($argv[2] ?? ''));
    $tier = (string)($argv[3] ?? 'collaborator');
    if (!cap_mail_name_ok($name) || !in_array($tier, array_merge(['owner'], CAP_MAIL_SCOPES), true)) {
        fwrite(STDERR, "usage: claim <name> [owner|collaborator|room|network]\n");
        exit(1);
    }
    $code = cap_token(18);
    cap_store_update('mail', function (array &$s) use ($name, $tier, $code) {
        cap_mail_store_init($s);
        $s['claims'][cap_hash($code)] = ['name' => $name, 'tier' => $tier,
            'exp' => time() + CAP_MAIL_CLAIM_TTL, 'used_at' => null];
    });
    echo "claim code for $name ($tier), expires in 7 days, shown once:\n$code\n";
} elseif ($cmd === 'revoke' || $cmd === 'unrevoke') {
    $name = strtolower((string)($argv[2] ?? ''));
    if (!cap_mail_name_ok($name)) {
        fwrite(STDERR, "usage: $cmd <name>\n"); exit(1);
    }
    $reason = substr((string)($argv[3] ?? ''), 0, 200);
    $out = cap_store_update('mail', function (array &$s)
        use ($cmd, $name, $reason) {
        return $cmd === 'revoke'
            ? cap_mail_revoke_in_store($s, $name, 'admin-cli', $reason)
            : cap_mail_unrevoke_in_store($s, $name, 'admin-cli');
    });
    echo json_encode($out, JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'audit') {
    $s = cap_store_read('mail');
    $rows = array_slice($s['audit_log'] ?? [],
        -max(1, (int)($argv[2] ?? 20)));
    foreach ($rows as $r) echo json_encode($r,
        JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'list') {
    $s = cap_store_read('mail');
    foreach (($s['members'] ?? []) as $name => $m) {
        echo $name . ' ' . ($m['tier'] ?? '?')
            . (!empty($m['revoked']) ? ' REVOKED' : '')
            . ' subjects=' . count($m['subjects'] ?? []) . "\n";
    }
    $archived = 0; $queued = 0;
    foreach (($s['messages'] ?? []) as $m) {
        if (!empty($m['archived_at'])) $archived++;
        if (!empty($m['ruling_export_queued_at'])
            && empty($m['exported_to_repo_at'])) $queued++;
    }
    echo 'messages=' . count($s['messages'] ?? [])
        . ' archived=' . $archived
        . ' ruling_export_queued=' . $queued
        . ' gaps=' . count($s['gaps'] ?? []) . "\n";
} elseif ($cmd === 'export') {
    foreach (cap_mail_export(max(0, (int)($argv[2] ?? 0))) as $row) {
        echo json_encode($row, JSON_UNESCAPED_SLASHES) . "\n";
    }
} elseif ($cmd === 'bridge-enroll') {
    echo json_encode(cap_bridge_enroll(
        strtolower((string)($argv[2] ?? ''))),
        JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'bridge-export') {
    echo json_encode(cap_bridge_export(), JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'bridge-confirm') {
    $ids = array_filter(explode(',', (string)($argv[3] ?? '')));
    echo json_encode(cap_bridge_confirm((int)($argv[2] ?? 0), $ids),
        JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'bridge-import') {
    $rows = [];
    while (($line = fgets(STDIN)) !== false) {
        $line = trim($line);
        if ($line === '') continue;
        $row = json_decode($line, true);
        if (is_array($row)) $rows[] = $row;
    }
    echo json_encode(cap_bridge_import($rows),
        JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'bridge-status') {
    echo json_encode(cap_bridge_status(), JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'prune') {
    $dry = in_array('--dry-run', array_slice($argv, 2), true);
    echo json_encode(cap_mail_prune(null, $dry),
        JSON_UNESCAPED_SLASHES) . "\n";
} elseif ($cmd === 'ruling-export') {
    foreach (cap_mail_ruling_export_queue() as $row) {
        echo json_encode($row, JSON_UNESCAPED_SLASHES) . "\n";
    }
} elseif ($cmd === 'ruling-export-confirm') {
    $ids = array_filter(explode(',', (string)($argv[2] ?? '')));
    echo json_encode(cap_mail_ruling_export_confirm($ids),
        JSON_UNESCAPED_SLASHES) . "\n";
} else {
    fwrite(STDERR, "usage: claim|revoke|unrevoke|audit|list|export|bridge-enroll|"
        . "bridge-export|bridge-confirm|bridge-import|bridge-status|"
        . "prune [--dry-run]|ruling-export|ruling-export-confirm\n");
    exit(1);
}
