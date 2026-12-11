#!/usr/bin/env python3
"""Quest long-tail experiment — taxonomy builder.

Merges the canonical Quest inventory (control) with the cluster research
JSONs into a schema-compatible experimental taxonomy.

Rules:
- Canonical reasons are preserved verbatim (id, text, source). Never edited.
- Added reasons get traceable IDs: R:<topicId>:<blockKey>#LT<n>, n per block.
- Added reasons carry provenance: status (documented|hypothesis), direction,
  sources (URLs), note. Canonical readers that only use id/text/source see
  them as ordinary reasonList entries.
- A block's research_text / statistic / move are carried over verbatim.
- Near-duplicate new reasons (normalised text) inside a block are dropped
  and reported; the first occurrence wins.
- Usage: python3 build-experimental-taxonomy.py
  Reads:  docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-canonical-inventory.json
          ~/workspace/scratch/quest-long-tail-research/cluster-{a..h}.json
  Writes: docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-experimental-taxonomy.json
          docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-coverage-summary.json
"""
import json, re, sys
from pathlib import Path

WT = Path('/home/hatch/workspace/scratch/quest-long-tail-wt')
SCRATCH = Path('/home/hatch/workspace/scratch/quest-long-tail-research')
INV = WT / 'docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-canonical-inventory.json'
OUT = WT / 'docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-experimental-taxonomy.json'
SUMMARY = WT / 'docs/collaboration/RESEARCH/2026-12-11-quest-long-tail-coverage-summary.json'

def norm(s):
    return re.sub(r'[^a-z0-9]+', ' ', (s or '').lower()).strip()

def main():
    inv = json.load(open(INV))
    clusters = {}
    for letter in 'abcdefgh':
        p = SCRATCH / f'cluster-{letter}.json'
        if not p.exists():
            print(f'MISSING cluster file: {p}', file=sys.stderr)
            continue
        clusters[letter] = json.load(open(p))
    # index new reasons by (topic_id, block_key)
    new_by_block = {}
    for letter, cj in clusters.items():
        for b in cj.get('blocks', []):
            key = (b['topic_id'], b['block_key'])
            new_by_block.setdefault(key, []).extend(b.get('new_reasons', []))
    out = {
        'experiment': 'quest-long-tail',
        'skin': inv['skin'],
        'name': inv['name'],
        'base': inv['source'],
        'id_scheme_added': 'R:<topicId>:<blockKey>#LT<n> — traceable long-tail additions; canonical numeric sequence untouched',
        'topics': [],
    }
    stats = {'blocks_total': 0, 'blocks_with_additions': 0, 'blocks_empty': [],
             'added_total': 0, 'added_documented': 0, 'added_hypothesis': 0,
             'dropped_near_duplicates': [], 'per_cluster': {}}
    for letter, cj in clusters.items():
        c = {'blocks': 0, 'added': 0, 'documented': 0, 'hypothesis': 0}
        stats['per_cluster'][cj.get('cluster', letter)] = c
        for b in cj.get('blocks', []):
            c['blocks'] += 1
            c['added'] += len(b.get('new_reasons', []))
            c['documented'] += sum(1 for r in b.get('new_reasons', []) if r.get('status') == 'documented')
            c['hypothesis'] += sum(1 for r in b.get('new_reasons', []) if r.get('status') == 'hypothesis')
    for t in inv['topics']:
        t_out = {'id': t['id'], 'name': t['name'], 'category_id': t['category_id'],
                 'category': t['category'], 'subcategory_id': t['subcategory_id'],
                 'subcategory': t['subcategory'], 'widget': t['widget'], 'type': t['type'],
                 'question': t['question'], 'blocks': []}
        for blk in t['blocks']:
            stats['blocks_total'] += 1
            key = (t['id'], blk['key'])
            existing = blk['existing_reasons']
            seen = {norm(r['text']) for r in existing}
            added = []
            n = 0
            for r in new_by_block.get(key, []):
                if norm(r['text']) in seen:
                    stats['dropped_near_duplicates'].append(
                        {'topic_id': t['id'], 'block_key': blk['key'], 'text': r['text'],
                         'reason': 'normalised duplicate of an existing or earlier added reason'})
                    continue
                seen.add(norm(r['text']))
                n += 1
                stats['added_total'] += 1
                if r.get('status') == 'documented':
                    stats['added_documented'] += 1
                else:
                    stats['added_hypothesis'] += 1
                added.append({
                    'id': f"R:{t['id']}:{blk['key']}#LT{n}",
                    'text': r['text'],
                    'source': 'long-tail-research',
                    'status': r.get('status', 'hypothesis'),
                    'direction': r.get('direction'),
                    'sources': r.get('sources', []),
                    'note': r.get('note', ''),
                })
            if added:
                stats['blocks_with_additions'] += 1
            else:
                stats['blocks_empty'].append({'topic_id': t['id'], 'topic': t['name'], 'block_key': blk['key']})
            t_out['blocks'].append({
                'key': blk['key'],
                'label': blk['label'],
                'research_text': blk['research_text'],
                'statistic': blk['statistic'],
                'move': blk['move'],
                'reasonList': existing + added,
            })
        out['topics'].append(t_out)
    out['counts'] = {
        'topics': len(out['topics']),
        'reason_blocks': stats['blocks_total'],
        'canonical_reasons': inv['counts']['existing_reasons'],
        'added_reasons': stats['added_total'],
        'added_documented': stats['added_documented'],
        'added_hypothesis': stats['added_hypothesis'],
        'total_reasons': inv['counts']['existing_reasons'] + stats['added_total'],
        'blocks_with_additions': stats['blocks_with_additions'],
        'blocks_without_additions': len(stats['blocks_empty']),
    }
    json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
    json.dump({'stats': stats, 'missing_poles_flagged': [
        f for cj in clusters.values() for f in cj.get('missing_poles_flagged', [])],
        'sources_consulted': sorted({u for cj in clusters.values() for u in cj.get('sources_consulted', [])})},
        open(SUMMARY, 'w'), indent=1, ensure_ascii=False)
    print(json.dumps(out['counts'], indent=1))
    print('blocks without additions:', len(stats['blocks_empty']))
    print('near-duplicates dropped:', len(stats['dropped_near_duplicates']))
    print('wrote', OUT)
    print('wrote', SUMMARY)

if __name__ == '__main__':
    main()
