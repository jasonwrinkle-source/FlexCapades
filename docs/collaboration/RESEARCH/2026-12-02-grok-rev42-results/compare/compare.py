import json, sys, collections
mine=json.load(open('/workspace/rev42-engine/out-a.json'))
cl=json.load(open('clawdia-perpair.json'))
key=lambda p:(p['skin'],frozenset((p['A'],p['B'])))
cm={key(p):p for p in cl}
TOL=1e-9
stats=collections.defaultdict(collections.Counter)
skinstats=collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
def same(x,y,tol): return (x is None and y is None) or (x is not None and y is not None and abs(x-y)<=tol)
def disp(x): return None if x is None else int(x*100+0.5)
for p in mine['pairs']:
    c=cm[key(p)]
    for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')):
        for k in ('MS','FS'):
            x,y=p[op][k],c[cop][k]
            st=stats[op+'.'+k]
            st['n']+=1
            if same(x,y,TOL): st['exact']+=1
            if disp(x)==disp(y): st['display']+=1
            if (x is None)!=(y is None): st['availability-mismatch']+=1
            ss=skinstats[p['skin']][op+'.'+k]; ss['n']+=1; ss['exact']+=same(x,y,TOL)
    st=stats['mutual']; st['n']+=1; st['exact']+=same(p['mutualCoverage'],c['mutual'],TOL)
    st=stats['S']; 
    for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')):
        stats['S.'+op]['n']+=1; stats['S.'+op]['exact']+= p[op]['S']==c[cop]['S']
for k,v in stats.items():
  if v["n"]: print(k, dict(v), "%.2f%%"%(100*v["exact"]/v["n"]))
print()
print('per-skin exact match % (MS⋈ FS⋈ MS⊙ FS⊙ MS⊖ FS⊖):')
for s,d in skinstats.items():
    print(s, ' '.join('%5.1f'%(100*d[o]['exact']/d[o]['n']) for o in ('bowtie.MS','bowtie.FS','dot.MS','dot.FS','minus.MS','minus.FS')))
