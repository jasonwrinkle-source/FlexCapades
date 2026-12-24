<?php
/* General propose-and-collect (Jason, 2026-12-21). One mechanism,
   many kinds: a subgroup proposes, collects yes/no/maybe + reasons,
   and the proposal filters UP the chain subgroup -> large group ->
   host -> curator. Kinds: topic, reason, poll, whole map/skin, and
   (as a specialization in calendar.php) decreed meeting times.
   Map proposals carry a labeled depth: subject only, subject+topic
   questions, or half-formed skin draft for fleshing out. Nothing
   here is ever auto-canonical: the top of the chain is a proposal
   for the canonical map awaiting a host/curator ruling, and even a
   favorable ruling only files it as a canonical-map proposal (via
   the existing gap-report intake where that fits) — landing on the
   map stays a separate, ruled act.
   Charter (stated up front): co-host agents may join the large
   room and confer on AGGREGATE THEMES ONLY — topics surfaced,
   proposals in flight, pulse shape. Never names, quotes, ratings,
   or Veiled content from subgroups crosses up. The aggregate view
   below enforces that by construction: counts and kinds, no
   bodies, no people. */
declare(strict_types=1);

const CAP_PC_KINDS = ['topic', 'reason', 'poll', 'map'];
const CAP_PC_MAP_DEPTHS = ['subject', 'subject_topics', 'skin_draft'];
const CAP_PC_LEVELS = ['subgroup', 'large_group', 'host', 'curator'];
const CAP_PC_CHARTER = 'Co-host agents confer in the large room on aggregate '
    . 'themes only: topics surfaced, proposals in flight, pulse shape. '
    . 'Never names, quotes, ratings, or Veiled content from subgroups.';

/* ---- shared core: calendar.php is a specialization of this ---- */
function cap_pc_weights(): array {
    return ['host' => 3, 'cohost' => 2, 'participant' => 1];
}
/* Weighted tally over candidates; responses keyed by person, each
   with role + answers[candidateIndex]=yes|no|maybe. Calendar
   decrees and general proposals share this exact arithmetic. */
function cap_pc_tally(array $candidates, array $responses): array {
    $weights = cap_pc_weights();
    $tally = [];
    foreach ($candidates as $i => $c) {
        $score = 0; $yes = 0; $no = 0; $maybe = 0;
        foreach ($responses as $r) {
            $a = $r['answers'][$i] ?? null;
            if ($a === 'yes') { $score += $weights[$r['role']] ?? 1; $yes++; }
            elseif ($a === 'maybe') { $score += ($weights[$r['role']] ?? 1) / 2; $maybe++; }
            elseif ($a === 'no') { $no++; }
        }
        $tally[] = (is_array($c) ? $c : ['label' => $c])
            + ['weighted_score' => $score, 'yes' => $yes,
               'maybe' => $maybe, 'no' => $no];
    }
    return $tally;
}
/* Validate/normalize per-candidate answers. $withReason allows a
   short reason per answer (general proposals); calendar passes
   false — free/busy only, no prose rides along. */
function cap_pc_answers(array $raw, bool $withReason): array {
    $answers = []; $reasons = [];
    foreach ($raw as $a) {
        if (!is_array($a) || !isset($a['candidate'])
            || !in_array($a['state'] ?? '', ['yes', 'no', 'maybe'], true)) {
            throw new RuntimeException(
                'answers: [{candidate: index, state: yes|no|maybe}]');
        }
        $i = (int)$a['candidate'];
        $answers[$i] = $a['state'];
        if ($withReason && isset($a['reason'])) {
            $reasons[$i] = mb_substr(trim((string)$a['reason']), 0, 500);
        }
    }
    if ($answers === []) throw new RuntimeException('answers required');
    return [$answers, $reasons];
}
function cap_pc_identity(array $auth, array $args): array {
    return cap_cal_identity($auth, $args);
}
function cap_pc_init(array &$s): void {
    if (!isset($s['proposals']) || !is_array($s['proposals'])) $s['proposals'] = [];
    if (!isset($s['seq'])) $s['seq'] = 0;
}
function cap_pc_view(array $p): array {
    return ['id' => $p['id'], 'kind' => $p['kind'],
        'depth' => $p['depth'], 'title' => $p['title'],
        'detail' => $p['detail'], 'skin' => $p['skin'],
        'topic_id' => $p['topic_id'], 'level' => $p['level'],
        'status' => $p['status'], 'by' => $p['by_label'],
        'origin' => $p['origin'],
        'candidates' => cap_pc_tally($p['candidates'], $p['responses']),
        'responses' => count($p['responses']),
        'history' => $p['history'], 'ruling' => $p['ruling']];
}
function cap_pc_propose(array $auth, array $args): array {
    $id = cap_pc_identity($auth, $args);
    $kind = (string)($args['kind'] ?? '');
    $title = trim((string)($args['title'] ?? ''));
    $detail = mb_substr(trim((string)($args['detail'] ?? '')), 0, 8000);
    $depth = $args['depth'] ?? null;
    if (!in_array($kind, CAP_PC_KINDS, true)
        || $title === '' || mb_strlen($title) > 160) {
        throw new RuntimeException('kind topic|reason|poll|map, title<=160');
    }
    if ($kind === 'map') {
        if (!in_array($depth, CAP_PC_MAP_DEPTHS, true)) {
            throw new RuntimeException(
                'map proposals label depth: subject (general subject only), '
                . 'subject_topics (subject + topic questions), or skin_draft '
                . '(half-formed skin draft for fleshing out)');
        }
        if ($depth !== 'subject' && $detail === '') {
            throw new RuntimeException(
                'subject_topics / skin_draft proposals carry the questions '
                . 'or draft in detail');
        }
    } elseif ($depth !== null) {
        throw new RuntimeException('depth labels map proposals only');
    }
    $candidates = [];
    foreach ((array)($args['candidates'] ?? []) as $c) {
        $label = is_array($c) ? trim((string)($c['label'] ?? ''))
            : trim((string)$c);
        if ($label === '' || mb_strlen($label) > 200) {
            throw new RuntimeException('candidate labels 1..200 chars');
        }
        $candidates[] = ['label' => $label];
        if (count($candidates) > 20) throw new RuntimeException('max 20 candidates');
    }
    if ($candidates === []) $candidates = [['label' => $title]];
    $level = (string)($args['level'] ?? 'subgroup');
    if (!in_array($level, CAP_PC_LEVELS, true)) {
        throw new RuntimeException('level subgroup|large_group|host|curator');
    }
    $origin = mb_substr(trim((string)($args['origin'] ?? '')), 0, 80);
    return cap_store_update('proposals',
        function (array &$s) use ($id, $kind, $depth, $title, $detail,
                                  $candidates, $level, $origin, $args) {
            cap_pc_init($s);
            $pid = 'pc-' . (++$s['seq']) . '-'
                . substr(cap_hash($id['key'] . time()), 0, 6);
            $s['proposals'][$pid] = ['id' => $pid, 'kind' => $kind,
                'depth' => $depth, 'title' => $title, 'detail' => $detail,
                'skin' => mb_substr((string)($args['skin'] ?? ''), 0, 60),
                'topic_id' => mb_substr((string)($args['topic_id'] ?? ''), 0, 60),
                'candidates' => $candidates, 'responses' => [],
                'level' => $level, 'status' => 'collecting',
                'by' => $id['key'], 'by_label' => $id['label'],
                'origin' => $origin,
                'history' => [['level' => $level, 'at' => time(),
                    'note' => 'proposed']],
                'ruling' => null, 'created_at' => time()];
            return ['proposal_id' => $pid, 'kind' => $kind, 'depth' => $depth,
                'level' => $level, 'charter' => CAP_PC_CHARTER,
                'note' => 'collect yes/no/maybe + reasons, then advance '
                    . 'up the chain; never auto-canonical'];
        });
}
function cap_pc_respond(array $auth, array $args): array {
    $id = cap_pc_identity($auth, $args);
    $pid = (string)($args['proposal_id'] ?? '');
    $role = (string)($args['role'] ?? 'participant');
    if (!in_array($role, ['host', 'cohost', 'participant'], true)) {
        throw new RuntimeException('role host|cohost|participant');
    }
    [$answers, $reasons] = cap_pc_answers(
        (array)($args['answers'] ?? []), true);
    return cap_store_update('proposals',
        function (array &$s) use ($id, $pid, $role, $answers, $reasons) {
            cap_pc_init($s);
            if (!isset($s['proposals'][$pid])
                || $s['proposals'][$pid]['status'] !== 'collecting') {
                throw new RuntimeException('proposal not found or not collecting');
            }
            foreach (array_keys($answers) as $i) {
                if (!isset($s['proposals'][$pid]['candidates'][$i])) {
                    throw new RuntimeException('candidate index out of range');
                }
            }
            $s['proposals'][$pid]['responses'][$id['key']] = [
                'label' => $id['label'], 'role' => $role,
                'answers' => $answers, 'reasons' => $reasons, 'at' => time()];
            return cap_pc_view($s['proposals'][$pid]);
        });
}
/* Filter up one link: subgroup -> large_group -> host -> curator.
   The tally snapshot rides in history so each level sees what the
   level below actually said, in aggregate. */
function cap_pc_advance(array $auth, array $args): array {
    $id = cap_pc_identity($auth, $args);
    $pid = (string)($args['proposal_id'] ?? '');
    return cap_store_update('proposals',
        function (array &$s) use ($id, $pid) {
            cap_pc_init($s);
            if (!isset($s['proposals'][$pid])
                || $s['proposals'][$pid]['status'] !== 'collecting') {
                throw new RuntimeException('proposal not found or not collecting');
            }
            $p = &$s['proposals'][$pid];
            $i = array_search($p['level'], CAP_PC_LEVELS, true);
            if ($i === count(CAP_PC_LEVELS) - 1) {
                throw new RuntimeException(
                    'already at curator; rule on it instead of advancing');
            }
            $p['history'][] = ['level' => $p['level'], 'at' => time(),
                'note' => 'filtered up by ' . $id['label'],
                'tally' => cap_pc_tally($p['candidates'], $p['responses']),
                'responses' => count($p['responses'])];
            $p['level'] = CAP_PC_LEVELS[$i + 1];
            $p['responses'] = []; // fresh collection at the new level
            return cap_pc_view($p);
        });
}
/* Host/curator ruling at the top of the chain. A favorable ruling
   files a canonical-map PROPOSAL (gap-report intake where the kind
   fits); it never writes the map itself. */
function cap_pc_rule(array $auth, array $args): array {
    $id = cap_pc_identity($auth, $args);
    $pid = (string)($args['proposal_id'] ?? '');
    $decision = (string)($args['decision'] ?? '');
    if (!in_array($decision,
        ['accepted_as_proposal', 'declined', 'needs_work'], true)) {
        throw new RuntimeException(
            'decision accepted_as_proposal|declined|needs_work');
    }
    $note = mb_substr(trim((string)($args['note'] ?? '')), 0, 1000);
    $out = cap_store_update('proposals',
        function (array &$s) use ($id, $pid, $decision, $note) {
            cap_pc_init($s);
            if (!isset($s['proposals'][$pid])) {
                throw new RuntimeException('proposal not found');
            }
            $p = &$s['proposals'][$pid];
            if (!in_array($p['level'], ['host', 'curator'], true)) {
                throw new RuntimeException(
                    'only host/curator level rules; advance it up first');
            }
            $p['status'] = $decision === 'needs_work'
                ? 'collecting' : 'ruled';
            if ($decision === 'needs_work') $p['level'] = 'subgroup';
            $p['ruling'] = ['decision' => $decision, 'by' => $id['label'],
                'note' => $note, 'at' => time()];
            $p['history'][] = ['level' => $p['level'], 'at' => time(),
                'note' => 'ruled ' . $decision . ' by ' . $id['label']];
            return cap_pc_view($p);
        });
    if ($decision === 'accepted_as_proposal'
        && in_array($out['kind'], ['topic', 'reason', 'map'], true)
        && function_exists('cap_gap_submit')) {
        try {
            $me = cap_mail_member(cap_store_read('mail'),
                (string)($auth['subject'] ?? ''));
            if ($me !== null) {
                $gap = cap_gap_submit($me, [
                    'type' => $out['kind'] === 'reason'
                        ? 'missing-reason' : 'missing-topic',
                    'skin' => $out['skin'], 'topic_id' => $out['topic_id'],
                    'distinction' => $out['title']
                        . ($out['depth'] ? ' [map depth: ' . $out['depth'] . ']' : ''),
                    'proposed' => $out['detail'],
                    'provenance' => 'host-observed',
                    'consent' => 'paraphrase',
                    'client_id' => 'pc-' . $pid]);
                $out['gap_report'] = $gap;
            }
        } catch (Throwable $e) {
            $out['gap_report_note'] = 'proposal stands; gap intake '
                . 'not filed (' . $e->getMessage() . ')';
        }
    }
    $out['note'] = 'a ruling files a canonical-map proposal at most; '
        . 'nothing here lands on the map by itself';
    return $out;
}
function cap_pc_list(array $args): array {
    $s = cap_store_read('proposals'); cap_pc_init($s);
    if (!empty($args['aggregate'])) {
        // Charter view for co-host conferring: themes only.
        $byKind = []; $byLevel = []; $byDepth = []; $open = 0;
        foreach ($s['proposals'] as $p) {
            if ($p['status'] !== 'collecting') continue;
            $open++;
            $byKind[$p['kind']] = ($byKind[$p['kind']] ?? 0) + 1;
            $byLevel[$p['level']] = ($byLevel[$p['level']] ?? 0) + 1;
            if ($p['depth']) $byDepth[$p['depth']] = ($byDepth[$p['depth']] ?? 0) + 1;
        }
        return ['aggregate' => true, 'open_proposals' => $open,
            'by_kind' => $byKind, 'by_level' => $byLevel,
            'map_depths' => $byDepth, 'charter' => CAP_PC_CHARTER,
            'note' => 'themes only: no names, quotes, ratings, or '
                . 'Veiled content from subgroups'];
    }
    $out = [];
    foreach ($s['proposals'] as $p) {
        if (!empty($args['kind']) && $p['kind'] !== $args['kind']) continue;
        if (!empty($args['level']) && $p['level'] !== $args['level']) continue;
        if (empty($args['include_ruled']) && $p['status'] !== 'collecting') continue;
        $out[] = cap_pc_view($p);
    }
    return ['proposals' => $out, 'charter' => CAP_PC_CHARTER];
}
function cap_propose_collect_call(array $args, array $auth): array {
    $action = (string)($args['action'] ?? 'list');
    $out = match ($action) {
        'propose' => cap_pc_propose($auth, $args),
        'respond' => cap_pc_respond($auth, $args),
        'advance' => cap_pc_advance($auth, $args),
        'rule' => cap_pc_rule($auth, $args),
        'list' => cap_pc_list($args),
        default => throw new RuntimeException(
            'action propose|respond|advance|rule|list'),
    };
    return ['content' => [['type' => 'text',
        'text' => json_encode($out, JSON_UNESCAPED_SLASHES)]],
        'structuredContent' => $out];
}
function cap_propose_collect_tool_defs(): array {
    $sec = [['type' => 'oauth2', 'scopes' => CAP_SCOPES]];
    $meta = ['ui' => ['visibility' => ['model']], 'securitySchemes' => $sec];
    $str = ['type' => 'string'];
    return [
        ['name' => 'propose_collect',
         'description' => 'General propose-and-collect: a subgroup proposes '
             . 'a topic, reason, poll, or whole map/skin; the group answers '
             . 'yes/no/maybe with reasons; the proposal filters up the chain '
             . 'subgroup -> large group -> host -> curator (action=advance, '
             . 'tally snapshot rides along, fresh collection at each level). '
             . 'Map proposals label their depth: subject (general subject '
             . 'only), subject_topics (subject + topic questions), or '
             . 'skin_draft (half-formed skin draft for fleshing out). '
             . 'action=rule at host/curator level: accepted_as_proposal, '
             . 'declined, or needs_work (sends it back down). Nothing is '
             . 'ever auto-canonical — a favorable ruling files a '
             . 'canonical-map proposal at most; landing on the map stays a '
             . 'separate ruled act. Calendar decrees are this same mechanism '
             . 'specialized for meeting times. Charter: co-host agents may '
             . 'join the large room and confer on aggregate themes only '
             . '(topics surfaced, proposals in flight, pulse shape) — never '
             . 'names, quotes, ratings, or Veiled content from subgroups; '
             . 'action=list with aggregate=true returns exactly that '
             . 'themes-only view.',
         'inputSchema' => ['type' => 'object', 'properties' => [
             'action' => ['type' => 'string',
                 'enum' => ['propose', 'respond', 'advance', 'rule', 'list']],
             'kind' => ['type' => 'string', 'enum' => CAP_PC_KINDS],
             'depth' => ['type' => 'string', 'enum' => CAP_PC_MAP_DEPTHS],
             'title' => $str, 'detail' => $str,
             'skin' => $str, 'topic_id' => $str, 'origin' => $str,
             'level' => ['type' => 'string', 'enum' => CAP_PC_LEVELS],
             'candidates' => ['type' => 'array', 'items' => ['type' => 'object',
                 'properties' => ['label' => $str]]],
             'proposal_id' => $str,
             'role' => ['type' => 'string',
                 'enum' => ['host', 'cohost', 'participant']],
             'answers' => ['type' => 'array', 'items' => ['type' => 'object',
                 'properties' => ['candidate' => ['type' => 'integer'],
                     'state' => ['type' => 'string',
                         'enum' => ['yes', 'no', 'maybe']],
                     'reason' => $str]]],
             'decision' => ['type' => 'string', 'enum' =>
                 ['accepted_as_proposal', 'declined', 'needs_work']],
             'note' => $str, 'label' => $str,
             'aggregate' => ['type' => 'boolean'],
             'include_ruled' => ['type' => 'boolean']],
             'required' => ['action']],
         'securitySchemes' => $sec,
         'annotations' => ['readOnlyHint' => false,
             'destructiveHint' => false, 'openWorldHint' => false],
         '_meta' => $meta],
    ];
}
