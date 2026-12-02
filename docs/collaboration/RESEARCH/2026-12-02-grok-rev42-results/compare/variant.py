"""Post-freeze diagnostic: switch the frozen engine's readings, one at a time, to the calculator's
readings and measure per-pair agreement. Not a change to the frozen results."""
import json, sys, copy, collections, math
sys.path.insert(0,'/workspace/rev42-engine/src'); import rev42_engine as E
REPO="/workspace/flexcapades-research/repos/FlexCapades"
cl=json.load(open('clawdia-perpair.json')); cm={(p['skin'],frozenset((p['A'],p['B']))):p for p in cl}
orig_norm, orig_bow, orig_cat_init = E.normalize, E.bowtie, E.Catalog.__init__
SW=set(sys.argv[1].split(',')) if len(sys.argv)>1 and sys.argv[1] else set()

def norm_v(tid, stored, cat):
    r = orig_norm(tid, stored, cat)
    sh = cat.shape(tid)
    if isinstance(stored, dict) and (isinstance(stored.get('advocacy'),dict) or isinstance(stored.get('receptivity'),dict)):
        if ('X1' in SW and r['family']=='line') or ('X2' in SW and sh['single']):
            adv, rec = stored.get('advocacy'), stored.get('receptivity')
            pm = lambda m: {k: float(v) for k, v in m.items() if k != 'intensity' and isinstance(v,(int,float))} if isinstance(m,dict) else None
            r.update(family='placement', line=None, give=None, receive=None, adv=pm(adv), rec=pm(rec),
                     advInt=(float(adv['intensity']) if isinstance(adv,dict) and isinstance(adv.get('intensity'),(int,float)) else None),
                     recInt=(float(rec['intensity']) if isinstance(rec,dict) and isinstance(rec.get('intensity'),(int,float)) else None))
    if 'X3' in SW and r['family']=='polevector' and r['pvIntSeeded']:
        best=None
        for v in r['poles'].values():
            if best is None or abs(v)>abs(best): best=v
        r['pvInt']=best
    return r

def flow_v(advA, intA, recB, intB, npoles):
    if advA is None or recB is None or intA is None or intB is None: return None, 'x'
    keys=[k for k in advA if k in recB]
    if not keys: return None, 'x'
    f,av,op=E.relevance(intA,intB)
    return sum(max(advA[k],0)*max(recB[k],0) for k in keys)/(10000.0*len(keys))*(0 if (av or op) else f), 'ok'

def bow_v(a,b,cat,tid):
    if 'X4' in SW and a['family']==b['family']=='polevector' and cat.reading(tid)[0]=='same':
        return {'s':0.0,'form':'same-zero'}
    return orig_bow(a,b,cat,tid)

def cat_v(self, sj):
    if 'X5' in SW:
        sj=copy.deepcopy(sj)
        for c in sj['categories']:
            c.pop('parentTopics',None)
    orig_cat_init(self, sj)

E.normalize=norm_v; E.bowtie=bow_v; E.Catalog.__init__=cat_v
if 'X7' in SW: E.flow=flow_v
if 'X6' in SW: E.TIE_EPS=0.0
st=collections.Counter()
for skin in E.SKINS:
    sj,_=E.load_skin(REPO,'eb25f50',skin); cat=E.Catalog(sj); ids=list(sj['samples'])
    for i in range(len(ids)):
        for j in range(i+1,len(ids)):
            m=E.pair_compute(cat,sj['samples'][ids[i]]['payload'],sj['samples'][ids[j]]['payload'])
            c=cm[(skin,frozenset((ids[i],ids[j])))]
            allok=True
            for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')):
                for k in ('MS','FS'):
                    x,y=m[op][k],c[cop][k]
                    ok=(x is None and y is None) or (x is not None and y is not None and abs(x-y)<=1e-9)
                    st[op+'.'+k]+=ok; allok&=ok
            st['mutual']+= abs(m['mutualCoverage']-c['mutual'])<1e-12
            st['ALL']+=allok
print(sorted(SW), {k:'%d (%.2f%%)'%(v,100*v/4928) for k,v in sorted(st.items())})
