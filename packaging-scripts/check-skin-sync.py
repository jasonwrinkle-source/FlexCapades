#!/usr/bin/env python3
"""Cross-repo skin sync check (2026-11-28).

Every skin JSON lives in up to four places:
  A  capades-skins repo (sibling clone, ../capades-skins) — research source
  B  Sexcapades-Web/app/data/skins — app source of truth
  C  Sexcapades-Web/site-tree/public_html/hosted/data/skins — build copy of B
  D  Sexcapades-Web/site-tree/public_html/qa/data/skins — build copy of B

C and D are regenerated from B by build-bundle.py, so B vs C/D drift means a
stale build. A vs B drift is the dangerous one: the two repos are edited by
different lanes and nothing else watches them (the 3 Quanta question fields
present in B but missing in A, found 2026-11-28, are the proof case).

Exit 0 when every skin agrees everywhere it exists; exit 1 with a per-skin
report otherwise. Differences are summarized by top-level key and topic
field so the owning lane can judge direction — this script never copies
anything.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLACES = {
    "A capades-skins": os.path.join(ROOT, "..", "capades-skins"),
    "B app/data/skins": os.path.join(ROOT, "app", "data", "skins"),
    "C hosted": os.path.join(ROOT, "site-tree", "public_html", "hosted", "data", "skins"),
    "D qa": os.path.join(ROOT, "site-tree", "public_html", "qa", "data", "skins"),
}

def load(d, name):
    p = os.path.join(d, name)
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def topic_map(skin):
    out = {}
    for cat in skin.get("categories", []):
        for t in cat.get("topics", []):
            out[t.get("id")] = t
        for sub in cat.get("subcategories", []):
            for t in sub.get("topics", []):
                out[t.get("id")] = t
    return out

def summarize(a, b):
    """Short human summary of how skin dict b differs from a."""
    notes = []
    ka, kb = set(a), set(b)
    for k in sorted(ka | kb):
        if a.get(k) == b.get(k):
            continue
        if k == "categories":
            ta, tb = topic_map(a), topic_map(b)
            only_a, only_b = sorted(set(ta) - set(tb)), sorted(set(tb) - set(ta))
            if only_a: notes.append(f"topics only in first: {only_a[:4]}{'...' if len(only_a)>4 else ''} ({len(only_a)})")
            if only_b: notes.append(f"topics only in second: {only_b[:4]}{'...' if len(only_b)>4 else ''} ({len(only_b)})")
            fields = {}
            for tid in set(ta) & set(tb):
                if ta[tid] != tb[tid]:
                    for f in set(ta[tid]) | set(tb[tid]):
                        if ta[tid].get(f) != tb[tid].get(f):
                            fields[f] = fields.get(f, 0) + 1
            for f, n in sorted(fields.items()):
                notes.append(f"topic field '{f}' differs on {n} topic(s)")
            if not notes:
                notes.append("categories differ outside topics (order/metadata)")
        elif k == "samples":
            notes.append(f"samples differ ({len(a.get(k) or [])} vs {len(b.get(k) or [])})")
        else:
            notes.append(f"top-level '{k}' differs")
    return notes

def main():
    active = {}
    for label, d in PLACES.items():
        if os.path.isdir(d):
            active[label] = d
        else:
            print(f"[SkinSync] note: {label} directory does not exist here ({d}); skipped")
    if "B app/data/skins" not in active:
        print("[SkinSync] app/data/skins not found; nothing to check")
        return 0
    globals()["PLACES_ACTIVE"] = active
    names = set()
    for d in active.values():
        names |= {f for f in os.listdir(d) if f.endswith(".json")}
    drift = 0
    for name in sorted(names):
        skins = {label: load(d, name) for label, d in active.items()}
        present = {l: s for l, s in skins.items() if s is not None}
        missing = [l for l, s in skins.items() if s is None]
        base_label = "B app/data/skins" if skins["B app/data/skins"] is not None else next(iter(present), None)
        rows = []
        if missing:
            rows.append("missing from: " + ", ".join(missing))
        for label, s in present.items():
            if label != base_label and s != present[base_label]:
                for n in summarize(present[base_label], s):
                    rows.append(f"{label}: {n}")
        if rows:
            drift += 1
            print(f"DRIFT {name} (base: {base_label})")
            for r in rows:
                print(f"    {r}")
    if drift:
        print(f"\n[SkinSync] {drift} of {len(names)} skins differ somewhere. Nothing was copied; direction is a ruling for the owning lane.")
        return 1
    print(f"[SkinSync] OK: all {len(names)} skins identical everywhere they exist.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
