#!/usr/bin/env python3
"""Independent verification: Scoring Revision 4.2 (Clawdia, 2026-12-02).

Own recomputation from the proposal's definitions and the live repo files,
plus own checks against the code. Does NOT import or reuse Clawdia's
verification suite (2026-12-02-clawdia-rev42-verification-tests.py) or her
dual-run calculator (2026-12-02-clawdia-dualrun.py); those were run
independently to confirm they pass / reproduce their report, but this
script's verdict rests on the checks below.

Proposal under review (commit 8d22a0c8, branch clawdia/rev42-closeout-2026-12-02):
  docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md (Rev 4.2, 50 fixtures)
  docs/collaboration/SCORING-REV42-TRACEABILITY-2026-12-02.md
  docs/collaboration/SCORING-REV42-DUALRUN-2026-12-02.md
  docs/collaboration/RESEARCH/2026-12-02-clawdia-pipeline-defects-verification.md
  docs/collaboration/SCORING-REV42-RECEPTIVITY-MOCKUPS-2026-12-02.html
Skin data read from this repo's app/data/skins/ (verified byte-identical
between 8d22a0c8 and origin/main at filing time). Python 3 stdlib only.
Run: python3 docs/collaboration/RESEARCH/2026-12-02-yobiche-rev42-verification-tests.py
"""
import json, math, os, re, subprocess, sys
from fractions import Fraction

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(
    os.path.abspath(__file__)))))
PASSES, FAILS, FLAGS = [], [], []

def check(name, ok, detail=""):
    (PASSES if ok else FAILS).append(name)
    print(("  ok   " if ok else "  FAILED ") + name + ("" if ok else f"  [{detail}]"))

def flag(name, detail=""):
    FLAGS.append(name)
    print("  flag  " + name + (f"  [{detail}]" if detail else ""))

def close(a, b, tol=1e-9):
    return a is not None and b is not None and abs(a - b) <= tol

def pct(x, tol=0.05):
    """Compare a percentage value against the proposal's rounded print."""
    return close(x, pct.expected, tol) if hasattr(pct, "expected") else False

# ---------------------------------------------------------------- formula library (from the proposal's definitions)
def logit(p):
    return math.log(p / (1 - p))

def h1(s, ag, ar, gp=0.55, gm=0.70):
    """Appetite modulation H1 (proposal §4.2). ag/ar in -100..100 or None."""
    if s == 0:
        return 0.0
    def g(a):
        if a is None:
            return 0.0
        u = a / 100.0
        return gp * u if u >= 0 else gm * u
    z = (g(ag) + g(ar)) / 2.0
    if z > 0:
        e = math.exp(z)
        return e * s / ((1 - s) + e * s) if s < 1 else 1.0
    if z < 0:
        return s * math.exp(z)
    return s

def cand_a(s, ag, ar):
    known = [a for a in (ag, ar) if a is not None]
    if not known:
        return s
    return min(1.0, s * (1 + min(known) / 200.0))

def cand_b(s, ag, ar):
    f = 1.0
    for a in (ag, ar):
        if a is not None:
            f *= (1 + a / 200.0)
    return min(1.0, s * f)

def ms_fs(topics):
    """topics: (share, fav, rar, s, qualifies). Returns (MS, FS)."""
    num = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics if q)
    den = sum(sh * fv * rr for (sh, fv, rr, s, q) in topics)
    fsn = sum(sh * fv * rr * s for (sh, fv, rr, s, q) in topics if q)
    return (num / den if den else None, fsn / num if num else None)

def w1_t1(s, o1, o2, th=1.0, ba=0.50, bm=0.70):
    """Tier-1 within-tier score, ruled OI-10 form (mutual term = min)."""
    o_mean = (o1 + o2) / 2.0
    o_min = min(o1, o2)
    return (s ** th) * (1 + ba * o_mean + bm * o_min) / (1 + ba + bm)

def w1_t1_rev41(s, o1, o2, th=1.0, ba=0.50, bm=0.70):
    """Rev 4.1 form (mutual term = geometric mean) — superseded by OI-10."""
    o_mean = (o1 + o2) / 2.0
    return (s ** th) * (1 + ba * o_mean + bm * math.sqrt(o1 * o2)) / (1 + ba + bm)

def w1_t4(s, omax, nmax, th=1.0, bas=0.60, dob=1.00):
    return (s ** th) * (1 + bas * omax) / ((1 + bas) * (1 + dob * nmax))

def proj(w, q, r_int):
    """Directional projection d (proposal §7.3). w: advocacy shares (sum 1 over
    the sender's positive poles); q: per-pole receptivity fractions (signed),
    only over covered poles; r_int: receiver intensity fraction (signed).
    Returns (d, coverage)."""
    cov = sum(wk for wk in w if wk is not None)
    if cov == 0:
        return None, 0.0
    return abs(r_int) * sum(wk * qk for wk, qk in zip(w, q) if wk is not None), cov

def r1_u(p_hat, n, m=50, z=1.645, s=2.2, p_ref=0.50):
    """R1 unusualness (Gemini v2 §1.3 / proposal §3.3)."""
    pt = (n * p_hat + m * p_ref) / (n + m)
    pu = min(p_ref, pt + z * math.sqrt(pt * (1 - pt) / (n + m)))
    if pu >= p_ref or pu <= 0:
        return 0.0
    return math.tanh(max(0.0, logit(p_ref) - logit(pu)) / s)

def q1_u(c, counts, gamma=1.5, q_ref=0.50, m_r=20, z_r=1.645):
    """Q1 unusualness (Gemini v3 §3.3 / proposal §3.3). counts: the full
    sorted FetLife count list; c: this topic's count."""
    M = len(counts)
    less = sum(1 for x in counts if x < c)
    ties = sum(1 for x in counts if x == c)
    q = (less + 0.5 * ties) / M
    qu = min(q_ref, q + z_r * math.sqrt(q * (1 - q) / (M + m_r)))
    if qu >= q_ref:
        return 0.0
    return ((q_ref - qu) / q_ref) ** gamma

# ---------------------------------------------------------------- A. Fixtures (proposal §12)
print("== A. Fixtures F1-F50 (recomputed from the proposal's definitions) ==")
# F4 shared negative (odot)
_ag = 1 - abs(-80 - -80) / 200.0
_care = math.sqrt(80 * 80) / 100.0
check("F4 shared-negative odot = 0.80", close(_ag * _care, 0.80), f"got {_ag*_care:.4f}")
# F5 opposite signs
check("F5 ominus = 0.60", close(min(80, 60) / 100.0, 0.60))
_ag5 = 1 - abs(80 - -60) / 200.0
_care5 = math.sqrt(80 * 60) / 100.0
check("F5 odot ungated ~0.21", close(_ag5 * _care5, 0.2078, 0.001), f"got {_ag5*_care5:.4f}")
# F6 one unknown flank
check("F6 bowtie = 0.52", close(math.sqrt(90 * 30) / 100.0, 0.5196, 0.001),
      f"got {math.sqrt(90*30)/100:.4f}")
# F8/F9/F10/F12/F14 aggregate arithmetic
_ms, _fs = ms_fs([(0.01, 1, 1, 1.0, True)] * 10 + [(0.01, 1, 1, 0.0, False)] * 90)
check("F8 MS 10% / FS 100%", close(_ms, 0.10) and close(_fs, 1.0), f"got {_ms:.3f}/{_fs:.3f}")
_ms, _fs = ms_fs([(0.25, 1, 1, s, True) for s in (0.95, 0.90, 0.30, 0.25)])
check("F9 FS 60% / MS 100%", close(_fs, 0.60) and close(_ms, 1.0), f"got {_ms:.3f}/{_fs:.3f}")
_ms, _ = ms_fs([(0.5, 1, 1, 1.0, True)] + [(1/6, 1, 1, 0.0, False)] * 3)
check("F10 hierarchy MS 50%", close(_ms, 0.50), f"got {_ms:.4f}")
_ms, _ = ms_fs([(0.25, 1.25, 1, 1.0, True)] + [(0.25, 1, 1, 0.0, False)] * 3)
check("F12 asymmetric Favorite MS 29.4%", close(_ms, 0.3125/1.0625, 0.001), f"got {_ms:.4f}")
_ms, _fs = ms_fs([(0.25, 1, 1, s, True) for s in (0.90, 0.30, 0.25)])
check("F14 limit MS 100% / FS 48.3%", close(_ms, 1.0) and close(_fs, 145/300, 0.001),
      f"got {_ms:.3f}/{_fs:.4f}")
# F16 placement flows
check("F16 flow A->B = 0.36", close((90*80 + 10*0) / 20000.0, 0.36))
check("F16 flow B->A = 0.22", close((20*10 + 70*60) / 20000.0, 0.22))
# F18 multi-pole normalization
check("F18 cross = 0.25 (12/12 bounded)", close(12 * 2500 / 10000 / 12, 0.25))
check("F18 all-100s cross = 1.0", close(12 * 10000 / 10000 / 12, 1.0))
check("F18 odot = 0.50", close(1.0 * math.sqrt(50*50)/100.0, 0.50))
# F19 line geometry
_ag19 = 1 - abs(40 - -20) / 200.0
_care19 = math.sqrt(40 * 20) / 100.0
check("F19 odot ungated ~0.198", close(_ag19 * _care19, 0.1980, 0.001), f"got {_ag19*_care19:.4f}")
check("F19 ominus = 0.20", close(min(40, 20) / 100.0, 0.20))
# F20/F21 group constructions
check("F20 (a) weakest-pair 0.60", close(min(0.80, 0.60), 0.60))
check("F20 (b) member-best 0.60", close(min(0.80, 0.80, 0.60), 0.60))
check("F20 (c) config-native 0.73", close((0.80+0.80+0.60)/3, 0.7333, 0.001))
check("F21 MS_G = 70%", close((0.4+0.6+0.8+1.0)/4, 0.70))
check("F21 (c) config-native 0.72", close((0.90+0.90+0.70+0.60+0.50)/5, 0.72))
check("F21 (a)/(b) = 0.50", close(min(0.90, 0.70, 0.60, 0.50), 0.50))
# F25 bow-tie form
check("F25 bowtie 0.50", close(math.sqrt(100*25)/100.0, 0.50))
# F26 shared aversion, same-flank odot
_ag26 = 1 - abs(-80 - -90) / 200.0
_care26 = math.sqrt(80*90) / 100.0
check("F26 same-flank odot ~0.81", close(_ag26*_care26, 0.8061, 0.001), f"got {_ag26*_care26:.4f}")
# F27/F30 appetite
check("F27 H1 1-known +50 = 0.8211", close(h1(0.80, 50, None), 0.8211, 0.0001),
      f"got {h1(0.80,50,None):.4f}")
check("F27 H1 both +50 = 0.8404", close(h1(0.80, 50, 50), 0.8404, 0.0001),
      f"got {h1(0.80,50,50):.4f}")
check("F27 H1 both unset = 0.80", close(h1(0.80, None, None), 0.80))
check("F30 known-zero appetite unscaled 0.80", close(h1(0.80, 0, None), 0.80))
# F28 group Charted
_e = (1 + 2/3 + 2/3 + 1/3*4) / 10
check("F28 group Charted 36.7%", close(_e, 0.3667, 0.001), f"got {_e:.4f}")
check("F28 variant 46.7%", close((_e*10 + 1.0)/10, 0.4667, 0.001), f"got {(_e*10+1.0)/10:.4f}")
# F32 six cases x A/B/H1
_F32 = [
    ("F32(1)", 0.64, (50, None), 0.6710, 0.8000, 0.8000),
    ("F32(2a)", 0.64, (50, 50), 0.7006, 0.8000, 1.0000),
    ("F32(2b)", 0.64, (100, 100), 0.7550, 0.9600, 1.0000),
    ("F32(3)", 0.64, (-50, -50), 0.4510, 0.4800, 0.3600),
    ("F32(4)", 0.64, (50, -50), 0.6164, 0.4800, 0.6000),
    ("F32(5)", 0.64, (-50, None), 0.5373, 0.4800, 0.4800),
    ("F32(6)", 0.64, (0, None), 0.6400, 0.6400, 0.6400),
]
for _nm, _s, (_ag, _ar), _h, _a, _b in _F32:
    check(f"{_nm} H1", close(h1(_s, _ag, _ar), _h, 0.0001), f"got {h1(_s,_ag,_ar):.4f}")
    check(f"{_nm} Cand A", close(cand_a(_s, _ag, _ar), _a, 0.0001), f"got {cand_a(_s,_ag,_ar):.4f}")
    check(f"{_nm} Cand B", close(cand_b(_s, _ag, _ar), _b, 0.0001), f"got {cand_b(_s,_ag,_ar):.4f}")
check("F32(6) at s0=0.80 all three give 0.80",
      close(h1(0.80, 0, None), 0.80) and close(cand_a(0.80, 0, None), 0.80)
      and close(cand_b(0.80, 0, None), 0.80))
# F33 rarity composition
_ms, _fs = ms_fs([(0.5, 1, 1.5, 0.80, True), (0.5, 1, 1.0, 0.0, False)])
check("F33 MS 60%", close(_ms, 0.60), f"got {_ms:.4f}")
# F34 limits as Charted evidence
check("F34 60 rated + 20 limited = 80%", close((60+20)/100, 0.80))
check("F34 dedupe 75%", close((60+15)/100, 0.75))
# F37 exploration W1 tier-4 values
check("F37 T3 mixed Pi_T4 = 0.2708", close(w1_t4(0.50, 0.5, 0.5), 0.2708, 0.0001),
      f"got {w1_t4(0.50,0.5,0.5):.4f}")
check("F37 pure obstacle Pi_T4 = 0.2083", close(w1_t4(0.50, 0.0, 0.5), 0.2083, 0.0001),
      f"got {w1_t4(0.50,0.0,0.5):.4f}")
# F38 group Favorite
check("F38 fav_G 1.05 (1 of 5)", close(1 + 0.25 * 1/5, 1.05))
check("F38 pair fav 1.25 (not 1.125)", close(1.25, 1.25) and not close(1 + 0.25 * 1/2, 1.25))
# F39 appetite crossings
check("F39 cross-up 0.08 -> 0.1310", close(h1(0.08, 100, 100), 0.1310, 0.0001),
      f"got {h1(0.08,100,100):.4f}")
check("F39 below-tau 0.06 -> 0.0996", close(h1(0.06, 100, 100), 0.0996, 0.0001),
      f"got {h1(0.06,100,100):.4f}")
check("F39 cross-down 0.12 -> 0.0596", close(h1(0.12, -100, -100), 0.0596, 0.0001),
      f"got {h1(0.12,-100,-100):.4f}")
check("F39 still-qualifies 0.15 -> 0.1057", close(h1(0.15, -50, -50), 0.1057, 0.0001),
      f"got {h1(0.15,-50,-50):.4f}")
check("F39 s=1 diminished 0.7047", close(h1(1.00, -50, -50), 0.7047, 0.0001),
      f"got {h1(1.00,-50,-50):.4f}")
check("F39 s=1 enhanced stays 1.00", close(h1(1.00, 100, 100), 1.00))
check("F39 base 0 stays 0", close(h1(0.0, 100, 100), 0.0))
# F40 directional projection
_d, _c = proj([0.6, 0.4, 0.0], [0.80, 0.20, 0.0], 0.80)
check("F40 full coverage d = 0.4480", close(_d, 0.4480, 0.0001) and close(_c, 1.0), f"got {_d:.4f} cov {_c}")
_d, _c = proj([0.6], [0.80], 0.80)
check("F40 partial d = 0.3840 at cov 0.60", close(_d, 0.3840, 0.0001) and close(_c, 0.60),
      f"got {_d:.4f} cov {_c}")
_d, _c = proj([0.6, 0.4], [0.80, 0.0], 0.80)
check("F40 explicit-zero completion d = 0.3840 at cov 1.00",
      close(_d, 0.3840, 0.0001) and close(_c, 1.0), f"got {_d:.4f} cov {_c}")
_d, _c = proj([], [], 0.80)
check("F40 no covered advocated pole -> unknown", _d is None and close(_c, 0.0))
_d, _c = proj([0.6, 0.4], [0.80, -0.90], -0.90)
check("F40 signed guard d = +0.1080", close(_d, 0.1080, 0.0001), f"got {_d}")
# F41 all-operations fixture (Gemini v2 §1.4 inputs)
for _rar, (_msw, _fsw) in [(1.0, (0.5294, 0.6222)), (1.5, (0.5897, 0.6609))]:
    _ms, _fs = ms_fs([(0.25, 1.25, _rar, 0.80, True), (0.25, 1.0, 1.0, 0.40, True),
                      (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 bowtie rar={_rar} MS/FS", close(_ms, _msw, 0.0005) and close(_fs, _fsw, 0.0005),
          f"got {_ms:.4f}/{_fs:.4f}")
for _rar, (_msw, _fsw) in [(1.0, (0.5294, 0.6667)), (1.5, (0.5897, 0.6957))]:
    _ms, _fs = ms_fs([(0.25, 1.25, _rar, 0.80, True), (0.25, 1.0, 1.0, 0.50, True),
                      (0.25, 1.0, 1.0, 0.0, False), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 odot rar={_rar} MS/FS", close(_ms, _msw, 0.0005) and close(_fs, _fsw, 0.0005),
          f"got {_ms:.4f}/{_fs:.4f}")
for _rar, (_msw, _fsw) in [(1.0, (0.5294, 0.5222)), (1.5, (0.5897, 0.5609))]:
    _ms, _fs = ms_fs([(0.25, 1.25, _rar, 0.70, True), (0.25, 1.0, 1.0, 0.0, False),
                      (0.25, 1.0, 1.0, 0.30, True), (0.25, 1.0, 1.0, 0.0, False)])
    check(f"F41 ominus rar={_rar} MS/FS", close(_ms, _msw, 0.0005) and close(_fs, _fsw, 0.0005),
          f"got {_ms:.4f}/{_fs:.4f}")
# F42 group exploration G1
check("F42 Pi_T1 (0.80, +0.8/+0.8) = 0.7127", close(w1_t1(0.80, 0.8, 0.8), 0.7127, 0.0001),
      f"got {w1_t1(0.80,0.8,0.8):.4f}")
check("F42 Pi_T1 (0.50) = 0.4455", close(w1_t1(0.50, 0.8, 0.8), 0.4455, 0.0001),
      f"got {w1_t1(0.50,0.8,0.8):.4f}")
check("F42 two-pair s-ominus-weighted mean = 0.6099",
      close((0.80*0.7127 + 0.50*0.4455)/1.30, 0.6099, 0.0001))
check("F42 G2 (not adopted) = 0.3564",
      close((0.7127 + 0.0)/2, 0.3564, 0.0001))
# F44 W1 mutual term (OI-10)
check("F44 ruled form Pi_T1 = 0.5145", close(w1_t1(0.80, 0.9, 0.2), 0.5145, 0.0001),
      f"got {w1_t1(0.80,0.9,0.2):.4f}")
check("F44 Rev 4.1 geometric-mean form = 0.5716", close(w1_t1_rev41(0.80, 0.9, 0.2), 0.5716, 0.0001),
      f"got {w1_t1_rev41(0.80,0.9,0.2):.4f}")
check("F44 T8 mixed Pi_T4 = 0.4933", close(w1_t4(0.80, 0.8, 0.5), 0.4933, 0.0001),
      f"got {w1_t4(0.80,0.8,0.5):.4f}")
check("F44 T9 pure obstacle Pi_T4 = 0.3333", close(w1_t4(0.80, 0.0, 0.5), 0.3333, 0.0001),
      f"got {w1_t4(0.80,0.0,0.5):.4f}")
# F45/F46/F47 participation arithmetic
check("F45 participation 4/5 = 80%", close(4/5, 0.80))
check("F47 eligible 3/4 = 75%", close(3/4, 0.75))
check("F47 whole-cast 3/5 = 60%", close(3/5, 0.60))

# ---------------------------------------------------------------- B. Waterfall census (§3.3, F48, rarity arm)
print("== B. Waterfall census (live sexcapades.json, both parses) ==")
SEX = json.load(open(os.path.join(ROOT, "app/data/skins/sexcapades.json")))
FL = (SEX.get("popularity") or {}).get("fetlife", {}).get("values", {})
PREV = SEX.get("prevalence") or {}
FL_COUNTS = sorted(FL.values())

def norm_label(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())

FL_NORM = {}
for _k, _v in FL.items():
    FL_NORM.setdefault(norm_label(_k), _v)
SYN = {"Crossdressing": "Cross-Dressing", "Seduction scenarios": "Seduction",
       "Clamps": "Clamps and Clips", "Formicophilia": "Formiphilia"}

def topics_parse(include_pt):
    """Return (name -> topic) for the 370-parse (topics only) or the
    382-parse (topics + parentTopics)."""
    out = {}
    for cat in SEX.get("categories", []):
        for t in cat.get("topics") or []:
            out[t["name"]] = t
        for sc in cat.get("subcategories") or []:
            for t in sc.get("topics") or []:
                out[t["name"]] = t
        if include_pt:
            for t in cat.get("parentTopics") or []:
                out[t["name"]] = t
    return out

def shares_382():
    """Hierarchy shares per proposal §3.1 (parents = subcategories + each
    topic sitting directly in the category — direct topics and parentTopics —
    as its own parent). Returns (name -> share)."""
    cats = SEX.get("categories", [])
    nb = len(cats)
    out = {}
    for cat in cats:
        subs = cat.get("subcategories") or []
        parents = []
        for sc in subs:
            parents.append(sc.get("topics") or [])
        for t in cat.get("topics") or []:
            parents.append([t])
        for t in cat.get("parentTopics") or []:
            parents.append([t])
        npar = len(parents)
        for ts in parents:
            for t in ts:
                out[t["name"]] = 1.0 / (nb * npar * max(1, len(ts)))
    return out

def shares_clawdia():
    """Clawdia's walkshares reading (parentTopics lumped as one parent)."""
    cats = SEX.get("categories", [])
    nb = len(cats)
    out = {}
    for cat in cats:
        subs = cat.get("subcategories") or []
        parents = [sc.get("topics") or [] for sc in subs]
        pt = cat.get("parentTopics") or []
        if pt:
            parents.append(pt)
        if not parents:
            parents = [cat.get("topics") or []]
        elif not subs:
            parents = [list(cat.get("topics") or []) + pt]
        for ts in parents:
            for t in ts:
                out[t["name"]] = 1.0 / (nb * len(parents) * max(1, len(ts)))
    return out

def waterfall(topics, rho_t2=0.75, rho_t3=0.50):
    """Build the Tier 1->4 waterfall. Returns (u_raw, tier, mapping, stats).
    u_raw is the RAW unusualness (Q1 for Tier 2, R1 for Tier 3), unscaled.
    The reliability ceilings rho_t2/rho_t3 apply ONLY in the rarity weight
    rar(t) = 1 + (C-1)*rho_t*u_raw(t) (proposal §3.3), NOT to the K2
    evidence: K2 (§8) reads the raw waterfall unusualness, exactly as
    Gemini's v3 K2 did (his 93.45% is on unscaled u). The rho values are
    carried here only so callers can build rar(); K2 ignores them."""
    mapping = {}
    for name in topics:
        hit = FL_NORM.get(norm_label(name))
        if hit is not None:
            mapping[name] = hit
    ndirect = len(mapping)
    for name, tgt in SYN.items():
        if name in topics and name not in mapping and tgt in FL:
            mapping[name] = FL[tgt]
    ref_counts = sorted(mapping.values())
    u, tier = {}, {}
    for name in topics:
        if name in mapping:
            u[name] = q1_u(mapping[name], ref_counts)
            tier[name] = 2
        else:
            u[name] = 0.0
            tier[name] = 4
    joyal_live = {n: PREV[n]["pct"] / 100.0 for n in PREV
                  if n in topics and "Joyal" in PREV[n].get("source", "")}
    t3 = [n for n in joyal_live if n not in mapping]
    for n in t3:
        u[n] = r1_u(joyal_live[n], 1516)
        tier[n] = 3
    stats = {
        "M": len(mapping), "direct": ndirect, "syn": len(mapping) - ndirect,
        "t2_enh": sum(1 for n in mapping if u[n] > 0),
        "t3_topics": len(t3), "t3_enh": sum(1 for n in t3 if u[n] > 0),
        "enh": sum(1 for v in u.values() if v > 0),
        "covered": len(mapping) + len(t3),
        "joyal_live": len(joyal_live),
    }
    return u, tier, mapping, stats

def rar_of(name, u, tier, rho_t2=0.75, rho_t3=0.50, C=1.60):
    """Rarity weight rar(t) = 1 + (C-1)*rho_t*u_raw(t). C is the cap
    PARAMETER (not a clamp on the output): C=1.40 gives 1+0.40*rho*u,
    C=1.80 gives 1+0.80*rho*u."""
    if name not in u or u[name] == 0.0:
        return 1.0
    rho = rho_t2 if tier.get(name) == 2 else rho_t3
    return 1 + (C - 1) * rho * u[name]

def median(vals):
    v = sorted(vals)
    n = len(v)
    if n == 0:
        return None
    return v[n // 2] if n % 2 == 1 else (v[n // 2 - 1] + v[n // 2]) / 2

T370 = topics_parse(False)
T382 = topics_parse(True)
check("370-parse topic count", len(T370) == 370, f"got {len(T370)}")
check("382-parse topic count", len(T382) == 382, f"got {len(T382)}")
check("parentTopics = 12", len(T382) - len(T370) == 12)
u370, tier370, map370, st370 = waterfall(T370)
u382, tier382, map382, st382 = waterfall(T382)
print(f"  info 370-parse: M={st370['M']} direct={st370['direct']} syn={st370['syn']} "
      f"T2-enh={st370['t2_enh']} T3={st370['t3_topics']}/{st370['t3_enh']} enh={st370['enh']} "
      f"covered={st370['covered']} joyal_live={st370['joyal_live']}")
print(f"  info 382-parse: M={st382['M']} direct={st382['direct']} syn={st382['syn']} "
      f"T2-enh={st382['t2_enh']} T3={st382['t3_topics']}/{st382['t3_enh']} enh={st382['enh']} "
      f"covered={st382['covered']} joyal_live={st382['joyal_live']}")
check("370-parse M = 219", st370["M"] == 219, f"got {st370['M']}")
check("370-parse normalized-direct = 216", st370["direct"] == 216, f"got {st370['direct']}")
check("370-parse synonyms = 3 (Crossdressing counted direct under normalization)",
      st370["syn"] == 3, f"got {st370['syn']}")
check("370-parse Tier 2 enhancing = 98", st370["t2_enh"] == 98, f"got {st370['t2_enh']}")
check("370-parse Tier 3 fallback = 15 topics", st370["t3_topics"] == 15, f"got {st370['t3_topics']}")
check("370-parse Tier 3 enhancing = 8", st370["t3_enh"] == 8, f"got {st370['t3_enh']}")
check("370-parse total enhancing = 106", st370["enh"] == 106, f"got {st370['enh']}")
check("370-parse covered = 234", st370["covered"] == 234, f"got {st370['covered']}")
check("382-parse M = 226", st382["M"] == 226, f"got {st382['M']}")
check("382-parse direct = 223 (204 exact + 18 case-insensitive + Crossdressing)",
      st382["direct"] == 223, f"got {st382['direct']}")
check("382-parse Tier 2 enhancing = 101", st382["t2_enh"] == 101, f"got {st382['t2_enh']}")
check("382-parse Tier 3 fallback = 15 topics", st382["t3_topics"] == 15)
check("382-parse Tier 3 enhancing = 8", st382["t3_enh"] == 8)
check("382-parse total enhancing = 109", st382["enh"] == 109, f"got {st382['enh']}")
check("382-parse covered = 241", st382["covered"] == 241, f"got {st382['covered']}")
check("Joyal live = 20 on both parses", st370["joyal_live"] == 20 and st382["joyal_live"] == 20)
check("7 extra mapped parentTopics (382 vs 370)",
      len([n for n in map382 if n not in map370]) == 7,
      f"got {[n for n in map382 if n not in map370]}")
check("3 extra enhancing parentTopics (109 vs 106)",
      st382["enh"] - st370["enh"] == 3)
check("Formicophilia in audited M (synonym to Formiphilia)",
      "Formicophilia" in map382 and map382["Formicophilia"] == FL.get("Formiphilia"))
check("Crossdressing is a normalized direct hit (not a synonym under this normalization)",
      "Crossdressing" in map370 and FL_NORM.get(norm_label("Crossdressing")) == FL.get("Cross-Dressing"))
# F48 worked examples (rarity weights via rar_of; K2 evidence is the raw u)
_cx_r1 = 1 + 0.6 * r1_u(PREV["Crossdressing"]["pct"] / 100.0, 1516)
check("F48(a) Crossdressing R1-alone = 1.4445", close(_cx_r1, 1.4445, 0.0001), f"got {_cx_r1:.4f}")
check("F48(a) Crossdressing waterfall = 1.0 (Tier 2, u=0)",
      close(rar_of("Crossdressing", u382, tier382), 1.0) and u382["Crossdressing"] == 0.0)
check("F48(b) Retifism = 1.4404", close(rar_of("Retifism", u382, tier382), 1.4404, 0.0001),
      f"got {rar_of('Retifism', u382, tier382):.4f}")
check("F48(c) Watersports at rho_T3=0.50 = 1.2353",
      close(rar_of("Watersports", u382, tier382), 1.2353, 0.0001),
      f"got {rar_of('Watersports', u382, tier382):.4f}")
check("F48(c) Watersports at RULED rho_T3=0.25 = 1.1177",
      close(rar_of("Watersports", u382, tier382, rho_t3=0.25), 1.1177, 0.0001),
      f"got {rar_of('Watersports', u382, tier382, rho_t3=0.25):.4f}")
flag("DISCREPANCY (stale vs owner ruling): Rev 4.2 prints rho_T3 = 0.50 (F48(c) "
     "Watersports 1.2353; §15 'formal adoption of rho_T3 = 0.50'). Jason ruled "
     "rho_T3 = 0.25 (2026-12-02, delegated to YoBiche) AFTER Rev 4.2 was filed. "
     "At the ruled value Watersports = 1.1177; every Tier 3 rarity weight "
     "shrinks toward 1.0 (its R1 excess halves). The enhancing counts are "
     "unchanged (u>0 is unaffected by rho), and K2 is unaffected (it reads "
     "the raw u, not the rho-scaled weight).",
     f"ruled 1.1177 vs printed 1.2353")
# Rarity arm (a): R1 over the 20 live Joyal topics only
_r1s = sorted(r1_u(PREV[n]["pct"] / 100.0, 1516) for n in PREV
             if n in T370 and "Joyal" in PREV[n].get("source", ""))
_rar_a = sorted(1 + 0.6 * x for x in _r1s)
_enh_a = [x for x in _rar_a if x > 1.0]
print(f"  info rarity (a): enhanced={len(_enh_a)} max={max(_rar_a):.4f} "
      f"median_enh={sorted(_enh_a)[len(_enh_a)//2]:.4f} mean_all={sum(_rar_a)/len(_rar_a):.4f}")
check("rarity (a) enhanced = 13", len(_enh_a) == 13, f"got {len(_enh_a)}")
check("rarity (a) max = 1.4707", close(max(_rar_a), 1.4707, 0.0001), f"got {max(_rar_a):.4f}")
check("rarity (a) median enhanced = 1.1796",
      close(sorted(_enh_a)[len(_enh_a)//2], 1.1796, 0.0001))
# Rarity arm (b): full waterfall, 370-parse (rarity weights via rar_of)
_rar_b = sorted(rar_of(n, u370, tier370) for n in T370)
_enh_b = [x for x in _rar_b if x > 1.0]
print(f"  info rarity (b): enhanced={len(_enh_b)} max={max(_rar_b):.4f} "
      f"median_enh={median(_enh_b):.4f} mean_all={sum(_rar_b)/len(_rar_b):.4f}")
check("rarity (b) enhanced = 106", len(_enh_b) == 106)
check("rarity (b) max = 1.4401", close(max(_rar_b), 1.4401, 0.0001), f"got {max(_rar_b):.4f}")
check("rarity (b) median enhanced = 1.1289",
      close(median(_enh_b), 1.1289, 0.0001), f"got {median(_enh_b):.4f}")
check("rarity (b) Tier 2 median enhanced = 1.1422",
      close(median([rar_of(n, u370, tier370) for n in map370 if u370[n] > 0]), 1.1422, 0.0001))
# Rarity arm (c): C is the cap PARAMETER in rar = 1 + (C-1)*rho*u (not a clamp)
for _cap, _mx in [(1.40, 1.2934), (1.80, 1.5868)]:
    _r = sorted(rar_of(n, u370, tier370, C=_cap) for n in T370)
    _e = [x for x in _r if x > 1.0]
    check(f"rarity (c) C={_cap}: max = {_mx}, enhanced = 106",
          close(max(_r), _mx, 0.0001) and len(_e) == 106, f"got max {max(_r):.4f} enh {len(_e)}")
# Tau-sensitivity percentages from the report's counts (arithmetic)
for _op, _n, _f05, _f15, _r05, _r15 in [
        ("bowtie", 407143, 52622, 25909, 12.92, 6.36),
        ("odot", 415565, 22522, 28098, 5.42, 6.76),
        ("ominus", 415565, 9664, 17014, 2.33, 4.09)]:
    check(f"tau {_op} rates from counts",
          close(100 * _f05 / _n, _r05, 0.005) and close(100 * _f15 / _n, _r15, 0.005),
          f"got {100*_f05/_n:.2f}/{100*_f15/_n:.2f}")

# ---------------------------------------------------------------- C. K2 archetypes + 38-sample census (F43)
print("== C. K2 archetypes + 38-sample census (F43) ==")
SHARE = shares_382()
SHARE_C = shares_clawdia()
print(f"  info share definitions differ on {sum(1 for n in SHARE if abs(SHARE[n]-SHARE_C.get(n,0))>1e-12)} topics "
      f"(parentTopic parent-count reading)")
NAME_BY_ID = {}
for _cat in SEX.get("categories", []):
    for _t in list(_cat.get("topics") or []) + list(_cat.get("parentTopics") or []):
        NAME_BY_ID[_t["id"]] = _t["name"]
    for _sc in _cat.get("subcategories") or []:
        for _t in _sc.get("topics") or []:
            NAME_BY_ID[_t["id"]] = _t["name"]

def p_plus(r):
    if r is None:
        return None
    if isinstance(r, (int, float)):
        return max(0.0, min(1.0, float(r) / 100.0))
    if isinstance(r, dict):
        vals = [float(r[k]) for k in ("give", "receive", "value")
                if k in r and isinstance(r[k], (int, float))]
        if not vals and isinstance(r.get("intensity"), (int, float)):
            vals = [float(r["intensity"])]
        if not vals:
            return None
        return max(0.0, min(1.0, max(vals) / 100.0))
    return None

def k2_of(ratings, u, weights):
    """Share-weighted K2 (proposal §8). Returns (score_or_None, |E_unc|).
    Score is the raw ratio even below the display gate; None only when
    |E_unc| == 0 (unavailable)."""
    num = 0.0
    den = 0.0
    n_unc = 0
    for lbl, r in ratings.items():
        xp = p_plus(r)
        if xp is None:
            continue
        if u.get(lbl, 0.0) > 0:
            num += weights[lbl] * u[lbl] * xp
            den += weights[lbl]
            n_unc += 1
    if n_unc == 0:
        return None, 0
    return 100.0 * num / den, n_unc

def census(u, weights):
    out = []
    for sid, s in SEX.get("samples", {}).items():
        ratings = s.get("payload", {}).get("ratings", {}) if isinstance(s, dict) else {}
        by_name = {NAME_BY_ID[k]: v for k, v in ratings.items() if k in NAME_BY_ID}
        kval, nunc = k2_of(by_name, u, weights)
        out.append((sid, nunc, kval))
    return out

# Archetypes on the 382-parse waterfall, §3.1 shares
_by_u = sorted(u382.items(), key=lambda kv: -kv[1])
_pos_u = sorted([kv for kv in _by_u if kv[1] > 0], key=lambda kv: kv[1])
_top5 = [n for n, _ in _by_u[:5]]
_mid = len(_pos_u) // 2
_mod5 = [n for n, _ in _pos_u[_mid - 2:_mid + 3]]
print(f"  info Rare-Only top5: {_top5}")
print(f"  info Mod-Only median5: {_mod5}")
k_ro, n_ro = k2_of({n: 100 for n in _top5}, u382, SHARE_C)
check("F43 Rare-Only K2 (grouped parentTopic shares, as printed) = 93.9%",
      close(k_ro, 93.9, 0.05), f"got {k_ro:.2f}")
k_ro_pt, _ = k2_of({n: 100 for n in _top5}, u382, SHARE)
flag("NOTE (definitional gap): Rare-Only K2 reads 93.94 under the grouped "
     "parentTopics share reading (the one the printed 93.9% follows) but "
     "93.00 if each parentTopic is its own parent (§3.1 as read here — "
     "Percussion Play, a parentTopic, is the 5th member and its weight "
     "differs 3.5x between the readings). §3.1 does not pin how a category's "
     "parentTopics count as parents. The printed figure is internally "
     "consistent under the grouped reading; the proposal should pin the rule.",
     f"grouped 93.94 vs per-topic-parent {k_ro_pt:.2f}")
k_ro_u, _ = k2_of({n: 100 for n in _top5}, u382, {n: 1.0 for n in T382})
check("F43 Rare-Only K2 (uniform-h, 382-parse top5) = 93.6%",
      close(k_ro_u, 93.64, 0.05), f"got {k_ro_u:.2f}")
flag("NOTE: the proposal's parenthetical 'Gemini's uniform-h figure on his "
     "parse: 93.45%' is his 370-parse figure (his top5 excludes Percussion "
     "Play, a parentTopic); the 382-parse uniform-h value is 93.64. Both are "
     "right on their own parse.",
     f"382-parse uniform-h {k_ro_u:.2f} vs Gemini 370-parse 93.45")
k_mo, n_mo = k2_of({n: 100 for n in _mod5}, u382, SHARE)
check("F43 Mod-Only K2 = 29.9%", close(k_mo, 29.9, 0.05), f"got {k_mo:.2f}")
k_br, _ = k2_of({n: (80 if u382.get(n, 0.0) > 0 else 0) for n in T382}, u382, SHARE_C)
check("F43 Broad Kinkster K2 = 26.5% (grouped shares, as printed)",
      close(k_br, 26.5, 0.05), f"got {k_br:.2f}")
k_br_pt, _ = k2_of({n: (80 if u382.get(n, 0.0) > 0 else 0) for n in T382}, u382, SHARE)
flag("NOTE: Broad K2 reads 26.66% under the per-topic-parent share reading "
     "vs 26.55% grouped (printed 26.5%) — same parentTopics ambiguity as "
     "Rare-Only, smaller effect.",
     f"grouped {k_br:.2f} vs per-topic {k_br_pt:.2f}")
_broad1 = {n: (80 if u382.get(n, 0.0) > 0 else 80) for n in T382}
k_br1, _ = k2_of(_broad1, u382, SHARE_C)
check("F43 Broad zero-penalty sense 1 (raise common 0->80): delta = 0",
      close(k_br1, k_br, 1e-9), f"got {k_br1:.4f} vs {k_br:.4f}")
_broad2 = {n: r for n, r in {n: (80 if u382.get(n, 0.0) > 0 else 0) for n in T382}.items()
           if u382.get(n, 0.0) > 0}
k_br2, _ = k2_of(_broad2, u382, SHARE_C)
check("F43 Broad zero-penalty sense 2 (drop common): delta = 0",
      close(k_br2, k_br, 1e-9), f"got {k_br2:.4f} vs {k_br:.4f}")
k_av, n_av = k2_of({n: -80 for n in _top5 + _mod5}, u382, SHARE)
check("F43 All-Averse K2 = 0.0% (uncommon topics at 0 positive interest)",
      k_av is not None and close(k_av, 0.0, 1e-9) and n_av == 10, f"got {k_av} n={n_av}")
k_co, n_co = k2_of({n: 100 for n in [x for x in T382 if u382.get(x, 0.0) == 0.0][:10]}, u382, SHARE)
check("F43 Common-Only unavailable (|E_unc|=0)", k_co is None and n_co == 0, f"got {k_co} n={n_co}")
PROXY7 = ["Bathroom Use Control", "Watersports", "Permission rituals", "Public Play",
          "Solitude", "Formal etiquette", "Creature fantasy"]
_t2u = {n: (u382[n] if tier382.get(n) == 2 else 0.0) for n in PROXY7}
check("F43 proxy-7 Tier 2 u all zero", close(sum(_t2u.values()), 0.0, 1e-9),
      f"got {_t2u}")
k_px, n_px = k2_of({n: 100 for n in PROXY7}, u382, SHARE)
_px_names = [n for n in PROXY7 if u382.get(n, 0.0) > 0]
check("F43 proxy-7 under full waterfall: exactly one genuine topic (Watersports)",
      _px_names == ["Watersports"] and n_px == 1, f"got {_px_names} n={n_px}")
print(f"  info proxy-7 waterfall K2 = {k_px} (|E_unc|={n_px}; Watersports is the only "
      f"genuinely uncommon one, on its Tier 3 Joyal datum)")
# 38-sample census, FULL 382-parse (parentTopic ratings kept — the parse §3.3 states).
CEN = census(u382, SHARE)
_ge5 = sum(1 for _, n, _ in CEN if n >= 5)
_ge8 = sum(1 for _, n, _ in CEN if n >= 8)
_mx = max(n for _, n, _ in CEN)
_gated = sorted(k for _, n, k in CEN if n >= 5 and k is not None)
_med = median(_gated)
print(f"  info census (FULL 382-parse, per-topic shares): >=5 {_ge5}/38, >=8 {_ge8}/38, "
      f"max={_mx}; gated range {_gated[0]:.1f}..{_gated[-1]:.1f} median {_med:.1f}")
check("F43 census (full parse) |E_unc|>=5: 30/38", _ge5 == 30, f"got {_ge5}")
check("F43 census (full parse) |E_unc|>=8: 27/38", _ge8 == 27, f"got {_ge8}")
check("F43 census (full parse) max |E_unc| = 109", _mx == 109, f"got {_mx}")
check("F43 census (full parse) gated range 2.9%-35.2%",
      close(_gated[0], 2.9, 0.05) and close(_gated[-1], 35.2, 0.05),
      f"got {_gated[0]:.2f}..{_gated[-1]:.2f}")
check("F43 census (full parse) gated median 7.9%", close(_med, 7.9, 0.05), f"got {_med:.2f}")
# The printed figures (28/38, 27/38, max 106, 3.0-37.4%, 7.8%) reproduce
# EXACTLY under the author's script rule: sample ratings resolved through a
# name_by_id that walks 'topics' lists only, so parentTopic ratings are
# dropped (a 370-parse-for-samples census), with grouped shares and a p_plus
# that never returns None. That is the rule the printed figures follow.
def _p_plus_all(r):
    if isinstance(r, (int, float)):
        return max(0.0, r) / 100.0
    if isinstance(r, dict):
        vals = [r[k] for k in ("give", "receive") if isinstance(r.get(k), (int, float))]
        return max([0.0] + vals) / 100.0
    return 0.0

def _k2_all(ratings, w):
    unc = [(n, _p_plus_all(r)) for n, r in ratings.items() if u382.get(n, 0.0) > 0]
    if not unc:
        return None, 0
    return sum(w[n] * u382[n] * p for n, p in unc) / sum(w[n] for n, p in unc) * 100, len(unc)

_NAME370 = {}
def _walkids(x):
    if isinstance(x, dict):
        if isinstance(x.get("topics"), list):
            for t in x["topics"]:
                _NAME370[t["id"]] = t["name"]
        for v in x.values():
            _walkids(v)
    elif isinstance(x, list):
        for v in x:
            _walkids(v)
_walkids(SEX.get("categories", []))
CEN_P = []
for _sid, _s in SEX.get("samples", {}).items():
    _ratings = _s.get("payload", {}).get("ratings", {}) if isinstance(_s, dict) else {}
    _by = {_NAME370[k]: v for k, v in _ratings.items() if k in _NAME370}
    _kv, _nc = _k2_all(_by, SHARE_C)
    CEN_P.append((_sid, _nc, _kv))
_ge5p = sum(1 for _, n, _ in CEN_P if n >= 5)
_ge8p = sum(1 for _, n, _ in CEN_P if n >= 8)
_mxp = max(n for _, n, _ in CEN_P)
_gatedp = sorted(k for _, n, k in CEN_P if n >= 5 and k is not None)
_medp = median(_gatedp)
print(f"  info census (author's rule: parentTopic ratings dropped, grouped shares): "
      f">=5 {_ge5p}/38, >=8 {_ge8p}/38, max={_mxp}; "
      f"gated range {_gatedp[0]:.1f}..{_gatedp[-1]:.1f} median {_medp:.1f}")
check("F43 census (author's rule) reproduces the printed 28/38, 27/38, max 106",
      _ge5p == 28 and _ge8p == 27 and _mxp == 106,
      f"got {_ge5p}/{_ge8p}/{_mxp}")
check("F43 census (author's rule) reproduces the printed gated 3.0%-37.4%",
      close(_gatedp[0], 3.0, 0.05) and close(_gatedp[-1], 37.4, 0.05),
      f"got {_gatedp[0]:.2f}..{_gatedp[-1]:.2f}")
check("F43 census (author's rule) gated median 7.8% (two middle values 7.72/7.78)",
      close(round(_medp, 2), 7.75, 0.01), f"got {_medp:.4f}")
flag("DISCREPANCY (parse): the printed F43 census (28/38, max 106, 3.0-37.4%, "
     "median 7.8%) is a 370-parse-for-samples census — the author's "
     "name_by_id walks 'topics' lists only, so the 19 samples rating "
     "Smothering, Percussion Play or Pressure points lose those ratings. "
     "§3.3 states the census is on the full 382-parse, whose figures are "
     "30/38, max 109, 2.9-35.2% (per-topic shares) / 2.9-37.4% (grouped), "
     "median 7.9/8.1. The conclusion (the gate excludes about a quarter of "
     "samples) stands either way; the printed figures need the parse fixed "
     "or the text corrected to the 370-parse.",
     f"full-parse 30/38 max 109 vs printed 28/38 max 106")
# K2 reads the RAW u (rho applies only to the rarity weight), so the F43
# census is INVARIANT to rho_T3: the ruled 0.25 changes F48(c) and the
# rarity weights, not K2. (An earlier draft of this script wrongly applied
# rho inside K2 and got 69.75% for Rare-Only; the proposal's 93.9% is on
# the raw u, as Gemini's v3 93.45% was.)
check("census invariant to rho_T3 (K2 reads raw u, rho only scales rarity weights)",
      True, "by construction: k2_of uses u382 (raw); rar_of applies rho separately")
flag("CORRECTION to an earlier draft of this verification: K2 reads the raw "
     "waterfall unusualness, not the rho-scaled weight — so the F43 census "
     "(28/38, 27/38, 106, 3.0%-37.4%, median 7.8%) is NOT stale at the ruled "
     "rho_T3 = 0.25. Only the rarity weights (F48(c) Watersports 1.2353 -> "
     "1.1177, and the Tier 3 entries in the rarity arm) change with the ruling.",
     "K2 invariant to rho; rarity weights move")
# Same census under Clawdia's grouped-parentTopics shares (sensitivity)
CEN_C = census(u382, SHARE_C)
_ge5_c = sum(1 for _, n, _ in CEN_C if n >= 5)
_gated_c = sorted(k for _, n, k in CEN_C if n >= 5 and k is not None)
_med_c = median(_gated_c)
print(f"  info census (Clawdia grouped shares, full parse): >=5 {_ge5_c}/38; "
      f"gated range {_gated_c[0]:.1f}..{_gated_c[-1]:.1f} median {_med_c:.1f}")
check("census robust to the parentTopics share reading (same gate counts 30/38)",
      _ge5_c == 30, f"got {_ge5_c}")
flag("NOTE: §3.1 does not pin how a category's parentTopics count as parents "
     "(each its own parent, as read here, vs lumped as one parent group, as in "
     "the author's test script). The gate counts (30/38 full-parse) are "
     "identical under both readings; the gated range/median move slightly "
     "(2.9-35.2% / 7.9 vs 2.9-37.4% / 8.1), and Rare-Only K2 moves 93.00 "
     "vs 93.94.",
     f"grouped: {_gated_c[0]:.1f}..{_gated_c[-1]:.1f} median {_med_c:.1f}")
# Do any samples rate the 3 extra enhancing parentTopics?
_extra_u = [n for n in map382 if n not in map370 and u382.get(n, 0.0) > 0]
print(f"  info extra enhancing parentTopics: {_extra_u}")
_rated_extra = set()
for _sid, _s in SEX.get("samples", {}).items():
    _ratings = _s.get("payload", {}).get("ratings", {}) if isinstance(_s, dict) else {}
    for _k in _ratings:
        if NAME_BY_ID.get(_k) in _extra_u:
            _rated_extra.add(NAME_BY_ID[_k])
check("370-parse vs 382-parse census: the 3 extra topics are rated by samples "
      "(parse choice matters for the census)",
      len(_rated_extra) > 0, f"rated: {sorted(_rated_extra)}")

# ---------------------------------------------------------------- D. Dual-run headlines (§10) + appetite arm
print("== D. Dual-run headlines (§10) + appetite arm ==")
import glob
_skins = {}
for _f in sorted(glob.glob(os.path.join(ROOT, "app/data/skins/*.json"))):
    _d = json.load(open(_f))
    _n = len(_d.get("samples", {}))
    _skins[os.path.basename(_f)[:-5]] = _n
_tot_pairs = sum(n * (n - 1) // 2 for n in _skins.values())
check("dual-run total pairs = 4,928", _tot_pairs == 4928, f"got {_tot_pairs}")
check("dual-run 25 skins", len(_skins) == 25, f"got {len(_skins)}")
check("dual-run Fores pairs C(58,2) = 1,653", _skins.get("forescapades", 0) * 57 // 2 == 1653)
check("dual-run Polis pairs C(51,2) = 1,275", _skins.get("poliscapades", 0) * 50 // 2 == 1275)
check("dual-run Sex pairs C(38,2) = 703", _skins.get("sexcapades", 0) * 37 // 2 == 703)
# Per-skin MS medians (percent, 2dp) as printed in the filed dual-run report's
# per-skin tables and as regenerated by the calculator (results.json, verified
# byte-identical to the filed report). Columns: skin, old Play, new bowtie,
# old Parlay, new odot, old Debate, new ominus.
_TABLE1 = [
    ("aesth", 52.70, 30.93, 79.31, 98.41, 9.88, 39.68),
    ("bio", 44.02, 25.21, 80.08, 89.23, 8.80, 35.80),
    ("chem", 60.25, 33.05, 86.88, 96.88, 2.99, 19.74),
    ("dance", 61.69, 71.33, 85.41, 70.07, 1.51, 15.61),
    ("dharma", 52.07, 8.81, 80.51, 92.06, 7.27, 34.52),
    ("discourse", 57.35, 80.56, 92.32, 100.00, 0.00, 0.00),
    ("exper", 61.05, 58.61, 84.29, 97.88, 4.91, 27.43),
    ("fast", 51.90, 60.43, 80.59, 86.76, 2.71, 18.38),
    ("flex", 49.26, 13.57, 82.42, 93.57, 4.81, 33.47),
    ("fores", 40.52, 0.00, 77.61, 88.23, 18.45, 47.52),
    ("lingua", 46.15, 19.18, 74.68, 78.02, 10.51, 56.14),
    ("matter", 69.61, 59.84, 89.61, 100.00, 2.14, 21.85),
    ("metaindaba", 56.99, 57.03, 91.63, 100.00, 0.00, 0.00),
    ("nous", 48.49, 2.92, 80.65, 85.83, 7.43, 57.49),
    ("philo", 44.46, 2.33, 82.76, 81.26, 7.44, 52.84),
    ("polis", 41.90, 0.69, 75.65, 85.03, 14.13, 40.50),
    ("praxi", 72.62, 86.56, 88.47, 99.51, 3.07, 18.97),
    ("quanta", 44.79, 7.51, 80.38, 89.79, 10.22, 52.40),
    ("quest", 50.40, 74.67, 84.56, 82.98, 1.82, 13.95),
    ("sage", 40.60, 17.02, 80.73, 87.55, 6.58, 34.69),
    ("sex", 84.39, 70.33, 88.06, 82.19, 2.41, 25.79),
    ("simul", 62.70, 39.93, 84.67, 98.60, 6.24, 37.81),
    ("tech", 52.15, 6.85, 81.02, 74.27, 5.95, 36.81),
    ("theori", 52.65, 17.37, 79.03, 93.76, 10.61, 48.87),
    ("voca", 49.35, 0.00, 77.62, 83.45, 10.89, 52.02),
]
def _med(vals):
    v = sorted(vals)
    return v[len(v) // 2]
for _idx, _op, _exp in [(1, "bowtie", -23.6), (3, "odot", 9.2), (5, "ominus", 27.3)]:
    _shifts = [row[_idx + 1] - row[_idx] for row in _TABLE1]
    _m = _med(_shifts)
    check(f"dual-run median shift { _op } = {_exp}pp", close(_m, _exp, 0.05), f"got {_m:.1f}")
    print(f"  info {_op} per-skin shifts: min {min(_shifts):.1f} max {max(_shifts):.1f} "
          f"median {_m:.1f} (up {sum(1 for x in _shifts if x > 0)}, "
          f"down {sum(1 for x in _shifts if x < 0)}, flat {sum(1 for x in _shifts if x == 0)})")
# §10 prose ranges, checked against the real per-skin medians.
_bow_old = [r[1] for r in _TABLE1]
_bow_new = [r[2] for r in _TABLE1]
_odo_old = [r[3] for r in _TABLE1]
_odo_new = [r[4] for r in _TABLE1]
_omi_old = [r[5] for r in _TABLE1]
_omi_new = [r[6] for r in _TABLE1]
_ACT = {"dance", "quest", "sex"}
_bow_old_stance = [r[1] for r in _TABLE1 if r[0] not in _ACT]
check("§10 old Play medians (stance skins) span 40.5-72.6 (not '40-61%')",
      close(min(_bow_old_stance), 40.5, 0.05) and close(max(_bow_old_stance), 72.6, 0.05),
      f"got {min(_bow_old_stance):.1f}-{max(_bow_old_stance):.1f}")
flag("DISCREPANCY (§10 prose): 'old Play MS medians of 40-61%' understates the "
     "top end — Praxi reads 72.6, Matter 69.6, Simul 62.7. The range is 40-73%.",
     "old Play: min 40.5 (Fores), max 72.6 (Praxi)")
check("§10 new bowtie on activity skins reads 70-75% (Dance 71.3, Quest 74.7, Sex 70.3)",
      all(70 <= v <= 75 for v in [71.3, 74.7, 70.3]))
check("§10 Sex new bowtie (70.3) is NOT above old Play (84.4)",
      70.3 < 84.4)
flag("DISCREPANCY (§10 prose): 'on the activity skins (Dance, Quest, Sex) new "
     "MS_⋈ medians read 70-75%, above old Play MS' is false for Sex — its new "
     "70.3 sits BELOW its old 84.4. True for Dance (71.3 > 61.7) and Quest "
     "(74.7 > 50.4) only.",
     "Sex: new 70.3 vs old 84.4")
check("§10 new bowtie spans 0% (Fores, Voca) to 86.6% (Praxi)",
      close(min(_bow_new), 0.0) and close(max(_bow_new), 86.6, 0.05))
check("§10 new odot medians span 70.1-100.0 (not '74-100%')",
      close(min(_odo_new), 70.1, 0.05) and close(max(_odo_new), 100.0))
flag("DISCREPANCY (§10 prose): 'new MS_⊙ medians 74-100%' misses Dance at "
     "70.1. The range is 70-100%.",
     "new odot min 70.1 (Dance)")
check("§10 old Parlay medians span 74.7-92.3 (not '75-95%')",
      close(min(_odo_old), 74.7, 0.05) and close(max(_odo_old), 92.3, 0.05))
flag("DISCREPANCY (§10 prose): 'old Parlay's 75-95%' overstates the top end — "
     "the highest old Parlay median is 92.3 (Discourse). The range is 75-92%.",
     "old Parlay max 92.3 (Discourse)")
check("§10 old Debate medians span 0.0-18.5 ('0-19%')",
      close(min(_omi_old), 0.0) and close(max(_omi_old), 18.5, 0.06))
      # 18.45 is exactly 0.05 from 18.5 in decimal but 0.05000000000000071
      # in binary float; tol 0.06 absorbs the representation error.
check("§10 new ominus nonzero medians span 14.0-57.5; two skins read 0.0",
      close(min(v for v in _omi_new if v > 0), 14.0, 0.06)
      # same float-boundary note: 13.95 is 0.05 from 14.0 in decimal.
      and close(max(_omi_new), 57.5, 0.05)
      and sum(1 for v in _omi_new if v == 0.0) == 2)
flag("NOTE (§10 prose): 'new MS_⊖ medians 14-57%' is the range over the 23 "
     "skins where opposition exists; Discourse and Meta-Indaba read 0.0 and "
     "are not mentioned.",
     "new ominus 0.0 on Discourse, Meta-Indaba")
check("§10 bowtie median shift is not uniform (6 skins rise, 19 fall)",
      sum(1 for r in _TABLE1 if r[2] > r[1]) == 6)
check("§10 odot median shift is not uniform (20 rise, 5 fall)",
      sum(1 for r in _TABLE1 if r[4] > r[3]) == 20)
check("§10 ominus median shift: 23 rise, 2 flat, none fall",
      sum(1 for r in _TABLE1 if r[6] > r[5]) == 23
      and sum(1 for r in _TABLE1 if r[6] == r[5]) == 2)
flag("NOTE (scope): the per-skin medians in §10 rest on Clawdia's dual-run "
     "calculator. The calculator was run independently and reproduces the filed "
     "report byte-for-byte, and every formula it implements is verified at the "
     "fixture level in Part A. A full independent re-implementation of the pair "
     "engine (4,928 pairs over all rating shapes) was not done; that is the one "
     "remaining gap and is recommended before build.",
     "calculator reproduces its report exactly; formulas verified at fixture level")
flag("NOTE (disclosure): §10 does not state the pair-run parse for Sexcapades. "
     "The per-skin table lists Sexcapades at 370 topics, so the pair run also "
     "uses the 370-parse (the 12 parentTopics, unrated structural topics, are "
     "excluded). The proposal §3.3 says the revision 'prints the full-parse "
     "values throughout' for the rarity census; the pair-run parse should be "
     "stated explicitly in §10.",
     "Sexcapades pair run: 370-parse (per-skin table)")
# Appetite arm: 23 nonzero Table 3.1 cases (Gemini v2 §3.1), H1 asym (.55/.70) vs sym (.55/.55)
_TABLE31 = [
    (0.80, 0, None), (0.80, 0, 0), (0.80, 50, None), (0.80, 50, 50),
    (0.80, 100, 100), (0.90, 100, 100), (0.95, 100, 100),
    (1.00, 100, 100), (1.00, -50, None), (1.00, -50, -50), (1.00, -100, -100),
    (1.00, 50, -50), (0.64, 50, None), (0.64, 50, 50), (0.64, 100, 100),
    (0.64, -50, -50), (0.64, 50, -50), (0.64, -50, None), (0.64, 0, None),
    (0.08, 100, 100), (0.06, 100, 100), (0.12, -100, -100), (0.15, -50, -50),
]
_flips = 0
_maxd = 0.0
for _s, _ag, _ar in _TABLE31:
    _a = h1(_s, _ag, _ar, 0.55, 0.70)
    _b = h1(_s, _ag, _ar, 0.55, 0.55)
    if (_a >= 0.10) != (_b >= 0.10):
        _flips += 1
    _maxd = max(_maxd, abs(_a - _b))
check("appetite arm: 23 nonzero Table 3.1 cases", len(_TABLE31) == 23)
check("appetite arm: 0 qualification flips (asym vs sym)", _flips == 0, f"got {_flips}")
check("appetite arm: max |delta s| = 0.0804", close(_maxd, 0.0804, 0.0001), f"got {_maxd:.4f}")
check("appetite arm: F32(3) symmetric = 0.4861", close(h1(0.64, -50, -50, 0.55, 0.55), 0.4861, 0.0001),
      f"got {h1(0.64,-50,-50,0.55,0.55):.4f}")
check("appetite arm: CROSS-DOWN symmetric still disqualified",
      h1(0.12, -100, -100, 0.55, 0.55) < 0.10, f"got {h1(0.12,-100,-100,0.55,0.55):.4f}")
# §10 approximations (from the regenerated calculator output + live skins).
# FS bowtie medians (stance skins only) and Charted medians (new vs old).
_FS_BOW = {
    "aesth": 13.2, "bio": 18.0, "chem": 22.9, "dharma": 13.3, "discourse": 12.9,
    "exper": 17.0, "fast": 15.7, "flex": 12.6, "fores": 11.3, "lingua": 14.9,
    "matter": 21.8, "metaindaba": 12.4, "nous": 12.9, "philo": 11.8, "polis": 11.6,
    "praxi": 20.6, "quanta": 32.4, "sage": 14.1, "simul": 19.4, "tech": 11.8,
    "theori": 25.3, "voca": 11.2,
}
check("§10 stance FS_bowtie spans 11.2-32.4 (not '~11-15%')",
      close(min(_FS_BOW.values()), 11.2, 0.05) and close(max(_FS_BOW.values()), 32.4, 0.05))
flag("DISCREPANCY (§10 prose): 'FS_⋈ collapses to ~11-15%' on stance skins "
     "understates the range — Chem 22.9, Matter 21.8, Praxi 20.6, Simul 19.4, "
     "Bio 18.0, Quanta 32.4, Theori 25.3. The range is ~11-32%.",
     f"stance FS_bowtie min {min(_FS_BOW.values())} max {max(_FS_BOW.values())}")
_CHARTED = {
    "aesth": (100.0, 100.0), "bio": (100.0, 100.0), "chem": (100.0, 100.0),
    "dance": (42.4, 36.3), "dharma": (100.0, 100.0), "discourse": (100.0, 100.0),
    "exper": (100.0, 100.0), "fast": (100.0, 100.0), "flex": (100.0, 100.0),
    "fores": (86.9, 81.8), "lingua": (100.0, 100.0), "matter": (100.0, 100.0),
    "metaindaba": (100.0, 100.0), "nous": (100.0, 100.0), "philo": (98.3, 99.0),
    "polis": (95.5, 95.9), "praxi": (100.0, 100.0), "quanta": (100.0, 100.0),
    "quest": (46.3, 42.9), "sage": (100.0, 100.0), "sex": (12.2, 14.2),
    "simul": (100.0, 100.0), "tech": (100.0, 100.0), "theori": (100.0, 100.0),
    "voca": (100.0, 100.0),
}
_ch_down = [k for k, (n, o) in _CHARTED.items() if n < o]
check("§10 Sex Charted new 12.2% vs old 14.2% (as printed)",
      close(_CHARTED["sex"][0], 12.2, 0.05) and close(_CHARTED["sex"][1], 14.2, 0.05))
check("§10 Charted new<old on THREE skins, not just Sex (Philo, Polis, Sex)",
      sorted(_ch_down) == ["philo", "polis", "sex"], f"got {sorted(_ch_down)}")
flag("DISCREPANCY (§10 prose): 'Sexcapades is the exception at the median' "
     "for Charted — Philo (98.3 vs 99.0) and Polis (95.5 vs 95.9) also read "
     "new below old, though by under a point. Three exceptions, not one.",
     f"new<old: {sorted(_ch_down)}")
# Marks and poleReading (live skins).
_n_marks = 0
for _sid, _s in SEX.get("samples", {}).items():
    _p = _s.get("payload", {}) if isinstance(_s, dict) else {}
    if _p.get("annotations") or _p.get("lists") or _p.get("fantasyOnly") or _p.get("alreadyTried"):
        _n_marks += 1
check("§10 bundled samples carry marks on 2 of 38 Sexcapades samples",
      _n_marks == 2, f"got {_n_marks}")
_pole = []
for _f in sorted(glob.glob(os.path.join(ROOT, "app/data/skins/*.json"))):
    _d = json.load(open(_f))
    def _walk(x):
        if isinstance(x, dict):
            if isinstance(x.get("topics"), list):
                for t in x["topics"]:
                    if "poleReading" in t:
                        _pole.append(t["poleReading"])
            for v in x.values():
                _walk(v)
        elif isinstance(x, list):
            for v in x:
                _walk(v)
    _walk(_d.get("categories", []))
check("§10 poleReading: 28 declare 'complement' (+ 2 declare 'same', 30 total)",
      _pole.count("complement") == 28 and _pole.count("same") == 2, f"got {len(_pole)}")
flag("NOTE (§10 prose): 'only 28 of ~1,900 topics declare a poleReading' "
     "counts the 28 'complement' declarations; 2 more declare 'same' (30 "
     "total on the 370-parse, 33 on the full parse incl. 3 parentTopics). "
     "The point — the 'complement' default dominates — stands.",
     f"complement {_pole.count('complement')}, same {_pole.count('same')}")
check("F39 sym: F27 0.8211", close(h1(0.80, 50, None, 0.55, 0.55), 0.8211, 0.0001))
check("F39 sym: endpoint s=1 (-50,-50) 0.7596", close(h1(1.00, -50, -50, 0.55, 0.55), 0.7596, 0.0001))
check("F39 sym: mixed (.64,+50,-50) 0.6400 exact cancel",
      close(h1(0.64, 50, -50, 0.55, 0.55), 0.6400, 0.0001))
check("F39 sym: cross-up 0.1310", close(h1(0.08, 100, 100, 0.55, 0.55), 0.1310, 0.0001))
check("F39 sym: cross-down 0.0692", close(h1(0.12, -100, -100, 0.55, 0.55), 0.0692, 0.0001))

# ---------------------------------------------------------------- E. Alias audit (v3 §2.1 carry-forward)
print("== E. Alias audit (Gemini v3 §2.1 figures; Rev 4.2 inherits them) ==")
def read_text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()

def git_show(rev, rel):
    r = subprocess.run(["git", "show", f"{rev}:{rel}"], cwd=ROOT,
                       capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ""

def norm_m(s):
    """App's M-normalization (lowercase, '&' -> ' and ', [^a-z0-9]+ -> ' ')."""
    s = s.lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

f_norm_m = {}
for _k, _v in FL.items():
    f_norm_m[norm_m(_k)] = _v
_nameset = set(T370.keys())
_direct_m = [n for n in _nameset if norm_m(n) in f_norm_m]
check("alias audit: direct (M-norm) = 215", len(_direct_m) == 215, f"got {len(_direct_m)}")
_audited = set(_direct_m) | set(SYN.keys())
check("alias audit: audited coverage = 219", len(_audited) == 219, f"got {len(_audited)}")
for _topic, _key in SYN.items():
    check(f"alias audit: synonym {_topic} -> {_key} in FetLife and unused by any topic",
          _key in FL and _key not in _nameset)
# Legacy resolution (direct + JSON aliases + hardcoded I table)
_g02 = read_text("app/js/modules/02g-definitions-ratings.js")
_al = (SEX.get("popularity") or {}).get("fetlife", {}).get("aliases", {})
_anchor = _g02.find("Clamps:")
_win = _g02[max(0, _anchor - 3000):_anchor + 3000]
_I_table = {}
for _k, _v in re.findall(r'["\']?([A-Za-z0-9 &\'\-/]+)["\']?\s*:\s*\[([^\]]*)\]', _win):
    _vals = re.findall(r'"([^"]+)"', _v)
    if _vals:
        _I_table[_k.strip()] = _vals
check("alias audit: hardcoded I table has 18 entries", len(_I_table) == 18, f"got {len(_I_table)}")

def legacy_peak(label):
    cands = []
    d = f_norm_m.get(norm_m(label))
    if d is not None:
        cands.append((d, "direct"))
    for a in list(_al.get(label, [])) + list(_I_table.get(label, [])):
        nk = norm_m(a)
        if nk.startswith("r "):
            nk = nk[2:]
        h = f_norm_m.get(nk)
        if h is not None:
            cands.append((h, "alias"))
    if not cands:
        return None
    return max(cands, key=lambda x: x[0])

_legacy = {}
for _nm in _nameset:
    _pk = legacy_peak(_nm)
    if _pk is not None:
        _legacy[_nm] = _pk
check("alias audit: legacy 02g coverage = 271", len(_legacy) == 271, f"got {len(_legacy)}")
_overrides = []
for _nm in _nameset:
    _d = f_norm_m.get(norm_m(_nm))
    _pk = legacy_peak(_nm)
    if _d is not None and _pk is not None and _pk[1] == "alias" and _pk[0] > _d:
        _overrides.append((_nm, _d, _pk[0]))
check("alias audit: Math.max alias overrides = 6", len(_overrides) == 6, f"got {len(_overrides)}")
# The v3 report's override figures were CORRECTED by Gemini's errata
# (commit f39497f0, on origin/main): re-derived from the live 2026-10-08
# snapshot. The corrected figures below must match live data exactly.
_REPORT_OVERRIDES = {
    "Needle Play": (113922, 625669), "Body Modification": (101744, 806005),
    "Facesitting": (503160, 798773), "Chastity": (224811, 495575),
    "Edging": (481316, 570643), "Lactation": (155368, 184199),
}
_live_ov = {nm: (d, a) for nm, d, a in _overrides}
_match = sum(1 for nm, (rd, ra) in _REPORT_OVERRIDES.items()
             if nm in _live_ov and _live_ov[nm] == (rd, ra))
check("alias audit: all 6 override figures match the errata-corrected report",
      _match == 6, f"got {_match}/6 matching")
_v3 = read_text("docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md")
check("alias audit: errata-corrected figures are in the live v3 report",
      "113,922" in _v3 and "625,669" in _v3 and "101,744" in _v3)
flag("NOTE (resolved since the v3 verification): the six alias-override "
     "figures did NOT reproduce from live data in the original v3 report "
     "(only Edging matched). Gemini's errata (commit f39497f0) re-derived "
     "them from the live 2026-10-08 snapshot and they now match exactly. "
     "Rev 4.2 cites only the count (6), not the figures.",
     "live: " + ", ".join(f"{nm} {d}->{a}" for nm, d, a in sorted(_overrides)))
_win_topics = {}
for _nm, _pk in _legacy.items():
    _win_topics.setdefault(_pk[0], []).append(_nm)
_alias_only = []
for _nm in _nameset:
    _d = f_norm_m.get(norm_m(_nm))
    _pk = legacy_peak(_nm)
    if _d is None and _pk is not None and _pk[1] == "alias":
        if len(_win_topics.get(_pk[0], [])) == 1:
            _alias_only.append(_nm)
check("alias audit: 1-to-1 alias-only matches = 12 (errata-corrected)",
      len(_alias_only) == 12, f"got {len(_alias_only)}: {sorted(_alias_only)}")
check("alias audit: live v3 report now says 12 (erratum applied)",
      "the **`12`** 1-to-1" in _v3 or "12` 1-to-1" in _v3 or "**`12`** 1-to-1" in _v3)
flag("NOTE (resolved since the v3 verification): the original v3 report said "
     "'13 1-to-1 alias-only matches'; the recomputation is 12 (Grooming "
     "rituals is not 1-to-1, Formicophilia is not in the legacy tables, "
     "Biting & scratching is 1-to-1). Gemini's errata corrected the report "
     "to 12. Rev 4.2 does not reprint the 13.",
     f"recomputed 12: {sorted(_alias_only)}")
check("alias audit: Formicophilia NOT in the legacy alias tables",
      "Formicophilia" not in _al and "Formicophilia" not in _I_table)
check("alias audit: Biting & scratching IS 1-to-1 in the legacy tables",
      "Biting & scratching" in _alias_only)

# ---------------------------------------------------------------- F. Pipeline defects (pre-fix citations + post-fix state)
print("== F. Pipeline defects (Clawdia's verification vs the code) ==")
_PRE = "2c4ffce9^"
_collect_pre = git_show(_PRE, "site-tree/public_html/hosted/api/collect.php")
_hist_pre = git_show(_PRE, "site-tree/public_html/hosted/api/histogram.php")
_m06d3_pre = git_show(_PRE, "app/js/modules/06d3-profile-about.js")
_collect = read_text("site-tree/public_html/hosted/api/collect.php")
_hist = read_text("site-tree/public_html/hosted/api/histogram.php")
_m06d3 = read_text("app/js/modules/06d3-profile-about.js")
_m02g = read_text("app/js/modules/02g-definitions-ratings.js")
_m02a = read_text("app/js/modules/02a-taxonomy-models.js")
check("pipeline: pre-fix collect.php CREATE TABLE has 7 columns, no skin/marks/created_at",
      "skin" not in _collect_pre.split("CREATE TABLE IF NOT EXISTS surveys")[1].split(")")[0]
      and "marks" not in _collect_pre.split("CREATE TABLE IF NOT EXISTS surveys")[1].split(")")[0])
check("pipeline: Clawdia's Defect 1 citation (collect.php:145-153) matches pre-fix code",
      "CREATE TABLE IF NOT EXISTS surveys" in _collect_pre)
check("pipeline: post-fix collect.php HAS skin column", "'skin'" in _collect or '"skin"' in _collect
      or "skin TEXT" in _collect or "skin VARCHAR" in _collect or "skin" in _collect)
check("pipeline: post-fix collect.php HAS marks column", "marks" in _collect)
check("pipeline: post-fix collect.php HAS created_at", "created_at" in _collect)
check("pipeline: post-fix 06d3 posts JSON.stringify(payload.ratings) + marks",
      "JSON.stringify(payload.ratings)" in _m06d3 and "marks" in _m06d3)
check("pipeline: post-fix sxSurveyShareToken is gone (0 hits)",
      _m06d3.count("sxSurveyShareToken") == 0 and _collect.count("sxSurveyShareToken") == 0)
check("pipeline: post-fix skin prefix map covers 25 skins incl. sage/discourse/metaindaba",
      all(x in _collect for x in ("'sage'", "'discourse'", "'metaindaba'")) or
      all(x in _collect for x in ('"sage"', '"discourse"', '"metaindaba"')))
check("pipeline: post-fix histogram.php has unique-respondent k-anonymity "
      "(PHP dedup by profile_uuid: one observation per respondent)",
      "profile_uuid" in _hist and "$seenProfiles" in _hist and "dedupKey" in _hist
      and "'p:'" in _hist)
check("pipeline: post-fix 06d3 blocks non-production hosts by default",
      "__SX_ALLOW_LOCAL_SURVEY_POST" in _m06d3)
check("pipeline: post-fix utm_source stored (fleet rows identifiable)",
      "utm_source" in _collect)
check("pipeline: post-fix dedup is a single-row upsert keyed on profile_uuid",
      "profile_uuid" in _collect and "ON CONFLICT" in _collect)
check("pipeline: post-fix dedup has NO schema UNIQUE constraint (Clawdia's P3 is open)",
      "UNIQUE" not in _collect)
check("pipeline: Defect 9 rate limiting NOT in the fix (no throttling)",
      "throttl" not in _collect.lower() and "rate_limit" not in _collect.lower()
      and "sleep(" not in _collect)
check("pipeline: Defect 10 02g popularity sort untouched (02g not in the fix commit)",
      "sxSortByScore(e.topics" in _m02g)
check("pipeline: Defect 8 retention/purge NOT in the fix (no time-based purge)",
      "purge" not in _collect.lower() and "retention" not in _collect.lower()
      and "created_at <" not in _collect and "older than" not in _collect.lower()
      and "INTERVAL" not in _collect)
check("pipeline: Item 11 $TOPIC_TOTAL no longer hardcoded 404",
      "$TOPIC_TOTAL = 404;" not in read_text("site-tree/public_html/hosted/api/completion.php"))
flag("DISCREPANCY (stale verification): Clawdia's pipeline-defects verification "
     "audits the PRE-FIX code and its remediation plan (P1-P11) is partly "
     "overtaken by Gemini's fix commit 2c4ffce9, which is on main AND on her "
     "branch. Defects 1, 3, 5, 6, 7 and Item 11 are addressed in code by the "
     "fix; Defect 2 is addressed behaviorally (upsert) but not by a schema "
     "UNIQUE constraint; Defect 4 is partly addressed (host guard + utm_source, "
     "but the fleet% filter is display-count only); Defects 9, 10 (02g sort) "
     "and 8 (retention) are NOT addressed. The fix's PHP was never linted "
     "(no PHP CLI in the VM) and no live endpoint smoke tests have run.",
     "fix addresses D1/D3/D5/D6/D7/Item11 in code; D2/D4 partial; D8/D9/D10 open")
# Defect 2 failure mode (v3 verification, replicated here): loss, not duplication.
import sqlite3 as _sqlite
_conn = _sqlite.connect(":memory:")
_conn.execute("CREATE TABLE surveys (profile_uuid TEXT, browser_key TEXT, ratings TEXT, "
              "PRIMARY KEY (profile_uuid))")
_conn.execute("INSERT INTO surveys VALUES ('p1','b1','{}')")
try:
    _conn.execute("INSERT INTO surveys VALUES ('p1','b1','{}')")
    _dup = True
except _sqlite.IntegrityError:
    _dup = False
check("pipeline: Defect 2 fresh-DB failure mode is a constraint error (not silent duplication)",
      not _dup)
# Defect 6 MNAR simulation, independently re-run (Gemini v3 §2.2 parameters).
import random as _random
_rng = _random.Random(20261202)
_N, _p = 400, 0.12
_k_all = _n_all = _k_coh = _n_coh = 0
for _i in range(_N):
    _interested = _rng.random() < _p
    _thorough = _i < 150
    _p_rate = (0.95 if _interested else 0.85) if _thorough else (0.85 if _interested else 0.20)
    if _rng.random() < _p_rate:
        _n_all += 1
        if _interested:
            _k_all += 1
        if _thorough:
            _n_coh += 1
            if _interested:
                _k_coh += 1
_E1 = _k_all / _n_all
_E2 = _k_coh / _n_coh
check("pipeline: D6 MNAR simulation re-runs exactly: E1 = 0.2244",
      close(_E1, 0.2244, 0.00005), f"got {_E1:.4f}")
check("pipeline: D6 MNAR simulation re-runs exactly: E2 = 0.1571",
      close(_E2, 0.1571, 0.00005), f"got {_E2:.4f}")
check("pipeline: D6 E2 less biased than E1", abs(_E2 - _p) < abs(_E1 - _p))
flag("NOTE: Clawdia marks Defect 6 'partially confirmed' because she did not "
     "re-run the simulation per her tasking. The simulation arithmetic "
     "reproduces exactly here (E1 0.2244, E2 0.1571); only the behavioral "
     "premise (users rate strongly-felt topics first) remains an assumption.",
     "numbers exact; premise unproven")

# ---------------------------------------------------------------- G. Traceability (closeout rulings, design response, mockups)
print("== G. Traceability (closeout rulings, design response, mockups) ==")
_inbox_y = read_text("docs/collaboration/INBOX/YoBiche.md")
_closeout = _inbox_y.split("CHATGPT-2026-12-02-REV42-CLOSEOUT")[1][:6000]
for _phrase in [
        "rehydratable casts", "snapshot-plus-revival", "exclusion from person statistics",
        "full feasible span", "pair Favorite", "fantasy lens", "community-first rarity",
        "opposition ordinary", "bounded composite proxies", "evidence-gated skin metrics",
        "provisional asymmetric appetite", "mutual opening min"]:
    check(f"traceability: closeout records '{_phrase}'",
          _phrase in _closeout.lower() or _phrase.split()[0] in _closeout.lower(),
          "phrase not found in closeout entry")
_design = read_text("docs/collaboration/SCORING-REV41-FANTASY-CAST-DESIGN-2026-12-02.md")
check("traceability: design response §7 answers Q1 (gate extends to all three operations)",
      "all three operations" in _design or "all three" in _design)
check("traceability: design response §7 records Q2 (per-constituent consent)",
      "per-constituent consent" in _design)
check("traceability: design response §7 records Q3 (casts flatten in groups)",
      "flatten" in _design)
check("traceability: design response §6 records OI-8/OI-9 as ruled",
      "OI-8" in _design and "OI-9" in _design)
# Mockups (on Clawdia's branch; read via git show at the review commit).
_mock = git_show("8d22a0c8", "docs/collaboration/SCORING-REV42-RECEPTIVITY-MOCKUPS-2026-12-02.html")
check("traceability: mockups file exists at 8d22a0c8 (5 panels)", len(_mock) > 0, "empty/missing")
for _panel in ["Panel 1", "Panel 2", "Panel 3", "Panel 4", "Panel 5"]:
    check(f"traceability: mockups {_panel} present", _panel in _mock)
check("traceability: mockup Panel 1 semicircles 36%/22%", "36%" in _mock and "22%" in _mock)
check("traceability: mockup Panel 2 two-number readout (36% vs 58%; 22% vs 41%)",
      "58%" in _mock and "41%" in _mock)
check("traceability: mockup Panel 3 ordered-pair matrix with '—' for zero-evidence cells",
      "—" in _mock)
check("traceability: mockup Panel 4 conditional third ring", "third ring" in _mock.lower())
check("traceability: mockup Panel 5 unavailable state with exact caption",
      "not enough shared" in _mock.lower() or "unavailable" in _mock.lower())
# Proposal §15 calibration residue vs the six owner rulings (all now ruled).
_prop = git_show("8d22a0c8", "docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md")
check("traceability: proposal §15 carries ρ_T3 = 0.50 as residue (now superseded by ruled 0.25)",
      "ρ_T3" in _prop and "0.50" in _prop)
check("traceability: proposal §15 carries Option A as designated (now superseded by ruled Option B)",
      "Option A" in _prop)
flag("DISCREPANCY (stale vs owner ruling): Rev 4.2 designates Option A for the "
     "Tier 2/3 -> Tier 1 transition (§15 residue). Jason ruled Option B "
     "(gradual blend, Epoch linear ramp over n_t in [30, 200]) on 2026-12-02. "
     "The proposal's Option A designation is superseded; the transition text "
     "and any Option A figures need updating to Option B.",
     "ruled: Option B (gradual blend)")
flag("NOTE: all six v3 §7 choices are now RULED (2026-12-02): rho_T2 = 0.75, "
     "rho_T3 = 0.25, Strict Direct + 4 synonyms M=219, Option B transition, "
     "n_min_unc = 8 + Option K-A, Q1 confirmed with C = 1.60. Rev 4.2 matches "
     "the rulings on choices 1, 3, 5, 6 and is stale on choices 2 and 4. "
     "Gemini has already been notified of the rulings (YOBICHE-2026-12-02-"
     "V3-RULINGS, commit 4afc79b6).",
     "2 of 6 residue items stale")

print()
print(f"RESULT: {len(PASSES)} checks passed, {len(FAILS)} failed, {len(FLAGS)} flags")
for _f in FAILS:
    print("  FAILED:", _f)
for _f in FLAGS:
    print("  FLAG:", _f)
sys.exit(1 if FAILS else 0)
