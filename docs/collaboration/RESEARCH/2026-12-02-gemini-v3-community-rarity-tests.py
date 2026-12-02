#!/usr/bin/env python3
"""
Reproducible verification & simulation suite for:
  docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md

Author: Gemini (2026-12-02)
Commission: CHATGPT-2026-12-02-COMMUNITY-RARITY
Requirements: Python 3 stdlib only. Run from repository root:
  python3 docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py

Design discipline:
  - Strictly deterministic (explicit fixed PRNG seed for all synthetic tests).
  - All synthetic distributions are explicitly labeled [SYNTHETIC].
  - Bundled skin sample profiles are used strictly as nonproduction test instruments
    for K2 display-gate evaluation, NEVER as population prevalence evidence.
  - Zero production code, schema, UI, or deployment changes.
"""

import glob
import json
import math
import os
import random
import re
import statistics
import sys
from collections import Counter, defaultdict

CHECKS_PASSED = 0
CHECKS_FAILED = 0


def check(name, cond, detail=""):
    global CHECKS_PASSED, CHECKS_FAILED
    if cond:
        CHECKS_PASSED += 1
    else:
        CHECKS_FAILED += 1
        print(f"  [FAIL] {name}: {detail}")


def norm_label(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower().replace("&", " and ")).strip()


# ---------------------------------------------------------------------------
# 1. Mathematical Model Definitions (Prevalence R1, Rank Q1/Q2/Q3, K2, Scope)
# ---------------------------------------------------------------------------

def r1_prevalence_u(k, n, p_ref=0.50, m=50.0, z=1.645, s=2.2):
    """Enhancement-only log-odds tanh unusualness u in [0, 1) from binomial count (k, n)."""
    if n is None or n <= 0 or k is None or k < 0 or k > n:
        return 0.0, p_ref, p_ref
    p_tilde = (k + m * p_ref) / (n + m)
    se = math.sqrt(p_tilde * (1.0 - p_tilde) / (n + m))
    p_upper = min(p_ref, p_tilde + z * se)
    if p_upper >= p_ref or p_upper <= 0.0:
        return 0.0, p_tilde, p_upper
    logit_ref = math.log(p_ref / (1.0 - p_ref))
    logit_u = math.log(p_upper / (1.0 - p_upper))
    delta = max(0.0, logit_ref - logit_u)
    return math.tanh(delta / s), p_tilde, p_upper


def r1_rar_from_pct(pct, n_eff, cap=1.60, rho=1.0, p_ref=0.50, m=50.0, z=1.645, s=2.2):
    """Tier 1 or Tier 3 prevalence rarity weight in [1, 1 + (cap - 1) * rho]."""
    if pct is None or n_eff is None or n_eff <= 0:
        return 1.0, 0.0, p_ref, p_ref
    p = max(0.0, min(1.0, pct / 100.0))
    u, p_tilde, p_upper = r1_prevalence_u(p * n_eff, n_eff, p_ref=p_ref, m=m, z=z, s=s)
    rar = 1.0 + (cap - 1.0) * rho * u
    return rar, u, p_tilde, p_upper


def mid_rank_quantiles(count_map):
    """
    Compute mid-rank empirical CDF quantile q_t in [1/(2M), 1 - 1/(2M)]
    over a dict {topic_id_or_label: count > 0}.
    """
    items = [(k, float(v)) for k, v in count_map.items() if v is not None and float(v) > 0]
    m_cat = len(items)
    if m_cat == 0:
        return {}
    vals = sorted(v for _, v in items)
    # Count strictly less and equal for each distinct value
    less_map = {}
    eq_map = Counter(vals)
    cum = 0
    for v in sorted(eq_map.keys()):
        less_map[v] = cum
        cum += eq_map[v]
    out = {}
    for k, v in items:
        q = (less_map[v] + 0.5 * eq_map[v]) / m_cat
        out[k] = q
    return out


def q_upper_bound(q_t, m_cat, q_ref=0.50, m_r=20.0, z_r=1.645):
    """Conservative upper quantile bound shrinking sparse-catalog ranks toward q_ref."""
    if m_cat <= 0 or q_t is None:
        return q_ref
    delta = z_r * math.sqrt(q_t * (1.0 - q_t) / (m_cat + m_r))
    return min(q_ref, q_t + delta)


def u_q1(q_t, m_cat, q_ref=0.50, m_r=20.0, z_r=1.645, gamma=1.5):
    """Candidate Q1: Conservative Half-Rank Power Tail in [0, 1). C^1 at q_upper = q_ref for gamma > 1."""
    qu = q_upper_bound(q_t, m_cat, q_ref=q_ref, m_r=m_r, z_r=z_r)
    if qu >= q_ref:
        return 0.0, qu
    return ((q_ref - qu) / q_ref) ** gamma, qu


def u_q2(q_t, m_cat, q_ref=0.50, m_r=20.0, z_r=1.645, s_r=2.2):
    """Candidate Q2: Conservative Quantile Log-Odds Tanh in [0, 1). C^0 kink at q_upper = q_ref."""
    qu = q_upper_bound(q_t, m_cat, q_ref=q_ref, m_r=m_r, z_r=z_r)
    if qu >= q_ref or qu <= 0.0:
        return 0.0, qu
    logit_ref = math.log(q_ref / (1.0 - q_ref))
    logit_qu = math.log(qu / (1.0 - qu))
    delta = max(0.0, logit_ref - logit_qu)
    return math.tanh(delta / s_r), qu


def compute_q3_map(count_map, delta_z=0.25, s_z=2.0):
    """Candidate Q3: Robust Log-Count MAD Z-Score Tanh (non-ordinal cardinal benchmark)."""
    items = {k: math.log(float(v)) for k, v in count_map.items() if v is not None and float(v) > 0}
    if not items:
        return {}
    logs = sorted(items.values())
    med = statistics.median(logs)
    mad = statistics.median([abs(x - med) for x in logs])
    scale = 1.4826 * mad
    out = {}
    for k, lx in items.items():
        if scale <= 0:
            out[k] = 0.0
        else:
            z = max(0.0, (med - lx) / scale - delta_z)
            out[k] = math.tanh(z / s_z)
    return out


def rar_from_u(u, cap=1.60, rho=1.0, eta_map=1.0):
    return 1.0 + (cap - 1.0) * rho * eta_map * u


def positive_interest_unit(rating_obj):
    """
    Extract normalized positive interest x+(t) in [0, 1] from a profile rating record.
    Negative ratings, zero, and missing contribute 0.0.
    """
    if rating_obj is None:
        return None
    if isinstance(rating_obj, (int, float)):
        return max(0.0, min(1.0, float(rating_obj) / 100.0))
    if isinstance(rating_obj, dict):
        vals = []
        for k in ("give", "receive", "value"):
            if k in rating_obj and isinstance(rating_obj[k], (int, float)):
                vals.append(float(rating_obj[k]))
        if not vals:
            # Handle role1..role8 or poles if present
            if "intensity" in rating_obj and isinstance(rating_obj["intensity"], (int, float)):
                vals.append(float(rating_obj["intensity"]))
        if not vals:
            return None
        return max(0.0, min(1.0, max(vals) / 100.0))
    return None


def k2_kinkiness(ratings_by_label, u_by_label, min_unc_topics=5, limits=None, h_by_label=None):
    """
    Rev 4.1 / v2 K2 (Uncommon-Catalog Bounded Intensity):
      K2(P) = sum_{t in E_unc(P)} h(t) * p+(t) * u(t) / sum_{t in E_unc(P)} h(t)
    where E_unc(P) = {t in E_num(P) : u(t) > 0}, E_num(P) = R_P \\ L_P.
    - Limits are completion evidence (Charted), excluded from numeric metric averages (Ruling 5 & 7).
    - Common topics (u(t) = 0) neither inflate nor dilute K2.
    - Unmapped topics (t not in u_by_label) are excluded (missing != common != rare).
    - Because u(t) is NOT in the denominator, Rare-Only (+100) strictly outscores Mod-Only (+100).
    """
    limits_set = set(limits or ())
    num = 0.0
    den = 0.0
    n_unc_rated = 0
    n_ev_rated = 0
    for lbl, r_obj in ratings_by_label.items():
        if lbl in limits_set:
            continue
        xp = positive_interest_unit(r_obj)
        if xp is None:
            continue
        if lbl in u_by_label:
            n_ev_rated += 1
            u = u_by_label[lbl]
            if u > 0.0:
                h = h_by_label.get(lbl, 1.0) if h_by_label else 1.0
                n_unc_rated += 1
                num += h * xp * u
                den += h
    if den <= 0.0 or n_unc_rated == 0:
        return None, n_unc_rated, n_ev_rated, "unavailable"
    score = 100.0 * (num / den)
    status = "eligible" if n_unc_rated >= min_unc_topics else "sparse_unavailable"
    return score, n_unc_rated, n_ev_rated, status


def spearman_rho(xs, ys):
    n = len(xs)
    if n < 2:
        return 0.0

    def ranks(arr):
        order = sorted(range(n), key=lambda i: arr[i])
        r = [0.0] * n
        i = 0
        while i < n:
            j = i
            while j + 1 < n and arr[order[j + 1]] == arr[order[i]]:
                j += 1
            avg = 0.5 * (i + j) + 1.0
            for k in range(i, j + 1):
                r[order[k]] = avg
            i = j + 1
        return r

    rx, ry = ranks(xs), ranks(ys)
    mx, my = sum(rx) / n, sum(ry) / n
    num = sum((rx[i] - mx) * (ry[i] - my) for i in range(n))
    den = math.sqrt(sum((rx[i] - mx) ** 2 for i in range(n)) * sum((ry[i] - my) ** 2 for i in range(n)))
    return num / den if den > 0 else 0.0


def kendall_tau_b(xs, ys):
    n = len(xs)
    c = d = tx = ty = 0
    for i in range(n):
        for j in range(i + 1, n):
            dx = xs[i] - xs[j]
            dy = ys[i] - ys[j]
            if dx == 0 and dy == 0:
                continue
            elif dx == 0:
                tx += 1
            elif dy == 0:
                ty += 1
            elif dx * dy > 0:
                c += 1
            else:
                d += 1
    den = math.sqrt((c + d + tx) * (c + d + ty))
    return (c - d) / den if den > 0 else 0.0


# ---------------------------------------------------------------------------
# 2. Load Repository Data & Run Empirical Audits
# ---------------------------------------------------------------------------

def main():
    print("=" * 78)
    print("GEMINI v3 COMMUNITY-RELATIVE RARITY & KINKINESS VERIFICATION SUITE")
    print("=" * 78)

    with open("app/data/skins/sexcapades.json") as f:
        sx = json.load(f)

    sx_topics = []
    id_to_label = {}
    label_to_id = {}
    for cat in sx["categories"]:
        for t in (cat.get("topics") or []):
            sx_topics.append(t)
        for sc in (cat.get("subcategories") or []):
            for t in (sc.get("topics") or []):
                sx_topics.append(t)
    for t in sx_topics:
        id_to_label[t["id"]] = t["name"]
        label_to_id[t["name"]] = t["id"]

    check("sexcapades_topic_count_370", len(sx_topics) == 370, f"got {len(sx_topics)}")

    pop = sx["popularity"]
    fl_vals = pop["fetlife"]["values"]
    fl_aliases = pop["fetlife"]["aliases"]
    prev = sx["prevalence"]

    check("fetlife_captured_2026_10_08", pop.get("captured") == "2026-10-08", str(pop.get("captured")))
    check("fetlife_values_325", len(fl_vals) == 325, f"got {len(fl_vals)}")
    check("fetlife_aliases_128", len(fl_aliases) == 128, f"got {len(fl_aliases)}")
    check("reddit_empty", len((pop.get("reddit") or {}).get("values") or {}) == 0)
    check("survey_empty", len((pop.get("survey") or {}).get("values") or {}) == 0)
    check("prevalence_29", len(prev) == 29, f"got {len(prev)}")

    # Legacy 02g I alias table
    I_02g = {
        "Gender Play": ["Genderplay"],
        "Doctor/Nurse Play": ["Doctor / nurse roleplay"],
        "Clamps": ["Clamps and Clips"],
        "Lycra/Spandex": ["Spandex"],
        "Suspension Bondage": ["Suspension"],
        "Hunter / prey": ["Predator/prey"],
        "Biting & scratching": ["Scratch & bite play"],
        "Temperature": ["Wax"],
        "Electrical Play": ["Electro sensation"],
        "Cutting": ["artistic cutting", "decorative cutting"],
        "Needle Play": ["Needles & piercing", "Play Piercing", "Piercings"],
        "Rope bondage": ["Japanese bondage", "Hojojutsu", "Hemp Rope", "Decorative rope"],
        "Corsets": ["Corsetry", "Corset Training", "Corset Cinching"],
        "Body Modification": ["Tattoos", "Tattoo & body modification focus"],
        "Spiritual play": ["Sex Magick", "Sacred Sexuality", "Spiritual BDSM"],
        "Vintage Porn": ["Victorian Pornography"],
        "Depilation": ["Depilation/Shaving"],
        "Smoking": ["Cigars"],
    }

    F_map = {norm_label(k): (k, float(v)) for k, v in fl_vals.items()}

    # (a) Strict Direct-Only mapping (M = 215)
    direct_counts = {}
    direct_keys = {}
    for lbl in label_to_id:
        hit = F_map.get(norm_label(lbl))
        if hit:
            direct_keys[lbl] = hit[0]
            direct_counts[lbl] = hit[1]
    check("strict_direct_fetlife_215", len(direct_counts) == 215, f"got {len(direct_counts)}")

    # (b) Direct + 4 audited 1-to-1 lexical synonyms (M = 219)
    # Note: strictly lexical synonyms with unused FL keys (zero semantic proxy substitution):
    # Crossdressing -> Cross-Dressing; Seduction scenarios -> Seduction;
    # Clamps -> Clamps and Clips; Formicophilia -> Formiphilia (spelling fix)
    AUDITED_1TO1_SYNONYMS = {
        "Crossdressing": "Cross-Dressing",
        "Seduction scenarios": "Seduction",
        "Clamps": "Clamps and Clips",
        "Formicophilia": "Formiphilia",
    }
    audited_counts = dict(direct_counts)
    for lbl, fl_k in AUDITED_1TO1_SYNONYMS.items():
        check(f"audited_syn_exists_{lbl}", lbl in label_to_id and fl_k in fl_vals)
        check(f"audited_syn_not_direct_{lbl}", lbl not in direct_counts)
        check(f"audited_syn_unused_fl_{fl_k}", fl_k not in set(direct_keys.values()))
        audited_counts[lbl] = float(fl_vals[fl_k])
    check("audited_direct_plus_syn_219", len(audited_counts) == 219, f"got {len(audited_counts)}")

    # (c) Legacy 02g sxPeakPopularity mapping (M = 271)
    legacy_counts = {}
    legacy_keys = {}
    max_alias_overrides = []
    for lbl in label_to_id:
        d_hit = F_map.get(norm_label(lbl))
        cands = []
        if d_hit:
            cands.append((d_hit[0], d_hit[1], "direct"))
        for a in list(fl_aliases.get(lbl, [])) + list(I_02g.get(lbl, [])):
            nk = norm_label(a)
            if nk.startswith("r "):
                nk = nk[2:]
            ah = F_map.get(nk)
            if ah:
                cands.append((ah[0], ah[1], "alias"))
        if cands:
            best = max(cands, key=lambda x: x[1])
            legacy_counts[lbl] = best[1]
            legacy_keys[lbl] = best[0]
            if d_hit and best[2] == "alias" and best[1] > d_hit[1]:
                max_alias_overrides.append((lbl, d_hit[1], best[0], best[1]))

    check("legacy_02g_fetlife_271", len(legacy_counts) == 271, f"got {len(legacy_counts)}")
    check("legacy_max_alias_overrides_6", len(max_alias_overrides) == 6, f"got {len(max_alias_overrides)}")
    # Exact live values for all 6 Math.max overrides (added per YOBICHE-2026-12-02-V3-VERIFICATION)
    expected_overrides = {
        "Edging": (481316.0, "Edge Play", 570643.0),
        "Needle Play": (113922.0, "Piercings", 625669.0),
        "Body Modification": (101744.0, "Tattoos", 806005.0),
        "Chastity": (224811.0, "Chastity Devices", 495575.0),
        "Facesitting": (503160.0, "Face sitting/smothering", 798773.0),
        "Lactation": (155368.0, "Breastfeeding", 184199.0),
    }
    got_overrides = {lbl: (d_val, a_key, a_val) for lbl, d_val, a_key, a_val in max_alias_overrides}
    check("legacy_max_alias_override_keys_exact", set(got_overrides.keys()) == set(expected_overrides.keys()), str(got_overrides))
    for ov_lbl, exp_tuple in expected_overrides.items():
        check(f"legacy_max_alias_override_exact_{ov_lbl}", got_overrides.get(ov_lbl) == exp_tuple,
              f"got {got_overrides.get(ov_lbl)} vs {exp_tuple}")
    shared_fl = {k: c for k, c in Counter(legacy_keys.values()).items() if c > 1}
    check("legacy_shared_fl_keys_36", len(shared_fl) == 36, f"got {len(shared_fl)}")
    # Exact 12 1-to-1 legacy alias-only matches (added per YOBICHE-2026-12-02-V3-VERIFICATION)
    legacy_key_counts = Counter(legacy_keys.values())
    one_to_one_legacy_aliases = sorted(
        lbl for lbl in legacy_keys if lbl not in direct_counts and legacy_key_counts[legacy_keys[lbl]] == 1
    )
    check("legacy_1to1_alias_only_count_12", len(one_to_one_legacy_aliases) == 12,
          f"got {len(one_to_one_legacy_aliases)}: {one_to_one_legacy_aliases}")
    check("legacy_1to1_includes_biting_excludes_grooming_formicophilia",
          "Biting & scratching" in one_to_one_legacy_aliases
          and "Grooming rituals" not in one_to_one_legacy_aliases
          and "Formicophilia" not in one_to_one_legacy_aliases,
          str(one_to_one_legacy_aliases))

    # Prevalence live match audit
    live_prev = {k: v for k, v in prev.items() if k in label_to_id}
    orphan_prev = {k: v for k, v in prev.items() if k not in label_to_id}
    check("live_prevalence_20", len(live_prev) == 20, f"got {len(live_prev)}")
    check("orphan_prevalence_9", len(orphan_prev) == 9, f"got {len(orphan_prev)}")
    check("all_live_prevalence_joyal", all("joyal" in v.get("source", "").lower() for v in live_prev.values()))

    # Audit SX_O6_PRIORS
    with open("app/js/modules/02g-definitions-ratings.js") as f:
        src_02g = f.read()
    m_pr = re.search(r"const SX_O6_PRIORS = (\{.*?\});", src_02g)
    priors = json.loads(m_pr.group(1))
    check("o6_priors_byid_403", len(priors["byId"]) == 403)
    check("o6_priors_5_discrete_bands", set(priors["byId"].values()) == {0.03, 0.095, 0.175, 0.35, 0.55})

    # Audit 25 skins
    skin_files = sorted(glob.glob("app/data/skins/*.json"))
    check("skins_count_25", len(skin_files) == 25, f"got {len(skin_files)}")

    # -----------------------------------------------------------------------
    # 3. Legacy O6 Distortion Audit (Exact 02g Computation)
    # -----------------------------------------------------------------------
    print("\n--- SECTION A: LEGACY O6 BLENDING AUDIT (02g-definitions-ratings.js) ---")
    fl_logs = [math.log1p(float(v)) for v in fl_vals.values()]
    fl_min_log, fl_max_log = min(fl_logs), max(fl_logs)
    ln_joyal = math.log(1516.0)
    ln_prior_w = 0.5 * math.log(5.0)

    def legacy_o6_score(lbl):
        num = 0.0
        den = 0.0
        if lbl in legacy_counts:
            c = legacy_counts[lbl]
            r = (math.log1p(c) - fl_min_log) / (fl_max_log - fl_min_log)
            w = 0.5 * math.log1p(c)
            num += r * w
            den += w
        if lbl in prev and "joyal" in prev[lbl].get("source", "").lower():
            r = prev[lbl]["pct"] / 100.0
            num += r * ln_joyal
            den += ln_joyal
        tid = label_to_id.get(lbl)
        pr = priors["byId"].get(tid) if tid else None
        if pr is not None:
            num += pr * ln_prior_w
            den += ln_prior_w
        return num / den if den > 0 else None

    for lbl in ["Lingerie", "Crossdressing", "Watersports", "Public Play", "Retifism", "Formicophilia", "Edging"]:
        sc = legacy_o6_score(lbl)
        fl_c = legacy_counts.get(lbl)
        fl_k = legacy_keys.get(lbl, "UNMAPPED")
        p_j = prev[lbl]["pct"] if lbl in prev else None
        pr = priors["byId"].get(label_to_id[lbl])
        print(f"  {lbl:16s} | O6_pop={sc:.4f} (O6_kink={1-sc:.4f}) | FL={str(int(fl_c)) if fl_c else 'none':>9s} ({fl_k:22s}) | Joyal={str(p_j)+'%' if p_j else 'none':>6s} | prior={pr}")

    # -----------------------------------------------------------------------
    # 4. Formal Invariants of Rank Models (Q1, Q2, Q3)
    # -----------------------------------------------------------------------
    print("\n--- SECTION B: RANK-BASED MODEL INVARIANTS (Q1, Q2, Q3) ---")
    # Dense grid monotonicity & bounds for Q1 and Q2
    m_test = 215
    prev_q1, prev_q2 = 2.0, 2.0
    for i in range(1, 216):
        q = (i - 0.5) / m_test
        uq1, qu1 = u_q1(q, m_test)
        uq2, qu2 = u_q2(q, m_test)
        check(f"q1_bounds_{i}", 0.0 <= uq1 < 1.0)
        check(f"q2_bounds_{i}", 0.0 <= uq2 < 1.0)
        check(f"q1_monotone_{i}", uq1 <= prev_q1 + 1e-12)
        check(f"q2_monotone_{i}", uq2 <= prev_q2 + 1e-12)
        if q >= 0.50:
            check(f"q1_upper_half_zero_{i}", uq1 == 0.0)
            check(f"q2_upper_half_zero_{i}", uq2 == 0.0)
        prev_q1, prev_q2 = uq1, uq2

    # Order-isomorphism invariance test
    q_direct = mid_rank_quantiles(direct_counts)
    q_scaled10 = mid_rank_quantiles({k: 10.0 * v for k, v in direct_counts.items()})
    q_sq = mid_rank_quantiles({k: v ** 2 for k, v in direct_counts.items()})
    q_log = mid_rank_quantiles({k: math.log1p(v) for k, v in direct_counts.items()})
    max_diff_scale = max(abs(q_direct[k] - q_scaled10[k]) for k in direct_counts)
    max_diff_sq = max(abs(q_direct[k] - q_sq[k]) for k in direct_counts)
    max_diff_log = max(abs(q_direct[k] - q_log[k]) for k in direct_counts)
    check("q_order_invariance_10x", max_diff_scale == 0.0)
    check("q_order_invariance_sq", max_diff_sq == 0.0)
    check("q_order_invariance_log", max_diff_log == 0.0)

    # Contrast Q3 non-invariance under nonlinear monotone transform (e.g. sqrt vs square)
    u3_orig = compute_q3_map(direct_counts)
    u3_10x = compute_q3_map({k: 10.0 * v for k, v in direct_counts.items()})
    u3_log = compute_q3_map({k: math.log1p(v) for k, v in direct_counts.items()})
    q3_diff_10x = max(abs(u3_orig[k] - u3_10x[k]) for k in direct_counts)
    q3_diff_log = max(abs(u3_orig[k] - u3_log[k]) for k in direct_counts)
    check("q3_scale_invariant_mult", q3_diff_10x < 1e-12)
    check("q3_not_order_invariant_log", q3_diff_log > 0.05, f"diff={q3_diff_log:.4f}")
    print(f"  Order-invariance max |delta q|: 10x={max_diff_scale:.1e}, x^2={max_diff_sq:.1e}, ln(1+x)={max_diff_log:.1e}")
    print(f"  Q3 max |delta u|: 10x={q3_diff_10x:.1e}, ln(1+x)={q3_diff_log:.4f} (NOT order-invariant)")

    # C^1 smoothness check at median q_upper = 0.50 for Q1 (gamma=1.5) vs C^0 kink for Q2
    eps = 1e-6
    dq1_left = (((0.50 - (0.50 - eps)) / 0.50) ** 1.5 - 0.0) / eps
    dq2_left = (math.tanh(math.log((1 - (0.50 - eps)) / (0.50 - eps)) / 2.2) - 0.0) / eps
    check("q1_c1_at_median", dq1_left < 0.01, f"slope={dq1_left}")
    check("q2_c0_kink_at_median", abs(dq2_left - (4.0 / 2.2)) < 0.01, f"slope={dq2_left}")
    print(f"  Left slope at q_upper = 0.50: Q1(gamma=1.5)={dq1_left:.6f} (C^1 zero slope), Q2(s=2.2)={dq2_left:.4f} (C^0 kink, exact 4/2.2={4/2.2:.4f})")

    # Sparse-catalog shrinkage test: lowest-ranked topic (rank 1, q = 1/(2M)) across M
    print("  Sparse-catalog shrinkage (bottom-most topic q = 1/(2M)):")
    for m_sp in [5, 10, 20, 50, 100, 215]:
        q_bot = 0.5 / m_sp
        u1_sp, qu_sp = u_q1(q_bot, m_sp)
        rar1_sp = rar_from_u(u1_sp, cap=1.60, rho=0.75)
        u2_sp, _ = u_q2(q_bot, m_sp)
        rar2_sp = rar_from_u(u2_sp, cap=1.60, rho=0.75)
        print(f"    M={m_sp:3d}: q={q_bot:.4f} -> q_upper={qu_sp:.4f} | Q1 u={u1_sp:.4f} rar(rho=.75)={rar1_sp:.4f} | Q2 u={u2_sp:.4f} rar={rar2_sp:.4f}")
    check("sparse_m5_shrunk", u_q1(0.5 / 5, 5)[0] < 0.55)

    # -----------------------------------------------------------------------
    # 5. Empirical Sexcapades Table (Direct M=215 vs Audited M=219 vs Joyal v2)
    # -----------------------------------------------------------------------
    print("\n--- SECTION C: SEXCAPADES EMPIRICAL COMPARISON (DIRECT M=215 & AUDITED M=219) ---")
    u1_direct = {k: u_q1(q_direct[k], len(direct_counts))[0] for k in direct_counts}
    qu_direct = {k: u_q1(q_direct[k], len(direct_counts))[1] for k in direct_counts}
    u2_direct = {k: u_q2(q_direct[k], len(direct_counts))[0] for k in direct_counts}

    q_audited = mid_rank_quantiles(audited_counts)
    u1_audited = {k: u_q1(q_audited[k], len(audited_counts))[0] for k in audited_counts}
    u2_audited = {k: u_q2(q_audited[k], len(audited_counts))[0] for k in audited_counts}
    u3_audited = compute_q3_map(audited_counts)

    # Distribution summary over M=215 direct and M=219 audited
    for tag, umap, n_tot in [("Direct M=215", u1_direct, 215), ("Audited M=219", u1_audited, 219)]:
        n_pos = sum(1 for v in umap.values() if v > 0)
        rars_75 = [rar_from_u(v, 1.60, 0.75) for v in umap.values()]
        rars_100 = [rar_from_u(v, 1.60, 1.00) for v in umap.values()]
        pos_rars_75 = [r for r in rars_75 if r > 1.0]
        print(f"  {tag}: u>0 count = {n_pos}/{n_tot} ({100*n_pos/370:.1f}% of 370 catalog); "
              f"rho=0.75 max={max(rars_75):.4f}, med(u>0)={statistics.median(pos_rars_75):.4f}; "
              f"rho=1.00 max={max(rars_100):.4f}")

    check("direct_u_pos_count", sum(1 for v in u1_direct.values() if v > 0) == 96,
          f"got {sum(1 for v in u1_direct.values() if v > 0)}")
    check("audited_u_pos_count", sum(1 for v in u1_audited.values() if v > 0) == 98,
          f"got {sum(1 for v in u1_audited.values() if v > 0)}")

    # Correlation between Q1, Q2, Q3 on Direct M=215 (over all 215 and over u>0 subset)
    ks = sorted(direct_counts.keys())
    v_q1 = [u1_direct[k] for k in ks]
    v_q2 = [u2_direct[k] for k in ks]
    v_q3 = [u3_orig[k] for k in ks]
    print(f"  Pairwise rank agreement on M=215: Spearman(Q1,Q2)={spearman_rho(v_q1,v_q2):.4f}, "
          f"Spearman(Q1,Q3)={spearman_rho(v_q1,v_q3):.4f}, Kendall(Q1,Q3)={kendall_tau_b(v_q1,v_q3):.4f}")
    check("q1_q2_exact_rank_agreement", spearman_rho(v_q1, v_q2) > 0.9999)

    # Diagnostic table of 16 Sexcapades topics (Audited M=219 + Tier 3 fallback)
    diag_topics = [
        "Retifism", "Klismaphilia", "Fish Hooks", "Cell Popping", "Gor",
        "Formicophilia", "Clowns", "Vampires", "Bathroom Use Control",
        "Watersports", "Crossdressing", "Latex", "Leather", "Edging",
        "Public Play", "Lingerie"
    ]
    print("\n  Diagnostic 16-topic table (Audited Tier 2 M=219, Tier 3 Joyal fallback rho_T3=0.50):")
    print(f"  {'Topic':22s} | {'Src':4s} | {'FL Count':>9s} | {'q_t':>6s} | {'q_up':>6s} | {'Q1(0.75)':>8s} | {'Q1(1.0)':>7s} | {'Q2(0.75)':>8s} | {'Q3(0.75)':>8s} | {'v2 R1':>6s}")
    for lbl in diag_topics:
        p_j = prev[lbl]["pct"] if (lbl in prev and "joyal" in prev[lbl].get("source", "").lower()) else None
        v2_r1 = r1_rar_from_pct(p_j, 1516, cap=1.60, rho=1.0)[0] if p_j is not None else 1.0
        if lbl in audited_counts:
            c = audited_counts[lbl]
            q = q_audited[lbl]
            u1, qu = u_q1(q, len(audited_counts))
            u2, _ = u_q2(q, len(audited_counts))
            u3 = u3_audited[lbl]
            src = "T2" if lbl in direct_counts else "T2*"
            print(f"  {lbl:22s} | {src:4s} | {int(c):9,d} | {q:6.4f} | {qu:6.4f} | {rar_from_u(u1,1.60,0.75):8.4f} | {rar_from_u(u1,1.60,1.0):7.4f} | {rar_from_u(u2,1.60,0.75):8.4f} | {rar_from_u(u3,1.60,0.75):8.4f} | {v2_r1:6.4f}")
        elif p_j is not None:
            r_t3, u_t3, _, _ = r1_rar_from_pct(p_j, 1516, cap=1.60, rho=0.50)
            print(f"  {lbl:22s} | {'T3':4s} | {'unmapped':>9s} | {'  -   '} | {'  -   '} | {r_t3:8.4f} | {r1_rar_from_pct(p_j,1516,1.60,1.0)[0]:7.4f} | {r_t3:8.4f} | {r_t3:8.4f} | {v2_r1:6.4f}")
        else:
            print(f"  {lbl:22s} | {'T4':4s} | {'unmapped':>9s} | {'  -   '} | {'  -   '} | {1.0:8.4f} | {1.0:7.4f} | {1.0:8.4f} | {1.0:8.4f} | {v2_r1:6.4f}")

    # General-pop Joyal vs Community FetLife correlation on clean overlap (direct + audited 1:1)
    overlap = []
    for lbl, pinfo in live_prev.items():
        if lbl in audited_counts:
            overlap.append((lbl, pinfo["pct"], audited_counts[lbl], q_audited[lbl]))
    j_vals = [x[1] for x in overlap]
    fl_ov = [x[2] for x in overlap]
    print(f"\n  Joyal vs Clean FetLife overlap (n={len(overlap)}): Spearman={spearman_rho(j_vals, fl_ov):.4f}, Kendall={kendall_tau_b(j_vals, fl_ov):.4f}")
    for lbl, pj, fc, qt in sorted(overlap, key=lambda x: x[1]):
        print(f"    {lbl:22s} | Joyal={pj:5.1f}% | FL={int(fc):>9,d} | FL_q={qt:.4f}")

    # -----------------------------------------------------------------------
    # 6. Sensitivity Sweeps (gamma, rho_T2, cap, q_ref)
    # -----------------------------------------------------------------------
    print("\n--- SECTION D: PARAMETER SENSITIVITY SWEEPS (Audited M=219) ---")
    test_items = ["Retifism", "Formicophilia", "Clowns", "Vampires", "Bathroom Use Control", "Crossdressing"]
    print("  Gamma sweep (rho_T2=0.75, cap=1.60, q_ref=0.50):")
    for g in [1.0, 1.5, 2.0]:
        vals_str = ", ".join(f"{t[:10]}={rar_from_u(u_q1(q_audited[t], 219, gamma=g)[0], 1.60, 0.75):.4f}" for t in test_items)
        print(f"    gamma={g:.1f}: {vals_str}")
    print("  q_ref sweep (gamma=1.5, rho_T2=0.75, cap=1.60):")
    for qr in [0.40, 0.50, 0.60]:
        n_enh = sum(1 for k in audited_counts if u_q1(q_audited[k], 219, q_ref=qr)[0] > 0)
        vals_str = ", ".join(f"{t[:10]}={rar_from_u(u_q1(q_audited[t], 219, q_ref=qr)[0], 1.60, 0.75):.4f}" for t in test_items)
        print(f"    q_ref={qr:.2f} (enh={n_enh:3d}/219): {vals_str}")
    print(f"  Cap & rho_T2 sweep on Retifism (min count, q={q_audited['Retifism']:.4f}) & Clowns (q={q_audited['Clowns']:.4f}):")
    for cap in [1.40, 1.60, 1.80]:
        for rho in [0.50, 0.75, 1.00]:
            r_ret = rar_from_u(u1_audited["Retifism"], cap, rho)
            r_clw = rar_from_u(u1_audited["Clowns"], cap, rho)
            print(f"    cap={cap:.2f}, rho={rho:.2f} -> eff_ceil={1+(cap-1)*rho:.2f} | Retifism={r_ret:.4f}, Clowns={r_clw:.4f}")

    # -----------------------------------------------------------------------
    # 7. Tier 1 Self-Collected Stats: MNAR Skip-Bias & Source Transitions [SYNTHETIC]
    # -----------------------------------------------------------------------
    print("\n--- SECTION E: [SYNTHETIC] TIER 1 DENOMINATOR & SOURCE TRANSITION TESTS ---")
    rng = random.Random(20261202)
    # Simulate N_skin=400 profiles rating a niche topic (true positive rate p_true=0.12)
    # under MNAR: interested users rate the topic with prob 0.90; uninterested users rate it with prob 0.30
    n_skin = 400
    p_true = 0.12
    # Cohort A: 150 thorough raters (>=50% catalog; rate interested=0.95, uninterested=0.85)
    # Cohort B: 250 sparse raters (<50% catalog; rate interested=0.85, uninterested=0.20)
    k_all = n_all = k_cohort = n_cohort = 0
    for idx in range(n_skin):
        interested = rng.random() < p_true
        thorough = idx < 150
        p_rate = (0.95 if interested else 0.85) if thorough else (0.85 if interested else 0.20)
        rated = rng.random() < p_rate
        if rated:
            n_all += 1
            if interested:
                k_all += 1
            if thorough:
                n_cohort += 1
                if interested:
                    k_cohort += 1
    p_e1 = k_all / n_all
    p_e2 = k_cohort / n_cohort
    r_exp = n_all / n_skin
    # Exposure-damped effective n_eff for E1: n_eff = n_all * min(1, r_exp / 0.50)
    n_eff_e1 = n_all * min(1.0, r_exp / 0.50)
    r_e1_raw, _, _, _ = r1_rar_from_pct(100 * p_e1, n_all)
    r_e1_damp, _, _, _ = r1_rar_from_pct(100 * p_e1, n_eff_e1)
    r_e2_coh, _, _, _ = r1_rar_from_pct(100 * p_e2, n_cohort)
    r_true_inf, _, _, _ = r1_rar_from_pct(100 * p_true, n_skin)
    print(f"  [SYNTHETIC seed=20261202] True p={p_true:.3f} (n={n_skin}, ideal R1={r_true_inf:.4f}):")
    print(f"    E1 naive conditional:    k={k_all}/{n_all} -> p_hat={p_e1:.4f} (MNAR upward bias +{100*(p_e1-p_true):.1f}pp), R1={r_e1_raw:.4f}, damped_n_eff={n_eff_e1:.1f} R1={r_e1_damp:.4f}")
    print(f"    E2 thorough cohort>=50%: k={k_cohort}/{n_cohort} -> p_hat={p_e2:.4f} (bias {100*(p_e2-p_true):+.1f}pp), R1={r_e2_coh:.4f}")
    check("synthetic_mnar_e2_less_biased_than_e1", abs(p_e2 - p_true) < abs(p_e1 - p_true))

    # Source transitions: Option A (Epoch Precedence Switch at n_mature=100) vs Option B (RULED: Ramp n in [30, 200])
    print("\n  Source transition comparison (Option A switch n>=100 vs Option B RULED linear ramp n in [30, 200]):")
    trajectories = [
        ("Retifism (T2->T1 agree)", u1_audited["Retifism"] * 0.75, 0.04),
        ("Crossdressing (T2 common -> T1 35%)", u1_audited["Crossdressing"] * 0.75, 0.35),
        ("Watersports (T3@0.25 RULED -> T1 12%)", r1_prevalence_u(0.064 * 1516, 1516)[0] * 0.25, 0.12),
        ("Watersports (T3@0.50 prior -> T1 12%)", r1_prevalence_u(0.064 * 1516, 1516)[0] * 0.50, 0.12),
    ]
    for name, u_fb_eff, p_t1 in trajectories:
        row_a, row_b = [], []
        for nt in [0, 20, 30, 50, 100, 150, 200, 500]:
            u_t1 = r1_prevalence_u(p_t1 * nt, nt)[0] if nt >= 30 else 0.0
            # Option A: switch at n >= 100
            u_a = u_t1 if nt >= 100 else u_fb_eff
            # Option B (RULED): ramp in [30, 200]
            lam = 0.0 if nt < 30 else min(1.0, (nt - 30) / 170.0)
            u_b = lam * u_t1 + (1.0 - lam) * u_fb_eff
            row_a.append(f"{nt}:{1 + 0.6 * u_a:.3f}")
            row_b.append(f"{nt}:{1 + 0.6 * u_b:.3f}")
        print(f"    {name}:")
        print(f"      Opt A (switch@100):  {' | '.join(row_a)}")
        print(f"      Opt B (ramp 30-200): {' | '.join(row_b)}")

    # -----------------------------------------------------------------------
    # 8. Rev 4.1 Scope & Fixture Regression Checks (F33, F41)
    # -----------------------------------------------------------------------
    print("\n--- SECTION F: REV 4.1 SCOPE & FIXTURE REGRESSION CHECKS (F33, F41) ---")
    # F33: 2 topics equal share 0.5; T1 rar=1.5 qualifies, T2 rar=1.0 does not -> MS=60%, FS=80% (if s1=0.80)
    ms_f33 = (0.5 * 1.5) / (0.5 * 1.5 + 0.5 * 1.0)
    check("rev41_f33_ms_60", abs(ms_f33 - 0.60) < 1e-12)
    # F41: 4 topics equal share, T1 fav=1.25 and rar=1.5; T1+T2 qualify in bowtie/odot/ominus
    # Ruled scope: rar=1.5 applies to bowtie & shared-positive odot ONLY; shared-negative odot & ominus use rar=1.0
    w_t1_enh = 1.25 * 1.5
    w_t1_ord = 1.25 * 1.0
    ms_enh = (w_t1_enh + 1.0) / (w_t1_enh + 3.0)
    ms_ord = (w_t1_ord + 1.0) / (w_t1_ord + 3.0)
    fs_bow_enh = (w_t1_enh * 0.80 + 1.0 * 0.40) / (w_t1_enh + 1.0)
    fs_neg_ord = (w_t1_ord * 0.80 + 1.0 * 0.50) / (w_t1_ord + 1.0)
    fs_opp_ord = (w_t1_ord * 0.70 + 1.0 * 0.30) / (w_t1_ord + 1.0)
    check("rev41_f41_bowtie_ms", abs(ms_enh - 0.5897435897) < 1e-6)
    check("rev41_f41_bowtie_fs", abs(fs_bow_enh - 0.6608695652) < 1e-6)
    check("rev41_f41_neg_odot_ms", abs(ms_ord - 0.5294117647) < 1e-6)
    check("rev41_f41_neg_odot_fs", abs(fs_neg_ord - 0.6666666667) < 1e-6)
    check("rev41_f41_ominus_fs", abs(fs_opp_ord - 0.5222222222) < 1e-6)
    print(f"  F33 MS={100*ms_f33:.2f}% | F41 bowtie=({100*ms_enh:.2f}%, {100*fs_bow_enh:.2f}%) | "
          f"F41 neg-odot=({100*ms_ord:.2f}%, {100*fs_neg_ord:.2f}%) | F41 ominus=({100*ms_ord:.2f}%, {100*fs_opp_ord:.2f}%)")

    # -----------------------------------------------------------------------
    # 9. K2 Kinkiness Reassessment: Archetypes + All 38 Bundled Samples
    # -----------------------------------------------------------------------
    print("\n--- SECTION G: K2 KINKINESS REASSESSMENT (ARCHETYPES + 38 SAMPLES) ---")
    # Build u maps for K2 comparison:
    # (1) v2 Joyal-only (live 20 topics, of which how many have u>0?)
    u_v2_joyal = {}
    for lbl, pinfo in live_prev.items():
        u, _, _ = r1_prevalence_u(pinfo["pct"] / 100.0 * 1516.0, 1516.0)
        u_v2_joyal[lbl] = u
    n_v2_unc = sum(1 for v in u_v2_joyal.values() if v > 0)
    # (2) v3 Tier 2 Direct-Only (M=215)
    # (3) v3 Tier 2 Audited Direct + 4 Synonyms (M=219)
    # (4) v3 Tier 2 Audited + Tier 3 Joyal fallback on unmapped live topics
    u_v3_waterfall = dict(u1_audited)
    for lbl, u_j in u_v2_joyal.items():
        if lbl not in u_v3_waterfall:
            u_v3_waterfall[lbl] = 0.50 * u_j
    print(f"  Catalog evidence coverage vs uncommon-tail share (of 370 Sexcapades topics):")
    print(f"    v2 Joyal live-only:       ev={len(u_v2_joyal):3d}/370 ({100*len(u_v2_joyal)/370:4.1f}%), u>0={n_v2_unc:3d}/370 ({100*n_v2_unc/370:4.1f}%)")
    print(f"    v3 T2 Strict Direct:      ev={len(u1_direct):3d}/370 ({100*len(u1_direct)/370:4.1f}%), u>0={sum(1 for v in u1_direct.values() if v>0):3d}/370 ({100*sum(1 for v in u1_direct.values() if v>0)/370:4.1f}%)")
    print(f"    v3 T2 Audited (+4 syn):   ev={len(u1_audited):3d}/370 ({100*len(u1_audited)/370:4.1f}%), u>0={sum(1 for v in u1_audited.values() if v>0):3d}/370 ({100*sum(1 for v in u1_audited.values() if v>0)/370:4.1f}%)")
    print(f"    v3 Waterfall (T2* + T3):  ev={len(u_v3_waterfall):3d}/370 ({100*len(u_v3_waterfall)/370:4.1f}%), u>0={sum(1 for v in u_v3_waterfall.values() if v>0):3d}/370 ({100*sum(1 for v in u_v3_waterfall.values() if v>0)/370:4.1f}%)")

    # Archetype invariance checks on v3 T2 Audited (F43 analogues)
    common_t = [lbl for lbl, u in u1_audited.items() if u == 0.0][:20]
    uncommon_t = sorted([lbl for lbl, u in u1_audited.items() if u > 0.0], key=lambda k: -u1_audited[k])
    top5_rare = uncommon_t[:5]
    mid5_unc = uncommon_t[45:50]
    all_unc_10 = top5_rare + mid5_unc

    arch_common_only = {lbl: 100 for lbl in common_t[:10]}
    arch_rare_only = {lbl: 100 for lbl in top5_rare}
    arch_mid_unc_only = {lbl: 100 for lbl in mid5_unc}
    arch_broad = {lbl: 80 for lbl in top5_rare}
    arch_broad.update({lbl: 0 for lbl in mid5_unc})
    arch_broad.update({lbl: 0 for lbl in common_t[:10]})
    # Sense 1: raise already-rated common topics from 0 -> +80
    arch_broad_raise_common = dict(arch_broad)
    for lbl in common_t[:10]:
        arch_broad_raise_common[lbl] = 80
    # Sense 2: newly rate 10 additional unrated common topics at +80
    arch_broad_add_common = dict(arch_broad)
    for lbl in common_t[10:20]:
        arch_broad_add_common[lbl] = 80
    arch_all_averse = {lbl: -80 for lbl in all_unc_10}
    arch_sparse_2 = {top5_rare[0]: 100, top5_rare[1]: 100}
    arch_sparse_2_plus1_zero = {top5_rare[0]: 100, top5_rare[1]: 100, top5_rare[2]: 0}

    k_co, nc_co, _, st_co = k2_kinkiness(arch_common_only, u1_audited, 5)
    k_ro, nc_ro, _, st_ro = k2_kinkiness(arch_rare_only, u1_audited, 5)
    k_mo, nc_mo, _, st_mo = k2_kinkiness(arch_mid_unc_only, u1_audited, 5)
    k_br, nc_br, _, st_br = k2_kinkiness(arch_broad, u1_audited, 5)
    k_br1, _, _, _ = k2_kinkiness(arch_broad_raise_common, u1_audited, 5)
    k_br2, _, _, _ = k2_kinkiness(arch_broad_add_common, u1_audited, 5)
    k_av, nc_av, _, st_av = k2_kinkiness(arch_all_averse, u1_audited, 5)
    k_sp2, nc_sp2, _, st_sp2 = k2_kinkiness(arch_sparse_2, u1_audited, 5)
    k_sp3, nc_sp3, _, st_sp3 = k2_kinkiness(arch_sparse_2_plus1_zero, u1_audited, 5)
    k_lim, nc_lim, _, st_lim = k2_kinkiness(arch_rare_only, u1_audited, 5, limits={top5_rare[0]})

    check("k2_v3_common_only_unavailable", k_co is None and st_co == "unavailable")
    check("k2_v3_rare_only_high", k_ro is not None and 90.0 < k_ro < 100.0 and st_ro == "eligible", f"k_ro={k_ro}")
    check("k2_v3_mod_only_lower", k_mo is not None and 0.0 < k_mo < 40.0 and st_mo == "eligible", f"k_mo={k_mo}")
    check("k2_v3_rare_strictly_exceeds_mod", k_ro > k_mo + 50.0, f"k_ro={k_ro}, k_mo={k_mo}")
    check("k2_v3_zero_dilution_sense1", abs(k_br - k_br1) < 1e-12)
    check("k2_v3_zero_dilution_sense2", abs(k_br - k_br2) < 1e-12)
    check("k2_v3_all_averse_zero", abs(k_av - 0.0) < 1e-12 and st_av == "eligible")
    check("k2_v3_sparse_2_blocked", st_sp2 == "sparse_unavailable")
    check("k2_v3_limit_excluded_from_e_unc", nc_lim == 4 and st_lim == "sparse_unavailable", f"nc_lim={nc_lim}, st={st_lim}")

    # Scale-consistency comparison: K2 with raw u_Q1 vs source-damped rho_T2 * u_Q1 (rho=0.75)
    u1_audited_rho75 = {k: 0.75 * v for k, v in u1_audited.items()}
    k_ro_rho75, _, _, _ = k2_kinkiness(arch_rare_only, u1_audited_rho75, 5)
    check("k2_v3_rho75_scales_linearly", abs(k_ro_rho75 - 0.75 * k_ro) < 1e-12)

    print(f"\n  [SYNTHETIC] K2 Archetype checks (exact Rev 4.1 K2 = sum(h*p+*u)/sum(h), T2 Audited M=219):")
    print(f"    Common-Only (+100 x10):   K2={k_co} ({st_co}, |E_unc|={nc_co})")
    print(f"    Rare-Only (+100 x5):      K2={k_ro:.2f}% ({st_ro}, |E_unc|={nc_ro}) [rho=0.75 damped: {k_ro_rho75:.2f}%]")
    print(f"    Mod-Only (+100 x5):       K2={k_mo:.2f}% ({st_mo}, |E_unc|={nc_mo})")
    print(f"    Rare-Only w/ 1 Limit:     K2={k_lim:.2f}% ({st_lim}, |E_unc|={nc_lim} -> blocked at min=5)")
    print(f"    Broad Kinkster base:      K2={k_br:.2f}% | raise common 0->+80: {k_br1:.2f}% | add 10 common +80: {k_br2:.2f}%")
    print(f"    All-Averse (-80 x10):     K2={k_av:.2f}% ({st_av}, |E_unc|={nc_av})")
    print(f"    Sparse-2 (+100 x2):       K2={k_sp2:.2f}% ({st_sp2}) -> +1 uncommon at 0: {k_sp3:.2f}% (swing {k_sp3-k_sp2:+.2f}pp!)")

    # Alias-duplication bias check on legacy M=271 vs audited M=219
    q_legacy = mid_rank_quantiles(legacy_counts)
    u1_legacy = {k: u_q1(q_legacy[k], len(legacy_counts))[0] for k in legacy_counts}
    arch_alias_dup = {
        "Bathroom Use Control": 100,
        "Watersports": 100,
        "Permission rituals": 100,
        "Public Play": 100,
        "Solitude": 100,
        "Formal etiquette": 100,
        "Creature fantasy": 100,
    }
    k_dup_aud, nc_dup_aud, _, st_dup_aud = k2_kinkiness(arch_alias_dup, u1_audited, 5)
    k_dup_leg, nc_dup_leg, _, st_dup_leg = k2_kinkiness(arch_alias_dup, u1_legacy, 5)
    check("k2_alias_duplication_legacy_inflates_e_unc", nc_dup_leg > nc_dup_aud, f"leg={nc_dup_leg}, aud={nc_dup_aud}")
    print(f"    [SYNTHETIC] Alias-collision test (7 proxy-vulnerable topics rated +100):")
    print(f"      Audited M=219: |E_unc|={nc_dup_aud} ({st_dup_aud}), K2={f'{k_dup_aud:.2f}%' if k_dup_aud is not None else 'n/a'}")
    print(f"      Legacy  M=271: |E_unc|={nc_dup_leg} ({st_dup_leg}), K2={f'{k_dup_leg:.2f}%' if k_dup_leg is not None else 'n/a'} (corrupted proxy inflation!)")

    # Test ALL 38 bundled Sexcapades samples as nonproduction test instruments
    samples = sx["samples"]
    check("bundled_samples_38", len(samples) == 38)
    print(f"\n  38 Bundled Sexcapades Samples (test instruments ONLY, never prevalence evidence):")
    for label_set, u_map in [
        ("v2 Joyal live", u_v2_joyal),
        ("v3 T2 Strict Direct (M=215)", u1_direct),
        ("v3 T2 Audited (+4 syn, M=219)", u1_audited),
        ("v3 T2 Audited rho=0.75 (M=219)", u1_audited_rho75),
        ("v3 Waterfall (T2* + T3)", u_v3_waterfall),
    ]:
        ge5 = ge8 = ge10 = 0
        e_counts = []
        k_vals = []
        for skey, sdata in samples.items():
            raw_r = sdata["payload"]["ratings"]
            r_by_lbl = {id_to_label[tid]: val for tid, val in raw_r.items() if tid in id_to_label}
            kv, n_unc, n_ev, st = k2_kinkiness(r_by_lbl, u_map, 5)
            e_counts.append(n_unc)
            if n_unc >= 5:
                ge5 += 1
                k_vals.append(kv)
            if n_unc >= 8:
                ge8 += 1
            if n_unc >= 10:
                ge10 += 1
        k_range = f"{min(k_vals):.1f}%..{max(k_vals):.1f}% (med {statistics.median(k_vals):.1f}%)" if k_vals else "none"
        print(f"    {label_set:32s}: |E_unc|>=5: {ge5:2d}/38 | >=8: {ge8:2d}/38 | >=10: {ge10:2d}/38 | "
              f"min/med/max |E_unc|={min(e_counts)}/{int(statistics.median(e_counts))}/{max(e_counts)} | "
              f"K2(>=5)={k_range}")

    # Print sample-by-sample K2 spotlight (10 diverse samples) under v3 T2 Audited vs Legacy Uncleaned Aliases
    print("\n  Sample spotlight (T2 Audited M=219 vs Uncleaned Legacy Aliases M=271 vs v2 Joyal):")
    sample_rows = []
    for skey, sdata in samples.items():
        raw_r = sdata["payload"]["ratings"]
        r_by_lbl = {id_to_label[tid]: val for tid, val in raw_r.items() if tid in id_to_label}
        k_aud, n_aud, _, _ = k2_kinkiness(r_by_lbl, u1_audited, 5)
        k_leg, n_leg, _, _ = k2_kinkiness(r_by_lbl, u1_legacy, 5)
        k_v2, n_v2, _, _ = k2_kinkiness(r_by_lbl, u_v2_joyal, 5)
        sample_rows.append((sdata["name"], len(r_by_lbl), n_aud, k_aud, n_leg, k_leg, n_v2, k_v2))
    sample_rows.sort(key=lambda x: -(x[3] if x[3] is not None else -1.0))
    for row in sample_rows[:5] + sample_rows[-5:]:
        ka = f"{row[3]:5.1f}%" if row[3] is not None else "  n/a "
        kl = f"{row[5]:5.1f}%" if row[5] is not None else "  n/a "
        kv = f"{row[7]:5.1f}%" if row[7] is not None else "  n/a "
        print(f"    {row[0]:24s} (rated={row[1]:3d}) | T2* n={row[2]:2d} K2={ka} | Legacy n={row[4]:2d} K2={kl} | v2 n={row[6]:2d} K2={kv}")

    # Stability test: exact Rev 4.1 K2 = 100 * sum(p+ * u) / |E_unc|
    # Profile with n_u uncommon topics at mean p+*u = 0.60 (K2 = 60.0%), adding 1 uncommon topic at 0 vs extreme rare +100 (u=0.95)
    print("\n  K2 denominator-stability check (exact Rev 4.1 K2=60.0%; +1 uncommon at 0 vs +1 rare u=0.95 at +100):")
    for n_u in [3, 5, 8, 12, 20]:
        num0 = n_u * 0.60
        k_plus0 = 100.0 * num0 / (n_u + 1)
        k_plus100 = 100.0 * (num0 + 0.95 * 1.0) / (n_u + 1)
        print(f"    |E_unc|={n_u:2d} (K2=60.0%): +1 topic at 0 -> {k_plus0:5.2f}% ({k_plus0-60:+.2f}pp) | +1 rare(+100, u=.95) -> {k_plus100:5.2f}% ({k_plus100-60:+.2f}pp)")

    # -----------------------------------------------------------------------
    # 10. Owner-Ruled v3 §7 Calibration Checks (YOBICHE-2026-12-02-V3-RULINGS)
    # -----------------------------------------------------------------------
    print("\n--- SECTION H: OWNER-RULED v3 §7 CALIBRATION CHECKS ---")
    # Ruling 3: Audited M=219 (Formicophilia accepted) vs M=218 sensitivity
    audited_218 = {k: v for k, v in audited_counts.items() if k != "Formicophilia"}
    check("audited_without_formicophilia_218", len(audited_218) == 218)
    q219_map = mid_rank_quantiles(audited_counts)
    q218_map = mid_rank_quantiles(audited_218)
    max_dq_218 = max(abs(q219_map[k] - q218_map[k]) for k in audited_218)
    max_drar_218 = max(
        abs(rar_from_u(u_q1(q219_map[k], 219)[0], cap=1.60, rho=0.75)
            - rar_from_u(u_q1(q218_map[k], 218)[0], cap=1.60, rho=0.75))
        for k in audited_218
    )
    check("m218_vs_m219_max_dq_tiny", max_dq_218 < 0.005, f"max_dq={max_dq_218:.6f}")
    check("m218_vs_m219_max_drar_tiny", max_drar_218 < 0.008, f"max_drar={max_drar_218:.6f}")

    # Q3 drift on audited M=219 (0.0702)
    q3_base_219 = compute_q3_map(audited_counts)
    q3_log_219 = compute_q3_map({k: math.log1p(v) for k, v in audited_counts.items()})
    max_q3_drift_219 = max(abs(q3_base_219[k] - q3_log_219[k]) for k in audited_counts)
    check("q3_m219_drift_0_0702", abs(max_q3_drift_219 - 0.0702) < 0.0005, f"got {max_q3_drift_219:.4f}")

    # Ruling 1 & 6: rho_T2 = 0.75, Q1 defaults, cap C = 1.60 (Tier 2 ceiling 1.45)
    check("ruled_rho_t2_ceiling_1_45", abs(1.0 + (1.60 - 1.0) * 0.75 - 1.45) < 1e-12)
    check("ruled_t2_retifism_1_4401", abs(rar_from_u(u1_audited["Retifism"], cap=1.60, rho=0.75) - 1.4401) < 0.0001)

    # Ruling 2: rho_T3 = 0.25 (Tier 3 ceiling 1.15; all 15 FetLife-unmapped Joyal live topics)
    check("ruled_rho_t3_ceiling_1_15", abs(1.0 + (1.60 - 1.0) * 0.25 - 1.15) < 1e-12)
    t3_unmapped_expected = {
        "Watersports": 1.1177,
        "Heels & boots": 1.0562,
        "Swinging": 1.0449,
        "Private Media": 1.0273,
        "Group encounters": 1.0270,
        "Age gap": 1.0169,
        "Watching & being watched": 1.0031,
        "Anal sex": 1.0009,
        "Authority roles": 1.0000,
        "Celebrity fantasy": 1.0000,
        "Handjobs": 1.0000,
        "Oral sex": 1.0000,
        "Public Play": 1.0000,
        "Strangers fantasy": 1.0000,
        "Threesomes": 1.0000,
    }
    t3_unmapped_actual = [lbl for lbl in live_prev if lbl not in audited_counts]
    check("ruled_t3_unmapped_count_15", len(t3_unmapped_actual) == 15, f"got {len(t3_unmapped_actual)}")
    for lbl, exp_r in t3_unmapped_expected.items():
        r_25, _, _, _ = r1_rar_from_pct(live_prev[lbl]["pct"], 1516.0, cap=1.60, rho=0.25)
        check(f"ruled_t3_rho25_{lbl}", abs(r_25 - exp_r) < 0.0001, f"got {r_25:.4f} vs {exp_r:.4f}")

    # Composite proxy exact cluster-budget normalization eta_proxy = 1/k at ruled rho_T3 = 0.25 (6 Joyal 27.0% topics)
    rar_j27_t3_25, u_j27, _, _ = r1_rar_from_pct(27.0, 1516.0, cap=1.60, rho=0.25)
    k_cluster = 6
    per_topic_rar_budget_25 = 1.0 + (1.60 - 1.0) * 0.25 * (1.0 / k_cluster) * u_j27
    collective_excess_25 = k_cluster * (per_topic_rar_budget_25 - 1.0)
    single_topic_excess_25 = rar_j27_t3_25 - 1.0
    check("ruled_composite_proxy_cluster_budget_exact", abs(collective_excess_25 - single_topic_excess_25) < 1e-12,
          f"collective={collective_excess_25:.6f} vs single={single_topic_excess_25:.6f}")
    check("ruled_composite_proxy_per_topic_rar_1_0094", abs(per_topic_rar_budget_25 - 1.0094) < 0.0001,
          f"got {per_topic_rar_budget_25:.4f}")

    # Ruling 4: Option B linear ramp transition (n_t in [30, 200]) exact verification
    def opt_b_rar(u_fb_eff, p_t1, nt):
        u_t1 = r1_prevalence_u(p_t1 * nt, nt)[0] if nt >= 30 else 0.0
        lam = 0.0 if nt < 30 else min(1.0, (nt - 30) / 170.0)
        return 1.0 + 0.6 * (lam * u_t1 + (1.0 - lam) * u_fb_eff)

    ws_u_fb_25 = r1_prevalence_u(0.064 * 1516, 1516)[0] * 0.25
    ws_ramp_pts = [opt_b_rar(ws_u_fb_25, 0.12, nt) for nt in [0, 30, 50, 100, 150, 200, 500]]
    check("ruled_opt_b_watersports_monotonic_no_dip", all(ws_ramp_pts[i] <= ws_ramp_pts[i + 1] + 1e-12 for i in range(len(ws_ramp_pts) - 1)))
    check("ruled_opt_b_watersports_n30_1_118", abs(ws_ramp_pts[1] - 1.1177) < 0.0005, f"got {ws_ramp_pts[1]:.4f}")
    check("ruled_opt_b_watersports_n100_1_158", abs(ws_ramp_pts[3] - 1.158) < 0.001, f"got {ws_ramp_pts[3]:.4f}")
    check("ruled_opt_b_watersports_n150_1_220", abs(ws_ramp_pts[4] - 1.220) < 0.001, f"got {ws_ramp_pts[4]:.4f}")
    check("ruled_opt_b_watersports_n200_1_292", abs(ws_ramp_pts[5] - 1.292) < 0.001, f"got {ws_ramp_pts[5]:.4f}")
    ret_ramp_100 = opt_b_rar(u1_audited["Retifism"] * 0.75, 0.04, 100)
    ret_ramp_150 = opt_b_rar(u1_audited["Retifism"] * 0.75, 0.04, 150)
    check("ruled_opt_b_retifism_n100_1_375", abs(ret_ramp_100 - 1.375) < 0.001, f"got {ret_ramp_100:.4f}")
    check("ruled_opt_b_retifism_n150_1_368", abs(ret_ramp_150 - 1.368) < 0.001, f"got {ret_ramp_150:.4f}")

    # Ruling 5: n_min_unc = 8 & Option K-A (raw u(t) + explicit provisional badge)
    u_v3_waterfall_ruled = dict(u1_audited)
    for lbl, u_j in u_v2_joyal.items():
        if lbl not in u_v3_waterfall_ruled:
            u_v3_waterfall_ruled[lbl] = u_j  # Option K-A uses raw u(t); Tier 3 disclosed on badge/receipt
    u_v3_waterfall_t3_25 = dict(u1_audited)
    for lbl, u_j in u_v2_joyal.items():
        if lbl not in u_v3_waterfall_t3_25:
            u_v3_waterfall_t3_25[lbl] = 0.25 * u_j

    arch_7_unc = {lbl: 100 for lbl in uncommon_t[:7]}
    arch_8_unc = {lbl: 100 for lbl in uncommon_t[:8]}
    _, nc7, _, st7 = k2_kinkiness(arch_7_unc, u1_audited, min_unc_topics=8)
    _, nc8, _, st8 = k2_kinkiness(arch_8_unc, u1_audited, min_unc_topics=8)
    check("ruled_k2_gate8_blocks_7", nc7 == 7 and st7 == "sparse_unavailable")
    check("ruled_k2_gate8_allows_8", nc8 == 8 and st8 == "eligible")

    for wf_name, wf_map in [
        ("K2 Waterfall strict K-A raw u (gate=8)", u_v3_waterfall_ruled),
        ("K2 Waterfall T3*0.25 damped (gate=8)", u_v3_waterfall_t3_25),
        ("K2 T2* Audited only (gate=8)", u1_audited),
    ]:
        k8_vals = []
        for skey, sdata in samples.items():
            r_by_lbl = {id_to_label[tid]: val for tid, val in sdata["payload"]["ratings"].items() if tid in id_to_label}
            kv, n_unc, _, st = k2_kinkiness(r_by_lbl, wf_map, min_unc_topics=8)
            if st == "eligible":
                k8_vals.append(kv)
        print(f"  {wf_name:40s}: eligible={len(k8_vals):2d}/38 | range={min(k8_vals):.1f}%..{max(k8_vals):.1f}% (med {statistics.median(k8_vals):.1f}%)")
        if wf_name.startswith("K2 T2*"):
            check("ruled_k2_t2_gate8_24_of_38", len(k8_vals) == 24, f"got {len(k8_vals)}")
        else:
            check(f"ruled_k2_wf_gate8_27_of_38_{wf_name[:20]}", len(k8_vals) == 27, f"got {len(k8_vals)}")

    print(f"  M=218 vs M=219: max|Δq|={max_dq_218:.4f}, max|Δrar|={max_drar_218:.4f}; Q3 M=219 drift={max_q3_drift_219:.4f}")
    print(f"  Ruled Tier 3 (rho_T3=0.25, ceiling 1.15): Watersports=1.1177, Heels & boots=1.0562, Swinging=1.0449")
    print(f"  Composite proxy (k=6, Joyal 27.0%, ruled rho_T3=0.25): per-topic rar={per_topic_rar_budget_25:.4f}, collective excess=+{collective_excess_25:.4f}")

    print("\n" + "=" * 78)
    print(f"SUMMARY: {CHECKS_PASSED} checks passed, {CHECKS_FAILED} checks failed.")
    print("=" * 78)
    if CHECKS_FAILED > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
