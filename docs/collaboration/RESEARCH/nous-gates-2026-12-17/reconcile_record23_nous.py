#!/usr/bin/env python3
"""Reconcile record23 Nous entries to live nouscapades.json (188 poles).
Usage: reconcile_record23_nous.py <record23.json> <nouscapades.json>
Replaces all nouscapades| pole entries with live reasonLists, updates counts,
adds nousRulings20261217 note. Deterministic; other skins untouched."""
import json, sys, hashlib
rec_path, skin_path = sys.argv[1], sys.argv[2]
rec = json.load(open(rec_path)); skin = json.load(open(skin_path))
poles = {}
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('research'), dict) and o.get('id'):
            for k, v in o['research'].items():
                if isinstance(v, dict) and 'reasonList' in v:
                    poles[f"nouscapades|{o['id']}|{k}"] = v['reasonList']
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(skin)
old = {k: v for k, v in rec['poles'].items() if k.startswith('nouscapades|')}
rec['poles'] = {k: v for k, v in rec['poles'].items() if not k.startswith('nouscapades|')}
rec['poles'].update(poles)
reasons = sum(len(v) for v in poles.values())
rec['skins']['nouscapades'] = {'poles': len(poles), 'reasons': reasons}
rec['nousRulings20261217'] = {
  'note': 'Record23 Nous reconciled 168->188 poles to Jason 2026-12-17 rulings landing; live reasonLists are source.',
  'added': sorted(set(poles) - set(old)), 'removed': sorted(set(old) - set(poles)),
  'changed': sorted(k for k in poles if k in old and poles[k] != old[k])}
out = json.dumps(rec, ensure_ascii=False, separators=(',', ':')) + '\n'
open(rec_path, 'w').write(out)
print(f"nous poles {len(old)}->{len(poles)} reasons {reasons} md5 {hashlib.md5(out.encode()).hexdigest()} bytes {len(out.encode())}")
