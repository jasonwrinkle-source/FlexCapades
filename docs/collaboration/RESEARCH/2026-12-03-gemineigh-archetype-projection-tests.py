#!/usr/bin/env python3
"""
Reproducible Verification Suite — Rev 4.2 Archetype Projection Math Model
Author: Gemineigh (Gemini)
Date: 2026-12-03
Status: Research / Verification Only (Non-Production)

Verifies every claim, theorem, and numeric table in:
  docs/collaboration/RESEARCH/2026-12-03-gemineigh-archetype-projection-rev42-model.md

Imports the Rev 4.2 reference pair engine directly from:
  docs/collaboration/RESEARCH/2026-12-02-grok-rev42-pair-engine.py

Python 3 standard library only; deterministic; no network; reads app/data/skins/*.json.
Usage:
  python3 docs/collaboration/RESEARCH/2026-12-03-gemineigh-archetype-projection-tests.py
"""
import importlib.util
import json
import math
import os
import random
import re
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SKINS_DIR = os.path.join(REPO_ROOT, "app", "data", "skins")
REV42_PATH = os.path.join(HERE, "2026-12-02-grok-rev42-pair-engine.py")

spec = importlib.util.spec_from_file_location("rev42_engine", REV42_PATH)
rev42 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rev42)


def js_round(x):
    return int(math.floor(x + 0.5))


def js_parse_float(s):
    """Exact JS parseFloat leading-numeric semantics (e.g., '2020s' -> 2020.0)."""
    m = re.match(r"\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?", s)
    return float(m.group(0)) if m else float("-inf")


def load_skin(skin_name):
    path = os.path.join(SKINS_DIR, f"{skin_name}.json")
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def select_headline_keys(samples):
    """Exact Palimpsest stack scoping from app/js/modules/06d3-profile-about.js (lines 312-336)."""
    stack_groups = {}
    stack_order = []
    headline_keys = []
    hist_keys = []
    for key, entry in samples.items():
        if not entry or entry.get("legacyOnly") or not entry.get("payload") or not entry["payload"].get("ratings"):
            continue
        sk = entry.get("stackKey") or entry.get("stack")
        if sk:
            if sk not in stack_groups:
                stack_groups[sk] = []
                stack_order.append(sk)
            stack_groups[sk].append(key)
        elif entry.get("kind") != "sample":
            headline_keys.append(key)

    def layer_value(entry):
        d = str(entry.get("date") if entry and entry.get("date") is not None else "").strip()
        if d.lower() == "present":
            return float("inf")
        return js_parse_float(d)

    for sk in stack_order:
        keys = stack_groups[sk]
        top_key = keys[0]
        for k in keys:
            if layer_value(samples[k]) > layer_value(samples[top_key]):
                top_key = k
        headline_keys.append(top_key)
        for k in keys:
            if k != top_key:
                hist_keys.append(k)
    return headline_keys, hist_keys


def legacy_topic_sim(ra, rb):
    """Exact legacy per-topic similarity matching 06d3-profile-about.js & sxPoleAgreement."""
    fa, fb = ra["family"], rb["family"]
    if not ra["rated"] or not rb["rated"] or fa != fb or fa is None:
        return None
    if fa == "line":
        if ra["line"] is not None and rb["line"] is not None:
            return 1.0 - abs(ra["line"] - rb["line"]) / 200.0
        return None
    if fa == "placement":
        for field in ("adv", "rec"):
            pa, pb = ra[field], rb[field]
            if pa is not None and pb is not None:
                keys = set(pa.keys()) | set(pb.keys())
                if keys:
                    s = sum(abs(pa.get(k, 0.0) - pb.get(k, 0.0)) for k in keys)
                    return 1.0 - (s / len(keys)) / 200.0
        return None
    if fa == "polevector":
        pa, pb = ra["poles"], rb["poles"]
        if pa is not None and pb is not None:
            keys = set(pa.keys()) | set(pb.keys())
            if keys:
                s = sum(abs(pa.get(k, 0.0) - pb.get(k, 0.0)) for k in keys)
                return 1.0 - (s / len(keys)) / 200.0
        return None
    if fa == "flank":
        diffs = []
        if ra["give"] is not None and rb["give"] is not None:
            diffs.append(abs(ra["give"] - rb["give"]))
        if ra["receive"] is not None and rb["receive"] is not None:
            diffs.append(abs(ra["receive"] - rb["receive"]))
        if diffs:
            return 1.0 - (sum(diffs) / len(diffs)) / 200.0
        return None
    return None


def precompute_skin(skin_name):
    sj = load_skin(skin_name)
    cat = rev42.Catalog(sj)
    rar, rinfo = rev42.rarity_table(sj, cat)
    samples = sj["samples"]
    headline_keys, hist_keys = select_headline_keys(samples)

    norm = {}
    comp = {}
    marks_cache = {}
    for k, entry in samples.items():
        p = entry.get("payload") or {}
        r_map, c_map, m_map = {}, {}, {}
        for tid in cat.order:
            nr = rev42.normalize(tid, (p.get("ratings") or {}).get(tid), cat)
            r_map[tid] = nr
            c_map[tid] = rev42.signed_components(nr) if nr["rated"] else {}
            m_map[tid] = rev42.marks(p, cat, tid)
        norm[k] = r_map
        comp[k] = c_map
        marks_cache[k] = m_map

    # Cross-archetype per-topic dispersion (computed strictly over headline_keys)
    disp_var = {}
    comp_mean = {}
    for tid in cat.order:
        arch_vecs = [
            comp[ak][tid]
            for ak in headline_keys
            if norm[ak][tid]["rated"] and not marks_cache[ak][tid][0] and comp[ak][tid]
        ]
        all_ck = sorted({ck for v in arch_vecs for ck in v})
        if len(arch_vecs) >= 2 and all_ck:
            variances = []
            cmean = {}
            for ck in all_ck:
                vals = [v[ck] for v in arch_vecs if ck in v]
                if len(vals) >= 2:
                    mu = sum(vals) / len(vals)
                    var = sum((x - mu) ** 2 for x in vals) / len(vals)
                    variances.append(var / 10000.0)
                    cmean[ck] = mu
                elif len(vals) == 1:
                    cmean[ck] = vals[0]
            disp_var[tid] = sum(variances) / len(variances) if variances else 0.0
            comp_mean[tid] = cmean
        else:
            disp_var[tid] = 0.0
            comp_mean[tid] = {}

    return {
        "skin": skin_name,
        "sj": sj,
        "cat": cat,
        "rar": rar,
        "rinfo": rinfo,
        "samples": samples,
        "headline_keys": headline_keys,
        "hist_keys": hist_keys,
        "norm": norm,
        "comp": comp,
        "marks": marks_cache,
        "disp_var": disp_var,
        "comp_mean": comp_mean,
    }


def score_legacy_pair(cache, uk, ak):
    cat = cache["cat"]
    nu, na = cache["norm"][uk], cache["norm"][ak]
    mu, ma = cache["marks"][uk], cache["marks"][ak]
    sims = []
    for tid in cat.order:
        ra, rb = nu[tid], na[tid]
        la, _, fna, _ = mu[tid]
        lb, _, fnb, _ = ma[tid]
        if not (ra["rated"] and rb["rated"]) or la or lb or fna or fnb:
            continue
        s = legacy_topic_sim(ra, rb)
        if s is not None:
            sims.append((tid, cat.topics[tid].get("name", tid), s))
    if not sims:
        return None
    raw = 100.0 * sum(x[2] for x in sims) / len(sims)
    sims_sorted = sorted(sims, key=lambda x: (-x[2], x[1]))
    strong = [x for x in sims_sorted if x[2] >= 0.5]
    drivers = [x[1] for x in (strong if strong else sims_sorted)[:3]]
    return {"score": js_round(raw), "raw": raw, "shared": len(sims), "drivers": drivers}


def score_rev42_kernel(cache, uk, ak, weight_mode="disp_std", tau_n=8, use_rar=False, signed=True):
    """
    Rev 4.2 Normalized Net Kernel:
      K_net(u, a) = sum_t W_t * (s_dot(u,a;t) - s_minus_mean(u,a;t))
                    / sqrt( (sum_t W_t * e_u(t)) * (sum_t W_t * e_a(t)) )
      Signed Score (owner-ruled default, signed=True):
        Score = 100 * K_net * min(1, |S| / min(tau_n, |U_pair|))
      Clamped Score (reference comparison, signed=False):
        Score = 100 * max(0, K_net) * min(1, |S| / min(tau_n, |U_pair|))

    Note on |U_pair|: per-pair count of user-rated topics not limit-blocked by either u or a.
    Note on Arm B (use_rar=True): when enabled, w_eff = w * rr is applied symmetrically to
    s_dot, s_minus_mean, e_u, and e_a so the Cauchy-Schwarz [-1, +1] bound holds strictly
    even under signed display on mixed multi-component topics. Production default is Arm A
    pure (use_rar=False).

    weight_mode:
      - "share"    : W_t = share(t) * fav                      (K_net+, strictly pair-local)
      - "disp_std" : W_t = share(t) * fav * sqrt(disp_var(t))  (Ks_net+, owner-ruled)
      - "disp_var" : W_t = share(t) * fav * disp_var(t)        (Kd_net+, ruled out; comparison only)

    Guard: if all shared topics have zero dispersion under disp_std/disp_var,
    falls back cleanly to weight_mode="share" (never divides by zero).
    """
    cat = cache["cat"]
    rar = cache["rar"] if use_rar else None
    nu, na = cache["norm"][uk], cache["norm"][ak]
    mu, ma = cache["marks"][uk], cache["marks"][ak]
    cu, ca = cache["comp"][uk], cache["comp"][ak]

    u_rated_n = 0
    rows = []
    for tid in cat.order:
        ra, rb = nu[tid], na[tid]
        la, fa, _, _ = mu[tid]
        lb, fb, _, _ = ma[tid]
        if la or lb:
            continue
        if ra["rated"] and cu[tid]:
            u_rated_n += 1
        if not (ra["rated"] and rb["rated"]):
            continue
        c_a, c_b = cu[tid], ca[tid]
        common = [k for k in c_a if k in c_b]
        if not common:
            continue
        dt = rev42.circledot(ra, rb)
        mn = rev42.circleminus(ra, rb)
        s_dot = dt["s"]
        c_mins = [min(abs(c_a[k]), abs(c_b[k])) / 100.0 if c_a[k] * c_b[k] < 0 else 0.0 for k in common]
        s_min_m = sum(c_mins) / len(common)
        eu = sum(abs(c_a[k]) for k in common) / (100.0 * len(common))
        ea = sum(abs(c_b[k]) for k in common) / (100.0 * len(common))
        base_w = cat.share[tid] * (rev42.FAV if (fa or fb) else 1.0)
        rr = (
            rar[tid]["rar"]
            if (rar and dt["sPos"] is not None and dt["sPos"] >= rev42.TAU - rev42.TIE_EPS)
            else 1.0
        )
        rows.append((tid, cat.topics[tid].get("name", tid), base_w, rr, cache["disp_var"][tid], s_dot, s_min_m, mn["s"], eu, ea))

    if not rows:
        return None

    def agg_with(mode):
        w_dot = w_min_m = w_eu = w_ea = 0.0
        for tid, name, base_w, rr, dv, s_dot, s_min_m, s_min_x, eu, ea in rows:
            if mode == "share":
                w = base_w
            elif mode == "disp_std":
                w = base_w * math.sqrt(dv)
            elif mode == "disp_var":
                w = base_w * dv
            else:
                raise ValueError(mode)
            w_eff = w * rr
            w_dot += w_eff * s_dot
            w_min_m += w_eff * s_min_m
            w_eu += w_eff * eu
            w_ea += w_eff * ea
        return w_dot, w_min_m, w_eu, w_ea

    w_dot, w_min_m, w_eu, w_ea = agg_with(weight_mode)
    denom = math.sqrt(w_eu * w_ea)
    if denom <= 0.0 and weight_mode != "share":
        # Zero-dispersion fallback guard
        w_dot, w_min_m, w_eu, w_ea = agg_with("share")
        denom = math.sqrt(w_eu * w_ea)
    if denom <= 0.0:
        return None

    k_dot = w_dot / denom
    k_net = (w_dot - w_min_m) / denom
    shared_n = len(rows)
    eff_tau = min(tau_n, max(1, u_rated_n)) if tau_n > 0 else 1
    ramp = min(1.0, shared_n / eff_tau) if tau_n > 0 else 1.0
    raw = 100.0 * (k_net if signed else max(0.0, k_net)) * ramp
    return {
        "score": js_round(raw),
        "raw": raw,
        "k_dot": k_dot,
        "k_net": k_net,
        "shared": shared_n,
        "ramp": ramp,
        "rows": rows,
    }


def score_raw_rev42_pair(cache, uk, ak):
    pa = cache["samples"][uk]["payload"]
    pb = cache["samples"][ak]["payload"]
    pr = rev42.pair_compute(cache["cat"], pa, pb, rar=None, detail=True)
    ms_dot = pr["dot"]["MS"] or 0.0
    fs_dot = pr["dot"]["FS"] or 0.0
    w_sum = w_dot = w_min = 0.0
    for row in pr["rows"]:
        sd = row["dot"]["s"]
        sm = row["minus"]["s"]
        if sd is not None and sm is not None:
            w = row["w"]
            w_sum += w
            w_dot += w * sd
            w_min += w * sm
    if w_sum <= 0:
        return None
    e_dot = w_dot / w_sum
    e_net = (1.0 + (w_dot - w_min) / w_sum) / 2.0
    return {
        "MS_dot": js_round(100.0 * ms_dot),
        "MSxFS_dot": js_round(100.0 * ms_dot * fs_dot),
        "E_dot": js_round(100.0 * e_dot),
        "E_net": js_round(100.0 * e_net),
    }


def score_cos_cent(cache, uk, ak):
    cat = cache["cat"]
    nu, na = cache["norm"][uk], cache["norm"][ak]
    mu, ma = cache["marks"][uk], cache["marks"][ak]
    cu, ca = cache["comp"][uk], cache["comp"][ak]
    num = uu = aa = 0.0
    for tid in cat.order:
        if not (nu[tid]["rated"] and na[tid]["rated"]):
            continue
        if mu[tid][0] or ma[tid][0]:
            continue
        c_a, c_b = cu[tid], ca[tid]
        common = [k for k in c_a if k in c_b]
        cmean = cache["comp_mean"].get(tid, {})
        xy = xx = yy = 0.0
        n = 0
        for k in common:
            if k in cmean:
                dx = (c_a[k] - cmean[k]) / 100.0
                dy = (c_b[k] - cmean[k]) / 100.0
                xy += dx * dy
                xx += dx * dx
                yy += dy * dy
                n += 1
        if n > 0:
            w = cat.share[tid]
            num += w * (xy / n)
            uu += w * (xx / n)
            aa += w * (yy / n)
    if uu <= 0 or aa <= 0:
        return None
    val = num / math.sqrt(uu * aa)
    return js_round(100.0 * max(0.0, val))


def rank_profile(cache, uk, scorer):
    arr = []
    for ak in cache["headline_keys"]:
        r = scorer(cache, uk, ak)
        if r is not None:
            arr.append((r["score"], r["raw"], ak, cache["samples"][ak]["name"], r["shared"], r))
    arr.sort(key=lambda x: (-x[0], x[3]))
    return arr


def distinctive_drivers_and_divergences(cache, uk, weight_mode="disp_std", tau_n=8):
    hl = cache["headline_keys"]
    res_by_ak = {}
    dot_by_tid = {}
    for ak in hl:
        r = score_rev42_kernel(cache, uk, ak, weight_mode=weight_mode, tau_n=tau_n)
        if r:
            res_by_ak[ak] = r
            for row in r["rows"]:
                tid, name, base_w, rr, dv, s_dot, s_min_m, s_min_x, eu, ea = row
                dot_by_tid.setdefault(tid, []).append(s_dot)
    mean_dot = {tid: sum(vs) / len(vs) for tid, vs in dot_by_tid.items()}
    ranked = sorted(res_by_ak.items(), key=lambda kv: (-kv[1]["score"], cache["samples"][kv[0]]["name"]))[:5]
    out = []
    for ak, r in ranked:
        dist_rows = []
        div_rows = []
        for tid, name, base_w, rr, dv, s_dot, s_min_m, s_min_x, eu, ea in r["rows"]:
            ex = s_dot - mean_dot.get(tid, 0.0)
            if s_dot >= rev42.TAU and ex > 0:  # Only above-pool affinity distinguishes a driver.
                dist_rows.append((ex * math.sqrt(dv + 1e-6), ex, s_dot, name))
            if s_min_x >= rev42.TAU:
                div_rows.append((s_min_x, name))
        dist_rows.sort(key=lambda x: (-x[0], x[3]))
        div_rows.sort(key=lambda x: (-x[0], x[1]))
        out.append({
            "key": ak,
            "name": cache["samples"][ak]["name"],
            "score": r["score"],
            "shared": r["shared"],
            "distinctive": [(x[3], round(x[1], 2)) for x in dist_rows[:3]],
            "diverges": [(x[1], round(x[0], 2)) for x in div_rows[:2]],
        })
    return out


def main():
    print("Loading all 25 FlexCapades skins...")
    caches = {sk: precompute_skin(sk) for sk in rev42.SKINS}
    c_sex = caches["sexcapades"]
    c_pol = caches["poliscapades"]
    c_qst = caches["questcapades"]

    # ------------------------------------------------------------------
    # CHECK 1: Exact replication of YoBiche's legacy baseline (6 anchors)
    # ------------------------------------------------------------------
    expected_legacy = [
        (c_sex, "adam", 4),
        (c_sex, "sadist", 6),
        (c_sex, "masochist", 7),
        (c_pol, "pol-democrat", 12),
        (c_pol, "pol-republican", 15),
        (c_pol, "pol-libertarian", 16),
    ]
    for cache, uk, exp_sp in expected_legacy:
        arr = rank_profile(cache, uk, score_legacy_pair)
        sp5 = arr[0][0] - arr[4][0]
        assert sp5 == exp_sp, f"Legacy mismatch on {cache['skin']}/{uk}: got {sp5}, expected {exp_sp}"
    print("[PASS] Check 1: Legacy baseline exact replication (Sex 4/6/7, Polis 12/15/16).")

    # ------------------------------------------------------------------
    # CHECK 2: Louder-Beats-Exact algebraic theorem & raw Rev 4.2 failures
    # ------------------------------------------------------------------
    s_50_50 = (1.0 - abs(50 - 50) / 200.0) * math.sqrt(50 * 50) / 100.0
    s_50_100 = (1.0 - abs(50 - 100) / 200.0) * math.sqrt(50 * 100) / 100.0
    assert abs(s_50_50 - 0.50) < 1e-12
    assert s_50_100 > s_50_50 and abs(s_50_100 - 0.5303300858899107) < 1e-12

    raw_fails = {"MS_dot": 0, "MSxFS_dot": 0, "E_dot": 0, "E_net": 0}
    norm_fails = {"K_net+": 0, "Ks_net+": 0, "Kd_net+": 0}
    non_self_ties_100 = {"K_net+": 0, "Ks_net+": 0, "Kd_net+": 0}
    sp5_corpus = {k: [] for k in ("Legacy", "K_net+", "Ks_net+", "Kd_net+")}
    ns5_corpus = {k: [] for k in ("Legacy", "K_net+", "Ks_net+", "Kd_net+")}
    total_hl = 0
    bound_violations = 0

    for sk, cache in caches.items():
        hl = cache["headline_keys"]
        if len(hl) < 5:
            continue
        for uk in hl:
            total_hl += 1
            raw_b = {m: [] for m in raw_fails}
            norm_b = {m: [] for m in norm_fails}
            leg_b = []
            for ak in hl:
                aname = cache["samples"][ak]["name"]
                rr = score_raw_rev42_pair(cache, uk, ak)
                if rr:
                    for m in raw_fails:
                        raw_b[m].append((rr[m], ak, aname))
                lr = score_legacy_pair(cache, uk, ak)
                if lr:
                    leg_b.append((lr["score"], ak, aname))
                for m, wm in (("K_net+", "share"), ("Ks_net+", "disp_std"), ("Kd_net+", "disp_var")):
                    kr = score_rev42_kernel(cache, uk, ak, weight_mode=wm, tau_n=8, signed=True)
                    if kr:
                        if kr["k_net"] < -1.0 - 1e-12 or kr["k_net"] > 1.0 + 1e-12:
                            bound_violations += 1
                        if kr["k_dot"] < -1e-12 or kr["k_dot"] > 1.0 + 1e-12:
                            bound_violations += 1
                        if kr["score"] < -100 or kr["score"] > 100:
                            bound_violations += 1
                        norm_b[m].append((kr["score"], ak, aname))
            for m in raw_fails:
                arr = sorted(raw_b[m], key=lambda x: (-x[0], x[2]))
                if arr[0][1] != uk:
                    raw_fails[m] += 1
            leg_arr = sorted(leg_b, key=lambda x: (-x[0], x[2]))
            sp5_corpus["Legacy"].append(leg_arr[0][0] - leg_arr[4][0])
            ns_leg = [x for x in leg_arr if x[1] != uk]
            if len(ns_leg) >= 5:
                ns5_corpus["Legacy"].append(ns_leg[0][0] - ns_leg[4][0])
            for m in norm_fails:
                arr = sorted(norm_b[m], key=lambda x: (-x[0], x[2]))
                if arr[0][1] != uk or arr[0][0] != 100:
                    norm_fails[m] += 1
                # Explicit non-self 100% tie check (do not rely on alphabetical tie-break)
                non_self_ties_100[m] += sum(1 for x in arr if x[1] != uk and x[0] == 100)
                sp5_corpus[m].append(arr[0][0] - arr[4][0])
                ns = [x for x in arr if x[1] != uk]
                if len(ns) >= 5:
                    ns5_corpus[m].append(ns[0][0] - ns[4][0])

    assert total_hl == 333, f"Expected 333 headline archetypes, got {total_hl}"
    assert bound_violations == 0, f"Cauchy-Schwarz / [-100,+100] bound violated {bound_violations} times!"
    assert raw_fails == {"MS_dot": 90, "MSxFS_dot": 36, "E_dot": 35, "E_net": 32}, f"Raw fails: {raw_fails}"
    assert norm_fails == {"K_net+": 0, "Ks_net+": 0, "Kd_net+": 0}, f"Norm fails: {norm_fails}"
    assert non_self_ties_100 == {"K_net+": 0, "Ks_net+": 0, "Kd_net+": 0}, f"Non-self 100% ties: {non_self_ties_100}"
    print(f"[PASS] Check 2: Louder-beats-exact theorem & 25-skin signed self-projection "
          f"(raw fails: {raw_fails}; normalized fails: 0/333; non-self 100% ties: 0; bound violations: 0).")

    # ------------------------------------------------------------------
    # CHECK 3: Anchor profiles & 25-skin corpus spread summary
    # ------------------------------------------------------------------
    assert statistics.median(sp5_corpus["Legacy"]) == 12.0
    assert statistics.median(sp5_corpus["K_net+"]) == 31.0
    assert statistics.median(sp5_corpus["Ks_net+"]) == 33.0
    assert statistics.median(sp5_corpus["Kd_net+"]) == 37.0
    assert statistics.median(ns5_corpus["Legacy"]) == 4.0
    assert statistics.median(ns5_corpus["K_net+"]) == 15.0
    assert statistics.median(ns5_corpus["Ks_net+"]) == 16.0
    assert statistics.median(ns5_corpus["Kd_net+"]) == 19.0

    anchor_expected = [
        ("sexcapades", "adam",           (4,  14, 17, 18)),
        ("sexcapades", "sadist",         (6,  11, 10, 10)),
        ("sexcapades", "masochist",      (7,  11, 12, 12)),
        ("sexcapades", "eve",            (2,   5,  6,  8)),
        ("sexcapades", "submissive",     (7,  15, 17, 19)),
        ("poliscapades", "pol-democrat", (12, 23, 25, 27)),
        ("poliscapades", "pol-republican",(15, 57, 59, 59)),
        ("poliscapades", "pol-libertarian",(16, 33, 39, 43)),
        ("questcapades", "maren",        (2,   3, 11, 10)),
        ("questcapades", "theo",         (5,  15, 20, 23)),
        ("questcapades", "priya",        (2,   5, 12, 17)),
    ]
    print("\nAnchor Profile Top-5 Spreads (Legacy | K_net+ | Ks_net+ | Kd_net+):")
    for sk, uk, exp in anchor_expected:
        c = caches[sk]
        got = (
            rank_profile(c, uk, score_legacy_pair)[0][0] - rank_profile(c, uk, score_legacy_pair)[4][0],
            rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "share", 8))[0][0]
            - rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "share", 8))[4][0],
            rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8))[0][0]
            - rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8))[4][0],
            rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_var", 8))[0][0]
            - rank_profile(c, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_var", 8))[4][0],
        )
        assert got == exp, f"Anchor spread mismatch {sk}/{uk}: got {got}, expected {exp}"
        print(f"  {sk:12s} / {uk:15s} : {got[0]:2d} | {got[1]:2d} | {got[2]:2d} | {got[3]:2d}")
    print("[PASS] Check 3: All 11 anchor profiles & 25-skin corpus medians verified exact.")

    # ------------------------------------------------------------------
    # CHECK 4: Tiny-overlap (<8) artifact elimination & Arm A vs Arm B invariance
    # ------------------------------------------------------------------
    hl_sex = c_sex["headline_keys"]
    leg_tiny = ramp_tiny = 0
    for uk in hl_sex + ["adam", "eve"]:
        la = [x for x in rank_profile(c_sex, uk, score_legacy_pair) if x[2] != uk][:5]
        ka = [x for x in rank_profile(c_sex, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8)) if x[2] != uk][:5]
        leg_tiny += sum(1 for x in la if x[4] < 8)
        ramp_tiny += sum(1 for x in ka if x[4] < 8)
    assert leg_tiny == 14 and ramp_tiny == 1, f"Tiny overlap counts: leg={leg_tiny}, ramp={ramp_tiny}"

    # Verify Sadist #2 is no longer Roleplay Enthusiast (s=2)
    sad_top = rank_profile(c_sex, "sadist", lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8))[:5]
    assert all(x[2] != "roleplay-enthusiast" for x in sad_top)

    # Arm A vs Arm B on Sexcapades (1368 pairs)
    arm_deltas = []
    top1_flips = 0
    for uk in hl_sex + ["adam", "eve"]:
        a_arr = rank_profile(c_sex, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8, False))
        b_arr = rank_profile(c_sex, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8, True))
        if a_arr[0][2] != b_arr[0][2]:
            top1_flips += 1
        b_map = {x[2]: x[1] for x in b_arr}
        for x in a_arr:
            arm_deltas.append(abs(x[1] - b_map[x[2]]))
    assert top1_flips == 0 and max(arm_deltas) < 1.0 and statistics.mean(arm_deltas) < 0.1
    print(f"[PASS] Check 4: Tiny-overlap (<8) Sex slots 14/190 -> 1/190; "
          f"Arm A vs B mean |delta|={statistics.mean(arm_deltas):.2f}, max={max(arm_deltas):.2f}, flips=0/38.")

    # ------------------------------------------------------------------
    # CHECK 5: Structural ceiling diagnostics & CosC+ pathology
    # ------------------------------------------------------------------
    for sk in ("discoursecapades", "metaindabacapades"):
        c = caches[sk]
        vals = [v for ak in c["headline_keys"] for tid in c["cat"].order for v in c["comp"][ak][tid].values()]
        assert all(v > 0 for v in vals), f"Expected 100% positive in {sk}"
    # Verify Maren drops to 31 under CosC+ and flips to Rules Lawyer
    maren_cos = sorted(
        [(score_cos_cent(c_qst, "maren", ak), ak, c_qst["samples"][ak]["name"]) for ak in c_qst["headline_keys"]],
        key=lambda x: (-x[0], x[2]),
    )
    assert maren_cos[0][0] == 31 and maren_cos[0][2] == "The Rules Lawyer", f"Got {maren_cos[0]}"
    print("[PASS] Check 5: 100%-positive Discourse/MetaIndaba ceiling & CosC+ Maren=31 (Rules Lawyer) verified.")

    # ------------------------------------------------------------------
    # CHECK 6: Distinctive Drivers + ⊖ Divergences & Zero-Dispersion Guard
    # ------------------------------------------------------------------
    dem_d = distinctive_drivers_and_divergences(c_pol, "pol-democrat", "disp_std", 8)
    prolife = next(x for x in dem_d if x["name"] == "Pro-Life Democrat")
    assert prolife["diverges"][0] == ("Abortion", 0.85), f"Unexpected Pro-Life Dem diverge: {prolife['diverges']}"
    green = next(x for x in dem_d if x["name"] == "Green Party platform")
    assert green["diverges"][0] == ("Alliances", 0.45), f"Unexpected Green diverge: {green['diverges']}"

    adam_d = distinctive_drivers_and_divergences(c_sex, "adam", "disp_std", 8)
    ss = next(x for x in adam_d if x["name"] == "Sensation Seeker")
    ss_names = {x[0] for x in ss["distinctive"]}
    assert ss_names == {"Electrical Play", "Temperature", "Cold Touch"}, f"Unexpected SS drivers: {ss_names}"

    # Zero-dispersion synthetic guard: zero out all disp_var temporarily and verify fallback returns exact share score
    orig_dv = c_pol["disp_var"]
    c_pol["disp_var"] = {tid: 0.0 for tid in orig_dv}
    r_guard = score_rev42_kernel(c_pol, "pol-democrat", "pol-republican", "disp_std", 8)
    c_pol["disp_var"] = orig_dv
    r_share = score_rev42_kernel(c_pol, "pol-democrat", "pol-republican", "share", 8)
    assert r_guard is not None and abs(r_guard["raw"] - r_share["raw"]) < 1e-12
    print("[PASS] Check 6: Rev 4.2 Distinctive Drivers + ⊖ Divergences & zero-dispersion fallback verified.")

    # ------------------------------------------------------------------
    # CHECK 7: Signed Ks_net+ behavior (owner ruling 2) + C4 threshold & C5 parseFloat
    # ------------------------------------------------------------------
    assert js_parse_float("2020s") == 2020.0 and js_parse_float("  -42.5x") == -42.5 and js_parse_float("none") == float("-inf")
    signed_neg_profiles = []
    signed_order_changes = 0
    for sk, cache in caches.items():
        hl = cache["headline_keys"]
        if len(hl) < 5:
            continue
        for uk in hl:
            sg = rank_profile(cache, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8, False, True))
            cl = rank_profile(cache, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8, False, False))
            if [x[2] for x in sg[:5]] != [x[2] for x in cl[:5]]:
                signed_order_changes += 1
            negs = [(x[2], x[0]) for x in sg[:5] if x[0] < 0]
            if negs:
                signed_neg_profiles.append((sk, uk, negs))
    assert len(signed_neg_profiles) == 6, f"Expected 6 profiles with negative signed top-5 scores, got {len(signed_neg_profiles)}: {signed_neg_profiles}"
    assert signed_order_changes == 5, f"Expected 5 profiles with top-5 order change (signed vs clamped), got {signed_order_changes}"
    lurker_negs = dict(next(negs for sk, uk, negs in signed_neg_profiles if sk == "flexcapades" and uk == "the-lurker"))
    assert lurker_negs.get("the-munch-regular") == -27 and lurker_negs.get("the-convenor") == -22 and lurker_negs.get("the-witness") == -11, f"Unexpected lurker signed scores: {lurker_negs}"
    # Verify C4 honest limit: Roleplay Enthusiast reaches non-self top-5 at S=8..9 on 3 Sexcapades profiles
    rp_s89 = []
    for uk in hl_sex + ["adam", "eve"]:
        ns_top5 = [x for x in rank_profile(c_sex, uk, lambda ca, u, a: score_rev42_kernel(ca, u, a, "disp_std", 8, False, True)) if x[2] != uk][:5]
        for x in ns_top5:
            if x[2] == "roleplay-enthusiast":
                rp_s89.append((uk, x[0], x[4]))
    assert len(rp_s89) == 3 and all(8 <= s <= 9 for _, _, s in rp_s89), f"Unexpected Roleplay Enthusiast S=8..9 top-5 slots: {rp_s89}"
    print(f"[PASS] Check 7: Signed Ks_net+ (6 profiles with negative top-5 scores, 5 order changes vs clamped), "
          f"C4 S=8..9 threshold ({len(rp_s89)} slots), and C5 JS parseFloat verified.")

    print("\nALL 7 VERIFICATION SUITES PASSED (0 failures).")


if __name__ == "__main__":
    main()
