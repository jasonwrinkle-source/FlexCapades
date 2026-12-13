"""Apply reviewed research in a separate output directory. Usage: python3 apply.py SKINS_ROOT OUTPUT_DIR"""
import json, sys
from pathlib import Path
root, out = map(Path, sys.argv[1:])
here = Path(__file__).resolve().parent
pending = {}
retired, fresh, existing, texts = set(), set(), set(), set()
def check(value, msg):
    if not value:
        raise ValueError(msg)
def walk(o):
    if isinstance(o, dict):
        yield o
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
for name, count in [('quest',28), ('dance',40), ('sex',16)]:
    file = name+'capades.json'
    data = json.loads((root/file).read_text(encoding='utf-8'))
    changes = json.loads((here/(name+'-reviewed.json')).read_text(encoding='utf-8'))['topics']
    paired = {x['id']:x for x in walk(data) if x.get('type')=='give_receive' and 'self' in x.get('research',{})}
    check(len(changes)==len(paired)==count and set(paired)=={x['id'] for x in changes},file)
    existing.update(o['id'] for o in walk(data) if str(o.get('id','')).startswith('R:'))
    for x in changes:
        t = paired[x['id']]
        check(t['name']==x['name'] and [t.get('give_label'),t.get('receive_label')]==x['labels'],x['id'])
        r = t['research']
        check(set(r)=={'self'} and set(x['research'])=={'give','receive'},x['id'])
        check([(a['id'],a['text']) for a in r['self']['reasonList']]==[(b['id'],b['oldText']) for b in x['tombstones']],x['id'])
        for p,y in x['research'].items():
            reasons = y['reasonList']
            check(len(reasons)>=2 and y['reasons']=='; '.join(z['text'] for z in reasons),x['id'])
            check(y['move'] and len({a['query'] for a in x['searches'][p]})>=2 and (y['statistic']=='No reliable statistic found.' or x.get('statisticSource')),x['id'])
            for z in reasons:
                check(z['id'].startswith('R:'+x['id']+':'+p+'#') and z['id'] not in fresh and z['text'] not in texts,z['id'])
                fresh.add(z['id'])
                texts.add(z['text'])
        for b in x['tombstones']:
            check(b['id'] not in retired and not b['transferSelection'] and b['status']=='retired',b['id'])
            if 'editorialSuccessor' in b:
                check(b['editorialSuccessor'] in fresh and b['editorialSuccessor'].startswith('R:'+x['id']+':'),b['id'])
            retired.add(b['id'])
        t['research']=x['research']
    pending[file]=data
check(len(retired)==353 and len(fresh)==527 and not fresh.intersection(existing),'ID totals or collision')
out.mkdir(parents=True,exist_ok=False)
for file,data in pending.items():
    (out/file).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print('84 paired topics, 353 retired, 527 new. Staging only.')
