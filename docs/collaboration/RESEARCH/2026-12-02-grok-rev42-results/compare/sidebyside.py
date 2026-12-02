import json,sys
def med(xs):
    xs=sorted(x for x in xs if x is not None); n=len(xs)
    if not n: return None
    return xs[n//2] if n%2 else (xs[n//2-1]+xs[n//2])/2
mine=json.load(open(sys.argv[1]))['pairs']; cl=json.load(open(sys.argv[2]))
print("| Skin | MS⋈ mine / calc | FS⋈ mine / calc | MS⊙ mine / calc | FS⊙ mine / calc | MS⊖ mine / calc | FS⊖ mine / calc | pairs all-6 exact |")
print("|---|---|---|---|---|---|---|---|")
cm={(p['skin'],frozenset((p['A'],p['B']))):p for p in cl}
skins=[]
for p in mine:
    if p['skin'] not in skins: skins.append(p['skin'])
f=lambda x:'—' if x is None else '%.1f'%(100*x)
for s in skins:
    M=[p for p in mine if p['skin']==s]; Cc=[cm[(s,frozenset((p['A'],p['B'])))] for p in M]
    row=[s]
    for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')):
        for k in ('MS','FS'):
            row.append('%s / %s'%(f(med([p[op][k] for p in M])),f(med([c[cop][k] for c in Cc]))))
    ex=sum(all((p[op][k] is None and c[cop][k] is None) or (p[op][k] is not None and c[cop][k] is not None and abs(p[op][k]-c[cop][k])<1e-9) for op,cop in (('bowtie','bowtie'),('dot','odot'),('minus','ominus')) for k in ('MS','FS')) for p,c in zip(M,Cc))
    row.append('%d/%d'%(ex,len(M)))
    print('| '+' | '.join(row)+' |')
