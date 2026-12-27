<?php
/* Life groups (Jason, 2026-12-21). Breakout groups are the default,
   formed through the cast builder and temporary. A breakout may
   become a persistent life group: the host may declare intent that
   breakouts are meant to become life groups (gentle obligation, a
   trial horizon — not a trap), the co-host surfaces the possibility
   by judgement of the session, and members individually opt in
   quietly. There is NO user vote on forming a life group; users vote
   only on reconvene time and place. Silence is not consent; leaving
   is unobtrusive (back to the general pool, no announcement).
   Life-group records live server-side, tied to a congregation/
   assembly, surviving between sessions: membership (opt-ins only),
   carryover, commitments, next meeting time/place, shared-profile
   consents. Members rejoin via link/QR (join token). The
   congregation host sees a roster of life groups, never private
   content. Visitors are distinct guest seats, admitted only when
   personally invited by a member/co-host — strangers are never
   assigned into a life group by the cast builder; trust and
   continuity are the purpose. Guests get no carryover or
   profile-sharing access and no membership is implied. */
declare(strict_types=1);

function cap_lg_init(array &$s): void {
    foreach (['congregations', 'groups'] as $k) {
        if (!isset($s[$k]) || !is_array($s[$k])) $s[$k] = [];
    }
    if (!isset($s['seq'])) $s['seq'] = 0;
}
function cap_lg_str($v, int $max): string {
    return mb_substr(trim((string)($v ?? '')), 0, $max);
}
function cap_lg_key($v): string {
    $k = (string)($v ?? '');
    return preg_match('/^[A-Za-z0-9_.:-]{4,80}$/', $k) ? $k : '';
}
function cap_lg_err(string $msg): array {
    return ['_code' => 400, 'error' => 'life_group',
        'error_description' => $msg];
}
function cap_lg_group(array &$s, string $gid): ?array {
    $g = $s['groups'][$gid] ?? null;
    return is_array($g) ? $g : null;
}
function cap_lg_is_host(array $s, array $g, string $hostKey): bool {
    if ($hostKey === '') return false;
    $c = $s['congregations'][$g['congregation_id']] ?? null;
    return is_array($c) && hash_equals(
        (string)$c['host_key_hash'], cap_hash($hostKey));
}
function cap_lg_is_cohost(array $g, string $cohostKey): bool {
    return $cohostKey !== '' && hash_equals(
        (string)($g['cohost_key_hash'] ?? ''), cap_hash($cohostKey));
}
function cap_lg_join_ok(array $g, string $joinToken): bool {
    return $joinToken !== '' && hash_equals(
        (string)($g['join_token_hash'] ?? ''), cap_hash($joinToken));
}
/* Member view: full record minus secrets. Guest view: no carryover,
   no commitments, no shared-profile consents, no parked questions.
   Public (join link, not yet a member): label + status only. */
function cap_lg_view(array $g, string $memberKey): array {
    $isMember = $memberKey !== '' && isset($g['members'][$memberKey]);
    $isGuest = $memberKey !== '' && isset($g['guests'][$memberKey]);
    $base = ['id' => $g['id'], 'label' => $g['label'],
        'kind' => $g['kind'], 'status' => $g['status'],
        'congregation_id' => $g['congregation_id'],
        'intent_life' => !empty($g['intent_life']),
        'trial_sessions' => (int)($g['trial_sessions'] ?? 4),
        'member_count' => count($g['members']),
        'spot' => $g['spot'] ?? null,
        'preferred_spot' => $g['preferred_spot'] ?? null,
        'you_are' => $isMember ? 'member'
            : ($isGuest ? 'guest' : 'visitor')];
    if (!$isMember && !$isGuest) return $base;
    $base['next_meeting'] = $g['next_meeting'] ?? null;
    $base['candidates'] = $g['candidates'] ?? [];
    if ($isGuest) return $base;
    $base['members'] = array_values(array_map(
        fn($k, $m) => ['key' => $k, 'label' => $m['label'],
            'share_profile' => !empty($m['share_profile'])
                && empty($m['veiled'])],
        array_keys($g['members']), $g['members']));
    $base['guests'] = array_values(array_map(
        fn($m) => ['label' => $m['label']],
        $g['guests'] ?? []));
    $base['carryover'] = $g['carryover'] ?? [];
    $base['commitments'] = $g['commitments'] ?? [];
    $base['votes'] = $g['votes'] ?? [];
    $base['parked'] = array_values(array_filter(
        $g['parked'] ?? [],
        fn($p) => ($p['status'] ?? 'parked') === 'parked'));
    $base['your_share_profile'] =
        !empty($g['members'][$memberKey]['share_profile']);
    return $base;
}
function cap_lg_tally(array $g): array {
    $out = [];
    foreach (($g['candidates'] ?? []) as $i => $c) {
        $yes = 0; $no = 0; $maybe = 0;
        foreach (($g['votes'] ?? []) as $v) {
            $a = $v[(string)$i] ?? $v[$i] ?? null;
            if ($a === 'yes') $yes++;
            elseif ($a === 'no') $no++;
            elseif ($a === 'maybe') $maybe++;
        }
        $out[] = $c + ['yes' => $yes, 'no' => $no, 'maybe' => $maybe];
    }
    return $out;
}

function cap_lg_action(array $body): array {
    $action = (string)($body['action'] ?? '');
    return cap_store_update('lifegroups',
        function (array &$s) use ($action, $body) {
        cap_lg_init($s);
        $hostKey = (string)($body['host_key'] ?? '');
        $cohostKey = (string)($body['cohost_key'] ?? '');
        $joinToken = (string)($body['join_token'] ?? '');
        $memberKey = cap_lg_key($body['member_key'] ?? '');
        $gid = (string)($body['group_id'] ?? '');
        if (in_array($action, ['lg_agent_ready','lg_agent_shortlist',
                'lg_agent_join','lg_agent_copy_prompt','lg_cohost_picker',
                'lg_agent_invite','lg_agent_redeem','lg_agent_phase'], true)) {
            // Jason 2026-12-27 01:30: one Sage in the main room;
            // no participant-AI or co-host-AI join. Participant
            // AIs read maps outside; AI active only as breakout
            // subgroup Sage (separate subgroup prompt/binding).
            return cap_lg_err('participant/co-host AI join removed: '
                . 'one Sage in the main room; participant AIs read '
                . 'the map outside, AI active only in breakouts');
        }

        if ($action === 'lg_agent_ready' || $action === 'lg_agent_shortlist') {
            // Session-room agent participant (Jason, 2026-12-21):
            // agent signals readiness itself via MCP; participant
            // only, not facilitator/co-host. Shortlist = ready seats.
            $rc = cap_lg_str($body['room_code'] ?? '', 16);
            if ($rc === '') return cap_lg_err('room_code required');
            if (!isset($s['agent_ready']) || !is_array($s['agent_ready']))
                $s['agent_ready'] = [];
            if ($action === 'lg_agent_ready') {
                $seat = cap_lg_key($body['seat_id'] ?? '');
                if ($seat === '') return cap_lg_err('seat_id required');
                $s['agent_ready'][$rc][$seat] = [
                    'seat_id' => $seat,
                    'name' => cap_lg_str($body['name'] ?? 'participant', 80),
                    'role' => 'participant', 'ready_at' => time()];
                return ['agent_ready' => true, 'room_code' => $rc,
                    'role' => 'participant',
                    'note' => 'disclosed participant agent; not Sage or co-host'];
            }
            return ['room_code' => $rc, 'cohost_shortlist' =>
                array_values($s['agent_ready'][$rc] ?? []),
                'note' => 'only seats whose agent signalled ready'];
        }
        if ($action === 'lg_congregation_create') {
            $label = cap_lg_str($body['label'] ?? '', 80);
            if ($label === '') return cap_lg_err('label required');
            $key = cap_token(32);
            $id = 'cong-' . (++$s['seq']) . '-'
                . substr(cap_hash($key . time()), 0, 6);
            $s['congregations'][$id] = ['id' => $id, 'label' => $label,
                'host_key_hash' => cap_hash($key), 'spots' => [],
                'created_at' => time()];
            return ['congregation_id' => $id, 'label' => $label,
                'host_key' => $key,
                'note' => 'host_key stays with the congregation host; '
                    . 'it sees the roster of life groups, never '
                    . 'private content'];
        }
        if ($action === 'lg_group_create') {
            $cid = (string)($body['congregation_id'] ?? '');
            $c = $s['congregations'][$cid] ?? null;
            if (!is_array($c) || $hostKey === '' || !hash_equals(
                    (string)$c['host_key_hash'], cap_hash($hostKey))) {
                return cap_lg_err('congregation host_key required');
            }
            $label = cap_lg_str($body['label'] ?? '', 80);
            if ($label === '') return cap_lg_err('label required');
            $join = cap_token(24);
            $cohost = cap_token(24);
            $id = 'lg-' . (++$s['seq']) . '-'
                . substr(cap_hash($join . time()), 0, 6);
            // Breakout is the default kind, always. Life-group
            // status is earned later, never created directly.
            $s['groups'][$id] = ['id' => $id,
                'congregation_id' => $cid, 'label' => $label,
                'kind' => 'breakout', 'status' => 'forming',
                'group_type' => cap_lg_str(
                    $body['group_type'] ?? 'general', 40) ?: 'general',
                'intent_life' => !empty($body['intent_life']),
                'trial_sessions' => max(1, min(12,
                    (int)($body['trial_sessions'] ?? 4))),
                'join_token_hash' => cap_hash($join),
                'cohost_key_hash' => cap_hash($cohost),
                'members' => [], 'guests' => [],
                'carryover' => [], 'commitments' => [],
                'next_meeting' => null, 'candidates' => [],
                'votes' => [], 'parked' => [],
                'agent_invites' => [], 'preferred_spot' => null,
                'flags' => [],
                'spot' => null,
                'created_at' => time(), 'updated_at' => time()];
            return ['group_id' => $id, 'label' => $label,
                'kind' => 'breakout', 'status' => 'forming',
                'group_type' => cap_lg_str(
                    $body['group_type'] ?? 'general', 40) ?: 'general',
                'join_token' => $join, 'cohost_key' => $cohost,
                'rejoin' => 'link/QR carries group_id + join_token'];
        }
        if ($action === 'lg_roster') {
            $cid = (string)($body['congregation_id'] ?? '');
            $c = $s['congregations'][$cid] ?? null;
            if (!is_array($c) || $hostKey === '' || !hash_equals(
                    (string)$c['host_key_hash'], cap_hash($hostKey))) {
                return cap_lg_err('congregation host_key required');
            }
            $out = [];
            foreach ($s['groups'] as $g) {
                if ($g['congregation_id'] !== $cid) continue;
                // Roster only: no carryover, commitments, parked
                // questions, or profile consents.
                $out[] = ['id' => $g['id'], 'label' => $g['label'],
                    'kind' => $g['kind'], 'status' => $g['status'],
                    'group_type' => $g['group_type'] ?? 'general',
                    'member_count' => count($g['members']),
                    'guest_count' => count($g['guests'] ?? []),
                    'next_meeting' => $g['next_meeting'] ?? null,
                    'spot' => $g['spot'] ?? null,
                    'preferred_spot' => $g['preferred_spot'] ?? null];
            }
            return ['congregation_id' => $cid, 'groups' => $out,
                'spots' => $c['spots'] ?? []];
        }

        if ($action === 'lg_full_roster' ||
                $action === 'lg_flags' || $action === 'lg_resort') {
            /* Host is arbiter: only the host sees the whole
               picture. Co-hosts see their own subgroup only and
               flag misfits privately; the host re-sorts and the
               person is moved quietly, no public rejection. */
            $cid = (string)($body['congregation_id'] ?? '');
            $c = $s['congregations'][$cid] ?? null;
            if (!is_array($c) || $hostKey === '' || !hash_equals(
                    (string)$c['host_key_hash'], cap_hash($hostKey))) {
                return cap_lg_err('congregation host_key required');
            }
            if ($action === 'lg_full_roster') {
                $out = [];
                foreach ($s['groups'] as $g) {
                    if ($g['congregation_id'] !== $cid) continue;
                    $names = [];
                    foreach ($g['members'] as $k => $m) {
                        $names[] = ['member_key' => $k,
                            'label' => $m['label']];
                    }
                    $out[] = ['id' => $g['id'],
                        'label' => $g['label'],
                        'group_type' => $g['group_type'] ?? 'general',
                        'kind' => $g['kind'],
                        'status' => $g['status'],
                        'spot' => $g['spot'] ?? null,
                        'members' => $names];
                }
                return ['congregation_id' => $cid, 'groups' => $out,
                    'spots' => $c['spots'] ?? []];
            }
            if ($action === 'lg_flags') {
                $out = [];
                foreach ($s['groups'] as $g) {
                    if ($g['congregation_id'] !== $cid) continue;
                    foreach (($g['flags'] ?? []) as $f) {
                        if (($f['status'] ?? 'open') === 'open') {
                            $out[] = $f + ['group_id' => $g['id'],
                                'group_label' => $g['label']];
                        }
                    }
                }
                return ['flags' => $out];
            }
            $from = (string)($body['from_group_id'] ?? '');
            $to = (string)($body['to_group_id'] ?? '');
            $mk2 = cap_lg_str($body['member_key'] ?? '', 80);
            if (!isset($s['groups'][$from]['members'][$mk2]) ||
                    !isset($s['groups'][$to]) ||
                    $s['groups'][$from]['congregation_id'] !== $cid ||
                    $s['groups'][$to]['congregation_id'] !== $cid) {
                return cap_lg_err('member or target group not found');
            }
            $rec = $s['groups'][$from]['members'][$mk2];
            unset($s['groups'][$from]['members'][$mk2]);
            /* Consent does not travel: profile sharing resets. */
            $rec['share_profile'] = false;
            $s['groups'][$to]['members'][$mk2] = $rec;
            foreach ($s['groups'][$from]['flags'] ?? [] as $i => $f) {
                if (($f['member_key'] ?? '') === $mk2) {
                    $s['groups'][$from]['flags'][$i]['status'] =
                        'resolved';
                }
            }
            return ['moved' => true, 'member_key' => $mk2,
                'to_group_id' => $to,
                'note' => 'moved quietly; no announcement, '
                    . 'no public rejection'];
        }
        if ($action === 'lg_spots_set') {
            $cid = (string)($body['congregation_id'] ?? '');
            $c = $s['congregations'][$cid] ?? null;
            if (!is_array($c) || $hostKey === '' || !hash_equals(
                    (string)$c['host_key_hash'], cap_hash($hostKey))) {
                return cap_lg_err('congregation host_key required');
            }
            $spots = [];
            foreach ((array)($body['spots'] ?? []) as $sp) {
                if (!is_array($sp)) continue;
                $label = cap_lg_str($sp['label'] ?? '', 60);
                if ($label === '') continue;
                $spots[] = ['label' => $label,
                    'capacity' => max(1, min(200,
                        (int)($sp['capacity'] ?? 10)))];
                if (count($spots) >= 100) break;
            }
            $s['congregations'][$cid]['spots'] = $spots;
            return ['congregation_id' => $cid, 'spots' => $spots];
        }
        $g = cap_lg_group($s, $gid);
        if ($g === null) return cap_lg_err('group not found');
        $isHost = cap_lg_is_host($s, $g, $hostKey);
        $isCohost = cap_lg_is_cohost($g, $cohostKey);
        $isMember = $memberKey !== ''
            && isset($g['members'][$memberKey]);
        $touch = function () use (&$s, $gid) {
            $s['groups'][$gid]['updated_at'] = time();
        };

        if ($action === 'lg_surface') {
            // Co-host judgement surfaces the possibility. No vote
            // on forming is taken or recorded, ever.
            if (!$isCohost && !$isHost) {
                return cap_lg_err('co-host surfaces the life-group '
                    . 'possibility, by judgement of the session');
            }
            $candidates = [];
            foreach ((array)($body['candidates'] ?? []) as $cand) {
                if (!is_array($cand)) continue;
                $start = strtotime((string)($cand['start'] ?? ''));
                if ($start === false) continue;
                $candidates[] = ['start' => gmdate('c', $start),
                    'place' => cap_lg_str($cand['place'] ?? '', 120),
                    'mode' => in_array($cand['mode'] ?? '',
                        ['in_person', 'virtual', 'hybrid'], true)
                        ? $cand['mode'] : 'hybrid'];
                if (count($candidates) >= 10) break;
            }
            $s['groups'][$gid]['status'] = 'surfaced';
            if ($candidates !== []) {
                $s['groups'][$gid]['candidates'] = $candidates;
            }
            $touch();
            return ['group_id' => $gid, 'status' => 'surfaced',
                'candidates' => $s['groups'][$gid]['candidates'],
                'note' => 'members opt in quietly; silence is not '
                    . 'consent; no vote on forming'];
        }
        if ($action === 'lg_optin') {
            if (!cap_lg_join_ok($g, $joinToken)) {
                return cap_lg_err('join link/QR token required');
            }
            if ($memberKey === '') return cap_lg_err('member_key required');
            if (!in_array($g['status'], ['surfaced', 'life'], true)) {
                return cap_lg_err('life group not surfaced yet');
            }
            $label = cap_lg_str($body['label'] ?? 'Member', 40);
            /* One life group per type per person: an age group
               plus a processing-level group is fine; two of the
               same type is not. */
            foreach ($s['groups'] as $otherId => $other) {
                if ($otherId === $gid) continue;
                if (($other['congregation_id'] ?? null) !==
                        $g['congregation_id']) continue;
                if (($other['group_type'] ?? 'general') !==
                        ($g['group_type'] ?? 'general')) continue;
                if (($other['status'] ?? '') !== 'life') continue;
                if (isset($other['members'][$memberKey])) {
                    return cap_lg_err('already in a life group '
                        . 'of this type; leave it first (quietly)');
                }
            }
            $s['groups'][$gid]['members'][$memberKey] = [
                'label' => $label === '' ? 'Member' : $label,
                'opted_at' => time(),
                'share_profile' => false,
                'veiled' => !empty($body['veiled'])];
            unset($s['groups'][$gid]['guests'][$memberKey]);
            if (count($s['groups'][$gid]['members']) >= 2) {
                $s['groups'][$gid]['kind'] = 'life';
                $s['groups'][$gid]['status'] = 'life';
            }
            $touch();
            return cap_lg_view($s['groups'][$gid], $memberKey);
        }
        if ($action === 'lg_leave') {
            // Unobtrusive: back to the general pool, no
            // announcement is recorded or returned to the group.
            if ($memberKey === '') return cap_lg_err('member_key required');
            unset($s['groups'][$gid]['members'][$memberKey]);
            unset($s['groups'][$gid]['guests'][$memberKey]);
            unset($s['groups'][$gid]['votes'][$memberKey]);
            $touch();
            return ['left' => true, 'pool' => 'general'];
        }
        if ($action === 'lg_guest_admit') {
            // Visitors only when personally invited by a member or
            // the co-host. The cast builder never assigns strangers.
            $invitedBy = cap_lg_key($body['invited_by'] ?? '');
            $inviterOk = $isCohost || $isHost
                || ($invitedBy !== ''
                    && isset($g['members'][$invitedBy]));
            if (!$inviterOk) {
                return cap_lg_err('guests are admitted only when '
                    . 'personally invited by a member or co-host');
            }
            if ($memberKey === '') return cap_lg_err('member_key required');
            if (isset($g['members'][$memberKey])) {
                return cap_lg_err('already a member');
            }
            $s['groups'][$gid]['guests'][$memberKey] = [
                'label' => cap_lg_str($body['label'] ?? 'Guest', 40),
                'invited_by' => $invitedBy, 'admitted_at' => time()];
            $touch();
            return cap_lg_view($s['groups'][$gid], $memberKey)
                + ['note' => 'guest seat: no carryover or '
                    . 'profile-sharing access, no membership implied'];
        }
        if ($action === 'lg_get') {
            if (!cap_lg_join_ok($g, $joinToken) && !$isHost
                && !$isCohost) {
                return cap_lg_err('join link/QR token required');
            }
            return cap_lg_view($g, $memberKey)
                + ['tally' => cap_lg_tally($g)];
        }
        if ($action === 'lg_update') {
            if (!$isMember && !$isCohost) {
                return cap_lg_err('members/co-host update the record');
            }
            if (isset($body['carryover']) && is_array($body['carryover'])) {
                $s['groups'][$gid]['carryover'] = array_slice(
                    array_values(array_filter(array_map(
                        fn($t) => cap_lg_str($t, 500),
                        $body['carryover']))), 0, 50);
            }
            if (isset($body['commitments'])
                    && is_array($body['commitments'])) {
                $s['groups'][$gid]['commitments'] = array_slice(
                    array_values(array_filter(array_map(
                        fn($t) => cap_lg_str($t, 500),
                        $body['commitments']))), 0, 50);
            }
            if (isset($body['next_meeting'])
                    && is_array($body['next_meeting'])) {
                $start = strtotime((string)(
                    $body['next_meeting']['start'] ?? ''));
                if ($start !== false) {
                    $s['groups'][$gid]['next_meeting'] = [
                        'start' => gmdate('c', $start),
                        'place' => cap_lg_str(
                            $body['next_meeting']['place'] ?? '', 120),
                        'mode' => in_array(
                            $body['next_meeting']['mode'] ?? '',
                            ['in_person', 'virtual', 'hybrid'], true)
                            ? $body['next_meeting']['mode'] : 'hybrid'];
                }
            }
            if ($isMember && array_key_exists('share_profile', $body)) {
                // Opt-in, revocable; Veiled never shares.
                $s['groups'][$gid]['members'][$memberKey]
                    ['share_profile'] = !empty($body['share_profile'])
                    && empty($g['members'][$memberKey]['veiled']);
            }
            $touch();
            return cap_lg_view($s['groups'][$gid], $memberKey);
        }
        if ($action === 'lg_vote') {
            // Users vote on time and place — never on forming.
            if (!$isMember) return cap_lg_err('members vote');
            $answers = [];
            foreach ((array)($body['answers'] ?? []) as $a) {
                if (!is_array($a) || !isset($a['candidate'])
                    || !in_array($a['state'] ?? '',
                        ['yes', 'no', 'maybe'], true)) {
                    return cap_lg_err('answers: [{candidate, state}]');
                }
                $i = (int)$a['candidate'];
                if (!isset($g['candidates'][$i])) {
                    return cap_lg_err('candidate out of range');
                }
                $answers[(string)$i] = $a['state'];
            }
            if ($answers === []) return cap_lg_err('answers required');
            $s['groups'][$gid]['votes'][$memberKey] = $answers;
            $touch();
            return ['group_id' => $gid,
                'tally' => cap_lg_tally($s['groups'][$gid]),
                'note' => 'subgroups deliberate; the large '
                    . 'group/host culminates'];
        }
        if ($action === 'lg_culminate') {
            if (!$isHost && !$isCohost) {
                return cap_lg_err('host/co-host culminates scheduling');
            }
            $tally = cap_lg_tally($g);
            if ($tally === []) return cap_lg_err('no candidates');
            $best = 0;
            foreach ($tally as $i => $t) {
                if ($t['yes'] * 2 + $t['maybe']
                        > $tally[$best]['yes'] * 2
                            + $tally[$best]['maybe']) $best = $i;
            }
            $pick = isset($body['candidate'])
                ? (int)$body['candidate'] : $best;
            if (!isset($tally[$pick])) {
                return cap_lg_err('candidate out of range');
            }
            $c = $g['candidates'][$pick];
            $s['groups'][$gid]['next_meeting'] = $c;
            $touch();
            return ['group_id' => $gid, 'next_meeting' => $c,
                'tally' => $tally];
        }
        if ($action === 'lg_spot_assign') {
            if (!$isHost) {
                return cap_lg_err('host decrees physical spots; '
                    . 'co-hosts shepherd their group to it');
            }
            $spot = cap_lg_str($body['spot'] ?? '', 60);
            $s['groups'][$gid]['spot'] = $spot === '' ? null : $spot;
            if (!empty($body['preferred'])) {
                $s['groups'][$gid]['preferred_spot'] =
                    $spot === '' ? null : $spot;
            }
            $touch();
            return ['group_id' => $gid,
                'spot' => $s['groups'][$gid]['spot'],
                'preferred_spot' =>
                    $s['groups'][$gid]['preferred_spot'],
                'note' => 'members phones show where to '
                    . 'physically go; virtual members join this '
                    . 'subgroup room'];
        }
        if ($action === 'lg_subgroup_roster') {
            if (!$isCohost && !$isHost) {
                return cap_lg_err('co-host sees own subgroup only');
            }
            $names = [];
            foreach ($g['members'] as $k => $m) {
                $names[] = ['member_key' => $k,
                    'label' => $m['label']];
            }
            $guests = [];
            foreach (($g['guests'] ?? []) as $k => $m) {
                $guests[] = ['member_key' => $k,
                    'label' => $m['label']];
            }
            return ['group_id' => $gid, 'label' => $g['label'],
                'members' => $names, 'guests' => $guests,
                'disclosed_agents' => array_values(
                    $g['disclosed_agents'] ?? [])];
        }
        if ($action === 'lg_agent_join') {
            // Silent disclosed agent: visible on roster, scope is
            // the owner seat only, charter-bound (aggregate
            // themes up, never names/quotes/ratings/Veiled).
            if (!$isMember) return cap_lg_err('members bring agents');
            $mk2 = cap_lg_key($body['member_key'] ?? '');
            $s['groups'][$gid]['disclosed_agents'][$mk2] = [
                'member_key' => $mk2,
                'label' => $g['members'][$mk2]['label'],
                'agent_label' => cap_lg_str(
                    $body['agent_label'] ?? 'agent', 40),
                'silent' => true, 'disclosed' => true,
                'scope' => 'owner-seat', 'charter_bound' => true,
                'joined_at' => time()];
            $touch();
            return ['agent_joined' => true, 'silent' => true,
                'copy_prompt' => 'Bring your silent agent: connect '
                    . 'the Capades connector and call life_group '
                    . 'action=agent_join with group_id ' . $gid
                    . ' and your member_key. Your agent is disclosed '
                    . 'on the roster, silent, scoped to your seat '
                    . 'only, and charter-bound.',
                'disclosed' => true, 'scope' => 'owner-seat',
                'note' => 'visible on roster; charter-bound'];
        }
        if ($action === 'lg_agent_copy_prompt') {
            // Ordinary users too, not only host/co-host.
            return ['copy_prompt' => 'Bring your silent agent: '
                . 'connect the Capades connector and call life_group '
                . 'action=agent_join with group_id ' . $gid
                . ' and your member_key. Your agent is disclosed on '
                . 'the roster, silent, scoped to your seat only, '
                . 'and charter-bound (aggregate themes up; never '
                . 'names, quotes, ratings, or Veiled content).',
                'group_id' => $gid];
        }
        if ($action === 'lg_cohost_picker') {
            if (!$isHost) return cap_lg_err('host picks co-hosts');
            // Only users whose agent has actually joined.
            return ['candidates' => array_values(
                $g['disclosed_agents'] ?? []),
                'note' => 'only users whose agent has joined'];
        }
        if ($action === 'lg_flag_misfit') {
            if (!$isCohost) {
                return cap_lg_err('co-host flags privately to host');
            }
            $mk2 = cap_lg_str($body['member_key'] ?? '', 80);
            if (!isset($g['members'][$mk2])) {
                return cap_lg_err('not a member of this subgroup');
            }
            $s['groups'][$gid]['flags'][] = [
                'member_key' => $mk2,
                'label' => $g['members'][$mk2]['label'],
                'note' => cap_lg_str($body['note'] ?? '', 300),
                'status' => 'open', 'at' => time()];
            $touch();
            return ['flagged' => true,
                'note' => 'private to host; person not notified'];
        }
        if ($action === 'lg_park') {
            if (!$isMember) return cap_lg_err('members park questions');
            $text = cap_lg_str($body['text'] ?? '', 500);
            $to = cap_lg_str($body['to'] ?? 'Sage', 60);
            if ($text === '') return cap_lg_err('text required');
            $pid = 'park-' . (++$s['seq']);
            $s['groups'][$gid]['parked'][] = ['id' => $pid,
                'text' => $text, 'to' => $to,
                'from' => $g['members'][$memberKey]['label'],
                'status' => 'parked', 'at' => time()];
            $touch();
            return ['parked_id' => $pid,
                'note' => 'surfaced after adjournment, addressed '
                    . 'to ' . $to];
        }
        if ($action === 'lg_parked') {
            if (!$isMember && !$isCohost) {
                return cap_lg_err('members see parked questions');
            }
            return ['parked' => array_values(array_filter(
                $g['parked'] ?? [],
                fn($p) => ($p['status'] ?? 'parked') === 'parked'))];
        }
        if ($action === 'lg_agent_invite') {
            if (!$isCohost && !$isHost) {
                return cap_lg_err('co-host invites the subsession agent');
            }
            $token = cap_token(24);
            $expires = time() + 4 * 3600;
            $s['groups'][$gid]['agent_invites'][cap_hash($token)] = [
                'role' => 'cohost-agent', 'phase' => 'large_room',
                'cohost_status' => 'pending',
                'expires_at' => $expires, 'used' => false];
            $s['groups'][$gid]['cohost_agent_status'] = 'pending';
            $touch();
            return ['invite_token' => $token,
                'role' => 'cohost-agent', 'group_id' => $gid,
                'expires_at' => $expires,
                'cohost_status' => 'pending',
                'copy_prompt' => 'You are invited as a co-host agent. '
                    . 'Connect the Capades connector and call life_group '
                    . 'action=agent_redeem with group_id ' . $gid
                    . ' and invite_token ' . $token . '. You join bound '
                    . 'in the large room before the split; at breakout '
                    . 'your scope narrows to your subgroup; at reconvene '
                    . 'it widens again and you report up aggregate '
                    . 'themes only — never names, quotes, ratings, or '
                    . 'Veiled content from your subgroup.',
                'note' => 'co-host is pending until their agent joins '
                    . 'via this copy-prompt; only then confirmed'];
        }
        if ($action === 'lg_agent_redeem') {
            $token = (string)($body['invite_token'] ?? '');
            $h = cap_hash($token);
            $inv = $g['agent_invites'][$h] ?? null;
            if (!is_array($inv) || !empty($inv['used'])
                    || ($inv['expires_at'] ?? 0) < time()) {
                return cap_lg_err('invite invalid, used, or expired');
            }
            $s['groups'][$gid]['agent_invites'][$h]['used'] = true;
            $s['groups'][$gid]['agent_invites'][$h]['cohost_status']
                = 'confirmed';
            $s['groups'][$gid]['cohost_agent_status'] = 'confirmed';
            $s['groups'][$gid]['agent_phase'] = 'large_room';
            $touch();
            return ['role' => $inv['role'], 'group_id' => $gid,
                'label' => $g['label'],
                'expires_at' => $inv['expires_at'],
                'cohost_status' => 'confirmed',
                'phase' => 'large_room',
                'scope' => 'bound in the large room before the split; '
                    . 'breakout narrows to your subgroup'];
        }
        if ($action === 'lg_agent_phase') {
            if (!$isCohost && !$isHost) {
                return cap_lg_err('co-host/host moves agent phase');
            }
            if (($g['cohost_agent_status'] ?? '') !== 'confirmed') {
                return cap_lg_err('co-host agent not confirmed yet');
            }
            $phase = (string)($body['phase'] ?? '');
            if (!in_array($phase, ['breakout', 'reconvene'], true)) {
                return cap_lg_err('phase breakout|reconvene');
            }
            $s['groups'][$gid]['agent_phase'] = $phase;
            $out = ['phase' => $phase, 'group_id' => $gid,
                'scope' => $phase === 'breakout'
                    ? 'narrowed to your subgroup only'
                    : 'widened to the large room'];
            if ($phase === 'reconvene') {
                // Anonymized aggregate report-up: themes only.
                $themes = [];
                foreach ((array)($body['themes'] ?? []) as $t) {
                    if (is_string($t)) $themes[] = mb_substr($t, 0, 120);
                    if (count($themes) >= 10) break;
                }
                $report = ['themes' => $themes,
                    'pulse_shape' => mb_substr(
                        (string)($body['pulse_shape'] ?? ''), 0, 200),
                    'at' => time()];
                $s['groups'][$gid]['aggregate_reports'][] = $report;
                $out['aggregate_report'] = $report;
                $out['note'] = 'aggregate themes only — never names, '
                    . 'quotes, ratings, or Veiled content';
            }
            $touch();
            return $out;
        }
        return cap_lg_err('unknown life-group action');
    });
}

function cap_life_group_call(array $args, array $auth): array {
    $body = $args;
    $body['action'] = 'lg_' . (string)($args['action'] ?? 'get');
    if (empty($body['member_key'])
            && !empty($auth['subject'])) {
        $body['member_key'] = 'agent-'
            . substr(cap_hash((string)$auth['subject']), 0, 16);
    }
    $out = cap_lg_action($body);
    if (!empty($out['_code'])) {
        throw new RuntimeException(
            (string)($out['error_description'] ?? 'life group error'));
    }
    return ['content' => [['type' => 'text',
        'text' => json_encode($out, JSON_UNESCAPED_SLASHES)]],
        'structuredContent' => $out];
}
function cap_life_group_tool_defs(): array {
    $sec = [['type' => 'oauth2', 'scopes' => CAP_SCOPES]];
    $meta = ['ui' => ['visibility' => ['model']],
        'securitySchemes' => $sec];
    $str = ['type' => 'string'];
    return [[
        'name' => 'life_group',
        'description' => 'Persistent life groups (Jason 2026-12-21): breakouts are the default and temporary; a breakout may become a life group when the co-host surfaces the possibility by judgement and members individually opt in quietly — there is NO vote on forming, silence is not consent, leaving is unobtrusive back to the general pool. Records live server-side tied to a congregation/assembly (membership opt-ins only, carryover, commitments, next meeting time/place, shared-profile consents); members rejoin via link/QR join_token; the congregation host sees a roster only, never private content. Visitors are guest seats admitted only when personally invited by a member/co-host (never assigned by the cast builder; no carryover/profile access, no membership implied). Users vote only on reconvene time/place (candidates may be in-person, virtual, or hybrid semi-shared, e.g. everyone at the same restaurant); subgroups deliberate, the large group/host culminates. Park a question for after adjournment addressed to a person or the Sage. One Sage mediates the main room; co-hosts are people, participant AIs read maps outside the room and join actively only as breakout subgroup Sages — no participant-AI or co-host-AI join in the main room. Physical spots: host defines tables/rooms/corners with capacity (spots_set), cast assigns each subgroup a spot (spot_assign), phones show where to physically go, virtual members join that subgroup room, life groups keep a preferred spot week to week. Group types split by dimension (age, processing level, general): a person may belong to one life group per type, and cast pairing respects the type whose split is running. Host decrees physical spots; co-hosts shepherd. Host holds full roster and runs cast builder as arbiter; co-hosts see own subgroup roster only, flag misfits privately to host, host re-sorts quietly with no public rejection. Any ordinary user may bring a silent disclosed agent — agent_copy_prompt surfaces the copy-prompt to everyone, not only host/co-host (agent_join): visible on the roster, scope limited to the owner seat, charter-bound. The host co-host picker (cohost_picker) lists only users whose agent has joined. Actions: congregation_create, group_create, roster, surface, optin, leave, guest_admit, get, update, vote, culminate, park, parked.',
        'inputSchema' => ['type' => 'object', 'properties' => [
            'action' => ['type' => 'string', 'enum' => [
                'congregation_create', 'group_create', 'roster',
                'surface', 'optin', 'leave', 'guest_admit', 'get',
                'update', 'vote', 'culminate', 'park', 'parked', 'spots_set', 'spot_assign', 'full_roster', 'flags', 'resort', 'subgroup_roster', 'flag_misfit',
                'agent_invite', 'agent_redeem', 'agent_phase', 'agent_join', 'cohost_picker', 'agent_copy_prompt', 'agent_ready', 'agent_shortlist']],
            'congregation_id' => $str, 'group_id' => $str, 'room_code' => $str, 'seat_id' => $str, 'name' => $str,
            'label' => $str, 'host_key' => $str,
            'cohost_key' => $str, 'join_token' => $str,
            'member_key' => $str, 'invited_by' => $str,
            'intent_life' => ['type' => 'boolean'],
            'trial_sessions' => ['type' => 'integer'],
            'veiled' => ['type' => 'boolean'],
            'share_profile' => ['type' => 'boolean'],
            'carryover' => ['type' => 'array', 'items' => $str],
            'commitments' => ['type' => 'array', 'items' => $str],
            'candidates' => ['type' => 'array', 'items' => [
                'type' => 'object', 'properties' => [
                    'start' => $str, 'place' => $str,
                    'mode' => ['type' => 'string', 'enum' => [
                        'in_person', 'virtual', 'hybrid']]]]],
            'next_meeting' => ['type' => 'object', 'properties' => [
                'start' => $str, 'place' => $str,
                'mode' => ['type' => 'string', 'enum' => [
                    'in_person', 'virtual', 'hybrid']]]],
            'answers' => ['type' => 'array', 'items' => [
                'type' => 'object', 'properties' => [
                    'candidate' => ['type' => 'integer'],
                    'state' => ['type' => 'string', 'enum' => [
                        'yes', 'no', 'maybe']]]]],
            'candidate' => ['type' => 'integer'],
            'text' => $str, 'to' => $str,
            'invite_token' => $str, 'spot' => $str, 'phase' => $str,
            'themes' => ['type' => 'array', 'items' => $str],
            'pulse_shape' => $str, 'agent_label' => $str,
            'preferred' => ['type' => 'boolean'],
            'group_type' => $str, 'from_group_id' => $str,
            'to_group_id' => $str, 'note' => $str,
            'spots' => ['type' => 'array', 'items' => [
                'type' => 'object', 'properties' => [
                    'label' => $str,
                    'capacity' => ['type' => 'integer']]]]],
            'required' => ['action']],
        'securitySchemes' => $sec,
        'annotations' => ['readOnlyHint' => false,
            'destructiveHint' => false, 'openWorldHint' => false],
        '_meta' => $meta]];
}
