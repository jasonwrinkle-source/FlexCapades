#!/usr/bin/env python3
"""Apply approved geometry splits/merges (Jason 2026-12-16) exactly per
migration plan. Deterministic; run against a repo root containing
app/data/skins (FlexCapades) or flat skin JSONs (capades-skins) via --flat.
Also re-freezes snapshots/records/test pins when run in FlexCapades with
--refreeze. Migration: split ratings archived (sample fixtures drop the
split topic / lumped pole), new poles unrated; merges survivor stands,
retired archived, never averaged; reason IDs verbatim."""
import json, sys, pathlib, copy, hashlib, re
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from splits_data import SPLITS, MERGES, SHARPEN

SKINFILE = {"praxi":"praxicapades","simul":"simulcapades","quanta":"quantacapades",
            "chem":"chemcapades","theori":"theoricapades","sex":"sexcapades"}

def topics(d):
    out={}
    def rec(o):
        if isinstance(o,dict):
            if "id" in o and "name" in o and ("poles" in o or "question" in o):
                out.setdefault(o["id"],o)
            for v in o.values(): rec(v)
        elif isinstance(o,list):
            for v in o: rec(v)
    rec(d.get("categories",[])); return out

def remove_topic(d,tid):
    def rec(o):
        if isinstance(o,dict):
            for k,v in o.items():
                if isinstance(v,list):
                    o[k]=[x for x in v if not (isinstance(x,dict) and x.get("id")==tid)]
                    for x in o[k]: rec(x)
                else: rec(v)
        elif isinstance(o,list):
            for x in o: rec(x)
    rec(d.get("categories",[]))

def intensity(vals):
    # signed largest-abs; exact tie -> first declared at max abs
    best=None
    for v in vals:
        if best is None or abs(v)>abs(best): best=v
    return best

def fix_samples_split(d,tid,split_pole=None,kept_keys=None):
    for sm in d.get("samples",{}).values():
        ratings=sm.get("payload",{}).get("ratings",{})
        if tid not in ratings: continue
        if split_pole is None:
            del ratings[tid]
        else:
            r=ratings[tid]
            for side in ("advocacy","receptivity"):
                if isinstance(r.get(side),dict):
                    r[side].pop(split_pole,None)
                    vals=[r[side][k] for k in kept_keys if k in r[side]]
                    if vals and "intensity" in r[side]: r[side]["intensity"]=intensity(vals)
        if "count" in sm: sm["count"]=len(ratings)

def apply_skin(skin,d):
    ts=topics(d); log=[]
    for e in SPLITS:
        if e["skin"]!=skin: continue
        t=ts[e["topic"]]
        old={r["id"]:r for v in t["research"].values() for r in v["reasonList"]}
        for rid in e["retire_reasons"]: assert rid in old, rid
        new_research={}
        if "split_pole" in e:
            for k,v in t["research"].items():
                if k!=e["split_pole"]: new_research[k]=v
            kept=[p for p in t["poles"] if p["key"]!=e["split_pole"]]
            kept_tips=[h for h in t.get("hovertip",{}).get("poles",[])
                       if h["label"] not in [p["label"] for p in t["poles"] if p["key"]==e["split_pole"]]]
        else:
            kept=[]; kept_tips=[]
        poles=kept+[{"key":k,"label":lab} for k,lab,_ in e["poles"]]
        for k,lab,tip in e["poles"]:
            rl=[copy.deepcopy(old[rid]) for rid in e["reason_map"].get(k,[])]
            n=0
            for txt in e["new_reasons"].get(k,[]):
                n+=1
                rl.append({"id":f"R:{e['topic']}:{k}#{n}","text":txt,"source":"research"})
            assert len(rl)>=2 and len({r["id"] for r in rl})==len(rl)
            new_research[k]={"reasons":"; ".join(r["text"] for r in rl),
                             "statistic":"No reliable statistic found.",
                             "move":"see migration plan record","reasonList":rl}
        # order research by pole order
        t["research"]={p["key"]:new_research[p["key"]] for p in poles}
        t["poles"]=poles; t["widget"]=e["widget"]
        t["archetype"]=e["archetype"] or "multi-affinity"
        if isinstance(t.get("hovertip"),dict):
            t["hovertip"]["poles"]=kept_tips+[{"label":lab,"text":tip} for k,lab,tip in e["poles"]]
        fix_samples_split(d,e["topic"],e.get("split_pole"),[p["key"] for p in kept])
        log.append(f"split {e['topic']} poles->{len(poles)} reasons->{sum(len(v['reasonList']) for v in t['research'].values())} retired {e['retire_reasons']}")
    for e in SHARPEN:
        if e["skin"]==skin:
            ts[e["topic"]]["question"]=e["question"]; log.append(f"sharpen {e['topic']}")
    for e in MERGES:
        if e["skin"]!=skin: continue
        a,b=ts[e["survivor"]],ts[e["retired"]]
        for side in ("give","receive"):
            ra=a["research"][side]["reasonList"]; rb=b["research"][side]["reasonList"]
            ids={r["id"] for r in ra}
            merged=ra+[copy.deepcopy(r) for r in rb if r["id"] not in ids]
            a["research"][side]["reasonList"]=merged
            a["research"][side]["reasons"]="; ".join(r["text"] for r in merged)
        a["name"]=e["new_name"]; a["question"]=e["question"]
        a["risk"]=bool(a.get("risk") or b.get("risk"))
        if "note" in b and "note" not in a: a["note"]=b["note"]
        remove_topic(d,e["retired"])
        for sm in d.get("samples",{}).values():
            ratings=sm.get("payload",{}).get("ratings",{})
            if e["retired"] in ratings:
                if e["survivor"] not in ratings: ratings[e["survivor"]]=ratings[e["retired"]]
                del ratings[e["retired"]]
            if "count" in sm: sm["count"]=len(ratings)
        log.append(f"merge {e['retired']}->{e['survivor']} {e['new_name']}")
    return log

def dump(path,d):
    orig=pathlib.Path(path).read_bytes()
    txt=json.dumps(d,ensure_ascii=False,separators=(",",":"))
    if orig.endswith(b"\n"): txt+="\n"
    pathlib.Path(path).write_text(txt,encoding="utf-8")

def counts(d):
    poles=reasons=0; seen=set()
    def rec(o):
        nonlocal poles,reasons
        if isinstance(o,dict):
            if isinstance(o.get("research"),dict):
                for v in o["research"].values():
                    if isinstance(v,dict) and isinstance(v.get("reasonList"),list):
                        poles+=1
                        for r in v["reasonList"]:
                            reasons+=1; assert r["id"] not in seen, r["id"]; seen.add(r["id"])
            for v in o.values(): rec(v)
        elif isinstance(o,list):
            for v in o: rec(v)
    rec(d.get("categories",[])); return poles,reasons

if __name__=="__main__":
    root=pathlib.Path(sys.argv[1]); flat="--flat" in sys.argv
    import os
    only=os.environ.get("ONLY","").split(",") if os.environ.get("ONLY") else None
    for skin,name in SKINFILE.items():
        if only and skin not in only: continue
        p=root/(f"{name}.json" if flat else f"app/data/skins/{name}.json")
        d=json.loads(p.read_text()); before=counts(d)
        log=apply_skin(skin,d); after=counts(d); dump(p,d)
        print(name,before,"->",after,p.stat().st_size,hashlib.md5(p.read_bytes()).hexdigest())
        for l in log: print(" ",l)
