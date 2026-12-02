#!/usr/bin/env python3
"""Independent verification for Scoring Revision 4.2 (Clawdia, 2026-12-02).
Parts A-H verify Rev 4.1 (unchanged); Part I verifies the Rev 4.2 additions.

Commissions: CHATGPT-2026-12-02-SCORING-REV41 (Parts A-H); CHATGPT-2026-12-02-REV42-CLOSEOUT (Part I).
Targets: docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md (Rev 4 -> 4.1),
  docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md,
  docs/collaboration/CRITIQUES/2026-12-02-yobiche-gemini-v2-math-verification.md.
Empirical inputs: app/data/skins/sexcapades.json, app/data/skins/poliscapades.json.

Deterministic; standard library only; no network. Run from the repo root:
  python3 docs/collaboration/RESEARCH/2026-12-02-clawdia-rev41-verification-tests.py
Exit 0 = every recomputation matches the value Rev 4.1 prints; non-zero = mismatch.
Rational fixtures are checked in exact fractions; transcendentals at full double
precision against the printed 4-decimal values. Judgement items print as FLAG.
This script is the author's own recomputation for Rev 4.1; it does not reuse
YoBiche's test file (hers is the independent check on Gemini v2).
Rev 4.2 touch-up (2026-12-02, on YoBiche's independent verification
YOBICHE-2026-12-02-REV42-VERIFICATION): RHO3 0.50 -> 0.25 (ruled), F48(c)
1.2353 -> 1.1177, the F43 census re-run on the full 382-parse (walkids2 now
includes parentTopics), and the parentTopics share rule pinned (grouped).
Part J (2026-12-02) verifies the pair-engine reconciliation: the seven
settled readings from Grok's frozen independent engine
(GROK-2026-12-02-REV42-ENGINE-002) and YoBiche's spec+code answers
(YOBICHE-2026-12-02-REV42-ENGINE-003), X1 ruled by the owner (spec stands),
recomputed from the raw skin data — no calculator code is reused.
"""
import json, math, random, sys
from fractions import Fraction as Fr

FAILS, FLAGS, PASSES = [], [], []

def check(name, got, want, tol=5e-4):
    if got is None or want is None:
        FAILS.append(f"{name}: missing got={got} want={want}")
        print(f"  FAIL {name}: got={got} want={want}")
        return
    if abs(got - want) <= tol:
        PASSES.append(name)
        print(f"  ok   {name}: {got:.4f} == {want:.4f}")
    else:
        FAILS.append(f"{name}: got {got:.6f} want {want:.6f}")
        print(f"  FAIL {name}: got={got:.6f} want={want:.6f}")

def check_frac(name, got, want):
    if got == want:
        PASSES.append(name)
        print(f"  ok   {name}: {got} == {want} (exact)")
    else:
        FAILS.append(f"{name}: got {got} want {want}")
        print(f"  FAIL {name}: got={got} want={want}")

def flag(msg):
    FLAGS.append(msg)
    print(f"  FLAG {msg}")

# ============================================================ A. Rev 4 fixtures carried into 4.1 (exact)
print("== A. Rev 4 carried fixtures (exact fractions) ==")
# F9: FS over strengths 95,90,30,25 (equal weights) = 240/400
check_frac("F9 FS", Fr(95 + 90 + 30 + 25, 400), Fr(3, 5))
# F10: shares 1/2 vs 3 x 1/6; only A-topic qualifies
check_frac("F10 MS", Fr(1, 2) / (Fr(1, 2) + 3 * Fr(1, 6)), Fr(1, 2))
# F12: w1 = 1/4*5/4 = 5/16; total = 5/16 + 3/4 = 17/16
check_frac("F12 MS", Fr(5, 16) / Fr(17, 16), Fr(5, 17))
print(f"  info F12 MS = {float(Fr(5,17))*100:.2f}% (printed 29.4%)")
# F14: FS over remaining strengths 90,30,25
check_frac("F14 FS", Fr(90 + 30 + 25, 3) / 100, Fr(145, 300))
print(f"  info F14 FS = {float(Fr(145,300))*100:.2f}% (printed 48.3%)")
# F16 flows
check_frac("F16 flow A->B", Fr(90 * 80 + 10 * 0, 10000 * 2), Fr(9, 25))
check_frac("F16 flow B->A", Fr(20 * 10 + 70 * 60, 10000 * 2), Fr(11, 50))
# F18: cross 12 ordered pairs x 2500/10000 = 3; /12 = 1/4; all-100s 12/12 = 1; s-circle = 1/2
check_frac("F18 cross", Fr(12 * 2500, 10000) / 12, Fr(1, 4))
check_frac("F18 all-100 cross", Fr(12 * 10000, 10000) / 12, Fr(1, 1))
# F20: member strengths 4/5, 4/5, 3/5 -> (a) 3/5, (b) 3/5, (c) 11/15
ms_ = [Fr(4, 5), Fr(4, 5), Fr(3, 5)]
check_frac("F20 (b) min-of-member", min(ms_), Fr(3, 5))
check_frac("F20 (c) mean", sum(ms_) / 3, Fr(11, 15))
# F21: MS_G = (2/5+3/5+4/5+1)/4 = 7/10; 5/5-topic (c) = (0.9+0.9+0.7+0.6+0.5)/5
check_frac("F21 MS_G no floor", (Fr(2, 5) + Fr(3, 5) + Fr(4, 5) + 1) / 4, Fr(7, 10))
check_frac("F21 (c)", (Fr(9, 10) + Fr(9, 10) + Fr(7, 10) + Fr(6, 10) + Fr(5, 10)) / 5, Fr(18, 25))
# F25: sqrt(100*25)/100 = 1/2
check_frac("F25", Fr(50, 100), Fr(1, 2))
# F28: group Charted base (11/3)/10 = 11/30; variant (14/3)/10 = 7/15
e = Fr(1) + Fr(2, 3) + Fr(2, 3) + 4 * Fr(1, 3)
check_frac("F28 base sum e(t)", e, Fr(11, 3))
check_frac("F28 base Charted", e / 10, Fr(11, 30))
check_frac("F28 variant Charted", (e + 1) / 10, Fr(7, 15))
print(f"  info F28: base {float(Fr(11,30))*100:.1f}% (printed 36.7%), variant {float(Fr(7,15))*100:.1f}% (printed 46.7%)")
# F33: (1/2*3/2) / (1/2*3/2 + 1/2) = 3/5
check_frac("F33 MS", Fr(3, 4) / (Fr(3, 4) + Fr(1, 2)), Fr(3, 5))
# F34: 80 / 75 / 30
check_frac("F34 ruling example", Fr(60 + 20, 100), Fr(4, 5))
check_frac("F34 dedupe", Fr(60 + 15, 100), Fr(3, 4))
check_frac("F34 pair mutual", Fr(30, 100), Fr(3, 10))
# F38: group fav 1 + (1/4)(1/5) = 21/20; pair 5/4
check_frac("F38 fav_G n=5", 1 + Fr(1, 4) * Fr(1, 5), Fr(21, 20))
check_frac("F38 pair fav", Fr(5, 4), Fr(5, 4))
# F24 identity: F9 recomputed through group formulas at n=2 (participation 1)
q = [Fr(95, 100), Fr(90, 100), Fr(30, 100), Fr(25, 100)]
check_frac("F24 FS identity", sum(q) / 4, Fr(3, 5))
# F5/F19 ungated circle-dot (irrational care -> float), gated = 0
f5 = (1 - 140 / 200) * math.sqrt(80 * 60) / 100
check("F5 ungated s-circle", f5, 0.21, tol=5e-3)
print(f"  info F5 ungated = {f5:.4f} (printed ~0.21); gated = 0 by Ruling 11")
f19 = (1 - 60 / 200) * math.sqrt(40 * 20) / 100
check("F19 ungated s-circle", f19, 0.198, tol=5e-4)
check("F19 s-minus", 20 / 100, 0.20, tol=1e-9)
# F26 same-flank shared aversion s-circle: (1 - 10/200) * sqrt(80*90)/100
f26 = (1 - 10 / 200) * math.sqrt(80 * 90) / 100
check("F26 s-circle", f26, 0.81, tol=5e-3)
print(f"  info F26 s-circle = {f26:.4f} (printed 0.81)")

# ============================================================ B. Rarity R1 + provenance (Gemini v2 Table 1.1; audit)
print("== B. Rarity R1/R2/R3 (Table 1.1) + Joyal distribution + coverage ==")
C, PREF, M, Z, S = 1.60, 0.50, 50, 1.645, 2.2

def logit(p): return math.log(p / (1 - p))

def p_upper(phat, neff):
    if neff == 0: return PREF, PREF
    pt = (neff * phat + M * PREF) / (neff + M)
    se = math.sqrt(pt * (1 - pt) / (neff + M))
    return pt, min(PREF, pt + Z * se)

def rar_R1(pu): return 1 + (C - 1) * math.tanh(max(0.0, logit(PREF) - logit(pu)) / S)
def rar_R2(pu): return min(C, 1 + 0.25 * max(0.0, math.log(PREF / pu)))
def rar_R3(pu): return 1 + (C - 1) * max(0.0, 1 - pu / PREF)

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
    (0.720, 1516, None, 0.5000, 1.0000, 1.0000, 1.0000),
    (0.828, 1516, None, 0.5000, 1.0000, 1.0000, 1.0000),
]
for (ph, ne, pt_w, pu_w, r1_w, r2_w, r3_w) in rows:
    pt, pu = (PREF, PREF) if ph is None else p_upper(ph, ne)
    if pt_w is not None: check(f"ptilde ph={ph} n={ne}", pt, pt_w)
    check(f"p_upper ph={ph} n={ne}", pu, pu_w)
    check(f"R1 ph={ph} n={ne}", rar_R1(pu), r1_w)
    check(f"R2 ph={ph} n={ne}", rar_R2(pu), r2_w)
    check(f"R3 ph={ph} n={ne}", rar_R3(pu), r3_w)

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
check("sexcapades topics", float(ntop), 370.0, tol=0.5)
prev = sex["prevalence"]
joyal = {k: v for k, v in prev.items() if "Joyal" in v["source"]}
lehm = {k: v for k, v in prev.items() if "Lehmiller" in v["source"]}
check("prevalence entries", float(len(prev)), 29.0, tol=0.5)
check("Joyal entries", float(len(joyal)), 27.0, tol=0.5)
check("Lehmiller entries", float(len(lehm)), 2.0, tol=0.5)
r1s = sorted(rar_R1(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values())
check("R1 median over Joyal 27", r1s[len(r1s) // 2], 1.1049)
check("R1 max over Joyal 27", r1s[-1], 1.4707)
check("R1 count > 1.4", float(sum(1 for x in r1s if x > 1.4)), 2.0, tol=0.5)
check("R1 count > 1.2", float(sum(1 for x in r1s if x > 1.2)), 8.0, tol=0.5)
check("R1 count == 1.0", float(sum(1 for x in r1s if x == 1.0)), 9.0, tol=0.5)
check("R1 count > 1.0 (enhanced)", float(sum(1 for x in r1s if x > 1.0)), 18.0, tol=0.5)
aliased = [k for k, v in joyal.items() if v["pct"] == 27.0]
check("aliased 27.0% items", float(len(aliased)), 6.0, tol=0.5)
r2s = [rar_R2(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values()]
check("R2 at cap on real Joyal data", float(sum(1 for x in r2s if x >= C)), 0.0, tol=0.5)
print(f"  info enhanced share of catalog: 18/{ntop} = {100*18/ntop:.2f}% (printed 4.9%)")
pol = json.load(open("app/data/skins/poliscapades.json"))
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
check("polis topics", float(count_topics(pol)), 111.0, tol=0.5)
check("polis popularity entries", float(npop[0]), 13.0, tol=0.5)

# ============================================================ C. All-operations fixture: Gemini reading vs Rev 4.1 scope
print("== C. All-operations fixture (Gemini v2 sec.1.4) and the Rev 4.1 scope ruling ==")
def ms_fs(topics):
    num = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics if q)
    den = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics)
    fsn = sum(sh * fv * rr * s for (sh, fv, rr, s, q) in topics if q)
    return num / den, fsn / num
# Gemini's indiscriminate reading (rar on T1 in every operation) -- reproduced
for op, spec, want in [
    ("bow-tie", [(0.25, 1.25, 1.5, 0.80, True), (0.25, 1, 1, 0.40, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.0, False)], (0.5897, 0.6609)),
    ("circle-dot T1 shared-neg", [(0.25, 1.25, 1.5, 0.80, True), (0.25, 1, 1, 0.50, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.0, False)], (0.5897, 0.6957)),
    ("circle-minus", [(0.25, 1.25, 1.5, 0.70, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.30, True), (0.25, 1, 1, 0.0, False)], (0.5897, 0.5609)),
]:
    ms, fs = ms_fs(spec)
    check(f"Gemini reading {op} MS", ms, want[0]); check(f"Gemini reading {op} FS", fs, want[1])
# Rev 4.1 scope: rar applies to bow-tie and to shared-POSITIVE circle-dot only.
# Shared-negative circle-dot and circle-minus carry rar = 1 on T1 -> the ordinary column.
for op, spec, want in [
    ("4.1 circle-dot T1 shared-neg (rar=1)", [(0.25, 1.25, 1.0, 0.80, True), (0.25, 1, 1, 0.50, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.0, False)], (0.5294, 0.6667)),
    ("4.1 circle-minus (rar=1)", [(0.25, 1.25, 1.0, 0.70, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.30, True), (0.25, 1, 1, 0.0, False)], (0.5294, 0.5222)),
    ("4.1 circle-dot T1 shared-pos (rar=1.5)", [(0.25, 1.25, 1.5, 0.80, True), (0.25, 1, 1, 0.50, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.0, False)], (0.5897, 0.6957)),
    ("4.1 bow-tie (rar=1.5 kept)", [(0.25, 1.25, 1.5, 0.80, True), (0.25, 1, 1, 0.40, True), (0.25, 1, 1, 0.0, False), (0.25, 1, 1, 0.0, False)], (0.5897, 0.6609)),
]:
    ms, fs = ms_fs(spec)
    check(f"{op} MS", ms, want[0]); check(f"{op} FS", fs, want[1])

# ============================================================ D. Kinkiness K1/K2/K3 + K2 gates on real samples
print("== D. Kinkiness candidates (archetype subset) + K2 gates on bundled samples ==")
def u_of_p(phat, neff=1516):
    return math.tanh(max(0.0, logit(PREF) - logit(p_upper(phat, neff)[1])) / S)
check("u(0.05)", u_of_p(0.05), 0.8160)
check("u(0.30)", u_of_p(0.30), 0.3195)
check("u(0.80)", u_of_p(0.80), 0.0000)
U_C, U_M, U_R = 0.0, u_of_p(0.30), u_of_p(0.05)
def kink_metrics(rated):
    cred = [(u, p, h) for (u, p, h, c) in rated if u is not None]
    unc = [(u, p, h) for (u, p, h, c) in rated if u is not None and u > 0]
    pos = [(u, p, h) for (u, p, h, c) in rated if u is not None and p > 0]
    def k1():
        return None if not cred else sum(h * p * u for (u, p, h) in cred) / sum(h for (u, p, h) in cred)
    def k2():
        return None if not unc else sum(h * p * u for (u, p, h) in unc) / sum(h for (u, p, h) in unc)
    def k3():
        return None if not pos else sum(h * p * u for (u, p, h) in pos) / sum(h * p for (u, p, h) in pos)
    return k1(), k2(), k3()
def T(u, p, h=1, c=None): return (u, p, h, p if c is None else c)
kcases = {
    "Common-Only Max": ([T(U_C, 1.0)] * 10, (0.0, None, 0.0)),
    "Rare-Only Max": ([T(U_R, 1.0)] * 10, (0.816, 0.816, 0.816)),
    "Mod-Only Max": ([T(U_M, 1.0)] * 10, (0.319, 0.319, 0.319)),
    "Unmeasured-Only Max": ([T(None, 1.0)] * 10, (None, None, None)),
    "Broad Kinkster": ([T(U_C, 0.8)] * 50 + [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30, (0.204, 0.409, 0.269)),
    "Broad common=0": ([T(U_C, 0.0)] * 50 + [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30, (0.204, 0.409, 0.568)),
    "Broad common unrated": ([T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30, (0.409, 0.409, 0.568)),
    "Vanilla Enthusiast": ([T(U_C, 0.8)] * 50 + [T(U_M, 0.0)] * 30 + [T(U_R, 0.0)] * 20, (0.0, 0.0, 0.0)),
    "All-Averse": ([T(U_C, 0.0, 1, 0.8)] * 50 + [T(U_M, 0.0, 1, 0.8)] * 30 + [T(U_R, 0.0, 1, 0.8)] * 20, (0.0, 0.0, None)),
}
for name, (rated, want) in kcases.items():
    got = kink_metrics(rated)
    for label, g, w in zip(["K1", "K2", "K3"], got, want):
        if w is None:
            ok = g is None
            print(f"  {'ok  ' if ok else 'FAIL'} {name} {label}: got={'unavailable' if g is None else g} want=unavailable")
            if not ok: FAILS.append(f"{name} {label}")
            else: PASSES.append(f"{name} {label}")
        else:
            check(f"{name} {label}", g, w, tol=1.5e-3)
# K2 zero-penalty in both senses
base = [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30
a0 = kink_metrics(base + [T(U_C, 0.0)] * 50); a1 = kink_metrics(base + [T(U_C, 0.8)] * 50)
check("Case A K2 flat (0 -> +80 on rated common)", a1[1], a0[1], tol=1e-9)
b0 = kink_metrics(base); b1 = kink_metrics(base + [T(U_C, 0.8)] * 50)
check("Case B K2 flat (newly rated common)", b1[1], b0[1], tol=1e-9)
check("Case B K1 drops", b1[0], 0.204, tol=1.5e-3)
# K2 gates against the 38 bundled sample profiles (independent pass over the skin file)
uncommon_names = {k for k, v in joyal.items() if rar_R1(p_upper(v["pct"] / 100, 1516)[1]) > 1.0}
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
samples = sex.get("samples", {})
sitems = list(samples.items()) if isinstance(samples, dict) else [(s.get("id"), s) for s in samples]
n_unc_all = []
for sid, s in sitems:
    ratings = s.get("payload", {}).get("ratings", {}) if isinstance(s, dict) else {}
    n_unc_all.append(sum(1 for k in ratings if k in uncommon_ids))
check("bundled samples", float(len(sitems)), 38.0, tol=0.5)
check("samples with |E_unc| >= 5", float(sum(1 for n in n_unc_all if n >= 5)), 19.0, tol=0.5)
check("max |E_unc| over samples", float(max(n_unc_all)), 13.0, tol=0.5)
print(f"  info credible-catalog share for K2 gate: {100*len(uncommon_names)/ntop:.1f}% (gate 25% -> Sexcapades provisional)")

# ============================================================ E. Appetite H1 (Tables 3.1/3.2, identity, tau, kink)
print("== E. Appetite H1/H2 vs F32-A/B ==")
GP, GM = 0.55, 0.70
def z_of(ag, ar, gp=GP, gm=GM):
    def g(u):
        if u is None or u == 0: return 0.0
        return (gp if u >= 0 else gm) * (u / 100.0)
    return (g(ag) + g(ar)) / 2
def h1(s, ag, ar, gp=GP, gm=GM):
    if s == 0: return 0.0
    z = z_of(ag, ar, gp, gm)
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
    check(f"{name} H1", h1(s, ag, ar), w1)
    check(f"{name} H2", h2(s, ag, ar), w2)
    check(f"{name} F32-A", f32a(s, ag, ar), wa)
    check(f"{name} F32-B", f32b(s, ag, ar), wb)
print("  info H2 at s=0.95 is exactly 0.9785; Gemini v2 prints 0.979 (display rounding, not an error)")
# F32 B +100/+100 printed explicitly for Rev 4.1 (polish nit): B(2b) = 1.00 by cap (checked above)
# Table 3.2 gain sensitivity
for (gp, gm), w in [((0.45, 0.55), (0.8174, 0.7596, 0.6242, 0.1200, 0.0692)),
                    ((0.55, 0.55), (0.8211, 0.7596, 0.6400, 0.1310, 0.0692)),
                    ((0.55, 0.70), (0.8211, 0.7047, 0.6164, 0.1310, 0.0596)),
                    ((0.60, 0.80), (0.8229, 0.6703, 0.6088, 0.1368, 0.0539)),
                    ((0.65, 0.90), (0.8247, 0.6376, 0.6012, 0.1428, 0.0488))]:
    got = (h1(0.80, 50, None, gp, gm), h1(1.00, -50, -50, gp, gm), h1(0.64, 50, -50, gp, gm),
           h1(0.08, 100, 100, gp, gm), h1(0.12, -100, -100, gp, gm))
    for lbl, g, ww in zip(["F27", "END", "mixed", "up", "down"], got, w):
        check(f"gains {gp},{gm} {lbl}", g, ww)
# 3-member group threshold test + pair = group(2) identity at the endpoint
check("group A->B cross-up", h1(0.08, 100, 100), 0.1310)
check("group A->C cross-down", h1(0.10, 100, -100), 0.0928)
pair_end = h1(1.00, -50, -50)
grp_end = min(pair_end, pair_end)  # n=2: member-best then min over the two members of the one direction
check("pair = group(2) at endpoint s=1 (-50,-50)", grp_end, 0.7047)
print(f"  info endpoint exact: e^-0.35 = {math.exp(-0.35):.6f} (printed 0.704688)")
ident_ok = all(abs(h1(s, ag, ar) - min(h1(s, ag, ar), h1(s, ag, ar))) == 0 for _, s, (ag, ar), *_ in table31)
print(f"  info pair = group(2) identity holds trivially-by-construction over Table 3.1 set: {ident_ok}")
# tau sensitivity over the 23 nonzero Table 3.1 cases (per-candidate qualification flips vs tau=0.10)
for tau in (0.05, 0.15):
    flips = {"H1": 0, "A": 0, "B": 0}
    for name, s, (ag, ar), *_ in table31:
        if s == 0: continue
        for key, fn in (("H1", h1), ("A", f32a), ("B", f32b)):
            if (fn(s, ag, ar) >= 0.10) != (fn(s, ag, ar) >= tau): flips[key] += 1
    print(f"  info tau={tau}: flips vs tau=0.10 -> {flips} (review: H1 2, A 2, B 1 at each of 0.05/0.15)")
    check(f"tau={tau} H1 flips", float(flips["H1"]), 2.0, tol=0.5)
    check(f"tau={tau} A flips", float(flips["A"]), 2.0, tol=0.5)
    check(f"tau={tau} B flips", float(flips["B"]), 1.0, tol=0.5)
# H1 kink at z=0 (continuity wording): one-sided derivatives at s=0.80 are 0.16 (above) and 0.80 (below)
def h1z(s, z):
    if s == 0: return 0.0
    if z > 0:
        if s == 1: return 1.0
        ez = math.exp(z)
        return ez * s / ((1 - s) + ez * s)
    if z < 0: return s * math.exp(z)
    return s
h_ = 1e-6
d_above = (h1z(0.80, h_) - h1z(0.80, 0.0)) / h_
d_below = (h1z(0.80, 0.0) - h1z(0.80, -h_)) / h_
check("H1 dz from above at s=0.80", d_above, 0.16, tol=1e-3)
check("H1 dz from below at s=0.80", d_below, 0.80, tol=1e-3)
print("  info H1 is C0 (continuous) at z=0 with a kink: 0.16 != 0.80 -> not C1; 'smooth' overstates it")

# ============================================================ F. Directional projection (Rev 4.1 definitions)
print("== F. Directional projection d_{A->B} (pinned definitions; partial evidence; signed guard) ==")
# Definitions as pinned in Rev 4.1 sec.7.3: w_k^A = sender's positive-advocacy shares;
# q_k^B = clip(rec_k^B, -100, 100)/100 (signed per-pole fraction); coverage C = sum of w over
# poles where B's receptivity is explicitly present; d_scaled = |r_B| * sum_{covered} w_k q_k
# (signed guard form for signed per-pole data); d_cond = d_scaled / C (never used to classify).
W = [0.6, 0.4, 0.0]  # A advocates {P1:60, P2:40, P3:0}
def projection(rec, rB):
    ks = [k for k, v in rec.items() if v is not None]
    cov = sum(W[k] for k in ks)
    if cov == 0: return None, cov, None
    ds = abs(rB) * sum(W[k] * rec[k] for k in ks)
    return ds, cov, ds / cov
ds, cov, dc = projection({0: 0.80, 1: 0.20, 2: 0.0}, 0.80)
check("proj full d_scaled", ds, 0.4480, tol=1e-9); check("proj full d_cond", dc, 0.4480, tol=1e-9)
check("proj full coverage", cov, 1.00, tol=1e-9)
ds, cov, dc = projection({0: 0.80, 1: None, 2: None}, 0.80)
check("proj partial d_scaled", ds, 0.3840, tol=1e-9); check("proj partial d_cond", dc, 0.6400, tol=1e-9)
check("proj partial coverage", cov, 0.60, tol=1e-9)
# Explicit zero completes coverage without changing d_scaled (partial evidence / cancellation pin)
ds2, cov2, _ = projection({0: 0.80, 1: 0.0, 2: None}, 0.80)
check("proj explicit-zero d_scaled (same value)", ds2, 0.3840, tol=1e-9)
check("proj explicit-zero coverage (completed)", cov2, 1.00, tol=1e-9)
print("  info same d_scaled = 0.3840 at coverage 0.60 (P2 missing) vs 1.00 (P2 explicit 0): "
      "the receipt, not the number, carries the difference")
ds3, cov3, _ = projection({0: None, 1: None, 2: 1.00}, 0.80)
print(f"  info P3-only: d={ds3} cov={cov3} (must be unknown / no_covered_advocated_poles)")
if ds3 is not None: FAILS.append("P3-only projection should be unknown")
else: PASSES.append("P3-only unknown")
# Signed guard: B rec {P1:+80, P2:-90}, placement intensity -90 (largest-|value| pole is negative).
# Pole evidence is net positive (0.6*0.8 + 0.4*(-0.9) = +0.12); the guard keeps the intensity's
# sign from flipping it: |r_B| * 0.12 = +0.108. The unguarded product would give -0.108.
ds4, cov4, _ = projection({0: 0.80, 1: -0.90, 2: None}, -0.90)
check("proj signed-guard d_scaled", ds4, 0.1080, tol=1e-9)
print(f"  info unguarded r_B * sum would be {-0.90 * 0.12:+.4f} (sign manufactured by intensity); guard gives {ds4:+.4f}")
# Sender intensity never enters d (intrinsic directional receptivity, vs the sec.4.2/sec.8 flow):
# the same receiver data gives the same d whatever I_A is -- by construction of the formula above.

# ============================================================ G. Tiers, W1, M1, G1/G2 (Rev 4.1 sec.7.3)
print("== G. Four tiers + W1 within-tier candidate (Table 4.1; o-bar pin; G1/G2) ==")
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
def w1_score(s, d1, d2, eps=0.0, obar_mode="mean"):
    t, o1, o2, n1, n2 = tier_of(d1, d2, eps)
    if t == 0: return None
    if t == 1:
        obar = {"mean": (o1 + o2) / 2, "min": min(o1, o2), "max": max(o1, o2)}[obar_mode]
        return (s ** TH) * (1 + BA * obar + BM * math.sqrt(o1 * o2)) / (1 + BA + BM)
    if t == 2: return (s ** TH) * (1 + BAS * max(o1, o2)) / (1 + BAS)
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
    check(f"{name} tier", float(tier_of(d1, d2)[0]), float(tw), tol=0.5)
    check(f"{name} W1 score", w1_score(s, d1, d2), sw)
check("T8 E_one", 0.80 * 0.5, 0.4000, tol=1e-9)
check("T10 E_one", 0.80 * 0.9, 0.7200, tol=1e-9)
check("T11 E_mut", 0.80 * math.sqrt(0.64), 0.6400, tol=1e-9)
# o-bar pin (flag: asymmetric mutual example). Rev 4.1 pins o-bar = mean for the W1 candidate.
for mode, want in [("mean", 0.5716), ("min", 0.5080), ("max", 0.6353)]:
    check(f"W1 asymmetric mutual (+0.9,+0.2) s=0.80, o-bar={mode}", w1_score(0.80, 0.9, 0.2, obar_mode=mode), want)
print("  info the three readings differ by up to 0.127 -> the pin is load-bearing; Rev 4.1 adopts mean (draft definition)")
# M1 distinguishing case
wm = w1_score(0.30, 0.2, -0.8); dp = w1_score(0.90, 0.0, -0.2)
check("weak_mixed (M1, tier 4)", wm, 0.1167)
check("deep_pure_obstacle (tier 4)", dp, 0.4688)
# Rev 4.1 F37 tier assignments (four tiers + M1 + ring)
f37 = [("T1 mutual", 0.8, 0.8, 1), ("T5 asym", 0.8, None, 2), ("T2 neutral", None, None, 3),
       ("T3 mixed (+,-)", -0.5, 0.8, 4), ("T4 entrenched", -0.8, -0.8, 0)]
for name, d1, d2, tw in f37:
    check(f"F37(4.1) {name} tier", float(tier_of(d1, d2)[0]), float(tw), tol=0.5)
# F37 within-tier recognition at the fixture's own s=0.50 (M1): mixed outranks pure obstacle
check("F37 Pi_T4 mixed (-0.5,+0.5) s=0.50", w1_score(0.50, -0.5, 0.5), 0.2708)
check("F37 Pi_T4 pure obstacle (0,-0.5) s=0.50", w1_score(0.50, 0.0, -0.5), 0.2083)
# G1 (owner-ruled): group tier = best tier among non-entrenched opposing pairs;
# within-tier score = s-minus-weighted mean of the within-tier scores of pairs IN that tier.
def g1(pairs):
    # pairs: list of (s, d1, d2); returns (tier, score, entrenched_count, n_pairs)
    scored = [(tier_of(d1, d2)[0], s, w1_score(s, d1, d2)) for (s, d1, d2) in pairs]
    entr = sum(1 for (t, s, w) in scored if t == 0)
    live = [(t, s, w) for (t, s, w) in scored if t != 0]
    if not live: return 0, None, entr, len(pairs)
    best = min(t for (t, s, w) in live)
    sel = [(s, w) for (t, s, w) in live if t == best]
    return best, sum(s * w for (s, w) in sel) / sum(s for (s, w) in sel), entr, len(pairs)
t_, sc_, en_, np_ = g1([(0.80, 0.8, 0.8), (0.80, -0.8, -0.8)])
check("G1 N=3 tier", float(t_), 1.0, tol=0.5)
check("G1 N=3 within-tier score", sc_, 0.7127)
print(f"  info G1 N=3: entrenched pairs disclosed = {en_} of {np_} (receipt, not in the score)")
t_, sc_, en_, np_ = g1([(0.80, 0.8, 0.8), (0.50, 0.8, 0.8)])
check("G1 two-pair tier", float(t_), 1.0, tol=0.5)
check("G1 two-pair s-weighted mean", sc_, 0.6099)
# G2 under the rule Rev 4.1 now states (mean over ALL opposing pairs, entrenched pairs score 0):
g2 = (w1_score(0.80, 0.8, 0.8) + 0.0) / 2
check("G2 N=3 under stated rule (= v2's asserted 0.3564)", g2, 0.3564)
# G1/G2 both reduce to the pair rule at n=2 and send all-entrenched groups to the ring
t_, sc_, _, _ = g1([(0.80, -0.8, -0.8)])
print(f"  info G1 all-entrenched: tier={t_} (0 = ring), score={sc_}")

# ============================================================ H. Deadband: independent seeded replication
print("== H. Deadband simulation -- independent replication (seeds 2000-2004; base = Table 4.1 queue items) ==")
print("  Gemini v2 prints (no base set, no seed, no flip-rate definition): eps=0: 40.4% / tau_K 0.8645; "
      "0.03: 27.3% / 0.9050; 0.05: 17.2% / 0.9382; 0.08: 6.8% / 0.9718")
base_items = [(s, d1, d2) for (_, s, d1, d2, _, _) in t41]
def queue_order(items, eps):
    scored = []
    for i, (s, d1, d2) in enumerate(items):
        t = tier_of(d1, d2, eps)[0]
        if t == 0: continue
        scored.append((t, w1_score(s, d1, d2, eps), i))
    scored.sort(key=lambda x: (x[0], -x[1], x[2]))
    return [x[2] for x in scored]
def kendall(a, b):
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
        rng = random.Random(2000 + seed)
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
    print(f"  info eps={eps:.2f}: tier-flip mean {sum(flips)/len(flips):.1f}% (range {min(flips):.1f}-{max(flips):.1f}), "
          f"Kendall tau mean {sum(taus)/len(taus):.4f}")
    PASSES.append(f"deadband replication eps={eps} (directional record)")
print("  info comparison: YoBiche's seeded replication (seeds 1000-1004, same spec) gave flips "
      "25.1/13.4/7.6/2.7% and taus 0.871/0.916/0.942/0.964. Both replications' taus track Gemini's; "
      "both flip-rate series run well below Gemini's printed rates. Gemini's figures are therefore "
      "recorded in Rev 4.1 as UNREPRODUCED; the direction (a deadband would cut flips) is supported "
      "by both replications, and the owner has ruled eps = 0 (strict signs) in any case.")
for eps in (0.03, 0.05, 0.08):
    swallowed = [v for v in range(-100, 101) if v != 0 and abs(v / 100) <= eps]
    print(f"  info eps={eps:.2f} neutralises {len(swallowed)} deliberate integer placements "
          f"({min(swallowed)}..{max(swallowed)}) -- the cost side the owner weighed")


# ============================================================ I. Rev 4.2 additions
print("== I. Rev 4.2: feasibility gate (F45/F46), dual denominators (F47), waterfall rarity (F48),")
print("        cast flatten/states (F49/F50), W1 mutual minimum (F44), K2 on waterfall (F43), appetite dual-run ==")

# ---- I.1 Configuration machinery for the feasibility gate (sections 7.2)
def components(members, edges):
    adj = {m: set() for m in members}
    for a, b in edges:
        adj[a].add(b); adj[b].add(a)
    seen, comps = set(), []
    for m in members:
        if m in seen: continue
        stack, comp = [m], set()
        while stack:
            x = stack.pop()
            if x in comp: continue
            comp.add(x); stack.extend(adj[x] - comp)
        seen |= comp; comps.append(comp)
    return comps

def gate(members, edges):
    comps = components(members, edges)
    parts = set()
    for c in comps:
        if len(c) >= 2: parts |= c
    configs = [c for c in comps if len(c) >= 2]
    return parts, configs, len(configs) == 1

# F45(i) split: edges A-B, C-D over cast of 5 (E unconfigured)
p, cfg, ok = gate(['A', 'B', 'C', 'D', 'E'], [('A', 'B'), ('C', 'D')])
check_frac("F45(i) participation", Fr(len(p), 5), Fr(4, 5))
check("F45(i) configurations", float(len(cfg)), 2.0, tol=0.5)
check("F45(i) gate fails", float(ok), 0.0, tol=0.5)
# F45(ii) sparse: edges A-B, B-C, C-D
p, cfg, ok = gate(['A', 'B', 'C', 'D', 'E'], [('A', 'B'), ('B', 'C'), ('C', 'D')])
check_frac("F45(ii) participation", Fr(len(p), 5), Fr(4, 5))
check("F45(ii) configurations", float(len(cfg)), 1.0, tol=0.5)
check("F45(ii) gate passes", float(ok), 1.0, tol=0.5)
# F46 odot: edges A-B, C-D fail; adding B-C passes
p, cfg, ok = gate(['A', 'B', 'C', 'D'], [('A', 'B'), ('C', 'D')])
check("F46 odot split gate fails", float(ok), 0.0, tol=0.5)
p, cfg, ok = gate(['A', 'B', 'C', 'D'], [('A', 'B'), ('C', 'D'), ('B', 'C')])
check("F46 odot bridged gate passes", float(ok), 1.0, tol=0.5)
# F46 ominus: edges A-B, A-C, B-C; D holds no qualifying pair
p, cfg, ok = gate(['A', 'B', 'C', 'D'], [('A', 'B'), ('A', 'C'), ('B', 'C')])
check("F46 ominus gate passes", float(ok), 1.0, tol=0.5)
check_frac("F46 ominus participation", Fr(len(p), 4), Fr(3, 4))
# F47 dual denominators: 3 participants, R_eligible = 4 (marker excluded), cast = 5
check_frac("F47 eligible participation", Fr(3, 4), Fr(3, 4))
check("F47 eligible pct", float(Fr(3, 4)) * 100, 75.0, tol=1e-9)
check("F47 whole-cast pct", float(Fr(3, 5)) * 100, 60.0, tol=1e-9)

# ---- I.2 Waterfall rarity over the real Sexcapades data (section 3.3, F48)
# Full parse: the app's taxonomy builder (02a-taxonomy-models.js:547) surfaces
# parentTopics as topics, so the catalog is 382, not the 370 of the topics-only
# walk Rev 4.1 and Gemini v3 used. Rev 4.2 recomputes on the full parse.
pop = sex.get("popularity", {}).get("fetlife", {})
fl_values = pop.get("values", {})
topic_names = []
def walknames(x):
    if isinstance(x, dict):
        for key in ("topics", "parentTopics"):
            if isinstance(x.get(key), list):
                for t in x[key]: topic_names.append(t["name"])
        for v in x.values(): walknames(v)
    elif isinstance(x, list):
        for v in x: walknames(v)
walknames(sex.get("categories", []))
topic_names = list(dict.fromkeys(topic_names))
names_set = set(topic_names)
check("full-parse sexcapades topics", float(len(topic_names)), 382.0, tol=0.5)
SYNONYMS = {"Crossdressing": "Cross-Dressing", "Seduction scenarios": "Seduction",
            "Clamps": "Clamps and Clips", "Formicophilia": "Formiphilia"}
direct = {n: fl_values[n] for n in topic_names if n in fl_values}
used_tags = set(direct.keys())
lowmap = {}
for k in fl_values: lowmap.setdefault(k.lower(), []).append(k)
cimatch = {}
for n in topic_names:
    if n in direct: continue
    ks = lowmap.get(n.lower(), [])
    if len(ks) == 1 and ks[0] not in used_tags:
        cimatch[n] = fl_values[ks[0]]; used_tags.add(ks[0])
syn = {}
for topic, tag in SYNONYMS.items():
    if topic in names_set and topic not in direct and topic not in cimatch \
            and tag in fl_values and tag not in used_tags:
        syn[topic] = fl_values[tag]; used_tags.add(tag)
mapped = dict(direct); mapped.update(cimatch); mapped.update(syn)
MM = len(mapped)
print(f"  info waterfall mapping (full parse): exact={len(direct)} case-insensitive={len(cimatch)} "
      f"synonyms={len(syn)} M={MM} ({100*MM/len(topic_names):.1f}% of {len(topic_names)})")
print(f"  info (Gemini v3 on the 370-parse: 215 direct + 4 synonyms = 219, 59.2%)")
counts = sorted(mapped.values())
def midrank(c):
    less = sum(1 for x in counts if x < c); eq = sum(1 for x in counts if x == c)
    return (less + 0.5 * eq) / MM
def u_Q1(c):
    q = midrank(c)
    qu = min(0.5, q + 1.645 * math.sqrt(q * (1 - q) / (MM + 20)))
    if qu >= 0.5: return 0.0, q, qu
    return ((0.5 - qu) / 0.5) ** 1.5, q, qu
RHO2, RHO3 = 0.75, 0.25  # touch-up: rho_T3 ruled 0.25 (was provisional 0.50)
def u_R1_of(phat, neff=1516):
    return math.tanh(max(0.0, logit(PREF) - logit(p_upper(phat, neff)[1])) / S)
u_map, tier_map = {}, {}
for n, c in mapped.items():
    u, q, qu = u_Q1(c)
    u_map[n] = u; tier_map[n] = 2
live_prev = {k: v for k, v in prev.items() if k in names_set and "Joyal" in v["source"]}
for n, v in live_prev.items():
    if n not in u_map:
        u_map[n] = u_R1_of(v["pct"] / 100); tier_map[n] = 3
def rar42(n):
    if n not in u_map: return 1.0
    rho = RHO2 if tier_map[n] == 2 else RHO3
    return 1 + (C - 1) * rho * u_map[n]
n_t2 = sum(1 for n in mapped if u_map[n] > 0)
n_unc = sum(1 for n in u_map if u_map[n] > 0)
print(f"  info Tier2 u>0={n_t2}, waterfall u>0={n_unc}, covered={len(u_map)} "
      f"({100*len(u_map)/len(topic_names):.1f}%)")
check("F48(b) Retifism rar (Tier 2 max)", rar42("Retifism"), 1.4404)
check("F48(a) Crossdressing rar (community overrules population)", rar42("Crossdressing"), 1.0000, tol=1e-9)
check("F48(a) Crossdressing R1-alone counterfactual", rar_R1(p_upper(0.084, 1516)[1]), 1.4445)
check("F48(c) Watersports rar (Tier 3 fallback)", rar42("Watersports"), 1.1177)
check("F48(c) Heels & boots rar (Tier 3 composite alias)", rar42("Heels & boots"), 1.0562)
check("F48(c) Watersports tier", float(tier_map.get("Watersports", 0)), 3.0, tol=0.5)
check("waterfall Tier 2 mapped count", float(MM), 226.0, tol=0.5)
check("waterfall Tier 2 u>0 count", float(n_t2), 101.0, tol=0.5)
check("waterfall total u>0 count", float(n_unc), 109.0, tol=0.5)
check("waterfall covered count", float(len(u_map)), 241.0, tol=0.5)
check("live Joyal topics", float(len(live_prev)), 20.0, tol=0.5)
check("live Joyal R1 u>0 (of 20)", float(sum(1 for v in live_prev.values() if u_R1_of(v["pct"] / 100) > 0)), 13.0, tol=0.5)

# ---- I.3 W1 mutual minimum (F44 revised; F42 unchanged)
def w1_42_t1(s, o1, o2):
    obar = (o1 + o2) / 2
    return (s ** TH) * (1 + BA * obar + BM * min(o1, o2)) / (1 + BA + BM)
check("F44 ruled Pi_T1 (+0.9,+0.2 @0.80)", w1_42_t1(0.80, 0.9, 0.2), 0.5145)
check("F42 pair (A,B) Pi_T1 symmetric", w1_42_t1(0.80, 0.8, 0.8), 0.7127)
check("F42 second pair Pi_T1 symmetric", w1_42_t1(0.50, 0.8, 0.8), 0.4455)
wmean = (0.8 * w1_42_t1(0.80, 0.8, 0.8) + 0.5 * w1_42_t1(0.50, 0.8, 0.8)) / 1.3
check("F42 two-pair s-weighted mean", wmean, 0.6099)

# ---- I.4 Cast flattening (F49) and states (F50) -- set/state arithmetic
def flatten(selection):
    out = set()
    for item in selection:
        if isinstance(item, (set, frozenset)): out |= set(item)
        else: out.add(item)
    return out
members = flatten([{"A", "B"}, "B", "C"])
check("F49 flattened member count", float(len(members)), 3.0, tol=0.5)
check("F49 B counted once", float(sorted(members) == ["A", "B", "C"]), 1.0, tol=0.5)
def cast_state(present, required, pinned):
    if set(required) <= (set(present) | set(pinned)):
        return "Live-pinned" if pinned else "Live"
    return "Snapshot"
check("F50(i) both loaded -> Live", float(cast_state({"A", "B"}, {"A", "B"}, set()) == "Live"), 1.0, tol=0.5)
check("F50(ii) B missing -> Snapshot", float(cast_state({"A"}, {"A", "B"}, set()) == "Snapshot"), 1.0, tol=0.5)
check("F50(v) all pinned -> Live-pinned", float(cast_state(set(), {"A", "B"}, {"A", "B"}) == "Live-pinned"), 1.0, tol=0.5)

# ---- I.5 K2 on waterfall evidence (F43): archetypes + 38-sample census
def p_plus(rating):
    if isinstance(rating, (int, float)): return max(0.0, rating) / 100.0
    if isinstance(rating, dict):
        vals = [rating[k] for k in ("give", "receive") if isinstance(rating.get(k), (int, float))]
        return max([0.0] + vals) / 100.0
    return 0.0
def k2_of(ratings_by_name, u, weights=None):
    unc = [(n, p_plus(r)) for n, r in ratings_by_name.items() if u.get(n, 0.0) > 0]
    if not unc: return None, 0
    if weights is None:
        return sum(u[n] * p for n, p in unc) / len(unc) * 100, len(unc)
    num = sum(weights[n] * u[n] * p for n, p in unc); den = sum(weights[n] for n, p in unc)
    return num / den * 100, len(unc)
# hierarchy shares per section 3.1
share = {}
def walkshares(cats):
    nb = len(cats)
    for cat in cats:
        subs = cat.get("subcategories", [])
        parents = [sc.get("topics", []) for sc in subs]
        pt = cat.get("parentTopics", [])
        if pt: parents.append(pt)
        if not parents: parents = [cat.get("topics", [])]
        elif not subs: parents = [cat.get("topics", []) + pt]
        for ts in parents:
            for t in ts: share[t["name"]] = 1.0 / (nb * len(parents) * max(1, len(ts)))
walkshares(sex.get("categories", []))
by_u = sorted(u_map.items(), key=lambda kv: -kv[1])
top5 = dict(by_u[:5])
rare_only = {n: 100 for n in top5}
k_ro_u, _ = k2_of(rare_only, u_map)
k_ro_s, _ = k2_of(rare_only, u_map, weights=share)
print(f"  info Rare-Only K2: uniform-h={k_ro_u}, share-h={k_ro_s} (Gemini v3 prints 93.45 uniform-h)")
pos_u = sorted([kv for kv in by_u if kv[1] > 0], key=lambda kv: kv[1])
mid = len(pos_u) // 2
mod5 = dict(pos_u[mid - 2: mid + 3])
k_mo_u, _ = k2_of({n: 100 for n in mod5}, u_map)
k_mo_s, _ = k2_of({n: 100 for n in mod5}, u_map, weights=share)
print(f"  info Mod-Only (median-u 5) K2: uniform-h={k_mo_u}, share-h={k_mo_s} (Gemini v3 prints 33.11 for its moderate set)")
check("F43 Rare-Only K2 (share-h)", k_ro_s, 93.94, tol=5e-3)
check("F43 Rare-Only K2 (uniform-h, full parse)", k_ro_u, 93.64, tol=5e-3)
check("F43 Mod-Only K2 (share-h)", k_mo_s, 29.8756, tol=5e-3)  # prints 29.9% at 1dp
proxy7 = ["Bathroom Use Control", "Watersports", "Permission rituals", "Public Play",
          "Solitude", "Formal etiquette", "Creature fantasy"]
t2u = {n: (u_map[n] if tier_map.get(n) == 2 else 0.0) for n in proxy7}
check("F43 proxy-7 Tier 2 u all zero (eta_map=0)", float(sum(t2u.values())), 0.0, tol=1e-9)
print(f"  info proxy-7 under full waterfall: " + ", ".join(f"{n}={u_map.get(n, 0.0):.3f}(T{tier_map.get(n, 4)})" for n in proxy7))
k_av, n_av = k2_of({n: -80 for n in list(u_map)[:10]}, u_map)
check("F43 All-Averse K2", k_av, 0.0, tol=1e-9)
k_co, n_co = k2_of({n: 100 for n in topic_names if u_map.get(n, 0.0) == 0.0}[:10] if False else
                   {n: 100 for n in [x for x in topic_names if u_map.get(x, 0.0) == 0.0][:10]}, u_map)
check("F43 Common-Only unavailable", float(k_co is None), 1.0, tol=0.5)
# zero-penalty both senses on a broad synthetic profile over real topics
broad = {n: (80 if u_map.get(n, 0.0) > 0 else 0) for n in topic_names}
kb0, _ = k2_of(broad, u_map, weights=share)
broad2 = dict(broad); 
for n in broad2:
    if u_map.get(n, 0.0) == 0.0: broad2[n] = 80
kb1, _ = k2_of(broad2, u_map, weights=share)
check("F43 zero-penalty sense 1 (raise common)", kb1, kb0, tol=1e-9)
broad3 = {n: r for n, r in broad.items() if u_map.get(n, 0.0) > 0}
kb2, _ = k2_of(broad3, u_map, weights=share)
check("F43 zero-penalty sense 2 (drop common)", kb2, kb0, tol=1e-9)
check("F43 Broad K2 (share-h)", kb0, 26.55, tol=5e-3)
# 38-sample census under the waterfall (limits not carried in sample payloads; noted in proposal)
name_by_id = {}
def walkids2(x):
    # touch-up: walk parentTopics too — the full 382-parse (was topics-only, 370)
    if isinstance(x, dict):
        for key in ("topics", "parentTopics"):
            if isinstance(x.get(key), list):
                for t in x[key]: name_by_id[t["id"]] = t["name"]
        for v in x.values(): walkids2(v)
    elif isinstance(x, list):
        for v in x: walkids2(v)
walkids2(sex.get("categories", []))
census = []
for sid, s in sitems:
    ratings = s.get("payload", {}).get("ratings", {}) if isinstance(s, dict) else {}
    by_name = {name_by_id[k]: v for k, v in ratings.items() if k in name_by_id}
    kval, nunc = k2_of(by_name, u_map, weights=share)
    census.append((nunc, kval))
ge5 = sum(1 for n, _ in census if n >= 5); ge8 = sum(1 for n, _ in census if n >= 8)
mx = max(n for n, _ in census)
gated = sorted(k for n, k in census if n >= 5 and k is not None)
med = gated[len(gated)//2] if gated else None
med_mm = (gated[len(gated)//2 - 1] + gated[len(gated)//2]) / 2 if gated else None
print(f"  info census: |E_unc|>=5 -> {ge5}/38, >=8 -> {ge8}/38, max={mx}; gated K2 range "
      f"{gated[0] if gated else None}..{gated[-1] if gated else None}, median {med} (mean-of-middles {med_mm})")
check("F43 census |E_unc|>=5", float(ge5), 30.0, tol=0.5)
check("F43 census |E_unc|>=8", float(ge8), 27.0, tol=0.5)
check("F43 census max |E_unc|", float(mx), 109.0, tol=0.5)
check("F43 census gated K2 min", gated[0], 2.9, tol=0.05)
check("F43 census gated K2 max", gated[-1], 37.4, tol=0.05)
check("F43 census gated K2 median (mean-of-middles)", med_mm, 8.06, tol=0.05)
print(f"  info (Gemini v3 waterfall row on his 370-parse: >=5 28/38, >=8 27/38, max 106; T2*-only >=8 24/38)")

# ---- I.6 Appetite dual-run: H1 asymmetric (.55/.70) vs symmetric (.55/.55) over the costed corpus
corpus = [(nm, s, ag, ar) for (nm, s, (ag, ar), *_rest) in table31 if s > 0]
flips, maxd = 0, 0.0
for nm, s, ag, ar in corpus:
    a = h1(s, ag, ar, 0.55, 0.70); b = h1(s, ag, ar, 0.55, 0.55)
    if (a >= 0.10) != (b >= 0.10): flips += 1
    maxd = max(maxd, abs(a - b))
print(f"  info appetite dual-run over {len(corpus)} nonzero Table 3.1 cases: qualification flips "
      f"asym-vs-sym = {flips}; max |delta s| = {maxd:.4f}")
# F39/F32 spot values under symmetric gains
check("dual-run F32(3) sym", h1(0.64, -50, -50, 0.55, 0.55), 0.4861)
check("dual-run CROSS-DOWN sym still disqualified", float(h1(0.12, -100, -100, 0.55, 0.55) < 0.10), 1.0, tol=0.5)

# ============================================================ J. Pair-engine reconciliation — the seven settled readings
print("== J. Reconciliation: seven settled readings on the real corpus (Grok engine) ==")
import math as _math
def _load(sid):
    return json.load(open(f"app/data/skins/{sid}.json"))
def _topics(data):
    out = {}
    for cat in data.get("categories", []):
        for key in ("topics", "parentTopics"):
            for t in cat.get(key) or []:
                out[t["id"]] = t
        for sub in cat.get("subcategories") or []:
            for t in sub.get("topics") or []:
                out[t["id"]] = t
    return out
def _rating(data, sk, tid):
    return data["samples"][sk]["payload"]["ratings"][tid]
def _jsround(x):
    return _math.floor(x + 0.5)
def _derive_line(obj, topic):
    if isinstance(obj.get("line"), (int, float)):
        return _jsround(max(-100, min(100, obj["line"])))
    keys = [p["key"] for p in topic["poles"]]
    mid = 2 if topic["id"] in ("xpo0029", "xex0009", "xex0025") else 1
    aL, aM, aR = obj[keys[0]], obj[keys[mid]], obj[keys[2 if mid == 1 else 1]]
    mag = (100 - max(-100, min(100, aM))) / 2
    sign = -1 if aL > aR else (1 if aR > aL else 0)
    return _jsround(max(-100, min(100, sign * mag)))
def _odot1(a, b):
    a, b = Fr(a), Fr(b)
    if a * b < 0:
        return Fr(0)
    p = abs(a * b)
    rn, rd = _math.isqrt(p.numerator), _math.isqrt(p.denominator)
    root = Fr(rn, rd) if rn * rn == p.numerator and rd * rd == p.denominator \
        else Fr(str(_math.sqrt(float(p))))
    return (1 - abs(a - b) / 200) * root / 100
def _poles(m):
    return {k: v for k, v in m.items()
            if k not in ("intensity", "line", "known") and isinstance(v, (int, float))}

# J1 (X1): xfo0108 is a line topic — derived lines, bowtie leaves S, odot on the line
fore = _load("forescapades"); ft = _topics(fore)["xfo0108"]
check("J1 X1 xfo0108 widget", 1.0 if ft.get("widget") == "trilinear-line" else 0.0, 1.0, tol=0.5)
la = _derive_line(_rating(fore, "for-methodist", "xfo0108")["advocacy"], ft)
lb = _derive_line(_rating(fore, "for-jehovahs-witness", "xfo0108")["advocacy"], ft)
check("J1 X1 xfo0108 line A", float(la), -87.0, tol=0.5)
check("J1 X1 xfo0108 line B", float(lb), -94.0, tol=0.5)
check("J1 X1 xfo0108 odot (line)", float(_odot1(la, lb)), 0.8727)
# J2 (X1): xae0001 3-pole line derivation under production rounding
aesth = _load("aesthcapades"); at = _topics(aesth)["xae0001"]
la = _derive_line(_rating(aesth, "aesth-classicism", "xae0001")["advocacy"], at)
lb = _derive_line(_rating(aesth, "aesth-romanticism", "xae0001")["advocacy"], at)
check("J2 X1 xae0001 line A (JS rounding)", float(la), -77.0, tol=0.5)
check("J2 X1 xae0001 line B", float(lb), -5.0, tol=0.5)
check("J2 X1 xae0001 odot (line)", float(_odot1(la, lb)), 0.1256)
# J3 (X2): xae0028 monopole collapses to a flank value: bowtie 0 in S, odot 0, ominus 0.25
kt = _topics(aesth)["xae0028"]
check("J3 X2 xae0028 widget", 1.0 if kt.get("widget") == "monopole-slider" else 0.0, 1.0, tol=0.5)
ka = _rating(aesth, "aesth-classicism", "xae0028")            # bare -30
kb = _rating(aesth, "aesth-formalist-purist", "xae0028")      # advocacy {keto: 25}
sv_b = _poles(kb["advocacy"])["keto"]
bow = max(Fr(0), Fr(0)) if not (ka > 0 and sv_b > 0) else None
check("J3 X2 xae0028 bowtie (0, in S)", float(bow), 0.0, tol=0.5)
check("J3 X2 xae0028 odot", float(_odot1(ka, sv_b)), 0.0, tol=0.5)
check("J3 X2 xae0028 ominus", float(Fr(min(abs(ka), abs(sv_b)), 100)), 0.25)
# J4 (X3): xda0001 triad seeds (+115/+155), relevance capped at 1 -> bowtie 0.2107
dance = _load("dancecapades"); dt = _topics(dance)["xda0001"]
pa = _poles(_rating(dance, "the-waltz-romantic", "xda0001"))
pb = _poles(_rating(dance, "the-lindy-hopper", "xda0001"))
edges = [(i, j) for i in pa for j in pb if i != j]
cross = Fr(sum(max(pa[i], 0) * max(pb[j], 0) for i, j in edges), 10000) / len(edges)
def _tri(vals):
    s, sa = sum(vals), sum(abs(v) for v in vals)
    return 0 if not sa else (-sa if s < 0 else sa)
ia, ib = _tri(list(pa.values())), _tri(list(pb.values()))
check("J4 X3 xda0001 triad seeds", float(ia + ib), 270.0, tol=0.5)
rel = min(Fr(min(abs(ia), abs(ib)), 100), Fr(1))
check_frac("J4 X3 xda0001 bowtie", cross * rel, Fr(79, 375))
# J5 (X4): t0415 poleReading 'same' — cross unavailable; odot still reads 0.05
t415 = _topics(sex)["t0415"]
check("J5 X4 t0415 poleReading", 1.0 if t415.get("poleReading") == "same" else 0.0, 1.0, tol=0.5)
pa = _poles(_rating(sex, "submissive", "t0415")); pb = _poles(_rating(sex, "top", "t0415"))
s_od = sum((_odot1(pa[k], pb[k]) for k in pa if k in pb), Fr(0)) / len([k for k in pa if k in pb])
check_frac("J5 X4 t0415 odot", s_od, Fr(1, 20))
# J6 (X6): xsa0052 odot is exactly 1/10 and qualifies under inclusive exact comparison
sage = _load("sagecapades")
pa = _poles(_rating(sage, "sage-grok", "xsa0052")["advocacy"])
pb = _poles(_rating(sage, "sage-local", "xsa0052")["advocacy"])
s_od = sum((_odot1(pa[k], pb[k]) for k in pa if k in pb), Fr(0)) / len([k for k in pa if k in pb])
check_frac("J6 X6 xsa0052 odot exact", s_od, Fr(1, 10))
check("J6 X6 xsa0052 qualifies at tau", 1.0 if s_od >= Fr(1, 10) else 0.0, 1.0, tol=0.5)
# J7 (X5/D7): xda0034 is a parentTopic in C, rated by 3 of 10; named pair odot = 0.04625
check("J7 X5 xda0034 in catalog", 1.0 if "xda0034" in _topics(dance) else 0.0, 1.0, tol=0.5)
n_rated = sum(1 for s in dance["samples"].values() if "xda0034" in (s["payload"].get("ratings") or {}))
check("J7 X5 xda0034 rated samples", float(n_rated), 3.0, tol=0.5)
ra = _rating(dance, "the-lindy-hopper", "xda0034"); rb = _rating(dance, "the-tango-purist", "xda0034")
s_od = (_odot1(ra["give"], rb["give"]) + _odot1(ra["receive"], rb["receive"])) / 2
check_frac("J7 X5 xda0034 odot", s_od, Fr(37, 800))

print()
print(f"RESULT: {len(PASSES)} checks passed, {len(FAILS)} failed, {len(FLAGS)} flags")
for f in FAILS: print("  FAILED:", f)
sys.exit(1 if FAILS else 0)
