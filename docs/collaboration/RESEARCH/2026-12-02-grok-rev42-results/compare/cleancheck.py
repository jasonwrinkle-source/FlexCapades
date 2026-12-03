import json, sys, collections, importlib.util
sys.path.insert(0,'/workspace/rev42-engine/src'); import rev42_engine as E
spec=importlib.util.spec_from_file_location("cd","/workspace/flexcapades-research/repos/FlexCapades/docs/collaboration/RESEARCH/2026-12-02-clawdia-dualrun.py")
C=importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
REPO="/workspace/flexcapades-research/repos/FlexCapades"
cl=json.load(open('clawdia-perpair.json')); cm={(p['skin'],frozenset((p['A'],p['B']))):p for p in cl}
mine={(p['skin'],frozenset((p['A'],p['B']))):p for p in json.load(open('/workspace/rev42-engine/out-a.json'))['pairs']}
st=collections.Counter(); bad=[]
for skin in E.SKINS:
    sj,_=E.load_skin(REPO,'eb25f50',skin); cat=E.Catalog(sj); ct,cs,_=C.taxonomy(sj)
    ids=list(sj['samples'])
    for i in range(len(ids)):
        for j in range(i+1,len(ids)):
            a=sj['samples'][ids[i]]['payload']; b=sj['samples'][ids[j]]['payload']
            k=(skin,frozenset((ids[i],ids[j]))); c=cm[k]; m=mine[k]
            r=E.pair_compute(cat,a,b,detail=True)
            for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')):
                mt={row['t']:row[op]['s'] for row in r['rows'] if not (op=='bowtie' and row['fantasy']) and row[op]['s'] is not None}
                ht={t:s for t,s in c[cop]['topics'].items()}
                clean = set(mt)==set(ht) and all(abs(mt[t]-ht[t])<1e-12 for t in mt) and all(abs(cat.share[t]-cs[t])<1e-15 for t in mt)
                if not clean: continue
                st[op+' clean']+=1
                ok=all(((m[op][x] is None and c[cop][x] is None) or (m[op][x] is not None and c[cop][x] is not None and abs(m[op][x]-c[cop][x])<1e-12)) for x in ('MS','FS'))
                st[op+' clean&match']+=ok
                if not ok and len(bad)<5: bad.append((k,op,m[op],{x:c[cop][x] for x in ('S','Q','MS','FS')}))
print(dict(st)); print(bad)
