import importlib.util, json, os, sys, subprocess
from itertools import combinations
REPO="/workspace/flexcapades-research/repos/FlexCapades"; REV="eb25f50"
spec=importlib.util.spec_from_file_location("cd", REPO+"/docs/collaboration/RESEARCH/2026-12-02-clawdia-dualrun.py")
C=importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
C.OUTDIR=os.path.abspath("clawdia-out"); os.makedirs(C.OUTDIR, exist_ok=True)
C.load_skin=lambda sid: json.loads(subprocess.check_output(["git","-C",REPO,"show",f"{REV}:app/data/skins/{sid}.json"]))
mode=sys.argv[1]
if mode=="main":
    C.main()
else:
    # per-pair dump of the NEW engine using Clawdia's own functions, replicating main()'s loop exactly
    out=[]
    for sid in C.SKINS:
        data=C.load_skin(sid); topics,share,parent_of=C.taxonomy(data); samples=data.get("samples") or {}
        profs=[]
        for key in sorted(samples):
            p=samples[key].get("payload") or {}
            ratings={tid:C.normalize(r) for tid,r in (p.get("ratings") or {}).items() if tid in topics}
            profs.append({"key":key,"ratings":ratings,"marks":C.profile_marks(p,parent_of)})
        for A,B in combinations(profs,2):
            both=[tid for tid in topics if C.rated(A["ratings"].get(tid,C.normalize(None))) and C.rated(B["ratings"].get(tid,C.normalize(None)))]
            S={"bowtie":[],"odot":[],"ominus":[]}
            for tid in both:
                if A["marks"][tid]["limit"] or B["marks"][tid]["limit"]: continue
                ss=C.new_strengths(A["ratings"][tid],B["ratings"][tid],topics[tid])
                fav=1.25 if (A["marks"][tid]["favorite"] or B["marks"][tid]["favorite"]) else 1.0
                w=share[tid]*fav; fantasy=A["marks"][tid]["fantasy"] or B["marks"][tid]["fantasy"]
                for op,s in zip(("bowtie","odot","ominus"),ss):
                    if s is None: continue
                    if op=="bowtie" and fantasy: continue
                    S[op].append((tid,w,s))
            rec={"skin":sid,"A":A["key"],"B":B["key"],"mutual":len(both)/len(topics),"nTopics":len(topics)}
            for op in S:
                L=S[op]; q=[(w,s) for _,w,s in L if s>=C.TAU]
                rec[op]={"S":len(L),"Q":len(q),"MS":(sum(w for w,_ in q)/sum(w for _,w,_ in L)) if L else None,
                         "FS":(sum(w*s for w,s in q)/sum(w for w,_ in q)) if q else None,
                         "topics":{t:s for t,_,s in L}}
            out.append(rec)
    json.dump(out,open("clawdia-perpair.json","w"))
    print(len(out))
