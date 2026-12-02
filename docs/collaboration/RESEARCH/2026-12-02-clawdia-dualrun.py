#!/usr/bin/env python3
"""
dualrun.py — standalone NONPRODUCTION §10 dual-run calculator for the scoring
redesign (Proposal Rev 4.1). Python 3 stdlib only. Deterministic.

Reads skin JSON from the flexcapades-hotlist repo at FETCH_HEAD (current main)
via `git show` — never the dirty worktree, never production code.

Implements:
  * NEW engine (Proposal §§3-6): per-operation (bowtie/odot/ominus) per-topic
    strengths, MS/FS pair aggregates, personal Charted (full-catalog
    denominator, limits as evidence, deduped), pair mutual coverage.
    rar(t)=1 everywhere in the pair run (rarity is costed separately, arm 3).
  * OLD engine (GROUNDWORK sync-1.1): shipped Charted, Play/Parlay/Debate
    MS + KF headlines at Heat 0 (samples carry no Heat). Approximations are
    flagged in the report — see FLAGS in the generated DUALRUN.md.
  * RARITY ARM (Sexcapades only): rar(t) distributions under
    (a) Rev 4.1 R1 over the 20 live Joyal topics, CAP 1.6;
    (b) Rev 4.2 waterfall: Tier-2 Q1 rank weights over the audited FetLife
        mapping (direct normalized matches + 4 lexical synonyms, rho_T2=0.75),
        Tier-3 R1 fallback at rho_T3=0.25 (ruled 2026-12-02; was 0.50 provisional) for unmapped live Joyal topics;
    (c) (b) with CAP 1.40 and CAP 1.80.
  * Tau sensitivity on the NEW engine: qualification flip rates at
    tau in {0.05, 0.15} vs 0.10, per operation, over all pair-topic instances.

Outputs: ~/workspace/rev42/work/results.json and ~/workspace/rev42/work/DUALRUN.md

RECONCILIATION 2026-12-02: corrected to the seven settled pair-engine
readings (Grok's independent engine GROK-2026-12-02-REV42-ENGINE-002;
YoBiche's answers YOBICHE-2026-12-02-REV42-ENGINE-003; owner X1 ruling —
§4.6 as written governs). Normalization is widget-aware (mirrors production
sxNormalizeRating), shares include the parentTopics group, the new engine
computes in exact Fractions, and the pair run uses the full parse. The
corrected run's per-skin medians match Grok's frozen arm A at print
precision on all 25 skins; see the RECONCILIATION flag in the report.
"""
import json, math, os, re, subprocess, sys
from fractions import Fraction
from itertools import combinations

REPO = os.path.expanduser("~/workspace/flexcapades-hotlist")
OUTDIR = os.path.expanduser("~/workspace/rev42/work")
TAU = 0.10
GAMMA_P, GAMMA_M = 0.55, 0.70
SKINS = ["dancecapades","questcapades","sexcapades","aesthcapades","biocapades",
 "chemcapades","dharmacapades","discoursecapades","expericapades","fastcapades",
 "forescapades","linguacapades","mattercapades","flexcapades","metaindabacapades",
 "nouscapades","philoscapades","poliscapades","praxicapades","quantacapades",
 "sagecapades","simulcapades","techcapades","theoricapades","vocapades"]
RESERVED = {"give","receive","advocacy","receptivity","line","giveIntensity",
            "receiveIntensity","intensity"}

def load_skin(sid):
    raw = subprocess.check_output(
        ["git","-C",REPO,"show",f"FETCH_HEAD:app/data/skins/{sid}.json"])
    return json.loads(raw)

# ---------------------------------------------------------------- taxonomy
def taxonomy(data):
    """Return (topics {id: topic}, share {id: Fraction}, parent_of {id: node
    id}, branch_of {id: cat id}). Share mirrors sxTopicShares / Proposal
    §3.1: branches = categories; parents in a branch = subcategories plus
    each direct topic (a direct topic is its own parent with one member).
    Reconciliation 2026-12-02 (X5/D7): a subcategorized category's direct
    topics live in `parentTopics`; production surfaces them as topics
    (02a-taxonomy-models.js:547) and sxTopicShares keys their peer group by
    parentId = the category id, so all of a category's parentTopics form
    ONE peer group keyed by the category. Shares are exact Fractions."""
    topics, share, parent_of = {}, {}, {}
    cats = data.get("categories", [])
    nb = len(cats) or 1
    for cat in cats:
        parents = []  # list of (parent_id, [topic,...])
        for t in cat.get("topics") or []:
            parents.append((t["id"], [t]))
        pts = cat.get("parentTopics") or []
        if pts:
            parents.append((cat["id"], list(pts)))
        for sub in cat.get("subcategories") or []:
            parents.append((sub["id"], list(sub.get("topics") or [])))
        if not parents:
            continue
        pshare = Fraction(1, nb * len(parents))
        for pid, members in parents:
            for t in members:
                topics[t["id"]] = t
                share[t["id"]] = pshare / len(members)
                parent_of[t["id"]] = (pid, cat["id"])
    return topics, share, parent_of

# ---------------------------------------------------------------- marks
def profile_marks(payload, parent_of):
    """Scope-resolved marks per topic id: favorite / limit / fantasy / tried.
    Sources present in bundled samples: payload.annotations {nodeId: mark},
    payload.lists.{favorites,limits}, payload.fantasyOnly, payload.alreadyTried.
    Scope resolves topic -> subcategory -> category (Proposal §3.2, as today);
    an ancestor Limit cancels Favorite."""
    anno = payload.get("annotations") or {}
    lists = payload.get("lists") or {}
    fav_nodes = {k for k,v in anno.items() if v == "favorite"} | set(lists.get("favorites") or [])
    lim_nodes = {k for k,v in anno.items() if v == "limit"} | set(lists.get("limits") or [])
    fan_nodes = {k for k,v in anno.items() if v == "fantasy"}
    tri_nodes = {k for k,v in anno.items() if v == "tried"}
    fan_nodes |= set((payload.get("fantasyOnly") or {}).keys())
    tri_nodes |= set((payload.get("alreadyTried") or {}).keys())
    ni_nodes  = {k for k,v in anno.items() if v in ("notInterested","not_interested")}
    out = {}
    def resolve(nodes, tid):
        pid, cid = parent_of.get(tid, (None, None))
        return tid in nodes or pid in nodes or cid in nodes
    for tid in parent_of:
        lim = resolve(lim_nodes, tid)
        out[tid] = {
            "limit": lim,
            "favorite": (resolve(fav_nodes, tid) and not lim),
            "fantasy": resolve(fan_nodes, tid),
            "tried": resolve(tri_nodes, tid),
            "notInterested": resolve(ni_nodes, tid),
        }
    return out

# ---------------------------------------------------------------- ratings
def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)

def js_round(x):
    """JavaScript Math.round: half toward +infinity (production rounding)."""
    return math.floor(x + 0.5)

def clamp100(v):
    return max(-100.0, min(100.0, float(v)))

def derive_line(obj, topic):
    """sxDeriveTrilinearLine (02o2): an explicit numeric .line wins (rounded,
    clamped); otherwise, for a trilinear-line topic only, derive from a
    3-pole affinity object: |V| = (100 - aM)/2, signed toward the more-liked
    end pole. Middle pole index 1, except xpo0029/xex0009/xex0025 (index 2).
    """
    if not isinstance(obj, dict):
        return None
    if _num(obj.get("line")):
        return float(js_round(clamp100(obj["line"])))
    if (topic or {}).get("widget") != "trilinear-line":
        return None
    declared = [p.get("key") for p in (topic.get("poles") or [])
                if isinstance(p, dict) and p.get("key")]
    keys = [k for k in declared if _num(obj.get(k))] if len(declared) >= 3 else \
           [k for k in obj if k not in ("intensity", "line", "known") and _num(obj[k])]
    if len(keys) < 3:
        return None
    mid = 2 if (topic or {}).get("id") in ("xpo0029", "xex0009", "xex0025") else 1
    aL, aM = float(obj[keys[0]]), float(obj[keys[mid]])
    aR = float(obj[keys[2 if mid == 1 else 1]])
    mag = (100.0 - clamp100(aM)) / 2.0
    sign = -1 if aL > aR else (1 if aR > aL else 0)
    return float(js_round(clamp100(sign * mag)))

def normalize(r, topic=None):
    """Widget-aware normalization mirroring production sxNormalizeRating
    (05b1a). Reconciliation 2026-12-02 (Grok pair engine; YoBiche's answers
    YOBICHE-2026-12-02-REV42-ENGINE-003; owner X1 ruling):
    X1 — a trilinear-line topic resolves to the line family (derived line;
         no pole map), whatever storage form it arrives in;
    X2 — a single widget (monopole-slider) collapses an advocacy map to one
         flank value (the 'give' key, else the first declared pole present,
         else the stored intensity), give = receive;
    X7 — 'line' and 'known' keys are never poles in an advocacy/receptivity
         map (production strips them alongside 'intensity').
    Returns component views; a component is known iff present; 0 is known."""
    n = {"give": None, "receive": None, "giveApp": None, "receiveApp": None,
         "adv": None, "rec": None, "advI": None, "recI": None,
         "poles": None, "polesI": None, "line": None}
    if r is None:
        return n
    if isinstance(r, (int, float)):
        n["give"] = n["receive"] = float(r)
        return n
    if not isinstance(r, dict):
        return n
    widget = (topic or {}).get("widget")
    if "advocacy" in r or "receptivity" in r:
        adv_obj = r.get("advocacy") if isinstance(r.get("advocacy"), dict) else None
        rec_obj = r.get("receptivity") if isinstance(r.get("receptivity"), dict) else None
        def polemap(m):
            if m is None:
                return None
            pm = {k: float(v) for k, v in m.items()
                  if k not in ("intensity", "line", "known") and _num(v)}
            return pm or None
        def inten(m):
            return float(m["intensity"]) if m is not None and _num(m.get("intensity")) else None
        n["advI"], n["recI"] = inten(adv_obj), inten(rec_obj)
        adv_line = derive_line(adv_obj, topic) if adv_obj is not None else None
        rec_line = derive_line(rec_obj, topic) if rec_obj is not None else None
        if adv_line is not None or rec_line is not None or widget == "trilinear-line":
            line = adv_line if adv_line is not None else rec_line
            if line is None and _num(r.get("line")):
                line = float(js_round(clamp100(r["line"])))
            n["line"] = line
            return n
        if widget == "monopole-slider":
            sv = None
            if adv_obj is not None:
                if _num(adv_obj.get("give")):
                    sv = float(adv_obj["give"])
                else:
                    pm = polemap(adv_obj) or {}
                    for p in (topic.get("poles") or []):
                        if isinstance(p, dict) and p.get("key") in pm:
                            sv = pm[p["key"]]
                            break
                    if sv is None and pm:
                        sv = next(iter(pm.values()))
                    if sv is None:
                        sv = n["advI"]
            if sv is not None:
                n["give"] = n["receive"] = sv
            return n
        n["adv"] = polemap(adv_obj)
        n["rec"] = polemap(rec_obj)
        return n
    if "give" in r or "receive" in r:
        if isinstance(r.get("give"), (int, float)): n["give"] = float(r["give"])
        if isinstance(r.get("receive"), (int, float)): n["receive"] = float(r["receive"])
        if isinstance(r.get("giveIntensity"), (int, float)): n["giveApp"] = float(r["giveIntensity"])
        if isinstance(r.get("receiveIntensity"), (int, float)): n["receiveApp"] = float(r["receiveIntensity"])
        if isinstance(r.get("line"), (int, float)): n["line"] = float(r["line"])
        return n
    if widget == "trilinear-line":
        line = derive_line(r, topic)
        if line is not None:
            n["line"] = line
            if _num(r.get("intensity")):
                n["polesI"] = float(r["intensity"])
            return n
    if "line" in r and len(r) == 1:
        n["line"] = float(r["line"])
        return n
    # generic pole map: every non-reserved numeric key is a pole component;
    # the rating's own 'intensity' is the (n+1) relevance, never a pole.
    poles = {k: float(v) for k, v in r.items()
             if k not in RESERVED and isinstance(v, (int, float))}
    if poles:
        n["poles"] = poles
    if _num(r.get("intensity")):
        n["polesI"] = float(r["intensity"])
    if isinstance(r.get("line"), (int, float)):
        n["line"] = float(r["line"])
    return n

def rated(n):
    return any(n[k] is not None for k in ("give","receive","adv","rec","poles","line"))

def seeded_intensity(n, topic=None):
    """Production intensity (X3 reconciliation, 2026-12-02): the stored
    intensity when present — placement: the advocacy intensity; pole maps:
    the rating's own 'intensity' — else sxSeedTopicIntensity's family seed
    (05b1a + 03f1 sxDerivedFromVals): compass = sum of values; triad =
    sign-of-sum carried on the absolute sum; every other family = signed
    strongest pole. Seeds are rounded as production rounds them. This is
    the relevance intensity; `strongest` below stays a separate quantity
    (Depth Factor / Personal KF), as in production."""
    if n["advI"] is not None:
        return n["advI"]
    if n["polesI"] is not None:
        return n["polesI"]
    src = n["poles"] or n["adv"]
    if src:
        vals = list(src.values())
        widget = (topic or {}).get("widget")
        if widget == "quad-compass":
            return float(js_round(sum(vals)))
        if widget == "triangle" or len(vals) == 3:
            s, sa = sum(vals), sum(abs(v) for v in vals)
            if not sa:
                return 0.0
            return float(js_round(-sa if s < 0 else sa))
        best = None
        for v in vals:
            if best is None or abs(v) > abs(best):
                best = v
        return float(js_round(best))
    if n["line"] is not None:
        return n["line"]
    return None

def strongest(n):
    src = n["poles"] or n["adv"]
    if src:
        best = None
        for v in src.values():
            if best is None or abs(v) > abs(best):
                best = v
        return best
    if n["line"] is not None:
        return n["line"]
    if n["give"] is not None or n["receive"] is not None:
        vals = [v for v in (n["give"], n["receive"]) if v is not None]
        return max(vals, key=abs)
    return None

def relevance_pair(a, b, zero_on_aversion):
    """sxRelevanceGroup for a pair (Groundwork §4): 0 if either is 0/unknown or
    signs differ; else min|v|/100. Aversion (both negative) zeroes only when
    zero_on_aversion (Play), not for Talk."""
    if a is None or b is None or a == 0 or b == 0:
        return 0.0
    if (a < 0) != (b < 0):
        return 0.0
    if zero_on_aversion and a < 0 and b < 0:
        return 0.0
    return min(1.0, min(abs(a), abs(b)) / 100.0)  # sxRelevanceGroup caps at 1

# ---------------------------------------------------------------- NEW engine
# X6 reconciliation (2026-12-02): the new engine computes in exact rational
# arithmetic (Proposal §5.2 as pinned: s >= tau is inclusive on exact
# values). Square roots are exact when the radicand is a perfect square of
# a rational — the only way an irrational-free strength can sit exactly on
# tau — and otherwise carried as a float-derived Fraction.
def F(v):
    if isinstance(v, Fraction):
        return v
    if isinstance(v, int):
        return Fraction(v)
    return Fraction(str(v))

def fsqrt(fr):
    if fr <= 0:
        return Fraction(0)
    rn, rd = math.isqrt(fr.numerator), math.isqrt(fr.denominator)
    if rn * rn == fr.numerator and rd * rd == fr.denominator:
        return Fraction(rn, rd)
    return Fraction(math.sqrt(float(fr)))

def relevance_pair_f(a, b, zero_on_aversion):
    """relevance_pair in exact arithmetic (a, b are Fractions or None).
    The factor is capped at 1, as production's sxRelevanceGroup caps it
    (Math.min(1, min|v|/100)) — the cap binds only for family-seeded
    intensities above 100 (X3), e.g. triad seeds."""
    if a is None or b is None or a == 0 or b == 0:
        return Fraction(0)
    if (a < 0) != (b < 0):
        return Fraction(0)
    if zero_on_aversion and a < 0 and b < 0:
        return Fraction(0)
    return min(min(abs(a), abs(b)) / 100, Fraction(1))

def h1_adjust(s, u_g, u_r):
    """H1 appetite modulation (Proposal §4.2, Rev 4.1): u in [-1,1] or None
    (unknown -> 0); z = mean of gain-mapped appetites; log-odds enhance for
    z>0, exponential diminish for z<0. Base 0 stays 0. s is a Fraction; the
    no-appetite path (z = 0, the whole bundled corpus) returns it exact."""
    if s <= 0:
        return Fraction(0)
    def g(u):
        if u is None: return 0.0
        return GAMMA_P * u if u >= 0 else GAMMA_M * u
    z = (g(u_g) + g(u_r)) / 2.0
    if z == 0:
        return s
    sf = float(s)
    if z > 0:
        if sf >= 1: return Fraction(1)
        ez = math.exp(z)
        return Fraction(ez * sf / ((1 - sf) + ez * sf))
    return Fraction(sf * math.exp(z))

def new_strengths(na, nb, topic):
    """Return (s_bowtie, s_odot, s_ominus), each an exact Fraction or None
    when the topic is not comparable for that operation."""
    # ---- signed components for odot / ominus (shared rule §4.1)
    comps = []  # (a, b) as Fractions
    if na["give"] is not None and nb["give"] is not None:
        comps.append((F(na["give"]), F(nb["give"])))
    if na["receive"] is not None and nb["receive"] is not None:
        comps.append((F(na["receive"]), F(nb["receive"])))
    adv_a = na["adv"] or na["poles"]
    adv_b = nb["adv"] or nb["poles"]
    if adv_a and adv_b:
        for k in adv_a:
            if k in adv_b:
                comps.append((F(adv_a[k]), F(adv_b[k])))
    if na["line"] is not None and nb["line"] is not None:
        comps.append((F(na["line"]), F(nb["line"])))
    s_odot = s_ominus = None
    if comps:
        vals = []
        for a, b in comps:
            if a * b < 0:
                vals.append(Fraction(0))  # sign gate (Ruling 11)
            else:
                vals.append((1 - abs(a - b) / 200) * fsqrt(abs(a) * abs(b)) / 100)
        s_odot = sum(vals) / len(vals)
        s_ominus = max((min(abs(a), abs(b)) / 100 if a * b < 0 else Fraction(0))
                       for a, b in comps)
    # ---- bowtie
    s_bow = None
    if na["give"] is not None or na["receive"] is not None or \
       nb["give"] is not None or nb["receive"] is not None:
        if not (na["adv"] or na["poles"]):  # pure give/receive (or bare) form
            dirs = []
            for g, r, ga, ra in ((na["give"], nb["receive"], na["giveApp"], nb["receiveApp"]),
                                 (nb["give"], na["receive"], nb["giveApp"], na["receiveApp"])):
                if g is None or r is None:
                    continue
                base = fsqrt(F(g) * F(r)) / 100 if (g > 0 and r > 0) else Fraction(0)
                dirs.append(h1_adjust(base,
                                      None if ga is None else ga / 100.0,
                                      None if ra is None else ra / 100.0))
            if dirs:
                s_bow = max(dirs)
    if s_bow is None and na["adv"] is not None and nb["adv"] is not None:
        # placement flows (§4.2); missing intensity -> flow unavailable
        # (Ruling 14). X7 reconciliation: the normaliser is the DECLARED
        # pole count (§4.2 "/nPoles"); a one-sided pole is excluded from
        # the sum (§4.1) but still counts in n, diluting the mean.
        n_declared = len((topic or {}).get("poles") or []) or None
        flows = []
        for adv_s, rec_r, i_s, i_r in (
                (na["adv"], nb["rec"], na["advI"], nb["recI"]),
                (nb["adv"], na["rec"], nb["advI"], na["recI"])):
            if rec_r is None or i_s is None or i_r is None:
                continue
            keys = [k for k in adv_s if k in rec_r]
            if not keys:
                continue
            dot = sum(max(F(adv_s[k]), Fraction(0)) * max(F(rec_r[k]), Fraction(0))
                      for k in keys)
            flows.append(dot / (10000 * (n_declared or len(adv_s))) *
                         relevance_pair_f(F(i_s), F(i_r), zero_on_aversion=True))
        if flows:
            s_bow = max(flows)
    if s_bow is None and na["poles"] and nb["poles"]:
        # pole-vector cross (§§4.2/4.5): compatible edges only. Default when
        # a skin declares no poleReading: 'complement' — all ordered i!=j
        # pairs compatible except declared poleEnemies. X4 reconciliation:
        # a reading with no compatible edges ('same', Decision 12 / OI-8)
        # makes the cross UNAVAILABLE — the topic leaves S_bowtie — never 0.
        reading = (topic or {}).get("poleReading") or "complement"
        if reading == "complement":
            enemies = set()
            for pair in (topic or {}).get("poleEnemies") or []:
                if isinstance(pair, (list, tuple)) and len(pair) == 2:
                    enemies.add((pair[0], pair[1])); enemies.add((pair[1], pair[0]))
                elif isinstance(pair, dict) and "a" in pair and "b" in pair:
                    enemies.add((pair["a"], pair["b"])); enemies.add((pair["b"], pair["a"]))
            keys_a, keys_b = na["poles"], nb["poles"]
            edges = [(i, j) for i in keys_a for j in keys_b
                     if i != j and (i, j) not in enemies]
            if edges:
                raw = sum(max(F(keys_a[i]), Fraction(0)) * max(F(keys_b[j]), Fraction(0))
                          for i, j in edges) / 10000
                cross = raw / len(edges)
                ia, ib = seeded_intensity(na, topic), seeded_intensity(nb, topic)
                s_bow = cross * relevance_pair_f(
                    None if ia is None else F(ia),
                    None if ib is None else F(ib), zero_on_aversion=True)
    return s_bow, s_odot, s_ominus

# ---------------------------------------------------------------- OLD engine
EPS = 1.0  # Heat 0: epsilon = exp(0) = 1 (Groundwork §4)

def play_flags(m):
    f = (1 if m["favorite"] else 0) + (1 if m["tried"] else 0)
    if m["fantasy"]:  # Play table: fantasy counts in Charted/personal only via flagSum below
        pass
    return f

def flag_sum(m, rated_flag):
    """sxFlagSum: Favorite 1 + Tried 1 + Fantasy 0.5 (fantasy unconditional in
    sxFlagSum per Groundwork §2.3 table; Play-table conditional variant noted)."""
    return (1 if m["favorite"] else 0) + (1 if m["tried"] else 0) + \
           (0.5 if m["fantasy"] else 0)

def old_personal_terms(n, m):
    """(personal_term, charted_term) or None for limit-scoped (Groundwork §2.3).
    Weights use hierarchy share only — kinkiness/O6 NOT reproduced (flagged)."""
    if m["limit"]:
        return None
    contribs = []
    if n["poles"] or n["line"] is not None:
        s = strongest(n)
        if s is not None and abs(s) > EPS:
            contribs.append(s / 100.0)
    elif n["adv"] is not None or n["rec"] is not None:
        for v in (n["advI"], n["recI"]):
            if v is not None and abs(v) > EPS:
                contribs.append(v / 100.0)
    else:
        for v in (n["give"], n["receive"]):
            if v is not None and abs(v) > EPS:
                contribs.append(v / 100.0)
    rated_e = bool(contribs)
    fs = flag_sum(m, rated_e)
    any_flag = bool(m["favorite"] or m["tried"] or m["fantasy"])
    attended = rated_e or any_flag or m["notInterested"]
    if not attended:
        return (0.0, 0.0)
    personal = (max(contribs) if contribs else 0.0) + fs
    charted = (1 if rated_e else 0) + fs + \
              (1 if (m["notInterested"] and not rated_e and not any_flag) else 0)
    return (personal, charted)

def appetite_rel(x, y):
    """sxRelevancePair over appetites, defaulting unset to 100 (Groundwork §2.4)."""
    x = 100.0 if x is None else x
    y = 100.0 if y is None else y
    return relevance_pair(x, y, zero_on_aversion=False)

def old_pair_topic(na, nb, ma, mb, topic):
    """Old per-topic entries. Returns dict of entry values (fractions, may be
    signed for KF) per register, following Groundwork §§2.4-2.5 as closely as
    documented; see FLAGS."""
    out = {}
    # cross fits (give/receive)
    if None not in (na["give"], nb["receive"]) or None not in (nb["give"], na["receive"]):
        fits = {}
        if na["give"] is not None and nb["receive"] is not None:
            fits["AB"] = na["give"] * nb["receive"] / 100.0 * appetite_rel(na["giveApp"], nb["receiveApp"])
        if nb["give"] is not None and na["receive"] is not None:
            fits["BA"] = nb["give"] * na["receive"] / 100.0 * appetite_rel(nb["giveApp"], na["receiveApp"])
        binfit = sum(1 for f in fits.values() if abs(f) > EPS)
        def pflags(m, is_rated):
            f = (1 if m["favorite"] else 0) + (1 if m["tried"] else 0)
            if m["fantasy"] and (is_rated or m["favorite"] or m["tried"]):
                f += 0.5
            return f
        ca, cb = binfit + pflags(ma, True), binfit + pflags(mb, True)
        mx = max(ca, cb)
        out["playMS"] = math.sqrt((ca/mx)*(cb/mx)) if mx > 0 else 0.0
        ta, tb = 1 + pflags(ma, True), 1 + pflags(mb, True)
        tm = max(ta, tb)
        geo = math.sqrt((ta/tm)*(tb/tm)) if tm > 0 else 0.0
        out["playKF"] = (max(fits.values()) / 100.0) * geo if fits else 0.0
        # straight register
        gg = na["give"]*nb["give"] if None not in (na["give"], nb["give"]) else None
        rr = na["receive"]*nb["receive"] if None not in (na["receive"], nb["receive"]) else None
        ssum = sum(v for v in (gg, rr) if v is not None)
        def parflags(m):
            return (1 if m["favorite"] else 0) + (1 if m["tried"] else 0) + (1 if m["fantasy"] else 0)
        pa, pb = 1 + parflags(ma), 1 + parflags(mb)
        pm = max(pa, pb)
        pgeo = math.sqrt((pa/pm)*(pb/pm)) if pm > 0 else 0.0
        out["parKF"] = (ssum / 10000.0) * pgeo
        binp = 1 if ssum > EPS else 0
        ca2, cb2 = binp + parflags(ma), binp + parflags(mb)
        mx2 = max(ca2, cb2)
        out["parMS"] = math.sqrt((ca2/mx2)*(cb2/mx2)) if mx2 > 0 else 0.0
        # debate: split magnitudes
        feud = 0.0
        for prod in (gg, rr):
            if prod is not None and prod < 0:
                feud = max(feud, -prod / 10000.0 * 100)  # -product/100 on raw/100 scale -> /10000*100
        feud = 0.0
        for prod in (gg, rr):
            if prod is not None and prod < 0:
                feud = max(feud, -prod / 100.0 / 100.0)  # splitMagnitude=-prod/100 (percent scale) as fraction /100
        out["debFeud"] = feud
    # pole / line topics
    if na["poles"] and nb["poles"]:
        pa, pb = na["poles"], nb["poles"]
        keys = set(pa) | set(pb)
        agree = 1 - (sum(abs(pa.get(k,0.0)-pb.get(k,0.0)) for k in keys) / len(keys)) / 200.0
        ia, ib = seeded_intensity(na, topic), seeded_intensity(nb, topic)
        rel = relevance_pair(ia, ib, zero_on_aversion=True)
        out["playMS"] = out["playKF"] = agree * rel
        out["parMS"] = agree
        out["parKF"] = agree * rel
        feud = 0.0
        for k in keys:
            a, b = pa.get(k, 0.0), pb.get(k, 0.0)
            if a * b < 0:
                feud = max(feud, -a*b/10000.0)
        out["debFeud"] = feud
        # unnormalized cross for Play on complement readings
        reading = (topic or {}).get("poleReading") or "complement"
        if reading != "same":
            cross = min(1.0, sum(max(pa.get(i,0.0),0.0)*max(pb.get(j,0.0),0.0)
                                 for i in keys for j in keys if i != j) / 10000.0)
            out["playMS"] = out["playKF"] = cross * rel
    if na["line"] is not None and nb["line"] is not None:
        agree = 1 - abs(na["line"] - nb["line"]) / 200.0
        ia, ib = seeded_intensity(na, topic), seeded_intensity(nb, topic)
        if ia is None or ib is None:
            rel = math.sqrt(abs(strongest(na) or 0) * abs(strongest(nb) or 0)) / 100.0
        else:
            rel = relevance_pair(ia, ib, zero_on_aversion=True)
        out["playMS"] = out["playKF"] = agree * rel
        out["parMS"] = agree
        out["parKF"] = agree * rel
        prod = na["line"] * nb["line"]
        out["debFeud"] = (-prod / 10000.0) if prod < 0 else 0.0
    # placement topics: old Play uses agreement path over advocacy (approx.,
    # flagged); debate feud from advocacy splits + unreceptivity amplifier.
    if na["adv"] and nb["adv"]:
        keys = set(na["adv"]) | set(nb["adv"])
        agree = 1 - (sum(abs(na["adv"].get(k,0.0)-nb["adv"].get(k,0.0)) for k in keys) / len(keys)) / 200.0
        rel = relevance_pair(na["advI"], nb["advI"], zero_on_aversion=True)
        out.setdefault("playMS", agree * rel)
        out.setdefault("playKF", agree * rel)
        out.setdefault("parMS", agree)
        out.setdefault("parKF", agree * rel)
        feud = 0.0
        for k in keys:
            a, b = na["adv"].get(k, 0.0), nb["adv"].get(k, 0.0)
            if a * b < 0:
                feud = max(feud, -a*b/10000.0)
        # unreceptivity amplifier (Groundwork §2.5, verified present in old code)
        if (na["advI"] or 0) > 25 and (nb["advI"] or 0) > 25:
            bonus = 0.0; armed = False
            for rec_i in (na["recI"], nb["recI"]):
                if rec_i is None or rec_i == 0:
                    bonus += 0.1; armed = True
                elif rec_i < 0:
                    bonus += 0.25; armed = True
            if armed:
                feud = max(feud, min(1.0, (feud or 0.2) * (1 + bonus)))
        out["debFeud"] = feud
    # debate intensity: min|intensity|/100, 0 if any 0/unknown
    ia = na["advI"] if na["advI"] is not None else seeded_intensity(na, topic)
    ib = nb["advI"] if nb["advI"] is not None else seeded_intensity(nb, topic)
    if ia is None or ib is None or ia == 0 or ib == 0:
        out["debInt"] = 0.0
    else:
        out["debInt"] = min(abs(ia), abs(ib)) / 100.0
    return out

# ---------------------------------------------------------------- stats
def quantiles(xs):
    if not xs:
        return None
    xs = sorted(xs)
    def q(p):
        i = p * (len(xs) - 1)
        lo, hi = int(math.floor(i)), int(math.ceil(i))
        return xs[lo] if lo == hi else xs[lo] + (xs[hi] - xs[lo]) * (i - lo)
    return {"n": len(xs), "median": q(0.5), "q1": q(0.25), "q3": q(0.75),
            "min": xs[0], "max": xs[-1]}

def wpct(pairs):
    """pairs: list of (weight, entry). Returns weighted mean or None."""
    den = sum(w for w, _ in pairs)
    if den <= 0:
        return None
    return sum(w * e for w, e in pairs) / den

# ---------------------------------------------------------------- rarity
def logit(p):
    return math.log(p / (1 - p))

def r1_u(p_hat, n, m=50, z=1.645, s=2.2, p_ref=0.50):
    k = p_hat * n
    pt = (k + m * p_ref) / (n + m)
    pu = min(p_ref, pt + z * math.sqrt(pt * (1 - pt) / (n + m)))
    if pu >= p_ref or pu <= 0:
        return 0.0
    return math.tanh(max(0.0, logit(p_ref) - logit(pu)) / s)

SYNONYMS = {"Crossdressing": "Cross-Dressing", "Seduction scenarios": "Seduction",
            "Clamps": "Clamps and Clips", "Formicophilia": "Formiphilia"}

def norm_name(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())

def rarity_arm(sex):
    topics, _, _ = taxonomy(sex)
    by_name = {t["name"]: tid for tid, t in topics.items()}
    prev = sex.get("prevalence") or {}
    joyal_live = {name: prev[name]["pct"] / 100.0 for name in prev
                  if name in by_name and "Joyal" in prev[name].get("source", "")}
    N_JOYAL = 1516
    # (a) Rev 4.1: R1 undamped over live Joyal only, CAP 1.6
    arm_a = {tid: 1.0 for tid in topics}
    for name, p in joyal_live.items():
        arm_a[by_name[name]] = 1 + 0.6 * r1_u(p, N_JOYAL)
    # (b) waterfall
    fl = (sex.get("popularity") or {}).get("fetlife", {}).get("values", {})
    fl_norm = {norm_name(k): (k, v) for k, v in fl.items()}
    mapping = {}  # topic name -> fetlife count
    used_keys = set()
    for name in by_name:
        hit = fl_norm.get(norm_name(name))
        if hit:
            mapping[name] = hit[1]; used_keys.add(hit[0])
    n_direct = len(mapping)
    for name, target in SYNONYMS.items():
        if name in by_name and name not in mapping and target in fl and target not in used_keys:
            mapping[name] = fl[target]; used_keys.add(target)
    M = len(mapping)
    counts = sorted(mapping.values())
    def q1_u(c):
        less = sum(1 for x in counts if x < c)
        ties = sum(1 for x in counts if x == c)
        q = (less + 0.5 * ties) / M
        qu = min(0.5, q + 1.645 * math.sqrt(q * (1 - q) / (M + 20)))
        return (max(0.0, 0.5 - qu) / 0.5) ** 1.5
    def waterfall(cap, rho2=0.75, rho3=0.25):  # touch-up: rho_T3 ruled 0.25 (was provisional 0.50)
        out = {}
        for tid, t in topics.items():
            name = t["name"]
            if name in mapping:
                out[tid] = 1 + (cap - 1) * rho2 * q1_u(mapping[name])
            elif name in joyal_live:
                out[tid] = 1 + (cap - 1) * rho3 * r1_u(joyal_live[name], N_JOYAL)
            else:
                out[tid] = 1.0
        return out
    arm_b = waterfall(1.6)
    arm_c14 = waterfall(1.40)
    arm_c18 = waterfall(1.80)
    def dist(arm):
        enh = {tid: v for tid, v in arm.items() if v > 1.0}
        vals = sorted(enh.values())
        med = vals[len(vals)//2] if len(vals) % 2 else (vals[len(vals)//2-1]+vals[len(vals)//2])/2 if vals else None
        return {"enhanced": len(enh), "max": max(arm.values()),
                "median_enhanced": med,
                "mean_all": sum(arm.values()) / len(arm)}
    t2_enh = sum(1 for name in mapping if q1_u(mapping[name]) > 0)
    t2_vals = sorted(1 + 0.6 * 0.75 * q1_u(mapping[n]) for n in mapping
                     if q1_u(mapping[n]) > 0)
    t2_med = t2_vals[len(t2_vals)//2] if len(t2_vals) % 2 else \
        (t2_vals[len(t2_vals)//2-1] + t2_vals[len(t2_vals)//2]) / 2 if t2_vals else None
    t3_names = [n for n in joyal_live if n not in mapping]
    t3_enh = sum(1 for n in t3_names if r1_u(joyal_live[n], N_JOYAL) > 0)
    return {"catalog": len(topics), "joyal_live": len(joyal_live),
            "direct_matches": n_direct, "M_audited": M,
            "tier2_enhanced": t2_enh, "tier2_median_enhanced": t2_med,
            "tier2_max": max((1 + 0.6 * 0.75 * q1_u(mapping[n]) for n in mapping), default=1.0), "tier3_fallback_topics": len(t3_names),
            "tier3_enhanced": t3_enh,
            "a_rev41": dist(arm_a), "b_waterfall_cap160": dist(arm_b),
            "c_waterfall_cap140": dist(arm_c14), "c_waterfall_cap180": dist(arm_c18),
            "b_examples": {n: round(arm_b[by_name[n]], 4) for n in
                           ("Retifism","Clowns","Watersports","Lingerie","Crossdressing")
                           if n in by_name}}

# ---------------------------------------------------------------- main run
def main():
    results = {"skins": {}, "tau_flips": {"bowtie": [0,0,0], "odot": [0,0,0], "ominus": [0,0,0]}}
    tot_pairs = 0
    for sid in SKINS:
        data = load_skin(sid)
        topics, share, parent_of = taxonomy(data)
        samples = data.get("samples") or {}
        profs = []
        for key in sorted(samples):
            p = samples[key].get("payload") or {}
            ratings = {tid: normalize(r, topics[tid]) for tid, r in (p.get("ratings") or {}).items()
                       if tid in topics}
            profs.append({"key": key, "ratings": ratings,
                          "marks": profile_marks(p, parent_of)})
        # personal: new Charted + old Charted
        new_charted, old_charted = [], []
        for pr in profs:
            rated_set = {tid for tid, n in pr["ratings"].items() if rated(n)}
            limited = {tid for tid in topics if pr["marks"][tid]["limit"]}
            new_charted.append(len(rated_set | limited) / len(topics))
            num = den = 0.0
            for tid in topics:
                w = share[tid]
                den += w
                terms = old_personal_terms(pr["ratings"].get(tid, normalize(None)),
                                           pr["marks"][tid])
                if terms is not None:
                    num += w * terms[1]
            old_charted.append(num / den if den else 0.0)
        # pairs
        new_ms = {"bowtie": [], "odot": [], "ominus": []}
        new_fs = {"bowtie": [], "odot": [], "ominus": []}
        new_unavail_ms = {"bowtie": 0, "odot": 0, "ominus": 0}
        new_unavail_fs = {"bowtie": 0, "odot": 0, "ominus": 0}
        old_ms = {"play": [], "parlay": [], "debate": []}
        old_kf = {"play": [], "parlay": [], "debate": []}
        old_unavail = {"play": 0, "parlay": 0, "debate": 0}
        mutual = []
        npairs = 0
        for A, B in combinations(profs, 2):
            npairs += 1
            both = [tid for tid in topics
                    if rated(A["ratings"].get(tid, normalize(None))) and
                       rated(B["ratings"].get(tid, normalize(None)))]
            mutual.append(len(both) / len(topics))
            # NEW
            S = {"bowtie": [], "odot": [], "ominus": []}
            Q = {"bowtie": [], "odot": [], "ominus": []}
            for tid in both:
                if A["marks"][tid]["limit"] or B["marks"][tid]["limit"]:
                    continue
                na, nb = A["ratings"][tid], B["ratings"][tid]
                ss = new_strengths(na, nb, topics[tid])
                fav = Fraction(5, 4) if (A["marks"][tid]["favorite"] or B["marks"][tid]["favorite"]) else Fraction(1)
                w = share[tid] * fav  # rar=1 in the pair run
                fantasy = A["marks"][tid]["fantasy"] or B["marks"][tid]["fantasy"]
                for op, s in zip(("bowtie","odot","ominus"), ss):
                    if s is None:
                        continue
                    if op == "bowtie" and fantasy:
                        continue  # participant-level set-aside at n=2 (§3.4)
                    S[op].append((tid, w, s))
                    # tau flips: comparable instance counted once per op
                    fl = results["tau_flips"][op]
                    fl[2] += 1
                    base_q = s >= Fraction(1, 10)
                    if (s >= Fraction(1, 20)) != base_q:
                        fl[0] += 1
                    if (s >= Fraction(3, 20)) != base_q:
                        fl[1] += 1
            for op in S:
                if not S[op]:
                    new_unavail_ms[op] += 1; new_unavail_fs[op] += 1
                    continue
                q = [(w, s) for _, w, s in S[op] if s >= Fraction(1, 10)]
                new_ms[op].append(sum(w for w, _ in q) / sum(w for _, w, _ in S[op]))
                if q:
                    new_fs[op].append(sum(w * s for w, s in q) / sum(w for w, _ in q))
                else:
                    new_fs[op].append(0.0)  # placeholder removed below via count
                    new_unavail_fs[op] += 1
                    new_fs[op].pop()
            # OLD
            cons = {"playMS": [], "playKF": [], "parMS": [], "parKF": [],
                    "debMS": [], "debKF": []}
            cons_play_ms = []
            for tid in both:
                if A["marks"][tid]["limit"] or B["marks"][tid]["limit"]:
                    continue
                e = old_pair_topic(A["ratings"][tid], B["ratings"][tid],
                                   A["marks"][tid], B["marks"][tid], topics[tid])
                w = share[tid]  # kinkiness not reproduced (flagged)
                fantasy = A["marks"][tid]["fantasy"] or B["marks"][tid]["fantasy"]
                if "playMS" in e and not fantasy:
                    cons_play_ms.append((w, e["playMS"]))
                if "playKF" in e: cons["playKF"].append((w, e["playKF"]))
                if "parMS" in e: cons["parMS"].append((w, e["parMS"]))
                if "parKF" in e: cons["parKF"].append((w, e["parKF"]))
                if "debFeud" in e:
                    cons["debMS"].append((w, e["debFeud"]))
                    cons["debKF"].append((w, e["debFeud"] * e.get("debInt", 0.0)))
            for name, lst in (("play", cons_play_ms),):
                v = wpct(lst)
                if v is None: old_unavail["play"] += 1
                else: old_ms["play"].append(v)
            for reg, mkey, kkey in (("play","playKF","playKF"), ("parlay","parMS","parKF"),
                                    ("debate","debMS","debKF")):
                if reg != "play":
                    v = wpct(cons[mkey])
                    if v is None: old_unavail[reg] += 1
                    else: old_ms[reg].append(v)
                v = wpct(cons[kkey])
                if v is not None:
                    old_kf[reg].append(v)
        tot_pairs += npairs
        def summ(xs):
            q = quantiles([float(100 * x) for x in xs])
            return q
        results["skins"][sid] = {
            "topics": len(topics), "samples": len(profs), "pairs": npairs,
            "new_charted_pct": summ(new_charted), "old_charted_pct": summ(old_charted),
            "mutual_coverage_pct": summ(mutual),
            "new_MS": {op: summ(new_ms[op]) for op in new_ms},
            "new_FS": {op: summ(new_fs[op]) for op in new_fs},
            "new_unavail_MS_pct": {op: round(100 * new_unavail_ms[op] / npairs, 1) if npairs else None for op in new_unavail_ms},
            "new_unavail_FS_pct": {op: round(100 * new_unavail_fs[op] / npairs, 1) if npairs else None for op in new_unavail_fs},
            "old_MS": {r: summ(old_ms[r]) for r in old_ms},
            "old_KF": {r: summ(old_kf[r]) for r in old_kf},
        }
    sex = load_skin("sexcapades")
    results["rarity"] = rarity_arm(sex)
    results["total_pairs"] = tot_pairs
    results["tau_flip_rates"] = {
        op: {"instances": t,
             "flips_at_0.05": f5, "rate_0.05_pct": round(100 * f5 / t, 2) if t else None,
             "flips_at_0.15": f15, "rate_0.15_pct": round(100 * f15 / t, 2) if t else None}
        for op, (f5, f15, t) in results.pop("tau_flips").items()}
    os.makedirs(OUTDIR, exist_ok=True)
    with open(os.path.join(OUTDIR, "results.json"), "w") as fh:
        json.dump(results, fh, indent=1, sort_keys=True)
    write_report(results)
    print(f"pairs total: {tot_pairs}")
    print("tau flips:", json.dumps(results["tau_flip_rates"]))
    print("rarity:", json.dumps(results["rarity"], indent=1))
    print(f"wrote {OUTDIR}/results.json and DUALRUN.md")

FLAGS = [
 "OLD ENGINE — kinkiness/O6 NOT reproduced: old weights use hierarchy share only (kinkiness factor 1, the documented null-popularity fallback). The O6 label-blended layer's internals are not in GROUNDWORK, so no old number here is exact where a popularity value would have applied (chiefly Sexcapades). All old figures are the closest documented form.",
 "OLD ENGINE — Play MS member count: GROUNDWORK's 'binFit' is read as the count of directions whose |fit| clears epsilon_pair (=1 at Heat 0), shared by both members; member counts add each member's own Play table flags. This is a documented-form approximation of sxPairFromData, not a line-by-line port.",
 "OLD ENGINE — Parlay KF: the straight fit is read as (giveGive + recvRecv)/10000 as a fraction (GROUNDWORK stores the raw products and describes the entry as 'max straight fit/100'; the percent/fraction scaling is ambiguous in the doc). Pole/line Parlay entries use agreement (MS) and agreement x relevance (KF) as documented.",
 "OLD ENGINE — placement (advocacy/receptivity) topics: GROUNDWORK does not give a shipped Play entry formula for placement topics distinct from the pole/agreement paths; the agreement-over-advocacy path is used. The deliberative flows feed no old headline (GROUNDWORK §2.5), so they are not used in old aggregates.",
 "OLD ENGINE — Heat: bundled samples carry no Heat; all old quantities are computed at Heat 0 (epsilon=1, stance threshold 35). Heat-dependent behaviors (promotion, teasers, shed floor) do not affect the headline means computed here beyond epsilon.",
 "OLD ENGINE — Debate KF intensity for give/receive topics uses placement/seeded intensity where present and 0 where unknown (per sxDebateFactor's documented 0-on-unknown), which zeroes many flank-topic Debate KF entries; Debate MS (= feud) is unaffected.",
 "NEW ENGINE — marks: bundled sample payloads carry marks for only 2 of 38 Sexcapades samples (annotations/lists/fantasyOnly/alreadyTried) and none on the other 24 skins, so Favorite x1.25, limits and fantasy set-aside are implemented in full but almost never fire on this data. No scope information beyond node-id annotations exists in samples; scope resolution is topic -> subcategory -> category over those node ids.",
 "NEW ENGINE — poleReading: only 33 of 1,863 topics declare one on the full parse (31 'complement', 2 'same'; 30 on the topics-only parse). Default used where undeclared: 'complement' (all ordered i!=j pole pairs compatible except declared poleEnemies, which are empty arrays on every topic checked). 'same' topics: no compatible edges — the cross is UNAVAILABLE and the topic leaves S_bowtie (§4.5 + Decision 12; corrected 2026-12-02, X4 — the Rev 4.2 filed run read cross = 0). The diagonal (placement flows) is never edge-gated (§4.5).",
 "NEW ENGINE — placement flow relevance factor reads the sender's advocacy intensity and the receiver's receptivity intensity; a missing intensity on either makes that flow unavailable (Ruling 14). Pole-vector bowtie relevance uses production-seeded intensities (stored intensity first, else the family seed: compass = sum, triad = sign-of-sum on the absolute sum, else signed strongest), and the relevance factor is capped at 1, as sxRelevanceGroup caps it (corrected 2026-12-02, X3).",
 "NEW ENGINE — odot/ominus signed components for placement topics are the advocacy poles known to both sides (receptivity is not a position; §4.4's advocacy-only rule is extended to odot, whose F18 reading uses the pole affinities). Bare numbers contribute give+receive components; generic pole maps contribute their pole keys.",
 "NEW ENGINE — rarity: rar(t)=1 in all pair aggregates (Proposal §3.3: no credible per-topic data is wired into the pair run; rarity is costed separately in the rarity arm). Favorite scope is the data's node-id annotations only.",
 "HIERARCHY SHARES: computed from each skin JSON's own category tree exactly as sxTopicShares is documented (branch = category; parents = subcategories plus each direct topic as its own parent). A subcategorized category's parentTopics form one peer group keyed by the category id — their production parentId (X5/D7, corrected 2026-12-02).",
 "RARITY ARM — Joyal n: the prevalence block carries percentages only; n=1516 is taken from Gemini v3 §2.1's audit of the same block (Joyal et al. 2015). R1 in arm (a) is undamped (Rev 4.1 configuration, rho=1); the waterfall's Tier-3 fallback damps by rho_T3=0.25 (ruled 2026-12-02; Gemini v3 §7A corrected).",
 "RARITY ARM — FetLife mapping: on the full 382-topic parse this calculator's normalized direct matching plus the remaining synonyms reaches the audited M=226 — the §3.3 census count, independently reproduced by Grok's arm B on the same basis — by a slightly different split (223 direct-normalized + 3 synonyms) than Gemini's stated 204 exact + 18 case-insensitive + 4 synonyms. Per-topic weights agree (Retifism 1.4404, Watersports 1.1177). See the rarity section.",
 "RECONCILIATION 2026-12-02 — this calculator was corrected to the seven settled readings from Grok's independent pair engine (frozen 8778e1c; GROK-2026-12-02-REV42-ENGINE-002), YoBiche's answers from spec + production code (YOBICHE-2026-12-02-REV42-ENGINE-003), and the owner's X1 ruling (the spec stands: §4.6 as written governs): X1 trilinear-line topics leave S_bowtie and read odot/ominus on the derived line only; X2 monopole-slider collapses to a single flank value; X3 pole-vector relevance uses production-seeded intensity, capped at 1; X4 a 'same' reading makes the cross unavailable, not 0; X5 parentTopics are in C and S with the category-keyed share group; X6 qualification compares in exact rational arithmetic, inclusive at tau; X7 'line' is never a pole and the flow normaliser is the declared pole count. Validation: the corrected calculator's per-skin new-engine medians match Grok's frozen arm A at print precision on all 25 skins x 6 headlines, and its tau instance counts match his exactly (184,642 / 417,267 / 417,267). The OLD engine's inputs changed only through the same widget-aware normalization production applies and the full-parse taxonomy; Grok did not re-implement the old side (his report sec.8), so shifts involving the old engine rest on this calculator alone, as flagged since Rev 4.2.",
]

def fmt_q(q):
    if q is None:
        return "— (unavailable for all pairs)"
    return f"{q['median']:.1f} [{q['q1']:.1f}–{q['q3']:.1f}]"

def write_report(R):
    L = []
    L.append("# §10 Dual-run — old (sync-1.1) vs new (Rev 4.1) scoring, all 25 skins\n")
    L.append("Nonproduction calculator: `~/workspace/rev42/scripts/dualrun.py` "
             "(Python 3 stdlib, deterministic; skin data read from FETCH_HEAD of "
             "flexcapades-hotlist via `git show`). Machine-readable results: "
             "`results.json` beside this report.\n")
    L.append("New engine: Proposal §§3–6 — MS/FS per operation (τ=0.10), H1 appetite "
             "modulation (γ+=0.55, γ−=0.70), sign gate on ⊙, compatible-edges cross, "
             "limits excluded from compatibility but counted in Charted, fantasy "
             "set-aside for ⋈, Favorite ×1.25 either-member non-stacking, rar(t)=1 "
             "in the pair run. Old engine: GROUNDWORK formulas at Heat 0 — see Flags.\n")
    L.append("Reconciled 2026-12-02: the calculator was corrected to the seven settled "
             "pair-engine readings (Grok's independent engine, frozen before comparison; "
             "YoBiche's spec+code answers; the owner's X1 ruling — §4.6 as written "
             "governs) and the run re-derived on the full parse, parentTopics included. "
             "This file supersedes the Rev 4.2 filed run; see the RECONCILIATION flag.\n")
    L.append("## Per-skin results\n")
    L.append("Medians [Q1–Q3] in percent. MS/FS unavailable = S (resp. Q) empty for that pair.\n")
    L.append("| Skin | Topics | Samples | Pairs | New Charted | Old Charted | Mutual cov. |")
    L.append("|---|---|---|---|---|---|---|")
    for sid in SKINS:
        s = R["skins"][sid]
        L.append(f"| {sid} | {s['topics']} | {s['samples']} | {s['pairs']} | "
                 f"{fmt_q(s['new_charted_pct'])} | {fmt_q(s['old_charted_pct'])} | "
                 f"{fmt_q(s['mutual_coverage_pct'])} |")
    L.append("\n| Skin | New MS ⋈ | New FS ⋈ | New MS ⊙ | New FS ⊙ | New MS ⊖ | New FS ⊖ | MS unavail ⋈/⊙/⊖ % |")
    L.append("|---|---|---|---|---|---|---|---|")
    for sid in SKINS:
        s = R["skins"][sid]
        u = s["new_unavail_MS_pct"]
        L.append(f"| {sid} | {fmt_q(s['new_MS']['bowtie'])} | {fmt_q(s['new_FS']['bowtie'])} | "
                 f"{fmt_q(s['new_MS']['odot'])} | {fmt_q(s['new_FS']['odot'])} | "
                 f"{fmt_q(s['new_MS']['ominus'])} | {fmt_q(s['new_FS']['ominus'])} | "
                 f"{u['bowtie']}/{u['odot']}/{u['ominus']} |")
    L.append("\n| Skin | Old Play MS | Old Play KF | Old Parlay MS | Old Parlay KF | Old Debate MS | Old Debate KF |")
    L.append("|---|---|---|---|---|---|---|")
    for sid in SKINS:
        s = R["skins"][sid]
        L.append(f"| {sid} | {fmt_q(s['old_MS']['play'])} | {fmt_q(s['old_KF']['play'])} | "
                 f"{fmt_q(s['old_MS']['parlay'])} | {fmt_q(s['old_KF']['parlay'])} | "
                 f"{fmt_q(s['old_MS']['debate'])} | {fmt_q(s['old_KF']['debate'])} |")
    # shift summary computed from medians
    L.append("\n## Shift summary\n")
    shifts = []
    for op_new, op_old in (("bowtie","play"), ("odot","parlay"), ("ominus","debate")):
        diffs = []
        for sid in SKINS:
            a, b = R["skins"][sid]["new_MS"][op_new], R["skins"][sid]["old_MS"][op_old]
            if a and b:
                diffs.append(a["median"] - b["median"])
        if diffs:
            diffs.sort()
            shifts.append((op_new, diffs[len(diffs)//2]))
    for op, d in shifts:
        L.append(f"- MS median shift (new − old, median across skins), {op}: {d:+.1f} points.")
    L.append("- Biggest mover: ⊖ (disagreement). Old Debate MS is a weighted mean of per-topic "
             "feud over all shared topics (medians 0-10% across skins); new MS_⊖ is the breadth "
             "of topics with real opposition (medians 6-54% over the 23 skins where opposition "
             "exists; Discourse and Meta-Indaba read 0.0%) — the two are different quantities "
             "and the new one reads far higher almost everywhere.")
    L.append("- ⋈ on stance skins, re-derived under §4.6 (line topics leave S_⋈): FS_⋈ no longer "
             "collapses — it spans 11-79% across stance skins (Fores 79.0%, Polis 69.5% at the "
             "top, where the qualifying set is now the genuine placement/pole-vector residue "
             "instead of a denominator diluted by line topics scoring 0), and MS_⋈ ranges from "
             "0% (Voca median) to 85% (Praxi) — versus old Play MS medians of 41-76% on the same "
             "skins, which were carried by the agreement path. On the activity skins (Dance, "
             "Quest, Sex) new MS_⋈ reads 74-80% — above old Play MS for Dance (75.6 vs 64.6) "
             "and Quest (79.9 vs 53.8); Sex reads 73.5 against an old 86.7.")
    L.append("- ⊙ reads lower than the filed run on the pole-heavy stance skins: new MS_⊙ "
             "medians (41-100%) against old Parlay MS (75-93%). The filed calculator's per-pole "
             "reading averaged many small pole agreements (and counted shared negatives pole "
             "by pole); the spec's reading — advocacy components, with line topics contributing "
             "their single line component — gives Praxi 40.6%, Matter 55.6%, Simul 59.2% where "
             "the filed run read 99-100%. Charted: new >= old on most skins (any stored rating, "
             "including explicit 0, is evidence; the old ratedE test required a flank to clear "
             "Heat-ε), with three exceptions at the median — Sexcapades (12.6% vs 14.0%; its two "
             "real-user samples pull the old weighted mean up via flag sums), Philos (98.3% vs "
             "99.0%) and Polis (95.5% vs 95.9%).")
    L.append("\n## τ sensitivity (new engine)\n")
    L.append("Instance = one comparable pair-topic strength for an operation. A flip = the "
             "instance's qualification state at the stated τ differs from its state at "
             "τ=0.10.\n")
    for op, v in R["tau_flip_rates"].items():
        L.append(f"- {op}: at tau=0.05, {v['flips_at_0.05']} flips / {v['instances']} instances "
                 f"= {v['rate_0.05_pct']}%; at tau=0.15, {v['flips_at_0.15']} flips "
                 f"= {v['rate_0.15_pct']}%")
    r = R["rarity"]
    L.append(f"\n## Rarity arm (Sexcapades only, {r['catalog']}-topic catalog, full parse)\n")
    L.append(f"- Live Joyal topics: {r['joyal_live']}. FetLife mapping: {r['direct_matches']} "
             f"direct (normalized) matches + synonyms → audited M = {r['M_audited']}.")
    L.append(f"- (a) Rev 4.1 R1 over live Joyal only, CAP 1.6: {r['a_rev41']['enhanced']} enhanced, "
             f"max {r['a_rev41']['max']:.4f}, median among enhanced "
             f"{(r['a_rev41']['median_enhanced'] or 0):.4f}.")
    L.append(f"- (b) Rev 4.2 waterfall, CAP 1.6: Tier-2 Q1 enhanced {r['tier2_enhanced']} of M "
             f"(Tier-2-only max {r['tier2_max']:.4f}, median among Tier-2 enhanced "
             f"{(r['tier2_median_enhanced'] or 0):.4f}); "
             f"Tier-3 fallback on {r['tier3_fallback_topics']} unmapped live Joyal topics "
             f"({r['tier3_enhanced']} enhanced); total {r['b_waterfall_cap160']['enhanced']} "
             f"enhanced, max {r['b_waterfall_cap160']['max']:.4f}, median among enhanced "
             f"{(r['b_waterfall_cap160']['median_enhanced'] or 0):.4f}. Examples: " +
             ", ".join(f"{k} {v}" for k, v in r["b_examples"].items()) + ".")
    L.append(f"- (c) CAP 1.40: {r['c_waterfall_cap140']['enhanced']} enhanced, max "
             f"{r['c_waterfall_cap140']['max']:.4f}. CAP 1.80: "
             f"{r['c_waterfall_cap180']['enhanced']} enhanced, max "
             f"{r['c_waterfall_cap180']['max']:.4f}.")
    L.append("- Cross-check vs Gemini v3: his §3.4 Tier-2 print is on the 370-topic parse "
             "(98 enhanced, max ≈1.4401, median-among-enhanced ≈1.1422, M=219 in that table); "
             "his §3.3 census — and this run, on the full parse — give M=226 with 101 Tier-2 "
             "topics at u>0 and 109 enhancing in total, a basis Grok's arm B independently "
             "reproduced exactly. This run's Tier-2 median-among-enhanced (1.1430) differs "
             "from his §3.4 print (1.1422) in the fourth decimal, a residue of the "
             "direct/synonym matching split documented in Flags.")
    L.append("\n## Flags and approximations\n")
    for f in FLAGS:
        L.append(f"- {f}")
    with open(os.path.join(OUTDIR, "DUALRUN.md"), "w") as fh:
        fh.write("\n".join(L) + "\n")

if __name__ == "__main__":
    main()
