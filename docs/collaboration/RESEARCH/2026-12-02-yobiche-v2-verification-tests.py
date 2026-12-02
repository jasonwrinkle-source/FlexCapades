#!/usr/bin/env python3
"""Independent verification of Gemini v2 scoring mathematical models.

Target: docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md
Against: docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md (Rev 4)
         docs/collaboration/SCORING-REV4-OWNER-RULINGS-2026-12-02.md
         app/data/skins/sexcapades.json, poliscapades.json (empirical audit)

Reviewer: YoBiche, 2026-12-02. Deterministic; no network. Run:
  python3 2026-12-02-yobiche-v2-verification-tests.py
Exit 0 = all recomputations match the v2 document; non-zero = a mismatch.
Findings that are judgements (not arithmetic) are printed as FLAG, not FAIL.
"""
import json, math, random, sys

FAILS = []
FLAGS = []
PASSES = []

def check(name, got, want, tol=5e-4):
    if got is None or want is None:
        FAILS.append(f"{name}: missing value got={got} want={want}")
        print(f"  FAIL {name}: got={got} want={want}")
        return
    if abs(got - want) <= tol:
        PASSES.append(name)
        print(f"  ok   {name}: {got:.4f} == {want:.4f}")
    else:
        FAILS.append(f"{name}: got {got:.6f} want {want:.6f}")
        print(f"  FAIL {name}: got={got:.6f} want={want:.6f}")

def flag(msg):
    FLAGS.append(msg)
    print(f"  FLAG {msg}")

# ---------------------------------------------------------------- §1 rarity
print("== §1.1-1.3 Rarity candidates R1/R2/R3 (Table 1.1) ==")
C, PREF, M, Z, S = 1.60, 0.50, 50, 1.645, 2.2

def logit(p): return math.log(p / (1 - p))

def p_upper(phat, neff):
    if neff == 0:
        return PREF, PREF
    ptilde = (neff * phat + M * PREF) / (neff + M)
    se = math.sqrt(ptilde * (1 - ptilde) / (neff + M))
    return ptilde, min(PREF, ptilde + Z * se)

def rar_R1(pu):
    d = max(0.0, logit(PREF) - logit(pu))
    return 1 + (C - 1) * math.tanh(d / S)

def rar_R2(pu):
    return min(C, 1 + 0.25 * max(0.0, math.log(PREF / pu)))

def rar_R3(pu):
    return 1 + (C - 1) * max(0.0, 1 - pu / PREF)

# (phat, neff, ptilde, pupper, R1, R2, R3) -- None phat = unsupported
rows = [
    (None, 0, 0.5000, 0.5000, 1.0000, 1.0000, 1.0000),
    (0.010, 10, 0.4183, 0.5000, 1.0000, 1.0000, 1.0000),
    (0.050, 20, 0.3714, 0.4664, 1.0366, 1.0174, 1.0403),
    (0.050, 100, 0.2000, 0.2537, 1.2727, 1.1696, 1.2955),
    (0.010, 1516, 0.0256, 0.0322, 1.5479, 1.6000, 1.5613),
    (0.023, 1516, 0.0382, 0.0462, 1.5280, 1.5954, 1.5446),
    (0.064, 1516, 0.0779, 0.0891, 1.4707, 1.4313, 1.4931),
    (0.159, 1516, 0.1699, 0.1855, 1.3520, 1.2479, 1.3774),
    (0.270, 1516, 0.2773, 0.2960, 1.2248, 1.1311, 1.2449),
    (0.493, 1516, 0.4932, 0.5000, 1.0000, 1.0000, 1.0000),
    (0.500, 1516, 0.5000, 0.5000, 1.0000, 1.0000, 1.0000),
    # doc prints "≥ 0.500" for ptilde on the common rows below; only p_upper/rar are pinned
    (0.720, 1516, None, 0.5000, 1.0000, 1.0000, 1.0000),
    (0.828, 1516, None, 0.5000, 1.0000, 1.0000, 1.0000),
]
for (ph, ne, pt_w, pu_w, r1_w, r2_w, r3_w) in rows:
    if ph is None:
        pt, pu = PREF, PREF
    else:
        pt, pu = p_upper(ph, ne)
    if pt_w is not None:
        check(f"ptilde ph={ph} n={ne}", pt, pt_w, tol=5e-4)
    check(f"p_upper ph={ph} n={ne}", pu, pu_w, tol=5e-4)
    check(f"R1 ph={ph} n={ne}", rar_R1(pu), r1_w, tol=5e-4)
    check(f"R2 ph={ph} n={ne}", rar_R2(pu), r2_w, tol=5e-4)
    check(f"R3 ph={ph} n={ne}", rar_R3(pu), r3_w, tol=5e-4)

# R2 clip threshold: 1+0.25*ln(0.5/p)=1.6 -> p = 0.5*exp(-2.4)
print(f"  info R2 clip threshold p = {0.5*math.exp(-2.4):.5f} (doc: <= 0.045)")
check("R2 clip threshold", 0.5 * math.exp(-2.4), 0.045, tol=5e-4)

# R1 invariants: bounds, monotonicity on (0, 0.5), exact fallback
print("== §1.3 R1 invariants ==")
grid_ok = all(1.0 <= rar_R1(p / 1000) < C for p in range(1, 500))
print(f"  info R1 in [1, C) on (0, 0.5) grid: {grid_ok}")
prev = None; mono = True
for i in range(1, 500):
    v = rar_R1(i / 1000)
    if prev is not None and v > prev + 1e-12: mono = False
    prev = v
print(f"  info R1 strictly decreasing in p_upper on (0, 0.5): {mono}")
if not (grid_ok and mono): FAILS.append("R1 bounds/monotonicity")

print("== §1.4 F33 + all-operations check ==")
# F33: two equal-share topics, rar 1.5 qualifying at 0.80, rar 1.0 non-qualifying
def ms_fs(topics):
    # topics: (share, fav, rar, s, qualifies)
    num = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics if q)
    den = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics)
    fsn = sum(sh * fv * rr * s for (sh, fv, rr, s, q) in topics if q)
    return num / den, fsn / num
ms, fs = ms_fs([(0.5, 1.0, 1.5, 0.80, True), (0.5, 1.0, 1.0, 0.0, False)])
check("F33 MS", ms, 0.60, tol=1e-9); check("F33 FS", fs, 0.80, tol=1e-9)
# All-ops: T1 rar=1.5 fav=1.25; T2-T4 rar=1 fav=1; equal shares 0.25
# bow-tie: T1 0.80, T2 0.40, T3/T4 non-qual
for rar1, (ms_w, fs_w) in [(1.0, (0.5294, 0.6222)), (1.5, (0.5897, 0.6609))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.80, True), (0.25, 1.0, 1.0, 0.40, True),
                    (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"bow-tie rar={rar1} MS", ms, ms_w, tol=5e-4); check(f"bow-tie rar={rar1} FS", fs, fs_w, tol=5e-4)
for rar1, (ms_w, fs_w) in [(1.0, (0.5294, 0.6667)), (1.5, (0.5897, 0.6957))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.80, True), (0.25, 1.0, 1.0, 0.50, True),
                    (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"circle-dot rar={rar1} MS", ms, ms_w, tol=5e-4); check(f"circle-dot rar={rar1} FS", fs, fs_w, tol=5e-4)
for rar1, (ms_w, fs_w) in [(1.0, (0.5294, 0.5222)), (1.5, (0.5897, 0.5609))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.70, True), (0.25, 1.0, 1.0, 0.0, False),
                    (0.25, 1.0, 1.0, 0.30, True), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"circle-minus rar={rar1} MS", ms, ms_w, tol=5e-4); check(f"circle-minus rar={rar1} FS", fs, fs_w, tol=5e-4)

print("== §1.2 EMPIRICAL prevalence audit (sexcapades.json) ==")
sex = json.load(open("app/data/skins/sexcapades.json"))
def count_topics(d):
    n = [0]
    def walk(x):
        if isinstance(x, dict):
            if isinstance(x.get("topics"), list): n[0] += len(x["topics"])
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(d.get("categories", []))
    return n[0]
ntop = count_topics(sex)
print(f"  info sexcapades topics: {ntop} (doc: 370)")
check("sexcapades topic count", float(ntop), 370.0, tol=0.5)
prev = sex["prevalence"]
print(f"  info prevalence entries: {len(prev)} (doc: 29)")
joyal = {k: v for k, v in prev.items() if "Joyal" in v["source"]}
lehm = {k: v for k, v in prev.items() if "Lehmiller" in v["source"]}
print(f"  info Joyal entries: {len(joyal)} (doc: 27); Lehmiller: {len(lehm)} (doc: 2)")
check("Joyal count", float(len(joyal)), 27.0, tol=0.5)
check("Lehmiller count", float(len(lehm)), 2.0, tol=0.5)
n_pu_half = sum(1 for v in joyal.values() if p_upper(v["pct"] / 100, 1516)[1] >= 0.50)
n_enh = sum(1 for v in joyal.values() if rar_R1(p_upper(v["pct"] / 100, 1516)[1]) > 1.0)
print(f"  info Joyal p_upper>=0.50: {n_pu_half} (doc: 9); rar>1: {n_enh} (doc: 18)")
check("Joyal p_upper>=0.5 count", float(n_pu_half), 9.0, tol=0.5)
check("Joyal rar>1 count", float(n_enh), 18.0, tol=0.5)
aliased = [k for k, v in joyal.items() if v["pct"] == 27.0]
print(f"  info 27.0% aliased items: {sorted(aliased)} (doc: 6 items)")
check("aliased 27.0% count", float(len(aliased)), 6.0, tol=0.5)
print(f"  info enhanced share of catalog: {n_enh}/{ntop} = {100*n_enh/ntop:.2f}% (doc: 4.9%)")
# R1 distribution over the 27 Joyal topics (per-operation distribution evidence)
r1s = sorted(rar_R1(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values())
print(f"  info R1 over Joyal topics: min {r1s[0]:.4f} median {r1s[len(r1s)//2]:.4f} "
      f"max {r1s[-1]:.4f}; >1.4: {sum(1 for x in r1s if x > 1.4)}; >1.2: {sum(1 for x in r1s if x > 1.2)}; "
      f"==1.0: {sum(1 for x in r1s if x == 1.0)}")
r2s = sorted(rar_R2(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values())
r3s = sorted(rar_R3(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values())
print(f"  info R2 at cap 1.6: {sum(1 for x in r2s if x >= 1.6)} of 27; R3 max {r3s[-1]:.4f}")
pol = json.load(open("app/data/skins/poliscapades.json"))
ntot_p = count_topics(pol)
npop = [0]
def walkp(x):
    if isinstance(x, dict):
        if isinstance(x.get("topics"), list):
            for t in x["topics"]:
                if "popularity" in t: npop[0] += 1
        for v in x.values(): walkp(v)
    elif isinstance(x, list):
        for v in x: walkp(v)
walkp(pol.get("categories", []))
print(f"  info polis topics: {ntot_p} (doc: 111); per-topic popularity: {npop[0]} (doc: 13)")
check("polis topic count", float(ntot_p), 111.0, tol=0.5)
check("polis popularity count", float(npop[0]), 13.0, tol=0.5)
print(f"  info fetlife values: {len(sex['popularity']['fetlife']['values'])} (doc: 325)")
check("fetlife values", float(len(sex["popularity"]["fetlife"]["values"])), 325.0, tol=0.5)

# ---------------------------------------------------------------- §2 kinkiness
print("== §2.2-2.3 Kinkiness candidates + archetype table ==")
def u_of_p(phat, neff=1516):
    return math.tanh(max(0.0, logit(PREF) - logit(p_upper(phat, neff)[1])) / S)
check("u(0.05)", u_of_p(0.05), 0.8160, tol=5e-4)
check("u(0.30)", u_of_p(0.30), 0.3195, tol=5e-4)
check("u(0.80)", u_of_p(0.80), 0.0000, tol=5e-4)
# synthetic catalog: 50 common u=0, 30 mod u=0.3195, 20 rare u=0.8160
U_C, U_M, U_R = 0.0, u_of_p(0.30), u_of_p(0.05)
def kink_metrics(rated):
    # rated: list of (u, p_plus, h, conv) over charted non-limited topics; unmeasured -> u=None
    cred = [(u, p, h) for (u, p, h, c) in rated if u is not None]
    unc = [(u, p, h) for (u, p, h, c) in rated if u is not None and u > 0]
    pos = [(u, p, h) for (u, p, h, c) in rated if u is not None and p > 0]
    def k1():
        if not cred: return None
        return sum(h * p * u for (u, p, h) in cred) / sum(h for (u, p, h) in cred)
    def k2():
        if not unc: return None
        return sum(h * p * u for (u, p, h) in unc) / sum(h for (u, p, h) in unc)
    def k3():
        if not pos: return None
        return sum(h * p * u for (u, p, h) in pos) / sum(h * p for (u, p, h) in pos)
    enth = sum(h * p for (u, p, h, c) in rated) / sum(h for (u, p, h, c) in rated) if rated else None
    conv = sum(h * c for (u, p, h, c) in rated) / sum(h for (u, p, h, c) in rated) if rated else None
    return k1(), k2(), k3(), enth, conv
def T(u, p, h=1, c=None):
    return (u, p, h, p if c is None else c)
def fmt(x): return "unavailable" if x is None else f"{100*x:.1f}%"
cases = {
    "Common-Only Max": ([T(U_C, 1.0)] * 10, (0.0, None, 0.0, 1.0, 1.0)),
    "Rare-Only Max": ([T(U_R, 1.0)] * 10, (0.816, 0.816, 0.816, 1.0, 1.0)),
    "Mod-Only Max": ([T(U_M, 1.0)] * 10, (0.319, 0.319, 0.319, 1.0, 1.0)),
    "Unmeasured-Only Max": ([T(None, 1.0)] * 10, (None, None, None, 1.0, 1.0)),
    "Broad Kinkster": ([T(U_C, 0.8)] * 50 + [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30,
                       (0.204, 0.409, 0.269, 0.76, 0.76)),
    "Broad common=0": ([T(U_C, 0.0)] * 50 + [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30,
                       (0.204, 0.409, 0.568, 0.36, 0.36)),
    "Broad common unrated": ([T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30,
                             (0.409, 0.409, 0.568, 0.72, 0.72)),
    "Vanilla Enthusiast": ([T(U_C, 0.8)] * 50 + [T(U_M, 0.0)] * 30 + [T(U_R, 0.0)] * 20,
                           (0.0, 0.0, 0.0, 0.40, 0.40)),
    "Niche Specialist": ([T(U_R, 1.0)] * 2 + [T(U_R, 0.0, 1, 0.5)] * 18 + [T(U_M, 0.0, 1, 0.5)] * 30
                         + [T(U_C, 0.0, 1, 0.5)] * 50, (0.016, 0.033, 0.816, 0.02, 0.51)),
    "All-Averse": ([T(U_C, 0.0, 1, 0.8)] * 50 + [T(U_M, 0.0, 1, 0.8)] * 30 + [T(U_R, 0.0, 1, 0.8)] * 20,
                   (0.0, 0.0, None, 0.0, 0.80)),
}
for name, (rated, want) in cases.items():
    got = kink_metrics(rated)
    for label, g, w in zip(["K1", "K2", "K3", "Enth", "Conv"], got, want):
        if w is None:
            ok = g is None
            print(f"  {'ok  ' if ok else 'FAIL'} {name} {label}: got={fmt(g)} want=unavailable")
            if not ok: FAILS.append(f"{name} {label}")
        else:
            check(f"{name} {label}", g, w, tol=1.5e-3)
# K2 no-penalty properties (Case A: rated common 0 -> +80; Case B: newly rate 50 common)
base = [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30
a0 = kink_metrics(base + [T(U_C, 0.0)] * 50)
a1 = kink_metrics(base + [T(U_C, 0.8)] * 50)
print(f"  info Case A K1 {fmt(a0[0])} -> {fmt(a1[0])}; K2 {fmt(a0[1])} -> {fmt(a1[1])}; "
      f"K3 {fmt(a0[2])} -> {fmt(a1[2])} (doc: K1/K2 flat, K3 56.8->26.9)")
check("Case A K2 flat", a1[1], a0[1], tol=1e-9)
b0 = kink_metrics(base)
b1 = kink_metrics(base + [T(U_C, 0.8)] * 50)
print(f"  info Case B K1 {fmt(b0[0])} -> {fmt(b1[0])}; K2 {fmt(b0[1])} -> {fmt(b1[1])} (doc: K1 40.9->20.4, K2 flat)")
check("Case B K2 flat", b1[1], b0[1], tol=1e-9)
check("Case B K1 drops", b1[0], 0.204, tol=1.5e-3)
# Real coverage: how many of the 18 uncommon topics do bundled samples rate?
# (ratings are keyed by topic id in payload.ratings; prevalence keys are topic names)
uncommon_names = {k for k, v in joyal.items()
                  if rar_R1(p_upper(v["pct"] / 100, 1516)[1]) > 1.0}
id2name = {}
def walkids(x):
    if isinstance(x, dict):
        if isinstance(x.get("topics"), list):
            for t in x["topics"]: id2name[t["id"]] = t["name"]
        for v in x.values(): walkids(v)
    elif isinstance(x, list):
        for v in x: walkids(v)
walkids(sex.get("categories", []))
uncommon_ids = {tid for tid, nm in id2name.items() if nm in uncommon_names}
print(f"  info uncommon Joyal topics: {len(uncommon_names)}; credible-catalog share {100*len(uncommon_names)/ntop:.1f}% "
      f"(doc K2 gate: provisional if <25%)")
samples = sex.get("samples", {})
print(f"  info bundled samples: {len(samples)}")
sitems = list(samples.items()) if isinstance(samples, dict) else [(s.get("id"), s) for s in samples]
n_unc_all = []
for sid, s in sitems:
    ratings = s.get("payload", {}).get("ratings", {}) if isinstance(s, dict) else {}
    n_rated = len(ratings)
    n_unc = sum(1 for k in ratings if k in uncommon_ids)
    n_unc_all.append(n_unc)
    print(f"    sample {sid}: rated {n_rated}, of which uncommon-credible {n_unc}")
print(f"  info samples with |E_unc|>=5 (K2 minEligibleTopics): "
      f"{sum(1 for n in n_unc_all if n >= 5)} of {len(n_unc_all)}; "
      f"max |E_unc| = {max(n_unc_all) if n_unc_all else 0}")

# ---------------------------------------------------------------- §3 appetite
print("== §3.2-3.3 Appetite H1/H2 vs F32-A/B (Table 3.1) ==")
GP, GM = 0.55, 0.70
def z_of(ag, ar):
    def g(u):
        if u is None or u == 0: return 0.0
        return (GP if u >= 0 else GM) * (u / 100.0)
    return (g(ag) + g(ar)) / 2
def h1(s, ag, ar):
    if s == 0: return 0.0
    z = z_of(ag, ar)
    if z > 0:
        if s == 1: return 1.0
        ez = math.exp(z)
        return ez * s / ((1 - s) + ez * s)
    if z < 0: return s * math.exp(z)
    return s
def h2(s, ag, ar, ap=0.60, am=0.50):
    if s == 0: return 0.0
    def g(u):
        if u is None or u == 0: return 0.0
        return (ap if u >= 0 else am) * (u / 100.0)
    z = (g(ag) + g(ar)) / 2
    if z > 0: return s + z * s * (1 - s)
    return s * max(0.0, 1 + z)
def f32a(s, ag, ar):
    known = [a for a in (ag, ar) if a is not None]
    f = 1.0 if not known else 1 + min(known) / 200.0
    return min(1.0, s * f)
def f32b(s, ag, ar):
    f = 1.0
    for a in (ag, ar):
        if a is not None: f *= (1 + a / 200.0)
    return min(1.0, s * f)
TAU = 0.10
table31 = [
    ("F30", 0.80, (0, None), 0.8000, 0.8000, 0.8000, 0.8000),
    ("F30b", 0.80, (0, 0), 0.8000, 0.8000, 0.8000, 0.8000),
    ("F27", 0.80, (50, None), 0.8211, 0.8240, 1.0000, 1.0000),
    ("F27b", 0.80, (50, 50), 0.8404, 0.8480, 1.0000, 1.0000),
    ("hi-mut-pos", 0.80, (100, 100), 0.8739, 0.8960, 1.0000, 1.0000),
    ("headroom .90", 0.90, (100, 100), 0.9398, 0.9540, 1.0000, 1.0000),
    ("headroom .95", 0.95, (100, 100), 0.9705, 0.9785, 1.0000, 1.0000),
    ("END s=1 mut-pos", 1.00, (100, 100), 1.0000, 1.0000, 1.0000, 1.0000),
    ("END s=1 1-neg", 1.00, (-50, None), 0.8395, 0.8750, 0.7500, 0.7500),
    ("END s=1 both-50", 1.00, (-50, -50), 0.7047, 0.7500, 0.7500, 0.5625),
    ("END s=1 both-100", 1.00, (-100, -100), 0.4966, 0.5000, 0.5000, 0.2500),
    ("END s=1 mixed", 1.00, (50, -50), 0.9632, 1.0000, 0.7500, 0.9375),
    ("F32(1)", 0.64, (50, None), 0.6710, 0.6746, 0.8000, 0.8000),
    ("F32(2a)", 0.64, (50, 50), 0.7006, 0.7091, 0.8000, 1.0000),
    ("F32(2b)", 0.64, (100, 100), 0.7550, 0.7782, 0.9600, 1.0000),
    ("F32(3)", 0.64, (-50, -50), 0.4510, 0.4800, 0.4800, 0.3600),
    ("F32(4)", 0.64, (50, -50), 0.6164, 0.6458, 0.4800, 0.6000),
    ("F32(5)", 0.64, (-50, None), 0.5373, 0.5600, 0.4800, 0.4800),
    ("F32(6)", 0.64, (0, None), 0.6400, 0.6400, 0.6400, 0.6400),
    ("CROSS-UP", 0.08, (100, 100), 0.1310, 0.1242, 0.1200, 0.1800),
    ("BELOW-tau", 0.06, (100, 100), 0.0996, 0.0938, 0.0900, 0.1350),
    ("CROSS-DOWN", 0.12, (-100, -100), 0.0596, 0.0600, 0.0600, 0.0300),
    ("STILL-QUAL", 0.15, (-50, -50), 0.1057, 0.1125, 0.1125, 0.0844),
    ("ZERO-BASE", 0.00, (100, 100), 0.0000, 0.0000, 0.0000, 0.0000),
]
for name, s, (ag, ar), w1, w2, wa, wb in table31:
    check(f"{name} H1", h1(s, ag, ar), w1, tol=5e-4)
    check(f"{name} H2", h2(s, ag, ar), w2, tol=5e-4)
    check(f"{name} F32-A", f32a(s, ag, ar), wa, tol=5e-4)
    check(f"{name} F32-B", f32b(s, ag, ar), wb, tol=5e-4)
# H1 distinguishes all six F32 cases; A collapses (3),(4),(5)
h1s = [h1(0.64, ag, ar) for (ag, ar) in [(50, None), (50, 50), (-50, -50), (50, -50), (-50, None), (0, None)]]
print(f"  info H1 F32 six values distinct: {len(set(round(x, 4) for x in h1s)) == 6} { [round(x,4) for x in h1s] }")
print(f"  info F32-A (3),(4),(5) collapse: {[f32a(0.64, ag, ar) for (ag, ar) in [(-50,-50),(50,-50),(-50,None)]]}")
# Table 3.2 sensitivity
print("== Table 3.2 gain sensitivity ==")
for (gp, gm), w in [((0.45, 0.55), (0.8174, 0.7596, 0.6242, 0.1200, 0.0692)),
                    ((0.55, 0.55), (0.8211, 0.7596, 0.6400, 0.1310, 0.0692)),
                    ((0.55, 0.70), (0.8211, 0.7047, 0.6164, 0.1310, 0.0596)),
                    ((0.60, 0.80), (0.8229, 0.6703, 0.6088, 0.1368, 0.0539)),
                    ((0.65, 0.90), (0.8247, 0.6376, 0.6012, 0.1428, 0.0488))]:
    GP, GM = gp, gm
    got = (h1(0.80, 50, None), h1(1.00, -50, -50), h1(0.64, 50, -50),
           h1(0.08, 100, 100), h1(0.12, -100, -100))
    for lbl, g, ww in zip(["F27", "END", "mixed", "up", "down"], got, w):
        check(f"gains {gp},{gm} {lbl}", g, ww, tol=5e-4)
GP, GM = 0.55, 0.70
# 3-member group threshold test
print("== §3.3 3-member group test ==")
lab = h1(0.08, 100, 100); lac = h1(0.10, 100, -100)
check("A->B cross-up", lab, 0.1310, tol=5e-4)
check("A->C cross-down", lac, 0.0928, tol=5e-4)
print(f"  info A->B qualifies: {lab >= TAU}; A->C qualifies: {lac >= TAU}")
# H1 invariants on a dense grid
print("== §3.2 H1 invariants (dense grid) ==")
bad = 0
for si in range(0, 101):
    s = si / 100
    for ag in range(-100, 101, 10):
        for ar in range(-100, 101, 10):
            v = h1(s, ag if ag != 0 else None, ar if ar != 0 else None)
            if not (0.0 <= v <= 1.0): bad += 1
            if s == 0 and v != 0.0: bad += 1
print(f"  info grid bound violations: {bad} (want 0)")
if bad: FAILS.append("H1 grid bounds")
# continuity at z=0: both branches give s
print(f"  info H1 continuity at z=0: h1(0.8,0,None)={h1(0.8,0,None)} h1(0.8,None,None)={h1(0.8,None,None)}")
# monotonicity in s and in each appetite
mono_s = all(h1((i+1)/100, 50, -50) >= h1(i/100, 50, -50) for i in range(100))
mono_a = all(h1(0.64, a+10, -50) >= h1(0.64, a, -50) for a in range(-100, 90, 10))
print(f"  info H1 monotone in s: {mono_s}; monotone in giver appetite: {mono_a}")
if not (mono_s and mono_a): FAILS.append("H1 monotonicity")
# tau sensitivity: qualification flips for the F32/Table-3.1 cases, per candidate
print("== tau sensitivity (H1 / F32-A / F32-B), tau in {0.05, 0.10, 0.15} ==")
for tau in (0.05, 0.10, 0.15):
    flips = {"H1": 0, "A": 0, "B": 0}
    for name, s, (ag, ar), *_ in table31:
        if s == 0: continue
        for key, fn in (("H1", h1), ("A", f32a), ("B", f32b)):
            if (fn(s, ag, ar) >= 0.10) != (fn(s, ag, ar) >= tau): flips[key] += 1
    print(f"  info tau={tau}: qualification flips vs tau=0.10 over {len(table31)-1} cases: {flips}")

# ---------------------------------------------------------------- §4 tiers
print("== §4.1 directional projection (partial-pole check) ==")
# A advocates {P1:60,P2:40,P3:0}, I=80 (sender intensity unused by the formula as written)
w = [0.6, 0.4, 0.0]
def d_scaled(rec, rB):
    # rec: dict pole->value/100 or None if missing; q = rec/100 per worked example
    ks = [k for k, v in rec.items() if v is not None]
    cov = sum(w[k] for k in ks)
    if cov == 0: return None, cov, None
    ssum = sum(w[k] * rec[k] for k in ks)
    ds = rB * ssum
    return ds, cov, ds / cov
ds, cov, dc = d_scaled({0: 0.80, 1: 0.20, 2: 0.0}, 0.80)
check("partial-pole full d_scaled", ds, 0.4480, tol=1e-9); check("partial-pole full d_cond", dc, 0.4480, tol=1e-9)
ds, cov, dc = d_scaled({0: 0.80, 1: None, 2: None}, 0.80)
check("partial-pole partial d_scaled", ds, 0.3840, tol=1e-9); check("partial-pole partial d_cond", dc, 0.6400, tol=1e-9)
print(f"  info partial coverage: {cov} (doc: 0.60)")
ds, cov, dc = d_scaled({0: None, 1: None, 2: 1.00}, 0.80)
print(f"  info P3-only: d={ds} cov={cov} (doc: unknown, no_covered_advocated_poles)")
if ds is not None: FAILS.append("P3-only should be unknown")
flag("§4.1: q_k^B is never defined in prose; the worked example pins q=rec/100 only "
     "via the partial case (simplex-normalised q would give 0.4800/0.8000, not 0.3840/0.6400). "
     "Sender intensity I_A=80 is given in the example but never enters d_scaled, unlike "
     "Rev 4 §4.2 flows which use relevanceFactor(intensity_A, intensity_B). The two "
     "d_scaled variants (simplex vs signed guard) carry no selection rule.")
print("== §4.2-4.4 W1 within-tier scores (Table 4.1) ==")
TH, BA, BM, BAS, DO = 1.0, 0.50, 0.70, 0.60, 1.00
def tier_of(d1, d2, eps=0.0):
    def e(d): return 0.0 if d is None or abs(d) <= eps else d
    o1, o2 = max(0.0, e(d1)), max(0.0, e(d2))
    n1, n2 = max(0.0, -e(d1)), max(0.0, -e(d2))
    if o1 > 0 and o2 > 0: return 1, o1, o2, n1, n2
    if (o1 > 0) != (o2 > 0) and n1 == 0 and n2 == 0: return 2, o1, o2, n1, n2
    if o1 == 0 and o2 == 0 and n1 == 0 and n2 == 0: return 3, o1, o2, n1, n2
    if n1 > 0 and n2 > 0: return 0, o1, o2, n1, n2  # ring
    return 4, o1, o2, n1, n2
def w1_score(s, d1, d2, eps=0.0):
    t, o1, o2, n1, n2 = tier_of(d1, d2, eps)
    if t == 0: return None
    if t == 1:
        obar = (o1 + o2) / 2
        return (s ** TH) * (1 + BA * obar + BM * math.sqrt(o1 * o2)) / (1 + BA + BM)
    if t == 2:
        return (s ** TH) * (1 + BAS * max(o1, o2)) / (1 + BAS)
    if t == 3: return s
    return (s ** TH) * (1 + BAS * max(o1, o2)) / ((1 + BAS) * (1 + DO * max(n1, n2)))
t41 = [
    ("T1", 0.80, 0.8, 0.8, 1, 0.7127), ("T2", 0.80, 0.4, 0.4, 1, 0.5382),
    ("T3", 0.50, 0.8, 0.8, 1, 0.4455), ("T4", 0.80, 0.8, 0.0, 2, 0.7400),
    ("T5", 0.80, 0.8, None, 2, 0.7400), ("T6", 0.90, None, None, 3, 0.9000),
    ("T7", 0.80, 0.0, None, 3, 0.8000), ("T8", 0.80, 0.8, -0.5, 4, 0.4933),
    ("T9", 0.80, 0.0, -0.5, 4, 0.3333), ("T10", 0.80, None, -0.9, 4, 0.2632),
]
for name, s, d1, d2, tw, sw in t41:
    t = tier_of(d1, d2)[0]
    check(f"{name} tier", float(t), float(tw), tol=0.5)
    check(f"{name} W1 score", w1_score(s, d1, d2), sw, tol=5e-4)
# E receipts
check("T8 E_one", 0.80 * 0.5, 0.4000, tol=1e-9)
check("T10 E_one", 0.80 * 0.9, 0.7200, tol=1e-9)
check("T11 E_mut", 0.80 * math.sqrt(0.64), 0.6400, tol=1e-9)
# distinguishing case M1 vs M2
wm = w1_score(0.30, 0.2, -0.8); dp = w1_score(0.90, 0.0, -0.2)
check("weak_mixed M1 score", wm, 0.1167, tol=5e-4)
check("deep_pure_obstacle score", dp, 0.4688, tol=5e-4)
print(f"  info M1: deep_pure {dp:.4f} ranks above weak_mixed {wm:.4f} (same tier 4); "
      f"M2 would invert them by tier alone")
flag("§4.2 TIER SPLIT vs Rev 4 + shipped build: v2 ranks asymmetric openings (Tier 2) "
     "ABOVE neutral (Tier 3). Rev 4 §7.3 tier (2) reads 'receptivity missing or explicitly "
     "zero on a side' — a (+0.8, 0) topic falls in that neutral tier as written, ordered by "
     "s_⊖ among neutrals — and the shipped build (05b1-sync-compute.js sxExplorationTier, "
     "comment: 'both neutral, or one-sided receptivity — these rank on the feud alone') "
     "collapses asymmetric + neutral into ONE tier. v2's split is a new ordering choice, "
     "presented as 'Per Rev 4 §7.3, F37' without flagging the departure; it observably "
     "reorders cases (Table 4.1 #4 s=0.80 asym outranks #6 s=0.90 neutral). Needs an explicit "
     "owner/Rev 4.1 decision (the owner's 'asymmetric openings valuable' supports the split; "
     "the build implements the collapse).")
flag("§4.2: Tier-1 ō (o-bar) is never defined; every worked mutual case is symmetric "
     "(o1==o2), so mean vs min vs max cannot be distinguished from the numbers. An "
     "asymmetric mutual case (+0.9/+0.2) is needed to pin it.")
# G1/G2 group extension
print("== §4.4 group extension G1/G2 ==")
# N=3: A-B mutual open (+0.8,+0.8) s=0.8 -> 0.7127; A-C entrenched (-0.8,-0.8)
g1_within = w1_score(0.80, 0.8, 0.8)
check("G1 within-tier (A-B only in tier)", g1_within, 0.7127, tol=5e-4)
g2_claim = 0.3564
print(f"  info G2 asserted within-tier 0.3564 = 0.7127/2 (mean with entrenched pair scored 0); "
      f"no G2 within-tier formula is stated in the text")
flag("§4.4: G2's within-tier score 0.3564 is asserted without a formula (it equals the mean "
     "of 0.7127 and 0 over the two opposing pairs, but the text never says entrenched pairs "
     "score 0 in that mean). G1's 's-weighted mean of pairs in that tier' is untestable from "
     "the single-pair example.")
flag("§4.4 group best-opening (G1) masks participation breadth by design: a topic with one "
     "open pair and two entrenched pairs stays Queue Tier 1 at the open pair's score, the "
     "entrenched pairs visible only as a diagnostic count. That is the disclosed facilitation "
     "tradeoff; G2 is the conservative alternative. No per-operation participation-weighted "
     "variant is costed.")
# Deadband replication: Table 4.1 items as the base set; 500 Gaussian perturbations sigma=0.05
print("== §4.4 deadband simulation replication (seeded; base = Table 4.1 queue items) ==")
base_items = [(s, d1, d2) for (_, s, d1, d2, _, _) in t41]
def queue_order(items, eps):
    # returns ordered list of item indices (identity = index, not s: several items share s=0.80)
    scored = []
    for i, (s, d1, d2) in enumerate(items):
        t = tier_of(d1, d2, eps)[0]
        if t == 0: continue
        scored.append((t, w1_score(s, d1, d2, eps), i))
    scored.sort(key=lambda x: (x[0], -x[1], x[2]))
    return [x[2] for x in scored]
def kendall(a, b):
    # Kendall tau between two orderings, restricted to indices present in both
    # (a perturbed item can leave the queue for the ring, so the sets differ)
    common = [i for i in a if i in set(b)]
    n = len(common); conc = disc = 0
    pos = {v: i for i, v in enumerate(b)}
    for i in range(n):
        for j in range(i + 1, n):
            if (pos[common[i]] - pos[common[j]]) * (i - j) > 0: conc += 1
            else: disc += 1
    return (conc - disc) / (conc + disc) if conc + disc else 1.0
for eps in (0.00, 0.03, 0.05, 0.08):
    taus, flips = [], []
    for seed in range(5):
        rng = random.Random(1000 + seed)
        base_tiers = [tier_of(d1, d2, eps)[0] for (s, d1, d2) in base_items]
        base_q = queue_order(base_items, eps)
        fcount = 0; tcount = 0; taus_rep = []
        for _ in range(500):
            pert = [(s,
                     None if d1 is None else d1 + rng.gauss(0, 0.05),
                     None if d2 is None else d2 + rng.gauss(0, 0.05)) for (s, d1, d2) in base_items]
            pt = [tier_of(d1, d2, eps)[0] for (s, d1, d2) in pert]
            fcount += sum(1 for a, b in zip(base_tiers, pt) if a != b); tcount += len(base_tiers)
            taus_rep.append(kendall(base_q, queue_order(pert, eps)))
        flips.append(100 * fcount / tcount); taus.append(sum(taus_rep) / len(taus_rep))
    print(f"  info eps={eps:.2f}: tier-flip {min(flips):.1f}-{max(flips):.1f}% (mean {sum(flips)/len(flips):.1f}%), "
          f"Kendall tau {min(taus):.4f}-{max(taus):.4f} (doc: eps=0: 40.4%/0.8645; 0.03: 27.3%/0.9050; "
          f"0.05: 17.2%/0.9382; 0.08: 6.8%/0.9718)")
flag("§4.4 deadband numbers are NOT reproducible from the document: no base item set, no seed, "
     "no definition of 'tier-flip rate' (items vs runs), no Kendall-tau item set. The replication "
     "above (Table 4.1 items, 5 seeds x 500 reps) is the closest reproducible analogue; its "
     "values must be compared by the reader against the doc's. Direction (deadband cuts flips) "
     "is plausible; exact figures are unverifiable as stated.")
print("== deadband: deliberate small ratings (commission requirement) ==")
print("  info widget resolution (verified in code): wheel step 10 (50 with shift), slider integer "
      "steps; first receptivity placement defaults to intensity 70.")
for eps in (0.00, 0.03, 0.05, 0.08):
    swallowed = [v for v in range(-100, 101) if v != 0 and abs(v / 100) <= eps]
    print(f"  info eps={eps:.2f} neutralises deliberate integer placements in "
          f"[{min(swallowed) if swallowed else 0}, {max(swallowed) if swallowed else 0}] "
          f"({len(swallowed)} values) — e.g. a deliberate +5 is erased at eps=0.05/0.08, kept at eps=0.03")
flag("§4.4 deadband analysis is one-sided: it prices the benefit (fewer jitter tier-flips) but "
     "not the cost (deliberate micro-placements neutralised) and never grounds 'realistic widget "
     "resolution' — wheel steps are 10, so deliberate wheel placements are multiples of 10 and "
     "survive eps<=0.08, but fine slider drags can place any integer 1..8, which eps=0.05/0.08 "
     "erase. Partial-coverage interaction (small d_scaled from low coverage, not low receptivity) "
     "is also unanalysed. No deadband recommendation can be settled on the jitter simulation alone.")
# ---------------------------------------------------------------- §0 guardrail
print("== §0 input-domain guardrail ==")
print("  info polygon widening to [-400,400] verified at 03f-polygon-widgets.js:817 and "
      "03f1-polygon-math.js:1129 (wheel step 10/50, slider integer steps).")
print("  info v2 references '§10 distribution tests' in §0/§1.1/§3.3, but v2 has no §10 "
      "(sections 0-6 only); the reference can only mean Rev 4's §10 plan.")
flag("Cross-reference: '§10' in v2 §0, §1.1, §3.3 points at a section this document does not "
     "contain (it is Rev 4's §10 distribution plan). Ambiguous as written; should cite "
     "'Rev 4 §10' explicitly. No per-operation distribution or threshold-sensitivity RESULTS "
     "are included in v2 itself — the commission asked the reviewer (this file) to include "
     "them where feasible; the rarity distribution, tau-sensitivity table and deadband "
     "replication above are that contribution, and the full dual-run still awaits a build.")
print("== §5 traceability spot-checks ==")
print("  info F27 under H1: 0.80 x f(+50) with H1's effective factor "
      f"{h1(0.80, 50, None)/0.80:.4f} -> {h1(0.80, 50, None):.4f} (Rev 4: f unapproved; "
      "H1 gives 0.8211 where F32-A/B saturate at the 1.00 cap — consistent with §5's note).")
print(f"  info F30 under H1: {h1(0.80, 0, None):.4f} (Rev 4: 0.80 unscaled)")

print()
print(f"RESULT: {len(PASSES)} checks passed, {len(FAILS)} failed, {len(FLAGS)} flags")
for f in FAILS: print("  FAILED:", f)
sys.exit(1 if FAILS else 0)
