<?php
/* Evidence tools (Jason 2026-12-21): reason_source + topic_evidence.
   Stored reason `source` fields are evidence-CLASS labels. Citations
   come from per-skin sidecars (hosted/data/citations/<skin>.json)
   parsed from the grounding records; absent reason_id means no
   stored citation and citation stays null. Never generate one.
   Design-hypothesis/unverified reasons are never cited. */

function cap_evidence_class($label): string {
    $l = strtolower(trim((string)($label ?? '')));
    if ($l === '') return 'unlabelled';
    if (str_contains($l, 'holder-voice') || str_contains($l, 'holder_voice'))
        return 'holder_voice';
    if (str_contains($l, 'design-hypothesis') || str_contains($l, 'hypothesis'))
        return 'design_hypothesis';
    if (str_contains($l, 'context')) return 'context_only';
    if (str_contains($l, 'unverified')) return 'unverified';
    if (str_contains($l, 'thin')) return 'thin';
    if ($l === 'research' || str_contains($l, 'research'))
        return 'research_labelled';
    return 'other_label';
}

function cap_evidence_tool_defs(): array {
    $skin = ['type' => 'string', 'description' => 'Map id'];
    $ann = ['readOnlyHint' => true, 'destructiveHint' => false,
            'openWorldHint' => false];
    return [
        ['name' => 'reason_source',
         'description' => 'Evidence class + stored citation of one reason by exact reason_id, from grounding-record sidecars. Citation null means none stored — never invent one. Cite class honestly (holder voice vs design hypothesis vs context).',
         'inputSchema' => ['type' => 'object',
            'properties' => ['skin' => $skin,
                'room_binding' => ['type' => 'string'],
                'reason_id' => ['type' => 'string',
                    'description' => 'Exact R:... id']],
            'required' => ['skin', 'reason_id']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => $ann],
        ['name' => 'topic_evidence',
         'description' => 'Evidence summary for one topic: per-pole reason counts by evidence class, citation coverage, statistic presence. mode=full adds reason texts+classes+citations. Never invent a citation.',
         'inputSchema' => ['type' => 'object',
            'properties' => ['skin' => $skin,
                'room_binding' => ['type' => 'string'],
                'topic_id' => ['type' => 'string'],
                'mode' => ['type' => 'string',
                    'enum' => ['summary', 'full']]],
            'required' => ['skin', 'topic_id']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => $ann],
    ];
}

function cap_citations(string $skin): array {
    static $cache = [];
    if (isset($cache[$skin])) return $cache[$skin];
    $out = [];
    try {
        $json = read_local_or_cached(
            [__DIR__ . '/../hosted/data/citations/' . $skin . '.json'],
            'https://flex.capades.io/hosted/data/citations/' . $skin . '.json',
            'citations-' . $skin . '.json', 3600);
        $d = json_decode($json, true);
        if (is_array($d['citations'] ?? null)) $out = $d['citations'];
    } catch (Throwable $e) { $out = []; }
    return $cache[$skin] = $out;
}

function cap_evidence_pole_rows(array $topic, array $cites = []): array {
    $rows = [];
    foreach (($topic['poles'] ?? []) as $pole) {
        $key = (string)($pole['key'] ?? '');
        $res = $topic['research'][$key] ?? [];
        if (!is_array($res)) $res = [];
        $reasons = [];
        foreach (($res['reasonList'] ?? []) as $r) {
            if (!is_array($r)) continue;
            $reasons[] = [
                'id' => (string)($r['id'] ?? ''),
                'text' => (string)($r['text'] ?? ''),
                'stored_source_label' => $r['source'] ?? null,
                'evidence_class' => (($r['basis'] ?? '') === 'design hypothesis')
                    ? 'design_hypothesis'
                    : cap_evidence_class($r['source'] ?? null),
                'citation' => $cites[(string)($r['id'] ?? '')] ?? null,
            ];
        }
        $stat = isset($res['statistic']) ? (string)$res['statistic'] : null;
        $rows[] = [
            'pole_key' => $key,
            'pole_label' => (string)($pole['label'] ?? $key),
            'reasons' => $reasons,
            'statistic' => $stat,
            'has_statistic' => $stat !== null && $stat !== ''
                && stripos($stat, 'No reliable statistic') === false,
            'move' => isset($res['move']) ? (string)$res['move'] : null,
        ];
    }
    return $rows;
}


function cap_evidence_gate(string $skin, $bindingToken): void {
    if (cap_is_adult_skin($skin)) {
        cap_require_adult_room_binding($bindingToken, $skin);
    } elseif (!empty($bindingToken)) {
        $bound = cap_resolve_binding($bindingToken);
        if (!$bound || !cap_wandering_allowed($bound['room'], $skin)) {
            throw new RuntimeException(
                'vanilla law: room_binding invalid or map not allowed in this room');
        }
    }
}

function cap_evidence_call(string $name, array $args): array {
    $skin = (string)($args['skin'] ?? '');
    cap_evidence_gate($skin, $args['room_binding'] ?? null);
    if ($name === 'reason_source') {
        $rid = (string)($args['reason_id'] ?? '');
        if ($rid === '') throw new RuntimeException('reason_id required');
        foreach (collect_topics(load_skin($skin)) as $topic) {
            foreach (cap_evidence_pole_rows($topic, cap_citations($skin)) as $row) {
                foreach ($row['reasons'] as $r) {
                    if ($r['id'] !== $rid) continue;
                    $out = [
                        'skin' => $skin,
                        'topic_id' => (string)($topic['id'] ?? ''),
                        'topic_name' => (string)($topic['name'] ?? ''),
                        'pole_key' => $row['pole_key'],
                        'pole_label' => $row['pole_label'],
                        'reason' => $r,
                        'statistic' => $row['statistic'],
                        'has_statistic' => $row['has_statistic'],
                        'topic_source_pointer' => $topic['source'] ?? null,
                        'citation' => $r['citation'],
                        'note' => $r['citation']
                            ? 'Citation parsed from grounding records; class is the stored label. A context/hypothesis class is not holder research.'
                            : 'No stored citation for this reason. Do not invent one.',
                    ];
                    return ['content' => [['type' => 'text',
                        'text' => json_encode($out)]],
                        'structuredContent' => $out];
                }
            }
        }
        throw new RuntimeException('reason_id not found in skin: ' . $rid);
    }
    if ($name === 'topic_evidence') {
        $topicId = (string)($args['topic_id'] ?? '');
        $mode = (($args['mode'] ?? 'summary') === 'full') ? 'full' : 'summary';
        $topic = find_topic($skin, $topicId);
        if (!$topic) throw new RuntimeException('topic not found: ' . $topicId);
        $poles = []; $totals = [];
        foreach (cap_evidence_pole_rows($topic, cap_citations($skin)) as $row) {
            $counts = []; $cited = 0;
            foreach ($row['reasons'] as $r) {
                $c = $r['evidence_class'];
                $counts[$c] = ($counts[$c] ?? 0) + 1;
                $totals[$c] = ($totals[$c] ?? 0) + 1;
                if ($r['citation']) { $cited++; $totals['cited'] = ($totals['cited'] ?? 0) + 1; }
            }
            $p = [
                'pole_key' => $row['pole_key'],
                'pole_label' => $row['pole_label'],
                'reason_count' => count($row['reasons']), 'cited_count' => $cited,
                'by_evidence_class' => $counts,
                'has_statistic' => $row['has_statistic'],
                'statistic' => $row['statistic'],
            ];
            if ($mode === 'full') {
                $p['reasons'] = $row['reasons'];
                $p['move'] = $row['move'];
            }
            $poles[] = $p;
        }
        $out = [
            'skin' => $skin,
            'topic_id' => $topicId,
            'topic_name' => (string)($topic['name'] ?? ''),
            'question' => (string)($topic['question'] ?? ''),
            'mode' => $mode,
            'totals_by_evidence_class' => $totals,
            'poles' => $poles,
            'topic_source_pointer' => $topic['source'] ?? null,
            'note' => 'Citations parsed from grounding records; absent = none stored, never invent. Design-hypothesis/context reasons must not be presented as holder research.',
        ];
        return ['content' => [['type' => 'text',
            'text' => json_encode($out)]],
            'structuredContent' => $out];
    }
    throw new RuntimeException('unknown evidence tool: ' . $name);
}
