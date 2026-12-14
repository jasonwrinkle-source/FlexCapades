"""Run python3 verify.py PATH_TO_CAPADES_SKINS from this review directory."""
import json, sys
from collections import Counter
from pathlib import Path
from itertools import chain
root = Path(__file__).resolve().parent
canonical = Path(sys.argv[1])
def walk(item):
    if isinstance(item, dict):
        if 'id' in item and 'research' in item:
            yield item
        for value in item.values():
            yield from walk(value)
    elif isinstance(item, list):
        for value in item:
            yield from walk(value)

def normalized(text):
    return ''.join(ch for ch in text.lower() if ch.isalnum())

def check(condition, detail):
    if not condition:
        raise ValueError(detail)

stats = Counter()
files = ["aesth","bio","chem","dance","dharma","discourse","experi","fast","flex","fores","lingua","matter","metaindaba","nous","oikos","philos","polis","praxi","quanta","quest","sage","sex","simul","tech","theori","trip","vo"]
for skin in files:
    obj = json.loads((root / (skin + '.json')).read_text(encoding='utf-8'))
    check(obj['skin'] == skin and obj['experimental'] and obj['import'] is False, skin)
    base = json.loads((canonical / (skin + 'capades.json')).read_text(encoding='utf-8'))
    topics = {t['id']:t for t in walk(base)}
    check(topics.keys() == obj['topics'].keys(), skin)
    stats['skins'] += 1
    ids = {r['id'] for t in topics.values() for b in t['research'].values() for r in b['reasonList']}
    texts = set()
    for key, item in obj['topics'].items():
        stats['topics'] += 1
        t = topics[key]
        check(t['name'] == item['topic'] and item['priorReview'], key)
        check(item['blocks'].keys() == t['research'].keys(), key)
        current = set()
        total = 0
        for pole, b in item['blocks'].items():
            existing = t['research'][pole]['reasonList']
            check(len(existing) == b['existing'], (key, pole))
            current.update(normalized(r['text']) for r in existing)
            total += len(existing)
            stats['blocks'] += 1
            stats['poles_with_drafts'] += bool(b['entries'])
            for x in b['entries']:
                check(x['blockKey'] == pole and pole != 'self', x['id'])
        for x in item['wholeTopic']:
            check(x['blockKey'] is None or (x['blockKey'] == 'self' and set(item['blocks']) == {'self'}), x['id'])
        entries = list(chain(item['wholeTopic'], *(b['entries'] for b in item['blocks'].values())))
        check(total + len(entries) <= 32, key)
        stats['topics_with_drafts'] += bool(entries)
        stats['whole'] += len(item['wholeTopic'])
        for x in entries:
            rid = x['id']
            check(x['topicId'] == key and rid.startswith('R:' + key + ':' + (x['blockKey'] or 'topic') + '#'), rid)
            check(rid not in ids, rid)
            ids.add(rid)
            text = normalized(x['text'])
            check(text and text not in current and text not in texts, rid)
            texts.add(text)
            stats[x['status']] += 1
            stats['drafts'] += 1
            stats['no_links'] += not (x.get('sources') or x.get('researchContext'))
    for x in obj['overflow']:
        check(x['id'] not in ids and x['blockKey'] in topics[x['topicId']]['research'], x['id'])
        ids.add(x['id'])
        stats['overflow'] += 1
print(json.dumps(stats, sort_keys=True, indent=2))

