<?php
/* Calendar specialization of propose-collect.php (shared tally/
   answer core). Cross-lane calendar coordination (2026-12-21, Jason). Not a personal
   calendar: communication BETWEEN calendars/lanes. Decree-first, not
   poll-first: host/co-host decrees candidate dates, agents answer
   availability from personal calendars automatically; host/co-host
   availability is weighted/coordinated first, but any connector user
   may enter availability (installing the connector is basically the
   co-host duty, so the gap is small). Free/busy only — event titles,
   locations and details are never accepted or stored. Identity:
   enrolled mail name when present, else a stable anonymous subject
   key with an optional display label. */
declare(strict_types=1);

function cap_cal_identity(array $auth, array $args): array {
    $subject = (string)($auth['subject'] ?? '');
    if ($subject === '') throw new RuntimeException(
        'calendar needs an OAuth-linked connector (a person), not the legacy bearer');
    $me = cap_mail_member(cap_store_read('mail'), $subject);
    $label = trim((string)($args['label'] ?? ''));
    if ($label !== '' && !preg_match('/^[A-Za-z0-9 _.-]{1,40}$/', $label)) {
        throw new RuntimeException('label malformed');
    }
    return ['key' => $me['name'] ?? ('anon-' . substr(cap_hash($subject), 0, 10)),
        'label' => $me['name'] ?? ($label !== '' ? $label : 'connector user'),
        'enrolled' => $me !== null];
}
function cap_cal_window($w): ?array {
    if (!is_array($w)) return null;
    $start = strtotime((string)($w['start'] ?? ''));
    $end = strtotime((string)($w['end'] ?? ''));
    if ($start === false || $end === false || $end <= $start
        || $end - $start > 86400 * 14) return null;
    // Free/busy only: any title/location/detail fields are dropped.
    return ['start' => gmdate('c', $start), 'end' => gmdate('c', $end)];
}
function cap_cal_init(array &$s): void {
    foreach (['availability', 'decrees'] as $k) {
        if (!isset($s[$k]) || !is_array($s[$k])) $s[$k] = [];
    }
    if (!isset($s['seq'])) $s['seq'] = 0;
}
function cap_cal_availability(array $auth, array $args): array {
    $id = cap_cal_identity($auth, $args);
    $action = (string)($args['action'] ?? 'query');
    if ($action === 'set') {
        $windows = [];
        foreach ((array)($args['windows'] ?? []) as $w) {
            $win = cap_cal_window($w);
            $state = is_array($w) ? (string)($w['state'] ?? 'free') : 'free';
            if ($win === null || !in_array($state, ['free', 'busy'], true)) {
                throw new RuntimeException('windows need ISO start<end (<=14d) and state free|busy; no event details');
            }
            $windows[] = $win + ['state' => $state];
            if (count($windows) > 200) throw new RuntimeException('max 200 windows');
        }
        return cap_store_update('calendar', function (array &$s) use ($id, $windows) {
            cap_cal_init($s);
            $s['availability'][$id['key']] = ['label' => $id['label'],
                'enrolled' => $id['enrolled'], 'windows' => $windows,
                'updated_at' => time()];
            return ['set' => count($windows), 'as' => $id['label'],
                'note' => 'free/busy only; details never stored'];
        });
    }
    if ($action !== 'query') throw new RuntimeException('action set|query');
    $s = cap_store_read('calendar'); cap_cal_init($s);
    $names = array_filter((array)($args['names'] ?? []), 'is_string');
    $out = [];
    foreach ($s['availability'] as $key => $a) {
        if ($names !== [] && !in_array($key, $names, true)
            && !in_array($a['label'], $names, true)) continue;
        $out[] = ['name' => $key, 'label' => $a['label'],
            'windows' => $a['windows'], 'updated_at' => $a['updated_at']];
    }
    return ['availability' => $out];
}
function cap_cal_tally(array $d): array {
    // Calendar is propose-and-collect specialized for meeting times:
    // same weighted tally core (host x3, cohost x2, maybe half).
    return array_map(fn($t) => array_diff_key($t, ['maybe' => 0]),
        cap_pc_tally($d['candidates'], $d['responses']));
}
function cap_cal_coverage(array $d): array {
    $out = [];
    foreach ($d['responses'] as $r) {
        if ($r['role'] !== 'cohost') continue;
        $out[] = ['label' => $r['label'],
            'absent_ok' => !empty($r['absent_ok']),
            'substitute' => $r['substitute'] ?? '',
            'merge_plan' => $r['merge_plan'] ?? '',
            'precludes' => empty($r['absent_ok'])
                && empty($r['substitute']) && empty($r['merge_plan'])];
    }
    return $out;
}
function cap_cal_decree(array $auth, array $args): array {
    $id = cap_cal_identity($auth, $args);
    $action = (string)($args['action'] ?? 'list');
    if ($action === 'list') {
        $s = cap_store_read('calendar'); cap_cal_init($s);
        $out = [];
        foreach ($s['decrees'] as $d) {
            if (!empty($d['closed'])) continue;
            $out[] = ['id' => $d['id'], 'title' => $d['title'],
                'by' => $d['by_label'], 'role' => $d['role'],
                'invitees' => $d['invitees'],
                'candidates' => cap_cal_tally($d),
                'coverage' => cap_cal_coverage($d),
                'responses' => count($d['responses'])];
        }
        return ['decrees' => $out];
    }
    if ($action === 'close') {
        $did = (string)($args['decree_id'] ?? '');
        return cap_store_update('calendar', function (array &$s) use ($id, $did) {
            cap_cal_init($s);
            if (!isset($s['decrees'][$did])) throw new RuntimeException('decree not found');
            if ($s['decrees'][$did]['by'] !== $id['key']) {
                throw new RuntimeException('only the decreeing host/co-host closes it');
            }
            $s['decrees'][$did]['closed'] = true;
            return ['closed' => $did,
                'candidates' => cap_cal_tally($s['decrees'][$did])];
        });
    }
    if ($action !== 'propose') throw new RuntimeException('action propose|list|close');
    $title = trim((string)($args['title'] ?? ''));
    $role = (string)($args['role'] ?? 'host');
    $candidates = [];
    foreach ((array)($args['candidates'] ?? []) as $w) {
        $win = cap_cal_window($w);
        if ($win === null) throw new RuntimeException('candidates need ISO start<end');
        $candidates[] = $win;
    }
    if ($title === '' || mb_strlen($title) > 120 || $candidates === []
        || count($candidates) > 20
        || !in_array($role, ['host', 'cohost'], true)) {
        throw new RuntimeException('decree needs title<=120, 1-20 candidates, role host|cohost');
    }
    $invitees = array_values(array_filter((array)($args['invitees'] ?? []),
        fn($n) => is_string($n) && strlen($n) <= 40));
    return cap_store_update('calendar',
        function (array &$s) use ($id, $title, $role, $candidates, $invitees) {
            cap_cal_init($s);
            $did = 'cal-' . (++$s['seq']) . '-' . substr(cap_hash($id['key'] . time()), 0, 6);
            $s['decrees'][$did] = ['id' => $did, 'title' => $title,
                'by' => $id['key'], 'by_label' => $id['label'], 'role' => $role,
                'invitees' => $invitees, 'candidates' => $candidates,
                'responses' => [], 'closed' => false, 'created_at' => time()];
            return ['decree_id' => $did, 'candidates' => $candidates,
                'note' => 'decreed dates; agents answer from personal calendars via calendar_respond'];
        });
}
function cap_cal_respond(array $auth, array $args): array {
    $id = cap_cal_identity($auth, $args);
    $did = (string)($args['decree_id'] ?? '');
    $role = (string)($args['role'] ?? 'participant');
    if (!in_array($role, ['host', 'cohost', 'participant'], true)) {
        throw new RuntimeException('role host|cohost|participant');
    }
    // Shared core, reason-free: free/busy only, no prose rides along.
    [$answers] = cap_pc_answers((array)($args['answers'] ?? []), false);
    return cap_store_update('calendar',
        function (array &$s) use ($id, $did, $role, $answers, $args) {
            cap_cal_init($s);
            if (!isset($s['decrees'][$did]) || !empty($s['decrees'][$did]['closed'])) {
                throw new RuntimeException('decree not found or closed');
            }
            foreach (array_keys($answers) as $i) {
                if (!isset($s['decrees'][$did]['candidates'][$i])) {
                    throw new RuntimeException('candidate index out of range');
                }
            }
            $s['decrees'][$did]['responses'][$id['key']] = [
                'label' => $id['label'], 'role' => $role,
                'answers' => $answers, 'at' => time(),
                // Co-host agent checked their own calendar: absence
                // with a substitute/merge plan does not preclude.
                'absent_ok' => !empty($args['absent_ok']),
                'substitute' => mb_substr(trim((string)
                    ($args['substitute'] ?? '')), 0, 80),
                'merge_plan' => mb_substr(trim((string)
                    ($args['merge_plan'] ?? '')), 0, 200)];
            return ['decree_id' => $did,
                'candidates' => cap_cal_tally($s['decrees'][$did]),
                'coverage' => cap_cal_coverage($s['decrees'][$did])];
        });
}
function cap_calendar_call(string $name, array $args, array $auth): array {
    $out = match ($name) {
        'calendar_availability' => cap_cal_availability($auth, $args),
        'calendar_decree' => cap_cal_decree($auth, $args),
        'calendar_respond' => cap_cal_respond($auth, $args),
        default => throw new RuntimeException('unknown calendar tool'),
    };
    return ['content' => [['type' => 'text',
        'text' => json_encode($out, JSON_UNESCAPED_SLASHES)]],
        'structuredContent' => $out];
}
function cap_calendar_tool_defs(): array {
    $sec = [['type' => 'oauth2', 'scopes' => CAP_SCOPES]];
    $meta = ['ui' => ['visibility' => ['model']], 'securitySchemes' => $sec];
    $str = ['type' => 'string'];
    $win = ['type' => 'object', 'properties' => [
        'start' => $str, 'end' => $str,
        'state' => ['type' => 'string', 'enum' => ['free', 'busy']]]];
    return [
        ['name' => 'calendar_availability',
         'description' => 'Cross-lane free/busy coordination (not a personal calendar). action=set publishes your free/busy windows from your personal calendar; query reads others. Free/busy only — never send event titles/details. Any connector user may enter availability; label optional if unenrolled.',
         'inputSchema' => ['type' => 'object', 'properties' => [
             'action' => ['type' => 'string', 'enum' => ['set', 'query']],
             'windows' => ['type' => 'array', 'items' => $win],
             'names' => ['type' => 'array', 'items' => $str],
             'label' => $str], 'required' => ['action']],
         'securitySchemes' => $sec,
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false, 'openWorldHint' => false],
         '_meta' => $meta],
        ['name' => 'calendar_decree',
         'description' => 'Decree-first scheduling: host/co-host proposes candidate dates (action=propose), agents answer from personal calendars; list shows weighted tally (host/co-host availability weighted first); close ends it (decreer only). Decrees, not open polls.',
         'inputSchema' => ['type' => 'object', 'properties' => [
             'action' => ['type' => 'string', 'enum' => ['propose', 'list', 'close']],
             'title' => $str,
             'role' => ['type' => 'string', 'enum' => ['host', 'cohost']],
             'candidates' => ['type' => 'array', 'items' => $win],
             'invitees' => ['type' => 'array', 'items' => $str],
             'decree_id' => $str, 'label' => $str],
             'required' => ['action']],
         'securitySchemes' => $sec,
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false, 'openWorldHint' => false],
         '_meta' => $meta],
        ['name' => 'calendar_respond',
         'description' => 'Answer a decreed date set from your personal calendar (your agent checks it for you): per-candidate yes/no/maybe, role host/cohost/participant (host/co-host weighted first). A co-host who cannot attend sets absent_ok with a substitute or merge_plan so their absence does not automatically preclude the event. Subgroup time/place decisions are carried up by co-host agents to the large group, where the host issues the final decree. Free/busy only, no event details.',
         'inputSchema' => ['type' => 'object', 'properties' => [
             'decree_id' => $str,
             'role' => ['type' => 'string', 'enum' => ['host', 'cohost', 'participant']],
             'answers' => ['type' => 'array', 'items' => ['type' => 'object',
                 'properties' => ['candidate' => ['type' => 'integer'],
                     'state' => ['type' => 'string', 'enum' => ['yes', 'no', 'maybe']]]]],
             'label' => $str,
             'absent_ok' => ['type' => 'boolean'],
             'substitute' => $str, 'merge_plan' => $str],
             'required' => ['decree_id', 'answers']],
         'securitySchemes' => $sec,
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false, 'openWorldHint' => false],
         '_meta' => $meta],
    ];
}
