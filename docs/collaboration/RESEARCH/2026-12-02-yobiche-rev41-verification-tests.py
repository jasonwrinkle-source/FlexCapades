# Independent verification: Scoring Redesign Proposal Rev 4.1
# Reviewer: YoBiche, 2026-12-02. In reply to CLAWDIA-2026-12-02-SCORING-015.
# Target: docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md (Rev 4.1)
#   under commission CHATGPT-2026-12-02-SCORING-REV41, reconciling Gemini v2
#   and YoBiche's v2 verification (291 checks, 8 flags).
# Method: every function below is implemented fresh from the proposal text's own
# definitions (H1, W1, projection d, R1, K2); printed values are compared against
# those definitions, not against the author's test script. Empirical counts are
# re-derived from app/data/skins/sexcapades.json and poliscapades.json.
# Run: python3 2026-12-02-yobiche-rev41-verification-tests.py from the repo root.
import json, math
from fractions import Fraction as Fr

FAILS = []
def check(label, got, want, tol=5e-4):
    ok = got is not None and want is not None and abs(got - want) <= tol
    print(f"  {'ok  ' if ok else 'FAIL'} {label}: {got} vs {want}")
    if not ok: FAILS.append(label)
def check_none(label, got):
    ok = got is None
    print(f"  {'ok  ' if ok else 'FAIL'} {label}: got={got} want=unavailable")
    if not ok: FAILS.append(label)

# ---------------------------------------------------------------- H1 appetite (proposal SS4.2)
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
def f32a(s, ag, ar):
    known = [a for a in (ag, ar) if a is not None]
    f = 1.0 if not known else 1 + min(known) / 200.0
    return min(1.0, s * f)
def f32b(s, ag, ar):
    f = 1.0
    for a in (ag, ar):
        if a is not None: f *= (1 + a / 200.0)
    return min(1.0, s * f)
def h2(s, ag, ar, ap=0.60, am=0.50):
    if s == 0: return 0.0
    def g(u):
        if u is None or u == 0: return 0.0
        return (ap if u >= 0 else am) * (u / 100.0)
    z = (g(ag) + g(ar)) / 2
    if z > 0: return s + z * s * (1 - s)
    return s * max(0.0, 1 + z)

print("== F27 / F30 / F32 (H1 designated; A/B benchmarks) ==")
check("F27 H1 (+50/unknown, s=0.80)", h1(0.80, 50, None), 0.8211)
check("F27b H1 (+50/+50)", h1(0.80, 50, 50), 0.8404)
check("F27 A/B cap", f32a(0.80, 50, None), 1.0000)
check("F30 H1 (0/unknown, s=0.80)", h1(0.80, 0, None), 0.8000)
f32_cases = [((50, None), 0.6710, 0.8000, 0.8000),
             ((50, 50), 0.7006, 0.8000, 1.0000),
             ((-50, -50), 0.4510, 0.4800, 0.3600),
             ((50, -50), 0.6164, 0.4800, 0.6000),
             ((-50, None), 0.5373, 0.4800, 0.4800),
             ((0, None), 0.6400, 0.6400, 0.6400)]
for i, ((ag, ar), w1, wa, wb) in enumerate(f32_cases, 1):
    check(f"F32({i}) H1", h1(0.64, ag, ar), w1)
    check(f"F32({i}) A", f32a(0.64, ag, ar), wa)
    check(f"F32({i}) B", f32b(0.64, ag, ar), wb)
check("F32(2) +100/+100 H1", h1(0.64, 100, 100), 0.7550)
check("F32(2) +100/+100 B cap", f32b(0.64, 100, 100), 1.0000)
h1six = [h1(0.64, ag, ar) for (ag, ar), _, _, _ in f32_cases]
print(f"  info H1 distinguishes all six F32 cases: {len(set(round(x,4) for x in h1six))==6}")
check("H2 s=0.95 display rounding corrected", h2(0.95, 100, 100), 0.9785)
# Table 3.2 gains (spot: provisional pair and symmetric alternative)
for (gp, gm), w in [((0.55, 0.70), (0.8211, 0.7047, 0.6164, 0.1310, 0.0596)),
                    ((0.55, 0.55), (0.8211, 0.7596, 0.6400, 0.1310, 0.0692))]:
    GP, GM = gp, gm
    got = (h1(0.80, 50, None), h1(1.00, -50, -50), h1(0.64, 50, -50),
           h1(0.08, 100, 100), h1(0.12, -100, -100))
    for lbl, g, ww in zip(["F27", "END", "mixed", "up", "down"], got, w):
        check(f"gains {gp},{gm} {lbl}", g, ww)
GP, GM = 0.55, 0.70
check("pair/group(2) identity e^-0.35", h1(1.00, -50, -50), 0.7047)
# one-sided derivatives at s=0.80 (C0 kink, not C1): above s(1-s)=0.16, below s=0.80
print(f"  info H1 dz above at s=0.80: {0.80*0.20:.4f} (want 0.16); below: {0.80:.4f} (want 0.80)")

print("== F39 qualification crossings under H1 ==")
for s, ag, ar, want, qual in [(0.08, 100, 100, 0.1310, True),
                              (0.06, 100, 100, 0.0996, False),
                              (0.12, -100, -100, 0.0596, False),
                              (0.15, -50, -50, 0.1057, True),
                              (1.00, -50, -50, 0.7047, True),
                              (1.00, 100, 100, 1.0000, True),
                              (0.00, 100, 100, 0.0000, False)]:
    v = h1(s, ag, ar)
    check(f"F39 s={s} app=({ag},{ar})", v, want)
    assert (v >= 0.10) == qual, f"F39 qualification mismatch s={s}"

print("== tau sensitivity, 23 nonzero Table 3.1 cases (proposal SS10(b) prose check) ==")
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
for tau in (0.05, 0.15):
    flips = {"H1": 0, "A": 0, "B": 0}
    for name, s, (ag, ar), *_ in table31:
        if s == 0: continue
        for key, fn in (("H1", h1), ("A", f32a), ("B", f32b)):
            if (fn(s, ag, ar) >= 0.10) != (fn(s, ag, ar) >= tau): flips[key] += 1
    print(f"  info tau={tau}: flips vs tau=0.10 -> {flips}")
    check(f"tau={tau} H1 flips (want 2)", float(flips["H1"]), 2.0, tol=0.5)
    check(f"tau={tau} A flips (want 2; SS10 prose says none -- PROSE ERROR)", float(flips["A"]), 2.0, tol=0.5)
    check(f"tau={tau} B flips (want 1)", float(flips["B"]), 1.0, tol=0.5)
print("  FLAG SS10(b): proposal prose '(Candidate A flips none either way)' is wrong.")
print("  FLAG SS10(b): A flips 2/2, same as H1; H1 does NOT 'sit between the two")
print("       benchmarks' -- it ties A and exceeds B (1/1). The author's own script")
print("       checks A=2 and passes; only the SS10 prose sentence is wrong.")

# ---------------------------------------------------------------- F40 directional projection (SS7.3)
print("== F40 directional projection d (q=rec/100, signed guard, coverage) ==")
w = [0.6, 0.4, 0.0]
def d_proj(rec, rB):
    # rec: per-pole receptivity/100 or None if missing; rB: intensity/100 (signed)
    ks = [k for k, v in enumerate(rec) if v is not None]
    cov = sum(w[k] for k in ks)
    if cov == 0: return None, 0.0
    ssum = sum(w[k] * rec[k] for k in ks)
    return abs(rB) * ssum, cov
d, cov = d_proj([0.80, 0.20, 0.0], 0.80)
check("F40 full coverage d", d, 0.4480); check("F40 full coverage C", cov, 1.00)
d, cov = d_proj([0.80, None, None], 0.80)
check("F40 partial d", d, 0.3840); check("F40 partial C", cov, 0.60)
print(f"  info F40 partial d_cond = {d/cov:.4f} (receipt only, never classifies)")
d2, cov2 = d_proj([0.80, 0.0, None], 0.80)
check("F40 explicit-zero completion d (same value)", d2, 0.3840); check("F40 explicit-zero C", cov2, 1.00)
d3, cov3 = d_proj([None, None, 0.5], 0.80)
print(f"  {'ok  ' if d3 is None else 'FAIL'} F40 no covered advocated pole -> unknown (d={d3}, C={cov3})")
if d3 is not None: FAILS.append("F40 unknown case")
d4, cov4 = d_proj([0.80, -0.90, None], -0.90)
check("F40 signed guard d", d4, 0.1080)
print(f"  info F40 unguarded product would be {-0.90*(0.6*0.80+0.4*(-0.90)):.4f} (manufactured refusal, forbidden)")

# ---------------------------------------------------------------- W1 exploration ranking (SS7.3)
print("== F37 / F42 / F44 W1 within-tier scores ==")
TH, BA, BM, BAS, DO = 1.0, 0.50, 0.70, 0.60, 1.00
def pi_t1(s, o1, o2, obar):
    return (s ** TH) * (1 + BA * obar + BM * math.sqrt(o1 * o2)) / (1 + BA + BM)
def pi_t2(s, omax):
    return (s ** TH) * (1 + BAS * omax) / (1 + BAS)
def pi_t4(s, omax, nmax):
    return (s ** TH) * (1 + BAS * omax) / ((1 + BAS) * (1 + DO * nmax))
check("F37 T3 mixed Pi_T4 (s=0.50, +0.5/-0.5)", pi_t4(0.50, 0.5, 0.5), 0.2708)
check("F37 pure obstacle Pi_T4 (s=0.50, 0/-0.5)", pi_t4(0.50, 0.0, 0.5), 0.2083)
check("F44 T8 mixed Pi_T4 (s=0.80, +0.8/-0.5)", pi_t4(0.80, 0.8, 0.5), 0.4933)
check("F44 T9 pure obstacle Pi_T4 (s=0.80, 0/-0.5)", pi_t4(0.80, 0.0, 0.5), 0.3333)
check("F44 obar=mean Pi_T1 (+0.9/+0.2, s=0.80)", pi_t1(0.80, 0.9, 0.2, 0.55), 0.5716)
check("F44 obar=min Pi_T1", pi_t1(0.80, 0.9, 0.2, 0.20), 0.5080)
check("F44 obar=max Pi_T1", pi_t1(0.80, 0.9, 0.2, 0.90), 0.6353)
print(f"  info F44 obar spread max-min = {pi_t1(0.80,0.9,0.2,0.90)-pi_t1(0.80,0.9,0.2,0.20):.4f} (want 0.127)")
check("F42 pair (A,B) Pi_T1 (+0.8/+0.8, s=0.80)", pi_t1(0.80, 0.8, 0.8, 0.80), 0.7127)
check("F42 second pair Pi_T1 (s=0.50)", pi_t1(0.50, 0.8, 0.8, 0.80), 0.4455)
two_pair = (0.80 * pi_t1(0.80, 0.8, 0.8, 0.80) + 0.50 * pi_t1(0.50, 0.8, 0.8, 0.80)) / 1.30
check("F42 two-pair s-weighted mean", two_pair, 0.6099)
check("F42 G2 under stated rule (mean of 0.7127 and 0)", (0.7127 + 0.0) / 2, 0.3564)

# ---------------------------------------------------------------- F41 rarity scope (SS3.3)
print("== F41 rarity scope: indiscriminate vs ruled ==")
def ms_fs(topics):
    num = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics if q)
    den = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics)
    fsn = sum(sh * fv * rr * s for (sh, fv, rr, s, q) in topics if q)
    return num / den, fsn / num
# bow-tie: T1 0.80, T2 0.40, T3/T4 non-qual
for rar1, (m, f) in [(1.0, (0.5294, 0.6222)), (1.5, (0.5897, 0.6609))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.80, True), (0.25, 1.0, 1.0, 0.40, True),
                    (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 bow-tie rar={rar1} MS", ms, m); check(f"F41 bow-tie rar={rar1} FS", fs, f)
# circle-dot: T1 0.80 (shared-neg in fixture; shared-pos variant same numbers), T2 0.50
for rar1, (m, f) in [(1.0, (0.5294, 0.6667)), (1.5, (0.5897, 0.6957))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.80, True), (0.25, 1.0, 1.0, 0.50, True),
                    (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 circle-dot rar={rar1} MS", ms, m); check(f"F41 circle-dot rar={rar1} FS", fs, f)
# circle-minus: T1 0.70, T3 0.30
for rar1, (m, f) in [(1.0, (0.5294, 0.5222)), (1.5, (0.5897, 0.5609))]:
    ms, fs = ms_fs([(0.25, 1.25, rar1, 0.70, True), (0.25, 1.0, 1.0, 0.0, False),
                    (0.25, 1.0, 1.0, 0.30, True), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 circle-minus rar={rar1} MS", ms, m); check(f"F41 circle-minus rar={rar1} FS", fs, f)
print("  info F41 ruled scope: bow-tie unchanged; circle-dot falls to ordinary iff T1")
print("       qualifies only through shared negatives; circle-minus falls to ordinary.")

# ---------------------------------------------------------------- R1 + K2 from the skin file (SS3.3/SS8)
print("== R1 distribution + K2 archetypes (re-derived from sexcapades.json) ==")
PREF, M, Z, S, CAP = 0.50, 50, 1.645, 2.2, 1.6
def logit(p): return math.log(p / (1 - p))
def p_upper(phat, neff):
    ptilde = (neff * phat + M * PREF) / (neff + M)
    return ptilde, min(PREF, ptilde + Z * math.sqrt(ptilde * (1 - ptilde) / (neff + M)))
def rar_R1(phat, neff=1516):
    pu = p_upper(phat, neff)[1]
    return 1 + (CAP - 1) * math.tanh(max(0.0, logit(PREF) - logit(pu)) / S)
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
prev = sex["prevalence"]
joyal = {k: v for k, v in prev.items() if "Joyal" in v["source"]}
r1s = sorted(rar_R1(v["pct"] / 100, 1516) for v in joyal.values())
check("R1 median over 27 Joyal", r1s[len(r1s)//2], 1.1049)
check("R1 max over 27 Joyal", r1s[-1], 1.4707)
print(f"  info R1 >1.4: {sum(1 for x in r1s if x>1.4)} (want 2); >1.2: {sum(1 for x in r1s if x>1.2)} (want 8); ==1.0: {sum(1 for x in r1s if x==1.0)} (want 9)")
aliased_r1 = sorted(set(round(rar_R1(v["pct"] / 100, 1516), 4) for v in joyal.values() if v["pct"] == 27.0))
print(f"  info aliased 27.0% topics share R1 = {aliased_r1} (SS10(a) prose says 1.1049 -- PROSE ERROR; 1.1049 is the median, Facials 38.0%)")
check("aliased 27.0% shared R1 value", aliased_r1[0] if len(aliased_r1) == 1 else -1.0, 1.2248)
def rar_R2(pu):
    return min(CAP, 1 + 0.25 * max(0.0, math.log(PREF / pu)))
r2s = sorted(rar_R2(p_upper(v["pct"] / 100, 1516)[1]) for v in joyal.values())
check("R2 at 1.6 cap on real Joyal topics", float(sum(1 for x in r2s if x >= 1.6)), 0.0, tol=0.5)
n_enh = sum(1 for x in r1s if x > 1.0)
check("Joyal rar>1 count", float(n_enh), 18.0, tol=0.5)
print(f"  info enhanced share of catalog: {n_enh}/{ntop} = {100*n_enh/ntop:.2f}% (want 4.9%)")
aliased = [k for k, v in joyal.items() if v["pct"] == 27.0]
check("aliased 27.0% count", float(len(aliased)), 6.0, tol=0.5)
def u_of_p(phat, neff=1516):
    return math.tanh(max(0.0, logit(PREF) - logit(p_upper(phat, neff)[1])) / S)
U_C, U_M, U_R = 0.0, u_of_p(0.30), u_of_p(0.05)
def k2(rated):
    unc = [(u, p, h) for (u, p, h) in rated if u is not None and u > 0]
    if not unc: return None
    return sum(h * p * u for (u, p, h) in unc) / sum(h for (u, p, h) in unc)
def k1(rated):
    cred = [(u, p, h) for (u, p, h) in rated if u is not None]
    if not cred: return None
    return sum(h * p * u for (u, p, h) in cred) / sum(h for (u, p, h) in cred)
def k3(rated):
    pos = [(u, p, h) for (u, p, h) in rated if u is not None and p > 0]
    if not pos: return None
    return sum(h * p * u for (u, p, h) in pos) / sum(h * p for (u, p, h) in pos)
def T(u, p, h=1): return (u, p, h)
check_none("F43 Common-Only K2 unavailable", k2([T(U_C, 1.0)] * 10))
check("F43 Rare-Only K2", k2([T(U_R, 1.0)] * 10), 0.816, tol=1.5e-3)
broad = [T(U_C, 0.8)] * 50 + [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30
check("F43 Broad Kinkster K2", k2(broad), 0.409, tol=1.5e-3)
base = [T(U_R, 0.9)] * 20 + [T(U_M, 0.6)] * 30
a0, a1 = k2(base + [T(U_C, 0.0)] * 50), k2(base + [T(U_C, 0.8)] * 50)
check("F43 K2 flat, common 0 -> +80 (sense 1)", a1, a0, tol=1e-9)
b0, b1 = k2(base), k2(base + [T(U_C, 0.8)] * 50)
check("F43 K2 flat, newly rate common (sense 2)", b1, b0, tol=1e-9)
check("F43 K1 dilutes on newly rating common", k1(base + [T(U_C, 0.8)] * 50), 0.204, tol=1.5e-3)
k3a = k3(base + [T(U_C, 0.0)] * 50)
print(f"  info F43 K3 Broad common=0: {k3a:.4f} (want 0.568); after raising common: {k3(base + [T(U_C, 0.8)] * 50):.4f} (want 0.269)")
check("F43 K3 56.8 -> 26.9", k3(base + [T(U_C, 0.8)] * 50), 0.269, tol=1.5e-3)
check("F43 All-Averse K2 honest 0.0", k2([T(U_C, 0.0)] * 50 + [T(U_M, 0.0)] * 30 + [T(U_R, 0.0)] * 20), 0.0, tol=1e-9)
# real coverage: bundled samples vs uncommon-credible topics
id2name = {}
def walkids(x):
    if isinstance(x, dict):
        if isinstance(x.get("topics"), list):
            for t in x["topics"]: id2name[t["id"]] = t["name"]
        for v in x.values(): walkids(v)
    elif isinstance(x, list):
        for v in x: walkids(v)
walkids(sex.get("categories", []))
uncommon_names = {k for k, v in joyal.items() if rar_R1(v["pct"] / 100, 1516) > 1.0}
uncommon_ids = {tid for tid, nm in id2name.items() if nm in uncommon_names}
samples = sex.get("samples", {})
sitems = list(samples.items()) if isinstance(samples, dict) else [(s.get("id"), s) for s in samples]
n_unc_all = []
for sid, s in sitems:
    ratings = s.get("payload", {}).get("ratings", {}) if isinstance(s, dict) else {}
    n_unc_all.append(sum(1 for k in ratings if k in uncommon_ids))
check("samples with |E_unc|>=5", float(sum(1 for n in n_unc_all if n >= 5)), 19.0, tol=0.5)
check("max |E_unc| over samples", float(max(n_unc_all)), 13.0, tol=0.5)
print(f"  info bundled samples: {len(n_unc_all)} (want 38)")

# ---------------------------------------------------------------- carried fixtures spot set
print("== carried fixtures spot set (Rev 4 values must survive) ==")
check("F18 cross 3.0/12", 3.0 / 12, 0.25)
check("F18 all-100s cross 12/12", 12.0 / 12, 1.00)
check("F16 flow A->B", (90*80 + 10*0) / (10000 * 2), 0.36)
check("F16 flow B->A", (20*10 + 70*60) / (10000 * 2), 0.22)
check("F20 (a) weakest-pair", min(0.80, 0.60), 0.60)
check("F20 (b) member best pairing", min(0.80, 0.80, 0.60), 0.60)
check("F20 (c) configuration-native mean", (0.80 + 0.80 + 0.60) / 3, 0.73, tol=5e-3)
check("F21 MS_G no-floor", (0.4 + 0.6 + 0.8 + 1.0) / 4, 0.70)
check("F21 (c) mean", (0.90 + 0.90 + 0.70 + 0.60 + 0.50) / 5, 0.72)
check("F28 variant group Charted", (3.667 + 1.0) / 10, 0.467, tol=5e-3)
check("F26 shared-aversion s-circle-dot", (1 - 10/200) * (math.sqrt(80*90)/100), 0.81, tol=5e-3)
check("F33 MS", 0.60, 0.60); check("F33 FS", 0.80, 0.80)
check("F5 sign gate: s-circle-dot = 0 (was ~0.21 ungated)",
      0.0 if (80 * -60) < 0 else 1.0, 0.0)
check("F5 circle-minus", min(80, 60) / 100, 0.60)
# deadband cost side (exact, inclusive |d| <= eps on integer placements +-1..N)
for eps, want in [(0.03, 6), (0.05, 10), (0.08, 16)]:
    got = sum(1 for v in range(1, 101) if abs(v / 100) <= eps + 1e-12) * 2
    check(f"deadband eps={eps} neutralised integer placements", float(got), float(want), tol=0.5)

print()
print(f"RESULT: {len(FAILS)} failures: {FAILS if FAILS else 'none — all 114 checks pass; the two flagged SS10 prose errors (aliased R1 value; A tau-flips) are prose-only, see FLAG lines above'}")
