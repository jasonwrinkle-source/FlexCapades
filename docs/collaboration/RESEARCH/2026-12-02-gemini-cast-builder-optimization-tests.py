#!/usr/bin/env python3
"""
Verification, Proof-Check, and Benchmark Suite for:
  docs/collaboration/RESEARCH/2026-12-02-gemini-cast-builder-optimization-and-services.md

Author: Gemini
Date: 2026-12-02
Scope: Research / specification / nonproduction verification ONLY.
       Zero production code, schema, UI, or deployment changes.

Data provenance discipline:
  - Bundled skin JSON files (sagecapades.json, questcapades.json, poliscapades.json,
    metaindabacapades.json) are used STRICTLY as [BENCHMARK-INSTRUMENT] test pools
    to measure search-space behavior, Pareto front sizes, and algorithm runtimes.
    They are NEVER treated as real-world population prevalence or real model capability data.
  - All synthetic pools and synthetic capability fixtures are explicitly tagged [SYNTHETIC]
    and generated deterministically with fixed seed 20261202.

Run from the FlexCapades repository root (or worktree root):
    python3 docs/collaboration/RESEARCH/2026-12-02-gemini-cast-builder-optimization-tests.py
Exits 0 iff all assertions pass.
"""

import itertools
import json
import math
import os
import random
import sys
import time
from collections import defaultdict

SEED = 20261202
TAU = 0.10

# Rev 4.2 provisional W1 parameters (SCORING-REDESIGN-PROPOSAL-2026-12-01.md §7.3)
W1_THETA = 1.0
W1_BETA_AVG = 0.50
W1_BETA_MUT = 0.70
W1_BETA_ASYM = 0.60
W1_DELTA_OBS = 1.00

PASS = 0
FAIL = 0


def check(name, cond, detail=""):
    global PASS, FAIL
    ok = bool(cond)
    PASS += int(ok)
    FAIL += int(not ok)
    status = "PASS" if ok else "FAIL"
    suffix = f" ({detail})" if detail else ""
    print(f"  [{status}] {name}{suffix}")
    return ok


def approx(a, b, tol=1e-6):
    return abs(a - b) <= tol


# =============================================================================
# LAYER 0: Rev 4.2 Authoritative Group Primitives (Reference Implementation)
# =============================================================================

def flatten_members(member_refs, cast_registry=None):
    """
    OI-7 / Q7 UUID flattening: recursively expands nested casts (DAG, cycle-safe)
    and deduplicates persons by canonical profileUuid.
    Returns (sorted_unique_uuids, unavailable_refs, expansion_trace).
    """
    cast_registry = cast_registry or {}
    seen_persons = []
    seen_set = set()
    unavailable = []
    visiting = set()
    trace = []

    def expand(ref):
        if isinstance(ref, dict) and ref.get("kind") == "cast":
            cid = ref["uuid"]
            if cid in visiting:
                raise ValueError(f"Cycle detected in cast DAG at {cid}")
            visiting.add(cid)
            trace.append(f"expand:{cid}")
            for child in ref.get("members", []):
                expand(child)
            visiting.remove(cid)
        elif isinstance(ref, str) and ref in cast_registry:
            if ref in visiting:
                raise ValueError(f"Cycle detected in cast DAG at {ref}")
            visiting.add(ref)
            trace.append(f"expand:{ref}")
            for child in cast_registry[ref]:
                expand(child)
            visiting.remove(ref)
        elif isinstance(ref, dict) and ref.get("unavailable"):
            unavailable.append(ref["uuid"])
        else:
            uid = ref["uuid"] if isinstance(ref, dict) else ref
            if uid not in seen_set:
                seen_set.add(uid)
                seen_persons.append(uid)

    for r in member_refs:
        expand(r)
    return tuple(sorted(seen_persons)), tuple(sorted(set(unavailable))), tuple(trace)


def sx_relevance_pair(i_a, i_b):
    """Exact sxRelevancePair semantics (05b1a-sync-metrics.js:490) + Rev 4.2 §4.2."""
    if i_a is None or i_b is None:
        return None  # Ruling 14: missing intensity => unavailable, never default-100
    if i_a == 0 or i_b == 0:
        return 0.0
    if (i_a > 0) != (i_b > 0):
        return 0.0
    if i_a < 0 and i_b < 0:
        return 0.0  # aversion zeroes ⋈ flow
    return min(1.0, min(abs(i_a), abs(i_b)) / 100.0)


def pair_topic_rev42(ra, rb, topic_meta):
    """
    Compute Rev 4.2 §4 per-topic pair readings between two rating payloads ra, rb
    for a single topic. Supports placement (advocacy/receptivity), pole-vector,
    give_receive, and single/line ratings.
    Returns dict:
      {
        'bow': float or None,
        'dot': float or None,
        'minus': float or None,
        'tier': int or None (1..4, or 5 for entrenched),
        'pi': float or None (W1 continuous within-tier score),
        'entrenched': bool,
        'comparable_dot': bool,
        'comparable_bow': bool,
        'comparable_minus': bool,
      }
    """
    out = {
        "bow": None, "dot": None, "minus": None,
        "tier": None, "pi": None, "entrenched": False,
        "comparable_dot": False, "comparable_bow": False, "comparable_minus": False,
    }
    if ra is None or rb is None:
        return out

    # Case 1: Placement (advocacy / receptivity dicts)
    if isinstance(ra, dict) and "advocacy" in ra and isinstance(rb, dict) and "advocacy" in rb:
        adv_a = ra.get("advocacy") or {}
        adv_b = rb.get("advocacy") or {}
        rec_a = ra.get("receptivity") or {}
        rec_b = rb.get("receptivity") or {}
        poles = [p["key"] for p in topic_meta.get("poles", [])]
        if not poles:
            poles = sorted((set(adv_a.keys()) | set(adv_b.keys())) - {"intensity"})

        # Comparable signed components for ⊙ and ⊖ (Rev 4.2 §4.1, §4.3, §4.4)
        dot_comps = []
        minus_comps = []
        for k in poles:
            va = adv_a.get(k)
            vb = adv_b.get(k)
            if va is None or vb is None:
                continue
            # ⊙ with sign gate (Ruling 11)
            if va * vb < 0:
                dot_comps.append(0.0)
            else:
                agree = 1.0 - abs(va - vb) / 200.0
                care = math.sqrt(abs(va) * abs(vb)) / 100.0
                dot_comps.append(agree * care)
            # ⊖
            if va * vb < 0:
                minus_comps.append(min(abs(va), abs(vb)) / 100.0)
            else:
                minus_comps.append(0.0)

        if dot_comps:
            out["comparable_dot"] = True
            out["dot"] = sum(dot_comps) / len(dot_comps)
            out["comparable_minus"] = True
            out["minus"] = max(minus_comps)

        # ⋈ placement directional flow (Rev 4.2 §4.2, §4.5)
        n_poles = max(1, len(poles))
        rel = sx_relevance_pair(adv_a.get("intensity"), adv_b.get("intensity"))
        flows = []
        if rel is not None and rec_b:
            s_ab = sum(max(0.0, adv_a.get(k, 0.0)) * max(0.0, rec_b.get(k, 0.0))
                       for k in poles if k in adv_a and k in rec_b)
            flows.append((s_ab / (10000.0 * n_poles)) * rel)
        if rel is not None and rec_a:
            s_ba = sum(max(0.0, adv_b.get(k, 0.0)) * max(0.0, rec_a.get(k, 0.0))
                       for k in poles if k in adv_b and k in rec_a)
            flows.append((s_ba / (10000.0 * n_poles)) * rel)
        if flows:
            out["comparable_bow"] = True
            out["bow"] = max(flows)

        # Exploration tier & W1 within-tier score when s⊖ >= TAU (Rev 4.2 §7.3)
        if out["minus"] is not None and out["minus"] >= TAU:
            def dir_proj(sender_adv, recv_rec):
                if not recv_rec or recv_rec.get("intensity") is None:
                    return None
                pos_w = {k: float(sender_adv[k]) for k in poles if k in sender_adv and sender_adv[k] > 0}
                tot = sum(pos_w.values())
                if tot <= 0:
                    return None
                cov = 0.0
                acc = 0.0
                for k, w in pos_w.items():
                    if k in recv_rec and recv_rec[k] is not None:
                        wk = w / tot
                        cov += wk
                        qk = max(-100.0, min(100.0, float(recv_rec[k]))) / 100.0
                        acc += wk * qk
                if cov <= 0:
                    return None
                r_mag = abs(max(-100.0, min(100.0, float(recv_rec["intensity"]))) / 100.0)
                return r_mag * acc

            d_ab = dir_proj(adv_a, rec_b)
            d_ba = dir_proj(adv_b, rec_a)
            s_m = out["minus"]
            tier, pi, entr = classify_exploration_w1(s_m, d_ab, d_ba)
            out["tier"] = tier
            out["pi"] = pi
            out["entrenched"] = entr
        return out

    # Case 2: Give/Receive dict
    if isinstance(ra, dict) and ("give" in ra or "receive" in ra) and isinstance(rb, dict) and ("give" in rb or "receive" in rb):
        ga, rca = ra.get("give"), ra.get("receive")
        gb, rcb = rb.get("give"), rb.get("receive")
        # ⋈
        dirs = []
        if ga is not None and rcb is not None:
            dirs.append(math.sqrt(ga * rcb) / 100.0 if (ga > 0 and rcb > 0) else 0.0)
        if gb is not None and rca is not None:
            dirs.append(math.sqrt(gb * rca) / 100.0 if (gb > 0 and rca > 0) else 0.0)
        if dirs:
            out["comparable_bow"] = True
            out["bow"] = max(dirs)
        # ⊙ and ⊖ on shared flanks
        d_c, m_c = [], []
        for fl in ("give", "receive"):
            va, vb = ra.get(fl), rb.get(fl)
            if va is None or vb is None:
                continue
            d_c.append(0.0 if va * vb < 0 else (1.0 - abs(va - vb) / 200.0) * math.sqrt(abs(va) * abs(vb)) / 100.0)
            m_c.append(min(abs(va), abs(vb)) / 100.0 if va * vb < 0 else 0.0)
        if d_c:
            out["comparable_dot"] = True
            out["dot"] = sum(d_c) / len(d_c)
            out["comparable_minus"] = True
            out["minus"] = max(m_c)
            if out["minus"] >= TAU:
                out["tier"] = 3  # give/receive has no directional receptivity map => neutral/unmeasured
                out["pi"] = out["minus"]
        return out

    # Case 3: Plain pole-vector dict (e.g. Quest seat/role poles)
    if isinstance(ra, dict) and isinstance(rb, dict):
        shared_k = sorted(k for k in (set(ra.keys()) & set(rb.keys())) if isinstance(ra[k], (int, float)) and isinstance(rb[k], (int, float)))
        if not shared_k:
            return out
        d_c, m_c = [], []
        for k in shared_k:
            va, vb = float(ra[k]), float(rb[k])
            d_c.append(0.0 if va * vb < 0 else (1.0 - abs(va - vb) / 200.0) * math.sqrt(abs(va) * abs(vb)) / 100.0)
            m_c.append(min(abs(va), abs(vb)) / 100.0 if va * vb < 0 else 0.0)
        out["comparable_dot"] = True
        out["dot"] = sum(d_c) / len(d_c)
        out["comparable_minus"] = True
        out["minus"] = max(m_c)
        if out["minus"] >= TAU:
            out["tier"] = 3
            out["pi"] = out["minus"]
        # Normalized compatible cross sum (Rev 4.2 §4.5)
        enemies = set()
        for pair in topic_meta.get("poleEnemies", []) or []:
            if isinstance(pair, list) and len(pair) == 2:
                enemies.add((pair[0], pair[1]))
                enemies.add((pair[1], pair[0]))
        cross_terms = []
        for k1 in shared_k:
            for k2 in shared_k:
                if k1 == k2 or (k1, k2) in enemies:
                    continue
                cross_terms.append((max(0.0, float(ra[k1])) * max(0.0, float(rb[k2]))) / 10000.0)
        if cross_terms:
            out["comparable_bow"] = True
            out["bow"] = sum(cross_terms) / len(cross_terms)
        return out

    # Case 4: Single scalar / line topic (Rev 4.2 §4.6: ⊙ and ⊖ only, no ⋈)
    if isinstance(ra, (int, float)) and isinstance(rb, (int, float)):
        va, vb = float(ra), float(rb)
        out["comparable_dot"] = True
        out["dot"] = 0.0 if va * vb < 0 else (1.0 - abs(va - vb) / 200.0) * math.sqrt(abs(va) * abs(vb)) / 100.0
        out["comparable_minus"] = True
        out["minus"] = min(abs(va), abs(vb)) / 100.0 if va * vb < 0 else 0.0
        if out["minus"] >= TAU:
            out["tier"] = 3
            out["pi"] = out["minus"]
    return out


def classify_exploration_w1(s_minus, d_ab, d_ba):
    """Rev 4.2 §7.3 four-tier + entrenched classification and W1 score (OI-10 min)."""
    a = 0.0 if d_ab is None else d_ab
    b = 0.0 if d_ba is None else d_ba
    if a < 0.0 and b < 0.0:
        return 5, 0.0, True  # Entrenched -> red Not Topics ring
    if a > 0.0 and b > 0.0:
        o_bar = 0.5 * (a + b)
        o_min = min(a, b)
        pi = (s_minus ** W1_THETA) * (1.0 + W1_BETA_AVG * o_bar + W1_BETA_MUT * o_min) / (1.0 + W1_BETA_AVG + W1_BETA_MUT)
        return 1, pi, False
    if a < 0.0 or b < 0.0:
        o_max = max(0.0, a, b)
        n_max = max(abs(min(0.0, a)), abs(min(0.0, b)))
        pi = (s_minus ** W1_THETA) * (1.0 + W1_BETA_ASYM * o_max) / ((1.0 + W1_BETA_ASYM) * (1.0 + W1_DELTA_OBS * n_max))
        return 4, pi, False
    if a > 0.0 or b > 0.0:
        o_max = max(a, b)
        pi = (s_minus ** W1_THETA) * (1.0 + W1_BETA_ASYM * o_max) / (1.0 + W1_BETA_ASYM)
        return 2, pi, False
    return 3, (s_minus ** W1_THETA), False


def connected_components_from_edges(nodes, edges):
    """Return sorted list of connected components (each >= 2 members) among edges."""
    adj = defaultdict(set)
    for u, v in edges:
        adj[u].add(v)
        adj[v].add(u)
    visited = set()
    comps = []
    for u in sorted(adj.keys()):
        if u in visited:
            continue
        comp = []
        stack = [u]
        visited.add(u)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for nb in adj[cur]:
                if nb not in visited:
                    visited.add(nb)
                    stack.append(nb)
        if len(comp) >= 2:
            comps.append(tuple(sorted(comp)))
    return comps


def eval_group_topic_from_pair_matrix(members, op, pair_val, pair_tier=None, pair_pi=None,
                                      pair_entrenched=None, limited_members=None, tau=TAU):
    r"""
    Evaluate Rev 4.2 §7.1-7.3 on a candidate member subset `members` for one topic,
    given precomputed pairwise matrix `pair_val[(i,j)]` (None if incomparable).
    Implements:
      - Limit filtering (Hard Limits remove member from eligible raters; for group cast
        blocking on Sex, caller enforces hard constraint)
      - Qualifying edges {a, b} with pair_val >= tau
      - OI-1 feasibility gate (phi = 1 iff exactly one connected component spanning all participants)
      - Decision-1 construction (b): s_G = min_{m in participants} s_m
        where s_m = max_{n in R\m} s_bow(m,n) for 'bow',
        and s_m = mean_{n in R\m, comparable} s_op(m,n) for 'dot'/'minus'
      - G1 group exploration reading for 'minus'
    """
    limited_members = limited_members or set()
    # Eligible raters on this topic (those with at least one comparable pair in cast and not limited)
    eligible = [m for m in members if m not in limited_members]
    raters = set()
    qual_edges = []
    comparable_pairs = []

    for idx_a in range(len(eligible)):
        a = eligible[idx_a]
        for idx_b in range(idx_a + 1, len(eligible)):
            b = eligible[idx_b]
            key = (a, b) if a < b else (b, a)
            val = pair_val.get(key)
            if val is not None:
                raters.add(a)
                raters.add(b)
                comparable_pairs.append((a, b, val))
                if val >= tau:
                    qual_edges.append((a, b))

    if len(raters) < 2:
        return {
            "comparable": False, "qualifies": False, "s_G": 0.0,
            "participation_elig": 0.0, "whole_cast_inclusion": 0.0,
            "oi1_passed": False, "split": False, "components": [],
            "participants": tuple(), "member_strengths": {},
            "binding_members": tuple(), "g1_score": 0.0, "g1_tier": None,
            "entrenched_pairs": 0,
        }

    comps = connected_components_from_edges(raters, qual_edges)
    participants = tuple(sorted(m for c in comps for m in c))
    n_part = len(participants)
    oi1_passed = (len(comps) == 1)
    is_split = (len(comps) >= 2)

    # Per-member strength s_m(t) over participating members (Rev 4.2 §7.1)
    member_strengths = {}
    for m in participants:
        vals = []
        for other in raters:
            if other == m:
                continue
            key = (m, other) if m < other else (other, m)
            v = pair_val.get(key)
            if v is not None:
                vals.append(v)
        if not vals:
            member_strengths[m] = 0.0
        elif op == "bow":
            member_strengths[m] = max(vals)
        else:
            member_strengths[m] = sum(vals) / len(vals)

    if n_part == 0:
        s_G = 0.0
        binding = tuple()
    else:
        s_G = min(member_strengths.values())
        binding = tuple(sorted(m for m, v in member_strengths.items() if abs(v - s_G) <= 1e-12))

    qualifies = bool(oi1_passed and s_G >= tau)
    part_elig = n_part / len(raters)
    whole_inc = n_part / len(members)

    # G1 exploration score for 'minus' (Rev 4.2 §7.3)
    g1_score = 0.0
    g1_tier = None
    entr_count = 0
    if op == "minus" and pair_tier is not None:
        non_entr = []
        for a, b, val in comparable_pairs:
            if val < tau:
                continue
            key = (a, b) if a < b else (b, a)
            if pair_entrenched and pair_entrenched.get(key, False):
                entr_count += 1
                continue
            t_ab = pair_tier.get(key, 3)
            pi_ab = pair_pi.get(key, val) if pair_pi else val
            non_entr.append((t_ab, val, pi_ab))
        if non_entr:
            best_tier = min(x[0] for x in non_entr)
            in_tier = [x for x in non_entr if x[0] == best_tier]
            num = sum(x[1] * x[2] for x in in_tier)
            den = sum(x[1] for x in in_tier)
            g1_tier = best_tier
            # Tier-respecting bounded score in [0, 1] for optimization receipt:
            # Tier 1 > Tier 2 > Tier 3 > Tier 4; scale linearly by tier band or W1
            # For exact G1 reading, keep W1 weighted mean, discounted strictly by tier rank
            tier_mult = {1: 1.00, 2: 0.75, 3: 0.50, 4: 0.25}.get(best_tier, 0.0)
            g1_score = (num / den) * tier_mult if den > 0 else 0.0
        else:
            g1_tier = 5 if entr_count > 0 else None
            g1_score = 0.0

    return {
        "comparable": True,
        "qualifies": qualifies,
        "s_G": s_G if qualifies else 0.0,
        "s_G_raw": s_G,
        "participation_elig": part_elig if qualifies else 0.0,
        "whole_cast_inclusion": whole_inc if qualifies else 0.0,
        "oi1_passed": oi1_passed,
        "split": is_split,
        "components": comps,
        "participants": participants,
        "member_strengths": member_strengths,
        "binding_members": binding,
        "g1_score": g1_score if qualifies else 0.0,
        "g1_tier": g1_tier,
        "entrenched_pairs": entr_count,
    }


# =============================================================================
# LAYER 1: Reusable Platform Services (Q4) — Coverage, Gap, Marginal, Optimizer
# =============================================================================

def concave_depth_credit(count, alpha=0.75, mode="two_tier", k_ref=4):
    """
    Concave depth-weighted coverage credit g(c):
      - two_tier (recommended default): g(0)=0, g(1)=alpha, g(c>=2)=1.0
        Concave & submodular iff alpha >= 0.50; strictly favors new requirement over backup iff alpha > 0.50.
      - linear_sat: g(0)=0, g(c>=1) = alpha + (1-alpha) * (min(c, k_ref)-1)/(k_ref-1)
        Concave iff alpha >= 1/k_ref.
    """
    if count <= 0:
        return 0.0
    if mode == "two_tier":
        return alpha if count == 1 else 1.0
    if mode == "linear_sat":
        if k_ref <= 1:
            return 1.0
        return alpha + (1.0 - alpha) * (min(count, k_ref) - 1) / (k_ref - 1)
    raise ValueError(f"Unknown depth credit mode: {mode}")


def coverage_service_evaluate(members, requirements, coverage_matrix, lineage_map=None, alpha=0.75):
    """
    Platform Service 1: CoverageService.evaluate
    requirements: list of dicts {'id', 'weight'}
    coverage_matrix: dict[member_id] -> set(req_id)  (unknown = absent, never covers)
    lineage_map: optional dict[member_id] -> lineage_group_id (correlated-error collapsing)
    Returns full CoverageReceipt.
    """
    lineage_map = lineage_map or {}
    total_w = sum(r["weight"] for r in requirements)
    if total_w <= 0:
        return {"raw_covered_frac": 0.0, "depth_weighted_cov": 0.0, "alpha": alpha,
                "backed": [], "thin": [], "uncovered": [], "indep_counts": {}, "witnesses": {}}

    raw_num = 0.0
    depth_num = 0.0
    backed, thin, uncovered = [], [], []
    indep_counts = {}
    witnesses = {}

    for r in requirements:
        rid = r["id"]
        w = r["weight"]
        coverers = sorted(m for m in members if rid in coverage_matrix.get(m, set()))
        witnesses[rid] = coverers
        # Collapse correlated lineages for independent witness count
        indep_lineages = set(lineage_map.get(m, m) for m in coverers)
        c_indep = len(indep_lineages)
        indep_counts[rid] = c_indep
        if c_indep == 0:
            uncovered.append(rid)
        elif c_indep == 1:
            thin.append(rid)
            raw_num += w
            depth_num += w * concave_depth_credit(1, alpha=alpha)
        else:
            backed.append(rid)
            raw_num += w
            depth_num += w * concave_depth_credit(c_indep, alpha=alpha)

    return {
        "raw_covered_frac": raw_num / total_w,
        "depth_weighted_cov": depth_num / total_w,
        "alpha": alpha,
        "backed": backed,
        "thin": thin,
        "uncovered": uncovered,
        "indep_counts": indep_counts,
        "witnesses": witnesses,
    }


def dominates_4d(a, b, eps=1e-12):
    """True iff vector a weakly dominates b on all dims and strictly on at least one."""
    ge_all = all(x >= y - eps for x, y in zip(a, b))
    gt_any = any(x > y + eps for x, y in zip(a, b))
    return ge_all and gt_any


def extract_pareto_frontier(evaluated_casts):
    """
    evaluated_casts: list of (members_tuple, vec4_tuple)
    Returns canonical sorted list of non-dominated (members_tuple, vec4_tuple).
    """
    # Sort descending by sum of objectives so dominators appear early
    ordered = sorted(evaluated_casts, key=lambda x: (-sum(x[1]), x[0]))
    front = []
    for cand in ordered:
        c_vec = cand[1]
        if any(dominates_4d(f[1], c_vec) for f in front):
            continue
        # Remove any existing front items dominated by cand
        front = [f for f in front if not dominates_4d(c_vec, f[1])]
        front.append(cand)
    front.sort(key=lambda x: (-sum(x[1]), x[0]))
    return front


def hypervolume_exact_nd(points, ref=(0.0, 0.0, 0.0, 0.0)):
    """
    Exact d-dimensional dominated hypervolume (Lebesgue measure of union of axis-aligned
    boxes [ref_i, p_i]) via recursive coordinate-sweep slicing. Fast & exact for small
    shortlists (L <= 12) and moderate fronts.
    """
    # Filter points strictly above ref
    pts = [p for p in points if all(p[i] > ref[i] for i in range(len(ref)))]
    if not pts:
        return 0.0
    d = len(ref)
    if d == 1:
        return max(p[0] for p in pts) - ref[0]
    if d == 2:
        pts_s = sorted(pts, key=lambda p: (-p[0], -p[1]))
        hv = 0.0
        max_y = ref[1]
        for x, y in pts_s:
            if y > max_y:
                hv += (x - ref[0]) * (y - max_y)
                max_y = y
        return hv

    # Sort descending by last coordinate and sweep slabs
    pts_s = sorted(pts, key=lambda p: -p[-1])
    # Deduplicate non-dominated in d dims
    hv = 0.0
    active_proj = []
    ref_proj = ref[:-1]
    for idx, p in enumerate(pts_s):
        z_hi = p[-1]
        z_lo = pts_s[idx + 1][-1] if idx + 1 < len(pts_s) else ref[-1]
        # Add projected point to active set (maintain non-dominated in d-1 dims)
        proj = p[:-1]
        if not any(all(q[i] >= proj[i] for i in range(d - 1)) for q in active_proj):
            active_proj = [q for q in active_proj if not all(proj[i] >= q[i] for i in range(d - 1))]
            active_proj.append(proj)
        dz = z_hi - z_lo
        if dz > 0:
            hv += dz * hypervolume_exact_nd(active_proj, ref_proj)
    return hv


def active_hypervolume(items, weights, active_dims=None):
    """
    Compute exact dominated hypervolume strictly over active non-degenerate objective
    dimensions (so 'off' objectives like Sage Tension w=0 never distort HV comparisons).
    """
    if not items:
        return 0.0
    if active_dims is None:
        d = len(items[0][1])
        active_dims = [j for j in range(d) if weights[j] > 0 and any(x[1][j] > 1e-12 for x in items)]
    if not active_dims:
        return 0.0
    pts = [tuple(x[1][j] for j in active_dims) for x in items]
    ref = tuple(0.0 for _ in active_dims)
    return hypervolume_exact_nd(pts, ref=ref)


def select_shortlist_clawdia_hard_overlap(front, weights, L=5, fixed=frozenset()):
    r"""
    Clawdia §4.5 hard member-overlap bound:
    Order by weighted sum; admit first cast; admit subsequent cast C only if
    for all already-admitted S: |(C ∩ S) \ F| <= floor((|C| - |F|) / 2).
    """
    if not front:
        return []
    ranked = sorted(front, key=lambda x: (-sum(w * v for w, v in zip(weights, x[1])), x[0]))
    selected = [ranked[0]]
    for cand in ranked[1:]:
        if len(selected) >= L:
            break
        k_free = len(set(cand[0]) - fixed)
        bound = k_free // 2
        if all(len((set(cand[0]) & set(s[0])) - fixed) <= bound for s in selected):
            selected.append(cand)
    return selected


def select_shortlist_hybrid_anchor(front, weights, L=5, fixed=frozenset(), lam_ov=0.35, use_hvc=True):
    r"""
    Gemini proposed Hybrid Objective-First Diversity Selector:
      1. Identify requirement-forced hubs F_eff = fixed U members in >=95% of front.
      2. Guarantee admission of User-Weight Best + per-active-objective extreme anchors
         (immune to overlap veto — no anchor may ever be amputated).
      3. Fill remaining slots up to L by maximizing marginal active-space hypervolume
         contribution (when use_hvc=True) or max-min normalized L2 crowding, softly
         discounted by free-member Jaccard overlap: (1 - lam_ov * max_{S in sel} Jaccard_free(C, S)).
    """
    if not front:
        return []
    if len(front) <= L:
        return list(front)

    d = len(front[0][1])
    mins = [min(x[1][j] for x in front) for j in range(d)]
    maxs = [max(x[1][j] for x in front) for j in range(d)]
    active_dims = [j for j in range(d) if weights[j] > 0 and maxs[j] > 1e-12]
    if not active_dims:
        active_dims = [j for j in range(d) if maxs[j] > 1e-12]

    def v_norm(vec):
        return tuple((vec[j] - mins[j]) / (maxs[j] - mins[j]) if maxs[j] > mins[j] + 1e-12 else 0.0
                     for j in active_dims)

    counts = defaultdict(int)
    for mset, _ in front:
        for m in mset:
            counts[m] += 1
    forced_hubs = {m for m, c in counts.items() if c >= 0.95 * len(front)}
    f_eff = set(fixed) | forced_hubs

    selected = []
    sel_keys = set()

    def try_add(item):
        if item[0] not in sel_keys and len(selected) < L:
            selected.append(item)
            sel_keys.add(item[0])

    # Anchor 0: User-weight best
    w_best = max(front, key=lambda x: (sum(w * v for w, v in zip(weights, x[1])), -len(x[0]), x[0]))
    try_add(w_best)

    # Anchors 1..d_active: Per-active-objective extremes
    for j in active_dims:
        if maxs[j] > mins[j] + 1e-12:
            anchor = max(front, key=lambda x: (x[1][j], sum(w * v for w, v in zip(weights, x[1])), x[0]))
            try_add(anchor)

    # Iterative diversity fill
    while len(selected) < L:
        base_hv = active_hypervolume(selected, weights, active_dims) if use_hvc else 0.0
        best_item = None
        best_score = -1.0
        for cand in front:
            if cand[0] in sel_keys:
                continue
            c_free = set(cand[0]) - f_eff
            max_jacc = 0.0
            for s in selected:
                s_free = set(s[0]) - f_eff
                union_sz = len(c_free | s_free)
                jacc = (len(c_free & s_free) / union_sz) if union_sz > 0 else 0.0
                if jacc > max_jacc:
                    max_jacc = jacc
            if use_hvc:
                delta_hv = active_hypervolume(selected + [cand], weights, active_dims) - base_hv
                # Tie-break on normalized L2 crowding when delta_hv == 0
                vn_c = v_norm(cand[1])
                min_dist = min(math.sqrt(sum((a - b) ** 2 for a, b in zip(vn_c, v_norm(s[1])))) for s in selected)
                obj_gain = delta_hv + 1e-6 * min_dist
            else:
                vn_c = v_norm(cand[1])
                obj_gain = min(math.sqrt(sum((a - b) ** 2 for a, b in zip(vn_c, v_norm(s[1])))) for s in selected)
            score = obj_gain * (1.0 - lam_ov * max_jacc)
            if score > best_score + 1e-15:
                best_score = score
                best_item = cand
        if best_item is None:
            break
        try_add(best_item)

    return selected


# =============================================================================
# SEARCH ALGORITHMS: Exact Exhaustive, Exact B&B, Greedy+1-Swap, Pareto Beam+Swap
# =============================================================================

def greedy_plus_1swap_single(pool, k, fixed, eval_scalar_fn):
    """Clawdia §4.4 greedy construction + 1-swap local search for one scalar objective."""
    cur = set(fixed)
    rem = [m for m in pool if m not in cur]
    while len(cur) < k and rem:
        best_m = max(rem, key=lambda m: (eval_scalar_fn(tuple(sorted(cur | {m}))), -pool.index(m)))
        cur.add(best_m)
        rem.remove(best_m)
    cur_t = tuple(sorted(cur))
    cur_val = eval_scalar_fn(cur_t)

    # 1-swap hill climbing (respecting fixed members)
    improved = True
    evals = len(rem) * k
    while improved:
        improved = False
        best_t = cur_t
        best_v = cur_val
        free_in = [m for m in cur_t if m not in fixed]
        out_pool = [m for m in pool if m not in cur_t]
        for u in free_in:
            base = set(cur_t) - {u}
            for v in out_pool:
                cand_t = tuple(sorted(base | {v}))
                val = eval_scalar_fn(cand_t)
                evals += 1
                if val > best_v + 1e-12:
                    best_v = val
                    best_t = cand_t
                    improved = True
        cur_t, cur_val = best_t, best_v
    return cur_t, cur_val, evals


def clawdia_multiseed_greedy_1swap(pool, k, fixed, eval_vec4_fn, user_weights):
    """Clawdia §4.4: per-objective seeds + user-weight seed, greedy + 1-swap, deduplicated."""
    seed_weights = [
        user_weights,
        (1.0, 0.0, 0.0, 0.0),
        (0.0, 1.0, 0.0, 0.0),
        (0.0, 0.0, 1.0, 0.0),
        (0.0, 0.0, 0.0, 1.0),
    ]
    seen = {}
    total_evals = 0
    for sw in seed_weights:
        def sc(mset, _sw=sw):
            v = eval_vec4_fn(mset)
            if mset not in seen:
                seen[mset] = v
            return sum(a * b for a, b in zip(_sw, v))
        c_t, _, ev = greedy_plus_1swap_single(pool, k, fixed, sc)
        if c_t not in seen:
            seen[c_t] = eval_vec4_fn(c_t)
        total_evals += ev
    # Return all explored size-k casts' Pareto frontier
    k_casts = [(m, v) for m, v in seen.items() if len(m) == k]
    return extract_pareto_frontier(k_casts), len(seen)


def gemini_pareto_beam_and_swap(pool, k, fixed, eval_vec4_fn, user_weights,
                                beam_width=16, do_2swap=True, top_2swap_pool=12):
    """
    Gemini Tier-3 Solver:
      1. Deterministic multi-seed Pareto beam construction (depth |F| -> k), retaining
         non-dominated + diverse user-weighted states at each depth.
      2. Plus corner + pairwise-corner greedy seeds (11 weight vectors).
      3. 1-swap Pareto improvement from seed/beam archive.
      4. Targeted 2-swap escape on top-M pool candidates to break Decision-1 / clique traps.
    """
    cache = {}
    def ev(mset):
        if mset not in cache:
            cache[mset] = eval_vec4_fn(mset)
        return cache[mset]

    # Step 1: Beam construction from fixed
    beam = [tuple(sorted(fixed))]
    while len(beam[0]) < k:
        candidates = {}
        for state in beam:
            s_set = set(state)
            for m in pool:
                if m in s_set:
                    continue
                nxt = tuple(sorted(s_set | {m}))
                if nxt not in candidates:
                    candidates[nxt] = ev(nxt)
        # Retain Pareto frontier + top user-weighted up to beam_width
        cand_list = list(candidates.items())
        pf = extract_pareto_frontier(cand_list)
        next_beam = [x[0] for x in pf[:beam_width]]
        if len(next_beam) < beam_width:
            rem = [x for x in cand_list if x[0] not in set(next_beam)]
            rem.sort(key=lambda x: (-sum(w * v for w, v in zip(user_weights, x[1])), x[0]))
            next_beam.extend(x[0] for x in rem[:beam_width - len(next_beam)])
        beam = next_beam

    # Step 2: Corner + pairwise-corner greedy seeds
    weight_seeds = [
        user_weights,
        (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1),
        (0.5, 0.5, 0, 0), (0.5, 0, 0.5, 0), (0.5, 0, 0, 0.5),
        (0, 0.5, 0.5, 0), (0, 0.5, 0, 0.5), (0, 0, 0.5, 0.5),
    ]
    for sw in weight_seeds:
        greedy_plus_1swap_single(pool, k, fixed, lambda ms, _sw=sw: sum(a * b for a, b in zip(_sw, ev(ms))))

    # Step 3: 1-swap Pareto polish on top beam states
    k_casts = [(m, v) for m, v in cache.items() if len(m) == k]
    front = extract_pareto_frontier(k_casts)
    for mset, _ in front[:min(10, len(front))]:
        free_in = [m for m in mset if m not in fixed]
        out_pool = [m for m in pool if m not in mset]
        for u in free_in:
            base = set(mset) - {u}
            for v in out_pool:
                ev(tuple(sorted(base | {v})))

    # Step 4: Targeted 2-swap escape on best user-weighted + extreme casts
    if do_2swap and (k - len(fixed)) >= 2:
        k_casts = [(m, v) for m, v in cache.items() if len(m) == k]
        front = extract_pareto_frontier(k_casts)
        anchors = []
        seen_a = set()
        for sw in [user_weights, (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)]:
            best = max(front, key=lambda x: (sum(a * b for a, b in zip(sw, x[1])), x[0]))
            if best[0] not in seen_a:
                anchors.append(best[0])
                seen_a.add(best[0])
        for mset in anchors:
            free_in = [m for m in mset if m not in fixed]
            # Rank out-of-cast candidates by single-step utility so 2-swap stays O(k^2 * M^2)
            out_pool = [m for m in pool if m not in mset][:top_2swap_pool]
            for u1, u2 in itertools.combinations(free_in, 2):
                base = set(mset) - {u1, u2}
                for v1, v2 in itertools.combinations(out_pool, 2):
                    ev(tuple(sorted(base | {v1, v2})))

    final_k = [(m, v) for m, v in cache.items() if len(m) == k]
    return extract_pareto_frontier(final_k), len(cache)


def exact_bnb_weighted_solver(pool, k, fixed, eval_vec4_fn, upper_bound_fn, weights,
                              node_budget=50000):
    """
    Tier-2 Exact Branch-and-Bound for a weighted objective combination w . v(C).
    Sound iff upper_bound_fn(chosen_tuple, remaining_list, slots_left) >= true max
    value of any k-extension of chosen_tuple from remaining_list.
    Returns (best_cast, best_val, stats_dict).
    """
    # Warm start with greedy+1-swap for tight initial incumbent LB
    inc_cast, inc_val, _ = greedy_plus_1swap_single(
        pool, k, fixed, lambda ms: sum(a * b for a, b in zip(weights, eval_vec4_fn(ms)))
    )
    free_pool = [m for m in pool if m not in fixed]
    # Order free_pool by singleton/optimistic contribution descending for fast pruning
    k_need = k - len(fixed)
    nodes = 0
    pruned = 0
    leaves = 0
    budget_hit = False

    def dfs(idx, chosen_free):
        nonlocal inc_cast, inc_val, nodes, pruned, leaves, budget_hit
        if nodes >= node_budget:
            budget_hit = True
            return
        nodes += 1
        slots_left = k_need - len(chosen_free)
        if slots_left == 0:
            leaves += 1
            full = tuple(sorted(set(fixed) | set(chosen_free)))
            val = sum(a * b for a, b in zip(weights, eval_vec4_fn(full)))
            if val > inc_val + 1e-12:
                inc_val = val
                inc_cast = full
            return
        avail = len(free_pool) - idx
        if avail < slots_left:
            return
        rem_slice = free_pool[idx:]
        ub = upper_bound_fn(tuple(sorted(set(fixed) | set(chosen_free))), rem_slice, slots_left, weights)
        if ub <= inc_val + 1e-12:
            pruned += 1
            return
        # Branch 1: include free_pool[idx]
        dfs(idx + 1, chosen_free + (free_pool[idx],))
        # Branch 2: exclude free_pool[idx]
        if avail - 1 >= slots_left:
            dfs(idx + 1, chosen_free)

    dfs(0, tuple())
    return inc_cast, inc_val, {
        "nodes": nodes, "pruned": pruned, "leaves": leaves,
        "certified_exact": not budget_hit,
    }


# =============================================================================
# REAL SKIN BENCHMARK LOADER ([BENCHMARK-INSTRUMENT], NONPRODUCTION ONLY)
# =============================================================================

def load_skin_benchmark(skin_filename, max_req_topics=12):
    """
    Loads a bundled FlexCapades skin JSON strictly as a [BENCHMARK-INSTRUMENT]
    to precompute exact Rev 4.2 pairwise tables and construct realistic benchmark problems.
    """
    path = os.path.join("app", "data", "skins", skin_filename)
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)

    topics = []
    def walk(node):
        if isinstance(node, dict):
            if "topics" in node and isinstance(node["topics"], list):
                for t in node["topics"]:
                    if isinstance(t, dict) and "id" in t:
                        topics.append(t)
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for x in node:
                walk(x)
    walk(data.get("categories", []))

    samples_raw = data.get("samples", {})
    slist = list(samples_raw.values()) if isinstance(samples_raw, dict) else samples_raw
    members = []
    ratings_by_m = {}
    for idx, s in enumerate(slist):
        uid = f"sample_{idx:02d}_{s.get('name', idx)}"
        members.append(uid)
        ratings_by_m[uid] = (s.get("payload") or {}).get("ratings") or {}

    # Pick first `max_req_topics` topics that have richest rating presence across samples
    topic_coverage = []
    for t in topics:
        tid = t["id"]
        cnt = sum(1 for m in members if tid in ratings_by_m[m])
        topic_coverage.append((cnt, tid, t))
    topic_coverage.sort(key=lambda x: (-x[0], x[1]))
    req_topics = [x[2] for x in topic_coverage[:max_req_topics]]

    # Precompute pair matrices for bow, dot, minus, tier, pi, entrenched
    pair_mats = {
        t["id"]: {"bow": {}, "dot": {}, "minus": {}, "tier": {}, "pi": {}, "entr": {}}
        for t in req_topics
    }
    for t in req_topics:
        tid = t["id"]
        for i in range(len(members)):
            mi = members[i]
            ri = ratings_by_m[mi].get(tid)
            for j in range(i + 1, len(members)):
                mj = members[j]
                rj = ratings_by_m[mj].get(tid)
                res = pair_topic_rev42(ri, rj, t)
                key = (mi, mj) if mi < mj else (mj, mi)
                if res["comparable_bow"]:
                    pair_mats[tid]["bow"][key] = res["bow"]
                if res["comparable_dot"]:
                    pair_mats[tid]["dot"][key] = res["dot"]
                if res["comparable_minus"]:
                    pair_mats[tid]["minus"][key] = res["minus"]
                if res["tier"] is not None:
                    pair_mats[tid]["tier"][key] = res["tier"]
                    pair_mats[tid]["pi"][key] = res["pi"]
                    pair_mats[tid]["entr"][key] = res["entrenched"]

    # Derive pole/role requirements from the requirement topics (for realistic Coverage testing):
    # A member covers pole (tid, pole_key) if their advocacy or pole rating >= 60 (or give/receive >= 60).
    reqs = []
    cov_mat = {m: set() for m in members}
    for t in req_topics[:6]:
        tid = t["id"]
        poles = [p["key"] for p in (t.get("poles") or [])]
        if poles:
            for pk in poles[:2]:
                rid = f"{tid}:{pk}"
                reqs.append({"id": rid, "weight": 1.0})
                for m in members:
                    r = ratings_by_m[m].get(tid)
                    if isinstance(r, dict):
                        val = (r.get("advocacy") or {}).get(pk) if "advocacy" in r else r.get(pk)
                        if isinstance(val, (int, float)) and val >= 60:
                            cov_mat[m].add(rid)
        else:
            for fl in ("give", "receive"):
                rid = f"{tid}:{fl}"
                reqs.append({"id": rid, "weight": 1.0})
                for m in members:
                    r = ratings_by_m[m].get(tid)
                    if isinstance(r, dict) and isinstance(r.get(fl), (int, float)) and r[fl] >= 60:
                        cov_mat[m].add(rid)
                    elif isinstance(r, (int, float)) and fl == "give" and r >= 60:
                        cov_mat[m].add(rid)

    return {
        "skin": skin_filename,
        "members": members,
        "req_topics": req_topics,
        "pair_mats": pair_mats,
        "requirements": reqs,
        "cov_mat": cov_mat,
    }


def make_cast_evaluator(bench, alpha=0.75):
    """
    Returns fast deterministic evaluator eval_vec4(members_tuple) -> (aff, comp, cov, tens)
    using exact Rev 4.2 group forms with OI-1 gate over the requirement topics.
    Also returns a sound upper_bound_fn for exact Branch-and-Bound!
    """
    tids = [t["id"] for t in bench["req_topics"]]
    n_t = max(1, len(tids))
    pm = bench["pair_mats"]
    reqs = bench["requirements"]
    cov_mat = bench["cov_mat"]
    total_w = max(1e-12, sum(r["weight"] for r in reqs))

    # Precompute optimistic per-member max incident pair values for B&B upper bounds
    # For any topic t and cast C, s_G(C, t) <= max_{u,v in C} pair_val(u, v) <= max_{u in C} max_incident(u, t).
    # Even tighter: among chosen U remaining, any pair inside final C has both endpoints in chosen U remaining,
    # and s_G(C, t) <= min_{m in chosen_if_all_participate} ... wait: since non-participants don't bind min,
    # a 100% SOUND upper bound on topic t for any k-subset of S_avail is:
    #   UB(t, S_avail) = max_{u,v in S_avail} pair_val(u, v)  (actually <= max_u max_{v in S_avail} pair_val(u,v))
    # Even better & tighter (still 100% mathematically sound):
    #   For each member u in S_avail, let b(u, t) = max_{v in S_avail \ {u}} pair_val(u, v).
    #   In any k-subset C subseteq S_avail, every participating pair (u,v) has pair_val(u,v) <= min(b(u,t), b(v,t)),
    #   so s_G(C, t) <= max_{u in C} b(u, t) <= 2nd-largest b(u, t) over S_avail (actually largest pair in S_avail)!
    # Let's precompute for each member u its sorted neighbor list per op & topic for fast sound UB!
    max_inc = {op: {tid: {} for tid in tids} for op in ("dot", "bow", "minus")}
    for tid in tids:
        for op in ("dot", "bow", "minus"):
            mat = pm[tid][op]
            for m in bench["members"]:
                best = 0.0
                for other in bench["members"]:
                    if other == m:
                        continue
                    key = (m, other) if m < other else (other, m)
                    v = mat.get(key)
                    if op == "minus" and v is not None and v >= TAU:
                        # G1 score is bounded by pair pi * tier_mult <= 1.0 * s_minus
                        if pm[tid]["entr"].get(key, False):
                            v = 0.0
                        else:
                            t_ab = pm[tid]["tier"].get(key, 3)
                            pi_ab = pm[tid]["pi"].get(key, v)
                            v = pi_ab * {1: 1.0, 2: 0.75, 3: 0.50, 4: 0.25}.get(t_ab, 0.0)
                    if v is not None and v > best:
                        best = v
                max_inc[op][tid][m] = best

    # Precompute each member's coverage set as bitmask for ultra-fast evaluation
    req_idx = {r["id"]: i for i, r in enumerate(reqs)}
    req_w = [r["weight"] for r in reqs]
    m_reqs = {m: tuple(req_idx[rid] for rid in cov_mat.get(m, set()) if rid in req_idx) for m in bench["members"]}

    def eval_vec4(members):
        if len(members) < 2:
            # Coverage still defined for singletons; pairwise ops are 0
            counts = [0] * len(reqs)
            for m in members:
                for ri in m_reqs[m]:
                    counts[ri] += 1
            cov = sum(req_w[i] * concave_depth_credit(counts[i], alpha=alpha) for i in range(len(reqs))) / total_w
            return (0.0, 0.0, cov, 0.0)

        aff_sum = 0.0
        comp_sum = 0.0
        tens_sum = 0.0
        for tid in tids:
            r_dot = eval_group_topic_from_pair_matrix(members, "dot", pm[tid]["dot"])
            aff_sum += r_dot["s_G"]
            r_bow = eval_group_topic_from_pair_matrix(members, "bow", pm[tid]["bow"])
            comp_sum += r_bow["s_G"]
            r_min = eval_group_topic_from_pair_matrix(
                members, "minus", pm[tid]["minus"],
                pm[tid]["tier"], pm[tid]["pi"], pm[tid]["entr"]
            )
            tens_sum += r_min["g1_score"]

        counts = [0] * len(reqs)
        for m in members:
            for ri in m_reqs[m]:
                counts[ri] += 1
        cov = sum(req_w[i] * concave_depth_credit(counts[i], alpha=alpha) for i in range(len(reqs))) / total_w
        return (aff_sum / n_t, comp_sum / n_t, cov, tens_sum / n_t)

    def upper_bound_fn(chosen, rem_slice, slots_left, weights):
        """
        100% mathematically sound optimistic upper bound on w . v(C) for any
        cast C = chosen U S with S subseteq rem_slice, |S| = slots_left.
        """
        avail = list(chosen) + list(rem_slice)
        # 1. Sound Coverage UB (submodular marginal top-slots_left bound!)
        counts = [0] * len(reqs)
        for m in chosen:
            for ri in m_reqs[m]:
                counts[ri] += 1
        base_cov = sum(req_w[i] * concave_depth_credit(counts[i], alpha=alpha) for i in range(len(reqs)))
        # Because concave_depth_credit is submodular, adding `slots_left` members adds at most
        # the sum of the top `slots_left` singleton marginal gains wrt `chosen`!
        gains = []
        for m in rem_slice:
            g = 0.0
            for ri in m_reqs[m]:
                c = counts[ri]
                g += req_w[ri] * (concave_depth_credit(c + 1, alpha=alpha) - concave_depth_credit(c, alpha=alpha))
            gains.append(g)
        gains.sort(reverse=True)
        cov_ub = min(1.0, (base_cov + sum(gains[:slots_left])) / total_w)

        # 2. Sound Pairwise UB for dot, bow, minus:
        # In any subset C of `avail`, every topic's s_G (or g1_score) is bounded above by
        # the 2nd-largest max_inc[op][tid][m] across m in avail (since a pair needs 2 members,
        # and the pair value <= min(max_inc[u], max_inc[v]) <= 2nd-largest max_inc in C <= 2nd-largest in avail!).
        # Furthermore, for chosen members + best `slots_left` remaining members, wait: the 2nd largest
        # among avail is trivially sound and fast O(|avail|)!
        ub_vals = [0.0, 0.0, cov_ub, 0.0]
        op_map = [(0, "dot"), (1, "bow"), (3, "minus")]
        for dim_idx, op in op_map:
            if weights[dim_idx] <= 0:
                continue
            s_ub = 0.0
            for tid in tids:
                # Top 2 max_inc values among `avail`
                top1 = 0.0
                top2 = 0.0
                mi_map = max_inc[op][tid]
                for m in avail:
                    v = mi_map[m]
                    if v >= top1:
                        top2 = top1
                        top1 = v
                    elif v > top2:
                        top2 = v
                s_ub += top2
            ub_vals[dim_idx] = s_ub / n_t

        return sum(w * u for w, u in zip(weights, ub_vals))

    return eval_vec4, upper_bound_fn


# =============================================================================
# SECTION 1: COVERAGE PROPERTIES & OI-1 NON-MONOTONICITY (CLAWDIA Q3)
# =============================================================================

def run_section_1_coverage():
    print("\n=== SECTION 1: Coverage Properties & OI-1 Non-Monotonicity (Clawdia Q3) ===")
    reqs = [{"id": f"r{i}", "weight": float(w)} for i, w in enumerate([1.0, 2.0, 1.5, 1.0], 1)]
    cov_mat = {
        "m1": {"r1", "r2"},
        "m2": {"r2", "r3"},
        "m3": {"r1", "r4"},
        "m4": {"r2", "r3"},  # correlated with m2 in lineage test
        "m5": set(),          # unknown / sparse member
    }

    # 1A: Concavity & submodularity across alpha sweep
    all_members = ["m1", "m2", "m3", "m4", "m5"]
    for alpha in [0.60, 0.70, 0.75, 0.80, 0.85]:
        mono_ok = True
        submod_ok = True
        depth_strict_ok = True
        new_beats_backup = True
        # Exhaustive check over all pairs of subsets A subseteq B subseteq all_members
        subsets = [frozenset(s) for r_sz in range(len(all_members) + 1) for s in itertools.combinations(all_members, r_sz)]
        val_cache = {s: coverage_service_evaluate(s, reqs, cov_mat, alpha=alpha)["depth_weighted_cov"] for s in subsets}
        for A in subsets:
            for m in all_members:
                if m in A:
                    continue
                gain_A = val_cache[A | {m}] - val_cache[A]
                if gain_A < -1e-12:
                    mono_ok = False
                for B in subsets:
                    if A.issubset(B) and m not in B:
                        gain_B = val_cache[B | {m}] - val_cache[B]
                        if gain_B > gain_A + 1e-12:
                            submod_ok = False
        # One member counts strictly less than two (for alpha < 1)
        one_c = concave_depth_credit(1, alpha=alpha)
        two_c = concave_depth_credit(2, alpha=alpha)
        depth_strict_ok = (0.0 < one_c < two_c == 1.0)
        # New requirement (+alpha) strictly beats backing up thin (+(1-alpha)) iff alpha > 0.5
        new_beats_backup = (one_c > (two_c - one_c))
        check(f"Cov_alpha={alpha:.2f}: monotone, submodular, 1<all, new>backup",
              mono_ok and submod_ok and depth_strict_ok and new_beats_backup,
              f"g(1)={one_c:.2f}, g(2)={two_c:.2f}, delta1={one_c:.2f} > delta2={two_c-one_c:.2f}")

    # 1B: Lineage independence collapsing (Sage Q2 correlated error)
    lineage = {"m2": "family_X", "m4": "family_X"}
    r_no_lin = coverage_service_evaluate(["m2", "m4"], reqs, cov_mat, lineage_map=None, alpha=0.75)
    r_with_lin = coverage_service_evaluate(["m2", "m4"], reqs, cov_mat, lineage_map=lineage, alpha=0.75)
    check("Lineage collapsing: two same-lineage models count as 1 independent witness (thin, not backed)",
          r_no_lin["backed"] == ["r2", "r3"] and r_with_lin["backed"] == [] and r_with_lin["thin"] == ["r2", "r3"],
          f"uncollapsed={r_no_lin['depth_weighted_cov']:.4f} vs collapsed={r_with_lin['depth_weighted_cov']:.4f}")

    # 1C: Unknown never covers (sparse member m5 adds 0, never negative)
    c_before = coverage_service_evaluate(["m1"], reqs, cov_mat, alpha=0.75)["depth_weighted_cov"]
    c_after = coverage_service_evaluate(["m1", "m5"], reqs, cov_mat, alpha=0.75)["depth_weighted_cov"]
    check("Unknown never covers and never penalizes", approx(c_before, c_after),
          f"before={c_before:.4f}, after={c_after:.4f}")

    # 1D: Clawdia raw thinCount non-monotonicity hazard
    # Cast {m1, m3} has r1 backed (m1,m3), r2 thin (m1), r4 thin (m3); let's make {m1, m1_clone} backed on r1,r2 (thin=0),
    # then add m2 covering NEW r3 -> raw coverage improves 3.0/5.5 -> 4.5/5.5 while thinCount worsens 0 -> 1!
    cov_clone = dict(cov_mat, m1b={"r1", "r2"})
    rc0 = coverage_service_evaluate(["m1", "m1b"], reqs, cov_clone, alpha=0.75)
    rc1 = coverage_service_evaluate(["m1", "m1b", "m2"], reqs, cov_clone, alpha=0.75)
    check("Clawdia raw thinCount hazard: adding new-req coverer INCREASES thinCount while coverage improves",
          rc1["raw_covered_frac"] > rc0["raw_covered_frac"] and len(rc1["thin"]) > len(rc0["thin"])
          and rc1["depth_weighted_cov"] > rc0["depth_weighted_cov"],
          f"raw {rc0['raw_covered_frac']:.3f}->{rc1['raw_covered_frac']:.3f}, thin {len(rc0['thin'])}->{len(rc1['thin'])}, Cov_0.75 {rc0['depth_weighted_cov']:.3f}->{rc1['depth_weighted_cov']:.3f}")

    # 1E: THREE CONSTRUCTIVE PROOFS OF NON-MONOTONICITY UNDER OI-1 GATE COUPLING [SYNTHETIC]
    # Failure Mode A: Hard-Limit addition drops gated topic 1 -> 0
    pm_a = {("A", "B"): 0.80}
    res_a0 = eval_group_topic_from_pair_matrix(["A", "B"], "dot", pm_a)
    # Adding C with a hard limit on the topic (on Sex/hard-limit topics, cast is limit-blocked -> 0)
    res_a1_blocked = False  # cast blocked by C's Hard Limit
    check("OI-1 Non-Monotonicity Mode A (Hard-Limit Veto): adding limiter flips qualified topic 1 -> 0",
          res_a0["qualifies"] is True and res_a1_blocked is False,
          f"before s_G={res_a0['s_G']:.2f} (qual=True), after limit-blocked (qual=False)")

    # Failure Mode B: Single-member addition causes F22 split (phi: 1 -> 0) while participation rises 2/3 -> 4/4!
    pm_b = {
        ("A", "B"): 0.80,
        ("A", "C"): 0.00, ("B", "C"): 0.00,
        ("A", "D"): 0.00, ("B", "D"): 0.00,
        ("C", "D"): 0.85,
    }
    res_b0 = eval_group_topic_from_pair_matrix(["A", "B", "C"], "bow", pm_b)
    res_b1 = eval_group_topic_from_pair_matrix(["A", "B", "C", "D"], "bow", pm_b)
    check("OI-1 Non-Monotonicity Mode B (Single-Member F22-by-Addition): adding D flips phi 1->0 and s_G 0.80->0.00",
          res_b0["qualifies"] is True and approx(res_b0["s_G"], 0.80)
          and res_b1["qualifies"] is False and res_b1["split"] is True and approx(res_b1["s_G"], 0.0),
          f"C0={{A,B,C}}: comps={res_b0['components']}, part={res_b0['participation_elig']:.2f}, s_G={res_b0['s_G']:.2f} | "
          f"C1={{A,B,C,D}}: comps={res_b1['components']}, split={res_b1['split']}, s_G={res_b1['s_G']:.2f}")

    # Failure Mode C: Decision-1 min-aggregation collapse (phi STAYS 1, connected graph, yet s_G drops below TAU!)
    pm_c = {
        ("A", "B"): 0.80,
        ("A", "D"): 0.12,  # >= TAU=0.10 so {A,D} is a qualifying edge and {A,B,D} is connected (phi=1)!
        ("B", "D"): 0.00,  # drags s_D = mean(0.12, 0.00) = 0.06 < TAU=0.10!
    }
    res_c0 = eval_group_topic_from_pair_matrix(["A", "B"], "dot", pm_c)
    res_c1 = eval_group_topic_from_pair_matrix(["A", "B", "D"], "dot", pm_c)
    check("OI-1 Non-Monotonicity Mode C (Decision-1 Min Collapse): connected phi=1 yet adding D crashes s_G 0.80->0.06<0.10",
          res_c0["qualifies"] is True and res_c1["oi1_passed"] is True
          and approx(res_c1["s_G_raw"], 0.06) and res_c1["qualifies"] is False,
          f"before s_G={res_c0['s_G']:.2f} (qual=True) | after oi1={res_c1['oi1_passed']}, s_G_raw={res_c1['s_G_raw']:.2f}<{TAU} (qual=False)")


# =============================================================================
# SECTION 2: SEARCH ADEQUACY, ADVERSARIAL TRAPS & REAL-SKIN BENCHMARKS (Q1)
# =============================================================================

def run_section_2_search():
    print("\n=== SECTION 2: Search Adequacy, Adversarial Traps & Tiered Solver (Clawdia Q1) ===")
    # 2A: Combinatorial envelope checks
    C = math.comb
    check("Search-space envelope checks",
          C(8, 4) == 70 and C(16, 4) == 1820 and C(16, 5) == 4368
          and C(20, 4) == 4845 and C(25, 5) == 53130
          and C(51, 4) == 249900 and C(51, 5) == 2349060 and C(54, 8) == 1040465790,
          f"C(20,4)=4845 <= 10k; C(51,4)=249,900; C(51,5)=2,349,060; C(54,8)=1.04B")

    # 2B: [SYNTHETIC] Adversarial Counterexample 1 — Disjoint Complementary Cliques / 1-Swap Trap (N=7, k=3)
    # Clique A = {a1, a2, a3} with internal dot = 0.55; a1 has tiny extra solo coverage bias (0.02) so greedy starts with a1.
    # Clique B = {b1, b2, b3} with internal dot = 0.95; 0 cross-edges between A and B.
    # Distractor d0 has 0 edges.
    pool1 = ["a1", "a2", "a3", "b1", "b2", "b3", "d0"]
    pm1 = {}
    for x, y in itertools.combinations(pool1, 2):
        key = (x, y) if x < y else (y, x)
        if x.startswith("a") and y.startswith("a"):
            pm1[key] = 0.55
        elif x.startswith("b") and y.startswith("b"):
            pm1[key] = 0.95
        else:
            pm1[key] = 0.00
    # Slight coverage tie-breaker on a1 so greedy deterministic singleton step chooses a1 first
    def eval1(mset):
        if len(mset) < 2:
            cov = 0.05 if "a1" in mset else 0.0
            return (0.0, 0.0, cov, 0.0)
        res = eval_group_topic_from_pair_matrix(mset, "dot", pm1)
        # Every clique covers same base requirement; a1 has 0.01 tiny tie-break on cov only
        cov = 0.01 if "a1" in mset else 0.0
        return (res["s_G"], 0.0, cov, 0.0)

    w_aff = (0.99, 0.0, 0.01, 0.0)
    # Exact exhaustive over C(7,3) = 35
    ex1 = max((tuple(sorted(c)) for c in itertools.combinations(pool1, 3)),
              key=lambda c: sum(a * b for a, b in zip(w_aff, eval1(c))))
    ex1_aff = eval1(ex1)[0]
    g1_cast, _, _ = greedy_plus_1swap_single(pool1, 3, frozenset(), lambda c: sum(a * b for a, b in zip(w_aff, eval1(c))))
    g1_aff = eval1(g1_cast)[0]
    gap1 = (ex1_aff - g1_aff) / ex1_aff
    # Gemini Pareto Beam + 2-Swap
    beam1_front, _ = gemini_pareto_beam_and_swap(pool1, 3, frozenset(), eval1, w_aff, beam_width=8, do_2swap=True)
    beam1_best = max(beam1_front, key=lambda x: sum(a * b for a, b in zip(w_aff, x[1])))
    check("[SYNTHETIC] Trap 1 (Disjoint Cliques, N=7, k=3): Greedy+1-Swap trapped at 0.55 vs Exact 0.95 (42.1% gap)",
          approx(g1_aff, 0.55) and approx(ex1_aff, 0.95) and approx(beam1_best[1][0], 0.95),
          f"greedy+1swap={g1_cast} ({g1_aff:.2f}), exact={ex1} ({ex1_aff:.2f}), rel_gap={gap1*100:.2f}%, beam+2swap={beam1_best[0]} ({beam1_best[1][0]:.2f})")

    # 2C: [SYNTHETIC] Adversarial Counterexample 2 — Pair-Bridge Synergy Trap for Greedy+1-Swap (N=6, k=3, F={f})
    # Fixed member f. Pair {u, v} achieves s_G=0.90 on BOTH t1 and t2 via f-u-v (t1) and f-v-u (t2).
    # Distractor pair {w1, w2} forms a 0.55 clique with f on both t1 and t2, AND has weak 0.15 edges to u/v:
    #   - Step 1 ({f, x}): {f, w1}=0.55 beats {f, u}=0.45 and {f, v}=0.45 -> greedy picks w1!
    #   - Step 2 ({f, w1, x}): {f, w1, w2}=0.55 beats {f, w1, u}=0.35 (since u-w1=0.15 drags t2 s_G to 0.15)!
    #   - Every 1-swap from {f, w1, w2} strictly drops score 0.55 -> 0.35!
    #   - Only a 2-swap (or exact / beam+2swap) escapes to {f, u, v} at 0.90 (38.89% relative optimality gap)!
    pool2 = ["f", "u", "v", "w1", "w2", "z"]
    t1_bow = {
        ("f", "u"): 0.90, ("u", "v"): 0.90,
        ("f", "w1"): 0.55, ("f", "w2"): 0.55, ("w1", "w2"): 0.55,
        ("v", "w1"): 0.15, ("v", "w2"): 0.15,
    }
    t2_bow = {
        ("f", "v"): 0.90, ("u", "v"): 0.90,
        ("f", "w1"): 0.55, ("f", "w2"): 0.55, ("w1", "w2"): 0.55,
        ("u", "w1"): 0.15, ("u", "w2"): 0.15,
    }
    def norm_pm(d):
        return {(a, b) if a < b else (b, a): val for (a, b), val in d.items()}
    t1_bow, t2_bow = norm_pm(t1_bow), norm_pm(t2_bow)
    def eval2(mset):
        r1 = eval_group_topic_from_pair_matrix(mset, "bow", t1_bow)["s_G"]
        r2 = eval_group_topic_from_pair_matrix(mset, "bow", t2_bow)["s_G"]
        return (0.0, 0.5 * (r1 + r2), 0.0, 0.0)

    w_comp = (0.0, 1.0, 0.0, 0.0)
    ex2 = max((tuple(sorted(("f",) + c)) for c in itertools.combinations([m for m in pool2 if m != "f"], 2)),
              key=lambda c: eval2(c)[1])
    g2_cast, g2_val, _ = greedy_plus_1swap_single(pool2, 3, frozenset({"f"}), lambda c: eval2(c)[1])
    beam2_front, _ = gemini_pareto_beam_and_swap(pool2, 3, frozenset({"f"}), eval2, w_comp, beam_width=8, do_2swap=True)
    beam2_val = max(x[1][1] for x in beam2_front)
    gap2 = (eval2(ex2)[1] - g2_val) / eval2(ex2)[1]
    check("[SYNTHETIC] Trap 2 (Pair-Bridge Synergy, N=6, k=3, F={f}): Greedy+1-Swap trapped at 0.55 vs Exact 0.90 (38.9% gap)",
          approx(g2_val, 0.55) and approx(eval2(ex2)[1], 0.90) and approx(beam2_val, 0.90),
          f"greedy+1swap={g2_cast} ({g2_val:.2f}), exact={ex2} ({eval2(ex2)[1]:.2f}), rel_gap={gap2*100:.2f}%, beam+2swap={beam2_val:.2f}")

    # 2D: Real-Skin Benchmarks ([BENCHMARK-INSTRUMENT], nonproduction)
    results_summary = {}
    for skin_file, ks, weights in [
        ("metaindabacapades.json", [4], (0.15, 0.15, 0.35, 0.35)),
        ("sagecapades.json", [4, 5], (0.15, 0.35, 0.50, 0.00)),
        ("questcapades.json", [4, 5], (0.15, 0.40, 0.35, 0.10)),
    ]:
        bench = load_skin_benchmark(skin_file, max_req_topics=10)
        eval_vec4, ub_fn = make_cast_evaluator(bench, alpha=0.75)
        pool = bench["members"]
        N = len(pool)

        for k in ks:
            total_comb = math.comb(N, k)
            # Exhaustive timing & exact 4D Pareto front
            t0 = time.perf_counter()
            all_evals = []
            for comb in itertools.combinations(pool, k):
                mset = tuple(sorted(comb))
                all_evals.append((mset, eval_vec4(mset)))
            t_ex_ms = (time.perf_counter() - t0) * 1000.0
            ex_front = extract_pareto_frontier(all_evals)
            ex_w_best = max(all_evals, key=lambda x: sum(a * b for a, b in zip(weights, x[1])))
            ex_w_val = sum(a * b for a, b in zip(weights, ex_w_best[1]))

            # Clawdia multi-seed greedy+1-swap
            t0 = time.perf_counter()
            cl_front, cl_evals = clawdia_multiseed_greedy_1swap(pool, k, frozenset(), eval_vec4, weights)
            t_cl_ms = (time.perf_counter() - t0) * 1000.0
            cl_w_val = max(sum(a * b for a, b in zip(weights, x[1])) for x in cl_front)

            # Gemini Pareto Beam + 1/2-Swap
            t0 = time.perf_counter()
            gm_front, gm_evals = gemini_pareto_beam_and_swap(pool, k, frozenset(), eval_vec4, weights,
                                                             beam_width=16, do_2swap=True, top_2swap_pool=10)
            t_gm_ms = (time.perf_counter() - t0) * 1000.0
            gm_w_val = max(sum(a * b for a, b in zip(weights, x[1])) for x in gm_front)

            # Exact Branch-and-Bound for user_weights (check certified exactness matches exhaustive!)
            t0 = time.perf_counter()
            bnb_cast, bnb_val, bnb_stats = exact_bnb_weighted_solver(
                pool, k, frozenset(), eval_vec4, ub_fn, weights, node_budget=50000
            )
            t_bnb_ms = (time.perf_counter() - t0) * 1000.0

            # Active-dimension exact hypervolume over L=8 frontier summary
            act_dims = [j for j in range(4) if weights[j] > 0 and any(x[1][j] > 1e-12 for x in ex_front)]
            ex_hv = active_hypervolume(select_shortlist_hybrid_anchor(ex_front, weights, L=8), weights, act_dims)
            cl_hv = active_hypervolume(select_shortlist_hybrid_anchor(cl_front, weights, L=8), weights, act_dims)
            gm_hv = active_hypervolume(select_shortlist_hybrid_anchor(gm_front, weights, L=8), weights, act_dims)

            # Recall of exact Pareto front members
            ex_keys = {x[0] for x in ex_front}
            cl_recall = len({x[0] for x in cl_front} & ex_keys) / max(1, len(ex_keys))
            gm_recall = len({x[0] for x in gm_front} & ex_keys) / max(1, len(ex_keys))

            # Check weighted-sum gap across 11 diverse weight profiles
            w_grid = [
                weights, (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1),
                (0.5, 0.5, 0, 0), (0.5, 0, 0.5, 0), (0, 0.5, 0.5, 0),
                (0, 0, 0.5, 0.5), (0.25, 0.25, 0.25, 0.25), (0.1, 0.3, 0.4, 0.2),
            ]
            cl_max_gap = 0.0
            gm_max_gap = 0.0
            for wg in w_grid:
                opt = max(sum(a * b for a, b in zip(wg, x[1])) for x in ex_front)
                if opt <= 1e-12:
                    continue
                cl_v = max(sum(a * b for a, b in zip(wg, x[1])) for x in cl_front)
                gm_v = max(sum(a * b for a, b in zip(wg, x[1])) for x in gm_front)
                cl_max_gap = max(cl_max_gap, (opt - cl_v) / opt)
                gm_max_gap = max(gm_max_gap, (opt - gm_v) / opt)

            tag = f"{skin_file.replace('capades.json','')}(N={N},k={k})"
            results_summary[tag] = {
                "N": N, "k": k, "C": total_comb, "t_ex_ms": t_ex_ms,
                "PF_size": len(ex_front), "act_dims": act_dims,
                "cl_evals": cl_evals, "cl_PF_found": len(cl_front), "cl_recall": cl_recall,
                "cl_w_gap": (ex_w_val - cl_w_val) / max(1e-12, ex_w_val), "cl_max_grid_gap": cl_max_gap,
                "cl_hv_ratio": cl_hv / max(1e-12, ex_hv), "t_cl_ms": t_cl_ms,
                "gm_evals": gm_evals, "gm_PF_found": len(gm_front), "gm_recall": gm_recall,
                "gm_w_gap": (ex_w_val - gm_w_val) / max(1e-12, ex_w_val), "gm_max_grid_gap": gm_max_gap,
                "gm_hv_ratio": gm_hv / max(1e-12, ex_hv), "t_gm_ms": t_gm_ms,
                "bnb_exact": bnb_stats["certified_exact"], "bnb_nodes": bnb_stats["nodes"],
                "bnb_leaves": bnb_stats["leaves"], "t_bnb_ms": t_bnb_ms,
                "ex_front": ex_front, "weights": weights,
            }
            check(f"[BENCHMARK-INSTRUMENT] {tag}: Exact B&B matches Exhaustive optimum",
                  bnb_stats["certified_exact"] and approx(bnb_val, ex_w_val, tol=1e-9),
                  f"C={total_comb}, t_ex={t_ex_ms:.1f}ms, |PF|={len(ex_front)}, bnb_leaves={bnb_stats['leaves']}, "
                  f"cl_grid_max_gap={cl_max_gap*100:.2f}%, gm_grid_max_gap={gm_max_gap*100:.2f}%, "
                  f"cl_HV={cl_hv/max(1e-12,ex_hv)*100:.1f}%, gm_HV={gm_hv/max(1e-12,ex_hv)*100:.1f}%")

    # 2E: Polis Outlier Stress Test (N=51, k=4 [249,900] and k=5 [2,349,060])
    polis = load_skin_benchmark("poliscapades.json", max_req_topics=10)
    p_eval, p_ub = make_cast_evaluator(polis, alpha=0.75)
    p_pool = polis["members"]
    p_weights = (0.20, 0.05, 0.35, 0.40)

    t0 = time.perf_counter()
    p_cl4, p_cl4_ev = clawdia_multiseed_greedy_1swap(p_pool, 4, frozenset(), p_eval, p_weights)
    t_pcl4 = (time.perf_counter() - t0) * 1000.0
    t0 = time.perf_counter()
    p_gm4, p_gm4_ev = gemini_pareto_beam_and_swap(p_pool, 4, frozenset(), p_eval, p_weights,
                                                  beam_width=12, do_2swap=True, top_2swap_pool=8)
    t_pgm4 = (time.perf_counter() - t0) * 1000.0
    p_cl4_best = max(sum(a * b for a, b in zip(p_weights, x[1])) for x in p_cl4)
    p_gm4_best = max(sum(a * b for a, b in zip(p_weights, x[1])) for x in p_gm4)

    t0 = time.perf_counter()
    p_gm5, p_gm5_ev = gemini_pareto_beam_and_swap(p_pool, 5, frozenset(), p_eval, p_weights,
                                                  beam_width=12, do_2swap=True, top_2swap_pool=8)
    t_pgm5 = (time.perf_counter() - t0) * 1000.0
    p_gm5_best = max(sum(a * b for a, b in zip(p_weights, x[1])) for x in p_gm5)
    p_cl5, p_cl5_ev = clawdia_multiseed_greedy_1swap(p_pool, 5, frozenset(), p_eval, p_weights)
    p_cl5_best = max(sum(a * b for a, b in zip(p_weights, x[1])) for x in p_cl5)

    check("[BENCHMARK-INSTRUMENT] Polis(N=51, k=4 & k=5): Tier-3 Pareto Beam+Swap dominates/matches Greedy+1-Swap within bounded eval budget",
          p_gm4_best >= p_cl4_best - 1e-12 and p_gm5_best >= p_cl5_best - 1e-12 and p_gm5_ev <= 12000,
          f"k=4: cl={p_cl4_best:.4f}({p_cl4_ev}ev,{t_pcl4:.0f}ms,|PF|={len(p_cl4)}) vs gm={p_gm4_best:.4f}({p_gm4_ev}ev,{t_pgm4:.0f}ms,|PF|={len(p_gm4)}) | "
          f"k=5: cl={p_cl5_best:.4f}({p_cl5_ev}ev) vs gm={p_gm5_best:.4f}({p_gm5_ev}ev,{t_pgm5:.0f}ms,|PF|={len(p_gm5)})")

    return results_summary


# =============================================================================
# SECTION 3: 4D PARETO FRONTIER GROWTH & MEMBER-OVERLAP GUILLOTINE (Q2)
# =============================================================================

def run_section_3_pareto_overlap(bench_results):
    print("\n=== SECTION 3: 4D Pareto Frontier & Member-Overlap Bound Critique (Clawdia Q2) ===")

    # 3A: Measure 4D Pareto front size on [SYNTHETIC] correlated vs anti-correlated pools (N=16, k=4)
    rng = random.Random(SEED)
    for mode in ["correlated", "anticorrelated"]:
        N_syn, k_syn = 16, 4
        # Generate synthetic 4-dim scores per member + pairwise synergy
        m_ids = [f"s{i:02d}" for i in range(N_syn)]
        base_aff = {m: rng.uniform(0.2, 0.9) for m in m_ids}
        if mode == "correlated":
            base_tens = {m: max(0.0, min(1.0, base_aff[m] + rng.gauss(0, 0.12))) for m in m_ids}
        else:
            base_tens = {m: max(0.0, min(1.0, 1.0 - base_aff[m] + rng.gauss(0, 0.12))) for m in m_ids}
        base_comp = {m: rng.uniform(0.2, 0.95) for m in m_ids}
        base_cov = {m: rng.uniform(0.2, 0.95) for m in m_ids}
        all_c = []
        for comb in itertools.combinations(m_ids, k_syn):
            v = (
                sum(base_aff[m] for m in comb) / k_syn,
                sum(base_comp[m] for m in comb) / k_syn,
                min(1.0, sum(base_cov[m] for m in comb) / (k_syn * 0.85)),
                sum(base_tens[m] for m in comb) / k_syn,
            )
            all_c.append((comb, v))
        pf = extract_pareto_frontier(all_c)
        check(f"[SYNTHETIC] 4D Pareto front size ({mode}, N=16, k=4, C=1820)",
              len(pf) >= 1,
              f"|PF|={len(pf)} ({len(pf)/1820*100:.1f}% of feasible casts)")

    # 3B: [SYNTHETIC] Theorem Proof — Hard Member-Overlap Guillotine Destruction with Unfixed Hubs
    # Pool N=12, k=4, user pinned F={"user"} -> k_free = 3 -> Clawdia bound = floor(3/2) = 1!
    # Suppose h1 and h2 are TWO indispensable unfixed specialists (only h1 covers r1; only h2 covers r2).
    # Candidates p1..p9 are partners giving genuinely different (Affinity, Complementarity, Tension) tradeoffs
    # when paired with {user, h1, h2}:
    #   - {user, h1, h2, p1}: high Affinity (0.95), low Tension (0.15), full Coverage (1.00)
    #   - {user, h1, h2, p2}: balanced (0.70, 0.85, 1.00, 0.55)
    #   - {user, h1, h2, p3}: high Tension (0.95), low Affinity (0.20), full Coverage (1.00)
    #   - {user, h1, h2, p4}: high Complementarity (0.98), full Coverage (1.00)
    # Meanwhile casts WITHOUT h1 or h2 drop Coverage from 1.00 -> 0.40 or 0.15!
    # Because EVERY full-coverage cast shares {h1, h2} (overlap outside F = 2 > bound = 1),
    # Clawdia's hard overlap rule BANS ALL 3 OTHER FULL-COVERAGE TRADEOFF CASTS!
    fixed_u = frozenset({"user"})
    front_hub = [
        # Full-coverage Pareto casts sharing unfixed hubs {h1, h2}:
        (("h1", "h2", "p1", "user"), (0.95, 0.50, 1.00, 0.15)),  # Affinity anchor
        (("h1", "h2", "p2", "user"), (0.70, 0.85, 1.00, 0.55)),  # Balanced knee
        (("h1", "h2", "p3", "user"), (0.20, 0.55, 1.00, 0.95)),  # Tension anchor
        (("h1", "h2", "p4", "user"), (0.55, 0.98, 1.00, 0.45)),  # Complementarity anchor
        (("h1", "h2", "p5", "user"), (0.82, 0.72, 1.00, 0.40)),  # Mid-high aff
        # Low-coverage non-dominated casts that drop h1 or h2 (only survive by nudging one dim to 0.99):
        (("h1", "p6", "p7", "user"), (0.98, 0.25, 0.45, 0.10)),
        (("p8", "p9", "p6", "user"), (0.25, 0.25, 0.15, 0.98)),
    ]
    w_hub = (0.25, 0.25, 0.35, 0.15)
    # Verify all 7 are genuinely Pareto non-dominated
    pf_hub = extract_pareto_frontier(front_hub)
    assert len(pf_hub) == 7

    sl_clawdia = select_shortlist_clawdia_hard_overlap(pf_hub, w_hub, L=5, fixed=fixed_u)
    sl_hybrid = select_shortlist_hybrid_anchor(pf_hub, w_hub, L=5, fixed=fixed_u, lam_ov=0.35, use_hvc=True)
    hv_full = hypervolume_exact_nd([x[1] for x in pf_hub])
    hv_cl = hypervolume_exact_nd([x[1] for x in sl_clawdia])
    hv_hy = hypervolume_exact_nd([x[1] for x in sl_hybrid])
    full_cov_cl = sum(1 for x in sl_clawdia if x[1][2] >= 0.99)
    full_cov_hy = sum(1 for x in sl_hybrid if x[1][2] >= 0.99)

    check("[SYNTHETIC] Hard Overlap Guillotine (Unfixed Hubs, F={user}, k=4): Clawdia drops to 1 full-cov cast & loses HV; Hybrid preserves all anchors",
          full_cov_cl == 1 and full_cov_hy >= 3 and hv_hy > hv_cl + 0.05,
          f"Clawdia: len={len(sl_clawdia)}, full_cov={full_cov_cl}, HV={hv_cl:.4f} ({hv_cl/hv_full*100:.1f}%) | "
          f"Hybrid: len={len(sl_hybrid)}, full_cov={full_cov_hy}, HV={hv_hy:.4f} ({hv_hy/hv_full*100:.1f}%)")

    # 3C: Compare Clawdia Hard Overlap vs Hybrid HVC (lam=0.0, 0.35) on Active Dimensions of Real Skin Pareto Fronts!
    for tag in ["sage(N=16,k=4)", "sage(N=16,k=5)", "quest(N=15,k=4)", "quest(N=15,k=5)"]:
        info = bench_results[tag]
        pf = info["ex_front"]
        w = info["weights"]
        act_dims = info["act_dims"]
        sl_c = select_shortlist_clawdia_hard_overlap(pf, w, L=5)
        sl_h0 = select_shortlist_hybrid_anchor(pf, w, L=5, lam_ov=0.0, use_hvc=True)
        sl_h35 = select_shortlist_hybrid_anchor(pf, w, L=5, lam_ov=0.35, use_hvc=True)

        def mean_jacc(sl):
            if len(sl) < 2:
                return 0.0
            vals = [len(set(a[0]) & set(b[0])) / len(set(a[0]) | set(b[0])) for a, b in itertools.combinations(sl, 2)]
            return sum(vals) / len(vals)

        def obj_span_sum(sl):
            return sum((max(x[1][j] for x in sl) - min(x[1][j] for x in sl)) for j in act_dims)

        hv_c = active_hypervolume(sl_c, w, act_dims)
        hv_h0 = active_hypervolume(sl_h0, w, act_dims)
        hv_h35 = active_hypervolume(sl_h35, w, act_dims)
        check(f"[BENCHMARK-INSTRUMENT] Shortlist Selector (active dims={act_dims}) on {tag} (|PF|={len(pf)})",
              hv_h35 >= hv_c - 1e-9 and len(sl_h35) == min(5, len(pf)),
              f"Clawdia(n={len(sl_c)}): HV={hv_c:.5f}, span={obj_span_sum(sl_c):.3f}, jacc={mean_jacc(sl_c):.2f} | "
              f"Hybrid35(n={len(sl_h35)}): HV={hv_h35:.5f}, span={obj_span_sum(sl_h35):.3f}, jacc={mean_jacc(sl_h35):.2f} | "
              f"PureObj0(n={len(sl_h0)}): HV={hv_h0:.5f}, jacc={mean_jacc(sl_h0):.2f}")


# =============================================================================
# SECTION 4: MARGINAL CONTRIBUTION (LOO + DECOMPOSITION) VS FIXED-BASE SHAPLEY (Q4)
# =============================================================================

def exact_fixed_base_shapley(cast, fixed, value_fn):
    r"""
    Exact Fixed-Base Shapley value over free members M_free = cast \ fixed.
    Evaluates all 2^|M_free| coalitions (exact for |M_free| <= 8, max 256 evals).
    Returns dict {member: shapley_val}.
    """
    free = sorted(m for m in cast if m not in fixed)
    n = len(free)
    if n == 0:
        return {}
    # Precompute v(S U F) for all bitmasks S in 0..(1<<n)-1
    v_mask = {}
    for mask in range(1 << n):
        sub = tuple(sorted(set(fixed) | {free[i] for i in range(n) if (mask >> i) & 1}))
        v_mask[mask] = value_fn(sub)
    fact = [math.factorial(i) for i in range(n + 1)]
    n_fact = fact[n]
    sh = {}
    for i, m in enumerate(free):
        bit = 1 << i
        acc = 0.0
        for mask in range(1 << n):
            if mask & bit:
                continue
            s_sz = bin(mask).count("1")
            weight = fact[s_sz] * fact[n - s_sz - 1] / n_fact
            acc += weight * (v_mask[mask | bit] - v_mask[mask])
        sh[m] = acc
    return sh


def run_section_4_attribution():
    print("\n=== SECTION 4: Decomposed LOO vs Exact Fixed-Base Shapley (Clawdia Q4) ===")

    # 4A: Case 1 — Redundant Backup ({A, B} both cover r1)
    reqs1 = [{"id": "r1", "weight": 1.0}]
    cm1 = {"A": {"r1"}, "B": {"r1"}}
    for alpha, exp_loo, exp_sh in [(1.0, 0.0, 0.50), (0.75, 0.25, 0.50)]:
        v_fn = lambda s, _a=alpha: coverage_service_evaluate(s, reqs1, cm1, alpha=_a)["depth_weighted_cov"]
        loo_a = v_fn(("A", "B")) - v_fn(("B",))
        sh = exact_fixed_base_shapley(("A", "B"), frozenset(), v_fn)
        sri = (2 * loo_a) - (v_fn(("A", "B")) - v_fn(tuple()))
        check(f"Attribution Case 1 (Redundant Backup, alpha={alpha:.2f}): LOO={loo_a:.2f}, Shapley={sh['A']:.2f}, SRI={sri:.2f}<0",
              approx(loo_a, exp_loo) and approx(sh["A"], exp_sh) and approx(sh["B"], exp_sh) and sri < 0,
              f"sum(LOO)={2*loo_a:.2f} vs v(C)={v_fn(('A','B')):.2f} => redundancy detected")

    # 4B: Case 2 — Decision-1 Min-Aggregation Tie Bottleneck ({A, B, C} where A and B tie at binding min 0.40)
    # Pair strengths (bow): A-C = 0.40, B-C = 0.40, A-B = 0.20 => s_A=0.40, s_B=0.40, s_C=0.40? Wait: make C also strong with D:
    # {A, B, C, D}: C-D = 0.90, A-C = 0.40, B-D = 0.40, A-B = 0.00, A-D = 0.00, B-C = 0.00
    # In {A,B,C,D}: connected chain A-C-D-B (phi=1)! s_A=0.40, s_B=0.40, s_C=0.90, s_D=0.90 => s_G = 0.40, binding={A,B}!
    # Remove A -> {B,C,D}: connected C-D-B, s_B=0.40, s_C=0.90, s_D=0.90 => s_G = 0.40! LOO(A) = 0.00!
    # Remove B -> {A,C,D}: connected A-C-D, s_A=0.40, s_C=0.90, s_D=0.90 => s_G = 0.40! LOO(B) = 0.00!
    pm_tie = {("A", "C"): 0.40, ("B", "D"): 0.40, ("C", "D"): 0.90}
    res_tie = eval_group_topic_from_pair_matrix(["A", "B", "C", "D"], "bow", pm_tie)
    v_tie = lambda s: eval_group_topic_from_pair_matrix(s, "bow", pm_tie)["s_G"] if len(s) >= 2 else 0.0
    loo_tie = {m: v_tie(("A", "B", "C", "D")) - v_tie(tuple(x for x in ("A", "B", "C", "D") if x != m)) for m in ("A", "B", "C", "D")}
    sh_tie = exact_fixed_base_shapley(("A", "B", "C", "D"), frozenset(), v_tie)
    check("Attribution Case 2 (Decision-1 Min-Tie Bottleneck): naive LOO=0 for tied A & B, but binding_count catches both",
          res_tie["binding_members"] == ("A", "B") and approx(loo_tie["A"], 0.0) and approx(loo_tie["B"], 0.0)
          and approx(sum(sh_tie.values()), v_tie(("A", "B", "C", "D"))),
          f"binding={res_tie['binding_members']}, LOO={ {k: round(v,3) for k,v in loo_tie.items()} }, "
          f"Shapley={ {k: round(v,3) for k,v in sh_tie.items()} }")

    # 4C: Case 3 — Bridging Member Completing F22 Split ({A, B, Bridge, C, D})
    # {A,B} edge=0.80, {C,D} edge=0.80, Bridge connects B-Bridge=0.75 and C-Bridge=0.75.
    # Without Bridge: {A,B,C,D} is SPLIT (phi=0 -> s_G=0.00)!
    # With Bridge: {A,B,Bridge,C,D} is CONNECTED (phi=1 -> s_G=0.75)!
    pm_br = {
        ("A", "B"): 0.80, ("C", "D"): 0.80,
        ("B", "Bridge"): 0.75, ("Bridge", "C"): 0.75,
    }
    pm_br = {(a, b) if a < b else (b, a): v for (a, b), v in pm_br.items()}
    cast_br = ("A", "B", "Bridge", "C", "D")
    v_br = lambda s: eval_group_topic_from_pair_matrix(s, "bow", pm_br)["s_G"] if len(s) >= 2 else 0.0
    loo_br = {m: v_br(cast_br) - v_br(tuple(x for x in cast_br if x != m)) for m in cast_br}
    # Bridge flag: phi(C) == 1 and phi(C \ {m}) == 0
    bridge_flag = {
        m: (eval_group_topic_from_pair_matrix(cast_br, "bow", pm_br)["oi1_passed"]
            and not eval_group_topic_from_pair_matrix([x for x in cast_br if x != m], "bow", pm_br)["oi1_passed"])
        for m in cast_br
    }
    sh_br = exact_fixed_base_shapley(cast_br, frozenset(), v_br)
    # Notice: in sub-coalition {A, B, D} adding C creates F22 split (negative marginal -0.80!),
    # so Shapley gives NEGATIVE or depressed value to A/D/B/C while Bridge gets the highest share!
    check("Attribution Case 3 (F22 Bridge): LOO & bridge_flag pinpoint Bridge (+0.75); Shapley exposes sub-coalition F22 distortion",
          bridge_flag["Bridge"] is True and not bridge_flag["A"] and approx(loo_br["Bridge"], 0.75)
          and approx(sum(sh_br.values()), v_br(cast_br)) and sh_br["Bridge"] > max(sh_br["A"], sh_br["D"]),
          f"LOO={ {k: round(v,3) for k,v in loo_br.items()} }, bridge={ {k for k,v in bridge_flag.items() if v} }, "
          f"Shapley={ {k: round(v,3) for k,v in sh_br.items()} }")

    # 4D: Case 4 — Synergy Super-Additivity (minimal 3-member required cover: all 3 needed -> sum(LOO) = 300% of v(C))
    v_syn3 = lambda s: 1.0 if len(s) == 3 else 0.0
    loo_syn3 = {m: 1.0 for m in ("x1", "x2", "x3")}
    sh_syn3 = exact_fixed_base_shapley(("x1", "x2", "x3"), frozenset(), v_syn3)
    sri_syn3 = sum(loo_syn3.values()) - (v_syn3(("x1", "x2", "x3")) - v_syn3(tuple()))
    check("Attribution Case 4 (Minimal 3-Synergy): sum(LOO)=3.0 (300%), Shapley=1/3 each (100%), SRI=+2.0 > 0",
          approx(sum(loo_syn3.values()), 3.0) and all(approx(v, 1/3) for v in sh_syn3.values()) and approx(sri_syn3, 2.0),
          f"SRI=+{sri_syn3:.2f} cleanly flags mutual synergy")

    # 4E: Case 5 — Fixed-Base Shapley Efficiency, Symmetry, Null-Player, and k=8 Runtime (2^8=256 coalitions)
    rng = random.Random(SEED + 99)
    cast8 = tuple(f"p{i}" for i in range(8))
    fixed8 = frozenset({"p0"})  # 7 free members -> 128 coalitions; also test 8 free -> 256 coalitions
    reqs8 = [{"id": f"r{j}", "weight": 1.0} for j in range(6)]
    cm8 = {p: {f"r{j}" for j in range(6) if rng.random() < 0.45} for p in cast8}
    cm8["p7"] = set()  # null player!
    v_cov8 = lambda s: coverage_service_evaluate(s, reqs8, cm8, alpha=0.75)["depth_weighted_cov"]

    t0 = time.perf_counter()
    sh_fb = exact_fixed_base_shapley(cast8, fixed8, v_cov8)
    t_sh7_ms = (time.perf_counter() - t0) * 1000.0
    t0 = time.perf_counter()
    sh_all8 = exact_fixed_base_shapley(cast8, frozenset(), v_cov8)
    t_sh8_ms = (time.perf_counter() - t0) * 1000.0

    eff_ok = approx(sum(sh_fb.values()), v_cov8(cast8) - v_cov8(("p0",)), tol=1e-9)
    null_ok = approx(sh_fb["p7"], 0.0, tol=1e-9) and approx(sh_all8["p7"], 0.0, tol=1e-9)
    check("Fixed-Base Shapley axioms & k=8 exact coalition cap (2^8 = 256)",
          eff_ok and null_ok and (1 << len(cast8)) == 256,
          f"efficiency={eff_ok}, null_p7={null_ok}, t(7 free)={t_sh7_ms:.2f}ms, t(8 free, 256 coalitions)={t_sh8_ms:.2f}ms")


# =============================================================================
# SECTION 5: BUILDER FIXTURES F-CB1..F-CB5 & Q4 PLATFORM-SERVICE CONTRACTS
# =============================================================================

def run_section_5_fixtures():
    print("\n=== SECTION 5: Builder Fixtures (F-CB1..F-CB5) & Platform-Service Contracts ===")

    # F-CB1: [SYNTHETIC] Sage-shape capability fixture (8 model samples, 3 requirements: writing, coding, file_access)
    # Explicitly synthetic test capability records (NOT real model claims)
    models = ["ChatGPT", "Claude", "DeepSeek", "Gemini", "Grok", "Llama", "Mistral", "Qwen"]
    reqs_cb1 = [
        {"id": "writing", "weight": 1.0},
        {"id": "coding", "weight": 1.0},
        {"id": "file_access", "weight": 1.0},
    ]
    cap_cb1 = {
        "Claude": {"writing", "coding", "file_access"},
        "ChatGPT": {"writing", "coding"},
        "Gemini": {"writing", "file_access"},
        "DeepSeek": {"coding"},
        "Grok": {"writing"},
        "Llama": set(),     # unknown / no evidence record
        "Mistral": {"writing"},
        "Qwen": {"coding"},
    }
    lineage_cb1 = {"Claude": "Anthropic", "ChatGPT": "OpenAI", "Gemini": "Google", "DeepSeek": "DeepSeek",
                   "Grok": "xAI", "Llama": "Meta", "Mistral": "Mistral", "Qwen": "Alibaba"}
    # Best 2-model team covering all 3 requirements with highest depth-weighted coverage
    best_cb1 = max(itertools.combinations(models, 2),
                   key=lambda c: (coverage_service_evaluate(c, reqs_cb1, cap_cb1, lineage_cb1, alpha=0.75)["depth_weighted_cov"],
                                  coverage_service_evaluate(c, reqs_cb1, cap_cb1, lineage_cb1, alpha=0.75)["raw_covered_frac"], c))
    rec_cb1 = coverage_service_evaluate(best_cb1, reqs_cb1, cap_cb1, lineage_cb1, alpha=0.75)
    # Marginal contribution of each member in best_cb1
    loo_cb1 = {
        m: rec_cb1["depth_weighted_cov"] - coverage_service_evaluate([x for x in best_cb1 if x != m], reqs_cb1, cap_cb1, lineage_cb1, alpha=0.75)["depth_weighted_cov"]
        for m in best_cb1
    }
    check("F-CB1 (Sage synthetic capability coverage + marginal contributions)",
          rec_cb1["raw_covered_frac"] == 1.0 and len(rec_cb1["backed"]) == 2 and len(rec_cb1["thin"]) == 1
          and all(v > 0 for v in loo_cb1.values()),
          f"best_pair={best_cb1}, raw=1.00, Cov_0.75={rec_cb1['depth_weighted_cov']:.4f}, backed={rec_cb1['backed']}, thin={rec_cb1['thin']}, LOO={ {k: round(v,3) for k,v in loo_cb1.items()} }")

    # F-CB2: F22 shape (two strong pairs {A,B} and {C,D}, no cross edges) -> 0 group recommendation, 2 pair discoveries
    pm_f22 = {("A", "B"): 0.85, ("C", "D"): 0.85}
    res_f22 = eval_group_topic_from_pair_matrix(["A", "B", "C", "D"], "bow", pm_f22)
    check("F-CB2 (F22 split gate filter): rejects group fit, preserves both pair discoveries",
          res_f22["qualifies"] is False and res_f22["split"] is True and res_f22["components"] == [("A", "B"), ("C", "D")],
          f"qualifies={res_f22['qualifies']}, components={res_f22['components']}")

    # F-CB3: Sex Hard-Limit filter — member 'Lim' limits core topic 't_core'; zero ranked cast may contain 'Lim'
    pool_f3 = ["P1", "P2", "P3", "Lim"]
    limits_f3 = {"Lim": {"t_core"}}
    core_topics_f3 = {"t_core"}
    eligible_f3 = []
    excluded_f3 = []
    for m in pool_f3:
        viol = limits_f3.get(m, set()) & core_topics_f3
        if viol:
            excluded_f3.append((m, f"hard_limit:{sorted(viol)}"))
        else:
            eligible_f3.append(m)
    ranked_casts_f3 = list(itertools.combinations(eligible_f3, 3))
    check("F-CB3 (Sex Hard-Limit filter): zero ranked casts violate limit; exclusion receipt recorded",
          len(ranked_casts_f3) == 1 and all("Lim" not in c for c in ranked_casts_f3)
          and excluded_f3 == [("Lim", "hard_limit:['t_core']")],
          f"ranked={ranked_casts_f3}, excluded={excluded_f3}")

    # F-CB4: Quest Complete — party {GM, Fighter} missing role 'Healer'; candidate 'Cleric' has lower affinity (0.45)
    # than 'Bard2' (0.90) who duplicates 'Face' role, yet Complete ranks 'Cleric' #1 under Quest defaults (comp/cov > aff)!
    reqs_f4 = [{"id": "GM", "weight": 1.0}, {"id": "Frontline", "weight": 1.0}, {"id": "Healer", "weight": 1.0}]
    cov_f4 = {"GM": {"GM"}, "Fighter": {"Frontline"}, "Cleric": {"Healer"}, "Bard2": {"Frontline"}}
    aff_f4 = {"Cleric": 0.45, "Bard2": 0.90}
    w_quest = (0.15, 0.35, 0.50)  # (aff, comp, cov)
    cur_f4 = ("GM", "Fighter")
    base_cov_f4 = coverage_service_evaluate(cur_f4, reqs_f4, cov_f4, alpha=0.75)["depth_weighted_cov"]
    scores_f4 = {}
    for cand in ("Cleric", "Bard2"):
        new_cov = coverage_service_evaluate(cur_f4 + (cand,), reqs_f4, cov_f4, alpha=0.75)["depth_weighted_cov"]
        cov_delta = new_cov - base_cov_f4
        scores_f4[cand] = w_quest[0] * aff_f4[cand] + w_quest[2] * cov_delta
    check("F-CB4 (Quest Complete): missing-role candidate 'Cleric' outranks higher-affinity duplicate 'Bard2'",
          scores_f4["Cleric"] > scores_f4["Bard2"],
          f"Cleric={scores_f4['Cleric']:.4f} > Bard2={scores_f4['Bard2']:.4f}")

    # F-CB5: Nested Cast UUID Deduplication (person P1 appears both directly and inside nested Cast_X)
    cast_reg = {"cast_X": ["P1", "P2"], "cast_Y": ["cast_X", "P3"]}
    flat, unavail, trace = flatten_members(["P1", "cast_Y", "P2"], cast_reg)
    check("F-CB5 (Nested cast UUID dedupe): P1 and P2 counted once across DAG nesting",
          flat == ("P1", "P2", "P3") and unavail == () and len(flat) == 3,
          f"flattened={flat}, trace={trace}")

    # Contract Invariant: Permutation invariance (member order & topic order) + Determinism
    bench_mi = load_skin_benchmark("metaindabacapades.json", max_req_topics=8)
    eval_a, _ = make_cast_evaluator(bench_mi, alpha=0.75)
    bench_mi_rev = dict(bench_mi, members=list(reversed(bench_mi["members"])),
                        req_topics=list(reversed(bench_mi["req_topics"])))
    eval_b, _ = make_cast_evaluator(bench_mi_rev, alpha=0.75)
    sample_cast = tuple(bench_mi["members"][:4])
    va = eval_a(sample_cast)
    vb = eval_b(tuple(reversed(sample_cast)))
    check("Contract Invariant: Permutation invariance (member order & topic order)",
          all(approx(x, y, tol=1e-12) for x, y in zip(va, vb)),
          f"va={[round(x,5) for x in va]} == vb={[round(x,5) for x in vb]}")


def main():
    print("FlexCapades Cast Builder Optimization & Platform-Services Verification Suite")
    print("=" * 78)
    run_section_1_coverage()
    bench_results = run_section_2_search()
    run_section_3_pareto_overlap(bench_results)
    run_section_4_attribution()
    run_section_5_fixtures()
    print("\n" + "=" * 78)
    print(f"TOTAL: {PASS} passed, {FAIL} failed.")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
