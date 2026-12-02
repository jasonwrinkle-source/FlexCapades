#!/usr/bin/env python3
"""Per-skin summary of a results file from the Grok Rev 4.2 reference engine (medians [Q1-Q3], unavailable counts)."""
import json, sys
def q(xs, p):
    xs = sorted(xs); n = len(xs)
    if not n: return None
    k = (n - 1) * p; f = int(k); c = min(f + 1, n - 1)
    return xs[f] + (xs[c] - xs[f]) * (k - f)
def fmt(xs):
    if not xs: return "—"
    return "%.1f [%.1f–%.1f]" % (100 * q(xs, .5), 100 * q(xs, .25), 100 * q(xs, .75))
res = json.load(open(sys.argv[1]))
by = {}
for p in res["pairs"]: by.setdefault(p["skin"], []).append(p)
print("| Skin | Topics | Samples | Pairs | Charted (per profile-in-pair) | Mutual cov. | MS⋈ | FS⋈ | MS⊙ | FS⊙ | MS⊖ | FS⊖ | MS unavail ⋈/⊙/⊖ | FS unavail ⋈/⊙/⊖ |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
for skin, info in res["skins"].items():
    ps = by.get(skin, [])
    ch = [p["chartedA"] for p in ps] + [p["chartedB"] for p in ps]
    row = [skin, info["topics"], info["samples"], len(ps), fmt(ch), fmt([p["mutualCoverage"] for p in ps])]
    for op in ("bowtie", "dot", "minus"):
        row.append(fmt([p[op]["MS"] for p in ps if p[op]["MS"] is not None]))
        row.append(fmt([p[op]["FS"] for p in ps if p[op]["FS"] is not None]))
    row.append("/".join(str(sum(p[op]["MS"] is None for p in ps)) for op in ("bowtie", "dot", "minus")))
    row.append("/".join(str(sum(p[op]["FS"] is None for p in ps)) for op in ("bowtie", "dot", "minus")))
    print("| " + " | ".join(str(x) for x in row) + " |")
print("\nTotal pairs:", len(res["pairs"]), " tau:", res["tau"], " rarity arm:", res["rarityArm"], " float near-ties at tau:", sum(p["ties"] for p in res["pairs"]))
