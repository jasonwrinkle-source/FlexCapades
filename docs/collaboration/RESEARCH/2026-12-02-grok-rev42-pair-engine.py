#!/usr/bin/env python3
"""
Independent Rev 4.2 pair-scoring reference engine (Grok / Nole) — NONPRODUCTION.

Commission: CHATGPT-2026-12-02-REV42-INDEPENDENT-PAIR-ENGINE (FlexCapades INBOX/Grok.md, e41ec19).
Spec: docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md, Revision 4.2 as committed in
8d22a0c (blob 89514d6189d1842f32d8ef09ea5e5d6f0183f11b), with the owner rulings recorded after it
(rho_T3 = 0.25, Option B transition, n_min_unc = 8 — see the report, section 2).

Written from the spec prose, the GROUNDWORK description of storage forms, and the production app's
storage-normalisation helpers (app/js/modules/05b1a, 02o2, 03f1, skin-loader 03). It was written
WITHOUT opening Clawdia's or YoBiche's calculators, test scripts or result files.

Python 3 standard library only; deterministic; no network. Reads skin JSON from a git revision via
`git show <rev>:app/data/skins/<skin>.json` (or from a directory with --skins-dir).

Usage:
  python3 2026-12-02-grok-rev42-pair-engine.py --repo <FlexCapades clone> --rev <sha> --out results.json
"""
import argparse, hashlib, json, math, os, subprocess, sys
from itertools import combinations

ENGINE_ID = "grok-rev42-ref-1.0"
TAU = 0.10
GAMMA_POS, GAMMA_NEG = 0.55, 0.70           # H1 provisional gains (skin-configurable; default pair)
FAV = 1.25                                  # pair Favorite multiplier (Ruling 3; OI-2: pair rule at n = 2)
CAP = 1.60                                  # rarity cap (provisional)
RHO_T2, RHO_T3 = 0.75, 0.25                 # owner rulings 2026-12-02 (rho_T3 = 0.25 supersedes 0.50)
R1 = dict(p_ref=0.50, m=50.0, z=1.645, s=2.2)
Q1 = dict(q_ref=0.50, gamma=1.5, m_r=20.0, z_r=1.645)
TIE_EPS = 1e-12                             # float guard for s >= tau ties (see report: exact ties)

SKINS = ["aesthcapades", "biocapades", "chemcapades", "dancecapades", "dharmacapades",
         "discoursecapades", "expericapades", "fastcapades", "flexcapades", "forescapades",
         "linguacapades", "mattercapades", "metaindabacapades", "nouscapades", "philoscapades",
         "poliscapades", "praxicapades", "quantacapades", "questcapades", "sagecapades",
         "sexcapades", "simulcapades", "techcapades", "theoricapades", "vocapades"]

def num(v):
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if math.isfinite(x) else None

def clamp(v, lo, hi):
    return max(lo, min(hi, v))

# --------------------------------------------------------------------------------------------
# Catalog: topics, hierarchy shares (§3.1), widget shapes, pole readings
# --------------------------------------------------------------------------------------------
class Catalog:
    def __init__(self, skin_json):
        self.skin = skin_json.get("skin")
        self.topics = {}        # id -> meta dict
        self.order = []
        self.parent = {}        # id -> peer key (subcategory id, or category id)
        self.branch = {}        # id -> category id
        self.ancestors = {}     # id -> [subcategory id?, category id]
        for cat in skin_json["categories"]:
            cid = cat["id"]
            subs = cat.get("subcategories") or []
            if subs:
                for t in cat.get("parentTopics") or []:
                    self._add(t, cid, cid, [cid])
                for s in subs:
                    for t in s.get("topics") or []:
                        self._add(t, cid, s["id"], [s["id"], cid])
            else:
                for t in cat.get("topics") or []:
                    self._add(t, cid, cid, [cid])
        # §3.1 share(t) = 1 / (nBranches * nParentsInBranch * nMembersOfParent)
        branches = {}
        for tid in self.order:
            branches.setdefault(self.branch[tid], {}).setdefault(self.parent[tid], []).append(tid)
        nb = max(1, len(branches))
        self.share = {}
        for peers in branches.values():
            ps = (1.0 / nb) / max(1, len(peers))
            for members in peers.values():
                for tid in members:
                    self.share[tid] = ps / max(1, len(members))

    def _add(self, t, cid, peer, anc):
        tid = t["id"]
        self.topics[tid] = t
        self.order.append(tid)
        self.parent[tid] = peer
        self.branch[tid] = cid
        self.ancestors[tid] = anc

    def size(self):
        return len(self.order)

    # skin-loader widgetConfig(): single only for monopole-slider; default widget for pole topics
    def shape(self, tid):
        t = self.topics.get(tid) or {}
        poles = [p["key"] for p in (t.get("poles") or [])]
        w = t.get("widget")
        if not w and not poles:
            return {"widget": None, "single": False, "keys": [], "nPoles": 0}
        if not w:
            w = "monopole-slider" if len(poles) == 1 else "xy-switchbox"
        return {"widget": w, "single": w == "monopole-slider", "keys": poles, "nPoles": len(poles)}

    def reading(self, tid):
        t = self.topics.get(tid) or {}
        return (t.get("poleReading") or "complement"), [tuple(p) for p in (t.get("poleEnemies") or []) if p and len(p) >= 2]

# --------------------------------------------------------------------------------------------
# Rating normalisation (§2; storage forms per GROUNDWORK §2.1/§4 and sxNormalizeRating)
# --------------------------------------------------------------------------------------------
def derive_line(tid, obj, shape):
    """sxDeriveTrilinearLine: explicit line wins; else 3-pole trilinear derivation."""
    if not isinstance(obj, dict):
        return None
    if "line" in obj and num(obj["line"]) is not None:
        return float(js_round(clamp(num(obj["line"]), -100, 100)))
    if not shape or shape["widget"] != "trilinear-line":
        return None
    pk = shape["keys"] if len(shape["keys"]) == 3 else [k for k in obj if k not in ("intensity", "line", "known") and num(obj[k]) is not None]
    if len(pk) < 3:
        return None
    mid = 2 if tid in ("xpo0029", "xex0009", "xex0025") else 1
    other = 2 if mid == 1 else 1
    aL, aM, aR = num(obj.get(pk[0])), num(obj.get(pk[mid])), num(obj.get(pk[other]))
    if aL is None or aM is None or aR is None:
        return None
    mag = (100 - clamp(aM, -100, 100)) / 2.0
    sign = -1 if aL > aR else (1 if aR > aL else 0)
    v = clamp(sign * mag, -100, 100)
    return float(math.floor(v + 0.5))   # JS Math.round

def js_round(x):
    return math.floor(x + 0.5)

def seed_intensity(shape, poles):
    """sxSeedTopicIntensity (pole vectors with no stored intensity)."""
    vals = [num(v) or 0.0 for v in poles.values()]
    if not vals:
        return None
    fam = None
    if shape and not shape["single"]:
        w = shape["widget"] or ""
        if w in ("xy-switchbox", "monopole-slider", "trilinear-sliders"):
            fam = None
        elif w == "quad-compass":
            fam = "compass"
        elif w == "triangle" or (w != "trilinear-line" and shape["nPoles"] == 3):
            fam = "triad"
        elif shape["nPoles"] >= 4:
            fam = "radar"
    def signed(vs):
        best = 0.0
        for v in vs:
            if abs(v) > abs(best):
                best = v
        return best
    def tri(vs):
        s = sum(vs); sa = sum(abs(v) for v in vs)
        return 0.0 if not sa else (-sa if s < 0 else sa)
    if fam == "compass":
        return float(js_round(sum(vals)))
    if fam == "triad":
        return float(js_round(tri(vals)))
    if fam == "radar":
        return float(js_round(signed(vals)))
    if len(vals) == 2 or len(vals) >= 4:
        return float(js_round(signed(vals)))
    if len(vals) == 3:
        return float(js_round(tri(vals)))
    return None

def pole_map(obj):
    return {k: num(v) for k, v in obj.items() if k not in ("intensity", "line", "known") and num(v) is not None}

def normalize(tid, stored, cat):
    """Return a normalised record. family in {flank, line, placement, polevector, None}."""
    shape = cat.shape(tid)
    r = {"family": None, "give": None, "receive": None, "gApp": None, "rApp": None,
         "line": None, "poles": None, "adv": None, "rec": None, "advInt": None, "recInt": None,
         "pvInt": None, "pvIntSeeded": False, "rated": False}
    if stored is None:
        return r
    if isinstance(stored, (int, float)) and not isinstance(stored, bool):
        r.update(family="flank", give=float(stored), receive=float(stored), rated=True)
        return r
    if not isinstance(stored, dict):
        return r
    has_g, has_r = "give" in stored, "receive" in stored
    has_adv = isinstance(stored.get("advocacy"), dict)
    has_rec = isinstance(stored.get("receptivity"), dict)
    if has_adv or has_rec:
        adv = stored["advocacy"] if has_adv else None
        rec = stored["receptivity"] if has_rec else None
        r["rated"] = True
        adv_line = derive_line(tid, adv, shape) if adv is not None else None
        flat_line = num(stored.get("line")) if (not has_adv and "line" in stored) else None
        if adv_line is not None or flat_line is not None or shape["widget"] == "trilinear-line":
            eff = adv_line if adv_line is not None else flat_line
            r["family"] = "line"
            r["line"] = eff
            return r
        if shape["single"]:
            sv = None
            if adv is not None:
                if "give" in adv and num(adv["give"]) is not None:
                    sv = num(adv["give"])
                else:
                    pm = pole_map(adv)
                    for k in list(shape["keys"]) + list(pm.keys()):
                        if k in pm:
                            sv = pm[k]; break
                    if sv is None and num(adv.get("intensity")) is not None:
                        sv = num(adv.get("intensity"))
            r["family"] = "flank"
            if sv is not None:
                r["give"] = r["receive"] = sv
            return r
        r["family"] = "placement"
        r["adv"] = pole_map(adv) if adv is not None else None
        r["rec"] = pole_map(rec) if rec is not None else None
        r["advInt"] = num(adv.get("intensity")) if adv is not None else None
        r["recInt"] = num(rec.get("intensity")) if rec is not None else None
        return r
    if has_g or has_r:
        r["family"] = "flank"
        r["rated"] = True
        if has_g:
            r["give"] = num(stored["give"]) if num(stored["give"]) is not None else 0.0
        if has_r:
            r["receive"] = num(stored["receive"]) if num(stored["receive"]) is not None else 0.0
        r["gApp"] = num(stored.get("giveIntensity"))
        r["rApp"] = num(stored.get("receiveIntensity"))
        return r
    if "line" in stored and num(stored["line"]) is not None:
        r.update(family="line", line=num(stored["line"]), rated=True)   # flat line: Number(n.line), unrounded (sxNormalizeRating)
        return r
    if shape["widget"] == "trilinear-line":
        ln = derive_line(tid, stored, shape)
        if ln is not None:
            r.update(family="line", line=ln, rated=True)
            return r
    pm = pole_map(stored)
    if pm:
        r.update(family="polevector", poles=pm, rated=True)
        si = num(stored.get("intensity"))
        if si is None:
            si = seed_intensity(shape, pm)
            r["pvIntSeeded"] = si is not None
        r["pvInt"] = si
    return r

# --------------------------------------------------------------------------------------------
# Marks (§3.2 Favorite, §3.4 Fantasy, limits) with ancestor scope
# --------------------------------------------------------------------------------------------
def marks(payload, cat, tid):
    ann = payload.get("annotations") or {}
    scope = [tid] + cat.ancestors.get(tid, [])
    vals = [str(ann.get(x, "")).lower() for x in scope]
    limit = any(v == "limit" for v in vals)
    fav = (not limit) and any(v == "favorite" for v in vals)
    fo = payload.get("fantasyOnly") or {}
    fantasy = any(bool(fo.get(x)) for x in scope)
    notint = any(v == "notinterested" for v in vals)
    return limit, fav, fantasy, notint

# --------------------------------------------------------------------------------------------
# Per-topic strengths (§4)
# --------------------------------------------------------------------------------------------
def relevance(iA, iB):
    """sxRelevancePair semantics: (factor, aversion, opposed); None input -> None (unavailable)."""
    if iA is None or iB is None:
        return None
    if iA == 0 or iB == 0:
        return (0.0, False, False)
    if (iA > 0) != (iB > 0):
        return (0.0, False, True)
    return (min(1.0, min(abs(iA), abs(iB)) / 100.0), iA < 0 and iB < 0, False)

def h1(s, app_g, app_r, gp=GAMMA_POS, gn=GAMMA_NEG):
    """H1 appetite modulation (§4.2). Unknown appetite and explicit 0 both contribute 0."""
    def g(a):
        if a is None:
            return 0.0
        u = clamp(a / 100.0, -1.0, 1.0)
        return gp * u if u >= 0 else gn * u
    z = (g(app_g) + g(app_r)) / 2.0
    if s <= 0:
        return 0.0, z
    if z > 0:
        if s >= 1:
            return 1.0, z
        ez = math.exp(z)
        return ez * s / ((1 - s) + ez * s), z
    if z < 0:
        return s * math.exp(z), z
    return s, z

def flow(advA, intA, recB, intB, npoles):
    """Placement flow A->B (§4.2). Returns (value or None, reason)."""
    if advA is None:
        return None, "no-advocacy"
    if recB is None:
        return None, "no-receptivity-map"
    if intA is None or intB is None:
        return None, "missing-intensity"          # Ruling 14 / F31
    keys = set(advA) | set(recB)
    n = npoles if npoles else len(keys)
    if n <= 0:
        return None, "no-poles"
    ssum = sum(max(0.0, advA.get(k, 0.0)) * max(0.0, recB.get(k, 0.0)) for k in keys)
    f, av, op = relevance(intA, intB)
    rel = 0.0 if (av or op) else f
    return ssum / (10000.0 * n) * rel, "ok"

def bowtie(a, b, cat, tid):
    """s_⋈(t) for the pair; returns dict(s=None|float, form, receipt...)"""
    fa, fb = a["family"], b["family"]
    if fa != fb or fa is None:
        return {"s": None, "form": "mixed-or-none"}
    if fa == "line":
        return {"s": None, "form": "line-na"}                     # §4.6
    if fa == "flank":
        dirs = []
        apps_known = 0
        for giver, recv in ((a, b), (b, a)):
            g, r = giver["give"], recv["receive"]
            if g is None or r is None:
                continue
            base = math.sqrt(g * r) / 100.0 if (g > 0 and r > 0) else 0.0
            sm, z = h1(base, giver["gApp"], recv["rApp"])
            apps_known += (giver["gApp"] is not None) + (recv["rApp"] is not None)
            dirs.append(min(1.0, sm))
        if not dirs:
            return {"s": None, "form": "flank-no-direction"}
        return {"s": max(dirs), "form": "flank", "nDirs": len(dirs), "appetitesKnown": apps_known}
    if fa == "placement":
        npoles = cat.shape(tid)["nPoles"]
        fab, ra = flow(a["adv"], a["advInt"], b["rec"], b["recInt"], npoles)
        fba, rb = flow(b["adv"], b["advInt"], a["rec"], a["recInt"], npoles)
        av = [x for x in (fab, fba) if x is not None]
        if not av:
            return {"s": None, "form": "placement-no-flow", "whyAB": ra, "whyBA": rb}
        return {"s": max(av), "form": "placement", "AtoB": fab, "BtoA": fba, "whyAB": ra, "whyBA": rb}
    if fa == "polevector":
        reading, enemies = cat.reading(tid)
        pa, pb = a["poles"], b["poles"]
        if reading in ("same",):
            return {"s": None, "form": "pv-no-compatible-edges", "reading": reading}
        ens = set()
        for e in enemies:
            ens.add((e[0], e[1])); ens.add((e[1], e[0]))
        if reading in ("antipodal", "trilemma"):
            # enemy pairs carry opposition; other poles are not partners (code comment) -> no compatible edges
            return {"s": None, "form": "pv-no-compatible-edges", "reading": reading}
        edges = [(i, j) for i in pa for j in pb if i != j and (i, j) not in ens]
        if not edges:
            return {"s": None, "form": "pv-no-compatible-edges", "reading": reading}
        cross = sum(max(0.0, pa[i]) * max(0.0, pb[j]) for i, j in edges) / (10000.0 * len(edges))
        rel = relevance(a["pvInt"], b["pvInt"])
        if rel is None:
            return {"s": None, "form": "pv-missing-intensity"}
        f, avr, op = rel
        return {"s": cross * (0.0 if (avr or op) else f), "form": "polevector", "edges": len(edges)}
    return {"s": None, "form": "unknown"}

def signed_components(r):
    """Signed components for ⊙/⊖ (§2, §4.3, §4.4). Placement: advocacy poles only."""
    f = r["family"]
    out = {}
    if f == "flank":
        if r["give"] is not None: out["give"] = r["give"]
        if r["receive"] is not None: out["receive"] = r["receive"]
    elif f == "line":
        if r["line"] is not None: out["line"] = r["line"]
    elif f == "placement":
        for k, v in (r["adv"] or {}).items(): out["pole:" + k] = v
    elif f == "polevector":
        for k, v in (r["poles"] or {}).items(): out["pole:" + k] = v
    return out

def circledot(a, b):
    ca, cb = signed_components(a), signed_components(b)
    common = [k for k in ca if k in cb]
    if not common:
        return {"s": None, "sPos": None, "n": 0}
    vals, pos = [], []
    for k in common:
        x, y = ca[k], cb[k]
        if x * y < 0:
            v = 0.0                                              # sign gate (Ruling 11)
        else:
            v = (1 - abs(x - y) / 200.0) * (math.sqrt(abs(x) * abs(y)) / 100.0)
        vals.append(v)
        if x > 0 and y > 0:
            pos.append(v)
    return {"s": sum(vals) / len(vals), "sPos": (sum(pos) / len(pos)) if pos else 0.0, "n": len(common), "nPos": len(pos)}

def circleminus(a, b):
    ca, cb = signed_components(a), signed_components(b)
    common = [k for k in ca if k in cb]
    if not common:
        return {"s": None, "n": 0}
    best = 0.0
    for k in common:
        x, y = ca[k], cb[k]
        if x * y < 0:
            best = max(best, min(abs(x), abs(y)) / 100.0)
    return {"s": best, "n": len(common)}

# --------------------------------------------------------------------------------------------
# Rarity waterfall (§3.3) — Sexcapades only has data; all other skins Tier 4
# --------------------------------------------------------------------------------------------
AUDITED_SYNONYMS = {"Crossdressing": "Cross-Dressing", "Seduction scenarios": "Seduction",
                    "Clamps": "Clamps and Clips", "Formicophilia": "Formiphilia"}

def logit(p):
    return math.log(p / (1 - p))

def u_r1(phat, n):
    p_ref, m, z, s = R1["p_ref"], R1["m"], R1["z"], R1["s"]
    pt = (n * phat + m * p_ref) / (n + m)
    pu = min(p_ref, pt + z * math.sqrt(pt * (1 - pt) / (n + m)))
    d = max(0.0, logit(p_ref) - logit(pu))
    return math.tanh(d / s)

def u_q1(q, M):
    q_ref, g, m_r, z_r = Q1["q_ref"], Q1["gamma"], Q1["m_r"], Q1["z_r"]
    qu = min(q_ref, q + z_r * math.sqrt(q * (1 - q) / (M + m_r)))
    return (max(0.0, q_ref - qu) / q_ref) ** g, qu

def rarity_table(skin_json, cat, rho_t2=RHO_T2, rho_t3=RHO_T3):
    """Returns {tid: {rar, u, tier, receipt}} for every catalog topic."""
    out = {tid: {"rar": 1.0, "u": 0.0, "tier": 4, "src": None} for tid in cat.order}
    pop = (skin_json.get("popularity") or {}).get("fetlife") or {}
    vals = pop.get("values") or {}
    prev = skin_json.get("prevalence") or {}
    if not vals and not prev:
        return out, {"M": 0}
    names = {tid: cat.topics[tid].get("name", "") for tid in cat.order}
    # --- Tier 2 mapping hygiene (eta_map): exact, then case-insensitive, then audited synonyms;
    #     a key reachable from more than one topic is a collision (eta = 0 for all of them).
    lower = {}
    for k in vals:
        lower.setdefault(k.lower(), []).append(k)
    cand = {}
    for tid, nm in names.items():
        if nm in vals:
            cand[tid] = (nm, "exact")
        elif len(lower.get(nm.lower(), [])) == 1:
            cand[tid] = (lower[nm.lower()][0], "case-insensitive")
        elif nm in AUDITED_SYNONYMS and AUDITED_SYNONYMS[nm] in vals:
            cand[tid] = (AUDITED_SYNONYMS[nm], "audited-synonym")
    keyuse = {}
    for tid, (k, how) in cand.items():
        keyuse.setdefault(k, []).append(tid)
    mapped = {tid: v for tid, v in cand.items() if len(keyuse[v[0]]) == 1}
    collisions = {tid: v for tid, v in cand.items() if len(keyuse[v[0]]) > 1}
    counts = {tid: float(vals[k]) for tid, (k, _) in mapped.items() if num(vals[k]) and num(vals[k]) > 0}
    M = len(counts)
    allc = sorted(counts.values())
    import bisect
    for tid, c in counts.items():
        lo = bisect.bisect_left(allc, c); hi = bisect.bisect_right(allc, c)
        q = (lo + 0.5 * (hi - lo)) / M
        u, qu = u_q1(q, M)
        out[tid] = {"rar": 1 + (CAP - 1) * rho_t2 * u, "u": u, "tier": 2, "q": q, "q_upper": qu,
                    "src": "FetLife %s (%s, captured %s)" % (mapped[tid][0], mapped[tid][1], (skin_json.get("popularity") or {}).get("captured"))}
    # --- Tier 3: construct-matched general-population survey (Joyal 2015 only; Lehmiller ineligible)
    t3 = 0
    for tid, nm in names.items():
        if out[tid]["tier"] == 2:
            continue
        e = prev.get(nm)
        if not e or "joyal" not in str(e.get("source", "")).lower():
            continue
        pct = num(e.get("pct"))
        if pct is None:
            continue
        u = u_r1(pct / 100.0, 1516.0)
        out[tid] = {"rar": 1 + (CAP - 1) * rho_t3 * u, "u": u, "tier": 3, "src": "Joyal et al. 2015, pct %.1f, n 1516" % pct}
        t3 += 1
    info = {"M": M, "tier3": t3, "mappedBy": {h: sum(1 for v in mapped.values() if v[1] == h) for h in ("exact", "case-insensitive", "audited-synonym")},
            "collisions": sorted(collisions), "enhancing": sum(1 for v in out.values() if v["rar"] > 1.0)}
    return out, info

# --------------------------------------------------------------------------------------------
# Pair computation (§§5, 6, 8)
# --------------------------------------------------------------------------------------------
def pair_compute(cat, pa, pb, rar=None, tau=TAU, detail=False):
    C = cat.size()
    agg = {op: {"S": 0, "Q": 0, "wS": 0.0, "wQ": 0.0, "wQs": 0.0} for op in ("bowtie", "dot", "minus")}
    cov = {"ratedA": 0, "ratedB": 0, "shared": 0, "oneSided": 0, "limitBlocked": 0, "fantasySetAside": 0,
           "limitsA": 0, "limitsB": 0, "chartedA": 0, "chartedB": 0}
    rec = {"AtoB": [0.0, 0.0, 0, 0.0], "BtoA": [0.0, 0.0, 0, 0.0]}  # [Σw·flow, Σw, count, Σw·intrinsic]
    ties = 0
    rows = []
    reasons = {}
    for tid in cat.order:
        ra = normalize(tid, (pa["ratings"] or {}).get(tid), cat)
        rb = normalize(tid, (pb["ratings"] or {}).get(tid), cat)
        la, fa, fna, _ = marks(pa, cat, tid)
        lb, fb, fnb, _ = marks(pb, cat, tid)
        cov["ratedA"] += ra["rated"]; cov["ratedB"] += rb["rated"]
        cov["limitsA"] += la; cov["limitsB"] += lb
        cov["chartedA"] += (ra["rated"] or la); cov["chartedB"] += (rb["rated"] or lb)
        if not (ra["rated"] and rb["rated"]):
            if ra["rated"] or rb["rated"]:
                cov["oneSided"] += 1
            continue
        cov["shared"] += 1
        if la or lb:
            cov["limitBlocked"] += 1
            continue
        base_w = cat.share[tid] * (FAV if (fa or fb) else 1.0)
        rr = rar[tid]["rar"] if rar else 1.0
        bt = bowtie(ra, rb, cat, tid)
        dt = circledot(ra, rb)
        mn = circleminus(ra, rb)
        reasons[bt["form"]] = reasons.get(bt["form"], 0) + 1
        fantasy = fna or fnb
        res = {}
        for op, val, w in (("bowtie", bt["s"], base_w * rr),
                           ("dot", dt["s"], base_w * (rr if (dt["s"] is not None and dt["sPos"] >= tau - TIE_EPS) else 1.0)),
                           ("minus", mn["s"], base_w)):
            if val is None:
                continue
            if op == "bowtie" and fantasy:
                cov["fantasySetAside"] += 1
                continue
            A = agg[op]
            A["S"] += 1; A["wS"] += w
            if abs(val - tau) < TIE_EPS:
                ties += 1
            if val >= tau - TIE_EPS:
                A["Q"] += 1; A["wQ"] += w; A["wQs"] += w * val
            res[op] = val
        # §8 directional receptivity over direction-known placement topics
        if ra["family"] == "placement" and rb["family"] == "placement":
            for key, x, y in (("AtoB", ra, rb), ("BtoA", rb, ra)):
                fl, why = flow(x["adv"], x["advInt"], y["rec"], y["recInt"], cat.shape(tid)["nPoles"])
                if fl is None:
                    continue
                recv = y["rec"] or {}
                intr = (sum(max(0.0, v) for v in recv.values()) / len(recv) / 100.0) if recv else 0.0
                R = rec[key]
                R[0] += base_w * fl; R[1] += base_w; R[2] += 1; R[3] += base_w * intr
        if detail:
            rows.append({"t": tid, "w": base_w, "bowtie": bt, "dot": dt, "minus": mn, "fantasy": fantasy})
    out = {"coverage": cov, "ties": ties, "bowtieForms": reasons}
    out["chartedA"] = cov["chartedA"] / C if C else None
    out["chartedB"] = cov["chartedB"] / C if C else None
    out["mutualCoverage"] = cov["shared"] / C if C else None
    for op, A in agg.items():
        out[op] = {"S": A["S"], "Q": A["Q"],
                   "MS": (A["wQ"] / A["wS"]) if A["S"] and A["wS"] > 0 else None,
                   "FS": (A["wQs"] / A["wQ"]) if A["Q"] and A["wQ"] > 0 else None}
    for key, R in rec.items():
        out["rec" + key] = {"flow": (R[0] / R[1]) if R[1] > 0 else None,
                            "intrinsic": (R[3] / R[1]) if R[1] > 0 else None, "n": R[2]}
    if detail:
        out["rows"] = rows
    return out

# --------------------------------------------------------------------------------------------
# Corpus driver
# --------------------------------------------------------------------------------------------
def load_skin(repo, rev, skin, skins_dir=None):
    if skins_dir:
        raw = open(os.path.join(skins_dir, skin + ".json"), "rb").read()
    else:
        raw = subprocess.check_output(["git", "-C", repo, "show", "%s:app/data/skins/%s.json" % (rev, skin)])
    return json.loads(raw.decode("utf-8")), hashlib.sha256(raw).hexdigest()

def run(repo, rev, skins_dir=None, tau=TAU, rarity_arm=False):
    results = {"engine": ENGINE_ID, "rev": rev, "tau": tau, "rarityArm": rarity_arm, "skins": {}, "pairs": []}
    for skin in SKINS:
        sj, digest = load_skin(repo, rev, skin, skins_dir)
        cat = Catalog(sj)
        rar, rinfo = (rarity_table(sj, cat) if rarity_arm else (None, None))
        samples = sj["samples"]
        ids = list(samples.keys())          # stored key order
        results["skins"][skin] = {"sha256": digest, "topics": cat.size(), "samples": len(ids),
                                  "pairs": len(ids) * (len(ids) - 1) // 2, "rarity": rinfo}
        for i, j in combinations(range(len(ids)), 2):
            a, b = samples[ids[i]]["payload"], samples[ids[j]]["payload"]
            r = pair_compute(cat, a, b, rar=rar, tau=tau)
            r.update({"skin": skin, "A": ids[i], "B": ids[j]})
            results["pairs"].append(r)
    return results

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--rev", default="HEAD")
    ap.add_argument("--skins-dir")
    ap.add_argument("--tau", type=float, default=TAU)
    ap.add_argument("--rarity", action="store_true", help="apply the §3.3 waterfall (rho_T2 0.75, rho_T3 0.25)")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    rev = a.rev
    if not a.skins_dir:
        rev = subprocess.check_output(["git", "-C", a.repo, "rev-parse", a.rev]).decode().strip()
    res = run(a.repo, rev, a.skins_dir, a.tau, a.rarity)
    with open(a.out, "w") as fh:
        json.dump(res, fh, sort_keys=True, separators=(",", ":"))
    print("pairs:", len(res["pairs"]), "->", a.out)

if __name__ == "__main__":
    main()
