#!/usr/bin/env python3
"""Apply geometry labels + missing sides (order steps 1-2) to a skin JSON.
Usage: apply_geometry.py <skin-name> <in.json> <out.json>
Splits/merges are NOT here: see splits_merges_plan.py (plan-gated, not applied).
Idempotent-guarded: refuses if a new pole key already exists.
Serialization: minified + trailing newline, as shipped."""
import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from geometry_data import LABELS, REASON_ADDITIONS, NEW_POLES, WIDGET_AFTER, NO_STAT

def topics(d):
    out = {}
    def rec(o):
        if isinstance(o, dict):
            if "id" in o and "name" in o and ("poles" in o or "question" in o):
                out.setdefault(o["id"], o)
            for v in o.values(): rec(v)
        elif isinstance(o, list):
            for v in o: rec(v)
    rec(d.get("categories", []))
    return out

def apply(skin, d):
    ts = topics(d); log = []
    for e in LABELS:
        if e["skin"] != skin: continue
        t = ts[e["topic"]]
        for f in ("name", "question", "glyphLabel"):
            if f in e: t[f] = e[f]; log.append(f"label {e['topic']} {f}")
        if "hovertip_issue" in e:
            t["hovertip"]["issue"] = e["hovertip_issue"]; log.append(f"label {e['topic']} hovertip.issue")
        for k, lab in e.get("pole_label", {}).items():
            for p in t["poles"]:
                if p["key"] == k: p["label"] = lab
            log.append(f"label {e['topic']} pole {k} -> {lab}")
        for old, (new, text) in e.get("hovertip_pole", {}).items():
            for hp in t["hovertip"]["poles"]:
                if hp["label"] == old: hp["label"], hp["text"] = new, text
            log.append(f"label {e['topic']} hovertip pole {old} -> {new}")
    for e in REASON_ADDITIONS:
        if e["skin"] != skin: continue
        t = ts[e["topic"]]; r = t["research"][e["pole"]]
        n = len(r["reasonList"]) + 1
        rid = f"R:{e['topic']}:{e['pole']}#{n}"
        assert all(x["id"] != rid for x in r["reasonList"])
        r["reasonList"].append({"id": rid, "text": e["text"], "source": "research"})
        r["reasons"] = "; ".join(x["text"] for x in r["reasonList"])
        log.append(f"reason-add {rid}")
    for e in NEW_POLES:
        if e["skin"] != skin: continue
        t = ts[e["topic"]]
        assert all(p["key"] != e["key"] for p in t["poles"]), f"pole exists {e['key']}"
        assert e["key"] not in t.get("research", {})
        t["poles"].append({"key": e["key"], "label": e["label"]})
        t["hovertip"]["poles"].append({"label": e["label"], "text": e["hovertip"]})
        t.setdefault("research", {})[e["key"]] = {
            "reasons": "; ".join(e["reasons"]),
            "statistic": e.get("statistic", NO_STAT),
            "move": e["move"],
            "reasonList": [{"id": f"R:{e['topic']}:{e['key']}#{i+1}", "text": x, "source": "research"}
                           for i, x in enumerate(e["reasons"])],
        }
        if e["kind"] == "counter":
            assert t.get("widget") == "monopole-slider", (e["topic"], t.get("widget"))
            t["widget"] = "linear-sliders"; t["archetype"] = None
            t.pop("type", None)
        if (skin, e["topic"]) in WIDGET_AFTER:
            t["widget"], t["archetype"] = WIDGET_AFTER[(skin, e["topic"])]
        log.append(f"new-pole {e['topic']}:{e['key']} ({len(e['reasons'])} reasons)")
    return log

if __name__ == "__main__":
    skin, inp, out = sys.argv[1], sys.argv[2], sys.argv[3]
    d = json.loads(pathlib.Path(inp).read_text())
    for line in apply(skin, d): print(line)
    pathlib.Path(out).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n")
    print("wrote", out)
