<?php
/* MCP mail retention harness (Jason 2026-12-25): drives the real
   mail.php + mail-bridge.php prune/export/send code against an
   in-memory store stub — no lib.php, no private dir touched.
   Run by tests/mcp-mail-retention.test.cjs; also standalone:
   php tests/mcp-mail-retention-harness.php */
declare(strict_types=1);

$GLOBALS['STORE'] = [];
function cap_store_read(string $name): array {
    return $GLOBALS['STORE'];
}
function cap_store_update(string $name, callable $fn) {
    return $fn($GLOBALS['STORE']);
}
function cap_hash(string $secret): string {
    return hash('sha256', $secret);
}
const CAP_SCOPES = ['capades.read', 'capades.write'];

$mcpDir = __DIR__ . '/../site-tree/public_html/mcp-server';
require $mcpDir . '/mail.php';
require $mcpDir . '/mail-bridge.php';

$fail = 0;
function check(bool $ok, string $label): void {
    global $fail;
    if (!$ok) { $fail++; fwrite(STDERR, "FAIL $label\n"); }
}
function throws(callable $fn, string $needle, string $label): void {
    try {
        $fn();
        check(false, "$label (no exception)");
    } catch (Throwable $e) {
        check(strpos($e->getMessage(), $needle) !== false,
            "$label (got: " . $e->getMessage() . ")");
    }
}

$now = 2000000000;
$day = 86400;
$seq = 0;
function msg(array $over): array {
    global $seq, $now;
    $seq++;
    return array_merge([
        'id' => 'm' . $seq, 'seq' => $seq,
        'thread_id' => 'm' . $seq, 'scope' => 'collaborator',
        'from' => 'alice', 'to' => ['bob'],
        'subject' => 'hello', 'body' => 'body ' . $seq,
        'needs' => 'ack', 'kind' => 'mail',
        'in_reply_to' => null, 'client_id' => 'c' . $seq,
        'ts' => $now - 90 * 86400, 'read_by' => [], 'ack_by' => [],
    ], $over);
}
function ids(array $store): array {
    return array_column($store['messages'], 'id');
}
function byId(array $store, string $id): ?array {
    foreach ($store['messages'] as $m) {
        if ($m['id'] === $id) return $m;
    }
    return null;
}

/* --- retention table, one store, fixed clock --- */
$store = ['members' => [
        'alice' => ['tier' => 'collaborator', 'subjects' => []],
        'bob' => ['tier' => 'collaborator', 'subjects' => []],
        'carol' => ['tier' => 'stranger', 'subjects' => []],
    ], 'messages' => [], 'seq' => 0,
    'bridge' => ['exported' => [], 'pending' => [],
        'imported' => [], 'holds' => [], 'seq_cursor' => 0]];
$add = function (array $m) use (&$store): string {
    $store['messages'][] = $m;
    return $m['id'];
};
/* unacked, ancient, needs=none: never pruned, never archived */
$unacked = $add(msg(['needs' => 'none']));
/* partially acked (one of two recipients): never pruned */
$partial = $add(msg(['to' => ['bob', 'carol'],
    'ack_by' => ['bob' => $now - 30 * $day]]));
/* acked 12h ago: not yet archived */
$fresh = $add(msg(['ack_by' => ['bob' => $now - 43200]]));
/* acked 2d ago: archived, kept */
$arch = $add(msg(['ack_by' => ['bob' => $now - 2 * $day]]));
/* acked exactly 7d ago: deleted (threshold is >=) */
$del7 = $add(msg(['ack_by' => ['bob' => $now - 7 * $day]]));
/* acked 8d ago: deleted, bridge copies cleaned */
$del8 = $add(msg(['ack_by' => ['bob' => $now - 8 * $day]]));
$store['bridge']['exported'][$del8 . '|bob'] = $now;
$store['bridge']['pending'][$del8 . '|carol'] = true;
/* owner-involved (agent lane sender), acked 8d: kept to 30d */
$owner8 = $add(msg(['from' => 'yobiche',
    'ack_by' => ['bob' => $now - 8 * $day]]));
/* owner-involved, acked 31d: deleted (30d max) */
$owner31 = $add(msg(['to' => ['jason'],
    'ack_by' => ['jason' => $now - 31 * $day]]));
/* owner-involved but unacked 90d: never pruned */
$ownerUnacked = $add(msg(['from' => 'clawdia', 'to' => ['jason']]));
/* ruling by kind, acked 8d: queued for repo export, NOT deleted */
$ruling = $add(msg(['kind' => 'ruling',
    'subject' => 'retention shape', 'body' => 'the ruling text',
    'ack_by' => ['bob' => $now - 8 * $day]]));
/* legacy decision by subject only, acked 8d: same protection */
$legacy = $add(msg(['kind' => 'mail',
    'subject' => 'Decision: keep the queue',
    'ack_by' => ['bob' => $now - 8 * $day]]));
unset($store['messages'][array_search($legacy, ids($store), true)]
    ['kind']); /* truly legacy: no kind field at all */
/* ruling acked 2d: archived + queued early, kept */
$rulingEarly = $add(msg(['kind' => 'decision',
    'ack_by' => ['bob' => $now - 2 * $day]]));

/* dry-run first: same plan, zero mutation */
$before = $store;
$plan = cap_mail_prune_in_store($store, $now, true);
check($store === $before, 'dry-run mutates nothing');
check($plan['dry_run'] === true, 'dry-run flagged');
foreach ([$del7, $del8, $owner31] as $id) {
    check(in_array($id, $plan['deleted'], true),
        "dry-run would delete $id");
}
check(!in_array($ruling, $plan['deleted'], true),
    'dry-run keeps unexported ruling');
check(in_array($ruling, $plan['queued_for_repo_export'], true),
    'dry-run queues ruling');

$out = cap_mail_prune_in_store($store, $now);
$left = ids($store);
foreach ([$unacked, $partial, $fresh, $arch, $owner8,
          $ownerUnacked, $ruling, $legacy, $rulingEarly] as $id) {
    check(in_array($id, $left, true), "kept $id");
}
foreach ([$del7, $del8, $owner31] as $id) {
    check(!in_array($id, $left, true), "deleted $id");
}
check($out['kept_unacked'] === 3, 'kept_unacked counts 3');
check($out['kept_unexported_ruling'] === 2,
    'kept_unexported_ruling counts 2');
check($out['kept_owner_window'] === 1, 'owner window counted');
check(empty(byId($store, $unacked)['archived_at']),
    'unacked never archived');
check(empty(byId($store, $fresh)['archived_at']),
    'acked 12h not archived yet');
check(!empty(byId($store, $arch)['archived_at']),
    'acked 2d archived');
check(!empty(byId($store, $ruling)['ruling_export_queued_at']),
    'ruling queued at prune');
check(!empty(byId($store, $rulingEarly)['archived_at'])
    && !empty(byId($store, $rulingEarly)['ruling_export_queued_at']),
    'ruling queued at archive time, before delete due');
check((byId($store, $ruling)['export_repo_path'] ?? '')
    === cap_mail_ruling_repo_path(byId($store, $ruling)),
    'repo path deterministic');
check(strpos(byId($store, $ruling)['export_repo_path'],
    'docs/collaboration/MAIL-ARCHIVE/rulings/') === 0,
    'repo path under docs/collaboration/MAIL-ARCHIVE/rulings');
check(!isset($store['bridge']['exported'][$del8 . '|bob'])
    && !isset($store['bridge']['pending'][$del8 . '|carol']),
    'bridge copies cleaned on delete');
check(($store['last_prune_at'] ?? 0) === $now, 'last_prune_at set');

/* second pass is a no-op for state already reached */
$out2 = cap_mail_prune_in_store($store, $now);
check($out2['archived'] === [] && $out2['deleted'] === []
    && $out2['queued_for_repo_export'] === [],
    'prune idempotent at same clock');

/* export queue + confirm: only then may the ruling delete */
$GLOBALS['STORE'] = $store;
$queue = cap_mail_ruling_export_queue();
$qids = array_column($queue, 'id');
foreach ([$ruling, $legacy, $rulingEarly] as $id) {
    check(in_array($id, $qids, true), "queue holds $id");
}
$row = $queue[array_search($ruling, $qids, true)];
check(strpos($row['content'], 'the ruling text') !== false,
    'export content carries body');
check(strpos($row['content'], 'kind: ruling') !== false,
    'export content carries kind');
$conf = cap_mail_ruling_export_confirm([$ruling, $arch, 'm9999'],
    $now);
check($conf['confirmed'] === [$ruling], 'confirm queued ruling');
check($conf['rejected'] === [$arch, 'm9999'],
    'confirm rejects unqueued/unknown ids');
$store = $GLOBALS['STORE'];
$out3 = cap_mail_prune_in_store($store, $now);
check(in_array($ruling, $out3['deleted'], true),
    'exported ruling deletes past threshold');
check(in_array($legacy, ids($store), true),
    'still-unexported legacy decision kept');
check(in_array($rulingEarly, ids($store), true),
    'unexported early ruling kept (not yet due anyway)');

/* --- send limits unchanged (Jason 2026-12-25) --- */
$GLOBALS['STORE'] = ['members' => [
        'alice' => ['tier' => 'collaborator', 'subjects' => []],
        'bob' => ['tier' => 'collaborator', 'subjects' => []],
        'carol' => ['tier' => 'stranger', 'subjects' => []],
        'dave' => ['tier' => 'stranger', 'subjects' => []],
        'erin' => ['tier' => 'stranger', 'subjects' => []],
        'frank' => ['tier' => 'stranger', 'subjects' => []],
    ], 'messages' => [], 'seq' => 0];
$alice = ['name' => 'alice', 'tier' => 'collaborator'];
$carol = ['name' => 'carol', 'tier' => 'stranger'];
$send = fn(array $me, array $args) => cap_mail_send($me,
    array_merge(['to' => ['bob'], 'subject' => 's',
        'body' => 'b', 'needs' => 'ack',
        'client_id' => 'x' . bin2hex(random_bytes(4))], $args));
$ok = $send($alice, ['body' => str_repeat('a', 8000),
    'kind' => 'ruling']);
check(byId($GLOBALS['STORE'], $ok['id'])['kind'] === 'ruling',
    'kind ruling stored on send');
throws(fn() => $send($alice, ['body' => str_repeat('a', 8001)]),
    'max 8000 for your tier', 'collaborator body max 8000');
throws(fn() => $send($alice, ['kind' => 'memo']),
    'not one of mail|ruling|decision', 'kind enum enforced');
/* stranger: 2000 chars, 3 recipients, network scope */
$send($carol, ['to' => ['dave', 'erin', 'frank'],
    'body' => str_repeat('a', 2000), 'scope' => 'network']);
throws(fn() => $send($carol, ['to' => ['dave'],
    'body' => str_repeat('a', 2001), 'scope' => 'network']),
    'max 2000 for your tier', 'stranger body max 2000');
throws(fn() => $send($carol, ['to' => ['dave', 'erin', 'frank',
    'alice'], 'scope' => 'network']),
    'max 3', 'stranger recipients max 3');
/* collaborator recipients uncapped (network scope reaches all) */
$send($alice, ['to' => ['bob', 'carol', 'dave', 'erin', 'frank'],
    'scope' => 'network']);
/* daily caps: seed the day, next send refuses */
foreach ([['alice', 'collaborator', 500],
          ['carol', 'stranger', 50]] as [$name, $tier, $cap]) {
    $GLOBALS['STORE']['messages'] = [];
    for ($i = 0; $i < $cap; $i++) {
        $GLOBALS['STORE']['messages'][] = msg(['from' => $name,
            'ts' => time(), 'client_id' => 'seed' . $i]);
    }
    throws(fn() => $send(['name' => $name, 'tier' => $tier],
        ['scope' => $tier === 'stranger' ? 'network' : 'collaborator',
         'to' => [$tier === 'stranger' ? 'dave' : 'bob']]),
        'send rate limit (' . $cap . '/day)',
        "$tier send cap $cap/day");
}
/* vouch cap 5/day; enroll cap is a constant pin in the node test
   (self-claim needs a real keypair signature before the cap) */
$GLOBALS['STORE'] = ['members' => [
        'alice' => ['tier' => 'collaborator', 'subjects' => ['s1']],
        'newcomer' => ['tier' => 'stranger', 'subjects' => ['s2']],
    ], 'messages' => [], 'seq' => 0];
for ($i = 0; $i < 5; $i++) {
    $GLOBALS['STORE']['members']['vouched' . $i] = [
        'tier' => 'collaborator', 'subjects' => [],
        'vouches' => [['by' => 'alice', 'ts' => time()]]];
}
throws(fn() => cap_mail_vouch(['subject' => 's1'], 'newcomer'),
    'vouch rate limit (5/day)', 'vouch cap 5/day');

/* bridge import carries kind; render shows it */
$GLOBALS['STORE'] = ['members' => [
        'grok' => ['tier' => 'collaborator', 'subjects' => [],
            'bridge' => true],
        'alice' => ['tier' => 'collaborator', 'subjects' => []],
    ], 'messages' => [], 'seq' => 0];
$imp = cap_bridge_import([['entry_id' => 'git-1', 'from' => 'grok',
    'to' => ['alice'], 'subject' => 'shape', 'body' => 'b',
    'needs' => 'ack', 'kind' => 'decision']]);
check(count($imp['imported']) === 1, 'bridge decision imported');
check($GLOBALS['STORE']['messages'][0]['kind'] === 'decision',
    'bridge kind stored');
$rendered = cap_bridge_render($GLOBALS['STORE']['messages'][0],
    'grok');
check(strpos($rendered['content'], 'kind: decision') !== false,
    'bridge render carries kind');

if ($fail > 0) {
    fwrite(STDERR, "RETENTION-FAIL $fail\n");
    exit(1);
}
echo "RETENTION-OK\n";
