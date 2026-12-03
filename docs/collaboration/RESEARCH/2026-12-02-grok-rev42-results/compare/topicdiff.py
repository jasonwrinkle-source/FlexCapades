import json, sys, collections, importlib.util, subprocess
sys.path.insert(0,'/workspace/rev42-engine/src'); import rev42_engine as E
spec=importlib.util.spec_from_file_location("cd","/workspace/flexcapades-research/repos/FlexCapades/docs/collaboration/RESEARCH/2026-12-02-clawdia-dualrun.py")
C=importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
REPO="/workspace/flexcapades-research/repos/FlexCapades"
cl=json.load(open('clawdia-perpair.json'))
cm={(p['skin'],frozenset((p['A'],p['B']))):p for p in cl}
cause=collections.Counter(); ex={}
sharediff={}
for skin in E.SKINS:
    sj,_=E.load_skin(REPO,'eb25f50',skin); cat=E.Catalog(sj)
    ctopics,cshare,_=C.taxonomy(sj)
    missing=[t for t in cat.order if t not in ctopics]
    sd=[t for t in cat.order if t in cshare and abs(cshare[t]-cat.share[t])>1e-15]
    sharediff[skin]=(len(missing),len(sd))
    ids=list(sj['samples'])
    for i in range(len(ids)):
        for j in range(i+1,len(ids)):
            a=sj['samples'][ids[i]]['payload']; b=sj['samples'][ids[j]]['payload']
            r=E.pair_compute(cat,a,b,detail=True)
            c=cm[(skin,frozenset((ids[i],ids[j])))]
            for row in r['rows']:
                t=row['t']; meta=cat.topics[t]; sh=cat.shape(t)
                ra=E.normalize(t,a['ratings'].get(t),cat); rb=E.normalize(t,b['ratings'].get(t),cat)
                for op,cop,val in (('bowtie','bowtie',row['bowtie']['s']),('dot','odot',row['dot']['s']),('minus','ominus',row['minus']['s'])):
                    if op=='bowtie' and row['fantasy']: continue
                    hv=c[cop]['topics'].get(t)
                    if (val is None and hv is None) or (val is not None and hv is not None and abs(val-hv)<1e-12): 
                        cause[(op,'agree')]+=1; continue
                    if t not in ctopics: k='parentTopic-missing-in-calculator'
                    elif sh['widget']=='trilinear-line' and (ra['family']=='line' or rb['family']=='line'): k='line-widget:line(mine) vs placement-poles(calc)'
                    elif sh['single'] and (isinstance(a['ratings'].get(t),dict) or isinstance(b['ratings'].get(t),dict)): k='monopole placement: flank sv(mine) vs placement(calc)'
                    elif ra['family']=='polevector' and rb['family']=='polevector':
                        rd,_=cat.reading(t)
                        k='polevector reading=same: unavailable(mine) vs 0(calc)' if rd=='same' else 'polevector intensity seeding (%s)'%(sh['widget'])
                    elif ra['family']!=rb['family']: k='mixed families %s/%s'%(ra['family'],rb['family'])
                    else: k='other %s/%s widget=%s'%(ra['family'],rb['family'],sh['widget'])
                    cause[(op,k)]+=1; ex.setdefault((op,k),(skin,ids[i],ids[j],t,val,hv))
    print(skin, 'catalog topics missing in calculator:',sharediff[skin][0],' share differs:',sharediff[skin][1], flush=True)
for k,v in sorted(cause.items()): print(v,k)
print()
for k,v in ex.items(): print(k, v)
