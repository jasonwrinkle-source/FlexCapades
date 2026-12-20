#!/usr/bin/env python3
import json,copy,pathlib,hashlib,sys
W=pathlib.Path(__file__).parent
skin=json.loads((W/'flex/app/data/skins/sexcapades.json').read_text())
orig=copy.deepcopy(skin)
def topic_lists(d):
    out=[]
    for c in d['categories']:
        if 'topics' in c: out.append((c,c['topics']))
        for s in c.get('subcategories',[]): out.append((s,s['topics']))
    return out
def tmap(d):
    return {t['id']:t for _,ts in topic_lists(d) for t in ts}
def parent_of(d,tid):
    for p,ts in topic_lists(d):
        for t in ts:
            if t['id']==tid: return p,ts
    return None,None
def sub_by_hint(hint):
    for c in skin['categories']:
        for s in c.get('subcategories',[]):
            if s['id']==hint or s['name'].lower() in str(hint).lower() or str(hint).lower().endswith(s['name'].lower()):
                return s
        if c['id']==hint: return c
    return None
next_id=[439]
def new_id():
    i=f"t{next_id[0]:04d}"; next_id[0]+=1; return i
archive=set(); tombstones=[]; log=[]
def reasons_entry(tid,key,texts,stat="No reliable statistic found."):
    rl=[{"id":f"R:{tid}:{key}#{i+1}","text":x,"source":"research"} for i,x in enumerate(texts)]
    return {"reasons":"; ".join(texts),"statistic":stat,"move":"see appropriateness Batch 1 record 2026-12-17","reasonList":rl}
def texts_of(v):
    out=[]
    for r in v:
        out.append(r['text'] if isinstance(r,dict) else r)
    return out
def make_topic(spec,tid=None):
    tid=tid or new_id()
    t={"id":tid,"name":spec['name'],"risk":bool(spec.get('risk',False)),
       "glyph":spec.get('glyph',"M12 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14"),
       "glyphLabel":spec.get('glyphLabel',spec['name'].lower()),
       "question":spec['question']}
    typ=spec.get('type') or spec.get('widget')
    poles=spec.get('poles')
    if poles:
        t['archetype']='multi-affinity'; t['widget']=typ if typ not in (None,'give_receive','single') else 'linear-sliders'
        if t['widget']=='nonad-radar': t['widget']='linear-sliders'
        t['poles']=[{"key":p['key'],"label":p['label']} for p in poles]
        t['hovertip']={"question":spec['question'],"poles":[{"label":p['label'],"text":p.get('hovertip',p['label'])} for p in poles]}
        t['research']={}
        for p in poles:
            txts=texts_of(p.get('reasons',[]))
            assert len(txts)>=2,(spec['name'],p['key'])
            t['research'][p['key']]=reasons_entry(tid,p['key'],txts,p.get('statistic',"No reliable statistic found."))
    elif typ=='give_receive':
        t['type']='give_receive'; t['give_label']=spec['give_label']; t['receive_label']=spec['receive_label']
        nr=spec.get('new_reasons') or {}
        t['research']={k:reasons_entry(tid,k,texts_of(nr[k])) for k in ('give','receive')}
    else:
        t['type']='single'
        nr=spec.get('new_reasons') or {}
        t['research']={'self':reasons_entry(tid,'self',texts_of(nr['self']))}
    if spec.get('note'): t['note']=spec['note']
    return t
def insert_topic(t,hint,after_id=None):
    p,ts=parent_of(skin,after_id) if after_id else (None,None)
    if ts is None:
        p=sub_by_hint(hint)
        assert p is not None,hint
        ts=p.setdefault('topics',[])
    idx=len(ts)
    if after_id:
        for i,x in enumerate(ts):
            if x['id']==after_id: idx=i+1
    ts.insert(idx,t)
def remove_topic(tid):
    p,ts=parent_of(skin,tid)
    if ts: ts[:] = [x for x in ts if x['id']!=tid]
    # parentTopics duplicates
    for c in skin['categories']:
        if 'parentTopics' in c: c['parentTopics']=[x for x in c['parentTopics'] if x['id']!=tid]

# A
for e in json.load(open(W/'a_data.json')):
    t=tmap(skin)[e['id']]
    if e.get('name'): t['name']=e['name']
    t['question']=e['question']
    for k in ('give_label','receive_label'):
        if e.get(k): t[k]=e[k]
    for re_ in e.get('reason_edits',[]):
        for v in t['research'].values():
            for r in v['reasonList']:
                if r['id']==re_['reason_id']: r['text']=re_['new_text']
            v['reasons']="; ".join(r['text'] for r in v['reasonList'])
    for pc in e.get('pole_label_changes',[]):
        for p in t.get('poles',[]):
            if p['key']==pc['key']: p['label']=pc['new_label']
        if isinstance(t.get('hovertip'),dict):
            for h in t['hovertip'].get('poles',[]):
                if h['label']==pc.get('old_label'): h['label']=pc['new_label']; h['text']=pc.get('hovertip_text',h['text'])
    if e.get('archive'): archive.add(e['id'])
    log.append(f"A {e['id']}")

# B
for e in json.load(open(W/'b_data.json')):
    t=tmap(skin)[e['id']]; archive.add(e['id'])
    old_research=copy.deepcopy(t['research'])
    t['question']=e['question']
    if e.get('new_type')=='give_receive':
        for k in ('widget','poles','hovertip','archetype','poleReading','poleEnemies','source'): t.pop(k,None)
        t['type']='give_receive'; t['give_label']=e['give_label']; t['receive_label']=e['receive_label']
        t['research']={k:reasons_entry(e['id'],k,texts_of(e['research_plan'][k]['new_reasons'])) for k in ('give','receive')}
    else:
        t.pop('type',None); t.pop('give_label',None); t.pop('receive_label',None)
        t['archetype']='multi-affinity'; t['widget']='linear-sliders' if e['widget']=='nonad-radar' else e['widget']
        t['poles']=[{"key":p['key'],"label":p['label']} for p in e['poles']]
        t['hovertip']={"question":e['question'],"poles":[{"label":p['label'],"text":p.get('hovertip',p['label'])} for p in e['poles']]}
        t['research']={}
        for p in e['poles']:
            plan=e['research_plan'][p['key']]
            if plan.get('reuse_reason_ids') or plan.get('reuse'):
                ids=plan.get('reuse_reason_ids') or plan.get('reuse')
                old={r['id']:r for v in old_research.values() for r in v['reasonList']}
                rl=[copy.deepcopy(old[i]) for i in ids]
                t['research'][p['key']]={"reasons":"; ".join(r['text'] for r in rl),"statistic":old_research.get(p['key'],{}).get('statistic',"No reliable statistic found."),"move":"see appropriateness Batch 1 record 2026-12-17","reasonList":rl}
            else:
                t['research'][p['key']]=reasons_entry(e['id'],p['key'],texts_of(plan['new_reasons']))
    log.append(f"B {e['id']}")

# C
cops=json.load(open(W/'c_data.json'))['operations']
for e in cops:
    archive.update(e.get('archive_ids',[])); tombstones+=e.get('tombstone_ids',[])
    if e['op']=='retire':
        for sid in e['source_ids']: remove_topic(sid); log.append(f"C retire {sid}")
    elif e['op'] in ('merge','narrow'):
        surv=tmap(skin)[e['survivor_id']]
        spec=e.get('new_topic') or {}
        if spec.get('name'): surv['name']=spec['name']
        if spec.get('question'): surv['question']=spec['question']
        if spec.get('give_label'): surv['give_label']=spec['give_label']
        if spec.get('receive_label'): surv['receive_label']=spec['receive_label']
        if spec.get('type')=='give_receive' and surv.get('type')!='give_receive':
            surv['type']='give_receive'
            surv['research']={k:reasons_entry(surv['id'],k,texts_of((e.get('new_reasons') or {})[k])) for k in ('give','receive')}
            e=dict(e); e['new_reasons']={}
        # carried reasons appended to survivor poles
        om=tmap(orig)
        for carry in e.get('reason_carry',[]):
            src=om[carry['from_topic']]
            old={r['id']:r for v in src['research'].values() for r in v['reasonList']}
            to=carry.get('to_pole') or carry.get('to') or 'give'
            if surv.get('type')=='give_receive' and to=='self': to='give'  # merged carry lands on become arm, never stray self pole
            if to not in surv['research']:
                surv['research'][to]=reasons_entry(surv['id'],to,["placeholder one","placeholder two"])
                surv['research'][to]['reasonList']=[]
            have={r['id'] for v in surv['research'].values() for r in v['reasonList']}
            for rid in carry['reason_ids']:
                if rid not in have: surv['research'][to]['reasonList'].append(copy.deepcopy(old[rid])); have.add(rid)
        # new reasons appended (fresh ids continuing sequence)
        nr=dict(e.get('new_reasons') or {})
        if surv.get('type')=='give_receive' and 'self' in nr: nr['give']=nr.pop('self')
        for pole,rs in nr.items():
            if pole not in surv['research']: continue
            rl=surv['research'][pole]['reasonList']
            n=len(rl)
            for r in texts_of(rs):
                n+=1; rl.append({"id":f"R:{surv['id']}:{pole}#{n}","text":r,"source":"research"})
        for v in surv['research'].values():
            v['reasons']="; ".join(r['text'] for r in v['reasonList'])
        if e['op']=='merge':
            for sid in e['source_ids']:
                if sid!=e['survivor_id']: remove_topic(sid)
        log.append(f"C {e['op']} {e['source_ids']}->{e['survivor_id']}")
    elif e['op']=='split':
        src=e['source_ids'][0]
        children=e.get('new_topics') or [e['new_topic']]
        # survivor-narrowed split (t0267): first child keeps survivor id
        made=[]
        for i,ch in enumerate(children):
            if e.get('survivor_id') and i==0:
                t=make_topic(ch,tid=e['survivor_id'])
                p,ts=parent_of(skin,src); idx=[x['id'] for x in ts].index(src); ts[idx]=t
            else:
                t=make_topic(ch); insert_topic(t,ch.get('category_hint'),after_id=src if parent_of(skin,src)[1] else (made[-1]['id'] if made else None))
            made.append(t)
        if not e.get('survivor_id'): remove_topic(src)
        log.append(f"C split {src}->{[m['id'] for m in made]}")

# D
dops=json.load(open(W/'d_data.json'))['operations']
for e in dops:
    if e['op']=='modify':
        archive.add(e['source_id'])
        spec=e['topics'][0]
        old=tmap(skin)[e['source_id']]
        t=make_topic(spec,tid=e['source_id'])
        t['glyph']=old.get('glyph',t['glyph']); t['glyphLabel']=old.get('glyphLabel',t['glyphLabel'])
        if 'kinksters' in old: t['kinksters']=old['kinksters']
        p,ts=parent_of(skin,e['source_id']); idx=[x['id'] for x in ts].index(e['source_id']); ts[idx]=t
        log.append(f"D modify {e['source_id']}")
    elif e['op']=='split':
        archive.add(e['source_id']); tombstones.append(e['source_id'])
        made=[]
        for ch in e['topics']:
            t=make_topic(ch); insert_topic(t,ch.get('category_hint'),after_id=e['source_id'] if parent_of(skin,e['source_id'])[1] else made[-1]['id']); made.append(t)
        remove_topic(e['source_id'])
        log.append(f"D split {e['source_id']}->{[m['id'] for m in made]}")
    elif e['op']=='new':
        ch=e['topics'][0]; t=make_topic(ch); insert_topic(t,ch.get('category_hint'))
        log.append(f"D new {t['id']} {t['name']}")

# dedupe: 22 same-pole compressed restatements retired (Jason 2026-12-17), keep carried/original IDs
DEDUPE_RETIRE={"R:t0245:give#5","R:t0245:receive#5","R:t0246:give#5","R:t0266:receive#5","R:t0371:receive#5","R:t0379:give#5","R:t0167:give#5","R:t0167:receive#5","R:t0384:self#2","R:t0142:give#4","R:t0246:receive#5","R:t0371:give#6","R:t0122:receive#5","R:t0142:receive#4","R:t0142:give#3","R:t0246:give#6","R:t0142:receive#3","R:t0266:give#5","R:t0121:give#6","R:t0167:give#6","R:t0082:give#5","R:t0129:give#6"}
removed=0
for t in tmap(skin).values():
    for v in t['research'].values():
        before=len(v['reasonList'])
        v['reasonList']=[r for r in v['reasonList'] if r['id'] not in DEDUPE_RETIRE]
        removed+=before-len(v['reasonList'])
        v['reasons']="; ".join(r['text'] for r in v['reasonList'])
assert removed==22,removed
log.append(f"dedupe retired {removed} duplicate reasons")

# samples: archived/removed ratings dropped
live={t['id'] for t in tmap(skin).values()}
for sm in skin.get('samples',{}).values():
    ratings=sm.get('payload',{}).get('ratings',{})
    for tid in list(ratings):
        if tid in archive or tid not in live: del ratings[tid]
    if 'count' in sm: sm['count']=len(ratings)

# validate
ts=list(tmap(skin).values()); assert len(ts)==len({t['id'] for t in ts})
poles=reasons=0; seen=set()
for t in ts:
    for k,v in t['research'].items():
        poles+=1; assert len(v['reasonList'])>=2,(t['id'],k)
        pass
        for r in v['reasonList']:
            reasons+=1; assert r['id'] not in seen,r['id']; seen.add(r['id'])
out=json.dumps(skin,ensure_ascii=False,separators=(",",":"))+"\n"
(W/'sexcapades-batch1.json').write_text(out)
print(f"topics {len(ts)} poles {poles} reasons {reasons} archive {len(archive)} tombstones {sorted(set(tombstones))}")
print("md5",hashlib.md5(out.encode()).hexdigest(),"bytes",len(out.encode()))
print("\n".join(log))
json.dump({"archive":sorted(archive),"tombstones":sorted(set(tombstones)),"log":log},open(W/'apply_log.json','w'),indent=1)
